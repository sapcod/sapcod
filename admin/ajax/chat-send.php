<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

header('Content-Type: application/json');

$session_id = $conn->real_escape_string($_POST['session_id'] ?? '');
$message = trim($_POST['message'] ?? '');

if (empty($session_id) || empty($message)) {
    echo json_encode(['success' => false, 'message' => 'Session ID and message required']);
    exit;
}

$admin_name = $_SESSION['admin_name'] ?? 'SapCod Support';

$stmt = $conn->prepare("INSERT INTO chat_messages (session_id, sender_type, sender_name, message) VALUES (?, 'admin', ?, ?)");
$stmt->bind_param("sss", $session_id, $admin_name, $message);

if ($stmt->execute()) {
    $msg_id = $stmt->insert_id;
    
    // Update session
    $conn->query("UPDATE chat_sessions SET visitor_unread = visitor_unread + 1, last_activity = NOW(), admin_unread = 0 WHERE session_id = '{$session_id}'");
    
    echo json_encode([
        'success' => true,
        'message_id' => $msg_id,
        'sender_name' => $admin_name,
        'created_at' => date('Y-m-d H:i:s')
    ]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to send message']);
}
$stmt->close();
?>