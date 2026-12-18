(() => {
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (!window.gsap || !window.ScrollTrigger) { window.finishPortfolioIntro?.(); return; }
gsap.registerPlugin(ScrollTrigger);

function initScene() {
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xFBFAF5, 26, 60);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);
camera.position.set(-2, 3.5, 14);

const INK = 0x15151C;
const RED = 0xE0202F;
let isDarkTheme = document.documentElement.getAttribute('data-theme') === 'dark';

function windowTexture(w, h, dark = false) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = dark ? '#0B0D12' : '#EFEBDE';
  x.fillRect(0, 0, 64, 128);
  for (let r = 8; r < 124; r += 14) {
    for (let col = 8; col < 60; col += 14) {
      const rnd = Math.random();
      if (dark) {
        if (rnd < 0.64) {
          x.fillStyle = 'rgba(3,4,6,.95)';
        } else if (rnd < 0.86) {
          x.fillStyle = 'rgba(212,222,236,.76)';
        } else if (rnd < 0.94) {
          x.fillStyle = 'rgba(136,148,168,.64)';
        } else {
          x.fillStyle = 'rgba(224,30,58,.86)';
        }
      } else {
        x.fillStyle = rnd < 0.72 ? 'rgba(21,21,28,.8)' : 'rgba(255,196,0,.9)';
      }
      x.fillRect(col, r, 7, 8);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.repeat.set(Math.max(1, Math.round(w / 1.4)), Math.max(1, Math.round(h / 2.4)));
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

const city = new THREE.Group();
const buildingDefs = [
  [-13, 3, 7, -6], [-9.5, 2.6, 10, -5], [-6, 3.4, 14, -4.5], [-2.4, 2.4, 8, -6.5],
  [0.8, 3, 11, -5.5], [4.4, 2.8, 9, -6], [8.2, 3.6, 12.5, -2.6], [12.6, 3, 8, -6.2], [16.2, 3.4, 10.5, -5.4],
  [-17, 3, 9, -7], [19.8, 2.8, 7.5, -7]
];
const HERO_BIDX = 6;
const HERO_BH = 12.5;
let heroBuilding = null;
const buildingRefs = [];

buildingDefs.forEach((d, i) => {
  const [bx, bw, bh, bz] = d;
  const g = new THREE.BoxGeometry(bw, bh, bw);
  // Only the active theme's window texture is built up front; the other is created on first switch.
  const firstTex = windowTexture(bw, bh, isDarkTheme);
  const bMat = new THREE.MeshBasicMaterial({ map: firstTex });
  const m = new THREE.Mesh(g, bMat);
  m.position.set(bx, bh / 2 - 4.5, bz);
  city.add(m);

  const edgeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.9 });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat);
  edges.position.copy(m.position);
  city.add(edges);

  const ledgeMat = new THREE.MeshBasicMaterial({ color: INK });
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.22, bw + 0.3), ledgeMat);
  ledge.position.set(bx, bh - 4.5 + 0.11, bz);
  city.add(ledge);

  buildingRefs.push({ bMat, bw, bh, lightTex: isDarkTheme ? null : firstTex, darkTex: isDarkTheme ? firstTex : null, edgeMat, ledgeMat });

  if (i === HERO_BIDX) {
    heroBuilding = m;
  }
});
scene.add(city);

const farRow = new THREE.Group();
const farMats = [];
for (let i = 0; i < 16; i++) {
  const w = 2 + Math.random() * 2.5;
  const h = 4 + Math.random() * 8;
  const fm = new THREE.MeshBasicMaterial({ color: 0xD9D4C4, transparent: true, opacity: 0.55 });
  farMats.push(fm);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm);
  m.position.set(-22 + i * 3, h / 2 - 4.5, -16);
  farRow.add(m);
}
scene.add(farRow);

