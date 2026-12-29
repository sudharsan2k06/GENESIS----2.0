/* GENESIS 2.0 — shared soundtrack across the site's HTML pages.
   Browsers may block audible autoplay until the visitor interacts.
   Playback position and mute preference are carried between page loads. */
(() => {
  const audio = document.getElementById('genesisMusic');
  const button = document.getElementById('musicToggle');
  if (!audio || !button) return;

  const POSITION_KEY = 'genesisMusicPosition';
  const MUTED_KEY = 'genesisMusicMuted';
  audio.volume = 0.32;
  audio.loop = true;
  audio.preload = 'auto';

  try {
    const savedPosition = Number(sessionStorage.getItem(POSITION_KEY));
    if (Number.isFinite(savedPosition) && savedPosition > 0) {
      const restorePosition = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = Math.min(savedPosition, Math.max(0, audio.duration - 0.25));
        }
      };
      if (audio.readyState >= 1) restorePosition();
      else audio.addEventListener('loadedmetadata', restorePosition, { once: true });
    }
    audio.muted = localStorage.getItem(MUTED_KEY) === 'true';
  } catch (_) {
    // Storage can be unavailable in private/restricted browsing modes.
  }

  const render = () => {
    const playing = !audio.paused;
    button.classList.toggle('is-playing', playing);
    button.classList.toggle('is-muted', audio.muted);
    button.setAttribute('aria-pressed', String(audio.muted));
    button.setAttribute('aria-label', audio.muted ? 'Turn background music on' : 'Turn background music off');
    button.title = audio.muted ? 'Turn background music on' : 'Turn background music off';
    const icon = button.querySelector('.music-control__icon');
    if (icon) icon.textContent = audio.muted ? '♪' : '♫';
  };

  const savePosition = () => {
    try {
      if (Number.isFinite(audio.currentTime)) {
        sessionStorage.setItem(POSITION_KEY, String(audio.currentTime));
      }
    } catch (_) {}
  };

  const tryPlay = () => {
    audio.play().then(render).catch(() => {
      // Expected on browsers that require a user gesture for audible autoplay.
      render();
    });
  };

  button.addEventListener('click', () => {
    audio.muted = !audio.muted;
    try {
      localStorage.setItem(MUTED_KEY, String(audio.muted));
    } catch (_) {}
    if (audio.paused) tryPlay();
    render();
  });

  // First visitor interaction unlocks playback if autoplay was blocked.
  const unlockPlayback = () => {
    if (audio.paused) tryPlay();
    window.removeEventListener('pointerdown', unlockPlayback);
    window.removeEventListener('keydown', unlockPlayback);
  };
  window.addEventListener('pointerdown', unlockPlayback, { once: true, passive: true });
  window.addEventListener('keydown', unlockPlayback, { once: true });

  audio.addEventListener('play', render);
  audio.addEventListener('pause', render);
  audio.addEventListener('volumechange', render);
  audio.addEventListener('timeupdate', savePosition);
  window.addEventListener('pagehide', savePosition);

  render();
  // Attempt immediately on each page. The browser decides whether autoplay is allowed.
  tryPlay();
})();
