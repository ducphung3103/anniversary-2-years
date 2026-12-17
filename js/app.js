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
      const startUTC = Date.UTC(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate()
      );
      const todayUTC = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const days = Math.max(0, Math.floor((todayUTC - startUTC) / 86400000));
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
      let scatterPhotos = [];
      if (Array.isArray(data.albums)) {
        const coupleAlbums = data.albums.filter(
          (a) => a && (a.id === 'anh-ki-niem' || a.id === 'ngduc-ngtrinh')
        );
        coupleAlbums.forEach((a) => {
          if (Array.isArray(a.photos)) {
            scatterPhotos = scatterPhotos.concat(a.photos);
          }
        });
      }
      if (scatterPhotos.length === 0) {
        scatterPhotos = data.photos || [];
      }
      window.ParticleSystem.initBackgroundPhotos('bg-photo-scatter', scatterPhotos);
    }
    window.EnvelopeController.init(data.letter);
    window.AlbumController.init(data.albums || data.photos);
    if (window.MusicPlayer) {
      window.MusicPlayer.init(data.playlist);
    }
  });
})();
