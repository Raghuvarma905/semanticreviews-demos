// Vahan — "Profit towers" concept. Scroll-driven three.js data sculpture.
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const inr = (n, dec = 0) =>
  (n < 0 ? '−' : '') +
  '₹' +
  Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Data (per-lorry values are samples; they add up to the real total ₹5,44,368) ----------
const FINAL = [62300, 38900, 47650, 51200, 88400, -6200, 23763, 55100, 32400, 79800, 71055];
const HERO = FINAL.map((v) => Math.round((v * 0.68) / 50) * 50);
HERO[6] = 17623; // Lorry 07 before the trip: 17,623 + 14,500 − 7,500 − 860 = 23,763
HERO[5] = 6500; // Lorry 06 before costs: 6,500 − 7,500 − 3,200 − 2,000 = −6,200
const NAMES = FINAL.map((_, i) => 'Lorry ' + String(i + 1).padStart(2, '0'));
const MAXV = 88400;
const HMAX = 7;
let S = HMAX / MAXV;
const GROW = 0.014;

const EVENTS = [
  { i: 6, amt: 14500, kind: 'coin', tag: '+₹14,500 Rent', p0: 0.205, p1: 0.272, big: true },
  { i: 6, amt: -7500, kind: 'chip', tag: '⛽ Diesel −₹7,500', p0: 0.3, p1: 0.352, big: true },
  { i: 6, amt: -860, kind: 'chip', tag: '🛣️ Toll −₹860', p0: 0.384, p1: 0.428, big: true },
];
// The rest of the month: rent coins rain on the other lorries.
let k = 0;
for (const i of [0, 4, 9, 2, 7, 10, 3, 1, 8]) {
  const p0 = 0.545 + k * 0.009;
  EVENTS.push({
    i,
    amt: FINAL[i] - HERO[i],
    kind: 'coin',
    tag: i === 4 || i === 9 ? '+' + inr(FINAL[i] - HERO[i]) + ' Rent' : null,
    p0,
    p1: p0 + 0.045,
  });
  k++;
}
EVENTS.push(
  { i: 5, amt: -7500, kind: 'chip', tag: '⛽ Diesel −₹7,500', p0: 0.56, p1: 0.592 },
  { i: 5, amt: -3200, kind: 'chip', tag: '🔧 Repair −₹3,200', p0: 0.598, p1: 0.628 },
  { i: 5, amt: -2000, kind: 'chip', tag: '👤 Driver advance −₹2,000', p0: 0.634, p1: 0.664 },
);

function valueAt(i, p) {
  let v = HERO[i];
  for (const e of EVENTS) if (e.i === i) v += e.amt * smooth(range(p, e.p1, e.p1 + GROW));
  return v;
}

// ---------- Story steps: plain captions for every animated moment ----------
const STEPS = [
  { a: 0.1, b: 0.2, step: 'Step 1 · One lorry', title: 'Let’s follow Lorry 07 on one trip.', text: 'Its tower shows how much money Lorry 07 has made <b>this month</b> so far: ₹17,623.' },
  { a: 0.2, b: 0.296, step: 'Step 2 · Rent comes in', title: 'Rent received: +₹14,500', text: 'The trip rent drops in as a gold coin. <b>Money in makes the tower taller.</b>' },
  { a: 0.296, b: 0.38, step: 'Step 3 · A cost', title: 'Diesel: −₹7,500', text: 'A red chip cuts the tower down. Vahan puts the diesel cost <b>on this lorry</b>, not on the whole fleet.' },
  { a: 0.38, b: 0.442, step: 'Step 4 · Another cost', title: 'Toll: −₹860', text: 'Small costs count too. Every rupee is cut from the right lorry.' },
  { a: 0.442, b: 0.535, step: 'Step 5 · The result', title: 'Trip profit: ₹6,140', text: '₹14,500 − ₹7,500 − ₹860 = <b>₹6,140</b>. You see what the trip really earned — not a guess.' },
  { a: 0.535, b: 0.635, step: 'Step 6 · The whole month', title: 'Now all 11 lorries, together.', text: 'Rent lifts each tower. Diesel, repairs and advances cut it. <b>Tall and green = earning well.</b>' },
  { a: 0.635, b: 0.745, step: 'Step 7 · The warning', title: 'Lorry 06 is in loss: −₹6,200', text: 'Diesel, a repair and a driver advance took more than it earned. <b>You see it before the month ends</b> — while you can still act.' },
  { a: 0.745, b: 0.86, step: 'Step 8 · The real app', title: 'The same numbers, in the real app.', text: 'Vahan’s Home screen shows the month for all lorries: <b>balance ₹5,44,368</b>, rent and expenses.' },
  { a: 0.86, b: 1.01, step: 'Step 9 · Share it', title: 'Send the report in one tap.', text: 'Open Reports for any lorry, then share to <b>WhatsApp</b> or download for <b>Excel</b> — for partners or your accountant.' },
];

