import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, usePoll } from '../api';
const hhmm = (s: string) => new Date(s.endsWith('Z') ? s : s + 'Z').toISOString().slice(11, 16);
export default function Reservations() {
  const nav = useNavigate(); const [list, setList] = useState<any[]>([]); const [tables, setTables] = useState<any[]>([]); const [err, setErr] = useState(''); const [seat, setSeat] = useState<any>(null);
  const [f, setF] = useState({ name: '', phone: '', party: 2, time: '20:00', note: '' });
  const load = () => { api('reservations').then(setList).catch(e => setErr(e.message)); api('tables').then(setTables); }; usePoll(load, 10000);
  async function create(e: React.FormEvent) { e.preventDefault(); setErr(''); try { const at = `${new Date().toISOString().slice(0, 10)}T${f.time}:00Z`; await api('reservations', { name: f.name, phone: f.phone, party: f.party, at, note: f.note }); setF({ ...f, name: '', phone: '', note: '' }); load(); } catch (x: any) { setErr(x.message); } }
  async function doSeat(t: any) { try { const r = await api(`reservations/${seat.id}/seat`, { tableId: t.id }); nav(`/order/${r.orderId}`); } catch (x: any) { setErr(x.message); setSeat(null); } }
  return (<><div className="page-head"><div><h1>Reservations today</h1><div className="muted">Times are shown in UTC in this demo.</div></div></div>{err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="two"><div className="card table-wrap"><table className="grid"><thead><tr><th>Time</th><th>Guest</th><th>Party</th><th>Status</th><th /></tr></thead><tbody>
      {list.map(r => <tr key={r.id}><td>{hhmm(r.at)}</td><td><b>{r.name}</b><div className="small muted">{r.phone}{r.note ? ` · ${r.note}` : ''}</div></td><td>{r.party}</td><td><span className={`badge ${r.status === 'Booked' ? 'amber' : r.status === 'Seated' ? 'green' : 'red'}`}>{r.status}{r.table ? ` · ${r.table}` : ''}</span></td>
        <td className="row">{r.status === 'Booked' && <><button className="btn small" onClick={() => setSeat(r)}>Seat</button><button className="btn ghost small" onClick={async () => { await api(`reservations/${r.id}/cancel`, {}); load(); }}>Cancel</button></>}</td></tr>)}
      {list.length === 0 && <tr><td colSpan={5} className="muted">No reservations today.</td></tr>}</tbody></table></div>
      <form className="card pad stack" onSubmit={create}><b>New reservation</b>
        <div className="field"><label>Name</label><input className="input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
        <div className="field"><label>Phone</label><input className="input" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></div>
        <div className="row"><div className="field" style={{ flex: 1 }}><label>Party</label><input className="input" type="number" min={1} value={f.party} onChange={e => setF({ ...f, party: +e.target.value })} /></div><div className="field" style={{ flex: 1 }}><label>Time (UTC)</label><input className="input" type="time" value={f.time} onChange={e => setF({ ...f, time: e.target.value })} /></div></div>
        <div className="field"><label>Note</label><input className="input" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></div><button className="btn">Book table</button></form></div>
    {seat && <div className="modal-bg" onClick={() => setSeat(null)}><div className="modal" onClick={e => e.stopPropagation()} style={{ width: 420 }}><header><b>Seat {seat.name} (party of {seat.party})</b><button className="btn ghost small" onClick={() => setSeat(null)}>Close</button></header>
      <div className="body">{tables.filter(t => t.status !== 'Occupied' && t.seats >= seat.party).map(t => <button key={t.id} className="btn ghost" onClick={() => doSeat(t)}>{t.name}, seats {t.seats} {t.status === 'Reserved' ? '(held)' : ''}</button>)}{tables.filter(t => t.status !== 'Occupied' && t.seats >= seat.party).length === 0 && <div className="warn">No free table fits this party right now.</div>}</div></div></div>}</>);
}
