<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

header('Content-Type: application/json');

$sessions = $conn->query("SELECT * FROM chat_sessions WHERE status = 'active' AND last_activity > DATE_SUB(NOW(), INTERVAL 30 MINUTE) ORDER BY admin_unread DESC, last_activity DESC");

$data = [];
while ($session = $sessions->fetch_assoc()) {
    // Get last message
    $last_msg = $conn->query("SELECT message, sender_type, created_at FROM chat_messages WHERE session_id = '{$session['session_id']}' ORDER BY id DESC LIMIT 1")->fetch_assoc();
    
    $data[] = [
        'session_id' => $session['session_id'],
        'visitor_name' => $session['visitor_name'],
        'visitor_email' => $session['visitor_email'],
        'admin_unread' => $session['admin_unread'],
        'last_activity' => $session['last_activity'],
        'last_message' => $last_msg ? substr($last_msg['message'], 0, 80) : '',
        'last_sender' => $last_msg ? $last_msg['sender_type'] : '',
        'last_time' => $last_msg ? $last_msg['created_at'] : $session['created_at']
    ];
}

echo json_encode(['success' => true, 'sessions' => $data, 'total_active' => count($data)]);
?>