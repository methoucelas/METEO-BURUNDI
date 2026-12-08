import { useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import { getSettings, saveSettings } from '../../services/adminService';

export default function Settings() {
  const { data, error } = useFetch(getSettings);
  const [form, setForm] = useState({ siteName: '', refreshInterval: 30 });
  const [message, setMessage] = useState('');

  useEffect(() => { if (data) setForm((f) => ({ ...f, ...data })); }, [data]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await saveSettings(form);
      setMessage('Paramètres enregistrés');
    } catch (err) {
      setMessage(err.response?.data?.message || err.message);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Paramètres</h1>
          <p className="muted">Configuration générale de la plateforme.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <form className="card form" onSubmit={submit}>
        <label>Nom du site<input name="siteName" value={form.siteName} onChange={change} /></label>
        <label>Actualisation (minutes)<input name="refreshInterval" type="number" min="1" value={form.refreshInterval} onChange={change} /></label>
        <div className="actions"><button className="btn">Enregistrer</button></div>
        {message && <p className="muted">{message}</p>}
      </form>
    </>
  );
}
