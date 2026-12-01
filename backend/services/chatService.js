'use strict';

/**
 * Service de chat.
 *
 * Moteurs :
 *  1. "llm"   : appel d'un modele de langage OpenAI-compatible (si cle API
 *               configuree). Le contexte meteo reel est injecte dans le prompt.
 *  2. "local" : assistant par regles qui repond A PARTIR DES VRAIES donnees
 *               meteo (Open-Meteo) — clairement identifie comme non-LLM.
 *
 * Reponse honnete : le champ "engine" indique toujours qui a repondu.
 */

const axios = require('axios');

const ApiError = require('../utils/ApiError');
const config = require('../config/chatConfig');
const weatherService = require('./weatherService');
const analysisService = require('./analysisService');
const alertService = require('./alertService');
const favoriteModel = require('../models/favoriteModel');

// ---------- HISTORIQUE EN MEMOIRE ----------

const conversations = new Map(); // conversationId -> [{role, content}]

function getHistory(conversationId) {
  if (!conversationId || !conversations.has(conversationId)) return [];
  return conversations.get(conversationId);
}

function pushHistory(conversationId, role, content) {
  if (!conversationId) return;
  if (!conversations.has(conversationId)) conversations.set(conversationId, []);
  const history = conversations.get(conversationId);
  history.push({ role, content });
  while (history.length > config.maxHistory) history.shift();
  if (conversations.size > 500) conversations.clear(); // eviction simple
}

// ---------- CONTEXTE METEO ----------

function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Construit un resume textuel des donnees meteo reelles (contexte LLM).
 */
function buildWeatherContext(weather) {
  if (!weather) return 'Aucune localité sélectionnée.';

  const L = weather.locality;
  const lines = [
    `Localité : ${L.name} (commune de ${L.commune}, province ${L.province}), ` +
      `coordonnées ${L.latitude}, ${L.longitude}.`,
  ];

  if (weather.current) {
    const c = weather.current;
    lines.push(
      `Météo actuelle (${c.time}) : ${c.temperature} °C, ressenti ${c.apparent_temperature} °C, ` +
        `humidité ${c.humidity} %, pluie ${c.precipitation} mm (probabilité ${c.precipitation_probability} %), ` +
        `vent ${c.wind_speed} km/h ${c.wind_direction_label}, pression ${c.pressure} hPa, ` +
        `condition : ${c.weather_label}.`
    );
  }

  if (weather.today) {
    const periods = weather.today.periods
      .map((p) => `${p.label} ${p.precipitation_sum} mm (prob. ${p.rain_probability_max} %, ${p.weather_label})`)
      .join(' | ');
    lines.push(`Aujourd'hui (${weather.today.date}) par période — ${periods}.`);
  }

  if (weather.tomorrow) {
    const periods = weather.tomorrow.periods
      .map((p) => `${p.label} ${p.precipitation_sum} mm (prob. ${p.rain_probability_max} %, ${p.weather_label})`)
      .join(' | ');
    lines.push(`Demain (${weather.tomorrow.date}) par période — ${periods}.`);
  }

  if (weather.forecast?.length) {
    const week = weather.forecast
      .map(
        (d) =>
          `${d.date} : ${d.temperature_min}/${d.temperature_max} °C, pluie ${d.expected_rainfall} mm ` +
          `(prob. ${d.rain_probability} %), vent max ${d.wind_speed} km/h, ${d.weather_label}`
      )
      .join(' | ');
    lines.push(`Prévisions 7 jours — ${week}.`);
  }

  const alerts = alertService.computeAlerts(weather);
  if (alerts.length) {
    lines.push(
      `Alertes de mauvaise météo : ${alerts
        .slice(0, 5)
        .map((a) => `[${a.severity}] ${a.title} — ${a.message}`)
        .join(' || ')}`
    );
  } else {
    lines.push('Alertes de mauvaise météo : aucune.');
  }

  return lines.join('\n');
}

/** Selectionne la localite : explicite, sinon 1er favori de l'utilisateur. */
async function resolveLocality(localityId, userId) {
  if (localityId) return weatherService.loadLocality(localityId);
  if (userId) {
    const favorites = await favoriteModel.listByUser(userId);
    if (favorites.length) {
      return weatherService.loadLocality(favorites[0].locality_id);
    }
  }
  return null;
}

// ---------- ASSISTANT LOCAL (par regles, honnête) ----------

