using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DineDesk.Api.Data;
using DineDesk.Api.Models;
using DineDesk.Api.Services;

namespace DineDesk.Api.Controllers;

public record LoginRequest(string Email, string Password);
public record UserDto(int Id, string Email, string FullName, string Role);
public record LoginResponse(string Token, UserDto User);
public record OpenOrderRequest(int TableId, int? Guests);
public record AddItemRequest(int MenuItemId, int Qty, string? Note);
public record StatusRequest(string Status);
public record PayRequest(string Method, List<int>? ItemIds, decimal? DiscountPercent);
public record AvailabilityRequest(bool Available);
public record ReservationRequest(string Name, string Phone, int Party, DateTime At, string? Note);
public record SeatRequest(int TableId);

public static class Money { public const decimal ServiceRate = 0.12m, TaxRate = 0.14m; public const decimal WaiterMaxDiscount = 10m; }

[ApiController, Route("api/auth")]
public class AuthController(AppDbContext db, TokenService tokens) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest r)
    {
        var email = (r.Email ?? "").Trim().ToLowerInvariant();
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email);
        if (u == null || !PasswordService.Verify(r.Password ?? "", u.PasswordHash)) return Unauthorized(new { message = "Wrong email or password." });
        return new LoginResponse(tokens.Create(u), new UserDto(u.Id, u.Email, u.FullName, u.Role));
    }
}

[ApiController, Authorize, Route("api/menu")]
public class MenuController(AppDbContext db) : ControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok((await db.Menu.ToListAsync()).OrderBy(m => m.Category).ThenBy(m => m.Name).Select(m => new { m.Id, m.Name, m.Category, m.Price, m.Station, m.Available, cost = User.Role() == "Owner" ? (decimal?)m.Cost : null }));

    // "86" an item: mark it unavailable so waiters cannot add it.
    [HttpPost("{id:int}/availability")]
    public async Task<IActionResult> Availability(int id, AvailabilityRequest r)
    {
        if (User.Role() == "Waiter") return Forbid();
        var m = await db.Menu.FindAsync(id); if (m == null) return NotFound();
        m.Available = r.Available; await db.SaveChangesAsync(); return Ok(new { m.Id, m.Available });
    }
}

[ApiController, Authorize, Route("api/tables")]
public class TablesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List()
    {
        var tables = await db.Tables.OrderBy(t => t.Id).ToListAsync();
        var open = await db.Orders.Include(o => o.Items).Where(o => o.Status == "Open").ToListAsync();
        var soon = await db.Reservations.Where(r => r.Status == "Booked" && r.At >= DateTime.UtcNow.AddMinutes(-30) && r.At <= DateTime.UtcNow.AddHours(1)).ToListAsync();
        return Ok(tables.Select(t =>
        {
            var o = open.FirstOrDefault(x => x.TableId == t.Id);
            var res = soon.FirstOrDefault(r => r.TableId == t.Id);
            return new
            {
                t.Id, t.Name, t.Seats,
                status = o != null ? "Occupied" : res != null ? "Reserved" : "Free",
                orderId = o?.Id, guests = o?.Guests, openedAt = o?.CreatedAt, waiter = o?.WaiterName,
                unpaid = o?.Items.Where(i => !i.Paid).Sum(i => i.Price * i.Qty) ?? 0,
                ready = o?.Items.Count(i => i.Status == "Ready" && !i.Paid) ?? 0,
                reservedFor = res?.Name
            };
        }));
    }
}

[ApiController, Authorize, Route("api/orders")]
public class OrdersController(AppDbContext db) : ControllerBase
{
    static object Shape(Order o, string tableName) => new
    {
        o.Id, o.TableId, tableName, o.Status, o.Guests, o.WaiterName, o.CreatedAt, o.ClosedAt,
        items = o.Items.OrderBy(i => i.Id).Select(i => new { i.Id, i.MenuItemId, i.Name, i.Category, i.Station, i.Price, i.Qty, i.Note, i.Status, i.Paid }),
        subtotal = o.Items.Sum(i => i.Price * i.Qty),
        unpaid = o.Items.Where(i => !i.Paid).Sum(i => i.Price * i.Qty),
        payments = o.Payments.Select(p => new { p.Id, p.Method, p.Net, p.Discount, p.Service, p.Tax, p.Total, p.At })
    };
    async Task<Order?> Load(int id) => await db.Orders.Include(o => o.Items).Include(o => o.Payments).FirstOrDefaultAsync(o => o.Id == id);
    async Task<string> TableName(int id) => (await db.Tables.FindAsync(id))?.Name ?? "?";

