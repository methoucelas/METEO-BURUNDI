import CrudPage from '../../components/admin/CrudPage';
import { provincesService } from '../../services/locationService';

const fields = [{ name: 'name', label: 'Nom de la province' }];

export default function Provinces() {
  return <CrudPage title="Provinces" service={provincesService} fields={fields} />;
}
