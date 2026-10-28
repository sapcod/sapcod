<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Handle add/edit
if (isset($_POST['save_testimonial'])) {
    $id = intval($_POST['id'] ?? 0);
    $client_name = $conn->real_escape_string($_POST['client_name'] ?? '');
    $client_position = $conn->real_escape_string($_POST['client_position'] ?? '');
    $client_company = $conn->real_escape_string($_POST['client_company'] ?? '');
    $content = $conn->real_escape_string($_POST['content'] ?? '');
    $rating = intval($_POST['rating'] ?? 5);
    $service_used = $conn->real_escape_string($_POST['service_used'] ?? '');
    $is_featured = isset($_POST['is_featured']) ? 1 : 0;
    $is_published = isset($_POST['is_published']) ? 1 : 0;
    $sort_order = intval($_POST['sort_order'] ?? 0);
    
    if (empty($client_name) || empty($content)) {
        $error_msg = 'Client name and testimonial content are required.';
    } else {
        if ($id > 0) {
            $conn->query("UPDATE testimonials SET client_name='{$client_name}', client_position='{$client_position}', client_company='{$client_company}', content='{$content}', rating={$rating}, service_used='{$service_used}', is_featured={$is_featured}, is_published={$is_published}, sort_order={$sort_order} WHERE id={$id}");
            $success_msg = 'Testimonial updated successfully!';
        } else {
            $conn->query("INSERT INTO testimonials (client_name, client_position, client_company, content, rating, service_used, is_featured, is_published, sort_order) VALUES ('{$client_name}', '{$client_position}', '{$client_company}', '{$content}', {$rating}, '{$service_used}', {$is_featured}, {$is_published}, {$sort_order})");
            $success_msg = 'Testimonial added successfully!';
        }
        header('Location: testimonials.php?msg=saved');
        exit;
    }
}

