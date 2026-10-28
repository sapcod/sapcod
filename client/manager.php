<?php
require_once 'client-config.php';
requireClientLogin();

$client_id = $_SESSION['client_id'];
$db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Get client's assigned managers with their projects
$managers_query = $db->query("SELECT DISTINCT au.*, 
    COUNT(cproj.id) as project_count,
    GROUP_CONCAT(DISTINCT cproj.project_name SEPARATOR ', ') as projects_list
    FROM client_projects cproj 
    JOIN admin_users au ON cproj.manager_id = au.id 
    WHERE cproj.client_id = {$client_id} AND cproj.manager_id IS NOT NULL
    GROUP BY au.id");

// Get all projects with their managers
$projects_with_managers = $db->query("SELECT cproj.*, au.full_name as manager_name, au.email as manager_email, au.id as manager_id
    FROM client_projects cproj 
    LEFT JOIN admin_users au ON cproj.manager_id = au.id 
    WHERE cproj.client_id = {$client_id}
    ORDER BY cproj.status, cproj.created_at DESC");

// Get recent communication (from project updates where manager posted)
$recent_communications = $db->query("SELECT pu.*, cproj.project_name, au.full_name as posted_by_name
    FROM project_updates pu
    JOIN client_projects cproj ON pu.project_id = cproj.id
    LEFT JOIN admin_users au ON pu.posted_by = au.full_name
    WHERE cproj.client_id = {$client_id} AND pu.posted_by_type = 'admin'
    ORDER BY pu.created_at DESC LIMIT 10");

// Get manager contact history count
$total_updates = $db->query("SELECT COUNT(*) as count FROM project_updates pu 
    JOIN client_projects cproj ON pu.project_id = cproj.id 
    WHERE cproj.client_id = {$client_id} AND pu.posted_by_type = 'admin'")->fetch_assoc()['count'] ?? 0;

$db->close();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Relationship Manager - SapCod Client Portal</title>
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
        
        .topbar {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 25px; flex-wrap: wrap; gap: 15px;
        }
        
        .topbar h1 { font-size: 1.5rem; font-weight: 700; }
        .topbar .breadcrumb { font-size: 0.82rem; color: var(--muted); }
        .topbar .breadcrumb a { color: var(--primary); text-decoration: none; }
        
        /* Stats Mini */
        .stats-mini {
            display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 25px;
        }
        
        .stat-mini {
            background: var(--card); border-radius: 14px; padding: 18px 20px;
            border: 1px solid var(--border); text-align: center;
        }
        
        .stat-mini .mini-val { font-size: 1.4rem; font-weight: 800; color: var(--primary); }
        .stat-mini .mini-lbl { font-size: 0.75rem; color: var(--muted); margin-top: 3px; }
        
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
        
        /* Manager Cards */
        .manager-grid {
            display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
            gap: 20px; margin-bottom: 20px;
        }
        
        .manager-card {
            background: linear-gradient(135deg, #f8fafc 0%, #fff 100%);
            border-radius: 20px; border: 1px solid var(--border);
            padding: 28px 24px; text-align: center;
            transition: all 0.3s; position: relative; overflow: hidden;
        }
        
        .manager-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 15px 40px rgba(0,0,0,0.08);
            border-color: var(--primary);
        }
        
        .manager-card::before {
            content: '';
            position: absolute; top: 0; left: 0;
            width: 100%; height: 4px;
            background: linear-gradient(90deg, var(--primary), var(--green), var(--purple));
        }
        
        .manager-avatar {
            width: 90px; height: 90px; border-radius: 50%;
            background: linear-gradient(135deg, var(--primary), var(--purple));
            display: flex; align-items: center; justify-content: center;
            font-size: 2rem; font-weight: 800; color: #fff;
            margin: 0 auto 16px;
            box-shadow: 0 10px 30px rgba(0,102,255,0.25);
            position: relative;
        }
        
        .manager-avatar .online-dot {
            position: absolute; bottom: 5px; right: 5px;
            width: 16px; height: 16px; border-radius: 50%;
            background: var(--green); border: 3px solid #fff;
        }
        
        .manager-card h4 {
            font-size: 1.15rem; font-weight: 700; color: var(--text);
            margin-bottom: 4px;
        }
        
        .manager-card .manager-role {
            font-size: 0.78rem; color: var(--primary); font-weight: 600;
            display: block; margin-bottom: 6px;
        }
        
        .manager-card .manager-meta {
            font-size: 0.78rem; color: var(--muted);
            margin-bottom: 15px;
            line-height: 1.6;
        }
        
        .manager-card .manager-meta i {
            width: 18px; color: var(--primary); margin-right: 2px;
        }
        
        .manager-card .manager-stats {
            display: flex; justify-content: center; gap: 20px;
            margin-bottom: 18px; padding: 12px 0;
            border-top: 1px solid var(--border);
            border-bottom: 1px solid var(--border);
        }
        
        .manager-card .mstat {
            text-align: center;
        }
        
        .manager-card .mstat-val {
            font-size: 1.1rem; font-weight: 800; color: var(--primary);
        }
        
        .manager-card .mstat-lbl {
            font-size: 0.68rem; color: var(--muted);
        }
        
        .contact-btns {
            display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;
        }
        
        .btn-contact {
            padding: 10px 18px; border-radius: 10px; text-decoration: none;
            font-size: 0.8rem; font-weight: 600; transition: all 0.2s;
            display: inline-flex; align-items: center; gap: 6px;
        }
        
        .btn-email {
            background: rgba(0,102,255,0.06); color: var(--primary);
            border: 1px solid rgba(0,102,255,0.15);
        }
        .btn-email:hover { background: var(--primary); color: #fff; }
        
        .btn-call {
            background: rgba(34,197,94,0.06); color: var(--green);
            border: 1px solid rgba(34,197,94,0.15);
        }
        .btn-call:hover { background: var(--green); color: #fff; }
        
        .btn-whatsapp {
            background: rgba(37,211,102,0.06); color: #25d366;
            border: 1px solid rgba(37,211,102,0.15);
        }
        .btn-whatsapp:hover { background: #25d366; color: #fff; }
        
        /* Project Assignments Table */
        .table-wrap { overflow-x: auto; }
        
        table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
        
        table th {
            background: #f8fafc; padding: 12px 14px; text-align: left;
            font-size: 0.72rem; font-weight: 700; color: var(--muted);
            text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid var(--border);
        }
        
        table td { padding: 12px 14px; border-bottom: 1px solid #f8fafc; }
        table tr:hover { background: #f8fafc; }
        
        .status-badge {
            padding: 4px 10px; border-radius: 6px; font-size: 0.68rem;
            font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
        }
        
        .status-planning { background: #dbeafe; color: #1d4ed8; }
        .status-in_progress { background: #fef3c7; color: #b45309; }
        .status-review { background: #e0e7ff; color: #4338ca; }
        .status-completed { background: #d1fae5; color: #065f46; }
        .status-on_hold { background: #fef2f2; color: #dc2626; }
        
        /* Communication Timeline */
        .timeline {
            position: relative; padding-left: 30px;
        }
        
        .timeline::before {
            content: ''; position: absolute; left: 12px; top: 0; bottom: 0;
            width: 2px; background: var(--border);
        }
        
        .timeline-item {
            position: relative; margin-bottom: 20px;
        }
        
        .timeline-item::before {
            content: ''; position: absolute; left: -22px; top: 4px;
            width: 12px; height: 12px; border-radius: 50%;
            background: var(--primary); border: 3px solid #fff;
            box-shadow: 0 0 0 3px rgba(0,102,255,0.15);
        }
        
        .timeline-item.note::before { background: var(--primary); }
        .timeline-item.milestone::before { background: var(--green); box-shadow: 0 0 0 3px rgba(34,197,94,0.15); }
        .timeline-item.meeting::before { background: var(--purple); box-shadow: 0 0 0 3px rgba(139,92,246,0.15); }
        
        .timeline-content {
            background: #f8fafc; padding: 12px 16px; border-radius: 10px;
            border: 1px solid var(--border);
        }
        
        .timeline-content .tl-header {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 4px; flex-wrap: wrap; gap: 6px;
        }
        
        .timeline-content strong { font-size: 0.85rem; }
        .timeline-content .tl-date { font-size: 0.7rem; color: var(--muted); }
        .timeline-content .tl-project {
            font-size: 0.7rem; color: var(--primary); font-weight: 600;
        }
        .timeline-content p { font-size: 0.8rem; color: var(--muted); margin: 4px 0 0; }
        
        /* Quick Contact Card */
        .quick-contact-card {
            background: linear-gradient(135deg, var(--primary), var(--purple));
            border-radius: 20px; padding: 30px 25px; text-align: center;
            color: #fff; position: relative; overflow: hidden;
        }
        
        .quick-contact-card::before {
            content: ''; position: absolute; inset: 0;
            background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='0.03'%3E%3Ccircle cx='10' cy='10' r='3'/%3E%3Ccircle cx='40' cy='30' r='4'/%3E%3Ccircle cx='20' cy='50' r='2'/%3E%3C/g%3E%3C/svg%3E");
        }
        
        .quick-contact-card h3 { font-size: 1.2rem; margin-bottom: 6px; position: relative; }
        .quick-contact-card p { font-size: 0.85rem; opacity: 0.9; margin-bottom: 18px; position: relative; }
        
        .quick-contact-card .contact-row {
            display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;
            position: relative;
        }
        
        .quick-contact-card .btn-white {
            padding: 10px 18px; background: #fff; color: var(--primary);
            border-radius: 8px; text-decoration: none; font-weight: 700;
            font-size: 0.82rem; transition: all 0.2s;
            display: inline-flex; align-items: center; gap: 6px;
        }
        
        .quick-contact-card .btn-white:hover {
            transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.2);
        }
        
        .no-data { text-align: center; padding: 40px; color: var(--muted); }
        .no-data i { font-size: 3rem; display: block; margin-bottom: 12px; color: #ccc; }
        
        /* Responsive */
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 20px 15px; }
            .menu-toggle { display: block; }
            .stats-mini { grid-template-columns: 1fr 1fr; }
            .manager-grid { grid-template-columns: 1fr; }
        }
        
        @media (max-width: 480px) {
            .stats-mini { grid-template-columns: 1fr; }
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
            <a href="payments.php"><i class="fas fa-credit-card"></i> Payments</a>
            <a href="manager.php" class="active"><i class="fas fa-user-tie"></i> Relationship Manager</a>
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
                    <h1>Relationship Manager</h1>
                    <p class="breadcrumb">Client Portal / Your Dedicated Manager</p>
                </div>
            </div>
        </div>
        
        <!-- Stats -->
        <div class="stats-mini">
            <div class="stat-mini">
                <div class="mini-val"><?php echo $managers_query ? $managers_query->num_rows : 0; ?></div>
                <div class="mini-lbl">Assigned Managers</div>
            </div>
            <div class="stat-mini">
                <div class="mini-val"><?php echo $total_updates; ?></div>
                <div class="mini-lbl">Communications</div>
            </div>
            <div class="stat-mini">
                <div class="mini-val"><?php echo $projects_with_managers ? $projects_with_managers->num_rows : 0; ?></div>
                <div class="mini-lbl">Active Projects</div>
            </div>
        </div>
        
        <!-- Manager Cards -->
        <?php if ($managers_query && $managers_query->num_rows > 0): ?>
        <div class="manager-grid">
            <?php 
            mysqli_data_seek($managers_query, 0);
            while ($manager = $managers_query->fetch_assoc()): 
                $initials = strtoupper(substr($manager['full_name'], 0, 1));
                if (strpos($manager['full_name'], ' ') !== false) {
                    $parts = explode(' ', $manager['full_name']);
                    $initials = strtoupper(substr($parts[0], 0, 1) . substr(end($parts), 0, 1));
                }
            ?>
            <div class="manager-card">
                <div class="manager-avatar">
                    <?php echo $initials; ?>
                    <span class="online-dot"></span>
                </div>
                <h4><?php echo htmlspecialchars($manager['full_name']); ?></h4>
                <span class="manager-role">
                    <i class="fas fa-briefcase"></i> 
                    <?php echo ucfirst($manager['role']); ?> - SapCod
                </span>
                <div class="manager-meta">
                    <div><i class="fas fa-envelope"></i> <?php echo htmlspecialchars($manager['email']); ?></div>
                </div>
                <div class="manager-stats">
                    <div class="mstat">
                        <div class="mstat-val"><?php echo $manager['project_count']; ?></div>
                        <div class="mstat-lbl">Projects</div>
                    </div>
                    <div class="mstat">
                        <div class="mstat-val"><?php echo $total_updates; ?></div>
                        <div class="mstat-lbl">Updates</div>
                    </div>
                </div>
                <div class="contact-btns">
                    <a href="mailto:<?php echo htmlspecialchars($manager['email']); ?>" class="btn-contact btn-email">
                        <i class="fas fa-envelope"></i> Email
                    </a>
                    <a href="tel:+919876543210" class="btn-contact btn-call">
                        <i class="fas fa-phone"></i> Call
                    </a>
                    <a href="https://wa.me/919876543210" target="_blank" class="btn-contact btn-whatsapp">
                        <i class="fab fa-whatsapp"></i> WhatsApp
                    </a>
                </div>
                <?php if ($manager['projects_list']): ?>
                <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);text-align:left;">
                    <small style="color:var(--muted);display:block;margin-bottom:6px;">📋 Managed Projects:</small>
                    <?php foreach (explode(', ', $manager['projects_list']) as $proj): ?>
                    <span style="display:inline-block;padding:3px 8px;background:rgba(0,102,255,0.04);color:var(--primary);border-radius:4px;font-size:0.7rem;font-weight:600;margin:2px 3px;">
                        <?php echo htmlspecialchars($proj); ?>
                    </span>
                    <?php endforeach; ?>
                </div>
                <?php endif; ?>
            </div>
            <?php endwhile; ?>
        </div>
        <?php else: ?>
        <div class="section-card">
            <div class="no-data">
                <i class="fas fa-user-tie"></i>
                <h4>No Manager Assigned Yet</h4>
                <p>A dedicated relationship manager will be assigned to your projects soon. You can contact our support team in the meantime.</p>
            </div>
        </div>
        <?php endif; ?>
        
        <!-- Project Assignments -->
        <?php if ($projects_with_managers && $projects_with_managers->num_rows > 0): ?>
        <div class="section-card">
            <div class="section-header">
                <h3><i class="fas fa-clipboard-list"></i> Project Assignments</h3>
            </div>
            
            <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Project</th>
                        <th>Service</th>
                        <th>Status</th>
                        <th>Manager</th>
                        <th>Contact</th>
                    </tr>
                </thead>
                <tbody>
                    <?php 
                    mysqli_data_seek($projects_with_managers, 0);
                    while ($proj = $projects_with_managers->fetch_assoc()): 
                    ?>
                    <tr>
                        <td><strong><?php echo htmlspecialchars($proj['project_name']); ?></strong></td>
                        <td><?php echo htmlspecialchars($proj['service_type']); ?></td>
                        <td><span class="status-badge status-<?php echo $proj['status']; ?>"><?php echo ucfirst(str_replace('_', ' ', $proj['status'])); ?></span></td>
                        <td><?php echo htmlspecialchars($proj['manager_name'] ?? 'Unassigned'); ?></td>
                        <td>
                            <?php if ($proj['manager_email']): ?>
                            <a href="mailto:<?php echo htmlspecialchars($proj['manager_email']); ?>" style="color:var(--primary);text-decoration:none;font-weight:600;font-size:0.8rem;">
                                <i class="fas fa-envelope"></i> Contact
                            </a>
                            <?php else: ?>
                            <span style="color:var(--muted);font-size:0.8rem;">Pending</span>
                            <?php endif; ?>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                </tbody>
            </table>
            </div>
        </div>
        <?php endif; ?>
        
        <!-- Recent Communication -->
        <?php if ($recent_communications && $recent_communications->num_rows > 0): ?>
        <div class="section-card">
            <div class="section-header">
                <h3><i class="fas fa-history"></i> Recent Communication</h3>
            </div>
            
            <div class="timeline">
                <?php while ($comm = $recent_communications->fetch_assoc()): ?>
                <div class="timeline-item <?php echo $comm['update_type']; ?>">
                    <div class="timeline-content">
                        <div class="tl-header">
                            <strong><?php echo htmlspecialchars($comm['title']); ?></strong>
                            <span class="tl-date"><?php echo date('M d, Y', strtotime($comm['created_at'])); ?></span>
                        </div>
                        <span class="tl-project">📁 <?php echo htmlspecialchars($comm['project_name']); ?></span>
                        <?php if ($comm['content']): ?>
                        <p><?php echo nl2br(htmlspecialchars(substr($comm['content'], 0, 150))); ?><?php echo strlen($comm['content']) > 150 ? '...' : ''; ?></p>
                        <?php endif; ?>
                        <small style="color:var(--muted);">By: <?php echo htmlspecialchars($comm['posted_by']); ?> (<?php echo ucfirst($comm['update_type']); ?>)</small>
                    </div>
                </div>
                <?php endwhile; ?>
            </div>
        </div>
        <?php endif; ?>
        
        <!-- Quick Contact Card -->
        <div class="quick-contact-card">
            <h3><i class="fas fa-headset"></i> Need Immediate Assistance?</h3>
            <p>Our support team is available to help you with any questions or concerns.</p>
            <div class="contact-row">
                <a href="mailto:sapcod.com@gmail.com" class="btn-white">
                    <i class="fas fa-envelope"></i> sapcod.com@gmail.com
                </a>
                <a href="tel:+919876543210" class="btn-white">
                    <i class="fas fa-phone"></i> +91 98765 43210
                </a>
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
            if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });
    </script>
</body>
</html>