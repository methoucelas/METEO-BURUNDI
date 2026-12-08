import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

// Statut du chat : moteur actif (local / llm), configuration
export const status = () => api.get('/chat/status').then(unwrap);

// Envoi d'un message : { reply, engine, conversation_id, disclaimer, ... }
export const send = ({ message, locality_id = null, conversation_id = null }) =>
  api
    .post('/chat', { message, locality_id, conversation_id })
    .then(unwrap);
