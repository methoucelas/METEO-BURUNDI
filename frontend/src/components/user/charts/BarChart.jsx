/**
 * Histogramme SVG — "Cumul de pluie (mm)" (page 7 jours).
 * data : [{ d: 'Ven', mm: 6 }, ...]
 * Reprends la maquette : barres arrondies bleues + labels jours.
 */
export default function BarChart({ data, width = 700, height = 200, color = '#6FC3FF', showValues = true }) {
  if (!data?.length) return null;

  const padX = 30;
  const padTop = 28;
  const padBottom = 30;
  const max = Math.max(...data.map((d) => d.mm), 1);
  const slot = (width - padX * 2) / data.length;
  const barW = Math.min(slot * 0.55, 54);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="u-chart" role="img" aria-label="Cumul de pluie">
      {data.map((d, i) => {
        const h = ((height - padTop - padBottom) * d.mm) / max;
        const cx = padX + slot * i + slot / 2;
        const top = height - padBottom - h;
        return (
          <g key={d.d}>
            <rect
              x={cx - barW / 2}
              y={top}
              width={barW}
              height={Math.max(h, 2)}
              rx="8"
              fill={color}
              opacity="0.9"
            />
            {showValues && (
              <text x={cx} y={top - 8} textAnchor="middle" className="u-chart-value">
                {d.mm} mm
              </text>
            )}
            <text x={cx} y={height - 8} textAnchor="middle" className="u-chart-label">
              {d.d}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
