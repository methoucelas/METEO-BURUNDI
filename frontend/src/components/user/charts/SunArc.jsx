/**
 * Arc soleil / lune SVG — section "Soleil et lune" (Accueil).
 * progress : 0→1 portion de l'arc déjà parcourue (tracé orange),
 * le reste en pointillés blancs. center : texte au milieu ("12 h 16").
 */
export default function SunArc({ progress = 0.5, center = '', width = 130, height = 76, color = '#FFB21E' }) {
  const p = Math.max(0, Math.min(1, progress));
  // Longueur d'un demi-cercle de rayon 57 ≈ 179
  const len = 179;

  return (
    <svg width={width} height={height} viewBox="0 0 130 76" aria-hidden="true">
      <path d="M8 70a57 57 0 0 1 114 0" fill="none" stroke="currentColor" strokeDasharray="3 5" opacity=".8" />
      <path
        d="M8 70a57 57 0 0 1 114 0"
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${len * p} ${len}`}
      />
      {center && (
        <text x="65" y="66" textAnchor="middle" fill="currentColor" fontSize="13" fontFamily="inherit">
          {center}
        </text>
      )}
    </svg>
  );
}
