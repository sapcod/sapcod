<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Pagination
$page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$status_filter = $_GET['status'] ?? 'all';
$search = $_GET['search'] ?? '';
$items_per_page = 15;

// Build query
$where = [];
if ($status_filter !== 'all') {
    $where[] = "status = '" . $conn->real_escape_string($status_filter) . "'";
}
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(email LIKE '%{$search_term}%' OR source LIKE '%{$search_term}%')";
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Get total
$total = $conn->query("SELECT COUNT(*) as count FROM newsletter_subscribers {$where_clause}")->fetch_assoc()['count'];
$total_pages = ceil($total / $items_per_page);
$offset = ($page - 1) * $items_per_page;

// Get subscribers
$subscribers = $conn->query("SELECT * FROM newsletter_subscribers {$where_clause} ORDER BY created_at DESC LIMIT {$offset}, {$items_per_page}");

// Get counts
$count_active = $conn->query("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE status = 'active'")->fetch_assoc()['c'];
$count_unsubscribed = $conn->query("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE status = 'unsubscribed'")->fetch_assoc()['c'];
$count_today = $conn->query("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE DATE(created_at) = CURDATE()")->fetch_assoc()['c'];
$count_this_week = $conn->query("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE YEARWEEK(created_at) = YEARWEEK(CURDATE())")->fetch_assoc()['c'];
$count_this_month = $conn->query("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())")->fetch_assoc()['c'];

// Get sources breakdown
$sources = $conn->query("SELECT source, COUNT(*) as count FROM newsletter_subscribers WHERE status = 'active' GROUP BY source ORDER BY count DESC");

