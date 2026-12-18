(() => {
  'use strict';
  const button = document.querySelector('.spider-logo');
  if (!button) return;
  const badge = button.querySelector('.publisher-logo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = null;

  // This small cameo is independent of GSAP and the WebGL background.
  const character = '<svg viewBox="0 0 120 164" aria-hidden="true" focusable="false">' +
    '<g stroke="#15151C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M52 62 37 40Q29 28 48 12M68 62 83 40Q91 28 72 12" fill="none" stroke-width="15"/>' +
      '<path d="M52 62 37 40Q29 28 48 12M68 62 83 40Q91 28 72 12" fill="none" stroke="#2342D6" stroke-width="9"/>' +
      '<path d="m43 18 8-12 9 4 9-4 8 12-9 8-8-11-8 11Z" fill="#E0202F"/>' +
      '<path d="M44 58Q60 50 76 58L80 87Q60 106 40 87Z" fill="#E0202F"/>' +
      '<path d="m44 58-4 29 12 9 1-34M76 58l4 29-12 9-1-34" fill="#2342D6" stroke-width="2.5"/>' +
      '<path d="M42 66 24 81 11 68" fill="none" stroke-width="13"/>' +
      '<path d="M42 66 24 81 11 68" fill="none" stroke="#E0202F" stroke-width="8"/>' +
      '<path d="M12 70 5 62m8 6-2-13m3 13 6-10" fill="none" stroke="#15151C" stroke-width="6"/>' +
      '<path d="M12 70 5 62m8 6-2-13m3 13 6-10" fill="none" stroke="#E0202F" stroke-width="3"/>' +
      '<g class="spider-wave"><path d="m78 66 18 14 12-20" fill="none" stroke-width="13"/>' +
        '<path d="m78 66 18 14 12-20" fill="none" stroke="#E0202F" stroke-width="8"/>' +
        '<path d="m108 63-5-12m6 10 2-15m0 16 7-9" fill="none" stroke-width="6"/>' +
        '<path d="m108 63-5-12m6 10 2-15m0 16 7-9" fill="none" stroke="#E0202F" stroke-width="3"/></g>' +
      '<ellipse cx="60" cy="123" rx="29" ry="34" fill="#E0202F"/>' +
    '</g>' +
    '<g fill="none" stroke="#15151C" stroke-width="1.25" opacity=".75">' +
      '<path d="M60 90v66m-21-57 42 47m0-47-42 47M32 120h56M36 106q24 19 48 0M33 134q27-15 54 0M43 150q17-13 34 0"/>' +
      '<path d="M53 57h14m-15 7h16m-15 25h14"/>' +
    '</g>' +
    '<g fill="#FBFAF5" stroke="#15151C" stroke-width="3.7" stroke-linejoin="round">' +
      '<path d="m36 122 21 10q-3 15-13 8-6-4-8-18Z"/>' +
      '<path class="spider-wink" d="m84 122-21 10q3 15 13 8 6-4 8-18Z"/>' +
    '</g>' +
    '<g stroke="#15151C" stroke-width="1.5" fill="none"><path d="m57 72-4-4m4 7-5-1m5 5-5 3m11-10 4-4m-4 7 5-1m-5 5 5 3"/></g>' +
    '<ellipse cx="60" cy="76" rx="2.5" ry="5" fill="#15151C"/>' +
  '</svg>';

  const venomCharacter = '<svg viewBox="-12 0 144 170" aria-hidden="true" focusable="false">' +
    // Flowing symbiote tendrils behind Venom's hanging shoulders & legs (with cool-silver rim sheen so they pop on #050608!)
    '<g fill="none" stroke-linecap="round">' +
      '<path d="M44 68C26 60 12 46 2 28M39 79C20 82 6 95 -4 110M77 68C95 58 110 46 122 30M81 82C100 84 114 96 124 112" stroke="#040508" stroke-width="5.2"/>' +
      '<path d="M44 68C26 60 12 46 2 28M39 79C20 82 6 95 -4 110M77 68C95 58 110 46 122 30M81 82C100 84 114 96 124 112" stroke="#A6B7CE" stroke-width="1.5" opacity=".78"/>' +
    '</g>' +
    // Subtle outer silver-slate comic rim around full silhouette so Venom reads crisply against obsidian dark mode
    '<g fill="none" stroke="#9AA9C0" stroke-width="17.5" stroke-linecap="round" stroke-linejoin="round" opacity=".55">' +
      '<path d="M52 62 36 40Q28 27 47 12M68 62 84 40Q92 27 73 12"/>' +
      '<path d="M41 66 23 81 10 67" stroke-width="15.5"/>' +
      '<path class="spider-wave" d="m79 66 18 14 12-20" stroke-width="15.5"/>' +
    '</g>' +
    // Main obsidian muscular body with crisp ink outlines & cool graphite fill
    '<g stroke="#040508" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M52 62 36 40Q28 27 47 12M68 62 84 40Q92 27 73 12" fill="none" stroke-width="15.5"/>' +
      '<path d="M52 62 36 40Q28 27 47 12M68 62 84 40Q92 27 73 12" fill="none" stroke="#141923" stroke-width="9.5"/>' +
      // Boots gripping the symbiote web thread
      '<path d="m42 18 8-12 10 4 10-4 8 12-9 8-9-11-9 11Z" fill="#0E121A" stroke="#8F9FB8" stroke-width="1.6"/>' +
      '<path d="m42 18 8-12 10 4 10-4 8 12-9 8-9-11-9 11Z" fill="#0B0E14" stroke="#040508" stroke-width="3"/>' +
      // Broad muscular upside-down Venom torso
      '<path d="M40 57Q60 47 80 57L84 88Q60 110 36 88Z" fill="#0B0E14" stroke="#8F9FB8" stroke-width="5.2"/>' +
      '<path d="M40 57Q60 47 80 57L84 88Q60 110 36 88Z" fill="#0B0E14" stroke="#040508" stroke-width="3.6"/>' +
      // Left arm & clawed symbiote hand
      '<path d="M41 66 23 81 10 67" fill="none" stroke-width="13.5"/>' +
      '<path d="M41 66 23 81 10 67" fill="none" stroke="#141923" stroke-width="8"/>' +
      '<path d="M11 69 3 60m9 7-3-14m4 14 7-11" fill="none" stroke="#9AA9C0" stroke-width="6.2"/>' +
      '<path d="M11 69 3 60m9 7-3-14m4 14 7-11" fill="none" stroke="#0A0C12" stroke-width="3.4"/>' +
      // Waving right arm & clawed symbiote hand
      '<g class="spider-wave">' +
        '<path d="m79 66 18 14 12-20" fill="none" stroke-width="13.5"/>' +
        '<path d="m79 66 18 14 12-20" fill="none" stroke="#141923" stroke-width="8"/>' +
        '<path d="m109 62-5-13m6 11 3-16m0 17 8-10" fill="none" stroke="#9AA9C0" stroke-width="6.2"/>' +
        '<path d="m109 62-5-13m6 11 3-16m0 17 8-10" fill="none" stroke="#0A0C12" stroke-width="3.4"/>' +
      '</g>' +
      // Sculpted Venom head with crisp cool-silver outer rim so it pops cleanly off obsidian dark mode
      '<ellipse cx="60" cy="126" rx="31" ry="36" fill="#090C11" stroke="#9AA9C0" stroke-width="5.2"/>' +
      '<ellipse cx="60" cy="126" rx="31" ry="36" fill="#090C11" stroke="#040508" stroke-width="3.6"/>' +
    '</g>' +
    // Crisp 2-tone cel-shaded cool-silver comic highlights (matching rooftop & Behind-the-Mask Venom!)
    '<g fill="none" stroke-linecap="round">' +
      '<path d="M35 39Q32 29 44 17M85 39Q88 29 76 17" stroke="#8A9BB5" stroke-width="2.4" opacity=".82"/>' +
      '<path d="M40 62Q60 53 80 62" stroke="#4D5B72" stroke-width="3.2" opacity=".8"/>' +
      '<path d="M42 103Q60 93 78 103" stroke="#7E90AA" stroke-width="2.2" opacity=".75"/>' +
      '<path d="M35 122Q36 101 52 95" stroke="#C8D6EA" stroke-width="2.6" opacity=".82"/>' +
      '<path d="M84 126Q83 147 68 156" stroke="#6E7F99" stroke-width="2.2" opacity=".68"/>' +
      '<path d="M25 78 15 69" stroke="#B6C5DA" stroke-width="1.8" opacity=".78"/>' +
    '</g>' +
    // Upside-down iconic bent-elbow white Venom chest spider emblem (matching rooftop & Behind-the-Mask chest spider!)
    '<g fill="none" stroke="#F0F5FC" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M57 76 47 72 41 64M56 79 44 79 38 74M56 82 46 86 41 93M58 84 50 91 47 97"/>' +
      '<path d="M63 76 73 72 79 64M64 79 76 79 82 74M64 82 74 86 79 93M62 84 70 91 73 97"/>' +
    '</g>' +
    '<path d="M60 64L64.5 72L63 79L60 82L57 79L55.5 72Z" fill="#F0F5FC"/>' +
    '<path d="M60 82L63 86L60 92L57 86Z" fill="#D2DDEB"/>' +
    // Iconic jagged curved milky-white Venom eyes (with winking right eye!)
    '<g fill="#F7FAFE" stroke="#040508" stroke-width="1.5" stroke-linejoin="round">' +
      '<path d="M33 119C41 124 51 128 57 134C54 146 44 147 38 140C33 135 31 127 33 119Z"/>' +
      '<path class="spider-wink" d="M87 119C79 124 69 128 63 134C66 146 76 147 82 140C87 135 89 127 87 119Z"/>' +
    '</g>' +
    // Subtle fierce white fang/grin accent hint? Keep sleek masked Venom eyes matching Behind-the-Mask & rooftop!
    '<path d="M48 112Q60 107 72 112" fill="none" stroke="#53627A" stroke-width="1.4" opacity=".65"/>' +
  '</svg>';

  function finish() {
    if (!playing) return;
    clearTimeout(playing.timer);
    playing.animations.forEach(animation => animation.cancel());
    playing.element.remove();
    button.classList.remove('spider-is-playing');
    button.removeAttribute('aria-busy');
    playing = null;
  }

  button.addEventListener('pointerdown', event => event.stopPropagation());
  button.addEventListener('pointerup', event => event.stopPropagation());

  button.addEventListener('click', () => {
    if (window.VenomTheme?.isTransitioning()) return;
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - doc.clientHeight);
    const scrollTop = window.scrollY || doc.scrollTop;
    if (maxScroll > 0 && scrollTop / maxScroll > 0.35) {
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
    }
    if (playing) return;
    const rect = badge.getBoundingClientRect();
    const left = Math.max(6, Math.min(rect.left + rect.width / 2 - 92, innerWidth - 190));
    const anchor = rect.left + rect.width / 2 - left;
    const drop = Math.min(118, Math.max(50, innerHeight - rect.bottom - 162));
    const effect = document.createElement('div');
    effect.className = 'spider-surprise';
    effect.setAttribute('aria-hidden', 'true');
    effect.style.left = left + 'px';
    effect.style.top = rect.bottom - 3 + 'px';
    effect.style.height = drop + 160 + 'px';
    effect.style.setProperty('--drop', drop + 'px');
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const thread = isDark
      ? 'M' + anchor.toFixed(1) + ' 0Q' + (anchor + 14).toFixed(1) + ' ' + (drop * 0.35).toFixed(1) + ' ' + (anchor - 8).toFixed(1) + ' ' + (drop * 0.68).toFixed(1) + 'T92 ' + drop
      : 'M' + anchor.toFixed(1) + ' 0Q' + anchor.toFixed(1) + ' ' + (drop / 2) + ' 92 ' + drop;
    effect.innerHTML = isDark
      ? '<svg class="spider-thread" viewBox="0 0 184 ' + drop + '" style="height:' + drop + 'px" aria-hidden="true">' +
        '<path d="' + thread + '" fill="none" stroke="#8E9FB8" stroke-width="7.4" stroke-linecap="round" opacity=".55"/>' +
        '<path d="' + thread + '" fill="none" stroke="#06080D" stroke-width="5.2" stroke-linecap="round"/>' +
        '<path d="' + thread + '" fill="none" stroke="#D8E3F2" stroke-width="1.5" opacity=".82"/></svg>' +
        '<div class="spider-hanger">' + venomCharacter + '</div><span class="spider-thwip">LASH!</span>'
      : '<svg class="spider-thread" viewBox="0 0 184 ' + drop + '" style="height:' + drop + 'px" aria-hidden="true">' +
        '<path d="' + thread + '" fill="none" stroke="#FBFAF5" stroke-width="5"/>' +
        '<path d="' + thread + '" fill="none" stroke="#15151C" stroke-width="1.5"/></svg>' +
        '<div class="spider-hanger">' + character + '</div><span class="spider-thwip">THWIP!</span>';
    document.body.appendChild(effect);
    button.classList.add('spider-is-playing');
    button.setAttribute('aria-busy', 'true');
    playing = { element: effect, animations: [], timer: null };
    const animate = (element, frames, timing) => playing.animations.push(element.animate(frames, timing));

    if (reduced.matches || typeof effect.animate !== 'function') {
      effect.classList.add('is-reduced');
      playing.timer = setTimeout(finish, 1200);
      return;
    }

    const duration = 1800;
    animate(effect.querySelector('.spider-hanger'), [
      { transform:'translateY(-156px) rotate(-12deg)', opacity:0, offset:0 },
      { transform:'translateY(-130px) rotate(-12deg)', opacity:1, offset:.05, easing:'cubic-bezier(.18,.7,.3,1)' },
      { transform:'translateY(' + (drop + 11) + 'px) rotate(8deg)', opacity:1, offset:.28, easing:'ease-in-out' },
      { transform:'translateY(' + drop + 'px) rotate(-6deg)', opacity:1, offset:.4, easing:'ease-in-out' },
      { transform:'translateY(' + drop + 'px) rotate(4deg)', opacity:1, offset:.53, easing:'ease-in-out' },
      { transform:'translateY(' + drop + 'px) rotate(-2deg)', opacity:1, offset:.67, easing:'ease-in-out' },
      { transform:'translateY(' + drop + 'px) rotate(0deg)', opacity:1, offset:.77, easing:'cubic-bezier(.7,0,.85,.5)' },
      { transform:'translateY(-163px) rotate(8deg)', opacity:0, offset:1 }
    ], { duration, fill:'both' });
    animate(effect.querySelector('.spider-thread'), [
      { transform:'scaleY(.01)', opacity:0, offset:0 },
      { transform:'scaleY(.01)', opacity:1, offset:.08 },
      { transform:'scaleY(1.09)', opacity:1, offset:.28 },
      { transform:'scaleY(1)', opacity:1, offset:.4 },
      { transform:'scaleY(1)', opacity:1, offset:.77 },
      { transform:'scaleY(0)', opacity:0, offset:1 }
    ], { duration, fill:'both' });
    animate(effect.querySelector('.spider-thwip'), [
      { opacity:0, transform:'rotate(-10deg) scale(.3)', offset:0 },
      { opacity:0, transform:'rotate(-10deg) scale(.3)', offset:.24 },
      { opacity:1, transform:'rotate(10deg) scale(1.1)', offset:.33 },
      { opacity:1, transform:'rotate(7deg) scale(1)', offset:.43 },
      { opacity:1, transform:'rotate(7deg) scale(1)', offset:.71 },
      { opacity:0, transform:'rotate(15deg) scale(.7)', offset:.83 },
      { opacity:0, transform:'rotate(15deg) scale(.7)', offset:1 }
    ], { duration, fill:'both' });
    animate(effect.querySelector('.spider-wave'), [
      { transform:'rotate(-9deg)' }, { transform:'rotate(13deg)' }, { transform:'rotate(-9deg)' }
    ], { duration:230, delay:560, iterations:3, easing:'ease-in-out' });
    animate(effect.querySelector('.spider-wink'), [
      { transform:'scaleY(1)' }, { transform:'scaleY(.12)' }, { transform:'scaleY(1)' }
    ], { duration:200, delay:980, easing:'ease-in-out' });
    animate(badge, [
      { transform:'rotate(-4deg) scale(1)' },
      { transform:'rotate(7deg) scale(.92)' },
      { transform:'rotate(-8deg) scale(1.08)' },
      { transform:'rotate(-4deg) scale(1)' }
    ], { duration:420, easing:'ease-out' });
    playing.timer = setTimeout(finish, duration);
  });

  let lastWidth = window.innerWidth;
  addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    finish();
  }, { passive: true });
  addEventListener('pagehide', finish);
  addEventListener('venomthemetransitionstart', finish);
  addEventListener('venomthemechange', finish);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  reduced.addEventListener('change', finish);
})();
