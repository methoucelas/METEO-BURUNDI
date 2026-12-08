import WeatherIcon from './WeatherIcon';

/**
 * Carte jour — utilisée dans la bande 6 jours (accueil)
 * et la grille 7 jours (page prévisions).
 * props : day, kind, max, min, pop, selected, onClick
 */
export default function DayCard({ day, kind, max, min, pop, selected = false, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={selected ? 'u-daycard selected' : 'u-daycard'}
      onClick={onClick}
      aria-pressed={onClick ? selected : undefined}
    >
      <strong className="d-name">{day}</strong>
      <WeatherIcon kind={kind} size={64} />
      <span className="d-max">{max}°</span>
      {min != null && <span className="d-min">{min}°</span>}
      {pop != null && <span className="d-pop">{pop} % pluie</span>}
    </Tag>
  );
}
