<?php
// Database connection for your environment (slot __SLOT__).
// Use it in any file:
//
//   require_once 'database.php';
//   $result = database()->query('SELECT * FROM customers');
//   while ($row = $result->fetch_assoc()) { print_r($row); }
//
// Tables: customers, products, orders

function database(): mysqli
{
    static $connection = null;

    if ($connection === null) {
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
        $connection = new mysqli('mysql', 'student___SLOT__', '__PASSWORD__', 'slot___SLOT__');
        $connection->set_charset('utf8mb4');
    }

    return $connection;
}
