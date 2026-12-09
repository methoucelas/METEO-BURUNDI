import { useRef, useState } from 'react';
import {
  CalendarDays,
  Camera,
  Check,
  CircleCheck,
  Mail,
  Pencil,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { updateMe, uploadPhoto, deletePhoto } from '../../services/authService';
import { assetUrl } from '../../services/api';
import DotBadge from '../../components/admin/DotBadge';
import Modal from '../../components/admin/Modal';
import SafeImg from '../../components/SafeImg';

const MAX_SIZE = 5 * 1024 * 1024; // 5 Mo (limite backend)

function initials(name) {
  return (name || 'A')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const fileRef = useRef(null);

  // Modales : edition puis message de succes
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const startEdit = () => {
    setFullName(user?.full_name || '');
    setEmail(user?.email || '');
    setCurrentPwd('');
    setNewPwd('');
    setMessage('');
    setError('');
    setEditing(true);
  };

  const cancelEdit = () => {
    setFullName(user?.full_name || '');
    setEmail(user?.email || '');
    setCurrentPwd('');
    setNewPwd('');
    setError('');
    setMessage('');
    setEditing(false);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');

    const nextName = fullName.trim();
    const nextEmail = email.trim().toLowerCase();
    const emailChanged = nextEmail !== (user?.email || '').toLowerCase();

    // Côté serveur : mot de passe actuel exigé pour email ou mot de passe
    if ((emailChanged || newPwd) && !currentPwd) {
      setBusy(false);
      setError('Le mot de passe actuel est requis pour changer l’email ou le mot de passe.');
      return;
    }

    try {
      const body = { full_name: nextName };
      if (emailChanged) body.email = nextEmail;
      if (currentPwd) body.current_password = currentPwd;
      if (newPwd) body.new_password = newPwd;

      const updated = await updateMe(body);
      updateUser({ full_name: updated.full_name, email: updated.email });
      setCurrentPwd('');
      setNewPwd('');
      setEditing(false);
      setSaved(true); // modal « enregistre avec succes »
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setMessage('');
    if (!file.type.startsWith('image/')) {
      setError('Seules les images sont acceptées (JPEG, PNG, WebP ou GIF).');
      return;
    }
    if (file.size > MAX_SIZE) {
      setError('Image trop volumineuse (5 Mo maximum).');
      return;
    }

    setPhotoBusy(true);
    try {
      const updated = await uploadPhoto(file);
      updateUser({ photo: updated.photo });
      setMessage('Photo de profil mise à jour');
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setError('');
    setMessage('');
    setPhotoBusy(true);
    try {
      const updated = await deletePhoto();
      updateUser({ photo: updated.photo });
      setMessage('Photo de profil supprimée');
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const photoUrl = assetUrl(user?.photo);
  const joined = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '—';

  return (
    <>
      {/* ---------- En-tête : bouton « Modifier » à droite ---------- */}
      <div className="page-head">
        <div>
          <h1>Mon profil</h1>
          <p className="muted">Consultez vos informations personnelles.</p>
        </div>
        <button className="btn" type="button" onClick={startEdit}>
          <Pencil size={15} />
          Modifier
        </button>
      </div>

      {message && !editing && (
        <p className="success">
          <Check size={15} /> {message}
        </p>
      )}
      {error && !editing && <p className="error">{error}</p>}

      {/* ---------- Photo + identité (lecture) ---------- */}
      <div className="card photo-card">
        <div className="photo-preview">
          {photoUrl ? (
            <SafeImg src={photoUrl} alt={user?.full_name} />
          ) : (
            <span className="avatar big">{initials(user?.full_name)}</span>
          )}
        </div>

        <div className="photo-actions">
          <div className="photo-title">
            <strong>{user?.full_name}</strong>
            <DotBadge value={user?.role} />
            <DotBadge value={user?.status} />
          </div>
          <small className="muted">{user?.email}</small>
        </div>
      </div>

      {/* ---------- Informations en clair ---------- */}
      <div className="card">
        <h3>Informations</h3>
        <dl className="info-list">
          <div>
            <dt>
              <User size={14} /> Nom complet
            </dt>
            <dd>{user?.full_name}</dd>
          </div>
          <div>
            <dt>
              <Mail size={14} /> Adresse email
            </dt>
            <dd>{user?.email}</dd>
          </div>
          <div>
            <dt>
              <ShieldCheck size={14} /> Rôle
            </dt>
            <dd>
              <DotBadge value={user?.role} />
            </dd>
          </div>
          <div>
            <dt>
              <CircleCheck size={14} /> Statut
            </dt>
            <dd>
              <DotBadge value={user?.status} />
            </dd>
          </div>
          <div>
            <dt>
              <CalendarDays size={14} /> Membre depuis
            </dt>
            <dd>{joined}</dd>
          </div>
        </dl>
      </div>

      {/* ---------- Modal d'édition ---------- */}
      <Modal
        open={editing}
        onClose={cancelEdit}
        variant="form"
        title="Modifier mes informations"
      >
        {message && (
          <p className="success">
            <Check size={15} /> {message}
          </p>
        )}
        {error && <p className="error">{error}</p>}

        {/* Photo de profil dans la modale */}
        <div className="photo-card modal-photo">
          <div className="photo-preview">
            {photoUrl ? (
              <SafeImg src={photoUrl} alt={user?.full_name} />
            ) : (
              <span className="avatar big">{initials(user?.full_name)}</span>
            )}
            {photoBusy && <span className="photo-busy" aria-hidden="true" />}
          </div>
          <div className="photo-actions">
            <div className="photo-buttons">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                hidden
                onChange={pickPhoto}
              />
              <button
                type="button"
                className="btn"
                disabled={photoBusy}
                onClick={() => fileRef.current?.click()}
              >
                <Camera size={15} />
                {photoBusy ? 'Envoi...' : photoUrl ? 'Changer la photo' : 'Choisir une photo'}
              </button>
              {photoUrl && (
                <button
                  type="button"
                  className="btn danger"
                  disabled={photoBusy}
                  onClick={removePhoto}
                >
                  <Trash2 size={15} />
                  Supprimer
                </button>
              )}
            </div>
            <small className="muted">JPEG, PNG, WebP ou GIF · 5 Mo maximum</small>
          </div>
        </div>

        <form className="form" onSubmit={saveProfile}>
          <label>
            Nom complet
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              minLength={3}
              required
            />
          </label>
          <label>
            Adresse email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Mot de passe actuel (requis pour email / mot de passe)
            <input
              type="password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <label>
            Nouveau mot de passe (min. 8 caractères — laisser vide pour ne pas changer)
            <input
              type="password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              autoComplete="new-password"
              minLength={8}
            />
          </label>
          <div className="actions">
            <button className="btn" type="submit" disabled={busy}>
              <Save size={15} />
              {busy ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button className="btn ghost" type="button" onClick={cancelEdit} disabled={busy}>
              Annuler
            </button>
          </div>
        </form>
      </Modal>

      {/* ---------- Modal info : enregistre avec succes ---------- */}
      <Modal
        open={saved}
        onClose={() => setSaved(false)}
        variant="info"
        title="Profil mis à jour"
        message="Les modifications sont enregistrées avec succès."
      />
    </>
  );
}