const clouds = new THREE.Group();
const cloudFillMats = [];
const cloudEdgeMats = [];
for (let i = 0; i < 4; i++) {
  const cg = new THREE.Group();
  for (let b = 0; b < 4; b++) {
    const cm = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
    cloudFillMats.push(cm);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.7 + Math.random() * 0.5, 10, 10), cm);
    s.position.set(b * 0.9 - 1.3, Math.random() * 0.3, 0);
    cg.add(s);

    const cem = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.12 });
    cloudEdgeMats.push(cem);
    const o = new THREE.LineSegments(new THREE.EdgesGeometry(s.geometry), cem);
    o.position.copy(s.position);
    cg.add(o);
  }
  cg.position.set(-14 + i * 9, 6.5 + Math.random() * 3, -10 - Math.random() * 4);
  cg.userData = { sp: 0.08 + Math.random() * 0.12 };
  clouds.add(cg);
}
scene.add(clouds);

// Rooftop launch anchor above the tall skyscraper ledge (no rooftop figure in either mode)
const perch = new THREE.Vector3(
  heroBuilding.position.x + 0.08,
  heroBuilding.position.y + (HERO_BH / 2) + 0.14,
  heroBuilding.position.z + 1.15
);
const roofLaunchPoint = perch.clone().add(new THREE.Vector3(-0.35, 0.25, 0.15));
function handWorld() {
  return roofLaunchPoint.clone();
}

const moon = new THREE.Group();
const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), new THREE.MeshBasicMaterial({ color: 0xFFE9A8 }));
const moonRing = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.78, 48), new THREE.MeshBasicMaterial({ color: INK }));
const moonRing2 = new THREE.Mesh(new THREE.RingGeometry(5.1, 5.17, 48), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.35 }));
moon.add(moonDisc, moonRing, moonRing2);
moon.position.set(perch.x + 0.2, perch.y + 2.5, perch.z - 6.5);
scene.add(moon);

const WEB_SEGS = 900;
const RADIAL = 6;
function buildWebCurve() {
  const h = handWorld();
  const pts = [
    h,
    h.clone().add(new THREE.Vector3(-3.2, 2.6, 1.2)),
    new THREE.Vector3(3.5, 8, -1),
    new THREE.Vector3(-1, 5, 2.5),
    new THREE.Vector3(-6, 9, -2),
    new THREE.Vector3(-11, 5.5, 3),
    new THREE.Vector3(-16, 10, -3),
    new THREE.Vector3(-21, 6.5, 2),
    new THREE.Vector3(-27, 10.5, -4),
    new THREE.Vector3(-33, 7.5, 1)
  ];
  return new THREE.CatmullRomCurve3(pts);
}

let webCurve = buildWebCurve();
const webGeo = new THREE.TubeGeometry(webCurve, WEB_SEGS, 0.045, RADIAL, false);
const web = new THREE.Mesh(webGeo, new THREE.MeshBasicMaterial({ color: INK }));
web.geometry.setDrawRange(0, 0);
scene.add(web);

const web2 = new THREE.Mesh(
  new THREE.TubeGeometry(webCurve, WEB_SEGS, 0.016, RADIAL, false),
  new THREE.MeshBasicMaterial({ color: RED })
);
web2.position.y = 0.09;
web2.geometry.setDrawRange(0, 0);
scene.add(web2);

const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: RED }));
const tipRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.3, 0.02, 6, 24),
  new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.7 })
);
tip.visible = false;
tipRing.visible = false;
scene.add(tip, tipRing);

const checkpoints = [];
const checkpointMats = [];
[0.22, 0.45, 0.68, 0.9].forEach((at) => {
  const grp = new THREE.Group();
  const SP = 10;
  for (let s = 0; s < SP; s++) {
    const a = s / SP * Math.PI * 2;
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0)
    ]);
    const lm = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.8 });
    checkpointMats.push(lm);
    grp.add(new THREE.Line(g, lm));
  }
  for (let r = 0.25; r <= 0.85; r += 0.2) {
    const ringPts = [];
    for (let s = 0; s <= SP; s++) {
      const a = s / SP * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    const rm = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.6 });
    checkpointMats.push(rm);
    grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), rm));
  }
  const p = webCurve.getPointAt(at);
  grp.position.copy(p);
  grp.scale.setScalar(0);
  grp.userData = { at, shown: false };
  scene.add(grp);
  checkpoints.push(grp);
});

