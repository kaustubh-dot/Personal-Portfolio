(() => {
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (!window.gsap || !window.ScrollTrigger) { window.finishPortfolioIntro?.(); return; }
gsap.registerPlugin(ScrollTrigger);

function initScene() {
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, finePointer ? 2 : 1.5));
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
const buildingEdgeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.9 });
const buildingLedgeMat = new THREE.MeshBasicMaterial({ color: INK });

buildingDefs.forEach((d, i) => {
  const [bx, bw, bh, bz] = d;
  const g = new THREE.BoxGeometry(bw, bh, bw);
  // Only the active theme's window texture is built up front; the other is created on first switch.
  const firstTex = windowTexture(bw, bh, isDarkTheme);
  const bMat = new THREE.MeshBasicMaterial({ map: firstTex });
  const m = new THREE.Mesh(g, bMat);
  m.position.set(bx, bh / 2 - 4.5, bz);
  city.add(m);

  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g), buildingEdgeMat);
  edges.position.copy(m.position);
  city.add(edges);

  const ledge = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.22, bw + 0.3), buildingLedgeMat);
  ledge.position.set(bx, bh - 4.5 + 0.11, bz);
  city.add(ledge);

  buildingRefs.push({ bMat, bw, bh, lightTex: isDarkTheme ? null : firstTex, darkTex: isDarkTheme ? firstTex : null });

  if (i === HERO_BIDX) {
    heroBuilding = m;
  }
});
scene.add(city);

// Merge the 16 static background skyline silhouettes into a single mesh (1 draw call).
const farMat = new THREE.MeshBasicMaterial({ color: 0xD9D4C4, transparent: true, opacity: 0.55 });
const farCount = 16;
const farPos = new Float32Array(farCount * 4 * 3);
const farIndices = [];
for (let i = 0; i < farCount; i++) {
  const w = 2 + Math.random() * 2.5;
  const h = 4 + Math.random() * 8;
  const cx = -22 + i * 3;
  const x0 = cx - w * 0.5;
  const x1 = cx + w * 0.5;
  const y0 = -4.5;
  const y1 = h - 4.5;
  const base = i * 4;
  const p = base * 3;
  farPos[p]     = x0; farPos[p + 1]  = y0; farPos[p + 2]  = -16;
  farPos[p + 3] = x1; farPos[p + 4]  = y0; farPos[p + 5]  = -16;
  farPos[p + 6] = x1; farPos[p + 7]  = y1; farPos[p + 8]  = -16;
  farPos[p + 9] = x0; farPos[p + 10] = y1; farPos[p + 11] = -16;
  farIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
const farGeo = new THREE.BufferGeometry();
farGeo.setAttribute('position', new THREE.BufferAttribute(farPos, 3));
farGeo.setIndex(farIndices);
scene.add(new THREE.Mesh(farGeo, farMat));

const clouds = new THREE.Group();
const cloudFillMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
const cloudEdgeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.12 });
const cloudUnitGeo = new THREE.SphereGeometry(1, 10, 10);
const cloudUnitEdgeGeo = new THREE.EdgesGeometry(cloudUnitGeo);
for (let i = 0; i < 4; i++) {
  const cg = new THREE.Group();
  for (let b = 0; b < 4; b++) {
    const r = 0.7 + Math.random() * 0.5;
    const s = new THREE.Mesh(cloudUnitGeo, cloudFillMat);
    s.position.set(b * 0.9 - 1.3, Math.random() * 0.3, 0);
    s.scale.setScalar(r);
    cg.add(s);

    const o = new THREE.LineSegments(cloudUnitEdgeGeo, cloudEdgeMat);
    o.position.copy(s.position);
    o.scale.setScalar(r);
    cg.add(o);
  }
  cg.position.set(-14 + i * 9, 6.5 + Math.random() * 3, -10 - Math.random() * 4);
  cg.userData = { sp: 0.08 + Math.random() * 0.12 };
  clouds.add(cg);
}
scene.add(clouds);

// Rooftop perch on the tall skyscraper front ledge (L4 Spider-Man sit in light mode, D4 Venom + swaying tendrils in dark mode)
const moonAnchor = new THREE.Vector3(
  heroBuilding.position.x + 0.08,
  heroBuilding.position.y + (HERO_BH / 2) + 0.14,
  heroBuilding.position.z + 1.15
);
// Keep the figure plane strictly in front of the 3D ledge box (ledge front face is at heroBuilding.z + 1.95)
// and avoid Y-rotation swinging the left foot back into the ledge geometry.
const ROOF_TOP_Y = heroBuilding.position.y + (HERO_BH / 2) + 0.21;
const perch = new THREE.Vector3(
  heroBuilding.position.x - 0.18,
  ROOF_TOP_Y,
  heroBuilding.position.z + 2.02
);
let sceneTime = 0;

const rooftopHero = new THREE.Group();
rooftopHero.position.copy(perch);
scene.add(rooftopHero);

// Gentle clockwise tilt aligns propped left boot, seat, and braced right hand cleanly ON TOP of the 3D roof slope
const rooftopPose = new THREE.Group();
rooftopPose.rotation.z = -0.095;
rooftopHero.add(rooftopPose);

const FIG_H = 4.45;
const FIG_W = FIG_H * (452 / 524);
const FIG_SEAT_V = 0.365;
const FIG_CENTER_Y = FIG_H * (0.5 - FIG_SEAT_V);
const figGeo = new THREE.PlaneGeometry(FIG_W, FIG_H);

const texLoader = new THREE.TextureLoader();
const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
function loadHeroTexture(url) {
  const tex = texLoader.load(url, () => {
    renderer.render(scene, camera);
  });
  tex.anisotropy = maxAniso;
  return tex;
}

const spidermanMat = new THREE.MeshBasicMaterial({
  transparent: true,
  depthWrite: false
});
const venomMat = new THREE.MeshBasicMaterial({
  transparent: true,
  depthWrite: false
});

