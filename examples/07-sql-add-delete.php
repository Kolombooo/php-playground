<?php
// LESSON 7 - Changing data: INSERT, UPDATE, DELETE
// (If you break your data, use  Menu > Reset my database.)

require_once "database.php";
$db = database();

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $action = $_POST["action"] ?? "";

    if ($action === "add") {
        $name = trim($_POST["name"] ?? "");
        $email = trim($_POST["email"] ?? "");
        $city = trim($_POST["city"] ?? "");
        if ($name !== "" && $email !== "" && $city !== "") {
            $stmt = $db->prepare("INSERT INTO customers (name, email, city, created_at) VALUES (?, ?, ?, CURDATE())");
            $stmt->bind_param("sss", $name, $email, $city);
            $stmt->execute();
        }
    }

    if ($action === "move") {
        $id = (int) $_POST["id"];
        $city = trim($_POST["city"]);
        $stmt = $db->prepare("UPDATE customers SET city = ? WHERE id = ?");
        $stmt->bind_param("si", $city, $id);
        $stmt->execute();
    }

    if ($action === "delete") {
        $id = (int) $_POST["id"];
        // Customers with orders are protected by a foreign key, so only delete ones without
        try {
            $stmt = $db->prepare("DELETE FROM customers WHERE id = ?");
            $stmt->bind_param("i", $id);
            $stmt->execute();
        } catch (mysqli_sql_exception $e) {
            $error = "Could not delete customer $id: it has orders.";
        }
    }

    if (!isset($error)) {
        // Redirect so that pressing reload does not send the form again
        header("Location: " . $_SERVER["REQUEST_URI"]);
        exit;
    }
}

$customers = $db->query("SELECT id, name, email, city FROM customers ORDER BY id DESC");
?>
<h1>Customers</h1>
<?php if (isset($error)): ?><p style="color:red"><?= htmlspecialchars($error) ?></p><?php endif; ?>

<h3>Add a customer</h3>
<form method="post">
    <input type="hidden" name="action" value="add">
    <input name="name" placeholder="Name">
    <input name="email" placeholder="Email">
    <input name="city" placeholder="City">
    <button>Add</button>
</form>

<table border="1" cellpadding="6" style="margin-top:1em">
    <tr><th>ID</th><th>Name</th><th>City</th><th>Actions</th></tr>
    <?php while ($c = $customers->fetch_assoc()): ?>
    <tr>
        <td><?= $c["id"] ?></td>
        <td><?= htmlspecialchars($c["name"]) ?></td>
        <td>
            <form method="post" style="display:inline">
                <input type="hidden" name="action" value="move">
                <input type="hidden" name="id" value="<?= $c["id"] ?>">
                <input name="city" value="<?= htmlspecialchars($c["city"]) ?>" size="12">
                <button>Save</button>
            </form>
        </td>
        <td>
            <form method="post" style="display:inline">
                <input type="hidden" name="action" value="delete">
                <input type="hidden" name="id" value="<?= $c["id"] ?>">
                <button>Delete</button>
            </form>
        </td>
    </tr>
    <?php endwhile; ?>
</table>
<?php
// TRY IT: add a customer, change their city, then delete them.
// Why can't you delete Anna Berg (id 1)? Look at the orders table.
