/**
 * Floating Glassmorphism Vinyl Music Player & Continuous Playlist Controller
 * Supports YouTube IFrame API tracks (youtubeId) and local audio files (src),
 * continuous playlist looping, scrubbing, mute, Media Session controls,
 * and automatic playback start (immediately when permitted, or on first interaction).
 */
window.MusicPlayer = (function () {
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function loadYouTubeAPI(onReady) {
    if (window.YT && typeof window.YT.Player === 'function') {
      onReady();
      return;
    }

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prevCallback === 'function') {
        try {
          prevCallback();
        } catch (_) {
          // Ignore errors from any prior hook
        }
      }
      onReady();
    };

    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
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
    audio.preload = 'metadata';
    audio.volume = 0.78;

    let ytPlayer = null;
    let ytReady = false;
    let ytProgressTimer = null;
    let pendingPlayOnReady = true;
    let pendingAutoStart = true;
    let autoMutedForPolicy = false;
    let autoplayCheckTimer = null;
    let userPaused = false;
    let isMuted = false;
    let consecutiveErrors = 0;

    let currentIndex = 0;
    let isPlaying = false;
    let isPanelOpen = false;
    let isScrubbing = false;
    let loopMode = 'all'; // 'all' | 'one'

    const trackButtons = [];
    const hasYouTubeTracks = playlist.some((t) => Boolean(t.youtubeId));

    function isCurrentYouTube() {
      const track = playlist[currentIndex];
      return Boolean(track && track.youtubeId);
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
          if (index === currentIndex) {
            togglePlay();
          } else {
            userPaused = false;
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

    function stopYTProgressTimer() {
      if (ytProgressTimer) {
        window.clearInterval(ytProgressTimer);
        ytProgressTimer = null;
      }
    }

    function updateYTProgress() {
      if (!ytPlayer || !ytReady || !isCurrentYouTube() || isScrubbing) return;
      try {
        const cur = ytPlayer.getCurrentTime() || 0;
        const dur = ytPlayer.getDuration() || 0;
        if (currentTimeEl) currentTimeEl.textContent = formatTime(cur);
        if (dur > 0) {
          if (durationEl) durationEl.textContent = formatTime(dur);
          updateSeekVisual((cur / dur) * 100);
        }
      } catch (_) {
        // Ignore transient YouTube API timing errors
      }
    }

    function startYTProgressTimer() {
      stopYTProgressTimer();
      ytProgressTimer = window.setInterval(updateYTProgress, 250);
    }

    function getCurrentDuration() {
      if (isCurrentYouTube()) {
        if (ytPlayer && ytReady && typeof ytPlayer.getDuration === 'function') {
          try {
            return ytPlayer.getDuration() || 0;
          } catch (_) {
            return 0;
          }
        }
        return 0;
      }
      return Number.isFinite(audio.duration) ? audio.duration : 0;
    }

    function getCurrentPosition() {
      if (isCurrentYouTube()) {
        if (ytPlayer && ytReady && typeof ytPlayer.getCurrentTime === 'function') {
          try {
            return ytPlayer.getCurrentTime() || 0;
          } catch (_) {
            return 0;
          }
        }
        return 0;
      }
      return audio.currentTime || 0;
    }

    function playCurrent() {
      userPaused = false;
      const track = playlist[currentIndex];
      if (!track) return;

      if (track.youtubeId) {
        if (!audio.paused) audio.pause();
        if (ytPlayer && ytReady) {
          try {
            if (isMuted) ytPlayer.mute();
            else ytPlayer.unMute();
            ytPlayer.playVideo();
          } catch (_) {
            syncPlayUI(false);
          }
        } else {
          pendingPlayOnReady = true;
        }
      } else if (track.src) {
        if (ytPlayer && ytReady && typeof ytPlayer.pauseVideo === 'function') {
          try {
            ytPlayer.pauseVideo();
          } catch (_) {}
        }
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              pendingAutoStart = false;
              syncPlayUI(true);
            })
            .catch(() => {
              syncPlayUI(false);
            });
        } else {
          pendingAutoStart = false;
          syncPlayUI(true);
        }
      }
    }

    function pauseCurrent(byUser) {
      if (byUser) {
        userPaused = true;
        pendingAutoStart = false;
      }
      pendingPlayOnReady = false;
      stopYTProgressTimer();

      if (isCurrentYouTube()) {
        if (ytPlayer && ytReady && typeof ytPlayer.pauseVideo === 'function') {
          try {
            ytPlayer.pauseVideo();
          } catch (_) {}
        }
      } else {
        audio.pause();
      }
      syncPlayUI(false);
    }

    function setAutoMutedHint(active) {
      autoMutedForPolicy = active;
      if (dockLabelEl) {
        dockLabelEl.textContent = active ? 'Chạm để bật tiếng' : 'Playlist Tình Yêu';
      }
      widget.classList.toggle('is-muted', active || isMuted);
    }

    function clearAutoplayCheck() {
      if (autoplayCheckTimer) {
        window.clearTimeout(autoplayCheckTimer);
        autoplayCheckTimer = null;
      }
    }

    function scheduleAutoplayFallback(delayMs) {
      clearAutoplayCheck();
      autoplayCheckTimer = window.setTimeout(() => {
        if (userPaused || !ytPlayer || !ytReady || !isCurrentYouTube()) return;
        const YTState = window.YT && window.YT.PlayerState;
        if (!YTState) return;
        let st = -1;
        try {
          st = ytPlayer.getPlayerState();
        } catch (_) {
          return;
        }
        if (st === YTState.PLAYING) return;
        if (st === YTState.BUFFERING) {
          if (delayMs < 1200) scheduleAutoplayFallback(1400);
          return;
        }
        // Browser blocked unmuted autoplay on page open: start muted immediately, unmute on first touch/click
        try {
          setAutoMutedHint(true);
          ytPlayer.mute();
          ytPlayer.playVideo();
        } catch (_) {
          syncPlayUI(false);
        }
      }, delayMs);
    }

    function togglePlay() {
      if (autoMutedForPolicy && isPlaying && ytPlayer && ytReady) {
        setAutoMutedHint(false);
        isMuted = false;
        pendingAutoStart = false;
        cleanupAutoStartListeners();
        try {
          ytPlayer.unMute();
          ytPlayer.setVolume(78);
        } catch (_) {}
        return;
      }
      pendingAutoStart = false;
      clearAutoplayCheck();
      if (isPlaying) {
        pauseCurrent(true);
      } else {
        playCurrent();
      }
    }

    function loadTrack(index, autoPlay) {
      currentIndex = (index + playlist.length) % playlist.length;
      const track = playlist[currentIndex];

      stopYTProgressTimer();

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

      if (track.youtubeId) {
        if (!audio.paused) audio.pause();
        if (ytPlayer && ytReady) {
          try {
            if (autoPlay) {
              ytPlayer.loadVideoById(track.youtubeId);
              if (isMuted) ytPlayer.mute();
              else ytPlayer.unMute();
            } else {
              ytPlayer.cueVideoById(track.youtubeId);
            }
          } catch (_) {
            syncPlayUI(false);
          }
        } else {
          pendingPlayOnReady = Boolean(autoPlay);
        }
      } else if (track.src) {
        if (ytPlayer && ytReady && typeof ytPlayer.pauseVideo === 'function') {
          try {
            ytPlayer.pauseVideo();
          } catch (_) {}
        }
        audio.src = track.src;
        audio.load();
        if (autoPlay) {
          playCurrent();
        }
      }
    }

    function handleTrackEnded() {
      consecutiveErrors = 0;
      if (loopMode === 'one') {
        if (isCurrentYouTube() && ytPlayer && ytReady) {
          ytPlayer.seekTo(0, true);
          ytPlayer.playVideo();
        } else {
          audio.currentTime = 0;
          playCurrent();
        }
      } else {
        loadTrack(currentIndex + 1, true);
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

    // Initialize YouTube IFrame Player if playlist contains YouTube links
    if (hasYouTubeTracks) {
      const hostEl = document.getElementById('yt-player-host');
      if (hostEl) {
        loadYouTubeAPI(() => {
          const initialTrack = playlist[currentIndex];
          const playerVars = {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0
          };
          if (window.location.protocol !== 'file:' && window.location.origin) {
            playerVars.origin = window.location.origin;
          }

          ytPlayer = new window.YT.Player('yt-player-host', {
            width: '200',
            height: '200',
            videoId: initialTrack.youtubeId || '',
            playerVars,
            events: {
              onReady: () => {
                ytReady = true;
                try {
                  ytPlayer.setVolume(78);
                  if (isMuted) ytPlayer.mute();
                } catch (_) {}

                if (isCurrentYouTube() && !userPaused && pendingPlayOnReady) {
                  try {
                    if (!isMuted) ytPlayer.unMute();
                    ytPlayer.setVolume(78);
                    ytPlayer.playVideo();
                    scheduleAutoplayFallback(650);
                  } catch (_) {
                    syncPlayUI(false);
                  }
                }
              },
              onStateChange: (event) => {
                const YTState = window.YT && window.YT.PlayerState;
                if (!YTState) return;
                if (event.data === YTState.PLAYING) {
                  clearAutoplayCheck();
                  consecutiveErrors = 0;
                  pendingPlayOnReady = false;
                  if (!autoMutedForPolicy) {
                    pendingAutoStart = false;
                    cleanupAutoStartListeners();
                  }
                  syncPlayUI(true);
                  updateYTProgress();
                  startYTProgressTimer();
                } else if (event.data === YTState.PAUSED) {
                  stopYTProgressTimer();
                  syncPlayUI(false);
                } else if (event.data === YTState.ENDED) {
                  stopYTProgressTimer();
                  handleTrackEnded();
                } else if (event.data === YTState.CUED) {
                  stopYTProgressTimer();
                  syncPlayUI(false);
                  updateYTProgress();
                }
              },
              onError: () => {
                stopYTProgressTimer();
                syncPlayUI(false);
                consecutiveErrors += 1;
                if (consecutiveErrors < playlist.length && !userPaused) {
                  loadTrack(currentIndex + 1, true);
                } else if (artistEl) {
                  artistEl.textContent = 'Không thể phát YouTube (mở qua web để nghe)';
                }
              }
            }
          });
        });
      }
    }

    // HTML5 Audio fallback lifecycle events
    audio.addEventListener('loadedmetadata', () => {
      if (!isCurrentYouTube() && durationEl) {
        durationEl.textContent = formatTime(audio.duration);
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (isCurrentYouTube() || isScrubbing) return;
      if (currentTimeEl) currentTimeEl.textContent = formatTime(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        updateSeekVisual((audio.currentTime / audio.duration) * 100);
      }
    });

    audio.addEventListener('play', () => {
      if (!isCurrentYouTube()) syncPlayUI(true);
    });
    audio.addEventListener('pause', () => {
      if (!isCurrentYouTube()) syncPlayUI(false);
    });
    audio.addEventListener('ended', () => {
      if (!isCurrentYouTube()) handleTrackEnded();
    });

    audio.addEventListener('error', () => {
      if (isCurrentYouTube()) return;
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
        const dur = getCurrentDuration();
        if (dur > 0) {
          const targetSec = (parseFloat(seekEl.value) / 100) * dur;
          if (isCurrentYouTube()) {
            if (ytPlayer && ytReady && typeof ytPlayer.seekTo === 'function') {
              ytPlayer.seekTo(targetSec, true);
            }
          } else {
            audio.currentTime = targetSec;
          }
        }
      };

      seekEl.addEventListener('pointerdown', beginScrub);
      seekEl.addEventListener('touchstart', beginScrub, { passive: true });
      seekEl.addEventListener('mousedown', beginScrub);

      seekEl.addEventListener('input', () => {
        const pct = parseFloat(seekEl.value) || 0;
        seekEl.style.setProperty('--seek-pct', `${pct}%`);
        const dur = getCurrentDuration();
        if (currentTimeEl && dur > 0) {
          currentTimeEl.textContent = formatTime((pct / 100) * dur);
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
        if (getCurrentPosition() > 3) {
          if (isCurrentYouTube() && ytPlayer && ytReady) {
            ytPlayer.seekTo(0, true);
          } else {
            audio.currentTime = 0;
          }
        } else {
          loadTrack(currentIndex - 1, true);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        pendingAutoStart = false;
        userPaused = false;
        if (autoMutedForPolicy) setAutoMutedHint(false);
        loadTrack(currentIndex + 1, true);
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
        if (ytPlayer && ytReady) {
          try {
            if (isMuted) ytPlayer.mute();
            else {
              ytPlayer.unMute();
              ytPlayer.setVolume(78);
            }
          } catch (_) {}
        }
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

    // Unlock sound (if muted-autoplayed) or start playback on first user gesture anywhere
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
        if (ytPlayer && ytReady) {
          try {
            if (!isMuted) {
              ytPlayer.unMute();
              ytPlayer.setVolume(78);
            }
            if (!isPlaying) ytPlayer.playVideo();
          } catch (_) {}
        }
        return;
      }
      if (!pendingAutoStart || isPlaying) {
        cleanupAutoStartListeners();
        return;
      }
      if (ytPlayer && ytReady && typeof ytPlayer.getPlayerState === 'function') {
        try {
          const st = ytPlayer.getPlayerState();
          const YTState = window.YT && window.YT.PlayerState;
          if (YTState && (st === YTState.PLAYING || st === YTState.BUFFERING)) {
            pendingAutoStart = false;
            cleanupAutoStartListeners();
            return;
          }
        } catch (_) {}
      }
      pendingAutoStart = false;
      cleanupAutoStartListeners();
      playCurrent();
    }

    function cleanupAutoStartListeners() {
      document.removeEventListener('pointerdown', unlockAutoStart);
      document.removeEventListener('touchend', unlockAutoStart);
      document.removeEventListener('click', unlockAutoStart);
      document.removeEventListener('keydown', unlockAutoStart);
    }

    document.addEventListener('pointerdown', unlockAutoStart, { passive: true });
    document.addEventListener('touchend', unlockAutoStart, { passive: true });
    document.addEventListener('click', unlockAutoStart, { passive: true });
    document.addEventListener('keydown', unlockAutoStart, { passive: true });

    // Lock-screen / AirPods Media Session handlers
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', playCurrent);
        navigator.mediaSession.setActionHandler('pause', () => pauseCurrent(true));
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

    // Load initial song metadata and auto-start playlist as soon as player is ready
    loadTrack(0, true);
  }

  return { init };
})();