let spidermanTexLoaded = false;
let venomTexLoaded = false;
let venomSplatWarmed = false;
function ensureHeroTexture(dark) {
  if (dark) {
    if (venomTexLoaded) return;
    venomTexLoaded = true;
    venomMat.map = loadHeroTexture('assets/images/rooftop-venom.webp?v=rooftop-v5');
    venomMat.needsUpdate = true;
  } else {
    if (spidermanTexLoaded) return;
    spidermanTexLoaded = true;
    spidermanMat.map = loadHeroTexture('assets/images/rooftop-spiderman.webp?v=rooftop-v4');
    spidermanMat.needsUpdate = true;
  }
}
function warmVenomSplat() {
  if (venomSplatWarmed) return;
  venomSplatWarmed = true;
  const img = new Image();
  img.decoding = 'async';
  img.src = 'assets/images/venom-splat.webp?v=venom-v6';
}
function warmInactiveThemeAssets() {
  ensureHeroTexture(!isDarkTheme);
  warmVenomSplat();
}
const themeToggleBtn = document.getElementById('themeToggle');
if (themeToggleBtn) {
  ['pointerenter', 'focus', 'touchstart'].forEach((type) => {
    themeToggleBtn.addEventListener(type, warmInactiveThemeAssets, { once: true, passive: true });
  });
}
window.addEventListener('load', () => {
  if ('requestIdleCallback' in window) requestIdleCallback(warmInactiveThemeAssets, { timeout: 4500 });
  else setTimeout(warmInactiveThemeAssets, 2500);
}, { once: true });

const spidermanMesh = new THREE.Mesh(figGeo, spidermanMat);
spidermanMesh.position.set(0, FIG_CENTER_Y, 0);
spidermanMesh.renderOrder = 3;

const venomMesh = new THREE.Mesh(figGeo, venomMat);
venomMesh.position.set(0, FIG_CENTER_Y, 0);
venomMesh.renderOrder = 3;

// Live flowy wind-swept symbiote tendrils for Dark Mode (D4), merged into 2 draw calls (body + silver rim).
const venomTendrilsGroup = new THREE.Group();
const tendrilBodyMat = new THREE.MeshBasicMaterial({
  color: 0x050608,
  side: THREE.DoubleSide,
  depthWrite: false
});
const tendrilRimMat = new THREE.MeshBasicMaterial({
  color: 0xD2DFEE,
  transparent: true,
  opacity: 0.78,
  side: THREE.DoubleSide,
  depthWrite: false
});

const TENDRIL_SEGS = 20;
const TENDRIL_POINTS = TENDRIL_SEGS + 1;
const TENDRIL_VERTS_PER = TENDRIL_POINTS * 2;
const tendrilSpineX = new Float32Array(TENDRIL_POINTS);
const tendrilSpineY = new Float32Array(TENDRIL_POINTS);

// Convert normalized figure UV (u: 0..1 left->right, v: 0..1 bottom->top) to rooftopPose local XY
function figUV(u, v) {
  return [(u - 0.5) * FIG_W, (v - FIG_SEAT_V) * FIG_H];
}

// Choreographed D4 symbiote tendrils swaying organically to BOTH the left AND the right of Venom
const tendrilConfigs = [
  // --- LEFT-SIDE SWAYING TENDRILS (silhouetted across the bright silver moon) ---
  { pts: [[0.49, 0.77], [0.18, 0.87], [-0.14, 0.72], [-0.44, 0.90]], width: 0.116, amp1: 0.24, amp2: 0.14, speed1: 1.45, speed2: 2.6, freq1: 4.3, freq2: 7.0, phase: 0.3, rimSide: 1 },
  { pts: [[0.51, 0.80], [0.22, 0.94], [-0.06, 0.82], [-0.34, 1.02]], width: 0.082, amp1: 0.22, amp2: 0.13, speed1: 1.75, speed2: 3.1, freq1: 4.8, freq2: 7.7, phase: 1.4, rimSide: -1 },
  { pts: [[0.45, 0.73], [0.16, 0.75], [-0.08, 0.63], [-0.32, 0.73]], width: 0.086, amp1: 0.21, amp2: 0.12, speed1: 1.6, speed2: 2.8, freq1: 4.5, freq2: 7.2, phase: 2.5, rimSide: 1 },
  { pts: [[0.36, 0.55], [0.15, 0.52], [-0.04, 0.57], [-0.20, 0.66]], width: 0.078, amp1: 0.18, amp2: 0.11, speed1: 1.5, speed2: 2.5, freq1: 4.0, freq2: 6.4, phase: 3.6, rimSide: 1 },
  // --- RIGHT-SIDE SWAYING TENDRILS (silver-rimmed glossy whips curling up-right & out-right!) ---
  { pts: [[0.62, 0.78], [0.80, 0.90], [0.96, 1.06], [1.14, 1.18]], width: 0.112, amp1: 0.24, amp2: 0.15, speed1: 1.55, speed2: 2.8, freq1: 4.4, freq2: 7.2, phase: 4.1, rimSide: -1, brightRim: true },
  { pts: [[0.66, 0.74], [0.92, 0.84], [1.18, 0.72], [1.44, 0.88]], width: 0.118, amp1: 0.26, amp2: 0.15, speed1: 1.4, speed2: 2.5, freq1: 4.2, freq2: 6.9, phase: 0.9, rimSide: 1, brightRim: true },
  { pts: [[0.68, 0.68], [0.94, 0.66], [1.16, 0.54], [1.36, 0.66]], width: 0.088, amp1: 0.23, amp2: 0.14, speed1: 1.8, speed2: 3.2, freq1: 4.7, freq2: 7.6, phase: 2.2, rimSide: -1, brightRim: true },
  { pts: [[0.72, 0.56], [0.92, 0.50], [1.10, 0.44], [1.22, 0.56]], width: 0.080, amp1: 0.20, amp2: 0.12, speed1: 1.9, speed2: 3.1, freq1: 4.5, freq2: 7.3, phase: 5.2, rimSide: 1, brightRim: true },
  { pts: [[0.46, 0.75], [0.22, 0.81], [0.00, 0.73], [-0.22, 0.82]], width: 0.066, amp1: 0.19, amp2: 0.11, speed1: 1.95, speed2: 3.3, freq1: 4.7, freq2: 7.6, phase: 0.9, rimSide: 1 }
];

