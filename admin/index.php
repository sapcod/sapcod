<?php
// Start session
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// If already logged in, redirect to dashboard
if (isset($_SESSION['admin_logged_in']) && $_SESSION['admin_logged_in'] === true) {
    header('Location: addashboard.php');
    exit;
}

// Include database config
require_once dirname(__DIR__) . '/config.php';

$error = '';
$success = '';
$show_reset_form = false;

// Handle password reset request
if (isset($_POST['reset_request'])) {
    $reset_email = trim($_POST['reset_email'] ?? '');
    
    if (empty($reset_email) || !filter_var($reset_email, FILTER_VALIDATE_EMAIL)) {
        $error = 'Please enter a valid email address.';
    } else {
        $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        if (!$conn->connect_error) {
            $safe_email = $conn->real_escape_string($reset_email);
            $result = $conn->query("SELECT id, username FROM admin_users WHERE email = '$safe_email' AND is_active = 1");
            
            if ($result && $result->num_rows > 0) {
                $user = $result->fetch_assoc();
                
                // Generate new random password
                $new_password = substr(bin2hex(random_bytes(4)), 0, 8);
                $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
                
                // Update password
                $conn->query("UPDATE admin_users SET password = '$hashed_password' WHERE id = {$user['id']}");
                
                // Send email
                $to = $reset_email;
                $subject = "SapCod Admin - Password Reset";
                $message = "
                <html>
                <body style='font-family: Arial, sans-serif;'>
                    <div style='max-width:500px;margin:0 auto;padding:25px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;'>
                        <h2 style='color:#0066ff;'>SapCod Admin Panel</h2>
                        <p>Hello <strong>{$user['username']}</strong>,</p>
                        <p>Your password has been reset. Here are your new login credentials:</p>
                        <div style='background:#f8fafc;padding:15px;border-radius:8px;margin:15px 0;'>
                            <p><strong>Username:</strong> {$user['username']}</p>
                            <p><strong>New Password:</strong> {$new_password}</p>
                        </div>
                        <p style='color:#ef4444;'>Please change this password after logging in.</p>
                        <a href='https://sapcod.com/admin/' style='display:inline-block;padding:12px 24px;background:#0066ff;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;'>Login Now</a>
                    </div>
                </body>
                </html>";
                
                $headers = "MIME-Version: 1.0\r\nContent-type: text/html; charset=UTF-8\r\nFrom: SapCod Admin <noreply@sapcod.com>\r\n";
                @mail($to, $subject, $message, $headers);
                
                $success = 'A new password has been sent to your email address. Please check your inbox (and spam folder).';
            } else {
                $success = 'If an account with that email exists, a password reset link has been sent.';
            }
            $conn->close();
        }
    }
}

