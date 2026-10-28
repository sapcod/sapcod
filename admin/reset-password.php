<?php
require_once 'admin-config.php';

if (isAdminLoggedIn()) {
    header('Location: dashboard.php');
    exit;
}

$error = '';
$success = '';
$valid_token = false;
$user_id = null;

// Validate token from URL
if (isset($_GET['token']) && isset($_GET['id'])) {
    $token = $_GET['token'];
    $user_id = intval($_GET['id']);
    
    if (isDatabaseAvailable()) {
        $stmt = $conn->prepare("SELECT id, username, reset_token, reset_token_expiry FROM admin_users WHERE id = ? AND is_active = 1");
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows > 0) {
            $user = $result->fetch_assoc();
            
            if ($user['reset_token'] && strtotime($user['reset_token_expiry']) > time()) {
                if (password_verify($token, $user['reset_token'])) {
                    $valid_token = true;
                } else {
                    $error = 'Invalid reset token. Please request a new password reset.';
                }
            } else {
                $error = 'Reset token has expired. Please request a new password reset.';
            }
        } else {
            $error = 'User not found.';
        }
        $stmt->close();
    }
} else {
    $error = 'Invalid reset link. Please request a new password reset.';
}

// Handle password reset
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['reset_password']) && $valid_token) {
    $new_password = $_POST['new_password'] ?? '';
    $confirm_password = $_POST['confirm_password'] ?? '';
    
    if (strlen($new_password) < 8) {
        $error = 'Password must be at least 8 characters long.';
    } elseif ($new_password !== $confirm_password) {
        $error = 'Passwords do not match.';
    } else {
        $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
        
        $stmt = $conn->prepare("UPDATE admin_users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?");
        $stmt->bind_param("si", $hashed_password, $user_id);
        
        if ($stmt->execute()) {
            $success = 'Your password has been reset successfully! You can now login with your new password.';
        } else {
            $error = 'Failed to reset password. Please try again.';
        }
        $stmt->close();
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>SapCod Admin - Reset Password</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', 'Inter', sans-serif;
            background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
            min-height: 100vh; display: flex; align-items: center; justify-content: center;
            padding: 20px;
        }
        .card {
            background: #fff; border-radius: 24px; padding: 40px 35px;
            max-width: 440px; width: 100%; box-shadow: 0 25px 60px rgba(0,0,0,0.3);
            text-align: center;
        }
        .card .icon-circle {
            width: 65px; height: 65px; border-radius: 50%;
            background: rgba(0,102,255,0.08); color: #0066ff;
            display: flex; align-items: center; justify-content: center;
            font-size: 1.8rem; margin: 0 auto 18px;
        }
        .card h2 { font-size: 1.5rem; font-weight: 700; color: #1a1a2e; margin-bottom: 8px; }
        .card p { font-size: 0.88rem; color: #64748b; margin-bottom: 22px; line-height: 1.5; }
        
        .alert { padding: 14px 16px; border-radius: 12px; font-size: 0.85rem; margin-bottom: 18px; text-align: left; display: flex; align-items: center; gap: 10px; }
        .alert-error { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
        .alert-success { background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0; }
        
        .form-group { margin-bottom: 16px; text-align: left; }
        .form-group label { display: block; font-size: 0.82rem; font-weight: 600; color: #334155; margin-bottom: 6px; }
        .form-group input {
            width: 100%; padding: 14px 16px; border: 2px solid #e2e8f0; border-radius: 12px;
            font-size: 0.92rem; font-family: inherit; transition: all 0.3s; outline: none;
        }
        .form-group input:focus { border-color: #0066ff; box-shadow: 0 0 0 4px rgba(0,102,255,0.08); }
        
        .password-strength { height: 4px; background: #e2e8f0; border-radius: 2px; margin-top: 8px; overflow: hidden; }
        .password-strength .strength-bar { height: 100%; border-radius: 2px; transition: width 0.3s; width: 0; }
        .strength-weak { background: #ef4444; }
        .strength-medium { background: #f59e0b; }
        .strength-strong { background: #22c55e; }
        
        .btn {
            width: 100%; padding: 14px; border: none; border-radius: 12px;
            font-size: 0.95rem; font-weight: 700; cursor: pointer; font-family: inherit;
            transition: all 0.3s; display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .btn-primary { background: linear-gradient(135deg, #0066ff, #0044cc); color: #fff; box-shadow: 0 8px 25px rgba(0,102,255,0.25); }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 12px 35px rgba(0,102,255,0.4); }
        
        .back-link { display: inline-block; margin-top: 18px; font-size: 0.85rem; color: #0066ff; text-decoration: none; font-weight: 600; }
        .back-link:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class="card">
        <div class="icon-circle"><i class="fas fa-lock"></i></div>
        
        <?php if ($success): ?>
            <h2>Password Reset Successful!</h2>
            <div class="alert alert-success"><i class="fas fa-check-circle"></i> <?php echo $success; ?></div>
            <a href="index.php" class="btn btn-primary"><i class="fas fa-sign-in-alt"></i> Go to Login</a>
        <?php elseif ($error && !$valid_token): ?>
            <h2>Invalid Link</h2>
            <div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?php echo $error; ?></div>
            <a href="forgot-password.php" class="btn btn-primary"><i class="fas fa-redo"></i> Request New Link</a>
            <a href="index.php" class="back-link"><i class="fas fa-arrow-left"></i> Back to Login</a>
        <?php elseif ($valid_token): ?>
            <h2>Reset Your Password</h2>
            <p>Enter your new password below. Must be at least 8 characters.</p>
            
            <?php if ($error): ?>
            <div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?php echo $error; ?></div>
            <?php endif; ?>
            
            <form method="POST" action="" id="resetForm">
                <div class="form-group">
                    <label>New Password</label>
                    <input type="password" name="new_password" id="newPassword" placeholder="Min. 8 characters" required minlength="8">
                    <div class="password-strength"><div class="strength-bar" id="strengthBar"></div></div>
                </div>
                <div class="form-group">
                    <label>Confirm Password</label>
                    <input type="password" name="confirm_password" placeholder="Re-enter your password" required minlength="8">
                </div>
                <button type="submit" name="reset_password" class="btn btn-primary">
                    <i class="fas fa-save"></i> Reset Password
                </button>
            </form>
            <a href="index.php" class="back-link"><i class="fas fa-arrow-left"></i> Back to Login</a>
        <?php endif; ?>
    </div>
    
    <script>
        // Password strength indicator
        var passwordInput = document.getElementById('newPassword');
        var strengthBar = document.getElementById('strengthBar');
        
        if (passwordInput && strengthBar) {
            passwordInput.addEventListener('input', function() {
                var val = this.value;
                var strength = 0;
                
                if (val.length >= 8) strength++;
                if (val.match(/[a-z]+/)) strength++;
                if (val.match(/[A-Z]+/)) strength++;
                if (val.match(/[0-9]+/)) strength++;
                if (val.match(/[^a-zA-Z0-9]+/)) strength++;
                
                strengthBar.className = 'strength-bar';
                if (strength <= 2) {
                    strengthBar.classList.add('strength-weak');
                    strengthBar.style.width = '33%';
                } else if (strength <= 3) {
                    strengthBar.classList.add('strength-medium');
                    strengthBar.style.width = '66%';
                } else {
                    strengthBar.classList.add('strength-strong');
                    strengthBar.style.width = '100%';
                }
            });
        }
    </script>
</body>
</html>