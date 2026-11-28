import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, egp, usePoll } from '../api';
export default function Floor() {
  const nav = useNavigate(); const [tables, setTables] = useState<any[]>([]); const [pick, setPick] = useState<any>(null); const [guests, setGuests] = useState(2); const [err, setErr] = useState('');
  usePoll(() => { api('tables').then(setTables).catch(e => setErr(e.message)); }, 6000);
  async function open() { try { const o = await api('orders', { tableId: pick.id, guests }); nav(`/order/${o.id}`); } catch (e: any) { setErr(e.message); } }
  const free = tables.filter(t => t.status === 'Free').length;
  return (<><div className="page-head"><div><h1>Floor</h1><div className="muted">{free} of {tables.length} tables free. Updates every few seconds.</div></div></div>
    {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="floor">{tables.map(t => (
      <button key={t.id} className={`tbl ${t.status}`} onClick={() => t.status === 'Occupied' ? nav(`/order/${t.orderId}`) : (setGuests(Math.min(2, t.seats)), setPick(t))}>
        <div className="spread"><h3>{t.name}</h3><span className={`badge ${t.status === 'Free' ? 'green' : t.status === 'Reserved' ? 'amber' : 'purple'}`}>{t.status}</span></div>
        <div className="muted small">Seats {t.seats}</div>
        {t.status === 'Occupied' && <><div><b>{egp(t.unpaid)}</b> <span className="muted small">unpaid</span></div><div className="small muted">{t.guests} guests, {t.waiter}</div>{t.ready > 0 && <span className="badge green">{t.ready} ready to serve</span>}</>}
        {t.status === 'Reserved' && <div className="small">Held for {t.reservedFor}</div>}
      </button>))}</div>
    {pick && <div className="modal-bg" onClick={() => setPick(null)}><div className="modal" onClick={e => e.stopPropagation()} style={{ width: 380 }}>
      <header><b>Open {pick.name}</b><button className="btn ghost small" onClick={() => setPick(null)}>Close</button></header>
      <div className="body"><div className="field"><label>Guests (table seats {pick.seats})</label><input className="input" type="number" min={1} value={guests} onChange={e => setGuests(+e.target.value)} /></div>{pick.status === 'Reserved' && <div className="warn">Held for {pick.reservedFor}. Seat them from Reservations.</div>}</div>
      <footer><button className="btn" onClick={open}>Open order</button></footer></div></div>}</>);
}
