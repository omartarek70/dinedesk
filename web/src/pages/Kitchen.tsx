import { useState } from 'react';
import { api, session, usePoll } from '../api';
export default function Kitchen() {
  const role = session()!.user.role; const [rows, setRows] = useState<any[]>([]); const [station, setStation] = useState(''); const [err, setErr] = useState('');
  const load = () => api(`kitchen/tickets${station ? `?station=${station}` : ''}`).then(setRows).catch(e => setErr(e.message));
  usePoll(load, 5000);
  const move = async (i: any, status: string) => { setErr(''); try { await api(`kitchen/items/${i.id}/status`, { status }); await load(); } catch (e: any) { setErr(e.message); } };
  const next: Record<string, string> = { New: 'Preparing', Preparing: 'Ready', Ready: 'Served' }; const label: Record<string, string> = { New: 'Start', Preparing: 'Mark ready', Ready: 'Served' };
  return (<><div className="page-head"><div><h1>Kitchen display</h1><div className="muted">Open tickets, oldest first. Refreshes every 5 seconds.</div></div>
    <div className="row">{['', 'Kitchen', 'Bar'].map(s => <button key={s} className={`chip ${station === s ? 'on' : ''}`} onClick={() => { setStation(s); setTimeout(load, 0); }}>{s || 'All stations'}</button>)}</div></div>
    {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="cols">{['New', 'Preparing', 'Ready'].map(st => (<div className="col" key={st}><h3>{st} ({rows.filter(r => r.status === st).length})</h3>
      {rows.filter(r => r.status === st).map(r => (<div key={r.id} className={`ticket ${r.minutes > 20 ? 'late' : r.minutes > 10 ? 'mid' : ''}`}>
        <div className="spread"><b>{r.table}</b><span className="badge">{r.minutes} min</span></div><div style={{ fontSize: 17 }}><b>{r.qty} x {r.name}</b> <span className="muted small">{r.station}</span></div>{r.note && <div className="warn">{r.note}</div>}
        {(role !== 'Waiter' || st === 'Ready') && <button className="btn small" onClick={() => move(r, next[st])}>{label[st]}</button>}</div>))}</div>))}</div></>);
}
