/**
 * SapCod - Testimonials New Scripts
 * Author: SapCod Team
 * Version: 5.0
 * Description: Scroll reveal, counter animation
 * Compatible with: script.js
 * Namespace: SapCodTestiNew
 */

(function() {
    'use strict';
    
    const SapCodTestiNew = {
        
        el: {},
        state: {
            countersDone: false
        },
        
        init: function() {
            this.cacheElements();
            if (!this.el.section) return;
            this.initReveal();
            this.initCounters();
            console.log('✅ SapCod Testimonials New Initialized');
        },
        
        cacheElements: function() {
            this.el = {
                section: document.querySelector('.sapcod-testi-new'),
                cards: document.querySelectorAll('.testi-new-card'),
                statNumbers: document.querySelectorAll('.testi-new-stat .stat-number')
            };
        },
        
        initReveal: function() {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry, index) => {
                    if (entry.isIntersecting) {
                        setTimeout(() => {
                            entry.target.style.opacity = '1';
                            entry.target.style.transform = 'translateY(0)';
                        }, index * 130);
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1, rootMargin: '0px 0px -20px 0px' });
            
            this.el.cards.forEach(card => {
                card.style.opacity = '0';
                card.style.transform = 'translateY(25px)';
                card.style.transition = 'all 0.5s ease';
                observer.observe(card);
            });
        },
        
        initCounters: function() {
            const observer = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && !this.state.countersDone) {
                    this.animateCounters();
                    this.state.countersDone = true;
                    observer.disconnect();
                }
            }, { threshold: 0.3 });
            
            const firstStat = document.querySelector('.testi-new-stat');
            if (firstStat) observer.observe(firstStat);
        },
        
        animateCounters: function() {
            this.el.statNumbers.forEach((el) => {
                const text = el.textContent;
                const match = text.match(/(\d+)/);
                if (!match) return;
                
                const target = parseInt(match[1]);
                const suffix = text.replace(match[1], '');
                const duration = 1800;
                const start = performance.now();
                
                const tick = (now) => {
                    const elapsed = now - start;
                    const progress = Math.min(elapsed / duration, 1);
                    const current = Math.floor(target * (1 - Math.pow(1 - progress, 3)));
                    
                    el.textContent = current + suffix;
                    
                    if (progress < 1) {
                        requestAnimationFrame(tick);
                    } else {
                        el.textContent = target + suffix;
                    }
                };
                
                requestAnimationFrame(tick);
            });
        }
    };
    
    window.SapCodTestiNew = SapCodTestiNew;
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodTestiNew.init());
    } else {
        SapCodTestiNew.init();
    }
    
})();