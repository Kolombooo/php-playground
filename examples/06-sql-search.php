<?php
// LESSON 6 - Searching safely with prepared statements
// NEVER put user input directly into an SQL string - that allows "SQL injection".
// Use ? placeholders and bind_param instead.

require_once "database.php";

$city = trim($_GET["city"] ?? "");
$maxPrice = $_GET["max_price"] ?? "";
?>
<h1>Search</h1>
<form method="get">
    City: <input name="city" value="<?= htmlspecialchars($city) ?>">
    <button>Search customers</button>
</form>

<?php
if ($city !== "") {
    $stmt = database()->prepare("SELECT name, email FROM customers WHERE city = ?");
    $stmt->bind_param("s", $city);          // "s" = the value is a string
    $stmt->execute();
    $result = $stmt->get_result();

    echo "<h3>Customers in " . htmlspecialchars($city) . ": {$result->num_rows}</h3><ul>";
    while ($row = $result->fetch_assoc()) {
        echo "<li>" . htmlspecialchars($row["name"]) . " (" . htmlspecialchars($row["email"]) . ")</li>";
    }
    echo "</ul>";
}
?>

<hr>
<form method="get">
    Products cheaper than: <input name="max_price" type="number" step="0.01" value="<?= htmlspecialchars($maxPrice) ?>">
    <button>Search products</button>
</form>

<?php
if ($maxPrice !== "") {
    $price = (float) $maxPrice;
    $stmt = database()->prepare("SELECT name, price FROM products WHERE price < ? ORDER BY price");
    $stmt->bind_param("d", $price);         // "d" = decimal number, "i" = integer
    $stmt->execute();
    $result = $stmt->get_result();

    echo "<ul>";
    while ($row = $result->fetch_assoc()) {
        echo "<li>" . htmlspecialchars($row["name"]) . " - " . number_format($row["price"], 2) . "</li>";
    }
    echo "</ul>";
}

// TRY IT: try the city "Oslo". Then try  ' OR '1'='1  - it finds nothing, because
// the statement is prepared. That is what protects you.