    [HttpPost]
    public async Task<IActionResult> Open(OpenOrderRequest r)
    {
        if (User.Role() == "Kitchen") return Forbid();
        var t = await db.Tables.FindAsync(r.TableId); if (t == null) return NotFound(new { message = "Table not found." });
        var existing = await db.Orders.Include(o => o.Items).Include(o => o.Payments).FirstOrDefaultAsync(o => o.TableId == t.Id && o.Status == "Open");
        if (existing != null) return Ok(Shape(existing, t.Name));
        var guests = r.Guests ?? 1; if (guests < 1 || guests > t.Seats + 4) return BadRequest(new { message = $"Guests must be between 1 and {t.Seats + 4} for {t.Name}." });
        var o = new Order { TableId = t.Id, WaiterId = User.UserId(), WaiterName = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? "", CreatedAt = DateTime.UtcNow, Guests = guests };
        db.Orders.Add(o); await db.SaveChangesAsync(); return Ok(Shape(o, t.Name));
    }

    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) { var o = await Load(id); return o == null ? NotFound() : Ok(Shape(o, await TableName(o.TableId))); }

    [HttpPost("{id:int}/items")]
    public async Task<IActionResult> Add(int id, AddItemRequest r)
    {
        if (User.Role() == "Kitchen") return Forbid();
        var o = await Load(id); if (o == null) return NotFound();
        if (o.Status != "Open") return BadRequest(new { message = "This order is closed." });
        if (r.Qty < 1 || r.Qty > 20) return BadRequest(new { message = "Quantity must be 1 to 20." });
        var m = await db.Menu.FindAsync(r.MenuItemId); if (m == null) return NotFound(new { message = "Menu item not found." });
        if (!m.Available) return BadRequest(new { message = $"{m.Name} is sold out (86'd)." });
        o.Items.Add(new OrderItem { MenuItemId = m.Id, Name = m.Name, Category = m.Category, Station = m.Station, Price = m.Price, Cost = m.Cost, Qty = r.Qty, Note = (r.Note ?? "").Trim(), CreatedAt = DateTime.UtcNow });
        await db.SaveChangesAsync(); return Ok(Shape(o, await TableName(o.TableId)));
    }

    [HttpDelete("{id:int}/items/{itemId:int}")]
    public async Task<IActionResult> Remove(int id, int itemId)
    {
        if (User.Role() == "Kitchen") return Forbid();
        var o = await Load(id); if (o == null) return NotFound();
        var i = o.Items.FirstOrDefault(x => x.Id == itemId); if (i == null) return NotFound();
        if (i.Status != "New" || i.Paid) return BadRequest(new { message = "The kitchen already started this item. Ask the owner to void it." });
        db.OrderItems.Remove(i); await db.SaveChangesAsync();
        o = await Load(id); return Ok(Shape(o!, await TableName(o!.TableId)));
    }

    [HttpPost("{id:int}/pay")]
    public async Task<IActionResult> Pay(int id, PayRequest r)
    {
        if (User.Role() == "Kitchen") return Forbid();
        var o = await Load(id); if (o == null) return NotFound();
        if (o.Status != "Open") return BadRequest(new { message = "This order is already closed." });
        if (r.Method is not ("Cash" or "Card")) return BadRequest(new { message = "Method must be Cash or Card." });
        var pct = r.DiscountPercent ?? 0;
        if (pct < 0 || pct > 100) return BadRequest(new { message = "Discount must be between 0 and 100." });
        if (pct > Money.WaiterMaxDiscount && User.Role() != "Owner") return BadRequest(new { message = $"Waiters can discount at most {Money.WaiterMaxDiscount}%. Ask the owner." });
        var chosen = r.ItemIds is { Count: > 0 } ? o.Items.Where(i => r.ItemIds.Contains(i.Id)).ToList() : o.Items.Where(i => !i.Paid).ToList();
        if (chosen.Count == 0 || (r.ItemIds is { Count: > 0 } && chosen.Count != r.ItemIds.Distinct().Count())) return BadRequest(new { message = "Pick items that belong to this order." });
        if (chosen.Any(i => i.Paid)) return BadRequest(new { message = "Some of these items are already paid." });
        var net = chosen.Sum(i => i.Price * i.Qty); var disc = Math.Round(net * pct / 100m, 2); var taxable = net - disc;
        var p = new Payment { Method = r.Method, Net = net, Discount = disc, Service = Math.Round(taxable * Money.ServiceRate, 2), Tax = Math.Round(taxable * Money.TaxRate, 2), At = DateTime.UtcNow, TakenBy = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? "" };
        p.Total = taxable + p.Service + p.Tax; o.Payments.Add(p); await db.SaveChangesAsync();
        foreach (var i in chosen) { i.Paid = true; i.PaymentId = p.Id; }
        if (o.Items.All(i => i.Paid)) { o.Status = "Closed"; o.ClosedAt = DateTime.UtcNow; }
        await db.SaveChangesAsync();
        return Ok(new { payment = new { p.Id, p.Method, p.Net, p.Discount, p.Service, p.Tax, p.Total }, orderClosed = o.Status == "Closed", remaining = o.Items.Where(i => !i.Paid).Sum(i => i.Price * i.Qty) });
    }
}

