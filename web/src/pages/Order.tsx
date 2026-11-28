import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, egp, SERVICE, session, TAX, usePoll } from '../api';
const tone: Record<string, string> = { New: 'amber', Preparing: 'purple', Ready: 'green', Served: '' };
export default function Order() {
  const { id } = useParams(); const nav = useNavigate(); const role = session()!.user.role;
  const [o, setO] = useState<any>(null); const [menu, setMenu] = useState<any[]>([]); const [cat, setCat] = useState('All'); const [note, setNote] = useState(''); const [err, setErr] = useState(''); const [pay, setPay] = useState(false);
  const load = () => api(`orders/${id}`).then(setO).catch(e => setErr(e.message));
  useEffect(() => { api('menu').then(setMenu); }, []); usePoll(load, 5000);
  const wrap = async (f: () => Promise<any>) => { setErr(''); try { const r = await f(); if (r?.items) setO(r); else await load(); } catch (e: any) { setErr(e.message); } };
  const add = (m: any) => wrap(() => api(`orders/${id}/items`, { menuItemId: m.id, qty: 1, note }).then(r => { setNote(''); return r; }));
  if (!o) return <div className="muted">{err || 'Loading...'}</div>;
  const cats = ['All', ...Array.from(new Set(menu.map(m => m.category)))];
  return (<><div className="page-head"><div><h1>{o.tableName} <span className={`badge ${o.status === 'Open' ? 'purple' : ''}`}>{o.status}</span></h1><div className="muted">{o.guests} guests, waiter {o.waiterName}</div></div><Link to="/floor" className="btn ghost small">Back to floor</Link></div>
    {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="pos"><div>
      <div className="chips">{cats.map(c => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="field" style={{ marginBottom: 12 }}><input className="input" placeholder="Note for the next item (for example: no onion)" value={note} onChange={e => setNote(e.target.value)} /></div>
      <div className="grid-p">{menu.filter(m => cat === 'All' || m.category === cat).map(m => (
        <button key={m.id} className="tile" disabled={!m.available} onClick={() => add(m)}><b>{m.name}</b><span className="muted small">{m.category} · {m.station}</span><span>{egp(m.price)}</span>{!m.available && <span className="badge red">Sold out</span>}</button>))}</div>
    </div>
    <div className="card pad"><div className="spread"><b>Ticket</b><span className="muted small">#{o.id}</span></div>
      {o.items.length === 0 && <p className="muted">No items yet. Tap a dish to add it.</p>}
      {o.items.map((i: any) => (<div key={i.id} className="cart-line"><div><b>{i.qty} x {i.name}</b>{i.note && <div className="small muted">{i.note}</div>}<div className="row" style={{ gap: 6, marginTop: 4 }}><span className={`badge ${i.paid ? 'green' : tone[i.status]}`}>{i.paid ? 'Paid' : i.status}</span>
        {!i.paid && i.status === 'Ready' && <button className="btn small" onClick={() => wrap(() => api(`kitchen/items/${i.id}/status`, { status: 'Served' }))}>Mark served</button>}
        {!i.paid && i.status === 'New' && <button className="btn ghost small" onClick={() => wrap(() => api(`orders/${id}/items/${i.id}`, undefined, 'DELETE'))}>Remove</button>}</div></div><span>{egp(i.price * i.qty)}</span><span /></div>))}
      <div className="sum" style={{ marginTop: 12 }}><span>Subtotal</span><span>{egp(o.subtotal)}</span><span className="muted">Unpaid (before service and tax)</span><span className="t">{egp(o.unpaid)}</span></div>
      {o.payments.length > 0 && <div className="small muted" style={{ marginTop: 8 }}>{o.payments.length} payment(s) taken: {egp(o.payments.reduce((s: number, p: any) => s + p.total, 0))}</div>}
      {o.status === 'Open' && role !== 'Kitchen' && <button className="btn block" style={{ marginTop: 14 }} disabled={o.unpaid === 0} onClick={() => setPay(true)}>Take payment</button>}
      {o.status === 'Closed' && <div className="ok" style={{ marginTop: 12 }}>Order closed. <button className="btn ghost small" onClick={() => nav('/floor')}>Floor</button></div>}</div></div>
    {pay && <PayModal o={o} role={role} onClose={() => setPay(false)} onDone={() => { setPay(false); load(); }} />}</>);
}
function PayModal({ o, role, onClose, onDone }: any) {
  const unpaid = o.items.filter((i: any) => !i.paid); const [sel, setSel] = useState<number[]>(unpaid.map((i: any) => i.id)); const [method, setMethod] = useState('Card'); const [pct, setPct] = useState(0); const [err, setErr] = useState(''); const [done, setDone] = useState<any>(null);
  const net = unpaid.filter((i: any) => sel.includes(i.id)).reduce((s: number, i: any) => s + i.price * i.qty, 0); const disc = Math.round(net * pct) / 100; const base = net - disc; const svc = Math.round(base * SERVICE * 100) / 100; const tax = Math.round(base * TAX * 100) / 100;
  async function go() { try { const r = await api(`orders/${o.id}/pay`, { method, itemIds: sel, discountPercent: pct }); setDone(r); } catch (e: any) { setErr(e.message); } }
  if (done) return <div className="modal-bg"><div className="modal" style={{ width: 400 }}><header><b>Payment taken</b></header><div className="body"><div className="ok">{egp(done.payment.total)} by {done.payment.method}. {done.orderClosed ? 'Order closed.' : `${egp(done.remaining)} still unpaid on the table.`}</div></div><footer><button className="btn" onClick={onDone}>Done</button></footer></div></div>;
  return (<div className="modal-bg" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}><header><b>Take payment, split by item</b><button className="btn ghost small" onClick={onClose}>Close</button></header><div className="body">
    <div className="muted small">Tick the items this guest pays for. Leave the rest for the next payment.</div>
    {unpaid.map((i: any) => <label key={i.id} className="spread"><span className="row"><input type="checkbox" checked={sel.includes(i.id)} onChange={e => setSel(e.target.checked ? [...sel, i.id] : sel.filter(x => x !== i.id))} /> {i.qty} x {i.name}</span><span>{egp(i.price * i.qty)}</span></label>)}
    <div className="row"><div className="field" style={{ flex: 1 }}><label>Method</label><select className="input" value={method} onChange={e => setMethod(e.target.value)}><option>Card</option><option>Cash</option></select></div>
      <div className="field" style={{ flex: 1 }}><label>Discount % ({role === 'Owner' ? 'owner: up to 100' : 'waiter: up to 10'})</label><input className="input" type="number" min={0} max={100} value={pct} onChange={e => setPct(+e.target.value)} /></div></div>
    <div className="sum"><span>Items</span><span>{egp(net)}</span><span>Discount</span><span>-{egp(disc)}</span><span>Service 12%</span><span>{egp(svc)}</span><span>VAT 14%</span><span>{egp(tax)}</span><span className="t">Total</span><span className="t">{egp(base + svc + tax)}</span></div>
    {err && <div className="error">{err}</div>}</div><footer><button className="btn" disabled={sel.length === 0} onClick={go}>Confirm payment</button></footer></div></div>);
}
