import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Fenêtre modale de l'espace utilisateur (verre sombre).
 * Fermeture : bouton X, clic sur le voile, touche Échap.
 */
export default function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="u-modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="u-modal" role="dialog" aria-modal="true" aria-label={title || 'Fenêtre'}>
        <div className="u-modal-head">
          <h3>{title}</h3>
          <button type="button" className="u-modal-close" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        {children}
        {footer}
      </div>
    </div>
  );
}
