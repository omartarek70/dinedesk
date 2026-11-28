import { useEffect, useState } from 'react';
import { api, egp, session } from '../api';
export default function MenuPage() {
  const owner = session()!.user.role === 'Owner'; const [m, setM] = useState<any[]>([]); const [err, setErr] = useState('');
  const load = () => api('menu').then(setM).catch(e => setErr(e.message)); useEffect(() => { load(); }, []);
  const toggle = async (i: any) => { try { await api(`menu/${i.id}/availability`, { available: !i.available }); load(); } catch (e: any) { setErr(e.message); } };
  return (<><div className="page-head"><div><h1>Menu and availability</h1><div className="muted">Mark a dish sold out ("86") so waiters cannot add it.</div></div></div>{err && <div className="error">{err}</div>}
    <div className="card table-wrap"><table className="grid"><thead><tr><th>Item</th><th>Category</th><th>Station</th><th>Price</th>{owner && <th>Cost</th>}{owner && <th>Margin</th>}<th>Status</th></tr></thead><tbody>
      {m.map(i => <tr key={i.id}><td><b>{i.name}</b></td><td>{i.category}</td><td>{i.station}</td><td>{egp(i.price)}</td>{owner && <td>{egp(i.cost)}</td>}{owner && <td>{Math.round((1 - i.cost / i.price) * 100)}%</td>}
        <td><button className={`btn small ${i.available ? 'ghost' : ''}`} onClick={() => toggle(i)}>{i.available ? 'Available (tap to 86)' : 'Sold out (tap to restore)'}</button></td></tr>)}</tbody></table></div></>);
}
