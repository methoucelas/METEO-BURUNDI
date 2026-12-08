/** Bloc KPI : libellé + gros chiffre (grille .u-grid-kpi). */
export default function StatCard({ label, value, unit }) {
  return (
    <div className="u-kpi">
      <span className="k-label">{label}</span>
      <span className="k-value">
        {value}
        {unit ? <small> {unit}</small> : null}
      </span>
    </div>
  );
}
