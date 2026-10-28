<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Pagination
$page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$status_filter = $_GET['status'] ?? 'all';
$service_filter = $_GET['service'] ?? 'all';
$search = $_GET['search'] ?? '';
$items_per_page = 12;

// Build query
$where = [];
if ($status_filter !== 'all') {
    $where[] = "status = '" . $conn->real_escape_string($status_filter) . "'";
}
if ($service_filter !== 'all') {
    $where[] = "service_type LIKE '%" . $conn->real_escape_string($service_filter) . "%'";
}
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(full_name LIKE '%{$search_term}%' OR email LIKE '%{$search_term}%' OR company_name LIKE '%{$search_term}%' OR service_type LIKE '%{$search_term}%' OR project_details LIKE '%{$search_term}%')";
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Get total
$total = $conn->query("SELECT COUNT(*) as count FROM quote_requests {$where_clause}")->fetch_assoc()['count'];
$total_pages = ceil($total / $items_per_page);
$offset = ($page - 1) * $items_per_page;

// Get quotes
$quotes = $conn->query("SELECT * FROM quote_requests {$where_clause} ORDER BY 
    CASE status WHEN 'new' THEN 1 WHEN 'reviewed' THEN 2 WHEN 'contacted' THEN 3 WHEN 'converted' THEN 4 WHEN 'rejected' THEN 5 END, 
    created_at DESC LIMIT {$offset}, {$items_per_page}");

// Status counts
$count_new = $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE status='new'")->fetch_assoc()['c'];
$count_reviewed = $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE status='reviewed'")->fetch_assoc()['c'];
$count_contacted = $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE status='contacted'")->fetch_assoc()['c'];
$count_converted = $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE status='converted'")->fetch_assoc()['c'];
$count_rejected = $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE status='rejected'")->fetch_assoc()['c'];
$count_today = $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE DATE(created_at) = CURDATE()")->fetch_assoc()['c'];

// Get unique services for filter
$services = $conn->query("SELECT DISTINCT service_type FROM quote_requests ORDER BY service_type");

// Handle status update
if (isset($_POST['update_status']) && isset($_POST['quote_id'])) {
    $quote_id = intval($_POST['quote_id']);
    $new_status = $conn->real_escape_string($_POST['new_status']);
    $notes = $conn->real_escape_string($_POST['admin_notes'] ?? '');
    $conn->query("UPDATE quote_requests SET status = '{$new_status}', admin_notes = '{$notes}', replied_at = IF('{$new_status}' IN ('contacted','converted'), NOW(), replied_at) WHERE id = {$quote_id}");
    header('Location: quotes.php?msg=updated');
    exit;
}

// Handle delete
if (isset($_GET['delete']) && isset($_GET['confirm'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM quote_requests WHERE id = {$id}");
    header('Location: quotes.php?msg=deleted');
    exit;
}

// Handle bulk actions
if (isset($_POST['bulk_action']) && isset($_POST['selected'])) {
    $selected = array_map('intval', $_POST['selected']);
    $ids = implode(',', $selected);
    $action = $_POST['bulk_action'];
    
    if (in_array($action, ['new', 'reviewed', 'contacted', 'converted', 'rejected'])) {
        $conn->query("UPDATE quote_requests SET status = '{$action}' WHERE id IN ({$ids})");
    } elseif ($action === 'delete') {
        $conn->query("DELETE FROM quote_requests WHERE id IN ({$ids})");
    }
    header('Location: quotes.php?msg=bulk_done');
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
    <title>Quote Requests - SapCod Admin</title>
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
        .stats-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 20px; }
        
        .stat-mini {
            background: var(--card); border-radius: 12px; padding: 14px 12px;
            border: 1px solid var(--border); text-align: center;
            text-decoration: none; color: inherit; transition: all 0.2s; cursor: pointer;
        }
        .stat-mini:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.05); }
        .stat-mini.active { border-color: var(--primary); background: #f8faff; }
        .stat-mini .s-num { font-size: 1.3rem; font-weight: 800; color: var(--primary); display: block; }
        .stat-mini .s-lbl { font-size: 0.65rem; color: var(--muted); margin-top: 3px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }
        
        /* Search & Bulk */
        .action-bar { display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; }
        
        .search-box { flex: 1; min-width: 200px; position: relative; }
        .search-box input { width: 100%; padding: 10px 14px 10px 38px; border: 1px solid var(--border); border-radius: 10px; font-size: 0.85rem; font-family: inherit; background: #fff; outline: none; }
        .search-box input:focus { border-color: var(--primary); }
        .search-box i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.85rem; }
        
        .filter-select { padding: 10px 14px; border: 1px solid var(--border); border-radius: 10px; font-size: 0.85rem; font-family: inherit; background: #fff; color: var(--text); cursor: pointer; outline: none; }
        
        .bulk-bar { display: none; align-items: center; gap: 10px; padding: 10px 16px; background: #eff6ff; border-radius: 10px; margin-bottom: 14px; }
        .bulk-bar.show { display: flex; }
        
        /* Quote Cards */
        .quote-list { display: flex; flex-direction: column; gap: 12px; }
        
        .quote-card {
            background: var(--card); border-radius: 14px; border: 1px solid var(--border);
            padding: 20px; transition: all 0.2s;
        }
        
        .quote-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.04); border-color: rgba(0,102,255,0.2); }
        .quote-card.unread { border-left: 4px solid var(--primary); background: #f8faff; }
        .quote-card.selected { background: #eff6ff; border-color: var(--primary); }
        
        .quote-header {
            display: flex; justify-content: space-between; align-items: flex-start;
            margin-bottom: 14px; flex-wrap: wrap; gap: 10px;
        }
        
        .quote-client { display: flex; align-items: center; gap: 12px; }
        
        .quote-avatar {
            width: 44px; height: 44px; border-radius: 50%; display: flex;
            align-items: center; justify-content: center; font-weight: 700;
            font-size: 0.9rem; color: #fff; flex-shrink: 0;
        }
        
        .av-blue { background: #0066ff; } .av-green { background: #339966; }
        .av-purple { background: #8b5cf6; } .av-orange { background: #f59e0b; }
        .av-teal { background: #14b8a6; } .av-red { background: #ef4444; }
        
        .client-info .client-name { font-size: 0.92rem; font-weight: 600; color: var(--text); }
        .client-info .client-company { font-size: 0.76rem; color: var(--muted); }
        .client-info .client-contact { font-size: 0.74rem; color: var(--primary); margin-top: 2px; }
        
        .quote-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        
        .badge {
            padding: 5px 10px; border-radius: 6px; font-size: 0.65rem;
            font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;
        }
        .badge-new { background: #dbeafe; color: #1d4ed8; }
        .badge-reviewed { background: #e0e7ff; color: #4338ca; }
        .badge-contacted { background: #fce7f3; color: #9d174d; }
        .badge-converted { background: #d1fae5; color: #065f46; }
        .badge-rejected { background: #fef2f2; color: #dc2626; }
        
        .quote-body { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 12px; }
        
        .quote-detail {
            padding: 10px 12px; background: #f8fafc; border-radius: 8px;
        }
        .quote-detail .qd-label { font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.8px; color: var(--muted); font-weight: 600; margin-bottom: 2px; }
        .quote-detail .qd-value { font-size: 0.82rem; font-weight: 600; color: var(--text); }
        .quote-detail .qd-value.highlight { color: var(--primary); font-weight: 700; }
        
        .quote-actions { display: flex; gap: 8px; flex-wrap: wrap; }
        
        .btn-xs {
            padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border);
            background: #fff; cursor: pointer; font-size: 0.72rem; font-weight: 600;
            transition: all 0.2s; text-decoration: none; color: var(--muted);
            font-family: inherit; white-space: nowrap;
        }
        .btn-xs:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-xs.email:hover { background: var(--green); border-color: var(--green); }
        .btn-xs.convert:hover { background: var(--purple); border-color: var(--purple); }
        .btn-xs.delete:hover { background: var(--red); border-color: var(--red); }
        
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
        
        .no-data { text-align: center; padding: 50px; background: #fff; border-radius: 14px; border: 1px solid var(--border); color: var(--muted); }
        .no-data i { font-size: 3rem; display: block; margin-bottom: 12px; color: #ccc; }
        
        /* Modal */
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 200; display: none; align-items: center; justify-content: center; }
        .modal-overlay.active { display: flex; }
        .modal { background: #fff; border-radius: 16px; padding: 28px; max-width: 650px; width: 90%; max-height: 85vh; overflow-y: auto; position: relative; }
        .modal-close { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 50%; background: #f1f5f9; border: none; cursor: pointer; font-size: 1rem; color: var(--muted); display: flex; align-items: center; justify-content: center; }
        .modal-close:hover { background: var(--red); color: #fff; }
        .modal h3 { margin-bottom: 14px; font-size: 1.1rem; }
        .modal .info-row { display: flex; padding: 7px 0; border-bottom: 1px solid #f8fafc; font-size: 0.85rem; }
        .modal .info-label { font-weight: 600; width: 100px; flex-shrink: 0; color: var(--text); }
        .modal .info-value { color: var(--muted); }
        .modal .message-box { background: #f8fafc; padding: 14px; border-radius: 10px; margin-top: 10px; font-size: 0.85rem; line-height: 1.6; }
        .modal select, .modal textarea { width: 100%; padding: 10px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.85rem; font-family: inherit; margin-top: 4px; }
        .modal .btn-submit { padding: 10px 20px; background: var(--primary); color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-family: inherit; margin-top: 10px; }
        
        /* Responsive */
        @media (max-width: 1024px) { .quote-body { grid-template-columns: repeat(2, 1fr); } .stats-row { grid-template-columns: repeat(3, 1fr); } }
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; }
            .menu-toggle { display: block; }
            .stats-row { grid-template-columns: repeat(2, 1fr); }
            .quote-body { grid-template-columns: 1fr; }
            .quote-header { flex-direction: column; }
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
            <a href="quotes.php" class="active"><i class="fas fa-file-invoice"></i> Quote Requests
                <?php if ($counts['new_quotes'] > 0): ?><span class="badge"><?php echo $counts['new_quotes']; ?></span><?php endif; ?>
            </a>
            <a href="newsletters.php"><i class="fas fa-newspaper"></i> Newsletter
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
                    <h1>Quote Requests</h1>
                    <p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Quotes</p>
                </div>
            </div>
            <div style="display:flex;gap:8px;">
                <a href="quotes.php" class="btn-sm"><i class="fas fa-sync-alt"></i> Refresh</a>
            </div>
        </div>
        
        <!-- Stats -->
        <div class="stats-row">
            <a href="?status=all" class="stat-mini <?php echo $status_filter === 'all' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $total; ?></span><span class="s-lbl">All</span>
            </a>
            <a href="?status=new" class="stat-mini <?php echo $status_filter === 'new' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $count_new; ?></span><span class="s-lbl">New</span>
            </a>
            <a href="?status=reviewed" class="stat-mini <?php echo $status_filter === 'reviewed' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $count_reviewed; ?></span><span class="s-lbl">Reviewed</span>
            </a>
            <a href="?status=contacted" class="stat-mini <?php echo $status_filter === 'contacted' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $count_contacted; ?></span><span class="s-lbl">Contacted</span>
            </a>
            <a href="?status=converted" class="stat-mini <?php echo $status_filter === 'converted' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $count_converted; ?></span><span class="s-lbl">Converted</span>
            </a>
        </div>
        
        <!-- Search & Filters -->
        <form method="GET" id="filterForm">
            <input type="hidden" name="status" value="<?php echo $status_filter; ?>">
            <div class="action-bar">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" name="search" placeholder="Search by name, email, company, service..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
                <select name="service" class="filter-select" onchange="this.form.submit()">
                    <option value="all" <?php echo $service_filter === 'all' ? 'selected' : ''; ?>>All Services</option>
                    <?php if ($services) { mysqli_data_seek($services, 0); while ($svc = $services->fetch_assoc()): ?>
                        <option value="<?php echo htmlspecialchars($svc['service_type']); ?>" <?php echo $service_filter === $svc['service_type'] ? 'selected' : ''; ?>><?php echo htmlspecialchars($svc['service_type']); ?></option>
                    <?php endwhile; } ?>
                </select>
                <button type="submit" class="btn-sm primary"><i class="fas fa-filter"></i> Apply</button>
                <?php if (!empty($search) || $service_filter !== 'all'): ?>
                <a href="quotes.php?status=<?php echo $status_filter; ?>" class="btn-sm">Clear All</a>
                <?php endif; ?>
            </div>
        </form>
        
        <!-- Bulk Actions Bar -->
        <form method="POST" id="bulkForm">
            <div class="bulk-bar" id="bulkBar">
                <span id="bulkCount" style="font-size:0.82rem;font-weight:600;">0 selected</span>
                <select name="bulk_action" class="btn-sm">
                    <option value="">Bulk Action</option>
                    <option value="new">Mark New</option>
                    <option value="reviewed">Mark Reviewed</option>
                    <option value="contacted">Mark Contacted</option>
                    <option value="converted">Mark Converted</option>
                    <option value="rejected">Mark Rejected</option>
                    <option value="delete">Delete Selected</option>
                </select>
                <button type="submit" class="btn-sm primary" onclick="return confirmBulk()">Apply</button>
            </div>
        
        <!-- Quotes List -->
        <?php if ($quotes && $quotes->num_rows > 0): ?>
        <div class="quote-list">
            <?php 
            $colors = ['av-blue', 'av-green', 'av-purple', 'av-orange', 'av-teal', 'av-red'];
            while ($quote = $quotes->fetch_assoc()): 
                $av = $colors[$quote['id'] % count($colors)];
            ?>
            <div class="quote-card <?php echo $quote['status'] === 'new' ? 'unread' : ''; ?>" id="card-<?php echo $quote['id']; ?>">
                <div class="quote-header">
                    <div class="quote-client">
                        <input type="checkbox" name="selected[]" value="<?php echo $quote['id']; ?>" class="quote-checkbox" onchange="updateBulk()" style="width:16px;height:16px;accent-color:var(--primary);cursor:pointer;">
                        <div class="quote-avatar <?php echo $av; ?>"><?php echo strtoupper(substr($quote['full_name'], 0, 1)); ?></div>
                        <div class="client-info">
                            <div class="client-name"><?php echo htmlspecialchars($quote['full_name']); ?></div>
                            <?php if ($quote['company_name']): ?><div class="client-company">🏢 <?php echo htmlspecialchars($quote['company_name']); ?></div><?php endif; ?>
                            <div class="client-contact">
                                <a href="mailto:<?php echo htmlspecialchars($quote['email']); ?>" style="color:inherit;text-decoration:none;">📧 <?php echo htmlspecialchars($quote['email']); ?></a>
                                <?php if ($quote['phone']): ?> | 📱 <?php echo htmlspecialchars($quote['phone']); ?><?php endif; ?>
                            </div>
                        </div>
                    </div>
                    <div class="quote-meta">
                        <span class="badge badge-<?php echo $quote['status']; ?>"><?php echo $quote['status']; ?></span>
                        <span style="font-size:0.75rem;color:var(--muted);"><?php echo date('M d, Y', strtotime($quote['created_at'])); ?></span>
                    </div>
                </div>
                
                <div class="quote-body">
                    <div class="quote-detail"><div class="qd-label">Service</div><div class="qd-value"><?php echo htmlspecialchars($quote['service_type']); ?></div></div>
                    <div class="quote-detail"><div class="qd-label">Budget</div><div class="qd-value highlight"><?php echo htmlspecialchars($quote['budget_range'] ?: 'Not specified'); ?></div></div>
                    <div class="quote-detail"><div class="qd-label">Timeline</div><div class="qd-value"><?php echo htmlspecialchars($quote['timeline'] ?: 'Not specified'); ?></div></div>
                    <div class="quote-detail"><div class="qd-label">Country</div><div class="qd-value"><?php echo htmlspecialchars($quote['country'] ?: 'N/A'); ?></div></div>
                </div>
                
                <div class="quote-actions">
                    <button type="button" class="btn-xs" onclick="viewQuote(<?php echo $quote['id']; ?>)"><i class="fas fa-eye"></i> View Details</button>
                    <a href="mailto:<?php echo htmlspecialchars($quote['email']); ?>" class="btn-xs email"><i class="fas fa-envelope"></i> Email Client</a>
                    <button type="button" class="btn-xs convert" onclick="quickUpdate(<?php echo $quote['id']; ?>, 'contacted')"><i class="fas fa-phone"></i> Mark Contacted</button>
                    <a href="?delete=<?php echo $quote['id']; ?>&confirm=yes&status=<?php echo $status_filter; ?>&page=<?php echo $page; ?>&search=<?php echo urlencode($search); ?>" class="btn-xs delete" onclick="return confirm('Delete this quote?')"><i class="fas fa-trash"></i> Delete</a>
                </div>
            </div>
            <?php endwhile; ?>
        </div>
        </form>
        
        <!-- Pagination -->
        <?php if ($total_pages > 1): ?>
        <div class="pagination">
            <?php if ($page > 1): ?>
                <a href="?page=<?php echo $page-1; ?>&status=<?php echo $status_filter; ?>&service=<?php echo $service_filter; ?>&search=<?php echo urlencode($search); ?>"><i class="fas fa-chevron-left"></i></a>
            <?php endif; ?>
            
            <?php
            $start = max(1, $page - 2);
            $end = min($total_pages, $page + 2);
            if ($start > 1) { echo '<a href="?page=1&status='.$status_filter.'&service='.$service_filter.'&search='.urlencode($search).'">1</a>'; if ($start > 2) echo '<span class="dots">...</span>'; }
            for ($i = $start; $i <= $end; $i++): ?>
                <a href="?page=<?php echo $i; ?>&status=<?php echo $status_filter; ?>&service=<?php echo $service_filter; ?>&search=<?php echo urlencode($search); ?>" class="<?php echo $i === $page ? 'active' : ''; ?>"><?php echo $i; ?></a>
            <?php endfor;
            if ($end < $total_pages) { if ($end < $total_pages - 1) echo '<span class="dots">...</span>'; echo '<a href="?page='.$total_pages.'&status='.$status_filter.'&service='.$service_filter.'&search='.urlencode($search).'">'.$total_pages.'</a>'; }
            ?>
            
            <?php if ($page < $total_pages): ?>
                <a href="?page=<?php echo $page+1; ?>&status=<?php echo $status_filter; ?>&service=<?php echo $service_filter; ?>&search=<?php echo urlencode($search); ?>"><i class="fas fa-chevron-right"></i></a>
            <?php endif; ?>
        </div>
        <?php endif; ?>
        
        <?php else: ?>
        <div class="no-data">
            <i class="fas fa-file-invoice"></i>
            <h3>No Quotes Found</h3>
            <p><?php echo $status_filter !== 'all' ? 'No quotes with this status.' : 'No quote requests yet.'; ?></p>
        </div>
        <?php endif; ?>
        
    </div>
    
    <!-- View Modal -->
    <div class="modal-overlay" id="viewModal">
        <div class="modal">
            <button class="modal-close" onclick="closeModal()">&times;</button>
            <div id="modalContent"></div>
        </div>
    </div>
    
    <script>
        // Mobile menu
        document.getElementById('menuToggle').addEventListener('click', function() {
            document.getElementById('sidebar').classList.toggle('open');
        });
        document.addEventListener('click', function(e) {
            var sidebar = document.getElementById('sidebar');
            var toggle = document.getElementById('menuToggle');
            if (!sidebar.contains(e.target) && !toggle.contains(e.target)) sidebar.classList.remove('open');
        });
        
        // Bulk selection
        function updateBulk() {
            var checked = document.querySelectorAll('.quote-checkbox:checked');
            var count = checked.length;
            var bar = document.getElementById('bulkBar');
            var countEl = document.getElementById('bulkCount');
            
            if (count > 0) { bar.classList.add('show'); countEl.textContent = count + ' selected'; }
            else { bar.classList.remove('show'); }
            
            document.querySelectorAll('.quote-checkbox').forEach(function(cb) {
                cb.closest('.quote-card').classList.toggle('selected', cb.checked);
            });
        }
        
        function confirmBulk() {
            var action = document.querySelector('select[name="bulk_action"]').value;
            if (!action) { alert('Select an action.'); return false; }
            if (action === 'delete') return confirm('Delete selected quotes?');
            return true;
        }
        
        // View quote
        function viewQuote(id) {
            var modal = document.getElementById('viewModal');
            var content = document.getElementById('modalContent');
            modal.classList.add('active');
            content.innerHTML = '<p style="text-align:center;padding:30px;">Loading...</p>';
            fetch('ajax/get-quote.php?id=' + id)
                .then(function(res) { return res.text(); })
                .then(function(html) { content.innerHTML = html; })
                .catch(function() { content.innerHTML = '<p style="color:red;">Error loading.</p>'; });
        }
        
        // Quick status update
        function quickUpdate(id, status) {
            var form = document.createElement('form');
            form.method = 'POST';
            form.innerHTML = '<input type="hidden" name="quote_id" value="' + id + '"><input type="hidden" name="new_status" value="' + status + '"><input type="hidden" name="update_status" value="1">';
            document.body.appendChild(form);
            form.submit();
        }
        
        function closeModal() { document.getElementById('viewModal').classList.remove('active'); }
        document.getElementById('viewModal').addEventListener('click', function(e) { if (e.target === this) closeModal(); });
        
        // Messages
        var params = new URLSearchParams(window.location.search);
        if (params.get('msg') === 'updated') alert('✅ Quote updated!');
        if (params.get('msg') === 'deleted') alert('✅ Quote deleted!');
        if (params.get('msg') === 'bulk_done') alert('✅ Bulk action completed!');
    </script>
</body>
</html>