[ApiController, Authorize, Route("api/kitchen")]
public class KitchenController(AppDbContext db) : ControllerBase
{
    [HttpGet("tickets")]
    public async Task<IActionResult> Tickets(string? station)
    {
        var tables = await db.Tables.ToDictionaryAsync(t => t.Id, t => t.Name);
        var orders = await db.Orders.Include(o => o.Items).Where(o => o.Status == "Open").ToListAsync();
        var rows = orders.SelectMany(o => o.Items.Where(i => !i.Paid && i.Status != "Served" && (string.IsNullOrEmpty(station) || i.Station == station))
            .Select(i => new { i.Id, orderId = o.Id, table = tables[o.TableId], i.Name, i.Qty, i.Note, i.Status, i.Station, minutes = (int)(DateTime.UtcNow - i.CreatedAt).TotalMinutes, i.CreatedAt }));
        return Ok(rows.OrderBy(r => r.CreatedAt));
    }

    static readonly Dictionary<string, string> Next = new() { ["New"] = "Preparing", ["Preparing"] = "Ready", ["Ready"] = "Served" };

    [HttpPost("items/{id:int}/status")]
    public async Task<IActionResult> Advance(int id, StatusRequest r)
    {
        var i = await db.OrderItems.FindAsync(id); if (i == null) return NotFound();
        if (!Next.TryGetValue(i.Status, out var expected) || expected != r.Status) return BadRequest(new { message = $"An item that is {i.Status} cannot move to {r.Status}." });
        var role = User.Role();
        if ((r.Status is "Preparing" or "Ready") && role == "Waiter") return StatusCode(403, new { message = "Only the kitchen can start or finish an item." });
        i.Status = r.Status; await db.SaveChangesAsync(); return Ok(new { i.Id, i.Status });
    }
}

[ApiController, Authorize, Route("api/reservations")]
public class ReservationsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List(DateTime? date)
    {
        var d = (date ?? DateTime.UtcNow).Date; var tables = await db.Tables.ToDictionaryAsync(t => t.Id, t => t.Name);
        var list = (await db.Reservations.ToListAsync()).Where(r => r.At.Date == d).OrderBy(r => r.At);
        return Ok(list.Select(r => new { r.Id, r.Name, r.Phone, r.Party, r.At, r.Status, r.Note, r.TableId, table = r.TableId.HasValue ? tables.GetValueOrDefault(r.TableId.Value) : null }));
    }

    [HttpPost]
    public async Task<IActionResult> Create(ReservationRequest r)
    {
        if (User.Role() == "Kitchen") return Forbid();
        if (string.IsNullOrWhiteSpace(r.Name) || string.IsNullOrWhiteSpace(r.Phone)) return BadRequest(new { message = "Name and phone are required." });
        if (r.Party < 1 || r.Party > 20) return BadRequest(new { message = "Party size must be 1 to 20." });
        if (r.At < DateTime.UtcNow.AddMinutes(-15)) return BadRequest(new { message = "That time is in the past." });
        var maxSeats = await db.Tables.MaxAsync(t => t.Seats); if (r.Party > maxSeats) return BadRequest(new { message = $"Our biggest table seats {maxSeats}. Call the restaurant for larger groups." });
        var x = new Reservation { Name = r.Name.Trim(), Phone = r.Phone.Trim(), Party = r.Party, At = r.At, Note = (r.Note ?? "").Trim() };
        db.Reservations.Add(x); await db.SaveChangesAsync(); return Ok(new { x.Id, x.Status });
    }

    [HttpPost("{id:int}/seat")]
    public async Task<IActionResult> Seat(int id, SeatRequest r)
    {
        if (User.Role() == "Kitchen") return Forbid();
        var x = await db.Reservations.FindAsync(id); if (x == null) return NotFound();
        if (x.Status != "Booked") return BadRequest(new { message = $"This reservation is already {x.Status}." });
        var t = await db.Tables.FindAsync(r.TableId); if (t == null) return NotFound(new { message = "Table not found." });
        if (t.Seats < x.Party) return BadRequest(new { message = $"{t.Name} seats {t.Seats}, the party is {x.Party}." });
        if (await db.Orders.AnyAsync(o => o.TableId == t.Id && o.Status == "Open")) return BadRequest(new { message = $"{t.Name} is occupied right now." });
        var o = new Order { TableId = t.Id, WaiterId = User.UserId(), WaiterName = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? "", CreatedAt = DateTime.UtcNow, Guests = x.Party };
        db.Orders.Add(o); x.Status = "Seated"; x.TableId = t.Id; await db.SaveChangesAsync(); return Ok(new { orderId = o.Id });
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id)
    {
        if (User.Role() == "Kitchen") return Forbid();
        var x = await db.Reservations.FindAsync(id); if (x == null) return NotFound();
        if (x.Status != "Booked") return BadRequest(new { message = $"This reservation is already {x.Status}." });
        x.Status = "Cancelled"; await db.SaveChangesAsync(); return Ok(new { x.Id, x.Status });
    }
}

