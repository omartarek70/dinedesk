namespace DineDesk.Api.Models;

public class User { public int Id { get; set; } public string Email { get; set; } = ""; public string FullName { get; set; } = ""; public string Role { get; set; } = "Waiter"; public string PasswordHash { get; set; } = ""; }
public class MenuItem { public int Id { get; set; } public string Name { get; set; } = ""; public string Category { get; set; } = ""; public decimal Price { get; set; } public decimal Cost { get; set; } public string Station { get; set; } = "Kitchen"; public bool Available { get; set; } = true; }
public class DiningTable { public int Id { get; set; } public string Name { get; set; } = ""; public int Seats { get; set; } }
public class Order
{
    public int Id { get; set; } public int TableId { get; set; } public int WaiterId { get; set; } public string WaiterName { get; set; } = "";
    public string Status { get; set; } = "Open"; // Open, Closed
    public DateTime CreatedAt { get; set; } public DateTime? ClosedAt { get; set; } public int Guests { get; set; } = 1;
    public List<OrderItem> Items { get; set; } = new(); public List<Payment> Payments { get; set; } = new();
}
public class OrderItem
{
    public int Id { get; set; } public int OrderId { get; set; } public int MenuItemId { get; set; } public string Name { get; set; } = ""; public string Category { get; set; } = "";
    public string Station { get; set; } = "Kitchen"; public decimal Price { get; set; } public decimal Cost { get; set; } public int Qty { get; set; } public string Note { get; set; } = "";
    public string Status { get; set; } = "New"; // New, Preparing, Ready, Served
    public bool Paid { get; set; } public int? PaymentId { get; set; } public DateTime CreatedAt { get; set; }
}
public class Payment
{
    public int Id { get; set; } public int OrderId { get; set; } public string Method { get; set; } = "Cash"; public decimal Net { get; set; } public decimal Discount { get; set; }
    public decimal Service { get; set; } public decimal Tax { get; set; } public decimal Total { get; set; } public DateTime At { get; set; } public string TakenBy { get; set; } = "";
}
public class Reservation
{
    public int Id { get; set; } public string Name { get; set; } = ""; public string Phone { get; set; } = ""; public int Party { get; set; } public DateTime At { get; set; }
    public int? TableId { get; set; } public string Status { get; set; } = "Booked"; // Booked, Seated, Cancelled
    public string Note { get; set; } = "";
}
