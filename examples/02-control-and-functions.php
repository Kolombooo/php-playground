<?php
// LESSON 2 - Decisions, loops and functions

// --- if / else ---
$score = 72;

if ($score >= 90) {
    $grade = "A";
} elseif ($score >= 70) {
    $grade = "B";
} else {
    $grade = "C or lower";
}
echo "<p>Score $score gives grade $grade.</p>";

// --- for loop: repeat a fixed number of times ---
echo "<h3>Times table for 7</h3>";
for ($i = 1; $i <= 10; $i++) {
    echo "7 x $i = " . 7 * $i . "<br>";
}

// --- while loop: repeat until a condition is false ---
$n = 1;
while ($n < 100) {
    $n = $n * 2;
}
echo "<p>First power of 2 above 100: $n</p>";

// --- functions: reusable blocks of code ---
function greet(string $name, string $greeting = "Hello"): string
{
    return "$greeting, $name!";
}

echo "<p>" . greet("Lars") . "</p>";
echo "<p>" . greet("Maja", "Good morning") . "</p>";

function isEven(int $number): bool
{
    return $number % 2 === 0;
}

echo "<h3>Even or odd?</h3>";
for ($i = 1; $i <= 5; $i++) {
    echo $i . " is " . (isEven($i) ? "even" : "odd") . "<br>";
}

// TRY IT: change $score and watch the grade change. Write a function that
// converts Celsius to Fahrenheit (F = C * 9 / 5 + 32).
