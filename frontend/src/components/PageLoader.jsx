/** Indicateur de chargement pendant le chargement d'un chunk (lazy route). */
export default function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '40vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 34,
          height: 34,
          borderRadius: '50%',
          border: '3px solid rgba(148,163,184,.35)',
          borderTopColor: '#14b8a6',
          animation: 'u-spin .8s linear infinite',
          display: 'inline-block',
        }}
      />
      <span style={{ opacity: 0.7, fontSize: 14 }}>Chargement…</span>
      <style>{'@keyframes u-spin{to{transform:rotate(360deg)}}'}</style>
    </div>
  );
}
