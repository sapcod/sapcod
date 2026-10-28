<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();
$success = '';
$error = '';

// Handle save settings
if (isset($_POST['save_settings'])) {
    foreach ($_POST as $key => $value) {
        if ($key !== 'save_settings' && $key !== 'new_key' && $key !== 'new_value' && $key !== 'new_type') {
            $safe_key = $conn->real_escape_string($key);
            $safe_value = $conn->real_escape_string($value);
            $conn->query("INSERT INTO site_settings (setting_key, setting_value) VALUES ('{$safe_key}', '{$safe_value}') ON DUPLICATE KEY UPDATE setting_value = '{$safe_value}'");
        }
    }
    
    // Handle new setting
    if (!empty($_POST['new_key']) && !empty($_POST['new_value'])) {
        $new_key = $conn->real_escape_string($_POST['new_key']);
        $new_value = $conn->real_escape_string($_POST['new_value']);
        $new_type = $conn->real_escape_string($_POST['new_type'] ?? 'text');
        $conn->query("INSERT INTO site_settings (setting_key, setting_value, setting_type) VALUES ('{$new_key}', '{$new_value}', '{$new_type}') ON DUPLICATE KEY UPDATE setting_value = '{$new_value}'");
    }
    
    $success = 'Settings saved successfully!';
    header('Location: settings.php?msg=saved');
    exit;
}

// Handle delete setting
if (isset($_GET['delete']) && isset($_GET['key'])) {
    $del_key = $conn->real_escape_string($_GET['key']);
    $conn->query("DELETE FROM site_settings WHERE setting_key = '{$del_key}'");
    header('Location: settings.php?msg=deleted');
    exit;
}

// Get all settings grouped
$general_settings = $conn->query("SELECT * FROM site_settings WHERE setting_key IN ('site_title', 'site_description', 'contact_email', 'contact_phone', 'contact_address', 'whatsapp_number', 'business_hours', 'footer_text') ORDER BY setting_key");
$social_settings = $conn->query("SELECT * FROM site_settings WHERE setting_key LIKE 'social_%' ORDER BY setting_key");
$other_settings = $conn->query("SELECT * FROM site_settings WHERE setting_key NOT IN ('site_title', 'site_description', 'contact_email', 'contact_phone', 'contact_address', 'whatsapp_number', 'business_hours', 'footer_text') AND setting_key NOT LIKE 'social_%' ORDER BY setting_key");

// Get all settings for count
$total_settings = $conn->query("SELECT COUNT(*) as c FROM site_settings")->fetch_assoc()['c'];

// Get system info
$php_version = phpversion();
$mysql_version = $conn->server_info;
$server_software = $_SERVER['SERVER_SOFTWARE'] ?? 'Unknown';

