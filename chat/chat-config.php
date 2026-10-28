<?php
/**
 * SapCod Chat System - Complete Configuration
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once dirname(__DIR__) . '/config.php';

// Chat Settings
define('CHAT_POLLING_INTERVAL', 2000); // 2 seconds for near real-time
define('CHAT_ADMIN_POLLING', 2000);
define('CHAT_MAX_FILE_SIZE', 5242880);
define('CHAT_OFFLINE_EMAIL', 'sapcod.com@gmail.com');
define('CHAT_SESSION_TIMEOUT', 1800); // 30 minutes

// Business hours
define('BUSINESS_START_HOUR', 9);
define('BUSINESS_END_HOUR', 19);
define('BUSINESS_DAYS', [1, 2, 3, 4, 5, 6]);

// Generate visitor session
function getChatSessionId() {
    if (!isset($_SESSION['chat_session_id'])) {
        $_SESSION['chat_session_id'] = 'chat_' . bin2hex(random_bytes(16));
    }
    return $_SESSION['chat_session_id'];
}

// Check business hours
function isBusinessHours() {
    $now = new DateTime('now', new DateTimeZone('Asia/Kolkata'));
    $hour = (int)$now->format('G');
    $day = (int)$now->format('N');
    return in_array($day, BUSINESS_DAYS) && $hour >= BUSINESS_START_HOUR && $hour < BUSINESS_END_HOUR;
}

// Check if admin is online (override business hours)
function isAdminOnline() {
    global $conn;
    if (!isDatabaseAvailable()) return isBusinessHours();
    
    $result = $conn->query("SELECT setting_value FROM chat_settings WHERE setting_key = 'admin_online'");
    if ($result && $result->num_rows > 0) {
        $row = $result->fetch_assoc();
        if ($row['setting_value'] === 'force_online') return true;
        if ($row['setting_value'] === 'force_offline') return false;
    }
    return isBusinessHours();
}

function getVisitorInfo() {
    return [
        'ip' => $_SERVER['REMOTE_ADDR'] ?? 'Unknown',
        'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown',
        'page' => $_SERVER['HTTP_REFERER'] ?? 'Direct'
    ];
}

function isChatAdminLoggedIn() {
    return isset($_SESSION['admin_id']) && $_SESSION['admin_logged_in'] === true;
}
?>