function applySceneTheme(dark) {
  isDarkTheme = !!dark;
  scene.fog.color.setHex(dark ? 0x050608 : 0xFBFAF5);

  buildingRefs.forEach((b) => {
    const key = dark ? 'darkTex' : 'lightTex';
    b[key] = b[key] || windowTexture(b.bw, b.bh, dark);
    b.bMat.map = b[key];
    b.bMat.needsUpdate = true;
    b.edgeMat.color.setHex(dark ? 0x465062 : INK);
    b.edgeMat.opacity = dark ? 0.65 : 0.9;
    b.ledgeMat.color.setHex(dark ? 0x040507 : INK);
  });

  farMats.forEach((fm) => {
    fm.color.setHex(dark ? 0x12151C : 0xD9D4C4);
    fm.opacity = dark ? 0.74 : 0.55;
  });

  cloudFillMats.forEach((cm) => cm.color.setHex(dark ? 0x13161D : 0xFFFFFF));
  cloudEdgeMats.forEach((cem) => {
    cem.color.setHex(dark ? 0x8A96AC : INK);
    cem.opacity = dark ? 0.28 : 0.12;
  });

  moonDisc.material.color.setHex(dark ? 0xC6D0DF : 0xFFE9A8);
  moonRing.material.color.setHex(dark ? 0x040507 : INK);
  moonRing2.material.color.setHex(dark ? 0x9AA6BA : INK);
  moonRing2.material.opacity = dark ? 0.48 : 0.35;

  web.material.color.setHex(dark ? 0xE8EEF6 : INK);
  web2.material.color.setHex(dark ? 0xE01E3A : RED);
  tip.material.color.setHex(dark ? 0xE01E3A : RED);
  tipRing.material.color.setHex(dark ? 0xC4CEDE : INK);
  checkpointMats.forEach((m) => m.color.setHex(dark ? 0xBCC8DC : INK));

  // Render synchronously so View Transitions snapshots the updated dark/light 3D scene immediately
  renderer.render(scene, camera);
}

applySceneTheme(isDarkTheme);
window.addEventListener('venomthemechange', (e) => {
  applySceneTheme(e.detail && e.detail.isDark);
});

let webProgress = 0;
let webTarget = 0;

const progressFill = document.getElementById('progFill');
let scrollQueued = false;
function syncScroll() {
  scrollQueued = false;
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  webTarget = p;
  progressFill.style.width = p * 100 + '%';
}
// Coalesce scroll events so layout reads and style writes happen once per frame.
addEventListener('scroll', () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(syncScroll);
}, { passive: true });

const camBase = { x: 0, y: 5, z: 14 };
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / innerWidth - 0.5;
  mouse.y = e.clientY / innerHeight - 0.5;
});

const shots = [];
const WORDS = ['THWACK!', 'BAM!', 'ZAP!', 'GOTCHA!', 'SNAP!'];

function comicBurst(x, y) {
  const el = document.createElement('div');
  el.className = 'burst';
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  const col = Math.random() < 0.5 ? '#E0202F' : '#2342D6';
  el.innerHTML = `<svg viewBox="0 0 100 100"><polygon points="50,2 58,30 88,12 70,38 98,46 70,56 86,84 56,68 50,98 42,68 14,86 30,56 2,48 30,40 12,12 42,30" fill="${col}" stroke="#15151C" stroke-width="3"/></svg><b>${word}</b>`;
  document.body.appendChild(el);
  gsap.fromTo(el, { scale: 0, rotate: -20 }, { scale: 1, rotate: 6, duration: 0.35, ease: 'back.out(3)' });
  gsap.to(el, { scale: 0, opacity: 0, duration: 0.3, delay: 0.55, ease: 'back.in(2)', onComplete: () => el.remove() });
}

function webSplat(x, y) {
  const el = document.createElement('div');
  el.className = 'websplat';
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  let spokes = '';
  let rings = '';
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    spokes += `<line x1="60" y1="60" x2="${60 + Math.cos(a) * 56}" y2="${60 + Math.sin(a) * 56}"/>`;
  }
  for (let r = 14; r <= 52; r += 13) {
    let d = '';
    for (let i = 0; i <= 10; i++) {
      const a = i / 10 * Math.PI * 2;
      d += (i === 0 ? 'M' : 'L') + (60 + Math.cos(a) * r) + ',' + (60 + Math.sin(a) * r);
    }
    rings += `<path d="${d}Z" fill="none"/>`;
  }
  el.innerHTML = `<svg width="120" height="120" viewBox="0 0 120 120" stroke="#15151C" stroke-width="1.6" opacity=".75">${spokes}${rings}</svg>`;
  document.body.appendChild(el);
  gsap.fromTo(el, { scale: 0.2, opacity: 1, rotate: Math.random() * 40 - 20 }, { scale: 1, duration: 0.3, ease: 'back.out(2)' });
  gsap.to(el, { opacity: 0, scale: 1.15, duration: 0.6, delay: 0.5, onComplete: () => el.remove() });
}

