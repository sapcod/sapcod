<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();
$page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$tab = $_GET['tab'] ?? 'active'; // active, offline, all
$search = $_GET['search'] ?? '';

// Build query based on tab
$where = [];
if ($tab === 'active') {
    $where[] = "status = 'active'";
} elseif ($tab === 'closed') {
    $where[] = "status = 'closed'";
} elseif ($tab === 'offline_msg') {
    // For offline messages table
} else {
    // All sessions
}

if (!empty($search)) {
    $search_term = $conn->real_escape_string($search);
    if ($tab === 'offline_msg') {
        $where_offline[] = "(visitor_name LIKE '%{$search_term}%' OR visitor_email LIKE '%{$search_term}%' OR message LIKE '%{$search_term}%')";
    } else {
        $where[] = "(visitor_name LIKE '%{$search_term}%' OR visitor_email LIKE '%{$search_term}%' OR current_page LIKE '%{$search_term}%')";
    }
}

$where_clause = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

// Get chat sessions
$sessions = $conn->query("SELECT * FROM chat_sessions {$where_clause} ORDER BY last_activity DESC");

// Get offline messages
$offline_where = !empty($where_offline) ? 'WHERE ' . implode(' AND ', $where_offline) : '';
$offline_messages = $conn->query("SELECT * FROM chat_offline_messages {$offline_where} ORDER BY created_at DESC");

// Get counts
$active_sessions = $conn->query("SELECT COUNT(*) as count FROM chat_sessions WHERE status = 'active'")->fetch_assoc()['count'];
$closed_sessions = $conn->query("SELECT COUNT(*) as count FROM chat_sessions WHERE status = 'closed'")->fetch_assoc()['count'];
$unread_offline = $conn->query("SELECT COUNT(*) as count FROM chat_offline_messages WHERE is_read = 0")->fetch_assoc()['count'];
$total_sessions = $conn->query("SELECT COUNT(*) as count FROM chat_sessions")->fetch_assoc()['count'];
$total_messages = $conn->query("SELECT COUNT(*) as count FROM chat_messages")->fetch_assoc()['count'];

// Handle mark offline message as read
if (isset($_GET['mark_read']) && isset($_GET['msg_id'])) {
    $msg_id = intval($_GET['msg_id']);
    $conn->query("UPDATE chat_offline_messages SET is_read = 1 WHERE id = {$msg_id}");
    header('Location: chat.php?tab=offline_msg&msg=marked_read');
    exit;
}

// Handle delete offline message
if (isset($_GET['delete_offline']) && isset($_GET['msg_id'])) {
    $msg_id = intval($_GET['msg_id']);
    $conn->query("DELETE FROM chat_offline_messages WHERE id = {$msg_id}");
    logAdminActivity('delete_offline_msg', "Deleted offline message #{$msg_id}");
    header('Location: chat.php?tab=offline_msg&msg=deleted');
    exit;
}

// Handle close session
if (isset($_GET['close_session']) && isset($_GET['session_id'])) {
    $session_id = $conn->real_escape_string($_GET['session_id']);
    $conn->query("UPDATE chat_sessions SET status = 'closed' WHERE session_id = '{$session_id}'");
    logAdminActivity('close_chat', "Closed chat session: {$session_id}");
    header('Location: chat.php?msg=session_closed');
    exit;
}

// Handle delete session
if (isset($_GET['delete_session']) && isset($_GET['session_id'])) {
    $session_id = $conn->real_escape_string($_GET['session_id']);
    $conn->query("DELETE FROM chat_messages WHERE session_id = '{$session_id}'");
    $conn->query("DELETE FROM chat_sessions WHERE session_id = '{$session_id}'");
    logAdminActivity('delete_chat', "Deleted chat session: {$session_id}");
    header('Location: chat.php?msg=session_deleted');
    exit;
}

