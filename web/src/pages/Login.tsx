import { lazy, Suspense, useState } from 'react';
const Scene3D = lazy(() => import('../Scene3D'));
import { api, saveSession, type User } from '../api';
export default function Login() {
  const [email, setEmail] = useState('waiter@dinedesk.demo'); const [password, setPassword] = useState('Demo@12345'); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr(''); try { const r = await api<{ token: string; user: User }>('auth/login', { email, password }); saveSession(r.token, r.user); location.href = '/'; } catch (x: any) { setErr(x.message.includes('Cannot reach') ? 'Cannot reach the API. It may be waking up, try again in a minute.' : x.message); setBusy(false); } }
  return (<div className="login-wrap"><Suspense fallback={null}><Scene3D kind="dine" accent="#c2410c" /></Suspense><div className="center"><div className="logo" style={{ color: 'var(--ink)' }}><span className="mark">DD</span> DineDesk</div>
    <form className="card pad stack" onSubmit={submit}><h2 style={{ margin: 0 }}>Sign in</h2><p className="muted small" style={{ margin: 0 }}>Restaurant and cafe management: floor, orders, kitchen display, reservations, split bills. Demo password <b>Demo@12345</b>. Live demo with demo data: runs on an in-browser mock of the API, resets when the tab closes.</p>
      <div className="field"><label>Email</label><input className="input" value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div className="field"><label>Password</label><input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} /></div>
      {err && <div className="error">{err}</div>}<button className="btn" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
      <div className="row">{['owner', 'waiter', 'kitchen'].map(r => <button type="button" key={r} className="btn ghost small" onClick={() => setEmail(`${r}@dinedesk.demo`)}>{r[0].toUpperCase() + r.slice(1)}</button>)}</div></form></div></div>);
}
