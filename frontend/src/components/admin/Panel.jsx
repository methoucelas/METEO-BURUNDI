/**
 * Panneau : carte avec titre + actions optionnelles (style "Schedule" de la maquette).
 */
export default function Panel({ title, actions, children, className = '' }) {
  return (
    <section className={`card panel ${className}`}>
      {(title || actions) && (
        <div className="panel-head">
          {title && <h3>{title}</h3>}
          {actions && <div className="panel-actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