function periodLine(periods) {
  return periods
    .map(
      (p) =>
        `${p.label} : ${p.precipitation_sum} mm de pluie (probabilité ${p.rain_probability_max} %, ${p.weather_label})` +
        `${p.will_rain ? ' → pluie probable' : ''}`
    )
    .join('\n    ');
}

function localAnswer(message, weather) {
  const m = normalize(message);

  if (!weather) {
    return {
      reply:
        "Je n'ai pas encore de localité sélectionnée. Précisez une localité (ex. « météo à Gitega ») " +
        "en passant un paramètre locality_id, ou ajoutez des lieux à vos favoris pour que je les utilise automatiquement.",
      suggestions: ['Voir les provinces', 'Comment ajouter un favori ?', 'Aide'],
    };
  }

  const name = weather.locality.name;
  const has = (...words) => words.some((w) => m.includes(w));

  // Salutation / aide
  if (has('bonjour', 'salut', 'bonsoir', 'hello', 'aide', 'help', 'que peux-tu')) {
    return {
      reply:
        `Bonjour ! Je suis l'assistant météo de Meteo-Burundi. Je réponds à partir des données réelles Open-Meteo ` +
        `pour ${name}. Demandez-moi par exemple :\n` +
        `    • « Va-t-il pleuvoir aujourd'hui ? »\n` +
        `    • « Quelles sont les prévisions pour demain ? »\n` +
        `    • « Comment sera la température cette semaine ? »\n` +
        `    • « Y a-t-il des alertes ? »`,
      suggestions: ['Pluie aujourd’hui', 'Prévisions demain', 'Température semaine', 'Alertes'],
    };
  }

  // Alertes
  if (has('alerte', 'alertes', 'danger', 'mauvaise', 'risque', 'securite', 'securite')) {
    const alerts = alertService.computeAlerts(weather);
    const reply = alerts.length
      ? `Alertes pour ${name} :\n${alerts
          .slice(0, 6)
          .map((a) => `    • [${a.severity}] ${a.title} — ${a.message}`)
          .join('\n')}`
      : `Bonne nouvelle : aucune alerte de mauvaise météo détectée pour ${name} sur les prochains jours.`;
    return { reply, suggestions: ['Prévisions 7 jours', 'Météo actuelle'] };
  }

  // Analyse / tendance
  if (has('analyse', 'tendance', 'resume', 'synthese', 'resumer')) {
    const analysis = analysisService.analyzeLocality(weather.locality.id, { persist: false });
    return analysis.then((result) => ({
      reply:
        `Analyse pour ${name} :\n    ${result.analysis.summary}\n` +
        `    Tendance : ${result.analysis.rainfall_trend}. ` +
        `(Moteur : ${result.engine} — ${result.confidence_score === null ? 'sans score de confiance' : `confiance ${result.confidence_score} %`})`,
      suggestions: ['Alertes', 'Prévisions 7 jours'],
    }));
  }

  // Demain
  if (has('demain')) {
    const t = weather.tomorrow;
    if (!t) {
      const d1 = (weather.forecast || [])[1];
      if (d1) {
        return {
          reply:
            `Météo demain (${d1.date}) à ${name} (niveau journalier, détails par période indisponibles) : ` +
            `${d1.temperature_min} → ${d1.temperature_max} °C, pluie ${d1.expected_rainfall} mm ` +
            `(prob. ${d1.rain_probability} %), vent max ${d1.wind_speed} km/h, ${d1.weather_label}` +
            `${d1.rain_risk ? ' ⚠ jour à risque' : ''}`,
          suggestions: ['Prévisions 7 jours'],
        };
      }
      return {
        reply: `Les prévisions de demain ne sont pas disponibles pour ${name}.`,
        suggestions: ['Prévisions 7 jours'],
      };
    }
    return {
      reply: `Météo demain (${t.date}) à ${name} :\n    ${periodLine(t.periods)}\n    Cumul attendu : ${t.precipitation_total} mm, humidité moyenne ${t.humidity_avg} %.`,
      suggestions: ['Aujourd’hui', 'Prévisions 7 jours'],
    };
  }

  // Semaine / 7 jours / previsions
  if (has('semaine', '7 jour', 'sept jour', 'prochains jours', 'previsions', 'forecast')) {
    const lines = (weather.forecast || [])
      .map(
        (d) =>
          `    • ${d.date} : ${d.temperature_min} → ${d.temperature_max} °C, pluie ${d.expected_rainfall} mm ` +
          `(prob. ${d.rain_probability} %), ${d.weather_label}${d.rain_risk ? ' ⚠ jour à risque' : ''}`
      )
      .join('\n');
    return {
      reply: `Prévisions 7 jours pour ${name} :\n${lines}`,
      suggestions: ['Analyse de la tendance', 'Alertes'],
    };
  }

  // Aujourd'hui / ce soir / maintenant (pluie ou general)
  if (has("aujourd", "aujourdhui", 'maintenant', 'ce soir', 'soir', 'matin', 'apres midi', 'aprem', 'il pleut', 'pleut')) {
    const t = weather.today;
    const c = weather.current;
    const parts = [];
    if (c) {
      parts.push(
        `Maintenant à ${name} : ${c.temperature} °C (ressenti ${c.apparent_temperature} °C), ` +
          `${c.weather_label}, humidité ${c.humidity} %, pluie ${c.precipitation} mm ` +
          `(probabilité ${c.precipitation_probability} %), vent ${c.wind_speed} km/h ${c.wind_direction_label}.`
      );
    }
    if (t) {
      parts.push(`Aujourd'hui (${t.date}) par période :\n    ${periodLine(t.periods)}\n    Cumul prévu : ${t.precipitation_total} mm.`);
    }
    // Repli : meteo actuelle / horaire indisponible -> prévision journaliere du jour
    if (!parts.length) {
      const d0 = (weather.forecast || [])[0];
      if (d0) {
        parts.push(
          `Aujourd'hui (${d0.date}) à ${name} (niveau journalier, détail par période indisponible) :\n` +
            `    • ${d0.temperature_min} → ${d0.temperature_max} °C, pluie ${d0.expected_rainfall} mm ` +
            `(prob. ${d0.rain_probability} %), vent max ${d0.wind_speed} km/h, ${d0.weather_label}` +
            `${d0.rain_risk ? ' ⚠ jour à risque' : ''}`
        );
      }
    }
    if (!parts.length) {
      parts.push(`Détail du jour indisponible pour ${name} en ce moment. Réessayez dans quelques minutes.`);
    }
    return { reply: parts.join('\n'), suggestions: ['Demain', 'Prévisions 7 jours', 'Alertes'] };
  }

  // Temperature
  if (has('temperature', 'temperatures', 'chaleur', 'froid', 'degres', 'chaud', 'frais')) {
    const c = weather.current;
    const week = weather.forecast || [];
    const tmin = Math.min(...week.map((d) => d.temperature_min));
    const tmax = Math.max(...week.map((d) => d.temperature_max));
    return {
      reply:
        `Températures à ${name} :\n` +
        (c ? `    • Maintenant : ${c.temperature} °C (ressenti ${c.apparent_temperature} °C)\n` : '') +
        `    • Sur 7 jours : de ${tmin} °C à ${tmax} °C`,
      suggestions: ['Prévisions 7 jours', 'Analyse de la tendance'],
    };
  }

  // Vent
  if (has('vent', 'venteux', 'rafale')) {
    const c = weather.current;
    const week = weather.forecast || [];
    const vmax = Math.max(...week.map((d) => d.wind_speed));
    return {
      reply:
        `Vent à ${name} :\n` +
        (c ? `    • Maintenant : ${c.wind_speed} km/h (${c.wind_direction_label})\n` : '') +
        `    • Maximum prévu sur 7 jours : ${vmax} km/h`,
      suggestions: ['Alertes', 'Prévisions 7 jours'],
    };
  }

  // Pluie (general)
  if (has('pluie', 'pleuvoir', 'pluvieux', 'averse')) {
    const t = weather.today;
    const week = weather.forecast || [];
    const total = week.reduce((s, d) => s + Number(d.expected_rainfall || 0), 0);
    return {
      reply:
        `Pluie à ${name} :\n` +
        (t ? `    • Aujourd'hui : ${t.precipitation_total} mm attendus\n    ${periodLine(t.periods)}\n` : '') +
        `    • Cumul sur 7 jours : ${Math.round(total * 10) / 10} mm`,
      suggestions: ['Demain', 'Alertes', 'Analyse de la tendance'],
    };
  }

  // Reponse generale : meteo actuelle + acces rapide
  const c = weather.current;
  return {
    reply:
      `Météo actuelle à ${name} :\n` +
      (c
        ? `    ${c.temperature} °C (ressenti ${c.apparent_temperature} °C), ${c.weather_label}, ` +
          `humidité ${c.humidity} %, pluie ${c.precipitation} mm (prob. ${c.precipitation_probability} %), ` +
          `vent ${c.wind_speed} km/h ${c.wind_direction_label}.`
        : '    Données actuelles indisponibles.') +
      `\nPrécisez votre question : pluie, température, vent, demain, semaine, alertes ou analyse.`,
    suggestions: ['Pluie aujourd’hui', 'Prévisions 7 jours', 'Alertes', 'Analyse'],
  };
}