$counts = getDashboardCounts();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Settings - SapCod Admin</title>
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
        
        /* Settings Grid */
        .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        
        .settings-card {
            background: var(--card); border-radius: 16px; border: 1px solid var(--border);
            padding: 24px; transition: all 0.2s;
        }
        .settings-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.04); }
        .settings-card.full { grid-column: 1 / -1; }
        
        .settings-header {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 18px; padding-bottom: 12px; border-bottom: 1px solid var(--border);
        }
        .settings-header h3 { font-size: 1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
        .settings-header h3 i { color: var(--primary); }
        .settings-count { font-size: 0.72rem; color: var(--muted); background: #f1f5f9; padding: 3px 10px; border-radius: 10px; }
        
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 0.78rem; font-weight: 600; color: var(--text); margin-bottom: 4px; text-transform: capitalize; }
        .form-group input, .form-group textarea, .form-group select {
            width: 100%; padding: 10px 14px; border: 1px solid var(--border);
            border-radius: 8px; font-size: 0.85rem; font-family: inherit;
            background: #fff; outline: none; transition: all 0.2s;
        }
        .form-group textarea { resize: vertical; min-height: 60px; }
        .form-group input:focus, .form-group textarea:focus, .form-group select:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(0,102,255,0.06); }
        .form-group .help-text { font-size: 0.7rem; color: var(--muted); margin-top: 3px; }
        
        .btn-primary {
            padding: 12px 28px; background: var(--primary); color: #fff;
            border: none; border-radius: 10px; font-size: 0.9rem; font-weight: 700;
            cursor: pointer; font-family: inherit; transition: all 0.2s;
            display: inline-flex; align-items: center; gap: 8px;
        }
        .btn-primary:hover { background: #0052cc; transform: translateY(-1px); }
        
        .btn-sm { padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border); background: #fff; cursor: pointer; font-size: 0.7rem; font-weight: 600; transition: all 0.2s; color: var(--red); font-family: inherit; }
        .btn-sm:hover { background: var(--red); color: #fff; border-color: var(--red); }
        
        /* Add Setting Form */
        .add-setting-row {
            display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap;
            padding: 16px; background: #f8fafc; border-radius: 10px; margin-top: 16px;
        }
        .add-setting-row .form-group { flex: 1; min-width: 150px; margin-bottom: 0; }
        
        /* System Info */
        .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        .info-item { padding: 12px 14px; background: #f8fafc; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; }
        .info-item .info-label { font-size: 0.78rem; color: var(--muted); }
        .info-item .info-value { font-size: 0.82rem; font-weight: 600; color: var(--text); }
        
        .alert { padding: 14px 18px; border-radius: 10px; margin-bottom: 18px; display: flex; align-items: center; gap: 10px; font-size: 0.85rem; }
        .alert-success { background: #d1fae5; color: #065f46; border: 1px solid #bbf7d0; }
        
        @media (max-width: 1024px) { .settings-grid { grid-template-columns: 1fr; } }
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); } .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 18px 14px; } .menu-toggle { display: block; }
        }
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
            <a href="testimonials.php"><i class="fas fa-star"></i> Testimonials</a>
            <a href="settings.php" class="active"><i class="fas fa-cog"></i> Settings</a>
        </nav>
        <div class="sidebar-footer"><div class="user-info"><div class="user-avatar"><?php echo strtoupper(substr($admin['full_name'], 0, 1)); ?></div><div><div class="user-name"><?php echo htmlspecialchars($admin['full_name']); ?></div><span class="user-role"><?php echo ucfirst($admin['role']); ?></span></div></div><a href="logout.php" class="btn-logout"><i class="fas fa-sign-out-alt"></i> Logout</a></div>
    </aside>
    
    <div class="main-content">
        <div class="topbar">
            <div style="display:flex;align-items:center;gap:10px;"><button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button><div><h1>Site Settings</h1><p class="breadcrumb"><a href="dashboard.php">Dashboard</a> / Settings</p></div></div>
            <a href="settings.php" class="btn-sm" style="background:#fff;color:var(--text);text-decoration:none;display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:1px solid var(--border);font-size:0.8rem;font-weight:600;"><i class="fas fa-sync-alt"></i> Refresh</a>
        </div>
        
        <?php if (isset($_GET['msg']) && $_GET['msg'] === 'saved'): ?>
        <div class="alert alert-success"><i class="fas fa-check-circle"></i> Settings saved successfully!</div>
        <?php endif; ?>
        
        <form method="POST">
            <div class="settings-grid">
                
                <!-- General Settings -->
                <div class="settings-card">
                    <div class="settings-header">
                        <h3><i class="fas fa-globe"></i> General Settings</h3>
                        <span class="settings-count"><?php echo $general_settings ? $general_settings->num_rows : 0; ?> settings</span>
                    </div>
                    <?php if ($general_settings) { mysqli_data_seek($general_settings, 0); while ($s = $general_settings->fetch_assoc()): ?>
                    <div class="form-group">
                        <label><?php echo ucwords(str_replace('_', ' ', $s['setting_key'])); ?></label>
                        <?php if ($s['setting_type'] === 'textarea'): ?>
                            <textarea name="<?php echo $s['setting_key']; ?>" rows="3"><?php echo htmlspecialchars($s['setting_value']); ?></textarea>
                        <?php else: ?>
                            <input type="<?php echo $s['setting_type'] === 'email' ? 'email' : ($s['setting_type'] === 'url' ? 'url' : 'text'); ?>" name="<?php echo $s['setting_key']; ?>" value="<?php echo htmlspecialchars($s['setting_value']); ?>">
                        <?php endif; ?>
                    </div>
                    <?php endwhile; } ?>
                </div>
                
                <!-- Social Media Settings -->
                <div class="settings-card">
                    <div class="settings-header">
                        <h3><i class="fas fa-share-alt"></i> Social Media Links</h3>
                        <span class="settings-count"><?php echo $social_settings ? $social_settings->num_rows : 0; ?> links</span>
                    </div>
                    <?php if ($social_settings) { mysqli_data_seek($social_settings, 0); while ($s = $social_settings->fetch_assoc()): ?>
                    <div class="form-group">
                        <label><i class="fab fa-<?php echo str_replace('social_', '', $s['setting_key']); ?>"></i> <?php echo ucfirst(str_replace('social_', '', $s['setting_key'])); ?></label>
                        <input type="url" name="<?php echo $s['setting_key']; ?>" value="<?php echo htmlspecialchars($s['setting_value']); ?>" placeholder="https://...">
                    </div>
                    <?php endwhile; } ?>
                </div>
                
                <!-- Other Settings -->
                <?php if ($other_settings && $other_settings->num_rows > 0): ?>
                <div class="settings-card full">
                    <div class="settings-header">
                        <h3><i class="fas fa-cogs"></i> Other Settings</h3>
                        <span class="settings-count"><?php echo $other_settings->num_rows; ?> settings</span>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                    <?php mysqli_data_seek($other_settings, 0); while ($s = $other_settings->fetch_assoc()): ?>
                    <div class="form-group">
                        <label><?php echo ucwords(str_replace('_', ' ', $s['setting_key'])); ?></label>
                        <?php if ($s['setting_type'] === 'textarea'): ?>
                            <textarea name="<?php echo $s['setting_key']; ?>" rows="2"><?php echo htmlspecialchars($s['setting_value']); ?></textarea>
                        <?php else: ?>
                            <input type="<?php echo $s['setting_type'] === 'email' ? 'email' : 'text'; ?>" name="<?php echo $s['setting_key']; ?>" value="<?php echo htmlspecialchars($s['setting_value']); ?>">
                        <?php endif; ?>
                        <a href="?delete=1&key=<?php echo urlencode($s['setting_key']); ?>" class="btn-sm" style="margin-top:4px;display:inline-block;text-decoration:none;" onclick="return confirm('Delete this setting?')"><i class="fas fa-trash"></i> Delete</a>
                    </div>
                    <?php endwhile; ?>
                    </div>
                </div>
                <?php endif; ?>
                
                <!-- Add New Setting -->
                <div class="settings-card full">
                    <div class="settings-header"><h3><i class="fas fa-plus-circle"></i> Add New Setting</h3></div>
                    <div class="add-setting-row">
                        <div class="form-group"><label>Key</label><input type="text" name="new_key" placeholder="setting_name" form="saveForm"></div>
                        <div class="form-group"><label>Value</label><input type="text" name="new_value" placeholder="Value" form="saveForm"></div>
                        <div class="form-group"><label>Type</label><select name="new_type" form="saveForm"><option value="text">Text</option><option value="textarea">Textarea</option><option value="email">Email</option><option value="url">URL</option></select></div>
                    </div>
                </div>
                
                <!-- System Info -->
                <div class="settings-card full">
                    <div class="settings-header"><h3><i class="fas fa-server"></i> System Information</h3></div>
                    <div class="info-grid">
                        <div class="info-item"><span class="info-label">PHP Version</span><span class="info-value"><?php echo $php_version; ?></span></div>
                        <div class="info-item"><span class="info-label">MySQL Version</span><span class="info-value"><?php echo $mysql_version; ?></span></div>
                        <div class="info-item"><span class="info-label">Server Software</span><span class="info-value"><?php echo $server_software; ?></span></div>
                        <div class="info-item"><span class="info-label">Total Settings</span><span class="info-value"><?php echo $total_settings; ?></span></div>
                    </div>
                </div>
                
            </div>
            
            <div style="margin-top:20px;text-align:right;">
                <button type="submit" name="save_settings" class="btn-primary" id="saveForm"><i class="fas fa-save"></i> Save All Settings</button>
            </div>
        </form>
    </div>
    
    <script>
        document.getElementById('menuToggle').addEventListener('click', function() { document.getElementById('sidebar').classList.toggle('open'); });
        document.addEventListener('click', function(e) { var s = document.getElementById('sidebar'), t = document.getElementById('menuToggle'); if (!s.contains(e.target) && !t.contains(e.target)) s.classList.remove('open'); });
    </script>
</body>
</html>