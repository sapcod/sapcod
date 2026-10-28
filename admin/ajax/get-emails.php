<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$result = $conn->query("SELECT email FROM newsletter_subscribers WHERE status = 'active' ORDER BY email ASC");

if ($result->num_rows > 0) {
    $emails = [];
    while ($row = $result->fetch_assoc()) {
        $emails[] = $row['email'];
    }
    echo implode("\n", $emails);
} else {
    echo 'No active subscribers found.';
}
?>