// In-browser demo API. Mirrors the rules of the ASP.NET Core backend in /backend so the live demo
// works without a server. Data is seeded on load and kept in sessionStorage (resets when the tab closes).
type Dict = Record<string, any>;
const DAY = 86400000, MIN = 60000;
const utcDay = (d: Date) => { const x = new Date(d); x.setUTCHours(0, 0, 0, 0); return x; };
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
const bad = (m: string) => new HttpError(400, m), forbid = () => new HttpError(403, 'Not allowed for your role.'), nf = (m = 'Not found.') => new HttpError(404, m);
const SERVICE = 0.12, TAX = 0.14, WAITER_MAX = 10;
const USERS = [
  { id: 1, email: 'owner@dinedesk.demo', fullName: 'Mariam Hassan', role: 'Owner' },
  { id: 2, email: 'waiter@dinedesk.demo', fullName: 'Youssef Adel', role: 'Waiter' },
  { id: 3, email: 'kitchen@dinedesk.demo', fullName: 'Chef Karim', role: 'Kitchen' },
];
function rng(seed: number) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
function seed(): Dict {
  const menuSrc: [string, string, number, number, string][] = [
    ['Espresso', 'Coffee', 45, 9, 'Bar'], ['Cappuccino', 'Coffee', 65, 14, 'Bar'], ['Iced Latte', 'Coffee', 75, 16, 'Bar'], ['Turkish Coffee', 'Coffee', 50, 8, 'Bar'],
    ['Fresh Orange Juice', 'Drinks', 70, 22, 'Bar'], ['Lemon Mint', 'Drinks', 60, 12, 'Bar'], ['Mineral Water', 'Drinks', 20, 6, 'Bar'],
    ['Foul Plate', 'Breakfast', 60, 15, 'Kitchen'], ['Shakshuka', 'Breakfast', 95, 28, 'Kitchen'], ['Croissant', 'Breakfast', 55, 18, 'Kitchen'],
    ['Caesar Salad', 'Starters', 110, 35, 'Kitchen'], ['Lentil Soup', 'Starters', 65, 14, 'Kitchen'], ['Hummus & Pita', 'Starters', 80, 20, 'Kitchen'],
    ['Grilled Chicken', 'Mains', 210, 80, 'Kitchen'], ['Beef Burger', 'Mains', 185, 72, 'Kitchen'], ['Kofta Platter', 'Mains', 230, 95, 'Kitchen'], ['Margherita Pizza', 'Mains', 160, 48, 'Kitchen'], ['Pasta Alfredo', 'Mains', 170, 50, 'Kitchen'],
    ['Kunafa', 'Desserts', 90, 26, 'Kitchen'], ['Chocolate Cake', 'Desserts', 85, 24, 'Kitchen'], ['Umm Ali', 'Desserts', 80, 22, 'Kitchen']];
  const menu = menuSrc.map((m, i) => ({ id: i + 1, name: m[0], category: m[1], price: m[2], cost: m[3], station: m[4], available: true }));
  const tables = Array.from({ length: 10 }, (_, k) => { const i = k + 1; return { id: i, name: i <= 6 ? `T${i}` : `Patio ${i - 6}`, seats: i % 3 === 0 ? 6 : i % 2 === 0 ? 4 : 2 }; });
  const r = rng(42), ri = (a: number, b: number) => a + Math.floor(r() * (b - a)), today = utcDay(new Date()), now = Date.now();
  const orders: Dict[] = [], payments: Dict[] = []; let itemId = 1;
  const mkItem = (mi: Dict, qty: number, status: string, at: number, extra: Dict = {}) => ({ id: itemId++, menuItemId: mi.id, name: mi.name, category: mi.category, station: mi.station, price: mi.price, cost: mi.cost, qty, note: '', status, paid: false, paymentId: null, createdAt: new Date(at).toISOString(), ...extra });
  for (let d = 7; d >= 1; d--) for (let k = 0, n = ri(14, 24); k < n; k++) {
    const at = today.getTime() - d * DAY + (8 + r() * 14) * 3600000;
    const o: Dict = { id: orders.length + 1, tableId: tables[ri(0, tables.length)].id, waiterId: 2, waiterName: ri(0, 2) === 0 ? 'Youssef Adel' : 'Salma Nabil', status: 'Closed', createdAt: new Date(at).toISOString(), closedAt: new Date(at + 50 * MIN).toISOString(), guests: ri(1, 5), items: [], payments: [] };
    const pid = payments.length + 1;
    for (let j = 0, m = ri(2, 6); j < m; j++) o.items.push(mkItem(menu[ri(0, menu.length)], ri(1, 3), 'Served', at, { paid: true, paymentId: pid }));
    const net = o.items.reduce((s: number, i: Dict) => s + i.price * i.qty, 0), svc = r2(net * SERVICE), tax = r2(net * TAX);
    const p = { id: pid, orderId: o.id, method: ri(0, 10) < 6 ? 'Card' : 'Cash', net, discount: 0, service: svc, tax, total: net + svc + tax, at: new Date(at + 50 * MIN).toISOString(), takenBy: o.waiterName };
    payments.push(p); o.payments.push(p); orders.push(o);
  }
  const M = (n: string) => menu.find(m => m.name === n)!;
  const L = (n: string, q: number, st: string, ago: number, note = '') => mkItem(M(n), q, st, now - ago * MIN, { note });
  orders.push({ id: orders.length + 1, tableId: tables[1].id, waiterId: 2, waiterName: 'Youssef Adel', status: 'Open', createdAt: new Date(now - 35 * MIN).toISOString(), closedAt: null, guests: 2, payments: [], items: [L('Hummus & Pita', 1, 'Served', 30), L('Grilled Chicken', 1, 'Preparing', 14, 'no garlic'), L('Beef Burger', 1, 'New', 3, 'medium well'), L('Iced Latte', 2, 'Ready', 8)] });
  orders.push({ id: orders.length + 1, tableId: tables[3].id, waiterId: 2, waiterName: 'Youssef Adel', status: 'Open', createdAt: new Date(now - 12 * MIN).toISOString(), closedAt: null, guests: 4, payments: [], items: [L('Margherita Pizza', 2, 'Preparing', 9), L('Lemon Mint', 4, 'Served', 10), L('Caesar Salad', 1, 'New', 2)] });
  const at = (h: number) => new Date(today.getTime() + h * 3600000).toISOString();
  const reservations = [
    { id: 1, name: 'Hana Samir', phone: '01012345678', party: 4, at: at(19), tableId: null, status: 'Booked', note: 'Birthday' },
    { id: 2, name: 'Omar Fathy', phone: '01198765432', party: 2, at: at(20), tableId: null, status: 'Booked', note: '' },
    { id: 3, name: 'Layla Mostafa', phone: '01234567890', party: 6, at: at(21), tableId: null, status: 'Booked', note: 'Window table if possible' }];
  return { menu, tables, orders, payments, reservations, nextItem: itemId };
}
const KEY = 'dd.mockdb.v1';
let db: Dict = (() => { try { const s = sessionStorage.getItem(KEY); if (s) return JSON.parse(s); } catch {} return seed(); })();
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
const nextId = (arr: Dict[]) => arr.reduce((a, x) => Math.max(a, x.id), 0) + 1;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const tName = (id: number) => db.tables.find((t: Dict) => t.id === id)?.name ?? '?';

