(() => {
  const rail = document.getElementById('reel-rail');
  const reels = Array.from(document.querySelectorAll('.reel'));
  const statusEl = document.getElementById('sound-status');
  const statusLabel = document.getElementById('sound-status-label');
  const muteBtn = document.getElementById('sound-mute-btn');
  const dots = Array.from(document.querySelectorAll('#rail-dots span'));

  let liveIndex = -1;

  function playSafe(video) {
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  }

  function syncStatus() {
    const hasSound = liveIndex !== -1;
    rail.classList.toggle('has-sound', hasSound);
    if (statusEl) statusEl.classList.toggle('is-live', hasSound);
    if (muteBtn) muteBtn.hidden = !hasSound;
    if (statusLabel) {
      statusLabel.textContent = hasSound
        ? `Listening · ${reels[liveIndex].dataset.name}`
        : 'Muted';
    }
  }

  function muteAll() {
    reels.forEach((reel) => {
      const video = reel.querySelector('.reel-video');
      const frame = reel.querySelector('.reel-frame');
      video.muted = true;
      reel.classList.remove('is-live');
      frame.setAttribute('aria-pressed', 'false');
    });
    liveIndex = -1;
    syncStatus();
  }

  function toggleSound(index) {
    if (liveIndex === index) {
      muteAll();
      return;
    }

    reels.forEach((reel, i) => {
      const video = reel.querySelector('.reel-video');
      const frame = reel.querySelector('.reel-frame');

      if (i === index) {
        video.currentTime = 0;
        video.muted = false;
        video.volume = 1;
        playSafe(video);
        reel.classList.add('is-live');
        frame.setAttribute('aria-pressed', 'true');
      } else {
        video.muted = true;
        reel.classList.remove('is-live');
        frame.setAttribute('aria-pressed', 'false');
      }
    });

    liveIndex = index;
    syncStatus();
  }

  reels.forEach((reel, index) => {
    const video = reel.querySelector('.reel-video');
    const frame = reel.querySelector('.reel-frame');
    const replay = reel.querySelector('.reel-replay');
    const barFill = reel.querySelector('.reel-bar-fill');

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    playSafe(video);

    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      barFill.style.width = `${(video.currentTime / video.duration) * 100}%`;
    });

    frame.addEventListener('click', () => toggleSound(index));

    frame.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleSound(index);
      }
    });

    replay.addEventListener('click', (e) => {
      e.stopPropagation();
      video.currentTime = 0;
      if (liveIndex !== index) {
        toggleSound(index);
      } else {
        playSafe(video);
      }
    });
  });

  if (muteBtn) muteBtn.addEventListener('click', muteAll);

  // Update mobile swipe indicator dots cleanly
  if (rail && dots.length) {
    rail.addEventListener(
      'scroll',
      () => {
        const firstCard = reels[0];
        if (!firstCard) return;
        const step = firstCard.getBoundingClientRect().width + 14;
        const idx = Math.max(0, Math.min(dots.length - 1, Math.round(rail.scrollLeft / step)));
        dots.forEach((dot, i) => dot.classList.toggle('is-current', i === idx));
      },
      { passive: true }
    );
  }
})();
