# DineDesk

Restaurant and cafe management: floor map, table orders, kitchen and bar display, reservations, split bills and sales reports.

**Live demo:** https://dinedesk-tau.vercel.app (demo data; runs on an in-browser mock of the API, see below)
**Stack:** React 18 + Vite + TypeScript, ASP.NET Core 8 Web API, EF Core, SQLite for local dev (PostgreSQL via `DATABASE_URL`), JWT auth.

![Floor](docs/screenshots/01-floor.png)

## What it does
- **Floor:** live table map (Free, Occupied, Reserved) with unpaid amount and "ready to serve" count.
- **Orders:** a waiter opens a table, adds dishes with notes, removes items the kitchen has not started, marks ready dishes as served.
- **Kitchen and bar display:** tickets by station, oldest first, with a timer. Items move New, Preparing, Ready, Served in order only. Waiters cannot start or finish cooking.
- **Split bill:** pay selected items per guest, with method (Cash or Card). 12% service and 14% VAT are added. The table closes when every item is paid.
- **Discounts:** waiters up to 10%, the owner up to 100%.
- **Sold out ("86"):** the kitchen or owner marks a dish unavailable and waiters cannot add it.
- **Reservations:** book, seat (checks the table is free and big enough, then opens the order), cancel.
- **Reports (owner):** net sales, revenue with VAT, average ticket, food cost and gross margin, by day, category, top items, waiter and payment method. Cost prices are hidden from waiters and kitchen.

## Demo accounts
Password for all: `Demo@12345`
`owner@dinedesk.demo`, `waiter@dinedesk.demo`, `kitchen@dinedesk.demo`

## Run locally
```bash
cd backend/DineDesk.Api
ASPNETCORE_URLS=http://127.0.0.1:5056 dotnet run     # SQLite, seeds a menu, tables, 7 days of history
cd ../../web && npm install && npm run dev            # http://localhost:3103
```
Hosted: set `DATABASE_URL` and `JWT_KEY` on the API and `VITE_API_URL` on the web app. A Dockerfile for the API is included.

## Tests
`docs/smoke.sh http://127.0.0.1:5056` runs 43 API checks on a freshly seeded API: auth, role limits, cost hiding, order flow, status order, 86'd items, split-bill maths, discount cap, double payment, closed order, reservation rules, seating rules, reports. It is a smoke script, not a unit-test suite. The UI was checked in a browser at 1440 px and 390 px with no console errors.

| Order | Split bill | Kitchen | Reservations | Reports |
|---|---|---|---|---|
| ![](docs/screenshots/02-order.png) | ![](docs/screenshots/03-split-bill.png) | ![](docs/screenshots/04-kitchen.png) | ![](docs/screenshots/05-reservations.png) | ![](docs/screenshots/06-reports.png) |

## Honest limits
- Demo data is fake. Times are UTC in this demo. Refresh is polling every 5 to 10 seconds, not websockets.
- No printer or card terminal integration, no stock/recipe tracking, no online ordering, no tips, no void-with-reason flow (a started item cannot be removed by a waiter).
- Service charge and VAT rates are fixed in code.


## Live demo note

The hosted demo has no server: `web/src/mock.ts` is a TypeScript port of the API rules in `backend/`, seeded with demo data and kept in `sessionStorage` (it resets when the tab closes). Free hosting for .NET containers was not available without a card, so the real ASP.NET Core backend runs locally (`dotnet run`, or `docker build backend/DineDesk.Api`) and is covered by `docs/smoke.sh`. The mock is a separate implementation and is not tested by that script. Logins: owner@, waiter@, kitchen@dinedesk.demo, password Demo@12345.
