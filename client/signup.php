<?php
require_once 'client-config.php';

// Redirect if already logged in
if (isClientLoggedIn()) {
    header('Location: dashboard.php');
    exit;
}

$error = '';
$success = '';
$step = isset($_GET['step']) ? $_GET['step'] : 'form';

// Handle signup form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['signup'])) {
    $full_name = trim($_POST['full_name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $phone = trim($_POST['phone'] ?? '');
    $company_name = trim($_POST['company_name'] ?? '');
    $password = trim($_POST['password'] ?? '');
    $confirm_password = trim($_POST['confirm_password'] ?? '');
    $agree_terms = isset($_POST['agree_terms']);
    
    // Validation
    $errors = [];
    
    if (empty($full_name)) {
        $errors[] = 'Full name is required.';
    }
    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Please enter a valid email address.';
    }
    if (empty($phone)) {
        $errors[] = 'Phone number is required.';
    }
    if (strlen($password) < 8) {
        $errors[] = 'Password must be at least 8 characters.';
    }
    if ($password !== $confirm_password) {
        $errors[] = 'Passwords do not match.';
    }
    if (!$agree_terms) {
        $errors[] = 'You must agree to the terms and conditions.';
    }
    
    if (empty($errors)) {
        $db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        
        if ($db->connect_error) {
            $error = 'Server error. Please try again later.';
        } else {
            // Check if email already exists
            $safe_email = $db->real_escape_string($email);
            $check = $db->query("SELECT id FROM clients WHERE email = '$safe_email'");
            
            if ($check->num_rows > 0) {
                $error = 'An account with this email already exists. Please login instead.';
            } else {
                // Generate client ID
                $result = $db->query("SELECT MAX(id) as max_id FROM clients");
                $row = $result->fetch_assoc();
                $next_id = ($row['max_id'] ?? 0) + 1;
                $client_id = 'CLT-' . str_pad($next_id, 3, '0', STR_PAD_LEFT);
                
                // Generate OTP
                $otp = generateOTP();
                $otp_expiry = date('Y-m-d H:i:s', strtotime('+10 minutes'));
                
                // Store password as plain text (will be hashed later)
                // In production, use password_hash($password, PASSWORD_DEFAULT)
                
                // Insert client
                $safe_name = $db->real_escape_string($full_name);
                $safe_phone = $db->real_escape_string($phone);
                $safe_company = $db->real_escape_string($company_name);
                $safe_password = $db->real_escape_string($password);
                
                $sql = "INSERT INTO clients (client_id, full_name, email, phone, company_name, password, otp_code, otp_expiry, is_verified) 
                        VALUES ('$client_id', '$safe_name', '$safe_email', '$safe_phone', '$safe_company', '$safe_password', '$otp', '$otp_expiry', 0)";
                
                if ($db->query($sql)) {
                    $new_client_id = $db->insert_id;
                    
                    // Send OTP email
                    sendOTPEmail($email, $otp);
                    
                    // Store temp session for OTP verification
                    $_SESSION['temp_client_id'] = $new_client_id;
                    $_SESSION['temp_client_email'] = $email;
                    
                    $success = 'Registration successful! Please check your email for the OTP verification code.';
                    $step = 'otp';
                } else {
                    $error = 'Registration failed. Please try again. Error: ' . $db->error;
                }
            }
            $db->close();
        }
    } else {
        $error = implode('<br>', $errors);
    }
}

