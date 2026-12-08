/**
 * Icône météo SVG — reprise exacte de la maquette "Composant : icône météo".
 * kinds : soleil | eclaircies | nuage | pluie | orage | lune
 */
const NAMES = {
  soleil: 'Ensoleillé',
  eclaircies: 'Éclaircies',
  nuage: 'Nuageux',
  pluie: 'Pluie',
  orage: 'Orage',
  lune: 'Nuit claire',
};

export default function WeatherIcon({ kind = 'eclaircies', size = 64, className = '' }) {
  const k = NAMES[kind] ? kind : 'eclaircies';
  const sun = k === 'soleil' || k === 'eclaircies';
  const sunPos = k === 'eclaircies' ? 'translate(12 -6) scale(.85)' : 'translate(0 2)';
  const moon = k === 'lune';
  const cloud = k !== 'soleil' && k !== 'lune';
  const rain = k === 'pluie';
  const storm = k === 'orage';

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={NAMES[k]}
    >
      {sun && (
        <g transform={sunPos}>
          <circle cx="32" cy="30" r="13" fill="#FFB21E" />
          <circle cx="28" cy="26" r="6" fill="#FFD866" />
          <path
            d="M32 6v7M32 47v7M8 30h7M49 30h7M15 13l5 5M44 42l5 5M15 47l5-5M44 18l5-5"
            stroke="#FFC233"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      )}
      {moon && <path d="M40 8a20 20 0 1 0 14 32A17 17 0 0 1 40 8z" fill="#E8EEF5" />}
      {cloud && (
        <>
          <g fill="#BFE3FF">
            <circle cx="23" cy="36" r="11" />
            <circle cx="36" cy="30" r="15" />
            <circle cx="47" cy="38" r="9" />
            <rect x="21" y="35" width="28" height="12" rx="6" />
          </g>
          <circle cx="33" cy="25" r="7" fill="#fff" opacity=".7" />
        </>
      )}
      {rain && (
        <path
          d="M24 51l-3 8M35 51l-3 8M46 51l-3 8"
          stroke="#6FC3FF"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      {storm && <path d="M35 40l-9 13h7l-3 11 13-16h-7l4-8z" fill="#FFB21E" />}
    </svg>
  );
}
