<?php
/**
 * SapCod - Create New Admin User
 * Run this file once to create a new admin, then DELETE it for security
 */

require_once 'admin-config.php';

// Check if already logged in as admin (optional security)
// Remove this check if you can't login at all
// if (!isAdminLoggedIn()) {
//     die('You must be logged in as admin to create new users.');
// }

// ============================================
// CONFIGURE YOUR NEW ADMIN CREDENTIALS HERE
// ============================================
$new_username = 'sapcod_admin';      // Change this
$new_password = 'SapCod@2025!';      // Change this - use strong password
$new_email    = 'sapcod.com@gmail.com';
$new_fullname = 'SapCod Manager';
$new_role     = 'admin';             // Options: 'super_admin', 'admin', 'manager'

// ============================================
// DO NOT EDIT BELOW THIS LINE
// ============================================

// Check database connection
if (!isDatabaseAvailable()) {
    die('❌ Database connection failed. Check your config.php settings.');
}

// Validate inputs
$errors = [];

if (strlen($new_username) < 4) {
    $errors[] = 'Username must be at least 4 characters';
}

if (strlen($new_password) < 8) {
    $errors[] = 'Password must be at least 8 characters';
}

if (!filter_var($new_email, FILTER_VALIDATE_EMAIL)) {
    $errors[] = 'Invalid email address';
}

$allowed_roles = ['super_admin', 'admin', 'manager'];
if (!in_array($new_role, $allowed_roles)) {
    $errors[] = 'Invalid role. Choose: super_admin, admin, or manager';
}

// Check if username already exists
$check = $conn->prepare("SELECT id FROM admin_users WHERE username = ?");
$check->bind_param("s", $new_username);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    $errors[] = "Username '{$new_username}' already exists. Choose a different username.";
}
$check->close();

// Display errors if any
if (!empty($errors)) {
    echo "<h2>❌ Error Creating Admin</h2>";
    echo "<ul style='color:red;'>";
    foreach ($errors as $error) {
        echo "<li>{$error}</li>";
    }
    echo "</ul>";
    echo "<p><a href='create_admin.php'>Go back and try again</a></p>";
    exit;
}

// Hash the password
$hashed_password = password_hash($new_password, PASSWORD_DEFAULT);

// Insert new admin
$stmt = $conn->prepare("INSERT INTO admin_users (username, password, email, full_name, role) VALUES (?, ?, ?, ?, ?)");
$stmt->bind_param("sssss", $new_username, $hashed_password, $new_email, $new_fullname, $new_role);

if ($stmt->execute()) {
    $new_id = $stmt->insert_id;
    
    echo "
    <!DOCTYPE html>
    <html>
    <head>
        <title>Admin Created - SapCod</title>
        <style>
            body {
                font-family: 'Segoe UI', sans-serif;
                background: linear-gradient(135deg, #0066ff, #0044cc);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            .success-card {
                background: #fff;
                border-radius: 20px;
                padding: 40px;
                max-width: 500px;
                width: 100%;
                box-shadow: 0 20px 60px rgba(0,0,0,0.2);
                text-align: center;
            }
            .success-icon {
                font-size: 4rem;
                margin-bottom: 15px;
            }
            h2 { color: #1a1a2e; margin-bottom: 10px; }
            .info-box {
                background: #f0fdf4;
                border: 2px solid #22c55e;
                border-radius: 12px;
                padding: 20px;
                margin: 20px 0;
                text-align: left;
            }
            .info-box p {
                margin: 8px 0;
                font-size: 0.95rem;
            }
            .info-box strong {
                color: #1a1a2e;
            }
            .warning {
                background: #fef3c7;
                border: 2px solid #f59e0b;
                border-radius: 12px;
                padding: 15px;
                margin: 20px 0;
                color: #92400e;
                font-size: 0.9rem;
            }
            .btn {
                display: inline-block;
                padding: 14px 30px;
                background: linear-gradient(135deg, #0066ff, #0044cc);
                color: #fff;
                text-decoration: none;
                border-radius: 12px;
                font-weight: 600;
                margin-top: 10px;
                transition: all 0.3s;
            }
            .btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 25px rgba(0,102,255,0.3);
            }
            .btn-delete {
                background: #ef4444;
                margin-left: 10px;
            }
        </style>
    </head>
    <body>
        <div class='success-card'>
            <div class='success-icon'>✅</div>
            <h2>Admin User Created Successfully!</h2>
            <p>New admin account has been created with ID: <strong>#{$new_id}</strong></p>
            
            <div class='info-box'>
                <p><strong>👤 Username:</strong> {$new_username}</p>
                <p><strong>🔑 Password:</strong> {$new_password}</p>
                <p><strong>📧 Email:</strong> {$new_email}</p>
                <p><strong>👨‍💼 Name:</strong> {$new_fullname}</p>
                <p><strong>🔰 Role:</strong> " . ucfirst($new_role) . "</p>
            </div>
            
            <div class='warning'>
                <strong>⚠️ IMPORTANT:</strong> 
                <ul style='text-align:left;margin:10px 0 0;'>
                    <li>Save these credentials in a secure place</li>
                    <li>Delete this file (create_admin.php) immediately</li>
                    <li>Change password after first login</li>
                </ul>
            </div>
            
            <a href='index.php' class='btn'>🔐 Go to Admin Login</a>
            <br><br>
            <small style='color:#888;'>
                After logging in, DELETE the file: <code>admin/create_admin.php</code>
            </small>
        </div>
    </body>
    </html>";
    
} else {
    echo "<h2>❌ Database Error</h2>";
    echo "<p>Failed to create admin user: " . $conn->error . "</p>";
}

$stmt->close();
$conn->close();
?>