[ApiController, Authorize, Route("api/reports")]
public class ReportsController(AppDbContext db) : ControllerBase
{
    [HttpGet("summary")]
    public async Task<IActionResult> Summary(int days = 7)
    {
        if (User.Role() != "Owner") return Forbid();
        days = Math.Clamp(days, 1, 60); var from = DateTime.UtcNow.Date.AddDays(-(days - 1));
        var pays = (await db.Payments.ToListAsync()).Where(p => p.At >= from).ToList();
        var orders = (await db.Orders.Include(o => o.Items).ToListAsync()).Where(o => o.Status == "Closed" && o.ClosedAt >= from).ToList();
        var allOrders = await db.Orders.Include(o => o.Items).Include(o => o.Payments).ToListAsync();
        var inRange = pays.Select(p => p.Id).ToHashSet();
        // paid lines whose payment is in range (seeded history lines carry no payment id, so fall back to the order's payments)
        var items = allOrders.SelectMany(o => o.Items.Where(i => i.Paid && (i.PaymentId != null ? inRange.Contains(i.PaymentId.Value) : o.Payments.Any(p => inRange.Contains(p.Id))))).ToList();
        var revenue = pays.Sum(p => p.Total); var net = pays.Sum(p => p.Net - p.Discount); var cost = items.Sum(i => i.Cost * i.Qty);
        return Ok(new
        {
            days, revenue, netSales = net, service = pays.Sum(p => p.Service), tax = pays.Sum(p => p.Tax), discounts = pays.Sum(p => p.Discount),
            orders = orders.Count, avgTicket = orders.Count == 0 ? 0 : Math.Round(net / orders.Count, 2), foodCost = cost, grossMargin = net - cost,
            marginPct = net == 0 ? 0 : Math.Round((net - cost) / net * 100, 1),
            byDay = pays.GroupBy(p => p.At.Date).OrderBy(g => g.Key).Select(g => new { date = g.Key.ToString("yyyy-MM-dd"), revenue = g.Sum(p => p.Total) }),
            byCategory = items.GroupBy(i => i.Category).Select(g => new { category = g.Key, sales = g.Sum(i => i.Price * i.Qty), qty = g.Sum(i => i.Qty) }).OrderByDescending(x => x.sales),
            topItems = items.GroupBy(i => i.Name).Select(g => new { name = g.Key, qty = g.Sum(i => i.Qty), sales = g.Sum(i => i.Price * i.Qty), margin = g.Sum(i => (i.Price - i.Cost) * i.Qty) }).OrderByDescending(x => x.qty).Take(8),
            byHour = pays.GroupBy(p => p.At.Hour).OrderBy(g => g.Key).Select(g => new { hour = g.Key, revenue = g.Sum(p => p.Total) }),
            byMethod = pays.GroupBy(p => p.Method).Select(g => new { method = g.Key, total = g.Sum(p => p.Total), count = g.Count() }),
            byWaiter = orders.GroupBy(o => o.WaiterName).Select(g => new { waiter = g.Key, orders = g.Count(), sales = g.Sum(o => o.Items.Sum(i => i.Price * i.Qty)) }).OrderByDescending(x => x.sales)
        });
    }
}