const tendrilTotalVerts = tendrilConfigs.length * TENDRIL_VERTS_PER;
const tendrilBodyPos = new Float32Array(tendrilTotalVerts * 3);
const tendrilRimPos = new Float32Array(tendrilTotalVerts * 3);
const tendrilIndices = [];
for (let k = 0; k < tendrilConfigs.length; k++) {
  const vOff = k * TENDRIL_VERTS_PER;
  for (let i = 0; i < TENDRIL_SEGS; i++) {
    const a = vOff + i * 2;
    tendrilIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
}

const tendrilBodyGeo = new THREE.BufferGeometry();
const tendrilBodyAttr = new THREE.BufferAttribute(tendrilBodyPos, 3);
tendrilBodyGeo.setAttribute('position', tendrilBodyAttr);
tendrilBodyGeo.setIndex(tendrilIndices);
const tendrilBodyMesh = new THREE.Mesh(tendrilBodyGeo, tendrilBodyMat);
tendrilBodyMesh.renderOrder = 2;
tendrilBodyMesh.frustumCulled = false;

const tendrilRimGeo = new THREE.BufferGeometry();
const tendrilRimAttr = new THREE.BufferAttribute(tendrilRimPos, 3);
tendrilRimGeo.setAttribute('position', tendrilRimAttr);
tendrilRimGeo.setIndex(tendrilIndices);
const tendrilRimMesh = new THREE.Mesh(tendrilRimGeo, tendrilRimMat);
tendrilRimMesh.renderOrder = 2;
tendrilRimMesh.frustumCulled = false;

venomTendrilsGroup.add(tendrilBodyMesh, tendrilRimMesh);

// Precompute static cubic Bezier spines, normals, envelopes, and tapers once at init.
const tendrilCurves = tendrilConfigs.map((cfg, k) => {
  const p0 = figUV(cfg.pts[0][0], cfg.pts[0][1]);
  const p1 = figUV(cfg.pts[1][0], cfg.pts[1][1]);
  const p2 = figUV(cfg.pts[2][0], cfg.pts[2][1]);
  const p3 = figUV(cfg.pts[3][0], cfg.pts[3][1]);
  const baseX = new Float32Array(TENDRIL_POINTS);
  const baseY = new Float32Array(TENDRIL_POINTS);
  const baseNx = new Float32Array(TENDRIL_POINTS);
  const baseNy = new Float32Array(TENDRIL_POINTS);
  const env = new Float32Array(TENDRIL_POINTS);
  const envU = new Float32Array(TENDRIL_POINTS);
  const taperW = new Float32Array(TENDRIL_POINTS);
  const rimFactor = new Float32Array(TENDRIL_POINTS);
  const zOff = new Float32Array(TENDRIL_POINTS);
  const uPhase1 = new Float32Array(TENDRIL_POINTS);
  const uPhase2 = new Float32Array(TENDRIL_POINTS);
  const uSwell = new Float32Array(TENDRIL_POINTS);
  const zBase = cfg.front ? 0.04 : -0.05;
  const rimScale = cfg.brightRim ? 0.44 : 0.32;

  for (let i = 0; i <= TENDRIL_SEGS; i++) {
    const u = i / TENDRIL_SEGS;
    const mu = 1 - u;
    const b0 = mu * mu * mu;
    const b1 = 3 * mu * mu * u;
    const b2 = 3 * mu * u * u;
    const b3 = u * u * u;
    baseX[i] = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
    baseY[i] = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];

    const tx = 3 * mu * mu * (p1[0] - p0[0]) + 6 * mu * u * (p2[0] - p1[0]) + 3 * u * u * (p3[0] - p2[0]);
    const ty = 3 * mu * mu * (p1[1] - p0[1]) + 6 * mu * u * (p2[1] - p1[1]) + 3 * u * u * (p3[1] - p2[1]);
    const tl = Math.hypot(tx, ty) || 1;
    baseNx[i] = -ty / tl;
    baseNy[i] = tx / tl;

    const e = Math.pow(u, 1.32);
    env[i] = e;
    envU[i] = e * u;
    const rootIn = cfg.front ? Math.min(1, u / 0.14) : 1;
    taperW[i] = cfg.width * rootIn * Math.pow(1 - u, 1.32);
    const rimFade = Math.sin(Math.min(1, Math.max(0, (u - 0.03) / 0.91)) * Math.PI);
    rimFactor[i] = rimScale * rimFade;
    zOff[i] = zBase + Math.sin(u * Math.PI) * 0.015;
    uPhase1[i] = cfg.phase - u * cfg.freq1;
    uPhase2[i] = cfg.phase * 1.7 - u * cfg.freq2;
    uSwell[i] = u * Math.PI * 2.5 + cfg.phase;
  }

  return {
    floatOffset: k * TENDRIL_VERTS_PER * 3,
    baseX, baseY, baseNx, baseNy, env, envU, taperW, rimFactor, zOff, uPhase1, uPhase2, uSwell,
    amp1: cfg.amp1,
    amp2: cfg.amp2,
    speed1: cfg.speed1,
    speed2: cfg.speed2,
    rimSide: cfg.rimSide || 1
  };
});

function updateVenomTendrils(t, windX = 0, windY = 0) {
  const tSwell = t * 1.6;
  const wx = windX * 0.24;
  const wy = windY * 0.16;

  for (let k = 0; k < tendrilCurves.length; k++) {
    const tr = tendrilCurves[k];
    const {
      floatOffset, baseX, baseY, baseNx, baseNy, env, envU,
      taperW, rimFactor, zOff, uPhase1, uPhase2, uSwell,
      amp1, amp2, speed1, speed2, rimSide
    } = tr;
    const t1 = t * speed1;
    const t2 = t * speed2;

    for (let i = 0; i <= TENDRIL_SEGS; i++) {
      const e = env[i];
      const wave =
        Math.sin(t1 + uPhase1[i]) * amp1 * e +
        Math.sin(t2 + uPhase2[i]) * amp2 * envU[i];
      tendrilSpineX[i] = baseX[i] + baseNx[i] * wave + wx * e;
      tendrilSpineY[i] = baseY[i] + baseNy[i] * wave - wy * e;
    }

    for (let i = 0; i <= TENDRIL_SEGS; i++) {
      const prev = i > 0 ? i - 1 : 0;
      const next = i < TENDRIL_SEGS ? i + 1 : TENDRIL_SEGS;
      const dx = tendrilSpineX[next] - tendrilSpineX[prev];
      const dy = tendrilSpineY[next] - tendrilSpineY[prev];
      const dl = Math.hypot(dx, dy) || 1;
      const nx = -dy / dl;
      const ny = dx / dl;

      const halfW = taperW[i] * (0.85 + 0.15 * Math.sin(uSwell[i] - tSwell));
      const z = zOff[i];
      const sx = tendrilSpineX[i];
      const sy = tendrilSpineY[i];
      const nxh = nx * halfW;
      const nyh = ny * halfW;

      const idx = floatOffset + i * 6;
      tendrilBodyPos[idx]     = sx + nxh;
      tendrilBodyPos[idx + 1] = sy + nyh;
      tendrilBodyPos[idx + 2] = z;
      tendrilBodyPos[idx + 3] = sx - nxh;
      tendrilBodyPos[idx + 4] = sy - nyh;
      tendrilBodyPos[idx + 5] = z;

      const rimW = Math.max(0, halfW * rimFactor[i]);
      const edgeOff = halfW * 0.68 * rimSide;
      const rimHi = edgeOff + rimW * 0.5;
      const rimLo = edgeOff - rimW * 0.5;
      const zRim = z + 0.008;
      tendrilRimPos[idx]     = sx + nx * rimHi;
      tendrilRimPos[idx + 1] = sy + ny * rimHi;
      tendrilRimPos[idx + 2] = zRim;
      tendrilRimPos[idx + 3] = sx + nx * rimLo;
      tendrilRimPos[idx + 4] = sy + ny * rimLo;
      tendrilRimPos[idx + 5] = zRim;
    }
  }

  tendrilBodyAttr.needsUpdate = true;
  tendrilRimAttr.needsUpdate = true;
}

