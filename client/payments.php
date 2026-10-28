<?php
require_once 'client-config.php';
requireClientLogin();

$client_id = $_SESSION['client_id'];
$db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Get all payments for this client
$payments_query = $db->query("SELECT cp.*, cproj.project_name 
    FROM client_payments cp 
    LEFT JOIN client_projects cproj ON cp.project_id = cproj.id 
    WHERE cp.client_id = {$client_id} 
    ORDER BY cp.created_at DESC");

// Get payment statistics
$total_paid = $db->query("SELECT SUM(amount) as total FROM client_payments WHERE client_id = {$client_id} AND status = 'completed'")->fetch_assoc()['total'] ?? 0;
$total_pending = $db->query("SELECT SUM(amount) as total FROM client_payments WHERE client_id = {$client_id} AND status = 'pending'")->fetch_assoc()['total'] ?? 0;
$total_amount = $db->query("SELECT SUM(amount) as total FROM client_payments WHERE client_id = {$client_id}")->fetch_assoc()['total'] ?? 0;
$invoice_count = $db->query("SELECT COUNT(*) as count FROM client_payments WHERE client_id = {$client_id}")->fetch_assoc()['count'] ?? 0;
$paid_count = $db->query("SELECT COUNT(*) as count FROM client_payments WHERE client_id = {$client_id} AND status = 'completed'")->fetch_assoc()['count'] ?? 0;
$pending_count = $db->query("SELECT COUNT(*) as count FROM client_payments WHERE client_id = {$client_id} AND status = 'pending'")->fetch_assoc()['count'] ?? 0;

// Get selected payment details if ID is provided
$selected_payment = null;
if (isset($_GET['id'])) {
    $payment_id = intval($_GET['id']);
    $payment_result = $db->query("SELECT cp.*, cproj.project_name 
        FROM client_payments cp 
        LEFT JOIN client_projects cproj ON cp.project_id = cproj.id 
        WHERE cp.id = {$payment_id} AND cp.client_id = {$client_id}");
    
    if ($payment_result && $payment_result->num_rows > 0) {
        $selected_payment = $payment_result->fetch_assoc();
    }
}

// Get payment methods distribution
$payment_methods = $db->query("SELECT payment_method, COUNT(*) as count, SUM(amount) as total 
    FROM client_payments 
    WHERE client_id = {$client_id} AND status = 'completed' 
    GROUP BY payment_method");

// Get monthly payment summary (last 12 months)
$monthly_summary = $db->query("SELECT 
    DATE_FORMAT(payment_date, '%Y-%m') as month,
    SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END) as paid,
    SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending
    FROM client_payments 
    WHERE client_id = {$client_id} AND payment_date IS NOT NULL
    GROUP BY DATE_FORMAT(payment_date, '%Y-%m')
    ORDER BY month DESC 
    LIMIT 12");

$db->close();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Payments - SapCod Client Portal</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        :root {
            --sidebar-bg: #0f172a;
            --primary: #0066ff;
            --green: #22c55e;
            --purple: #8b5cf6;
            --orange: #f59e0b;
            --red: #ef4444;
            --teal: #14b8a6;
            --bg: #f1f5f9;
            --card: #ffffff;
            --text: #1e293b;
            --muted: #64748b;
            --border: #e2e8f0;
        }
        
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
            font-family: 'Segoe UI', 'Inter', -apple-system, sans-serif;
            background: var(--bg);
            color: var(--text);
            display: flex;
            min-height: 100vh;
        }
        
        /* ===== SIDEBAR ===== */
        .sidebar {
            width: 260px; min-width: 260px;
            background: var(--sidebar-bg); color: #fff;
            display: flex; flex-direction: column;
            position: fixed; top: 0; left: 0; bottom: 0;
            z-index: 100; transition: transform 0.3s;
        }
        
        .sidebar-header {
            padding: 25px 20px; text-align: center;
            border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        
        .sidebar-header .logo-sm {
            width: 42px; height: 42px;
            background: linear-gradient(135deg, #0066ff, #339966);
            border-radius: 10px;
            display: inline-flex; align-items: center; justify-content: center;
            font-size: 1.1rem; font-weight: 800; color: #fff;
        }
        
        .sidebar-header h4 { font-size: 0.95rem; margin-top: 8px; color: #e2e8f0; }
        .sidebar-header span { font-size: 0.7rem; color: #94a3b8; display: block; }
        
        .sidebar-nav { flex: 1; padding: 15px 0; overflow-y: auto; }
        
        .sidebar-nav a {
            display: flex; align-items: center; gap: 10px;
            padding: 13px 20px; color: #94a3b8;
            text-decoration: none; font-size: 0.88rem; font-weight: 500;
            transition: all 0.2s; border-left: 3px solid transparent;
        }
        
        .sidebar-nav a:hover, .sidebar-nav a.active {
            background: rgba(0,102,255,0.08); color: #fff;
            border-left-color: var(--primary);
        }
        
        .sidebar-nav a i { width: 20px; text-align: center; }
        
        .sidebar-footer {
            padding: 15px 20px; border-top: 1px solid rgba(255,255,255,0.08);
        }
        
        .user-info { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
        
        .user-avatar {
            width: 36px; height: 36px; border-radius: 50%;
            background: linear-gradient(135deg, #0066ff, #339966);
            display: flex; align-items: center; justify-content: center;
            font-size: 0.85rem; font-weight: 700; color: #fff;
        }
        
        .user-name { font-size: 0.82rem; font-weight: 600; color: #e2e8f0; }
        .user-email { font-size: 0.7rem; color: #94a3b8; display: block; }
        
        .btn-logout {
            display: flex; align-items: center; gap: 8px; padding: 8px 14px;
            background: rgba(239,68,68,0.1); color: #ef4444;
            border-radius: 8px; text-decoration: none; font-size: 0.8rem; font-weight: 600;
        }
        .btn-logout:hover { background: #ef4444; color: #fff; }
        
        /* ===== MAIN CONTENT ===== */
        .main-content {
            flex: 1; margin-left: 260px; padding: 25px 30px; min-height: 100vh;
        }
        
        .menu-toggle {
            display: none; background: none; border: none;
            font-size: 1.3rem; cursor: pointer; color: var(--text); padding: 5px;
        }
        
        /* Top Bar */
        .topbar {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 25px; flex-wrap: wrap; gap: 15px;
        }
        
        .topbar h1 { font-size: 1.5rem; font-weight: 700; }
        .topbar .breadcrumb { font-size: 0.82rem; color: var(--muted); }
        .topbar .breadcrumb a { color: var(--primary); text-decoration: none; }
        
        .btn-export {
            padding: 8px 16px; background: var(--green); color: #fff;
            border-radius: 8px; text-decoration: none; font-size: 0.82rem;
            font-weight: 600; display: inline-flex; align-items: center; gap: 6px;
        }
        .btn-export:hover { background: #16a34a; }
        
        /* Stats Grid */
        .stats-grid {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 25px;
        }
        
        .stat-card {
            background: var(--card); border-radius: 14px; padding: 20px;
            border: 1px solid var(--border); text-align: center;
            transition: all 0.2s;
        }
        
        .stat-card:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(0,0,0,0.05); }
        
        .stat-icon {
            width: 42px; height: 42px; border-radius: 10px;
            display: inline-flex; align-items: center; justify-content: center;
            font-size: 1.1rem; margin-bottom: 10px;
        }
        
        .stat-icon.blue { background: rgba(0,102,255,0.08); color: #0066ff; }
        .stat-icon.green { background: rgba(34,197,94,0.08); color: #22c55e; }
        .stat-icon.purple { background: rgba(139,92,246,0.08); color: #8b5cf6; }
        .stat-icon.orange { background: rgba(245,158,11,0.08); color: #f59e0b; }
        
        .stat-value { font-size: 1.6rem; font-weight: 800; color: var(--text); line-height: 1; }
        .stat-label { font-size: 0.75rem; color: var(--muted); margin-top: 4px; }
        
        /* Section Card */
        .section-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border);
            padding: 20px 24px; margin-bottom: 20px;
        }
        
        .section-header {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border);
        }
        
        .section-header h3 { font-size: 1.05rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
        .section-header h3 i { color: var(--primary); }
        
        /* Detail Grid */
        .detail-grid {
            display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;
        }
        
        /* Payment Table */
        .table-wrap { overflow-x: auto; }
        
        table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
        
        table th {
            background: #f8fafc; padding: 12px 14px; text-align: left;
            font-size: 0.72rem; font-weight: 700; color: var(--muted);
            text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid var(--border);
        }
        
        table td { padding: 12px 14px; border-bottom: 1px solid #f8fafc; }
        table tr:hover { background: #f8fafc; }
        table tr.clickable { cursor: pointer; }
        table tr.clickable:hover { background: #eff6ff; }
        table tr.selected { background: #eff6ff; border-left: 3px solid var(--primary); }
        
        /* Badges */
        .badge {
            padding: 4px 10px; border-radius: 6px; font-size: 0.68rem;
            font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
        }
        
        .badge-completed { background: #d1fae5; color: #065f46; }
        .badge-pending { background: #fef3c7; color: #b45309; }
        .badge-failed { background: #fef2f2; color: #dc2626; }
        .badge-refunded { background: #f1f5f9; color: #64748b; }
        
        .payment-type-tag {
            display: inline-block; padding: 3px 8px; border-radius: 4px;
            font-size: 0.68rem; font-weight: 600;
        }
        
        .type-advance { background: #dbeafe; color: #1d4ed8; }
        .type-milestone { background: #e0e7ff; color: #4338ca; }
        .type-final { background: #d1fae5; color: #065f46; }
        .type-maintenance { background: #fef3c7; color: #b45309; }
        .type-other { background: #f1f5f9; color: #64748b; }
        
        .method-tag {
            display: inline-block; padding: 3px 8px; border-radius: 4px;
            font-size: 0.68rem; font-weight: 600;
            background: #f1f5f9; color: #64748b;
        }
        
        /* Payment Detail Card */
        .payment-detail-card {
            background: #f8fafc; border-radius: 14px; padding: 24px;
            border: 1px solid var(--border);
        }
        
        .detail-row {
            display: flex; justify-content: space-between; padding: 10px 0;
            border-bottom: 1px solid #f1f5f9; font-size: 0.85rem;
        }
        
        .detail-row:last-child { border-bottom: none; }
        .detail-label { font-weight: 600; color: var(--text); }
        .detail-value { color: var(--muted); }
        .detail-value.highlight { color: var(--primary); font-weight: 700; }
        
        /* Payment Method Distribution */
        .method-bar {
            display: flex; align-items: center; gap: 10px; margin-bottom: 10px;
        }
        
        .method-name { width: 100px; font-size: 0.78rem; font-weight: 600; color: var(--text); }
        .method-bar-wrap { flex: 1; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
        .method-bar-fill { height: 100%; border-radius: 4px; background: var(--primary); }
        .method-amount { font-size: 0.78rem; font-weight: 600; color: var(--muted); width: 80px; text-align: right; }
        
        /* Monthly Chart */
        .monthly-list { display: flex; flex-direction: column; gap: 6px; }
        
        .monthly-item {
            display: flex; align-items: center; gap: 10px; padding: 8px 0;
        }
        
        .monthly-label { font-size: 0.75rem; font-weight: 600; color: var(--text); width: 60px; }
        .monthly-bar-wrap { flex: 1; height: 20px; background: #e2e8f0; border-radius: 4px; overflow: hidden; display: flex; }
        .monthly-bar-paid { height: 100%; background: var(--green); transition: width 0.5s; }
        .monthly-bar-pending { height: 100%; background: var(--orange); transition: width 0.5s; }
        .monthly-amount { font-size: 0.72rem; font-weight: 600; color: var(--muted); width: 80px; text-align: right; }
        
        /* Back Button */
        .back-btn {
            display: inline-flex; align-items: center; gap: 6px;
            padding: 8px 14px; background: #fff; border: 1px solid var(--border);
            border-radius: 8px; text-decoration: none; color: var(--muted);
            font-size: 0.82rem; font-weight: 600; margin-bottom: 20px; transition: all 0.2s;
        }
        
        .back-btn:hover { border-color: var(--primary); color: var(--primary); }
        
        .no-data { text-align: center; padding: 40px; color: var(--muted); }
        .no-data i { font-size: 3rem; display: block; margin-bottom: 12px; color: #ccc; }
        
        /* Responsive */
        @media (max-width: 1024px) {
            .detail-grid { grid-template-columns: 1fr; }
            .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
        
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 20px 15px; }
            .menu-toggle { display: block; }
            .stats-grid { grid-template-columns: 1fr 1fr; }
        }
        
        @media (max-width: 480px) {
            .stats-grid { grid-template-columns: 1fr; }
        }
    </style>
</head>
<body>
    
    <!-- ===== SIDEBAR ===== -->
    <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
            <img src="../assets/sapcod_logo.png" alt="SapCod Logo" height="45">
            <span>Portal</span>
        </div>
        
        <nav class="sidebar-nav">
            <a href="dashboard.php"><i class="fas fa-th-large"></i> Dashboard</a>
            <a href="projects.php"><i class="fas fa-briefcase"></i> My Projects</a>
            <a href="payments.php" class="active"><i class="fas fa-credit-card"></i> Payments</a>
            <a href="manager.php"><i class="fas fa-user-tie"></i> Relationship Manager</a>
            <a href="profile.php"><i class="fas fa-user-circle"></i> Profile</a>
        </nav>
        
        <div class="sidebar-footer">
            <div class="user-info">
                <div class="user-avatar"><?php echo strtoupper(substr($_SESSION['client_name'], 0, 1)); ?></div>
                <div>
                    <div class="user-name"><?php echo htmlspecialchars($_SESSION['client_name']); ?></div>
                    <span class="user-email"><?php echo htmlspecialchars($_SESSION['client_email']); ?></span>
                </div>
            </div>
            <a href="logout.php" class="btn-logout"><i class="fas fa-sign-out-alt"></i> Logout</a>
        </div>
    </aside>
    
    <!-- ===== MAIN CONTENT ===== -->
    <div class="main-content">
        
        <!-- Top Bar -->
        <div class="topbar">
            <div style="display:flex;align-items:center;gap:10px;">
                <button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button>
                <div>
                    <h1>
                        <?php if ($selected_payment): ?>
                            <a href="payments.php" class="back-btn"><i class="fas fa-arrow-left"></i> Back to Payments</a>
                            Invoice: <?php echo htmlspecialchars($selected_payment['invoice_id']); ?>
                        <?php else: ?>
                            Payment History
                        <?php endif; ?>
                    </h1>
                    <p class="breadcrumb">Client Portal / Payments</p>
                </div>
            </div>
            <?php if (!$selected_payment): ?>
            <a href="#" class="btn-export" onclick="window.print()">
                <i class="fas fa-download"></i> Export Statement
            </a>
            <?php endif; ?>
        </div>
        
        <?php if (!$selected_payment): ?>
        <!-- ===== PAYMENTS LIST VIEW ===== -->
        
        <!-- Stats -->
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon blue"><i class="fas fa-file-invoice"></i></div>
                <div class="stat-value"><?php echo $invoice_count; ?></div>
                <div class="stat-label">Total Invoices</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon green"><i class="fas fa-check-circle"></i></div>
                <div class="stat-value">$<?php echo number_format($total_paid, 2); ?></div>
                <div class="stat-label">Total Paid</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon orange"><i class="fas fa-clock"></i></div>
                <div class="stat-value">$<?php echo number_format($total_pending, 2); ?></div>
                <div class="stat-label">Pending Amount</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon purple"><i class="fas fa-calculator"></i></div>
                <div class="stat-value">$<?php echo number_format($total_amount, 2); ?></div>
                <div class="stat-label">Total Amount</div>
            </div>
        </div>
        
        <div class="detail-grid">
            
            <!-- Payment Table -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-list"></i> All Transactions</h3>
                    <span style="font-size:0.78rem;color:var(--muted);"><?php echo $invoice_count; ?> records</span>
                </div>
                
                <?php if ($payments_query && $payments_query->num_rows > 0): ?>
                <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Invoice</th>
                            <th>Project</th>
                            <th>Amount</th>
                            <th>Type</th>
                            <th>Method</th>
                            <th>Status</th>
                            <th>Date</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php while ($pay = $payments_query->fetch_assoc()): ?>
                        <tr class="clickable <?php echo isset($_GET['id']) && $_GET['id'] == $pay['id'] ? 'selected' : ''; ?>" onclick="window.location='payments.php?id=<?php echo $pay['id']; ?>'">
                            <td><strong><?php echo htmlspecialchars($pay['invoice_id']); ?></strong></td>
                            <td style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                                <?php echo htmlspecialchars($pay['project_name'] ?? 'N/A'); ?>
                            </td>
                            <td><strong>$<?php echo number_format($pay['amount'], 2); ?></strong></td>
                            <td><span class="payment-type-tag type-<?php echo $pay['payment_type']; ?>"><?php echo ucfirst($pay['payment_type']); ?></span></td>
                            <td><span class="method-tag"><?php echo ucfirst(str_replace('_', ' ', $pay['payment_method'])); ?></span></td>
                            <td><span class="badge badge-<?php echo $pay['status']; ?>"><?php echo ucfirst($pay['status']); ?></span></td>
                            <td><small><?php echo $pay['payment_date'] ? date('M d, Y', strtotime($pay['payment_date'])) : ($pay['due_date'] ? 'Due: ' . date('M d, Y', strtotime($pay['due_date'])) : 'N/A'); ?></small></td>
                            <td><a href="payments.php?id=<?php echo $pay['id']; ?>" style="color:var(--primary);text-decoration:none;font-weight:600;font-size:0.8rem;">View →</a></td>
                        </tr>
                        <?php endwhile; ?>
                    </tbody>
                </table>
                </div>
                <?php else: ?>
                <div class="no-data">
                    <i class="fas fa-credit-card"></i>
                    <h4>No Payments Found</h4>
                    <p>Your payment history will appear here.</p>
                </div>
                <?php endif; ?>
            </div>
            
            <!-- Right Column: Summary -->
            <div style="display:flex;flex-direction:column;gap:20px;">
                
                <!-- Payment Method Distribution -->
                <div class="section-card">
                    <div class="section-header">
                        <h3><i class="fas fa-chart-pie"></i> Payment Methods</h3>
                    </div>
                    
                    <?php if ($payment_methods && $payment_methods->num_rows > 0): 
                        $max_amount = 0;
                        $methods_data = [];
                        while ($m = $payment_methods->fetch_assoc()) {
                            $methods_data[] = $m;
                            if ($m['total'] > $max_amount) $max_amount = $m['total'];
                        }
                    ?>
                        <?php foreach ($methods_data as $method): 
                            $percentage = $max_amount > 0 ? ($method['total'] / $max_amount) * 100 : 0;
                        ?>
                        <div class="method-bar">
                            <span class="method-name"><?php echo ucfirst(str_replace('_', ' ', $method['payment_method'])); ?></span>
                            <div class="method-bar-wrap">
                                <div class="method-bar-fill" style="width:<?php echo $percentage; ?>%"></div>
                            </div>
                            <span class="method-amount">$<?php echo number_format($method['total'], 2); ?></span>
                        </div>
                        <?php endforeach; ?>
                    <?php else: ?>
                    <div class="no-data" style="padding:20px;"><p>No payment data yet.</p></div>
                    <?php endif; ?>
                </div>
                
                <!-- Monthly Summary -->
                <div class="section-card">
                    <div class="section-header">
                        <h3><i class="fas fa-chart-bar"></i> Monthly Summary</h3>
                    </div>
                    
                    <?php if ($monthly_summary && $monthly_summary->num_rows > 0): 
                        $max_monthly = 0;
                        $monthly_data = [];
                        while ($m = $monthly_summary->fetch_assoc()) {
                            $monthly_data[] = $m;
                            $total_m = $m['paid'] + $m['pending'];
                            if ($total_m > $max_monthly) $max_monthly = $total_m;
                        }
                        $monthly_data = array_reverse($monthly_data);
                    ?>
                    <div class="monthly-list">
                        <?php foreach ($monthly_data as $month): 
                            $total_m = $month['paid'] + $month['pending'];
                            $paid_pct = $max_monthly > 0 ? ($month['paid'] / $max_monthly) * 100 : 0;
                            $pending_pct = $max_monthly > 0 ? ($month['pending'] / $max_monthly) * 100 : 0;
                        ?>
                        <div class="monthly-item">
                            <span class="monthly-label"><?php echo date('M Y', strtotime($month['month'] . '-01')); ?></span>
                            <div class="monthly-bar-wrap">
                                <div class="monthly-bar-paid" style="width:<?php echo $paid_pct; ?>%"></div>
                                <div class="monthly-bar-pending" style="width:<?php echo $pending_pct; ?>%"></div>
                            </div>
                            <span class="monthly-amount">$<?php echo number_format($total_m, 0); ?></span>
                        </div>
                        <?php endforeach; ?>
                    </div>
                    <div style="display:flex;gap:15px;margin-top:10px;font-size:0.7rem;color:var(--muted);">
                        <span><span style="display:inline-block;width:12px;height:12px;background:var(--green);border-radius:2px;vertical-align:middle;margin-right:4px;"></span> Paid</span>
                        <span><span style="display:inline-block;width:12px;height:12px;background:var(--orange);border-radius:2px;vertical-align:middle;margin-right:4px;"></span> Pending</span>
                    </div>
                    <?php else: ?>
                    <div class="no-data" style="padding:20px;"><p>No monthly data yet.</p></div>
                    <?php endif; ?>
                </div>
                
            </div>
            
        </div>
        
        <?php else: ?>
        <!-- ===== PAYMENT DETAIL VIEW ===== -->
        
        <div class="detail-grid">
            
            <!-- Payment Details -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-file-invoice"></i> Invoice Details</h3>
                    <span class="badge badge-<?php echo $selected_payment['status']; ?>"><?php echo ucfirst($selected_payment['status']); ?></span>
                </div>
                
                <div class="payment-detail-card">
                    <div class="detail-row">
                        <span class="detail-label">Invoice ID</span>
                        <span class="detail-value highlight"><?php echo htmlspecialchars($selected_payment['invoice_id']); ?></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Project</span>
                        <span class="detail-value"><?php echo htmlspecialchars($selected_payment['project_name'] ?? 'N/A'); ?></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Amount</span>
                        <span class="detail-value highlight">$<?php echo number_format($selected_payment['amount'], 2); ?> <?php echo $selected_payment['currency']; ?></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Payment Type</span>
                        <span class="detail-value"><span class="payment-type-tag type-<?php echo $selected_payment['payment_type']; ?>"><?php echo ucfirst($selected_payment['payment_type']); ?></span></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Payment Method</span>
                        <span class="detail-value"><?php echo ucfirst(str_replace('_', ' ', $selected_payment['payment_method'])); ?></span>
                    </div>
                    <?php if ($selected_payment['transaction_id']): ?>
                    <div class="detail-row">
                        <span class="detail-label">Transaction ID</span>
                        <span class="detail-value"><?php echo htmlspecialchars($selected_payment['transaction_id']); ?></span>
                    </div>
                    <?php endif; ?>
                    <div class="detail-row">
                        <span class="detail-label">Payment Date</span>
                        <span class="detail-value"><?php echo $selected_payment['payment_date'] ? date('F j, Y', strtotime($selected_payment['payment_date'])) : 'Pending'; ?></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Due Date</span>
                        <span class="detail-value"><?php echo $selected_payment['due_date'] ? date('F j, Y', strtotime($selected_payment['due_date'])) : 'N/A'; ?></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Created</span>
                        <span class="detail-value"><?php echo date('F j, Y g:i A', strtotime($selected_payment['created_at'])); ?></span>
                    </div>
                    <?php if ($selected_payment['notes']): ?>
                    <div class="detail-row" style="flex-direction:column;align-items:flex-start;">
                        <span class="detail-label" style="margin-bottom:6px;">Notes</span>
                        <span class="detail-value" style="line-height:1.6;"><?php echo nl2br(htmlspecialchars($selected_payment['notes'])); ?></span>
                    </div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Payment Status Card -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-info-circle"></i> Payment Status</h3>
                </div>
                
                <div style="text-align:center;padding:30px;">
                    <?php if ($selected_payment['status'] === 'completed'): ?>
                        <div style="font-size:4rem;color:var(--green);margin-bottom:15px;">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <h4 style="color:var(--green);margin-bottom:8px;">Payment Completed</h4>
                        <p style="color:var(--muted);font-size:0.88rem;">
                            This payment has been successfully processed on<br>
                            <strong><?php echo date('F j, Y', strtotime($selected_payment['payment_date'])); ?></strong>
                        </p>
                    <?php elseif ($selected_payment['status'] === 'pending'): ?>
                        <div style="font-size:4rem;color:var(--orange);margin-bottom:15px;">
                            <i class="fas fa-clock"></i>
                        </div>
                        <h4 style="color:var(--orange);margin-bottom:8px;">Payment Pending</h4>
                        <p style="color:var(--muted);font-size:0.88rem;">
                            This payment is awaiting processing.<br>
                            Due Date: <strong><?php echo $selected_payment['due_date'] ? date('F j, Y', strtotime($selected_payment['due_date'])) : 'N/A'; ?></strong>
                        </p>
                    <?php elseif ($selected_payment['status'] === 'failed'): ?>
                        <div style="font-size:4rem;color:var(--red);margin-bottom:15px;">
                            <i class="fas fa-times-circle"></i>
                        </div>
                        <h4 style="color:var(--red);margin-bottom:8px;">Payment Failed</h4>
                        <p style="color:var(--muted);font-size:0.88rem;">Please contact your relationship manager for assistance.</p>
                    <?php else: ?>
                        <div style="font-size:4rem;color:var(--muted);margin-bottom:15px;">
                            <i class="fas fa-undo"></i>
                        </div>
                        <h4 style="color:var(--muted);margin-bottom:8px;">Payment Refunded</h4>
                    <?php endif; ?>
                    
                    <div style="margin-top:20px;">
                        <a href="manager.php" class="back-btn" style="display:inline-flex;color:var(--primary);border-color:var(--primary);">
                            <i class="fas fa-user-tie"></i> Contact Manager
                        </a>
                    </div>
                </div>
            </div>
            
        </div>
        
        <?php endif; ?>
        
    </div>
    
    <script>
        // Mobile menu toggle
        document.getElementById('menuToggle').addEventListener('click', function() {
            document.getElementById('sidebar').classList.toggle('open');
        });
        
        document.addEventListener('click', function(e) {
            var sidebar = document.getElementById('sidebar');
            var toggle = document.getElementById('menuToggle');
            if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });
        
        // Animate bars
        document.querySelectorAll('.method-bar-fill, .monthly-bar-paid, .monthly-bar-pending').forEach(function(bar) {
            var width = bar.style.width;
            bar.style.width = '0';
            setTimeout(function() {
                bar.style.width = width;
            }, 200);
        });
    </script>
</body>
</html>