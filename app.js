(() => {
  const grid = document.getElementById('reel-grid');
  const cards = Array.from(document.querySelectorAll('.reel-card'));
  const statusBar = document.querySelector('.audio-status-bar');
  const statusText = document.getElementById('global-audio-text');
  const muteAllBtn = document.getElementById('btn-mute-all');
  const floatingWa = document.getElementById('cta-floating-whatsapp');

  let activeIndex = -1;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function safePlay(video) {
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Fallback: keep muted so browser autoplay policy never stalls playback
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  }

  function updateGlobalStatus() {
    const hasActive = activeIndex !== -1;
    grid.classList.toggle('has-active', hasActive);
    statusBar.classList.toggle('is-live', hasActive);
    muteAllBtn.hidden = !hasActive;

    if (hasActive) {
      const title = cards[activeIndex].dataset.reelTitle || `REEL 0${activeIndex + 1}`;
      statusText.textContent = `SOUND ON · ${title}`;
    } else {
      statusText.textContent = 'ALL MUTED · TAP ANY REEL FOR SOUND';
    }
  }

  function muteAll() {
    cards.forEach((card) => {
      const video = card.querySelector('.reel-video');
      const stage = card.querySelector('.reel-stage');
      const label = card.querySelector('.sound-label');
      video.muted = true;
      card.classList.remove('is-active');
      stage.setAttribute('aria-pressed', 'false');
      if (label) label.textContent = 'LISTEN';
    });
    activeIndex = -1;
    updateGlobalStatus();
  }

  function activateReel(index) {
    if (activeIndex === index) {
      muteAll();
      return;
    }

    cards.forEach((card, i) => {
      const video = card.querySelector('.reel-video');
      const stage = card.querySelector('.reel-stage');
      const label = card.querySelector('.sound-label');

      if (i === index) {
        // Restart from 0:00 when unmuting so viewers always catch the opening 3s hook
        video.currentTime = 0;
        video.muted = false;
        video.volume = 1;
        safePlay(video);
        card.classList.add('is-active');
        stage.setAttribute('aria-pressed', 'true');
        if (label) label.textContent = 'SOUND ON';
      } else {
        video.muted = true;
        card.classList.remove('is-active');
        stage.setAttribute('aria-pressed', 'false');
        if (label) label.textContent = 'LISTEN';
      }
    });

    activeIndex = index;
    updateGlobalStatus();
  }

  // Initialize every video reel
  cards.forEach((card, index) => {
    const video = card.querySelector('.reel-video');
    const stage = card.querySelector('.reel-stage');
    const restartBtn = card.querySelector('.btn-restart');
    const progressFill = card.querySelector('.reel-progress-fill');
    const timeEl = card.querySelector('.reel-time');

    // Enforce muted autoplay immediately on load
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    safePlay(video);

    // Live subtle progress hairline + active elapsed time
    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      const pct = (video.currentTime / video.duration) * 100;
      progressFill.style.width = `${pct}%`;
      if (activeIndex === index && timeEl) {
        timeEl.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
      }
    });

    video.addEventListener('loadedmetadata', () => {
      if (timeEl && activeIndex !== index) {
        timeEl.textContent = formatTime(video.duration);
      }
    });

    // Click or keyboard toggle for exclusive audio
    stage.addEventListener('click', () => {
      activateReel(index);
    });

    stage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateReel(index);
      }
    });

    // Restart button resets video to 0:00 without muting
    restartBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      video.currentTime = 0;
      if (activeIndex !== index) {
        activateReel(index);
      } else {
        safePlay(video);
      }
    });
  });

  muteAllBtn.addEventListener('click', muteAll);

  // Keep videos smoothly playing when scrolled back into view
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            safePlay(video);
          }
        });
      },
      { threshold: 0.15 }
    );
    cards.forEach((card) => io.observe(card.querySelector('.reel-video')));
  }

  // Reveal floating WhatsApp pill cleanly after hero scroll, hide near closing CTA
  const closingSection = document.getElementById('contact');
  function onScroll() {
    if (!floatingWa) return;
    const pastHero = window.scrollY > 360;
    const nearFooter = closingSection
      ? closingSection.getBoundingClientRect().top < window.innerHeight * 0.78
      : false;
    floatingWa.classList.toggle('is-visible', pastHero && !nearFooter);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
