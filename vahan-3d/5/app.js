import * as THREE from '../lib/three.module.min.js';

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */
const SCREENS = [
  {
    key: 'home',
    tag: 'Month',
    title: 'Your whole month at a glance: rent, expenses, balance',
    body: 'Open the app and see the rent you earned this month, the money you spent and what is left.',
    why: 'You know if the month is profit or loss without opening a notebook.',
  },
  {
    key: 'booking',
    tag: 'Trips',
    title: 'Book a trip: factory, rent, driver',
    body: 'Pick the factory, type the rent and choose the driver. The trip is saved in a few seconds.',
    why: 'Every trip is written down the same day, so no rent is forgotten.',
  },
  {
    key: 'diesel',
    tag: 'Diesel',
    title: 'Diesel with the bill photo',
    body: 'Enter the litres and the amount, then take a photo of the bunk bill. The photo stays with the trip.',
    why: 'Diesel is your biggest cost. With the bill photo, there is proof for every rupee.',
  },
  {
    key: 'repairs',
    tag: 'Repairs',
    title: 'Tyres, repairs, tolls on the same trip',
    body: 'Add tyre, repair and toll costs to the trip they belong to.',
    why: 'You see what each trip really earned after all costs, not just the rent.',
  },
  {
    key: 'daycheck',
    tag: 'Day check',
    title: 'Day check: on duty, no load, off — every lorry',
    body: 'Once a day, mark each lorry as on duty, waiting with no load, or off.',
    why: 'You quickly see which lorries are earning and which are standing idle.',
  },
  {
    key: 'driver',
    tag: 'Driver pay',
    title: 'Driver pay and advances, cash or UPI',
    body: 'Write down salary and advances as you pay them, by cash or UPI.',
    why: 'You and your driver see the same numbers, so there are no fights at month end.',
  },
  {
    key: 'factory',
    tag: 'Factory dues',
    title: 'Factory dues: who owes you',
    body: 'See which factory owes you how much, and for which trips.',
    why: 'Call the right factory with the right amount and get paid faster.',
  },
  {
    key: 'papers',
    tag: 'Papers',
    title: 'Vehicle papers: insurance, permit, fitness reminders',
    body: 'Keep insurance, permit and fitness dates for every lorry in one place.',
    why: 'The app reminds you before a paper expires, so you avoid fines.',
  },
  {
    key: 'reports',
    tag: 'Reports',
    title: 'Reports to Excel and WhatsApp',
    body: 'Download the month as an Excel sheet, or send it straight on WhatsApp.',
    why: 'Share clean accounts with your partner or auditor in one tap.',
  },
  {
    key: 'telugu',
    tag: 'తెలుగు',
    title: 'The whole app in తెలుగు',
    body: 'Switch every screen, every button and every report to Telugu with one tap.',
    why: 'You, your family and your staff can all use it in the language you are comfortable in.',
  },
];
const N = SCREENS.length;

/* Scroll timeline, in viewport heights */
const HERO = 1.2;
const CH = 1.15;
const FIN = 1.9;
const FLIGHT_END = HERO + N * CH;
const TOTAL = FLIGHT_END + FIN;

const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/* ------------------------------------------------------------------ */
/* Shared DOM: chapter list, rail, static list                          */
/* ------------------------------------------------------------------ */
const chapList = $('chapList');
const railList = $('railList');
const chapBtn = $('chapBtn');
const chapPanel = $('chapPanel');
let jumpTo = () => {};

