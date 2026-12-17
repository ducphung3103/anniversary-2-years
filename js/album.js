/**
 * Polaroid Scrapbook Grid with Folder Tabs & Clean Fullscreen Lightbox Modal
 * Supports mouse, keyboard, multi-touch-safe mobile/iPad swipe gestures,
 * progressive batch rendering for large albums, and photo + video items.
 */
window.AlbumController = (function () {
  const BATCH_SIZE = 24;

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

  function normalizeAlbums(input) {
    if (!Array.isArray(input) || input.length === 0) return [];
    if (input[0] && Array.isArray(input[0].photos)) {
      return input
        .filter((a) => Array.isArray(a.photos) && a.photos.length > 0)
        .map((a) => ({
          ...a,
          photos: a.shuffle ? shuffleCopy(a.photos) : a.photos.slice()
        }));
    }
    return [{ id: 'default', label: 'Kỷ Niệm', photos: input.slice() }];
  }

  function createVideoBadge() {
    const badge = document.createElement('span');
    badge.className = 'polaroid-video-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML =
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5L8 5.5z"/></svg>';
    return badge;
  }

  function init(albumsOrPhotos) {
    const tabsContainer = document.getElementById('album-tabs');
    const grid = document.getElementById('polaroid-grid');
    const loadMoreWrap = document.getElementById('album-load-more-wrap');
    const loadMoreBtn = document.getElementById('album-load-more-btn');

    const lightbox = document.getElementById('lightbox');
    const backdrop = document.getElementById('lightbox-backdrop');
    const closeBtn = document.getElementById('lightbox-close');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const figureEl = lightbox ? lightbox.querySelector('.lightbox-figure') : null;
    const metaEl = lightbox ? lightbox.querySelector('.lightbox-meta') : null;
    const imgEl = document.getElementById('lightbox-img');
    const videoEl = document.getElementById('lightbox-video');
    const tagEl = document.getElementById('lightbox-tag');
    const captionEl = document.getElementById('lightbox-caption');

    const albums = normalizeAlbums(albumsOrPhotos);
    if (!grid || albums.length === 0) return;

    let activeAlbumIndex = 0;
    let activePhotos = albums[0].photos;
    let renderedCount = 0;

    let activeSlideIndex = -1;
    let lastFocusedCard = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let isMultiTouch = false;

    const tabButtons = [];

    function createCard(item, index) {
      const hasMeta = Boolean(item.tag || item.caption);
      const card = document.createElement('article');
      card.className = hasMeta ? 'polaroid-card' : 'polaroid-card is-photo-only';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute(
        'aria-label',
        hasMeta ? `${item.tag}: ${item.caption}` : item.alt || 'Ảnh kỷ niệm'
      );

      const photoWrap = document.createElement('div');
      photoWrap.className = 'polaroid-photo-wrap';

      if (item.type === 'video') {
        const video = document.createElement('video');
        video.className = 'polaroid-photo';
        video.src = encodeURI(item.src);
        video.muted = true;
        video.playsInline = true;
        video.preload = 'metadata';
        video.setAttribute('aria-label', item.alt || item.caption || 'Video kỷ niệm');
        photoWrap.appendChild(video);
        photoWrap.appendChild(createVideoBadge());
      } else {
        const img = document.createElement('img');
        img.className = 'polaroid-photo';
        img.src = encodeURI(item.src);
        img.alt = item.alt || item.caption || 'Ảnh kỷ niệm';
        img.loading = 'lazy';
        img.decoding = 'async';
        photoWrap.appendChild(img);
      }

      card.appendChild(photoWrap);

      if (hasMeta) {
        const meta = document.createElement('div');
        meta.className = 'polaroid-meta';

        const tag = document.createElement('span');
        tag.className = 'polaroid-tag';
        tag.textContent = item.tag || '';

        const caption = document.createElement('p');
        caption.className = 'polaroid-caption';
        caption.textContent = item.caption || '';

        meta.appendChild(tag);
        meta.appendChild(caption);
        card.appendChild(meta);
      }

      card.addEventListener('click', () => openLightbox(index, card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(index, card);
        }
      });

      return card;
    }

    function updateLoadMoreUI() {
      if (!loadMoreWrap || !loadMoreBtn) return;
      const remaining = activePhotos.length - renderedCount;
      if (remaining > 0) {
        loadMoreWrap.hidden = false;
        loadMoreBtn.textContent = `Xem thêm ảnh (còn ${remaining})`;
      } else {
        loadMoreWrap.hidden = true;
      }
    }

    function renderNextBatch() {
      if (renderedCount >= activePhotos.length) {
        updateLoadMoreUI();
        return;
      }
      const nextEnd = Math.min(activePhotos.length, renderedCount + BATCH_SIZE);
      const fragment = document.createDocumentFragment();
      for (let i = renderedCount; i < nextEnd; i += 1) {
        fragment.appendChild(createCard(activePhotos[i], i));
      }
      grid.appendChild(fragment);
      renderedCount = nextEnd;
      updateLoadMoreUI();
    }

    function selectAlbum(index) {
      if (index < 0 || index >= albums.length) return;
      activeAlbumIndex = index;
      activePhotos = albums[index].photos;
      renderedCount = 0;

      grid.innerHTML = '';
      renderNextBatch();

      tabButtons.forEach((btn, idx) => {
        const isSelected = idx === index;
        btn.classList.toggle('is-active', isSelected);
        btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        btn.setAttribute('tabindex', isSelected ? '0' : '-1');
      });

      if (grid && albums[index].id) {
        grid.setAttribute('aria-labelledby', `album-tab-${albums[index].id}`);
      }
    }

    // Render folder tabs
    if (tabsContainer) {
      if (albums.length <= 1) {
        tabsContainer.hidden = true;
      } else {
        tabsContainer.hidden = false;
        const tabFrag = document.createDocumentFragment();
        albums.forEach((album, index) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'album-tab';
          btn.id = `album-tab-${album.id || index}`;
          btn.setAttribute('role', 'tab');
          btn.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
          btn.setAttribute('tabindex', index === 0 ? '0' : '-1');

          const labelSpan = document.createElement('span');
          labelSpan.textContent = album.label;

          const countSpan = document.createElement('span');
          countSpan.className = 'album-tab-count';
          countSpan.textContent = String(album.photos.length);

          btn.appendChild(labelSpan);
          btn.appendChild(countSpan);

          btn.addEventListener('click', () => {
            if (index !== activeAlbumIndex) {
              selectAlbum(index);
            }
          });

          btn.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              const nextIdx =
                e.key === 'ArrowRight'
                  ? (index + 1) % albums.length
                  : (index - 1 + albums.length) % albums.length;
              selectAlbum(nextIdx);
              tabButtons[nextIdx].focus();
            }
          });

          tabButtons.push(btn);
          tabFrag.appendChild(btn);
        });
        tabsContainer.appendChild(tabFrag);
      }
    }

    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', renderNextBatch);
    }

    // Auto-load next batch smoothly as user scrolls near bottom of current grid
    if (loadMoreWrap && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            renderNextBatch();
          }
        },
        { rootMargin: '320px 0px' }
      );
      observer.observe(loadMoreWrap);
    }

    // Initial render: default album (AnhKiNiem)
    selectAlbum(0);

    if (!lightbox || !imgEl || !tagEl || !captionEl) return;

    function stopLightboxVideo() {
      if (!videoEl) return;
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.load();
      videoEl.hidden = true;
    }

    function updateSlide(index) {
      if (!activePhotos || activePhotos.length === 0) return;
      activeSlideIndex = (index + activePhotos.length) % activePhotos.length;
      const item = activePhotos[activeSlideIndex];

      if (item.type === 'video' && videoEl) {
        imgEl.hidden = true;
        imgEl.removeAttribute('src');
        videoEl.hidden = false;
        videoEl.src = encodeURI(item.src);
        videoEl.setAttribute('aria-label', item.alt || item.caption || 'Video kỷ niệm');
      } else {
        stopLightboxVideo();
        imgEl.hidden = false;
        imgEl.src = encodeURI(item.src);
        imgEl.alt = item.alt || item.caption || 'Ảnh kỷ niệm';
      }

      const hasMeta = Boolean(item.tag || item.caption);
      tagEl.textContent = item.tag || '';
      captionEl.textContent = item.caption || '';
      if (metaEl) metaEl.hidden = !hasMeta;
      if (figureEl) figureEl.classList.toggle('is-photo-only', !hasMeta);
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
      stopLightboxVideo();
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      activeSlideIndex = -1;
      if (lastFocusedCard && typeof lastFocusedCard.focus === 'function') {
        lastFocusedCard.focus({ preventScroll: true });
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (backdrop) backdrop.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', () => updateSlide(activeSlideIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => updateSlide(activeSlideIndex + 1));

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        updateSlide(activeSlideIndex - 1);
      } else if (e.key === 'ArrowRight') {
        updateSlide(activeSlideIndex + 1);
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
          updateSlide(deltaX > 0 ? activeSlideIndex - 1 : activeSlideIndex + 1);
        }
      },
      { passive: true }
    );
  }

  return { init };
})();
