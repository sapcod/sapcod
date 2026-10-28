<?php
require_once 'client-config.php';
requireClientLogin();

$client_id = $_SESSION['client_id'];
$db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
$db->set_charset("utf8mb4");

// Get client details
$client = $db->query("SELECT * FROM clients WHERE id = {$client_id}")->fetch_assoc();

// Get project statistics
$total_projects = $db->query("SELECT COUNT(*) as count FROM client_projects WHERE client_id = {$client_id}")->fetch_assoc()['count'] ?? 0;
$active_projects = $db->query("SELECT COUNT(*) as count FROM client_projects WHERE client_id = {$client_id} AND status IN ('planning','in_progress','review')")->fetch_assoc()['count'] ?? 0;
$completed_projects = $db->query("SELECT COUNT(*) as count FROM client_projects WHERE client_id = {$client_id} AND status = 'completed'")->fetch_assoc()['count'] ?? 0;

// Get payment statistics
$total_paid = $db->query("SELECT SUM(amount) as total FROM client_payments WHERE client_id = {$client_id} AND status = 'completed'")->fetch_assoc()['total'] ?? 0;
$total_pending = $db->query("SELECT SUM(amount) as total FROM client_payments WHERE client_id = {$client_id} AND status = 'pending'")->fetch_assoc()['total'] ?? 0;
$total_invoices = $db->query("SELECT COUNT(*) as count FROM client_payments WHERE client_id = {$client_id}")->fetch_assoc()['count'] ?? 0;

