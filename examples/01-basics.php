<?php
// LESSON 1 - PHP basics
// PHP runs on the server. The browser only receives the text you "echo".

$name = "Anna";          // text (a "string")
$age = 17;               // whole number (an "integer")
$height = 1.68;          // decimal number (a "float")
$isStudent = true;       // true / false (a "boolean")

echo "<h1>Hello, $name!</h1>";                  // variables inside "double quotes" are filled in
echo "<p>You are " . $age . " years old.</p>";  // the dot (.) joins text together
echo '<p>Single quotes do not fill in $name.</p>';

// Maths
$next = $age + 1;
echo "<p>Next year you will be $next.</p>";
echo "<p>Height in cm: " . $height * 100 . "</p>";
echo "<p>10 / 3 = " . round(10 / 3, 2) . "</p>";
echo "<p>10 % 3 (remainder) = " . 10 % 3 . "</p>";

// Text functions
echo "<p>" . strtoupper($name) . " has " . strlen($name) . " letters.</p>";

// Show the type and value of anything - very useful for debugging
echo "<pre>";
var_dump($name, $age, $height, $isStudent);
echo "</pre>";

// TRY IT: change $name and $age, then press Run again.