SCREENS.forEach((s, i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<span class="n">${i + 1}</span><span></span>`;
  b.lastChild.textContent = s.title;
  b.addEventListener('click', () => {
    closePanel();
    jumpTo(i);
  });
  li.appendChild(b);
  chapList.appendChild(li);

  const r = document.createElement('li');
  r.innerHTML = '<span></span><i></i>';
  r.firstChild.textContent = s.tag;
  r.title = `Go to screen ${i + 1}: ${s.tag}`;
  r.addEventListener('click', () => jumpTo(i));
  railList.appendChild(r);
});

function openPanel() {
  chapPanel.hidden = false;
  chapBtn.setAttribute('aria-expanded', 'true');
}
function closePanel() {
  chapPanel.hidden = true;
  chapBtn.setAttribute('aria-expanded', 'false');
}
chapBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (chapPanel.hidden) openPanel();
  else closePanel();
});
document.addEventListener('click', (e) => {
  if (!chapPanel.hidden && !chapPanel.contains(e.target)) closePanel();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePanel();
});

function goStatic() {
  document.documentElement.classList.add('is-static');
  const list = $('staticList');
  SCREENS.forEach((s, i) => {
    const li = document.createElement('li');
    li.id = `screen-${i + 1}`;
    li.innerHTML = `<img alt="" loading="lazy" width="360" height="640"><p class="k"></p><h3></h3><p class="d"></p><p class="d w"></p>`;
    li.querySelector('img').src = `../p/${s.key}.jpg`;
    li.querySelector('img').alt = `Vahan app screen: ${s.title}`;
    li.querySelector('.k').textContent = `Screen ${i + 1} of ${N} · ${s.tag}`;
    li.querySelector('h3').textContent = s.title;
    li.querySelector('.d').textContent = s.body;
    li.querySelector('.w').textContent = `Why it matters: ${s.why}`;
    list.appendChild(li);
  });
  $('static').hidden = false;
  jumpTo = (i) => {
    $(`screen-${i + 1}`).scrollIntoView({ behavior: 'auto', block: 'start' });
  };
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduceMotion || !hasWebGL()) {
  goStatic();
} else {
  try {
    init3D();
  } catch (err) {
    console.warn('3D unavailable, showing static list', err);
    goStatic();
  }
}

/* ------------------------------------------------------------------ */
/* 3D                                                                  */
/* ------------------------------------------------------------------ */
function init3D() {
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const FOG = new THREE.Color('#060d27');
  scene.fog = new THREE.FogExp2(FOG, 0.03);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);

  /* environment for metal reflections (procedural, no files) */
  {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, '#2b4fae');
    grd.addColorStop(0.45, '#0b1a40');
    grd.addColorStop(1, '#02040c');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillRect(30, 30, 50, 8);
    g.fillStyle = 'rgba(245,160,26,0.8)';
    g.fillRect(170, 44, 40, 6);
    const et = new THREE.CanvasTexture(c);
    et.mapping = THREE.EquirectangularReflectionMapping;
    et.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromEquirectangular(et).texture;
    et.dispose();
    pm.dispose();
  }

  scene.add(new THREE.AmbientLight(0x8fa8ff, 0.35));
  const key = new THREE.DirectionalLight(0xdfe8ff, 1.4);
  key.position.set(-6, 10, 8);
  scene.add(key);
  const camLight = new THREE.PointLight(0x7d9cff, 18, 30, 1.6);
  scene.add(camLight);
  const rim = new THREE.PointLight(0xf5a01a, 26, 22, 1.6);
  scene.add(rim);

  /* soft round sprite */
  function glowTexture(inner, outer) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.35, outer);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const dotTex = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)');
  const haloTex = glowTexture('rgba(255,255,255,0.55)', 'rgba(255,255,255,0.18)');

  /* ---------------- phones ---------------- */
  const SW = 2.7;
  const SH = 4.8;
  const BW = SW + 0.3;
  const BH = SH + 0.32;
  const BODY_D = 0.2;
  const BEVEL = 0.05;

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
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(BW - BEVEL * 2, BH - BEVEL * 2, 0.4), {
    depth: BODY_D,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 4,
    curveSegments: 12,
  });
  bodyGeo.translate(0, 0, -BODY_D / 2);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x111a36,
    metalness: 0.85,
    roughness: 0.28,
    envMapIntensity: 1.1,
  });
  const screenGeo = new THREE.PlaneGeometry(SW, SH, 1, 1);
  const SCREEN_Z = BODY_D / 2 + BEVEL + 0.004;

  const screenVert = /* glsl */ `
    varying vec2 vUv;
    varying float vDepth;
    void main() {
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vDepth = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const screenFrag = /* glsl */ `
    uniform sampler2D map;
    uniform float uBright;
    uniform float uSweep;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform vec2 uSize;
    uniform float uRadius;
    varying vec2 vUv;
    varying float vDepth;
    float sdRound(vec2 p, vec2 b, float r) {
      vec2 q = abs(p) - b + r;
      return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    }
    void main() {
      vec2 p = (vUv - 0.5) * uSize;
      float d = sdRound(p, uSize * 0.5, uRadius);
      float aa = fwidth(d) * 1.2;
      float mask = 1.0 - smoothstep(-aa, aa, d);
      if (mask <= 0.001) discard;
      vec3 col = texture2D(map, vUv).rgb * uBright;
      float s = vUv.x * 0.55 + vUv.y;
      float band = exp(-pow((s - uSweep) * 6.0, 2.0));
      col += vec3(0.85, 0.92, 1.0) * band * 0.42;
      col += vec3(0.55, 0.65, 1.0) * 0.06 * smoothstep(0.55, 1.0, vUv.y) * (1.0 - vUv.x);
      float f = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
      col = mix(col, uFogColor, f);
      gl_FragColor = vec4(col, mask);
      #include <colorspace_fragment>
    }`;

  const loader = new THREE.TextureLoader();
  const posters = SCREENS.map((s) => {
    const t = loader.load(`../p/${s.key}.jpg`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

  const haloColors = [0x2f5fd0, 0x3c6cf0];
  const phones = SCREENS.map((s, i) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);
    const uni = {
      map: { value: posters[i] },
      uBright: { value: 0.4 },
      uSweep: { value: 5 },
      uFogColor: { value: FOG },
      uFogDensity: { value: 0.03 },
      uSize: { value: new THREE.Vector2(SW, SH) },
      uRadius: { value: 0.3 },
    };
    const screen = new THREE.Mesh(
      screenGeo,
      new THREE.ShaderMaterial({
        uniforms: uni,
        vertexShader: screenVert,
        fragmentShader: screenFrag,
        transparent: true,
      }),
    );
    screen.position.z = SCREEN_Z;
    group.add(screen);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: haloColors[i % 2],
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.set(9, 11, 1);
    halo.position.z = -0.8;
    group.add(halo);

    scene.add(group);
    return { group, uni, halo, sweepStart: -10, focusedOnce: false };
  });

  /* ---------------- layout (depends on viewport) ---------------- */
  const P = []; // corridor anchor for each phone
  for (let i = 0; i < N; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    P.push(new THREE.Vector3(side * 3.2, Math.sin(i * 1.7) * 0.55, -i * 18));
  }

  const L = {
    mobile: false,
    D: 11,
    fov: 36,
    curve: null,
    stops: [],
    ringC: new THREE.Vector3(),
    ringRx: 8.6,
    ringRy: 8.6,
    ringScale: 0.72,
    camFinal: new THREE.Vector3(),
    off: { hero: [0.68, 0.5], chap: [0.65, 0.5], fin: [0.66, 0.5] },
  };

  let W = 0;
  let H = 0;
  let VH = 0;
  function layout() {
    W = window.innerWidth;
    H = window.innerHeight;
    L.mobile = W <= 720;
    const aspect = W / H;
    if (L.mobile) {
      L.fov = 45;
      L.D = 13.4;
      L.off = { hero: [0.5, 0.71], chap: [0.5, 0.35], fin: [0.5, 0.39] };
      L.ringRx = 4.3;
      L.ringRy = 9.2;
      L.ringScale = 0.6;
    } else {
      L.fov = 36;
      const narrowDesk = W < 1100;
      L.D = aspect < 1.2 ? 14 : 12.2;
      L.off = {
        hero: [narrowDesk ? 0.72 : 0.68, 0.5],
        chap: [narrowDesk ? 0.7 : 0.65, 0.5],
        fin: [narrowDesk ? 0.7 : 0.66, 0.5],
      };
      L.ringRx = 9.6;
      L.ringRy = 9.6;
      L.ringScale = 0.9;
    }
    camera.fov = L.fov;
    camera.aspect = aspect;

    // finale: fit ring in view
    const half = Math.tan(THREE.MathUtils.degToRad(L.fov / 2));
    const needH = 2 * L.ringRy + BH * L.ringScale + (L.mobile ? 14 : 5.5);
    const needW = (2 * L.ringRx + BW * L.ringScale + 2) / (L.mobile ? 1 : 0.62);
    const V = Math.max(needH, needW / aspect);
    const dist = V / (2 * half);
    L.ringC.set(0, 0, P[N - 1].z - 14);
    L.camFinal.set(0, 0.6, L.ringC.z + dist);

    // camera path through stops
    L.stops = P.map((p) => new THREE.Vector3(p.x * 0.3, p.y + 0.25, p.z + L.D));
    const start = new THREE.Vector3(P[0].x * 0.3 - 0.6, P[0].y + 1.4, P[0].z + L.D + 7.5);
    L.curve = new THREE.CatmullRomCurve3([start, ...L.stops], false, 'centripetal');

    const pr = Math.min(window.devicePixelRatio || 1, L.mobile ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);

    // track height (only when the viewport really changes, avoids mobile URL-bar jumps)
    if (!VH) {
      VH = H;
      $('track').style.height = `${(TOTAL + 1) * VH}px`;
    }
  }
  layout();
  let lastW = W;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastW || Math.abs(window.innerHeight - VH) > 120) VH = 0;
    layout();
    lastW = W;
  });

  /* ---------------- particles ---------------- */
  {
    const count = L.mobile ? 1100 : 1800;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const cBlue = new THREE.Color('#8fb0ff');
    const cWhite = new THREE.Color('#ffffff');
    const cOr = new THREE.Color('#f5a01a');
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 70;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = 30 - Math.random() * 230;
      const c = Math.random() < 0.08 ? cOr : Math.random() < 0.5 ? cBlue : cWhite;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.16,
      map: dotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    var dust = new THREE.Points(g, m);
    scene.add(dust);

    // larger, very soft bokeh
    const bc = 70;
    const bp = new Float32Array(bc * 3);
    for (let i = 0; i < bc; i++) {
      bp[i * 3] = (Math.random() - 0.5) * 60;
      bp[i * 3 + 1] = (Math.random() - 0.5) * 30;
      bp[i * 3 + 2] = 20 - Math.random() * 210;
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    var bokeh = new THREE.Points(
      bg,
      new THREE.PointsMaterial({
        size: 1.6,
        map: haloTex,
        color: 0x3a64d8,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(bokeh);

    // light "lane" below the corridor
    const lane = [];
    const laneCurve = new THREE.CatmullRomCurve3(
      P.map((p) => new THREE.Vector3(p.x * 0.25, -5.2, p.z)).concat([
        new THREE.Vector3(0, -5.2, P[N - 1].z - 30),
      ]),
    );
    const lc = 260;
    for (let i = 0; i < lc; i++) {
      const p = laneCurve.getPoint(i / (lc - 1));
      lane.push(p.x - 1.6, p.y, p.z, p.x + 1.6, p.y, p.z);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lane, 3));
    var laneDots = new THREE.Points(
      lg,
      new THREE.PointsMaterial({
        size: 0.22,
        map: dotTex,
        color: 0xf5a01a,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(laneDots);
  }

  /* ---------------- video management ---------------- */
  const vids = SCREENS.map(() => ({ el: null, tex: null }));
  function loadVideo(i) {
    const v = vids[i];
    if (v.el) return;
    const el = document.createElement('video');
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;
    el.playsInline = true;
    el.preload = 'auto';
    el.setAttribute('muted', '');
    el.setAttribute('playsinline', '');
    el.src = `../v/${SCREENS[i].key}.mp4`;
    el.addEventListener(
      'loadeddata',
      () => {
        if (v.el !== el) return;
        const t = new THREE.VideoTexture(el);
        t.colorSpace = THREE.SRGBColorSpace;
        v.tex = t;
        phones[i].uni.map.value = t;
      },
      { once: true },
    );
    el.load();
    v.el = el;
  }
  function unloadVideo(i) {
    const v = vids[i];
    if (!v.el) return;
    v.el.pause();
    v.el.removeAttribute('src');
    v.el.load();
    v.el = null;
    if (v.tex) v.tex.dispose();
    v.tex = null;
    phones[i].uni.map.value = posters[i];
  }

  /* ---------------- DOM refs ---------------- */
  const heroEl = $('hero');
  const capEl = $('cap');
  const capNum = $('capNum');
  const capTag = $('capTag');
  const capTitle = $('capTitle');
  const capBody = $('capBody');
  const capWhy = $('capWhy');
  const transitEl = $('transit');
  const transitText = $('transitText');
  const finaleEl = $('finale');
  const railEl = $('rail');
  const railNow = $('railNow');
  const railItems = [...railList.children];
  const chapButtons = [...chapList.querySelectorAll('button')];
  const mbar = $('mbar');
  const overlayEl = $('overlay');
  const mbarFill = $('mbarFill');

  let capIdx = -1;
  function setCaption(i) {
    if (i === capIdx) return;
    capIdx = i;
    const s = SCREENS[i];
    capNum.textContent = `${i + 1} / ${N}`;
    capTag.textContent = s.tag;
    capTitle.textContent = s.title;
    capBody.textContent = s.body;
    capWhy.textContent = s.why;
    railNow.textContent = String(i + 1).padStart(2, '0');
    railItems.forEach((li, k) => {
      li.classList.toggle('on', k === i);
      li.classList.toggle('done', k < i);
    });
    chapButtons.forEach((b, k) => b.classList.toggle('on', k === i));
  }
  setCaption(0);

  /* ---------------- scroll state ---------------- */
  let sTarget = 0;
  let sView = 0;
  const readScroll = () => {
    sTarget = window.scrollY / (VH || H);
  };
  window.addEventListener('scroll', readScroll, { passive: true });
  readScroll();
  sView = sTarget;

  jumpTo = (i) => {
    const y = (HERO + i * CH + 0.08 * CH) * (VH || H);
    window.scrollTo({ top: y, behavior: 'auto' });
  };

  /* pointer parallax (desktop only) */
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      ptr.x = (e.clientX / W - 0.5) * 2;
      ptr.y = (e.clientY / H - 0.5) * 2;
    },
    { passive: true },
  );

  /* ---------------- frame ---------------- */
  const tmpV = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const look = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const qBase = new THREE.Quaternion();
  const qFace = new THREE.Quaternion();
  const qRing = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const ctrl = new THREE.Vector3();
  const corr = new THREE.Vector3();
  const ringP = new THREE.Vector3();
  const focus = new Float32Array(N);

  const t0 = performance.now();
  let last = t0;
  let raf = 0;
  let running = false;
  let lastVideoCheck = 0;
  let prevFocusIdx = -1;

  function viewOffset(cx, cy) {
    camera.setViewOffset(W, H, -(cx - 0.5) * W, -(cy - 0.5) * H, W, H);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    // eased scroll follow: big jumps fly smoothly, small scrolls feel tight
    const gap = sTarget - sView;
    const rate = Math.abs(gap) > 2 ? 2.6 : 5.5;
    sView += gap * (1 - Math.exp(-dt * rate));
    if (Math.abs(gap) < 0.0005) sView = sTarget;
    const s = clamp(sView, 0, TOTAL);

    // ---- timeline ----
    const hp = clamp(s / HERO);
    let u; // camera curve param in [0, N]
    let chapF = 0;
    let chapI = 0;
    if (s < HERO) {
      u = easeInOut(smooth(0.12, 1, hp));
    } else if (s < FLIGHT_END) {
      const c = (s - HERO) / CH;
      chapI = Math.min(N - 1, Math.floor(c));
      chapF = c - chapI;
      u = 1 + chapI + (chapI < N - 1 ? easeInOut(smooth(0.52, 1, chapF)) : 0);
    } else {
      chapI = N - 1;
      u = N;
    }
    const k = clamp((s - FLIGHT_END) / FIN); // finale progress
    const kc = easeInOut(smooth(0, 0.78, k));

    // intro rise (time based, plays once on load)
    const rise = easeOut(clamp((t - 0.25) / 1.9));

    // ---- camera on spline ----
    L.curve.getPoint(u / N, camPos);
    const fr = u >= 1 ? u - 1 - Math.floor(u - 1) : 0;
    if (u < 1) {
      look.copy(P[0]);
      look.y += -9 * (1 - rise);
      look.y = lerp(look.y, P[0].y, 0.6);
    } else {
      const a = Math.min(N - 1, Math.floor(u - 1));
      const b = Math.min(N - 1, a + 1);
      look.lerpVectors(P[a], P[b], fr);
      // look ahead along the path while travelling
      L.curve.getTangent(Math.min(0.999, u / N), tmpV);
      tmpV2.copy(camPos).addScaledVector(tmpV, 22);
      look.lerp(tmpV2, 0.32 * Math.sin(fr * Math.PI));
    }

    // finale pull-back
    if (k > 0) {
      const arc = Math.sin(kc * Math.PI) * 3.2;
      camPos.lerp(L.camFinal, kc);
      camPos.y += arc;
      look.lerp(L.ringC, kc);
    }

    // breathing + parallax
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3));
    ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3));
    camPos.x += Math.sin(t * 0.37) * 0.09 + ptr.sx * 0.35;
    camPos.y += Math.cos(t * 0.29) * 0.07 - ptr.sy * 0.22;
    camera.position.copy(camPos);
    camera.lookAt(look);
    // gentle bank while flying between screens
    const bank = Math.sin(fr * Math.PI) * 0.05 * (chapI % 2 === 0 ? 1 : -1) * (1 - kc);
    camera.rotateZ(bank);

    // view offset: put the phone beside (desktop) or above (mobile) the caption
    const oh = L.off.hero;
    const oc = L.off.chap;
    const of = L.off.fin;
    const toChap = smooth(0.45, 1, hp);
    let cx = lerp(oh[0], oc[0], toChap);
    let cy = lerp(oh[1], oc[1], toChap);
    cx = lerp(cx, of[0], kc);
    cy = lerp(cy, of[1], kc);
    viewOffset(cx, cy);
    camera.updateProjectionMatrix();

    camLight.position.copy(camPos);
    const fogD = lerp(lerp(0.016, L.mobile ? 0.024 : 0.028, smooth(0.2, 1, hp)), 0.008, kc);
    scene.fog.density = fogD;

    // ---- phones ----
    let bestI = 0;
    let bestW = -1;
    for (let i = 0; i < N; i++) {
      const ph = phones[i];
      const g = ph.group;
      const side = i % 2 === 0 ? 1 : -1;
      let w = clamp(1 - Math.abs(u - (i + 1)) * 1.35);
      if (i === 0 && u < 1) w = Math.max(w, rise * 0.9);
      focus[i] = w;
      if (w > bestW) {
        bestW = w;
        bestI = i;
      }
      const we = easeInOut(w);

      // corridor pose
      corr.copy(P[i]);
      corr.y += Math.sin(t * 0.6 + i * 1.3) * 0.12;
      if (i === 0) corr.y += -10 * (1 - rise);
      corr.z += we * 0.8; // drift toward the viewer when in focus

      dummy.position.copy(corr);
      dummy.lookAt(camera.position);
      qFace.copy(dummy.quaternion);
      eul.set(0.04 * Math.sin(t * 0.5 + i), -side * 0.62, side * 0.03);
      qBase.setFromEuler(eul);
      g.quaternion.slerpQuaternions(qBase, qFace, we);
      g.position.copy(corr);
      let scale = 1 + we * 0.04;

      // ring pose (finale)
      if (k > 0) {
        const kp = easeInOut(clamp((k - 0.03 * (N - 1 - i)) / 0.62));
        const spin = t * 0.06 * kp;
        const ang = Math.PI / 2 - (i / N) * Math.PI * 2 + spin;
        ringP.set(
          L.ringC.x + Math.cos(ang) * L.ringRx,
          L.ringC.y + Math.sin(ang) * L.ringRy,
          L.ringC.z + Math.sin(t * 0.7 + i) * 0.25,
        );
        // swoop in from the side so phones never cut through the camera
        ctrl.lerpVectors(corr, ringP, 0.5);
        ctrl.x += side * 11;
        ctrl.y += (i % 3) * 3 - 3;
        const a1 = 1 - kp;
        tmpV.set(
          a1 * a1 * corr.x + 2 * a1 * kp * ctrl.x + kp * kp * ringP.x,
          a1 * a1 * corr.y + 2 * a1 * kp * ctrl.y + kp * kp * ringP.y,
          a1 * a1 * corr.z + 2 * a1 * kp * ctrl.z + kp * kp * ringP.z,
        );
        g.position.copy(tmpV);
        dummy.position.copy(ringP);
        dummy.lookAt(L.camFinal);
        qRing.copy(dummy.quaternion);
        g.quaternion.slerp(qRing, kp);
        scale = lerp(scale, L.ringScale, kp);
        w = Math.max(w, kp * 0.95);
      }
      g.scale.setScalar(scale);

      ph.uni.uBright.value = 0.32 + 0.68 * w;
      ph.uni.uFogDensity.value = fogD * 0.8;
      ph.halo.material.opacity = 0.08 + 0.42 * easeInOut(w);

      // light sweep
      const sw = (t - ph.sweepStart) * 1.25 - 0.35;
      ph.uni.uSweep.value = sw > 2.2 ? 5 : sw;
    }

    // sweep when a screen first comes into focus
    if (bestW > 0.85 && bestI !== prevFocusIdx && k < 0.2) {
      if (!(bestI === 0 && u < 1 && rise < 1)) {
        phones[bestI].sweepStart = t;
        prevFocusIdx = bestI;
      }
    }
    if (rise >= 1 && !phones[0].focusedOnce) {
      phones[0].focusedOnce = true;
      phones[0].sweepStart = t;
      prevFocusIdx = 0;
    }
    if (k > 0.85 && !phones[N - 1].ringSweep) {
      phones.forEach((p, i) => (p.sweepStart = t + i * 0.08));
      phones[N - 1].ringSweep = true;
    }
    if (k < 0.5) phones[N - 1].ringSweep = false;

    rim.position.copy(phones[bestI].group.position).add(tmpV.set(-3, 2.5, -2.5));
    rim.intensity = 26 * (1 - kc);

    dust.position.y = Math.sin(t * 0.08) * 0.6;
    dust.rotation.z = t * 0.004;
    bokeh.position.x = Math.sin(t * 0.05) * 1.5;
    laneDots.material.opacity = 0.5 * (1 - kc);

    // ---- videos: only the nearest one or two ----
    if (now - lastVideoCheck > 180) {
      lastVideoCheck = now;
      const settled = Math.abs(sTarget - sView) < 0.35;
      const want = new Set();
      if (k < 0.25 && settled) {
        const near = clamp(Math.round(u - 1), 0, N - 1);
        want.add(near);
        const other = u - 1 > near ? near + 1 : near - 1;
        if (other >= 0 && other < N && Math.abs(u - 1 - near) > 0.15) want.add(other);
      }
      for (let i = 0; i < N; i++) {
        if (want.has(i)) loadVideo(i);
        else unloadVideo(i);
      }
      for (let i = 0; i < N; i++) {
        const el = vids[i].el;
        if (!el) continue;
        const shouldPlay = focus[i] > 0.55 && i === bestI && !document.hidden;
        if (shouldPlay && el.paused) el.play().catch(() => {});
        else if (!shouldPlay && !el.paused) el.pause();
      }
    }

    // ---- DOM overlays ----
    const heroOp = 1 - smooth(0.16, 0.55, hp);
    heroEl.style.opacity = heroOp.toFixed(3);
    heroEl.style.visibility = heroOp < 0.01 ? 'hidden' : 'visible';
    if (!L.mobile) heroEl.style.translate = `0 ${(-40 * (1 - heroOp)).toFixed(1)}px`;

    const capI = clamp(Math.round(u - 1), 0, N - 1);
    setCaption(capI);
    let capOp;
    if (s < HERO) capOp = smooth(0.78, 1, hp);
    else capOp = 1 - smooth(0.1, 0.3, Math.abs(u - 1 - capI));
    capOp *= 1 - smooth(0, 0.12, k);
    capEl.style.opacity = capOp.toFixed(3);
    capEl.style.translate = `0 ${(18 * (1 - capOp)).toFixed(1)}px`;

    // what is happening right now (short plain line)
    let trOp = 0;
    let trText = '';
    if (s > HERO * 0.35 && s < HERO * 0.92) {
      trOp = smooth(0.35, 0.5, hp) * (1 - smooth(0.82, 0.92, hp));
      trText = 'Flying in to screen 1: your month';
    } else if (s >= HERO && s < FLIGHT_END && u < N) {
      const d = Math.abs(u - 1 - capI);
      trOp = smooth(0.12, 0.3, d);
      const nextI = clamp(Math.floor(u - 1) + 1, 0, N - 1);
      trText = `Flying to screen ${nextI + 1} of ${N}: ${SCREENS[nextI].tag}`;
    } else if (k > 0.04 && k < 0.6) {
      trOp = smooth(0.04, 0.14, k) * (1 - smooth(0.45, 0.6, k));
      trText = 'Pulling back: all 10 screens come together';
    }
    if (Math.abs(sTarget - sView) > 1.2 && k < 0.05 && s > HERO) {
      trOp = 1;
      trText = `Jumping to screen ${clamp(Math.round(((sTarget - HERO) / CH) - 0.08), 0, N - 1) + 1}`;
    }
    if (transitText.textContent !== trText && trText) transitText.textContent = trText;
    transitEl.style.opacity = trOp.toFixed(3);

    const finOp = smooth(0.42, 0.72, k);
    finaleEl.style.opacity = finOp.toFixed(3);
    finaleEl.style.visibility = finOp < 0.01 ? 'hidden' : 'visible';
    finaleEl.style.translate = `0 ${(24 * (1 - finOp)).toFixed(1)}px`;

    const railOp = smooth(0.75, 1, hp) * (1 - smooth(0.05, 0.2, k));
    railEl.style.opacity = railOp.toFixed(3);
    railEl.style.visibility = railOp < 0.01 ? 'hidden' : 'visible';
    mbar.style.opacity = railOp.toFixed(3);
    mbarFill.style.width = `${(clamp((s - HERO) / (N * CH - CH * 0.5)) * 100).toFixed(2)}%`;

    // fade the fixed layer away as the closing section scrolls in
    const endP = clamp((window.scrollY / (VH || H) - TOTAL) / 0.55);
    overlayEl.style.opacity = (1 - endP).toFixed(3);
    overlayEl.style.visibility = endP > 0.99 ? 'hidden' : 'visible';

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    vids.forEach((v) => v.el && v.el.pause());
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stop();
  });
  canvas.addEventListener('webglcontextrestored', () => start());

  if (!document.hidden) start();
}
