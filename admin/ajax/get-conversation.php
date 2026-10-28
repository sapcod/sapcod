<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$session_id = $conn->real_escape_string($_GET['session_id'] ?? '');

if (empty($session_id)) {
    die('<p style="color:red;">Invalid session ID.</p>');
}

// Get session info
$session = $conn->query("SELECT * FROM chat_sessions WHERE session_id = '{$session_id}'")->fetch_assoc();

if (!$session) {
    die('<p style="color:red;">Session not found.</p>');
}

// Get messages
$messages = $conn->query("SELECT * FROM chat_messages WHERE session_id = '{$session_id}' ORDER BY id ASC");
?>

<div style="margin-bottom:15px;padding-bottom:15px;border-bottom:1px solid #e2e8f0;">
    <strong><?php echo htmlspecialchars($session['visitor_name']); ?></strong>
    <?php if (!empty($session['visitor_email'])): ?>
        | <a href="mailto:<?php echo htmlspecialchars($session['visitor_email']); ?>"><?php echo htmlspecialchars($session['visitor_email']); ?></a>
    <?php endif; ?>
    | <small><?php echo date('M d, Y h:i A', strtotime($session['created_at'])); ?></small>
</div>

<div class="chat-conversation">
    <?php if ($messages->num_rows > 0): ?>
        <?php while($msg = $messages->fetch_assoc()): ?>
        <div class="chat-msg <?php echo $msg['sender_type']; ?>">
            <div>
                <div class="msg-bubble">
                    <?php echo nl2br(htmlspecialchars($msg['message'])); ?>
                </div>
                <div class="msg-time">
                    <?php echo ucfirst($msg['sender_type']); ?> · <?php echo date('h:i A', strtotime($msg['created_at'])); ?>
                </div>
            </div>
        </div>
        <?php endwhile; ?>
    <?php else: ?>
        <p style="text-align:center;color:#888;">No messages in this conversation.</p>
    <?php endif; ?>
</div>