import CrudPage from '../../components/admin/CrudPage';
import useFetch from '../../hooks/useFetch';
import { communesService, localitiesService } from '../../services/locationService';

// Le backend attend commune_id (et non communeId)
export default function Localities() {
  const { data } = useFetch(communesService.list);
  const fields = [
    { name: 'name', label: 'Nom de la localité' },
    {
      name: 'commune_id',
      label: 'Commune',
      options: (data || []).map((c) => ({ value: c.id, label: c.name })),
    },
    { name: 'latitude', label: 'Latitude', type: 'number' },
    { name: 'longitude', label: 'Longitude', type: 'number' },
  ];
  return <CrudPage title="Localités" service={localitiesService} fields={fields} />;
}