// Distinct dark-mode click animation: realistic 3D wet-obsidian Sony Venom symbiote goo splatter + gritty SFX word!
const VENOM_WORDS = ['VENOM!', 'LASH!', 'BITE!', 'STRIKE!', 'RIOT!', 'SNAP!'];
const venomSplatPreload = new Image();
venomSplatPreload.decoding = 'async';
venomSplatPreload.src = 'assets/images/venom-splat.webp?v=venom-v6';

function venomGooSplash(x, y) {
  const el = document.createElement('div');
  el.className = 'venom-goo-splash';
  el.style.left = x + 'px';
  el.style.top = y + 'px';

  const variant = Math.floor(Math.random() * 3);
  const bgPosX = variant === 0 ? '0%' : variant === 1 ? '50%' : '100%';
  const rot = Math.round(Math.random() * 360);
  const flipX = Math.random() < 0.5 ? 1 : -1;
  const word = VENOM_WORDS[Math.floor(Math.random() * VENOM_WORDS.length)];
  const wordRot = (Math.random() * 14 - 7).toFixed(1);
  const isCrimsonWord = Math.random() < 0.42;

  el.innerHTML =
    `<div class="vg-splat" style="background-position:${bgPosX} 0%"></div>` +
    `<b class="vg-word${isCrimsonWord ? ' is-crimson' : ''}">${word}</b>`;

  document.body.appendChild(el);

  const tl = gsap.timeline({ onComplete: () => el.remove() });
  const splat = el.querySelector('.vg-splat');
  const wordEl = el.querySelector('.vg-word');

  // High-velocity wet symbiote splatter impact -> slow heavy viscous creep -> clean retract
  tl.fromTo(splat,
    { scaleX: 0.16 * flipX, scaleY: 0.16, rotation: rot - 14, opacity: 0 },
    { scaleX: 1.04 * flipX, scaleY: 1.04, rotation: rot, opacity: 1, duration: 0.17, ease: 'power4.out' }, 0)
    .to(splat, { scaleX: 1.08 * flipX, scaleY: 1.11, y: 6, duration: 0.50, ease: 'power1.out' }, 0.17)
    .to(splat, { scaleX: 0.86 * flipX, scaleY: 0.94, y: 12, opacity: 0, duration: 0.30, ease: 'power2.in' }, 0.68);

  // Gritty comic SFX word punches cleanly inside the wet goo impact
  tl.fromTo(wordEl,
    { scale: 0.3, opacity: 0, rotation: parseFloat(wordRot) - 10 },
    { scale: 1.04, opacity: 1, rotation: parseFloat(wordRot), duration: 0.22, ease: 'back.out(2.4)' }, 0.04)
    .to(wordEl, { scale: 1, y: 3, duration: 0.40, ease: 'none' }, 0.26)
    .to(wordEl, { scale: 0.85, opacity: 0, duration: 0.26, ease: 'power2.in' }, 0.66);
}

const TAP_MOVE_LIMIT = 12;
const TAP_TIME_LIMIT = 650;
let touchPress = null;

const WEB_SHOT_CONTENT = 'a,button,input,textarea,select,option,label,summary,[role="button"],[contenteditable="true"],p,h1,h2,h3,h4,h5,h6,span,strong,em,small,li,dt,dd,figcaption,img,svg,video,nav,footer';
const SCROLLBAR_EDGE_PX = 18;
function isNearScrollbar(event) {
  const { clientWidth, clientHeight, scrollHeight, scrollWidth } = document.documentElement;
  if (event.clientX < 0 || event.clientY < 0 || event.clientX >= clientWidth || event.clientY >= clientHeight) {
    return true;
  }
  if (scrollHeight > clientHeight && event.clientX >= clientWidth - SCROLLBAR_EDGE_PX) {
    return true;
  }
  if (scrollWidth > clientWidth && event.clientY >= clientHeight - SCROLLBAR_EDGE_PX) {
    return true;
  }
  return false;
}
function isWebShotBlocked(target) {
  return !(target instanceof Element) || Boolean(target.closest(WEB_SHOT_CONTENT));
}

