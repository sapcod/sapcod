<?php
require_once 'client-config.php';

if (isClientLoggedIn()) {
    header('Location: dashboard.php');
    exit;
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = trim($_POST['email'] ?? '');
    $password = trim($_POST['password'] ?? '');
    
    if (empty($email) || empty($password)) {
        $error = 'Please enter email and password.';
    } else {
        $db = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        if (!$db->connect_error) {
            $safe_email = $db->real_escape_string($email);
            $result = $db->query("SELECT * FROM clients WHERE email = '$safe_email' AND is_active = 1 LIMIT 1");
            
            if ($result && $result->num_rows > 0) {
                $client = $result->fetch_assoc();
                
                if ($password === $client['password'] || password_verify($password, $client['password'])) {
                    if ($client['is_verified']) {
                        $_SESSION['client_id'] = $client['id'];
                        $_SESSION['client_name'] = $client['full_name'];
                        $_SESSION['client_email'] = $client['email'];
                        $_SESSION['client_logged_in'] = true;
                        $_SESSION['client_last_activity'] = time();
                        
                        $db->query("UPDATE clients SET last_login = NOW() WHERE id = {$client['id']}");
                        $db->close();
                        
                        header('Location: dashboard.php');
                        exit;
                    } else {
                        $_SESSION['temp_client_id'] = $client['id'];
                        $_SESSION['temp_client_email'] = $client['email'];
                        header('Location: verify-otp.php');
                        exit;
                    }
                } else {
                    $error = 'Invalid email or password.';
                }
            } else {
                $error = 'Invalid email or password.';
            }
            $db->close();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Client Portal - SapCod</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/client-style.css">
</head>
<body>
    <div class="client-auth-container">
        <div class="auth-card">
            <div class="auth-logo">
               
                <img src="../assets/sapcod_logo.png" alt="SapCod Logo" height="45">
                <p>Client Portal</p>
            </div>
            
            <?php if ($error): ?>
            <div class="alert alert-error"><?php echo $error; ?></div>
            <?php endif; ?>
            
            <form method="POST">
                <div class="form-group">
                    <label>Email Address</label>
                    <div class="input-wrap">
                        <i class="fas fa-envelope"></i>
                        <input type="email" name="email" placeholder="your@email.com" required>
                    </div>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <div class="input-wrap">
                        <i class="fas fa-lock"></i>
                        <input type="password" name="password" placeholder="Enter password" required>
                    </div>
                </div>
                <button type="submit" class="btn-primary btn-block">
                    <i class="fas fa-sign-in-alt"></i> Sign In
                </button>
            </form>
            
            <div class="auth-footer">
                <p>Don't have an account? <a href="signup.php">Register here</a></p>
                <a href="../index.php">← Back to Website</a>
            </div>
        </div>
    </div>
</body>
</html>