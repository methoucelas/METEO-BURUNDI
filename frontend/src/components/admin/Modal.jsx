import { useEffect } from 'react';
import { CircleCheck, Trash2, X } from 'lucide-react';

/**
 * Modal réutilisable.
 * - variant="confirm" : confirmation (ex. suppression) avec boutons Annuler/Confirmer
 * - variant="info"     : message d'information avec bouton OK
 * - variant="form"     : contenu libre (children = formulaire), largeur étendue
 */
export default function Modal({
  open,
  onClose,
  variant = 'info',
  title,
  message,
  children,
  confirmLabel = 'Confirmer',
  onConfirm,
  busy = false,
}) {
  // Échap pour fermer
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose?.();
      }}
    >
      <div
        className={`modal ${variant === 'form' ? 'wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Fenêtre'}
      >
        <div className="modal-head">
          <h3>{title}</h3>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={busy}
            aria-label="Fermer"
          >
            <X size={17} />
          </button>
        </div>

        {(variant === 'confirm' || variant === 'info') && (
          <span className={`modal-icon ${variant === 'confirm' ? 'danger' : 'ok'}`} aria-hidden="true">
            {variant === 'confirm' ? <Trash2 size={22} /> : <CircleCheck size={22} />}
          </span>
        )}

        {message && <p className="modal-text">{message}</p>}

        {children}

        {variant === 'confirm' && (
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>
              Annuler
            </button>
            <button type="button" className="btn danger" onClick={onConfirm} disabled={busy}>
              <Trash2 size={15} />
              {busy ? 'Suppression...' : confirmLabel}
            </button>
          </div>
        )}

        {variant === 'info' && (
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose}>
              OK
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