// Handle send reply (for offline messages)
if (isset($_POST['reply_offline'])) {
    $msg_id = intval($_POST['msg_id']);
    $reply_message = trim($_POST['reply_message'] ?? '');
    
    if (!empty($reply_message)) {
        // Get original message details
        $orig = $conn->query("SELECT * FROM chat_offline_messages WHERE id = {$msg_id}")->fetch_assoc();
        
        if ($orig) {
            // Send email reply
            $to = $orig['visitor_email'];
            $subject = "Re: Your message to SapCod";
            $body = "
                <html>
                <body style='font-family: Arial, sans-serif;'>
                    <div style='max-width:600px;margin:0 auto;padding:20px;'>
                        <h2 style='color:#0066ff;'>SapCod Support</h2>
                        <p>Dear {$orig['visitor_name']},</p>
                        <p>Thank you for reaching out to SapCod. Here is our response:</p>
                        <div style='background:#f8f9ff;padding:15px;border-radius:10px;border-left:4px solid #0066ff;margin:15px 0;'>
                            " . nl2br(htmlspecialchars($reply_message)) . "
                        </div>
                        <p>If you have any further questions, please don't hesitate to contact us.</p>
                        <p>Best regards,<br><strong>SapCod Team</strong></p>
                        <p style='font-size:0.8rem;color:#888;'>
                            📧 sapcod.com@gmail.com | 📱 +91 98765 43210
                        </p>
                    </div>
                </body>
                </html>
            ";
            
            $headers = "MIME-Version: 1.0\r\n";
            $headers .= "Content-type: text/html; charset=UTF-8\r\n";
            $headers .= "From: SapCod Support <sapcod.com@gmail.com>\r\n";
            $headers .= "Reply-To: sapcod.com@gmail.com\r\n";
            
            if (@mail($to, $subject, $body, $headers)) {
                $conn->query("UPDATE chat_offline_messages SET is_read = 1, replied_at = NOW() WHERE id = {$msg_id}");
                $success_msg = "Reply sent to {$orig['visitor_email']} successfully!";
            } else {
                $error_msg = "Failed to send email. Please try again.";
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chat Management - SapCod Admin</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="admin-styles.css">
    <style>
        /* Stats */
        .stats-row {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 15px;
            margin-bottom: 25px;
        }
        .stat-card {
            background: #fff;
            border-radius: 14px;
            padding: 20px;
            border: 1px solid #e2e8f0;
            text-align: center;
            transition: all 0.3s;
            cursor: pointer;
            text-decoration: none;
            color: inherit;
            display: block;
        }
        .stat-card:hover {
            transform: translateY(-3px);
            box-shadow: 0 10px 30px rgba(0,0,0,0.06);
        }
        .stat-card.active {
            border-color: #0066ff;
            background: #eff6ff;
        }
        .stat-icon {
            font-size: 1.8rem;
            margin-bottom: 8px;
            display: block;
        }
        .stat-num {
            font-size: 1.6rem;
            font-weight: 800;
            color: #1a1a2e;
        }
        .stat-lbl {
            font-size: 0.75rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #888;
            margin-top: 3px;
        }
        
        /* Tabs */
        .tabs {
            display: flex;
            gap: 5px;
            margin-bottom: 25px;
            background: #fff;
            padding: 5px;
            border-radius: 14px;
            border: 1px solid #e2e8f0;
        }
        .tab-link {
            padding: 12px 24px;
            border-radius: 10px;
            text-decoration: none;
            color: #64748b;
            font-weight: 600;
            font-size: 0.88rem;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .tab-link:hover {
            color: #0066ff;
            background: rgba(0,102,255,0.05);
        }
        .tab-link.active {
            background: #0066ff;
            color: #fff;
        }
        .tab-badge {
            background: rgba(255,255,255,0.3);
            padding: 2px 8px;
            border-radius: 10px;
            font-size: 0.7rem;
        }
        .tab-link:not(.active) .tab-badge {
            background: #fee2e2;
            color: #dc2626;
        }
        
        /* Filters */
        .filters-bar {
            background: #fff;
            padding: 15px 20px;
            border-radius: 12px;
            margin-bottom: 20px;
            border: 1px solid #e2e8f0;
        }
        .filter-form {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            align-items: center;
        }
        .filter-form input {
            flex: 1;
            min-width: 200px;
            padding: 10px 14px;
            border: 1.5px solid #e2e8f0;
            border-radius: 10px;
            font-size: 0.88rem;
            font-family: inherit;
        }
        
        /* Buttons */
        .btn {
            padding: 10px 20px;
            border-radius: 10px;
            border: none;
            cursor: pointer;
            font-weight: 600;
            font-size: 0.85rem;
            font-family: inherit;
            transition: all 0.2s;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            text-decoration: none;
        }
        .btn-primary { background: #0066ff; color: #fff; }
        .btn-primary:hover { background: #0052cc; }
        .btn-outline { background: #fff; color: #0066ff; border: 1.5px solid #0066ff; }
        .btn-outline:hover { background: #0066ff; color: #fff; }
        .btn-success { background: #22c55e; color: #fff; }
        .btn-danger { background: #ef4444; color: #fff; }
        .btn-warning { background: #f59e0b; color: #fff; }
        .btn-sm { padding: 6px 14px; font-size: 0.78rem; }
        .btn-xs { padding: 4px 10px; font-size: 0.7rem; border-radius: 6px; }
        
        /* Cards */
        .sessions-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
            gap: 20px;
        }
        .session-card {
            background: #fff;
            border-radius: 16px;
            border: 1px solid #e2e8f0;
            overflow: hidden;
            transition: all 0.3s;
        }
        .session-card:hover {
            box-shadow: 0 10px 30px rgba(0,0,0,0.06);
            border-color: rgba(0,102,255,0.2);
        }
        .session-header {
            padding: 18px 20px;
            border-bottom: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #f8fafc;
        }
        .session-header h4 {
            font-size: 0.95rem;
            font-weight: 700;
            color: #1a1a2e;
        }
        .session-header .session-time {
            font-size: 0.75rem;
            color: #888;
        }
        .session-body {
            padding: 15px 20px;
        }
        .session-info {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 15px;
        }
        .session-info-item {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.82rem;
            color: #64748b;
        }
        .session-info-item i {
            width: 16px;
            color: #0066ff;
            text-align: center;
        }
        .session-info-item a {
            color: #0066ff;
            text-decoration: none;
        }
        .message-preview {
            background: #f8fafc;
            border-radius: 10px;
            padding: 12px;
            font-size: 0.82rem;
            color: #555;
            line-height: 1.5;
            max-height: 80px;
            overflow: hidden;
            margin-bottom: 12px;
            border-left: 3px solid #0066ff;
        }
        .session-actions {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
        }
        
        /* Offline Messages */
        .offline-table {
            width: 100%;
            border-collapse: collapse;
            background: #fff;
            border-radius: 12px;
            overflow: hidden;
            border: 1px solid #e2e8f0;
        }
        .offline-table th {
            background: #f8fafc;
            padding: 14px 15px;
            text-align: left;
            font-size: 0.78rem;
            font-weight: 700;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border-bottom: 2px solid #e2e8f0;
        }
        .offline-table td {
            padding: 12px 15px;
            border-bottom: 1px solid #f1f5f9;
            font-size: 0.88rem;
            color: #334155;
        }
        .offline-table tr:hover {
            background: #f8fafc;
        }
        .offline-table tr.unread {
            background: #eff6ff;
        }
        
        /* Badges */
        .badge {
            display: inline-block;
            padding: 4px 10px;
            border-radius: 20px;
            font-size: 0.7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .badge-active { background: #d1fae5; color: #065f46; }
        .badge-closed { background: #e2e8f0; color: #64748b; }
        .badge-waiting { background: #fef3c7; color: #b45309; }
        .badge-read { background: #d1fae5; color: #065f46; }
        .badge-unread { background: #dbeafe; color: #1d4ed8; }
        
        /* Alerts */
        .alert {
            padding: 14px 18px;
            border-radius: 10px;
            margin-bottom: 20px;
            font-size: 0.9rem;
            font-weight: 500;
        }
        .alert-success { background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0; }
        .alert-error { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
        
        /* Modal */
        .modal {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 1000;
            align-items: center;
            justify-content: center;
        }
        .modal.active { display: flex; }
        .modal-content {
            background: #fff;
            border-radius: 16px;
            padding: 30px;
            max-width: 700px;
            width: 90%;
            max-height: 80vh;
            overflow-y: auto;
            position: relative;
        }
        .modal-close {
            position: absolute;
            top: 12px;
            right: 12px;
            font-size: 1.3rem;
            cursor: pointer;
            color: #888;
            background: none;
            border: none;
        }
        
        /* Chat messages in modal */
        .chat-conversation {
            display: flex;
            flex-direction: column;
            gap: 12px;
            max-height: 400px;
            overflow-y: auto;
            padding: 10px;
            background: #f8fafc;
            border-radius: 12px;
        }
        .chat-msg {
            display: flex;
            gap: 8px;
            max-width: 80%;
        }
        .chat-msg.visitor {
            align-self: flex-end;
            flex-direction: row-reverse;
        }
        .chat-msg.bot,
        .chat-msg.admin {
            align-self: flex-start;
        }
        .msg-bubble {
            padding: 10px 14px;
            border-radius: 14px;
            font-size: 0.85rem;
            line-height: 1.5;
        }
        .chat-msg.visitor .msg-bubble {
            background: #0066ff;
            color: #fff;
            border-bottom-right-radius: 4px;
        }
        .chat-msg.bot .msg-bubble,
        .chat-msg.admin .msg-bubble {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-bottom-left-radius: 4px;
        }
        .msg-time {
            font-size: 0.65rem;
            color: #888;
            margin-top: 3px;
        }
        
        /* Reply form */
        .reply-form {
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
        }
        .reply-form textarea {
            width: 100%;
            padding: 12px;
            border-radius: 10px;
            border: 1.5px solid #e2e8f0;
            font-family: inherit;
            font-size: 0.88rem;
            resize: vertical;
            min-height: 80px;
        }
        
        @media (max-width: 1024px) {
            .stats-row { grid-template-columns: repeat(3, 1fr); }
            .sessions-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 768px) {
            .stats-row { grid-template-columns: repeat(2, 1fr); }
            .tabs { flex-wrap: wrap; }
            .tab-link { flex: 1; justify-content: center; font-size: 0.8rem; }
        }
    </style>
</head>
<body>
    <div class="admin-wrapper">
        <?php include 'sidebar.php'; ?>
        
        <div class="admin-main">
            <div class="admin-topbar">
                <button class="menu-toggle" id="menuToggle"><i class="fas fa-bars"></i></button>
                <div class="topbar-right">
                    <span class="admin-name"><i class="fas fa-user-circle"></i> <?php echo htmlspecialchars($admin['full_name']); ?></span>
                    <a href="logout.php" class="logout-btn"><i class="fas fa-sign-out-alt"></i> Logout</a>
                </div>
            </div>
            
            <div class="admin-content">
                <!-- Page Header -->
                <div class="page-header">
                    <div>
                        <h2 class="page-title"><i class="fas fa-comments"></i> Chat Management</h2>
                        <p style="color:#888;font-size:0.9rem;">Manage live chat sessions and respond to offline messages</p>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
                        <i class="fas fa-sync-alt"></i> Refresh
                    </button>
                </div>
                
                <!-- Messages -->
                <?php if (isset($success_msg)): ?>
                    <div class="alert alert-success">✅ <?php echo $success_msg; ?></div>
                <?php endif; ?>
                <?php if (isset($error_msg)): ?>
                    <div class="alert alert-error">❌ <?php echo $error_msg; ?></div>
                <?php endif; ?>
                <?php if (isset($_GET['msg'])): ?>
                    <?php if ($_GET['msg'] === 'session_closed'): ?>
                        <div class="alert alert-success">✅ Chat session closed successfully.</div>
                    <?php elseif ($_GET['msg'] === 'session_deleted'): ?>
                        <div class="alert alert-success">✅ Chat session deleted successfully.</div>
                    <?php elseif ($_GET['msg'] === 'marked_read'): ?>
                        <div class="alert alert-success">✅ Message marked as read.</div>
                    <?php elseif ($_GET['msg'] === 'deleted'): ?>
                        <div class="alert alert-success">✅ Offline message deleted.</div>
                    <?php endif; ?>
                <?php endif; ?>
                
                <!-- Stats -->
                <div class="stats-row">
                    <a href="?tab=active" class="stat-card <?php echo $tab === 'active' ? 'active' : ''; ?>">
                        <span class="stat-icon">💬</span>
                        <div class="stat-num"><?php echo $active_sessions; ?></div>
                        <div class="stat-lbl">Active Chats</div>
                    </a>
                    <a href="?tab=offline_msg" class="stat-card <?php echo $tab === 'offline_msg' ? 'active' : ''; ?>">
                        <span class="stat-icon">📩</span>
                        <div class="stat-num"><?php echo $unread_offline; ?></div>
                        <div class="stat-lbl">Unread Offline</div>
                    </a>
                    <a href="?tab=closed" class="stat-card <?php echo $tab === 'closed' ? 'active' : ''; ?>">
                        <span class="stat-icon">📁</span>
                        <div class="stat-num"><?php echo $closed_sessions; ?></div>
                        <div class="stat-lbl">Closed Chats</div>
                    </a>
                    <a href="?tab=all" class="stat-card <?php echo $tab === 'all' ? 'active' : ''; ?>">
                        <span class="stat-icon">📊</span>
                        <div class="stat-num"><?php echo $total_sessions; ?></div>
                        <div class="stat-lbl">Total Sessions</div>
                    </a>
                    <div class="stat-card">
                        <span class="stat-icon">💭</span>
                        <div class="stat-num"><?php echo $total_messages; ?></div>
                        <div class="stat-lbl">Total Messages</div>
                    </div>
                </div>
                
                <!-- Tabs -->
                <div class="tabs">
                    <a href="?tab=active" class="tab-link <?php echo $tab === 'active' ? 'active' : ''; ?>">
                        <i class="fas fa-comments"></i> Active Sessions
                        <span class="tab-badge"><?php echo $active_sessions; ?></span>
                    </a>
                    <a href="?tab=offline_msg" class="tab-link <?php echo $tab === 'offline_msg' ? 'active' : ''; ?>">
                        <i class="fas fa-envelope"></i> Offline Messages
                        <span class="tab-badge"><?php echo $unread_offline; ?></span>
                    </a>
                    <a href="?tab=closed" class="tab-link <?php echo $tab === 'closed' ? 'active' : ''; ?>">
                        <i class="fas fa-archive"></i> Closed Sessions
                    </a>
                    <a href="?tab=all" class="tab-link <?php echo $tab === 'all' ? 'active' : ''; ?>">
                        <i class="fas fa-list"></i> All Sessions
                    </a>
                </div>
                
                <!-- Filters -->
                <div class="filters-bar">
                    <form method="GET" class="filter-form">
                        <input type="hidden" name="tab" value="<?php echo $tab; ?>">
                        <input type="text" name="search" placeholder="🔍 Search by name, email, or message content..." value="<?php echo htmlspecialchars($search); ?>">
                        <button type="submit" class="btn btn-primary btn-sm">Search</button>
                        <a href="chat.php?tab=<?php echo $tab; ?>" class="btn btn-outline btn-sm">Reset</a>
                    </form>
                </div>
                
                <!-- Chat Sessions (Active, Closed, All) -->
                <?php if ($tab !== 'offline_msg'): ?>
                    <?php if ($sessions->num_rows > 0): ?>
                        <div class="sessions-grid">
                            <?php while($session = $sessions->fetch_assoc()): 
                                // Get last message
                                $last_msg = $conn->query("SELECT message, sender_type, created_at FROM chat_messages WHERE session_id = '{$session['session_id']}' ORDER BY id DESC LIMIT 1")->fetch_assoc();
                                
                                // Get message count
                                $msg_count = $conn->query("SELECT COUNT(*) as count FROM chat_messages WHERE session_id = '{$session['session_id']}'")->fetch_assoc()['count'];
                            ?>
                            <div class="session-card">
                                <div class="session-header">
                                    <div>
                                        <h4><?php echo htmlspecialchars($session['visitor_name']); ?></h4>
                                        <span class="session-time">
                                            <?php echo date('M d, Y h:i A', strtotime($session['last_activity'])); ?>
                                        </span>
                                    </div>
                                    <span class="badge badge-<?php echo $session['status']; ?>">
                                        <?php echo ucfirst($session['status']); ?>
                                    </span>
                                </div>
                                <div class="session-body">
                                    <div class="session-info">
                                        <?php if (!empty($session['visitor_email'])): ?>
                                        <div class="session-info-item">
                                            <i class="fas fa-envelope"></i>
                                            <a href="mailto:<?php echo htmlspecialchars($session['visitor_email']); ?>">
                                                <?php echo htmlspecialchars($session['visitor_email']); ?>
                                            </a>
                                        </div>
                                        <?php endif; ?>
                                        <?php if (!empty($session['visitor_phone'])): ?>
                                        <div class="session-info-item">
                                            <i class="fas fa-phone"></i>
                                            <?php echo htmlspecialchars($session['visitor_phone']); ?>
                                        </div>
                                        <?php endif; ?>
                                        <div class="session-info-item">
                                            <i class="fas fa-globe"></i>
                                            <?php echo htmlspecialchars($session['ip_address'] ?? 'Unknown IP'); ?>
                                        </div>
                                        <div class="session-info-item">
                                            <i class="fas fa-comment"></i>
                                            <strong><?php echo $msg_count; ?></strong> messages
                                        </div>
                                    </div>
                                    
                                    <?php if ($last_msg): ?>
                                    <div class="message-preview">
                                        <strong><?php echo ucfirst($last_msg['sender_type']); ?>:</strong>
                                        <?php echo htmlspecialchars(substr($last_msg['message'], 0, 100)); ?>...
                                    </div>
                                    <?php endif; ?>
                                    
                                    <div class="session-actions">
                                        <button class="btn btn-primary btn-sm" onclick="viewConversation('<?php echo $session['session_id']; ?>')">
                                            <i class="fas fa-eye"></i> View Chat
                                        </button>
                                        <a href="mailto:<?php echo htmlspecialchars($session['visitor_email']); ?>" class="btn btn-outline btn-sm">
                                            <i class="fas fa-reply"></i> Email
                                        </a>
                                        <?php if ($session['status'] === 'active'): ?>
                                        <a href="?close_session=1&session_id=<?php echo $session['session_id']; ?>&tab=<?php echo $tab; ?>" class="btn btn-warning btn-sm" onclick="return confirm('Close this chat session?')">
                                            <i class="fas fa-times"></i> Close
                                        </a>
                                        <?php endif; ?>
                                        <a href="?delete_session=1&session_id=<?php echo $session['session_id']; ?>&tab=<?php echo $tab; ?>" class="btn btn-danger btn-sm" onclick="return confirm('Delete this entire chat session? This cannot be undone.')">
                                            <i class="fas fa-trash"></i> Delete
                                        </a>
                                    </div>
                                </div>
                            </div>
                            <?php endwhile; ?>
                        </div>
                    <?php else: ?>
                        <div style="text-align:center;padding:60px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
                            <i class="fas fa-comments" style="font-size:3.5rem;color:#ccc;display:block;margin-bottom:15px;"></i>
                            <p style="color:#888;font-size:1rem;">No chat sessions found</p>
                            <p style="color:#aaa;font-size:0.85rem;">
                                <?php echo $tab === 'active' ? 'No active chat sessions at the moment.' : 'Try switching to another tab.'; ?>
                            </p>
                        </div>
                    <?php endif; ?>
                <?php endif; ?>
                
                <!-- Offline Messages Tab -->
                <?php if ($tab === 'offline_msg'): ?>
                    <?php if ($offline_messages->num_rows > 0): ?>
                        <div class="table-container">
                            <table class="offline-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Message</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php while($msg = $offline_messages->fetch_assoc()): ?>
                                    <tr class="<?php echo $msg['is_read'] ? '' : 'unread'; ?>">
                                        <td><strong>#<?php echo $msg['id']; ?></strong></td>
                                        <td><?php echo htmlspecialchars($msg['visitor_name']); ?></td>
                                        <td>
                                            <a href="mailto:<?php echo htmlspecialchars($msg['visitor_email']); ?>">
                                                <?php echo htmlspecialchars($msg['visitor_email']); ?>
                                            </a>
                                        </td>
                                        <td><?php echo htmlspecialchars($msg['visitor_phone'] ?: '-'); ?></td>
                                        <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                                            <?php echo htmlspecialchars(substr($msg['message'], 0, 60)); ?>...
                                        </td>
                                        <td><small><?php echo date('M d, Y h:i A', strtotime($msg['created_at'])); ?></small></td>
                                        <td>
                                            <span class="badge badge-<?php echo $msg['is_read'] ? 'read' : 'unread'; ?>">
                                                <?php echo $msg['is_read'] ? 'Read' : 'Unread'; ?>
                                            </span>
                                            <?php if ($msg['replied_at']): ?>
                                                <br><small style="color:#22c55e;">Replied</small>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <div style="display:flex;gap:5px;">
                                                <button class="btn btn-primary btn-xs" onclick="viewOfflineMsg(<?php echo $msg['id']; ?>)">
                                                    <i class="fas fa-eye"></i> View
                                                </button>
                                                <?php if (!$msg['is_read']): ?>
                                                <a href="?mark_read=1&msg_id=<?php echo $msg['id']; ?>&tab=offline_msg" class="btn btn-success btn-xs">
                                                    <i class="fas fa-check"></i> Read
                                                </a>
                                                <?php endif; ?>
                                                <a href="?delete_offline=1&msg_id=<?php echo $msg['id']; ?>&tab=offline_msg" class="btn btn-danger btn-xs" onclick="return confirm('Delete this message?')">
                                                    <i class="fas fa-trash"></i>
                                                </a>
                                            </div>
                                        </td>
                                    </tr>
                                    <?php endwhile; ?>
                                </tbody>
                            </table>
                        </div>
                    <?php else: ?>
                        <div style="text-align:center;padding:60px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
                            <i class="fas fa-envelope-open" style="font-size:3.5rem;color:#ccc;display:block;margin-bottom:15px;"></i>
                            <p style="color:#888;font-size:1rem;">No offline messages</p>
                            <p style="color:#aaa;font-size:0.85rem;">Offline messages appear when visitors chat outside business hours.</p>
                        </div>
                    <?php endif; ?>
                <?php endif; ?>
                
            </div>
        </div>
    </div>
    
    <!-- View Conversation Modal -->
    <div class="modal" id="conversationModal">
        <div class="modal-content">
            <button class="modal-close" onclick="closeModal('conversationModal')">&times;</button>
            <h3 style="margin-bottom:15px;"><i class="fas fa-comments"></i> Chat Conversation</h3>
            <div class="chat-conversation" id="conversationContent">
                <p style="text-align:center;color:#888;">Loading...</p>
            </div>
        </div>
    </div>
    
    <!-- View Offline Message Modal -->
    <div class="modal" id="offlineMsgModal">
        <div class="modal-content">
            <button class="modal-close" onclick="closeModal('offlineMsgModal')">&times;</button>
            <div id="offlineMsgContent"></div>
        </div>
    </div>
    
    <script src="admin-scripts.js"></script>
    <script>
        // View conversation
        function viewConversation(sessionId) {
            const modal = document.getElementById('conversationModal');
            const content = document.getElementById('conversationContent');
            
            modal.classList.add('active');
            content.innerHTML = '<p style="text-align:center;color:#888;">Loading conversation...</p>';
            
            fetch('ajax/get-conversation.php?session_id=' + sessionId)
                .then(res => res.text())
                .then(html => {
                    content.innerHTML = html;
                    // Scroll to bottom
                    content.scrollTop = content.scrollHeight;
                })
                .catch(() => {
                    content.innerHTML = '<p style="color:red;">Error loading conversation.</p>';
                });
        }
        
        // View offline message
        function viewOfflineMsg(msgId) {
            const modal = document.getElementById('offlineMsgModal');
            const content = document.getElementById('offlineMsgContent');
            
            modal.classList.add('active');
            content.innerHTML = '<p style="text-align:center;color:#888;">Loading...</p>';
            
            fetch('ajax/get-offline-msg.php?id=' + msgId)
                .then(res => res.text())
                .then(html => {
                    content.innerHTML = html;
                })
                .catch(() => {
                    content.innerHTML = '<p style="color:red;">Error loading message.</p>';
                });
        }
        
        // Close modal
        function closeModal(modalId) {
            document.getElementById(modalId).classList.remove('active');
        }
        
        // Close modal on outside click
        document.addEventListener('click', function(e) {
            if (e.target.classList.contains('modal')) {
                e.target.classList.remove('active');
            }
        });
        
        // Auto-hide alerts
        setTimeout(() => {
            const alerts = document.querySelectorAll('.alert');
            alerts.forEach(alert => {
                alert.style.transition = 'opacity 0.3s';
                alert.style.opacity = '0';
                setTimeout(() => alert.remove(), 300);
            });
        }, 5000);
        
        // Auto-refresh active chats every 30 seconds
        <?php if ($tab === 'active'): ?>
        setInterval(() => {
            window.location.reload();
        }, 30000);
        <?php endif; ?>
    </script>
</body>
</html>