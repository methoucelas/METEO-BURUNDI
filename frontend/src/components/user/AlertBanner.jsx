import { Link } from 'react-router-dom';

/**
 * Bandeau alerte jaune — 2 variantes :
 *  - "fill"   : fond rgba(255,216,102,.2) + bordure (accueil, tableau de bord)
 *  - "outline": transparent + bordure (variantes mobile/tablette)
 * action : libellé du lien. `to` (route) ou `onAction` (callback) optionnels.
 */
export default function AlertBanner({ variant = 'fill', children, action, to, onAction }) {
  let end = null;
  if (action && to) {
    end = (
      <Link className="u-link" to={to}>
        {action}
      </Link>
    );
  } else if (action && onAction) {
    end = (
      <button type="button" className="u-link" onClick={onAction}>
        {action}
      </button>
    );
  } else if (action) {
    end = (
      <a href="#" className="u-link">
        {action}
      </a>
    );
  }

  return (
    <div className={variant === 'outline' ? 'u-alert outline' : 'u-alert'}>
      <strong>{children}</strong>
      {end}
    </div>
  );
}