updateVenomTendrils(0, 0, 0);

const rooftopLight = new THREE.Group();
rooftopLight.add(spidermanMesh);
const rooftopDark = new THREE.Group();
rooftopDark.add(venomTendrilsGroup, venomMesh);
rooftopPose.add(rooftopLight, rooftopDark);

// Keep the figure plane parallel to the skyscraper front face so neither foot nor hand clips into the 3D ledge box
rooftopHero.rotation.y = 0;
rooftopHero.updateMatrixWorld(true);

const handLocalPt = figUV(0.34, 0.57);
const handLocal = new THREE.Vector3(handLocalPt[0], handLocalPt[1], -0.04);
function handWorld() {
  return rooftopPose.localToWorld(handLocal.clone());
}
const shotLocalPt = figUV(0.38, 0.60);
const shotLocal = new THREE.Vector3(shotLocalPt[0], shotLocalPt[1], 0.06);
function shotOriginWorld() {
  rooftopHero.updateMatrixWorld(true);
  return rooftopPose.localToWorld(shotLocal.clone());
}

function moonTexture(dark = false) {
  const size = 512;
  const half = size / 2;
  const r = half - 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, r, 0, Math.PI * 2);
  ctx.clip();

  // Gentle directional base tone keeping each theme's exact moon hue
  const baseGrad = ctx.createRadialGradient(half - r * 0.24, half - r * 0.24, r * 0.08, half, half, r * 1.08);
  if (dark) {
    baseGrad.addColorStop(0, '#DFE7F2');
    baseGrad.addColorStop(0.58, '#C6D0DF');
    baseGrad.addColorStop(1, '#94A3BA');
  } else {
    baseGrad.addColorStop(0, '#FFF4CD');
    baseGrad.addColorStop(0.58, '#FFE9A8');
    baseGrad.addColorStop(1, '#F4D582');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Two subtle, non-overlapping organic lunar mare washes (no Venn-diagram intersections)
  ctx.fillStyle = dark ? 'rgba(90, 104, 128, 0.16)' : 'rgba(216, 166, 58, 0.14)';
  const drawMare = (pts) => {
    ctx.beginPath();
    const len = pts.length;
    const firstMidX = half + ((pts[len - 1][0] + pts[0][0]) * 0.5) * r;
    const firstMidY = half + ((pts[len - 1][1] + pts[0][1]) * 0.5) * r;
    ctx.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < len; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % len];
      const mx = half + ((x1 + x2) * 0.5) * r;
      const my = half + ((y1 + y2) * 0.5) * r;
      ctx.quadraticCurveTo(half + x1 * r, half + y1 * r, mx, my);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawMare([
    [-0.44, -0.26], [-0.26, -0.44], [-0.04, -0.36],
    [-0.08, -0.14], [-0.28, -0.06], [-0.46, -0.12]
  ]);
  drawMare([
    [0.14, -0.14], [0.36, -0.18], [0.54, 0.02],
    [0.44, 0.22], [0.22, 0.16], [0.10, 0.02]
  ]);

  // Whisper-subtle comic Ben-Day halftone shading along the lower-right crescent limb
  ctx.fillStyle = dark ? 'rgba(34, 42, 58, 0.23)' : 'rgba(176, 126, 36, 0.18)';
  const step = 14;
  const lightX = half - r * 0.28;
  const lightY = half - r * 0.28;
  for (let row = 0, py = 0; py <= size; row++, py += step * 0.86) {
    const offset = (row % 2) * (step * 0.5);
    for (let px = offset; px <= size; px += step) {
      const distCenter = Math.hypot(px - half, py - half);
      if (distCenter > r - 3) continue;
      const distLight = Math.hypot(px - lightX, py - lightY) / r;
      if (distLight < 0.88) continue;
      const t = Math.min(1, (distLight - 0.88) / 0.52);
      const dotR = 0.85 + t * 1.85;
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle sunlit inner rim glint along the upper-left edge
  ctx.beginPath();
  ctx.arc(half, half, r - 12, Math.PI * 1.08, Math.PI * 1.56);
  ctx.strokeStyle = dark ? 'rgba(244, 248, 255, 0.44)' : 'rgba(255, 252, 236, 0.50)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Sparse, well-spaced comic-book craters with directional inner shadow & fine ink arc
  const craters = [
    [0.30, -0.36, 0.092, true],
    [0.46, -0.44, 0.024, false],
    [0.54, -0.07, 0.054, true],
    [-0.06, 0.14, 0.064, true],
    [-0.14, -0.52, 0.044, false]
  ];
  craters.forEach(([nx, ny, nr, accented]) => {
    const cx = half + nx * r;
    const cy = half + ny * r;
    const cr = nr * r;

    // Recessed floor
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fillStyle = dark ? 'rgba(82, 96, 120, 0.22)' : 'rgba(212, 160, 52, 0.16)';
    ctx.fill();

    // Concave inner shadow arc on the upper-left wall
    ctx.beginPath();
    ctx.arc(cx, cy, cr - 1.1, Math.PI * 0.88, Math.PI * 1.62);
    ctx.strokeStyle = dark ? 'rgba(42, 52, 70, 0.36)' : 'rgba(164, 114, 28, 0.28)';
    ctx.lineWidth = Math.max(1.4, cr * 0.12);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Subtle sunlit lower-right inner lip
    ctx.beginPath();
    ctx.arc(cx, cy, cr - 0.8, -Math.PI * 0.10, Math.PI * 0.58);
    ctx.strokeStyle = dark ? 'rgba(238, 244, 252, 0.40)' : 'rgba(255, 250, 224, 0.52)';
    ctx.lineWidth = Math.max(1.1, cr * 0.08);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Delicate partial comic ink arc on featured craters
    if (accented) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr + 0.4, Math.PI * 0.94, Math.PI * 1.50);
      ctx.strokeStyle = dark ? 'rgba(14, 18, 26, 0.28)' : 'rgba(21, 21, 28, 0.20)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  });

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

const moon = new THREE.Group();
const moonTextures = {
  light: isDarkTheme ? null : moonTexture(false),
  dark: isDarkTheme ? moonTexture(true) : null
};
const moonDisc = new THREE.Mesh(
  new THREE.CircleGeometry(4.6, 48),
  new THREE.MeshBasicMaterial({ map: isDarkTheme ? moonTextures.dark : moonTextures.light })
);
const moonRing = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.78, 48), new THREE.MeshBasicMaterial({ color: INK }));
const moonRing2 = new THREE.Mesh(new THREE.RingGeometry(5.1, 5.17, 48), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.35 }));
moon.add(moonDisc, moonRing, moonRing2);
moon.position.set(moonAnchor.x + 0.2, moonAnchor.y + 2.5, moonAnchor.z - 6.5);
scene.add(moon);

