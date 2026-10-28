<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Pagination
$page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$status_filter = $_GET['status'] ?? 'all';
$search = $_GET['search'] ?? '';
$client_filter = $_GET['client'] ?? '';
$items_per_page = 10;

// Build query
$where = [];
if ($status_filter !== 'all') {
    $where[] = "cp.status = '" . $conn->real_escape_string($status_filter) . "'";
}
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(cp.project_name LIKE '%{$search_term}%' OR cp.project_id LIKE '%{$search_term}%' OR c.full_name LIKE '%{$search_term}%' OR cp.service_type LIKE '%{$search_term}%')";
}
if (!empty($client_filter)) {
    $where[] = "cp.client_id = " . intval($client_filter);
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Get total
$total = $conn->query("SELECT COUNT(*) as count FROM client_projects cp JOIN clients c ON cp.client_id = c.id {$where_clause}")->fetch_assoc()['count'];
$total_pages = ceil($total / $items_per_page);
$offset = ($page - 1) * $items_per_page;

// Get projects
$projects = $conn->query("SELECT cp.*, c.full_name as client_name, c.client_id as client_code, c.email as client_email,
    au.full_name as manager_name,
    (SELECT COUNT(*) FROM project_milestones WHERE project_id = cp.id) as milestone_count,
    (SELECT COUNT(*) FROM project_milestones WHERE project_id = cp.id AND status = 'completed') as milestones_done
    FROM client_projects cp 
    JOIN clients c ON cp.client_id = c.id 
    LEFT JOIN admin_users au ON cp.manager_id = au.id
    {$where_clause} 
    ORDER BY FIELD(cp.status, 'in_progress', 'planning', 'review', 'on_hold', 'completed'), cp.created_at DESC 
    LIMIT {$offset}, {$items_per_page}");

// Status counts
$status_counts = [
    'all' => $conn->query("SELECT COUNT(*) as c FROM client_projects")->fetch_assoc()['c'],
    'planning' => $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status='planning'")->fetch_assoc()['c'],
    'in_progress' => $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status='in_progress'")->fetch_assoc()['c'],
    'review' => $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status='review'")->fetch_assoc()['c'],
    'completed' => $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status='completed'")->fetch_assoc()['c'],
    'on_hold' => $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status='on_hold'")->fetch_assoc()['c'],
];

$total_projects = $status_counts['all'];
$active_count = $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status IN ('planning','in_progress','review')")->fetch_assoc()['c'];
$total_value = $conn->query("SELECT SUM(project_value) as t FROM client_projects")->fetch_assoc()['t'] ?? 0;

// Get managers for assignment
$managers = $conn->query("SELECT id, full_name FROM admin_users WHERE is_active = 1 ORDER BY full_name");

// Get clients for dropdown
$clients_list = $conn->query("SELECT id, full_name, client_id FROM clients ORDER BY full_name");

// ===== HANDLE ADD PROJECT =====
if (isset($_POST['add_project'])) {
    $project_name = $conn->real_escape_string($_POST['project_name'] ?? '');
    $client_id = intval($_POST['client_id'] ?? 0);
    $service_type = $conn->real_escape_string($_POST['service_type'] ?? '');
    $description = $conn->real_escape_string($_POST['description'] ?? '');
    $project_value = floatval($_POST['project_value'] ?? 0);
    $currency = $conn->real_escape_string($_POST['currency'] ?? 'USD');
    $start_date = $conn->real_escape_string($_POST['start_date'] ?? '');
    $expected_end_date = $conn->real_escape_string($_POST['expected_end_date'] ?? '');
    $manager_id = intval($_POST['manager_id'] ?? 0);
    $status = $conn->real_escape_string($_POST['status'] ?? 'planning');
    $progress = intval($_POST['progress_percentage'] ?? 0);
    
    if (empty($project_name) || $client_id <= 0 || empty($service_type)) {
        $error_msg = 'Project name, client, and service type are required.';
    } else {
        // Generate project ID
        $result = $conn->query("SELECT MAX(id) as max_id FROM client_projects");
        $row = $result->fetch_assoc();
        $next_id = ($row['max_id'] ?? 0) + 1;
        $project_id = 'PRJ-' . str_pad($next_id, 3, '0', STR_PAD_LEFT);
        
        $mgr_val = $manager_id > 0 ? $manager_id : 'NULL';
        $start_val = !empty($start_date) ? "'{$start_date}'" : 'NULL';
        $end_val = !empty($expected_end_date) ? "'{$expected_end_date}'" : 'NULL';
        
        $sql = "INSERT INTO client_projects (project_id, client_id, project_name, service_type, description, start_date, expected_end_date, status, progress_percentage, project_value, currency, manager_id) 
                VALUES ('{$project_id}', {$client_id}, '{$project_name}', '{$service_type}', '{$description}', {$start_val}, {$end_val}, '{$status}', {$progress}, {$project_value}, '{$currency}', {$mgr_val})";
        
        if ($conn->query($sql)) {
            $new_project_db_id = $conn->insert_id;
            
            // Auto-create default milestones
            $default_milestones = [
                ['Requirements Gathering', 'Complete requirement analysis', 1],
                ['Design & Planning', 'Create wireframes and design mockups', 2],
                ['Development', 'Core development phase', 3],
                ['Testing & QA', 'Quality assurance and testing', 4],
                ['Deployment', 'Deploy to production', 5],
            ];
            
            foreach ($default_milestones as $ms) {
                $ms_name = $conn->real_escape_string($ms[0]);
                $ms_desc = $conn->real_escape_string($ms[1]);
                $ms_order = $ms[2];
                $conn->query("INSERT INTO project_milestones (project_id, milestone_name, description, sort_order) VALUES ({$new_project_db_id}, '{$ms_name}', '{$ms_desc}', {$ms_order})");
            }
            
            $success_msg = 'Project created successfully with default milestones!';
            header('Location: projects.php?msg=added');
            exit;
        } else {
            $error_msg = 'Failed to create project: ' . $conn->error;
        }
    }
}

// Handle manager assignment
if (isset($_POST['assign_manager']) && isset($_POST['project_id'])) {
    $project_id = intval($_POST['project_id']);
    $manager_id = intval($_POST['manager_id']) > 0 ? intval($_POST['manager_id']) : 'NULL';
    $conn->query("UPDATE client_projects SET manager_id = {$manager_id} WHERE id = {$project_id}");
    header('Location: projects.php?msg=assigned');
    exit;
}

// Handle progress update
if (isset($_POST['update_progress']) && isset($_POST['project_id'])) {
    $project_id = intval($_POST['project_id']);
    $progress = min(100, max(0, intval($_POST['progress_percentage'])));
    $status = $conn->real_escape_string($_POST['status']);
    $conn->query("UPDATE client_projects SET progress_percentage = {$progress}, status = '{$status}' WHERE id = {$project_id}");
    header('Location: projects.php?msg=updated');
    exit;
}

// Handle delete
if (isset($_GET['delete']) && isset($_GET['confirm'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM project_milestones WHERE project_id = {$id}");
    $conn->query("DELETE FROM project_updates WHERE project_id = {$id}");
    $conn->query("DELETE FROM project_files WHERE project_id = {$id}");
    $conn->query("DELETE FROM client_payments WHERE project_id = {$id}");
    $conn->query("DELETE FROM client_projects WHERE id = {$id}");
    header('Location: projects.php?msg=deleted');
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
    <title>Projects - SapCod Admin</title>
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
        
        /* Stats */
        .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
        .stat-card { background: var(--card); border-radius: 14px; padding: 18px 16px; border: 1px solid var(--border); transition: all 0.2s; position: relative; overflow: hidden; }
        .stat-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.05); }
        .stat-card::after { content: ''; position: absolute; top: -15px; right: -15px; width: 60px; height: 60px; border-radius: 50%; opacity: 0.04; }
        .stat-card.c1::after { background: var(--primary); } .stat-card.c2::after { background: var(--green); }
        .stat-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1rem; }
        .stat-icon.blue { background: rgba(0,102,255,0.08); color: var(--primary); } .stat-icon.green { background: rgba(34,197,94,0.08); color: var(--green); }
        .stat-value { font-size: 1.6rem; font-weight: 800; color: var(--text); line-height: 1; margin-bottom: 3px; }
        .stat-label { font-size: 0.74rem; color: var(--muted); font-weight: 500; }
        
        /* Alerts */
        .alert { padding: 14px 18px; border-radius: 10px; margin-bottom: 18px; display: flex; align-items: center; gap: 10px; font-size: 0.85rem; }
        .alert-success { background: #d1fae5; color: #065f46; border: 1px solid #bbf7d0; }
        .alert-error { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
        
        /* Add Project Form */
        .form-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border);
            padding: 24px; margin-bottom: 24px;
        }
        .form-card h3 { font-size: 1.05rem; font-weight: 700; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 0.78rem; font-weight: 600; color: var(--text); margin-bottom: 4px; }
        .form-group input, .form-group select, .form-group textarea {
            width: 100%; padding: 10px 14px; border: 1px solid var(--border);
            border-radius: 8px; font-size: 0.85rem; font-family: inherit; outline: none;
            background: #fff; transition: all 0.2s;
        }
        .form-group textarea { resize: vertical; min-height: 60px; }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(0,102,255,0.06); }
        .btn-primary { padding: 11px 28px; background: var(--primary); color: #fff; border: none; border-radius: 8px; font-size: 0.85rem; font-weight: 700; cursor: pointer; font-family: inherit; display: inline-flex; align-items: center; gap: 6px; }
        .btn-primary:hover { background: #0052cc; }
        
        /* Status Tabs */
        .status-tabs { display: flex; gap: 6px; margin-bottom: 18px; flex-wrap: wrap; }
        .status-tab { padding: 9px 16px; border-radius: 8px; text-decoration: none; font-size: 0.8rem; font-weight: 600; transition: all 0.2s; background: #fff; border: 1px solid var(--border); color: var(--muted); }
        .status-tab:hover { border-color: var(--primary); color: var(--primary); } .status-tab.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        .status-tab .count { background: rgba(0,0,0,0.06); padding: 2px 8px; border-radius: 10px; font-size: 0.68rem; } .status-tab.active .count { background: rgba(255,255,255,0.2); }
        
        /* Project Cards */
        .project-list { display: flex; flex-direction: column; gap: 14px; }
        .project-card { background: var(--card); border-radius: 16px; border: 1px solid var(--border); padding: 22px 24px; transition: all 0.3s; }
        .project-card:hover { transform: translateY(-3px); box-shadow: 0 10px 30px rgba(0,0,0,0.06); border-color: rgba(0,102,255,0.15); }
        .project-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; flex-wrap: wrap; gap: 10px; }
        .project-title h3 { font-size: 1.05rem; font-weight: 700; margin-bottom: 2px; }
        .project-title .p-id { font-size: 0.7rem; color: var(--primary); font-weight: 600; }
        .project-title .p-client { font-size: 0.78rem; color: var(--muted); margin-top: 2px; }
        
        .badge { padding: 5px 12px; border-radius: 6px; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap; }
        .badge-planning { background: #dbeafe; color: #1d4ed8; } .badge-in_progress { background: #fef3c7; color: #b45309; }
        .badge-review { background: #e0e7ff; color: #4338ca; } .badge-completed { background: #d1fae5; color: #065f46; }
        .badge-on_hold { background: #fef2f2; color: #dc2626; }
        
        .project-body { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
        .p-detail { padding: 10px 12px; background: #f8fafc; border-radius: 8px; }
        .p-detail .pd-label { font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.8px; color: var(--muted); font-weight: 600; margin-bottom: 2px; }
        .p-detail .pd-value { font-size: 0.82rem; font-weight: 600; color: var(--text); }
        .p-detail .pd-value.highlight { color: var(--primary); font-weight: 700; }
        
        .project-progress { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
        .progress-bar { flex: 1; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
        .progress-fill { height: 100%; background: linear-gradient(90deg, var(--primary), var(--green)); border-radius: 4px; }
        .progress-text { font-size: 0.78rem; font-weight: 700; color: var(--primary); white-space: nowrap; }
        
        .project-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .btn-xs { padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border); background: #fff; cursor: pointer; font-size: 0.7rem; font-weight: 600; transition: all 0.2s; text-decoration: none; color: var(--muted); font-family: inherit; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; }
        .btn-xs:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-xs.danger:hover { background: var(--red); border-color: var(--red); }
        
        /* Modal */
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 200; display: none; align-items: center; justify-content: center; }
        .modal-overlay.active { display: flex; }
        .modal { background: #fff; border-radius: 16px; padding: 28px; max-width: 500px; width: 90%; max-height: 85vh; overflow-y: auto; position: relative; }
        .modal-close { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 50%; background: #f1f5f9; border: none; cursor: pointer; font-size: 1rem; color: var(--muted); display: flex; align-items: center; justify-content: center; }
        .modal-close:hover { background: var(--red); color: #fff; }
        .modal h3 { margin-bottom: 16px; }
        .modal .form-group { margin-bottom: 12px; }
        .modal .form-group label { display: block; font-size: 0.8rem; font-weight: 600; color: var(--text); margin-bottom: 4px; }
        .modal .form-group input, .modal .form-group select { width: 100%; padding: 10px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.85rem; font-family: inherit; outline: none; }
        .btn-submit { width: 100%; padding: 12px; background: var(--primary); color: #fff; border: none; border-radius: 8px; font-size: 0.9rem; font-weight: 700; cursor: pointer; font-family: inherit; }
        
        .pagination { display: flex; justify-content: center; gap: 6px; margin-top: 22px; }
        .pagination a { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 0.82rem; font-weight: 600; border: 1px solid var(--border); color: var(--muted); background: #fff; transition: all 0.2s; }
        .pagination a:hover, .pagination a.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        .no-data { text-align: center; padding: 50px; background: #fff; border-radius: 14px; border: 1px solid var(--border); color: var(--muted); }
        .no-data i { font-size: 3rem; display: block; margin-bottom: 12px; color: #ccc; }
        
        @media (max-width: 1024px) { .form-row { grid-template-columns: 1fr 1fr; } .project-body { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); } .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; } .menu-toggle { display: block; }
            .stats-row { grid-template-columns: repeat(2, 1fr); } .form-row { grid-template-columns: 1fr; } .project-body { grid-template-columns: 1fr; }
        }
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
            <a href="projects.php" class="active"><i class="fas fa-briefcase"></i> Projects<?php if ($active_count > 0): ?><span class="badge"><?php echo $active_count; ?></span><?php endif; ?></a>
            <a href="payments.php"><i class="fas fa-credit-card"></i> Payments</a>
            <a href="testimonials.php"><i class="fas fa-star"></i> Testimonials</a>
            <a href="settings.php"><i class="fas fa-cog"></i> Settings</a>
        </nav>
        <div class="sidebar-footer"><div class="user-info"><div class="user-avatar"><?php echo strtoupper(substr($admin['full_name'], 0, 1)); ?></div><div><div class="user-name"><?php echo htmlspecialchars($admin['full_name']); ?></div><span class="user-role"><?php echo ucfirst($admin['role']); ?></span></div></div><a href="logout.php" class="btn-logout"><i class="fas fa-sign-out-alt"></i> Logout</a></div>
    </aside>
    
    <div class="main-content">
        <div class="topbar">
            <div style="display:flex;align-items:center;gap:10px;"><button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button><div><h1>Project Management</h1><p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Projects</p></div></div>
            <button class="btn-sm primary" onclick="document.getElementById('addProjectForm').scrollIntoView({behavior:'smooth'});"><i class="fas fa-plus"></i> Add Project</button>
        </div>
        
        <?php if (isset($success_msg)): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> <?php echo $success_msg; ?></div><?php endif; ?>
        <?php if (isset($error_msg)): ?><div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?php echo $error_msg; ?></div><?php endif; ?>
        <?php if (isset($_GET['msg'])): ?>
            <?php if ($_GET['msg'] === 'added'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Project added successfully with 5 default milestones!</div>
            <?php elseif ($_GET['msg'] === 'updated'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Project updated!</div>
            <?php elseif ($_GET['msg'] === 'assigned'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Manager assigned!</div>
            <?php elseif ($_GET['msg'] === 'deleted'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Project deleted!</div><?php endif; ?>
        <?php endif; ?>
        
        <!-- Stats -->
        <div class="stats-row">
            <div class="stat-card c1"><div class="stat-icon blue"><i class="fas fa-briefcase"></i></div><div class="stat-value"><?php echo $total_projects; ?></div><div class="stat-label">Total Projects</div></div>
            <div class="stat-card c2"><div class="stat-icon green"><i class="fas fa-spinner"></i></div><div class="stat-value"><?php echo $active_count; ?></div><div class="stat-label">Active</div></div>
            <div class="stat-card"><div class="stat-icon" style="background:rgba(34,197,94,0.08);color:#22c55e;"><i class="fas fa-check-circle"></i></div><div class="stat-value"><?php echo $status_counts['completed']; ?></div><div class="stat-label">Completed</div></div>
            <div class="stat-card"><div class="stat-icon" style="background:rgba(245,158,11,0.08);color:#f59e0b;"><i class="fas fa-dollar-sign"></i></div><div class="stat-value">$<?php echo number_format($total_value, 0); ?></div><div class="stat-label">Total Value</div></div>
        </div>
        
        <!-- Add Project Form -->
        <div class="form-card" id="addProjectForm">
            <h3><i class="fas fa-plus-circle"></i> Add New Project</h3>
            <form method="POST">
                <div class="form-row">
                    <div class="form-group"><label>Project Name *</label><input type="text" name="project_name" placeholder="e.g., E-Commerce Platform" required></div>
                    <div class="form-group"><label>Client *</label><select name="client_id" required><option value="">Select Client</option><?php if ($clients_list) { mysqli_data_seek($clients_list, 0); while ($cl = $clients_list->fetch_assoc()): ?><option value="<?php echo $cl['id']; ?>"><?php echo htmlspecialchars($cl['full_name']); ?> (<?php echo $cl['client_id']; ?>)</option><?php endwhile; } ?></select></div>
                    <div class="form-group"><label>Service Type *</label><select name="service_type" required><option value="">Select Service</option><option value="Web Development">Web Development</option><option value="Program Development">Program Development</option><option value="Auto Trading Strategy">Auto Trading Strategy</option><option value="Branding Solutions">Branding Solutions</option><option value="AI Integration">AI Integration</option><option value="SEO & Digital Marketing">SEO & Digital Marketing</option><option value="Other">Other</option></select></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Project Value ($)</label><input type="number" name="project_value" step="0.01" min="0" placeholder="0.00"></div>
                    <div class="form-group"><label>Currency</label><select name="currency"><option value="USD">USD - US Dollar</option><option value="EUR">EUR - Euro</option><option value="GBP">GBP - British Pound</option><option value="INR">INR - Indian Rupee</option></select></div>
                    <div class="form-group"><label>Assign Manager</label><select name="manager_id"><option value="0">Select Manager</option><?php if ($managers) { mysqli_data_seek($managers, 0); while ($mgr = $managers->fetch_assoc()): ?><option value="<?php echo $mgr['id']; ?>"><?php echo htmlspecialchars($mgr['full_name']); ?></option><?php endwhile; } ?></select></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Start Date</label><input type="date" name="start_date"></div>
                    <div class="form-group"><label>Expected End Date</label><input type="date" name="expected_end_date"></div>
                    <div class="form-group"><label>Status</label><select name="status"><option value="planning">Planning</option><option value="in_progress">In Progress</option><option value="review">Review</option></select></div>
                </div>
                <div class="form-group"><label>Description</label><textarea name="description" rows="2" placeholder="Brief project description..."></textarea></div>
                <button type="submit" name="add_project" class="btn-primary"><i class="fas fa-plus"></i> Create Project (with default milestones)</button>
            </form>
        </div>
        
        <!-- Status Tabs -->
        <div class="status-tabs">
            <?php foreach ($status_counts as $key => $count): ?>
            <a href="?status=<?php echo $key; ?>" class="status-tab <?php echo $status_filter === $key ? 'active' : ''; ?>"><?php echo ucfirst(str_replace('_', ' ', $key)); ?> <span class="count"><?php echo $count; ?></span></a>
            <?php endforeach; ?>
        </div>
        
        <!-- Search -->
        <form method="GET" style="display:flex;gap:10px;margin-bottom:18px;flex-wrap:wrap;">
            <input type="hidden" name="status" value="<?php echo $status_filter; ?>">
            <input type="text" name="search" placeholder="Search projects..." value="<?php echo htmlspecialchars($search); ?>" style="flex:1;min-width:200px;padding:10px 14px;border:1px solid var(--border);border-radius:8px;font-size:0.85rem;font-family:inherit;outline:none;">
            <select name="client" onchange="this.form.submit()" style="padding:10px;border:1px solid var(--border);border-radius:8px;font-size:0.85rem;"><option value="">All Clients</option><?php if ($clients_list) { mysqli_data_seek($clients_list, 0); while ($cl = $clients_list->fetch_assoc()): ?><option value="<?php echo $cl['id']; ?>" <?php echo $client_filter == $cl['id'] ? 'selected' : ''; ?>><?php echo htmlspecialchars($cl['full_name']); ?></option><?php endwhile; } ?></select>
            <button type="submit" class="btn-sm primary">Search</button>
            <?php if (!empty($search) || !empty($client_filter)): ?><a href="projects.php?status=<?php echo $status_filter; ?>" class="btn-sm">Clear</a><?php endif; ?>
        </form>
        
        <!-- Projects List -->
        <?php if ($projects && $projects->num_rows > 0): ?>
        <div class="project-list">
            <?php while ($proj = $projects->fetch_assoc()): ?>
            <div class="project-card">
                <div class="project-header">
                    <div class="project-title">
                        <h3><?php echo htmlspecialchars($proj['project_name']); ?></h3>
                        <span class="p-id"><?php echo $proj['project_id']; ?></span>
                        <div class="p-client">👤 <?php echo htmlspecialchars($proj['client_name']); ?> (<?php echo $proj['client_code']; ?>)</div>
                    </div>
                    <span class="badge badge-<?php echo $proj['status']; ?>"><?php echo ucfirst(str_replace('_', ' ', $proj['status'])); ?></span>
                </div>
                <div class="project-body">
                    <div class="p-detail"><div class="pd-label">Service</div><div class="pd-value"><?php echo htmlspecialchars($proj['service_type']); ?></div></div>
                    <div class="p-detail"><div class="pd-label">Value</div><div class="pd-value highlight">$<?php echo number_format($proj['project_value'], 2); ?></div></div>
                    <div class="p-detail"><div class="pd-label">Milestones</div><div class="pd-value"><?php echo $proj['milestones_done']; ?>/<?php echo $proj['milestone_count']; ?> done</div></div>
                    <div class="p-detail"><div class="pd-label">Manager</div><div class="pd-value"><?php echo htmlspecialchars($proj['manager_name'] ?? 'Unassigned'); ?></div></div>
                </div>
                <div class="project-progress"><div class="progress-bar"><div class="progress-fill" style="width:<?php echo $proj['progress_percentage']; ?>%"></div></div><span class="progress-text"><?php echo $proj['progress_percentage']; ?>%</span></div>
                <div class="project-actions">
                    <button class="btn-xs" onclick="openEditModal(<?php echo $proj['id']; ?>, <?php echo $proj['progress_percentage']; ?>, '<?php echo $proj['status']; ?>')"><i class="fas fa-edit"></i> Update</button>
                    <form method="POST" style="display:flex;gap:6px;align-items:center;"><input type="hidden" name="project_id" value="<?php echo $proj['id']; ?>"><select name="manager_id" class="btn-xs" onchange="this.form.submit()" style="min-width:140px;"><option value="0">Assign Manager</option><?php if ($managers) { mysqli_data_seek($managers, 0); while ($mgr = $managers->fetch_assoc()): ?><option value="<?php echo $mgr['id']; ?>" <?php echo $proj['manager_id'] == $mgr['id'] ? 'selected' : ''; ?>><?php echo htmlspecialchars($mgr['full_name']); ?></option><?php endwhile; } ?></select><input type="hidden" name="assign_manager" value="1"></form>
                    <a href="?delete=<?php echo $proj['id']; ?>&confirm=yes" class="btn-xs danger" onclick="return confirm('Delete this project and all related data?')"><i class="fas fa-trash"></i></a>
                </div>
            </div>
            <?php endwhile; ?>
        </div>
        <?php if ($total_pages > 1): ?><div class="pagination"><?php if ($page > 1): ?><a href="?page=<?php echo $page-1; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>&client=<?php echo $client_filter; ?>"><i class="fas fa-chevron-left"></i></a><?php endif; ?><?php $start = max(1, $page - 2); $end = min($total_pages, $page + 2); if ($start > 1) { echo '<a href="?page=1">1</a>'; if ($start > 2) echo '<span>...</span>'; } for ($i = $start; $i <= $end; $i++): ?><a href="?page=<?php echo $i; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>&client=<?php echo $client_filter; ?>" class="<?php echo $i === $page ? 'active' : ''; ?>"><?php echo $i; ?></a><?php endfor; if ($end < $total_pages) { if ($end < $total_pages - 1) echo '<span>...</span>'; echo '<a href="?page='.$total_pages.'">'.$total_pages.'</a>'; } ?><?php if ($page < $total_pages): ?><a href="?page=<?php echo $page+1; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>&client=<?php echo $client_filter; ?>"><i class="fas fa-chevron-right"></i></a><?php endif; ?></div><?php endif; ?>
        <?php else: ?><div class="no-data"><i class="fas fa-briefcase"></i><h3>No Projects Found</h3><p>Add your first project using the form above.</p></div><?php endif; ?>
    </div>
    
    <!-- Edit Modal -->
    <div class="modal-overlay" id="editModal"><div class="modal"><button class="modal-close" onclick="closeEditModal()">&times;</button><h3>Update Project Progress</h3><form method="POST"><input type="hidden" name="project_id" id="editProjectId"><div class="form-group"><label>Progress (%)</label><input type="range" name="progress_percentage" id="editProgress" min="0" max="100" oninput="document.getElementById('progDisplay').textContent=this.value+'%'" style="width:100%;"><div style="text-align:center;font-size:1.2rem;font-weight:700;color:var(--primary);" id="progDisplay">0%</div></div><div class="form-group"><label>Status</label><select name="status" id="editStatus"><option value="planning">Planning</option><option value="in_progress">In Progress</option><option value="review">Review</option><option value="completed">Completed</option><option value="on_hold">On Hold</option></select></div><button type="submit" name="update_progress" class="btn-submit">Update Project</button></form></div></div>
    
    <script>
        document.getElementById('menuToggle').addEventListener('click', function() { document.getElementById('sidebar').classList.toggle('open'); });
        document.addEventListener('click', function(e) { var s = document.getElementById('sidebar'), t = document.getElementById('menuToggle'); if (!s.contains(e.target) && !t.contains(e.target)) s.classList.remove('open'); });
        
        function openEditModal(id, progress, status) { document.getElementById('editProjectId').value = id; document.getElementById('editProgress').value = progress; document.getElementById('progDisplay').textContent = progress + '%'; document.getElementById('editStatus').value = status; document.getElementById('editModal').classList.add('active'); }
        function closeEditModal() { document.getElementById('editModal').classList.remove('active'); }
        document.getElementById('editModal').addEventListener('click', function(e) { if (e.target === this) closeEditModal(); });
        
        document.querySelectorAll('.progress-fill').forEach(function(bar) { var w = bar.style.width; bar.style.width = '0'; setTimeout(function() { bar.style.width = w; }, 200); });
    </script>
</body>
</html>