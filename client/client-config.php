<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once dirname(__DIR__) . '/config.php';

define('CLIENT_SESSION_TIMEOUT', 3600);

function isClientLoggedIn() {
    if (isset($_SESSION['client_id']) && isset($_SESSION['client_logged_in']) && $_SESSION['client_logged_in'] === true) {
        if (isset($_SESSION['client_last_activity']) && (time() - $_SESSION['client_last_activity'] > CLIENT_SESSION_TIMEOUT)) {
            clientLogout();
            return false;
        }
        $_SESSION['client_last_activity'] = time();
        return true;
    }
    return false;
}

function requireClientLogin() {
    if (!isClientLoggedIn()) {
        header('Location: index.php');
        exit;
    }
}

function clientLogout() {
    unset($_SESSION['client_id']);
    unset($_SESSION['client_logged_in']);
    unset($_SESSION['client_name']);
    unset($_SESSION['client_email']);
}

function generateOTP() {
    return str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
}

function sendOTPEmail($email, $otp) {
    $to = $email;
    $subject = "SapCod Client Portal - OTP Verification";
    $message = "
    <html>
    <body style='font-family:Arial,sans-serif;'>
        <div style='max-width:500px;margin:0 auto;padding:25px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;'>
            <h2 style='color:#0066ff;'>SapCod Client Portal</h2>
            <p>Your OTP for verification is:</p>
            <div style='background:#f8fafc;padding:20px;border-radius:10px;text-align:center;margin:15px 0;'>
                <span style='font-size:2rem;font-weight:800;color:#0066ff;letter-spacing:8px;'>{$otp}</span>
            </div>
            <p style='color:#888;font-size:0.85rem;'>This OTP is valid for 10 minutes. Do not share it with anyone.</p>
            <p style='color:#888;font-size:0.85rem;'>If you didn't request this, please ignore this email.</p>
        </div>
    </body>
    </html>";
    
    $headers = "MIME-Version: 1.0\r\nContent-type: text/html; charset=UTF-8\r\nFrom: SapCod Client Portal <noreply@sapcod.com>\r\n";
    return @mail($to, $subject, $message, $headers);
}

function getClientProjects($client_id) {
    global $conn;
    return $conn->query("SELECT * FROM client_projects WHERE client_id = {$client_id} ORDER BY created_at DESC");
}

function getClientPayments($client_id) {
    global $conn;
    return $conn->query("SELECT * FROM client_payments WHERE client_id = {$client_id} ORDER BY created_at DESC");
}

function getProjectProgress($project_id) {
    global $conn;
    $milestones = $conn->query("SELECT * FROM project_milestones WHERE project_id = {$project_id} ORDER BY sort_order ASC");
    $updates = $conn->query("SELECT * FROM project_updates WHERE project_id = {$project_id} AND is_visible_to_client = 1 ORDER BY created_at DESC LIMIT 10");
    return ['milestones' => $milestones, 'updates' => $updates];
}
?>