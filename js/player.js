/**
 * Floating Glassmorphism Vinyl Music Player & Playlist Controller
 * Supports play/pause, tracklist selection, scrubbing, loop modes, mute,
 * Media Session lock-screen controls (iOS/iPadOS/Android), and gentle start on envelope open.
 */
window.MusicPlayer = (function () {
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function init(playlist) {
    const widget = document.getElementById('music-widget');
    if (!widget) return;

    if (!Array.isArray(playlist) || playlist.length === 0) {
      widget.hidden = true;
      return;
    }

    const panel = document.getElementById('music-panel');
    const panelCloseBtn = document.getElementById('music-panel-close');
    const dockToggleBtn = document.getElementById('music-dock-toggle');
    const dockPlayBtn = document.getElementById('music-dock-play');
    const dockTrackEl = document.getElementById('music-dock-track');

    const titleEl = document.getElementById('music-title');
    const artistEl = document.getElementById('music-artist');
    const seekEl = document.getElementById('music-seek');
    const currentTimeEl = document.getElementById('music-current-time');
    const durationEl = document.getElementById('music-duration');

    const playBtn = document.getElementById('music-play-btn');
    const prevBtn = document.getElementById('music-prev-btn');
    const nextBtn = document.getElementById('music-next-btn');
    const loopBtn = document.getElementById('music-loop-btn');
    const loopBadge = document.getElementById('music-loop-badge');
    const muteBtn = document.getElementById('music-mute-btn');
    const tracklistEl = document.getElementById('music-tracklist');

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = 0.78;

    let currentIndex = 0;
    let isPlaying = false;
    let isPanelOpen = false;
    let isScrubbing = false;
    let loopMode = 'all'; // 'all' | 'one'
    let hasUserTouchedPlayer = false;

    const trackButtons = [];

    // Render tracklist items
    if (tracklistEl) {
      const frag = document.createDocumentFragment();
      playlist.forEach((track, index) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'music-track-item';
        btn.setAttribute('aria-label', `Phát bài ${track.title}`);

        const idxSpan = document.createElement('span');
        idxSpan.className = 'music-track-index';
        idxSpan.textContent = String(index + 1).padStart(2, '0');

        const textWrap = document.createElement('span');
        textWrap.className = 'music-track-text';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'music-track-name';
        nameSpan.textContent = track.title;

        const subSpan = document.createElement('span');
        subSpan.className = 'music-track-sub';
        subSpan.textContent = track.artist || 'Kỷ niệm 2 năm';

        textWrap.appendChild(nameSpan);
        textWrap.appendChild(subSpan);

        btn.appendChild(idxSpan);
        btn.appendChild(textWrap);

        btn.addEventListener('click', () => {
          hasUserTouchedPlayer = true;
          if (index === currentIndex) {
            togglePlay();
          } else {
            loadTrack(index, true);
          }
        });

        trackButtons.push(btn);
        li.appendChild(btn);
        frag.appendChild(li);
      });
      tracklistEl.appendChild(frag);
    }

    function syncPlayUI(playing) {
      isPlaying = playing;
      widget.classList.toggle('is-playing', playing);
      const label = playing ? 'Tạm dừng nhạc' : 'Phát nhạc';
      if (playBtn) playBtn.setAttribute('aria-label', label);
      if (dockPlayBtn) dockPlayBtn.setAttribute('aria-label', label);
    }

    function updateSeekVisual(pct) {
      if (!seekEl) return;
      const clamped = Math.max(0, Math.min(100, pct || 0));
      seekEl.value = String(clamped);
      seekEl.style.setProperty('--seek-pct', `${clamped}%`);
    }

    function updateMediaSession(track) {
      if (!('mediaSession' in navigator) || !track) return;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist || 'Kỷ niệm 2 năm',
          album: 'Kỷ Niệm 2 Năm Bên Nhau'
        });
      } catch (_) {
        // Ignore if browser restricts MediaMetadata
      }
    }

    function loadTrack(index, autoPlay) {
      currentIndex = (index + playlist.length) % playlist.length;
      const track = playlist[currentIndex];

      audio.src = track.src;
      audio.load();

      if (titleEl) titleEl.textContent = track.title;
      if (artistEl) artistEl.textContent = track.artist || 'Kỷ niệm 2 năm';
      if (dockTrackEl) dockTrackEl.textContent = track.title;
      if (currentTimeEl) currentTimeEl.textContent = '0:00';
      if (durationEl) durationEl.textContent = '0:00';
      updateSeekVisual(0);

      trackButtons.forEach((btn, idx) => {
        btn.classList.toggle('is-active', idx === currentIndex);
      });

      updateMediaSession(track);

      if (autoPlay) {
        playAudio();
      }
    }

    function playAudio() {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            syncPlayUI(true);
          })
          .catch(() => {
            syncPlayUI(false);
          });
      } else {
        syncPlayUI(true);
      }
    }

    function pauseAudio() {
      audio.pause();
      syncPlayUI(false);
    }

    function togglePlay() {
      hasUserTouchedPlayer = true;
      if (audio.paused) {
        playAudio();
      } else {
        pauseAudio();
      }
    }

    function setPanelOpen(open) {
      isPanelOpen = open;
      if (panel) {
        panel.classList.toggle('is-open', open);
        panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      }
      if (dockToggleBtn) {
        dockToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        dockToggleBtn.setAttribute(
          'aria-label',
          open ? 'Thu gọn danh sách nhạc' : 'Mở danh sách nhạc'
        );
      }
    }

    // Audio lifecycle events
    audio.addEventListener('loadedmetadata', () => {
      if (durationEl) durationEl.textContent = formatTime(audio.duration);
    });

    audio.addEventListener('timeupdate', () => {
      if (isScrubbing) return;
      if (currentTimeEl) currentTimeEl.textContent = formatTime(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        updateSeekVisual((audio.currentTime / audio.duration) * 100);
      }
    });

    audio.addEventListener('play', () => syncPlayUI(true));
    audio.addEventListener('pause', () => syncPlayUI(false));

    audio.addEventListener('ended', () => {
      if (loopMode === 'one') {
        audio.currentTime = 0;
        playAudio();
      } else {
        loadTrack(currentIndex + 1, true);
      }
    });

    audio.addEventListener('error', () => {
      syncPlayUI(false);
      if (artistEl) artistEl.textContent = 'Chưa tìm thấy file nhạc .mp3';
    });

    // Seek bar scrubbing
    if (seekEl) {
      const beginScrub = () => {
        isScrubbing = true;
      };
      const endScrub = () => {
        if (!isScrubbing) return;
        isScrubbing = false;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = (parseFloat(seekEl.value) / 100) * audio.duration;
        }
      };

      seekEl.addEventListener('pointerdown', beginScrub);
      seekEl.addEventListener('touchstart', beginScrub, { passive: true });
      seekEl.addEventListener('mousedown', beginScrub);

      seekEl.addEventListener('input', () => {
        const pct = parseFloat(seekEl.value) || 0;
        seekEl.style.setProperty('--seek-pct', `${pct}%`);
        if (currentTimeEl && Number.isFinite(audio.duration) && audio.duration > 0) {
          currentTimeEl.textContent = formatTime((pct / 100) * audio.duration);
        }
      });

      seekEl.addEventListener('change', endScrub);
      seekEl.addEventListener('pointerup', endScrub);
      seekEl.addEventListener('touchend', endScrub, { passive: true });
    }

    // Button listeners
    if (dockPlayBtn) dockPlayBtn.addEventListener('click', togglePlay);
    if (playBtn) playBtn.addEventListener('click', togglePlay);

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        hasUserTouchedPlayer = true;
        if (audio.currentTime > 3) {
          audio.currentTime = 0;
        } else {
          loadTrack(currentIndex - 1, isPlaying);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        hasUserTouchedPlayer = true;
        loadTrack(currentIndex + 1, isPlaying);
      });
    }

    if (loopBtn) {
      loopBtn.classList.add('is-active');
      loopBtn.addEventListener('click', () => {
        loopMode = loopMode === 'all' ? 'one' : 'all';
        if (loopBadge) loopBadge.hidden = loopMode !== 'one';
        const title = loopMode === 'one' ? 'Lặp 1 bài hiện tại' : 'Lặp toàn bộ danh sách';
        loopBtn.setAttribute('title', title);
        loopBtn.setAttribute('aria-label', title);
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        audio.muted = !audio.muted;
        widget.classList.toggle('is-muted', audio.muted);
        muteBtn.classList.toggle('is-active', audio.muted);
        muteBtn.setAttribute('aria-label', audio.muted ? 'Bật tiếng' : 'Tắt tiếng');
      });
    }

    if (dockToggleBtn) {
      dockToggleBtn.addEventListener('click', () => {
        setPanelOpen(!isPanelOpen);
      });
    }

    if (panelCloseBtn) {
      panelCloseBtn.addEventListener('click', () => {
        setPanelOpen(false);
      });
    }

    // Close playlist popover when clicking outside widget or pressing Escape
    document.addEventListener('click', (e) => {
      if (isPanelOpen && !widget.contains(e.target)) {
        setPanelOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isPanelOpen) {
        setPanelOpen(false);
      }
    });

    // Gentle romantic start when opening the love letter envelope (if user hasn't manually paused/played yet)
    const envelopeTrigger = document.getElementById('envelope-trigger');
    if (envelopeTrigger) {
      envelopeTrigger.addEventListener('click', () => {
        if (!hasUserTouchedPlayer && audio.paused) {
          hasUserTouchedPlayer = true;
          playAudio();
        }
      });
    }

    // Lock-screen / AirPods Media Session handlers
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', playAudio);
        navigator.mediaSession.setActionHandler('pause', pauseAudio);
        navigator.mediaSession.setActionHandler('previoustrack', () =>
          loadTrack(currentIndex - 1, true)
        );
        navigator.mediaSession.setActionHandler('nexttrack', () =>
          loadTrack(currentIndex + 1, true)
        );
      } catch (_) {
        // Ignore unsupported handlers
      }
    }

    // Load initial song metadata
    loadTrack(0, false);
  }

  return { init };
})();