// Handle login
if (isset($_POST['login'])) {
    $username = trim($_POST['username'] ?? '');
    $password = trim($_POST['password'] ?? '');
    $remember = isset($_POST['remember']);
    
    if (empty($username) || empty($password)) {
        $error = 'Please enter both username and password.';
    } else {
        $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        
        if ($conn->connect_error) {
            $error = 'Database connection failed. Please try again later.';
        } else {
            $safe_username = $conn->real_escape_string($username);
            $result = $conn->query("SELECT * FROM admin_users WHERE (username = '$safe_username' OR email = '$safe_username') AND is_active = 1 LIMIT 1");
            
            if ($result && $result->num_rows > 0) {
                $user = $result->fetch_assoc();
                $login_ok = false;
                
                // Multiple password check methods
                if ($password === $user['password']) {
                    $login_ok = true;
                } elseif (password_verify($password, $user['password'])) {
                    $login_ok = true;
                } elseif (strlen($user['password']) === 32 && md5($password) === $user['password']) {
                    $login_ok = true;
                }
                
                if ($login_ok) {
                    // Set session
                    $_SESSION['admin_id'] = $user['id'];
                    $_SESSION['admin_username'] = $user['username'];
                    $_SESSION['admin_name'] = $user['full_name'];
                    $_SESSION['admin_role'] = $user['role'];
                    $_SESSION['admin_logged_in'] = true;
                    $_SESSION['admin_last_activity'] = time();
                    
                    // Remember me
                    if ($remember) {
                        $token = bin2hex(random_bytes(32));
                        setcookie('admin_token', $user['id'] . ':' . $token, time() + 86400 * 30, '/', '', false, true);
                    }
                    
                    // Update last login
                    $conn->query("UPDATE admin_users SET last_login = NOW() WHERE id = {$user['id']}");
                    $conn->close();
                    
                    header('Location: dashboard.php');
                    exit;
                } else {
                    $error = 'Invalid username or password.';
                }
            } else {
                $error = 'Invalid username or password.';
            }
            $conn->close();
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
    <title>SapCod Admin - Secure Login</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="icon" type="image/png" href="../assets/favicon.png">
    <style>
        :root {
            --bg: #0f172a;
            --card: #ffffff;
            --text: #1e293b;
            --muted: #64748b;
            --border: #e2e8f0;
            --primary: #0066ff;
            --primary-dark: #0052cc;
            --danger: #ef4444;
            --success: #22c55e;
        }
        
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
            font-family: 'Segoe UI', 'Inter', -apple-system, sans-serif;
            background: linear-gradient(135deg, #0f172a 0%, #1a1a2e 40%, #0f172a 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            position: relative;
            overflow-x: hidden;
        }
        
        /* Animated background */
        .bg-animation {
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 0;
        }
        
        .bg-orb {
            position: absolute;
            border-radius: 50%;
            filter: blur(120px);
            opacity: 0.06;
            animation: float 12s ease-in-out infinite;
        }
        
        .bg-orb.o1 { width: 500px; height: 500px; background: #0066ff; top: -150px; right: -150px; }
        .bg-orb.o2 { width: 400px; height: 400px; background: #339966; bottom: -100px; left: -100px; animation-delay: 4s; }
        .bg-orb.o3 { width: 300px; height: 300px; background: #8b5cf6; top: 50%; left: 50%; animation-delay: 8s; }
        
        @keyframes float {
            0%, 100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(40px, -30px) scale(1.1); }
            66% { transform: translate(-30px, 20px) scale(0.9); }
        }
        
        .bg-grid {
            position: absolute;
            inset: 0;
            background-image: linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px);
            background-size: 60px 60px;
        }
        
        /* Main Container */
        .login-container {
            position: relative;
            z-index: 1;
            width: 100%;
            max-width: 460px;
        }
        
        /* Card */
        .login-card {
            background: rgba(255, 255, 255, 0.97);
            backdrop-filter: blur(30px);
            border-radius: 24px;
            padding: 40px 35px;
            box-shadow: 0 30px 80px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        /* Logo Section */
        .login-header {
            text-align: center;
            margin-bottom: 30px;
        }
        
        .logo-icon-wrap {
            position: relative;
            width: 70px;
            height: 70px;
            margin: 0 auto 14px;
        }
        
        .logo-icon {
            width: 70px;
            height: 70px;
            background: linear-gradient(135deg, #0066ff 0%, #339966 100%);
            border-radius: 18px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.8rem;
            font-weight: 900;
            color: #fff;
            position: relative;
            z-index: 2;
            box-shadow: 0 10px 35px rgba(0, 102, 255, 0.35);
        }
        
        .logo-ring {
            position: absolute;
            inset: -8px;
            border-radius: 22px;
            border: 2px solid rgba(0, 102, 255, 0.2);
            animation: ringPulse 3s ease-in-out infinite;
        }
        
        @keyframes ringPulse {
            0%, 100% { transform: scale(1); opacity: 0.2; }
            50% { transform: scale(1.08); opacity: 0.5; }
        }
        
        .login-header h1 {
            font-size: 1.6rem;
            font-weight: 800;
            color: #1a1a2e;
            letter-spacing: -0.5px;
        }
        
        .login-header h1 span { color: #0066ff; }
        
        .login-header .subtitle {
            font-size: 0.78rem;
            color: #94a3b8;
            margin-top: 4px;
            font-weight: 500;
        }
        
        .login-header .secure-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 12px;
            background: rgba(34, 197, 94, 0.08);
            color: #22c55e;
            border-radius: 20px;
            font-size: 0.7rem;
            font-weight: 600;
            margin-top: 8px;
        }
        
        .secure-badge .dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #22c55e;
            animation: dotPulse 2s infinite;
        }
        
        @keyframes dotPulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
        }
        
        /* Alerts */
        .alert {
            padding: 12px 16px;
            border-radius: 10px;
            font-size: 0.82rem;
            margin-bottom: 18px;
            display: flex;
            align-items: flex-start;
            gap: 10px;
            line-height: 1.4;
        }
        
        .alert-error {
            background: #fef2f2;
            color: #dc2626;
            border: 1px solid #fecaca;
        }
        
        .alert-success {
            background: #f0fdf4;
            color: #16a34a;
            border: 1px solid #bbf7d0;
        }
        
        .alert i { margin-top: 2px; flex-shrink: 0; }
        
        /* Form */
        .form-group {
            margin-bottom: 16px;
        }
        
        .form-group label {
            display: block;
            font-size: 0.8rem;
            font-weight: 600;
            color: #374151;
            margin-bottom: 5px;
        }
        
        .input-wrapper {
            position: relative;
        }
        
        .input-wrapper .input-icon {
            position: absolute;
            left: 14px;
            top: 50%;
            transform: translateY(-50%);
            color: #94a3b8;
            font-size: 0.9rem;
            transition: color 0.3s;
        }
        
        .input-wrapper input {
            width: 100%;
            padding: 13px 14px 13px 44px;
            border: 2px solid #e2e8f0;
            border-radius: 12px;
            font-size: 0.9rem;
            font-family: inherit;
            color: #1a1a2e;
            background: #ffffff;
            transition: all 0.3s;
            outline: none;
        }
        
        .input-wrapper input:focus {
            border-color: #0066ff;
            box-shadow: 0 0 0 4px rgba(0, 102, 255, 0.06);
        }
        
        .input-wrapper input:focus ~ .input-icon {
            color: #0066ff;
        }
        
        .toggle-password {
            position: absolute;
            right: 12px;
            top: 50%;
            transform: translateY(-50%);
            background: none;
            border: none;
            cursor: pointer;
            color: #94a3b8;
            font-size: 0.85rem;
            padding: 5px;
            transition: color 0.3s;
        }
        
        .toggle-password:hover { color: #0066ff; }
        
        /* Options Row */
        .form-options {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            flex-wrap: wrap;
            gap: 8px;
        }
        
        .remember-me {
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
            font-size: 0.8rem;
            color: #64748b;
            user-select: none;
        }
        
        .remember-me input {
            width: 16px;
            height: 16px;
            accent-color: #0066ff;
            cursor: pointer;
        }
        
        .forgot-link {
            font-size: 0.8rem;
            color: #0066ff;
            text-decoration: none;
            font-weight: 600;
            cursor: pointer;
            background: none;
            border: none;
            font-family: inherit;
        }
        
        .forgot-link:hover { color: #0052cc; text-decoration: underline; }
        
        /* Submit Button */
        .btn-submit {
            width: 100%;
            padding: 14px;
            background: linear-gradient(135deg, #0066ff, #0044cc);
            color: #fff;
            border: none;
            border-radius: 12px;
            font-size: 0.95rem;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.3s;
            font-family: inherit;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            box-shadow: 0 8px 30px rgba(0, 102, 255, 0.25);
            position: relative;
            overflow: hidden;
        }
        
        .btn-submit:hover {
            transform: translateY(-2px);
            box-shadow: 0 15px 40px rgba(0, 102, 255, 0.4);
        }
        
        .btn-submit:active { transform: translateY(0); }
        
        /* Footer */
        .login-footer {
            margin-top: 24px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
        }
        
        .login-footer .footer-text {
            font-size: 0.76rem;
            color: #94a3b8;
            margin-bottom: 10px;
        }
        
        .footer-links {
            display: flex;
            justify-content: center;
            gap: 16px;
            flex-wrap: wrap;
        }
        
        .footer-links a {
            font-size: 0.75rem;
            color: #64748b;
            text-decoration: none;
            transition: color 0.3s;
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }
        
        .footer-links a:hover { color: #0066ff; }
        
        /* Reset Form */
        .reset-form {
            display: <?php echo $show_reset_form ? 'block' : 'none'; ?>;
        }
        
        .login-form {
            display: <?php echo $show_reset_form ? 'none' : 'block'; ?>;
        }
        
        /* Responsive */
        @media (max-width: 480px) {
            .login-card { padding: 28px 20px; border-radius: 18px; }
            .logo-icon { width: 56px; height: 56px; font-size: 1.4rem; }
            .logo-icon-wrap { width: 56px; height: 56px; }
            .login-header h1 { font-size: 1.3rem; }
        }
    </style>
</head>
<body>
    <!-- Background Effects -->
    <div class="bg-animation">
        <div class="bg-orb o1"></div>
        <div class="bg-orb o2"></div>
        <div class="bg-orb o3"></div>
        <div class="bg-grid"></div>
    </div>
    
    <div class="login-container">
        <div class="login-card">
            
            <!-- Header -->
            <div class="login-header">
               <img src="../assets/sapcod_logo.png" alt="SapCod Logo" height="45">
                <p class="subtitle">Administrator Control Panel</p>
                <div class="secure-badge">
                    <span class="dot"></span> Secure Connection
                </div>
            </div>
            
            <!-- Error Message -->
            <?php if ($error): ?>
            <div class="alert alert-error">
                <i class="fas fa-exclamation-circle"></i>
                <span><?php echo $error; ?></span>
            </div>
            <?php endif; ?>
            
            <!-- Success Message -->
            <?php if ($success): ?>
            <div class="alert alert-success">
                <i class="fas fa-check-circle"></i>
                <span><?php echo $success; ?></span>
            </div>
            <?php endif; ?>
            
            <!-- Login Form -->
            <form method="POST" class="login-form" id="loginForm">
                <div class="form-group">
                    <label>Username or Email Address</label>
                    <div class="input-wrapper">
                        <i class="fas fa-user input-icon"></i>
                        <input type="text" name="username" placeholder="Enter your username or email" value="<?php echo isset($_POST['username']) ? htmlspecialchars($_POST['username']) : ''; ?>" required autofocus autocomplete="username">
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Password</label>
                    <div class="input-wrapper">
                        <i class="fas fa-lock input-icon"></i>
                        <input type="password" name="password" id="loginPassword" placeholder="Enter your password" required autocomplete="current-password">
                        <button type="button" class="toggle-password" onclick="togglePass('loginPassword', this)" title="Show password">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </div>
                
                <div class="form-options">
                    <label class="remember-me">
                        <input type="checkbox" name="remember">
                        <span>Remember me for 30 days</span>
                    </label>
                    <button type="button" class="forgot-link" onclick="showResetForm()">
                        <i class="fas fa-key"></i> Forgot Password?
                    </button>
                </div>
                
                <button type="submit" name="login" class="btn-submit" id="loginBtn">
                    <span class="btn-text"><i class="fas fa-sign-in-alt"></i> Sign In to Dashboard</span>
                </button>
            </form>
            
            <!-- Reset Form -->
            <form method="POST" class="reset-form" id="resetForm">
                <div class="form-group">
                    <label>Registered Email Address</label>
                    <div class="input-wrapper">
                        <i class="fas fa-envelope input-icon"></i>
                        <input type="email" name="reset_email" placeholder="admin@example.com" required>
                    </div>
                </div>
                
                <p style="font-size:0.78rem;color:#64748b;margin-bottom:14px;">
                    <i class="fas fa-info-circle"></i> Enter your registered email address. We'll send you a new password.
                </p>
                
                <button type="submit" name="reset_request" class="btn-submit" style="background: linear-gradient(135deg, #339966, #267d52);">
                    <i class="fas fa-paper-plane"></i> Send Reset Link
                </button>
                
                <button type="button" class="forgot-link" onclick="showLoginForm()" style="display:block;text-align:center;width:100%;margin-top:12px;">
                    <i class="fas fa-arrow-left"></i> Back to Login
                </button>
            </form>
            
            <!-- Footer -->
            <div class="login-footer">
                <p class="footer-text">🔐 Protected Admin Access</p>
                <div class="footer-links">
                    <a href="../index.php"><i class="fas fa-globe"></i> Website</a>
                    <a href="mailto:sapcod.com@gmail.com"><i class="fas fa-envelope"></i> Support</a>
                    <a href="../privacy-policy.php"><i class="fas fa-shield-alt"></i> Privacy</a>
                    <a href="../terms-of-service.php"><i class="fas fa-file-contract"></i> Terms</a>
                </div>
            </div>
            
        </div>
    </div>
    
    <script>
        // Toggle password visibility
        function togglePass(inputId, btn) {
            var input = document.getElementById(inputId);
            var icon = btn.querySelector('i');
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fas fa-eye';
            }
        }
        
        // Show reset form
        function showResetForm() {
            document.querySelector('.login-form').style.display = 'none';
            document.querySelector('.reset-form').style.display = 'block';
            document.querySelector('.alert-error')?.remove();
            document.querySelector('.alert-success')?.remove();
        }
        
        // Show login form
        function showLoginForm() {
            document.querySelector('.login-form').style.display = 'block';
            document.querySelector('.reset-form').style.display = 'none';
            document.querySelector('.alert-error')?.remove();
            document.querySelector('.alert-success')?.remove();
        }
        
        // Loading state
        document.getElementById('loginForm')?.addEventListener('submit', function() {
            var btn = document.getElementById('loginBtn');
            btn.querySelector('.btn-text').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Authenticating...';
            btn.style.opacity = '0.8';
            btn.style.pointerEvents = 'none';
        });
    </script>
</body>
</html>