import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUserPrefs } from '../../context/UserPrefsContext';
import { send as sendChat } from '../../services/chatService';

const DEFAULT_SUGGESTIONS = [
  'Va-t-il pleuvoir cet après-midi ?',
  'Quel temps demain ?',
  'Quelles sont les prévisions pour cette semaine ?',
];

/**
 * Assistant AI — maquette 11-9.
 * Conversation réelle avec POST /api/chat (moteur local sur Open-Meteo),
 * contexte de la localité sélectionnée.
 */
export default function Assistant() {
  const { user } = useAuth();
  const { locality, localityLabel } = useUserPrefs();

  const firstName = (user?.full_name || '').split(' ')[0] || 'à vous';

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const conversationId = useRef(null);
  const endRef = useRef(null);

  const welcome = `Bonjour ${firstName}. Que voulez-vous savoir sur la météo de ${localityLabel} ?`;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, busy]);

  const ask = async (text) => {
    const question = String(text || '').trim();
    if (!question || busy) return;

    setInput('');
    setError('');
    setBusy(true);
    setMessages((m) => [...m, { side: 'user', text: question }]);

    try {
      const res = await sendChat({
        message: question,
        locality_id: locality?.id ?? null,
        conversation_id: conversationId.current,
      });
      conversationId.current = res.conversation_id || conversationId.current;
      setMessages((m) => [...m, { side: 'bot', text: res.reply }]);
      if (Array.isArray(res.suggestions) && res.suggestions.length) {
        setSuggestions(res.suggestions.slice(0, 3));
      }
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Assistant indisponible.');
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    ask(input);
  };

  return (
    <>
      <div className="u-page-head">
        <h1>Assistant AI météo</h1>
        <p>
          Contexte : <b>{localityLabel}</b> · réponses basées sur les données Open-Meteo en temps réel
        </p>
      </div>

      <section className="u-chat" aria-label="Conversation avec l'assistant">
        {/* Message d'accueil */}
        <div className="u-bubble bot">{welcome}</div>

        {messages.map((m, i) => (
          <div key={i} className={`u-bubble ${m.side}`}>
            {m.text}
          </div>
        ))}

        {busy && <div className="u-bubble bot">L’assistant écrit…</div>}

        {error && (
          <div className="u-bubble bot" role="alert">
            {error}
          </div>
        )}

        {/* Suggestions */}
        <div className="u-suggestions">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => ask(s)} disabled={busy}>
              {s}
            </button>
          ))}
        </div>

        {/* Saisie */}
        <form className="u-chat-input" onSubmit={onSubmit}>
          <input
            aria-label="Votre question"
            placeholder="Écrivez votre question…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          <button type="submit" className="u-btn" disabled={busy || !input.trim()}>
            <Send size={16} aria-hidden="true" />
            Envoyer
          </button>
        </form>

        <div ref={endRef} />
      </section>

      <div className="u-note">
        Réponses d’un assistant local à règles à partir des données Open-Meteo. En cas de danger,
        suivez les avis officiels (IGEBU).
      </div>
    </>
  );
}
