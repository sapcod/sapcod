<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Pagination
$page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$status_filter = $_GET['status'] ?? 'all';
$type_filter = $_GET['type'] ?? 'all';
$search = $_GET['search'] ?? '';
$client_filter = $_GET['client'] ?? '';
$items_per_page = 15;

// Build query
$where = [];
if ($status_filter !== 'all') {
    $where[] = "cp.status = '" . $conn->real_escape_string($status_filter) . "'";
}
if ($type_filter !== 'all') {
    $where[] = "cp.payment_type = '" . $conn->real_escape_string($type_filter) . "'";
}
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(cp.invoice_id LIKE '%{$search_term}%' OR c.full_name LIKE '%{$search_term}%' OR cproj.project_name LIKE '%{$search_term}%' OR cp.transaction_id LIKE '%{$search_term}%')";
}
if (!empty($client_filter)) {
    $where[] = "cp.client_id = " . intval($client_filter);
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Get total
$total = $conn->query("SELECT COUNT(*) as count FROM client_payments cp JOIN clients c ON cp.client_id = c.id {$where_clause}")->fetch_assoc()['count'];
$total_pages = ceil($total / $items_per_page);
$offset = ($page - 1) * $items_per_page;

// Get payments
$payments = $conn->query("SELECT cp.*, c.full_name as client_name, c.client_id as client_code, c.email as client_email,
    cproj.project_name, cproj.project_id as proj_code
    FROM client_payments cp 
    JOIN clients c ON cp.client_id = c.id 
    LEFT JOIN client_projects cproj ON cp.project_id = cproj.id
    {$where_clause} 
    ORDER BY cp.created_at DESC 
    LIMIT {$offset}, {$items_per_page}");

// Stats
$total_paid = $conn->query("SELECT SUM(amount) as t FROM client_payments WHERE status = 'completed'")->fetch_assoc()['t'] ?? 0;
$total_pending = $conn->query("SELECT SUM(amount) as t FROM client_payments WHERE status = 'pending'")->fetch_assoc()['t'] ?? 0;
$total_failed = $conn->query("SELECT SUM(amount) as t FROM client_payments WHERE status = 'failed'")->fetch_assoc()['t'] ?? 0;
$total_all = $conn->query("SELECT SUM(amount) as t FROM client_payments")->fetch_assoc()['t'] ?? 0;
$count_all = $conn->query("SELECT COUNT(*) as c FROM client_payments")->fetch_assoc()['c'];
$count_pending = $conn->query("SELECT COUNT(*) as c FROM client_payments WHERE status = 'pending'")->fetch_assoc()['c'];
$this_month = $conn->query("SELECT SUM(amount) as t FROM client_payments WHERE status = 'completed' AND MONTH(payment_date) = MONTH(CURDATE()) AND YEAR(payment_date) = YEAR(CURDATE())")->fetch_assoc()['t'] ?? 0;

// Status counts
$status_counts = [
    'all' => $conn->query("SELECT COUNT(*) as c FROM client_payments")->fetch_assoc()['c'],
    'completed' => $conn->query("SELECT COUNT(*) as c FROM client_payments WHERE status='completed'")->fetch_assoc()['c'],
    'pending' => $conn->query("SELECT COUNT(*) as c FROM client_payments WHERE status='pending'")->fetch_assoc()['c'],
    'failed' => $conn->query("SELECT COUNT(*) as c FROM client_payments WHERE status='failed'")->fetch_assoc()['c'],
    'refunded' => $conn->query("SELECT COUNT(*) as c FROM client_payments WHERE status='refunded'")->fetch_assoc()['c'],
];

// Get clients for dropdown
$clients_list = $conn->query("SELECT id, full_name, client_id FROM clients ORDER BY full_name");

// Get projects for dropdown
$projects_list = $conn->query("SELECT cp.id, cp.project_name, cp.project_id, c.full_name as client_name FROM client_projects cp JOIN clients c ON cp.client_id = c.id WHERE cp.status != 'completed' ORDER BY cp.project_name");

// Monthly revenue for chart
$monthly_revenue = $conn->query("SELECT DATE_FORMAT(payment_date, '%b') as month, MONTH(payment_date) as m, SUM(amount) as total FROM client_payments WHERE status = 'completed' AND payment_date > DATE_SUB(NOW(), INTERVAL 6 MONTH) GROUP BY MONTH(payment_date), DATE_FORMAT(payment_date, '%b') ORDER BY m ASC");

// ===== HANDLE ADD PAYMENT =====
if (isset($_POST['add_payment'])) {
    $client_id = intval($_POST['client_id'] ?? 0);
    $project_id = intval($_POST['project_id'] ?? 0);
    $amount = floatval($_POST['amount'] ?? 0);
    $currency = $conn->real_escape_string($_POST['currency'] ?? 'USD');
    $payment_type = $conn->real_escape_string($_POST['payment_type'] ?? 'advance');
    $payment_method = $conn->real_escape_string($_POST['payment_method'] ?? 'bank_transfer');
    $transaction_id = $conn->real_escape_string($_POST['transaction_id'] ?? '');
    $status = $conn->real_escape_string($_POST['status'] ?? 'pending');
    $payment_date = $conn->real_escape_string($_POST['payment_date'] ?? '');
    $due_date = $conn->real_escape_string($_POST['due_date'] ?? '');
    $notes = $conn->real_escape_string($_POST['notes'] ?? '');
    
    if ($client_id <= 0 || $amount <= 0) {
        $error_msg = 'Client and amount are required.';
    } else {
        // Generate invoice ID
        $result = $conn->query("SELECT MAX(id) as max_id FROM client_payments");
        $row = $result->fetch_assoc();
        $next_id = ($row['max_id'] ?? 0) + 1;
        $invoice_id = 'INV-' . str_pad($next_id, 4, '0', STR_PAD_LEFT);
        
        $proj_val = $project_id > 0 ? $project_id : 'NULL';
        $pay_date = !empty($payment_date) ? "'{$payment_date}'" : ($status === 'completed' ? 'NOW()' : 'NULL');
        $due_val = !empty($due_date) ? "'{$due_date}'" : 'NULL';
        
        $sql = "INSERT INTO client_payments (invoice_id, client_id, project_id, amount, currency, payment_type, payment_method, transaction_id, status, payment_date, due_date, notes) 
                VALUES ('{$invoice_id}', {$client_id}, {$proj_val}, {$amount}, '{$currency}', '{$payment_type}', '{$payment_method}', '{$transaction_id}', '{$status}', {$pay_date}, {$due_val}, '{$notes}')";
        
        if ($conn->query($sql)) {
            $success_msg = "Payment added successfully! Invoice: {$invoice_id}";
            header('Location: payments.php?msg=added');
            exit;
        } else {
            $error_msg = 'Failed to add payment: ' . $conn->error;
        }
    }
}

// Handle status update
if (isset($_POST['update_status']) && isset($_POST['payment_id'])) {
    $pid = intval($_POST['payment_id']);
    $new_status = $conn->real_escape_string($_POST['new_status']);
    $conn->query("UPDATE client_payments SET status = '{$new_status}', payment_date = IF('{$new_status}'='completed', COALESCE(payment_date, NOW()), payment_date) WHERE id = {$pid}");
    header('Location: payments.php?msg=updated');
    exit;
}

// Handle delete
if (isset($_GET['delete']) && isset($_GET['confirm'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM client_payments WHERE id = {$id}");
    header('Location: payments.php?msg=deleted');
    exit;
}

$counts = getDashboardCounts();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Payments - SapCod Admin</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        :root {
            --bg: #f1f5f9; --sidebar-bg: #0f172a; --card: #ffffff;
            --text: #1e293b; --muted: #64748b; --border: #e2e8f0;
            --primary: #0066ff; --green: #22c55e; --purple: #8b5cf6;
            --orange: #f59e0b; --red: #ef4444; --teal: #14b8a6;
        }
        
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', 'Inter', -apple-system, sans-serif; background: var(--bg); color: var(--text); display: flex; min-height: 100vh; }
        
        /* Sidebar */
        .sidebar { width: 260px; min-width: 260px; background: var(--sidebar-bg); color: #fff; display: flex; flex-direction: column; position: fixed; top: 0; left: 0; bottom: 0; z-index: 100; transition: transform 0.3s; }
        .sidebar-header { padding: 22px 20px; text-align: center; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .sidebar-header .logo { width: 44px; height: 44px; background: linear-gradient(135deg, #0066ff, #339966); border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-size: 1.2rem; font-weight: 800; color: #fff; }
        .sidebar-header h3 { font-size: 1.05rem; margin-top: 8px; color: #e2e8f0; } .sidebar-header h3 span { color: #0066ff; }
        .sidebar-header p { font-size: 0.68rem; color: #94a3b8; margin-top: 2px; }
        .sidebar-nav { flex: 1; padding: 12px 0; overflow-y: auto; }
        .sidebar-nav a { display: flex; align-items: center; gap: 10px; padding: 12px 20px; color: #94a3b8; text-decoration: none; font-size: 0.85rem; font-weight: 500; transition: all 0.2s; border-left: 3px solid transparent; }
        .sidebar-nav a:hover, .sidebar-nav a.active { background: rgba(0,102,255,0.08); color: #fff; border-left-color: var(--primary); }
        .sidebar-nav a i { width: 20px; text-align: center; font-size: 0.9rem; }
        .sidebar-nav .badge { margin-left: auto; background: #ef4444; color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 0.65rem; font-weight: 700; }
        .sidebar-footer { padding: 14px 20px; border-top: 1px solid rgba(255,255,255,0.08); }
        .user-info { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
        .user-avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #0066ff, #339966); display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 700; color: #fff; }
        .user-name { font-size: 0.8rem; font-weight: 600; color: #e2e8f0; } .user-role { font-size: 0.65rem; color: #94a3b8; display: block; }
        .btn-logout { display: flex; align-items: center; gap: 6px; padding: 7px 12px; background: rgba(239,68,68,0.1); color: #ef4444; border-radius: 8px; text-decoration: none; font-size: 0.78rem; font-weight: 600; }
        .btn-logout:hover { background: #ef4444; color: #fff; }
        
        /* Main */
        .main-content { flex: 1; margin-left: 260px; padding: 22px 28px; min-height: 100vh; }
        .menu-toggle { display: none; background: none; border: none; font-size: 1.3rem; cursor: pointer; color: var(--text); padding: 5px; }
        .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; flex-wrap: wrap; gap: 12px; }
        .topbar h1 { font-size: 1.4rem; font-weight: 700; } .topbar .breadcrumb { font-size: 0.82rem; color: var(--muted); } .topbar .breadcrumb a { color: var(--primary); text-decoration: none; }
        
        .btn-sm { padding: 8px 16px; border-radius: 8px; text-decoration: none; font-size: 0.8rem; font-weight: 600; transition: all 0.2s; display: inline-flex; align-items: center; gap: 6px; background: #fff; color: var(--text); border: 1px solid var(--border); font-family: inherit; cursor: pointer; }
        .btn-sm:hover { border-color: var(--primary); color: var(--primary); } .btn-sm.primary { background: var(--primary); color: #fff; border-color: var(--primary); }
        
        /* Alerts */
        .alert { padding: 14px 18px; border-radius: 10px; margin-bottom: 18px; display: flex; align-items: center; gap: 10px; font-size: 0.85rem; }
        .alert-success { background: #d1fae5; color: #065f46; border: 1px solid #bbf7d0; }
        .alert-error { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
        
        /* Stats */
        .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
        .stat-card { background: var(--card); border-radius: 14px; padding: 18px 16px; border: 1px solid var(--border); transition: all 0.2s; position: relative; overflow: hidden; }
        .stat-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.05); }
        .stat-card::after { content: ''; position: absolute; top: -15px; right: -15px; width: 60px; height: 60px; border-radius: 50%; opacity: 0.04; }
        .stat-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1rem; }
        .stat-icon.green { background: rgba(34,197,94,0.08); color: var(--green); } .stat-icon.orange { background: rgba(245,158,11,0.08); color: var(--orange); }
        .stat-icon.red { background: rgba(239,68,68,0.08); color: var(--red); } .stat-icon.purple { background: rgba(139,92,246,0.08); color: var(--purple); }
        .stat-value { font-size: 1.6rem; font-weight: 800; color: var(--text); line-height: 1; margin-bottom: 3px; }
        .stat-label { font-size: 0.74rem; color: var(--muted); font-weight: 500; }
        
        /* Add Payment Form */
        .form-card { background: var(--card); border-radius: 16px; border: 1px solid var(--border); padding: 24px; margin-bottom: 24px; }
        .form-card h3 { font-size: 1.05rem; font-weight: 700; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 0.78rem; font-weight: 600; color: var(--text); margin-bottom: 4px; }
        .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 10px 14px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.85rem; font-family: inherit; outline: none; background: #fff; transition: all 0.2s; }
        .form-group textarea { resize: vertical; min-height: 50px; }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(0,102,255,0.06); }
        .btn-primary { padding: 11px 28px; background: var(--primary); color: #fff; border: none; border-radius: 8px; font-size: 0.85rem; font-weight: 700; cursor: pointer; font-family: inherit; display: inline-flex; align-items: center; gap: 6px; }
        .btn-primary:hover { background: #0052cc; }
        
        /* Tabs */
        .status-tabs { display: flex; gap: 6px; margin-bottom: 18px; flex-wrap: wrap; }
        .status-tab { padding: 9px 16px; border-radius: 8px; text-decoration: none; font-size: 0.8rem; font-weight: 600; transition: all 0.2s; background: #fff; border: 1px solid var(--border); color: var(--muted); }
        .status-tab:hover { border-color: var(--primary); color: var(--primary); } .status-tab.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        .status-tab .count { background: rgba(0,0,0,0.06); padding: 2px 8px; border-radius: 10px; font-size: 0.68rem; } .status-tab.active .count { background: rgba(255,255,255,0.2); }
        
        /* Chart */
        .chart-card { background: var(--card); border-radius: 14px; border: 1px solid var(--border); padding: 20px; margin-bottom: 20px; }
        .chart-card h4 { font-size: 0.9rem; font-weight: 700; margin-bottom: 14px; }
        .mini-chart { display: flex; align-items: flex-end; gap: 8px; height: 80px; }
        .chart-bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; }
        .chart-bar { width: 100%; background: linear-gradient(180deg, var(--green), rgba(34,197,94,0.2)); border-radius: 4px 4px 0 0; min-height: 4px; transition: height 0.5s ease; }
        .chart-label { font-size: 0.62rem; color: var(--muted); font-weight: 500; }
        
        /* Table */
        .table-card { background: var(--card); border-radius: 14px; border: 1px solid var(--border); overflow: hidden; }
        table { width: 100%; border-collapse: collapse; }
        table th { background: #f8fafc; padding: 13px 16px; text-align: left; font-size: 0.72rem; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid var(--border); }
        table td { padding: 12px 16px; border-bottom: 1px solid #f8fafc; font-size: 0.85rem; color: var(--text); }
        table tr:hover { background: #f8fafc; } table tr:last-child td { border-bottom: none; }
        
        .badge { padding: 4px 10px; border-radius: 6px; font-size: 0.65rem; font-weight: 700; text-transform: uppercase; }
        .badge-completed { background: #d1fae5; color: #065f46; } .badge-pending { background: #fef3c7; color: #b45309; }
        .badge-failed { background: #fef2f2; color: #dc2626; } .badge-refunded { background: #f1f5f9; color: #64748b; }
        
        .type-tag { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 0.65rem; font-weight: 600; }
        .type-advance { background: #dbeafe; color: #1d4ed8; } .type-milestone { background: #e0e7ff; color: #4338ca; }
        .type-final { background: #d1fae5; color: #065f46; } .type-maintenance { background: #fef3c7; color: #b45309; } .type-other { background: #f1f5f9; color: #64748b; }
        
        .btn-xs { padding: 5px 10px; border-radius: 4px; border: 1px solid var(--border); background: #fff; cursor: pointer; font-size: 0.68rem; font-weight: 600; transition: all 0.2s; font-family: inherit; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px; text-decoration: none; color: var(--muted); }
        .btn-xs:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-xs.complete:hover { background: var(--green); border-color: var(--green); }
        .btn-xs.danger:hover { background: var(--red); border-color: var(--red); }
        
        .pagination { display: flex; justify-content: center; gap: 6px; margin-top: 22px; }
        .pagination a { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 0.82rem; font-weight: 600; border: 1px solid var(--border); color: var(--muted); background: #fff; transition: all 0.2s; }
        .pagination a:hover, .pagination a.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        .no-data { text-align: center; padding: 50px; color: var(--muted); } .no-data i { font-size: 3rem; display: block; margin-bottom: 12px; color: #ccc; }
        
        @media (max-width: 1024px) { .form-row { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 768px) { .sidebar { transform: translateX(-100%); } .sidebar.open { transform: translateX(0); } .main-content { margin-left: 0; padding: 18px 14px; } .menu-toggle { display: block; } .stats-row { grid-template-columns: repeat(2, 1fr); } .form-row { grid-template-columns: 1fr; } }
        @media (max-width: 480px) { .stats-row { grid-template-columns: 1fr; } }
    </style>
</head>
<body>
    
    <aside class="sidebar" id="sidebar">
        <div class="sidebar-header"><img src="../assets/sapcod_logo.png" alt="SapCod Logo" height="45"><p>Administrator Panel</p></div>
        <nav class="sidebar-nav">
            <a href="dashboard.php"><i class="fas fa-th-large"></i> Dashboard</a>
            <a href="contacts.php"><i class="fas fa-envelope"></i> Contact Inquiries<?php if ($counts['new_contacts'] > 0): ?><span class="badge"><?php echo $counts['new_contacts']; ?></span><?php endif; ?></a>
            <a href="quotes.php"><i class="fas fa-file-invoice"></i> Quote Requests<?php if ($counts['new_quotes'] > 0): ?><span class="badge"><?php echo $counts['new_quotes']; ?></span><?php endif; ?></a>
            <a href="newsletters.php"><i class="fas fa-newspaper"></i> Newsletter<span class="badge green"><?php echo $counts['subscribers']; ?></span></a>
            <a href="clients.php"><i class="fas fa-users"></i> Clients</a>
            <a href="projects.php"><i class="fas fa-briefcase"></i> Projects</a>
            <a href="payments.php" class="active"><i class="fas fa-credit-card"></i> Payments<?php if ($count_pending > 0): ?><span class="badge"><?php echo $count_pending; ?></span><?php endif; ?></a>
            <a href="testimonials.php"><i class="fas fa-star"></i> Testimonials</a>
            <a href="settings.php"><i class="fas fa-cog"></i> Settings</a>
        </nav>
        <div class="sidebar-footer"><div class="user-info"><div class="user-avatar"><?php echo strtoupper(substr($admin['full_name'], 0, 1)); ?></div><div><div class="user-name"><?php echo htmlspecialchars($admin['full_name']); ?></div><span class="user-role"><?php echo ucfirst($admin['role']); ?></span></div></div><a href="logout.php" class="btn-logout"><i class="fas fa-sign-out-alt"></i> Logout</a></div>
    </aside>
    
    <div class="main-content">
        <div class="topbar">
            <div style="display:flex;align-items:center;gap:10px;"><button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button><div><h1>Payment Management</h1><p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Payments</p></div></div>
            <button class="btn-sm primary" onclick="document.getElementById('addPaymentForm').scrollIntoView({behavior:'smooth'});"><i class="fas fa-plus"></i> Add Payment</button>
        </div>
        
        <?php if (isset($success_msg)): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> <?php echo $success_msg; ?></div><?php endif; ?>
        <?php if (isset($error_msg)): ?><div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?php echo $error_msg; ?></div><?php endif; ?>
        <?php if (isset($_GET['msg'])): ?>
            <?php if ($_GET['msg'] === 'added'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Payment added successfully!</div>
            <?php elseif ($_GET['msg'] === 'updated'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Payment updated!</div>
            <?php elseif ($_GET['msg'] === 'deleted'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Payment deleted!</div><?php endif; ?>
        <?php endif; ?>
        
        <!-- Stats -->
        <div class="stats-row">
            <div class="stat-card"><div class="stat-icon green"><i class="fas fa-check-circle"></i></div><div class="stat-value">$<?php echo number_format($total_paid, 0); ?></div><div class="stat-label">Total Paid</div></div>
            <div class="stat-card"><div class="stat-icon orange"><i class="fas fa-clock"></i></div><div class="stat-value">$<?php echo number_format($total_pending, 0); ?></div><div class="stat-label">Pending</div></div>
            <div class="stat-card"><div class="stat-icon red"><i class="fas fa-times-circle"></i></div><div class="stat-value">$<?php echo number_format($total_failed, 0); ?></div><div class="stat-label">Failed</div></div>
            <div class="stat-card"><div class="stat-icon purple"><i class="fas fa-calendar-alt"></i></div><div class="stat-value">$<?php echo number_format($this_month, 0); ?></div><div class="stat-label">This Month</div></div>
        </div>
        
        <!-- Add Payment Form -->
        <div class="form-card" id="addPaymentForm">
            <h3><i class="fas fa-plus-circle"></i> Record New Payment</h3>
            <form method="POST">
                <div class="form-row">
                    <div class="form-group"><label>Client *</label><select name="client_id" required><option value="">Select Client</option><?php if ($clients_list) { mysqli_data_seek($clients_list, 0); while ($cl = $clients_list->fetch_assoc()): ?><option value="<?php echo $cl['id']; ?>"><?php echo htmlspecialchars($cl['full_name']); ?> (<?php echo $cl['client_id']; ?>)</option><?php endwhile; } ?></select></div>
                    <div class="form-group"><label>Project (Optional)</label><select name="project_id"><option value="0">No Project</option><?php if ($projects_list) { mysqli_data_seek($projects_list, 0); while ($proj = $projects_list->fetch_assoc()): ?><option value="<?php echo $proj['id']; ?>"><?php echo htmlspecialchars($proj['project_name']); ?> (<?php echo $proj['project_id']; ?>)</option><?php endwhile; } ?></select></div>
                    <div class="form-group"><label>Amount *</label><input type="number" name="amount" step="0.01" min="0.01" placeholder="0.00" required></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Payment Type</label><select name="payment_type"><option value="advance">Advance</option><option value="milestone">Milestone</option><option value="final">Final Payment</option><option value="maintenance">Maintenance</option><option value="other">Other</option></select></div>
                    <div class="form-group"><label>Payment Method</label><select name="payment_method"><option value="bank_transfer">Bank Transfer</option><option value="credit_card">Credit Card</option><option value="paypal">PayPal</option><option value="upi">UPI</option><option value="crypto">Crypto</option><option value="other">Other</option></select></div>
                    <div class="form-group"><label>Status</label><select name="status"><option value="pending">Pending</option><option value="completed">Completed</option></select></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Transaction ID</label><input type="text" name="transaction_id" placeholder="e.g., TXN123456"></div>
                    <div class="form-group"><label>Payment Date</label><input type="date" name="payment_date"></div>
                    <div class="form-group"><label>Due Date</label><input type="date" name="due_date"></div>
                </div>
                <div class="form-group"><label>Notes</label><textarea name="notes" rows="2" placeholder="Any additional notes..."></textarea></div>
                <button type="submit" name="add_payment" class="btn-primary"><i class="fas fa-plus"></i> Record Payment</button>
            </form>
        </div>
        
        <!-- Status Tabs -->
        <div class="status-tabs">
            <?php foreach ($status_counts as $key => $count): ?>
            <a href="?status=<?php echo $key; ?>" class="status-tab <?php echo $status_filter === $key ? 'active' : ''; ?>"><?php echo ucfirst($key); ?> <span class="count"><?php echo $count; ?></span></a>
            <?php endforeach; ?>
        </div>
        
        <!-- Monthly Chart -->
        <div class="chart-card">
            <h4><i class="fas fa-chart-line"></i> Monthly Revenue (6 Months)</h4>
            <div class="mini-chart">
                <?php $monthly_data = []; if ($monthly_revenue) { while ($m = $monthly_revenue->fetch_assoc()) { $monthly_data[$m['month']] = $m['total']; } } $months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; $cm = date('n'); $disp = []; for ($i = 5; $i >= 0; $i--) { $disp[] = $months[($cm - $i - 1 + 12) % 12]; } $mv = max($monthly_data ?: [1]); foreach ($disp as $mon): $val = $monthly_data[$mon] ?? 0; $h = $mv > 0 ? ($val / $mv) * 100 : 0; ?>
                <div class="chart-bar-wrap"><div class="chart-bar" style="height:<?php echo max($h, 4); ?>%"></div><span class="chart-label"><?php echo $mon; ?></span></div>
                <?php endforeach; ?>
            </div>
        </div>
        
        <!-- Search & Filter -->
        <form method="GET" style="display:flex;gap:10px;margin-bottom:18px;flex-wrap:wrap;">
            <input type="hidden" name="status" value="<?php echo $status_filter; ?>">
            <input type="text" name="search" placeholder="Search by invoice, client, project..." value="<?php echo htmlspecialchars($search); ?>" style="flex:1;min-width:200px;padding:10px 14px;border:1px solid var(--border);border-radius:8px;font-size:0.85rem;font-family:inherit;outline:none;">
            <select name="type" onchange="this.form.submit()" style="padding:10px;border:1px solid var(--border);border-radius:8px;"><option value="all" <?php echo $type_filter==='all'?'selected':''; ?>>All Types</option><option value="advance" <?php echo $type_filter==='advance'?'selected':''; ?>>Advance</option><option value="milestone" <?php echo $type_filter==='milestone'?'selected':''; ?>>Milestone</option><option value="final" <?php echo $type_filter==='final'?'selected':''; ?>>Final</option></select>
            <select name="client" onchange="this.form.submit()" style="padding:10px;border:1px solid var(--border);border-radius:8px;"><option value="">All Clients</option><?php if ($clients_list) { mysqli_data_seek($clients_list, 0); while ($cl = $clients_list->fetch_assoc()): ?><option value="<?php echo $cl['id']; ?>" <?php echo $client_filter==$cl['id']?'selected':''; ?>><?php echo htmlspecialchars($cl['full_name']); ?></option><?php endwhile; } ?></select>
            <button type="submit" class="btn-sm primary">Search</button>
            <?php if (!empty($search) || !empty($client_filter) || $type_filter!=='all'): ?><a href="payments.php?status=<?php echo $status_filter; ?>" class="btn-sm">Clear</a><?php endif; ?>
        </form>
        
        <!-- Table -->
        <div class="table-card">
            <?php if ($payments && $payments->num_rows > 0): ?>
            <div style="overflow-x:auto;"><table><thead><tr><th>Invoice</th><th>Client</th><th>Project</th><th>Amount</th><th>Type</th><th>Method</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead><tbody>
                <?php while ($pay = $payments->fetch_assoc()): ?>
                <tr>
                    <td><strong><?php echo $pay['invoice_id']; ?></strong><?php if ($pay['transaction_id']): ?><br><small>TXN: <?php echo htmlspecialchars($pay['transaction_id']); ?></small><?php endif; ?></td>
                    <td><strong><?php echo htmlspecialchars($pay['client_name']); ?></strong><br><small><?php echo $pay['client_code']; ?></small></td>
                    <td><?php echo htmlspecialchars($pay['project_name'] ?? 'N/A'); ?></td>
                    <td><strong style="color:var(--primary);">$<?php echo number_format($pay['amount'], 2); ?></strong></td>
                    <td><span class="type-tag type-<?php echo $pay['payment_type']; ?>"><?php echo ucfirst($pay['payment_type']); ?></span></td>
                    <td><?php echo ucfirst(str_replace('_', ' ', $pay['payment_method'])); ?></td>
                    <td><span class="badge badge-<?php echo $pay['status']; ?>"><?php echo ucfirst($pay['status']); ?></span></td>
                    <td><small><?php echo $pay['payment_date'] ? date('M d, Y', strtotime($pay['payment_date'])) : ($pay['due_date'] ? 'Due: '.date('M d, Y', strtotime($pay['due_date'])) : '-'); ?></small></td>
                    <td>
                        <div style="display:flex;gap:4px;flex-wrap:wrap;">
                            <?php if ($pay['status'] === 'pending'): ?>
                            <form method="POST" style="display:inline;"><input type="hidden" name="payment_id" value="<?php echo $pay['id']; ?>"><input type="hidden" name="new_status" value="completed"><button type="submit" name="update_status" class="btn-xs complete" title="Mark Complete"><i class="fas fa-check"></i></button></form>
                            <form method="POST" style="display:inline;"><input type="hidden" name="payment_id" value="<?php echo $pay['id']; ?>"><input type="hidden" name="new_status" value="failed"><button type="submit" name="update_status" class="btn-xs" style="color:var(--red);" title="Mark Failed"><i class="fas fa-times"></i></button></form>
                            <?php endif; ?>
                            <a href="?delete=<?php echo $pay['id']; ?>&confirm=yes" class="btn-xs danger" onclick="return confirm('Delete?')"><i class="fas fa-trash"></i></a>
                        </div>
                    </td>
                </tr>
                <?php endwhile; ?>
            </tbody></table></div>
            <?php else: ?><div class="no-data"><i class="fas fa-credit-card"></i><h3>No Payments Found</h3></div><?php endif; ?>
        </div>
        
        <?php if ($total_pages > 1): ?><div class="pagination"><?php if ($page > 1): ?><a href="?page=<?php echo $page-1; ?>&status=<?php echo $status_filter; ?>&type=<?php echo $type_filter; ?>&search=<?php echo urlencode($search); ?>&client=<?php echo $client_filter; ?>"><i class="fas fa-chevron-left"></i></a><?php endif; ?><?php $s = max(1, $page - 2); $e = min($total_pages, $page + 2); if ($s > 1) { echo '<a href="?page=1">1</a>'; if ($s > 2) echo '<span>...</span>'; } for ($i = $s; $i <= $e; $i++): ?><a href="?page=<?php echo $i; ?>&status=<?php echo $status_filter; ?>&type=<?php echo $type_filter; ?>&search=<?php echo urlencode($search); ?>&client=<?php echo $client_filter; ?>" class="<?php echo $i===$page?'active':''; ?>"><?php echo $i; ?></a><?php endfor; if ($e < $total_pages) { if ($e < $total_pages - 1) echo '<span>...</span>'; echo '<a href="?page='.$total_pages.'">'.$total_pages.'</a>'; } ?><?php if ($page < $total_pages): ?><a href="?page=<?php echo $page+1; ?>&status=<?php echo $status_filter; ?>&type=<?php echo $type_filter; ?>&search=<?php echo urlencode($search); ?>&client=<?php echo $client_filter; ?>"><i class="fas fa-chevron-right"></i></a><?php endif; ?></div><?php endif; ?>
    </div>
    
    <script>
        document.getElementById('menuToggle').addEventListener('click', function() { document.getElementById('sidebar').classList.toggle('open'); });
        document.addEventListener('click', function(e) { var s = document.getElementById('sidebar'), t = document.getElementById('menuToggle'); if (!s.contains(e.target) && !t.contains(e.target)) s.classList.remove('open'); });
        document.querySelectorAll('.chart-bar').forEach(function(bar) { var w = bar.style.width; bar.style.width = '0'; setTimeout(function() { bar.style.width = w; }, 200); });
    </script>
</body>
</html>