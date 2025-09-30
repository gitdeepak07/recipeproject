<?php
include 'db.php';

$user_id = 1; // static
$recipe_id = $conn->real_escape_string($_POST['recipe_id']);
$text = $conn->real_escape_string($_POST['comment_text']);

$sql = "INSERT INTO Comments (recipe_id, user_id, comment_text)
        VALUES ($recipe_id, $user_id, '$text')";

if ($conn->query($sql) === TRUE) {
    echo "Comment added!";
} else {
    echo "Error: " . $conn->error;
}
$conn->close();
?>