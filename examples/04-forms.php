<?php
// LESSON 4 - Forms: getting input from the user
// The browser sends the form to this same file. PHP puts the data in $_POST.

$message = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $name = trim($_POST["name"] ?? "");
    $favorite = (int) ($_POST["number"] ?? 0);

    if ($name === "") {
        $message = "Please type your name.";
    } else {
        // ALWAYS escape user input before printing it (stops people injecting HTML/JavaScript)
        $safeName = htmlspecialchars($name);
        $message = "Nice to meet you, $safeName! Your number squared is " . $favorite * $favorite . ".";
    }
}
?>
<h1>Say hello</h1>

<form method="post">
    <p>Name: <input name="name"></p>
    <p>Favorite number: <input name="number" type="number" value="7"></p>
    <button>Send</button>
</form>

<?php if ($message !== ""): ?>
    <p><strong><?= $message ?></strong></p>
<?php endif; ?>

<hr>
<!-- Data in the address bar uses GET. Try opening this file with ?city=Oslo on the end. -->
<p>Your city from the URL: <?= htmlspecialchars($_GET["city"] ?? "(add ?city=Oslo to the address)") ?></p>

<?php
// TRY IT: add a field for age and show a message if the person is under 18.
