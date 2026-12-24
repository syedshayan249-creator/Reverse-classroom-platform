import { api } from './api.js';

export const list = () => api.get('/materials');
export const upload = (formData) => api.upload('/materials', formData);
export const remove = (id) => api.del(`/materials/${id}`);
export const download = (id, name) => api.download(`/materials/${id}/download`, name);
