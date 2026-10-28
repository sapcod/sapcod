<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$id = intval($_GET['id'] ?? 0);
$contact = $conn->query("SELECT * FROM contact_inquiries WHERE id = {$id}")->fetch_assoc();

if (!$contact) {
    echo '<p style="color:red;">Contact not found.</p>';
    exit;
}

// Mark as read
$conn->query("UPDATE contact_inquiries SET status = 'read' WHERE id = {$id} AND status = 'new'");
?>

<h3>Message Details</h3>
<div class="info-row"><span class="info-label">Name</span><span class="info-value"><?php echo htmlspecialchars($contact['name']); ?></span></div>
<div class="info-row"><span class="info-label">Email</span><span class="info-value"><a href="mailto:<?php echo htmlspecialchars($contact['email']); ?>"><?php echo htmlspecialchars($contact['email']); ?></a></span></div>
<div class="info-row"><span class="info-label">Phone</span><span class="info-value"><?php echo htmlspecialchars($contact['phone'] ?: 'N/A'); ?></span></div>
<div class="info-row"><span class="info-label">Subject</span><span class="info-value"><?php echo htmlspecialchars($contact['subject'] ?: 'N/A'); ?></span></div>
<div class="info-row"><span class="info-label">Date</span><span class="info-value"><?php echo date('F j, Y g:i A', strtotime($contact['created_at'])); ?></span></div>
<div class="info-row"><span class="info-label">Status</span><span class="info-value"><span class="status-badge status-<?php echo $contact['status']; ?>"><?php echo $contact['status']; ?></span></span></div>
<div class="info-row"><span class="info-label">IP</span><span class="info-value"><?php echo htmlspecialchars($contact['ip_address']); ?></span></div>

<div class="message-box">
    <strong>Message:</strong>
    <p style="margin-top:8px;"><?php echo nl2br(htmlspecialchars($contact['message'])); ?></p>
</div>

<div style="margin-top:15px;display:flex;gap:8px;">
    <form method="POST" action="contacts.php" style="display:inline;">
        <input type="hidden" name="contact_id" value="<?php echo $contact['id']; ?>">
        <input type="hidden" name="new_status" value="replied">
        <button type="submit" name="update_status" class="btn-action btn-reply">Mark as Replied</button>
    </form>
    <a href="mailto:<?php echo htmlspecialchars($contact['email']); ?>" class="btn-action">Reply via Email</a>
</div>