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

/** Paramètres : apparence/ langue, notifications, unités, sécurité. */
export default function Settings() {
  const { unit, setUnit, theme, setTheme, lang, setLang, t } = useUserPrefs();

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
        <h1>{t('settings.title')}</h1>
      </div>

      {msg && (
        <div className="u-alert" role="status">
          <strong>{msg}</strong>
        </div>
      )}

      <div className="u-grid-2" style={{ alignItems: 'start' }}>
        {/* Apparence : thème sombre/clair + langue */}
        <GlassCard style={{ gap: 14, padding: 24 }}>
          <h2 className="u-card-title">{t('settings.appearance')}</h2>

          <div className="u-seg" role="group" aria-label={t('settings.theme')}>
            <button
              type="button"
              className={theme === 'dark' ? 'on' : ''}
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              <span aria-hidden="true">🌙</span> {t('settings.dark')}
            </button>
            <button
              type="button"
              className={theme === 'light' ? 'on' : ''}
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
            >
              <span aria-hidden="true">☀️</span> {t('settings.light')}
            </button>
          </div>

          <FormField label={t('settings.language')}>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </FormField>

          <p className="u-note">{t('settings.appearanceNote')}</p>
        </GlassCard>

        {/* Notifications et unités */}
        <GlassCard style={{ gap: 14, padding: 24 }}>
          <h2 className="u-card-title">{t('settings.notif')}</h2>

          <label className="u-check-row">
            {t('settings.rainWeb')}
            <input type="checkbox" checked={notifyWeb} onChange={(e) => setNotifyWeb(e.target.checked)} />
          </label>
          <label className="u-check-row">
            {t('settings.rainEmail')}
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
            />
          </label>

          <FormField label={t('settings.quietFrom')}>
            <input type="time" value={quietStart} onChange={(e) => setQuietStart(e.target.value)} />
          </FormField>
          <FormField label={t('settings.quietTo')}>
            <input type="time" value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} />
          </FormField>
          <FormField label={t('settings.unit')}>
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="°C">Celsius (°C)</option>
              <option value="°F">Fahrenheit (°F)</option>
            </select>
          </FormField>
        </GlassCard>

        {/* Sécurité */}
        <GlassCard style={{ gap: 14, padding: 24 }}>
          <h2 className="u-card-title">{t('settings.security')}</h2>

          <button
            type="button"
            className="u-btn outline block"
            style={{ minHeight: 44, borderRadius: 22 }}
            onClick={() => flash(t('settings.pwdSoon'))}
          >
            {t('settings.changePwd')}
          </button>
          <button
            type="button"
            className="u-btn danger block"
            style={{ minHeight: 44, borderRadius: 22 }}
            onClick={() => {
              if (window.confirm(t('settings.delConfirm'))) {
                flash(t('settings.delSoon'));
              }
            }}
          >
            {t('settings.delAccount')}
          </button>
          <p className="u-note">{t('settings.note')}</p>
        </GlassCard>
      </div>
    </>
  );
}
