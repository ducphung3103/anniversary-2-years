/**
 * Smooth HTML5 Canvas Particle System
 * Floating pastel hearts + soft twinkling sparkles
 * Optimized for Mobile Safari / Chrome address-bar resize & iPad orientation changes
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

    function computeTargetCount(w, h) {
      if (w < 600) {
        return Math.min(Math.max(Math.floor((w * h) / 22000), 18), 28);
      }
      return Math.min(Math.max(Math.floor((w * h) / 25000), 26), 54);
    }

    function resize(force) {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

      // Ignore minor vertical-only resizes caused by mobile browser URL bar show/hide
      const widthChanged = Math.abs(nextWidth - width) > 2;
      const heightGrew = nextHeight > height || Math.abs(nextHeight - height) > 160;
      const dprChanged = nextDpr !== dpr;

      if (!force && width > 0 && !widthChanged && !heightGrew && !dprChanged) {
        return;
      }

      dpr = nextDpr;
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = computeTargetCount(width, height);
      if (particles.length === 0) {
        particles = Array.from({ length: targetCount }, () => createParticle(true));
      } else if (particles.length > targetCount) {
        particles.length = targetCount;
      } else {
        while (particles.length < targetCount) {
          particles.push(createParticle(true));
        }
      }

      if (reducedMotion) {
        renderFrame();
      }
    }

    function createParticle(randomY) {
      const isHeart = Math.random() < 0.56;
      return {
        type: isHeart ? 'heart' : 'sparkle',
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 24,
        size: isHeart ? 6 + Math.random() * 8.5 : 2.5 + Math.random() * 4.2,
        speedY: 0.28 + Math.random() * 0.5,
        swayAmp: 0.24 + Math.random() * 0.52,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        rotation: (Math.random() - 0.5) * 0.5,
        rotationSpeed: (Math.random() - 0.5) * 0.006,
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
      } else {
        animationId = null;
      }
    }

    resize(true);
    renderFrame();

    window.addEventListener('resize', () => resize(false), { passive: true });
    window.addEventListener(
      'orientationchange',
      () => {
        window.setTimeout(() => resize(true), 150);
      },
      { passive: true }
    );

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

  function shuffleCopy(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function initBackgroundPhotos(containerId, photos) {
    const container = document.getElementById(containerId);
    if (!container || !Array.isArray(photos) || photos.length === 0) return;

    const imagePhotos = photos.filter((p) => p && p.src && p.type !== 'video');
    if (imagePhotos.length === 0) return;

    const DESKTOP_SLOTS = [
      { left: 3, top: 6 },
      { left: 86, top: 7 },
      { left: 13, top: 22 },
      { left: 78, top: 23 },
      { left: 2, top: 41 },
      { left: 88, top: 42 },
      { left: 15, top: 58 },
      { left: 76, top: 59 },
      { left: 4, top: 75 },
      { left: 85, top: 76 },
      { left: 24, top: 10 },
      { left: 68, top: 11 },
      { left: 22, top: 84 },
      { left: 69, top: 83 }
    ];

    const TABLET_SLOTS = [
      { left: 3, top: 6 },
      { left: 82, top: 7 },
      { left: 6, top: 28 },
      { left: 80, top: 30 },
      { left: 2, top: 53 },
      { left: 83, top: 54 },
      { left: 6, top: 77 },
      { left: 79, top: 78 },
      { left: 24, top: 12 },
      { left: 68, top: 13 }
    ];

    const MOBILE_SLOTS = [
      { left: 2, top: 5 },
      { left: 77, top: 6 },
      { left: -2, top: 27 },
      { left: 81, top: 28 },
      { left: 3, top: 52 },
      { left: 78, top: 54 },
      { left: 1, top: 76 },
      { left: 77, top: 77 }
    ];

    let lastMode = '';

    function renderScatter() {
      const w = window.innerWidth;
      const mode = w >= 900 ? 'desktop' : w >= 600 ? 'tablet' : 'mobile';
      if (mode === lastMode) return;
      lastMode = mode;

      const slots =
        mode === 'desktop' ? DESKTOP_SLOTS : mode === 'tablet' ? TABLET_SLOTS : MOBILE_SLOTS;
      const picked = shuffleCopy(imagePhotos);
      const frag = document.createDocumentFragment();

      slots.forEach((slot, idx) => {
        const photo = picked[idx % picked.length];
        const card = document.createElement('div');
        card.className = 'bg-scatter-photo';

        const jitterX = (Math.random() - 0.5) * (mode === 'mobile' ? 4 : 5.5);
        const jitterY = (Math.random() - 0.5) * 4.5;
        const rot = (Math.random() - 0.5) * 26;
        const size =
          mode === 'desktop'
            ? 88 + Math.random() * 34
            : mode === 'tablet'
              ? 76 + Math.random() * 24
              : 62 + Math.random() * 18;
        const opacity =
          mode === 'mobile' ? 0.25 + Math.random() * 0.13 : 0.34 + Math.random() * 0.16;
        const dur = 7 + Math.random() * 5;
        const delay = -Math.random() * 8;

        card.style.left = `${(slot.left + jitterX).toFixed(2)}%`;
        card.style.top = `${(slot.top + jitterY).toFixed(2)}%`;
        card.style.setProperty('--scatter-size', `${Math.round(size)}px`);
        card.style.setProperty('--scatter-rot', `${rot.toFixed(1)}deg`);
        card.style.setProperty('--scatter-opacity', opacity.toFixed(2));
        card.style.setProperty('--scatter-dur', `${dur.toFixed(1)}s`);
        card.style.setProperty('--scatter-delay', `${delay.toFixed(1)}s`);

        const img = document.createElement('img');
        img.src = encodeURI(photo.src);
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';

        card.appendChild(img);
        frag.appendChild(card);
      });

      container.innerHTML = '';
      container.appendChild(frag);
    }

    renderScatter();
    window.addEventListener('resize', renderScatter, { passive: true });
    window.addEventListener(
      'orientationchange',
      () => {
        window.setTimeout(renderScatter, 150);
      },
      { passive: true }
    );
  }

  return { init, initBackgroundPhotos };
})();
