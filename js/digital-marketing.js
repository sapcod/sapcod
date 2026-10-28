/**
 * SapCod - Digital Marketing Page Scripts
 */
(function() {
    'use strict';
    
    // Particle canvas - upward trending particles
    const canvas = document.getElementById('dmCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let particles = [];
        
        function resize() {
            canvas.width = canvas.parentElement.offsetWidth;
            canvas.height = canvas.parentElement.offsetHeight;
        }
        resize();
        window.addEventListener('resize', resize);
        
        for (let i = 0; i < 55; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2.5 + 0.5,
                speedX: (Math.random() - 0.5) * 0.6,
                speedY: -(Math.random() * 0.8 + 0.2),
                opacity: Math.random() * 0.4 + 0.08,
                color: ['#f43f5e','#f59e0b','#0066ff','#22c55e'][Math.floor(Math.random()*4)]
            });
        }
        
        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach((p, i) => {
                p.x += p.speedX;
                p.y += p.speedY;
                if(p.x<0)p.x=canvas.width; if(p.x>canvas.width)p.x=0;
                if(p.y<-20)p.y=canvas.height+20;
                ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
                ctx.fillStyle=p.color; ctx.globalAlpha=p.opacity; ctx.fill();
                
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
    
    const statsRow = document.querySelector('.dm-hero-stats');
    if(statsRow) observer.observe(statsRow);
    
})();