const WEB_SEGS = 320;
const RADIAL = 5;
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
web.visible = false;
scene.add(web);

const web2 = new THREE.Mesh(
  new THREE.TubeGeometry(webCurve, WEB_SEGS, 0.016, RADIAL, false),
  new THREE.MeshBasicMaterial({ color: RED })
);
web2.position.y = 0.09;
web2.geometry.setDrawRange(0, 0);
web2.visible = false;
scene.add(web2);

const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: RED }));
const tipRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.3, 0.02, 6, 24),
  new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.7 })
);
tip.visible = false;
tipRing.visible = false;
scene.add(tip, tipRing);

// Share 2 merged LineSegments geometries & 2 materials across all 4 checkpoints (0 draw calls while hidden).
const checkpoints = [];
const cpSpokeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.8 });
const cpRingMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.6 });
const CP_SP = 10;
const cpSpokeVerts = [];
for (let s = 0; s < CP_SP; s++) {
  const a = (s / CP_SP) * Math.PI * 2;
  cpSpokeVerts.push(0, 0, 0, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0);
}
const cpSpokeGeo = new THREE.BufferGeometry();
cpSpokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(cpSpokeVerts, 3));

const cpRingVerts = [];
for (let r = 0.25; r <= 0.85; r += 0.2) {
  for (let s = 0; s < CP_SP; s++) {
    const a1 = (s / CP_SP) * Math.PI * 2;
    const a2 = ((s + 1) / CP_SP) * Math.PI * 2;
    cpRingVerts.push(Math.cos(a1) * r, Math.sin(a1) * r, 0, Math.cos(a2) * r, Math.sin(a2) * r, 0);
  }
}
const cpRingGeo = new THREE.BufferGeometry();
cpRingGeo.setAttribute('position', new THREE.Float32BufferAttribute(cpRingVerts, 3));

[0.22, 0.45, 0.68, 0.9].forEach((at) => {
  const grp = new THREE.Group();
  grp.add(new THREE.LineSegments(cpSpokeGeo, cpSpokeMat), new THREE.LineSegments(cpRingGeo, cpRingMat));
  grp.position.copy(webCurve.getPointAt(at));
  grp.scale.setScalar(0);
  grp.visible = false;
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
  });
  buildingEdgeMat.color.setHex(dark ? 0x465062 : INK);
  buildingEdgeMat.opacity = dark ? 0.65 : 0.9;
  buildingLedgeMat.color.setHex(dark ? 0x040507 : INK);

  farMat.color.setHex(dark ? 0x12151C : 0xD9D4C4);
  farMat.opacity = dark ? 0.74 : 0.55;

  cloudFillMat.color.setHex(dark ? 0x13161D : 0xFFFFFF);
  cloudEdgeMat.color.setHex(dark ? 0x8A96AC : INK);
  cloudEdgeMat.opacity = dark ? 0.28 : 0.12;

  ensureHeroTexture(dark);
  if (dark) warmVenomSplat();
  rooftopLight.visible = !dark;
  rooftopDark.visible = dark;
  if (dark) updateVenomTendrils(sceneTime, 0, 0);

  const moonKey = dark ? 'dark' : 'light';
  moonTextures[moonKey] = moonTextures[moonKey] || moonTexture(dark);
  moonDisc.material.map = moonTextures[moonKey];
  moonDisc.material.needsUpdate = true;
  moonRing.material.color.setHex(dark ? 0x040507 : INK);
  moonRing2.material.color.setHex(dark ? 0x9AA6BA : INK);
  moonRing2.material.opacity = dark ? 0.48 : 0.35;

  web.material.color.setHex(dark ? 0xE8EEF6 : INK);
  web2.material.color.setHex(dark ? 0xE01E3A : RED);
  tip.material.color.setHex(dark ? 0xE01E3A : RED);
  tipRing.material.color.setHex(dark ? 0xC4CEDE : INK);
  const cpColor = dark ? 0xBCC8DC : INK;
  cpSpokeMat.color.setHex(cpColor);
  cpRingMat.color.setHex(cpColor);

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
  const p = Math.max(0, Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)));
  webTarget = p;
  progressFill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
}
// Coalesce scroll events so layout reads and style writes happen once per frame.
addEventListener('scroll', () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(syncScroll);
}, { passive: true });

const camBase = { x: 0, y: 5, z: 14 };
const lookStart = new THREE.Vector3(moonAnchor.x - 4.6, moonAnchor.y - 2.2, moonAnchor.z);
function updateCameraLayout() {
  const aspect = innerWidth / Math.max(1, innerHeight);
  const portrait = aspect < 1 ? Math.min(1, (1 - aspect) / 0.54) : 0;
  camera.fov = 55 + 7 * portrait;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camBase.x = 4.2 * portrait;
  camBase.y = 5 + 5.2 * portrait;
  camBase.z = 14 + 8.0 * portrait;
  lookStart.set(
    moonAnchor.x - 4.6 + 2.7 * portrait,
    moonAnchor.y - 2.2 + 5.5 * portrait,
    moonAnchor.z
  );
}
updateCameraLayout();
camera.position.set(camBase.x, camBase.y, camBase.z);
camera.lookAt(lookStart);
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  if (!finePointer) return;
  mouse.x = e.clientX / innerWidth - 0.5;
  mouse.y = e.clientY / innerHeight - 0.5;
});