// ---------- LLM (modele de langage reel) ----------

async function llmAnswer({ message, weather, history }) {
  if (!config.llm.apiKey) throw new Error('CHAT_LLM_API_KEY manquant');

  const system =
    'Tu es l\'assistant météo de Meteo-Burundi, une plateforme de météorologie pour le Burundi. ' +
    'Réponds TOUJOURS en français, de façon claire, concise et pratique (2 à 6 phrases, listes si utile). ' +
    'Utilise UNIQUEMENT le contexte météo fourni (données réelles Open-Meteo) : cite les chiffres exacts. ' +
    'Si une information manque, dis-le simplement. ' +
    "N'invente jamais de données et ne revendique aucune précision scientifique au-delà des données fournies. " +
    'Pour les événements critiques, rappelle de suivre les alertes officielles.\n\n' +
    `CONTEXTE MÉTÉO :\n${buildWeatherContext(weather)}`;

  const messages = [{ role: 'system', content: system }, ...history, { role: 'user', content: message }];

  const { data } = await axios.post(
    config.llm.url,
    {
      model: config.llm.model,
      messages,
      max_tokens: config.llm.maxTokens,
      temperature: 0.3,
    },
    {
      timeout: config.llm.timeoutMs,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llm.apiKey}`,
      },
    }
  );

  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) throw new Error('Réponse vide du modèle');
  return reply.trim();
}

// ---------- POINT D'ENTREE ----------

/**
 * Traite un message de chat.
 * @param {{userId?: number, message: string, localityId?: number|null,
 *          conversationId?: string|null}} params
 */
async function chat({ userId, message, localityId, conversationId }) {
  const text = String(message || '').trim();
  if (!text) throw ApiError.badRequest('Le message est requis');
  if (text.length > config.maxMessageLength) {
    throw ApiError.badRequest(`Le message ne doit pas dépasser ${config.maxMessageLength} caractères`);
  }

  const convId = conversationId || `conv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const history = getHistory(convId);

  // Localite + donnees reelles
  let locality = null;
  let weather = null;
  try {
    locality = await resolveLocality(localityId, userId);
    if (locality) weather = await weatherService.getWeatherByLocality(locality.id);
  } catch (err) {
    console.warn('[Chat] Contexte météo indisponible :', err.message);
  }

  let reply;
  let engine;
  let fallbackNote = null;

  if (config.provider === 'llm') {
    try {
      reply = await llmAnswer({ message: text, weather, history });
      engine = `llm:${config.llm.model}`;
    } catch (err) {
      fallbackNote = `Modèle de langage indisponible (${err.message}) — réponse de l'assistant local.`;
      console.warn('[Chat]', fallbackNote);
      const local = localAnswer(text, weather);
      reply = local.reply;
      engine = 'local-assistant';
    }
  } else {
    // localAnswer retourne un objet, ou une promesse (branche "analyse")
    const local = await localAnswer(text, weather);
    reply = local.reply;
    engine = 'local-assistant';
  }

  pushHistory(convId, 'user', text);
  pushHistory(convId, 'assistant', reply);

  return {
    reply,
    engine,
    conversation_id: convId,
    locality: weather ? weather.locality : null,
    disclaimer: engine === 'local-assistant' ? config.localDisclaimer : config.llmDisclaimer,
    fallback_note: fallbackNote,
    suggestions: [],
    generated_at: new Date().toISOString(),
  };
}

/** Etat du chat (diagnostic). */
function getStatus() {
  return {
    provider: config.provider,
    llm: {
      configured: Boolean(config.llm.apiKey),
      url: config.llm.url,
      model: config.llm.model,
      timeout_ms: config.llm.timeoutMs,
    },
    local_assistant: {
      available: true,
      description:
        "Assistant à règles répondant à partir des données Open-Meteo réelles. Ce n'est pas un modèle de langage.",
    },
    disclaimer: config.localDisclaimer,
  };
}

module.exports = { chat, getStatus };
