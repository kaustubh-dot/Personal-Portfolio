/* Contour-aligned face reveal with a bounded SVG liquid trail. */
(() => {
  const svgNS = 'http://www.w3.org/2000/svg';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let instance = 0;
  const svgNode = (name, attrs = {}, parent) => {
    const node = document.createElementNS(svgNS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (parent) parent.appendChild(node);
    return node;
  };

  async function initSurface(surface) {
    const source = surface.querySelector('[data-face-source]');
    const art = surface.querySelector('.face-reveal__art');
    if (!source || !art || !surface.dataset.faceGeometry) return;
    try {
      if (!source.getAttribute('src') && source.dataset.src) {
        source.src = source.dataset.src;
      }
      const [geometry] = await Promise.all([
        fetch(surface.dataset.faceGeometry).then(response => {
          if (!response.ok) throw new Error('Face geometry unavailable');
          return response.json();
        }),
        source.decode()
      ]);
      const { width, height, bounds, path, rows, silhouette } = geometry;
      // Align once at load. Each source scanline is fitted to the measured head
      // contour; the unmodified comic illustration remains the default image.
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d');
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.save();
      context.clip(new Path2D(path));
      // Full integer-height destination rows avoid fractional coverage alpha
      // differences between Chromium canvas rasterizers (224 vs 255 alpha).
      rows.forEach(([y, left, right, sourceY, sourceLeft, sourceRight]) => {
        context.drawImage(source, sourceLeft, sourceY - .6, Math.max(1, sourceRight - sourceLeft), 1.3,
          left - .7, y, Math.max(1, right - left) + 1.4, 1);
      });
      context.restore();
      const id = 'face-liquid-' + ++instance;
      const overlay = svgNode('svg', {
        class: 'face-reveal__alternate', viewBox: `0 0 ${width} ${height}`,
        'aria-hidden': 'true', focusable: 'false'
      }, art);
      const defs = svgNode('defs', {}, overlay);
      // CSS masks only hide pixels. A clip path also excludes the transparent
      // margins from hit testing, so page clicks reach the background there.
      if (silhouette) {
        const hitClip = svgNode('clipPath', { id: id + '-silhouette', clipPathUnits: 'objectBoundingBox' }, defs);
        svgNode('path', { d: silhouette, transform: `scale(${1 / width} ${1 / height})` }, hitClip);
        art.style.clipPath = `url(#${id}-silhouette)`;
      }
      const clip = svgNode('clipPath', { id: id + '-contour' }, defs);
      svgNode('path', { d: path }, clip);
      const region = { x: bounds.x - 90, y: bounds.y - 90, width: bounds.width + 180, height: bounds.height + 180 };
      const filter = svgNode('filter', {
        id: id + '-goo', ...region, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB'
      }, defs);
      svgNode('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 6, result: 'soft' }, filter);
      svgNode('feColorMatrix', {
        in: 'soft', type: 'matrix', values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 18 -7'
      }, filter);
      // Animate the outline, never the face opacity. The blur still merges
      // drops into a liquid shape; a final threshold removes the translucent
      // band that lets the red mask and web lines mix with the photograph.
      // Constant white RGB also keeps luminance and alpha compositing aligned.
      const coverage = svgNode('feComponentTransfer', {}, filter);
      svgNode('feFuncA', { type: 'discrete', tableValues: '0 1' }, coverage);
      const mask = svgNode('mask', {
        id: id + '-mask', ...region, maskUnits: 'userSpaceOnUse', 'mask-type': 'alpha'
      }, defs);
      const liquid = svgNode('g', { filter: `url(#${id}-goo)`, fill: 'white' }, mask);
      const tailNodes = Array.from({ length: 160 }, () => svgNode('circle', { r: 0 }, liquid));
      const lead = svgNode('ellipse', { rx: 0, ry: 0 }, liquid);
      const clipped = svgNode('g', { 'clip-path': `url(#${id}-contour)` }, overlay);
      const revealed = svgNode('g', { mask: `url(#${id}-mask)` }, clipped);
      const alignedHref = await new Promise((resolve) => {
        if (typeof canvas.toBlob === 'function') {
          canvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              window.addEventListener('pagehide', () => URL.revokeObjectURL(url), { once: true });
              resolve(url);
            } else {
              resolve(canvas.toDataURL('image/png'));
            }
          }, 'image/png');
        } else {
          resolve(canvas.toDataURL('image/png'));
        }
      });
      svgNode('image', { href: alignedHref, width, height }, revealed);
      svgNode('path', { d: path, fill: 'none', stroke: '#15151c', 'stroke-width': 1.8 }, revealed);

      const baseRadius = bounds.width * .24;
      const fullRadius = Math.hypot(bounds.width, bounds.height) * 1.08;
      const trailLife = 2600;
      let hovering = false, pinned = false, frame = 0, previousTime = 0, activeTailCount = 0;
      let x = 0, y = 0, targetX = 0, targetY = 0, radius = 0, lastMove = 0;
      let history = [], press = null, ignoreClick = false;
      const stop = () => { cancelAnimationFrame(frame); frame = 0; previousTime = 0; };
      function pruneHistory(now) {
        let write = 0;
        for (let i = 0; i < history.length; i++) {
          if (now - history[i].time < trailLife) history[write++] = history[i];
        }
        history.length = write;
      }
      function paint(px, py, size, now, retiring = false) {
        pruneHistory(now);
        // Keep living drops in place. Reserve a few slots for the outgoing
        // leading area; pointer event bursts must never evict a visible drop.
        if (history.length >= tailNodes.length - (retiring ? 0 : 12)) return;
        if (!retiring && history.some(point => now - point.time < 90 && Math.hypot(px - point.x, py - point.y) < 12)) return;
        history.push({ x: px, y: py, radius: size, time: now });
      }
      function retireLead(now) {
        if (radius > .3) paint(x, y, radius, now, true);
      }
      function state() {
        surface.classList.toggle('is-pinned', pinned);
        surface.classList.toggle('is-reduced-motion', motion.matches);
        surface.setAttribute('aria-pressed', String(pinned));
        document.documentElement.classList.toggle('face-pointer-active', hovering);
        if (pinned || motion.matches) revealed.removeAttribute('mask');
        else revealed.setAttribute('mask', `url(#${id}-mask)`);
      }
      function animate(now) {
        const dt = previousTime ? Math.min(now - previousTime, 50) : 16;
        previousTime = now;
        const dx = targetX - x, dy = targetY - y;
        const speed = Math.min(1, Math.hypot(dx, dy) / 65);
        x += dx * (1 - Math.exp(-dt / 38));
        y += dy * (1 - Math.exp(-dt / 38));
        // Movement paints a narrow connected trail. Pausing opens the whole
        // accurately aligned face, including the temples and lower jaw.
        const dwell = hovering ? Math.max(0, Math.min(1, (now - lastMove - 420) / 560)) : 0;
        const targetRadius = hovering ? baseRadius + (fullRadius - baseRadius) * dwell : 0;
        radius += (targetRadius - radius) * (1 - Math.exp(-dt / (hovering ? 95 : 260)));
        lead.setAttribute('cx', x.toFixed(2)); lead.setAttribute('cy', y.toFixed(2));
        lead.setAttribute('rx', (radius * (1 + speed * .3)).toFixed(2));
        lead.setAttribute('ry', (radius * (1 - speed * .1)).toFixed(2));
        lead.setAttribute('transform', `rotate(${Math.atan2(dy, dx) * 180 / Math.PI} ${x} ${y})`);
        pruneHistory(now);
        const count = history.length;
        for (let i = 0; i < count; i++) {
          const point = history[i];
          const node = tailNodes[i];
          const life = Math.max(0, 1 - (now - point.time) / trailLife);
          node.setAttribute('cx', point.x.toFixed(2)); node.setAttribute('cy', point.y.toFixed(2));
          node.setAttribute('r', (point.radius * life * life * (3 - 2 * life)).toFixed(2));
        }
        for (let i = count; i < activeTailCount; i++) {
          tailNodes[i].setAttribute('r', '0');
        }
        activeTailCount = count;
        const unsettled = Math.abs(x - targetX) + Math.abs(y - targetY) + Math.abs(targetRadius - radius) > .3;
        if (unsettled || history.length || (hovering && dwell < 1)) frame = requestAnimationFrame(animate);
        else {
          frame = 0; previousTime = 0;
          if (!hovering) { lead.setAttribute('rx', 0); lead.setAttribute('ry', 0); surface.classList.remove('is-active'); }
        }
      }
      function update() {
        state();
        if (pinned || motion.matches) {
          stop(); history = [];
          surface.classList.toggle('is-active', pinned || hovering);
          return;
        }
        if (hovering || radius > 0 || history.length) surface.classList.add('is-active');
        if (!frame) frame = requestAnimationFrame(animate);
      }
      function facePoint(event) {
        const matrix = overlay.getScreenCTM();
        if (!matrix) return null;
        // SVG's inverse transform includes ancestor scaling and rotation.
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
        const rowIndex = Math.round(point.y) - rows[0][0];
        const row = rows[rowIndex];
        if (!row || point.x < row[1] - 7 || point.x > row[2] + 7) return null;
        return { x: Math.max(row[1], Math.min(row[2], point.x)), y: point.y };
      }
      function locate(event) {
        const hit = facePoint(event);
        if (!hit) return false;
        const nextX = hit.x;
        const nextY = hit.y;
        const now = performance.now();
        const distance = Math.hypot(nextX - targetX, nextY - targetY);
        if (!hovering) {
          // A new entry gets its own leading area while the old one finishes.
          retireLead(now);
          x = nextX; y = nextY; radius = 0; lastMove = now;
        } else if (distance > .6) {
          // A face opened by dwelling recedes independently instead of being
          // dragged to the next point and abruptly shrunk into the new hover.
          if (radius > baseRadius * 1.15) {
            retireLead(now);
            radius = baseRadius;
          }
          lastMove = now;
          const count = Math.min(16, Math.max(1, Math.ceil(distance / 12)));
          for (let i = 1; i <= count; i++) {
            const t = i / count;
            paint(targetX + (nextX - targetX) * t, targetY + (nextY - targetY) * t, baseRadius * .95, now);
          }
        }
        targetX = nextX; targetY = nextY;
        return true;
      }
      function leave() {
        if (hovering && !pinned && !motion.matches) {
          retireLead(performance.now());
          radius = 0;
        }
        hovering = false;
        update();
      }
      function pointer(event) {
        if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 12) ignoreClick = true;
        if (event.pointerType === 'touch' || surface.disabled) return;
        if (locate(event)) { hovering = true; update(); }
        else leave();
      }
      surface.addEventListener('pointerenter', pointer);
      surface.addEventListener('pointermove', pointer);
      surface.addEventListener('pointerleave', leave);
      surface.addEventListener('pointerdown', event => { ignoreClick = false; press = { x: event.clientX, y: event.clientY }; });
      surface.addEventListener('pointerup', () => { press = null; });
      surface.addEventListener('pointercancel', () => { press = null; ignoreClick = true; leave(); });
      surface.addEventListener('click', event => {
        if (event.detail !== 0 && (ignoreClick || !facePoint(event))) return;
        pinned = !pinned;
        if (!pinned) { hovering = false; radius = fullRadius; history = []; }
        update();
      });
      function reset() {
        stop(); hovering = false; pinned = false; radius = 0; history.length = 0; press = null;
        lead.setAttribute('rx', 0); lead.setAttribute('ry', 0);
        for (let i = 0; i < activeTailCount; i++) tailNodes[i].setAttribute('r', '0');
        activeTailCount = 0;
        surface.classList.remove('is-active'); state();
      }
      surface.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); reset(); } });
      surface.addEventListener('blur', reset);
      window.addEventListener('blur', reset);
      let lastWidth = window.innerWidth;
      window.addEventListener('resize', () => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        reset();
      }, { passive: true });
      document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
      motion.addEventListener('change', reset);
      new IntersectionObserver(entries => { if (!entries[0].isIntersecting) reset(); }).observe(surface);
      surface.disabled = false;
      surface.classList.remove('is-unavailable');
      state();
    } catch (error) {
      surface.disabled = true;
      surface.classList.add('is-unavailable');
      console.warn('Face reveal unavailable:', error.message);
    }
  }

  document.querySelectorAll('[data-face-reveal]').forEach((surface) => {
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (nearObserver) nearObserver.disconnect();
      initSurface(surface);
    };
    let nearObserver = null;
    if ('IntersectionObserver' in window) {
      nearObserver = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) start();
      }, { rootMargin: '600px 0px' });
      nearObserver.observe(surface);
    }
    const scheduleIdle = () => {
      if (started) return;
      if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 3500 });
      else setTimeout(start, 2000);
    };
    if (document.readyState === 'complete') scheduleIdle();
    else window.addEventListener('load', scheduleIdle, { once: true });
  });
})();
