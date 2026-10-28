/**
 * SapCod Chat Widget - Complete Frontend
 */
(function() {
    'use strict';
    
    const SapCodChat = {
        el: {},
        state: {
            isOpen: false,
            isOnline: true,
            sessionId: '',
            lastMessageId: 0,
            visitorName: 'Guest',
            visitorEmail: '',
            unreadCount: 0,
            pollTimer: null
        },
        
        config: {
            pollInterval: 2000,
            apiUrl: 'chat/chat-handler.php'
        },
        
        init: function() {
            this.createWidget();
            this.cacheElements();
            this.bindEvents();
            this.checkOnlineStatus();
            this.startPolling();
            console.log('💬 SapCod Chat Initialized');
        },
        
        createWidget: function() {
            const widget = document.createElement('div');
            widget.innerHTML = `
                <button class="sapcod-chat-toggle" id="sapcodChatToggle" aria-label="Open chat">
                    <i class="fas fa-comment-dots"></i>
                    <span class="sapcod-chat-status online" id="chatStatusDot"></span>
                    <span class="sapcod-chat-badge" id="chatBadge">0</span>
                </button>
                
                <div class="sapcod-chat-widget" id="sapcodChatWidget">
                    <div class="sapcod-chat-header">
                        <div class="chat-header-left">
                            <div class="chat-avatar">
                                <i class="fas fa-robot"></i>
                                <span class="avatar-status online" id="avatarStatus"></span>
                            </div>
                            <div class="chat-header-info">
                                <h4>SapCod Assistant</h4>
                                <span id="chatStatusText">Online - Typically replies instantly</span>
                            </div>
                        </div>
                        <div class="chat-header-actions">
                            <button id="chatClose" title="Close">×</button>
                        </div>
                    </div>
                    
                    <div class="sapcod-chat-body" id="chatBody">
                        <div class="chat-welcome" id="chatWelcome">
                            <div class="chat-welcome-icon">👋</div>
                            <h4>Welcome to SapCod!</h4>
                            <p>How can we help you today?</p>
                            <div class="chat-quick-replies">
                                <button class="chat-quick-reply" data-msg="I need a website">🌐 Website</button>
                                <button class="chat-quick-reply" data-msg="Tell me about trading">📈 Trading</button>
                                <button class="chat-quick-reply" data-msg="What are your prices?">💰 Pricing</button>
                                <button class="chat-quick-reply" data-msg="I want branding">🎨 Branding</button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="sapcod-chat-footer" id="chatFooter">
                        <div class="chat-input-wrap">
                            <input type="text" id="chatMessageInput" placeholder="Type your message..." autocomplete="off">
                            <button class="chat-send-btn" id="chatSendBtn" title="Send">
                                <i class="fas fa-paper-plane"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="chat-offline-form" id="chatOfflineForm" style="display:none;">
                        <input type="text" id="offlineName" placeholder="Your Name *">
                        <input type="email" id="offlineEmail" placeholder="Your Email *">
                        <textarea id="offlineMessage" rows="3" placeholder="Your Message *"></textarea>
                        <button id="offlineSubmitBtn">Send Message</button>
                    </div>
                </div>
            `;
            document.body.appendChild(widget);
        },
        
        cacheElements: function() {
            this.el = {
                toggle: document.getElementById('sapcodChatToggle'),
                widget: document.getElementById('sapcodChatWidget'),
                body: document.getElementById('chatBody'),
                welcome: document.getElementById('chatWelcome'),
                input: document.getElementById('chatMessageInput'),
                sendBtn: document.getElementById('chatSendBtn'),
                close: document.getElementById('chatClose'),
                badge: document.getElementById('chatBadge'),
                statusDot: document.getElementById('chatStatusDot'),
                avatarStatus: document.getElementById('avatarStatus'),
                statusText: document.getElementById('chatStatusText'),
                footer: document.getElementById('chatFooter'),
                offlineForm: document.getElementById('chatOfflineForm'),
                offlineSubmit: document.getElementById('offlineSubmitBtn')
            };
        },
        
        bindEvents: function() {
            this.el.toggle.addEventListener('click', () => this.toggleChat());
            this.el.close.addEventListener('click', () => this.closeChat());
            this.el.sendBtn.addEventListener('click', () => this.sendMessage());
            this.el.input.addEventListener('keypress', (e) => { if (e.key === 'Enter') this.sendMessage(); });
            
            document.querySelectorAll('.chat-quick-reply').forEach(btn => {
                btn.addEventListener('click', () => this.sendMessage(btn.getAttribute('data-msg')));
            });
            
            this.el.offlineSubmit.addEventListener('click', () => this.submitOfflineMessage());
        },
        
        toggleChat: function() {
            this.state.isOpen ? this.closeChat() : this.openChat();
        },
        
        openChat: function() {
            this.state.isOpen = true;
            this.el.widget.classList.add('open');
            this.state.unreadCount = 0;
            this.updateBadge();
            setTimeout(() => this.el.input.focus(), 300);
        },
        
        closeChat: function() {
            this.state.isOpen = false;
            this.el.widget.classList.remove('open');
        },
        
        sendMessage: function(predefinedMsg) {
            const message = predefinedMsg || this.el.input.value.trim();
            if (!message) return;
            
            if (!predefinedMsg) this.el.input.value = '';
            
            this.addMessage('visitor', 'You', message);
            
            const formData = new FormData();
            formData.append('action', 'send_message');
            formData.append('message', message);
            formData.append('sender_name', this.state.visitorName);
            formData.append('sender_email', this.state.visitorEmail);
            
            fetch(this.config.apiUrl, { method: 'POST', body: formData })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        if (data.auto_reply) {
                            this.addMessage('bot', 'SapCod AI', data.auto_reply);
                        }
                        this.updateOnlineStatus(data.is_online);
                    }
                })
                .catch(() => {
                    this.addMessage('bot', 'SapCod AI', 'Sorry, having trouble connecting. Please email us at sapcod.com@gmail.com.');
                });
        },
        
        addMessage: function(type, sender, message) {
            if (this.el.welcome) this.el.welcome.remove();
            
            const div = document.createElement('div');
            div.className = 'chat-message ' + type;
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            div.innerHTML = `
                <div class="message-bubble">${message.replace(/\n/g, '<br>')}</div>
                <div class="message-time">${time}</div>
            `;
            this.el.body.appendChild(div);
            this.el.body.scrollTop = this.el.body.scrollHeight;
            
            if (!this.state.isOpen && type !== 'visitor') {
                this.state.unreadCount++;
                this.updateBadge();
            }
        },
        
        checkOnlineStatus: function() {
            const formData = new FormData();
            formData.append('action', 'check_status');
            
            fetch(this.config.apiUrl, { method: 'POST', body: formData })
                .then(res => res.json())
                .then(data => this.updateOnlineStatus(data.is_online))
                .catch(() => {});
        },
        
        updateOnlineStatus: function(isOnline) {
            this.state.isOnline = isOnline;
            
            if (isOnline) {
                this.el.statusDot.className = 'sapcod-chat-status online';
                this.el.avatarStatus.className = 'avatar-status online';
                this.el.statusText.textContent = 'Online - Typically replies instantly';
                this.el.footer.style.display = '';
                this.el.offlineForm.style.display = 'none';
            } else {
                this.el.statusDot.className = 'sapcod-chat-status offline';
                this.el.avatarStatus.className = 'avatar-status offline';
                this.el.statusText.textContent = 'Offline - Leave a message';
                this.el.footer.style.display = 'none';
                this.el.offlineForm.style.display = 'block';
            }
        },
        
        submitOfflineMessage: function() {
            const name = document.getElementById('offlineName').value.trim();
            const email = document.getElementById('offlineEmail').value.trim();
            const message = document.getElementById('offlineMessage').value.trim();
            
            if (!name || !email || !message) {
                alert('Please fill in all required fields.');
                return;
            }
            
            const formData = new FormData();
            formData.append('action', 'offline_message');
            formData.append('name', name);
            formData.append('email', email);
            formData.append('message', message);
            
            fetch(this.config.apiUrl, { method: 'POST', body: formData })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        this.addMessage('bot', 'SapCod', '✅ Message sent! We will contact you at ' + email + '.');
                        document.getElementById('offlineName').value = '';
                        document.getElementById('offlineEmail').value = '';
                        document.getElementById('offlineMessage').value = '';
                    }
                });
        },
        
        startPolling: function() {
            this.state.pollTimer = setInterval(() => {
                const formData = new FormData();
                formData.append('action', 'load_messages');
                formData.append('last_id', this.state.lastMessageId);
                
                fetch(this.config.apiUrl, { method: 'POST', body: formData })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success && data.messages) {
                            data.messages.forEach(msg => {
                                if (msg.sender_type !== 'visitor' && msg.id > this.state.lastMessageId) {
                                    this.state.lastMessageId = msg.id;
                                    this.addMessage(msg.sender_type, msg.sender_name, msg.message);
                                }
                            });
                        }
                        if (data.is_online !== undefined) {
                            this.updateOnlineStatus(data.is_online);
                        }
                    });
            }, this.config.pollInterval);
        },
        
        updateBadge: function() {
            if (this.state.unreadCount > 0) {
                this.el.badge.textContent = this.state.unreadCount > 99 ? '99+' : this.state.unreadCount;
                this.el.badge.classList.add('show');
            } else {
                this.el.badge.classList.remove('show');
            }
        }
    };
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodChat.init());
    } else {
        SapCodChat.init();
    }
})();