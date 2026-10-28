<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$status = $_GET['status'] ?? 'all';
$search = $_GET['search'] ?? '';

$where = [];
if ($status !== 'all') {
    $where[] = "status = '" . $conn->real_escape_string($status) . "'";
}
if (!empty($search)) {
    $s = $conn->real_escape_string($search);
    $where[] = "(email LIKE '%{$s}%' OR source LIKE '%{$s}%')";
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

$result = $conn->query("SELECT * FROM newsletter_subscribers {$where_clause} ORDER BY created_at DESC");

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="sapcod-subscribers-' . date('Y-m-d') . '.csv"');

$output = fopen('php://output', 'w');
fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF)); // BOM for Excel

fputcsv($output, ['ID', 'Email', 'Source', 'Status', 'IP Address', 'Subscribed Date', 'Unsubscribed Date']);

while ($row = $result->fetch_assoc()) {
    fputcsv($output, [
        $row['id'],
        $row['email'],
        $row['source'],
        $row['status'],
        $row['ip_address'] ?? 'N/A',
        $row['created_at'],
        $row['unsubscribed_at'] ?? ''
    ]);
}

fclose($output);
exit;