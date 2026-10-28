<?php
/**
 * SapCod Admin Panel Configuration
 */

// Start session only if not already started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Include main config
require_once dirname(__DIR__) . '/config.php';

// Admin settings
define('ADMIN_SESSION_TIMEOUT', 3600); // 1 hour
define('ITEMS_PER_PAGE', 15);

// Check if user is logged in
function isAdminLoggedIn() {
    if (isset($_SESSION['admin_id']) && isset($_SESSION['admin_logged_in']) && $_SESSION['admin_logged_in'] === true) {
        // Check session timeout
        if (isset($_SESSION['admin_last_activity']) && (time() - $_SESSION['admin_last_activity'] > ADMIN_SESSION_TIMEOUT)) {
            adminLogout();
            return false;
        }
        $_SESSION['admin_last_activity'] = time();
        return true;
    }
    return false;
}

// Require login
function requireAdminLogin() {
    if (!isAdminLoggedIn()) {
        header('Location: index.php');
        exit;
    }
}

// Admin logout
function adminLogout() {
    // Clear session
    $_SESSION = array();
    
    // Destroy session cookie
    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000,
            $params["path"], $params["domain"],
            $params["secure"], $params["httponly"]
        );
    }
    
    session_destroy();
}

// Log admin activity
function logAdminActivity($action, $description = '') {
    global $conn;
    if (!isDatabaseAvailable()) return;
    
    $admin_id = $_SESSION['admin_id'] ?? null;
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';
    
    try {
        $stmt = $conn->prepare("INSERT INTO admin_activity_log (admin_id, action, description, ip_address) VALUES (?, ?, ?, ?)");
        $stmt->bind_param("isss", $admin_id, $action, $description, $ip);
        $stmt->execute();
        $stmt->close();
    } catch (Exception $e) {
        error_log("Admin activity log error: " . $e->getMessage());
    }
}

// Get current admin info
function getCurrentAdmin() {
    global $conn;
    if (!isAdminLoggedIn() || !isDatabaseAvailable()) return null;
    
    $admin_id = $_SESSION['admin_id'];
    $result = $conn->query("SELECT * FROM admin_users WHERE id = {$admin_id}");
    return $result ? $result->fetch_assoc() : null;
}

// Get dashboard counts
function getDashboardCounts() {
    global $conn;
    if (!isDatabaseAvailable()) {
        return [
            'contacts' => 0, 'new_contacts' => 0,
            'quotes' => 0, 'new_quotes' => 0,
            'subscribers' => 0
        ];
    }
    
    return [
        'contacts' => $conn->query("SELECT COUNT(*) as count FROM contact_inquiries")->fetch_assoc()['count'] ?? 0,
        'new_contacts' => $conn->query("SELECT COUNT(*) as count FROM contact_inquiries WHERE status = 'new'")->fetch_assoc()['count'] ?? 0,
        'quotes' => $conn->query("SELECT COUNT(*) as count FROM quote_requests")->fetch_assoc()['count'] ?? 0,
        'new_quotes' => $conn->query("SELECT COUNT(*) as count FROM quote_requests WHERE status = 'new'")->fetch_assoc()['count'] ?? 0,
        'subscribers' => $conn->query("SELECT COUNT(*) as count FROM newsletter_subscribers WHERE status = 'active'")->fetch_assoc()['count'] ?? 0,
    ];
}

// Pagination helper
function getPagination($total, $current_page = 1) {
    $total_pages = ceil($total / ITEMS_PER_PAGE);
    $offset = ($current_page - 1) * ITEMS_PER_PAGE;
    
    return [
        'total' => $total,
        'total_pages' => $total_pages,
        'current_page' => $current_page,
        'offset' => $offset,
        'per_page' => ITEMS_PER_PAGE
    ];
}
?>