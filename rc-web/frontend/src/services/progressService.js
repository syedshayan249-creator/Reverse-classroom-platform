import { api } from './api.js';

export const allStudents = () => api.get('/progress');
export const mine = () => api.get('/progress/me');
