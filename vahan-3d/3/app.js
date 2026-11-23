import * as THREE from '../lib/three.module.min.js';

/* ------------------------------------------------------------------ */
/* Story data                                                          */
/* ------------------------------------------------------------------ */
// cam: az = angle around the lorry (0 = in front, +PI/2 = right/driver side),
// el = elevation, r = distance, t = look-at target (lorry space)
const BEATS = [
  { video: null, cam: { az: 0.68, el: 0.2, r: 18.5, t: [0, 1.6, 0] } },
  { video: 'diesel', label: 'Adding a diesel fill', hs: 'diesel', cam: { az: -1.12, el: 0.16, r: 9.2, t: [0.9, 1.15, -0.9] } },
  { video: 'repairs', label: 'Tyres, repairs and tolls', hs: 'tyres', cam: { az: 1.2, el: 0.13, r: 9.4, t: [-2.0, 1.0, 0.9] } },
  { video: 'driver', label: 'Driver pay and advances', hs: 'driver', cam: { az: 0.82, el: 0.16, r: 9.6, t: [2.4, 1.9, 0.8] } },
  { video: 'booking', label: 'Adding a trip booking', hs: 'booking', cam: { az: 1.6, el: 0.2, r: 13, t: [-0.9, 1.8, 0.6] } },
  { video: 'factory', label: 'Factory dues', hs: 'factory', cam: { az: 2.55, el: 0.16, r: 11.5, t: [-3.4, 1.75, 0] } },
  { video: 'papers', label: 'Papers and expiry dates', hs: 'papers', cam: { az: -0.42, el: 0.09, r: 8.4, t: [3.3, 1.8, -0.3] } },
  { video: 'reports', label: 'Monthly report', cam: { az: -0.72, el: 0.22, r: 17.5, t: [0, 1.6, 0] } },
];
const N = BEATS.length;
const SNAP = new URLSearchParams(location.search).has('snap'); // test aid: skip easing

const HOTSPOTS = [
  { id: 'diesel', beat: 1, label: 'Diesel', pos: [0.95, 0.95, -1.27], n: [0, 0, -1] },
  { id: 'tyres', beat: 2, label: 'Tyres & repairs', pos: [-1.55, 0.6, 1.2], n: [0, 0, 1] },
  { id: 'driver', beat: 3, label: 'Driver pay', pos: [2.85, 1.85, 1.16], n: [0, 0, 1] },
  { id: 'booking', beat: 4, label: 'Trips & rent', pos: [-2.0, 2.5, 1.25], n: [0, 0, 1] },
  { id: 'factory', beat: 5, label: 'Factory dues', pos: [-3.86, 2.62, 0.0], n: [-1, 0, 0] },
  { id: 'papers', beat: 6, label: 'Papers expiry', pos: [3.47, 2.22, -0.72], n: [1, 0, 0] },
];

/* ------------------------------------------------------------------ */
/* DOM + scroll                                                        */
/* ------------------------------------------------------------------ */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const story = $('#story');
const stage = $('#stage');
const caps = $$('.cap');
const stepBtns = $$('#stepper button');
const phone = $('#phone');
const video = $('#phoneVideo');
const phoneLabel = $('#phoneLabel');
const playBtn = $('#playBtn');
const progressBar = $('#progressBar');
const hsLayer = $('#hotspots');
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = mqReduce.matches;
mqReduce.addEventListener?.('change', (e) => (reduced = e.matches));

let beatF = 0;
let active = -1;
let stepH = 1;

function measure() {
  stepH = Math.max(1, (story.offsetHeight - innerHeight) / (N - 1));
}
function readScroll() {
  const y = scrollY - story.offsetTop;
  beatF = Math.min(N - 1, Math.max(0, y / stepH));
  const doc = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.transform = `scaleX(${doc > 0 ? Math.min(1, scrollY / doc) : 0})`;
  const a = Math.min(N - 1, Math.max(0, Math.round(beatF)));
  if (a !== active) setActive(a);
}

function goBeat(k) {
  const top = story.offsetTop + k * stepH + 2;
  scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
}
stepBtns.forEach((b) => b.addEventListener('click', () => goBeat(+b.dataset.go)));

let swapTimer = 0;
let currentVideo = '';
function setVideo(name) {
  if (!name || name === currentVideo) return;
  currentVideo = name;
  phone.classList.add('swap');
  clearTimeout(swapTimer);
  swapTimer = setTimeout(() => {
    video.poster = `../p/${name}.jpg`;
    video.src = `../v/${name}.mp4`;
    video.load();
    if (!reduced) {
      video.play().catch(() => (playBtn.hidden = false));
    } else {
      playBtn.hidden = false;
    }
    phone.classList.remove('swap');
  }, 180);
}
playBtn.addEventListener('click', () => {
  video.play().then(() => (playBtn.hidden = true)).catch(() => {});
});
video.addEventListener('playing', () => (playBtn.hidden = true));

