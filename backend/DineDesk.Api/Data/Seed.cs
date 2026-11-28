using DineDesk.Api.Models;
using DineDesk.Api.Services;
using Microsoft.EntityFrameworkCore;
namespace DineDesk.Api.Data;
public static class Seed
{
    public static async Task RunAsync(AppDbContext db)
    {
        if (await db.Users.AnyAsync()) return;
        var pw = PasswordService.Hash("Demo@12345");
        db.Users.AddRange(
            new User { Email = "owner@dinedesk.demo", FullName = "Mariam Hassan", Role = "Owner", PasswordHash = pw },
            new User { Email = "waiter@dinedesk.demo", FullName = "Youssef Adel", Role = "Waiter", PasswordHash = pw },
            new User { Email = "kitchen@dinedesk.demo", FullName = "Chef Karim", Role = "Kitchen", PasswordHash = pw });
        (string n, string c, decimal p, decimal cost, string s)[] menu = [
            ("Espresso","Coffee",45,9,"Bar"),("Cappuccino","Coffee",65,14,"Bar"),("Iced Latte","Coffee",75,16,"Bar"),("Turkish Coffee","Coffee",50,8,"Bar"),
            ("Fresh Orange Juice","Drinks",70,22,"Bar"),("Lemon Mint","Drinks",60,12,"Bar"),("Mineral Water","Drinks",20,6,"Bar"),
            ("Foul Plate","Breakfast",60,15,"Kitchen"),("Shakshuka","Breakfast",95,28,"Kitchen"),("Croissant","Breakfast",55,18,"Kitchen"),
            ("Caesar Salad","Starters",110,35,"Kitchen"),("Lentil Soup","Starters",65,14,"Kitchen"),("Hummus & Pita","Starters",80,20,"Kitchen"),
            ("Grilled Chicken","Mains",210,80,"Kitchen"),("Beef Burger","Mains",185,72,"Kitchen"),("Kofta Platter","Mains",230,95,"Kitchen"),("Margherita Pizza","Mains",160,48,"Kitchen"),("Pasta Alfredo","Mains",170,50,"Kitchen"),
            ("Kunafa","Desserts",90,26,"Kitchen"),("Chocolate Cake","Desserts",85,24,"Kitchen"),("Umm Ali","Desserts",80,22,"Kitchen")];
        db.Menu.AddRange(menu.Select(m => new MenuItem { Name = m.n, Category = m.c, Price = m.p, Cost = m.cost, Station = m.s }));
        for (int i = 1; i <= 10; i++) db.Tables.Add(new DiningTable { Name = i <= 6 ? $"T{i}" : $"Patio {i - 6}", Seats = i % 3 == 0 ? 6 : i % 2 == 0 ? 4 : 2 });
        await db.SaveChangesAsync();

        // 7 days of paid history for reports (deterministic)
        var rnd = new Random(42); var items = await db.Menu.ToListAsync(); var tables = await db.Tables.ToListAsync(); var today = DateTime.UtcNow.Date;
        for (int d = 7; d >= 1; d--)
            for (int k = 0, n = rnd.Next(14, 24); k < n; k++)
            {
                var at = today.AddDays(-d).AddHours(8 + rnd.NextDouble() * 14);
                var o = new Order { TableId = tables[rnd.Next(tables.Count)].Id, WaiterId = 2, WaiterName = rnd.Next(2) == 0 ? "Youssef Adel" : "Salma Nabil", Status = "Closed", CreatedAt = at, ClosedAt = at.AddMinutes(50), Guests = rnd.Next(1, 5) };
                for (int j = 0, m = rnd.Next(2, 6); j < m; j++)
                { var mi = items[rnd.Next(items.Count)]; o.Items.Add(new OrderItem { MenuItemId = mi.Id, Name = mi.Name, Category = mi.Category, Station = mi.Station, Price = mi.Price, Cost = mi.Cost, Qty = rnd.Next(1, 3), Status = "Served", Paid = true, CreatedAt = at }); }
                var net = o.Items.Sum(i => i.Price * i.Qty); var svc = Math.Round(net * 0.12m, 2); var tax = Math.Round(net * 0.14m, 2);
                o.Payments.Add(new Payment { Method = rnd.Next(10) < 6 ? "Card" : "Cash", Net = net, Service = svc, Tax = tax, Total = net + svc + tax, At = at.AddMinutes(50), TakenBy = o.WaiterName });
                db.Orders.Add(o);
            }
        // live state: two open orders, one with items in the kitchen
        var now = DateTime.UtcNow;
        MenuItem M(string n) => items.First(i => i.Name == n);
        OrderItem L(string n, int q, string st, int ago, string note = "") { var m = M(n); return new OrderItem { MenuItemId = m.Id, Name = m.Name, Category = m.Category, Station = m.Station, Price = m.Price, Cost = m.Cost, Qty = q, Status = st, Note = note, CreatedAt = now.AddMinutes(-ago) }; }
        db.Orders.Add(new Order { TableId = tables[1].Id, WaiterId = 2, WaiterName = "Youssef Adel", CreatedAt = now.AddMinutes(-35), Guests = 2, Items = [L("Hummus & Pita", 1, "Served", 30), L("Grilled Chicken", 1, "Preparing", 14, "no garlic"), L("Beef Burger", 1, "New", 3, "medium well"), L("Iced Latte", 2, "Ready", 8)] });
        db.Orders.Add(new Order { TableId = tables[3].Id, WaiterId = 2, WaiterName = "Youssef Adel", CreatedAt = now.AddMinutes(-12), Guests = 4, Items = [L("Margherita Pizza", 2, "Preparing", 9), L("Lemon Mint", 4, "Served", 10), L("Caesar Salad", 1, "New", 2)] });
        db.Reservations.AddRange(
            new Reservation { Name = "Hana Samir", Phone = "01012345678", Party = 4, At = today.AddHours(19), Note = "Birthday" },
            new Reservation { Name = "Omar Fathy", Phone = "01198765432", Party = 2, At = today.AddHours(20) },
            new Reservation { Name = "Layla Mostafa", Phone = "01234567890", Party = 6, At = today.AddHours(21), Note = "Window table if possible" });
        await db.SaveChangesAsync();
    }
}
