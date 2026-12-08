import { useEffect, useRef, useState } from 'react';
import * as chatService from '../../services/chatService';

export default function Chat() {
  const [status, setStatus] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const boxRef = useRef(null);
  const convRef = useRef(null);

  useEffect(() => {
    chatService
      .status()
      .then(setStatus)
      .catch((e) => setError(e.response?.data?.message || e.message));
  }, []);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    const message = input.trim();
    if (!message || busy) return;

    setMessages((m) => [...m, { role: 'user', text: message }]);
    setInput('');
    setBusy(true);
    setError('');
    try {
      const res = await chatService.send({
        message,
        conversation_id: convRef.current,
      });
      convRef.current = res.conversation_id || convRef.current;
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: res.reply,
          engine: res.engine,
          disclaimer: res.disclaimer,
          fallback_note: res.fallback_note,
        },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          err: true,
          text: err.response?.data?.message || err.message,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setMessages([]);
    convRef.current = null;
  };

  const llmActive = status?.llm?.configured && status?.llm?.model;

  return (
    <>
      <div className="page-head">
        <h1>💬 Assistant météo</h1>
        <button className="btn ghost" onClick={reset} disabled={messages.length === 0}>
          Nouvelle conversation
        </button>
      </div>
      <p>
        Console de test de la chatbox : questions sur la météo du Burundi (prévisions, alertes,
        analyses).
      </p>

      {error && <p className="error">{error}</p>}

      {status && (
        <div className="card">
          <h3>État du moteur</h3>
          <p>
            Moteur actif :{' '}
            <span className={`badge ${llmActive ? 'ok' : 'warning'}`}>
              {llmActive ? 'llm réel' : 'assistant local'}
            </span>{' '}
            <small className="muted">
              provider : {status.provider}
              {llmActive ? ` · modèle ${status.llm.model}` : ' · aucune clé LLM configurée'}
            </small>
          </p>
          {!llmActive && (
            <p className="muted">
              Sans clé API, l'assistant répond depuis une base locale identifiée — il ne fait pas
              semblant d'être un LLM.
            </p>
          )}
          <small className="muted">{status.disclaimer}</small>
        </div>
      )}

      <div className="card">
        <div className="chat-box" ref={boxRef}>
          {messages.length === 0 && (
            <p className="muted">
              Essayez : « Quelles sont les prévisions à Bujumbura ? », « Y a-t-il des alertes
              aujourd'hui ? », « Résume l'analyse de Gitega ».
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`chat-msg ${m.role} ${m.err ? 'err' : ''}`}>
              {m.text}
              {m.role === 'bot' && m.engine && (
                <div className="chat-meta">
                  Moteur : {m.engine}
                  {m.fallback_note ? ` · ${m.fallback_note}` : ''}
                </div>
              )}
            </div>
          ))}
          {busy && <p className="muted">L'assistant rédige une réponse...</p>}
        </div>

        <form className="chat-form" onSubmit={send}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Votre question météo..."
            disabled={busy}
          />
          <button className="btn" type="submit" disabled={busy || !input.trim()}>
            {busy ? '...' : 'Envoyer'}
          </button>
        </form>
      </div>
    </>
  );
}
