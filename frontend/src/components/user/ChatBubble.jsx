/** Bulle de chat : role "user" (alignée à droite, bleu) ou "bot" (gauche, verre). */
export default function ChatBubble({ role = 'bot', children }) {
  return <div className={`u-bubble ${role === 'user' ? 'user' : 'bot'}`}>{children}</div>;
}
