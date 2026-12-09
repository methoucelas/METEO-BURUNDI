import { useState } from 'react';
import { Camera, Pencil, Plus, Trash2 } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { assetUrl } from '../../services/api';
import SafeImg from '../SafeImg';
import Modal from './Modal';

// fields : [{ name, label, type?, options?: [{value,label}], optional? }]
// type 'file'  → champ photo (aperçu + upload après création/modification)
// type 'image' → colonne tableau affichant une vignette
export default function CrudPage({ title, service, fields }) {
  const { data, error, loading, reload } = useFetch(service.list);
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState('');

  // Suppression : confirmation puis message de succes
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleted, setDeleted] = useState(null);

  const idOf = (row) => row.id ?? row._id;
  const display = (row, f) =>
    f.options?.find((o) => String(o.value) === String(row[f.name]))?.label ?? row[f.name];
  const columns = fields.filter((f) => f.type !== 'password');
  const rows = (data || []).filter((row) =>
    columns.some((f) => String(display(row, f) ?? '').toLowerCase().includes(search.toLowerCase()))
  );

  // Libelle lisible de l'element (nom complet, nom, libelle...)
  const labelOf = (row) =>
    row?.full_name || row?.name || row?.libelle || row?.label || row?.email || 'cet élément';

  // Aperçu d'une photo : objet File (nouveau choix) ou URL existante
  const previewOf = (f) => {
    const v = form?.[f.name];
    if (v instanceof File) return form[`${f.name}Preview`] || null;
    return v ? assetUrl(v) : null;
  };

  const onFile =
    (f) =>
    (e) => {
      const file = e.target.files?.[0] || null;
      setForm((prev) => ({
        ...prev,
        [f.name]: file,
        [`${f.name}Preview`]: file ? URL.createObjectURL(file) : null,
      }));
    };

  const askDelete = (row) => {
    setDeleteError('');
    setDeleting(row);
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const label = labelOf(deleting);
      await service.remove(idOf(deleting));
      setDeleting(null);
      setDeleted(label);
      reload();
    } catch (e) {
      setDeleteError(e.response?.data?.message || e.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setActionError('');

    const fileFields = fields.filter((f) => f.type === 'file');
    const body = Object.fromEntries(
      fields
        .filter((f) => f.type !== 'file')
        .map((f) => [f.name, form[f.name]])
        .filter(([, v]) => v !== undefined && v !== '')
    );

    try {
      const isEdit = !!idOf(form);
      const saved = isEdit ? await service.update(idOf(form), body) : await service.create(body);
      const id = (isEdit ? idOf(form) : null) ?? saved?.id ?? saved?._id;

      // Photo de profil : envoyée après la création / la modification
      if (id && service.uploadPhoto) {
        for (const f of fileFields) {
          if (form[f.name] instanceof File) await service.uploadPhoto(id, form[f.name]);
        }
      }

      setForm(null);
      reload();
    } catch (err) {
      setActionError(err.response?.data?.message || err.message);
      reload();
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>{title}</h1>
        <button className="btn" onClick={() => setForm({})}>
          <Plus size={15} />
          Ajouter
        </button>
      </div>
      <input className="search" placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
      {(error || actionError) && <p className="error">{error || actionError}</p>}

      {form && (
        <form className="card form" onSubmit={submit}>
          {fields.map((f) => {
            if (f.type === 'file') {
              const preview = previewOf(f);
              return (
                <label key={f.name}>
                  {f.label}
                  <span className="file-row">
                    <span className="file-thumb">
                      {preview ? (
                        <SafeImg src={preview} alt="Aperçu de la photo" />
                      ) : (
                        <Camera size={20} aria-hidden="true" />
                      )}
                    </span>
                    <input type="file" accept="image/*" onChange={onFile(f)} />
                  </span>
                  {form[f.name] instanceof File && (
                    <small className="file-name">Nouvelle photo : {form[f.name].name}</small>
                  )}
                </label>
              );
            }

            const props = {
              value: form[f.name] ?? '',
              required: !f.optional && !(f.type === 'password' && idOf(form)),
              onChange: (e) => setForm({ ...form, [f.name]: e.target.value }),
            };
            return (
              <label key={f.name}>
                {f.label}
                {f.options ? (
                  <select {...props}>
                    <option value="">-- Choisir --</option>
                    {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                  <input type={f.type || 'text'} step="any" {...props} />
                )}
              </label>
            );
          })}
          <div className="actions">
            <button className="btn">
              <Plus size={15} />
              {idOf(form) ? 'Enregistrer' : 'Enregistrer'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setForm(null)}>Annuler</button>
          </div>
        </form>
      )}

      <div className="card table-wrap">
        {loading ? <p>Chargement...</p> : (
          <table>
            <thead>
              <tr>{columns.map((f) => <th key={f.name}>{f.label}</th>)}<th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={idOf(row)}>
                  {columns.map((f) => (
                    <td key={f.name}>
                      {f.type === 'file' ? (
                        row[f.name] ? (
                          <SafeImg className="row-photo" src={assetUrl(row[f.name])} alt="" />
                        ) : (
                          <span className="muted">—</span>
                        )
                      ) : (
                        display(row, f)
                      )}
                    </td>
                  ))}
                  <td className="actions">
                    <button
                      className="btn ghost"
                      onClick={() => setForm({
                        ...row,
                        password: '',
                        // évite le format ISO complet dans un champ date
                        ...(row.date && { date: String(row.date).slice(0, 10) }),
                      })}
                    >
                      <Pencil size={14} />
                      Modifier
                    </button>
                    <button className="btn danger" onClick={() => askDelete(row)}>
                      <Trash2 size={14} />
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={columns.length + 1}>Aucune donnée</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {/* ---------- Confirmation de suppression ---------- */}
      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        variant="confirm"
        title="Confirmer la suppression"
        message={`Voulez-vous vraiment supprimer « ${deleting ? labelOf(deleting) : ''} » ? Cette action est définitive.`}
        confirmLabel="Supprimer"
        onConfirm={confirmDelete}
        busy={deleteBusy}
      >
        {deleteError && <p className="error">{deleteError}</p>}
      </Modal>

      {/* ---------- Information : supprime avec succes ---------- */}
      <Modal
        open={!!deleted}
        onClose={() => setDeleted(null)}
        variant="info"
        title="Suppression réussie"
        message={deleted ? `« ${deleted} » a été supprimé avec succès.` : ''}
      />
    </>
  );
}
