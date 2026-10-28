<?php
require_once dirname(__DIR__) . '/admin-config.php';
requireAdminLogin();

$status = $_GET['status'] ?? 'all';
$service = $_GET['service'] ?? 'all';
$search = $_GET['search'] ?? '';

// Build query
$where = [];
if ($status !== 'all') {
    $where[] = "status = '" . $conn->real_escape_string($status) . "'";
}
if ($service !== 'all') {
    $where[] = "service_type LIKE '%" . $conn->real_escape_string($service) . "%'";
}
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(full_name LIKE '%{$search_term}%' OR email LIKE '%{$search_term}%' OR company_name LIKE '%{$search_term}%')";
}

$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';
$quotes = $conn->query("SELECT * FROM quote_requests {$where_clause} ORDER BY created_at DESC");

// Set headers for CSV download
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="sapcod-quotes-' . date('Y-m-d') . '.csv"');

// Create output stream
$output = fopen('php://output', 'w');

// Add BOM for Excel UTF-8 support
fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF));

// CSV headers
fputcsv($output, [
    'ID', 'Full Name', 'Company', 'Email', 'Phone', 'Country',
    'Service Type', 'Project Details', 'Budget Range', 'Timeline',
    'Referral Source', 'Status', 'Admin Notes', 'Date'
]);

// Data rows
while ($quote = $quotes->fetch_assoc()) {
    fputcsv($output, [
        $quote['id'],
        $quote['full_name'],
        $quote['company_name'],
        $quote['email'],
        $quote['phone'],
        $quote['country'],
        $quote['service_type'],
        $quote['project_details'],
        $quote['budget_range'],
        $quote['timeline'],
        $quote['referral_source'],
        $quote['status'],
        $quote['admin_notes'],
        $quote['created_at']
    ]);
}

fclose($output);
exit;