// Handle OTP verification
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['verify_otp'])) {
    $otp_entered = trim($_POST['otp'] ?? '');
    
    if (empty($otp_entered)) {
        $error = 'Please enter the OTP code.';
    } elseif (!isset($_SESSION['temp_client_id'])) {
        $error = 'Session expired. Please register again.';
    } else {
        $db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        
        if (!$db->connect_error) {
            $client_id = $_SESSION['temp_client_id'];
            $result = $db->query("SELECT * FROM clients WHERE id = {$client_id}");
            
            if ($result && $result->num_rows > 0) {
                $client = $result->fetch_assoc();
                
                if ($client['otp_code'] === $otp_entered && strtotime($client['otp_expiry']) > time()) {
                    // OTP verified
                    $db->query("UPDATE clients SET is_verified = 1, otp_code = NULL, otp_expiry = NULL WHERE id = {$client_id}");
                    
                    // Auto login
                    $_SESSION['client_id'] = $client['id'];
                    $_SESSION['client_name'] = $client['full_name'];
                    $_SESSION['client_email'] = $client['email'];
                    $_SESSION['client_logged_in'] = true;
                    $_SESSION['client_last_activity'] = time();
                    
                    unset($_SESSION['temp_client_id']);
                    unset($_SESSION['temp_client_email']);
                    
                    $db->close();
                    header('Location: dashboard.php?welcome=1');
                    exit;
                } else {
                    $error = 'Invalid or expired OTP. Please try again.';
                }
            }
            $db->close();
        }
    }
}

