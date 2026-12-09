import { NavLink, useNavigate } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import { getStats, usersService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import Panel from '../../components/admin/Panel';
import Donut from '../../components/admin/Donut';
import DotBadge from '../../components/admin/DotBadge';
import { ArrowRight, Bell, Building2, Map, ShieldCheck, User, Users } from 'lucide-react';
import { assetUrl } from '../../services/api';
import SafeImg from '../../components/SafeImg';

const tiles = [
  ['users', 'Utilisateurs', User, 'blue'],
  ['admins', 'Administrateurs', ShieldCheck, 'indigo'],
  ['notifications', 'Notifications', Bell, 'purple'],
];

export default function Dashboard() {
  const { data: stats, error } = useFetch(getStats);
  const { data: users } = useFetch(usersService.list);
  const { user } = useAuth();
  const navigate = useNavigate();

  const firstName = (user?.full_name || 'Admin').split(' ')[0];
  const recent = (users || []).slice(0, 5);

  const total = stats?.users || 0;
  const activePct = total ? Math.round(((stats?.active_users || 0) / total) * 100) : 0;
  const adminPct = total ? Math.round(((stats?.admins || 0) / total) * 100) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Bonjour, {firstName} </h1>
          <p className="muted">Voici l'état de la plateforme aujourd'hui.</p>
        </div>
        {stats?.api && (
          <span className={`badge ${stats.api === 'ok' ? 'ok' : 'danger'}`}>API {stats.api}</span>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {/* ---------- Ligne 1 : carte vedette + donuts ---------- */}
      <div className="dash-grid" style={{ marginTop: 16,marginBottom:16 }}>
        <div className="card featured">
          <h3>Vue d'ensemble</h3>
          <div className="hero-line">
            <span className="big">{stats?.localities ?? '—'}</span>
            <span className="big-label">localités couvertes</span>
          </div>
          <div className="chips">
            <span className="chip">
              <Map size={13} /> {stats?.provinces ?? '—'} provinces
            </span>
            <span className="chip">
              <Building2 size={13} /> {stats?.communes ?? '—'} communes
            </span>
            <span className="chip">
              <Users size={13} /> {stats?.users ?? '—'} utilisateurs
            </span>
          </div>
          <div className="progress">
            <small>
              Comptes actifs : {stats?.active_users ?? 0} / {total}
            </small>
            <div className="bar">
              <i style={{ width: `${activePct}%` }} />
            </div>
          </div>
          <div className="foot">
            <span>Données Open-Meteo</span>
            <span>
              {stats?.generated_at
                ? new Date(stats.generated_at).toLocaleString('fr-FR')
                : ''}
            </span>
          </div>
        </div>

        <div className="card donut-card">
          <h3>Comptes actifs</h3>
          <div className="row">
            <Donut percent={activePct} color="#0d9488" title="Comptes actifs" />
            <div className="legend">
              <strong>{stats?.active_users ?? '—'}</strong> comptes actifs
              <br />
              sur <strong>{total}</strong> utilisateurs
              <br />
              <span className="muted">Taux d'activité global</span>
            </div>
          </div>
        </div>

        <div className="card donut-card">
          
          <h3>Administrateurs</h3>
          <div className="row">
            <Donut percent={adminPct} color="#f59e0b" title="Administrateurs" />
            <div className="legend">
              <strong>{stats?.admins ?? '—'}</strong> administrateurs
              <br />
              sur <strong>{total}</strong> utilisateurs
              <br />
              <span className="muted">Répartition des rôles</span>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Ligne 2 : tuiles chiffres ---------- */}
      <div className="grid">
        {tiles.map(([key, label, Icon, color]) => (
          <div className="card stat" key={key}>
            <div className="stat-top">
              <span className={`tile ${color}`}>
                <Icon size={20} />
              </span>
              <span>{label}</span>
            </div>
            <strong>{stats?.[key] ?? '—'}</strong>
            <small>&nbsp;</small>
          </div>
        ))}
        <div className="card stat">
          <div className="stat-top">
            <span className="tile sky">
              <Users size={20} />
            </span>
            <span>Communes &amp; Provinces</span>
          </div>
          <strong>
            {stats?.communes ?? '—'} / {stats?.provinces ?? '—'}
          </strong>
          <small>communes / provinces</small>
        </div>
      </div>

      {/* ---------- Ligne 3 : table des derniers utilisateurs ---------- */}
      <Panel
        title="Derniers utilisateurs"
        actions={
          <button className="btn ghost" onClick={() => navigate('/admin/users')}>
            Voir tout <ArrowRight size={15} />
          </button>
        }
      >
        {recent.length === 0 ? (
          <p className="muted">Aucun utilisateur à afficher.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Créé le</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        {assetUrl(u.photo) ? (
                          <SafeImg className="avatar" src={assetUrl(u.photo)} alt="" />
                        ) : (
                          <span className="avatar">
                            {(u.full_name || u.email || '?')
                              .split(' ')
                              .map((w) => w[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase()}
                          </span>
                        )}
                        <div>
                          <strong>{u.full_name}</strong>
                          <small>{u.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <DotBadge value={u.role} />
                    </td>
                    <td>
                      <DotBadge value={u.status} />
                    </td>
                    <td>{u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                    <td>
                      <NavLink className="btn ghost" to="/admin/users">
                        Gérer
                      </NavLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
