<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();
$success = '';
$error = '';

// Update profile
if (isset($_POST['update_profile'])) {
    $full_name = $conn->real_escape_string($_POST['full_name'] ?? '');
    $email = $conn->real_escape_string($_POST['email'] ?? '');
    
    $conn->query("UPDATE admin_users SET full_name = '{$full_name}', email = '{$email}' WHERE id = {$admin['id']}");
    $success = 'Profile updated successfully!';
    $admin = getCurrentAdmin();
}

// Change password
if (isset($_POST['change_password'])) {
    $current = $_POST['current_password'] ?? '';
    $new = $_POST['new_password'] ?? '';
    $confirm = $_POST['confirm_password'] ?? '';
    
    if ($current !== $admin['password'] && !password_verify($current, $admin['password'])) {
        $error = 'Current password is incorrect.';
    } elseif (strlen($new) < 8) {
        $error = 'New password must be at least 8 characters.';
    } elseif ($new !== $confirm) {
        $error = 'Passwords do not match.';
    } else {
        $safe_pass = $conn->real_escape_string($new);
        $conn->query("UPDATE admin_users SET password = '{$safe_pass}' WHERE id = {$admin['id']}");
        $success = 'Password changed successfully!';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profile - SapCod Admin</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="admin-styles.css">
    <style>
        .profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .form-card { background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; padding: 24px; }
        .form-card h3 { margin-bottom: 16px; font-size: 1rem; }
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 0.82rem; font-weight: 600; color: #333; margin-bottom: 4px; }
        .form-group input { width: 100%; padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.88rem; font-family: inherit; }
        .btn-primary { padding: 12px 28px; background: #0066ff; color: #fff; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 0.9rem; }
        .alert { padding: 14px; border-radius: 10px; margin-bottom: 18px; }
        .alert-success { background: #d1fae5; color: #065f46; }
        .alert-error { background: #fef2f2; color: #dc2626; }
        .info-card { background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; padding: 24px; text-align: center; }
        .info-card .avatar { width: 80px; height: 80px; border-radius: 50%; background: linear-gradient(135deg, #0066ff, #8b5cf6); display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: 800; color: #fff; margin: 0 auto 14px; }
        .info-card h3 { font-size: 1.1rem; }
        .info-card span { font-size: 0.82rem; color: #888; display: block; }
        @media (max-width: 768px) { .profile-grid { grid-template-columns: 1fr; } }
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
                    <h2 class="page-title"><i class="fas fa-user-circle"></i> My Profile</h2>
                </div>
                
                <?php if ($success): ?><div class="alert alert-success"><i class="fas fa-check-circle"></i> <?php echo $success; ?></div><?php endif; ?>
                <?php if ($error): ?><div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?php echo $error; ?></div><?php endif; ?>
                
                <div class="profile-grid">
                    <div class="info-card">
                        <div class="avatar"><?php echo strtoupper(substr($admin['full_name'], 0, 1)); ?></div>
                        <h3><?php echo htmlspecialchars($admin['full_name']); ?></h3>
                        <span><?php echo ucfirst($admin['role']); ?></span>
                        <span><?php echo htmlspecialchars($admin['email']); ?></span>
                        <span>Last Login: <?php echo $admin['last_login'] ? date('M d, Y h:i A', strtotime($admin['last_login'])) : 'N/A'; ?></span>
                    </div>
                    
                    <div>
                        <div class="form-card" style="margin-bottom:20px;">
                            <h3>Edit Profile</h3>
                            <form method="POST">
                                <div class="form-group"><label>Full Name</label><input type="text" name="full_name" value="<?php echo htmlspecialchars($admin['full_name']); ?>" required></div>
                                <div class="form-group"><label>Email</label><input type="email" name="email" value="<?php echo htmlspecialchars($admin['email']); ?>" required></div>
                                <button type="submit" name="update_profile" class="btn-primary"><i class="fas fa-save"></i> Update</button>
                            </form>
                        </div>
                        
                        <div class="form-card">
                            <h3>Change Password</h3>
                            <form method="POST">
                                <div class="form-group"><label>Current Password</label><input type="password" name="current_password" required></div>
                                <div class="form-group"><label>New Password</label><input type="password" name="new_password" required minlength="8"></div>
                                <div class="form-group"><label>Confirm Password</label><input type="password" name="confirm_password" required></div>
                                <button type="submit" name="change_password" class="btn-primary"><i class="fas fa-key"></i> Change Password</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <script src="admin-scripts.js"></script>
</body>
</html>