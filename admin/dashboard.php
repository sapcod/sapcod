<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Get all statistics
$stats = [
    'new_contacts' => $conn->query("SELECT COUNT(*) as c FROM contact_inquiries WHERE status = 'new'")->fetch_assoc()['c'] ?? 0,
    'total_contacts' => $conn->query("SELECT COUNT(*) as c FROM contact_inquiries")->fetch_assoc()['c'] ?? 0,
    'new_quotes' => $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE status = 'new'")->fetch_assoc()['c'] ?? 0,
    'total_quotes' => $conn->query("SELECT COUNT(*) as c FROM quote_requests")->fetch_assoc()['c'] ?? 0,
    'subscribers' => $conn->query("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE status = 'active'")->fetch_assoc()['c'] ?? 0,
    'total_clients' => $conn->query("SELECT COUNT(*) as c FROM clients")->fetch_assoc()['c'] ?? 0,
    'active_projects' => $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status IN ('planning','in_progress','review')")->fetch_assoc()['c'] ?? 0,
    'completed_projects' => $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status = 'completed'")->fetch_assoc()['c'] ?? 0,
    'total_payments' => $conn->query("SELECT SUM(amount) as t FROM client_payments WHERE status = 'completed'")->fetch_assoc()['t'] ?? 0,
    'pending_payments' => $conn->query("SELECT SUM(amount) as t FROM client_payments WHERE status = 'pending'")->fetch_assoc()['t'] ?? 0,
    'today_contacts' => $conn->query("SELECT COUNT(*) as c FROM contact_inquiries WHERE DATE(created_at) = CURDATE()")->fetch_assoc()['c'] ?? 0,
    'today_quotes' => $conn->query("SELECT COUNT(*) as c FROM quote_requests WHERE DATE(created_at) = CURDATE()")->fetch_assoc()['c'] ?? 0,
];

// Recent contacts
$recent_contacts = $conn->query("SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 6");

// Recent quotes
$recent_quotes = $conn->query("SELECT * FROM quote_requests ORDER BY created_at DESC LIMIT 6");

