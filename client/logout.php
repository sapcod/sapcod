<?php
/**
 * SapCod Client Portal - Logout
 */

// Start session
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Clear all client session variables
unset($_SESSION['client_id']);
unset($_SESSION['client_name']);
unset($_SESSION['client_email']);
unset($_SESSION['client_logged_in']);
unset($_SESSION['client_last_activity']);
unset($_SESSION['temp_client_id']);
unset($_SESSION['temp_client_email']);

// Destroy the session completely
$_SESSION = array();

// Delete session cookie
if (ini_get("session.use_cookies")) {
    $params = session_get_cookie_params();
    setcookie(
        session_name(),
        '',
        time() - 42000,
        $params["path"],
        $params["domain"],
        $params["secure"],
        $params["httponly"]
    );
}

// Destroy session
session_destroy();

// Redirect to login page with logout message
header('Location: index.php?msg=logged_out');
exit;
?>