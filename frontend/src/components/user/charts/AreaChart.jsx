/**
 * Courbe en aire SVG — "Tendance de la pluie sur 4 semaines" (page Analyse IA).
 * data : [{ s: 'Sem 1', v: 18 }, ...]
 */
export default function AreaChart({ data, width = 700, height = 180 }) {
  if (!data?.length) return null;

  const padX = 34;
  const padTop = 26;
  const padBottom = 30;
  const values = data.map((d) => d.v);
  const max = Math.max(...values) * 1.15 || 1;

  const x = (i) => padX + (i * (width - padX * 2)) / (data.length - 1);
  const y = (v) => padTop + ((max - v) / max) * (height - padTop - padBottom);

  const line = data.map((d, i) => `${x(i)},${y(d.v)}`).join(' ');
  const area = `${padX},${height - padBottom} ${line} ${x(data.length - 1)},${height - padBottom}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="u-chart" role="img" aria-label="Tendance de la pluie">
      <polygon points={area} fill="rgba(111,195,255,.25)" />
      <polyline
        points={line}
        fill="none"
        stroke="#6FC3FF"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {data.map((d, i) => (
        <g key={d.s}>
          <circle cx={x(i)} cy={y(d.v)} r="4.5" fill="#6FC3FF" />
          <text x={x(i)} y={y(d.v) - 12} textAnchor="middle" className="u-chart-value">
            {d.v} mm
          </text>
          <text x={x(i)} y={height - 8} textAnchor="middle" className="u-chart-label">
            {d.s}
          </text>
        </g>
      ))}
    </svg>
  );
}
