<?php
// LESSON 3 - Arrays: lists of values

// A simple list. The first item is number 0.
$fruits = ["apple", "banana", "cherry"];
$fruits[] = "date";                          // add to the end
echo "<p>First: " . $fruits[0] . ", total: " . count($fruits) . "</p>";

echo "<ul>";
foreach ($fruits as $fruit) {                // go through every item
    echo "<li>" . ucfirst($fruit) . "</li>";
}
echo "</ul>";

// An associative array: values with names (called "keys").
// This is exactly what a row from a database looks like later on.
$student = [
    "name" => "Erik",
    "age" => 16,
    "city" => "Bergen",
];
echo "<p>{$student['name']} lives in {$student['city']}.</p>";

foreach ($student as $key => $value) {
    echo "$key: $value<br>";
}

// An array of arrays: a table of data
$products = [
    ["name" => "Notebook", "price" => 3.99],
    ["name" => "Backpack", "price" => 49.00],
    ["name" => "Pen set",  "price" => 6.75],
];

echo "<table border='1' cellpadding='6'><tr><th>Product</th><th>Price</th></tr>";
$total = 0;
foreach ($products as $p) {
    echo "<tr><td>{$p['name']}</td><td>" . number_format($p['price'], 2) . "</td></tr>";
    $total += $p['price'];
}
echo "</table>";
echo "<p>Total: " . number_format($total, 2) . "</p>";

// Handy array functions
$numbers = [5, 3, 9, 1];
sort($numbers);
echo "<p>Sorted: " . implode(", ", $numbers) . "</p>";
echo "<p>Biggest: " . max($numbers) . ", sum: " . array_sum($numbers) . "</p>";
echo "<p>Contains 9? " . (in_array(9, $numbers) ? "yes" : "no") . "</p>";

// TRY IT: add another product and see the total change.
