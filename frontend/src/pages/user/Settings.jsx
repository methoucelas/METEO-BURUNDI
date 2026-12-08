import { useState } from 'react';
import FormField from '../../components/user/FormField';
import GlassCard from '../../components/user/GlassCard';
import { useUserPrefs } from '../../context/UserPrefsContext';

/** Préférences locales (non persistées côté API — réglages de confort). */
const DEFAULTS = {
  notifyWeb: true,
  notifyEmail: false,
  quietStart: '22:00',
  quietEnd: '06:00',
};

/** Paramètres : notifications, unités, sécurité (page séparée du profil). */
export default function Settings() {
  const { unit, setUnit } = useUserPrefs();

  const [notifyWeb, setNotifyWeb] = useState(DEFAULTS.notifyWeb);
  const [notifyEmail, setNotifyEmail] = useState(DEFAULTS.notifyEmail);
  const [quietStart, setQuietStart] = useState(DEFAULTS.quietStart);
  const [quietEnd, setQuietEnd] = useState(DEFAULTS.quietEnd);
  const [msg, setMsg] = useState('');

  const flash = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3000);
  };

  return (
    <>
      <div className="u-page-head">
        <h1>Paramètres</h1>
      </div>

      {msg && (
        <div className="u-alert" role="status">
          <strong>{msg}</strong>
        </div>
      )}

      <div className="u-grid-2" style={{ alignItems: 'start' }}>
        {/* Notifications et unités */}
        <GlassCard style={{ gap: 14, padding: 24 }}>
          <h2 className="u-card-title">Notifications et unités</h2>

          <label className="u-check-row">
            Alertes de pluie (web)
            <input type="checkbox" checked={notifyWeb} onChange={(e) => setNotifyWeb(e.target.checked)} />
          </label>
          <label className="u-check-row">
            Alertes par e-mail
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
            />
          </label>

          <FormField label="Silence à partir de">
            <input type="time" value={quietStart} onChange={(e) => setQuietStart(e.target.value)} />
          </FormField>
          <FormField label="Jusqu’à">
            <input type="time" value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} />
          </FormField>
          <FormField label="Unité">
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="°C">Celsius (°C)</option>
              <option value="°F">Fahrenheit (°F)</option>
            </select>
          </FormField>
        </GlassCard>

        {/* Sécurité */}
        <GlassCard style={{ gap: 14, padding: 24 }}>
          <h2 className="u-card-title">Sécurité</h2>

          <button
            type="button"
            className="u-btn outline block"
            style={{ minHeight: 44, borderRadius: 22 }}
            onClick={() => flash('Changement de mot de passe : à venir avec l’API.')}
          >
            Changer le mot de passe
          </button>
          <button
            type="button"
            className="u-btn danger block"
            style={{ minHeight: 44, borderRadius: 22 }}
            onClick={() => {
              if (window.confirm('Supprimer définitivement votre compte ? Cette action est irréversible.')) {
                flash('Suppression du compte : à venir avec l’API.');
              }
            }}
          >
            Supprimer le compte
          </button>
          <p className="u-note">
            Les alertes sont envoyées pour la localité sélectionnée dans le menu latéral.
          </p>
        </GlassCard>
      </div>
    </>
  );
}
