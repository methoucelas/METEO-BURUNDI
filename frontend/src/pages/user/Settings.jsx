import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FormField from '../../components/user/FormField';
import GlassCard from '../../components/user/GlassCard';
import Modal from '../../components/user/Modal';
import { useAuth } from '../../context/AuthContext';
import { useUserPrefs } from '../../context/UserPrefsContext';
import { deleteMe, updateMe } from '../../services/authService';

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
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [notifyWeb, setNotifyWeb] = useState(DEFAULTS.notifyWeb);
  const [notifyEmail, setNotifyEmail] = useState(DEFAULTS.notifyEmail);
  const [quietStart, setQuietStart] = useState(DEFAULTS.quietStart);
  const [quietEnd, setQuietEnd] = useState(DEFAULTS.quietEnd);
  const [msg, setMsg] = useState('');

  // Modal changement de mot de passe
  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdErr, setPwdErr] = useState('');

  // Modal suppression de compte
  const [delOpen, setDelOpen] = useState(false);
  const [delPwd, setDelPwd] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState('');

  const flash = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3000);
  };

  const apiError = (err) => err.response?.data?.message || 'Une erreur est survenue, réessayez.';

  /* ---------- Changement de mot de passe ---------- */
  const openPwd = () => {
    setPwdForm({ current: '', next: '', confirm: '' });
    setPwdErr('');
    setPwdOpen(true);
  };

  const submitPwd = async (e) => {
    e.preventDefault();
    setPwdErr('');
    if (pwdForm.next !== pwdForm.confirm) {
      setPwdErr(t('settings.pwdMismatch'));
      return;
    }
    setPwdBusy(true);
    try {
      await updateMe({ current_password: pwdForm.current, new_password: pwdForm.next });
      setPwdOpen(false);
      flash(t('settings.pwdChanged'));
    } catch (err) {
      setPwdErr(apiError(err));
    } finally {
      setPwdBusy(false);
    }
  };

  /* ---------- Suppression du compte ---------- */
  const openDel = () => {
    setDelPwd('');
    setDelErr('');
    setDelOpen(true);
  };

  const submitDel = async (e) => {
    e.preventDefault();
    setDelErr('');
    setDelBusy(true);
    try {
      await deleteMe(delPwd);
      logout();
      navigate('/admin/login');
    } catch (err) {
      setDelErr(apiError(err));
      setDelBusy(false);
    }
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
            onClick={openPwd}
          >
            {t('settings.changePwd')}
          </button>
          <button
            type="button"
            className="u-btn danger block"
            style={{ minHeight: 44, borderRadius: 22 }}
            onClick={openDel}
          >
            {t('settings.delAccount')}
          </button>
          <p className="u-note">{t('settings.note')}</p>
        </GlassCard>
      </div>

      {/* ---------- Modal : changement de mot de passe ---------- */}
      <Modal
        open={pwdOpen}
        onClose={() => setPwdOpen(false)}
        title={t('settings.changePwd')}
        footer={
          <div className="u-modal-actions">
            <button type="button" className="u-btn outline" onClick={() => setPwdOpen(false)}>
              {t('settings.cancel')}
            </button>
            <button type="submit" form="pwd-form" className="u-btn" disabled={pwdBusy}>
              {pwdBusy ? '…' : t('settings.save')}
            </button>
          </div>
        }
      >
        <form id="pwd-form" className="u-col" onSubmit={submitPwd}>
          <FormField label={t('settings.currentPwd')}>
            <input
              type="password"
              value={pwdForm.current}
              onChange={(e) => setPwdForm((f) => ({ ...f, current: e.target.value }))}
              autoComplete="current-password"
              required
            />
          </FormField>
          <FormField label={t('settings.newPwd')}>
            <input
              type="password"
              value={pwdForm.next}
              onChange={(e) => setPwdForm((f) => ({ ...f, next: e.target.value }))}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </FormField>
          <FormField label={t('settings.confirmPwd')}>
            <input
              type="password"
              value={pwdForm.confirm}
              onChange={(e) => setPwdForm((f) => ({ ...f, confirm: e.target.value }))}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </FormField>
          {pwdErr && (
            <p className="u-photo-err" role="alert">
              {pwdErr}
            </p>
          )}
        </form>
      </Modal>

      {/* ---------- Modal : suppression du compte ---------- */}
      <Modal
        open={delOpen}
        onClose={() => setDelOpen(false)}
        title={t('settings.delAccount')}
        footer={
          <div className="u-modal-actions">
            <button type="button" className="u-btn outline" onClick={() => setDelOpen(false)}>
              {t('settings.cancel')}
            </button>
            <button type="submit" form="del-form" className="u-btn danger" disabled={delBusy}>
              {delBusy ? '…' : t('settings.delAccount')}
            </button>
          </div>
        }
      >
        <form id="del-form" className="u-col" onSubmit={submitDel}>
          <p className="u-note">{t('settings.delConfirm')}</p>
          <FormField label={t('settings.currentPwd')}>
            <input
              type="password"
              value={delPwd}
              onChange={(e) => setDelPwd(e.target.value)}
              autoComplete="current-password"
              required
            />
          </FormField>
          {delErr && (
            <p className="u-photo-err" role="alert">
              {delErr}
            </p>
          )}
        </form>
      </Modal>
    </>
  );
}
