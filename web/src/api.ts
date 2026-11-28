import { MOCK, mockCall } from './mock';
export const API = (import.meta as any).env?.VITE_API_URL ??
  (['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://127.0.0.1:5056' : 'https://dinedesk-api.example.invalid');
export type Role = 'Owner' | 'Waiter' | 'Kitchen';
export type User = { id: number; email: string; fullName: string; role: Role };
export const session = () => { const t = localStorage.getItem('dd.token'), u = localStorage.getItem('dd.user'); return t && u ? { token: t, user: JSON.parse(u) as User } : null; };
export const saveSession = (t: string, u: User) => { localStorage.setItem('dd.token', t); localStorage.setItem('dd.user', JSON.stringify(u)); };
export const logout = () => { localStorage.removeItem('dd.token'); localStorage.removeItem('dd.user'); location.href = '/login'; };
export async function api<T = any>(path: string, body?: unknown, method?: string): Promise<T> {
  const s = session(); let res: Response;
  if (MOCK) {
    const m = await mockCall(method ?? (body !== undefined ? 'POST' : 'GET'), path, body as any, s?.token ?? null);
    if (!m.ok) { if (m.status === 401 && s) logout(); throw new Error(m.message); }
    return m.data as T;
  }
  try {
    res = await fetch(`${API}/api/${path}`, { method: method ?? (body !== undefined ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', ...(s ? { Authorization: `Bearer ${s.token}` } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Cannot reach the server.'); }
  if (res.status === 401 && s) logout();
  const text = await res.text(); const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message ?? (res.status === 403 ? 'Not allowed for your role.' : `Request failed (${res.status})`));
  return data as T;
}
export const egp = (n: number) => `${(Math.round(n * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })} EGP`;
export const SERVICE = 0.12, TAX = 0.14;
import { useEffect, useRef } from 'react';
export function usePoll(fn: () => void, ms: number) { const f = useRef(fn); f.current = fn; useEffect(() => { f.current(); const t = setInterval(() => f.current(), ms); return () => clearInterval(t); }, [ms]); }
