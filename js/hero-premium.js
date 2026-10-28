/**
 * SapCod - Tech Hero Scripts
 * Version: 9.0
 * Description: Terminal simulation, glitch effects,
 * data stream management, scroll animations
 */

(function() {
    'use strict';
    
    const SapCodHeroTech = {
        
        el: {},
        state: {
            terminalLines: [],
            currentLine: 0,
            isTyping: false
        },
        
        config: {
            terminalCommands: [
                { cmd: 'sapcod.init()', output: 'System initialized successfully.', delay: 500 },
                { cmd: 'ai.analyze("market")', output: 'AI Analysis: Bullish trend detected. ROI: <span class="val">+42.8%</span>', delay: 800 },
                { cmd: 'projects.list()', output: 'Active Projects: <span class="val">156</span> | Completed: <span class="val">150+</span>', delay: 700 },
                { cmd: 'clients.satisfaction()', output: 'Satisfaction Rate: <span class="val">98%</span> <span class="success">✓</span>', delay: 600 },
                { cmd: 'security.status()', output: 'ISO 27001 Certified | Encryption: AES-256 | <span class="success">SECURE</span>', delay: 700 },
                { cmd: 'trading.bot("start")', output: 'AI Trading Bot Active | 24/7 Monitoring | Auto-Execute: <span class="success">ON</span>', delay: 800 },
                { cmd: 'team.status()', output: 'Engineers Online: <span class="val">50+</span> | Support: <span class="success">AVAILABLE</span>', delay: 600 },
                { cmd: 'sapcod.version()', output: 'Version: <span class="val">2024.1</span> | Status: <span class="success">OPTIMAL</span>', delay: 500 }
            ]
        },
        
        init: function() {
            this.cacheElements();
            if (!this.el.section) return;
            this.initTerminal();
            this.initParallax();
            this.initDataStreams();
            console.log('🔧 SapCod Tech Hero Initialized');
        },
        
        cacheElements: function() {
            this.el = {
                section: document.querySelector('.sapcod-hero-tech'),
                terminalBody: document.querySelector('.terminal-body'),
                terminal: document.querySelector('.hero-tech-terminal'),
                floatCards: document.querySelectorAll('.hero-tech-float-card'),
                dataStreams: document.querySelectorAll('.data-stream')
            };
        },
        
        // Terminal simulation
        initTerminal: function() {
            if (!this.el.terminalBody) return;
            
            // Add initial prompt
            this.addTerminalLine('prompt', 'sapcod@root:~$', true);
            
            // Start typing commands
            this.typeNextCommand(0);
        },
        
        typeNextCommand: function(index) {
            if (index >= this.config.terminalCommands.length) {
                // Restart after all commands
                setTimeout(() => {
                    // Clear and restart
                    const lines = this.el.terminalBody.querySelectorAll('.terminal-line');
                    lines.forEach((line, i) => {
                        if (i > 0) line.remove();
                    });
                    this.typeNextCommand(0);
                }, 5000);
                return;
            }
            
            const cmd = this.config.terminalCommands[index];
            
            // Show typing command
            setTimeout(() => {
                this.addTerminalLine('command', cmd.cmd);
                
                // Show output after delay
                setTimeout(() => {
                    this.addTerminalLine('output', cmd.output);
                    
                    // Add new prompt
                    this.addTerminalLine('prompt', 'sapcod@root:~$', true);
                    
                    // Next command
                    setTimeout(() => {
                        this.typeNextCommand(index + 1);
                    }, cmd.delay);
                    
                }, cmd.delay);
                
            }, 300);
        },
        
        addTerminalLine: function(type, text, isPrompt) {
            const div = document.createElement('div');
            div.className = 'terminal-line';
            
            if (type === 'prompt') {
                div.innerHTML = `
                    <span class="terminal-prompt">${text}</span>
                    <span class="terminal-cursor"></span>
                `;
            } else if (type === 'command') {
                div.innerHTML = `<span class="terminal-command">$ ${text}</span>`;
            } else {
                div.innerHTML = `<span class="terminal-output">${text}</span>`;
            }
            
            this.el.terminalBody.appendChild(div);
            this.el.terminalBody.scrollTop = this.el.terminalBody.scrollHeight;
        },
        
        // Parallax effect
        initParallax: function() {
            if (window.innerWidth < 768) return;
            
            document.addEventListener('mousemove', (e) => {
                const x = (e.clientX / window.innerWidth - 0.5) * 20;
                const y = (e.clientY / window.innerHeight - 0.5) * 15;
                
                if (this.el.terminal) {
                    this.el.terminal.style.transform = 
                        `translateY(-12px) rotateY(${x * 0.3}deg) rotateX(${-y * 0.3}deg)`;
                }
                
                this.el.floatCards.forEach((card, i) => {
                    const factor = (i + 1) * 0.7;
                    card.style.transform = `translate(${x * factor}px, ${y * factor}px)`;
                });
            });
            
            document.addEventListener('mouseleave', () => {
                if (this.el.terminal) {
                    this.el.terminal.style.transform = 'translateY(0)';
                }
                this.el.floatCards.forEach(card => {
                    card.style.transform = 'translate(0, 0)';
                });
            });
        },
        
        // Data stream random delays
        initDataStreams: function() {
            this.el.dataStreams.forEach(stream => {
                const randomDelay = Math.random() * 3;
                stream.style.animationDelay = randomDelay + 's';
            });
        }
    };
    
    window.SapCodHeroTech = SapCodHeroTech;
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodHeroTech.init());
    } else {
        SapCodHeroTech.init();
    }
    
})();
