import WeatherIcon from './WeatherIcon';

/**
 * Carte favori (page Mes localités) : nom, icône 90px, température,
 * province, bouton toggle alertes (aria-pressed) — maquette 07.
 * `onRemove` (optionnel) : retrait de la localité des favoris.
 */
export default function FavoriteCard({ fav, onToggleAlerts, onRemove }) {
  return (
    <article className="u-fav">
      <h2 className="f-name">{fav.name}</h2>
      <WeatherIcon kind={fav.kind} size={90} />
      <span className="f-temp">{fav.temp == null ? '—' : `${fav.temp}°`}</span>
      <span className="f-prov">{fav.province}</span>
      <button
        type="button"
        className={fav.alerts ? 'u-btn block' : 'u-btn outline block'}
        aria-pressed={fav.alerts}
        onClick={onToggleAlerts}
      >
        {fav.alerts ? 'Alertes activées' : 'Activer les alertes'}
      </button>
      {onRemove && (
        <button type="button" className="u-btn ghost block" onClick={onRemove}>
          Retirer des favoris
        </button>
      )}
    </article>
  );
}
