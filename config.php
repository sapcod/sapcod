<?php
// SapCod Configuration File

// Start session only if not already started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Database Configuration - UPDATE THESE VALUES
define('DB_HOST', 'localhost');
define('DB_USER', 'credidrx_sapcod');      // Your MySQL username
define('DB_PASS', 'Sanju@~12345');          // Your MySQL password (leave empty if none)
define('DB_NAME', 'credidrx_sapcod');

// Site Configuration
define('SITE_NAME', 'SapCod');
define('SITE_URL', 'http://localhost/sapcod');  // Update to your URL
define('ADMIN_EMAIL', 'sapcod.com@gmail.com');
define('COMPANY_PHONE', '+91 98765 43210');
define('WHATSAPP_NUMBER', '919876543210');

// Create database connection
try {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    
    if ($conn->connect_error) {
        error_log("Database connection failed: " . $conn->connect_error);
        $conn = null;
    } else {
        $conn->set_charset("utf8mb4");
    }
} catch (Exception $e) {
    error_log("Database connection error: " . $e->getMessage());
    $conn = null;
}

// Function to check if database is available
function isDatabaseAvailable() {
    global $conn;
    return ($conn !== null && !$conn->connect_error);
}
?>