function fireWebShot(x, y) {
  if (reduceMotion) return;
  if (window.VenomTheme && window.VenomTheme.isTransitioning()) return;
  if (isDarkTheme) {
    venomGooSplash(x, y);
    return;
  }
  comicBurst(x, y);
  webSplat(x, y);
}

addEventListener('pointerdown', (e) => {
  if (isNearScrollbar(e) || isWebShotBlocked(e.target)) {
    touchPress = null;
    return;
  }

  if (e.pointerType === 'touch') {
    touchPress = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startedAt: performance.now(),
      moved: false
    };
    return;
  }

  if (e.button === 0) fireWebShot(e.clientX, e.clientY);
});

addEventListener('pointermove', (e) => {
  if (!touchPress || e.pointerId !== touchPress.id) return;
  if (isWebShotBlocked(e.target)) {
    touchPress = null;
    return;
  }
  const dx = e.clientX - touchPress.x;
  const dy = e.clientY - touchPress.y;
  if (Math.hypot(dx, dy) > TAP_MOVE_LIMIT) touchPress.moved = true;
});

addEventListener('pointerup', (e) => {
  if (!touchPress || e.pointerId !== touchPress.id) return;
  if (isWebShotBlocked(e.target)) {
    touchPress = null;
    return;
  }
  const elapsed = performance.now() - touchPress.startedAt;
  const isTap = !touchPress.moved && elapsed < TAP_TIME_LIMIT;
  const x = touchPress.x;
  const y = touchPress.y;
  touchPress = null;
  if (isTap) fireWebShot(x, y);
});

addEventListener('pointercancel', () => {
  touchPress = null;
});

const clock = new THREE.Clock();
const lookStart = new THREE.Vector3(perch.x - 4.6, perch.y - 2.2, perch.z);
const look = new THREE.Vector3();

// Cap rendering at ~60fps (no benefit on 120/144Hz panels) and, only if a device
// sustains well under 30fps, step the pixel ratio down toward 1 to keep motion smooth.
const MIN_FRAME_MS = 12;
const SLOW_FRAME_MS = 34;
let lastFrameAt = 0;
let sampledFrames = 0;
let slowFrames = 0;
const sceneStartedAt = performance.now();
function adaptResolution(frameMs, now) {
  if (now - sceneStartedAt < 2500 || frameMs > 250) return;
  if (document.documentElement.classList.contains('theme-transitioning')) return;
  sampledFrames++;
  if (frameMs > SLOW_FRAME_MS) slowFrames++;
  if (sampledFrames < 90) return;
  const struggling = slowFrames / sampledFrames > 0.4;
  sampledFrames = 0;
  slowFrames = 0;
  const ratio = renderer.getPixelRatio();
  if (struggling && ratio > 1) renderer.setPixelRatio(Math.max(1, ratio - 0.5));
}

