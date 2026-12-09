import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Mail, MapPin, Pencil, Trash2, User } from 'lucide-react';
import FormField from '../../components/user/FormField';
import Modal from '../../components/user/Modal';
import SafeImg from '../../components/SafeImg';
import { useAuth } from '../../context/AuthContext';
import { useUserPrefs } from '../../context/UserPrefsContext';
import { assetUrl } from '../../services/api';
import { deletePhoto, updateMe, uploadPhoto } from '../../services/authService';

const MAX_SIZE = 5 * 1024 * 1024; // 5 Mo (limite backend multer)

/** Profil en lecture seule + bouton d'édition ouvrant un modal (infos + photo). */
export default function Profile() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const { locality, localities, setLocality, localityLabel } = useUserPrefs();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.full_name || '',
    email: user?.email || '',
    localityId: locality?.id ?? null,
    currentPwd: '', // exigé par le backend si l'e-mail change
  });
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState('');

  // Photo de profil (upload / suppression)
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const [photoErr, setPhotoErr] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null); // apercu d'un nouveau choix
  const fileRef = useRef(null);

  const fullName = user?.full_name || '—';
  const email = user?.email || '—';
  const place = locality ? `${locality.name}, ${locality.commune} · ${locality.province}` : localityLabel;
  const photo = photoPreview || assetUrl(user?.photo);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  /** Ouvre le modal pré-rempli avec les valeurs actuelles. */
  const openEdit = () => {
    setForm({
      fullName: user?.full_name || '',
      email: user?.email || '',
      localityId: locality?.id ?? null,
      currentPwd: '',
    });
    setPhotoMsg('');
    setPhotoErr('');
    setPhotoPreview(null);
    setSaveErr('');
    setOpen(true);
  };

  const emailChanged = form.email.trim() !== (user?.email || '');

  /** Enregistre les modifications côté API (PUT /auth/me), puis local. */
  const save = async (e) => {
    e.preventDefault();
    setSaveErr('');

    const body = { full_name: form.fullName.trim() };
    if (emailChanged) {
      body.email = form.email.trim();
      body.current_password = form.currentPwd;
    }

    setSaving(true);
    try {
      const updated = await updateMe(body);
      updateUser({ full_name: updated.full_name, email: updated.email });
      if (form.localityId) setLocality(Number(form.localityId));
      setOpen(false);
      navigate('/user');
    } catch (err) {
      setSaveErr(err.response?.data?.message || 'Enregistrement impossible, réessayez.');
    } finally {
      setSaving(false);
    }
  };

  /** Choix d'une nouvelle photo : validation puis envoi immédiat. */
  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoMsg('');
    setPhotoErr('');
    if (!file.type.startsWith('image/')) {
      setPhotoErr('Seules les images sont acceptées (JPEG, PNG, WebP ou GIF).');
      return;
    }
    if (file.size > MAX_SIZE) {
      setPhotoErr('Image trop volumineuse (5 Mo maximum).');
      return;
    }

    setPhotoBusy(true);
    try {
      const updated = await uploadPhoto(file);
      setPhotoPreview(assetUrl(updated.photo));
      updateUser({ photo: updated.photo });
      setPhotoMsg('Photo de profil mise à jour');
    } catch (err) {
      setPhotoErr(err.response?.data?.message || err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  /** Supprime la photo de profil (aperçu + bouton en-tête mis à jour). */
  const removePhoto = async () => {
    setPhotoMsg('');
    setPhotoErr('');
    setPhotoBusy(true);
    try {
      const updated = await deletePhoto();
      setPhotoPreview(null);
      updateUser({ photo: updated.photo });
      setPhotoMsg('Photo de profil supprimée');
    } catch (err) {
      setPhotoErr(err.response?.data?.message || err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <>
      <div className="u-page-head">
        <h1>Profil</h1>
      </div>

      {/* Aperçu : photo + nom, e-mail et localisation */}
      <div className="u-profile">
        {photo ? (
          <SafeImg className="u-profile-photo" src={photo} alt={fullName} />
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

      {/* ---------- Modal d'édition (infos + photo) ---------- */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Modifier mon profil"
        footer={
          <div className="u-modal-actions">
            <button type="button" className="u-btn outline" onClick={() => setOpen(false)}>
              Annuler
            </button>
            <button type="submit" form="profile-form" className="u-btn" disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        }
      >
        {/* Photo de profil dans la modale */}
        <div className="u-photo-edit">
          <span className="u-profile-photo sm" aria-hidden="true">
            {photo ? <SafeImg src={photo} alt="" /> : <User size={30} />}
          </span>
          <div className="u-photo-actions">
            <div className="u-photo-btns">
              <button
                type="button"
                className="u-btn outline sm"
                disabled={photoBusy}
                onClick={() => fileRef.current?.click()}
              >
                <Camera size={15} aria-hidden="true" />
                {photoBusy ? 'Envoi…' : user?.photo ? 'Changer la photo' : 'Ajouter une photo'}
              </button>
              {user?.photo && (
                <button
                  type="button"
                  className="u-btn ghost sm"
                  disabled={photoBusy}
                  onClick={removePhoto}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Supprimer
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="u-sr-only"
              onChange={pickPhoto}
            />
            <small className="u-note">JPEG, PNG, WebP ou GIF · 5 Mo maximum.</small>
            {photoMsg && <small className="u-photo-ok" role="status">{photoMsg}</small>}
            {photoErr && <small className="u-photo-err" role="alert">{photoErr}</small>}
          </div>
        </div>

        <form id="profile-form" className="u-col" onSubmit={save}>
          <FormField label="Nom complet">
            <input value={form.fullName} onChange={set('fullName')} minLength={3} required />
          </FormField>
          <FormField label="E-mail">
            <input type="email" value={form.email} onChange={set('email')} required />
          </FormField>
          {/* Le backend exige le mot de passe actuel pour changer l'e-mail */}
          {emailChanged && (
            <FormField label="Mot de passe actuel (requis pour changer l’e-mail)">
              <input
                type="password"
                value={form.currentPwd}
                onChange={set('currentPwd')}
                autoComplete="current-password"
                required
              />
            </FormField>
          )}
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
          {saveErr && (
            <p className="u-photo-err" role="alert">
              {saveErr}
            </p>
          )}
        </form>
      </Modal>
    </>
  );
}
