/**
 * Courbe linéaire SVG — "Température heure par heure" (tableau de bord).
 * data : [{ h: '11h', t: 23 }, ...]
 * Reprends la maquette : polyline jaune épaisseur 4 + labels heures/valeurs.
 */
export default function LineChart({ data, width = 700, height = 180, color = '#FFC233' }) {
  if (!data?.length) return null;

  const padX = 34;
  const padTop = 24;
  const padBottom = 30;
  const values = data.map((d) => d.t);
  const min = Math.min(...values) - 2;
  const max = Math.max(...values) + 2;
  const span = max - min || 1;

  const x = (i) => padX + (i * (width - padX * 2)) / (data.length - 1);
  const y = (v) => padTop + ((max - v) / span) * (height - padTop - padBottom);

  const points = data.map((d, i) => `${x(i)},${y(d.t)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="u-chart" role="img" aria-label="Courbe de température">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {data.map((d, i) => (
        <g key={d.h}>
          <circle cx={x(i)} cy={y(d.t)} r="4.5" fill={color} />
          <text x={x(i)} y={y(d.t) - 12} textAnchor="middle" className="u-chart-value">
            {d.t}°
          </text>
          <text x={x(i)} y={height - 8} textAnchor="middle" className="u-chart-label">
            {d.h}
          </text>
        </g>
      ))}
    </svg>
  );
}