// Handle resend OTP
if (isset($_GET['resend_otp']) && isset($_SESSION['temp_client_id'])) {
    $db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    if (!$db->connect_error) {
        $client_id = $_SESSION['temp_client_id'];
        $result = $db->query("SELECT email FROM clients WHERE id = {$client_id}");
        
        if ($result && $result->num_rows > 0) {
            $client = $result->fetch_assoc();
            $new_otp = generateOTP();
            $new_expiry = date('Y-m-d H:i:s', strtotime('+10 minutes'));
            
            $db->query("UPDATE clients SET otp_code = '$new_otp', otp_expiry = '$new_expiry' WHERE id = {$client_id}");
            sendOTPEmail($client['email'], $new_otp);
            
            $success = 'A new OTP has been sent to your email.';
        }
        $db->close();
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Client Registration - SapCod</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        :root {
            --primary: #0066ff;
            --primary-dark: #0052cc;
            --green: #22c55e;
            --red: #ef4444;
            --bg: #f1f5f9;
            --text: #1e293b;
            --muted: #64748b;
            --border: #e2e8f0;
        }
        
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
            font-family: 'Segoe UI', 'Inter', -apple-system, sans-serif;
            background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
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
            filter: blur(100px);
            opacity: 0.06;
            animation: float 12s ease-in-out infinite;
        }
        
        .bg-orb.o1 { width: 400px; height: 400px; background: #0066ff; top: -100px; right: -100px; }
        .bg-orb.o2 { width: 350px; height: 350px; background: #339966; bottom: -80px; left: -80px; animation-delay: 4s; }
        
        @keyframes float {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50% { transform: translate(30px, -20px) scale(1.1); }
        }
        
        /* Container */
        .signup-container {
            position: relative;
            z-index: 1;
            width: 100%;
            max-width: 520px;
        }
        
        .signup-card {
            background: rgba(255, 255, 255, 0.98);
            backdrop-filter: blur(20px);
            border-radius: 24px;
            padding: 40px 35px;
            box-shadow: 0 25px 60px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05);
        }
        
        /* Header */
        .signup-header {
            text-align: center;
            margin-bottom: 30px;
        }
        
        .logo-icon {
            width: 60px;
            height: 60px;
            background: linear-gradient(135deg, #0066ff 0%, #339966 100%);
            border-radius: 16px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 1.6rem;
            font-weight: 900;
            color: #fff;
            margin-bottom: 12px;
            box-shadow: 0 10px 30px rgba(0, 102, 255, 0.3);
        }
        
        .signup-header h2 {
            font-size: 1.5rem;
            font-weight: 800;
            color: #1a1a2e;
            letter-spacing: -0.5px;
        }
        
        .signup-header h2 span { color: #0066ff; }
        
        .signup-header p {
            font-size: 0.85rem;
            color: #94a3b8;
            margin-top: 5px;
        }
        
        /* Step Indicator */
        .step-indicator {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-bottom: 25px;
        }
        
        .step-dot {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #e2e8f0;
            transition: all 0.3s;
        }
        
        .step-dot.active {
            background: #0066ff;
            box-shadow: 0 0 0 4px rgba(0, 102, 255, 0.15);
        }
        
        .step-line {
            width: 40px;
            height: 2px;
            background: #e2e8f0;
            transition: all 0.3s;
        }
        
        .step-line.active { background: #0066ff; }
        
        .step-text {
            font-size: 0.7rem;
            color: #94a3b8;
            margin: 8px 0 0;
            text-align: center;
        }
        
        .step-text.active { color: #0066ff; font-weight: 600; }
        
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
        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 14px;
        }
        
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
        
        .form-group label .required {
            color: #ef4444;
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
            pointer-events: none;
        }
        
        .input-wrapper input,
        .input-wrapper select {
            width: 100%;
            padding: 13px 14px 13px 42px;
            border: 2px solid #e2e8f0;
            border-radius: 12px;
            font-size: 0.9rem;
            font-family: inherit;
            color: #1a1a2e;
            background: #fff;
            transition: all 0.3s;
            outline: none;
        }
        
        .input-wrapper input:focus,
        .input-wrapper select:focus {
            border-color: #0066ff;
            box-shadow: 0 0 0 4px rgba(0, 102, 255, 0.06);
        }
        
        .input-wrapper input:focus ~ .input-icon {
            color: #0066ff;
        }
        
        /* Password Strength */
        .password-strength {
            margin-top: 8px;
        }
        
        .strength-bar-wrap {
            height: 4px;
            background: #e2e8f0;
            border-radius: 2px;
            overflow: hidden;
            margin-bottom: 4px;
        }
        
        .strength-bar {
            height: 100%;
            border-radius: 2px;
            transition: all 0.3s;
            width: 0;
        }
        
        .strength-text {
            font-size: 0.7rem;
            font-weight: 600;
        }
        
        /* OTP Input */
        .otp-input-group {
            display: flex;
            gap: 10px;
            justify-content: center;
            margin: 20px 0;
        }
        
        .otp-input-group input {
            width: 50px;
            height: 55px;
            text-align: center;
            font-size: 1.3rem;
            font-weight: 700;
            border: 2px solid #e2e8f0;
            border-radius: 10px;
            outline: none;
            transition: all 0.3s;
            font-family: inherit;
        }
        
        .otp-input-group input:focus {
            border-color: #0066ff;
            box-shadow: 0 0 0 4px rgba(0, 102, 255, 0.06);
        }
        
        /* Terms */
        .terms-check {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            margin-bottom: 18px;
        }
        
        .terms-check input {
            margin-top: 3px;
            width: 16px;
            height: 16px;
            accent-color: #0066ff;
        }
        
        .terms-check label {
            font-size: 0.8rem;
            color: #64748b;
            line-height: 1.4;
        }
        
        .terms-check a {
            color: #0066ff;
            text-decoration: none;
            font-weight: 600;
        }
        
        .terms-check a:hover { text-decoration: underline; }
        
        /* Buttons */
        .btn-primary {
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
            box-shadow: 0 8px 25px rgba(0, 102, 255, 0.25);
        }
        
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 12px 35px rgba(0, 102, 255, 0.4);
        }
        
        .btn-primary:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none;
        }
        
        .btn-outline {
            display: block;
            text-align: center;
            padding: 10px;
            color: #0066ff;
            text-decoration: none;
            font-weight: 600;
            font-size: 0.85rem;
            margin-top: 10px;
        }
        
        .btn-outline:hover { text-decoration: underline; }
        
        /* Footer */
        .signup-footer {
            text-align: center;
            margin-top: 20px;
            padding-top: 18px;
            border-top: 1px solid #e2e8f0;
        }
        
        .signup-footer p {
            font-size: 0.85rem;
            color: #64748b;
        }
        
        .signup-footer a {
            color: #0066ff;
            text-decoration: none;
            font-weight: 700;
        }
        
        .signup-footer a:hover { text-decoration: underline; }
        
        /* Timer */
        .otp-timer {
            text-align: center;
            font-size: 0.8rem;
            color: #64748b;
            margin-top: 10px;
        }
        
        .otp-timer span {
            color: #0066ff;
            font-weight: 700;
        }
        
        /* Responsive */
        @media (max-width: 600px) {
            .signup-card { padding: 28px 20px; border-radius: 18px; }
            .form-row { grid-template-columns: 1fr; }
            .otp-input-group input { width: 42px; height: 48px; font-size: 1.1rem; }
        }
    </style>
</head>
<body>
    <!-- Background -->
    <div class="bg-animation">
        <div class="bg-orb o1"></div>
        <div class="bg-orb o2"></div>
    </div>
    
    <div class="signup-container">
        <div class="signup-card">
            
            <!-- Header -->
            <div class="signup-header">
                
                <img src="../assets/sapcod_logo.png" alt="SapCod Logo" height="45">
            </div>
            
            <!-- Step Indicator -->
            <div style="display:flex;justify-content:center;gap:5px;margin-bottom:8px;">
                <div class="step-dot <?php echo $step === 'form' ? 'active' : ''; ?>"></div>
                <div class="step-line <?php echo $step === 'otp' ? 'active' : ''; ?>"></div>
                <div class="step-dot <?php echo $step === 'otp' ? 'active' : ''; ?>"></div>
            </div>
            <p class="step-text <?php echo $step === 'form' ? 'active' : ''; ?>" style="margin-bottom:20px;">
                <?php echo $step === 'form' ? 'Step 1: Fill Details' : 'Step 2: Verify Email'; ?>
            </p>
            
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
            
            <!-- ===== REGISTRATION FORM ===== -->
            <?php if ($step === 'form'): ?>
            <form method="POST" id="signupForm" novalidate>
                <div class="form-row">
                    <div class="form-group">
                        <label>Full Name <span class="required">*</span></label>
                        <div class="input-wrapper">
                            <i class="fas fa-user input-icon"></i>
                            <input type="text" name="full_name" placeholder="John Doe" value="<?php echo isset($_POST['full_name']) ? htmlspecialchars($_POST['full_name']) : ''; ?>" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Email Address <span class="required">*</span></label>
                        <div class="input-wrapper">
                            <i class="fas fa-envelope input-icon"></i>
                            <input type="email" name="email" placeholder="john@example.com" value="<?php echo isset($_POST['email']) ? htmlspecialchars($_POST['email']) : ''; ?>" required>
                        </div>
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Phone Number <span class="required">*</span></label>
                        <div class="input-wrapper">
                            <i class="fas fa-phone input-icon"></i>
                            <input type="tel" name="phone" placeholder="+1 234 567 890" value="<?php echo isset($_POST['phone']) ? htmlspecialchars($_POST['phone']) : ''; ?>" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Company Name</label>
                        <div class="input-wrapper">
                            <i class="fas fa-building input-icon"></i>
                            <input type="text" name="company_name" placeholder="Your Company Ltd." value="<?php echo isset($_POST['company_name']) ? htmlspecialchars($_POST['company_name']) : ''; ?>">
                        </div>
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Password <span class="required">*</span></label>
                        <div class="input-wrapper">
                            <i class="fas fa-lock input-icon"></i>
                            <input type="password" name="password" id="password" placeholder="Min. 8 characters" required minlength="8">
                        </div>
                        <div class="password-strength">
                            <div class="strength-bar-wrap">
                                <div class="strength-bar" id="strengthBar"></div>
                            </div>
                            <span class="strength-text" id="strengthText"></span>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Confirm Password <span class="required">*</span></label>
                        <div class="input-wrapper">
                            <i class="fas fa-lock input-icon"></i>
                            <input type="password" name="confirm_password" id="confirmPassword" placeholder="Re-enter password" required minlength="8">
                        </div>
                        <span style="font-size:0.7rem;color:#ef4444;display:none;" id="passwordMatch">Passwords do not match</span>
                    </div>
                </div>
                
                <div class="terms-check">
                    <input type="checkbox" name="agree_terms" id="agreeTerms" required>
                    <label for="agreeTerms">I agree to the <a href="../terms-of-service.php" target="_blank">Terms of Service</a> and <a href="../privacy-policy.php" target="_blank">Privacy Policy</a></label>
                </div>
                
                <button type="submit" name="signup" class="btn-primary" id="signupBtn">
                    <i class="fas fa-user-plus"></i> Create Account
                </button>
            </form>
            
            <!-- ===== OTP VERIFICATION ===== -->
            <?php elseif ($step === 'otp'): ?>
            <form method="POST" id="otpForm">
                <p style="text-align:center;color:#64748b;margin-bottom:8px;">
                    Enter the 6-digit verification code sent to<br>
                    <strong><?php echo htmlspecialchars($_SESSION['temp_client_email'] ?? 'your email'); ?></strong>
                </p>
                
                <div class="otp-input-group" id="otpGroup">
                    <input type="text" maxlength="1" pattern="[0-9]" inputmode="numeric" autocomplete="one-time-code" required>
                    <input type="text" maxlength="1" pattern="[0-9]" inputmode="numeric" required>
                    <input type="text" maxlength="1" pattern="[0-9]" inputmode="numeric" required>
                    <input type="text" maxlength="1" pattern="[0-9]" inputmode="numeric" required>
                    <input type="text" maxlength="1" pattern="[0-9]" inputmode="numeric" required>
                    <input type="text" maxlength="1" pattern="[0-9]" inputmode="numeric" required>
                </div>
                
                <input type="hidden" name="otp" id="otpHidden">
                
                <div class="otp-timer">
                    OTP expires in <span id="timer">10:00</span>
                </div>
                
                <button type="submit" name="verify_otp" class="btn-primary" style="margin-top:15px;" id="verifyBtn">
                    <i class="fas fa-check-circle"></i> Verify & Login
                </button>
                
                <a href="?resend_otp=1" class="btn-outline" id="resendLink" style="display:none;">
                    <i class="fas fa-redo"></i> Resend OTP
                </a>
            </form>
            <?php endif; ?>
            
            <!-- Footer -->
            <div class="signup-footer">
                <p>Already have an account? <a href="index.php">Sign In</a></p>
            </div>
            
        </div>
    </div>
    
    <script>
        // ===== PASSWORD STRENGTH =====
        var passwordInput = document.getElementById('password');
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
        
        // ===== PASSWORD MATCH =====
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
        
        // ===== OTP INPUT =====
        var otpInputs = document.querySelectorAll('#otpGroup input');
        
        otpInputs.forEach(function(input, index) {
            input.addEventListener('input', function() {
                if (this.value.length === 1 && index < otpInputs.length - 1) {
                    otpInputs[index + 1].focus();
                }
                updateOTPHidden();
            });
            
            input.addEventListener('keydown', function(e) {
                if (e.key === 'Backspace' && this.value === '' && index > 0) {
                    otpInputs[index - 1].focus();
                }
            });
            
            input.addEventListener('paste', function(e) {
                e.preventDefault();
                var pasted = (e.clipboardData || window.clipboardData).getData('text');
                var digits = pasted.replace(/\D/g, '').slice(0, 6);
                
                digits.split('').forEach(function(digit, i) {
                    if (otpInputs[i]) {
                        otpInputs[i].value = digit;
                    }
                });
                updateOTPHidden();
                
                if (digits.length === 6) {
                    otpInputs[5].focus();
                }
            });
        });
        
        function updateOTPHidden() {
            var otp = '';
            otpInputs.forEach(function(input) {
                otp += input.value;
            });
            document.getElementById('otpHidden').value = otp;
        }
        
        // ===== OTP TIMER =====
        var timerEl = document.getElementById('timer');
        var resendLink = document.getElementById('resendLink');
        
        if (timerEl) {
            var totalSeconds = 600; // 10 minutes
            var timer = setInterval(function() {
                totalSeconds--;
                var minutes = Math.floor(totalSeconds / 60);
                var seconds = totalSeconds % 60;
                timerEl.textContent = minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
                
                if (totalSeconds <= 0) {
                    clearInterval(timer);
                    timerEl.textContent = 'Expired';
                    timerEl.style.color = '#ef4444';
                    if (resendLink) resendLink.style.display = 'block';
                    document.getElementById('verifyBtn').disabled = true;
                }
            }, 1000);
        }
        
        // ===== FORM LOADING =====
        var signupForm = document.getElementById('signupForm');
        if (signupForm) {
            signupForm.addEventListener('submit', function() {
                var btn = document.getElementById('signupBtn');
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
                btn.disabled = true;
            });
        }
    </script>
</body>
</html>