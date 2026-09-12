/* Two aligned images, one cursor-controlled reveal. No framework required. */
(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const supportsMask = CSS.supports('mask-image', 'radial-gradient(black, transparent)') ||
    CSS.supports('-webkit-mask-image', 'radial-gradient(black, transparent)');

  document.querySelectorAll('[data-face-reveal]').forEach((surface) => {
    const alternate = surface.querySelector('.face-reveal__alternate');
    if (!alternate) return;
    const alternateImage = alternate.matches('img') ? alternate : alternate.querySelector('img');
    if (!alternateImage) return;
    let hovering = false, pinned = false, frame = 0, previousTime = 0;
    let radius = 0, targetRadius = 0, x = 0, y = 0, targetX = 0, targetY = 0;
    let press = null, ignoreClick = false;
    surface.classList.toggle('face-reveal--masked', supportsMask);

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    }
    function paint() {
      surface.style.setProperty('--reveal-x', `${x.toFixed(2)}px`);
      surface.style.setProperty('--reveal-y', `${y.toFixed(2)}px`);
      surface.style.setProperty('--reveal-radius', `${radius.toFixed(2)}px`);
    }
    function animate(time) {
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 16;
      previousTime = time;
      const ease = 1 - Math.exp(-elapsed / 65);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      radius += (targetRadius - radius) * ease;
      paint();
      if (Math.abs(targetX - x) + Math.abs(targetY - y) + Math.abs(targetRadius - radius) > .35) {
        frame = requestAnimationFrame(animate);
      } else {
        x = targetX; y = targetY; radius = targetRadius;
        paint();
        frame = 0; previousTime = 0;
        if (!hovering && !pinned) surface.classList.remove('is-active');
      }
    }
    function update() {
      surface.classList.toggle('is-pinned', pinned);
      surface.classList.toggle('is-reduced-motion', motion.matches);
      surface.setAttribute('aria-pressed', String(pinned));
      if (pinned || motion.matches || !supportsMask) {
        stop();
        surface.classList.toggle('is-active', pinned || hovering);
        return;
      }
      targetRadius = hovering ? surface.clientWidth * .44 : 0;
      if (hovering) surface.classList.add('is-active');
      if (!frame) frame = requestAnimationFrame(animate);
    }
    function locate(event, immediate = false) {
      const bounds = surface.getBoundingClientRect();
      // Local CSS pixels keep the reveal aligned under a scaled ancestor.
      targetX = Math.max(0, Math.min(surface.clientWidth, (event.clientX - bounds.left) * surface.clientWidth / bounds.width));
      targetY = Math.max(0, Math.min(surface.clientHeight, (event.clientY - bounds.top) * surface.clientHeight / bounds.height));
      if (immediate) { x = targetX; y = targetY; }
    }
    surface.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch' || surface.disabled) return;
      hovering = true; locate(event, true); update();
    });
    surface.addEventListener('pointermove', (event) => {
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 12) ignoreClick = true;
      if (event.pointerType === 'touch' || surface.disabled) return;
      locate(event); update();
    });
    surface.addEventListener('pointerleave', () => { hovering = false; update(); });
    surface.addEventListener('pointerdown', (event) => {
      ignoreClick = false;
      press = { x: event.clientX, y: event.clientY };
    });
    surface.addEventListener('pointerup', () => { press = null; });
    surface.addEventListener('pointercancel', () => {
      press = null; ignoreClick = true; hovering = false; update();
    });
    // A native button covers mouse, touch, Enter, Space and assistive tech.
    surface.addEventListener('click', (event) => {
      if (ignoreClick && event.detail !== 0) return;
      pinned = !pinned;
      if (!pinned) hovering = false;
      update();
    });
    function reset() {
      hovering = false; pinned = false; press = null;
      radius = 0; targetRadius = 0;
      stop(); paint();
      surface.classList.remove('is-active', 'is-pinned');
      surface.setAttribute('aria-pressed', 'false');
    }
    surface.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { event.preventDefault(); reset(); }
    });
    surface.addEventListener('blur', reset);
    window.addEventListener('blur', reset);
    window.addEventListener('resize', reset, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
    motion.addEventListener('change', () => { reset(); update(); });
    function ready() {
      if (!alternateImage.naturalWidth) return unavailable();
      surface.disabled = false;
      surface.classList.remove('is-unavailable');
      update();
    }
    function unavailable() {
      reset(); surface.disabled = true; surface.classList.add('is-unavailable');
    }
    alternateImage.addEventListener('load', ready);
    alternateImage.addEventListener('error', unavailable);
    if (alternateImage.complete) ready();
  });
})();
