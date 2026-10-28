/**
 * SapCod - About Section V3 Scripts
 */
(function() {
    'use strict';
    
    // Animate progress bar
    const progressObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const fill = entry.target;
                fill.classList.add('animate');
                progressObserver.unobserve(fill);
            }
        });
    }, { threshold: 0.5 });
    
    const progressFill = document.querySelector('.progress-fill');
    if (progressFill) progressObserver.observe(progressFill);
    
    // Animate counters
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const counters = entry.target.querySelectorAll('.count-up');
                counters.forEach((counter, i) => {
                    const target = parseInt(counter.getAttribute('data-target'));
                    let current = 0;
                    const duration = 1500;
                    const start = performance.now();
                    
                    function tick(now) {
                        const elapsed = now - start;
                        const progress = Math.min(elapsed / duration, 1);
                        current = Math.floor(target * (1 - Math.pow(1 - progress, 3)));
                        counter.textContent = current;
                        if (progress < 1) requestAnimationFrame(tick);
                        else counter.textContent = target;
                    }
                    
                    setTimeout(() => requestAnimationFrame(tick), i * 200);
                });
                counterObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });
    
    const statRow = document.querySelector('.about-v3-stat-row');
    if (statRow) counterObserver.observe(statRow);
    
})();