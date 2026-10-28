<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

header('Content-Type: application/json');

$session_id = $conn->real_escape_string($_POST['session_id'] ?? '');
$last_id = intval($_POST['last_id'] ?? 0);

if (empty($session_id)) {
    echo json_encode(['success' => false, 'message' => 'Session ID required']);
    exit;
}

$stmt = $conn->prepare("SELECT id, sender_type, sender_name, message, created_at FROM chat_messages WHERE session_id = ? AND id > ? ORDER BY id ASC LIMIT 30");
$stmt->bind_param("si", $session_id, $last_id);
$stmt->execute();
$result = $stmt->get_result();

$messages = [];
while ($row = $result->fetch_assoc()) {
    $messages[] = $row;
}

// Reset admin unread
$conn->query("UPDATE chat_sessions SET admin_unread = 0 WHERE session_id = '{$session_id}'");

// Get session info
$session = $conn->query("SELECT * FROM chat_sessions WHERE session_id = '{$session_id}'")->fetch_assoc();

echo json_encode([
    'success' => true,
    'messages' => $messages,
    'session' => $session
]);
?>