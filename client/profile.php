<?php
require_once 'client-config.php';
requireClientLogin();

$client_id = $_SESSION['client_id'];
$db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
$db->set_charset("utf8mb4");

// Get client details
$client = $db->query("SELECT * FROM clients WHERE id = {$client_id}")->fetch_assoc();

$success = '';
$error = '';

// Handle profile update
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['update_profile'])) {
    $full_name = trim($_POST['full_name'] ?? '');
    $phone = trim($_POST['phone'] ?? '');
    $company_name = trim($_POST['company_name'] ?? '');
    
    if (empty($full_name)) {
        $error = 'Full name is required.';
    } elseif (empty($phone)) {
        $error = 'Phone number is required.';
    } else {
        $safe_name = $db->real_escape_string($full_name);
        $safe_phone = $db->real_escape_string($phone);
        $safe_company = $db->real_escape_string($company_name);
        
        if ($db->query("UPDATE clients SET full_name = '$safe_name', phone = '$safe_phone', company_name = '$safe_company' WHERE id = {$client_id}")) {
            $_SESSION['client_name'] = $full_name;
            $success = 'Profile updated successfully!';
            // Refresh client data
            $client = $db->query("SELECT * FROM clients WHERE id = {$client_id}")->fetch_assoc();
        } else {
            $error = 'Failed to update profile. Please try again.';
        }
    }
}

// Handle password change
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['change_password'])) {
    $current_password = trim($_POST['current_password'] ?? '');
    $new_password = trim($_POST['new_password'] ?? '');
    $confirm_password = trim($_POST['confirm_password'] ?? '');
    
    if (empty($current_password) || empty($new_password) || empty($confirm_password)) {
        $error = 'All password fields are required.';
    } elseif ($current_password !== $client['password'] && !password_verify($current_password, $client['password'])) {
        $error = 'Current password is incorrect.';
    } elseif (strlen($new_password) < 8) {
        $error = 'New password must be at least 8 characters.';
    } elseif ($new_password !== $confirm_password) {
        $error = 'New passwords do not match.';
    } else {
        $safe_password = $db->real_escape_string($new_password);
        if ($db->query("UPDATE clients SET password = '$safe_password' WHERE id = {$client_id}")) {
            $success = 'Password changed successfully!';
        } else {
            $error = 'Failed to change password. Please try again.';
        }
    }
}

// Get account statistics
$total_projects = $db->query("SELECT COUNT(*) as count FROM client_projects WHERE client_id = {$client_id}")->fetch_assoc()['count'] ?? 0;
$active_projects = $db->query("SELECT COUNT(*) as count FROM client_projects WHERE client_id = {$client_id} AND status IN ('planning','in_progress','review')")->fetch_assoc()['count'] ?? 0;
$total_payments = $db->query("SELECT COUNT(*) as count FROM client_payments WHERE client_id = {$client_id}")->fetch_assoc()['count'] ?? 0;
$total_paid = $db->query("SELECT SUM(amount) as total FROM client_payments WHERE client_id = {$client_id} AND status = 'completed'")->fetch_assoc()['total'] ?? 0;

