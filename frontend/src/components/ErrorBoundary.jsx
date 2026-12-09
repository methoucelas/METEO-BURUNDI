import { Component } from 'react';

/**
 * Frontiere d'erreur globale : intercepte les plantages de rendu et affiche
 * une page de repli au lieu d'un ecran blanc. Utilise un style inline pour
 * fonctionner a la fois dans l'espace admin et l'espace utilisateur.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Erreur de rendu attrapée par ErrorBoundary :', error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div
        role="alert"
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          padding: 32,
          textAlign: 'center',
          fontFamily: 'inherit',
        }}
      >
        <div style={{ fontSize: 44 }} aria-hidden="true">
          🌩️
        </div>
        <h1 style={{ margin: 0, fontSize: 22 }}>Une erreur est survenue</h1>
        <p style={{ margin: 0, opacity: 0.75, maxWidth: 460 }}>
          La page n’a pas pu être affichée. Vous pouvez réessayer ou revenir à l’accueil.
        </p>
        <pre
          style={{
            margin: 0,
            maxWidth: 560,
            whiteSpace: 'pre-wrap',
            fontSize: 12,
            opacity: 0.6,
          }}
        >
          {String(error?.message || error)}
        </pre>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            style={{
              padding: '10px 18px',
              borderRadius: 999,
              border: 'none',
              background: 'linear-gradient(135deg,#22c55e,#14b8a6)',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Réessayer
          </button>
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            style={{
              padding: '10px 18px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,.35)',
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
            }}
          >
            Retour à l’accueil
          </button>
        </div>
      </div>
    );
  }
}
