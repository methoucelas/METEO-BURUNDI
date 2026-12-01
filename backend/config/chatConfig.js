'use strict';

/**
 * Configuration du chat.
 *
 * Deux moteurs :
 *  - "llm"   : vrai modele de langage (OpenAI-compatible) si CHAT_LLM_API_KEY
 *              est defini. Requiert une cle API fournie par l'administrateur.
 *  - "local" : assistant local par regles, honnêtement identifie comme tel
 *              (ce n'est PAS un modele de langage). Il repond a partir des
 *              donnees meteo reelles d'Open-Meteo.
 *
 * En cas d'echec du LLM, repli automatique sur l'assistant local,
 * signale dans la reponse.
 */

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const apiKey = process.env.CHAT_LLM_API_KEY || null;

module.exports = {
  /** Moteur actif. */
  provider: process.env.CHAT_PROVIDER || (apiKey ? 'llm' : 'local'),

  llm: {
    url: process.env.CHAT_LLM_URL || 'https://api.openai.com/v1/chat/completions',
    model: process.env.CHAT_LLM_MODEL || 'gpt-4o-mini',
    apiKey,
    timeoutMs: num(process.env.CHAT_LLM_TIMEOUT_MS, 20000),
    maxTokens: num(process.env.CHAT_LLM_MAX_TOKENS, 700),
  },

  /** Historique conserve en memoire par conversation. */
  maxHistory: 12,
  maxMessageLength: 1000,

  localDisclaimer:
    "Réponse générée par un assistant local à règles à partir des données Open-Meteo en temps réel. " +
    "Ce n'est pas un modèle de langage (LLM).",

  llmDisclaimer:
    "Réponse produite par un modèle de langage à partir du contexte météo fourni. " +
    "Vérifiez toujours les alertes officielles en cas d'événement critique.",
};
