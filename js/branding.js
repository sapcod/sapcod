/**
 * SapCod - Branding Solutions Page Scripts
 */
(function() {
    'use strict';
    
    // Particle canvas
    const canvas = document.getElementById('brCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let particles = [];
        
        function resize() {
            canvas.width = canvas.parentElement.offsetWidth;
            canvas.height = canvas.parentElement.offsetHeight;
        }
        resize();
        window.addEventListener('resize', resize);
        
        // Branding particles - circles, squares, triangles
        for (let i = 0; i < 50; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 3 + 1,
                speedX: (Math.random() - 0.5) * 0.5,
                speedY: (Math.random() - 0.5) * 0.5,
                opacity: Math.random() * 0.35 + 0.05,
                color: ['#f59e0b','#f43f5e','#8b5cf6','#0066ff','#22c55e'][Math.floor(Math.random()*5)],
                shape: ['circle','square','triangle'][Math.floor(Math.random()*3)]
            });
        }
        
        function drawShape(ctx, x, y, size, shape) {
            ctx.beginPath();
            if (shape === 'circle') {
                ctx.arc(x, y, size, 0, Math.PI * 2);
            } else if (shape === 'square') {
                ctx.rect(x - size, y - size, size * 2, size * 2);
            } else if (shape === 'triangle') {
                ctx.moveTo(x, y - size);
                ctx.lineTo(x - size, y + size);
                ctx.lineTo(x + size, y + size);
                ctx.closePath();
            }
            ctx.fill();
        }
        
        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach((p, i) => {
                p.x += p.speedX; p.y += p.speedY;
                if(p.x<0)p.x=canvas.width; if(p.x>canvas.width)p.x=0;
                if(p.y<0)p.y=canvas.height; if(p.y>canvas.height)p.y=0;
                ctx.fillStyle=p.color; ctx.globalAlpha=p.opacity;
                drawShape(ctx, p.x, p.y, p.size, p.shape);
                
                for(let j=i+1;j<particles.length;j++){
                    const o=particles[j];
                    const dx=p.x-o.x, dy=p.y-o.y, dist=Math.sqrt(dx*dx+dy*dy);
                    if(dist<110){
                        ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(o.x,o.y);
                        ctx.strokeStyle=p.color; ctx.globalAlpha=0.03*(1-dist/110);
                        ctx.lineWidth=0.4; ctx.stroke();
                    }
                }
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
    
    const statsRow = document.querySelector('.br-hero-stats');
    if(statsRow) observer.observe(statsRow);
    
})();