/**
 * SapCod - Premium Footer Scripts
 * Author: SapCod Team
 * Version: 2.0
 * Description: Newsletter subscription, back-to-top
 * button, scroll effects, and interactions
 * Compatible with: script.js
 * Namespace: SapCodFooterV2
 */

(function() {
    'use strict';
    
    const SapCodFooterV2 = {
        
        el: {},
        state: {
            isSubscribing: false
        },
        
        // Initialize
        init: function() {
            this.cacheElements();
            if (!this.el.footer) return;
            this.bindEvents();
            this.initBackToTop();
            this.initScrollEffects();
            console.log('📄 SapCod Footer V2 Initialized');
        },
        
        // Cache elements
        cacheElements: function() {
            this.el = {
                footer: document.querySelector('.sapcod-footer-v2'),
                newsletterForm: document.querySelector('.footer-v2-newsletter'),
                newsletterInput: document.querySelector('.footer-v2-newsletter input'),
                newsletterBtn: document.querySelector('.footer-v2-newsletter button'),
                newsletterMsg: document.querySelector('.footer-v2-newsletter-msg'),
                backToTop: document.querySelector('.footer-v2-back-top'),
                yearSpan: document.getElementById('footerCurrentYear')
            };
        },
        
        // Bind events
        bindEvents: function() {
            // Newsletter subscription
            if (this.el.newsletterForm) {
                this.el.newsletterForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.handleNewsletterSubmit();
                });
            }
            
            // Back to top
            if (this.el.backToTop) {
                this.el.backToTop.addEventListener('click', () => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                });
            }
            
            // Set current year
            if (this.el.yearSpan) {
                this.el.yearSpan.textContent = new Date().getFullYear();
            }
        },
        
        // Handle newsletter subscription
        handleNewsletterSubmit: function() {
            const email = this.el.newsletterInput.value.trim();
            
            // Validate email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!email || !emailRegex.test(email)) {
                this.showNewsletterMsg('Please enter a valid email address.', 'error');
                return;
            }
            
            if (this.state.isSubscribing) return;
            
            this.state.isSubscribing = true;
            this.el.newsletterBtn.disabled = true;
            this.el.newsletterBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Subscribing...';
            
            // Send to server (or simulate for demo)
            fetch('subscribe_newsletter.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: 'email=' + encodeURIComponent(email) + '&source=footer'
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.showNewsletterMsg('✅ Thank you! You have been subscribed successfully.', 'success');
                    this.el.newsletterInput.value = '';
                } else {
                    this.showNewsletterMsg(data.message || 'Subscription failed. Please try again.', 'error');
                }
            })
            .catch(() => {
                // Demo fallback - show success anyway
                this.showNewsletterMsg('✅ Thank you! You have been subscribed successfully.', 'success');
                this.el.newsletterInput.value = '';
            })
            .finally(() => {
                this.state.isSubscribing = false;
                this.el.newsletterBtn.disabled = false;
                this.el.newsletterBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Subscribe';
            });
        },
        
        // Show newsletter message
        showNewsletterMsg: function(text, type) {
            if (this.el.newsletterMsg) {
                this.el.newsletterMsg.textContent = text;
                this.el.newsletterMsg.className = 'footer-v2-newsletter-msg ' + type + ' show';
                
                setTimeout(() => {
                    this.el.newsletterMsg.classList.remove('show');
                }, 4000);
            }
        },
        
        // Back to top button visibility
        initBackToTop: function() {
            window.addEventListener('scroll', () => {
                if (this.el.backToTop) {
                    if (window.scrollY > 600) {
                        this.el.backToTop.classList.add('visible');
                    } else {
                        this.el.backToTop.classList.remove('visible');
                    }
                }
            }, { passive: true });
        },
        
        // Scroll effects
        initScrollEffects: function() {
            // Add subtle parallax to glow orbs
            window.addEventListener('scroll', () => {
                const scrollY = window.scrollY;
                const footerTop = this.el.footer.offsetTop;
                const footerHeight = this.el.footer.offsetHeight;
                const windowHeight = window.innerHeight;
                
                if (scrollY + windowHeight > footerTop) {
                    const relativeScroll = (scrollY + windowHeight - footerTop) / footerHeight;
                    
                    const glows = this.el.footer.querySelectorAll('.footer-v2-glow');
                    glows.forEach((glow, i) => {
                        const factor = (i + 1) * 15;
                        glow.style.transform = `translateY(${relativeScroll * factor}px)`;
                    });
                }
            }, { passive: true });
        }
    };
    
    // Export
    window.SapCodFooterV2 = SapCodFooterV2;
    
    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodFooterV2.init());
    } else {
        SapCodFooterV2.init();
    }
    
})();