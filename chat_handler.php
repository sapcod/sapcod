<?php
require_once 'config.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request']);
    exit;
}

$action = $_POST['action'] ?? '';

switch ($action) {
    case 'send':
        $session_id = session_id();
        $message = filter_var($_POST['message'] ?? '', FILTER_SANITIZE_STRING);
        
        if (empty($message)) {
            echo json_encode(['success' => false, 'message' => 'Message is empty']);
            exit;
        }
        
        // Save message
        $stmt = $conn->prepare("INSERT INTO chat_messages (session_id, message) VALUES (?, ?)");
        $stmt->bind_param("ss", $session_id, $message);
        $stmt->execute();
        
        // Auto-reply logic (simple AI response)
        $reply = getAutoReply($message);
        
        // Save auto-reply
        $stmt2 = $conn->prepare("INSERT INTO chat_messages (session_id, message, is_admin) VALUES (?, ?, TRUE)");
        $stmt2->bind_param("ss", $session_id, $reply);
        $stmt2->execute();
        
        echo json_encode([
            'success' => true, 
            'reply' => $reply,
            'timestamp' => date('H:i')
        ]);
        break;
        
    case 'load':
        $session_id = session_id();
        $stmt = $conn->prepare("SELECT message, is_admin, created_at FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 50");
        $stmt->bind_param("s", $session_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $messages = [];
        while ($row = $result->fetch_assoc()) {
            $messages[] = $row;
        }
        echo json_encode(['success' => true, 'messages' => $messages]);
        break;
}

function getAutoReply($message) {
    $message = strtolower($message);
    
    if (strpos($message, 'hello') !== false || strpos($message, 'hi') !== false) {
        return "Hello! 👋 Welcome to SapCod. How can I assist you today? We specialize in website development, auto trading strategies, and branding solutions.";
    } elseif (strpos($message, 'price') !== false || strpos($message, 'cost') !== false) {
        return "Our pricing varies based on project requirements. Could you share more details about your project? We'll provide a customized quote. You can also fill our <a href='#quote'>Quote Form</a> for a detailed estimate.";
    } elseif (strpos($message, 'trading') !== false) {
        return "Great! Our auto trading strategies use advanced AI algorithms for optimal performance. We offer custom strategy development, backtesting, and live deployment. Would you like to schedule a free consultation?";
    } elseif (strpos($message, 'website') !== false || strpos($message, 'web') !== false) {
        return "We create stunning, high-performance websites using the latest technologies. From simple landing pages to complex web applications, we've got you covered. Check our <a href='#services'>Services</a> section for more details!";
    } elseif (strpos($message, 'brand') !== false) {
        return "Our branding solutions help businesses stand out in the digital age. We offer logo design, brand strategy, social media branding, and complete brand identity packages. Would you like to see our portfolio?";
    } elseif (strpos($message, 'thank') !== false) {
        return "You're welcome! 😊 Is there anything else I can help you with? Feel free to ask anytime!";
    } else {
        return "Thank you for your message! A SapCod representative will get back to you shortly. For immediate assistance, you can also reach us on WhatsApp or fill our <a href='#contact'>Contact Form</a>.";
    }
}

$conn->close();
?>