const tracers = [];
const impactTimers = new Set();
const MAX_ACTIVE_TRACERS = 6;
const shotProjVec = new THREE.Vector3();

function clearTracers() {
  tracers.length = 0;
  impactTimers.forEach((id) => clearTimeout(id));
  impactTimers.clear();
}

window.addEventListener('venomthemetransitionstart', () => {
  clearTracers();
  tx.clearRect(0, 0, innerWidth, innerHeight);
});

function shotOriginScreen() {
  shotProjVec.copy(shotOriginWorld()).project(camera);
  let sx = (shotProjVec.x * 0.5 + 0.5) * innerWidth;
  let sy = (-shotProjVec.y * 0.5 + 0.5) * innerHeight;
  if (shotProjVec.z > 1) {
    sx = innerWidth + 40;
    sy = -40;
  }
  return { x: sx, y: sy };
}

function spawnShotTracer(x, y, dark) {
  if (tracers.length >= MAX_ACTIVE_TRACERS) tracers.shift();
  const origin = shotOriginScreen();
  tracers.push({
    tx: x,
    ty: y,
    sx: origin.x,
    sy: origin.y,
    dark,
    startedAt: performance.now(),
    duration: dark ? 880 : 840,
    seed: Math.random() * Math.PI * 2,
    bend: (Math.random() < 0.5 ? 1 : -1) * (0.75 + Math.random() * 0.45),
    crimson: Math.random() < 0.35
  });
  if (!trailRaf) trailRaf = requestAnimationFrame(trailLoop);

  // Snappy subtle recoil flick on the perched rooftop figure (keeps rooftopPose tilt intact)
  gsap.fromTo(rooftopHero.rotation, { z: 0 }, { z: -0.05, duration: 0.08, yoyo: true, repeat: 1, overwrite: 'auto' });
}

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
  const dark = isDarkTheme;
  spawnShotTracer(x, y, dark);
  const timerId = setTimeout(() => {
    impactTimers.delete(timerId);
    if (window.VenomTheme && window.VenomTheme.isTransitioning()) return;
    if (dark) {
      venomGooSplash(x, y);
    } else {
      comicBurst(x, y);
      webSplat(x, y);
    }
  }, 95);
  impactTimers.add(timerId);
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

