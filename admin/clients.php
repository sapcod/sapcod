<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Pagination
$page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$status_filter = $_GET['status'] ?? 'all';
$search = $_GET['search'] ?? '';
$items_per_page = 12;

// Build query
$where = [];
if ($status_filter === 'verified') {
    $where[] = "c.is_verified = 1";
} elseif ($status_filter === 'unverified') {
    $where[] = "c.is_verified = 0";
}
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(c.full_name LIKE '%{$search_term}%' OR c.email LIKE '%{$search_term}%' OR c.company_name LIKE '%{$search_term}%' OR c.client_id LIKE '%{$search_term}%' OR c.phone LIKE '%{$search_term}%')";
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Get total
$total = $conn->query("SELECT COUNT(*) as count FROM clients c {$where_clause}")->fetch_assoc()['count'];
$total_pages = ceil($total / $items_per_page);
$offset = ($page - 1) * $items_per_page;

// Get clients with stats
$clients = $conn->query("SELECT c.*, 
    (SELECT COUNT(*) FROM client_projects WHERE client_id = c.id) as project_count,
    (SELECT COUNT(*) FROM client_projects WHERE client_id = c.id AND status IN ('planning','in_progress','review')) as active_projects,
    (SELECT COUNT(*) FROM client_projects WHERE client_id = c.id AND status = 'completed') as completed_projects,
    (SELECT SUM(amount) FROM client_payments WHERE client_id = c.id AND status = 'completed') as total_paid,
    (SELECT SUM(amount) FROM client_payments WHERE client_id = c.id AND status = 'pending') as total_pending,
    (SELECT COUNT(*) FROM client_payments WHERE client_id = c.id) as invoice_count
    FROM clients c {$where_clause} 
    ORDER BY c.created_at DESC LIMIT {$offset}, {$items_per_page}");

// Stats
$total_clients = $conn->query("SELECT COUNT(*) as c FROM clients")->fetch_assoc()['c'];
$verified_clients = $conn->query("SELECT COUNT(*) as c FROM clients WHERE is_verified = 1")->fetch_assoc()['c'];
$unverified_clients = $conn->query("SELECT COUNT(*) as c FROM clients WHERE is_verified = 0")->fetch_assoc()['c'];
$new_this_month = $conn->query("SELECT COUNT(*) as c FROM clients WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())")->fetch_assoc()['c'];
$total_project_value = $conn->query("SELECT SUM(project_value) as t FROM client_projects")->fetch_assoc()['t'] ?? 0;
$total_revenue = $conn->query("SELECT SUM(amount) as t FROM client_payments WHERE status = 'completed'")->fetch_assoc()['t'] ?? 0;

// Handle add client
if (isset($_POST['add_client'])) {
    $full_name = $conn->real_escape_string($_POST['full_name'] ?? '');
    $email = $conn->real_escape_string($_POST['email'] ?? '');
    $phone = $conn->real_escape_string($_POST['phone'] ?? '');
    $company = $conn->real_escape_string($_POST['company_name'] ?? '');
    $password = $conn->real_escape_string($_POST['password'] ?? '');
    
    if (empty($full_name) || empty($email) || empty($phone) || empty($password)) {
        $error_msg = 'All required fields must be filled.';
    } else {
        $check = $conn->query("SELECT id FROM clients WHERE email = '{$email}'");
        if ($check->num_rows > 0) {
            $error_msg = 'A client with this email already exists.';
        } else {
            $result = $conn->query("SELECT MAX(id) as max_id FROM clients");
            $row = $result->fetch_assoc();
            $next_id = ($row['max_id'] ?? 0) + 1;
            $client_id = 'CLT-' . str_pad($next_id, 3, '0', STR_PAD_LEFT);
            
            $conn->query("INSERT INTO clients (client_id, full_name, email, phone, company_name, password, is_verified) VALUES ('{$client_id}', '{$full_name}', '{$email}', '{$phone}', '{$company}', '{$password}', 1)");
            $success_msg = 'Client added successfully!';
            header('Location: clients.php?msg=added');
            exit;
        }
    }
}

// Handle delete
if (isset($_GET['delete']) && isset($_GET['confirm'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM clients WHERE id = {$id}");
    header('Location: clients.php?msg=deleted');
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
    <title>Clients - SapCod Admin</title>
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
        
        /* Stats */
        .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
        
        .stat-card {
            background: var(--card); border-radius: 14px; padding: 18px 16px;
            border: 1px solid var(--border); transition: all 0.2s;
            position: relative; overflow: hidden;
        }
        .stat-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.05); }
        .stat-card::after { content: ''; position: absolute; top: -15px; right: -15px; width: 60px; height: 60px; border-radius: 50%; opacity: 0.04; }
        .stat-card.c1::after { background: var(--primary); } .stat-card.c2::after { background: var(--green); }
        .stat-card.c3::after { background: var(--purple); } .stat-card.c4::after { background: var(--orange); }
        
        .stat-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
        .stat-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1rem; }
        .stat-icon.blue { background: rgba(0,102,255,0.08); color: var(--primary); }
        .stat-icon.green { background: rgba(34,197,94,0.08); color: var(--green); }
        .stat-icon.purple { background: rgba(139,92,246,0.08); color: var(--purple); }
        .stat-icon.orange { background: rgba(245,158,11,0.08); color: var(--orange); }
        .stat-value { font-size: 1.6rem; font-weight: 800; color: var(--text); line-height: 1; margin-bottom: 3px; }
        .stat-label { font-size: 0.74rem; color: var(--muted); font-weight: 500; }
        
        /* Action Bar */
        .action-bar { display: flex; gap: 10px; margin-bottom: 18px; flex-wrap: wrap; align-items: center; }
        .search-box { flex: 1; min-width: 200px; position: relative; }
        .search-box input { width: 100%; padding: 10px 14px 10px 38px; border: 1px solid var(--border); border-radius: 10px; font-size: 0.85rem; font-family: inherit; background: #fff; outline: none; }
        .search-box input:focus { border-color: var(--primary); }
        .search-box i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.85rem; }
        
        .status-tabs { display: flex; gap: 6px; }
        .status-tab {
            padding: 9px 16px; border-radius: 8px; text-decoration: none;
            font-size: 0.8rem; font-weight: 600; transition: all 0.2s;
            background: #fff; border: 1px solid var(--border); color: var(--muted);
        }
        .status-tab:hover { border-color: var(--primary); color: var(--primary); }
        .status-tab.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        
        /* Client Cards */
        .client-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
        
        .client-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border);
            padding: 22px 20px; transition: all 0.3s;
        }
        .client-card:hover { transform: translateY(-3px); box-shadow: 0 10px 30px rgba(0,0,0,0.06); border-color: rgba(0,102,255,0.15); }
        
        .client-header { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
        
        .client-avatar {
            width: 52px; height: 52px; border-radius: 50%;
            background: linear-gradient(135deg, var(--primary), var(--purple));
            display: flex; align-items: center; justify-content: center;
            font-size: 1.1rem; font-weight: 700; color: #fff; flex-shrink: 0;
        }
        
        .client-info { flex: 1; min-width: 0; }
        .client-info .c-name { font-size: 0.95rem; font-weight: 700; color: var(--text); margin-bottom: 2px; }
        .client-info .c-id { font-size: 0.7rem; color: var(--primary); font-weight: 600; }
        .client-info .c-company { font-size: 0.76rem; color: var(--muted); margin-top: 2px; }
        .client-info .c-contact { font-size: 0.74rem; color: var(--muted); margin-top: 2px; }
        .client-info .c-contact a { color: var(--primary); text-decoration: none; }
        
        .client-status { flex-shrink: 0; }
        
        .badge {
            padding: 4px 10px; border-radius: 6px; font-size: 0.65rem;
            font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
        }
        .badge-verified { background: #d1fae5; color: #065f46; }
        .badge-unverified { background: #fef3c7; color: #b45309; }
        
        .client-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
        
        .cstat {
            text-align: center; padding: 10px 8px;
            background: #f8fafc; border-radius: 8px;
        }
        .cstat .cs-val { font-size: 1rem; font-weight: 700; color: var(--primary); display: block; }
        .cstat .cs-lbl { font-size: 0.62rem; color: var(--muted); margin-top: 2px; text-transform: uppercase; letter-spacing: 0.3px; }
        
        .client-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        
        .btn-xs {
            padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border);
            background: #fff; cursor: pointer; font-size: 0.7rem; font-weight: 600;
            transition: all 0.2s; text-decoration: none; color: var(--muted);
            font-family: inherit; white-space: nowrap;
            display: inline-flex; align-items: center; gap: 4px;
        }
        .btn-xs:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-xs.email:hover { background: var(--green); border-color: var(--green); }
        .btn-xs.delete:hover { background: var(--red); border-color: var(--red); }
        
        /* Add Client Modal */
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 200; display: none; align-items: center; justify-content: center; }
        .modal-overlay.active { display: flex; }
        .modal {
            background: #fff; border-radius: 16px; padding: 28px;
            max-width: 520px; width: 90%; max-height: 85vh; overflow-y: auto;
            position: relative;
        }
        .modal-close { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 50%; background: #f1f5f9; border: none; cursor: pointer; font-size: 1rem; color: var(--muted); display: flex; align-items: center; justify-content: center; }
        .modal-close:hover { background: var(--red); color: #fff; }
        .modal h3 { margin-bottom: 16px; font-size: 1.1rem; }
        .form-group { margin-bottom: 12px; }
        .form-group label { display: block; font-size: 0.8rem; font-weight: 600; color: var(--text); margin-bottom: 4px; }
        .form-group input { width: 100%; padding: 10px 14px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.85rem; font-family: inherit; outline: none; }
        .form-group input:focus { border-color: var(--primary); }
        .btn-submit { width: 100%; padding: 12px; background: var(--primary); color: #fff; border: none; border-radius: 8px; font-size: 0.9rem; font-weight: 700; cursor: pointer; font-family: inherit; }
        
        /* Pagination */
        .pagination { display: flex; justify-content: center; gap: 6px; margin-top: 22px; }
        .pagination a { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 0.82rem; font-weight: 600; border: 1px solid var(--border); color: var(--muted); background: #fff; transition: all 0.2s; }
        .pagination a:hover, .pagination a.active { background: var(--primary); color: #fff; border-color: var(--primary); }
        .pagination .dots { padding: 0 5px; color: var(--muted); display: flex; align-items: center; }
        
        .no-data { text-align: center; padding: 50px; background: #fff; border-radius: 14px; border: 1px solid var(--border); color: var(--muted); }
        .no-data i { font-size: 3rem; display: block; margin-bottom: 12px; color: #ccc; }
        
        @media (max-width: 1024px) { .client-grid { grid-template-columns: 1fr; } }
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); } .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; } .menu-toggle { display: block; }
            .stats-row { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 480px) { .stats-row { grid-template-columns: 1fr; } .status-tabs { width: 100%; } .status-tab { flex: 1; text-align: center; justify-content: center; } }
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
            <a href="newsletters.php"><i class="fas fa-newspaper"></i> Newsletter
                <span class="badge green"><?php echo $counts['subscribers']; ?></span>
            </a>
            <a href="clients.php" class="active"><i class="fas fa-users"></i> Clients
                <span class="badge green"><?php echo $total_clients; ?></span>
            </a>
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
    
    <!-- ===== MAIN ===== -->
    <div class="main-content">
        
        <div class="topbar">
            <div style="display:flex;align-items:center;gap:10px;">
                <button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button>
                <div>
                    <h1>Client Management</h1>
                    <p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Clients</p>
                </div>
            </div>
            <button class="btn-sm primary" onclick="openAddModal()"><i class="fas fa-plus"></i> Add Client</button>
        </div>
        
        <!-- Stats -->
        <div class="stats-row">
            <div class="stat-card c1">
                <div class="stat-header"><div class="stat-icon blue"><i class="fas fa-users"></i></div></div>
                <div class="stat-value"><?php echo $total_clients; ?></div>
                <div class="stat-label">Total Clients</div>
            </div>
            <div class="stat-card c2">
                <div class="stat-header"><div class="stat-icon green"><i class="fas fa-check-circle"></i></div></div>
                <div class="stat-value"><?php echo $verified_clients; ?></div>
                <div class="stat-label">Verified</div>
            </div>
            <div class="stat-card c3">
                <div class="stat-header"><div class="stat-icon purple"><i class="fas fa-dollar-sign"></i></div></div>
                <div class="stat-value">$<?php echo number_format($total_revenue, 0); ?></div>
                <div class="stat-label">Total Revenue</div>
            </div>
            <div class="stat-card c4">
                <div class="stat-header"><div class="stat-icon orange"><i class="fas fa-briefcase"></i></div></div>
                <div class="stat-value">$<?php echo number_format($total_project_value, 0); ?></div>
                <div class="stat-label">Project Value</div>
            </div>
        </div>
        
        <!-- Search & Filter -->
        <div class="action-bar">
            <form method="GET" style="display:flex;gap:10px;flex:1;flex-wrap:wrap;">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" name="search" placeholder="Search by name, email, company, client ID..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
                <button type="submit" class="btn-sm primary"><i class="fas fa-search"></i> Search</button>
                <?php if (!empty($search)): ?><a href="clients.php" class="btn-sm">Clear</a><?php endif; ?>
            </form>
        </div>
        
        <div class="status-tabs" style="margin-bottom:18px;">
            <a href="?status=all" class="status-tab <?php echo $status_filter === 'all' ? 'active' : ''; ?>">All</a>
            <a href="?status=verified" class="status-tab <?php echo $status_filter === 'verified' ? 'active' : ''; ?>">Verified</a>
            <a href="?status=unverified" class="status-tab <?php echo $status_filter === 'unverified' ? 'active' : ''; ?>">Unverified</a>
        </div>
        
        <!-- Client Grid -->
        <?php if ($clients && $clients->num_rows > 0): ?>
        <div class="client-grid">
            <?php while ($client = $clients->fetch_assoc()): 
                $name = $client['full_name'];
                $initials = strtoupper(substr($name, 0, 1));
                if (strpos($name, ' ') !== false) { $parts = explode(' ', $name); $initials = strtoupper(substr($parts[0], 0, 1) . substr(end($parts), 0, 1)); }
            ?>
            <div class="client-card">
                <div class="client-header">
                    <div class="client-avatar"><?php echo $initials; ?></div>
                    <div class="client-info">
                        <div class="c-name"><?php echo htmlspecialchars($client['full_name']); ?></div>
                        <div class="c-id"><?php echo $client['client_id']; ?></div>
                        <?php if ($client['company_name']): ?><div class="c-company">🏢 <?php echo htmlspecialchars($client['company_name']); ?></div><?php endif; ?>
                        <div class="c-contact">
                            <a href="mailto:<?php echo htmlspecialchars($client['email']); ?>">📧 <?php echo htmlspecialchars($client['email']); ?></a>
                            <?php if ($client['phone']): ?> | 📱 <?php echo htmlspecialchars($client['phone']); ?><?php endif; ?>
                        </div>
                    </div>
                    <div class="client-status">
                        <span class="badge badge-<?php echo $client['is_verified'] ? 'verified' : 'unverified'; ?>"><?php echo $client['is_verified'] ? 'Verified' : 'Unverified'; ?></span>
                    </div>
                </div>
                
                <div class="client-stats">
                    <div class="cstat"><span class="cs-val"><?php echo $client['project_count']; ?></span><span class="cs-lbl">Projects</span></div>
                    <div class="cstat"><span class="cs-val"><?php echo $client['active_projects']; ?></span><span class="cs-lbl">Active</span></div>
                    <div class="cstat"><span class="cs-val">$<?php echo number_format($client['total_paid'] ?? 0, 0); ?></span><span class="cs-lbl">Paid</span></div>
                </div>
                
                <div class="client-actions">
                    <a href="mailto:<?php echo htmlspecialchars($client['email']); ?>" class="btn-xs email"><i class="fas fa-envelope"></i> Email</a>
                    <a href="projects.php?client=<?php echo $client['id']; ?>" class="btn-xs"><i class="fas fa-briefcase"></i> Projects</a>
                    <a href="payments.php?client=<?php echo $client['id']; ?>" class="btn-xs"><i class="fas fa-credit-card"></i> Payments</a>
                    <a href="?delete=<?php echo $client['id']; ?>&confirm=yes" class="btn-xs delete" onclick="return confirm('Delete this client? All associated data will be removed.')"><i class="fas fa-trash"></i> Delete</a>
                </div>
            </div>
            <?php endwhile; ?>
        </div>
        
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
        <?php endif; ?>
        
        <?php else: ?>
        <div class="no-data"><i class="fas fa-users"></i><h3>No Clients Found</h3><p>Add your first client to get started.</p></div>
        <?php endif; ?>
        
    </div>
    
    <!-- Add Client Modal -->
    <div class="modal-overlay" id="addModal">
        <div class="modal">
            <button class="modal-close" onclick="closeAddModal()">&times;</button>
            <h3><i class="fas fa-user-plus"></i> Add New Client</h3>
            <form method="POST">
                <div class="form-group"><label>Full Name *</label><input type="text" name="full_name" required></div>
                <div class="form-group"><label>Email *</label><input type="email" name="email" required></div>
                <div class="form-group"><label>Phone *</label><input type="tel" name="phone" required></div>