import { NavLink, Outlet } from 'react-router-dom';
import { logout, session } from './api';
const NAV = [['/floor', 'Floor', ['Owner', 'Waiter']], ['/kitchen', 'Kitchen display', ['Owner', 'Waiter', 'Kitchen']], ['/reservations', 'Reservations', ['Owner', 'Waiter']], ['/menu', 'Menu & availability', ['Owner', 'Kitchen']], ['/reports', 'Reports', ['Owner']]] as const;
export default function Shell() {
  const u = session()!.user;
  return (<div className="shell"><aside className="side">
    <div className="logo"><span className="mark">DD</span> DineDesk</div>
    <nav className="nav">{NAV.filter(n => (n[2] as readonly string[]).includes(u.role)).map(n => <NavLink key={n[0]} to={n[0]}>{n[1]}</NavLink>)}</nav>
    <div className="side-foot"><div><b style={{ color: '#fff' }}>{u.fullName}</b><div className="small" style={{ color: '#a8978a' }}>{u.role}</div></div><button className="btn small" onClick={logout}>Sign out</button></div>
  </aside><main className="main"><Outlet /></main></div>);
}