let rafId = 0;
let sceneRunning = false;
function tick(now = performance.now()) {
  rafId = 0;
  if (document.hidden && !reduceMotion) return;
  if (!reduceMotion) {
    if (now - lastFrameAt < MIN_FRAME_MS) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    if (lastFrameAt) adaptResolution(now - lastFrameAt, now);
    lastFrameAt = now;
  }
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.getElapsedTime();
  sceneTime = t;

  moon.lookAt(camera.position);
  const mp = 1 + Math.sin(t * 1.2) * 0.015;
  moon.scale.set(mp, mp, mp);

  // Subtle idle breathing anchored at the roof seat (keep plane aligned with ledge front to prevent depth clipping)
  const breath = 1 + Math.sin(t * 2.0) * 0.013;
  rooftopHero.scale.set(1, breath, 1);
  if (isDarkTheme) {
    updateVenomTendrils(t, mouse.x, mouse.y);
  }

  webProgress += (webTarget - webProgress) * 0.08;
  const segsOn = webProgress > 0.008 ? Math.floor(webProgress * WEB_SEGS) : 0;
  const showWeb = segsOn > 0;
  web.visible = showWeb;
  web2.visible = showWeb;
  if (showWeb) {
    const drawCount = segsOn * RADIAL * 6;
    web.geometry.setDrawRange(0, drawCount);
    web2.geometry.setDrawRange(0, drawCount);
    web.rotation.z = Math.sin(t * 0.8) * 0.012 + mouse.y * 0.02;
    web2.rotation.z = web.rotation.z;
  }

  const tp = webCurve.getPointAt(Math.max(0.001, Math.min(0.999, webProgress)));
  const showTip = webProgress > 0.015;
  tip.visible = showTip;
  tipRing.visible = showTip;
  if (showTip) {
    tip.position.copy(tp);
    tip.scale.setScalar(1 + Math.sin(t * 8) * 0.18);
    tipRing.position.copy(tp);
    tipRing.rotation.z = t * 3;
    tipRing.rotation.y = t * 2;
    tipRing.scale.setScalar(1 + Math.sin(t * 5) * 0.12);
  }

  checkpoints.forEach((cp) => {
    if (!cp.userData.shown && webProgress > cp.userData.at) {
      cp.userData.shown = true;
      cp.visible = true;
      gsap.to(cp.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2.5)', overwrite: true });
    } else if (cp.userData.shown && webProgress < cp.userData.at - 0.03) {
      cp.userData.shown = false;
      gsap.to(cp.scale, {
        x: 0, y: 0, z: 0, duration: 0.3, overwrite: true,
        onComplete: () => { if (!cp.userData.shown) cp.visible = false; }
      });
    }
    if (cp.visible) cp.lookAt(camera.position);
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

  renderer.render(scene, camera);
  if (!reduceMotion && !document.hidden) {
    rafId = requestAnimationFrame(tick);
  }
}

addEventListener('resize', () => {
  updateCameraLayout();
  renderer.setSize(innerWidth, innerHeight);
  if (reduceMotion) renderer.render(scene, camera);
});

const trailC = document.getElementById('webTrail');
const tx = trailC.getContext('2d');
function sizeTrail() {
  const dpr = Math.min(devicePixelRatio || 1, finePointer ? 2 : 1.5);
  trailC.width = Math.round(innerWidth * dpr);
  trailC.height = Math.round(innerHeight * dpr);
  trailC.style.width = innerWidth + 'px';
  trailC.style.height = innerHeight + 'px';
  tx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
sizeTrail();
addEventListener('resize', sizeTrail);

// Draw live 3D-projected click/tap tracers from Spider-Man or Venom's wrist to the impact point.
function drawClickTracer(tr, now) {
  const age = Math.max(0, now - tr.startedAt);
  if (age >= tr.duration) return false;

  // Keep origin glued to the live perched figure wrist (falls back cleanly when scrolled below hero)
  const liveOrigin = shotOriginScreen();
  const sx = liveOrigin.x;
  const sy = liveOrigin.y;
  const ex = tr.tx;
  const ey = tr.ty;

  const dx = ex - sx;
  const dy = ey - sy;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;

  const flightMs = 150;
  const holdEndMs = tr.dark ? 540 : 500;
  const progress = Math.min(1, age / flightMs);
  const easedHead = 1 - Math.pow(1 - progress, 2.4);
  const alpha = age > holdEndMs ? Math.max(0, 1 - (age - holdEndMs) / (tr.duration - holdEndMs)) : 1;
  const steps = 22;
  const maxStep = Math.max(2, Math.ceil(steps * easedHead));

  tx.save();
  tx.lineCap = 'round';
  tx.lineJoin = 'round';

  if (tr.dark) {
    // Organic writhing wet-obsidian Venom symbiote tendril lash with silver/crimson sheen & barbs
    const waveT = age * 0.015;
    const amp = Math.min(42, dist * 0.09) * tr.bend;
    const pts = [];
    for (let i = 0; i <= maxStep; i++) {
      const u = (i / steps);
      const env = Math.sin(u * Math.PI);
      const sCurve = Math.sin(u * Math.PI * 1.9 + tr.seed * 0.35) * amp * env;
      const writhe = Math.sin(waveT - u * 6.5 + tr.seed) * 11 * env * (0.4 + 0.6 * u);
      const off = sCurve + writhe;
      pts.push([sx + dx * u + nx * off, sy + dy * u + ny * off, u]);
    }

    // 1. Cool-silver outer rim so the black symbiote lash reads crisply over the pitch-black sky
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0, u0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const taper = 1 - u0 * 0.58;
      tx.strokeStyle = tr.crimson
        ? `rgba(224,30,58,${(alpha * 0.66).toFixed(3)})`
        : `rgba(202,216,238,${(alpha * 0.62).toFixed(3)})`;
      tx.lineWidth = Math.max(2.6, 8.8 * taper);
      tx.beginPath();
      tx.moveTo(x0, y0);
      tx.lineTo(x1, y1);
      tx.stroke();
    }

    // 2. Thick obsidian core
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0, u0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const taper = 1 - u0 * 0.62;
      tx.strokeStyle = `rgba(5,6,9,${(alpha * 0.98).toFixed(3)})`;
      tx.lineWidth = Math.max(2.0, 6.4 * taper);
      tx.beginPath();
      tx.moveTo(x0, y0);
      tx.lineTo(x1, y1);
      tx.stroke();
    }

    // 3. Gleaming silver specular filament + tiny flicking symbiote barbs
    tx.strokeStyle = `rgba(232,240,252,${(alpha * 0.88).toFixed(3)})`;
    tx.lineWidth = 1.75;
    tx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0] + nx * 1.4;
      const py = pts[i][1] + ny * 1.4;
      if (i === 0) tx.moveTo(px, py);
      else tx.lineTo(px, py);
    }
    tx.stroke();

    for (let i = 4; i < pts.length - 2; i += 5) {
      const [px, py, u] = pts[i];
      const dirSign = (i % 2 === 0 ? 1 : -1) * (tr.bend >= 0 ? 1 : -1);
      const len = (14 + 8 * Math.sin(waveT + i)) * (1 - u * 0.35);
      const bx = px + nx * dirSign * len - (dx / dist) * 10;
      const by = py + ny * dirSign * len - (dy / dist) * 10;
      tx.strokeStyle = i % 10 === 4
        ? `rgba(224,30,58,${(alpha * 0.72).toFixed(3)})`
        : `rgba(196,210,232,${(alpha * 0.65).toFixed(3)})`;
      tx.lineWidth = 1.5;
      tx.beginPath();
      tx.moveTo(px, py);
      tx.quadraticCurveTo(px + nx * dirSign * len * 0.45, py + ny * dirSign * len * 0.45, bx, by);
      tx.stroke();
    }
  } else {
    // Crisp Spider-Man comic web shot: dark ink border + vibrant red core + silk glint + web cross-knots
    const arcLift = Math.min(72, dist * 0.16);
    const cpx = sx + dx * 0.5;
    const cpy = sy + dy * 0.5 - arcLift;
    const pts = [];
    for (let i = 0; i <= maxStep; i++) {
      const u = i / steps;
      const mu = 1 - u;
      const px = mu * mu * sx + 2 * mu * u * cpx + u * u * ex;
      const py = mu * mu * sy + 2 * mu * u * cpy + u * u * ey;
      pts.push([px, py, u]);
    }

    // 1. Crisp comic ink casing
    tx.strokeStyle = `rgba(21,21,28,${(alpha * 0.95).toFixed(3)})`;
    tx.lineWidth = 6.2;
    tx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? tx.moveTo(px, py) : tx.lineTo(px, py)));
    tx.stroke();

    // 2. Vibrant Spider-Man crimson silk strand
    tx.strokeStyle = `rgba(224,32,47,${alpha.toFixed(3)})`;
    tx.lineWidth = 3.4;
    tx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? tx.moveTo(px, py) : tx.lineTo(px, py)));
    tx.stroke();

    // 3. Crisp off-white comic silk glint
    tx.strokeStyle = `rgba(251,250,245,${(alpha * 0.92).toFixed(3)})`;
    tx.lineWidth = 1.4;
    tx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? tx.moveTo(px + nx * 0.9, py + ny * 0.9) : tx.lineTo(px + nx * 0.9, py + ny * 0.9)));
    tx.stroke();

    // 4. Tiny comic web cross-knots along the strand
    tx.strokeStyle = `rgba(21,21,28,${(alpha * 0.62).toFixed(3)})`;
    tx.lineWidth = 1.3;
    for (let i = 3; i < pts.length - 1; i += 4) {
      const [px, py] = pts[i];
      const [prevX, prevY] = pts[i - 1];
      const sdx = px - prevX;
      const sdy = py - prevY;
      const sl = Math.hypot(sdx, sdy) || 1;
      const snx = (-sdy / sl) * 6.5;
      const sny = (sdx / sl) * 6.5;
      tx.beginPath();
      tx.moveTo(px - snx, py - sny);
      tx.lineTo(px + snx, py + sny);
      tx.stroke();
    }
  }

  tx.restore();
  return true;
}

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
  tx.clearRect(0, 0, innerWidth, innerHeight);
  if (trail.length > 2) {
    const nowT = now * 0.006;
    if (isDarkTheme) tx.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const f = 1 - i / trail.length;
      if (isDarkTheme) {
        tx.strokeStyle = `rgba(5,6,9,${f * 0.82})`;
        tx.lineWidth = f * 6.2;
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
  for (let i = tracers.length - 1; i >= 0; i--) {
    if (!drawClickTracer(tracers[i], now)) tracers.splice(i, 1);
  }
  if (trail.length || tracers.length) trailRaf = requestAnimationFrame(trailLoop);
}


document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    trail.length = 0;
    tx.clearRect(0, 0, innerWidth, innerHeight);
    if (trailRaf) {
      cancelAnimationFrame(trailRaf);
      trailRaf = 0;
    }
    clearTracers();
  } else if (sceneRunning && !reduceMotion && !rafId) {
    clock.getDelta();
    lastFrameAt = 0;
    rafId = requestAnimationFrame(tick);
  }
});

