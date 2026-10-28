<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

header('Content-Type: application/json');

$action = $_POST['action'] ?? '';

if ($action === 'toggle_status') {
    $status = $_POST['status'] ?? 'auto';
    
    $stmt = $conn->prepare("INSERT INTO chat_settings (setting_key, setting_value) VALUES ('admin_online', ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt->bind_param("ss", $status, $status);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'status' => $status]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to update status']);
    }
    $stmt->close();
} elseif ($action === 'get_status') {
    $result = $conn->query("SELECT setting_value FROM chat_settings WHERE setting_key = 'admin_online'");
    $status = 'auto';
    if ($result && $result->num_rows > 0) {
        $status = $result->fetch_assoc()['setting_value'];
    }
    echo json_encode(['success' => true, 'status' => $status, 'is_online' => isAdminOnline()]);
}
?>