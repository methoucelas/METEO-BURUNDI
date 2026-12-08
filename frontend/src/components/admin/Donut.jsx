/**
 * Donut de pourcentage en SVG pur (aucune dépendance de graphique).
 * @param {number} percent 0-100
 * @param {string} color couleur de l'arc
 */
export default function Donut({ percent = 0, color = '#0d9488', size = 92, title }) {
  const safe = Math.max(0, Math.min(100, Number(percent) || 0));
  const stroke = 11;
  const r = size / 2 - stroke / 2 - 2;
  const circumference = 2 * Math.PI * r;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={title}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#eef2f3"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - safe / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size * 0.2}
        fontWeight="800"
        fill="#0f172a"
      >
        {Math.round(safe)}%
      </text>
    </svg>
  );
}
