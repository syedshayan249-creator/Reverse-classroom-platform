import { api } from './api.js';

export const list = () => api.get('/assignments');
// formData: title, description, dueDate, maxMarks and an optional "file"
export const create = (formData) => api.upload('/assignments', formData);
export const remove = (id) => api.del(`/assignments/${id}`);
export const submit = (id, formData) => api.upload(`/assignments/${id}/submit`, formData);
export const submissions = (id) => api.get(`/assignments/${id}/submissions`);
export const grade = (submissionId, marks, feedback) => api.put(`/assignments/submissions/${submissionId}/grade`, { marks, feedback });

// Downloads (protected - the login token is sent automatically)
export const downloadAttachment = (id, name) => api.download(`/assignments/${id}/attachment`, name);
export const downloadMySubmission = (id, name) => api.download(`/assignments/${id}/my-submission/file`, name);
export const downloadSubmissionFile = (submissionId, name) => api.download(`/assignments/submissions/${submissionId}/file`, name);