function tick(now = performance.now()) {
  if (!reduceMotion) {
    if (now - lastFrameAt < MIN_FRAME_MS) {
      requestAnimationFrame(tick);
      return;
    }
    if (lastFrameAt) adaptResolution(now - lastFrameAt, now);
    lastFrameAt = now;
  }
  const dt = clock.getDelta();
  const t = clock.getElapsedTime();

  moon.lookAt(camera.position);
  const mp = 1 + Math.sin(t * 1.2) * 0.015;
  moon.scale.set(mp, mp, mp);

  webProgress += (webTarget - webProgress) * 0.08;
  const segsOn = Math.floor(webProgress * WEB_SEGS);
  web.geometry.setDrawRange(0, Math.max(0, segsOn * RADIAL * 6));
  web2.geometry.setDrawRange(0, Math.max(0, segsOn * RADIAL * 6));

  const tp = webCurve.getPointAt(Math.max(0.001, Math.min(0.999, webProgress)));
  const showTip = webProgress > 0.015;
  tip.visible = showTip;
  tipRing.visible = showTip;
  tip.position.copy(tp);
  tip.scale.setScalar(1 + Math.sin(t * 8) * 0.18);
  tipRing.position.copy(tp);
  tipRing.rotation.z = t * 3;
  tipRing.rotation.y = t * 2;
  tipRing.scale.setScalar(1 + Math.sin(t * 5) * 0.12);

  web.rotation.z = Math.sin(t * 0.8) * 0.012 + mouse.y * 0.02;
  web2.rotation.z = web.rotation.z;

  checkpoints.forEach((cp) => {
    if (!cp.userData.shown && webProgress > cp.userData.at) {
      cp.userData.shown = true;
      gsap.to(cp.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2.5)' });
    }
    if (cp.userData.shown && webProgress < cp.userData.at - 0.03) {
      cp.userData.shown = false;
      gsap.to(cp.scale, { x: 0, y: 0, z: 0, duration: 0.3 });
    }
    cp.lookAt(camera.position);
  });

  const followX = THREE.MathUtils.lerp(camBase.x, tp.x * 0.55, webProgress);
  const followY = THREE.MathUtils.lerp(camBase.y, 2.5 + tp.y * 0.35, webProgress);
  const followZ = THREE.MathUtils.lerp(camBase.z, 15.5, webProgress);
  camera.position.x += ((followX + mouse.x * 1.6) - camera.position.x) * 0.05;
  camera.position.y += ((followY - mouse.y * 1.0) - camera.position.y) * 0.05;
  camera.position.z += (followZ - camera.position.z) * 0.05;
  look.lerpVectors(lookStart, tp, Math.min(1, webProgress * 1.25 + 0.05));
  camera.lookAt(look);

  clouds.children.forEach((c) => {
    c.position.x += c.userData.sp * dt;
    if (c.position.x > 22) {
      c.position.x = -22;
    }
  });

  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.t += dt * (s.speed || 3.2);
    const on = Math.min(1, s.t);
    s.mesh.geometry.setDrawRange(0, Math.floor(on * s.seg) * (s.radial || 5) * 6);
    if (s.t > 1.35) {
      s.mesh.material.transparent = true;
      s.mesh.material.opacity = Math.max(0, 1 - (s.t - 1.35) * 2.2);
      if (s.mesh.material.opacity <= 0) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        shots.splice(i, 1);
      }
    }
  }

  renderer.render(scene, camera);
  if (!reduceMotion) {
    requestAnimationFrame(tick);
  }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (reduceMotion) renderer.render(scene, camera);
});

const trailC = document.getElementById('webTrail');
const tx = trailC.getContext('2d');
function sizeTrail() {
  trailC.width = innerWidth;
  trailC.height = innerHeight;
}
sizeTrail();
addEventListener('resize', sizeTrail);

// The trail loop only runs while the pointer is moving or the trail is retracting,
// so an idle page does no per-frame canvas work.
const trail = [];
let trailRaf = 0;
let trailLastMove = 0;
addEventListener('pointermove', (e) => {
  if (reduceMotion || !finePointer) return;
  trail.unshift({ x: e.clientX, y: e.clientY });
  if (trail.length > 26) {
    trail.pop();
  }
  trailLastMove = performance.now();
  if (!trailRaf) trailRaf = requestAnimationFrame(trailLoop);
});

