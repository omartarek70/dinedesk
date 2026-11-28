import { useEffect, useState } from 'react';
import { api, egp } from '../api';
const Bars = ({ rows, k, v, fmt = (x: any) => x }: any) => { const max = Math.max(1, ...rows.map((r: any) => r[v])); return <>{rows.map((r: any) => <div className="hbar" key={r[k]}><span className="small">{fmt(r[k])}</span><div className="track"><div className="fill" style={{ width: `${(r[v] / max) * 100}%` }} /></div><b className="small">{egp(r[v])}</b></div>)}</>; };
export default function Reports() {
  const [d, setD] = useState<any>(null); const [days, setDays] = useState(7); const [err, setErr] = useState('');
  useEffect(() => { api(`reports/summary?days=${days}`).then(setD).catch(e => setErr(e.message)); }, [days]);
  if (!d) return <div className="muted">{err || 'Loading...'}</div>;
  return (<><div className="page-head"><div><h1>Reports</h1><div className="muted">Net sales exclude service charge and VAT. Food cost uses the cost saved on each order line.</div></div><select className="input" style={{ width: 150 }} value={days} onChange={e => setDays(+e.target.value)}><option value={1}>Today</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select></div>
    <div className="kpis">{[['Revenue (with VAT)', egp(d.revenue)], ['Net sales', egp(d.netSales)], ['Avg ticket', egp(d.avgTicket)], ['Gross margin', `${d.marginPct}%`]].map(k => <div className="card pad kpi" key={k[0]}><span className="kpi-label">{k[0]}</span><span className="kpi-value">{k[1]}</span></div>)}</div>
    <div className="two"><div className="card pad"><b>Revenue by day</b><Bars rows={d.byDay} k="date" v="revenue" /></div><div className="card pad"><b>Sales by category</b><Bars rows={d.byCategory} k="category" v="sales" /></div></div>
    <div className="two"><div className="card table-wrap"><div className="pad"><b>Top items</b></div><table className="grid"><thead><tr><th>Item</th><th>Qty</th><th>Sales</th><th>Margin</th></tr></thead><tbody>{d.topItems.map((i: any) => <tr key={i.name}><td>{i.name}</td><td>{i.qty}</td><td>{egp(i.sales)}</td><td>{egp(i.margin)}</td></tr>)}</tbody></table></div>
      <div className="card pad"><b>By waiter</b><Bars rows={d.byWaiter} k="waiter" v="sales" /><div style={{ height: 12 }} /><b>By payment method</b><Bars rows={d.byMethod} k="method" v="total" /></div></div></>);
}
