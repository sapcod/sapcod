<?php
/**
 * SapCod - Contact Form Handler
 * Stores in MySQL and sends email notification
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

// Include database configuration
require_once 'config.php';

// Set response header
header('Content-Type: application/json');

// Allow only POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
    exit;
}

try {
    // Get and sanitize form data
    $name    = isset($_POST['name']) ? htmlspecialchars(trim($_POST['name']), ENT_QUOTES, 'UTF-8') : '';
    $email   = isset($_POST['email']) ? filter_var(trim($_POST['email']), FILTER_SANITIZE_EMAIL) : '';
    $phone   = isset($_POST['phone']) ? htmlspecialchars(trim($_POST['phone']), ENT_QUOTES, 'UTF-8') : '';
    $subject = isset($_POST['subject']) ? htmlspecialchars(trim($_POST['subject']), ENT_QUOTES, 'UTF-8') : '';
    $message = isset($_POST['message']) ? htmlspecialchars(trim($_POST['message']), ENT_QUOTES, 'UTF-8') : '';
    $ip_address = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';

    // Validation
    $errors = [];

    if (empty($name)) {
        $errors[] = 'Name is required';
    }
    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'A valid email address is required';
    }
    if (empty($message)) {
        $errors[] = 'Message is required';
    }

    if (!empty($errors)) {
        echo json_encode(['success' => false, 'message' => implode('. ', $errors)]);
        exit;
    }

    // Save to database if available
    $db_saved = false;
    if (isDatabaseAvailable()) {
        $stmt = $conn->prepare("INSERT INTO contact_inquiries (name, email, phone, subject, message, ip_address) VALUES (?, ?, ?, ?, ?, ?)");
        
        if ($stmt) {
            $stmt->bind_param("ssssss", $name, $email, $phone, $subject, $message, $ip_address);
            $db_saved = $stmt->execute();
            $inquiry_id = $stmt->insert_id;
            $stmt->close();
        } else {
            error_log("Contact form: Database prepare failed - " . $conn->error);
        }
    }

    // Send email notification
    $to = 'sapcod.com@gmail.com';
    $email_subject = "New Contact Inquiry from SapCod Website - " . ($subject ?: 'General Inquiry');
    
    $email_body = "
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; }
            .header { background: #0066ff; color: #fff; padding: 25px; text-align: center; }
            .header h2 { margin: 0; font-size: 1.3rem; }
            .body { padding: 25px; }
            .info-table { width: 100%; border-collapse: collapse; }
            .info-table td { padding: 10px; border-bottom: 1px solid #eee; }
            .info-table td:first-child { font-weight: bold; color: #333; width: 30%; }
            .message-box { background: #f8f9ff; padding: 15px; border-radius: 8px; border-left: 4px solid #0066ff; margin-top: 15px; }
            .footer { background: #fafafa; padding: 15px 25px; text-align: center; font-size: 0.8rem; color: #888; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h2>📬 New Contact Inquiry</h2>
                <p style='margin:5px 0 0;opacity:0.9;'>Received: " . date('F j, Y - g:i A') . "</p>
            </div>
            <div class='body'>
                <table class='info-table'>
                    <tr><td>Name</td><td><strong>{$name}</strong></td></tr>
                    <tr><td>Email</td><td>{$email}</td></tr>
                    <tr><td>Phone</td><td>" . ($phone ?: 'N/A') . "</td></tr>
                    <tr><td>Subject</td><td>" . ($subject ?: 'General Inquiry') . "</td></tr>
                </table>
                <div class='message-box'>
                    <p style='margin:0;line-height:1.6;'>{$message}</p>
                </div>
            </div>
            <div class='footer'>
                <p>IP: {$ip_address} | SapCod Website Contact Form</p>
            </div>
        </div>
    </body>
    </html>";

    $headers = "MIME-Version: 1.0\r\n";
    $headers .= "Content-type: text/html; charset=UTF-8\r\n";
    $headers .= "From: SapCod Website <noreply@sapcod.com>\r\n";
    $headers .= "Reply-To: {$name} <{$email}>\r\n";
    $headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";

    $mail_sent = @mail($to, $email_subject, $email_body, $headers);

    if (!$mail_sent) {
        error_log("Contact form: Email sending failed to {$to}");
    }

    // 🚀 AI Lead Automation Trigger (Gemini + Telegram Alert)
    $webhook_url = getenv('N8N_WEBHOOK_URL') ?: 'http://127.0.0.1:3000/api/contact';
    $ai_payload = json_encode([
        'name'    => $name,
        'email'   => $email,
        'phone'   => $phone,
        'subject' => $subject,
        'message' => $message,
    ]);

    if (function_exists('curl_init')) {
        $ch = curl_init($webhook_url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $ai_payload);
        curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
        curl_setopt($ch, CURLOPT_TIMEOUT, 3);
        @curl_exec($ch);
        @curl_close($ch);
    }

    echo json_encode([
        'success' => true,
        'message' => 'Thank you! Your message has been sent successfully. We will contact you soon.',
        'db_saved' => $db_saved,
        'email_sent' => $mail_sent
    ]);

} catch (Exception $e) {
    error_log("Contact form error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error. Please try again later.']);
}
?>