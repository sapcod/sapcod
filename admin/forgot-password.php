<?php
require_once 'admin-config.php';

// Redirect if already logged in
if (isAdminLoggedIn()) {
    header('Location: dashboard.php');
    exit;
}

$error = '';
$success = '';
$step = 1; // 1 = email form, 2 = security question, 3 = reset form

// Step 1: Send reset link
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['send_reset'])) {
    $email = trim($_POST['email'] ?? '');
    
    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = 'Please enter a valid email address.';
    } else {
        if (isDatabaseAvailable()) {
            $stmt = $conn->prepare("SELECT id, username, email FROM admin_users WHERE email = ? AND is_active = 1");
            $stmt->bind_param("s", $email);
            $stmt->execute();
            $result = $stmt->get_result();
            
            if ($result->num_rows > 0) {
                $user = $result->fetch_assoc();
                
                // Generate reset token
                $token = bin2hex(random_bytes(32));
                $token_hash = password_hash($token, PASSWORD_DEFAULT);
                $expiry = date('Y-m-d H:i:s', strtotime('+1 hour'));
                
                // Save token
                $stmt2 = $conn->prepare("UPDATE admin_users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?");
                $stmt2->bind_param("ssi", $token_hash, $expiry, $user['id']);
                $stmt2->execute();
                
                // Build reset link
                $reset_link = "https://sapcod.com/admin/reset-password.php?token=" . $token . "&id=" . $user['id'];
                
                // Send email
                $to = $email;
                $subject = "SapCod Admin - Password Reset Request";
                $message = "
                <html>
                <body style='font-family: Arial, sans-serif;'>
                    <div style='max-width: 550px; margin: 0 auto; padding: 30px; background: #fff; border-radius: 12px; border: 1px solid #e2e8f0;'>
                        <div style='text-align: center; margin-bottom: 25px;'>
                            <h2 style='color: #0066ff;'>SapCod Admin</h2>
                            <p style='color: #64748b;'>Password Reset Request</p>
                        </div>
                        <p>Hello <strong>{$user['username']}</strong>,</p>
                        <p>We received a request to reset your admin password. Click the button below to reset it:</p>
                        <div style='text-align: center; margin: 25px 0;'>
                            <a href='{$reset_link}' style='display: inline-block; padding: 14px 30px; background: #0066ff; color: #fff; border-radius: 10px; text-decoration: none; font-weight: 600;'>
                                Reset Password
                            </a>
                        </div>
                        <p style='color: #94a3b8; font-size: 0.85rem;'>This link will expire in 1 hour.</p>
                        <p style='color: #94a3b8; font-size: 0.85rem;'>If you didn't request this, please ignore this email or contact support.</p>
                        <hr style='border: 1px solid #e2e8f0; margin: 20px 0;'>
                        <p style='color: #94a3b8; font-size: 0.75rem; text-align: center;'>SapCod • Tech Park, Bangalore, India</p>
                    </div>
                </body>
                </html>";
                
                $headers = "MIME-Version: 1.0\r\n";
                $headers .= "Content-type: text/html; charset=UTF-8\r\n";
                $headers .= "From: SapCod Admin <noreply@sapcod.com>\r\n";
                
                @mail($to, $subject, $message, $headers);
                
                $success = 'If an account with that email exists, a password reset link has been sent. Please check your inbox (and spam folder).';
            } else {
                // Don't reveal if email exists or not (security)
                $success = 'If an account with that email exists, a password reset link has been sent. Please check your inbox (and spam folder).';
            }
            $stmt->close();
        } else {
            $error = 'Database connection error. Please try again later.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>SapCod Admin - Forgot Password</title>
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
        <div class="icon-circle"><i class="fas fa-key"></i></div>
        <h2>Forgot Password?</h2>
        <p>Enter your registered email address and we'll send you a link to reset your password.</p>
        
        <?php if ($error): ?>
        <div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?php echo $error; ?></div>
        <?php endif; ?>
        
        <?php if ($success): ?>
        <div class="alert alert-success"><i class="fas fa-check-circle"></i> <?php echo $success; ?></div>
        <a href="index.php" class="back-link"><i class="fas fa-arrow-left"></i> Back to Login</a>
        <?php else: ?>
        <form method="POST" action="">
            <div class="form-group">
                <label>Email Address</label>
                <input type="email" name="email" placeholder="admin@example.com" required autofocus>
            </div>
            <button type="submit" name="send_reset" class="btn btn-primary">
                <i class="fas fa-paper-plane"></i> Send Reset Link
            </button>
        </form>
        <a href="index.php" class="back-link"><i class="fas fa-arrow-left"></i> Back to Login</a>
        <?php endif; ?>
    </div>
</body>
</html>