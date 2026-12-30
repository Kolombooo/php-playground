<?php
// LESSON 8 - Combining tables (JOIN) and totals (GROUP BY)

require_once "database.php";
$db = database();

// Every order with the customer and product it belongs to
$sql = "
    SELECT o.id, o.ordered_at, c.name AS customer, p.name AS product,
           o.quantity, p.price, o.quantity * p.price AS total
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    JOIN products  p ON p.id = o.product_id
    ORDER BY o.ordered_at, o.id
";
$orders = $db->query($sql);
?>
<h1>All orders</h1>
<table border="1" cellpadding="6">
    <tr><th>#</th><th>Date</th><th>Customer</th><th>Product</th><th>Qty</th><th>Total</th></tr>
    <?php while ($o = $orders->fetch_assoc()): ?>
    <tr>
        <td><?= $o["id"] ?></td>
        <td><?= $o["ordered_at"] ?></td>
        <td><?= htmlspecialchars($o["customer"]) ?></td>
        <td><?= htmlspecialchars($o["product"]) ?></td>
        <td><?= $o["quantity"] ?></td>
        <td style="text-align:right"><?= number_format($o["total"], 2) ?></td>
    </tr>
    <?php endwhile; ?>
</table>

<?php
// Totals per customer: SUM and COUNT, grouped
$report = $db->query("
    SELECT c.name, COUNT(*) AS order_count, SUM(o.quantity * p.price) AS spent
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    JOIN products  p ON p.id = o.product_id
    GROUP BY c.id, c.name
    ORDER BY spent DESC
");

$grandTotal = 0;
?>
<h1>Spending per customer</h1>
<table border="1" cellpadding="6">
    <tr><th>Customer</th><th>Orders</th><th>Spent</th></tr>
    <?php while ($r = $report->fetch_assoc()): $grandTotal += $r["spent"]; ?>
    <tr>
        <td><?= htmlspecialchars($r["name"]) ?></td>
        <td><?= $r["order_count"] ?></td>
        <td style="text-align:right"><?= number_format($r["spent"], 2) ?></td>
    </tr>
    <?php endwhile; ?>
</table>
<p><strong>Grand total: <?= number_format($grandTotal, 2) ?></strong></p>
<?php
// TRY IT: show the total sold per product category instead (products.category).
