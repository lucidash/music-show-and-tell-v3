(() => {
  'use strict';
  const slides = [...document.querySelectorAll('.slide')];
  const previous = document.getElementById('previous');
  const next = document.getElementById('next');
  const indicator = document.getElementById('indicator');
  const title = document.getElementById('page-title');
  const dots = [...document.querySelectorAll('[data-slide]')];
  const fullscreen = document.getElementById('fullscreen');
  let current = -1;

  const autoplayDelay = 1000;
  let autoplayTimer;
  let playing = null;
  let frame = 0;
  function danceVideo(section) {
    const movie = section.querySelector('video');
    return movie && !matchMedia('(prefers-reduced-motion: reduce)').matches && movie.canPlayType('video/mp4') ? movie : null;
  }
  function scheduleSound(section) {
    const btn = section.querySelector('.playback');
    if (!btn || document.hidden) return;
    section.querySelector('.error').textContent = '';
    // Use the wait to buffer just this slide's preferred track, not the whole deck.
    const media = danceVideo(section) || section.querySelector('audio');
    if (media.preload === 'none') {
      media.preload = 'auto';
      media.load();
    }
    autoplayTimer = setTimeout(() => {
      if (!section.hidden && !document.hidden && !playing) play(btn);
    }, autoplayDelay);
  }
  function stopSound() {
    // Navigation, manual playback and leaving the page also cancel a pending start.
    clearTimeout(autoplayTimer);
    if (!playing) return;
    const { btn, audio, notes } = playing;
    playing = null;
    cancelAnimationFrame(frame);
    audio.pause();
    if (audio.tagName === 'VIDEO') audio.hidden = true;
    audio.currentTime = 0;
    btn.classList.remove('playing');
    btn.querySelector('span').textContent = btn.dataset.label;
    notes.forEach(el => el.classList.remove('lit'));
  }
  function followBeat() {
    if (!playing) return;
    const { notes, audio, markers, phraseSeconds } = playing;
    const time = phraseSeconds ? audio.currentTime % phraseSeconds : audio.currentTime;
    const marker = markers.filter(at => at <= time).length - 1;
    notes.forEach((el, i) => el.classList.toggle('lit', i === marker));
    frame = requestAnimationFrame(followBeat);
  }
  async function play(btn) {
    const isSame = playing?.btn === btn;
    stopSound();
    if (isSame) return;
    const section = btn.closest('.slide');
    const audio = section.querySelector('audio');
    const error = section.querySelector('.error');
    error.textContent = '';
    const track = {
      btn, audio, notes: section.querySelectorAll('[data-note]'),
      markers: btn.dataset.markers.split(',').filter(Boolean).map(Number),
      phraseSeconds: Number(btn.dataset.phraseSeconds) || 0
    };
    playing = track;
    btn.classList.add('playing');
    btn.querySelector('span').textContent = 'Stop';
    try {
      // Slide 4: one media clock for the animation, soundtrack and word highlights.
      // The original still + WAV is also available offline if the movie cannot play.
      const movie = danceVideo(section);
      if (movie) {
        track.audio = movie;
        try {
          await movie.play();
          if (playing !== track) return;
          movie.hidden = false;
        } catch (err) {
          if (playing !== track) return;
          if (err.name === 'NotAllowedError') throw err;
          movie.pause();
          track.audio = audio;
        }
      }
      if (track.audio === audio) await audio.play();
      if (playing === track && track.notes.length) followBeat();
    } catch (err) {
      if (playing === track) {
        stopSound();
        error.textContent = err.name === 'NotAllowedError'
          ? 'Tap ▶ or press P.'
          : 'No sound? Continue with the picture.';
      }
    }
  }
  document.querySelectorAll('.playback').forEach(btn => {
    btn.addEventListener('click', () => play(btn));
    btn.closest('.slide').querySelectorAll('audio,video').forEach(media => {
      media.addEventListener('ended', () => { if (playing?.audio === media) stopSound(); });
    });
  });
  // If the network fails after the first frame, do not leave a frozen Stop button.
  const danceMovie = document.querySelector('.dance video');
  danceMovie?.addEventListener('error', () => {
    if (playing?.audio !== danceMovie || danceMovie.hidden) return;
    const { btn } = playing;
    stopSound();
    danceMovie.remove();
    play(btn);
  });
  window.addEventListener('pagehide', stopSound);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSound(); });
  function showSlide(index, updateHash = true) {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    if (target === current) return;
    stopSound();
    current = target;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    dots.forEach((dot, i) => {
      if (i === current) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
    });
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    indicator.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    title.textContent = slides[current].querySelector('h1, h2').innerText.replace(/\n/g, ' ');
    document.title = `${current + 1} / ${slides.length} · Music: Alone or Together`;
    if (updateHash) {
      try { history.replaceState(null, '', `#slide-${current + 1}`); }
      catch { location.hash = `slide-${current + 1}`; }
    }
    window.scrollTo(0, 0);
    scheduleSound(slides[current]);
  }

  function readHash() {
    const match = location.hash.match(/^#slide-(\d+)$/);
    const n = match ? Number(match[1]) : 1;
    showSlide(n >= 1 && n <= slides.length ? n - 1 : 0, false);
  }

  previous.addEventListener('click', () => showSlide(current - 1));
  next.addEventListener('click', () => showSlide(current + 1));
  dots.forEach(dot => dot.addEventListener('click', () => showSlide(Number(dot.dataset.slide) - 1)));
  window.addEventListener('hashchange', readHash);
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if ((event.key === ' ' || event.key === 'Enter') && event.target.closest('a, button:focus-visible')) return;
    if (event.key.toLowerCase() === 'p') {
      event.preventDefault();
      if (!event.repeat) slides[current].querySelector('.playback')?.click();
      return;
    }
    if (event.key.toLowerCase() === 'f' && !fullscreen.hidden && !event.repeat) {
      event.preventDefault();
      fullscreen.click();
      return;
    }
    let index;
    if (['ArrowRight', ' ', 'PageDown'].includes(event.key)) index = current + 1;
    else if (['ArrowLeft', 'PageUp'].includes(event.key)) index = current - 1;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = slides.length - 1;
    else if (/^[1-9]$/.test(event.key) && Number(event.key) <= slides.length) index = Number(event.key) - 1;
    if (index !== undefined) { event.preventDefault(); showSlide(index); }
  });

  let touchStart;
  const presentation = document.getElementById('presentation');
  presentation.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : undefined;
  }, { passive: true });
  presentation.addEventListener('touchend', event => {
    if (!touchStart || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) showSlide(current + (dx < 0 ? 1 : -1));
    touchStart = undefined;
  }, { passive: true });
  presentation.addEventListener('touchcancel', () => { touchStart = undefined; }, { passive: true });

  fullscreen.hidden = !document.documentElement.requestFullscreen || !document.fullscreenEnabled;
  document.getElementById('exit').addEventListener('click', () => fullscreen.click());
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      fullscreen.querySelector('span').textContent = '전체 화면 재시도';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? '전체 화면 종료' : '전체 화면';
    fullscreen.querySelector('span').textContent = label;
    fullscreen.setAttribute('aria-label', label);
  });
  readHash();
})();
