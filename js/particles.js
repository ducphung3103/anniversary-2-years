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

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let deck = shuffleCopy(imagePhotos);
    let deckCursor = 0;

    function nextPhoto() {
      if (deckCursor >= deck.length) {
        deck = shuffleCopy(imagePhotos);
        deckCursor = 0;
      }
      const item = deck[deckCursor];
      deckCursor += 1;
      return item;
    }

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let items = [];
    let rafId = null;
    let lastTime = 0;

    function getTargetCount(w) {
      if (w >= 900) return 14;
      if (w >= 600) return 10;
      return 8;
    }

    function getSizeRange(w) {
      if (w >= 900) return [88, 122];
      if (w >= 600) return [76, 100];
      return [62, 80];
    }

    function createItem(index, total, randomY) {
      const [minSize, maxSize] = getSizeRange(vw);
      const size = minSize + Math.random() * (maxSize - minSize);
      const colWidth = Math.max(1, (vw - size) / total);
      const initialX = randomY
        ? Math.max(0, Math.min(vw - size, index * colWidth + (Math.random() - 0.5) * colWidth * 0.6))
        : Math.random() * Math.max(1, vw - size);
      const initialY = randomY
        ? (index / total) * vh + (Math.random() - 0.5) * (vh / total) * 0.7
        : vh + 30 + Math.random() * 60;

      const opacity = vw < 600 ? 0.25 + Math.random() * 0.13 : 0.34 + Math.random() * 0.16;
      const photo = nextPhoto();

      const el = document.createElement('div');
      el.className = 'bg-scatter-photo';
      el.style.setProperty('--scatter-size', `${Math.round(size)}px`);
      el.style.setProperty('--scatter-opacity', opacity.toFixed(2));

      const img = document.createElement('img');
      img.src = encodeURI(photo.src);
      img.alt = '';
      img.loading = 'eager';
      img.decoding = 'async';
      el.appendChild(img);

      return {
        el,
        img,
        size,
        x: initialX,
        y: initialY,
        speedY: 18 + Math.random() * 18, // px per second upward drift
        driftX: (Math.random() - 0.5) * 10, // subtle horizontal drift
        swayAmp: 8 + Math.random() * 12,
        swayFreq: 0.45 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        baseRot: (Math.random() - 0.5) * 22,
        rotAmp: 2 + Math.random() * 3.5
      };
    }

    function applyTransform(item) {
      const rot = item.baseRot + Math.sin(item.phase * 0.8) * item.rotAmp;
      item.el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    }

    function rebuild(force) {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      const widthChanged = Math.abs(nextW - vw) > 2;
      const heightGrew = Math.abs(nextH - vh) > 160;

      if (!force && items.length > 0 && !widthChanged && !heightGrew) {
        return;
      }

      vw = nextW;
      vh = nextH;
      const count = getTargetCount(vw);
      const frag = document.createDocumentFragment();
      items = [];
      for (let i = 0; i < count; i += 1) {
        const item = createItem(i, count, true);
        applyTransform(item);
        items.push(item);
        frag.appendChild(item.el);
      }
      container.innerHTML = '';
      container.appendChild(frag);
    }

    function tick(now) {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        item.phase += item.swayFreq * dt;
        item.y -= item.speedY * dt;
        item.x += (item.driftX + Math.sin(item.phase) * item.swayAmp) * dt;

        if (item.y < -(item.size + 40)) {
          item.y = vh + 32 + Math.random() * 48;
          item.x = Math.random() * Math.max(1, vw - item.size);
          item.baseRot = (Math.random() - 0.5) * 22;
          const next = nextPhoto();
          const nextSrc = encodeURI(next.src);
          if (item.img.getAttribute('src') !== nextSrc) {
            item.img.src = nextSrc;
          }
        } else {
          if (item.x < -(item.size + 24)) item.x = vw + 20;
          if (item.x > vw + 24) item.x = -item.size - 20;
        }

        applyTransform(item);
      }

      if (!reducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    rebuild(true);

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', () => rebuild(false), { passive: true });
    window.addEventListener(
      'orientationchange',
      () => {
        window.setTimeout(() => rebuild(true), 150);
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        lastTime = 0;
      } else if (!reducedMotion && !rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    });
  }

  return { init, initBackgroundPhotos };
})();
