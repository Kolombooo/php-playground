<?php
// LESSON 5 - Reading from a database (SELECT)
// database.php gives you the function database(), a ready connection to YOUR database.

require_once "database.php";

$result = database()->query("SELECT id, name, email, city FROM customers ORDER BY name");

echo "<h1>Customers ({$result->num_rows})</h1>";
echo "<table border='1' cellpadding='6'>";
echo "<tr><th>ID</th><th>Name</th><th>Email</th><th>City</th></tr>";

while ($row = $result->fetch_assoc()) {      // one row at a time, as an associative array
    echo "<tr>";
    echo "<td>" . $row["id"] . "</td>";
    echo "<td>" . htmlspecialchars($row["name"]) . "</td>";
    echo "<td>" . htmlspecialchars($row["email"]) . "</td>";
    echo "<td>" . htmlspecialchars($row["city"]) . "</td>";
    echo "</tr>";
}
echo "</table>";

// Tables in your database: customers, products, orders

// TRY IT: change the query to show the products table, or add
// WHERE city = 'Oslo'  or  ORDER BY created_at DESC  or  LIMIT 3
