<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$msg_id = intval($_GET['id'] ?? 0);

if ($msg_id <= 0) {
    die('<p style="color:red;">Invalid message ID.</p>');
}

$msg = $conn->query("SELECT * FROM chat_offline_messages WHERE id = {$msg_id}")->fetch_assoc();

if (!$msg) {
    die('<p style="color:red;">Message not found.</p>');
}

// Mark as read
$conn->query("UPDATE chat_offline_messages SET is_read = 1 WHERE id = {$msg_id}");
?>

<h3 style="margin-bottom:15px;"><i class="fas fa-envelope"></i> Offline Message #<?php echo $msg['id']; ?></h3>

<table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
    <tr>
        <td style="padding:8px;font-weight:600;width:25%;">Name</td>
        <td style="padding:8px;"><?php echo htmlspecialchars($msg['visitor_name']); ?></td>
    </tr>
    <tr>
        <td style="padding:8px;font-weight:600;">Email</td>
        <td style="padding:8px;">
            <a href="mailto:<?php echo htmlspecialchars($msg['visitor_email']); ?>">
                <?php echo htmlspecialchars($msg['visitor_email']); ?>
            </a>
        </td>
    </tr>
    <tr>
        <td style="padding:8px;font-weight:600;">Phone</td>
        <td style="padding:8px;"><?php echo htmlspecialchars($msg['visitor_phone'] ?: 'N/A'); ?></td>
    </tr>
    <tr>
        <td style="padding:8px;font-weight:600;">Date</td>
        <td style="padding:8px;"><?php echo date('F j, Y - g:i A', strtotime($msg['created_at'])); ?></td>
    </tr>
    <tr>
        <td style="padding:8px;font-weight:600;">Status</td>
        <td style="padding:8px;">
            <span class="badge badge-<?php echo $msg['is_read'] ? 'read' : 'unread'; ?>">
                <?php echo $msg['is_read'] ? 'Read' : 'Unread'; ?>
            </span>
            <?php if ($msg['replied_at']): ?>
                <span class="badge badge-active" style="margin-left:5px;">Replied</span>
            <?php endif; ?>
        </td>
    </tr>
</table>

<div style="background:#f8f9ff;padding:15px;border-radius:10px;border-left:4px solid #0066ff;margin-bottom:20px;">
    <strong>Message:</strong>
    <p style="margin-top:8px;line-height:1.6;"><?php echo nl2br(htmlspecialchars($msg['message'])); ?></p>
</div>

<div class="reply-form">
    <h4 style="margin-bottom:10px;"><i class="fas fa-reply"></i> Send Reply via Email</h4>
    <form method="POST">
        <input type="hidden" name="msg_id" value="<?php echo $msg['id']; ?>">
        <textarea name="reply_message" placeholder="Type your reply here... This will be sent to <?php echo htmlspecialchars($msg['visitor_email']); ?>"></textarea>
        <button type="submit" name="reply_offline" class="btn btn-primary" style="margin-top:10px;">
            <i class="fas fa-paper-plane"></i> Send Reply
        </button>
    </form>
</div>