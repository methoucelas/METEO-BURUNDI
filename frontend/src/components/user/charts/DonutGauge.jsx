/**
 * Jauge circulaire SVG — "Pluie dans les 6 heures" (Analyse IA)
 * et "Planning du mois" (Accueil, anneau 2 segments).
 *
 * Deux usages :
 *  - <DonutGauge value={72} label="72%" sub="Confiance : moyenne" />  → jauge d'un pourcentage
 *  - <DonutGauge segments={[{v:12,c:'#FFC233'},{v:19,c:'#2AA8FF'}]} center="Décembre" /> → anneau réparti
 */
export default function DonutGauge({
  value,
  segments,
  center,
  label,
  sub,
  size = 200,
  track = 'rgba(255,255,255,.16)',
  fontSize = 20,
  stroke = 15,
}) {
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;

  let arcs;
  if (segments?.length) {
    const total = segments.reduce((s, x) => s + x.v, 0) || 1;
    let offset = 0;
    arcs = segments.map((s, i) => {
      const len = (s.v / total) * c;
      const el = (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={s.c}
          strokeWidth={stroke}
          strokeDasharray={`${len} ${c - len}`}
          strokeDashoffset={-offset}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      );
      offset += len;
      return el;
    });
  } else {
    const pct = Math.max(0, Math.min(100, value ?? 0));
    arcs = [
      <circle key="track" cx={cx} cy={cy} r={r} fill="none" stroke={track} strokeWidth={stroke} />,
      <circle
        key="val"
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="#2AA8FF"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`}
        transform={`rotate(-90 ${cx} ${cy})`}
      />,
    ];
  }

  return (
    <div className="u-gauge">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label || center}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={segments ? 'transparent' : track} strokeWidth={stroke} />
        {arcs}
        <text
          x={cx}
          y={cy + fontSize / 3}
          textAnchor="middle"
          fill="currentColor"
          fontSize={fontSize}
          fontWeight="800"
          fontFamily="inherit"
        >
          {center ?? label}
        </text>
      </svg>
      {sub && <span className="g-sub">{sub}</span>}
    </div>
  );
}
