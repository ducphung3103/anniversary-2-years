/**
 * Floating Glassmorphism Vinyl Music Player & Continuous Local MP3 Playlist Controller
 * Plays local MP3 tracks cleanly without ads, supports continuous looping, scrubbing,
 * mute, Media Session controls, and automatic playback on page open (with muted fallback
 * and instant first-interaction unmute if browser blocks unmuted autoplay).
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
    const dockLabelEl = widget.querySelector('.music-dock-label');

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
    audio.preload = 'auto';
    audio.playsInline = true;
    audio.volume = 0.78;

    let currentIndex = 0;
    let isPlaying = false;
    let isPanelOpen = false;
    let isScrubbing = false;
    let loopMode = 'all'; // 'all' | 'one'
    let isMuted = false;
    let autoMutedForPolicy = false;
    let pendingAutoStart = true;
    let userPaused = false;

    const trackButtons = [];

    function setAutoMutedHint(active) {
      autoMutedForPolicy = active;
      if (dockLabelEl) {
        dockLabelEl.textContent = active ? 'Chạm để bật tiếng' : 'Playlist Tình Yêu';
      }
      widget.classList.toggle('is-muted', active || isMuted);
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
          album: 'Kỷ Niệm 2 Năm Của Ngọc Trinh & Nguyên Đức'
        });
      } catch (_) {
        // Ignore if browser restricts MediaMetadata
      }
    }

    function cleanupAutoStartListeners() {
      document.removeEventListener('pointerdown', unlockAutoStart);
      document.removeEventListener('touchend', unlockAutoStart);
      document.removeEventListener('click', unlockAutoStart);
      document.removeEventListener('keydown', unlockAutoStart);
    }

    function playAudio(allowMutedFallback) {
      userPaused = false;
      audio.muted = isMuted;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            pendingAutoStart = false;
            setAutoMutedHint(false);
            cleanupAutoStartListeners();
            syncPlayUI(true);
          })
          .catch(() => {
            if (allowMutedFallback && !userPaused && !isMuted) {
              // Browser blocked unmuted autoplay on initial visit: start muted immediately, unmute on first touch/click
              audio.muted = true;
              setAutoMutedHint(true);
              const mutedPromise = audio.play();
              if (mutedPromise && typeof mutedPromise.then === 'function') {
                mutedPromise
                  .then(() => {
                    syncPlayUI(true);
                  })
                  .catch(() => {
                    setAutoMutedHint(false);
                    audio.muted = isMuted;
                    syncPlayUI(false);
                  });
              }
            } else {
              syncPlayUI(false);
            }
          });
      } else {
        pendingAutoStart = false;
        setAutoMutedHint(false);
        cleanupAutoStartListeners();
        syncPlayUI(true);
      }
    }

    function pauseAudio(byUser) {
      if (byUser) {
        userPaused = true;
        pendingAutoStart = false;
        setAutoMutedHint(false);
        cleanupAutoStartListeners();
      }
      audio.pause();
      syncPlayUI(false);
    }

    function togglePlay() {
      if (autoMutedForPolicy && isPlaying) {
        isMuted = false;
        audio.muted = false;
        pendingAutoStart = false;
        setAutoMutedHint(false);
        cleanupAutoStartListeners();
        return;
      }
      pendingAutoStart = false;
      cleanupAutoStartListeners();
      if (audio.paused) {
        playAudio(false);
      } else {
        pauseAudio(true);
      }
    }

    function loadTrack(index, autoPlay, allowMutedFallback) {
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
        playAudio(Boolean(allowMutedFallback));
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
          pendingAutoStart = false;
          if (autoMutedForPolicy) setAutoMutedHint(false);
          cleanupAutoStartListeners();
          if (index === currentIndex) {
            togglePlay();
          } else {
            userPaused = false;
            loadTrack(index, true, false);
          }
        });

        trackButtons.push(btn);
        li.appendChild(btn);
        frag.appendChild(li);
      });
      tracklistEl.appendChild(frag);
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
        playAudio(false);
      } else {
        loadTrack(currentIndex + 1, true, autoMutedForPolicy);
      }
    });

    audio.addEventListener('error', () => {
      syncPlayUI(false);
      if (artistEl) artistEl.textContent = 'Không thể phát file nhạc';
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
        pendingAutoStart = false;
        userPaused = false;
        if (autoMutedForPolicy) setAutoMutedHint(false);
        cleanupAutoStartListeners();
        if (audio.currentTime > 3) {
          audio.currentTime = 0;
        } else {
          loadTrack(currentIndex - 1, true, false);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        pendingAutoStart = false;
        userPaused = false;
        if (autoMutedForPolicy) setAutoMutedHint(false);
        cleanupAutoStartListeners();
        loadTrack(currentIndex + 1, true, false);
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
        if (autoMutedForPolicy) {
          isMuted = false;
          setAutoMutedHint(false);
          pendingAutoStart = false;
          cleanupAutoStartListeners();
        } else {
          isMuted = !isMuted;
        }
        audio.muted = isMuted;
        widget.classList.toggle('is-muted', isMuted);
        muteBtn.classList.toggle('is-active', isMuted);
        muteBtn.setAttribute('aria-label', isMuted ? 'Bật tiếng' : 'Tắt tiếng');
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

    // Unmute (if muted-autoplayed) or start playback on first interaction anywhere on screen
    function unlockAutoStart(e) {
      if (userPaused) {
        cleanupAutoStartListeners();
        return;
      }
      if (e && e.target && widget.contains(e.target)) {
        return;
      }
      if (autoMutedForPolicy) {
        setAutoMutedHint(false);
        pendingAutoStart = false;
        cleanupAutoStartListeners();
        audio.muted = isMuted;
        if (audio.paused) {
          playAudio(false);
        }
        return;
      }
      if (!pendingAutoStart || isPlaying) {
        cleanupAutoStartListeners();
        return;
      }
      pendingAutoStart = false;
      cleanupAutoStartListeners();
      playAudio(false);
    }

    document.addEventListener('pointerdown', unlockAutoStart, { passive: true });
    document.addEventListener('touchend', unlockAutoStart, { passive: true });
    document.addEventListener('click', unlockAutoStart, { passive: true });
    document.addEventListener('keydown', unlockAutoStart, { passive: true });

    // Lock-screen / AirPods Media Session handlers
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => playAudio(false));
        navigator.mediaSession.setActionHandler('pause', () => pauseAudio(true));
        navigator.mediaSession.setActionHandler('previoustrack', () =>
          loadTrack(currentIndex - 1, true, false)
        );
        navigator.mediaSession.setActionHandler('nexttrack', () =>
          loadTrack(currentIndex + 1, true, false)
        );
      } catch (_) {
        // Ignore unsupported handlers
      }
    }

    // Load initial track and start playing immediately on page visit
    loadTrack(0, true, true);
  }

  return { init };
})();
