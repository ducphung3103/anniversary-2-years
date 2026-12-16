/**
 * Polaroid Scrapbook Grid & Clean Fullscreen Lightbox Modal
 * Supports mouse, keyboard, and multi-touch-safe mobile/iPad swipe gestures
 */
window.AlbumController = (function () {
  function init(photos) {
    const grid = document.getElementById('polaroid-grid');
    const lightbox = document.getElementById('lightbox');
    const backdrop = document.getElementById('lightbox-backdrop');
    const closeBtn = document.getElementById('lightbox-close');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const imgEl = document.getElementById('lightbox-img');
    const tagEl = document.getElementById('lightbox-tag');
    const captionEl = document.getElementById('lightbox-caption');

    if (!grid || !Array.isArray(photos) || photos.length === 0) return;

    let activeIndex = -1;
    let lastFocusedCard = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let isMultiTouch = false;

    // Render minimal Polaroid scrapbook cards
    const fragment = document.createDocumentFragment();
    photos.forEach((item, index) => {
      const card = document.createElement('article');
      card.className = 'polaroid-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', `${item.tag}: ${item.caption}`);

      const photoWrap = document.createElement('div');
      photoWrap.className = 'polaroid-photo-wrap';

      const img = document.createElement('img');
      img.className = 'polaroid-photo';
      img.src = item.src;
      img.alt = item.alt || item.caption;
      img.loading = 'lazy';
      img.decoding = 'async';
      photoWrap.appendChild(img);

      const meta = document.createElement('div');
      meta.className = 'polaroid-meta';

      const tag = document.createElement('span');
      tag.className = 'polaroid-tag';
      tag.textContent = item.tag;

      const caption = document.createElement('p');
      caption.className = 'polaroid-caption';
      caption.textContent = item.caption;

      meta.appendChild(tag);
      meta.appendChild(caption);

      card.appendChild(photoWrap);
      card.appendChild(meta);

      card.addEventListener('click', () => openLightbox(index, card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(index, card);
        }
      });

      fragment.appendChild(card);
    });
    grid.appendChild(fragment);

    if (!lightbox || !imgEl || !tagEl || !captionEl) return;

    function updateSlide(index) {
      activeIndex = (index + photos.length) % photos.length;
      const item = photos[activeIndex];
      imgEl.src = item.src;
      imgEl.alt = item.alt || item.caption;
      tagEl.textContent = item.tag;
      captionEl.textContent = item.caption;
    }

    function openLightbox(index, triggerEl) {
      lastFocusedCard = triggerEl || document.activeElement;
      updateSlide(index);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function closeLightbox() {
      if (!lightbox.classList.contains('is-open')) return;
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      activeIndex = -1;
      if (lastFocusedCard && typeof lastFocusedCard.focus === 'function') {
        lastFocusedCard.focus({ preventScroll: true });
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (backdrop) backdrop.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', () => updateSlide(activeIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => updateSlide(activeIndex + 1));

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        updateSlide(activeIndex - 1);
      } else if (e.key === 'ArrowRight') {
        updateSlide(activeIndex + 1);
      }
    });

    // Multi-touch-safe horizontal swipe navigation for iPhone, Android & iPad
    lightbox.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length > 1) {
          isMultiTouch = true;
          return;
        }
        isMultiTouch = false;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    lightbox.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length > 1) {
          isMultiTouch = true;
        }
      },
      { passive: true }
    );

    lightbox.addEventListener(
      'touchend',
      (e) => {
        if (isMultiTouch || !e.changedTouches || e.changedTouches.length === 0) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        const deltaY = e.changedTouches[0].clientY - touchStartY;

        if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
          updateSlide(deltaX > 0 ? activeIndex - 1 : activeIndex + 1);
        }
      },
      { passive: true }
    );
  }

  return { init };
})();