function setActive(a) {
  active = a;
  caps.forEach((c) => c.classList.toggle('on', +c.dataset.beat === a));
  stepBtns.forEach((b) => {
    const k = +b.dataset.go;
    b.classList.toggle('on', k === a);
    b.classList.toggle('done', k < a);
    if (k === a) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
  document.body.classList.toggle('touring', a > 0);
  stage.classList.toggle('show-labels', a === 0 || a === N - 1);
  const B = BEATS[a];
  if (B.video) {
    phone.classList.add('on');
    phoneLabel.textContent = `Real app: ${B.label.toLowerCase()}`;
    setVideo(B.video);
  } else {
    phone.classList.remove('on');
    video.pause();
  }
  if (a === N - 1) countUp();
  hotspotEls.forEach((h) => {
    h.el.classList.toggle('active', h.beat === a);
    h.el.classList.toggle('dim', a > 0 && a < N - 1 && h.beat !== a);
  });
}

// Count-up for the summary numbers
let counted = false;
function fmt(v, d, rupee, minus) {
  const s = v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  return (minus ? '− ' : '') + (rupee ? '₹' : '') + s;
}
function countUp() {
  if (counted) return;
  counted = true;
  const els = $$('#sum dd');
  if (reduced) return;
  const t0 = performance.now();
  const dur = 1300;
  const tick = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    els.forEach((el) => {
      const n = +el.dataset.n;
      el.textContent = fmt(n * e, +el.dataset.d, el.dataset.r, el.dataset.m);
    });
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Hotspot buttons (positioned by the 3D loop)
const hotspotEls = HOTSPOTS.map((h) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'hs';
  el.setAttribute('aria-label', `Show ${h.label}`);
  el.innerHTML = `<span class="ring"></span><span class="dot"></span><span class="lbl">${h.label}</span>`;
  el.addEventListener('click', () => goBeat(h.beat));
  hsLayer.appendChild(el);
  return { ...h, el };
});

addEventListener('scroll', readScroll, { passive: true });
addEventListener('resize', () => {
  measure();
  readScroll();
});
measure();
readScroll();
if (active < 0) setActive(0);

/* ------------------------------------------------------------------ */
/* 3D                                                                  */
/* ------------------------------------------------------------------ */
const canvas = $('#scene');
let renderer = null;
try {
  const test = document.createElement('canvas');
  if (!(test.getContext('webgl2') || test.getContext('webgl'))) throw new Error('no webgl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  renderer = null;
}

if (!renderer) {
  document.body.classList.add('no-gl');
  $('#noGl').hidden = false;
} else {
  initScene();
}

function initScene() {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  scene.environment = makeEnv(renderer);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x0a0e1a, 0.45));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.4);
  key.position.set(7, 13, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 2, far: 40 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const rimBlue = new THREE.DirectionalLight(0x4f7dff, 3.2);
  rimBlue.position.set(-11, 6, -7);
  scene.add(rimBlue);
  const rimWarm = new THREE.DirectionalLight(0xffa640, 2.4);
  rimWarm.position.set(-7, 5, 11);
  scene.add(rimWarm);
  const fill = new THREE.DirectionalLight(0xc8d6ff, 0.7);
  fill.position.set(10, 3, -9);
  scene.add(fill);

  /* ---------- textures ---------- */
  const T = makeTextures(maxAniso);

  /* ---------- studio floor ---------- */
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({
      color: 0x0a1126,
      metalness: 0.5,
      roughness: 0.42,
      transparent: true,
      alphaMap: T.floorAlpha,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.002;
  floor.renderOrder = 1;
  scene.add(floor);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.ShadowMaterial({ opacity: 0.55, depthWrite: false }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.006;
  shadowPlane.receiveShadow = true;
  shadowPlane.renderOrder = 3;
  scene.add(shadowPlane);

  const turntable = new THREE.Group();
  scene.add(turntable);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(5.3, 128),
    new THREE.MeshStandardMaterial({
      color: 0x111a38,
      metalness: 0.35,
      roughness: 0.42,
      map: T.disc,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.002;
  disc.renderOrder = 2;
  turntable.add(disc);

  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.95, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.27, 5.33, 160), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.008;
  ring.renderOrder = 4;
  turntable.add(ring);
  const glow = new THREE.Mesh(
    new THREE.RingGeometry(5.0, 5.8, 160),
    new THREE.MeshBasicMaterial({
      color: 0xf5a01a,
      alphaMap: T.ringGlow,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.007;
  glow.renderOrder = 4;
  turntable.add(glow);
  // tick marks around the turntable edge (make rotation readable)
  const tickGeo = new THREE.PlaneGeometry(0.05, 0.22);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x8aa2e8, transparent: true, opacity: 0.35, depthWrite: false });
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const m = new THREE.Mesh(tickGeo, tickMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -a;
    m.position.set(Math.sin(a) * 5.0, 0.006, Math.cos(a) * 5.0);
    m.renderOrder = 4;
    turntable.add(m);
  }

  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 3.8),
    new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: T.blob, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.005;
  blob.renderOrder = 3;
  turntable.add(blob);

  /* ---------- lorry + reflection ---------- */
  const lorry = buildLorry(T);
  turntable.add(lorry);
  const mirror = lorry.clone(true);
  mirror.scale.y = -1;
  mirror.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
  turntable.add(mirror);

  /* ---------- light beam + dust ---------- */
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 6.2, 12, 64, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x9db7ff,
      alphaMap: T.beam,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  beam.position.y = 6;
  beam.renderOrder = 5;
  scene.add(beam);

  const dustN = 260;
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random()) * 5.5;
    dustPos[i * 3] = Math.cos(a) * rr;
    dustPos[i * 3 + 1] = Math.random() * 8;
    dustPos[i * 3 + 2] = Math.sin(a) * rr;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xc9d7ff,
      size: 0.035,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(dust);

  /* ---------- sizing ---------- */
  let W = 1;
  let H = 1;
  let mobile = false;
  function resize() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    mobile = W < 761;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = mobile ? 36 : 30;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  /* ---------- camera rig ---------- */
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + (b - a) * t;
  function viewOffset(i) {
    // fraction of width / height to shift the image window
    if (mobile) {
      if (i === 0) return { x: 0, y: -0.2 };
      if (i === N - 1) return { x: 0, y: 0.2 };
      return { x: 0, y: -0.07 };
    }
    if (i === 0) return { x: -0.18, y: 0.03 };
    if (i === N - 1) return { x: -0.08, y: 0.0 };
    return { x: 0.02, y: 0.0 };
  }
  function sampleRig(b) {
    const i = Math.min(N - 2, Math.floor(b));
    const raw = b - i;
    const t = ease(Math.min(1, Math.max(0, (raw - 0.12) / 0.76)));
    const A = BEATS[i].cam;
    const B = BEATS[i + 1].cam;
    const oa = viewOffset(i);
    const ob = viewOffset(i + 1);
    const bump = i > 0 && i + 1 < N - 1 ? 3.2 : 0;
    return {
      az: lerp(A.az, B.az, t),
      el: lerp(A.el, B.el, t) + Math.sin(Math.PI * t) * 0.08,
      r: lerp(A.r, B.r, t) + Math.sin(Math.PI * t) * bump,
      tx: lerp(A.t[0], B.t[0], t),
      ty: lerp(A.t[1], B.t[1], t),
      tz: lerp(A.t[2], B.t[2], t),
      ox: lerp(oa.x, ob.x, t),
      oy: lerp(oa.y, ob.y, t),
    };
  }
  const rig = sampleRig(beatF);
  let spin = 0;
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const hsWorld = HOTSPOTS.map(() => new THREE.Vector3());

  function rScale() {
    const a = W / H;
    const ref = 1.55;
    return a < ref ? Math.pow(ref / a, mobile ? 0.5 : 0.9) : 1;
  }

  /* ---------- loop ---------- */
  let running = false;
  let visible = true;
  let last = performance.now();
  const clock = { t: 0 };

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = SNAP ? 1 : Math.min(0.1, (now - last) / 1000);
    last = now;
    clock.t += dt;

    // turntable: spins slowly on the intro and the summary, otherwise presents the part
    const idle = Math.max(0, 1 - beatF * 1.6) + Math.max(0, (beatF - (N - 1.6)) / 0.6);
    if (!reduced && idle > 0.5) {
      spin += (SNAP ? 0.05 : dt) * 0.2 * Math.min(1, idle);
    } else {
      const home = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
      spin += (home - spin) * (SNAP ? 1 : 1 - Math.exp(-dt * (reduced ? 30 : 2.6)));
    }
    turntable.rotation.y = spin;

    const goal = sampleRig(beatF);
    const k = reduced || SNAP ? 1 : 1 - Math.exp(-dt * 3.6);
    for (const p in goal) rig[p] += (goal[p] - rig[p]) * k;

    const rs = rScale();
    const r = rig.r * rs;
    const ce = Math.cos(rig.el);
    // target is in lorry space; when the lorry is "home" spin ~ 0 mod 2PI
    const target = tmpV.set(rig.tx, rig.ty, rig.tz);
    camera.position.set(
      target.x + r * ce * Math.cos(rig.az),
      target.y + r * Math.sin(rig.el) + 0.4 * (rs - 1),
      target.z + r * ce * Math.sin(rig.az),
    );
    camera.lookAt(target);
    camera.setViewOffset(W, H, rig.ox * W, rig.oy * H, W, H);

    // dust drift
    if (!reduced) {
      const pa = dustGeo.attributes.position;
      for (let i = 0; i < dustN; i++) {
        let y = pa.array[i * 3 + 1] + dt * 0.12;
        if (y > 8) y = 0;
        pa.array[i * 3 + 1] = y;
      }
      pa.needsUpdate = true;
    }
    ringMat.opacity = 0.75 + 0.2 * Math.sin(clock.t * 2.0);

    renderer.render(scene, camera);
    placeHotspots();
  }

  function placeHotspots() {
    turntable.updateMatrixWorld();
    camera.getWorldPosition(camDir);
    for (let i = 0; i < HOTSPOTS.length; i++) {
      const h = HOTSPOTS[i];
      const el = hotspotEls[i].el;
      const wp = hsWorld[i].set(h.pos[0], h.pos[1], h.pos[2]).applyMatrix4(turntable.matrixWorld);
      tmpN.set(h.n[0], h.n[1], h.n[2]).applyQuaternion(turntable.quaternion);
      const toCam = camDir.clone().sub(wp).normalize();
      const facing = tmpN.dot(toCam);
      const p = wp.clone().project(camera);
      const x = (p.x * 0.5 + 0.5) * W;
      const y = (-p.y * 0.5 + 0.5) * H;
      const hide = facing < 0.08 || p.z > 1 || x < 10 || x > W - 10 || y < 70 || y > H - 10;
      el.classList.toggle('hidden', hide);
      el.classList.toggle('left', x > W * 0.62);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }

  function start() {
    if (running || !visible || document.hidden) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    visible ? start() : stop();
  }).observe(stage);
  start();
}

/* ------------------------------------------------------------------ */
/* Environment map for reflections (studio softboxes)                  */
/* ------------------------------------------------------------------ */
function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0a0f1e, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, c, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(34, 14, 0, 26, 0, 0xffffff, 2.6);
  panel(5, 22, -24, 6, 6, 0x7fa2ff, 2.4);
  panel(5, 22, 22, 6, -10, 0xffc27a, 2.0);
  panel(26, 3, 0, 3, -26, 0xffffff, 1.4);
  panel(26, 3, 4, 3, 26, 0xdfe8ff, 1.2);
  panel(80, 80, 0, -12, 0, 0x03050c, 1);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.035);
  pm.dispose();
  return rt.texture;
}

/* ------------------------------------------------------------------ */
/* Canvas textures (painted lorry art)                                 */
/* ------------------------------------------------------------------ */
function canvasTex(w, h, draw, aniso, color = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
function flower(g, x, y, r, n, petal, mid, edge) {
  g.save();
  g.translate(x, y);
  for (let i = 0; i < n; i++) {
    g.rotate((Math.PI * 2) / n);
    g.beginPath();
    g.ellipse(0, -r * 0.55, r * 0.22, r * 0.48, 0, 0, Math.PI * 2);
    g.fillStyle = petal;
    g.fill();
    g.lineWidth = Math.max(1.5, r * 0.05);
    g.strokeStyle = edge;
    g.stroke();
  }
  g.beginPath();
  g.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  g.fillStyle = mid;
  g.fill();
  g.lineWidth = Math.max(1.5, r * 0.05);
  g.strokeStyle = edge;
  g.stroke();
  g.beginPath();
  g.arc(0, 0, r * 0.12, 0, Math.PI * 2);
  g.fillStyle = edge;
  g.fill();
  g.restore();
}
function bunting(g, x, y, w, h, colors, down = true) {
  const n = Math.max(1, Math.round(w / h));
  const s = w / n;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.moveTo(x + i * s, y);
    g.lineTo(x + (i + 1) * s, y);
    g.lineTo(x + (i + 0.5) * s, down ? y + h : y - h);
    g.closePath();
    g.fillStyle = colors[i % colors.length];
    g.fill();
  }
}
function hazard(g, x, y, w, h, a = '#111', b = '#f7c51e', s = 34) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = b;
  g.fillRect(x, y, w, h);
  g.fillStyle = a;
  for (let i = -h; i < w + h; i += s * 2) {
    g.beginPath();
    g.moveTo(x + i, y + h);
    g.lineTo(x + i + s, y + h);
    g.lineTo(x + i + s + h, y);
    g.lineTo(x + i + h, y);
    g.closePath();
    g.fill();
  }
  g.restore();
}
function outlinedText(g, text, x, y, size, fill, stroke, weight = 900, lw = 0.12) {
  g.font = `${weight} ${size}px "Arial Black", Impact, "Segoe UI", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * lw;
  g.strokeStyle = stroke;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}
function radial(g, w, h, stops) {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) / 2);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
}

function makeTextures(aniso) {
  const PAL = ['#d7262e', '#1f9a47', '#f5a01a', '#ffffff', '#2f5fd0', '#f7d117'];

  const cabFront = canvasTex(1100, 390, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffb12a');
    gr.addColorStop(1, '#e8730e');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b3141c';
    g.fillRect(0, 0, w, 40);
    bunting(g, 0, 40, w, 26, ['#1f9a47', '#ffffff', '#2f5fd0', '#f7d117']);
    hazard(g, 0, h - 30, w, 30, '#1a1a1a', '#ffffff', 22);
    // headlight bezels (lights are 3D on top)
    [0.105, 0.895].forEach((u) => {
      g.beginPath();
      g.arc(u * w, h * 0.74, 66, 0, Math.PI * 2);
      g.fillStyle = '#1a1d26';
      g.fill();
      g.lineWidth = 8;
      g.strokeStyle = '#d8dde6';
      g.stroke();
    });
    // flowers
    flower(g, 0.22 * w, 0.42 * h, 62, 10, '#d7262e', '#f7d117', '#ffffff');
    flower(g, 0.78 * w, 0.42 * h, 62, 10, '#d7262e', '#f7d117', '#ffffff');
    flower(g, 0.105 * w, 0.32 * h, 30, 8, '#1f9a47', '#ffffff', '#f7d117');
    flower(g, 0.895 * w, 0.32 * h, 30, 8, '#1f9a47', '#ffffff', '#f7d117');
    // chrome grille
    const gx = w * 0.32;
    const gw = w * 0.36;
    const gy = h * 0.3;
    const gh = h * 0.56;
    g.fillStyle = '#101218';
    g.beginPath();
    g.roundRect(gx, gy, gw, gh, 18);
    g.fill();
    for (let i = 0; i < 7; i++) {
      const yy = gy + 14 + i * ((gh - 28) / 6.4);
      const cg = g.createLinearGradient(0, yy, 0, yy + 14);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.5, '#9aa3b2');
      cg.addColorStop(1, '#e8ecf2');
      g.fillStyle = cg;
      g.fillRect(gx + 16, yy, gw - 32, 13);
    }
    g.lineWidth = 10;
    g.strokeStyle = '#e6eaf0';
    g.beginPath();
    g.roundRect(gx, gy, gw, gh, 18);
    g.stroke();
    // badge
    g.beginPath();
    g.arc(w / 2, gy - 4, 34, 0, Math.PI * 2);
    g.fillStyle = '#0f2c6e';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#ffffff';
    g.stroke();
    outlinedText(g, 'V', w / 2, gy - 2, 38, '#ffffff', '#0f2c6e', 900, 0.02);
  }, aniso);

  const crown = canvasTex(1200, 190, (g, w, h) => {
    g.fillStyle = '#c3161f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f7d117';
    g.fillRect(0, 0, w, 14);
    g.fillRect(0, h - 14, w, 14);
    bunting(g, 0, 14, w, 18, ['#ffffff', '#1f9a47', '#2f5fd0']);
    bunting(g, 0, h - 14, w, 18, ['#ffffff', '#1f9a47', '#2f5fd0'], false);
    outlinedText(g, 'SHUBH YATRA', w / 2, h / 2 + 4, 76, '#ffffff', '#0b1a40', 900, 0.14);
    flower(g, 110, h / 2, 50, 10, '#f5a01a', '#ffffff', '#0b1a40');
    flower(g, w - 110, h / 2, 50, 10, '#f5a01a', '#ffffff', '#0b1a40');
  }, aniso);

  const cabSide = canvasTex(620, 700, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#2f5fd0');
    gr.addColorStop(1, '#173a8f');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // swooping stripes
    const sw = (y0, y1, col, lw) => {
      g.beginPath();
      g.moveTo(-20, y0);
      g.bezierCurveTo(w * 0.3, y0 - 60, w * 0.6, y1 + 80, w + 20, y1);
      g.lineWidth = lw;
      g.strokeStyle = col;
      g.stroke();
    };
    sw(470, 400, '#f5a01a', 34);
    sw(512, 442, '#ffffff', 10);
    sw(540, 470, '#d7262e', 18);
    hazard(g, 0, h - 40, w, 40, '#0b1a40', '#f7d117', 20);
    bunting(g, 0, 0, w, 20, ['#f5a01a', '#ffffff', '#d7262e']);
    flower(g, w * 0.18, 600, 34, 9, '#f7d117', '#d7262e', '#ffffff');
    g.fillStyle = '#ffffff';
    g.font = '800 30px "Segoe UI", Roboto, sans-serif';
    g.textAlign = 'center';
    g.fillText('LORRY 07', w * 0.62, 610);
    g.font = '600 18px "Segoe UI", Roboto, sans-serif';
    g.fillStyle = '#ffd27a';
    g.fillText('GOODS CARRIER', w * 0.62, 640);
  }, aniso);

  const cargoSide = canvasTex(2048, 368, (g, w, h) => {
    g.fillStyle = '#7a1515';
    g.fillRect(0, 0, w, h);
    const n = 7;
    const pw = w / n;
    const bodies = ['#c3161f', '#1d7f3c', '#e8a21a', '#0f2c6e', '#e8a21a', '#1d7f3c', '#c3161f'];
    for (let i = 0; i < n; i++) {
      const x = i * pw;
      g.fillStyle = bodies[i];
      g.fillRect(x + 12, 34, pw - 24, h - 68);
      g.lineWidth = 6;
      g.strokeStyle = '#ffffff';
      g.strokeRect(x + 22, 44, pw - 44, h - 88);
      g.lineWidth = 3;
      g.strokeStyle = '#f7d117';
      g.strokeRect(x + 32, 54, pw - 64, h - 108);
      const cx = x + pw / 2;
      const cy = h / 2;
      if (i === 3) {
        outlinedText(g, 'PUBLIC', cx, cy - 34, 50, '#f7d117', '#0b1a40', 900, 0.12);
        outlinedText(g, 'CARRIER', cx, cy + 32, 50, '#f7d117', '#0b1a40', 900, 0.12);
      } else if (i % 2 === 0) {
        flower(g, cx, cy, 92, 12, '#f7d117', '#ffffff', '#0b1a40');
        flower(g, cx, cy, 40, 8, '#d7262e', '#1d7f3c', '#ffffff');
      } else {
        g.save();
        g.translate(cx, cy);
        g.rotate(Math.PI / 4);
        g.fillStyle = '#ffffff';
        g.fillRect(-70, -70, 140, 140);
        g.fillStyle = '#d7262e';
        g.fillRect(-52, -52, 104, 104);
        g.restore();
        flower(g, cx, cy, 44, 8, '#f7d117', '#ffffff', '#0b1a40');
      }
    }
    g.fillStyle = '#f7d117';
    g.fillRect(0, 0, w, 16);
    g.fillRect(0, h - 16, w, 16);
    bunting(g, 0, 16, w, 18, PAL);
    bunting(g, 0, h - 16, w, 18, PAL, false);
  }, aniso);

  const back = canvasTex(1024, 436, (g, w, h) => {
    g.fillStyle = '#f7c51e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c3161f';
    g.fillRect(0, 0, w, 34);
    bunting(g, 0, 34, w, 26, ['#1f9a47', '#ffffff', '#2f5fd0', '#d7262e']);
    hazard(g, 0, h - 44, w, 44, '#c3161f', '#ffffff', 26);
    outlinedText(g, 'HORN', w * 0.2, h * 0.43, 96, '#c3161f', '#0b1a40', 900, 0.1);
    outlinedText(g, 'PLEASE', w * 0.79, h * 0.43, 84, '#c3161f', '#0b1a40', 900, 0.1);
    flower(g, w / 2, h * 0.43, 78, 12, '#1f9a47', '#ffffff', '#0b1a40');
    outlinedText(g, 'OK', w / 2, h * 0.43, 54, '#ffffff', '#0b1a40', 900, 0.14);
    g.font = '800 34px "Segoe UI", Roboto, sans-serif';
    g.fillStyle = '#0b1a40';
    g.textAlign = 'center';
    g.fillText('USE DIPPER AT NIGHT', w / 2, h * 0.72);
  }, aniso);

  const plate = canvasTex(512, 120, (g, w, h) => {
    g.fillStyle = '#f7d117';
    g.beginPath();
    g.roundRect(3, 3, w - 6, h - 6, 14);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#111';
    g.stroke();
    g.fillStyle = '#111';
    g.font = '800 66px "Segoe UI", Roboto, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('VAHAN 07', w / 2, h / 2 + 3);
  }, aniso);

  const sticker = canvasTex(128, 128, (g, w) => {
    g.beginPath();
    g.arc(w / 2, w / 2, 60, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = 12;
    g.strokeStyle = '#1f9a47';
    g.stroke();
    g.fillStyle = '#0b1a40';
    g.font = '800 22px sans-serif';
    g.textAlign = 'center';
    g.fillText('FITNESS', w / 2, 58);
    g.fillStyle = '#d7262e';
    g.fillText('2027', w / 2, 84);
  }, aniso);

  const flap = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#121317';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 10;
    g.strokeStyle = '#d7262e';
    g.strokeRect(14, 14, w - 28, h - 28);
    g.beginPath();
    g.arc(w / 2, h * 0.45, 46, 0, Math.PI * 2);
    g.fillStyle = '#ff2a2a';
    g.fill();
  }, aniso);

  const bumper = canvasTex(1024, 110, (g, w, h) => hazard(g, 0, 0, w, h, '#111', '#f7c51e', 30), aniso);

  const floorAlpha = canvasTex(512, 512, (g, w, h) => {
    radial(g, w, h, [
      [0, '#ffffff'],
      [0.14, '#e8e8e8'],
      [0.32, '#777777'],
      [0.6, '#1a1a1a'],
      [1, '#000000'],
    ]);
  }, aniso, false);

  const disc = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#2a3354';
    g.fillRect(0, 0, w, h);
    for (let r = 20; r < w / 2; r += 9) {
      g.beginPath();
      g.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      g.strokeStyle = r % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      g.lineWidth = 3;
      g.stroke();
    }
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255,255,255,0.2)';
    g.lineWidth = 4;
    g.stroke();
  }, aniso);

  const ringGlow = canvasTex(256, 256, (g, w, h) => {
    // RingGeometry UV maps radially on x/y; a radial band centered at the ring
    const gr = g.createRadialGradient(w / 2, h / 2, w * 0.43, w / 2, h / 2, w * 0.5);
    gr.addColorStop(0, '#000');
    gr.addColorStop(0.45, '#fff');
    gr.addColorStop(1, '#000');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }, aniso, false);

  const blob = canvasTex(256, 128, (g, w, h) => {
    g.save();
    g.scale(1, h / w);
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.55, '#bbb');
    gr.addColorStop(1, '#000');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
    g.restore();
  }, aniso, false);

  const beam = canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.6, '#555');
    gr.addColorStop(1, '#000');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }, aniso, false);

  const glass = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2b3f6e');
    gr.addColorStop(0.55, '#0c1531');
    gr.addColorStop(1, '#070c1c');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.18;
    g.fillStyle = '#cfe0ff';
    g.beginPath();
    g.moveTo(w * 0.12, 0);
    g.lineTo(w * 0.3, 0);
    g.lineTo(w * 0.12, h);
    g.lineTo(-w * 0.06, h);
    g.fill();
    g.globalAlpha = 0.1;
    g.beginPath();
    g.moveTo(w * 0.36, 0);
    g.lineTo(w * 0.42, 0);
    g.lineTo(w * 0.24, h);
    g.lineTo(w * 0.18, h);
    g.fill();
    g.globalAlpha = 1;
  }, aniso);

  return { glass, cabFront, crown, cabSide, cargoSide, back, plate, sticker, flap, bumper, floorAlpha, disc, ringGlow, blob, beam };
}

/* ------------------------------------------------------------------ */
/* The lorry, built from primitives                                    */
/* ------------------------------------------------------------------ */
function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function rbox(w, h, d, r) {
  const s = roundedRectShape(w - 2 * r, h - 2 * r, r * 0.6);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d - 2 * r,
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 4,
    curveSegments: 6,
  });
  g.translate(0, 0, -(d - 2 * r) / 2);
  return g;
}

function buildLorry(T) {
  const L = new THREE.Group();
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    paint: phys({ color: 0x1e46a8, metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    orange: phys({ color: 0xf5a01a, metalness: 0.25, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }),
    red: phys({ color: 0x9e1418, metalness: 0.2, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    yellow: phys({ color: 0xf2bf1f, metalness: 0.2, roughness: 0.4, clearcoat: 0.8 }),
    dark: std({ color: 0x15181f, metalness: 0.55, roughness: 0.5 }),
    chassis: std({ color: 0x1c1f27, metalness: 0.4, roughness: 0.6 }),
    chrome: std({ color: 0xeef1f6, metalness: 1, roughness: 0.12 }),
    steel: std({ color: 0xbfc6d2, metalness: 0.9, roughness: 0.28 }),
    rubber: std({ color: 0x0d0d10, metalness: 0, roughness: 0.82 }),
    glass: phys({ color: 0x0b1530, metalness: 0.2, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.6 }),
    wood: std({ color: 0x4a2414, metalness: 0.1, roughness: 0.75 }),
    rope: std({ color: 0xe3cd8a, roughness: 0.7 }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1c9, emissiveIntensity: 2.2, roughness: 0.2 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xffa21a, emissive: 0xff9a10, emissiveIntensity: 1.6 }),
    tail: new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1010, emissiveIntensity: 1.8 }),
  };
  const decal = (map, o = {}) =>
    phys({ map, roughness: 0.38, metalness: 0.08, clearcoat: 0.8, clearcoatRoughness: 0.12, ...o });

  const add = (geo, mat, x, y, z, parent = L) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry = 0) => {
    const m = add(new THREE.PlaneGeometry(w, h), mat, x, y, z);
    m.rotation.y = ry;
    m.castShadow = false;
    return m;
  };
  const between = (a, b, r, mat) => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const m = add(new THREE.CylinderGeometry(r, r, len, 10), mat, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  };

  /* chassis */
  add(new THREE.BoxGeometry(7.0, 0.22, 0.14), M.chassis, -0.15, 0.86, 0.5);
  add(new THREE.BoxGeometry(7.0, 0.22, 0.14), M.chassis, -0.15, 0.86, -0.5);
  [-3.4, -2.15, -0.9, 0.5, 1.8, 3.0].forEach((x) => add(new THREE.BoxGeometry(0.12, 0.14, 1.0), M.chassis, x, 0.86, 0));

  /* wheels */
  const tireProfile = [
    [0.3, -0.15], [0.44, -0.165], [0.5, -0.15], [0.525, -0.11], [0.53, -0.04],
    [0.53, 0.04], [0.525, 0.11], [0.5, 0.15], [0.44, 0.165], [0.3, 0.15],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tireGeo = new THREE.LatheGeometry(tireProfile, 48).rotateX(Math.PI / 2);
  const treadGeo = new THREE.BoxGeometry(0.05, 0.035, 0.3);
  const rimGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.24, 36).rotateX(Math.PI / 2);
  const dishGeo = new THREE.CylinderGeometry(0.27, 0.29, 0.03, 36).rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.1, 0.13, 0.1, 24).rotateX(Math.PI / 2);
  const nutGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6).rotateX(Math.PI / 2);
  const axleGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.0, 12).rotateX(Math.PI / 2);
  const wheelX = [2.55, -1.55, -2.75];
  wheelX.forEach((x) => {
    add(axleGeo, M.chassis, x, 0.53, 0);
    [-1, 1].forEach((s) => {
      const w = new THREE.Group();
      w.position.set(x, 0.53, s * 1.0);
      L.add(w);
      add(tireGeo, M.rubber, 0, 0, 0, w);
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const t = add(treadGeo, M.rubber, Math.cos(a) * 0.525, Math.sin(a) * 0.525, 0, w);
        t.rotation.z = a;
      }
      add(rimGeo, M.steel, 0, 0, 0, w);
      add(dishGeo, M.chrome, 0, 0, s * 0.12, w);
      add(hubGeo, M.orange, 0, 0, s * 0.15, w);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(nutGeo, M.chrome, Math.cos(a) * 0.19, Math.sin(a) * 0.19, s * 0.145, w);
      }
    });
  });
  // front mudguards
  const guardGeo = new THREE.CylinderGeometry(0.63, 0.63, 0.42, 28, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  const guardMat = std({ color: 0x15181f, metalness: 0.3, roughness: 0.55, side: THREE.DoubleSide });
  [-1, 1].forEach((s) => add(guardGeo, guardMat, 2.55, 0.53, s * 1.0));

  /* cab */
  add(rbox(1.7, 1.85, 2.26, 0.1), M.paint, 2.6, 2.075, 0);
  plane(2.06, 0.74, decal(T.cabFront), 3.452, 1.58, 0, Math.PI / 2);
  // windscreen
  plane(2.1, 0.9, M.dark, 3.451, 2.45, 0, Math.PI / 2);
  plane(2.0, 0.8, phys({ map: T.glass, metalness: 0.2, roughness: 0.05, clearcoat: 1 }), 3.455, 2.45, 0, Math.PI / 2);
  add(new THREE.BoxGeometry(0.03, 0.8, 0.05), M.dark, 3.46, 2.45, 0);
  [-1, 1].forEach((s) => {
    const wpr = add(new THREE.BoxGeometry(0.02, 0.02, 0.56), M.dark, 3.47, 2.14, s * 0.48);
    wpr.rotation.x = s * 0.45;
  });
  plane(0.15, 0.15, phys({ map: T.sticker, transparent: true, roughness: 0.4 }), 3.458, 2.22, -0.72, Math.PI / 2);
  // headlights + indicators
  [-1, 1].forEach((s) => {
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 28).rotateZ(Math.PI / 2), M.chrome, 3.47, 1.4, s * 0.81);
    plane(0.24, 0.24, M.headlight, 3.516, 1.4, s * 0.81, Math.PI / 2).geometry = new THREE.CircleGeometry(0.12, 24);
    add(new THREE.BoxGeometry(0.05, 0.09, 0.14), M.amber, 3.47, 1.68, s * 0.98);
  });
  // sides of the cab
  [-1, 1].forEach((s) => {
    const z = s * 1.132;
    const ry = s > 0 ? 0 : Math.PI;
    plane(1.5, 1.68, decal(T.cabSide), 2.6, 2.07, z, ry);
    plane(1.0, 0.68, M.dark, 2.86, 2.5, s * 1.1335, ry);
    plane(0.92, 0.6, phys({ map: T.glass, metalness: 0.2, roughness: 0.05, clearcoat: 1 }), 2.86, 2.5, s * 1.136, ry);
    add(new THREE.BoxGeometry(0.015, 1.72, 0.012), M.dark, 2.28, 2.06, s * 1.138);
    add(new THREE.BoxGeometry(0.015, 1.72, 0.012), M.dark, 3.38, 2.06, s * 1.138);
    add(new THREE.BoxGeometry(0.16, 0.035, 0.035), M.chrome, 2.45, 2.1, s * 1.145);
    add(new THREE.BoxGeometry(0.32, 0.06, 0.32), M.dark, 1.9, 1.0, s * 1.02);
    // mirrors
    between([3.3, 2.78, s * 1.12], [3.66, 2.72, s * 1.44], 0.018, M.chrome);
    between([3.3, 2.22, s * 1.12], [3.66, 2.26, s * 1.44], 0.018, M.chrome);
    add(new THREE.BoxGeometry(0.07, 0.56, 0.22), M.dark, 3.68, 2.48, s * 1.47);
  });
  // crown over the cab (painted)
  add(rbox(2.15, 0.42, 2.32, 0.05), M.orange, 2.68, 3.2, 0);
  plane(2.2, 0.35, decal(T.crown), 3.757, 3.2, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    add(new THREE.SphereGeometry(0.045, 12, 8), M.amber, 3.62, 3.44, -0.9 + i * 0.36);
  }
  // twin air horns
  [-1, 1].forEach((s) => {
    const h = add(new THREE.ConeGeometry(0.07, 0.42, 16, 1, true).rotateZ(-Math.PI / 2), M.chrome, 3.2, 3.5, s * 0.35);
    h.castShadow = true;
  });
  // bumper, plate, tassels
  add(new THREE.BoxGeometry(0.26, 0.3, 2.42), M.dark, 3.58, 0.88, 0);
  plane(2.38, 0.26, decal(T.bumper), 3.712, 0.88, 0, Math.PI / 2);
  plane(0.62, 0.145, decal(T.plate), 3.717, 0.88, 0, Math.PI / 2);
  add(new THREE.BoxGeometry(0.1, 0.2, 2.1), M.dark, 3.42, 1.1, 0);
  const tasselCols = [0x111111, 0xd7262e, 0x111111, 0xf7d117];
  for (let i = 0; i < 12; i++) {
    const t = add(new THREE.BoxGeometry(0.01, 0.24, 0.035), std({ color: tasselCols[i % 4], roughness: 0.8 }), 3.7, 0.62, -1.05 + i * 0.19);
    t.rotation.x = Math.sin(i * 2.1) * 0.12;
  }

  /* cargo body */
  add(new THREE.BoxGeometry(5.42, 0.12, 2.34), M.wood, -1.05, 1.16, 0);
  [-1, 1].forEach((s) => {
    add(new THREE.BoxGeometry(5.42, 1.0, 0.06), M.red, -1.05, 1.72, s * 1.13);
    plane(5.36, 0.96, decal(T.cargoSide), -1.05, 1.72, s * 1.162, s > 0 ? 0 : Math.PI);
    add(new THREE.BoxGeometry(5.46, 0.07, 0.11), M.yellow, -1.05, 2.24, s * 1.14);
    add(new THREE.BoxGeometry(5.46, 0.09, 0.11), M.dark, -1.05, 1.2, s * 1.14);
    for (let i = 0; i <= 7; i++) {
      add(new THREE.BoxGeometry(0.06, 1.04, 0.035), M.chrome, -3.73 + i * (5.36 / 7), 1.72, s * 1.17);
    }
    // rope hooks
    for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.05, 0.08, 0.06), M.chrome, 1.3 - i * 0.9, 1.26, s * 1.19);
  });
  add(new THREE.BoxGeometry(0.08, 1.85, 2.32), M.paint, 1.62, 2.1, 0);
  add(new THREE.BoxGeometry(0.08, 1.0, 2.3), M.red, -3.74, 1.72, 0);
  plane(2.26, 0.96, decal(T.back), -3.79, 1.72, 0, -Math.PI / 2);
  add(new THREE.BoxGeometry(0.1, 0.07, 2.34), M.yellow, -3.75, 2.24, 0);
  // tail lights + rear guard
  [-1, 1].forEach((s) => {
    add(new THREE.BoxGeometry(0.05, 0.14, 0.32), M.tail, -3.8, 1.08, s * 0.88);
    add(new THREE.BoxGeometry(0.05, 0.1, 0.14), M.amber, -3.8, 1.08, s * 0.5);
  });
  add(new THREE.BoxGeometry(0.12, 0.16, 2.2), M.dark, -3.72, 0.72, 0);
  plane(2.18, 0.14, decal(T.bumper), -3.785, 0.72, 0, -Math.PI / 2);
  [-1, 1].forEach((s) => {
    const fm = std({ map: T.flap, roughness: 0.8, side: THREE.DoubleSide });
    plane(0.46, 0.5, fm, -3.38, 0.4, s * 1.0, -Math.PI / 2);
    plane(0.4, 0.42, fm, 1.93, 0.42, s * 1.0, -Math.PI / 2);
  });

  /* tarpaulin */
  const tarpShape = new THREE.Shape();
  tarpShape.moveTo(-1.19, 0);
  tarpShape.lineTo(-1.19, 0.38);
  tarpShape.quadraticCurveTo(-1.19, 0.86, -0.62, 0.88);
  tarpShape.lineTo(0.62, 0.88);
  tarpShape.quadraticCurveTo(1.19, 0.86, 1.19, 0.38);
  tarpShape.lineTo(1.19, 0);
  tarpShape.lineTo(-1.19, 0);
  const tarpGeo = new THREE.ExtrudeGeometry(tarpShape, {
    depth: 5.36,
    steps: 60,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 14,
  }).rotateY(-Math.PI / 2);
  {
    const pos = tarpGeo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const fold = 0.5 + 0.5 * Math.sin(x * 8.5 + Math.sin(x * 2.1) * 2.2 + z * 0.6);
      const sag = Math.sin(x * 3.1 + 1.0) * 0.02 * Math.min(1, y / 0.5);
      pos.setY(i, y - Math.abs(sag));
      const c = 0.74 + 0.26 * fold;
      const shade = 0.82 + 0.18 * Math.min(1, y / 0.88);
      cols[i * 3] = c * shade;
      cols[i * 3 + 1] = c * shade;
      cols[i * 3 + 2] = c * shade;
    }
    tarpGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    tarpGeo.computeVertexNormals();
  }
  add(tarpGeo, std({ color: 0x2a7d63, roughness: 0.7, metalness: 0.05, vertexColors: true }), 1.6, 2.13, 0);
  // ropes over the tarp
  for (let i = 0; i < 6; i++) {
    const x = 1.3 - i * 0.9;
    const pts = [];
    for (let k = 0; k <= 32; k++) {
      const a = Math.PI - (k / 32) * Math.PI;
      const c = Math.cos(a);
      const s = Math.sin(a);
      pts.push(
        new THREE.Vector3(x, 2.13 + 0.93 * Math.pow(Math.abs(s), 0.5), 1.235 * Math.sign(c) * Math.pow(Math.abs(c), 0.5)),
      );
    }
    pts.unshift(new THREE.Vector3(x, 1.28, -1.21));
    pts.push(new THREE.Vector3(x, 1.28, 1.21));
    const curve = new THREE.CatmullRomCurve3(pts);
    add(new THREE.TubeGeometry(curve, 80, 0.016, 6, false), M.rope, 0, 0, 0);
  }
  // long rope along each side
  [-1, 1].forEach((s) => {
    add(new THREE.CylinderGeometry(0.014, 0.014, 5.3, 6).rotateZ(Math.PI / 2), M.rope, -1.05, 2.36, s * 1.2);
  });

  /* fuel tank (left) + battery box (right) */
  add(new THREE.CylinderGeometry(0.3, 0.3, 1.05, 36).rotateZ(Math.PI / 2), M.steel, 0.95, 0.74, -0.93);
  [0.6, 1.3].forEach((x) =>
    add(new THREE.CylinderGeometry(0.312, 0.312, 0.05, 36).rotateZ(Math.PI / 2), M.dark, x, 0.74, -0.93),
  );
  add(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 16), M.chrome, 1.2, 1.06, -0.93);
  add(new THREE.BoxGeometry(0.75, 0.42, 0.36), M.dark, 0.9, 0.78, 0.93);
  add(new THREE.BoxGeometry(0.75, 0.05, 0.38), M.orange, 0.9, 1.0, 0.93);
  // air tanks under the body
  [-1, 1].forEach((s) => add(new THREE.CylinderGeometry(0.13, 0.13, 0.9, 16).rotateZ(Math.PI / 2), M.dark, -0.4, 0.74, s * 0.75));

  L.traverse((o) => {
    if (o.isMesh) o.receiveShadow = false;
  });
  return L;
}