// ---------- DOM ----------
const stage = $('#stage');
const story = $('#story');
const canvas = $('#gl');
const labelsEl = $('#labels');
const tagsEl = $('#tags');
const hero = $('#hero');
const ledger = $('#ledger');
const totals = $('#totals');
const phoneScene = $('#phoneScene');
const phone = $('#phone');
const wa = $('#wa');
const caption = $('#caption');
const dim = $('#dim');
const vHome = $('#vHome');
const vReports = $('#vReports');
const progressBar = $('#progressBar');
const bal07 = $('#bal07');
const ledgerRows = [...ledger.querySelectorAll('li')];
const ledgerMath = $('#ledgerMath');
const railBtns = [...document.querySelectorAll('.rail button')];

function storyProgress() {
  const r = story.getBoundingClientRect();
  const total = r.height - innerHeight;
  return clamp(-r.top / total, 0, 1.06);
}
railBtns.forEach((b) =>
  b.addEventListener('click', () => {
    const p = parseFloat(b.dataset.p);
    if (p > 1) return document.getElementById('cta').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    const top = story.offsetTop + p * (story.offsetHeight - innerHeight);
    scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }),
);

// Captions with a short cross-fade
let capIdx = -2;
let capTimer = 0;
function setCaption(idx) {
  if (idx === capIdx) return;
  capIdx = idx;
  clearTimeout(capTimer);
  if (idx < 0) {
    caption.classList.remove('show');
    return;
  }
  const s = STEPS[idx];
  const apply = () => {
    $('#capStep').textContent = s.step;
    $('#capTitle').textContent = s.title;
    $('#capText').innerHTML = s.text;
    caption.classList.remove('swap');
    caption.classList.add('show');
  };
  if (caption.classList.contains('show') && !reduced) {
    caption.classList.add('swap');
    capTimer = setTimeout(apply, 200);
  } else apply();
}

let videoState = '';
function setVideos(mode) {
  if (mode === videoState) return;
  videoState = mode;
  const play = (v) => {
    if (v.preload !== 'auto') v.preload = 'auto';
    const pr = v.play();
    if (pr && pr.catch) pr.catch(() => {});
  };
  if (mode === 'off') {
    vHome.pause();
    vReports.pause();
  } else if (mode === 'home') {
    play(vHome);
    vReports.pause();
  } else {
    play(vReports);
    vHome.pause();
  }
}

let lastLedger = -1;
function updateOverlays(p, t) {
  hero.style.opacity = String(1 - range(p, 0.035, 0.085));
  hero.style.visibility = p > 0.09 ? 'hidden' : 'visible';
  hero.style.translate = `0 ${(-range(p, 0, 0.09) * 36).toFixed(1)}px`;

  let idx = -1;
  for (let i = 0; i < STEPS.length; i++) if (p >= STEPS[i].a && p < STEPS[i].b) idx = i;
  if (p > 1.0) idx = -1;
  setCaption(idx);

  ledger.classList.toggle('show', p > 0.15 && p < 0.535);
  const lstep = p >= 0.47 ? 3 : p >= 0.428 ? 2 : p >= 0.352 ? 1 : p >= 0.272 ? 0 : -1;
  if (lstep !== lastLedger) {
    lastLedger = lstep;
    ledgerRows.forEach((li, i) => li.classList.toggle('on', i <= lstep));
    ledgerMath.classList.toggle('on', lstep >= 3);
  }
  const b = inr(Math.round(valueAt(6, p)));
  if (bal07.textContent !== b) bal07.textContent = b;

  totals.classList.toggle('show', p > 0.655 && p < 0.75);

  const ph = p > 0.75 && p < 1.03;
  phoneScene.classList.toggle('show', ph);
  phone.classList.toggle('reports', p > 0.86);
  $('#tabHome').classList.toggle('on', p <= 0.86);
  $('#tabReports').classList.toggle('on', p > 0.86);
  wa.classList.toggle('on', p > 0.875);
  setVideos(ph ? (p > 0.86 ? 'reports' : 'home') : 'off');
  if (ph) {
    const s = range(p, 0.75, 1);
    const bob = reduced ? 0 : Math.sin(t * 1.2) * 6;
    phone.style.setProperty('--ry', `${lerp(-20, -6, s)}deg`);
    phone.style.setProperty('--rx', `${lerp(6, 2, s)}deg`);
    phone.style.setProperty('--py', `${bob}px`);
  }
  dim.style.opacity = String(range(p, 0.74, 0.8) * 0.9);

  progressBar.style.transform = `scaleX(${clamp(p)})`;
  const ch = p < 0.1 ? 0 : p < 0.535 ? 1 : p < 0.745 ? 2 : p < 1.0 ? 3 : 4;
  railBtns.forEach((b2, i) => b2.classList.toggle('on', i === ch));
}

