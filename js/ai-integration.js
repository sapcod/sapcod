/**
 * SapCod - AI Integration Page Scripts
 */
(function() {
    'use strict';
    
    // Particle canvas with neural network style
    const canvas = document.getElementById('aiCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let particles = [];
        let nodes = [];
        
        function resize() {
            canvas.width = canvas.parentElement.offsetWidth;
            canvas.height = canvas.parentElement.offsetHeight;
        }
        resize();
        window.addEventListener('resize', resize);
        
        // Create neural network nodes
        for (let i = 0; i < 30; i++) {
            nodes.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 3 + 1.5,
                pulse: Math.random() * Math.PI * 2,
                color: ['#14b8a6','#8b5cf6','#0066ff'][Math.floor(Math.random()*3)]
            });
        }
        
        for (let i = 0; i < 40; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 1.5 + 0.5,
                speedX: (Math.random() - 0.5) * 0.4,
                speedY: (Math.random() - 0.5) * 0.4,
                opacity: Math.random() * 0.4 + 0.08,
                color: '#14b8a6'
            });
        }
        
        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw neural connections
            nodes.forEach((n1, i) => {
                nodes.forEach((n2, j) => {
                    if (j > i) {
                        const dx = n1.x - n2.x, dy = n1.y - n2.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < 180) {
                            ctx.beginPath();
                            ctx.moveTo(n1.x, n1.y);
                            ctx.lineTo(n2.x, n2.y);
                            ctx.strokeStyle = n1.color;
                            ctx.globalAlpha = 0.06 * (1 - dist / 180);
                            ctx.lineWidth = 0.6;
                            ctx.stroke();
                        }
                    }
                });
            });
            
            // Draw nodes
            nodes.forEach(n => {
                n.pulse += 0.02;
                const r = n.radius + Math.sin(n.pulse) * 1;
                ctx.beginPath();
                ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
                ctx.fillStyle = n.color;
                ctx.globalAlpha = 0.5;
                ctx.fill();
                ctx.strokeStyle = n.color;
                ctx.globalAlpha = 0.2;
                ctx.lineWidth = 1;
                ctx.stroke();
            });
            
            // Draw particles
            particles.forEach((p, i) => {
                p.x += p.speedX; p.y += p.speedY;
                if(p.x<0)p.x=canvas.width; if(p.x>canvas.width)p.x=0;
                if(p.y<0)p.y=canvas.height; if(p.y>canvas.height)p.y=0;
                ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
                ctx.fillStyle=p.color; ctx.globalAlpha=p.opacity; ctx.fill();
                ctx.globalAlpha=1;
            });
            
            requestAnimationFrame(animate);
        }
        animate();
    }
    
    // Counter animation
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if(entry.isIntersecting) {
                const counters = entry.target.querySelectorAll('.count-up');
                counters.forEach((c, i) => {
                    const target = parseInt(c.getAttribute('data-target'));
                    let current = 0;
                    const duration = 1800;
                    const start = performance.now();
                    function tick(now) {
                        const elapsed = now - start;
                        const progress = Math.min(elapsed/duration, 1);
                        current = Math.floor(target * (1-Math.pow(1-progress,3)));
                        c.textContent = current;
                        if(progress < 1) requestAnimationFrame(tick);
                        else c.textContent = target;
                    }
                    setTimeout(() => requestAnimationFrame(tick), i*200);
                });
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });
    
    const statsRow = document.querySelector('.ai-hero-stats');
    if(statsRow) observer.observe(statsRow);
    
})();