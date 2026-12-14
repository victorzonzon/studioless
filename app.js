(() => {
  /* ========================================================================
     1. VIDEO REELS — Exclusive Sound, Scrubbing, Pause/Replay & Mobile Snap
     ======================================================================== */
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
        : 'Muted';
    }
  }

  function muteAll() {
    reels.forEach((reel) => {
      const video = reel.querySelector('.reel-video');
      const frame = reel.querySelector('.reel-frame');
      video.muted = true;
      reel.classList.remove('is-live', 'is-paused', 'is-buffering');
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
        reel.classList.remove('is-live', 'is-paused', 'is-buffering');
        frame.setAttribute('aria-pressed', 'false');
        if (video.paused) playSafe(video, reel);
      }
    });

    liveIndex = index;
    syncTopStatus();
  }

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
    playSafe(video, reel);

    video.addEventListener('waiting', () => {
      if (liveIndex === index) reel.classList.add('is-buffering');
    });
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

    frame.addEventListener('click', () => activateSound(index));
    frame.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateSound(index);
      }
    });

    pauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (video.paused) {
        playSafe(video, reel);
      } else {
        video.pause();
        reel.classList.add('is-paused');
      }
    });

    replayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      video.currentTime = 0;
      playSafe(video, reel);
    });

    mutePill.addEventListener('click', (e) => {
      e.stopPropagation();
      muteAll();
    });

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

  const unlockAutoplay = () => {
    reels.forEach((reel) => {
      const v = reel.querySelector('.reel-video');
      if (v.paused && !reel.classList.contains('is-paused')) playSafe(v, reel);
    });
  };
  window.addEventListener('touchstart', unlockAutoplay, { once: true, passive: true });

  /* ========================================================================
     2. STATICS FILTERING + FULLSCREEN LIGHTBOX + HERO FAN TRIGGER
     ======================================================================== */
  const filterBtns = Array.from(document.querySelectorAll('.filter-pill'));
  const staticCards = Array.from(document.querySelectorAll('.static-card'));
  const fanTriggers = Array.from(document.querySelectorAll('[data-open-static]'));

  const lb = document.getElementById('lightbox');
  const lbBackdrop = document.getElementById('lightbox-backdrop');
  const lbImg = document.getElementById('lb-img');
  const lbBrand = document.getElementById('lb-brand');
  const lbAngle = document.getElementById('lb-angle');
  const lbCounter = document.getElementById('lb-counter');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  const ghostCompanion = document.getElementById('ghost-companion');

  let currentLbList = staticCards;
  let currentLbPos = 0;

  function applyFilter(filter) {
    filterBtns.forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    staticCards.forEach((card) => {
      const match =
        filter === 'all' ||
        (filter === 'story' ? card.dataset.fmt === 'story' : card.dataset.cat === filter);
      card.classList.toggle('is-hidden', !match);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
  });

  function renderLightbox() {
    const card = currentLbList[currentLbPos];
    if (!card) return;
    const img = card.querySelector('img');
    const brand = card.querySelector('.static-brand')?.textContent || '';
    const angle = card.querySelector('.static-angle')?.textContent || '';

    lbImg.src = img.getAttribute('src');
    lbImg.alt = img.getAttribute('alt') || brand;
    lbBrand.textContent = brand;
    lbAngle.textContent = angle;
    lbCounter.textContent = `${currentLbPos + 1} / ${currentLbList.length}`;
  }

  function openLightbox(card, useAll = false) {
    if (liveIndex !== -1) muteAll();
    currentLbList = useAll
      ? staticCards
      : staticCards.filter((c) => !c.classList.contains('is-hidden'));
    const idx = currentLbList.indexOf(card);
    currentLbPos = idx >= 0 ? idx : 0;
    renderLightbox();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    if (ghostCompanion) ghostCompanion.classList.add('is-hidden');
  }

  function closeLightbox() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (ghostCompanion) ghostCompanion.classList.remove('is-hidden');
  }

  function stepLightbox(delta) {
    if (!currentLbList.length) return;
    currentLbPos = (currentLbPos + delta + currentLbList.length) % currentLbList.length;
    renderLightbox();
  }

  staticCards.forEach((card) => {
    card.addEventListener('click', () => openLightbox(card, false));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(card, false);
      }
    });
  });

  fanTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetIdx = btn.dataset.openStatic;
      const targetCard = staticCards.find((c) => c.dataset.staticIdx === targetIdx);
      if (targetCard) openLightbox(targetCard, true);
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbBackdrop) lbBackdrop.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));

  window.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });

  /* ========================================================================
     3. FLUID SCROLL-FOLLOWING GHOST COMPANION + NAV SCROLLSPY
     ======================================================================== */
  const ghostBubble = document.getElementById('ghost-bubble');
  const ghostMsg = document.getElementById('ghost-msg');
  const ghostCta = document.getElementById('ghost-cta');
  const ghostBtn = document.getElementById('ghost-avatar-btn');
  const ghostDismiss = document.getElementById('ghost-dismiss');
  const ghostEyes = document.getElementById('ghost-eyes');
  const navLinks = Array.from(document.querySelectorAll('.topnav a[data-nav]'));
  const sections = Array.from(document.querySelectorAll('[data-ghost-section]'));

  const GHOST_LINES = {
    hero: {
      text: 'Tap any fanned card or scroll down to hear the live reels.',
      cta: false,
      eyeX: 0,
    },
    reels: {
      text: 'Tap Reel 01 for sound — built from a client brief in 48 hours.',
      cta: false,
      eyeX: -2,
    },
    statics: {
      text: '61% of winning Meta ads are static. Tap any card to zoom.',
      cta: false,
      eyeX: 2,
    },
    proof: {
      text: 'Zero product shipping — just a store link + 3 product photos.',
      cta: false,
      eyeX: -1,
    },
    partner: {
      text: 'No retainers upfront. Test us on one 48h client kit first.',
      cta: true,
      eyeX: 1,
    },
    contact: {
      text: 'Ready to test a client? Victor replies fast on WhatsApp.',
      cta: true,
      eyeX: 0,
    },
  };

  let activeSection = 'hero';
  let userDismissed = false;
  let mobileTuckTimer = null;

  function scheduleMobileTuck() {
    clearTimeout(mobileTuckTimer);
    if (window.innerWidth <= 680 && ghostCompanion && !userDismissed) {
      mobileTuckTimer = setTimeout(() => {
        if (!userDismissed) ghostCompanion.classList.add('is-collapsed');
      }, 4200);
    }
  }

  function setGhostSection(key) {
    if (!ghostMsg || !GHOST_LINES[key] || activeSection === key) return;
    activeSection = key;

    // Update topnav active highlight cleanly
    navLinks.forEach((a) => {
      a.classList.toggle('is-current', a.dataset.nav === key);
    });

    const cfg = GHOST_LINES[key];
    ghostMsg.textContent = cfg.text;
    if (ghostCta) ghostCta.hidden = !cfg.cta;
    if (ghostEyes) ghostEyes.style.transform = `translateX(${cfg.eyeX}px)`;

    // Trigger joyful spring hop + bubble pop
    if (ghostBtn) {
      ghostBtn.classList.remove('is-hop');
      void ghostBtn.offsetWidth;
      ghostBtn.classList.add('is-hop');
    }

    if (!userDismissed && ghostBubble && ghostCompanion) {
      ghostCompanion.classList.remove('is-collapsed');
      ghostBubble.classList.remove('is-popping');
      void ghostBubble.offsetWidth;
      ghostBubble.classList.add('is-popping');
      scheduleMobileTuck();
    }
  }

  // Track which section owns the center viewport cleanly on scroll
  function detectActiveSection() {
    const midY = window.innerHeight * 0.42;
    let best = 'hero';
    for (const sec of sections) {
      const r = sec.getBoundingClientRect();
      if (r.top <= midY && r.bottom > 120) {
        best = sec.dataset.ghostSection;
      }
    }
    setGhostSection(best);
  }

  // Subtle fluid scroll-inertia tilt on the floating ghost
  let lastScrollY = window.scrollY;
  let scrollRaf = null;
  let settleTimer = null;

  window.addEventListener(
    'scroll',
    () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        const dy = window.scrollY - lastScrollY;
        lastScrollY = window.scrollY;
        detectActiveSection();

        if (ghostCompanion && !ghostCompanion.classList.contains('is-hidden')) {
          const shift = Math.max(-10, Math.min(10, dy * 0.18));
          ghostCompanion.style.transform = `translateY(${shift.toFixed(1)}px)`;
          clearTimeout(settleTimer);
          settleTimer = setTimeout(() => {
            ghostCompanion.style.transform = 'translateY(0px)';
          }, 140);
        }
        scrollRaf = null;
      });
    },
    { passive: true }
  );

  if (ghostDismiss && ghostCompanion) {
    ghostDismiss.addEventListener('click', (e) => {
      e.stopPropagation();
      userDismissed = true;
      ghostCompanion.classList.add('is-collapsed');
    });
  }

  if (ghostBtn && ghostCompanion) {
    ghostBtn.addEventListener('click', () => {
      const collapsed = ghostCompanion.classList.toggle('is-collapsed');
      userDismissed = collapsed;
      ghostBtn.classList.remove('is-hop');
      void ghostBtn.offsetWidth;
      ghostBtn.classList.add('is-hop');
      if (!collapsed && ghostBubble) {
        ghostBubble.classList.remove('is-popping');
        void ghostBubble.offsetWidth;
        ghostBubble.classList.add('is-popping');
      }
    });
  }

  detectActiveSection();
})();
