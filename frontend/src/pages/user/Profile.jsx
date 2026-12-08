import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, MapPin, Pencil, User } from 'lucide-react';
import FormField from '../../components/user/FormField';
import Modal from '../../components/user/Modal';
import { useAuth } from '../../context/AuthContext';
import { useUserPrefs } from '../../context/UserPrefsContext';
import { assetUrl } from '../../services/api';

/** Profil en lecture seule + bouton d'édition ouvrant un modal. */
export default function Profile() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const { locality, localities, setLocality, localityLabel } = useUserPrefs();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.full_name || '',
    email: user?.email || '',
    localityId: locality?.id ?? null,
  });

  const fullName = user?.full_name || '—';
  const email = user?.email || '—';
  const place = locality ? `${locality.name}, ${locality.commune} · ${locality.province}` : localityLabel;
  const photo = assetUrl(user?.photo);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  /** Ouvre le modal pré-rempli avec les valeurs actuelles. */
  const openEdit = () => {
    setForm({
      fullName: user?.full_name || '',
      email: user?.email || '',
      localityId: locality?.id ?? null,
    });
    setOpen(true);
  };

  /** Enregistre les modifications puis revient à l'accueil. */
  const save = (e) => {
    e.preventDefault();
    updateUser({ full_name: form.fullName.trim(), email: form.email.trim() });
    if (form.localityId) setLocality(Number(form.localityId));
    setOpen(false);
    navigate('/user');
  };

  return (
    <>
      <div className="u-page-head">
        <h1>Profil</h1>
      </div>

      {/* Aperçu : photo + nom, e-mail et localisation */}
      <div className="u-profile">
        {photo ? (
          <img className="u-profile-photo" src={photo} alt={fullName} />
        ) : (
          <span className="u-profile-photo placeholder" aria-hidden="true">
            <User size={48} />
          </span>
        )}

        <h2 className="u-profile-name">{fullName}</h2>

        <div className="u-profile-meta">
          <span>
            <Mail size={16} aria-hidden="true" />
            {email}
          </span>
          <span>
            <MapPin size={16} aria-hidden="true" />
            {place}
          </span>
        </div>

        <button type="button" className="u-btn" style={{ marginTop: 10 }} onClick={openEdit}>
          <Pencil size={16} aria-hidden="true" />
          Modifier mon profil
        </button>
      </div>

      {/* ---------- Modal d'édition ---------- */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Modifier mon profil"
        footer={
          <div className="u-modal-actions">
            <button type="button" className="u-btn outline" onClick={() => setOpen(false)}>
              Annuler
            </button>
            <button type="submit" form="profile-form" className="u-btn">
              Enregistrer
            </button>
          </div>
        }
      >
        <form id="profile-form" className="u-col" onSubmit={save}>
          <FormField label="Nom complet">
            <input value={form.fullName} onChange={set('fullName')} minLength={3} required />
          </FormField>
          <FormField label="E-mail">
            <input type="email" value={form.email} onChange={set('email')} required />
          </FormField>
          <FormField label="Localité principale">
            <select
              value={form.localityId ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, localityId: Number(e.target.value) }))}
            >
              {localities.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}, {l.commune} · {l.province}
                </option>
              ))}
            </select>
          </FormField>
        </form>
      </Modal>
    </>
  );
}
