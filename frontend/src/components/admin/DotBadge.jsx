const TONES = {
  // statuts
  active: 's-green',
  inactive: 's-gray',
  suspended: 's-red',
  // rôles
  admin: 's-blue',
  user: 's-teal',
  // sévérités d'alerte
  danger: 's-red',
  warning: 's-amber',
  info: 's-blue',
};

const LABELS = {
  active: 'Actif',
  inactive: 'Inactif',
  suspended: 'Suspendu',
  admin: 'Admin',
  user: 'Utilisateur',
};

/** Pastille de statut avec point coloré (style maquette "Schedule"). */
export default function DotBadge({ value, label }) {
  const tone = TONES[value] || 's-gray';
  return <span className={`status ${tone}`}>{label || LABELS[value] || value}</span>;
}