return () => {
  sceneRunning = true;
  dispatchEvent(new Event('scroll'));
  tick();
  if (!reduceMotion) gsap.from(camera.position, { z: camBase.z + 9, y: camBase.y + 3, duration: 2.6, ease: 'power3.out' });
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
    let tiltTargetX = 0, tiltTargetY = 0, tiltX = 0, tiltY = 0, heroInView = true;
    // Ease toward the pointer from a single ticker callback (no tween allocated per move).
    gsap.ticker.add((time, deltaMs) => {
      if (!heroInView) return;
      if (Math.abs(tiltTargetX - tiltX) < .005 && Math.abs(tiltTargetY - tiltY) < .005) return;
      const k = 1 - Math.exp(-deltaMs / 260);
      tiltX += (tiltTargetX - tiltX) * k;
      tiltY += (tiltTargetY - tiltY) * k;
      setTiltX(tiltX);
      setTiltY(tiltY);
    });
    addEventListener('pointermove', (event) => {
      if (!heroInView) return;
      tiltTargetY = (event.clientX / innerWidth - .5) * 10;
      tiltTargetX = -(event.clientY / innerHeight - .5) * 7;
    });
    const heroFloat = gsap.to(h13d, { y: -8, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    const heroEl = document.querySelector('.hero');
    if (heroEl && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        heroInView = entries[0].isIntersecting;
        if (heroInView) heroFloat.play();
        else heroFloat.pause();
      }).observe(heroEl);
    }
  }
  gsap.utils.toArray('.reveal').forEach((element) => {
    gsap.to(element, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: element, start: 'top 92%', once: true } });
  });
  gsap.utils.toArray('.flip3d').forEach((element) => {
    gsap.to(element, { opacity: 1, rotateX: 0, y: 0, duration: 1.3, ease: 'back.out(1.5)', transformPerspective: 900, scrollTrigger: { trigger: element, start: 'top 90%', once: true } });
  });
  // Scroll-velocity skew on desktop fine pointers only (keeps mobile touch momentum scroll smooth & GPU-light).
  if (finePointer) {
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
}

if (finePointer && !reduceMotion) {
  document.body.classList.add('custom-cursor');
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  const label = document.getElementById('cursorLabel');
  let pointerX = -100, pointerY = -100, ringX = -100, ringY = -100, labelVisible = false;
  addEventListener('pointermove', (event) => {
    pointerX = event.clientX; pointerY = event.clientY;
    dot.style.transform = 'translate3d(' + pointerX + 'px,' + pointerY + 'px,0) translate(-50%,-50%)';
    if (labelVisible) label.style.transform = 'translate3d(' + (pointerX + 20) + 'px,' + (pointerY + 24) + 'px,0)';
  });
  gsap.ticker.add(() => {
    if (Math.abs(pointerX - ringX) < .05 && Math.abs(pointerY - ringY) < .05) return;
    ringX += (pointerX - ringX) * .18;
    ringY += (pointerY - ringY) * .18;
    ring.style.transform = 'translate3d(' + ringX + 'px,' + ringY + 'px,0) translate(-50%,-50%)';
  });
  document.querySelectorAll('.hoverable,a,button').forEach((element) => {
    element.addEventListener('pointerenter', () => {
      ring.classList.add('hovering');
      if (element.dataset.label) {
        label.textContent = element.dataset.label;
        label.style.transform = 'translate3d(' + (pointerX + 20) + 'px,' + (pointerY + 24) + 'px,0)';
        label.style.opacity = 1;
        labelVisible = true;
      }
    });
    element.addEventListener('pointerleave', () => {
      ring.classList.remove('hovering');
      label.style.opacity = 0;
      labelVisible = false;
    });
  });
  document.querySelectorAll('.magnetic').forEach((button) => {
    let rect = null, raf = 0, mx = 0, my = 0;
    const apply = () => {
      raf = 0;
      if (!rect) return;
      gsap.to(button, { x: (mx - rect.left - rect.width / 2) * .32, y: (my - rect.top - rect.height / 2) * .32, duration: .4, overwrite: 'auto' });
    };
    button.addEventListener('pointerenter', () => { rect = button.getBoundingClientRect(); });
    button.addEventListener('pointermove', (event) => {
      if (!rect) rect = button.getBoundingClientRect();
      mx = event.clientX; my = event.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    button.addEventListener('pointerleave', () => {
      rect = null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      gsap.to(button, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.4)', overwrite: 'auto' });
    });
  });
  document.querySelectorAll('.project-image').forEach((image) => {
    let rect = null, raf = 0, mx = 0, my = 0;
    const apply = () => {
      raf = 0;
      if (!rect) return;
      gsap.to(image, {
        rotateY: (mx - rect.left - rect.width / 2) / rect.width * 5,
        rotateX: -(my - rect.top - rect.height / 2) / rect.height * 5,
        duration: .5, ease: 'power2.out', transformPerspective: 1400, overwrite: 'auto'
      });
    };
    image.addEventListener('pointerenter', () => { rect = image.getBoundingClientRect(); });
    image.addEventListener('pointermove', (event) => {
      if (!rect) rect = image.getBoundingClientRect();
      mx = event.clientX; my = event.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    image.addEventListener('pointerleave', () => {
      rect = null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      gsap.to(image, { rotateX: 0, rotateY: 0, duration: .8, ease: 'elastic.out(1,.5)', overwrite: 'auto' });
    });
  });
}
})();
