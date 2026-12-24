// The ONLY place that talks to the backend. Every page uses the small helpers below.
const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'rc_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

let unauthorizedHandler = null;
export const onUnauthorized = (fn) => { unauthorizedHandler = fn; };

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function send(path, { method = 'GET', body, formData } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData; // the browser sets the multipart header by itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }

  if (!res.ok) {
    let data = {};
    try { data = await res.json(); } catch { /* reply was not JSON */ }
    // an expired token on a normal page -> log the user out
    if (res.status === 401 && token && unauthorizedHandler && !path.startsWith('/auth/login')) unauthorizedHandler();
    throw new ApiError(data.message || `Request failed (${res.status})`, res.status);
  }
  return res;
}

const json = async (path, options) => (await send(path, options)).json();

export const api = {
  get: (path) => json(path),
  post: (path, body) => json(path, { method: 'POST', body }),
  put: (path, body) => json(path, { method: 'PUT', body }),
  del: (path) => json(path, { method: 'DELETE' }),
  upload: (path, formData) => json(path, { method: 'POST', formData }),

  // Downloads a protected file (needs the login token, so we cannot use a plain <a href>)
  async download(path, fileName) {
    const res = await send(path);
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
