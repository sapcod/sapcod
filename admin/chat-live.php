<?php
require_once 'admin-config.php';
requireAdminLogin();

$admin = getCurrentAdmin();

// Get online status
$status_result = $conn->query("SELECT setting_value FROM chat_settings WHERE setting_key = 'admin_online'");
$current_status = 'auto';
if ($status_result && $status_result->num_rows > 0) {
    $current_status = $status_result->fetch_assoc()['setting_value'];
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Live Chat - SapCod Admin</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="admin-styles.css">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: #f1f5f9; height: 100vh; overflow: hidden; }
        
        .chat-live-wrapper {
            display: flex;
            height: 100vh;
        }
        
        /* Sidebar - Sessions List */
        .chat-sessions-sidebar {
            width: 340px;
            min-width: 340px;
            background: #fff;
            border-right: 1px solid #e2e8f0;
            display: flex;
            flex-direction: column;
        }
        .sidebar-header {
            padding: 18px 20px;
            border-bottom: 1px solid #e2e8f0;
            background: #f8fafc;
        }
        .sidebar-header h3 {
            font-size: 1.1rem;
            font-weight: 700;
            color: #1a1a2e;
            margin-bottom: 12px;
        }
        .status-toggle {
            display: flex;
            gap: 5px;
        }
        .status-btn {
            flex: 1;
            padding: 8px 12px;
            border: 1.5px solid #e2e8f0;
            border-radius: 8px;
            background: #fff;
            cursor: pointer;
            font-size: 0.75rem;
            font-weight: 600;
            transition: all 0.2s;
            font-family: inherit;
            text-align: center;
        }
        .status-btn:hover { border-color: #0066ff; color: #0066ff; }
        .status-btn.active { background: #0066ff; color: #fff; border-color: #0066ff; }
        .status-btn.offline-active { background: #f59e0b; color: #fff; border-color: #f59e0b; }
        
        .online-indicator {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 10px;
            font-size: 0.78rem;
            font-weight: 600;
        }
        .online-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: #22c55e;
            animation: pulse 2s infinite;
        }
        .online-dot.offline { background: #ef4444; animation: none; }
        @keyframes pulse {
            0%, 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0.4); }
            50% { box-shadow: 0 0 0 8px rgba(34,197,94,0); }
        }
        
        .sessions-list {
            flex: 1;
            overflow-y: auto;
        }
        .session-item {
            padding: 15px 20px;
            border-bottom: 1px solid #f1f5f9;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 10px;
        }
        .session-item:hover { background: #f8fafc; }
        .session-item.active { background: #eff6ff; border-left: 3px solid #0066ff; }
        .session-item .visitor-name {
            font-weight: 600;
            font-size: 0.9rem;
            color: #1a1a2e;
            margin-bottom: 3px;
        }
        .session-item .last-msg {
            font-size: 0.78rem;
            color: #888;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 200px;
        }
        .session-item .session-meta {
            text-align: right;
            flex-shrink: 0;
        }
        .session-item .msg-time {
            font-size: 0.7rem;
            color: #aaa;
        }
        .unread-badge {
            display: inline-block;
            background: #ef4444;
            color: #fff;
            padding: 2px 8px;
            border-radius: 10px;
            font-size: 0.65rem;
            font-weight: 700;
            margin-top: 4px;
        }
        .no-sessions {
            text-align: center;
            padding: 40px 20px;
            color: #888;
        }
        
        /* Main Chat Area */
        .chat-main-area {
            flex: 1;
            display: flex;
            flex-direction: column;
            background: #fff;
        }
        .chat-main-header {
            padding: 18px 25px;
            border-bottom: 1px solid #e2e8f0;
            background: #f8fafc;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .chat-main-header h4 { font-size: 1rem; color: #1a1a2e; }
        .chat-main-header .visitor-info {
            font-size: 0.78rem;
            color: #888;
        }
        .chat-main-header .visitor-info a { color: #0066ff; }
        .close-chat-btn {
            padding: 6px 14px;
            border-radius: 8px;
            border: 1px solid #ef4444;
            color: #ef4444;
            background: #fff;
            cursor: pointer;
            font-size: 0.78rem;
            font-weight: 600;
            transition: all 0.2s;
        }
        .close-chat-btn:hover { background: #ef4444; color: #fff; }
        
        .chat-messages-area {
            flex: 1;
            overflow-y: auto;
            padding: 25px;
            background: #f8fafc;
            display: flex;
            flex-direction: column;
            gap: 15px;
        }
        .chat-empty {
            text-align: center;
            padding: 60px 20px;
            color: #888;
        }
        .chat-empty i { font-size: 3rem; display: block; margin-bottom: 15px; color: #ccc; }
        
        .msg-row {
            display: flex;
            gap: 8px;
            max-width: 75%;
        }
        .msg-row.visitor {
            align-self: flex-start;
        }
        .msg-row.admin {
            align-self: flex-end;
            flex-direction: row-reverse;
        }
        .msg-bubble {
            padding: 12px 16px;
            border-radius: 16px;
            font-size: 0.9rem;
            line-height: 1.5;
        }
        .msg-row.visitor .msg-bubble {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-bottom-left-radius: 4px;
            color: #334155;
        }
        .msg-row.admin .msg-bubble {
            background: linear-gradient(135deg, #0066ff, #0044cc);
            color: #fff;
            border-bottom-right-radius: 4px;
        }
        .msg-time {
            font-size: 0.65rem;
            color: #888;
            margin-top: 3px;
        }
        
        .chat-input-area {
            padding: 18px 25px;
            border-top: 1px solid #e2e8f0;
            display: flex;
            gap: 10px;
            align-items: center;
        }
        .chat-input-area input {
            flex: 1;
            padding: 14px 18px;
            border-radius: 25px;
            border: 1.5px solid #e2e8f0;
            font-size: 0.9rem;
            font-family: inherit;
            outline: none;
            transition: all 0.3s;
        }
        .chat-input-area input:focus {
            border-color: #0066ff;
            box-shadow: 0 0 0 3px rgba(0,102,255,0.08);
        }
        .send-btn {
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: linear-gradient(135deg, #0066ff, #0044cc);
            color: #fff;
            border: none;
            cursor: pointer;
            font-size: 1.1rem;
            transition: all 0.3s;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .send-btn:hover {
            transform: scale(1.05);
            box-shadow: 0 4px 15px rgba(0,102,255,0.3);
        }
        .send-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        
        @media (max-width: 768px) {
            .chat-sessions-sidebar {
                width: 100%;
                min-width: 100%;
                position: absolute;
                z-index: 10;
                height: 100%;
            }
            .chat-sessions-sidebar.hidden {
                display: none;
            }
            .chat-main-area {
                width: 100%;
            }
        }
    </style>
</head>
<body>
    <div class="chat-live-wrapper">
        <!-- Sessions Sidebar -->
        <div class="chat-sessions-sidebar" id="sessionsSidebar">
            <div class="sidebar-header">
                <h3><i class="fas fa-comments"></i> Live Chat</h3>
                
                <!-- Status Toggle -->
                <div class="status-toggle">
                    <button class="status-btn <?php echo $current_status === 'force_online' ? 'active' : ''; ?>" onclick="setStatus('force_online')">
                        🟢 Online
                    </button>
                    <button class="status-btn <?php echo $current_status === 'auto' ? 'active' : ''; ?>" onclick="setStatus('auto')">
                        🕐 Auto
                    </button>
                    <button class="status-btn <?php echo $current_status === 'force_offline' ? 'offline-active' : ''; ?>" onclick="setStatus('force_offline')">
                        🔴 Offline
                    </button>
                </div>
                
                <div class="online-indicator">
                    <span class="online-dot" id="statusDot"></span>
                    <span id="statusText">Checking...</span>
                </div>
            </div>
            
            <div class="sessions-list" id="sessionsList">
                <div class="no-sessions">
                    <i class="fas fa-inbox"></i>
                    <p>Loading sessions...</p>
                </div>
            </div>
        </div>
        
        <!-- Main Chat Area -->
        <div class="chat-main-area">
            <div class="chat-main-header" id="chatHeader">
                <div>
                    <h4><i class="fas fa-user"></i> <span id="chatVisitorName">Select a conversation</span></h4>
                    <div class="visitor-info" id="chatVisitorInfo"></div>
                </div>
                <button class="close-chat-btn" id="closeChatBtn" style="display:none;" onclick="closeCurrentChat()">
                    <i class="fas fa-times"></i> Close Chat
                </button>
            </div>
            
            <div class="chat-messages-area" id="chatMessages">
                <div class="chat-empty">
                    <i class="fas fa-comments"></i>
                    <h3>Live Chat Dashboard</h3>
                    <p>Select an active conversation from the left panel to start chatting</p>
                </div>
            </div>
            
            <div class="chat-input-area" id="chatInputArea" style="display:none;">
                <input type="text" id="messageInput" placeholder="Type your reply..." onkeypress="handleKeyPress(event)">
                <button class="send-btn" id="sendBtn" onclick="sendAdminMessage()">
                    <i class="fas fa-paper-plane"></i>
                </button>
            </div>
        </div>
    </div>
    
    <script src="admin-scripts.js"></script>
    <script src="chat-admin.js"></script>
    <script>
        // Initialize
        let currentSession = null;
        let lastMessageId = 0;
        let pollInterval = null;
        
        document.addEventListener('DOMContentLoaded', function() {
            loadSessions();
            checkStatus();
            
            // Poll for new messages
            pollInterval = setInterval(function() {
                loadSessions();
                if (currentSession) {
                    pollMessages();
                }
            }, 2000);
        });
        
        // Toggle chat status
        function setStatus(status) {
            fetch('ajax/chat-status.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: 'action=toggle_status&status=' + status
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    document.querySelectorAll('.status-btn').forEach(btn => btn.classList.remove('active', 'offline-active'));
                    if (status === 'force_online') {
                        document.querySelector('.status-btn:nth-child(1)').classList.add('active');
                    } else if (status === 'auto') {
                        document.querySelector('.status-btn:nth-child(2)').classList.add('active');
                    } else {
                        document.querySelector('.status-btn:nth-child(3)').classList.add('offline-active');
                    }
                    checkStatus();
                }
            });
        }
        
        // Check online status
        function checkStatus() {
            fetch('ajax/chat-status.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: 'action=get_status'
            })
            .then(res => res.json())
            .then(data => {
                const dot = document.getElementById('statusDot');
                const text = document.getElementById('statusText');
                if (data.is_online) {
                    dot.className = 'online-dot';
                    text.textContent = 'Online - Accepting chats';
                } else {
                    dot.className = 'online-dot offline';
                    text.textContent = 'Offline - Visitors see offline form';
                }
            });
        }
        
        // Load active sessions
        function loadSessions() {
            fetch('ajax/chat-sessions.php')
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        renderSessions(data.sessions);
                    }
                });
        }
        
        // Render sessions list
        function renderSessions(sessions) {
            const list = document.getElementById('sessionsList');
            
            if (sessions.length === 0) {
                list.innerHTML = '<div class="no-sessions"><i class="fas fa-inbox"></i><p>No active conversations</p></div>';
                return;
            }
            
            list.innerHTML = sessions.map(session => `
                <div class="session-item ${currentSession === session.session_id ? 'active' : ''}" 
                     onclick="openChat('${session.session_id}', '${escapeHtml(session.visitor_name)}', '${escapeHtml(session.visitor_email || '')}')">
                    <div>
                        <div class="visitor-name">${escapeHtml(session.visitor_name)}</div>
                        <div class="last-msg">${escapeHtml(session.last_message || 'No messages')}</div>
                    </div>
                    <div class="session-meta">
                        <div class="msg-time">${timeAgo(session.last_time)}</div>
                        ${session.admin_unread > 0 ? `<span class="unread-badge">${session.admin_unread}</span>` : ''}
                    </div>
                </div>
            `).join('');
        }
        
        // Open chat with visitor
        function openChat(sessionId, name, email) {
            currentSession = sessionId;
            lastMessageId = 0;
            
            document.getElementById('chatVisitorName').textContent = name;
            document.getElementById('chatVisitorInfo').innerHTML = email ? 
                `<a href="mailto:${email}">${email}</a>` : '';
            
            document.getElementById('chatInputArea').style.display = 'flex';
            document.getElementById('closeChatBtn').style.display = 'inline-flex';
            document.getElementById('chatMessages').innerHTML = '<p style="text-align:center;color:#888;">Loading messages...</p>';
            
            // Load existing messages
            pollMessages();
            
            // Update active session in sidebar
            document.querySelectorAll('.session-item').forEach(item => item.classList.remove('active'));
            const activeItem = document.querySelector(`.session-item[onclick*="${sessionId}"]`);
            if (activeItem) activeItem.classList.add('active');
            
            // Focus input
            setTimeout(() => document.getElementById('messageInput').focus(), 300);
        }
        
        // Poll for new messages
        function pollMessages() {
            if (!currentSession) return;
            
            fetch('ajax/chat-poll.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `session_id=${currentSession}&last_id=${lastMessageId}`
            })
            .then(res => res.json())
            .then(data => {
                if (data.success && data.messages.length > 0) {
                    data.messages.forEach(msg => {
                        appendMessage(msg);
                        lastMessageId = Math.max(lastMessageId, msg.id);
                    });
                    scrollToBottom();
                }
            });
        }
        
        // Append message to chat
        function appendMessage(msg) {
            const area = document.getElementById('chatMessages');
            
            // Remove empty state if present
            const empty = area.querySelector('.chat-empty');
            if (empty) empty.remove();
            
            const div = document.createElement('div');
            div.className = 'msg-row ' + (msg.sender_type === 'visitor' ? 'visitor' : 'admin');
            div.innerHTML = `
                <div>
                    <div class="msg-bubble">${escapeHtml(msg.message).replace(/\n/g, '<br>')}</div>
                    <div class="msg-time">${msg.sender_name} · ${timeAgo(msg.created_at)}</div>
                </div>
            `;
            area.appendChild(div);
        }
        
        // Send admin message
        function sendAdminMessage() {
            if (!currentSession) return;
            
            const input = document.getElementById('messageInput');
            const message = input.value.trim();
            if (!message) return;
            
            const sendBtn = document.getElementById('sendBtn');
            sendBtn.disabled = true;
            input.value = '';
            
            fetch('ajax/chat-send.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `session_id=${currentSession}&message=${encodeURIComponent(message)}`
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    appendMessage({
                        id: data.message_id,
                        sender_type: 'admin',
                        sender_name: data.sender_name,
                        message: message,
                        created_at: data.created_at
                    });
                    scrollToBottom();
                }
            })
            .finally(() => {
                sendBtn.disabled = false;
                input.focus();
            });
        }
        
        // Close current chat
        function closeCurrentChat() {
            if (!currentSession) return;
            if (!confirm('Close this chat session?')) return;
            
            fetch('ajax/chat-send.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `session_id=${currentSession}&message=${encodeURIComponent('This chat has been closed by the admin. Feel free to reach out if you need further assistance!')}`
            })
            .then(() => {
                // Update session status
                const formData = new FormData();
                formData.append('session_id', currentSession);
                return fetch('ajax/chat-close.php', { method: 'POST', body: formData });
            })
            .then(() => {
                currentSession = null;
                document.getElementById('chatMessages').innerHTML = '<div class="chat-empty"><i class="fas fa-comments"></i><h3>Live Chat Dashboard</h3><p>Select a conversation to start chatting</p></div>';
                document.getElementById('chatInputArea').style.display = 'none';
                document.getElementById('closeChatBtn').style.display = 'none';
                document.getElementById('chatVisitorName').textContent = 'Select a conversation';
                document.getElementById('chatVisitorInfo').innerHTML = '';
                loadSessions();
            });
        }
        
        // Handle Enter key
        function handleKeyPress(e) {
            if (e.key === 'Enter') sendAdminMessage();
        }
        
        // Scroll to bottom
        function scrollToBottom() {
            const area = document.getElementById('chatMessages');
            area.scrollTop = area.scrollHeight;
        }
        
        // Helper functions
        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }
        
        function timeAgo(timestamp) {
            const now = new Date();
            const date = new Date(timestamp);
            const diff = Math.floor((now - date) / 1000);
            
            if (diff < 60) return 'Just now';
            if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
            if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
            return date.toLocaleDateString();
        }
    </script>
</body>
</html>