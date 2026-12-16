/**
 * Interactive 3D Love Letter Controller
 * Orchestrates top flap rotation -> sliding cream card -> expanded handwritten letter overlay
 */
window.EnvelopeController = (function () {
  function init(letterData) {
    const trigger = document.getElementById('envelope-trigger');
    const envelope = document.getElementById('envelope');
    const overlay = document.getElementById('letter-overlay');
    const backdrop = document.getElementById('letter-backdrop');
    const closeBtn = document.getElementById('letter-close-btn');

    if (!trigger || !envelope || !overlay || !closeBtn) return;

    // Populate concise handwritten letter content
    const dateEl = document.getElementById('letter-date');
    const salutationEl = document.getElementById('letter-salutation');
    const bodyEl = document.getElementById('letter-body');
    const signoffEl = document.getElementById('letter-signoff');

    if (letterData) {
      if (dateEl) dateEl.textContent = letterData.date || '';
      if (salutationEl) salutationEl.textContent = letterData.salutation || '';
      if (bodyEl && Array.isArray(letterData.paragraphs)) {
        bodyEl.innerHTML = '';
        letterData.paragraphs.forEach((line) => {
          const p = document.createElement('p');
          p.textContent = line;
          bodyEl.appendChild(p);
        });
      }
      if (signoffEl) signoffEl.textContent = letterData.signoff || '';
    }

    let state = 'closed'; // 'closed' | 'opening' | 'open' | 'closing'
    let timers = [];

    function clearTimers() {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
    }

    function openLetter() {
      if (state !== 'closed') return;
      state = 'opening';
      clearTimers();

      trigger.classList.add('is-busy');
      trigger.setAttribute('aria-expanded', 'true');

      // Step 1: Rotate top 3D flap open
      envelope.classList.add('is-flap-open');

      // Step 2: Slide cream letter card upward out of pocket
      timers.push(
        window.setTimeout(() => {
          envelope.classList.add('is-letter-out');
        }, 300)
      );

      // Step 3: Expand smoothly into readable handwritten letter overlay
      timers.push(
        window.setTimeout(() => {
          overlay.classList.add('is-visible');
          overlay.setAttribute('aria-hidden', 'false');
          document.body.classList.add('modal-open');
          state = 'open';
          closeBtn.focus({ preventScroll: true });
        }, 740)
      );
    }

    function closeLetter() {
      if (state !== 'open') return;
      state = 'closing';
      clearTimers();

      // Step 1: Fold down expanded letter overlay
      overlay.classList.remove('is-visible');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');

      // Step 2: Slide cream card neatly back inside pocket
      timers.push(
        window.setTimeout(() => {
          envelope.classList.remove('is-letter-out');
        }, 260)
      );

      // Step 3: Fold top 3D flap & heart wax seal shut
      timers.push(
        window.setTimeout(() => {
          envelope.classList.remove('is-flap-open');
        }, 620)
      );

      timers.push(
        window.setTimeout(() => {
          trigger.classList.remove('is-busy');
          trigger.setAttribute('aria-expanded', 'false');
          state = 'closed';
          trigger.focus({ preventScroll: true });
        }, 1140)
      );
    }

    trigger.addEventListener('click', openLetter);
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLetter();
      }
    });

    closeBtn.addEventListener('click', closeLetter);
    if (backdrop) {
      backdrop.addEventListener('click', closeLetter);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state === 'open') {
        closeLetter();
      }
    });
  }

  return { init };
})();
