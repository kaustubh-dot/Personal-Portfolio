(function () {
  'use strict';

  const STORAGE_KEY = 'portfolio-theme';
  const DARK = 'dark';
  const LIGHT = 'light';
  const MASK_SRC = 'assets/images/symbiote-mask.webp?v=venom-v2';

  const root = document.documentElement;
  const toggleBtn = document.getElementById('themeToggle');
  const spiderLogoBtn = document.querySelector('.spider-logo');
  const faviconLink = document.querySelector('link[rel="icon"]');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let currentTheme = root.getAttribute('data-theme') === DARK ? DARK : LIGHT;
  let isTransitioning = false;

  // The mask sprite sheet is large (3840x3600). Decode it lazily: when the browser is idle after
  // load, or as soon as the user shows intent on the toggle, so it never competes with first paint.
  let maskReadyPromise = null;
  function warmMask() {
    if (!maskReadyPromise) {
      const img = new Image();
      img.decoding = 'async';
      img.src = MASK_SRC;
      maskReadyPromise = typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
    }
    return maskReadyPromise;
  }
  window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) requestIdleCallback(warmMask, { timeout: 5000 });
    else setTimeout(warmMask, 3000);
  }, { once: true });

  function syncToggleUI(theme) {
    const isDark = theme === DARK;
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      toggleBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    }
    if (spiderLogoBtn) {
      spiderLogoBtn.dataset.label = isDark ? 'LASH!' : 'THWIP!';
      spiderLogoBtn.setAttribute('aria-label', isDark ? 'Play Venom symbiote animation' : 'Play Spider-Man animation');
    }
    if (faviconLink) {
      faviconLink.setAttribute('href', isDark ? 'assets/images/favicon-venom.svg?v=venom-v2' : 'assets/images/favicon.svg');
    }
  }

  function applyThemeImmediate(theme) {
    currentTheme = theme === DARK ? DARK : LIGHT;
    if (currentTheme === DARK) {
      root.setAttribute('data-theme', DARK);
    } else {
      root.removeAttribute('data-theme');
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', currentTheme === DARK ? '#050608' : '#FBFAF5');
    }
    try {
      localStorage.setItem(STORAGE_KEY, currentTheme);
    } catch (e) {}
    syncToggleUI(currentTheme);
    window.dispatchEvent(new CustomEvent('venomthemechange', {
      detail: { theme: currentTheme, isDark: currentTheme === DARK }
    }));
  }

  function cleanupTransitionState() {
    root.classList.remove('theme-transitioning', 'theme-to-dark', 'theme-to-light');
    isTransitioning = false;
    if (toggleBtn) {
      toggleBtn.classList.remove('is-busy');
      toggleBtn.removeAttribute('aria-busy');
    }
  }

  async function runThemeTransition(nextTheme) {
    if (isTransitioning) return;
    const toDark = nextTheme === DARK;

    if (reduceMotionQuery.matches || typeof document.startViewTransition !== 'function') {
      applyThemeImmediate(nextTheme);
      return;
    }

    isTransitioning = true;
    if (toggleBtn) {
      toggleBtn.classList.add('is-busy');
      toggleBtn.setAttribute('aria-busy', 'true');
    }

    // Ensure the mask texture is decoded before starting the view transition
    await Promise.race([warmMask(), new Promise((r) => setTimeout(r, 400))]);

    // Clear transient animated overlays (top-left figure cameo, click splashes/bursts) BEFORE
    // startViewTransition captures its static root snapshots so nothing freezes mid-air!
    window.dispatchEvent(new CustomEvent('venomthemetransitionstart', {
      detail: { theme: nextTheme, isDark: toDark }
    }));
    document.querySelectorAll('.spider-surprise, .venom-goo-splash, .burst, .websplat').forEach((el) => el.remove());

    root.classList.add('theme-transitioning', toDark ? 'theme-to-dark' : 'theme-to-light');

    let transition;
    try {
      transition = document.startViewTransition(() => {
        applyThemeImmediate(nextTheme);
      });
    } catch (err) {
      applyThemeImmediate(nextTheme);
      cleanupTransitionState();
      return;
    }

    transition.finished.catch(() => {}).finally(cleanupTransitionState);
  }

  syncToggleUI(currentTheme);

  if (toggleBtn) {
    ['pointerenter', 'focus', 'touchstart'].forEach((type) => {
      toggleBtn.addEventListener(type, warmMask, { once: true, passive: true });
    });
    toggleBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    toggleBtn.addEventListener('pointerup', (e) => {
      e.stopPropagation();
    });
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = currentTheme === DARK ? LIGHT : DARK;
      runThemeTransition(next);
    });
  }

  window.VenomTheme = {
    getTheme: () => currentTheme,
    isDark: () => currentTheme === DARK,
    isTransitioning: () => isTransitioning,
    setTheme: (theme, animate = true) => {
      const normalized = theme === DARK ? DARK : LIGHT;
      if (normalized === currentTheme) return;
      if (animate) {
        runThemeTransition(normalized);
      } else {
        applyThemeImmediate(normalized);
      }
    },
    toggle: () => {
      const next = currentTheme === DARK ? LIGHT : DARK;
      runThemeTransition(next);
    }
  };
})();