$db->close();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Profile - SapCod Client Portal</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        :root {
            --sidebar-bg: #0f172a;
            --primary: #0066ff;
            --green: #22c55e;
            --purple: #8b5cf6;
            --orange: #f59e0b;
            --red: #ef4444;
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
        
        /* Alerts */
        .alert {
            padding: 14px 18px; border-radius: 12px; font-size: 0.85rem;
            margin-bottom: 20px; display: flex; align-items: center; gap: 10px;
        }
        
        .alert-success { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
        .alert-error { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
        
        /* Profile Layout */
        .profile-grid {
            display: grid; grid-template-columns: 300px 1fr; gap: 24px;
        }
        
        /* Profile Sidebar */
        .profile-sidebar {
            display: flex; flex-direction: column; gap: 20px;
        }
        
        .profile-card {
            background: var(--card); border-radius: 20px;
            border: 1px solid var(--border); padding: 30px 24px;
            text-align: center;
        }
        
        .profile-avatar {
            width: 100px; height: 100px; border-radius: 50%;
            background: linear-gradient(135deg, var(--primary), var(--purple));
            display: flex; align-items: center; justify-content: center;
            font-size: 2.2rem; font-weight: 800; color: #fff;
            margin: 0 auto 16px;
            box-shadow: 0 12px 35px rgba(0,102,255,0.25);
        }
        
        .profile-card h3 {
            font-size: 1.2rem; font-weight: 700; color: var(--text); margin-bottom: 4px;
        }
        
        .profile-card .client-id {
            font-size: 0.78rem; color: var(--primary); font-weight: 600;
            margin-bottom: 4px;
        }
        
        .profile-card .member-since {
            font-size: 0.75rem; color: var(--muted);
        }
        
        .profile-stats-mini {
            display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
            margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--border);
        }
        
        .psm-item {
            text-align: center; padding: 10px 8px;
            background: #f8fafc; border-radius: 10px;
        }
        
        .psm-val { font-size: 1.1rem; font-weight: 800; color: var(--primary); }
        .psm-lbl { font-size: 0.65rem; color: var(--muted); margin-top: 2px; }
        
        /* Info Card */
        .info-card {
            background: var(--card); border-radius: 20px;
            border: 1px solid var(--border); padding: 20px 24px;
        }
        
        .info-card h4 {
            font-size: 0.9rem; font-weight: 700; color: var(--text);
            margin-bottom: 14px; display: flex; align-items: center; gap: 8px;
        }
        
        .info-card h4 i { color: var(--primary); }
        
        .info-item {
            display: flex; align-items: center; gap: 10px;
            padding: 10px 0; border-bottom: 1px solid #f8fafc;
            font-size: 0.82rem;
        }
        
        .info-item:last-child { border-bottom: none; }
        .info-item i { color: var(--primary); width: 18px; text-align: center; font-size: 0.85rem; }
        .info-item span { color: var(--muted); }
        .info-item strong { color: var(--text); }
        
        .verified-badge {
            display: inline-flex; align-items: center; gap: 4px;
            padding: 3px 10px; background: rgba(34,197,94,0.08);
            color: var(--green); border-radius: 20px;
            font-size: 0.68rem; font-weight: 700;
        }
        
        /* Section Card */
        .section-card {
            background: var(--card); border-radius: 20px;
            border: 1px solid var(--border); padding: 28px 30px; margin-bottom: 20px;
        }
        
        .section-header {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 20px; padding-bottom: 14px; border-bottom: 1px solid var(--border);
        }
        
        .section-header h3 { font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
        .section-header h3 i { color: var(--primary); }
        
        /* Form */
        .form-row {
            display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
        }
        
        .form-group { margin-bottom: 18px; }
        
        .form-group label {
            display: block; font-size: 0.82rem; font-weight: 600;
            color: var(--text); margin-bottom: 6px;
        }
        
        .form-group label .required { color: var(--red); }
        
        .form-group input {
            width: 100%; padding: 12px 16px;
            border: 2px solid var(--border); border-radius: 10px;
            font-size: 0.9rem; font-family: inherit; color: var(--text);
            background: #fff; outline: none; transition: all 0.3s;
        }
        
        .form-group input:focus {
            border-color: var(--primary);
            box-shadow: 0 0 0 4px rgba(0,102,255,0.06);
        }
        
        .form-group input:disabled {
            background: #f8fafc; color: var(--muted); cursor: not-allowed;
        }
        
        .btn-primary {
            padding: 13px 28px; background: var(--primary); color: #fff;
            border: none; border-radius: 10px; font-size: 0.9rem;
            font-weight: 700; cursor: pointer; font-family: inherit;
            transition: all 0.2s; display: inline-flex; align-items: center; gap: 8px;
        }
        
        .btn-primary:hover { background: #0052cc; transform: translateY(-1px); }
        
        .btn-outline {
            padding: 13px 28px; background: #fff; color: var(--primary);
            border: 2px solid var(--border); border-radius: 10px;
            font-size: 0.9rem; font-weight: 600; cursor: pointer;
            font-family: inherit; transition: all 0.2s;
        }
        
        .btn-outline:hover { border-color: var(--primary); }
        
        .btn-danger {
            padding: 13px 28px; background: #fff; color: var(--red);
            border: 2px solid #fecaca; border-radius: 10px;
            font-size: 0.9rem; font-weight: 600; cursor: pointer;
            font-family: inherit; transition: all 0.2s;
        }
        
        .btn-danger:hover { background: var(--red); color: #fff; border-color: var(--red); }
        
        /* Password Strength */
        .password-strength { margin-top: 8px; }
        
        .strength-bar-wrap {
            height: 4px; background: var(--border); border-radius: 2px; overflow: hidden;
        }
        
        .strength-bar {
            height: 100%; border-radius: 2px; transition: all 0.3s; width: 0;
        }
        
        .strength-text { font-size: 0.7rem; font-weight: 600; margin-top: 4px; }
        
        /* Danger Zone */
        .danger-zone {
            border: 2px solid #fecaca; border-radius: 16px; padding: 24px;
            background: #fef2f2;
        }
        
        .danger-zone h4 { color: var(--red); margin-bottom: 8px; display: flex; align-items: center; gap: 8px; }
        .danger-zone p { font-size: 0.82rem; color: #991b1b; margin-bottom: 14px; }
        
        /* Responsive */
        @media (max-width: 1024px) {
            .profile-grid { grid-template-columns: 1fr; }
        }
        
        @media (max-width: 768px) {
            .sidebar { transform: translateX(-100%); }
            .sidebar.open { transform: translateX(0); }
            .main-content { margin-left: 0; padding: 20px 15px; }
            .menu-toggle { display: block; }
            .form-row { grid-template-columns: 1fr; }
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
            <a href="manager.php"><i class="fas fa-user-tie"></i> Relationship Manager</a>
            <a href="profile.php" class="active"><i class="fas fa-user-circle"></i> Profile</a>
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
                    <h1>My Profile</h1>
                    <p class="breadcrumb">Client Portal / Profile Settings</p>
                </div>
            </div>
        </div>
        
        <!-- Alerts -->
        <?php if ($success): ?>
        <div class="alert alert-success">
            <i class="fas fa-check-circle"></i> <?php echo $success; ?>
        </div>
        <?php endif; ?>
        
        <?php if ($error): ?>
        <div class="alert alert-error">
            <i class="fas fa-exclamation-circle"></i> <?php echo $error; ?>
        </div>
        <?php endif; ?>
        
        <div class="profile-grid">
            
            <!-- Left Sidebar -->
            <div class="profile-sidebar">
                
                <!-- Profile Card -->
                <div class="profile-card">
                    <div class="profile-avatar">
                        <?php 
                        $name = $client['full_name'];
                        $initials = strtoupper(substr($name, 0, 1));
                        if (strpos($name, ' ') !== false) {
                            $parts = explode(' ', $name);
                            $initials = strtoupper(substr($parts[0], 0, 1) . substr(end($parts), 0, 1));
                        }
                        echo $initials;
                        ?>
                    </div>
                    <h3><?php echo htmlspecialchars($client['full_name']); ?></h3>
                    <div class="client-id"><?php echo htmlspecialchars($client['client_id']); ?></div>
                    <div class="member-since">
                        <i class="fas fa-calendar-alt"></i> Member since <?php echo date('F Y', strtotime($client['created_at'])); ?>
                    </div>
                    
                    <div class="profile-stats-mini">
                        <div class="psm-item">
                            <div class="psm-val"><?php echo $total_projects; ?></div>
                            <div class="psm-lbl">Total Projects</div>
                        </div>
                        <div class="psm-item">
                            <div class="psm-val"><?php echo $active_projects; ?></div>
                            <div class="psm-lbl">Active</div>
                        </div>
                        <div class="psm-item">
                            <div class="psm-val"><?php echo $total_payments; ?></div>
                            <div class="psm-lbl">Invoices</div>
                        </div>
                        <div class="psm-item">
                            <div class="psm-val">$<?php echo number_format($total_paid, 0); ?></div>
                            <div class="psm-lbl">Total Paid</div>
                        </div>
                    </div>
                </div>
                
                <!-- Account Info Card -->
                <div class="info-card">
                    <h4><i class="fas fa-info-circle"></i> Account Information</h4>
                    <div class="info-item">
                        <i class="fas fa-envelope"></i>
                        <div>
                            <strong>Email</strong><br>
                            <span><?php echo htmlspecialchars($client['email']); ?></span>
                            <?php if ($client['is_verified']): ?>
                            <span class="verified-badge" style="margin-left:8px;"><i class="fas fa-check-circle"></i> Verified</span>
                            <?php endif; ?>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-phone"></i>
                        <div>
                            <strong>Phone</strong><br>
                            <span><?php echo htmlspecialchars($client['phone']); ?></span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-building"></i>
                        <div>
                            <strong>Company</strong><br>
                            <span><?php echo htmlspecialchars($client['company_name'] ?: 'Not specified'); ?></span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-clock"></i>
                        <div>
                            <strong>Last Login</strong><br>
                            <span><?php echo $client['last_login'] ? date('F j, Y g:i A', strtotime($client['last_login'])) : 'N/A'; ?></span>
                        </div>
                    </div>
                </div>
                
            </div>
            
            <!-- Right Content -->
            <div>
                
                <!-- Edit Profile -->
                <div class="section-card">
                    <div class="section-header">
                        <h3><i class="fas fa-user-edit"></i> Edit Profile</h3>
                    </div>
                    
                    <form method="POST">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Full Name <span class="required">*</span></label>
                                <input type="text" name="full_name" value="<?php echo htmlspecialchars($client['full_name']); ?>" required>
                            </div>
                            <div class="form-group">
                                <label>Email Address</label>
                                <input type="email" value="<?php echo htmlspecialchars($client['email']); ?>" disabled>
                                <small style="color:var(--muted);font-size:0.72rem;">Email cannot be changed. Contact support for email changes.</small>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label>Phone Number <span class="required">*</span></label>
                                <input type="tel" name="phone" value="<?php echo htmlspecialchars($client['phone']); ?>" required>
                            </div>
                            <div class="form-group">
                                <label>Company Name</label>
                                <input type="text" name="company_name" value="<?php echo htmlspecialchars($client['company_name']); ?>" placeholder="Your Company Ltd.">
                            </div>
                        </div>
                        
                        <button type="submit" name="update_profile" class="btn-primary">
                            <i class="fas fa-save"></i> Update Profile
                        </button>
                    </form>
                </div>
                
                <!-- Change Password -->
                <div class="section-card">
                    <div class="section-header">
                        <h3><i class="fas fa-lock"></i> Change Password</h3>
                    </div>
                    
                    <form method="POST">
                        <div class="form-group">
                            <label>Current Password <span class="required">*</span></label>
                            <input type="password" name="current_password" placeholder="Enter current password" required>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label>New Password <span class="required">*</span></label>
                                <input type="password" name="new_password" id="newPassword" placeholder="Min. 8 characters" required minlength="8">
                                <div class="password-strength">
                                    <div class="strength-bar-wrap">
                                        <div class="strength-bar" id="strengthBar"></div>
                                    </div>
                                    <span class="strength-text" id="strengthText"></span>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Confirm New Password <span class="required">*</span></label>
                                <input type="password" name="confirm_password" id="confirmPassword" placeholder="Re-enter new password" required minlength="8">
                                <span style="font-size:0.72rem;color:var(--red);display:none;" id="passwordMatch">Passwords do not match</span>
                            </div>
                        </div>
                        
                        <button type="submit" name="change_password" class="btn-primary">
                            <i class="fas fa-key"></i> Change Password
                        </button>
                    </form>
                </div>
                
                <!-- Danger Zone -->
                <div class="danger-zone">
                    <h4><i class="fas fa-exclamation-triangle"></i> Danger Zone</h4>
                    <p>Once you delete your account, there is no going back. Please be certain. All your data including projects and payment history will be permanently removed.</p>
                    <button class="btn-danger" onclick="confirmDelete()">
                        <i class="fas fa-trash-alt"></i> Request Account Deletion
                    </button>
                </div>
                
            </div>
            
        </div>
        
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
        
        // Password strength meter
        var passwordInput = document.getElementById('newPassword');
        var strengthBar = document.getElementById('strengthBar');
        var strengthText = document.getElementById('strengthText');
        
        if (passwordInput) {
            passwordInput.addEventListener('input', function() {
                var val = this.value;
                var strength = 0;
                
                if (val.length >= 8) strength++;
                if (val.match(/[a-z]+/)) strength++;
                if (val.match(/[A-Z]+/)) strength++;
                if (val.match(/[0-9]+/)) strength++;
                if (val.match(/[^a-zA-Z0-9]+/)) strength++;
                
                strengthBar.className = 'strength-bar';
                
                if (val.length === 0) {
                    strengthBar.style.width = '0';
                    strengthText.textContent = '';
                } else if (strength <= 2) {
                    strengthBar.style.width = '30%';
                    strengthBar.style.background = '#ef4444';
                    strengthText.textContent = 'Weak';
                    strengthText.style.color = '#ef4444';
                } else if (strength <= 3) {
                    strengthBar.style.width = '60%';
                    strengthBar.style.background = '#f59e0b';
                    strengthText.textContent = 'Medium';
                    strengthText.style.color = '#f59e0b';
                } else if (strength <= 4) {
                    strengthBar.style.width = '85%';
                    strengthBar.style.background = '#0066ff';
                    strengthText.textContent = 'Strong';
                    strengthText.style.color = '#0066ff';
                } else {
                    strengthBar.style.width = '100%';
                    strengthBar.style.background = '#22c55e';
                    strengthText.textContent = 'Very Strong';
                    strengthText.style.color = '#22c55e';
                }
            });
        }
        
        // Password match check
        var confirmInput = document.getElementById('confirmPassword');
        var matchMsg = document.getElementById('passwordMatch');
        
        if (confirmInput && passwordInput) {
            confirmInput.addEventListener('input', function() {
                if (this.value !== passwordInput.value) {
                    matchMsg.style.display = 'block';
                } else {
                    matchMsg.style.display = 'none';
                }
            });
        }
        
        // Delete account confirmation
        function confirmDelete() {
            if (confirm('Are you absolutely sure you want to delete your account? This action cannot be undone. All your data will be permanently removed.')) {
                if (confirm('Please confirm again. This is your final warning. Your account and all associated data will be permanently deleted.')) {
                    alert('Please contact your relationship manager or email sapcod.com@gmail.com to proceed with account deletion.');
                }
            }
        }
        
        // Auto-hide alerts
        var alerts = document.querySelectorAll('.alert');
        if (alerts.length > 0) {
            setTimeout(function() {
                alerts.forEach(function(alert) {
                    alert.style.transition = 'opacity 0.3s';
                    alert.style.opacity = '0';
                    setTimeout(function() { alert.style.display = 'none'; }, 300);
                });
            }, 5000);
        }
    </script>
</body>
</html>