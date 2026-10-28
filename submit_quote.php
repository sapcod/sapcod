<?php
/**
 * SapCod - Quote Form Handler
 * Stores in MySQL and sends email notification
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

require_once 'config.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
    exit;
}

try {
    $full_name       = isset($_POST['full_name']) ? htmlspecialchars(trim($_POST['full_name']), ENT_QUOTES, 'UTF-8') : '';
    $company_name    = isset($_POST['company_name']) ? htmlspecialchars(trim($_POST['company_name']), ENT_QUOTES, 'UTF-8') : '';
    $email           = isset($_POST['email']) ? filter_var(trim($_POST['email']), FILTER_SANITIZE_EMAIL) : '';
    $phone           = isset($_POST['phone']) ? htmlspecialchars(trim($_POST['phone']), ENT_QUOTES, 'UTF-8') : '';
    $country         = isset($_POST['country']) ? htmlspecialchars(trim($_POST['country']), ENT_QUOTES, 'UTF-8') : '';
    $service_type    = isset($_POST['service_type']) ? htmlspecialchars(trim($_POST['service_type']), ENT_QUOTES, 'UTF-8') : '';
    $project_details = isset($_POST['project_details']) ? htmlspecialchars(trim($_POST['project_details']), ENT_QUOTES, 'UTF-8') : '';
    $budget_range    = isset($_POST['budget_range']) ? htmlspecialchars(trim($_POST['budget_range']), ENT_QUOTES, 'UTF-8') : '';
    $timeline        = isset($_POST['timeline']) ? htmlspecialchars(trim($_POST['timeline']), ENT_QUOTES, 'UTF-8') : '';
    $referral_source = isset($_POST['referral_source']) ? htmlspecialchars(trim($_POST['referral_source']), ENT_QUOTES, 'UTF-8') : '';
    $ip_address      = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';

    // Validation
    $errors = [];
    if (empty($full_name)) $errors[] = 'Full name is required';
    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'A valid email address is required';
    if (empty($phone)) $errors[] = 'Phone number is required';
    if (empty($service_type)) $errors[] = 'Please select a service type';
    if (empty($project_details)) $errors[] = 'Project details are required';

    if (!empty($errors)) {
        echo json_encode(['success' => false, 'message' => implode('. ', $errors)]);
        exit;
    }

    // Service type labels
    $service_labels = [
        'website'   => 'Website Development',
        'program'   => 'Program Development',
        'trading'   => 'Auto Trading Strategy',
        'branding'  => 'Branding Solutions',
        'ai'        => 'AI Integration',
        'marketing' => 'SEO & Digital Marketing',
        'other'     => 'Other Services'
    ];
    $service_display = $service_labels[$service_type] ?? $service_type;

    // Save to database if available
    $db_saved = false;
    if (isDatabaseAvailable()) {
        $stmt = $conn->prepare("INSERT INTO quote_requests (full_name, company_name, email, phone, country, service_type, project_details, budget_range, timeline, referral_source, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        
        if ($stmt) {
            $stmt->bind_param("sssssssssss", $full_name, $company_name, $email, $phone, $country, $service_display, $project_details, $budget_range, $timeline, $referral_source, $ip_address);
            $db_saved = $stmt->execute();
            $quote_id = $stmt->insert_id;
            $stmt->close();
        }
    }

    // Send email
    $to = 'sapcod.com@gmail.com';
    $email_subject = "New Quote Request - {$service_display} from {$full_name}";
    
    $email_body = "
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px; }
            .container { max-width: 650px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; }
            .header { background: linear-gradient(135deg, #0066ff, #0044cc); color: #fff; padding: 25px; text-align: center; }
            .header h2 { margin: 0; font-size: 1.3rem; }
            .body { padding: 25px; }
            .section-title { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1.5px; color: #0066ff; font-weight: 700; margin: 20px 0 10px; padding-bottom: 5px; border-bottom: 2px solid #0066ff; }
            .info-table { width: 100%; border-collapse: collapse; }
            .info-table td { padding: 10px; border-bottom: 1px solid #eee; }
            .info-table td:first-child { font-weight: bold; color: #333; width: 35%; }
            .project-box { background: #f8f9ff; padding: 15px; border-radius: 8px; border-left: 4px solid #0066ff; margin-top: 10px; }
            .footer { background: #fafafa; padding: 15px 25px; text-align: center; font-size: 0.8rem; color: #888; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h2>🚀 New Quote Request</h2>
                <p style='margin:5px 0 0;opacity:0.9;'>Received: " . date('F j, Y - g:i A') . "</p>
            </div>
            <div class='body'>
                <div class='section-title'>👤 Client Information</div>
                <table class='info-table'>
                    <tr><td>Full Name</td><td><strong>{$full_name}</strong></td></tr>
                    <tr><td>Company</td><td>" . ($company_name ?: 'N/A') . "</td></tr>
                    <tr><td>Email</td><td>{$email}</td></tr>
                    <tr><td>Phone</td><td>{$phone}</td></tr>
                    <tr><td>Country</td><td>" . ($country ?: 'N/A') . "</td></tr>
                </table>
                <div class='section-title'>📋 Project Details</div>
                <table class='info-table'>
                    <tr><td>Service</td><td><strong>{$service_display}</strong></td></tr>
                    <tr><td>Budget</td><td>" . ($budget_range ?: 'N/A') . "</td></tr>
                    <tr><td>Timeline</td><td>" . ($timeline ?: 'N/A') . "</td></tr>
                    <tr><td>Source</td><td>" . ($referral_source ?: 'N/A') . "</td></tr>
                </table>
                <div class='section-title'>📝 Project Description</div>
                <div class='project-box'>
                    <p style='margin:0;line-height:1.6;'>{$project_details}</p>
                </div>
            </div>
            <div class='footer'>
                <p>IP: {$ip_address} | SapCod Quote Form</p>
            </div>
        </div>
    </body>
    </html>";

    $headers = "MIME-Version: 1.0\r\n";
    $headers .= "Content-type: text/html; charset=UTF-8\r\n";
    $headers .= "From: SapCod Quotes <noreply@sapcod.com>\r\n";
    $headers .= "Reply-To: {$full_name} <{$email}>\r\n";

    $mail_sent = @mail($to, $email_subject, $email_body, $headers);

    // 🚀 AI Lead Automation Trigger (Google Gemini 2.0 Flash + Telegram Alert + Gmail Draft)
    $webhook_url = getenv('N8N_WEBHOOK_URL') ?: 'http://127.0.0.1:3000/api/quote';
    $ai_payload = json_encode([
        'fullName'        => $full_name,
        'companyName'     => $company_name,
        'email'           => $email,
        'phone'           => $phone,
        'country'         => $country,
        'serviceCategory' => $service_display,
        'projectDetails'  => $project_details,
        'budgetRange'     => $budget_range,
        'timeline'        => $timeline,
        'referralSource'  => $referral_source,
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
        'message' => 'Thank you! Your quote request has been submitted. Our AI has generated your proposal roadmap and our team will contact you within 24 hours.',
        'db_saved' => $db_saved,
        'email_sent' => $mail_sent
    ]);

} catch (Exception $e) {
    error_log("Quote form error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error. Please try again later.']);
}
?>