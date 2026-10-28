/**
 * SapCod - Services New Scripts
 * Author: SapCod Team
 * Version: 5.0
 * Description: Scroll reveal and card animations
 * Compatible with: script.js
 * Namespace: SapCodSvNew
 */

(function() {
    'use strict';
    
    const SapCodSvNew = {
        
        el: {},
        
        init: function() {
            this.cacheElements();
            if (!this.el.section) return;
            this.initReveal();
            this.initHoverEffects();
            console.log('✅ SapCod Services New Initialized');
        },
        
        cacheElements: function() {
            this.el = {
                section: document.querySelector('.sapcod-sv-new'),
                cards: document.querySelectorAll('.sv-new-card')
            };
        },
        
        initReveal: function() {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry, index) => {
                    if (entry.isIntersecting) {
                        setTimeout(() => {
                            entry.target.style.opacity = '1';
                            entry.target.style.transform = 'translateY(0)';
                        }, index * 120);
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
            
            this.el.cards.forEach(card => {
                card.style.opacity = '0';
                card.style.transform = 'translateY(30px)';
                card.style.transition = 'all 0.6s cubic-bezier(0.23, 1, 0.32, 1)';
                observer.observe(card);
            });
        },
        
        initHoverEffects: function() {
            this.el.cards.forEach(card => {
                card.addEventListener('mouseenter', function() {
                    const icon = this.querySelector('.sv-new-icon');
                    if (icon) {
                        icon.style.transform = 'scale(1.1) rotate(-5deg)';
                    }
                });
                
                card.addEventListener('mouseleave', function() {
                    const icon = this.querySelector('.sv-new-icon');
                    if (icon) {
                        icon.style.transform = 'scale(1) rotate(0deg)';
                    }
                });
            });
        }
    };
    
    window.SapCodSvNew = SapCodSvNew;
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodSvNew.init());
    } else {
        SapCodSvNew.init();
    }
    
})();