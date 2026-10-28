<?php
/**
 * SapCod - Reset Admin Password
 * Run once, then DELETE this file
 */

require_once 'admin-config.php';

if (!isDatabaseAvailable()) {
    die('Database connection failed.');
}

// ============================================
// SET YOUR NEW PASSWORD HERE
// ============================================
$username_to_reset = 'admin';           // Username to reset
$new_password = 'SapCod@2025!';         // New password

// Hash the new password
$hashed_password = password_hash($new_password, PASSWORD_DEFAULT);

// Update password
$stmt = $conn->prepare("UPDATE admin_users SET password = ? WHERE username = ?");
$stmt->bind_param("ss", $hashed_password, $username_to_reset);
$stmt->execute();

if ($stmt->affected_rows > 0) {
    echo "
    <div style='font-family:sans-serif;max-width:500px;margin:50px auto;padding:30px;background:#f0fdf4;border-radius:15px;border:2px solid #22c55e;text-align:center;'>
        <h2>✅ Password Reset Successfully!</h2>
        <p><strong>Username:</strong> {$username_to_reset}</p>
        <p><strong>New Password:</strong> {$new_password}</p>
        <p style='color:red;'><strong>⚠️ DELETE this file immediately!</strong></p>
        <a href='index.php' style='display:inline-block;padding:12px 25px;background:#0066ff;color:#fff;text-decoration:none;border-radius:8px;margin-top:10px;'>Go to Login</a>
    </div>";
} else {
    echo "<p style='color:red;'>User '{$username_to_reset}' not found.</p>";
}

$stmt->close();
$conn->close();
?>