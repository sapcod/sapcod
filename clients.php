<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();
$counts = getDashboardCounts();

// Pagination
$page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$search = $_GET['search'] ?? '';
$items_per_page = 10;

// Build query
$where = [];
if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    $where[] = "(full_name LIKE '%{$search_term}%' OR email LIKE '%{$search_term}%' OR company_name LIKE '%{$search_term}%' OR client_id LIKE '%{$search_term}%')";
}
$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

$total = $conn->query("SELECT COUNT(*) as count FROM clients {$where_clause}")->fetch_assoc()['count'];
$total_pages = ceil($total / $items_per_page);
$offset = ($page - 1) * $items_per_page;

$clients = $conn->query("SELECT c.*, 
    (SELECT COUNT(*) FROM client_projects WHERE client_id = c.id) as project_count,
    (SELECT SUM(amount) FROM client_payments WHERE client_id = c.id AND status = 'completed') as total_paid
    FROM clients c {$where_clause} ORDER BY c.created_at DESC LIMIT {$offset}, {$items_per_page}");

// Stats
$total_clients = $conn->query("SELECT COUNT(*) as c FROM clients")->fetch_assoc()['c'];
$verified_clients = $conn->query("SELECT COUNT(*) as c FROM clients WHERE is_verified = 1")->fetch_assoc()['c'];
$active_projects = $conn->query("SELECT COUNT(*) as c FROM client_projects WHERE status IN ('planning','in_progress','review')")->fetch_assoc()['c'];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Clients - SapCod Admin</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="admin-styles.css">
    <style>
        .stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 25px; }
        .stat-card { background: #fff; border-radius: 14px; padding: 20px; border: 1px solid #e2e8f0; text-align: center; }
        .stat-card .s-val { font-size: 1.6rem; font-weight: 800; color: #0066ff; }
        .stat-card .s-lbl { font-size: 0.78rem; color: #888; margin-top: 4px; }
        .client-card { background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; padding: 20px; margin-bottom: 12px; display: flex; align-items: center; gap: 16px; transition: all 0.2s; }
        .client-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.04); }
        .client-avatar { width: 48px; height: 48px; border-radius: 50%; background: linear-gradient(135deg, #0066ff, #8b5cf6); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 1rem; flex-shrink: 0; }
        .client-info { flex: 1; }
        .client-info h4 { font-size: 0.95rem; margin-bottom: 2px; }
        .client-info span { font-size: 0.78rem; color: #888; }
        .client-meta { text-align: right; flex-shrink: 0; }
        .client-meta .meta-val { font-size: 0.85rem; font-weight: 600; }
        .badge { padding: 3px 10px; border-radius: 6px; font-size: 0.65rem; font-weight: 700; }
        .badge-verified { background: #d1fae5; color: #065f46; }
        .badge-unverified { background: #fef3c7; color: #b45309; }
        @media (max-width: 768px) { .client-card { flex-direction: column; text-align: center; } .client-meta { text-align: center; } }
    </style>
</head>
<body>
    <div class="admin-wrapper">
        <?php include 'sidebar.php'; ?>
        <div class="admin-main">
            <div class="admin-topbar">
                <button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button>
                <div class="topbar-right">
                    <a href="logout.php" class="logout-btn"><i class="fas fa-sign-out-alt"></i> Logout</a>
                </div>
            </div>
            <div class="admin-content">
                <div class="page-header">
                    <h2 class="page-title"><i class="fas fa-users"></i> Client Management</h2>
                    <a href="clients.php" class="btn-refresh"><i class="fas fa-sync-alt"></i> Refresh</a>
                </div>
                
                <div class="stats-row">
                    <div class="stat-card"><div class="s-val"><?php echo $total_clients; ?></div><div class="s-lbl">Total Clients</div></div>
                    <div class="stat-card"><div class="s-val"><?php echo $verified_clients; ?></div><div class="s-lbl">Verified</div></div>
                    <div class="stat-card"><div class="s-val"><?php echo $active_projects; ?></div><div class="s-lbl">Active Projects</div></div>
                </div>
                
                <div class="filters-bar">
                    <form method="GET" style="display:flex;gap:10px;flex:1;">
                        <input type="text" name="search" placeholder="Search clients..." value="<?php echo htmlspecialchars($search); ?>" style="flex:1;padding:10px;border:1px solid #e2e8f0;border-radius:8px;">
                        <button type="submit" class="btn btn-primary btn-sm">Search</button>
                    </form>
                </div>
                
                <?php if ($clients && $clients->num_rows > 0): ?>
                    <?php while ($client = $clients->fetch_assoc()): 
                        $initials = strtoupper(substr($client['full_name'], 0, 1));
                    ?>
                    <div class="client-card">
                        <div class="client-avatar"><?php echo $initials; ?></div>
                        <div class="client-info">
                            <h4><?php echo htmlspecialchars($client['full_name']); ?> <small style="color:#888;">(<?php echo $client['client_id']; ?>)</small></h4>
                            <span><i class="fas fa-envelope"></i> <?php echo htmlspecialchars($client['email']); ?> | <i class="fas fa-phone"></i> <?php echo htmlspecialchars($client['phone']); ?></span>
                            <?php if ($client['company_name']): ?><br><span><i class="fas fa-building"></i> <?php echo htmlspecialchars($client['company_name']); ?></span><?php endif; ?>
                        </div>
                        <div class="client-meta">
                            <div class="meta-val"><?php echo $client['project_count']; ?> Projects</div>
                            <div style="font-size:0.78rem;color:#888;">$<?php echo number_format($client['total_paid'] ?? 0, 0); ?> Paid</div>
                            <span class="badge badge-<?php echo $client['is_verified'] ? 'verified' : 'unverified'; ?>"><?php echo $client['is_verified'] ? 'Verified' : 'Unverified'; ?></span>
                        </div>
                    </div>
                    <?php endwhile; ?>
                    
                    <?php if ($total_pages > 1): ?>
                    <div class="pagination">
                        <?php for($i = 1; $i <= $total_pages; $i++): ?>
                            <a href="?page=<?php echo $i; ?>&search=<?php echo urlencode($search); ?>" class="page-link <?php echo $i === $page ? 'active' : ''; ?>"><?php echo $i; ?></a>
                        <?php endfor; ?>
                    </div>
                    <?php endif; ?>
                <?php else: ?>
                    <div class="no-data"><i class="fas fa-users"></i><p>No clients found.</p></div>
                <?php endif; ?>
            </div>
        </div>
    </div>
    <script src="admin-scripts.js"></script>
</body>
</html>