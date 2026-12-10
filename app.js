(() => {
  const rail = document.getElementById('reel-rail');
  const reels = Array.from(document.querySelectorAll('.reel'));
  const statusEl = document.getElementById('sound-status');
  const statusLabel = document.getElementById('sound-status-label');
  const muteBtn = document.getElementById('sound-mute-btn');
  const dots = Array.from(document.querySelectorAll('#rail-dots button'));
  const prevBtn = document.getElementById('rail-prev');
  const nextBtn = document.getElementById('rail-next');

  let liveIndex = -1;
  let focusedIndex = 0;

  function fmt(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function playSafe(video, reel) {
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    }
    if (reel && !video.paused) {
      reel.classList.add('is-playing');
      reel.classList.remove('is-paused');
    }
  }

  function syncTopStatus() {
    const hasSound = liveIndex !== -1;
    rail.classList.toggle('has-sound', hasSound);
    if (statusEl) statusEl.classList.toggle('is-live', hasSound);
    if (muteBtn) muteBtn.hidden = !hasSound;
    if (statusLabel) {
      statusLabel.textContent = hasSound
        ? `Listening · ${reels[liveIndex].dataset.name}`
        : 'All muted';
    }
  }

  function muteAll() {
    reels.forEach((reel) => {
      const video = reel.querySelector('.reel-video');
      const frame = reel.querySelector('.reel-frame');
      video.muted = true;
      reel.classList.remove('is-live', 'is-paused');
      frame.setAttribute('aria-pressed', 'false');
      if (video.paused) playSafe(video, reel);
    });
    liveIndex = -1;
    syncTopStatus();
  }

  function activateSound(index) {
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
        playSafe(video, reel);
        reel.classList.add('is-live');
        reel.classList.remove('is-paused');
        frame.setAttribute('aria-pressed', 'true');
      } else {
        video.muted = true;
        reel.classList.remove('is-live', 'is-paused');
        frame.setAttribute('aria-pressed', 'false');
        if (video.paused) playSafe(video, reel);
      }
    });

    liveIndex = index;
    syncTopStatus();
  }

  // Initialize every video reel with staggered smooth startup + live clock + scrubber
  reels.forEach((reel, index) => {
    const video = reel.querySelector('.reel-video');
    const frame = reel.querySelector('.reel-frame');
    const clock = reel.querySelector('.reel-clock');
    const fill = reel.querySelector('.scrubber-fill');
    const scrubber = reel.querySelector('.scrubber');
    const pauseBtn = reel.querySelector('.btn-pause');
    const replayBtn = reel.querySelector('.btn-replay');
    const mutePill = reel.querySelector('.btn-mute');

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    // Stagger playback slightly so Reel 1 gets first 4G bandwidth priority
    if (index === 0) {
      playSafe(video, reel);
    } else {
      setTimeout(() => {
        video.preload = 'auto';
        playSafe(video, reel);
      }, 220 * index);
    }

    video.addEventListener('waiting', () => reel.classList.add('is-buffering'));
    video.addEventListener('playing', () => {
      reel.classList.remove('is-buffering', 'is-paused');
      reel.classList.add('is-playing');
    });
    video.addEventListener('pause', () => {
      if (liveIndex === index) reel.classList.add('is-paused');
    });

    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      const pct = (video.currentTime / video.duration) * 100;
      fill.style.width = `${pct}%`;
      scrubber.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (clock) {
        clock.textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
      }
    });

    video.addEventListener('loadedmetadata', () => {
      if (clock) clock.textContent = `0:00 / ${fmt(video.duration)}`;
    });

    // Main click on frame: exclusive sound toggle
    frame.addEventListener('click', () => activateSound(index));

    frame.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateSound(index);
      }
    });

    // Pause / Resume inside active dock
    pauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (video.paused) {
        playSafe(video, reel);
      } else {
        video.pause();
        reel.classList.add('is-paused');
      }
    });

    // Replay from 0:00
    replayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      video.currentTime = 0;
      playSafe(video, reel);
    });

    // Explicit mute pill
    mutePill.addEventListener('click', (e) => {
      e.stopPropagation();
      muteAll();
    });

    // Interactive scrubber click to seek anywhere in the video
    scrubber.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!video.duration) return;
      const rect = scrubber.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      video.currentTime = ratio * video.duration;
      if (liveIndex !== index) {
        activateSound(index);
        video.currentTime = ratio * video.duration;
      }
    });
  });

  if (muteBtn) muteBtn.addEventListener('click', muteAll);

  // Smooth Mobile Center-Snap Focus + Clickable Dots + Prev/Next Controls
  function scrollToReel(idx) {
    const target = reels[Math.max(0, Math.min(reels.length - 1, idx))];
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  function updateFocusFromScroll() {
    if (window.innerWidth > 960) return;
    const railRect = rail.getBoundingClientRect();
    const centerX = railRect.left + railRect.width / 2;
    let closestIdx = 0;
    let minDist = Infinity;

    reels.forEach((reel, i) => {
      const r = reel.getBoundingClientRect();
      const dist = Math.abs(r.left + r.width / 2 - centerX);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    });

    if (closestIdx !== focusedIndex) {
      focusedIndex = closestIdx;
      reels.forEach((reel, i) => reel.classList.toggle('is-in-focus', i === focusedIndex));
      dots.forEach((dot, i) => dot.classList.toggle('is-current', i === focusedIndex));
    }
  }

  let rafId = null;
  rail.addEventListener(
    'scroll',
    () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        updateFocusFromScroll();
        rafId = null;
      });
    },
    { passive: true }
  );

  dots.forEach((dot) => {
    dot.addEventListener('click', () => scrollToReel(Number(dot.dataset.goto)));
  });

  if (prevBtn) prevBtn.addEventListener('click', () => scrollToReel(focusedIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => scrollToReel(focusedIndex + 1));

  // Ensure muted autoplay resumes cleanly if mobile battery saver paused it until first touch
  const unlockAutoplay = () => {
    reels.forEach((reel) => {
      const v = reel.querySelector('.reel-video');
      if (v.paused && !reel.classList.contains('is-paused')) playSafe(v, reel);
    });
  };
  window.addEventListener('touchstart', unlockAutoplay, { once: true, passive: true });
})();
