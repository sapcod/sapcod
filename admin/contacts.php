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
if ($status_filter !== 'all') {
    $where[] = "status = '" . $conn->real_escape_string($status_filter) . "'";
}
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(name LIKE '%{$search_term}%' OR email LIKE '%{$search_term}%' OR subject LIKE '%{$search_term}%' OR message LIKE '%{$search_term}%')";
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Get total
$total = $conn->query("SELECT COUNT(*) as count FROM contact_inquiries {$where_clause}")->fetch_assoc()['count'];
$total_pages = ceil($total / $items_per_page);
$offset = ($page - 1) * $items_per_page;

// Get contacts
$contacts = $conn->query("SELECT * FROM contact_inquiries {$where_clause} ORDER BY 
    CASE status WHEN 'new' THEN 1 WHEN 'read' THEN 2 WHEN 'replied' THEN 3 END, 
    created_at DESC LIMIT {$offset}, {$items_per_page}");

// Status counts
$count_new = $conn->query("SELECT COUNT(*) as c FROM contact_inquiries WHERE status='new'")->fetch_assoc()['c'];
$count_read = $conn->query("SELECT COUNT(*) as c FROM contact_inquiries WHERE status='read'")->fetch_assoc()['c'];
$count_replied = $conn->query("SELECT COUNT(*) as c FROM contact_inquiries WHERE status='replied'")->fetch_assoc()['c'];
$count_today = $conn->query("SELECT COUNT(*) as c FROM contact_inquiries WHERE DATE(created_at) = CURDATE()")->fetch_assoc()['c'];

// Handle status update
if (isset($_POST['update_status']) && isset($_POST['contact_id'])) {
    $contact_id = intval($_POST['contact_id']);
    $new_status = $conn->real_escape_string($_POST['new_status']);
    $notes = $conn->real_escape_string($_POST['admin_notes'] ?? '');
    $conn->query("UPDATE contact_inquiries SET status = '{$new_status}', admin_notes = '{$notes}', replied_at = IF('{$new_status}'='replied', NOW(), replied_at) WHERE id = {$contact_id}");
    header('Location: contacts.php?msg=updated');
    exit;
}

// Handle delete
if (isset($_GET['delete']) && isset($_GET['confirm'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM contact_inquiries WHERE id = {$id}");
    header('Location: contacts.php?msg=deleted');
    exit;
}

// Handle bulk actions
if (isset($_POST['bulk_action']) && isset($_POST['selected'])) {
    $selected = array_map('intval', $_POST['selected']);
    $ids = implode(',', $selected);
    $action = $_POST['bulk_action'];
    
    if (in_array($action, ['new', 'read', 'replied'])) {
        $conn->query("UPDATE contact_inquiries SET status = '{$action}' WHERE id IN ({$ids})");
    } elseif ($action === 'delete') {
        $conn->query("DELETE FROM contact_inquiries WHERE id IN ({$ids})");
    }
    header('Location: contacts.php?msg=bulk_done');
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
    <title>Contact Inquiries - SapCod Admin</title>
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
        .btn-sm.danger { color: var(--red); }
        .btn-sm.danger:hover { background: var(--red); color: #fff; border-color: var(--red); }
        
        /* Stats */
        .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
        
        .stat-mini {
            background: var(--card); border-radius: 14px; padding: 16px;
            border: 1px solid var(--border); text-align: center;
            text-decoration: none; color: inherit; transition: all 0.2s; cursor: pointer;
        }
        .stat-mini:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.05); }
        .stat-mini.active { border-color: var(--primary); background: #f8faff; }
        .stat-mini .s-num { font-size: 1.4rem; font-weight: 800; color: var(--primary); display: block; }
        .stat-mini .s-lbl { font-size: 0.7rem; color: var(--muted); margin-top: 3px; font-weight: 500; }
        
        /* Search & Bulk */
        .action-bar {
            display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; align-items: center;
        }
        
        .search-box { flex: 1; min-width: 200px; position: relative; }
        .search-box input { width: 100%; padding: 10px 14px 10px 38px; border: 1px solid var(--border); border-radius: 10px; font-size: 0.85rem; font-family: inherit; background: #fff; outline: none; }
        .search-box input:focus { border-color: var(--primary); }
        .search-box i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.85rem; }
        
        .bulk-bar { display: none; align-items: center; gap: 10px; padding: 10px 16px; background: #eff6ff; border-radius: 10px; margin-bottom: 14px; }
        .bulk-bar.show { display: flex; }
        
        /* Contact Cards */
        .contact-list { display: flex; flex-direction: column; gap: 10px; }
        
        .contact-card {
            background: var(--card); border-radius: 14px; border: 1px solid var(--border);
            padding: 18px 20px; transition: all 0.2s;
            display: flex; align-items: flex-start; gap: 14px;
        }
        
        .contact-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.04); border-color: rgba(0,102,255,0.2); }
        .contact-card.unread { border-left: 4px solid var(--primary); background: #f8faff; }
        .contact-card.selected { background: #eff6ff; border-color: var(--primary); }
        
        .contact-checkbox { margin-top: 5px; width: 16px; height: 16px; accent-color: var(--primary); cursor: pointer; flex-shrink: 0; }
        
        .contact-avatar {
            width: 44px; height: 44px; border-radius: 50%; display: flex;
            align-items: center; justify-content: center; font-weight: 700;
            font-size: 0.9rem; color: #fff; flex-shrink: 0;
        }
        
        .av-blue { background: #0066ff; } .av-green { background: #339966; }
        .av-purple { background: #8b5cf6; } .av-orange { background: #f59e0b; }
        .av-teal { background: #14b8a6; } .av-red { background: #ef4444; }
        
        .contact-info { flex: 1; min-width: 0; }
        .contact-info .c-name { font-size: 0.92rem; font-weight: 600; color: var(--text); margin-bottom: 2px; display: flex; align-items: center; gap: 8px; }
        .contact-info .c-email { font-size: 0.78rem; color: var(--primary); margin-bottom: 2px; }
        .contact-info .c-subject { font-size: 0.82rem; font-weight: 500; color: var(--text); margin-bottom: 2px; }
        .contact-info .c-preview { font-size: 0.76rem; color: var(--muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        
        .contact-meta { text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
        .contact-meta .c-date { font-size: 0.72rem; color: var(--muted); white-space: nowrap; }
        
        .badge {
            padding: 4px 10px; border-radius: 6px; font-size: 0.65rem;
            font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;
        }
        .badge-new { background: #dbeafe; color: #1d4ed8; }
        .badge-read { background: #fef3c7; color: #b45309; }
        .badge-replied { background: #d1fae5; color: #065f46; }
        
        .contact-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        
        .btn-xs {
            padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border);
            background: #fff; cursor: pointer; font-size: 0.7rem; font-weight: 600;
            transition: all 0.2s; text-decoration: none; color: var(--muted);
            font-family: inherit; white-space: nowrap;
        }
        .btn-xs:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-xs.reply:hover { background: var(--green); border-color: var(--green); }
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
        .modal { background: #fff; border-radius: 16px; padding: 28px; max-width: 600px; width: 90%; max-height: 85vh; overflow-y: auto; position: relative; }
        .modal-close { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 50%; background: #f1f5f9; border: none; cursor: pointer; font-size: 1rem; color: var(--muted); display: flex; align-items: center; justify-content: center; }
        .modal-close:hover { background: var(--red); color: #fff; }
        .modal h3 { margin-bottom: 14px; font-size: 1.1rem; }
        .modal .info-row { display: flex; padding: 7px 0; border-bottom: 1px solid #f8fafc; font-size: 0.85rem; }
        .modal .info-label { font-weight: 600; width: 80px; flex-shrink: 0; color: var(--text); }
        .modal .info-value { color: var(--muted); }
        .modal .message-box { background: #f8fafc; padding: 14px; border-radius: 10px; margin-top: 10px; font-size: 0.85rem; line-height: 1.6; }
        .modal select, .modal textarea { width: 100%; padding: 10px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.85rem; font-family: inherit; margin-top: 4px; }
        .modal .btn-submit { padding: 10px 20px; background: var(--primary); color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-family: inherit; margin-top: 10px; }
        
        /* Responsive */
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; }
            .menu-toggle { display: block; }
            .stats-row { grid-template-columns: repeat(2, 1fr); }
            .contact-card { flex-direction: column; }
            .contact-meta { flex-direction: row; align-items: center; width: 100%; }
        }
        @media (max-width: 480px) {
            .stats-row { grid-template-columns: 1fr; }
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
            <a href="dashboard.php"><i class="fas fa-th-large"></i> Dashboard</a>
            <a href="contacts.php" class="active"><i class="fas fa-envelope"></i> Contact Inquiries
                <?php if ($counts['new_contacts'] > 0): ?><span class="badge"><?php echo $counts['new_contacts']; ?></span><?php endif; ?>
            </a>
            <a href="quotes.php"><i class="fas fa-file-invoice"></i> Quote Requests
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
                    <h1>Contact Inquiries</h1>
                    <p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Contacts</p>
                </div>
            </div>
            <div style="display:flex;gap:8px;">
                <a href="contacts.php" class="btn-sm"><i class="fas fa-sync-alt"></i> Refresh</a>
            </div>
        </div>
        
        <!-- Stats -->
        <div class="stats-row">
            <a href="?status=all" class="stat-mini <?php echo $status_filter === 'all' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $total; ?></span><span class="s-lbl">All Messages</span>
            </a>
            <a href="?status=new" class="stat-mini <?php echo $status_filter === 'new' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $count_new; ?></span><span class="s-lbl">New</span>
            </a>
            <a href="?status=read" class="stat-mini <?php echo $status_filter === 'read' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $count_read; ?></span><span class="s-lbl">Read</span>
            </a>
            <a href="?status=replied" class="stat-mini <?php echo $status_filter === 'replied' ? 'active' : ''; ?>">
                <span class="s-num"><?php echo $count_replied; ?></span><span class="s-lbl">Replied</span>
            </a>
        </div>
        
        <!-- Search & Bulk -->
        <form method="GET" id="filterForm">
            <input type="hidden" name="status" value="<?php echo $status_filter; ?>">
            <div class="action-bar">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" name="search" placeholder="Search by name, email, subject..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
                <button type="submit" class="btn-sm primary"><i class="fas fa-search"></i> Search</button>
                <?php if (!empty($search)): ?>
                <a href="contacts.php?status=<?php echo $status_filter; ?>" class="btn-sm">Clear</a>
                <?php endif; ?>
            </div>
        </form>
        
        <!-- Bulk Actions Bar -->
        <form method="POST" id="bulkForm">
            <div class="bulk-bar" id="bulkBar">
                <span id="bulkCount" style="font-size:0.82rem;font-weight:600;">0 selected</span>
                <select name="bulk_action" class="btn-sm">
                    <option value="">Bulk Action</option>
                    <option value="new">Mark as New</option>
                    <option value="read">Mark as Read</option>
                    <option value="replied">Mark as Replied</option>
                    <option value="delete">Delete Selected</option>
                </select>
                <button type="submit" class="btn-sm primary" onclick="return confirmBulk()">Apply</button>
            </div>
        
        <!-- Contacts List -->
        <?php if ($contacts && $contacts->num_rows > 0): ?>
        <div class="contact-list">
            <?php 
            $colors = ['av-blue', 'av-green', 'av-purple', 'av-orange', 'av-teal', 'av-red'];
            while ($contact = $contacts->fetch_assoc()): 
                $av = $colors[$contact['id'] % count($colors)];
            ?>
            <div class="contact-card <?php echo $contact['status'] === 'new' ? 'unread' : ''; ?>" id="card-<?php echo $contact['id']; ?>">
                <input type="checkbox" name="selected[]" value="<?php echo $contact['id']; ?>" class="contact-checkbox" onchange="updateBulk()">
                
                <div class="contact-avatar <?php echo $av; ?>"><?php echo strtoupper(substr($contact['name'], 0, 1)); ?></div>
                
                <div class="contact-info">
                    <div class="c-name">
                        <?php echo htmlspecialchars($contact['name']); ?>
                        <span class="badge badge-<?php echo $contact['status']; ?>"><?php echo $contact['status']; ?></span>
                    </div>
                    <div class="c-email"><i class="fas fa-envelope"></i> <?php echo htmlspecialchars($contact['email']); ?> <?php if ($contact['phone']): ?>| <i class="fas fa-phone"></i> <?php echo htmlspecialchars($contact['phone']); ?><?php endif; ?></div>
                    <div class="c-subject"><?php echo htmlspecialchars($contact['subject'] ?: 'No Subject'); ?></div>
                    <div class="c-preview"><?php echo htmlspecialchars($contact['message']); ?></div>
                </div>
                
                <div class="contact-meta">
                    <div class="c-date"><?php echo date('M d, Y', strtotime($contact['created_at'])); ?><br><?php echo date('h:i A', strtotime($contact['created_at'])); ?></div>
                    <div class="contact-actions">
                        <button type="button" class="btn-xs" onclick="viewContact(<?php echo $contact['id']; ?>)"><i class="fas fa-eye"></i> View</button>
                        <button type="button" class="btn-xs reply" onclick="quickReply(<?php echo $contact['id']; ?>, '<?php echo htmlspecialchars($contact['email']); ?>')"><i class="fas fa-reply"></i> Reply</button>
                        <a href="?delete=<?php echo $contact['id']; ?>&confirm=yes&status=<?php echo $status_filter; ?>&page=<?php echo $page; ?>&search=<?php echo urlencode($search); ?>" class="btn-xs delete" onclick="return confirm('Delete this message?')"><i class="fas fa-trash"></i></a>
                    </div>
                </div>
            </div>
            <?php endwhile; ?>
        </div>
        </form>
        
        <!-- Pagination -->
        <?php if ($total_pages > 1): ?>
        <div class="pagination">
            <?php if ($page > 1): ?>
                <a href="?page=<?php echo $page-1; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>"><i class="fas fa-chevron-left"></i></a>
            <?php endif; ?>
            
            <?php
            $start = max(1, $page - 2);
            $end = min($total_pages, $page + 2);
            if ($start > 1) { echo '<a href="?page=1&status='.$status_filter.'&search='.urlencode($search).'">1</a>'; if ($start > 2) echo '<span class="dots">...</span>'; }
            for ($i = $start; $i <= $end; $i++): ?>
                <a href="?page=<?php echo $i; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>" class="<?php echo $i === $page ? 'active' : ''; ?>"><?php echo $i; ?></a>
            <?php endfor;
            if ($end < $total_pages) { if ($end < $total_pages - 1) echo '<span class="dots">...</span>'; echo '<a href="?page='.$total_pages.'&status='.$status_filter.'&search='.urlencode($search).'">'.$total_pages.'</a>'; }
            ?>
            
            <?php if ($page < $total_pages): ?>
                <a href="?page=<?php echo $page+1; ?>&status=<?php echo $status_filter; ?>&search=<?php echo urlencode($search); ?>"><i class="fas fa-chevron-right"></i></a>
            <?php endif; ?>
        </div>
        <?php endif; ?>
        
        <?php else: ?>
        <div class="no-data">
            <i class="fas fa-inbox"></i>
            <h3>No Messages Found</h3>
            <p><?php echo $status_filter !== 'all' ? 'No messages with this status.' : 'No contact inquiries yet.'; ?></p>
        </div>
        <?php endif; ?>
        
    </div>
    
    <!-- View/Reply Modal -->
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
            var checked = document.querySelectorAll('.contact-checkbox:checked');
            var count = checked.length;
            var bar = document.getElementById('bulkBar');
            var countEl = document.getElementById('bulkCount');
            
            if (count > 0) {
                bar.classList.add('show');
                countEl.textContent = count + ' selected';
                checked.forEach(function(cb) { cb.closest('.contact-card').classList.add('selected'); });
            } else {
                bar.classList.remove('show');
            }
            document.querySelectorAll('.contact-checkbox:not(:checked)').forEach(function(cb) { cb.closest('.contact-card').classList.remove('selected'); });
        }
        
        function confirmBulk() {
            var action = document.querySelector('select[name="bulk_action"]').value;
            if (!action) { alert('Select an action.'); return false; }
            if (action === 'delete') return confirm('Delete selected messages?');
            return true;
        }
        
        // View contact
        function viewContact(id) {
            var modal = document.getElementById('viewModal');
            var content = document.getElementById('modalContent');
            modal.classList.add('active');
            content.innerHTML = '<p style="text-align:center;padding:30px;">Loading...</p>';
            
            fetch('ajax/get-contact.php?id=' + id)
                .then(function(res) { return res.text(); })
                .then(function(html) { content.innerHTML = html; })
                .catch(function() { content.innerHTML = '<p style="color:red;">Error loading.</p>'; });
        }
        
        function quickReply(id, email) {
            var modal = document.getElementById('viewModal');
            var content = document.getElementById('modalContent');
            modal.classList.add('active');
            content.innerHTML = '<p style="text-align:center;padding:30px;">Loading...</p>';
            
            fetch('ajax/get-contact.php?id=' + id)
                .then(function(res) { return res.text(); })
                .then(function(html) { content.innerHTML = html; });
        }
        
        function closeModal() {
            document.getElementById('viewModal').classList.remove('active');
        }
        
        document.getElementById('viewModal').addEventListener('click', function(e) {
            if (e.target === this) closeModal();
        });
        
        // Show success message
        var params = new URLSearchParams(window.location.search);
       