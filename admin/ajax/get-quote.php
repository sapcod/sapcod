<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$id = intval($_GET['id'] ?? 0);
$quote = $conn->query("SELECT * FROM quote_requests WHERE id = {$id}")->fetch_assoc();

if (!$quote) {
    echo '<p style="color:red;">Quote not found.</p>';
    exit;
}

// Mark as reviewed if new
$conn->query("UPDATE quote_requests SET status = 'reviewed' WHERE id = {$id} AND status = 'new'");
?>

<h3>Quote Request #<?php echo $quote['id']; ?></h3>

<div class="info-row"><span class="info-label">Full Name</span><span class="info-value"><strong><?php echo htmlspecialchars($quote['full_name']); ?></strong></span></div>
<div class="info-row"><span class="info-label">Company</span><span class="info-value"><?php echo htmlspecialchars($quote['company_name'] ?: 'N/A'); ?></span></div>
<div class="info-row"><span class="info-label">Email</span><span class="info-value"><a href="mailto:<?php echo htmlspecialchars($quote['email']); ?>"><?php echo htmlspecialchars($quote['email']); ?></a></span></div>
<div class="info-row"><span class="info-label">Phone</span><span class="info-value"><?php echo htmlspecialchars($quote['phone']); ?></span></div>
<div class="info-row"><span class="info-label">Country</span><span class="info-value"><?php echo htmlspecialchars($quote['country'] ?: 'N/A'); ?></span></div>
<div class="info-row"><span class="info-label">Service</span><span class="info-value"><strong><?php echo htmlspecialchars($quote['service_type']); ?></strong></span></div>
<div class="info-row"><span class="info-label">Budget</span><span class="info-value" style="color:#0066ff;font-weight:700;"><?php echo htmlspecialchars($quote['budget_range'] ?: 'Not specified'); ?></span></div>
<div class="info-row"><span class="info-label">Timeline</span><span class="info-value"><?php echo htmlspecialchars($quote['timeline'] ?: 'Not specified'); ?></span></div>
<div class="info-row"><span class="info-label">Source</span><span class="info-value"><?php echo htmlspecialchars($quote['referral_source'] ?: 'N/A'); ?></span></div>
<div class="info-row"><span class="info-label">Date</span><span class="info-value"><?php echo date('F j, Y g:i A', strtotime($quote['created_at'])); ?></span></div>
<div class="info-row"><span class="info-label">Status</span><span class="info-value"><span class="status-badge status-<?php echo $quote['status']; ?>"><?php echo $quote['status']; ?></span></span></div>

<div class="message-box">
    <strong>Project Details:</strong>
    <p style="margin-top:8px;"><?php echo nl2br(htmlspecialchars($quote['project_details'])); ?></p>
</div>

<?php if ($quote['admin_notes']): ?>
<div class="message-box" style="background:#fef3c7;margin-top:8px;">
    <strong>Admin Notes:</strong>
    <p style="margin-top:8px;"><?php echo nl2br(htmlspecialchars($quote['admin_notes'])); ?></p>
</div>
<?php endif; ?>

<div style="margin-top:15px;">
    <form method="POST" action="quotes.php">
        <input type="hidden" name="quote_id" value="<?php echo $quote['id']; ?>">
        <div class="form-group">
            <label>Update Status</label>
            <select name="new_status">
                <option value="new" <?php echo $quote['status'] === 'new' ? 'selected' : ''; ?>>New</option>
                <option value="reviewed" <?php echo $quote['status'] === 'reviewed' ? 'selected' : ''; ?>>Reviewed</option>
                <option value="contacted" <?php echo $quote['status'] === 'contacted' ? 'selected' : ''; ?>>Contacted</option>
                <option value="converted" <?php echo $quote['status'] === 'converted' ? 'selected' : ''; ?>>Converted</option>
                <option value="rejected" <?php echo $quote['status'] === 'rejected' ? 'selected' : ''; ?>>Rejected</option>
            </select>
        </div>
        <div class="form-group">
            <label>Admin Notes</label>
            <textarea name="admin_notes" rows="3" placeholder="Add notes..."><?php echo htmlspecialchars($quote['admin_notes']); ?></textarea>
        </div>
        <button type="submit" name="update_status" class="btn-submit">Update Status</button>
    </form>
</div>