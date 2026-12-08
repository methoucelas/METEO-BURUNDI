import CrudPage from '../../components/admin/CrudPage';
import useFetch from '../../hooks/useFetch';
import { communesService, provincesService } from '../../services/locationService';

// Le backend attend province_id (et non provinceId)
export default function Communes() {
  const { data } = useFetch(provincesService.list);
  const fields = [
    { name: 'name', label: 'Nom de la commune' },
    {
      name: 'province_id',
      label: 'Province',
      options: (data || []).map((p) => ({ value: p.id, label: p.name })),
    },
  ];
  return <CrudPage title="Communes" service={communesService} fields={fields} />;
}
