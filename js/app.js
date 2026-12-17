/**
 * Điểm khởi chạy chính & Bộ đếm ngày yêu trực tiếp
 */
(function () {
  function initDayCounter(startDateStr) {
    const counterText = document.getElementById('day-counter-text');
    if (!counterText || !startDateStr) return;

    const startDate = new Date(startDateStr);
    if (Number.isNaN(startDate.getTime())) return;

    function update() {
      const now = new Date();
      const diffMs = Math.max(0, now.getTime() - startDate.getTime());
      const days = Math.floor(diffMs / 86400000);
      counterText.textContent = `${days.toLocaleString('vi-VN')} Ngày Bên Nhau`;
    }

    update();
    window.setInterval(update, 60000);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const data = window.ANNIVERSARY_DATA || {};

    initDayCounter(data.startDate);
    window.ParticleSystem.init('particle-canvas');
    if (typeof window.ParticleSystem.initBackgroundPhotos === 'function') {
      const scatterPhotos =
        data.photos || (Array.isArray(data.albums) && data.albums[0] && data.albums[0].photos) || [];
      window.ParticleSystem.initBackgroundPhotos('bg-photo-scatter', scatterPhotos);
    }
    window.EnvelopeController.init(data.letter);
    window.AlbumController.init(data.albums || data.photos);
    if (window.MusicPlayer) {
      window.MusicPlayer.init(data.playlist);
    }
  });
})();
