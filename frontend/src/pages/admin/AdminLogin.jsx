import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import logo from '../../assets/images/logo-meteo.png';
import SafeImg from '../../components/SafeImg';
import { useAuth, homeForRole } from '../../context/AuthContext';

export default function AdminLogin() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Déjà connecté : chaque rôle atterrit sur sa propre page d'accueil.
  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const isRegister = mode === 'register';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const logged = isRegister
        ? await register(fullName.trim(), email, password)
        : await login(email, password);
      navigate(homeForRole(logged?.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message);
      setBusy(false);
    }
  };

  const switchMode = (m) => {
    setMode(m);
    setError('');
  };

  return (
    <div className="login">
      {/* ---------- Visuel de gauche : photo + accroche ---------- */}
      <div className="login-hero">
        <div className="hero-logo">
          <SafeImg src={logo} alt="" />
          <span>
            Météo Burundi
            <small>{isRegister ? 'Inscription' : 'Admin Panel'}</small>
          </span>
        </div>
        <div className="hero-copy">
          <h1>
            La météo du Burundi,
            <br />
            en <em>temps réel</em>
          </h1>
          <p>Prévisions, alertes et analyses — connectez-vous pour continuer.</p>
        </div>
      </div>

      {/* ---------- Carte de droite : formulaire ---------- */}
      <div className="login-card">
        <h2>{isRegister ? 'Créez votre compte' : 'Connectez-vous à votre compte'}</h2>

        {error && <p className="error">{error}</p>}

        <form onSubmit={submit}>
          {isRegister && (
            <div className="field">
              <label htmlFor="fullName">Nom complet</label>
              <div className="input-wrap">
                <span className="ico" aria-hidden="true">
                  <User size={18} />
                </span>
                <input
                  id="fullName"
                  type="text"
                  placeholder="Entrez votre nom complet"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  minLength={3}
                  required
                  autoFocus
                />
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Adresse email</label>
            <div className="input-wrap">
              <span className="ico" aria-hidden="true">
                <Mail size={18} />
              </span>
              <input
                id="email"
                type="email"
                placeholder="Entrez votre email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus={!isRegister}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="password">Mot de passe</label>
            <div className="input-wrap">
              <span className="ico" aria-hidden="true">
                <Lock size={18} />
              </span>
              <input
                id="password"
                type={showPwd ? 'text' : 'password'}
                placeholder={isRegister ? '8 caractères minimum' : 'Entrez votre mot de passe'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={isRegister ? 8 : undefined}
                required
              />
              <button
                type="button"
                className="eye"
                onClick={() => setShowPwd(!showPwd)}
                aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button className="btn login-btn" disabled={busy}>
            {busy
              ? isRegister
                ? 'Création du compte…'
                : 'Connexion en cours...'
              : isRegister
                ? 'Créer mon compte'
                : 'Se connecter'}
          </button>
        </form>

        <div className="or-line">ou</div>

        <div className="login-note">
          <Lock size={14} />
          {isRegister
            ? 'Inscription gratuite — vous accéderez à l’espace utilisateur'
            : 'Connexion sécurisée — administrateurs et utilisateurs'}
        </div>

        <p className="login-foot">
          {isRegister ? (
            <>
              Déjà un compte ?{' '}
              <button type="button" className="link" onClick={() => switchMode('login')}>
                <strong>Connectez-vous</strong>
              </button>
            </>
          ) : (
            <>
              Pas de compte ?{' '}
              <button type="button" className="link" onClick={() => switchMode('register')}>
                <strong>Inscrivez-vous</strong>
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