function trailLoop(now) {
  trailRaf = 0;
  if (now - trailLastMove > 350 && trail.length) trail.pop();
  tx.clearRect(0, 0, trailC.width, trailC.height);
  if (trail.length > 2) {
    const nowT = performance.now() * 0.006;
    for (let i = 1; i < trail.length; i++) {
      const f = 1 - i / trail.length;
      if (isDarkTheme) {
        tx.strokeStyle = `rgba(5,6,9,${f * 0.82})`;
        tx.lineWidth = f * 6.2;
        tx.lineCap = 'round';
        tx.beginPath();
        tx.moveTo(trail[i - 1].x, trail[i - 1].y);
        tx.lineTo(trail[i].x, trail[i].y);
        tx.stroke();

        tx.strokeStyle = `rgba(226,232,242,${f * 0.56})`;
        tx.lineWidth = f * 1.7;
        tx.beginPath();
        tx.moveTo(trail[i - 1].x, trail[i - 1].y);
        tx.lineTo(trail[i].x, trail[i].y);
        tx.stroke();

        if (i % 3 === 0) {
          const dx = trail[i].x - trail[i - 1].x;
          const dy = trail[i].y - trail[i - 1].y;
          const L = Math.hypot(dx, dy) || 1;
          const wiggle = Math.sin(nowT + i * 1.7) * 13 * f;
          const nx = (-dy / L) * wiggle;
          const ny = (dx / L) * wiggle;
          tx.strokeStyle = i % 6 === 0 ? `rgba(224,30,58,${f * 0.50})` : `rgba(186,198,216,${f * 0.46})`;
          tx.lineWidth = 1.25;
          tx.beginPath();
          tx.moveTo(trail[i].x, trail[i].y);
          tx.quadraticCurveTo(trail[i].x + nx * 0.5, trail[i].y + ny * 0.5, trail[i].x + nx, trail[i].y + ny);
          tx.stroke();
        }
      } else {
        tx.strokeStyle = `rgba(224,32,47,${f * 0.5})`;
        tx.lineWidth = f * 3;
        tx.beginPath();
        tx.moveTo(trail[i - 1].x, trail[i - 1].y);
        tx.lineTo(trail[i].x, trail[i].y);
        tx.stroke();
        if (i % 5 === 0) {
          tx.strokeStyle = `rgba(21,21,28,${f * 0.3})`;
          tx.lineWidth = 1;
          const dx = trail[i].x - trail[i - 1].x;
          const dy = trail[i].y - trail[i - 1].y;
          const L = Math.hypot(dx, dy) || 1;
          const nx = -dy / L * 7 * f;
          const ny = dx / L * 7 * f;
          tx.beginPath();
          tx.moveTo(trail[i].x - nx, trail[i].y - ny);
          tx.lineTo(trail[i].x + nx, trail[i].y + ny);
          tx.stroke();
        }
      }
    }
  }
  if (trail.length) trailRaf = requestAnimationFrame(trailLoop);
}


return () => {
  dispatchEvent(new Event('scroll'));
  tick();
  if (!reduceMotion) gsap.from(camera.position, { z: 24, y: 8, duration: 2.6, ease: 'power3.out' });
};
}

let startScene = () => {};
try {
  if (window.THREE) startScene = initScene();
} catch (error) {
  // Project content and pointer interactions do not require WebGL.
  document.getElementById('gl').hidden = true;
  console.warn('Portfolio background unavailable:', error.message);
}
if (!reduceMotion) document.documentElement.classList.add('motion-ready');

function launch() {
  window.finishPortfolioIntro?.();
  startScene();
  if (reduceMotion) return;
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .to('.hero h1 .row > span', { y: 0, rotateX: 0, opacity: 1, duration: 1.25, stagger: .12 }, .12)
    .to('.hero-sub', { opacity: 1, duration: .8 }, .55)
    .to('.hero-actions', { opacity: 1, duration: .8 }, .7)
    .to('.hero-meta', { opacity: 1, duration: .8 }, .85);
  ScrollTrigger.refresh();
}
const fontReady = document.fonts?.ready || Promise.resolve();
Promise.race([fontReady, new Promise(resolve => setTimeout(resolve, 750))])
  .then(() => setTimeout(launch, reduceMotion ? 0 : Math.max(0, 450 - (performance.now() - (window.portfolioIntroStarted || 0)))));

