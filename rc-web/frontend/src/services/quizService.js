import { api } from './api.js';

export const list = () => api.get('/quizzes');
export const create = (quiz) => api.post('/quizzes', quiz);
export const remove = (id) => api.del(`/quizzes/${id}`);
export const getQuestions = (id) => api.get(`/quizzes/${id}/questions`);
export const attempt = (id, answers) => api.post(`/quizzes/${id}/attempt`, { answers });
export const allResults = () => api.get('/results');
