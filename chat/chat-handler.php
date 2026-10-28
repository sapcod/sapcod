<?php
/**
 * SapCod Chat Handler - Complete Message Processing
 */

require_once 'chat-config.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request']);
    exit;
}

$action = $_POST['action'] ?? '';
$session_id = getChatSessionId();

try {
    switch ($action) {
        
        // Send visitor message
        case 'send_message':
            $message = trim($_POST['message'] ?? '');
            $sender_name = trim($_POST['sender_name'] ?? 'Guest');
            $sender_email = trim($_POST['sender_email'] ?? '');
            
            if (empty($message)) {
                echo json_encode(['success' => false, 'message' => 'Message cannot be empty']);
                exit;
            }
            
            // Save message
            $stmt = $conn->prepare("INSERT INTO chat_messages (session_id, sender_type, sender_name, message) VALUES (?, 'visitor', ?, ?)");
            $stmt->bind_param("sss", $session_id, $sender_name, $message);
            $stmt->execute();
            $msg_id = $stmt->insert_id;
            
            // Update session
            updateChatSession($session_id, $sender_name, $sender_email);
            
            // Increment admin unread count
            $conn->query("UPDATE chat_sessions SET admin_unread = admin_unread + 1, last_activity = NOW() WHERE session_id = '{$session_id}'");
            
            // Auto-reply if admin is not online
            $auto_reply = '';
            if (!isAdminOnline()) {
                $offline_msg = getSetting('offline_message');
                $auto_reply = $offline_msg ?: "📴 We're currently offline. Please leave your email and we'll get back to you, or email us at sapcod.com@gmail.com.";
                
                $stmt2 = $conn->prepare("INSERT INTO chat_messages (session_id, sender_type, sender_name, message) VALUES (?, 'bot', 'SapCod AI', ?)");
                $stmt2->bind_param("ss", $session_id, $auto_reply);
                $stmt2->execute();
            }
            
            echo json_encode([
                'success' => true,
                'message_id' => $msg_id,
                'auto_reply' => $auto_reply,
                'is_online' => isAdminOnline()
            ]);
            break;
        
        // Load messages for visitor
        case 'load_messages':
            $last_id = intval($_POST['last_id'] ?? 0);
            
            $stmt = $conn->prepare("SELECT id, sender_type, sender_name, message, created_at FROM chat_messages WHERE session_id = ? AND id > ? ORDER BY id ASC LIMIT 30");
            $stmt->bind_param("si", $session_id, $last_id);
            $stmt->execute();
            $result = $stmt->get_result();
            
            $messages = [];
            while ($row = $result->fetch_assoc()) {
                $messages[] = $row;
            }
            
            // Reset visitor unread
            $conn->query("UPDATE chat_sessions SET visitor_unread = 0 WHERE session_id = '{$session_id}'");
            
            echo json_encode([
                'success' => true,
                'messages' => $messages,
                'is_online' => isAdminOnline(),
                'session_id' => $session_id
            ]);
            break;
        
        // Save visitor info
        case 'save_visitor':
            $name = trim($_POST['name'] ?? 'Guest');
            $email = trim($_POST['email'] ?? '');
            $phone = trim($_POST['phone'] ?? '');
            updateChatSession($session_id, $name, $email, $phone);
            echo json_encode(['success' => true]);
            break;
        
        // Submit offline message
        case 'offline_message':
            $name = trim($_POST['name'] ?? '');
            $email = trim($_POST['email'] ?? '');
            $phone = trim($_POST['phone'] ?? '');
            $message = trim($_POST['message'] ?? '');
            
            if (empty($name) || empty($email) || empty($message)) {
                echo json_encode(['success' => false, 'message' => 'Name, email, and message are required']);
                exit;
            }
            
            $stmt = $conn->prepare("INSERT INTO chat_offline_messages (visitor_name, visitor_email, visitor_phone, message, ip_address) VALUES (?, ?, ?, ?, ?)");
            $ip = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';
            $stmt->bind_param("sssss", $name, $email, $phone, $message, $ip);
            $stmt->execute();
            
            // Email notification
            $to = CHAT_OFFLINE_EMAIL;
            $subject = "New Offline Chat Message from {$name}";
            $body = "<h2>New Offline Message</h2><p><strong>Name:</strong> {$name}</p><p><strong>Email:</strong> {$email}</p><p><strong>Phone:</strong> " . ($phone ?: 'N/A') . "</p><p><strong>Message:</strong></p><p>{$message}</p>";
            $headers = "MIME-Version: 1.0\r\nContent-type: text/html; charset=UTF-8\r\nFrom: SapCod Chat <noreply@sapcod.com>\r\n";
            @mail($to, $subject, $body, $headers);
            
            echo json_encode(['success' => true, 'message' => 'Message sent! We will contact you soon.']);
            break;
        
        // Check status
        case 'check_status':
            echo json_encode([
                'success' => true,
                'is_online' => isAdminOnline(),
                'unread_count' => getVisitorUnread($session_id)
            ]);
            break;
        
        default:
            echo json_encode(['success' => false, 'message' => 'Unknown action']);
    }
    
} catch (Exception $e) {
    error_log("Chat handler error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error']);
}

function updateChatSession($session_id, $name, $email, $phone = '') {
    global $conn;
    $visitor = getVisitorInfo();
    
    $check = $conn->query("SELECT id FROM chat_sessions WHERE session_id = '{$session_id}'");
    
    if ($check->num_rows > 0) {
        $stmt = $conn->prepare("UPDATE chat_sessions SET visitor_name = ?, visitor_email = ?, visitor_phone = ?, last_activity = NOW() WHERE session_id = ?");
        $stmt->bind_param("ssss", $name, $email, $phone, $session_id);
    } else {
        $stmt = $conn->prepare("INSERT INTO chat_sessions (session_id, visitor_name, visitor_email, visitor_phone, ip_address, user_agent, current_page, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'active')");
        $stmt->bind_param("sssssss", $session_id, $name, $email, $phone, $visitor['ip'], $visitor['user_agent'], $visitor['page']);
    }
    $stmt->execute();
}

function getSetting($key) {
    global $conn;
    $result = $conn->query("SELECT setting_value FROM chat_settings WHERE setting_key = '{$key}'");
    if ($result && $result->num_rows > 0) {
        return $result->fetch_assoc()['setting_value'];
    }
    return null;
}

function getVisitorUnread($session_id) {
    global $conn;
    $result = $conn->query("SELECT visitor_unread FROM chat_sessions WHERE session_id = '{$session_id}'");
    if ($result && $result->num_rows > 0) {
        return $result->fetch_assoc()['visitor_unread'];
    }
    return 0;
}
?>