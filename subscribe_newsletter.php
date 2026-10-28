<?php
/**
 * SapCod - Newsletter Subscription Handler
 */

require_once 'config.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request']);
    exit;
}

$email = filter_var(trim($_POST['email'] ?? ''), FILTER_SANITIZE_EMAIL);
$source = htmlspecialchars(trim($_POST['source'] ?? 'footer'), ENT_QUOTES, 'UTF-8');

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'Valid email is required']);
    exit;
}

// Check if email already exists
$check = $conn->prepare("SELECT id FROM newsletter_subscribers WHERE email = ?");
$check->bind_param("s", $email);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    echo json_encode(['success' => true, 'message' => 'You are already subscribed!']);
    exit;
}
$check->close();

// Insert new subscriber
$stmt = $conn->prepare("INSERT INTO newsletter_subscribers (email, source, ip_address) VALUES (?, ?, ?)");
$ip = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';
$stmt->bind_param("sss", $email, $source, $ip);

if ($stmt->execute()) {
    // Notify admin
    $to = 'sapcod.com@gmail.com';
    $subject = "New Newsletter Subscriber";
    $body = "New subscriber: {$email}\nSource: {$source}\nIP: {$ip}";
    @mail($to, $subject, $body);
    
    echo json_encode(['success' => true, 'message' => 'Subscribed successfully!']);
} else {
    echo json_encode(['success' => false, 'message' => 'Database error. Please try again.']);
}

$stmt->close();
$conn->close();
?>