const shape = (o: Dict) => ({
  id: o.id, tableId: o.tableId, tableName: tName(o.tableId), status: o.status, guests: o.guests, waiterName: o.waiterName, createdAt: o.createdAt, closedAt: o.closedAt,
  items: [...o.items].sort((a: Dict, b: Dict) => a.id - b.id).map((i: Dict) => ({ id: i.id, menuItemId: i.menuItemId, name: i.name, category: i.category, station: i.station, price: i.price, qty: i.qty, note: i.note, status: i.status, paid: i.paid })),
  subtotal: sum(o.items.map((i: Dict) => i.price * i.qty)), unpaid: sum(o.items.filter((i: Dict) => !i.paid).map((i: Dict) => i.price * i.qty)),
  payments: o.payments.map((p: Dict) => ({ id: p.id, method: p.method, net: p.net, discount: p.discount, service: p.service, tax: p.tax, total: p.total, at: p.at })),
});
export function mockLogin(email: string, password: string) {
  const u = USERS.find(x => x.email === (email ?? '').trim().toLowerCase());
  if (!u || password !== 'Demo@12345') throw new HttpError(401, 'Wrong email or password.');
  return { token: 'mock.' + u.id, user: u };
}
export function mockHandle(method: string, path: string, body: Dict | undefined, token: string | null): any {
  body = body ?? {};
  const [p, qs] = path.split('?'); const q = new URLSearchParams(qs ?? ''); const seg = p.split('/');
  if (p === 'auth/login') return mockLogin(body.email, body.password);
  const user = USERS.find(u => 'mock.' + u.id === token); if (!user) throw new HttpError(401, 'Sign in again.');
  const role = user.role, now = new Date(), today = utcDay(now);
  const order = (id: number) => db.orders.find((o: Dict) => o.id === id);
  if (p === 'menu' && method === 'GET') return [...db.menu].sort((a: Dict, b: Dict) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)).map((m: Dict) => ({ id: m.id, name: m.name, category: m.category, price: m.price, station: m.station, available: m.available, cost: role === 'Owner' ? m.cost : null }));
  if (seg[0] === 'menu' && seg[2] === 'availability') {
    if (role === 'Waiter') throw forbid(); const m = db.menu.find((x: Dict) => x.id === Number(seg[1])); if (!m) throw nf();
    m.available = !!body.available; save(); return { id: m.id, available: m.available };
  }
  if (p === 'tables') {
    const open = db.orders.filter((o: Dict) => o.status === 'Open');
    const soon = db.reservations.filter((r: Dict) => r.status === 'Booked' && new Date(r.at).getTime() >= now.getTime() - 30 * MIN && new Date(r.at).getTime() <= now.getTime() + 60 * MIN);
    return db.tables.map((t: Dict) => {
      const o = open.find((x: Dict) => x.tableId === t.id), res = soon.find((r: Dict) => r.tableId === t.id);
      return { id: t.id, name: t.name, seats: t.seats, status: o ? 'Occupied' : res ? 'Reserved' : 'Free', orderId: o?.id, guests: o?.guests, openedAt: o?.createdAt, waiter: o?.waiterName, unpaid: o ? sum(o.items.filter((i: Dict) => !i.paid).map((i: Dict) => i.price * i.qty)) : 0, ready: o ? o.items.filter((i: Dict) => i.status === 'Ready' && !i.paid).length : 0, reservedFor: res?.name };
    });
  }
  if (seg[0] === 'orders') {
    if (seg.length === 1 && method === 'POST') {
      if (role === 'Kitchen') throw forbid();
      const t = db.tables.find((x: Dict) => x.id === body.tableId); if (!t) throw nf('Table not found.');
      const ex = db.orders.find((o: Dict) => o.tableId === t.id && o.status === 'Open'); if (ex) return shape(ex);
      const guests = body.guests ?? 1; if (guests < 1 || guests > t.seats + 4) throw bad(`Guests must be between 1 and ${t.seats + 4} for ${t.name}.`);
      const o = { id: nextId(db.orders), tableId: t.id, waiterId: user.id, waiterName: user.fullName, status: 'Open', createdAt: now.toISOString(), closedAt: null, guests, items: [], payments: [] };
      db.orders.push(o); save(); return shape(o);
    }
    const o = order(Number(seg[1])); if (!o) throw nf();
    if (seg.length === 2 && method === 'GET') return shape(o);
    if (seg[2] === 'items' && method === 'POST') {
      if (role === 'Kitchen') throw forbid();
      if (o.status !== 'Open') throw bad('This order is closed.');
      if (!(body.qty >= 1 && body.qty <= 20)) throw bad('Quantity must be 1 to 20.');
      const m = db.menu.find((x: Dict) => x.id === body.menuItemId); if (!m) throw nf('Menu item not found.');
      if (!m.available) throw bad(`${m.name} is sold out (86'd).`);
      o.items.push({ id: db.nextItem++, menuItemId: m.id, name: m.name, category: m.category, station: m.station, price: m.price, cost: m.cost, qty: body.qty, note: (body.note ?? '').trim(), status: 'New', paid: false, paymentId: null, createdAt: now.toISOString() });
      save(); return shape(o);
    }
    if (seg[2] === 'items' && method === 'DELETE') {
      if (role === 'Kitchen') throw forbid();
      const i = o.items.find((x: Dict) => x.id === Number(seg[3])); if (!i) throw nf();
      if (i.status !== 'New' || i.paid) throw bad('The kitchen already started this item. Ask the owner to void it.');
      o.items = o.items.filter((x: Dict) => x.id !== i.id); save(); return shape(o);
    }
    if (seg[2] === 'pay') {
      if (role === 'Kitchen') throw forbid();
      if (o.status !== 'Open') throw bad('This order is already closed.');
      if (!['Cash', 'Card'].includes(body.method)) throw bad('Method must be Cash or Card.');
      const pct = body.discountPercent ?? 0;
      if (pct < 0 || pct > 100) throw bad('Discount must be between 0 and 100.');
      if (pct > WAITER_MAX && role !== 'Owner') throw bad(`Waiters can discount at most ${WAITER_MAX}%. Ask the owner.`);
      const ids: number[] = body.itemIds ?? [];
      const chosen = ids.length > 0 ? o.items.filter((i: Dict) => ids.includes(i.id)) : o.items.filter((i: Dict) => !i.paid);
      if (chosen.length === 0 || (ids.length > 0 && chosen.length !== new Set(ids).size)) throw bad('Pick items that belong to this order.');
      if (chosen.some((i: Dict) => i.paid)) throw bad('Some of these items are already paid.');
      const net = sum(chosen.map((i: Dict) => i.price * i.qty)), disc = r2(net * pct / 100), taxable = net - disc;
      const pay = { id: nextId(db.payments), orderId: o.id, method: body.method, net, discount: disc, service: r2(taxable * SERVICE), tax: r2(taxable * TAX), total: 0, at: now.toISOString(), takenBy: user.fullName };
      pay.total = taxable + pay.service + pay.tax; db.payments.push(pay); o.payments.push(pay);
      chosen.forEach((i: Dict) => { i.paid = true; i.paymentId = pay.id; });
      if (o.items.every((i: Dict) => i.paid)) { o.status = 'Closed'; o.closedAt = now.toISOString(); }
      save();
      return { payment: { id: pay.id, method: pay.method, net: pay.net, discount: pay.discount, service: pay.service, tax: pay.tax, total: pay.total }, orderClosed: o.status === 'Closed', remaining: sum(o.items.filter((i: Dict) => !i.paid).map((i: Dict) => i.price * i.qty)) };
    }
  }
  if (p === 'kitchen/tickets') {
    const st = q.get('station');
    return db.orders.filter((o: Dict) => o.status === 'Open').flatMap((o: Dict) => o.items.filter((i: Dict) => !i.paid && i.status !== 'Served' && (!st || i.station === st)).map((i: Dict) => ({ id: i.id, orderId: o.id, table: tName(o.tableId), name: i.name, qty: i.qty, note: i.note, status: i.status, station: i.station, minutes: Math.floor((now.getTime() - new Date(i.createdAt).getTime()) / MIN), createdAt: i.createdAt }))).sort((a: Dict, b: Dict) => a.createdAt.localeCompare(b.createdAt));
  }
  if (seg[0] === 'kitchen' && seg[1] === 'items' && seg[3] === 'status') {
    const id = Number(seg[2]); let item: Dict | undefined; for (const o of db.orders) { item = o.items.find((i: Dict) => i.id === id); if (item) break; }
    if (!item) throw nf();
    const next: Dict = { New: 'Preparing', Preparing: 'Ready', Ready: 'Served' };
    if (next[item.status] !== body.status) throw bad(`An item that is ${item.status} cannot move to ${body.status}.`);
    if ((body.status === 'Preparing' || body.status === 'Ready') && role === 'Waiter') throw new HttpError(403, 'Only the kitchen can start or finish an item.');
    item.status = body.status; save(); return { id: item.id, status: item.status };
  }
  if (seg[0] === 'reservations') {
    if (seg.length === 1 && method === 'GET') {
      const d = q.get('date') ? utcDay(new Date(q.get('date')!)) : today;
      return db.reservations.filter((r: Dict) => ymd(new Date(r.at)) === ymd(d)).sort((a: Dict, b: Dict) => a.at.localeCompare(b.at)).map((r: Dict) => ({ id: r.id, name: r.name, phone: r.phone, party: r.party, at: r.at, status: r.status, note: r.note, tableId: r.tableId, table: r.tableId ? tName(r.tableId) : null }));
    }
    if (seg.length === 1 && method === 'POST') {
      if (role === 'Kitchen') throw forbid();
      if (!body.name?.trim() || !body.phone?.trim()) throw bad('Name and phone are required.');
      if (!(body.party >= 1 && body.party <= 20)) throw bad('Party size must be 1 to 20.');
      if (new Date(body.at).getTime() < now.getTime() - 15 * MIN) throw bad('That time is in the past.');
      const maxSeats = Math.max(...db.tables.map((t: Dict) => t.seats)); if (body.party > maxSeats) throw bad(`Our biggest table seats ${maxSeats}. Call the restaurant for larger groups.`);
      const x = { id: nextId(db.reservations), name: body.name.trim(), phone: body.phone.trim(), party: body.party, at: new Date(body.at).toISOString(), tableId: null, status: 'Booked', note: (body.note ?? '').trim() };
      db.reservations.push(x); save(); return { id: x.id, status: x.status };
    }
    const x = db.reservations.find((r: Dict) => r.id === Number(seg[1])); if (!x) throw nf();
    if (role === 'Kitchen') throw forbid();
    if (x.status !== 'Booked') throw bad(`This reservation is already ${x.status}.`);
    if (seg[2] === 'seat') {
      const t = db.tables.find((tt: Dict) => tt.id === body.tableId); if (!t) throw nf('Table not found.');
      if (t.seats < x.party) throw bad(`${t.name} seats ${t.seats}, the party is ${x.party}.`);
      if (db.orders.some((o: Dict) => o.tableId === t.id && o.status === 'Open')) throw bad(`${t.name} is occupied right now.`);
      const o = { id: nextId(db.orders), tableId: t.id, waiterId: user.id, waiterName: user.fullName, status: 'Open', createdAt: now.toISOString(), closedAt: null, guests: x.party, items: [], payments: [] };
      db.orders.push(o); x.status = 'Seated'; x.tableId = t.id; save(); return { orderId: o.id };
    }
    if (seg[2] === 'cancel') { x.status = 'Cancelled'; save(); return { id: x.id, status: x.status }; }
  }
  if (p === 'reports/summary') {
    if (role !== 'Owner') throw forbid();
    const days = Math.min(60, Math.max(1, Number(q.get('days') ?? 7))), from = today.getTime() - (days - 1) * DAY;
    const pays: Dict[] = db.payments.filter((x: Dict) => new Date(x.at).getTime() >= from);
    const closed: Dict[] = db.orders.filter((o: Dict) => o.status === 'Closed' && o.closedAt && new Date(o.closedAt).getTime() >= from);
    const inRange = new Set(pays.map(x => x.id));
    const items: Dict[] = db.orders.flatMap((o: Dict) => o.items.filter((i: Dict) => i.paid && (i.paymentId != null ? inRange.has(i.paymentId) : o.payments.some((pp: Dict) => inRange.has(pp.id)))));
    const net = sum(pays.map(x => x.net - x.discount)), cost = sum(items.map(i => i.cost * i.qty));
    const by = (arr: Dict[], f: (x: Dict) => any) => { const m = new Map<any, Dict[]>(); arr.forEach(x => { const k = f(x); (m.get(k) ?? m.set(k, []).get(k)!).push(x); }); return [...m.entries()]; };
    return {
      days, revenue: sum(pays.map(x => x.total)), netSales: net, service: sum(pays.map(x => x.service)), tax: sum(pays.map(x => x.tax)), discounts: sum(pays.map(x => x.discount)),
      orders: closed.length, avgTicket: closed.length === 0 ? 0 : r2(net / closed.length), foodCost: cost, grossMargin: net - cost, marginPct: net === 0 ? 0 : Math.round((net - cost) / net * 1000) / 10,
      byDay: by(pays, x => new Date(x.at).toISOString().slice(0, 10)).sort((a, b) => a[0].localeCompare(b[0])).map(([date, g]) => ({ date, revenue: sum(g.map(x => x.total)) })),
      byCategory: by(items, i => i.category).map(([category, g]) => ({ category, sales: sum(g.map(i => i.price * i.qty)), qty: sum(g.map(i => i.qty)) })).sort((a, b) => b.sales - a.sales),
      topItems: by(items, i => i.name).map(([name, g]) => ({ name, qty: sum(g.map(i => i.qty)), sales: sum(g.map(i => i.price * i.qty)), margin: sum(g.map(i => (i.price - i.cost) * i.qty)) })).sort((a, b) => b.qty - a.qty).slice(0, 8),
      byHour: by(pays, x => new Date(x.at).getUTCHours()).sort((a, b) => a[0] - b[0]).map(([hour, g]) => ({ hour, revenue: sum(g.map(x => x.total)) })),
      byMethod: by(pays, x => x.method).map(([method, g]) => ({ method, total: sum(g.map(x => x.total)), count: g.length })),
      byWaiter: by(closed, o => o.waiterName).map(([waiter, g]) => ({ waiter, orders: g.length, sales: sum(g.map(o => sum(o.items.map((i: Dict) => i.price * i.qty)))) })).sort((a, b) => b.sales - a.sales),
    };
  }
  throw nf();
}
export const MOCK = (import.meta as any).env?.VITE_API_URL ? false : !['localhost', '127.0.0.1'].includes(location.hostname);
export const mockCall = async (method: string, path: string, body: Dict | undefined, token: string | null) => {
  await new Promise(r => setTimeout(r, 60));
  try { return { ok: true, data: mockHandle(method, path, body, token) }; }
  catch (e: any) { return { ok: false, status: e.status ?? 500, message: e.message }; }
};