if (!reduceMotion) {
  const h13d = document.getElementById('h13d');
  document.querySelectorAll('.hero h1 .row').forEach((row, index) => {
    row.style.transform = 'translateZ(' + index * 18 + 'px)';
  });
  if (finePointer) {
    gsap.set(h13d, { transformPerspective: 1100 });
    const setTiltY = gsap.quickSetter(h13d, 'rotateY', 'deg');
    const setTiltX = gsap.quickSetter(h13d, 'rotateX', 'deg');
    let tiltTargetX = 0, tiltTargetY = 0, tiltX = 0, tiltY = 0;
    // Ease toward the pointer from a single ticker callback (no tween allocated per move).
    gsap.ticker.add((time, deltaMs) => {
      if (Math.abs(tiltTargetX - tiltX) < .005 && Math.abs(tiltTargetY - tiltY) < .005) return;
      const k = 1 - Math.exp(-deltaMs / 260);
      tiltX += (tiltTargetX - tiltX) * k;
      tiltY += (tiltTargetY - tiltY) * k;
      setTiltX(tiltX);
      setTiltY(tiltY);
    });
    addEventListener('pointermove', (event) => {
      tiltTargetY = (event.clientX / innerWidth - .5) * 10;
      tiltTargetX = -(event.clientY / innerHeight - .5) * 7;
    });
    gsap.to(h13d, { y: -8, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }
  gsap.utils.toArray('.reveal').forEach((element) => {
    gsap.to(element, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: element, start: 'top 92%', once: true } });
  });
  gsap.utils.toArray('.flip3d').forEach((element) => {
    gsap.to(element, { opacity: 1, rotateX: 0, y: 0, duration: 1.3, ease: 'back.out(1.5)', transformPerspective: 900, scrollTrigger: { trigger: element, start: 'top 90%', once: true } });
  });
  // Scroll-velocity skew: one quickSetter plus a ticker that eases back to 0 and then
  // unregisters itself (no tween allocated per scroll event; layer promoted only while skewed).
  const skewWrap = document.querySelector('.skew-wrap');
  const skewSet = gsap.quickSetter(skewWrap, 'skewY', 'deg');
  let skew = 0;
  function relaxSkew(time, deltaMs) {
    skew *= Math.exp(-deltaMs / 200);
    if (Math.abs(skew) < 0.01) {
      skew = 0;
      skewSet(0);
      skewWrap.style.willChange = '';
      gsap.ticker.remove(relaxSkew);
      return;
    }
    skewSet(skew);
  }
  ScrollTrigger.create({
    onUpdate(self) {
      skew = Math.max(-4, Math.min(4, self.getVelocity() / -450));
      skewWrap.style.willChange = 'transform';
      skewSet(skew);
      gsap.ticker.add(relaxSkew);
    }
  });
}

if (finePointer && !reduceMotion) {
  document.body.classList.add('custom-cursor');
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  const label = document.getElementById('cursorLabel');
  let pointerX = -100, pointerY = -100, ringX = -100, ringY = -100;
  addEventListener('pointermove', (event) => {
    pointerX = event.clientX; pointerY = event.clientY;
    dot.style.transform = 'translate(' + pointerX + 'px,' + pointerY + 'px) translate(-50%,-50%)';
    label.style.left = pointerX + 'px'; label.style.top = pointerY + 'px';
  });
  gsap.ticker.add(() => {
    if (Math.abs(pointerX - ringX) < .05 && Math.abs(pointerY - ringY) < .05) return;
    ringX += (pointerX - ringX) * .18;
    ringY += (pointerY - ringY) * .18;
    ring.style.transform = 'translate(' + ringX + 'px,' + ringY + 'px) translate(-50%,-50%)';
  });
  document.querySelectorAll('.hoverable,a,button').forEach((element) => {
    element.addEventListener('pointerenter', () => {
      ring.classList.add('hovering');
      if (element.dataset.label) { label.textContent = element.dataset.label; label.style.opacity = 1; }
    });
    element.addEventListener('pointerleave', () => {
      ring.classList.remove('hovering'); label.style.opacity = 0;
    });
  });
  document.querySelectorAll('.magnetic').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const rect = button.getBoundingClientRect();
      gsap.to(button, { x: (event.clientX - rect.left - rect.width / 2) * .32, y: (event.clientY - rect.top - rect.height / 2) * .32, duration: .4 });
    });
    button.addEventListener('pointerleave', () => gsap.to(button, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.4)' }));
  });
  document.querySelectorAll('.project-image').forEach((image) => {
    image.addEventListener('pointermove', (event) => {
      const rect = image.getBoundingClientRect();
      gsap.to(image, { rotateY: (event.clientX - rect.left - rect.width / 2) / rect.width * 5, rotateX: -(event.clientY - rect.top - rect.height / 2) / rect.height * 5, duration: .5, ease: 'power2.out', transformPerspective: 1400 });
    });
    image.addEventListener('pointerleave', () => gsap.to(image, { rotateX: 0, rotateY: 0, duration: .8, ease: 'elastic.out(1,.5)' }));
  });
}
})();
