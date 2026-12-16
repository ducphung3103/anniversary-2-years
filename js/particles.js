/**
 * Smooth HTML5 Canvas Particle System
 * Floating pastel hearts + soft twinkling sparkles
 */
window.ParticleSystem = (function () {
  const HEART_COLORS = [
    'rgba(255, 77, 121, 0.34)',
    'rgba(255, 117, 151, 0.32)',
    'rgba(255, 158, 187, 0.38)',
    'rgba(255, 184, 203, 0.44)'
  ];

  const SPARKLE_COLORS = [
    'rgba(255, 255, 255, 0.92)',
    'rgba(255, 240, 245, 0.85)',
    'rgba(255, 77, 121, 0.28)'
  ];

  function init(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let animationId = null;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(Math.max(Math.floor((width * height) / 26000), 22), 54);
      if (particles.length === 0) {
        particles = Array.from({ length: targetCount }, () => createParticle(true));
      } else if (particles.length > targetCount) {
        particles.length = targetCount;
      } else {
        while (particles.length < targetCount) {
          particles.push(createParticle(true));
        }
      }
    }

    function createParticle(randomY) {
      const isHeart = Math.random() < 0.56;
      return {
        type: isHeart ? 'heart' : 'sparkle',
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 24,
        size: isHeart ? 6 + Math.random() * 9 : 2.5 + Math.random() * 4.5,
        speedY: 0.28 + Math.random() * 0.52,
        swayAmp: 0.25 + Math.random() * 0.55,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        rotation: (Math.random() - 0.5) * 0.5,
        rotationSpeed: (Math.random() - 0.5) * 0.006,
        twinkleSpeed: 0.018 + Math.random() * 0.025,
        color: isHeart
          ? HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)]
          : SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)]
      };
    }

    function drawHeart(x, y, size, rotation, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.beginPath();
      const topCurveHeight = size * 0.3;
      ctx.moveTo(0, topCurveHeight);
      ctx.bezierCurveTo(0, 0, -size, 0, -size, topCurveHeight);
      ctx.bezierCurveTo(-size, (size + topCurveHeight) * 0.55, 0, (size + topCurveHeight) * 0.85, 0, size * 1.15);
      ctx.bezierCurveTo(0, (size + topCurveHeight) * 0.85, size, (size + topCurveHeight) * 0.55, size, topCurveHeight);
      ctx.bezierCurveTo(size, 0, 0, 0, 0, topCurveHeight);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawSparkle(x, y, size, alpha, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      const inner = size * 0.28;
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        const nextAngle = angle + Math.PI / 4;
        ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
        ctx.lineTo(Math.cos(nextAngle) * inner, Math.sin(nextAngle) * inner);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function renderFrame() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedMotion) {
          p.y -= p.speedY;
          p.phase += p.swayFreq;
          p.x += Math.sin(p.phase) * p.swayAmp;
          p.rotation += p.rotationSpeed;

          if (p.y < -28) {
            particles[i] = createParticle(false);
            continue;
          }
          if (p.x < -28) p.x = width + 24;
          if (p.x > width + 28) p.x = -24;
        }

        if (p.type === 'heart') {
          drawHeart(p.x, p.y, p.size, p.rotation, p.color);
        } else {
          const twinkle = reducedMotion
            ? 0.75
            : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase * 2.4));
          drawSparkle(p.x, p.y, p.size, twinkle, p.color);
        }
      }

      if (!reducedMotion && !document.hidden) {
        animationId = window.requestAnimationFrame(renderFrame);
      }
    }

    resize();
    renderFrame();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (animationId) {
          window.cancelAnimationFrame(animationId);
          animationId = null;
        }
      } else if (!reducedMotion && !animationId) {
        animationId = window.requestAnimationFrame(renderFrame);
      }
    });
  }

  return { init };
})();
