<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$session_id = $conn->real_escape_string($_POST['session_id'] ?? '');

if (!empty($session_id)) {
    $conn->query("UPDATE chat_sessions SET status = 'closed' WHERE session_id = '{$session_id}'");
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false]);
}
?>