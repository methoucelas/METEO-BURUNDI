import CrudPage from '../../components/admin/CrudPage';
import { usersService } from '../../services/adminService';

// Le backend attend full_name / role / status (mot de passe : création seule)
const fields = [
  { name: 'full_name', label: 'Nom complet' },
  { name: 'email', label: 'Email', type: 'email' },
  // Requis à la création, ignoré à la modification ( CrudPage gère l'id )
  { name: 'password', label: 'Mot de passe', type: 'password' },
  // Photo de profil : aperçu + upload (après création ou à la modification)
  { name: 'photo', label: 'Photo de profil', type: 'file', optional: true },
  {
    name: 'role',
    label: 'Rôle',
    options: [
      { value: 'user', label: 'Utilisateur' },
      { value: 'admin', label: 'Admin' },
    ],
  },
  {
    name: 'status',
    label: 'Statut',
    options: [
      { value: 'active', label: 'Actif' },
      { value: 'inactive', label: 'Inactif' },
      { value: 'suspended', label: 'Suspendu' },
    ],
  },
];

export default function Users() {
  return <CrudPage title="Utilisateurs" service={usersService} fields={fields} />;
}