// Handle delete
if (isset($_GET['delete']) && isset($_GET['confirm'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM testimonials WHERE id = {$id}");
    header('Location: testimonials.php?msg=deleted');
    exit;
}

// Handle toggle featured/published
if (isset($_GET['toggle']) && isset($_GET['id'])) {
    $id = intval($_GET['id']);
    $field = $_GET['toggle'] === 'featured' ? 'is_featured' : 'is_published';
    $conn->query("UPDATE testimonials SET {$field} = NOT {$field} WHERE id = {$id}");
    header('Location: testimonials.php?msg=toggled');
    exit;
}

// Get all testimonials
$testimonials = $conn->query("SELECT * FROM testimonials ORDER BY sort_order ASC, created_at DESC");

// Get edit testimonial if requested
$edit_testimonial = null;
if (isset($_GET['edit'])) {
    $edit_id = intval($_GET['edit']);
    $edit_testimonial = $conn->query("SELECT * FROM testimonials WHERE id = {$edit_id}")->fetch_assoc();
}

// Stats
$total_testimonials = $conn->query("SELECT COUNT(*) as c FROM testimonials")->fetch_assoc()['c'];
$published_count = $conn->query("SELECT COUNT(*) as c FROM testimonials WHERE is_published = 1")->fetch_assoc()['c'];
$featured_count = $conn->query("SELECT COUNT(*) as c FROM testimonials WHERE is_featured = 1")->fetch_assoc()['c'];
$avg_rating = $conn->query("SELECT AVG(rating) as avg FROM testimonials WHERE is_published = 1")->fetch_assoc()['avg'] ?? 0;

$counts = getDashboardCounts();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Testimonials - SapCod Admin</title>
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
        .stat-card { background: var(--card); border-radius: 14px; padding: 18px 16px; border: 1px solid var(--border); text-align: center; transition: all 0.2s; }
        .stat-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.05); }
        .stat-card .s-num { font-size: 1.4rem; font-weight: 800; color: var(--primary); display: block; }
        .stat-card .s-lbl { font-size: 0.72rem; color: var(--muted); margin-top: 3px; }
        .stat-card .s-stars { color: #f59e0b; font-size: 0.85rem; }
        
        /* Form Card */
        .form-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border);
            padding: 24px; margin-bottom: 24px;
        }
        .form-card h3 { font-size: 1.05rem; font-weight: 700; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 0.8rem; font-weight: 600; color: var(--text); margin-bottom: 4px; }
        .form-group input, .form-group select, .form-group textarea {
            width: 100%; padding: 10px 14px; border: 1px solid var(--border);
            border-radius: 8px; font-size: 0.85rem; font-family: inherit; outline: none;
            background: #fff; transition: all 0.2s;
        }
        .form-group textarea { resize: vertical; min-height: 80px; }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(0,102,255,0.06); }
        .form-actions { display: flex; gap: 10px; align-items: center; margin-top: 6px; }
        .btn-primary { padding: 11px 24px; background: var(--primary); color: #fff; border: none; border-radius: 8px; font-size: 0.85rem; font-weight: 700; cursor: pointer; font-family: inherit; }
        .btn-primary:hover { background: #0052cc; }
        .btn-outline { padding: 11px 24px; background: #fff; color: var(--text); border: 1px solid var(--border); border-radius: 8px; font-size: 0.85rem; font-weight: 600; cursor: pointer; text-decoration: none; font-family: inherit; display: inline-flex; align-items: center; gap: 6px; }
        .btn-outline:hover { border-color: var(--primary); color: var(--primary); }
        
        /* Testimonial Cards */
        .testimonial-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
        
        .testimonial-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border);
            padding: 22px 20px; transition: all 0.3s; position: relative;
        }
        .testimonial-card:hover { transform: translateY(-3px); box-shadow: 0 10px 30px rgba(0,0,0,0.06); border-color: rgba(0,102,255,0.15); }
        .testimonial-card.draft { opacity: 0.7; }
        .testimonial-card.featured { border-left: 4px solid var(--orange); }
        
        .t-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
        .t-avatar {
            width: 48px; height: 48px; border-radius: 50%;
            background: linear-gradient(135deg, var(--primary), var(--purple));
            display: flex; align-items: center; justify-content: center;
            font-size: 1rem; font-weight: 700; color: #fff; flex-shrink: 0;
        }
        .t-info { flex: 1; }
        .t-info h4 { font-size: 0.92rem; font-weight: 700; color: var(--text); }
        .t-info span { font-size: 0.75rem; color: var(--muted); display: block; }
        .t-stars { color: #f59e0b; font-size: 0.78rem; margin-top: 2px; }
        .t-content { font-size: 0.84rem; color: var(--muted); line-height: 1.6; font-style: italic; margin-bottom: 12px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        
        .t-badges { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
        .badge-sm { padding: 3px 8px; border-radius: 4px; font-size: 0.62rem; font-weight: 700; text-transform: uppercase; }
        .badge-featured { background: #fef3c7; color: #b45309; } .badge-published { background: #d1fae5; color: #065f46; }
        .badge-draft { background: #f1f5f9; color: #64748b; } .badge-service { background: #dbeafe; color: #1d4ed8; }
        
        .t-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        .btn-xs { padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: #fff; cursor: pointer; font-size: 0.68rem; font-weight: 600; transition: all 0.2s; text-decoration: none; color: var(--muted); font-family: inherit; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px; }
        .btn-xs:hover { background: var(--primary); color: #fff; border-color: var(--primary); }
        .btn-xs.warning:hover { background: var(--orange); border-color: var(--orange); }
        .btn-xs.danger:hover { background: var(--red); border-color: var(--red); }
        
        .alert { padding: 14px 18px; border-radius: 10px; margin-bottom: 18px; display: flex; align-items: center; gap: 10px; font-size: 0.85rem; }
        .alert-success { background: #d1fae5; color: #065f46; border: 1px solid #bbf7d0; }
        .alert-error { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
        
        @media (max-width: 1024px) { .testimonial-grid { grid-template-columns: 1fr; } }
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); } .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; } .menu-toggle { display: block; }
            .stats-row { grid-template-columns: repeat(2, 1fr); } .form-row { grid-template-columns: 1fr; }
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
            <a href="projects.php"><i class="fas fa-briefcase"></i> Projects</a>
            <a href="payments.php"><i class="fas fa-credit-card"></i> Payments</a>
            <a href="testimonials.php" class="active"><i class="fas fa-star"></i> Testimonials</a>
            <a href="settings.php"><i class="fas fa-cog"></i> Settings</a>
        </nav>
        <div class="sidebar-footer"><div class="user-info"><div class="user-avatar"><?php echo strtoupper(substr($admin['full_name'], 0, 1)); ?></div><div><div class="user-name"><?php echo htmlspecialchars($admin['full_name']); ?></div><span class="user-role"><?php echo ucfirst($admin['role']); ?></span></div></div><a href="logout.php" class="btn-logout"><i class="fas fa-sign-out-alt"></i> Logout</a></div>
    </aside>
    
    <div class="main-content">
        <div class="topbar">
            <div style="display:flex;align-items:center;gap:10px;"><button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button><div><h1>Testimonials Management</h1><p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Testimonials</p></div></div>
            <a href="testimonials.php" class="btn-sm"><i class="fas fa-sync-alt"></i> Refresh</a>
        </div>
        
        <?php if (isset($success_msg)): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> <?php echo $success_msg; ?></div><?php endif; ?>
        <?php if (isset($error_msg)): ?><div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?php echo $error_msg; ?></div><?php endif; ?>
        <?php if (isset($_GET['msg'])): ?>
            <?php if ($_GET['msg'] === 'saved'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Testimonial saved successfully!</div>
            <?php elseif ($_GET['msg'] === 'deleted'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Testimonial deleted!</div>
            <?php elseif ($_GET['msg'] === 'toggled'): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> Testimonial updated!</div><?php endif; ?>
        <?php endif; ?>
        
        <!-- Stats -->
        <div class="stats-row">
            <div class="stat-card"><span class="s-num"><?php echo $total_testimonials; ?></span><span class="s-lbl">Total</span></div>
            <div class="stat-card"><span class="s-num"><?php echo $published_count; ?></span><span class="s-lbl">Published</span></div>
            <div class="stat-card"><span class="s-num"><?php echo $featured_count; ?></span><span class="s-lbl">Featured</span></div>
            <div class="stat-card"><span class="s-num"><?php echo number_format($avg_rating, 1); ?></span><span class="s-stars">★ Average Rating</span></div>
        </div>
        
        <!-- Add/Edit Form -->
        <div class="form-card" id="testimonialForm">
            <h3><i class="fas fa-<?php echo $edit_testimonial ? 'edit' : 'plus-circle'; ?>"></i> <?php echo $edit_testimonial ? 'Edit Testimonial' : 'Add New Testimonial'; ?></h3>
            <form method="POST">
                <input type="hidden" name="id" value="<?php echo $edit_testimonial['id'] ?? 0; ?>">
                <div class="form-row">
                    <div class="form-group"><label>Client Name *</label><input type="text" name="client_name" value="<?php echo htmlspecialchars($edit_testimonial['client_name'] ?? ''); ?>" required></div>
                    <div class="form-group"><label>Position / Role</label><input type="text" name="client_position" value="<?php echo htmlspecialchars($edit_testimonial['client_position'] ?? ''); ?>" placeholder="e.g., CEO, Founder"></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Company</label><input type="text" name="client_company" value="<?php echo htmlspecialchars($edit_testimonial['client_company'] ?? ''); ?>" placeholder="Company name"></div>
                    <div class="form-group"><label>Service Used</label><input type="text" name="service_used" value="<?php echo htmlspecialchars($edit_testimonial['service_used'] ?? ''); ?>" placeholder="e.g., Web Development"></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Rating</label><select name="rating"><?php for($i = 5; $i >= 1; $i--): ?><option value="<?php echo $i; ?>" <?php echo ($edit_testimonial['rating'] ?? 5) == $i ? 'selected' : ''; ?>><?php echo $i; ?> Star<?php echo $i > 1 ? 's' : ''; ?></option><?php endfor; ?></select></div>
                    <div class="form-group"><label>Sort Order</label><input type="number" name="sort_order" value="<?php echo $edit_testimonial['sort_order'] ?? 0; ?>" min="0"></div>
                </div>
                <div class="form-group"><label>Testimonial Content *</label><textarea name="content" rows="3" required><?php echo htmlspecialchars($edit_testimonial['content'] ?? ''); ?></textarea></div>
                <div class="form-actions">
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:0.82rem;color:var(--text);"><input type="checkbox" name="is_featured" <?php echo ($edit_testimonial['is_featured'] ?? 0) ? 'checked' : ''; ?>> Featured</label>
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:0.82rem;color:var(--text);"><input type="checkbox" name="is_published" <?php echo ($edit_testimonial['is_published'] ?? 1) ? 'checked' : ''; ?>> Published</label>
                    <button type="submit" name="save_testimonial" class="btn-primary"><i class="fas fa-save"></i> <?php echo $edit_testimonial ? 'Update' : 'Add'; ?> Testimonial</button>
                    <?php if ($edit_testimonial): ?><a href="testimonials.php" class="btn-outline">Cancel</a><?php endif; ?>
                </div>
            </form>
        </div>
        
        <!-- Testimonials Grid -->
        <?php if ($testimonials && $testimonials->num_rows > 0): ?>
        <div class="testimonial-grid">
            <?php 
            $colors = ['av-blue','av-green','av-purple','av-orange','av-teal'];
            while ($t = $testimonials->fetch_assoc()): 
                $stars = str_repeat('★', $t['rating']) . str_repeat('☆', 5 - $t['rating']);
            ?>
            <div class="testimonial-card <?php echo !$t['is_published'] ? 'draft' : ''; ?> <?php echo $t['is_featured'] ? 'featured' : ''; ?>">
                <div class="t-header">
                    <div class="t-avatar"><?php echo strtoupper(substr($t['client_name'], 0, 1)); ?></div>
                    <div class="t-info">
                        <h4><?php echo htmlspecialchars($t['client_name']); ?></h4>
                        <?php if ($t['client_position'] || $t['client_company']): ?>
                        <span><?php echo htmlspecialchars(trim($t['client_position'] . ($t['client_position'] && $t['client_company'] ? ' @ ' : '') . $t['client_company'])); ?></span>
                        <?php endif; ?>
                        <div class="t-stars"><?php echo $stars; ?></div>
                    </div>
                </div>
                <div class="t-content">"<?php echo htmlspecialchars($t['content']); ?>"</div>
                <div class="t-badges">
                    <?php if ($t['is_featured']): ?><span class="badge-sm badge-featured">★ Featured</span><?php endif; ?>
                    <span class="badge-sm <?php echo $t['is_published'] ? 'badge-published' : 'badge-draft'; ?>"><?php echo $t['is_published'] ? 'Published' : 'Draft'; ?></span>
                    <?php if ($t['service_used']): ?><span class="badge-sm badge-service"><?php echo htmlspecialchars($t['service_used']); ?></span><?php endif; ?>
                </div>
                <div class="t-actions">
                    <a href="?toggle=featured&id=<?php echo $t['id']; ?>" class="btn-xs warning"><?php echo $t['is_featured'] ? 'Unfeature' : 'Feature'; ?></a>
                    <a href="?toggle=published&id=<?php echo $t['id']; ?>" class="btn-xs"><?php echo $t['is_published'] ? 'Unpublish' : 'Publish'; ?></a>
                    <a href="?edit=<?php echo $t['id']; ?>#testimonialForm" class="btn-xs"><i class="fas fa-edit"></i> Edit</a>
                    <a href="?delete=<?php echo $t['id']; ?>&confirm=yes" class="btn-xs danger" onclick="return confirm('Delete this testimonial?')"><i class="fas fa-trash"></i></a>
                </div>
            </div>
            <?php endwhile; ?>
        </div>
        <?php else: ?>
        <div style="text-align:center;padding:50px;background:#fff;border-radius:14px;border:1px solid var(--border);color:var(--muted);">
            <i class="fas fa-star" style="font-size:3rem;display:block;margin-bottom:12px;color:#ccc;"></i>
            <h3>No Testimonials Yet</h3>
            <p>Add your first client testimonial using the form above.</p>
        </div>
        <?php endif; ?>
        
    </div>
    
    <script>
        document.getElementById('menuToggle').addEventListener('click', function() { document.getElementById('sidebar').classList.toggle('open'); });
        document.addEventListener('click', function(e) { var s = document.getElementById('sidebar'), t = document.getElementById('menuToggle'); if (!s.contains(e.target) && !t.contains(e.target)) s.classList.remove('open'); });
        
        // Scroll to form if edit parameter exists
        if (window.location.hash === '#testimonialForm') {
            document.getElementById('testimonialForm').scrollIntoView({ behavior: 'smooth' });
        }
    </script>
</body>
</html>