// ---------- WebGL ----------
let THREE;
let renderer;
try {
  THREE = await import('../lib/three.module.min.js');
  const test = document.createElement('canvas');
  const ok = !!(test.getContext('webgl2') || test.getContext('webgl'));
  if (!ok) throw new Error('no webgl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
} catch (err) {
  renderer = null;
}

if (!renderer) startFallback();
else startScene();

function startFallback() {
  document.documentElement.classList.add('no-webgl');
  canvas.style.display = 'none';
  const fb = $('#fallback');
  fb.hidden = false;
  FINAL.forEach((v, i) => {
    const d = document.createElement('div');
    d.className = 'fb' + (v < 0 ? ' l' : '');
    d.style.height = Math.max(3, (Math.abs(v) / MAXV) * 100) + '%';
    d.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span>`;
    fb.appendChild(d);
  });
  let sp = -1;
  const loop = () => {
    const p = storyProgress();
    if (Math.abs(p - sp) > 0.0005) {
      sp = p;
      updateOverlays(p, 0);
    }
    requestAnimationFrame(loop);
  };
  loop();
}

function startScene() {
  const scene = new THREE.Scene();
  const BG = new THREE.Color('#050d24');
  scene.background = BG;
  scene.fog = new THREE.FogExp2(0x050d24, 0.028);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  // Lights (for coins/chips)
  scene.add(new THREE.AmbientLight(0x8fa8ff, 0.9));
  const key = new THREE.DirectionalLight(0xffe2b0, 2.4);
  key.position.set(6, 12, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f9bff, 1.6);
  rim.position.set(-8, 6, -6);
  scene.add(rim);

  // Textures
  function radialTex(stops, size = 128) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const glowTex = radialTex([
    [0, 'rgba(255,255,255,1)'],
    [0.18, 'rgba(255,255,255,0.55)'],
    [0.45, 'rgba(255,255,255,0.12)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const softTex = radialTex([
    [0, 'rgba(255,255,255,0.9)'],
    [0.5, 'rgba(255,255,255,0.25)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const coinTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(100, 90, 10, 128, 128, 128);
    gr.addColorStop(0, '#fff1c4');
    gr.addColorStop(0.5, '#f8b73a');
    gr.addColorStop(1, '#b86f05');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,60,0,.55)';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(128, 128, 104, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(110,55,0,.8)';
    g.font = 'bold 150px Inter, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('₹', 128, 136);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // Column shader (also used for the mirrored reflection)
  const colVert = `
    varying vec3 vN; varying vec3 vW; varying float vY;
    void main(){
      vec4 w = modelMatrix * vec4(position, 1.0);
      vW = w.xyz; vY = position.y;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const colFrag = `
    uniform vec3 uA; uniform vec3 uB; uniform float uTime; uniform float uMirror;
    uniform float uAlpha; uniform float uFres; uniform float uHi; uniform float uBand; uniform float uDim;
    varying vec3 vN; varying vec3 vW; varying float vY;
    void main(){
      vec3 V = normalize(cameraPosition - vW);
      float fr = pow(1.0 - abs(dot(normalize(vN), V)), 2.0);
      float t = clamp(vY, 0.0, 1.0);
      vec3 col = mix(uA, uB, pow(t, 1.4));
      float band = smoothstep(0.86, 1.0, fract(vW.y * 1.6 - uTime * 0.35)) * uBand;
      col += band * uB * 0.6;
      col += fr * uB * uFres;
      float a = uAlpha * (0.45 + 0.55 * t) + fr * 0.35 * uFres + band * 0.25;
      col *= (1.0 + uHi * 0.55) * (1.0 - uDim * 0.6);
      a *= 1.0 - uDim * 0.55;
      if (uMirror > 0.5) { a *= 0.32 * exp(vW.y * 0.55); }
      gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  function colMat(a, b, alpha, fres, band, mirror, additive) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uA: { value: new THREE.Color(a) },
        uB: { value: new THREE.Color(b) },
        uTime: { value: 0 },
        uMirror: { value: mirror ? 1 : 0 },
        uAlpha: { value: alpha },
        uFres: { value: fres },
        uHi: { value: 0 },
        uBand: { value: band },
        uDim: { value: 0 },
      },
      vertexShader: colVert,
      fragmentShader: colFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
  }

  const W = 0.92;
  const coreGeo = new THREE.BoxGeometry(W * 0.62, 1, W * 0.62).translate(0, 0.5, 0);
  const shellGeo = new THREE.BoxGeometry(W, 1, W).translate(0, 0.5, 0);
  const edgeGeo = new THREE.EdgesGeometry(shellGeo);
  const capGeo = new THREE.PlaneGeometry(W, W).rotateX(-Math.PI / 2);
  const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  const C_BLUE_A = new THREE.Color('#0d2c86');
  const C_BLUE_B = new THREE.Color('#7fb2ff');
  const C_RED_A = new THREE.Color('#5a0612');
  const C_RED_B = new THREE.Color('#ff5a6c');
  const C_GREEN = new THREE.Color('#3cf0a0');
  const C_RED = new THREE.Color('#ff3b52');
  const C_GOLD = new THREE.Color('#ffb53d');

  const world = new THREE.Group();
  scene.add(world);
  const cols = [];
  for (let i = 0; i < 11; i++) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(coreGeo, colMat(C_BLUE_A, C_BLUE_B, 0.85, 0.6, 1, false, false));
    const shell = new THREE.Mesh(shellGeo, colMat(C_BLUE_A, C_BLUE_B, 0.07, 1.3, 0.4, false, true));
    const edges = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({ color: 0x9cc2ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    const cap = new THREE.Mesh(
      capGeo,
      new THREE.MeshBasicMaterial({ color: C_GREEN.clone(), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: C_GREEN.clone(), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    glow.scale.set(2.4, 2.4, 1);
    const pool = new THREE.Mesh(
      poolGeo,
      new THREE.MeshBasicMaterial({ map: softTex, color: 0x3b6dff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    pool.scale.set(3, 3, 3);
    pool.position.y = 0.02;
    const mCore = new THREE.Mesh(coreGeo, colMat(C_BLUE_A, C_BLUE_B, 0.85, 0.6, 0, true, false));
    const mShell = new THREE.Mesh(shellGeo, colMat(C_BLUE_A, C_BLUE_B, 0.07, 1.3, 0, true, true));
    mCore.renderOrder = mShell.renderOrder = 0;
    core.renderOrder = 3;
    shell.renderOrder = 4;
    edges.renderOrder = 4;
    cap.renderOrder = 5;
    glow.renderOrder = 6;
    pool.renderOrder = 2;
    g.add(mCore, mShell, pool, core, shell, edges, cap, glow);
    world.add(g);
    cols.push({ g, core, shell, edges, cap, glow, pool, mCore, mShell, h: 0, loss: 0 });
  }

  // Focus ring under Lorry 07
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 0.98, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: C_GOLD, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  ring.position.y = 0.03;
  ring.renderOrder = 2;
  cols[6].g.add(ring);
  const ring6 = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 0.98, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: C_RED, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  ring6.position.y = 0.03;
  ring6.renderOrder = 2;
  cols[5].g.add(ring6);

  // Floor: dark, slightly see-through (the mirrored towers show through as a reflection) with a fading grid
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uC: { value: new THREE.Vector3() } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        uniform vec3 uC; varying vec3 vW;
        float gridLine(vec2 p, float s){ vec2 g = abs(fract(p/s - 0.5) - 0.5) / fwidth(p/s); return 1.0 - min(min(g.x, g.y), 1.0); }
        void main(){
          float d = length(vW.xz - uC.xz);
          float fade = exp(-d * 0.09);
          float gl = gridLine(vW.xz, 1.0) * 0.16 + gridLine(vW.xz, 5.0) * 0.18;
          vec3 base = vec3(0.002, 0.005, 0.018);
          vec3 col = base + vec3(0.06, 0.11, 0.32) * gl * fade;
          col += vec3(0.012, 0.025, 0.08) * exp(-d * 0.16);
          float a = mix(0.97, 0.72, exp(-d * 0.12));
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: true,
    }),
  );
  floor.renderOrder = 1;
  scene.add(floor);

  // Horizon glow & dust
  const horizon = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: softTex, color: 0x2350c8, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  horizon.scale.set(60, 22, 1);
  horizon.renderOrder = 0;
  scene.add(horizon);

  const DUST = 420;
  const dustGeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(DUST * 3);
  const dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 34;
    dpos[i * 3 + 1] = Math.random() * 12;
    dpos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    dseed[i] = Math.random();
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ size: 0.07, map: glowTex, color: 0x9fc0ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }),
  );
  dust.renderOrder = 7;
  scene.add(dust);

  // Coins & chips & slices
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.09, 48).rotateX(Math.PI / 2);
  const coinSide = new THREE.MeshStandardMaterial({ color: 0xd88a0c, metalness: 0.6, roughness: 0.3, emissive: 0x8a5200, emissiveIntensity: 0.9 });
  const coinFace = new THREE.MeshStandardMaterial({ map: coinTex, metalness: 0.35, roughness: 0.35, emissive: 0xffb53d, emissiveIntensity: 0.5 });
  const chipGeo = new THREE.BoxGeometry(1.25, 0.07, 1.25);
  const chipMat = new THREE.MeshStandardMaterial({ color: 0xff3b52, emissive: 0xff1f3a, emissiveIntensity: 0.9, metalness: 0.1, roughness: 0.4, transparent: true });

  const tagEls = [];
  function mkTag(cls, text) {
    const d = document.createElement('div');
    d.className = 'tag ' + cls;
    d.textContent = text;
    d.style.opacity = '0';
    tagsEl.appendChild(d);
    tagEls.push(d);
    return d;
  }

  for (const e of EVENTS) {
    if (e.kind === 'coin') {
      const m = new THREE.Mesh(coinGeo, [coinSide, coinFace, coinFace]);
      m.scale.setScalar(e.big ? 1.15 : 0.8);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C_GOLD, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      gl.scale.set(2.2, 2.2, 1);
      gl.renderOrder = 8;
      e.mesh = m;
      e.glow = gl;
      m.visible = false;
      scene.add(m, gl);
    } else {
      const m = new THREE.Mesh(chipGeo, chipMat.clone());
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C_RED, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      gl.scale.set(2.4, 1.4, 1);
      gl.renderOrder = 8;
      const slab = new THREE.Mesh(shellGeo, colMat('#3a0a20', '#ff8090', 0.55, 1.2, 0, false, false));
      slab.renderOrder = 6;
      e.mesh = m;
      e.glow = gl;
      e.slab = slab;
      m.visible = slab.visible = false;
      scene.add(m, gl, slab);
    }
    e.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: e.kind === 'coin' ? C_GOLD : C_RED, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    e.flash.renderOrder = 8;
    scene.add(e.flash);
    if (e.tag) e.tagEl = mkTag((e.kind === 'coin' ? 'coin' : 'chip') + (e.big ? '' : ' small'), e.tag);
  }
  const profitTag = mkTag('profit', 'Trip profit ₹6,140');

  // Labels
  const lblEls = NAMES.map((n) => {
    const d = document.createElement('div');
    d.className = 'lbl';
    d.innerHTML = `<span class="n">${n}</span><span class="v"></span>`;
    labelsEl.appendChild(d);
    return { el: d, v: d.querySelector('.v'), txt: '', cls: '' };
  });

  // ---------- Layout ----------
  let portrait = false;
  const center = new THREE.Vector3();
  let fitD = 20;
  function doLayout() {
    const aspect = innerWidth / innerHeight;
    portrait = aspect < 0.85;
    S = (portrait ? 5.2 : HMAX) / MAXV;
    const P = [];
    if (!portrait) {
      for (let i = 0; i < 11; i++) P.push([(i - 5) * 1.8, 0.085 * (i - 5) ** 2]);
    } else {
      const rows = [[0, 1, 2, 3], [4, 5, 6], [7, 8, 9, 10]];
      rows.forEach((r, ri) => r.forEach((i, ci) => P.push([(ci - (r.length - 1) / 2) * 1.85, (ri - 1) * 3.6])));
    }
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    P.forEach(([x, z], i) => {
      cols[i].g.position.set(x, 0, z);
      minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z);
    });
    center.set((minx + maxx) / 2, 0, (minz + maxz) / 2);
    floor.material.uniforms.uC.value.copy(center);
    horizon.position.set(center.x, 3, center.z - 22);
    camera.fov = portrait ? 50 : 36;
    camera.aspect = aspect;
    const halfV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const width = maxx - minx + 2.6;
    const usable = portrait ? 1 : 0.72;
    fitD = Math.max(width / 2 / (halfV * aspect * usable), 5.2 / halfV) + (maxz - minz) * 0.5;
    buildKeys();
  }

  // Camera keyframes: orbit params around a target, plus a screen shift so the subject sits beside the text.
  let KEYS = [];
  function buildKeys() {
    const c = center.clone().setY(portrait ? 2.6 : 2.9);
    const f = cols[6].g.position.clone().setY(2.1);
    const P = portrait;
    const fd = P ? 12.5 : 10.5;
    KEYS = [
      { p: 0.0, t: c, d: fitD * (P ? 1.2 : 1.3), yaw: P ? 0.12 : 0.3, pitch: P ? 0.78 : 0.2, sx: P ? 0 : 0.22, sy: P ? -0.24 : 0.04 },
      { p: 0.09, t: c, d: fitD * (P ? 1.15 : 1.2), yaw: P ? 0.04 : 0.12, pitch: P ? 0.82 : 0.24, sx: P ? 0 : 0.16, sy: P ? -0.2 : 0 },
      { p: 0.19, t: f, d: fd, yaw: 0.22, pitch: P ? 0.55 : 0.32, sx: P ? 0 : -0.17, sy: P ? -0.2 : 0 },
      { p: 0.48, t: f, d: fd * 0.96, yaw: -0.08, pitch: P ? 0.5 : 0.28, sx: P ? 0 : -0.17, sy: P ? -0.2 : 0 },
      { p: 0.535, t: f, d: fd * 1.25, yaw: -0.12, pitch: P ? 0.6 : 0.34, sx: P ? 0 : -0.16, sy: P ? -0.2 : 0 },
      { p: 0.6, t: c, d: fitD * (P ? 1.1 : 1.14), yaw: P ? -0.04 : -0.1, pitch: P ? 0.85 : 0.42, sx: P ? 0 : -0.13, sy: P ? -0.17 : 0 },
      { p: 0.74, t: c, d: fitD * (P ? 1.08 : 1.1), yaw: P ? 0.06 : 0.14, pitch: P ? 0.82 : 0.38, sx: P ? 0 : -0.13, sy: P ? -0.17 : 0 },
      { p: 0.82, t: c, d: fitD * 1.15, yaw: 0.55, pitch: 0.2, sx: P ? 0 : -0.1, sy: P ? -0.18 : 0 },
      { p: 1.06, t: c, d: fitD * 1.15, yaw: 0.95, pitch: 0.24, sx: P ? 0 : -0.1, sy: P ? -0.18 : 0 },
    ];
  }

  const tmpT = new THREE.Vector3();
  const cam = { t: new THREE.Vector3(), d: 10, yaw: 0, pitch: 0, sx: 0, sy: 0 };
  function camAt(p) {
    let i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    const u = easeInOut(range(p, a.p, b.p));
    cam.t.copy(a.t).lerp(b.t, u);
    cam.d = lerp(a.d, b.d, u);
    cam.yaw = lerp(a.yaw, b.yaw, u);
    cam.pitch = lerp(a.pitch, b.pitch, u);
    cam.sx = lerp(a.sx, b.sx, u);
    cam.sy = lerp(a.sy, b.sy, u);
    return cam;
  }

  let vw = 0, vh = 0;
  function resize() {
    vw = stage.clientWidth;
    vh = stage.clientHeight;
    const pr = Math.min(devicePixelRatio || 1, vw < 700 ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(vw, vh, false);
    doLayout();
  }
  addEventListener('resize', resize);
  resize();

  // ---------- Frame ----------
  const clock = new THREE.Clock();
  let time = 0;
  let introStart = performance.now();
  let dp = storyProgress();
  const v3 = new THREE.Vector3();
  const lossColor = new THREE.Color();

  function project(pos, out) {
    v3.copy(pos).project(camera);
    out.x = (v3.x * 0.5 + 0.5) * vw;
    out.y = (-v3.y * 0.5 + 0.5) * vh;
    out.vis = v3.z < 1 && v3.z > -1;
    return out;
  }
  const scr = { x: 0, y: 0, vis: true };
  function placeEl(el, pos, op, dx = 0, dy = 0) {
    project(pos, scr);
    if (!scr.vis || op <= 0.01) {
      if (el.style.opacity !== '0') el.style.opacity = '0';
      return;
    }
    el.style.opacity = op.toFixed(3);
    el.style.transform = `translate(${(scr.x + dx).toFixed(1)}px, ${(scr.y + dy).toFixed(1)}px) translate(-50%, -100%)`;
  }

  function frame() {
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    if (!reduced) time += dt;
    const target = storyProgress();
    dp = reduced ? target : dp + (target - dp) * (1 - Math.exp(-Math.min(rawDt, 0.25) * 5.5));
    if (Math.abs(target - dp) < 0.00005) dp = target;
    const p = dp;
    const intro = reduced ? 1 : clamp((performance.now() - introStart) / 3200);

    // Camera
    camAt(p);
    const ie = easeInOut(intro);
    const yaw = cam.yaw + (1 - ie) * 0.95 + (reduced ? 0 : Math.sin(time * 0.12) * 0.035);
    const pitch = cam.pitch + (1 - ie) * 0.12;
    const d = cam.d * (1 + (1 - ie) * 0.45);
    tmpT.copy(cam.t);
    tmpT.y -= (1 - ie) * 1.2;
    camera.position.set(
      tmpT.x + d * Math.sin(yaw) * Math.cos(pitch),
      tmpT.y + d * Math.sin(pitch),
      tmpT.z + d * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(tmpT);
    camera.setViewOffset(vw, vh, -cam.sx * vw, cam.sy * vh, vw, vh);
    camera.updateProjectionMatrix();

    const focus07 = range(p, 0.12, 0.19) * (1 - range(p, 0.53, 0.6));
    const focus06 = range(p, 0.59, 0.66) * (1 - range(p, 0.76, 0.82));

    // Columns
    for (let i = 0; i < 11; i++) {
      const c = cols[i];
      const rise = easeOut(clamp(intro * 1.9 - i * 0.07));
      const v = valueAt(i, p) * rise;
      const h = Math.max(0.03, Math.abs(v) * S);
      const loss = clamp(-v / 800);
      c.h = h;
      c.loss = loss;
      c.core.scale.y = c.shell.scale.y = c.edges.scale.y = h;
      c.mCore.scale.y = c.mShell.scale.y = -h;
      c.cap.position.y = h;
      c.glow.position.y = h + 0.05;
      const dimOthers = i === 6 ? 0 : focus07 * 0.92;
      const hi = i === 6 ? focus07 : i === 5 ? focus06 * 0.6 : 0;
      for (const m of [c.core, c.shell, c.mCore, c.mShell]) {
        const u = m.material.uniforms;
        u.uTime.value = time;
        u.uA.value.copy(C_BLUE_A).lerp(C_RED_A, loss);
        u.uB.value.copy(C_BLUE_B).lerp(C_RED_B, loss);
        u.uHi.value = hi;
        u.uDim.value = dimOthers;
      }
      lossColor.copy(C_GREEN).lerp(C_RED, loss);
      c.cap.material.color.copy(lossColor);
      c.glow.material.color.copy(lossColor);
      c.cap.material.opacity = (0.85 - dimOthers) * rise;
      c.glow.material.opacity = (0.55 + loss * 0.35 + hi * 0.3 - dimOthers * 0.8) * rise * (0.9 + (reduced ? 0 : Math.sin(time * 2 + i) * 0.1));
      const gs = 2.2 + loss * 1.6 + hi * 0.8;
      c.glow.scale.set(gs, gs, 1);
      c.edges.material.color.set(loss > 0.5 ? 0xff8a96 : 0x9cc2ff);
      c.edges.material.opacity = 0.55 - dimOthers * 0.6;
      c.pool.material.color.set(loss > 0.5 ? 0xff2a44 : 0x3b6dff);
      c.pool.material.opacity = (0.5 + loss * 0.4 - dimOthers * 0.5) * rise;

      // Label
      const L = lblEls[i];
      const txt = inr(Math.round(valueAt(i, p)));
      if (txt !== L.txt) {
        L.txt = txt;
        L.v.textContent = txt;
      }
      const cls = 'lbl' + (loss > 0.5 ? ' loss' : '') + (i === 6 && focus07 > 0.5 ? ' focus' : '');
      if (cls !== L.cls) {
        L.cls = cls;
        L.el.className = cls;
      }
      const showVals = portrait ? 1 : 1;
      v3.set(c.g.position.x, h + 0.5, c.g.position.z);
      const lop = rise * (i === 6 ? 1 : 1 - focus07 * 0.75) * showVals * (1 - range(p, 0.76, 0.8) * 0.85);
      placeEl(L.el, v3, lop);
    }
    ring.material.opacity = focus07 * (0.7 + (reduced ? 0 : Math.sin(time * 3) * 0.2));
    ring6.material.opacity = focus06 * (0.7 + (reduced ? 0 : Math.sin(time * 3) * 0.25));

    // Events
    const tagPos = new THREE.Vector3();
    for (const e of EVENTS) {
      const c = cols[e.i];
      const base = c.g.position;
      const before = valueAt(e.i, e.p1 - 0.0001);
      const after = before + e.amt;
      const topBefore = Math.abs(before) * S;
      const vis = p > e.p0 && p < e.p1 + GROW + 0.04;
      if (e.kind === 'coin') {
        const fall = range(p, e.p0, e.p1);
        const merge = range(p, e.p1, e.p1 + GROW);
        const y = lerp(topBefore + 5.5, topBefore + 0.35, fall * fall);
        e.mesh.visible = vis && merge < 1;
        e.mesh.position.set(base.x, y, base.z);
        e.mesh.rotation.set(0.25, (reduced ? 0 : time * 2.2) + fall * 7, 0);
        const sc = (e.big ? 1.15 : 0.8) * (1 - merge * 0.9);
        e.mesh.scale.setScalar(sc);
        e.glow.position.copy(e.mesh.position);
        e.glow.material.opacity = e.mesh.visible ? 0.8 * (1 - merge) : 0;
        const fl = range(p, e.p1, e.p1 + 0.03);
        e.flash.position.set(base.x, Math.abs(after) * S, base.z);
        const fo = fl > 0 && fl < 1 ? Math.sin(fl * Math.PI) : 0;
        e.flash.material.opacity = fo;
        e.flash.scale.setScalar(1.5 + fl * 4);
        if (e.tagEl) {
          const op = range(p, e.p0, e.p0 + 0.012) * (1 - range(p, e.p1 + 0.02, e.p1 + 0.04));
          tagPos.set(base.x, Math.max(y, topBefore) + 0.65, base.z);
          if (merge > 0) tagPos.y = Math.abs(valueAt(e.i, p)) * S + 1.25;
          placeEl(e.tagEl, tagPos, op * (vis ? 1 : 0), 0, e.big ? -26 : -18);
        }
      } else {
        // The chip slides in from the side like a blade and cuts the tower at its new height
        const slide = easeInOut(range(p, e.p0 + 0.012, e.p1));
        const cutY = Math.max(Math.abs(after), 0) * S * (after >= 0 ? 1 : 0) + 0.0;
        const side = portrait ? -1.3 : -1.7;
        const cy = after >= 0 ? cutY : 0.02;
        const startY = topBefore * 0.5 + cy * 0.5 + 0.9;
        const out0 = range(p, e.p1 + GROW * 0.5, e.p1 + 0.04);
        e.mesh.visible = vis && out0 < 0.98;
        e.mesh.position.set(base.x + lerp(side, 0, slide), lerp(startY, cy, slide), base.z);
        e.mesh.rotation.set(0, reduced ? 0 : time * 0.6, lerp(-0.35, 0, slide));
        const out = range(p, e.p1 + GROW * 0.5, e.p1 + 0.04);
        e.mesh.material.opacity = range(p, e.p0, e.p0 + 0.01) * (1 - out);
        e.mesh.scale.setScalar(1 + out * 0.3);
        e.glow.position.copy(e.mesh.position);
        e.glow.material.opacity = e.mesh.visible ? 0.75 * (1 - out) * range(p, e.p0, e.p0 + 0.01) : 0;
        // Slab: the part of the tower removed by this cost slides off and fades
        const sl = range(p, e.p1, e.p1 + 0.045);
        const slabH = before > 0 ? (before - Math.max(after, 0)) * S : 0;
        e.slab.visible = sl > 0 && sl < 1 && slabH > 0.01;
        if (e.slab.visible) {
          e.slab.scale.set(1.02, slabH, 1.02);
          e.slab.position.set(base.x + sl * 0.5, Math.max(after, 0) * S + 0.04 - sl * sl * 1.2, base.z + sl * 2.2);
          e.slab.rotation.set(sl * 0.8, 0, -sl * 0.3);
          e.slab.material.uniforms.uAlpha.value = 0.6 * (1 - sl);
          e.slab.material.uniforms.uFres.value = 1.2 * (1 - sl);
        }
        const fl = range(p, e.p1, e.p1 + 0.03);
        e.flash.position.set(base.x, cy, base.z);
        e.flash.material.opacity = fl > 0 && fl < 1 ? Math.sin(fl * Math.PI) : 0;
        e.flash.scale.setScalar(1.6 + fl * 3.5);
        if (e.tagEl) {
          const op = range(p, e.p0, e.p0 + 0.012) * (1 - range(p, e.p1 + 0.02, e.p1 + 0.04));
          tagPos.set(base.x + lerp(side, 0, slide) * 0.6, Math.max(topBefore, cy) + (e.big ? 1.5 : 1.9), base.z);
          placeEl(e.tagEl, tagPos, op * (vis ? 1 : 0), 0, -10);
        }
      }
    }
    // Trip profit badge
    {
      const c = cols[6];
      const op = range(p, 0.445, 0.462) * (1 - range(p, 0.525, 0.545));
      tagPos.set(c.g.position.x, c.h + 1.0, c.g.position.z);
      placeEl(profitTag, tagPos, op, 0, -24);
    }

    // Dust
    if (!reduced) {
      const arr = dustGeo.attributes.position.array;
      for (let i = 0; i < DUST; i++) {
        arr[i * 3 + 1] += dt * (0.12 + dseed[i] * 0.25);
        if (arr[i * 3 + 1] > 12) arr[i * 3 + 1] = 0;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }

    updateOverlays(p, time);
    renderer.render(scene, camera);
  }

  // Run loop only when visible
  let running = false;
  let raf = 0;
  let inView = true;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    frame();
  };
  function setRun() {
    const should = !document.hidden && inView;
    if (should && !running) {
      running = true;
      clock.getDelta();
      raf = requestAnimationFrame(loop);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
      setVideos('off');
    }
  }
  document.addEventListener('visibilitychange', setRun);
  new IntersectionObserver((ents) => {
    inView = ents[0].isIntersecting;
    setRun();
  }).observe(stage);
  canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    cancelAnimationFrame(raf);
    running = false;
  });
  setRun();
  frame();
}
