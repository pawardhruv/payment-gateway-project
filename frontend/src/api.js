const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const ORIGIN = API.replace(/\/api$/, '');   // http://localhost:5000

export function imageSrc(path) {
  if (!path) return '';
  return path.startsWith('/uploads') ? ORIGIN + path : path;
}

export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}