// ══════════════════════════════════════════════════════════
//  Animated Particle Background — Futuristic Grid Effect
// ══════════════════════════════════════════════════════════
(function () {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, particles = [], animId;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  const PARTICLE_COUNT = 55;
  const COLORS = ['rgba(0,200,255,', 'rgba(0,255,157,', 'rgba(0,120,255,'];

  function rand(a, b) { return Math.random() * (b - a) + a; }

  function createParticle() {
    return {
      x: rand(0, W),
      y: rand(0, H),
      vx: rand(-0.25, 0.25),
      vy: rand(-0.3, -0.08),
      r: rand(1, 2.5),
      alpha: rand(0.1, 0.45),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      pulse: rand(0, Math.PI * 2),
      pulseSpeed: rand(0.02, 0.05)
    };
  }

  function init() {
    particles = Array.from({ length: PARTICLE_COUNT }, createParticle);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Draw connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 130) {
          const opacity = (1 - dist / 130) * 0.12;
          ctx.strokeStyle = `rgba(0,200,255,${opacity})`;
          ctx.lineWidth   = 0.7;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }

    // Draw particles
    particles.forEach((p) => {
      p.pulse += p.pulseSpeed;
      const alpha = p.alpha + Math.sin(p.pulse) * 0.08;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `${p.color}${Math.max(0, Math.min(1, alpha))})`;
      ctx.fill();

      // Update
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -5) p.y = H + 5;
      if (p.x < -5) p.x = W + 5;
      if (p.x > W + 5) p.x = -5;
    });

    animId = requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => {
    cancelAnimationFrame(animId);
    resize();
    init();
    draw();
  });

  resize();
  init();
  draw();
})();