// Recent clients
$recent_clients = $conn->query("SELECT c.*, 
    (SELECT COUNT(*) FROM client_projects WHERE client_id = c.id) as project_count
    FROM clients c ORDER BY c.created_at DESC LIMIT 5");

// Recent payments
$recent_payments = $conn->query("SELECT cp.*, c.full_name as client_name 
    FROM client_payments cp 
    JOIN clients c ON cp.client_id = c.id 
    ORDER BY cp.created_at DESC LIMIT 5");

// Active projects
$active_projects_list = $conn->query("SELECT cp.*, c.full_name as client_name 
    FROM client_projects cp 
    JOIN clients c ON cp.client_id = c.id 
    WHERE cp.status IN ('planning','in_progress','review') 
    ORDER BY cp.progress_percentage DESC LIMIT 5");

// Monthly contact stats for chart
$monthly_contacts = $conn->query("SELECT 
    DATE_FORMAT(created_at, '%b') as month,
    MONTH(created_at) as m,
    COUNT(*) as count 
    FROM contact_inquiries 
    WHERE created_at > DATE_SUB(NOW(), INTERVAL 6 MONTH) 
    GROUP BY MONTH(created_at), DATE_FORMAT(created_at, '%b') 
    ORDER BY m ASC");

// Monthly quote stats
$monthly_quotes = $conn->query("SELECT 
    DATE_FORMAT(created_at, '%b') as month,
    MONTH(created_at) as m,
    COUNT(*) as count 
    FROM quote_requests 
    WHERE created_at > DATE_SUB(NOW(), INTERVAL 6 MONTH) 
    GROUP BY MONTH(created_at), DATE_FORMAT(created_at, '%b') 
    ORDER BY m ASC");

$counts = getDashboardCounts();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Dashboard - SapCod Admin</title>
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
        
        .sidebar-nav .badge {
            margin-left: auto; background: #ef4444; color: #fff;
            padding: 2px 8px; border-radius: 10px; font-size: 0.65rem; font-weight: 700;
        }
        
        .sidebar-nav .badge.green { background: var(--green); }
        
        .sidebar-footer {
            padding: 14px 20px; border-top: 1px solid rgba(255,255,255,0.08);
        }
        
        .user-info { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
        
        .user-avatar {
            width: 36px; height: 36px; border-radius: 50%;
            background: linear-gradient(135deg, #0066ff, #339966);
            display: flex; align-items: center; justify-content: center;
            font-size: 0.8rem; font-weight: 700; color: #fff;
        }
        
        .user-name { font-size: 0.8rem; font-weight: 600; color: #e2e8f0; }
        .user-role { font-size: 0.65rem; color: #94a3b8; display: block; }
        
        .btn-logout {
            display: flex; align-items: center; gap: 6px; padding: 7px 12px;
            background: rgba(239,68,68,0.1); color: #ef4444;
            border-radius: 8px; text-decoration: none; font-size: 0.78rem; font-weight: 600;
        }
        .btn-logout:hover { background: #ef4444; color: #fff; }
        
        /* ===== MAIN ===== */
        .main-content {
            flex: 1; margin-left: 260px; padding: 22px 28px; min-height: 100vh;
        }
        
        .menu-toggle {
            display: none; background: none; border: none;
            font-size: 1.3rem; cursor: pointer; color: var(--text); padding: 5px;
        }
        
        /* Top Bar */
        .topbar {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 22px; flex-wrap: wrap; gap: 12px;
        }
        
        .topbar .welcome h1 { font-size: 1.4rem; font-weight: 700; }
        .topbar .welcome span { font-size: 0.82rem; color: var(--muted); }
        .topbar .welcome span strong { color: var(--primary); }
        
        .topbar-actions { display: flex; gap: 8px; }
        
        .btn-sm {
            padding: 8px 16px; border-radius: 8px; text-decoration: none;
            font-size: 0.8rem; font-weight: 600; transition: all 0.2s;
            display: inline-flex; align-items: center; gap: 6px;
        }
        
        .btn-outline { background: #fff; color: var(--text); border: 1px solid var(--border); }
        .btn-outline:hover { border-color: var(--primary); color: var(--primary); }
        .btn-primary { background: var(--primary); color: #fff; }
        .btn-primary:hover { background: #0052cc; }
        
        /* Stats Grid */
        .stats-grid {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 22px;
        }
        
        .stat-card {
            background: var(--card); border-radius: 16px; padding: 20px 18px;
            border: 1px solid var(--border); transition: all 0.3s;
            position: relative; overflow: hidden;
        }
        
        .stat-card:hover { transform: translateY(-3px); box-shadow: 0 10px 30px rgba(0,0,0,0.06); }
        
        .stat-card::after {
            content: ''; position: absolute; top: -15px; right: -15px;
            width: 70px; height: 70px; border-radius: 50%; opacity: 0.04;
        }
        
        .stat-card.blue::after { background: var(--primary); }
        .stat-card.green::after { background: var(--green); }
        .stat-card.purple::after { background: var(--purple); }
        .stat-card.orange::after { background: var(--orange); }
        
        .stat-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
        
        .stat-icon {
            width: 40px; height: 40px; border-radius: 10px;
            display: flex; align-items: center; justify-content: center; font-size: 1rem;
        }
        
        .stat-icon.blue { background: rgba(0,102,255,0.08); color: var(--primary); }
        .stat-icon.green { background: rgba(34,197,94,0.08); color: var(--green); }
        .stat-icon.purple { background: rgba(139,92,246,0.08); color: var(--purple); }
        .stat-icon.orange { background: rgba(245,158,11,0.08); color: var(--orange); }
        
        .stat-trend {
            font-size: 0.65rem; font-weight: 600; padding: 2px 8px; border-radius: 4px;
        }
        .stat-trend.up { background: rgba(34,197,94,0.08); color: var(--green); }
        .stat-trend.info { background: rgba(0,102,255,0.06); color: var(--primary); }
        
        .stat-value { font-size: 1.7rem; font-weight: 800; color: var(--text); line-height: 1; margin-bottom: 3px; }
        .stat-label { font-size: 0.76rem; color: var(--muted); font-weight: 500; }
        
        /* Dashboard Grid */
        .dashboard-grid {
            display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 18px;
        }
        
        .dashboard-grid .full { grid-column: 1 / -1; }
        
        .section-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border); overflow: hidden;
        }
        
        .section-header {
            display: flex; justify-content: space-between; align-items: center;
            padding: 16px 20px; border-bottom: 1px solid var(--border);
        }
        
        .section-header h3 { font-size: 0.95rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
        .section-header h3 i { color: var(--primary); }
        .section-header a { font-size: 0.78rem; color: var(--primary); text-decoration: none; font-weight: 600; }
        .section-header a:hover { text-decoration: underline; }
        
        .section-body { padding: 16px 20px; }
        
        /* List Items */
        .item-list { display: flex; flex-direction: column; gap: 8px; }
        
        .item-row {
            display: flex; align-items: center; gap: 12px;
            padding: 10px 14px; background: #f8fafc; border-radius: 10px;
            text-decoration: none; color: inherit; transition: all 0.2s;
            border: 1px solid transparent;
        }
        
        .item-row:hover { background: #fff; border-color: var(--primary); transform: translateX(3px); }
        
        .item-avatar {
            width: 38px; height: 38px; border-radius: 50%; display: flex;
            align-items: center; justify-content: center; font-weight: 700;
            font-size: 0.78rem; color: #fff; flex-shrink: 0;
        }
        
        .av-blue { background: #0066ff; }
        .av-green { background: #339966; }
        .av-purple { background: #8b5cf6; }
        .av-orange { background: #f59e0b; }
        .av-teal { background: #14b8a6; }
        
        .item-info { flex: 1; min-width: 0; }
        .item-info strong { font-size: 0.85rem; display: block; margin-bottom: 1px; }
        .item-info span { font-size: 0.72rem; color: var(--muted); }
        
        .item-meta { text-align: right; flex-shrink: 0; }
        .item-meta .meta-date { font-size: 0.7rem; color: var(--muted); display: block; }
        
        .badge-sm {
            padding: 3px 8px; border-radius: 4px; font-size: 0.62rem;
            font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;
        }
        
        .badge-new { background: #dbeafe; color: #1d4ed8; }
        .badge-read { background: #f1f5f9; color: #64748b; }
        .badge-replied { background: #d1fae5; color: #065f46; }
        .badge-review { background: #e0e7ff; color: #4338ca; }
        .badge-converted { background: #d1fae5; color: #065f46; }
        .badge-completed { background: #d1fae5; color: #065f46; }
        .badge-pending { background: #fef3c7; color: #b45309; }
        .badge-in_progress { background: #fef3c7; color: #b45309; }
        
        /* Chart */
        .mini-chart { display: flex; align-items: flex-end; gap: 6px; height: 60px; }
        
        .chart-bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; }
        .chart-bar {
            width: 100%; background: linear-gradient(180deg, var(--primary), rgba(0,102,255,0.2));
            border-radius: 4px 4px 0 0; transition: height 0.5s ease; min-height: 4px;
        }
        .chart-bar.green-bar { background: linear-gradient(180deg, var(--green), rgba(34,197,94,0.2)); }
        .chart-label { font-size: 0.6rem; color: var(--muted); font-weight: 500; }
        
        .no-data { text-align: center; padding: 25px; color: var(--muted); font-size: 0.85rem; }
        .no-data i { font-size: 2rem; display: block; margin-bottom: 8px; color: #ccc; }
        
        /* Responsive */
        @media (max-width: 1200px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 1024px) { .dashboard-grid { grid-template-columns: 1fr; } }
        
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; }
            .menu-toggle { display: block; }
            .stats-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
        }
        
        @media (max-width: 480px) {
            .stats-grid { grid-template-columns: 1fr; }
            .topbar-actions { width: 100%; }
            .btn-sm { flex: 1; justify-content: center; }
        }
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
            <a href="dashboard.php" class="active"><i class="fas fa-th-large"></i> Dashboard</a>
            <a href="contacts.php"><i class="fas fa-envelope"></i> Contact Inquiries
                <?php if ($stats['new_contacts'] > 0): ?><span class="badge"><?php echo $stats['new_contacts']; ?></span><?php endif; ?>
            </a>
            <a href="quotes.php"><i class="fas fa-file-invoice"></i> Quote Requests
                <?php if ($stats['new_quotes'] > 0): ?><span class="badge"><?php echo $stats['new_quotes']; ?></span><?php endif; ?>
            </a>
            <a href="newsletters.php"><i class="fas fa-newspaper"></i> Newsletter
                <span class="badge green"><?php echo $stats['subscribers']; ?></span>
            </a>
            <a href="clients.php"><i class="fas fa-users"></i> Clients
                <span class="badge green"><?php echo $stats['total_clients']; ?></span>
            </a>
            <a href="projects.php"><i class="fas fa-briefcase"></i> Projects
                <?php if ($stats['active_projects'] > 0): ?><span class="badge"><?php echo $stats['active_projects']; ?></span><?php endif; ?>
            </a>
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
                <div class="welcome">
                    <h1>Welcome back, <?php echo htmlspecialchars(explode(' ', $admin['full_name'])[0]); ?>! 👋</h1>
                    <span>Today: <strong><?php echo $stats['today_contacts']; ?></strong> new messages | <strong><?php echo $stats['today_quotes']; ?></strong> new quotes</span>
                </div>
            </div>
            <div class="topbar-actions">
                <a href="dashboard.php" class="btn-sm btn-outline"><i class="fas fa-sync-alt"></i> Refresh</a>
                <a href="../index.php" target="_blank" class="btn-sm btn-primary"><i class="fas fa-globe"></i> View Site</a>
            </div>
        </div>
        
        <!-- Stats Cards -->
        <div class="stats-grid">
            <div class="stat-card blue">
                <div class="stat-header">
                    <div class="stat-icon blue"><i class="fas fa-envelope"></i></div>
                    <span class="stat-trend info"><?php echo $stats['today_contacts']; ?> today</span>
                </div>
                <div class="stat-value"><?php echo $stats['new_contacts']; ?></div>
                <div class="stat-label">New Messages</div>
            </div>
            <div class="stat-card green">
                <div class="stat-header">
                    <div class="stat-icon green"><i class="fas fa-file-invoice"></i></div>
                    <span class="stat-trend up"><?php echo $stats['today_quotes']; ?> today</span>
                </div>
                <div class="stat-value"><?php echo $stats['new_quotes']; ?></div>
                <div class="stat-label">New Quotes</div>
            </div>
            <div class="stat-card purple">
                <div class="stat-header">
                    <div class="stat-icon purple"><i class="fas fa-briefcase"></i></div>
                </div>
                <div class="stat-value"><?php echo $stats['active_projects']; ?></div>
                <div class="stat-label">Active Projects</div>
            </div>
            <div class="stat-card orange">
                <div class="stat-header">
                    <div class="stat-icon orange"><i class="fas fa-dollar-sign"></i></div>
                    <span class="stat-trend info">Pending</span>
                </div>
                <div class="stat-value">$<?php echo number_format($stats['pending_payments'], 0); ?></div>
                <div class="stat-label">Pending Payments</div>
            </div>
        </div>
        
        <!-- Dashboard Grid -->
        <div class="dashboard-grid">
            
            <!-- Recent Messages -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-envelope"></i> Recent Messages</h3>
                    <a href="contacts.php">View All →</a>
                </div>
                <div class="section-body">
                    <?php if ($recent_contacts && $recent_contacts->num_rows > 0): ?>
                    <div class="item-list">
                        <?php 
                        $colors = ['av-blue', 'av-green', 'av-purple', 'av-orange', 'av-teal'];
                        $i = 0;
                        while ($contact = $recent_contacts->fetch_assoc()): 
                        ?>
                        <a href="contacts.php" class="item-row">
                            <div class="item-avatar <?php echo $colors[$i % count($colors)]; ?>"><?php echo strtoupper(substr($contact['name'], 0, 1)); ?></div>
                            <div class="item-info">
                                <strong><?php echo htmlspecialchars($contact['name']); ?></strong>
                                <span><?php echo htmlspecialchars(substr($contact['message'], 0, 60)); ?>...</span>
                            </div>
                            <div class="item-meta">
                                <span class="meta-date"><?php echo date('M d', strtotime($contact['created_at'])); ?></span>
                                <span class="badge-sm badge-<?php echo $contact['status']; ?>"><?php echo $contact['status']; ?></span>
                            </div>
                        </a>
                        <?php $i++; endwhile; ?>
                    </div>
                    <?php else: ?>
                    <div class="no-data"><i class="fas fa-inbox"></i><p>No messages yet</p></div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Recent Quotes -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-file-invoice"></i> Recent Quotes</h3>
                    <a href="quotes.php">View All →</a>
                </div>
                <div class="section-body">
                    <?php if ($recent_quotes && $recent_quotes->num_rows > 0): ?>
                    <div class="item-list">
                        <?php 
                        $i = 0;
                        while ($quote = $recent_quotes->fetch_assoc()): 
                        ?>
                        <a href="quotes.php" class="item-row">
                            <div class="item-avatar <?php echo $colors[$i % count($colors)]; ?>"><?php echo strtoupper(substr($quote['full_name'], 0, 1)); ?></div>
                            <div class="item-info">
                                <strong><?php echo htmlspecialchars($quote['full_name']); ?></strong>
                                <span><?php echo htmlspecialchars($quote['service_type']); ?> • <?php echo htmlspecialchars($quote['budget_range'] ?: 'N/A'); ?></span>
                            </div>
                            <div class="item-meta">
                                <span class="meta-date"><?php echo date('M d', strtotime($quote['created_at'])); ?></span>
                                <span class="badge-sm badge-<?php echo $quote['status']; ?>"><?php echo $quote['status']; ?></span>
                            </div>
                        </a>
                        <?php $i++; endwhile; ?>
                    </div>
                    <?php else: ?>
                    <div class="no-data"><i class="fas fa-file"></i><p>No quotes yet</p></div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Active Projects -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-briefcase"></i> Active Projects</h3>
                    <a href="projects.php">View All →</a>
                </div>
                <div class="section-body">
                    <?php if ($active_projects_list && $active_projects_list->num_rows > 0): ?>
                    <div class="item-list">
                        <?php while ($proj = $active_projects_list->fetch_assoc()): ?>
                        <a href="projects.php" class="item-row">
                            <div class="item-avatar av-blue"><i class="fas fa-folder"></i></div>
                            <div class="item-info">
                                <strong><?php echo htmlspecialchars($proj['project_name']); ?></strong>
                                <span><?php echo htmlspecialchars($proj['client_name']); ?> • <?php echo $proj['progress_percentage']; ?>% complete</span>
                            </div>
                            <div class="item-meta">
                                <span class="badge-sm badge-<?php echo $proj['status']; ?>"><?php echo ucfirst(str_replace('_', ' ', $proj['status'])); ?></span>
                            </div>
                        </a>
                        <?php endwhile; ?>
                    </div>
                    <?php else: ?>
                    <div class="no-data"><i class="fas fa-briefcase"></i><p>No active projects</p></div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Recent Payments -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-credit-card"></i> Recent Payments</h3>
                    <a href="payments.php">View All →</a>
                </div>
                <div class="section-body">
                    <?php if ($recent_payments && $recent_payments->num_rows > 0): ?>
                    <div class="item-list">
                        <?php while ($pay = $recent_payments->fetch_assoc()): ?>
                        <div class="item-row">
                            <div class="item-avatar av-green"><i class="fas fa-dollar-sign"></i></div>
                            <div class="item-info">
                                <strong>$<?php echo number_format($pay['amount'], 2); ?></strong>
                                <span><?php echo htmlspecialchars($pay['client_name']); ?> • <?php echo $pay['invoice_id']; ?></span>
                            </div>
                            <div class="item-meta">
                                <span class="meta-date"><?php echo date('M d', strtotime($pay['created_at'])); ?></span>
                                <span class="badge-sm badge-<?php echo $pay['status']; ?>"><?php echo $pay['status']; ?></span>
                            </div>
                        </div>
                        <?php endwhile; ?>
                    </div>
                    <?php else: ?>
                    <div class="no-data"><i class="fas fa-credit-card"></i><p>No payments yet</p></div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Monthly Charts -->
            <div class="section-card full">
                <div class="section-header">
                    <h3><i class="fas fa-chart-bar"></i> Monthly Overview (Last 6 Months)</h3>
                </div>
                <div class="section-body">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;">
                        <div>
                            <h5 style="font-size:0.8rem;color:var(--muted);margin-bottom:12px;">📬 Contact Inquiries</h5>
                            <div class="mini-chart">
                                <?php 
                                $contact_data = [];
                                if ($monthly_contacts) {
                                    while ($m = $monthly_contacts->fetch_assoc()) { $contact_data[$m['month']] = $m['count']; }
                                }
                                $months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
                                $current_month = date('n');
                                $display_months = [];
                                for ($i = 5; $i >= 0; $i--) {
                                    $m = ($current_month - $i - 1 + 12) % 12;
                                    $display_months[] = $months[$m];
                                }
                                $max_contact = max($contact_data ?: [1]);
                                foreach ($display_months as $mon): 
                                    $val = $contact_data[$mon] ?? 0;
                                    $height = $max_contact > 0 ? ($val / $max_contact) * 100 : 0;
                                ?>
                                <div class="chart-bar-wrap">
                                    <div class="chart-bar" style="height:<?php echo max($height, 4); ?>%"></div>
                                    <span class="chart-label"><?php echo $mon; ?></span>
                                </div>
                                <?php endforeach; ?>
                            </div>
                        </div>
                        <div>
                            <h5 style="font-size:0.8rem;color:var(--muted);margin-bottom:12px;">📋 Quote Requests</h5>
                            <div class="mini-chart">
                                <?php 
                                $quote_data = [];
                                if ($monthly_quotes) {
                                    while ($m = $monthly_quotes->fetch_assoc()) { $quote_data[$m['month']] = $m['count']; }
                                }
                                $max_quote = max($quote_data ?: [1]);
                                foreach ($display_months as $mon): 
                                    $val = $quote_data[$mon] ?? 0;
                                    $height = $max_quote > 0 ? ($val / $max_quote) * 100 : 0;
                                ?>
                                <div class="chart-bar-wrap">
                                    <div class="chart-bar green-bar" style="height:<?php echo max($height, 4); ?>%"></div>
                                    <span class="chart-label"><?php echo $mon; ?></span>
                                </div>
                                <?php endforeach; ?>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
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
        
        // Animate chart bars
        document.querySelectorAll('.chart-bar').forEach(function(bar) {
            var height = bar.style.height;
            bar.style.height = '0';
            setTimeout(function() { bar.style.height = height; }, 200);
        });
    </script>
</body>
</html>