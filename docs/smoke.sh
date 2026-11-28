#!/usr/bin/env bash
# API smoke test. Usage: docs/smoke.sh http://127.0.0.1:5056  (fresh seeded API)
B=${1:-http://127.0.0.1:5056}/api; fail=0; J='content-type: application/json'
tok(){ curl -s -XPOST $B/auth/login -H "$J" -d "{\"email\":\"$1@dinedesk.demo\",\"password\":\"Demo@12345\"}" | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])'; }
O=$(tok owner); W=$(tok waiter); K=$(tok kitchen)
code(){ exp=$1; shift; got=$(curl -s -o /tmp/dd_out -w "%{http_code}" "$@"); if [ "$got" = "$exp" ]; then echo "PASS $exp $LABEL"; else echo "FAIL want $exp got $got: $LABEL"; cat /tmp/dd_out; echo; fail=1; fi; }
chk(){ python3 -c "$1" && echo "PASS $LABEL" || { echo "FAIL $LABEL"; fail=1; }; }
A(){ echo "Authorization: Bearer $1"; }
LABEL="bad login"; code 401 -XPOST $B/auth/login -H "$J" -d '{"email":"x@y.z","password":"no"}'
LABEL="no token"; code 401 $B/tables
LABEL="waiter cannot read reports"; code 403 $B/reports/summary -H "$(A $W)"
LABEL="kitchen cannot open orders"; code 403 -XPOST $B/orders -H "$(A $K)" -H "$J" -d '{"tableId":1}'
curl -s $B/menu -H "$(A $W)" > /tmp/dd_menu
LABEL="waiter menu hides cost"; chk 'import json;d=json.load(open("/tmp/dd_menu"));assert d and all(m["cost"] is None for m in d)'
LABEL="owner menu shows cost"; curl -s $B/menu -H "$(A $O)" > /tmp/dd_menu_o; chk 'import json;d=json.load(open("/tmp/dd_menu_o"));assert all(m["cost"] for m in d)'
ID(){ python3 -c "import json;print([m['id'] for m in json.load(open('/tmp/dd_menu')) if m['name']=='$1'][0])"; }
BURGER=$(ID "Beef Burger"); LATTE=$(ID "Iced Latte"); KUN=$(ID Kunafa)
# table 8 (Patio 2) is free in the seed
LABEL="open order on free table"; code 200 -XPOST $B/orders -H "$(A $W)" -H "$J" -d '{"tableId":8,"guests":2}'
OID=$(python3 -c 'import json;print(json.load(open("/tmp/dd_out"))["id"])')
LABEL="opening again returns the same order"; code 200 -XPOST $B/orders -H "$(A $W)" -H "$J" -d '{"tableId":8}'; OID=$OID chk 'import json,os;assert json.load(open("/tmp/dd_out"))["id"]==int(os.environ["OID"])'
LABEL="too many guests"; code 400 -XPOST $B/orders -H "$(A $W)" -H "$J" -d '{"tableId":9,"guests":30}'
LABEL="add burger x2 with note"; code 200 -XPOST $B/orders/$OID/items -H "$(A $W)" -H "$J" -d "{\"menuItemId\":$BURGER,\"qty\":2,\"note\":\"no onion\"}"
LABEL="add latte x2"; code 200 -XPOST $B/orders/$OID/items -H "$(A $W)" -H "$J" -d "{\"menuItemId\":$LATTE,\"qty\":2}"
LABEL="subtotal is 2*185+2*75=520"; chk 'import json;assert json.load(open("/tmp/dd_out"))["subtotal"]==520'
LABEL="qty 0 rejected"; code 400 -XPOST $B/orders/$OID/items -H "$(A $W)" -H "$J" -d "{\"menuItemId\":$BURGER,\"qty\":0}"
LABEL="kitchen cannot add items"; code 403 -XPOST $B/orders/$OID/items -H "$(A $K)" -H "$J" -d "{\"menuItemId\":$BURGER,\"qty\":1}"
LABEL="86 an item (kitchen)"; code 200 -XPOST $B/menu/$KUN/availability -H "$(A $K)" -H "$J" -d '{"available":false}'
LABEL="waiter cannot 86 items"; code 403 -XPOST $B/menu/$KUN/availability -H "$(A $W)" -H "$J" -d '{"available":true}'
LABEL="86'd item cannot be ordered"; code 400 -XPOST $B/orders/$OID/items -H "$(A $W)" -H "$J" -d "{\"menuItemId\":$KUN,\"qty\":1}"
code 200 -XPOST $B/menu/$KUN/availability -H "$(A $O)" -H "$J" -d '{"available":true}' >/dev/null
curl -s $B/orders/$OID -H "$(A $W)" > /tmp/dd_o; BI=$(python3 -c 'import json;print([i["id"] for i in json.load(open("/tmp/dd_o"))["items"] if i["name"]=="Beef Burger"][0])'); LI=$(python3 -c 'import json;print([i["id"] for i in json.load(open("/tmp/dd_o"))["items"] if i["name"]=="Iced Latte"][0])')
LABEL="waiter cannot start cooking"; code 403 -XPOST $B/kitchen/items/$BI/status -H "$(A $W)" -H "$J" -d '{"status":"Preparing"}'
LABEL="cannot skip New -> Ready"; code 400 -XPOST $B/kitchen/items/$BI/status -H "$(A $K)" -H "$J" -d '{"status":"Ready"}'
LABEL="kitchen starts burger"; code 200 -XPOST $B/kitchen/items/$BI/status -H "$(A $K)" -H "$J" -d '{"status":"Preparing"}'
LABEL="started item cannot be removed"; code 400 -XDELETE $B/orders/$OID/items/$BI -H "$(A $W)"
LABEL="new item can be removed"; code 200 -XDELETE $B/orders/$OID/items/$LI -H "$(A $W)"
code 200 -XPOST $B/orders/$OID/items -H "$(A $W)" -H "$J" -d "{\"menuItemId\":$LATTE,\"qty\":2}" >/dev/null; LABEL="re-added latte"; curl -s $B/orders/$OID -H "$(A $W)" > /tmp/dd_o; LI=$(python3 -c 'import json;print([i["id"] for i in json.load(open("/tmp/dd_o"))["items"] if i["name"]=="Iced Latte"][0])')
LABEL="kitchen ticket list shows the burger"; curl -s "$B/kitchen/tickets?station=Kitchen" -H "$(A $K)" > /tmp/dd_t; chk 'import json;d=json.load(open("/tmp/dd_t"));assert any(t["name"]=="Beef Burger" and t["table"]=="Patio 2" and t["note"]=="no onion" for t in d)'
LABEL="bar station excludes burger"; curl -s "$B/kitchen/tickets?station=Bar" -H "$(A $K)" > /tmp/dd_t; chk 'import json;d=json.load(open("/tmp/dd_t"));assert d and all(t["station"]=="Bar" for t in d)'
LABEL="split bill: waiter discount 25% refused"; code 400 -XPOST $B/orders/$OID/pay -H "$(A $W)" -H "$J" -d "{\"method\":\"Cash\",\"itemIds\":[$LI],\"discountPercent\":25}"
LABEL="split bill: pay lattes only, 10% off"; code 200 -XPOST $B/orders/$OID/pay -H "$(A $W)" -H "$J" -d "{\"method\":\"Card\",\"itemIds\":[$LI],\"discountPercent\":10}"
LABEL="net 150, disc 15, svc 16.20, tax 18.90 = 170.10; order stays open"; chk 'import json;p=json.load(open("/tmp/dd_out"));q=p["payment"];assert (q["net"],q["discount"],q["service"],q["tax"],q["total"])==(150,15,16.2,18.9,170.1) and not p["orderClosed"] and p["remaining"]==370,p'
LABEL="paying the same item twice"; code 400 -XPOST $B/orders/$OID/pay -H "$(A $W)" -H "$J" -d "{\"method\":\"Cash\",\"itemIds\":[$LI]}"
LABEL="pay the rest by cash"; code 200 -XPOST $B/orders/$OID/pay -H "$(A $O)" -H "$J" -d '{"method":"Cash","discountPercent":0}'
LABEL="order now closed"; chk 'import json;p=json.load(open("/tmp/dd_out"));assert p["orderClosed"] and p["remaining"]==0 and p["payment"]["total"]==466.2,p'
LABEL="cannot add to closed order"; code 400 -XPOST $B/orders/$OID/items -H "$(A $W)" -H "$J" -d "{\"menuItemId\":$LATTE,\"qty\":1}"
TOMORROW=$(python3 -c 'import datetime;print((datetime.datetime.utcnow()+datetime.timedelta(days=1)).strftime("%Y-%m-%dT19:00:00Z"))')
LABEL="reservation needs name+phone"; code 400 -XPOST $B/reservations -H "$(A $W)" -H "$J" -d "{\"name\":\"\",\"phone\":\"\",\"party\":2,\"at\":\"$TOMORROW\"}"
LABEL="reservation in the past"; code 400 -XPOST $B/reservations -H "$(A $W)" -H "$J" -d '{"name":"A","phone":"1","party":2,"at":"2020-01-01T19:00:00Z"}'
LABEL="reservation too big"; code 400 -XPOST $B/reservations -H "$(A $W)" -H "$J" -d "{\"name\":\"A\",\"phone\":\"1\",\"party\":12,\"at\":\"$TOMORROW\"}"
LABEL="create reservation for 4"; code 200 -XPOST $B/reservations -H "$(A $W)" -H "$J" -d "{\"name\":\"Test Guest\",\"phone\":\"0100\",\"party\":4,\"at\":\"$TOMORROW\"}"
RID=$(python3 -c 'import json;print(json.load(open("/tmp/dd_out"))["id"])')
LABEL="seat at 2-seat table refused"; code 400 -XPOST $B/reservations/$RID/seat -H "$(A $W)" -H "$J" -d '{"tableId":1}'
LABEL="seat at occupied table refused (T2 has an open order)"; code 400 -XPOST $B/reservations/$RID/seat -H "$(A $W)" -H "$J" -d '{"tableId":2}'
LABEL="seat at free 6-seat table"; code 200 -XPOST $B/reservations/$RID/seat -H "$(A $W)" -H "$J" -d '{"tableId":6}'
LABEL="seating twice refused"; code 400 -XPOST $B/reservations/$RID/seat -H "$(A $W)" -H "$J" -d '{"tableId":6}'
LABEL="table 6 now occupied with 4 guests"; curl -s $B/tables -H "$(A $W)" > /tmp/dd_tb; chk 'import json;t=[x for x in json.load(open("/tmp/dd_tb")) if x["id"]==6][0];assert t["status"]=="Occupied" and t["guests"]==4,t'
LABEL="owner reports"; code 200 "$B/reports/summary?days=7" -H "$(A $O)"; chk 'import json;d=json.load(open("/tmp/dd_out"));assert d["revenue"]>0 and 0<d["grossMargin"]<d["netSales"] and 40<d["marginPct"]<85 and d["orders"]>50 and d["topItems"] and d["byCategory"],d'
exit $fail
