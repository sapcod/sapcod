<?php
require_once 'client-config.php';
requireClientLogin();

$client_id = $_SESSION['client_id'];
$db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Get all projects for this client
$projects_query = $db->query("SELECT * FROM client_projects WHERE client_id = {$client_id} ORDER BY 
    CASE status 
        WHEN 'in_progress' THEN 1 
        WHEN 'planning' THEN 2 
        WHEN 'review' THEN 3 
        WHEN 'on_hold' THEN 4 
        WHEN 'completed' THEN 5 
    END, created_at DESC");

// Get selected project details if ID is provided
$selected_project = null;
$milestones = null;
$updates = null;
$files = null;
$payments = null;

if (isset($_GET['id'])) {
    $project_id = intval($_GET['id']);
    $project_result = $db->query("SELECT * FROM client_projects WHERE id = {$project_id} AND client_id = {$client_id}");
    
    if ($project_result && $project_result->num_rows > 0) {
        $selected_project = $project_result->fetch_assoc();
        
        // Get milestones
        $milestones = $db->query("SELECT * FROM project_milestones WHERE project_id = {$project_id} ORDER BY sort_order ASC");
        
        // Get updates
        $updates = $db->query("SELECT * FROM project_updates WHERE project_id = {$project_id} AND is_visible_to_client = 1 ORDER BY created_at DESC LIMIT 20");
        
        // Get files
        $files = $db->query("SELECT * FROM project_files WHERE project_id = {$project_id} ORDER BY created_at DESC");
        
        // Get payments for this project
        $payments = $db->query("SELECT * FROM client_payments WHERE project_id = {$project_id} AND client_id = {$client_id} ORDER BY created_at DESC");
    }
}

// Get active projects count
$active_count = $db->query("SELECT COUNT(*) as count FROM client_projects WHERE client_id = {$client_id} AND status IN ('planning','in_progress','review')")->fetch_assoc()['count'];
$completed_count = $db->query("SELECT COUNT(*) as count FROM client_projects WHERE client_id = {$client_id} AND status = 'completed'")->fetch_assoc()['count'];
$total_value = $db->query("SELECT SUM(project_value) as total FROM client_projects WHERE client_id = {$client_id}")->fetch_assoc()['total'] ?? 0;

$db->close();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Projects - SapCod Client Portal</title>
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
            width: 260px;
            min-width: 260px;
            background: var(--sidebar-bg);
            color: #fff;
            display: flex;
            flex-direction: column;
            position: fixed;
            top: 0;
            left: 0;
            bottom: 0;
            z-index: 100;
            transition: transform 0.3s;
        }
        
        .sidebar-header {
            padding: 25px 20px;
            text-align: center;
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
        
        .user-info {
            display: flex; align-items: center; gap: 10px; margin-bottom: 10px;
        }
        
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
            transition: all 0.2s;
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
        
        /* Project List */
        .project-list { display: flex; flex-direction: column; gap: 12px; }
        
        .project-card {
            background: #f8fafc; border-radius: 14px; padding: 20px;
            border: 1px solid var(--border); transition: all 0.2s;
            text-decoration: none; color: inherit; display: block;
        }
        
        .project-card:hover {
            background: #fff; border-color: var(--primary);
            box-shadow: 0 4px 20px rgba(0,0,0,0.04); transform: translateY(-2px);
        }
        
        .project-card.selected { border-color: var(--primary); background: #eff6ff; }
        
        .project-card-header {
            display: flex; justify-content: space-between; align-items: flex-start;
            margin-bottom: 12px; flex-wrap: wrap; gap: 10px;
        }
        
        .project-card-header h4 { font-size: 1rem; font-weight: 700; }
        .project-card-header .service-tag {
            padding: 4px 10px; background: rgba(0,102,255,0.06); color: var(--primary);
            border-radius: 6px; font-size: 0.72rem; font-weight: 600;
        }
        
        .project-meta {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 12px;
        }
        
        .meta-item .meta-label {
            font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.8px;
            color: var(--muted); font-weight: 600; margin-bottom: 2px;
        }
        
        .meta-item .meta-value {
            font-size: 0.82rem; font-weight: 600; color: var(--text);
        }
        
        .meta-item .meta-value.highlight { color: var(--primary); font-weight: 700; }
        
        .project-progress-row {
            display: flex; align-items: center; gap: 12px;
        }
        
        .progress-bar-wrap {
            flex: 1; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden;
        }
        
        .progress-fill {
            height: 100%; background: linear-gradient(90deg, var(--primary), var(--green));
            border-radius: 4px; transition: width 0.5s ease;
        }
        
        .progress-text { font-size: 0.8rem; font-weight: 700; color: var(--primary); white-space: nowrap; }
        
        .status-badge {
            padding: 4px 10px; border-radius: 6px; font-size: 0.68rem;
            font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
        }
        
        .status-planning { background: #dbeafe; color: #1d4ed8; }
        .status-in_progress { background: #fef3c7; color: #b45309; }
        .status-review { background: #e0e7ff; color: #4338ca; }
        .status-completed { background: #d1fae5; color: #065f46; }
        .status-on_hold { background: #fef2f2; color: #dc2626; }
        
        /* ===== PROJECT DETAIL VIEW ===== */
        .back-btn {
            display: inline-flex; align-items: center; gap: 6px;
            padding: 8px 14px; background: #fff; border: 1px solid var(--border);
            border-radius: 8px; text-decoration: none; color: var(--muted);
            font-size: 0.82rem; font-weight: 600; margin-bottom: 20px; transition: all 0.2s;
        }
        
        .back-btn:hover { border-color: var(--primary); color: var(--primary); }
        
        .detail-grid {
            display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;
        }
        
        /* Milestones */
        .milestone-list { display: flex; flex-direction: column; gap: 10px; }
        
        .milestone-item {
            display: flex; align-items: flex-start; gap: 14px; padding: 14px 16px;
            background: #f8fafc; border-radius: 12px; border: 1px solid var(--border);
            position: relative;
        }
        
        .milestone-icon {
            width: 40px; height: 40px; border-radius: 50%; display: flex;
            align-items: center; justify-content: center; font-size: 0.9rem; flex-shrink: 0;
        }
        
        .milestone-icon.completed { background: rgba(34,197,94,0.1); color: var(--green); }
        .milestone-icon.in_progress { background: rgba(0,102,255,0.1); color: var(--primary); }
        .milestone-icon.pending { background: rgba(100,116,139,0.1); color: var(--muted); }
        .milestone-icon.delayed { background: rgba(239,68,68,0.1); color: var(--red); }
        
        .milestone-info { flex: 1; }
        .milestone-info h5 { font-size: 0.88rem; font-weight: 600; margin-bottom: 3px; }
        .milestone-info p { font-size: 0.75rem; color: var(--muted); margin: 0 0 4px; }
        .milestone-info .milestone-date { font-size: 0.7rem; color: var(--muted); }
        
        .milestone-status {
            padding: 3px 8px; border-radius: 4px; font-size: 0.62rem;
            font-weight: 700; text-transform: uppercase; white-space: nowrap;
        }
        
        .ms-completed { background: #d1fae5; color: #065f46; }
        .ms-in_progress { background: #dbeafe; color: #1d4ed8; }
        .ms-pending { background: #f1f5f9; color: #64748b; }
        .ms-delayed { background: #fef2f2; color: #dc2626; }
        
        /* Updates */
        .update-list { display: flex; flex-direction: column; gap: 10px; }
        
        .update-item {
            padding: 14px 16px; background: #f8fafc; border-radius: 12px;
            border: 1px solid var(--border); border-left: 4px solid var(--primary);
        }
        
        .update-item.note { border-left-color: var(--primary); }
        .update-item.milestone { border-left-color: var(--green); }
        .update-item.meeting { border-left-color: var(--purple); }
        .update-item.file { border-left-color: var(--orange); }
        
        .update-header {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 6px; flex-wrap: wrap; gap: 6px;
        }
        
        .update-header strong { font-size: 0.88rem; }
        .update-header .update-date { font-size: 0.7rem; color: var(--muted); }
        .update-header .update-type {
            padding: 2px 8px; border-radius: 4px; font-size: 0.62rem;
            font-weight: 700; text-transform: uppercase;
            background: rgba(0,102,255,0.08); color: var(--primary);
        }
        
        .update-content { font-size: 0.82rem; color: var(--muted); line-height: 1.5; }
        
        /* Files */
        .file-list { display: flex; flex-direction: column; gap: 6px; }
        
        .file-item {
            display: flex; align-items: center; gap: 10px; padding: 10px 14px;
            background: #f8fafc; border-radius: 8px; text-decoration: none;
            color: var(--text); transition: all 0.2s; border: 1px solid transparent;
        }
        
        .file-item:hover { border-color: var(--primary); background: #eff6ff; }
        .file-item i { font-size: 1.2rem; color: var(--primary); }
        .file-item .file-name { font-size: 0.82rem; font-weight: 500; flex: 1; }
        .file-item .file-size { font-size: 0.7rem; color: var(--muted); }
        
        /* Payments Table */
        .table-wrap { overflow-x: auto; }
        
        table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
        table th {
            background: #f8fafc; padding: 12px 14px; text-align: left;
            font-size: 0.72rem; font-weight: 700; color: var(--muted);
            text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid var(--border);
        }
        table td { padding: 12px 14px; border-bottom: 1px solid #f8fafc; }
        table tr:hover { background: #f8fafc; }
        
        .badge {
            padding: 3px 8px; border-radius: 4px; font-size: 0.65rem; font-weight: 700;
        }
        .badge-completed { background: #d1fae5; color: #065f46; }
        .badge-pending { background: #fef3c7; color: #b45309; }
        .badge-failed { background: #fef2f2; color: #dc2626; }
        
        .no-data { text-align: center; padding: 30px; color: var(--muted); }
        .no-data i { font-size: 2.5rem; display: block; margin-bottom: 10px; color: #ccc; }
        
        /* Responsive */
        @media (max-width: 1024px) {
            .detail-grid { grid-template-columns: 1fr; }
            .project-meta { grid-template-columns: repeat(2, 1fr); }
        }
        
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 20px 15px; }
            .menu-toggle { display: block; }
            .stats-mini { grid-template-columns: 1fr 1fr; }
            .project-meta { grid-template-columns: 1fr; }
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
            <a href="projects.php" class="active"><i class="fas fa-briefcase"></i> My Projects</a>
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
                <div>
                    <h1>
                        <?php if ($selected_project): ?>
                            <a href="projects.php" class="back-btn"><i class="fas fa-arrow-left"></i> Back to Projects</a>
                            <?php echo htmlspecialchars($selected_project['project_name']); ?>
                        <?php else: ?>
                            My Projects
                        <?php endif; ?>
                    </h1>
                    <p class="breadcrumb">Client Portal / Projects</p>
                </div>
            </div>
        </div>
        
        <?php if (!$selected_project): ?>
        <!-- ===== PROJECTS LIST VIEW ===== -->
        
        <!-- Stats -->
        <div class="stats-mini">
            <div class="stat-mini">
                <div class="mini-val"><?php echo $active_count; ?></div>
                <div class="mini-lbl">Active Projects</div>
            </div>
            <div class="stat-mini">
                <div class="mini-val"><?php echo $completed_count; ?></div>
                <div class="mini-lbl">Completed</div>
            </div>
            <div class="stat-mini">
                <div class="mini-val">$<?php echo number_format($total_value, 0); ?></div>
                <div class="mini-lbl">Total Project Value</div>
            </div>
        </div>
        
        <!-- Projects -->
        <div class="section-card">
            <div class="section-header">
                <h3><i class="fas fa-briefcase"></i> All Projects</h3>
            </div>
            
            <?php if ($projects_query && $projects_query->num_rows > 0): ?>
            <div class="project-list">
                <?php while ($project = $projects_query->fetch_assoc()): ?>
                <a href="projects.php?id=<?php echo $project['id']; ?>" class="project-card">
                    <div class="project-card-header">
                        <h4><?php echo htmlspecialchars($project['project_name']); ?></h4>
                        <div style="display:flex;gap:8px;align-items:center;">
                            <span class="service-tag"><?php echo htmlspecialchars($project['service_type']); ?></span>
                            <span class="status-badge status-<?php echo $project['status']; ?>">
                                <?php echo ucfirst(str_replace('_', ' ', $project['status'])); ?>
                            </span>
                        </div>
                    </div>
                    
                    <div class="project-meta">
                        <div class="meta-item">
                            <div class="meta-label">Start Date</div>
                            <div class="meta-value"><?php echo $project['start_date'] ? date('M d, Y', strtotime($project['start_date'])) : 'N/A'; ?></div>
                        </div>
                        <div class="meta-item">
                            <div class="meta-label">Expected Completion</div>
                            <div class="meta-value"><?php echo $project['expected_end_date'] ? date('M d, Y', strtotime($project['expected_end_date'])) : 'N/A'; ?></div>
                        </div>
                        <div class="meta-item">
                            <div class="meta-label">Project Value</div>
                            <div class="meta-value highlight">$<?php echo number_format($project['project_value'], 2); ?> <?php echo $project['currency']; ?></div>
                        </div>
                        <div class="meta-item">
                            <div class="meta-label">Progress</div>
                            <div class="meta-value"><?php echo $project['progress_percentage']; ?>%</div>
                        </div>
                    </div>
                    
                    <div class="project-progress-row">
                        <div class="progress-bar-wrap">
                            <div class="progress-fill" style="width:<?php echo $project['progress_percentage']; ?>%"></div>
                        </div>
                        <span class="progress-text"><?php echo $project['progress_percentage']; ?>% Complete</span>
                    </div>
                </a>
                <?php endwhile; ?>
            </div>
            <?php else: ?>
            <div class="no-data">
                <i class="fas fa-briefcase"></i>
                <p>No projects found. Your projects will appear here once assigned.</p>
            </div>
            <?php endif; ?>
        </div>
        
        <?php else: ?>
        <!-- ===== PROJECT DETAIL VIEW ===== -->
        
        <!-- Project Overview -->
        <div class="section-card">
            <div class="section-header">
                <h3><i class="fas fa-info-circle"></i> Project Overview</h3>
                <span class="status-badge status-<?php echo $selected_project['status']; ?>">
                    <?php echo ucfirst(str_replace('_', ' ', $selected_project['status'])); ?>
                </span>
            </div>
            
            <div class="project-meta" style="margin-bottom:15px;">
                <div class="meta-item">
                    <div class="meta-label">Service Type</div>
                    <div class="meta-value"><?php echo htmlspecialchars($selected_project['service_type']); ?></div>
                </div>
                <div class="meta-item">
                    <div class="meta-label">Start Date</div>
                    <div class="meta-value"><?php echo $selected_project['start_date'] ? date('M d, Y', strtotime($selected_project['start_date'])) : 'N/A'; ?></div>
                </div>
                <div class="meta-item">
                    <div class="meta-label">Expected End Date</div>
                    <div class="meta-value"><?php echo $selected_project['expected_end_date'] ? date('M d, Y', strtotime($selected_project['expected_end_date'])) : 'N/A'; ?></div>
                </div>
                <div class="meta-item">
                    <div class="meta-label">Project Value</div>
                    <div class="meta-value highlight">$<?php echo number_format($selected_project['project_value'], 2); ?> <?php echo $selected_project['currency']; ?></div>
                </div>
            </div>
            
            <div class="project-progress-row" style="margin-bottom:12px;">
                <div class="progress-bar-wrap">
                    <div class="progress-fill" style="width:<?php echo $selected_project['progress_percentage']; ?>%"></div>
                </div>
                <span class="progress-text"><?php echo $selected_project['progress_percentage']; ?>% Complete</span>
            </div>
            
            <?php if ($selected_project['description']): ?>
            <div style="background:#f8fafc;padding:14px;border-radius:10px;font-size:0.85rem;color:var(--muted);line-height:1.6;">
                <strong>Description:</strong><br>
                <?php echo nl2br(htmlspecialchars($selected_project['description'])); ?>
            </div>
            <?php endif; ?>
        </div>
        
        <!-- Milestones & Updates -->
        <div class="detail-grid">
            
            <!-- Milestones -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-flag-checkered"></i> Milestones</h3>
                </div>
                
                <?php if ($milestones && $milestones->num_rows > 0): ?>
                <div class="milestone-list">
                    <?php while ($ms = $milestones->fetch_assoc()): ?>
                    <div class="milestone-item">
                        <div class="milestone-icon <?php echo $ms['status']; ?>">
                            <?php if ($ms['status'] === 'completed'): ?>
                                <i class="fas fa-check"></i>
                            <?php elseif ($ms['status'] === 'in_progress'): ?>
                                <i class="fas fa-spinner"></i>
                            <?php elseif ($ms['status'] === 'delayed'): ?>
                                <i class="fas fa-exclamation"></i>
                            <?php else: ?>
                                <i class="fas fa-circle"></i>
                            <?php endif; ?>
                        </div>
                        <div class="milestone-info">
                            <h5><?php echo htmlspecialchars($ms['milestone_name']); ?></h5>
                            <?php if ($ms['description']): ?>
                            <p><?php echo htmlspecialchars($ms['description']); ?></p>
                            <?php endif; ?>
                            <span class="milestone-date">
                                Due: <?php echo date('M d, Y', strtotime($ms['due_date'])); ?>
                                <?php if ($ms['completed_date']): ?>
                                    | Completed: <?php echo date('M d, Y', strtotime($ms['completed_date'])); ?>
                                <?php endif; ?>
                            </span>
                        </div>
                        <span class="milestone-status ms-<?php echo $ms['status']; ?>">
                            <?php echo ucfirst(str_replace('_', ' ', $ms['status'])); ?>
                            <?php if ($ms['status'] !== 'completed'): ?>
                                (<?php echo $ms['completion_percentage']; ?>%)
                            <?php endif; ?>
                        </span>
                    </div>
                    <?php endwhile; ?>
                </div>
                <?php else: ?>
                <div class="no-data"><i class="fas fa-flag"></i><p>No milestones yet.</p></div>
                <?php endif; ?>
            </div>
            
            <!-- Recent Updates -->
            <div class="section-card">
                <div class="section-header">
                    <h3><i class="fas fa-history"></i> Recent Updates</h3>
                </div>
                
                <?php if ($updates && $updates->num_rows > 0): ?>
                <div class="update-list">
                    <?php while ($update = $updates->fetch_assoc()): ?>
                    <div class="update-item <?php echo $update['update_type']; ?>">
                        <div class="update-header">
                            <strong><?php echo htmlspecialchars($update['title']); ?></strong>
                            <div style="display:flex;gap:8px;align-items:center;">
                                <span class="update-type"><?php echo ucfirst($update['update_type']); ?></span>
                                <span class="update-date"><?php echo date('M d, Y h:i A', strtotime($update['created_at'])); ?></span>
                            </div>
                        </div>
                        <?php if ($update['content']): ?>
                        <div class="update-content"><?php echo nl2br(htmlspecialchars($update['content'])); ?></div>
                        <?php endif; ?>
                        <div style="font-size:0.72rem;color:var(--muted);margin-top:4px;">
                            By: <?php echo htmlspecialchars($update['posted_by']); ?>
                        </div>
                    </div>
                    <?php endwhile; ?>
                </div>
                <?php else: ?>
                <div class="no-data"><i class="fas fa-history"></i><p>No updates yet.</p></div>
                <?php endif; ?>
            </div>
            
        </div>
        
        <!-- Files -->
        <div class="section-card">
            <div class="section-header">
                <h3><i class="fas fa-paperclip"></i> Project Files</h3>
            </div>
            
            <?php if ($files && $files->num_rows > 0): ?>
            <div class="file-list">
                <?php while ($file = $files->fetch_assoc()): ?>
                <a href="<?php echo htmlspecialchars($file['file_path']); ?>" class="file-item" download>
                    <i class="fas fa-file"></i>
                    <span class="file-name"><?php echo htmlspecialchars($file['file_name']); ?></span>
                    <span class="file-size"><?php echo number_format($file['file_size'] / 1024, 1); ?> KB</span>
                    <span style="font-size:0.7rem;color:var(--muted);"><?php echo date('M d, Y', strtotime($file['created_at'])); ?></span>
                    <i class="fas fa-download" style="color:var(--primary);"></i>
                </a>
                <?php endwhile; ?>
            </div>
            <?php else: ?>
            <div class="no-data"><i class="fas fa-file"></i><p>No files uploaded yet.</p></div>
            <?php endif; ?>
        </div>
        
        <!-- Payments for this project -->
        <div class="section-card">
            <div class="section-header">
                <h3><i class="fas fa-credit-card"></i> Payment History</h3>
            </div>
            
            <?php if ($payments && $payments->num_rows > 0): ?>
            <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Invoice ID</th>
                        <th>Amount</th>
                        <th>Type</th>
                        <th>Method</th>
                        <th>Status</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    <?php while ($pay = $payments->fetch_assoc()): ?>
                    <tr>
                        <td><strong><?php echo $pay['invoice_id']; ?></strong></td>
                        <td><strong>$<?php echo number_format($pay['amount'], 2); ?></strong></td>
                        <td><?php echo ucfirst($pay['payment_type']); ?></td>
                        <td><?php echo ucfirst(str_replace('_', ' ', $pay['payment_method'])); ?></td>
                        <td><span class="badge badge-<?php echo $pay['status']; ?>"><?php echo ucfirst($pay['status']); ?></span></td>
                        <td><?php echo $pay['payment_date'] ? date('M d, Y', strtotime($pay['payment_date'])) : 'Pending'; ?></td>
                    </tr>
                    <?php endwhile; ?>
                </tbody>
            </table>
            </div>
            <?php else: ?>
            <div class="no-data"><i class="fas fa-credit-card"></i><p>No payments recorded for this project.</p></div>
            <?php endif; ?>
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
        
        // Animate progress bars
        document.querySelectorAll('.progress-fill').forEach(function(bar) {
            var width = bar.style.width;
            bar.style.width = '0';
            setTimeout(function() {
                bar.style.width = width;
            }, 200);
        });
    </script>
</body>
</html>