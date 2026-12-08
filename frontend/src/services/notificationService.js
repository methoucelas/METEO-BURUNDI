import api from './api';

// Liste des notifications : renvoie { items, meta }
export const list = async ({ unread = false, limit = 30, offset = 0 } = {}) => {
  const res = await api.get('/notifications', {
    params: { unread: unread ? '1' : '0', limit, offset },
  });
  return { items: res.data?.data ?? [], meta: res.data?.meta ?? {} };
};

// Scan des abonnements : { scanned, created, alerts }
export const scan = () => api.post('/notifications/scan').then((r) => r.data?.data);

export const markRead = (id) => api.post(`/notifications/${id}/read`).then((r) => r.data);

export const markAllRead = () =>
  api.post('/notifications/read-all').then((r) => r.data?.data);

// Abonnements : { items, meta }
export const subscriptions = async () => {
  const res = await api.get('/notifications/subscriptions');
  return { items: res.data?.data ?? [], meta: res.data?.meta ?? {} };
};

export const subscribe = (localityId) =>
  api.post(`/notifications/subscribe/${localityId}`).then((r) => r.data);

export const unsubscribe = (localityId) =>
  api.delete(`/notifications/subscribe/${localityId}`).then((r) => r.data);