// Get recent projects (limit 4)
$recent_projects = $db->query("SELECT * FROM client_projects WHERE client_id = {$client_id} ORDER BY 
    CASE status WHEN 'in_progress' THEN 1 WHEN 'planning' THEN 2 WHEN 'review' THEN 3 WHEN 'on_hold' THEN 4 WHEN 'completed' THEN 5 END, 
    updated_at DESC LIMIT 4");

// Get recent payments (limit 5)
$recent_payments = $db->query("SELECT cp.*, cproj.project_name 
    FROM client_payments cp 
    LEFT JOIN client_projects cproj ON cp.project_id = cproj.id 
    WHERE cp.client_id = {$client_id} 
    ORDER BY cp.created_at DESC LIMIT 5");

// Get recent updates from managers
$recent_updates = $db->query("SELECT pu.*, cproj.project_name
    FROM project_updates pu
    JOIN client_projects cproj ON pu.project_id = cproj.id
    WHERE cproj.client_id = {$client_id} AND pu.posted_by_type = 'admin' AND pu.is_visible_to_client = 1
    ORDER BY pu.created_at DESC LIMIT 5");

// Get upcoming milestones (due within 30 days, not completed)
$upcoming_milestones = $db->query("SELECT pm.*, cproj.project_name
    FROM project_milestones pm
    JOIN client_projects cproj ON pm.project_id = cproj.id
    WHERE cproj.client_id = {$client_id} 
    AND pm.status IN ('pending', 'in_progress', 'delayed')
    AND pm.due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
    ORDER BY pm.due_date ASC LIMIT 5");

// Get manager info
$manager_info = $db->query("SELECT DISTINCT au.full_name, au.email, au.role,
    COUNT(DISTINCT cproj.id) as project_count
    FROM client_projects cproj 
    JOIN admin_users au ON cproj.manager_id = au.id 
    WHERE cproj.client_id = {$client_id} AND cproj.manager_id IS NOT NULL
    GROUP BY au.id LIMIT 1")->fetch_assoc();

$db->close();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - SapCod Client Portal</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        :root {
            --sidebar-bg: #0f172a;
            --primary: #0066ff;
            --primary-light: #eef2ff;
            --green: #22c55e;
            --green-light: #f0fdf4;
            --purple: #8b5cf6;
            --purple-light: #f5f3ff;
            --orange: #f59e0b;
            --orange-light: #fffbeb;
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
        
        .welcome-section h1 { font-size: 1.5rem; font-weight: 700; }
        .welcome-section .greeting { font-size: 0.88rem; color: var(--muted); margin-top: 2px; }
        .welcome-section .greeting strong { color: var(--primary); }
        
        .quick-actions { display: flex; gap: 8px; flex-wrap: wrap; }
        
        .btn-quick {
            padding: 9px 16px; border-radius: 8px; text-decoration: none;
            font-size: 0.8rem; font-weight: 600; transition: all 0.2s;
            display: inline-flex; align-items: center; gap: 6px;
            background: #fff; color: var(--text); border: 1px solid var(--border);
        }
        
        .btn-quick:hover { border-color: var(--primary); color: var(--primary); transform: translateY(-1px); }
        .btn-quick.primary { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-quick.primary:hover { background: #0052cc; }
        
        /* Stats Cards */
        .stats-grid {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 25px;
        }
        
        .stat-card {
            background: var(--card); border-radius: 16px; padding: 22px 20px;
            border: 1px solid var(--border); transition: all 0.3s; position: relative; overflow: hidden;
        }
        
        .stat-card:hover { transform: translateY(-3px); box-shadow: 0 10px 30px rgba(0,0,0,0.06); }
        
        .stat-card::after {
            content: ''; position: absolute; top: -20px; right: -20px;
            width: 80px; height: 80px; border-radius: 50%; opacity: 0.04;
        }
        
        .stat-card.blue::after { background: var(--primary); }
        .stat-card.green::after { background: var(--green); }
        .stat-card.purple::after { background: var(--purple); }
        .stat-card.orange::after { background: var(--orange); }
        
        .stat-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
        
        .stat-icon {
            width: 44px; height: 44px; border-radius: 12px;
            display: flex; align-items: center; justify-content: center; font-size: 1.1rem;
        }
        
        .stat-icon.blue { background: rgba(0,102,255,0.08); color: var(--primary); }
        .stat-icon.green { background: rgba(34,197,94,0.08); color: var(--green); }
        .stat-icon.purple { background: rgba(139,92,246,0.08); color: var(--purple); }
        .stat-icon.orange { background: rgba(245,158,11,0.08); color: var(--orange); }
        
        .stat-trend { font-size: 0.68rem; font-weight: 600; padding: 2px 8px; border-radius: 4px; }
        .stat-trend.up { background: rgba(34,197,94,0.08); color: var(--green); }
        .stat-trend.info { background: rgba(0,102,255,0.06); color: var(--primary); }
        
        .stat-value { font-size: 1.8rem; font-weight: 800; color: var(--text); line-height: 1; margin-bottom: 4px; }
        .stat-label { font-size: 0.78rem; color: var(--muted); font-weight: 500; }
        
        /* Main Grid */
        .dashboard-grid {
            display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;
        }
        
        .dashboard-grid .full-width { grid-column: 1 / -1; }
        
        /* Section Card */
        .section-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border);
            overflow: hidden;
        }
        
        .section-header {
            display: flex; justify-content: space-between; align-items: center;
            padding: 18px 22px; border-bottom: 1px solid var(--border);
        }
        
        .section-header h3 { font-size: 1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
        .section-header h3 i { color: var(--primary); }
        .section-header a { font-size: 0.8rem; color: var(--primary); text-decoration: none; font-weight: 600; }
        .section-header a:hover { text-decoration: underline; }
        
        .section-body { padding: 18px 22px; }
        
        /* Project Mini Cards */
        .project-mini-list { display: flex; flex-direction: column; gap: 10px; }
        
        .project-mini {
            display: flex; align-items: center; gap: 14px;
            padding: 14px 16px; background: #f8fafc; border-radius: 12px;
            text-decoration: none; color: inherit; transition: all 0.2s;
            border: 1px solid transparent;
        }
        
        .project-mini:hover { background: #fff; border-color: var(--primary); transform: translateX(3px); }
        
        .project-mini-icon {
            width: 40px; height: 40px; border-radius: 10px;
            display: flex; align-items: center; justify-content: center;
            font-size: 0.9rem; flex-shrink: 0;
        }
        
        .pm-icon-blue { background: rgba(0,102,255,0.08); color: var(--primary); }
        .pm-icon-green { background: rgba(34,197,94,0.08); color: var(--green); }
        .pm-icon-purple { background: rgba(139,92,246,0.08); color: var(--purple); }
        .pm-icon-orange { background: rgba(245,158,11,0.08); color: var(--orange); }
        
        .project-mini-info { flex: 1; min-width: 0; }
        .project-mini-info strong { font-size: 0.88rem; display: block; margin-bottom: 2px; }
        .project-mini-info span { font-size: 0.72rem; color: var(--muted); }
        
        .project-mini-progress { width: 100px; flex-shrink: 0; }
        .mini-progress-bar { height: 5px; background: #e2e8f0; border-radius: 3px; overflow: hidden; margin-bottom: 3px; }
        .mini-progress-fill { height: 100%; background: var(--primary); border-radius: 3px; }
        .mini-progress-text { font-size: 0.65rem; color: var(--primary); font-weight: 600; }
        
        .status-dot {
            display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px;
        }
        .status-dot.active { background: var(--green); }
        .status-dot.planning { background: var(--primary); }
        .status-dot.review { background: var(--purple); }
        .status-dot.hold { background: var(--orange); }
        
        /* Payment Mini */
        .payment-mini-list { display: flex; flex-direction: column; gap: 8px; }
        
        .payment-mini {
            display: flex; align-items: center; gap: 12px;
            padding: 12px 14px; background: #f8fafc; border-radius: 10px;
            text-decoration: none; color: inherit; transition: all 0.2s;
            border: 1px solid transparent;
        }
        
        .payment-mini:hover { background: #fff; border-color: var(--primary); }
        
        .payment-mini .pm-amount { font-weight: 700; color: var(--text); min-width: 90px; }
        .payment-mini .pm-info { flex: 1; font-size: 0.8rem; }
        .payment-mini .pm-info span { color: var(--muted); font-size: 0.7rem; display: block; }
        
        .badge-sm {
            padding: 3px 8px; border-radius: 4px; font-size: 0.62rem;
            font-weight: 700; text-transform: uppercase;
        }
        .badge-completed { background: #d1fae5; color: #065f46; }
        .badge-pending { background: #fef3c7; color: #b45309; }
        
        /* Updates List */
        .update-mini-list { display: flex; flex-direction: column; gap: 8px; }
        
        .update-mini {
            padding: 12px 14px; background: #f8fafc; border-radius: 10px;
            border-left: 3px solid var(--primary); transition: all 0.2s;
        }
        
        .update-mini:hover { background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,0.03); }
        .update-mini.milestone { border-left-color: var(--green); }
        .update-mini.meeting { border-left-color: var(--purple); }
        
        .update-mini .um-header { display: flex; justify-content: space-between; margin-bottom: 3px; }
        .update-mini strong { font-size: 0.82rem; }
        .update-mini .um-date { font-size: 0.68rem; color: var(--muted); }
        .update-mini .um-project { font-size: 0.7rem; color: var(--primary); font-weight: 600; }
        .update-mini p { font-size: 0.78rem; color: var(--muted); margin: 4px 0 0; line-height: 1.4; }
        
        /* Milestone List */
        .milestone-mini-list { display: flex; flex-direction: column; gap: 6px; }
        
        .milestone-mini {
            display: flex; align-items: center; gap: 10px;
            padding: 10px 12px; background: #f8fafc; border-radius: 8px;
            font-size: 0.82rem;
        }
        
        .milestone-mini .mm-date {
            font-size: 0.7rem; color: var(--muted); min-width: 80px;
        }
        
        .milestone-mini .mm-name { flex: 1; font-weight: 500; }
        
        .mm-status {
            padding: 2px 8px; border-radius: 4px; font-size: 0.6rem;
            font-weight: 700; text-transform: uppercase;
        }
        .mm-pending { background: #f1f5f9; color: #64748b; }
        .mm-in_progress { background: #dbeafe; color: #1d4ed8; }
        .mm-delayed { background: #fef2f2; color: #dc2626; }
        
        /* Manager Card */
        .manager-mini {
            display: flex; align-items: center; gap: 14px;
            padding: 16px; background: linear-gradient(135deg, #f8fafc, #fff);
            border-radius: 14px; border: 1px solid var(--border);
        }
        
        .manager-mini-avatar {
            width: 52px; height: 52px; border-radius: 50%;
            background: linear-gradient(135deg, var(--primary), var(--purple));
            display: flex; align-items: center; justify-content: center;
            font-size: 1.2rem; font-weight: 700; color: #fff; flex-shrink: 0;
        }
        
        .manager-mini-info { flex: 1; }
        .manager-mini-info strong { font-size: 0.9rem; display: block; }
        .manager-mini-info span { font-size: 0.75rem; color: var(--muted); }
        
        .btn-contact-sm {
            padding: 8px 14px; border-radius: 8px; text-decoration: none;
            font-size: 0.75rem; font-weight: 600; transition: all 0.2s;
            display: inline-flex; align-items: center; gap: 5px;
            background: var(--primary); color: #fff; margin-top: 4px;
        }
        .btn-contact-sm:hover { background: #0052cc; }
        
        .no-data { text-align: center; padding: 30px; color: var(--muted); }
        .no-data i { font-size: 2.5rem; display: block; margin-bottom: 10px; color: #ccc; }
        
        /* Responsive */
        @media (max-width: 1200px) {
            .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
        
        @media (max-width: 1024px) {
            .dashboard-grid { grid-template-columns: 1fr; }
        }
        
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 20px 15px; }
            .menu-toggle { display: block; }
            .stats-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
        }
        
        @media (max-width: 480px) {
            .stats-grid { grid-template-columns: 1fr; }
            .quick-actions { width: 100%; }
            .btn-quick { flex: 1; justify-content: center; }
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
            <a href="dashboard.php" class="active"><i class="fas fa-th-large"></i> Dashboard</a>
            <a href="projects.php"><i class="fas fa-briefcase"></i> My Projects</a>
            <a href="payments.php"><i class="fas fa-credit-card"></i> Payments</a>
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
                <div class="welcome-section">
                    <h1>Welcome back, <?php echo htmlspecialchars(explode(' ', $_SESSION['client_name'])[0]); ?>! 👋</h1>
                    <p class="greeting">Here's what's happening with your <strong><?php echo $active_projects; ?> active projects</strong> today.</p>
                </div>
            </div>
            <div class="quick-actions">
                <a href="projects.php" class="btn-quick primary"><i class="fas fa-plus"></i> View Projects</a>
                <a href="payments.php" class="btn-quick"><i class="fas fa-credit-card"></i> Payments</a>
                <a href="manager.php" class="btn-quick"><i class="fas fa-user-tie"></i> Manager</a>
            </div>
        </div>
        
        <!-- Stats Cards -->
        <div class="stats-grid">
            <div class="stat-card blue">
                <div class="stat-header">
                    <div class="stat-icon blue"><i class="fas fa-briefcase"></i></div>
                    <span class="stat-trend info"><?php echo $active_projects; ?> active</span>
                </div>
                <div class="stat-value"><?php echo $total_projects; ?></div>
                <div class="stat-label">Total Projects</div>
            </div>
            <div class="stat-card green">
                <div class="stat-header">
                    <div class="stat-icon green"><i class="fas fa-check-circle"></i></div>
                    <span class="stat-trend up">Completed</span>
                </div>
                <div class="stat-value">$<?php echo number_format($total_paid, 0); ?></div>
                <div class="stat-label">Total Paid</div>
            </div>
            <div class="stat-card purple">
                <div class="stat-header">
                    <div class="stat-icon purple"><i class="fas fa-file-invoice"></i></div>
                </div>
                <div class="stat-value"><?php echo $total_invoices; ?></div>
                <div class="stat-label">Total Invoices</div>
            </div>
            <div class="stat-card orange">
                <div class="stat-header">
                    <div class="stat-icon orange"><i class="fas fa-clock"></i></div>
                    <span class="stat-trend info">Pending</span>
                </div>
                <div class="stat-value">$<?php echo number_format($total_pending, 0); ?></div>
                <div class="stat-label">Pending Amount</div>
            </div>
        </div>
        
        <!-- Dashboard Grid -->
        <div class="dashboard-grid">
            
            <!-- My Projects -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-briefcase"></i> My Projects</h3>
                    <a href="projects.php">View All →</a>
                </div>
                <div class="section-body">
                    <?php if ($recent_projects && $recent_projects->num_rows > 0): ?>
                    <div class="project-mini-list">
                        <?php while ($proj = $recent_projects->fetch_assoc()): 
                            $icons = ['pm-icon-blue', 'pm-icon-green', 'pm-icon-purple', 'pm-icon-orange'];
                            $icon_class = $icons[$proj['id'] % count($icons)];
                            $status_class = $proj['status'] === 'in_progress' ? 'active' : ($proj['status'] === 'on_hold' ? 'hold' : $proj['status']);
                        ?>
                        <a href="projects.php?id=<?php echo $proj['id']; ?>" class="project-mini">
                            <div class="project-mini-icon <?php echo $icon_class; ?>">
                                <i class="fas fa-folder"></i>
                            </div>
                            <div class="project-mini-info">
                                <strong><?php echo htmlspecialchars($proj['project_name']); ?></strong>
                                <span><?php echo $proj['service_type']; ?></span>
                            </div>
                            <div class="project-mini-progress">
                                <div class="mini-progress-bar">
                                    <div class="mini-progress-fill" style="width:<?php echo $proj['progress_percentage']; ?>%"></div>
                                </div>
                                <span class="mini-progress-text"><?php echo $proj['progress_percentage']; ?>%</span>
                            </div>
                            <span class="status-dot <?php echo $status_class; ?>"></span>
                        </a>
                        <?php endwhile; ?>
                    </div>
                    <?php else: ?>
                    <div class="no-data"><i class="fas fa-briefcase"></i><p>No projects yet.</p></div>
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
                    <div class="payment-mini-list">
                        <?php while ($pay = $recent_payments->fetch_assoc()): ?>
                        <a href="payments.php?id=<?php echo $pay['id']; ?>" class="payment-mini">
                            <span class="pm-amount">$<?php echo number_format($pay['amount'], 2); ?></span>
                            <div class="pm-info">
                                <?php echo htmlspecialchars($pay['invoice_id']); ?>
                                <span><?php echo htmlspecialchars($pay['project_name'] ?? 'General'); ?> • <?php echo date('M d', strtotime($pay['created_at'])); ?></span>
                            </div>
                            <span class="badge-sm badge-<?php echo $pay['status']; ?>"><?php echo $pay['status']; ?></span>
                        </a>
                        <?php endwhile; ?>
                    </div>
                    <?php else: ?>
                    <div class="no-data"><i class="fas fa-credit-card"></i><p>No payments yet.</p></div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Recent Updates -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-bell"></i> Recent Updates</h3>
                    <a href="projects.php">View All →</a>
                </div>
                <div class="section-body">
                    <?php if ($recent_updates && $recent_updates->num_rows > 0): ?>
                    <div class="update-mini-list">
                        <?php while ($update = $recent_updates->fetch_assoc()): ?>
                        <div class="update-mini <?php echo $update['update_type']; ?>">
                            <div class="um-header">
                                <strong><?php echo htmlspecialchars($update['title']); ?></strong>
                                <span class="um-date"><?php echo date('M d', strtotime($update['created_at'])); ?></span>
                            </div>
                            <span class="um-project">📁 <?php echo htmlspecialchars($update['project_name']); ?></span>
                            <?php if ($update['content']): ?>
                            <p><?php echo htmlspecialchars(substr($update['content'], 0, 100)); ?>...</p>
                            <?php endif; ?>
                        </div>
                        <?php endwhile; ?>
                    </div>
                    <?php else: ?>
                    <div class="no-data"><i class="fas fa-bell"></i><p>No updates yet.</p></div>
                    <?php endif; ?>
                </div>
            </div>
            
            <!-- Upcoming Milestones & Manager -->
            <div style="display:flex;flex-direction:column;gap:20px;">
                
                <!-- Upcoming Milestones -->
                <div class="section-card">
                    <div class="section-header">
                        <h3><i class="fas fa-calendar-check"></i> Upcoming Milestones</h3>
                    </div>
                    <div class="section-body">
                        <?php if ($upcoming_milestones && $upcoming_milestones->num_rows > 0): ?>
                        <div class="milestone-mini-list">
                            <?php while ($ms = $upcoming_milestones->fetch_assoc()): ?>
                            <div class="milestone-mini">
                                <span class="mm-date"><?php echo date('M d', strtotime($ms['due_date'])); ?></span>
                                <span class="mm-name"><?php echo htmlspecialchars($ms['milestone_name']); ?></span>
                                <span class="mm-status mm-<?php echo $ms['status']; ?>"><?php echo str_replace('_', ' ', $ms['status']); ?></span>
                            </div>
                            <?php endwhile; ?>
                        </div>
                        <?php else: ?>
                        <div class="no-data"><i class="fas fa-calendar"></i><p>No upcoming milestones.</p></div>
                        <?php endif; ?>
                    </div>
                </div>
                
                <!-- Your Manager -->
                <div class="section-card">
                    <div class="section-header">
                        <h3><i class="fas fa-user-tie"></i> Your Manager</h3>
                    </div>
                    <div class="section-body">
                        <?php if ($manager_info): 
                            $mname = $manager_info['full_name'];
                            $minitials = strtoupper(substr($mname, 0, 1));
                            if (strpos($mname, ' ') !== false) {
                                $parts = explode(' ', $mname);
                                $minitials = strtoupper(substr($parts[0], 0, 1) . substr(end($parts), 0, 1));
                            }
                        ?>
                        <div class="manager-mini">
                            <div class="manager-mini-avatar"><?php echo $minitials; ?></div>
                            <div class="manager-mini-info">
                                <strong><?php echo htmlspecialchars($manager_info['full_name']); ?></strong>
                                <span><?php echo ucfirst($manager_info['role']); ?> • <?php echo $manager_info['project_count']; ?> projects</span>
                                <a href="mailto:<?php echo htmlspecialchars($manager_info['email']); ?>" class="btn-contact-sm">
                                    <i class="fas fa-envelope"></i> Contact
                                </a>
                            </div>
                        </div>
                        <?php else: ?>
                        <div class="no-data"><i class="fas fa-user-tie"></i><p>No manager assigned yet.</p></div>
                        <?php endif; ?>
                    </div>
                </div>
                
            </div>
            
        </div>
        
    </div>
    
    <script>
        document.getElementById('menuToggle').addEventListener('click', function() {
            document.getElementById('sidebar').classList.toggle('open');
        });
        
        document.addEventListener('click', function(e) {
            var sidebar = document.getElementById('sidebar');
            var toggle = document.getElementById('menuToggle');
            if (!sidebar.contains(e.target) && !toggle.contains(e.target)) sidebar.classList.remove('open');
        });
        
        // Animate progress bars
        document.querySelectorAll('.mini-progress-fill').forEach(function(bar) {
            var width = bar.style.width;
            bar.style.width = '0';
            setTimeout(function() { bar.style.width = width; }, 200);
        });
    </script>
</body>
</html>