// Monthly signups for chart
$monthly_signups = $conn->query("SELECT 
    DATE_FORMAT(created_at, '%b') as month,
    MONTH(created_at) as m,
    COUNT(*) as count 
    FROM newsletter_subscribers 
    WHERE created_at > DATE_SUB(NOW(), INTERVAL 6 MONTH) 
    GROUP BY MONTH(created_at), DATE_FORMAT(created_at, '%b') 
    ORDER BY m ASC");

// Handle status toggle
if (isset($_POST['toggle_status']) && isset($_POST['subscriber_id'])) {
    $sub_id = intval($_POST['subscriber_id']);
    $new_status = $_POST['toggle_status'] === 'activate' ? 'active' : 'unsubscribed';
    $unsub_at = $new_status === 'unsubscribed' ? 'NOW()' : 'NULL';
    $conn->query("UPDATE newsletter_subscribers SET status = '{$new_status}', unsubscribed_at = {$unsub_at} WHERE id = {$sub_id}");
    header('Location: newsletters.php?msg=updated');
    exit;
}

// Handle delete
if (isset($_GET['delete']) && isset($_GET['confirm'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM newsletter_subscribers WHERE id = {$id}");
    header('Location: newsletters.php?msg=deleted');
    exit;
}

// Handle add subscriber
if (isset($_POST['add_subscriber'])) {
    $new_email = filter_var(trim($_POST['new_email']), FILTER_SANITIZE_EMAIL);
    
    if (!filter_var($new_email, FILTER_VALIDATE_EMAIL)) {
        $error_msg = 'Please enter a valid email address.';
    } else {
        $safe_email = $conn->real_escape_string($new_email);
        $check = $conn->query("SELECT id FROM newsletter_subscribers WHERE email = '{$safe_email}'");
        if ($check->num_rows > 0) {
            $error_msg = 'This email is already subscribed.';
        } else {
            $conn->query("INSERT INTO newsletter_subscribers (email, source, ip_address, status) VALUES ('{$safe_email}', 'admin_manual', '{$_SERVER['REMOTE_ADDR']}', 'active')");
            $success_msg = 'Subscriber added successfully!';
            header('Location: newsletters.php?msg=added');
            exit;
        }
    }
}

// Handle bulk actions
if (isset($_POST['bulk_action']) && isset($_POST['selected'])) {
    $selected = array_map('intval', $_POST['selected']);
    $ids = implode(',', $selected);
    $action = $_POST['bulk_action'];
    
    if ($action === 'activate') {
        $conn->query("UPDATE newsletter_subscribers SET status = 'active', unsubscribed_at = NULL WHERE id IN ({$ids})");
    } elseif ($action === 'unsubscribe') {
        $conn->query("UPDATE newsletter_subscribers SET status = 'unsubscribed', unsubscribed_at = NOW() WHERE id IN ({$ids})");
    } elseif ($action === 'delete') {
        $conn->query("DELETE FROM newsletter_subscribers WHERE id IN ({$ids})");
    }
    header('Location: newsletters.php?msg=bulk_done');
    exit;
}

// Handle export
if (isset($_GET['export'])) {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="sapcod-subscribers-' . date('Y-m-d') . '.csv"');
    $output = fopen('php://output', 'w');
    fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF));
    fputcsv($output, ['Email', 'Source', 'Status', 'Date Subscribed', 'IP Address']);
    
    $export_data = $conn->query("SELECT email, source, status, created_at, ip_address FROM newsletter_subscribers WHERE status = 'active' ORDER BY created_at DESC");
    while ($row = $export_data->fetch_assoc()) {
        fputcsv($output, [$row['email'], $row['source'], $row['status'], $row['created_at'], $row['ip_address'] ?? 'N/A']);
    }
    fclose($output);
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
    <title>Newsletter - SapCod Admin</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        :root {
            --bg: #f1f5f9;
            --sidebar-bg: #0f172a;
            --card: #ffffff;
            --text: #1e293b;
            --muted: #64748b;
            --border: #e2e8f0;
            --primary: #0066ff;
            --green: #22c55e;
            --purple: #8b5cf6;
            --orange: #f59e0b;
            --red: #ef4444;
            --teal: #14b8a6;
        }
        
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
            font-family: 'Segoe UI', 'Inter', -apple-system, sans-serif;
            background: var(--bg); color: var(--text);
            display: flex; min-height: 100vh;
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
            padding: 22px 20px; text-align: center;
            border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        
        .sidebar-header .logo {
            width: 44px; height: 44px;
            background: linear-gradient(135deg, #0066ff, #339966);
            border-radius: 12px;
            display: inline-flex; align-items: center; justify-content: center;
            font-size: 1.2rem; font-weight: 800; color: #fff;
        }
        
        .sidebar-header h3 { font-size: 1.05rem; margin-top: 8px; color: #e2e8f0; }
        .sidebar-header h3 span { color: #0066ff; }
        .sidebar-header p { font-size: 0.68rem; color: #94a3b8; margin-top: 2px; }
        
        .sidebar-nav { flex: 1; padding: 12px 0; overflow-y: auto; }
        
        .sidebar-nav a {
            display: flex; align-items: center; gap: 10px;
            padding: 12px 20px; color: #94a3b8;
            text-decoration: none; font-size: 0.85rem; font-weight: 500;
            transition: all 0.2s; border-left: 3px solid transparent;
        }
        
        .sidebar-nav a:hover, .sidebar-nav a.active {
            background: rgba(0,102,255,0.08); color: #fff;
            border-left-color: var(--primary);
        }
        
        .sidebar-nav a i { width: 20px; text-align: center; font-size: 0.9rem; }
        .sidebar-nav .badge { margin-left: auto; background: #ef4444; color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 0.65rem; font-weight: 700; }
        .sidebar-nav .badge.green { background: var(--green); }
        
        .sidebar-footer {
            padding: 14px 20px; border-top: 1px solid rgba(255,255,255,0.08);
        }
        
        .user-info { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
        .user-avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #0066ff, #339966); display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 700; color: #fff; }
        .user-name { font-size: 0.8rem; font-weight: 600; color: #e2e8f0; }
        .user-role { font-size: 0.65rem; color: #94a3b8; display: block; }
        .btn-logout { display: flex; align-items: center; gap: 6px; padding: 7px 12px; background: rgba(239,68,68,0.1); color: #ef4444; border-radius: 8px; text-decoration: none; font-size: 0.78rem; font-weight: 600; }
        .btn-logout:hover { background: #ef4444; color: #fff; }
        
        /* ===== MAIN ===== */
        .main-content { flex: 1; margin-left: 260px; padding: 22px 28px; min-height: 100vh; }
        
        .menu-toggle { display: none; background: none; border: none; font-size: 1.3rem; cursor: pointer; color: var(--text); padding: 5px; }
        
        .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; flex-wrap: wrap; gap: 12px; }
        .topbar h1 { font-size: 1.4rem; font-weight: 700; }
        .topbar .breadcrumb { font-size: 0.82rem; color: var(--muted); }
        .topbar .breadcrumb a { color: var(--primary); text-decoration: none; }
        
        .btn-sm {
            padding: 8px 16px; border-radius: 8px; text-decoration: none;
            font-size: 0.8rem; font-weight: 600; transition: all 0.2s;
            display: inline-flex; align-items: center; gap: 6px;
            background: #fff; color: var(--text); border: 1px solid var(--border);
            font-family: inherit; cursor: pointer;
        }
        .btn-sm:hover { border-color: var(--primary); color: var(--primary); }
        .btn-sm.primary { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-sm.success { background: var(--green); color: #fff; border-color: var(--green); }
        .btn-sm.danger { color: var(--red); }
        .btn-sm.danger:hover { background: var(--red); color: #fff; border-color: var(--red); }
        
        /* Stats */
        .stats-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 20px; }
        
        .stat-mini {
            background: var(--card); border-radius: 14px; padding: 18px 14px;
            border: 1px solid var(--border); text-align: center;
            text-decoration: none; color: inherit; transition: all 0.2s; cursor: pointer;
        }
        .stat-mini:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.05); }
        .stat-mini.active { border-color: var(--primary); background: #f8faff; }
        .stat-mini .s-icon { font-size: 1.3rem; display: block; margin-bottom: 5px; }
        .stat-mini .s-num { font-size: 1.4rem; font-weight: 800; color: var(--primary); display: block; }
        .stat-mini .s-lbl { font-size: 0.7rem; color: var(--muted); margin-top: 3px; font-weight: 500; }
        
        /* Add Subscriber */
        .add-bar {
            background: var(--card); border-radius: 14px; padding: 14px 20px;
            border: 1px solid var(--border); margin-bottom: 18px;
            display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
        }
        .add-bar h4 { font-size: 0.88rem; font-weight: 700; white-space: nowrap; }
        .add-bar form { display: flex; gap: 10px; flex: 1; flex-wrap: wrap; }
        .add-bar input { flex: 1; min-width: 200px; padding: 10px 14px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.85rem; font-family: inherit; outline: none; }
        .add-bar input:focus { border-color: var(--primary); }
        
        /* Search & Bulk */
        .action-bar { display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; }
        
        .search-box { flex: 1; min-width: 200px; position: relative; }
        .search-box input { width: 100%; padding: 10px 14px 10px 38px; border: 1px solid var(--border); border-radius: 10px; font-size: 0.85rem; font-family: inherit; background: #fff; outline: none; }
        .search-box input:focus { border-color: var(--primary); }
        .search-box i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.85rem; }
        
        .bulk-bar { display: none; align-items: center; gap: 10px; padding: 10px 16px; background: #eff6ff; border-radius: 10px; margin-bottom: 14px; }
        .bulk-bar.show { display: flex; }
        
        /* Table */
        .table-card { background: var(--card); border-radius: 14px; border: 1px solid var(--border); overflow: hidden; }
        
        table { width: 100%; border-collapse: collapse; }
        table th {
            background: #f8fafc; padding: 13px 16px; text-align: left;
            font-size: 0.72rem; font-weight: 700; color: var(--muted);
            text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid var(--border);
        }
        table td { padding: 12px 16px; border-bottom: 1px solid #f8fafc; font-size: 0.85rem; color: var(--text); }
        table tr:hover { background: #f8fafc; }
        table tr:last-child td { border-bottom: none; }
        table tr.selected { background: #eff6ff; }
        
        .status-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 5px; }
        .status-dot.active { background: var(--green); }
        .status-dot.unsubscribed { background: var(--red); }
        
        .source-tag {
            display: inline-block; padding: 3px 8px; border-radius: 4px;
            font-size: 0.68rem; font-weight: 600;
        }
        .source-footer { background: #dbeafe; color: #1d4ed8; }
        .source-admin_manual { background: #fef3c7; color: #b45309; }
        .source-landing { background: #e0e7ff; color: #4338ca; }
        .source-popup { background: #fce7f3; color: #9d174d; }
        
        .btn-xs {
            padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border);
            background: #fff; cursor: pointer; font-size: 0.7rem; font-weight: 600;
            transition: all 0.2s; text-decoration: none; color: var(--muted);
            font-family: inherit; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px;
        }
        .btn-xs:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-xs.activate:hover { background: var(--green); border-color: var(--green); }
        .btn-xs.delete:hover { background: var(--red); border-color: var(--red); }
        
        /* Chart */
        .chart-section {
            display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 20px;
        }
        
        .chart-card {
            background: var(--card); border-radius: 14px; border: 1px solid var(--border); padding: 20px;
        }
        
        .chart-card h4 { font-size: 0.9rem; font-weight: 700; margin-bottom: 14px; display: flex; align-items: center; gap: 8px; }
        .chart-card h4 i { color: var(--primary); }
        
        .mini-chart { display: flex; align-items: flex-end; gap: 8px; height: 70px; }
        
        .chart-bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; }
        .chart-bar { width: 100%; background: linear-gradient(180deg, var(--primary), rgba(0,102,255,0.2)); border-radius: 4px 4px 0 0; min-height: 4px; transition: height 0.5s ease; }
        .chart-bar.green { background: linear-gradient(180deg, var(--green), rgba(34,197,94,0.2)); }
        .chart-label { font-size: 0.62rem; color: var(--muted); font-weight: 500; }
        
        .source-list { display: flex; flex-direction: column; gap: 8px; }
        
        .source-item { display: flex; align-items: center; gap: 10px; font-size: 0.82rem; }
        .source-item .src-name { width: 80px; font-weight: 600; color: var(--text); }
        .source-item .src-bar-wrap { flex: 1; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
        .source-item .src-bar-fill { height: 100%; background: var(--primary); border-radius: 4px; }
        .source-item .src-count { font-weight: 600; color: var(--muted); width: 50px; text-align: right; font-size: 0.78rem; }
        
        /* Pagination */
        .pagination { display: flex; justify-content: center; gap: 6px; margin-top: 22px; }
        .pagination a {
            width: 36px; height: 36px; border-radius: 8px; display: flex;
            align-items: center; justify-content: center; text-decoration: none;
            font-size: 0.82rem; font-weight: 600; border: 1px solid var(--border);
            color: var(--muted); background: #fff; transition: all 0.2s;
        }
        .pagination a:hover, .pagination a.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        .pagination .dots { padding: 0 5px; color: var(--muted); display: flex; align-items: center; }
        
        .result-info { text-align: center; margin-top: 12px; font-size: 0.78rem; color: var(--muted); }
        
        .no-data { text-align: center; padding: 50px; color: var(--muted); }
        .no-data i { font-size: 3rem; display: block; margin-bottom: 12px; color: #ccc; }
        
        /* Responsive */
        @media (max-width: 1024px) { .stats-row { grid-template-columns: repeat(3, 1fr); } .chart-section { grid-template-columns: 1fr; } }
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; }
            .menu-toggle { display: block; }
            .stats-row { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 480px) { .stats-row { grid-template-columns: 1fr; } }
    </style>
</head>
<body>
    
    <!-- ===== SIDEBAR ===== -->
    <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
            <img src="../assets/sapcod_logo.png" alt="SapCod Logo" height="45">
            <p>Administrator Panel</p>
        </div>
        
        <nav class="sidebar-nav">
            <a href="dashboard.php"><i class="fas fa-th-large"></i> Dashboard</a>
            <a href="contacts.php"><i class="fas fa-envelope"></i> Contact Inquiries
                <?php if ($counts['new_contacts'] > 0): ?><span class="badge"><?php echo $counts['new_contacts']; ?></span><?php endif; ?>
            </a>
            <a href="quotes.php"><i class="fas fa-file-invoice"></i> Quote Requests
                <?php if ($counts['new_quotes'] > 0): ?><span class="badge"><?php echo $counts['new_quotes']; ?></span><?php endif; ?>
            </a>
            <a href="newsletters.php" class="active"><i class="fas fa-newspaper"></i> Newsletter
                <span class="badge green"><?php echo $counts['subscribers']; ?></span>
            </a>
            <a href="clients.php"><i class="fas fa-users"></i> Clients</a>
            <a href="projects.php"><i class="fas fa-briefcase"></i> Projects</a>
            <a href="payments.php"><i class="fas fa-credit-card"></i> Payments</a>
            <a href="testimonials.php"><i class="fas fa-star"></i> Testimonials</a>
            <a href="settings.php"><i class="fas fa-cog"></i> Settings</a>
        </nav>
        
        <div class="sidebar-footer">
            <div class="user-info">
                <div class="user-avatar"><?php echo strtoupper(substr($admin['full_name'], 0, 1)); ?></div>
                <div>
                    <div class="user-name"><?php echo htmlspecialchars($admin['full_name']); ?></div>
                    <span class="user-role"><?php echo ucfirst($admin['role']); ?></span>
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
                    <h1>Newsletter Subscribers</h1>
                    <p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Newsletter</p>
                </div>
            </div>
            <div style="display:flex;gap:8px;">
                <a href="?export=1&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>" class="btn-sm success"><i class="fas fa-download"></i> Export CSV</a>
                <a href="newsletters.php" class="btn-sm"><i class="fas fa-sync-alt"></i> Refresh</a>
            </div>
        </div>
        
        <!-- Stats -->
        <div class="stats-row">
            <a href="?status=all" class="stat-mini <?php echo $status_filter === 'all' ? 'active' : ''; ?>">
                <span class="s-icon">📊</span><span class="s-num"><?php echo $total; ?></span><span class="s-lbl">Total</span>
            </a>
            <a href="?status=active" class="stat-mini <?php echo $status_filter === 'active' ? 'active' : ''; ?>">
                <span class="s-icon">✅</span><span class="s-num"><?php echo $count_active; ?></span><span class="s-lbl">Active</span>
            </a>
            <a href="?status=unsubscribed" class="stat-mini <?php echo $status_filter === 'unsubscribed' ? 'active' : ''; ?>">
                <span class="s-icon">❌</span><span class="s-num"><?php echo $count_unsubscribed; ?></span><span class="s-lbl">Unsubscribed</span>
            </a>
            <div class="stat-mini"><span class="s-icon">📅</span><span class="s-num"><?php echo $count_today; ?></span><span class="s-lbl">Today</span></div>
            <div class="stat-mini"><span class="s-icon">📈</span><span class="s-num"><?php echo $count_this_month; ?></span><span class="s-lbl">This Month</span></div>
        </div>
        
        <!-- Add Subscriber -->
        <div class="add-bar">
            <h4><i class="fas fa-plus-circle"></i> Add Subscriber</h4>
            <form method="POST">
                <input type="email" name="new_email" placeholder="Enter email address" required>
                <button type="submit" name="add_subscriber" class="btn-sm primary"><i class="fas fa-plus"></i> Add</button>
            </form>
        </div>
        
        <!-- Search -->
        <form method="GET" id="filterForm">
            <input type="hidden" name="status" value="<?php echo $status_filter; ?>">
            <div class="action-bar">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" name="search" placeholder="Search by email or source..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
                <button type="submit" class="btn-sm primary"><i class="fas fa-search"></i> Search</button>
                <?php if (!empty($search)): ?>
                <a href="newsletters.php?status=<?php echo $status_filter; ?>" class="btn-sm">Clear</a>
                <?php endif; ?>
            </div>
        </form>
        
        <!-- Charts -->
        <div class="chart-section">
            <!-- Monthly Signups -->
            <div class="chart-card">
                <h4><i class="fas fa-chart-bar"></i> Monthly Signups (6 Months)</h4>
                <div class="mini-chart">
                    <?php 
                    $monthly_data = [];
                    if ($monthly_signups) {
                        while ($m = $monthly_signups->fetch_assoc()) { $monthly_data[$m['month']] = $m['count']; }
                    }
                    $months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
                    $current_month = date('n');
                    $display_months = [];
                    for ($i = 5; $i >= 0; $i--) { $display_months[] = $months[($current_month - $i - 1 + 12) % 12]; }
                    $max_val = max($monthly_data ?: [1]);
                    foreach ($display_months as $mon): 
                        $val = $monthly_data[$mon] ?? 0;
                        $height = $max_val > 0 ? ($val / $max_val) * 100 : 0;
                    ?>
                    <div class="chart-bar-wrap">
                        <div class="chart-bar" style="height:<?php echo max($height, 4); ?>%"></div>
                        <span class="chart-label"><?php echo $mon; ?></span>
                    </div>
                    <?php endforeach; ?>
                </div>
            </div>
            
            <!-- Source Breakdown -->
            <div class="chart-card">
                <h4><i class="fas fa-pie-chart"></i> Source Breakdown</h4>
                <?php if ($sources && $sources->num_rows > 0): 
                    $max_src = 0;
                    $src_data = [];
                    while ($s = $sources->fetch_assoc()) { $src_data[] = $s; if ($s['count'] > $max_src) $max_src = $s['count']; }
                ?>
                <div class="source-list">
                    <?php foreach ($src_data as $src): 
                        $pct = $max_src > 0 ? ($src['count'] / $max_src) * 100 : 0;
                    ?>
                    <div class="source-item">
                        <span class="src-name"><?php echo ucfirst(str_replace('_', ' ', $src['source'])); ?></span>
                        <div class="src-bar-wrap"><div class="src-bar-fill" style="width:<?php echo $pct; ?>%"></div></div>
                        <span class="src-count"><?php echo $src['count']; ?></span>
                    </div>
                    <?php endforeach; ?>
                </div>
                <?php else: ?>
                <p style="color:var(--muted);text-align:center;padding:20px;">No data yet</p>
                <?php endif; ?>
            </div>
        </div>
        
        <!-- Bulk Bar -->
        <form method="POST" id="bulkForm">
            <div class="bulk-bar" id="bulkBar">
                <span id="bulkCount" style="font-size:0.82rem;font-weight:600;">0 selected</span>
                <select name="bulk_action" class="btn-sm">
                    <option value="">Bulk Action</option>
                    <option value="activate">Activate</option>
                    <option value="unsubscribe">Unsubscribe</option>
                    <option value="delete">Delete Selected</option>
                </select>
                <button type="submit" class="btn-sm primary" onclick="return confirmBulk()">Apply</button>
            </div>
        
        <!-- Table -->
        <div class="table-card">
            <?php if ($subscribers && $subscribers->num_rows > 0): ?>
            <div style="overflow-x:auto;">
            <table>
                <thead>
                    <tr>
                        <th><input type="checkbox" id="selectAll" onchange="toggleAll(this)" style="width:14px;height:14px;accent-color:var(--primary);cursor:pointer;"></th>
                        <th>#</th>
                        <th>Email</th>
                        <th>Source</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php $row_num = $offset + 1; while ($sub = $subscribers->fetch_assoc()): ?>
                    <tr id="row-<?php echo $sub['id']; ?>">
                        <td><input type="checkbox" name="selected[]" value="<?php echo $sub['id']; ?>" class="sub-checkbox" onchange="updateBulk()" style="width:14px;height:14px;accent-color:var(--primary);cursor:pointer;"></td>
                        <td><strong><?php echo $row_num++; ?></strong></td>
                        <td><a href="mailto:<?php echo htmlspecialchars($sub['email']); ?>" style="color:var(--primary);text-decoration:none;"><?php echo htmlspecialchars($sub['email']); ?></a></td>
                        <td><span class="source-tag source-<?php echo htmlspecialchars($sub['source']); ?>"><?php echo ucfirst(str_replace('_', ' ', $sub['source'])); ?></span></td>
                        <td><span class="status-dot <?php echo $sub['status']; ?>"></span> <?php echo ucfirst($sub['status']); ?></td>
                        <td><small><?php echo date('M d, Y', strtotime($sub['created_at'])); ?></small></td>
                        <td>
                            <div style="display:flex;gap:4px;flex-wrap:wrap;">
                                <?php if ($sub['status'] === 'active'): ?>
                                <form method="POST" style="display:inline;">
                                    <input type="hidden" name="subscriber_id" value="<?php echo $sub['id']; ?>">
                                    <input type="hidden" name="toggle_status" value="deactivate">
                                    <button type="submit" class="btn-xs" title="Unsubscribe"><i class="fas fa-ban"></i></button>
                                </form>
                                <?php else: ?>
                                <form method="POST" style="display:inline;">
                                    <input type="hidden" name="subscriber_id" value="<?php echo $sub['id']; ?>">
                                    <input type="hidden" name="toggle_status" value="activate">
                                    <button type="submit" class="btn-xs activate" title="Activate"><i class="fas fa-check"></i></button>
                                </form>
                                <?php endif; ?>
                                <a href="mailto:<?php echo htmlspecialchars($sub['email']); ?>" class="btn-xs" title="Email"><i class="fas fa-envelope"></i></a>
                                <a href="?delete=<?php echo $sub['id']; ?>&confirm=yes&status=<?php echo $status_filter; ?>&page=<?php echo $page; ?>&search=<?php echo urlencode($search); ?>" class="btn-xs delete" title="Delete" onclick="return confirm('Delete?')"><i class="fas fa-trash"></i></a>
                            </div>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                </tbody>
            </table>
            </div>
            <?php else: ?>
            <div class="no-data"><i class="fas fa-newspaper"></i><h3>No Subscribers</h3><p>Start by adding subscribers above.</p></div>
            <?php endif; ?>
        </div>
        </form>
        
        <?php if ($total_pages > 1): ?>
        <div class="pagination">
            <?php if ($page > 1): ?><a href="?page=<?php echo $page-1; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>"><i class="fas fa-chevron-left"></i></a><?php endif; ?>
            <?php
            $start = max(1, $page - 2); $end = min($total_pages, $page + 2);
            if ($start > 1) { echo '<a href="?page=1&status='.$status_filter.'&search='.urlencode($search).'">1</a>'; if ($start > 2) echo '<span class="dots">...</span>'; }
            for ($i = $start; $i <= $end; $i++): ?>
                <a href="?page=<?php echo $i; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>" class="<?php echo $i === $page ? 'active' : ''; ?>"><?php echo $i; ?></a>
            <?php endfor;
            if ($end < $total_pages) { if ($end < $total_pages - 1) echo '<span class="dots">...</span>'; echo '<a href="?page='.$total_pages.'&status='.$status_filter.'&search='.urlencode($search).'">'.$total_pages.'</a>'; }
            ?>
            <?php if ($page < $total_pages): ?><a href="?page=<?php echo $page+1; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>"><i class="fas fa-chevron-right"></i></a><?php endif; ?>
        </div>
        <div class="result-info">Showing <?php echo $offset + 1; ?>-<?php echo min($offset + $items_per_page, $total); ?> of <?php echo $total; ?> subscribers</div>
        <?php endif; ?>
        
    </div>
    
    <script>
        // Mobile menu
        document.getElementById('menuToggle').addEventListener('click', function() { document.getElementById('sidebar').classList.toggle('open'); });
        document.addEventListener('click', function(e) { var s = document.getElementById('sidebar'), t = document.getElementById('menuToggle'); if (!s.contains(e.target) && !t.contains(e.target)) s.classList.remove('open'); });
        
        // Select all
        function toggleAll(el) {
            document.querySelectorAll('.sub-checkbox').forEach(function(cb) { cb.checked = el.checked; cb.closest('tr').classList.toggle('selected', el.checked); });
            updateBulk();
        }
        
        // Bulk update
        function updateBulk() {
            var checked = document.querySelectorAll('.sub-checkbox:checked');
            var count = checked.length;
            document.getElementById('bulkBar').classList.toggle('show', count > 0);
            document.getElementById('bulkCount').textContent = count + ' selected';
            document.querySelectorAll('.sub-checkbox').forEach(function(cb) { cb.closest('tr').classList.toggle('selected', cb.checked); });
        }
        
        function confirmBulk() {
            var action = document.querySelector('select[name="bulk_action"]').value;
            if (!action) { alert('Select an action.'); return false; }
            if (action === 'delete') return confirm('Delete selected subscribers?');
            return true;
        }
        
        // Animate bars
        document.querySelectorAll('.chart-bar, .src-bar-fill').forEach(function(bar) {
            var w = bar.style.width; bar.style.width = '0';
            setTimeout(function() { bar.style.width = w; }, 200);
        });
        
        // URL messages
        var params = new URLSearchParams(window.location.search);
        if (params.get('msg') === 'added') alert('✅ Subscriber added!');
        if (params.get('msg') === 'deleted') alert('✅ Subscriber deleted!');
        if (params.get('msg') === 'updated') alert('✅ Subscriber updated!');
        if (params.get('msg') === 'bulk_done') alert('✅ Bulk action completed!');
    </script>
</body>
</html>