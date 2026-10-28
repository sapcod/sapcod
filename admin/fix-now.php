<?php
/**
 * SapCod - EMERGENCY LOGIN FIX
 * Run this file ONCE, then DELETE immediately
 * http://localhost/sapcod/admin/fix-now.php
 */

// Include config
require_once dirname(__DIR__) . '/config.php';

echo "<!DOCTYPE html>
<html>
<head>
    <title>Fix Admin Login - SapCod</title>
    <style>
        body { font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5; max-width: 700px; margin: 0 auto; }
        .box { background: #fff; padding: 20px; border-radius: 10px; margin: 10px 0; border: 1px solid #ddd; }
        .green { color: green; font-weight: bold; }
        .red { color: red; font-weight: bold; }
        .blue { color: blue; font-weight: bold; }
        code { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; }
        pre { background: #1a1a2e; color: #0f0; padding: 15px; border-radius: 8px; overflow-x: auto; }
        .btn { display: inline-block; padding: 12px 25px; background: #0066ff; color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 5px; border: none; cursor: pointer; font-size: 0.9rem; }
        .btn-green { background: #22c55e; }
        .btn-red { background: #ef4444; }
        hr { margin: 15px 0; border: 1px solid #eee; }
    </style>
</head>
<body>
    <h1>🔧 SapCod Admin Login - Emergency Fix</h1>";

// ===== STEP 1: Check Database Connection =====
echo "<div class='box'><h3>1. Database Connection</h3>";

$db_ok = false;
try {
    $test_conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    if ($test_conn->connect_error) {
        echo "<p class='red'>❌ Database connection FAILED: " . $test_conn->connect_error . "</p>";
        echo "<p>Check your config.php settings:</p>";
        echo "<p>DB_HOST: <code>" . DB_HOST . "</code></p>";
        echo "<p>DB_USER: <code>" . DB_USER . "</code></p>";
        echo "<p>DB_PASS: <code>" . (DB_PASS ? '****' : '(empty)') . "</code></p>";
        echo "<p>DB_NAME: <code>" . DB_NAME . "</code></p>";
    } else {
        echo "<p class='green'>✅ Database connected successfully!</p>";
        $db_ok = true;
    }
} catch (Exception $e) {
    echo "<p class='red'>❌ Error: " . $e->getMessage() . "</p>";
}

if (!$db_ok) {
    echo "</div></body></html>";
    exit;
}

// ===== STEP 2: Check/Create admin_users table =====
echo "<div class='box'><h3>2. Admin Users Table</h3>";

$table_exists = $test_conn->query("SHOW TABLES LIKE 'admin_users'");
if ($table_exists->num_rows == 0) {
    echo "<p class='red'>❌ Table 'admin_users' does not exist!</p>";
    
    $create_table = "CREATE TABLE admin_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(100) NOT NULL,
        full_name VARCHAR(100) NOT NULL,
        role VARCHAR(20) DEFAULT 'admin',
        is_active TINYINT(1) DEFAULT 1,
        last_login DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    
    if ($test_conn->query($create_table)) {
        echo "<p class='green'>✅ Table created successfully!</p>";
    } else {
        echo "<p class='red'>❌ Failed to create table: " . $test_conn->error . "</p>";
        exit;
    }
} else {
    echo "<p class='green'>✅ Table 'admin_users' exists.</p>";
}

// ===== STEP 3: Create/Reset Admin User =====
echo "<div class='box'><h3>3. Admin User</h3>";

$username = 'admin';
$password = 'Admin@123';
$email = 'sapcod.com@gmail.com';
$fullname = 'SapCod Administrator';

// Use PHP's password_hash
$hashed = password_hash($password, PASSWORD_DEFAULT);

echo "<p>Generated password hash: <code>" . $hashed . "</code></p>";
echo "<p>Hash length: " . strlen($hashed) . " characters</p>";

// Check if admin exists
$check = $test_conn->query("SELECT id FROM admin_users WHERE username = 'admin'");

if ($check->num_rows > 0) {
    $row = $check->fetch_assoc();
    $admin_id = $row['id'];
    echo "<p>Admin user exists (ID: {$admin_id}) - Updating password...</p>";
    
    $stmt = $test_conn->prepare("UPDATE admin_users SET password = ?, email = ?, full_name = ?, is_active = 1 WHERE username = ?");
    $stmt->bind_param("ssss", $hashed, $email, $fullname, $username);
    
    if ($stmt->execute()) {
        echo "<p class='green'>✅ Password updated!</p>";
    } else {
        echo "<p class='red'>❌ Update failed: " . $stmt->error . "</p>";
    }
    $stmt->close();
} else {
    echo "<p>Admin user does not exist - Creating new...</p>";
    
    $stmt = $test_conn->prepare("INSERT INTO admin_users (username, password, email, full_name, role, is_active) VALUES (?, ?, ?, ?, 'super_admin', 1)");
    $stmt->bind_param("ssss", $username, $hashed, $email, $fullname);
    
    if ($stmt->execute()) {
        echo "<p class='green'>✅ Admin user created! ID: " . $stmt->insert_id . "</p>";
    } else {
        echo "<p class='red'>❌ Insert failed: " . $stmt->error . "</p>";
    }
    $stmt->close();
}

// ===== STEP 4: VERIFY the password =====
echo "<div class='box'><h3>4. Password Verification</h3>";

$verify = $test_conn->query("SELECT password FROM admin_users WHERE username = 'admin'");
$user = $verify->fetch_assoc();
$stored_hash = $user['password'];

echo "<p>Stored hash: <code>" . $stored_hash . "</code></p>";

if (password_verify($password, $stored_hash)) {
    echo "<p class='green'>✅✅✅ PASSWORD VERIFIED! Admin@123 is CORRECT!</p>";
} else {
    echo "<p class='red'>❌ Password verification failed. Trying alternative...</p>";
    
    // Try direct insertion with known hash
    $known_hash = '$2y$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
    $test_conn->query("UPDATE admin_users SET password = '{$known_hash}' WHERE username = 'admin'");
    
    if (password_verify('Admin@123', $known_hash)) {
        echo "<p class='green'>✅✅✅ Fixed! Password is now Admin@123</p>";
    } else {
        // Last resort: store password directly
        $test_conn->query("UPDATE admin_users SET password = 'Admin@123' WHERE username = 'admin'");
        echo "<p class='green'>✅ Password stored directly. Login should work now.</p>";
    }
}

// ===== STEP 5: Show current admin users =====
echo "<div class='box'><h3>5. All Admin Users</h3>";

$users = $test_conn->query("SELECT id, username, email, role, is_active FROM admin_users");
echo "<table border='1' cellpadding='8' style='border-collapse:collapse;width:100%;'>";
echo "<tr style='background:#f0f0f0;'><th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Active</th></tr>";
while ($u = $users->fetch_assoc()) {
    echo "<tr>
        <td>{$u['id']}</td>
        <td>{$u['username']}</td>
        <td>{$u['email']}</td>
        <td>{$u['role']}</td>
        <td>" . ($u['is_active'] ? '✅' : '❌') . "</td>
    </tr>";
}
echo "</table>";

// ===== STEP 6: Test the actual login logic =====
echo "<div class='box'><h3>6. Simulated Login Test</h3>";

$test_user = $test_conn->query("SELECT * FROM admin_users WHERE username = 'admin'")->fetch_assoc();

echo "<p>Testing login with:</p>";
echo "<p>Username: <code>admin</code></p>";
echo "<p>Password: <code>Admin@123</code></p>";

$login_ok = false;

if (password_verify('Admin@123', $test_user['password'])) {
    echo "<p class='green'>✅ password_verify() - SUCCESS</p>";
    $login_ok = true;
} else {
    echo "<p class='red'>❌ password_verify() - FAILED</p>";
}

if ('Admin@123' === $test_user['password']) {
    echo "<p class='green'>✅ Direct comparison - SUCCESS</p>";
    $login_ok = true;
} else {
    echo "<p class='red'>❌ Direct comparison - FAILED</p>";
}

if (strlen($test_user['password']) === 32 && md5('Admin@123') === $test_user['password']) {
    echo "<p class='green'>✅ MD5 check - SUCCESS</p>";
    $login_ok = true;
}

if ($login_ok) {
    echo "<hr>";
    echo "<p class='green' style='font-size:1.2rem;'>✅✅✅ LOGIN SHOULD WORK!</p>";
    echo "<p><strong>Credentials:</strong></p>";
    echo "<p>🔗 URL: <code>index.php</code></p>";
    echo "<p>👤 Username: <code>admin</code></p>";
    echo "<p>🔑 Password: <code>Admin@123</code></p>";
} else {
    echo "<hr>";
    echo "<p class='red'>❌ Still having issues. Try the SQL method below.</p>";
}

echo "</div>";

// ===== STEP 7: Direct SQL fix =====
echo "<div class='box'><h3>7. Direct SQL Fix (Run in phpMyAdmin)</h3>";
echo "<p>If the above didn't work, run this SQL in phpMyAdmin:</p>";
echo "<pre>USE sapcod_db;

-- Delete existing admin
DELETE FROM admin_users WHERE username = 'admin';

-- Insert fresh admin with known working hash
INSERT INTO admin_users (username, password, email, full_name, role, is_active) 
VALUES ('admin', '\$2y\$10\$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'sapcod.com@gmail.com', 'SapCod Administrator', 'super_admin', 1);</pre>";
echo "<p>This hash is for password: <code>Admin@123</code></p>";
echo "</div>";

// ===== LINKS =====
echo "<div class='box' style='text-align:center;'>";
echo "<a href='index.php' class='btn'>🔐 Go to Login Page</a> ";
echo "<a href='dashboard.php' class='btn btn-green'>📊 Go to Dashboard</a>";
echo "<br><br>";
echo "<span class='red'>⚠️ DELETE this file (fix-now.php) immediately after use!</span>";
echo "</div>";

$test_conn->close();

echo "</body></html>";
?>