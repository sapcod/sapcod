<?php
require_once 'admin-config.php';

echo "<h2>SapCod Admin Login Diagnostic</h2>";
echo "<style>body{font-family:sans-serif;padding:30px;background:#f5f5f5;} .card{background:#fff;padding:20px;border-radius:12px;margin:15px 0;border:1px solid #e2e8f0;} .pass{color:#22c55e;font-weight:bold;} .fail{color:#ef4444;font-weight:bold;} code{background:#f1f5f9;padding:2px 6px;border-radius:3px;}</style>";

// 1. Check Database Connection
echo "<div class='card'><h3>1. Database Connection</h3>";
if (isDatabaseAvailable()) {
    echo "<p class='pass'>✅ Database connected successfully!</p>";
} else {
    echo "<p class='fail'>❌ Database connection FAILED!</p>";
    echo "<p>Check your config.php settings:</p>";
    echo "<code>DB_HOST: " . DB_HOST . "</code><br>";
    echo "<code>DB_USER: " . DB_USER . "</code><br>";
    echo "<code>DB_NAME: " . DB_NAME . "</code>";
}
echo "</div>";

// 2. Check admin_users table
echo "<div class='card'><h3>2. Admin Users Table</h3>";
if (isDatabaseAvailable()) {
    $result = $conn->query("SELECT id, username, email, role, is_active FROM admin_users");
    if ($result && $result->num_rows > 0) {
        echo "<p class='pass'>✅ Admin users table exists with " . $result->num_rows . " user(s)</p>";
        echo "<table border='1' cellpadding='8' style='border-collapse:collapse;'>";
        echo "<tr><th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Active</th></tr>";
        while ($row = $result->fetch_assoc()) {
            echo "<tr>";
            echo "<td>{$row['id']}</td>";
            echo "<td>{$row['username']}</td>";
            echo "<td>{$row['email']}</td>";
            echo "<td>{$row['role']}</td>";
            echo "<td>" . ($row['is_active'] ? '✅ Yes' : '❌ No') . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    } else {
        echo "<p class='fail'>❌ No admin users found! Table might be empty.</p>";
    }
}
echo "</div>";

// 3. Test password verification
echo "<div class='card'><h3>3. Password Test</h3>";
if (isDatabaseAvailable()) {
    $result = $conn->query("SELECT username, password FROM admin_users WHERE username = 'admin' LIMIT 1");
    if ($result && $result->num_rows > 0) {
        $user = $result->fetch_assoc();
        $test_password = 'Admin@123';
        
        if (password_verify($test_password, $user['password'])) {
            echo "<p class='pass'>✅ Password 'Admin@123' VERIFIES correctly!</p>";
        } else {
            echo "<p class='fail'>❌ Password 'Admin@123' does NOT verify!</p>";
            echo "<p>Stored hash: <code>" . substr($user['password'], 0, 30) . "...</code></p>";
            echo "<p>Hash length: " . strlen($user['password']) . " characters</p>";
        }
    } else {
        echo "<p class='fail'>❌ User 'admin' not found!</p>";
    }
}
echo "</div>";

// 4. Session check
echo "<div class='card'><h3>4. Session Status</h3>";
echo "<p>Session status: <code>" . session_status() . "</code> (0=disabled, 1=none, 2=active)</p>";
echo "<p>Session ID: <code>" . session_id() . "</code></p>";
echo "</div>";

// 5. Fix option
echo "<div class='card'><h3>5. Quick Fix</h3>";
echo "<p>If password verification failed, click below to reset the admin password:</p>";
echo "<form method='POST'>";
echo "<button type='submit' name='fix_password' style='padding:12px 24px;background:#0066ff;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:1rem;'>Reset Admin Password to 'Admin@123'</button>";
echo "</form>";

if (isset($_POST['fix_password'])) {
    $new_hash = password_hash('Admin@123', PASSWORD_DEFAULT);
    $stmt = $conn->prepare("UPDATE admin_users SET password = ? WHERE username = 'admin'");
    $stmt->bind_param("s", $new_hash);
    if ($stmt->execute()) {
        echo "<p class='pass'>✅ Password reset successfully! New hash: " . substr($new_hash, 0, 30) . "...</p>";
        echo "<p><strong>Now try logging in with:</strong><br>Username: <code>admin</code><br>Password: <code>Admin@123</code></p>";
    } else {
        echo "<p class='fail'>❌ Failed to reset password: " . $stmt->error . "</p>";
    }
    $stmt->close();
}
echo "</div>";

// 6. Create admin if not exists
echo "<div class='card'><h3>6. Create Admin User</h3>";
echo "<form method='POST'>";
echo "<button type='submit' name='create_admin' style='padding:12px 24px;background:#22c55e;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:1rem;'>Create/Reset Admin User</button>";
echo "</form>";

if (isset($_POST['create_admin'])) {
    $username = 'admin';
    $password_hash = password_hash('Admin@123', PASSWORD_DEFAULT);
    $email = 'sapcod.com@gmail.com';
    $full_name = 'SapCod Administrator';
    $role = 'super_admin';
    
    // Check if exists
    $check = $conn->query("SELECT id FROM admin_users WHERE username = 'admin'");
    if ($check->num_rows > 0) {
        $stmt = $conn->prepare("UPDATE admin_users SET password = ?, email = ?, full_name = ?, role = ?, is_active = 1 WHERE username = ?");
        $stmt->bind_param("sssss", $password_hash, $email, $full_name, $role, $username);
        echo "<p>Updating existing admin user...</p>";
    } else {
        $stmt = $conn->prepare("INSERT INTO admin_users (username, password, email, full_name, role, is_active) VALUES (?, ?, ?, ?, ?, 1)");
        $stmt->bind_param("sssss", $username, $password_hash, $email, $full_name, $role);
        echo "<p>Creating new admin user...</p>";
    }
    
    if ($stmt->execute()) {
        echo "<p class='pass'>✅ Admin user ready!</p>";
        echo "<p><strong>Login with:</strong><br>Username: <code>admin</code><br>Password: <code>Admin@123</code></p>";
    } else {
        echo "<p class='fail'>❌ Error: " . $stmt->error . "</p>";
    }
    $stmt->close();
}
echo "</div>";

echo "<p style='margin-top:20px;color:#ef4444;'><strong>⚠️ DELETE this file after use for security!</strong></p>";
?>