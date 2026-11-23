import * as THREE from '../lib/three.module.min.js';

const root = document.documentElement;
const caps = [...document.querySelectorAll('.cap')];
const N = caps.length;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const TAU = Math.PI * 2;

function glOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (_e) {
    return false;
  }
}

function goStatic() {
  root.classList.add('static');
  caps.forEach((c) => c.classList.add('on'));
  document.querySelectorAll('img[data-src]').forEach((i) => {
    i.loading = 'lazy';
    i.src = i.dataset.src;
  });
}


/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function planeUV(geo, w, h) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / w + 0.5;
    uv[i * 2 + 1] = p.getY(i) / h + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(30, 30, 30),
      new THREE.MeshBasicMaterial({ color: 0x070d22, side: THREE.BackSide }),
    ),
  );
  const panel = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(10, 3, 0xffffff, 4, [0, 9, 5]); // top softbox
  panel(2.5, 10, 0xffffff, 2.6, [-9, 1, 3]); // left strip
  panel(2.5, 10, 0xb9ccff, 2.2, [9, 0, 1]); // right strip
  panel(8, 2, 0xf5a01a, 1.4, [0, -8, 4]); // warm bounce
  panel(6, 6, 0x2f5fd0, 1.8, [0, 2, -10]); // blue back
  panel(4, 2, 0xffffff, 1.5, [5, 6, 8]);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return tex;
}

/* ------------------------------------------------------------------ */
/* layer cards (drawn to canvas in "dp" units like the app)            */
/* ------------------------------------------------------------------ */
const F = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const CARD_W = 344;
const UNIT = 3.2 / CARD_W; // world units per dp
const PAD = 26;
const DP = 3.4; // canvas px per dp

function text(g, s, x, y, size, weight, color, align = 'left') {
  g.font = `${weight} ${size}px ${F}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(s, x, y);
}

function base(g, w, h, fill, stroke = 'rgba(15,44,110,0.08)') {
  g.save();
  g.shadowColor = 'rgba(2,6,20,0.55)';
  g.shadowBlur = 20 * DP;
  g.shadowOffsetY = 9 * DP;
  rr(g, 0, 0, w, h, 16);
  g.fillStyle = fill;
  g.fill();
  g.restore();
  rr(g, 0.5, 0.5, w - 1, h - 1, 15.5);
  g.strokeStyle = stroke;
  g.lineWidth = 1;
  g.stroke();
}

function iconBox(g, x, y, s, bg, draw) {
  rr(g, x, y, s, s, 10);
  g.fillStyle = bg;
  g.fill();
  g.save();
  g.translate(x + s / 2, y + s / 2);
  draw(g);
  g.restore();
}

const ICON = {
  note(g) {
    g.fillStyle = '#d98400';
    rr(g, -11, -7, 22, 14, 2.5);
    g.fill();
    g.fillStyle = '#fff3df';
    g.beginPath();
    g.arc(0, 0, 3.6, 0, TAU);
    g.fill();
    g.fillRect(-8.5, -1, 2.5, 2);
    g.fillRect(6, -1, 2.5, 2);
  },
  truck(g) {
    g.fillStyle = '#1e46a8';
    rr(g, -11, -7, 13, 10, 1.5);
    g.fill();
    rr(g, 3, -3.5, 8, 6.5, 1.5);
    g.fill();
    g.fillStyle = '#eaf0ff';
    g.fillRect(5, -2, 4, 2.5);
    g.fillStyle = '#1e46a8';
    g.beginPath();
    g.arc(-6, 5, 2.8, 0, TAU);
    g.arc(6, 5, 2.8, 0, TAU);
    g.fill();
  },
  id(g) {
    g.fillStyle = '#1e46a8';
    rr(g, -11, -8, 22, 16, 2.5);
    g.fill();
    g.fillStyle = '#eaf0ff';
    g.beginPath();
    g.arc(-4.5, -1.5, 2.8, 0, TAU);
    g.fill();
    rr(g, -8.5, 2, 8, 3.5, 1.5);
    g.fill();
    g.fillRect(2, -3, 6, 1.8);
    g.fillRect(2, 1, 6, 1.8);
  },
  fuel(g) {
    g.fillStyle = '#1e46a8';
    rr(g, -8, -9, 11, 18, 2);
    g.fill();
    g.fillStyle = '#eaf0ff';
    g.fillRect(-6, -7, 7, 5);
    g.strokeStyle = '#1e46a8';
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(3, -4);
    g.lineTo(7, -1);
    g.lineTo(7, 6);
    g.stroke();
  },
  wrench(g) {
    g.rotate(-Math.PI / 4);
    g.fillStyle = '#1e46a8';
    rr(g, -2.2, -2, 4.4, 14, 2);
    g.fill();
    g.beginPath();
    g.arc(0, -5, 6, 0, TAU);
    g.fill();
    g.fillStyle = '#eaf0ff';
    g.fillRect(-2, -12, 4, 7);
  },
  tyre(g) {
    g.strokeStyle = '#1e46a8';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, 8, 0, TAU);
    g.stroke();
    g.fillStyle = '#1e46a8';
    g.beginPath();
    g.arc(0, 0, 2.5, 0, TAU);
    g.fill();
  },
  box(g) {
    g.fillStyle = '#1e46a8';
    g.beginPath();
    g.moveTo(0, -10);
    g.lineTo(9, -5);
    g.lineTo(9, 5);
    g.lineTo(0, 10);
    g.lineTo(-9, 5);
    g.lineTo(-9, -5);
    g.closePath();
    g.fill();
    g.strokeStyle = '#eaf0ff';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-9, -5);
    g.lineTo(0, 0);
    g.lineTo(9, -5);
    g.moveTo(0, 0);
    g.lineTo(0, 10);
    g.stroke();
  },
};

const CARDS = [
  {
    key: 'balance',
    label: 'Balance this month',
    h: 222,
    draw(g, w, h) {
      g.save();
      g.shadowColor = 'rgba(2,6,20,0.6)';
      g.shadowBlur = 22 * DP;
      g.shadowOffsetY = 10 * DP;
      rr(g, 0, 0, w, h, 16);
      const lg = g.createLinearGradient(0, 0, w, h);
      lg.addColorStop(0, '#163a8c');
      lg.addColorStop(1, '#0c2560');
      g.fillStyle = lg;
      g.fill();
      g.restore();
      g.save();
      rr(g, 0, 0, w, h, 16);
      g.clip();
      const rg = g.createRadialGradient(w * 0.85, -20, 10, w * 0.85, -20, 260);
      rg.addColorStop(0, 'rgba(90,140,255,0.45)');
      rg.addColorStop(1, 'rgba(90,140,255,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, w, h);
      g.restore();
      rr(g, 0.5, 0.5, w - 1, h - 1, 15.5);
      g.strokeStyle = 'rgba(255,255,255,0.14)';
      g.stroke();
      text(g, 'Balance · This month', 16, 27, 12, 600, 'rgba(255,255,255,0.82)');
      rr(g, w - 96, 13, 80, 22, 11);
      g.fillStyle = '#dcfce7';
      g.fill();
      g.strokeStyle = '#15803d';
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(w - 87, 28);
      g.lineTo(w - 83, 23);
      g.lineTo(w - 80, 26);
      g.lineTo(w - 76, 20);
      g.stroke();
      text(g, 'In profit', w - 72, 28, 11, 700, '#15803d');
      text(g, '₹5,44,368.16', 16, 66, 30, 800, '#ffffff');
      text(g, 'Rent minus diesel, repairs, tyres, loading and tollgates', 16, 86, 10.5, 500, 'rgba(255,255,255,0.75)');
      rr(g, 16, 99, w - 32, 6, 3);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fill();
      rr(g, 16, 99, (w - 32) * 0.67, 6, 3);
      g.fillStyle = '#f5a01a';
      g.fill();
      text(g, 'Expenses are 67% of rent', 16, 124, 11, 600, 'rgba(255,255,255,0.85)');
      const col = [16, 186];
      const rows = [
        ['Rent', '₹16,33,500', 'Expenses', '₹10,89,131.84'],
        ['Advance received', '₹2,34,000', 'Trips', '180'],
      ];
      rows.forEach((r, i) => {
        const y = 150 + i * 44;
        text(g, r[0], col[0], y, 11, 500, 'rgba(255,255,255,0.72)');
        text(g, r[1], col[0], y + 20, 16.5, 800, '#fff');
        text(g, r[2], col[1], y, 11, 500, 'rgba(255,255,255,0.72)');
        text(g, r[3], col[1], y + 20, 16.5, 800, '#fff');
      });
    },
  },
  {
    key: 'due',
    label: 'Due from factories',
    h: 76,
    draw(g, w, h) {
      base(g, w, h, '#ffffff');
      g.save();
      rr(g, 0, 0, w, h, 16);
      g.clip();
      g.fillStyle = '#f5a01a';
      g.fillRect(0, 0, 4.5, h);
      g.restore();
      iconBox(g, 18, 17, 42, '#fff1da', ICON.note);
      text(g, 'Due from factories', 72, 33, 12, 500, '#475569');
      text(g, '₹7,92,700', 72, 58, 22, 800, '#0b1a40');
      text(g, 'Factories →', w - 16, 44, 13, 700, '#1e46a8', 'right');
    },
  },
  {
    key: 'vehicles',
    label: 'Vehicles and drivers',
    h: 104,
    draw(g, w) {
      base(g, w, 104, '#ffffff');
      text(g, 'Vehicles and drivers', 16, 29, 14.5, 700, '#0b1a40');
      iconBox(g, 16, 48, 40, '#eaf0ff', ICON.truck);
      text(g, '11', 66, 66, 21, 800, '#0b1a40');
      text(g, 'Active vehicles', 66, 85, 11.5, 500, '#475569');
      iconBox(g, 182, 48, 40, '#eaf0ff', ICON.id);
      text(g, '12', 232, 66, 21, 800, '#0b1a40');
      text(g, 'Active drivers', 232, 85, 11.5, 500, '#475569');
    },
  },
  {
    key: 'costs',
    label: 'Costs and payments',
    h: 238,
    draw(g, w, h) {
      base(g, w, h, '#f4f7fd');
      text(g, 'Costs and payments', 16, 29, 14.5, 700, '#0b1a40');
      const tw = (w - 32 - 10) / 2;
      const th = 88;
      const tiles = [
        ['Diesel', '₹9,15,071.84', ICON.fuel],
        ['Repairs', '₹1,29,560', ICON.wrench],
        ['Tyres cost', '₹0', ICON.tyre],
        ['Loading', '₹44,500', ICON.box],
      ];
      tiles.forEach((t, i) => {
        const x = 16 + (i % 2) * (tw + 10);
        const y = 44 + Math.floor(i / 2) * (th + 10);
        rr(g, x, y, tw, th, 13);
        g.fillStyle = '#ffffff';
        g.fill();
        g.strokeStyle = 'rgba(15,44,110,0.09)';
        g.lineWidth = 1;
        g.stroke();
        iconBox(g, x + 12, y + 12, 34, '#eaf0ff', (c) => {
          c.scale(0.85, 0.85);
          t[2](c);
        });
        text(g, t[0], x + 12, y + 62, 11.5, 500, '#475569');
        text(g, t[1], x + 12, y + 80, 16, 800, '#0b1a40');
      });
    },
  },
];

const PILL_TEXT = ['Profit this month', 'Money still to collect', 'Your lorries & drivers', 'Where the money went'];

/* ------------------------------------------------------------------ */
/* main                                                                */
/* ------------------------------------------------------------------ */
function start3D() {
  const canvas = document.getElementById('gl');
  const story = document.querySelector('.story');
  const pillsEl = document.querySelector('.pills');
  const barEl = document.querySelector('.bar i');
  const hintEl = document.querySelector('.hint');
  const railBtns = [...document.querySelectorAll('.rail button')];

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-5, 7, 7);
  const rim = new THREE.DirectionalLight(0x8fb0ff, 3);
  rim.position.set(7, 2, -5);
  const warm = new THREE.PointLight(0xf5a01a, 22, 30);
  warm.position.set(-4, -5, 4);
  scene.add(key, rim, warm, new THREE.AmbientLight(0x31406a, 0.7));

  /* ---------- phone ---------- */
  const PW = 3.56;
  const PH = 6.2;
  const SW = 3.3;
  const SH = (SW * 16) / 9;
  const DEPTH = 0.3;
  const BEV = 0.07;
  const FRONT = DEPTH / 2 + BEV;

  const rig = new THREE.Group();
  const phone = new THREE.Group();
  rig.add(phone);
  scene.add(rig);

  const bodyGeo = new THREE.ExtrudeGeometry(roundedShape(PW - BEV * 2, PH - BEV * 2, 0.5 - BEV), {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: BEV,
    bevelSize: BEV,
    bevelSegments: 8,
    curveSegments: 32,
  });
  bodyGeo.translate(0, 0, -DEPTH / 2);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x05070e,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: 0xa7b4d6,
    metalness: 1,
    roughness: 0.26,
    envMapIntensity: 1.3,
    clearcoat: 0.4,
  });
  phone.add(new THREE.Mesh(bodyGeo, [glassMat, metalMat]));

  // side buttons
  const btnGeo = new THREE.BoxGeometry(0.06, 0.62, 0.12);
  const b1 = new THREE.Mesh(btnGeo, metalMat);
  b1.position.set(PW / 2 + 0.02, 1.2, 0);
  const b2 = b1.clone();
  b2.position.set(-PW / 2 - 0.02, 1.5, 0);
  b2.scale.y = 0.6;
  const b3 = b2.clone();
  b3.position.y = 0.85;
  phone.add(b1, b2, b3);

  // screen
  const screenGeo = planeUV(new THREE.ShapeGeometry(roundedShape(SW, SH, 0.36), 24), SW, SH);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.z = FRONT + 0.002;
  phone.add(screen);

  // island
  const island = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedShape(0.78, 0.2, 0.1), 12),
    new THREE.MeshBasicMaterial({ color: 0x020308 }),
  );
  island.position.set(0, SH / 2 - 0.2, FRONT + 0.004);
  phone.add(island);

  // glass sheen
  const sc = document.createElement('canvas');
  sc.width = 512;
  sc.height = 512;
  {
    const g = sc.getContext('2d');
    const lg = g.createLinearGradient(0, 0, 512, 512);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.42, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    lg.addColorStop(0.56, 'rgba(255,255,255,0.12)');
    lg.addColorStop(0.7, 'rgba(255,255,255,0)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg;
    g.fillRect(0, 0, 512, 512);
  }
  const sheenTex = new THREE.CanvasTexture(sc);
  sheenTex.wrapS = THREE.ClampToEdgeWrapping;
  const sheenMat = new THREE.MeshBasicMaterial({
    map: sheenTex,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sheen = new THREE.Mesh(screenGeo, sheenMat);
  sheen.position.z = FRONT + 0.006;
  phone.add(sheen);

  // back panel with brand
  const bc = document.createElement('canvas');
  bc.width = 640;
  bc.height = 1114;
  {
    const g = bc.getContext('2d');
    const lg = g.createLinearGradient(0, 0, 640, 1114);
    lg.addColorStop(0, '#1b3c8e');
    lg.addColorStop(1, '#0b1f55');
    g.fillStyle = lg;
    g.fillRect(0, 0, 640, 1114);
    const rg = g.createRadialGradient(420, 300, 10, 420, 300, 700);
    rg.addColorStop(0, 'rgba(120,160,255,0.25)');
    rg.addColorStop(1, 'rgba(120,160,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 640, 1114);
    g.save();
    g.translate(320, 600);
    rr(g, -60, -60, 120, 120, 34);
    g.fillStyle = 'rgba(255,255,255,0.1)';
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(-34, -27);
    g.lineTo(-16, -27);
    g.lineTo(0, 17);
    g.lineTo(16, -27);
    g.lineTo(34, -27);
    g.lineTo(10, 33);
    g.lineTo(-10, 33);
    g.closePath();
    g.fill();
    g.fillStyle = '#f5a01a';
    g.beginPath();
    g.arc(38, 36, 10, 0, TAU);
    g.fill();
    g.restore();
    g.font = `700 40px ${F}`;
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.textAlign = 'center';
    g.fillText('Vahan', 320, 740);
    g.font = `500 22px ${F}`;
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.fillText('by Tejoratech', 320, 778);
  }
  const backTex = new THREE.CanvasTexture(bc);
  backTex.colorSpace = THREE.SRGBColorSpace;
  backTex.anisotropy = maxAniso;
  const backGeo = planeUV(new THREE.ShapeGeometry(roundedShape(PW - 0.1, PH - 0.1, 0.46), 24), PW - 0.1, PH - 0.1);
  const back = new THREE.Mesh(
    backGeo,
    new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.35,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
  );
  back.rotation.y = Math.PI;
  back.position.z = -FRONT - 0.002;
  phone.add(back);

  // camera bump
  const bumpGeo = new THREE.ExtrudeGeometry(roundedShape(1.2, 1.2, 0.3), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 16,
  });
  const bump = new THREE.Mesh(bumpGeo, [glassMat, metalMat]);
  bump.position.set(PW / 2 - 0.85, PH / 2 - 0.85, -FRONT - 0.05);
  bump.rotation.y = Math.PI;
  phone.add(bump);
  const lensGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 32);
  lensGeo.rotateX(Math.PI / 2);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0d18, metalness: 0.6, roughness: 0.1, clearcoat: 1 });
  [
    [0.22, 0.22],
    [-0.22, -0.22],
  ].forEach(([dx, dy]) => {
    const l = new THREE.Mesh(lensGeo, lensMat);
    l.position.set(PW / 2 - 0.85 - dx, PH / 2 - 0.85 + dy, -FRONT - 0.15);
    phone.add(l);
  });

  /* ---------- glow behind ---------- */
  const gc = document.createElement('canvas');
  gc.width = gc.height = 256;
  {
    const g = gc.getContext('2d');
    const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    rg.addColorStop(0, 'rgba(70,120,255,0.55)');
    rg.addColorStop(0.4, 'rgba(47,95,208,0.18)');
    rg.addColorStop(1, 'rgba(47,95,208,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 256, 256);
  }
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(gc),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.8,
    }),
  );
  glow.position.z = -3.5;
  scene.add(glow);

  // floating dust
  const dust = (() => {
    const n = 140;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dc = document.createElement('canvas');
    dc.width = dc.height = 64;
    const g = dc.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.07,
        map: new THREE.CanvasTexture(dc),
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0x9fb8ff,
      }),
    );
  })();
  scene.add(dust);

  /* ---------- layer cards ---------- */
  // flat = where the card sits on the screen; out = exploded position (phone-local)
  const FLAT_Y = [1.38, -0.1, -0.92, -2.12];
  const OUT = [
    [0.0, 2.25, 2.3],
    [0.0, 0.62, 1.7],
    [0.0, -0.5, 1.1],
    [0.0, -2.25, 0.55],
  ];
  const layers = new THREE.Group();
  phone.add(layers);
  const cards = CARDS.map((c, i) => {
    const cv = document.createElement('canvas');
    cv.width = Math.round((CARD_W + PAD * 2) * DP);
    cv.height = Math.round((c.h + PAD * 2) * DP);
    const g = cv.getContext('2d');
    g.scale(DP, DP);
    g.translate(PAD, PAD);
    c.draw(g, CARD_W, c.h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
      opacity: 0,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry((CARD_W + PAD * 2) * UNIT, (c.h + PAD * 2) * UNIT), mat);
    mesh.visible = false;
    layers.add(mesh);
    const pill = document.createElement('div');
    pill.className = 'pill';
    pill.innerHTML = `<b>${i + 1}</b><span>${PILL_TEXT[i]}</span>`;
    pillsEl.appendChild(pill);
    return { mesh, mat, pill, w: CARD_W * UNIT, h: c.h * UNIT, flat: new THREE.Vector3(0, FLAT_Y[i], FRONT + 0.02), out: new THREE.Vector3(...OUT[i]) };
  });

  /* ---------- videos ---------- */
  const loader = new THREE.TextureLoader();
  const clips = ['home', 'diesel', 'driver', 'reports', 'telugu'];
  const media = clips.map((name) => {
    const v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('muted', '');
    v.preload = 'auto';
    const m = { v, ready: false };
    v.addEventListener('loadeddata', () => (m.ready = true));
    v.addEventListener('error', () => (m.ready = false));
    v.src = `../v/${name}.mp4`;
    m.vt = new THREE.VideoTexture(v);
    m.vt.colorSpace = THREE.SRGBColorSpace;
    m.pt = loader.load(`../p/${name}.jpg`);
    m.pt.colorSpace = THREE.SRGBColorSpace;
    m.pt.anisotropy = maxAniso;
    return m;
  });
  let vidIdx = -1;
  const playVid = (i) => {
    media.forEach((m, j) => {
      if (j === i) m.v.play().catch(() => {});
      else if (!m.v.paused) m.v.pause();
    });
  };

  /* ---------- keyframes ---------- */
  // rotY/rotX: phone rotation. az/el: camera orbit (world). t: look-at (phone-local).
  // fr: [width, height] in world units that must fit the free area. ex: explode 0..1.
  // dim: per-card visibility weight. lift: per-card extra forward offset. idle: float amount.
  const focus = (i, fr) => {
    const o = OUT[i];
    const dim = [0, 0, 0, 0];
    dim[i] = 1;
    const lift = [0, 0, 0, 0];
    lift[i] = 0.55;
    return { rotY: -0.62, rotX: 0.03, az: -0.5, el: 0.06, t: [o[0], o[1], o[2] + 0.55], fr, ex: 1, dim, lift, idle: 0.15 };
  };
  const one = [1, 1, 1, 1];
  const zero = [0, 0, 0, 0];
  const K = [
    { rotY: -0.42, rotX: 0.08, az: 0.06, el: 0.06, t: [0, 0, 0], fr: [4.3, 7.3], ex: 0, dim: one, lift: zero, idle: 1 },
    { rotY: 0.0, rotX: 0.0, az: 0.0, el: 0.0, t: [0, 0, 0], fr: [4.0, 6.9], ex: 0, dim: one, lift: zero, idle: 0.35 },
    { rotY: -0.62, rotX: 0.05, az: 0.32, el: 0.14, t: [0.0, 0.05, 1.3], fr: [6.0, 7.9], ex: 1, dim: one, lift: zero, idle: 0.3 },
    focus(0, [3.9, 2.9]),
    focus(1, [3.9, 2.0]),
    focus(2, [3.9, 2.2]),
    focus(3, [3.9, 2.95]),
    { rotY: 0.0, rotX: 0.02, az: -0.12, el: 0.04, t: [0, 0, 0], fr: [4.2, 7.1], ex: 0, dim: one, lift: zero, idle: 0.4 },
    { rotY: TAU - 0.22, rotX: 0.04, az: 0.0, el: 0.04, t: [0, 0, 0], fr: [4.2, 7.1], ex: 0, dim: one, lift: zero, idle: 0.5 },
    { rotY: 2 * TAU + 0.22, rotX: 0.04, az: 0.0, el: 0.04, t: [0, 0, 0], fr: [4.2, 7.1], ex: 0, dim: one, lift: zero, idle: 0.5 },
    { rotY: 3 * TAU - 0.22, rotX: 0.04, az: 0.0, el: 0.04, t: [0, 0, 0], fr: [4.2, 7.1], ex: 0, dim: one, lift: zero, idle: 0.5 },
    { rotY: 4 * TAU + 0.22, rotX: 0.05, az: 0.0, el: 0.05, t: [0, 0, 0], fr: [4.2, 7.1], ex: 0, dim: one, lift: zero, idle: 0.6 },
  ];
  if (K.length !== N) console.warn('keyframe count mismatch', K.length, N);
  const pack = (k) => [k.rotY, k.rotX, k.az, k.el, ...k.t, ...k.fr, k.ex, ...k.dim, ...k.lift, k.idle];
  const KP = K.map(pack);
  const cur = KP[0].slice();
  const tgt = KP[0].slice();

  const sample = (s) => {
    const i = Math.min(N - 2, Math.max(0, Math.floor(s)));
    const f = clamp(s - i);
    const t = ease(smooth(0.18, 0.84, f));
    const a = KP[i];
    const b = KP[i + 1];
    for (let j = 0; j < a.length; j++) tgt[j] = a[j] + (b[j] - a[j]) * t;
  };

  /* ---------- layout ---------- */
  let W = 1;
  let H = 1;
  let mobile = false;
  let region = { x0: 0.42, x1: 0.97, y0: 0.09, y1: 0.95 };
  function resize() {
    W = canvas.clientWidth || innerWidth;
    H = canvas.clientHeight || innerHeight;
    mobile = W < 761;
    const pr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    if (mobile) region = { x0: 0.04, x1: 0.96, y0: 0.085, y1: H > 700 ? 0.55 : 0.5 };
    else if (W < 1100) region = { x0: 0.47, x1: 0.98, y0: 0.09, y1: 0.9 };
    else region = { x0: 0.42, x1: 0.97, y0: 0.09, y1: 0.9 };
    const cx = (region.x0 + region.x1) / 2;
    const cy = (region.y0 + region.y1) / 2;
    camera.setViewOffset(W, H, -(cx - 0.5) * W, -(cy - 0.5) * H, W, H);
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  /* ---------- scroll ---------- */
  let s = 0;
  const readScroll = () => {
    const r = story.getBoundingClientRect();
    const total = story.offsetHeight - innerHeight;
    s = clamp(-r.top / total) * (N - 1);
  };
  readScroll();
  addEventListener('scroll', readScroll, { passive: true });
  railBtns.forEach((b) =>
    b.addEventListener('click', () => {
      const total = story.offsetHeight - innerHeight;
      const step = Number(b.dataset.go);
      scrollTo({ top: story.offsetTop + (step / (N - 1)) * total, behavior: 'smooth' });
    }),
  );

  let mx = 0;
  let my = 0;
  addEventListener('pointermove', (e) => {
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
  });
  let pmx = 0;
  let pmy = 0;

  /* ---------- caption state ---------- */
  let active = -1;
  function updateCaptions() {
    const i = Math.min(N - 2, Math.floor(s));
    const f = s - i;
    const a = s >= N - 1 ? N - 1 : f < 0.5 ? i : i + 1;
    if (a !== active) {
      active = a;
      caps.forEach((c, j) => c.classList.toggle('on', j === a));
      const ch = caps[a].dataset.ch;
      railBtns.forEach((b) => b.classList.toggle('on', b.dataset.ch === ch));
    }
    if (barEl) barEl.style.transform = `scaleX(${(s / (N - 1)).toFixed(4)})`;
    if (hintEl) hintEl.style.opacity = s > 0.12 ? '0' : '1';
  }

  /* ---------- frame ---------- */
  const v3 = new THREE.Vector3();
  const look = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  function update(dt, time) {
    sample(s);
    const k = 1 - Math.exp(-dt * 4.2);
    for (let j = 0; j < cur.length; j++) cur[j] += (tgt[j] - cur[j]) * k;
    const [rotY, rotX, az, el, tx, ty, tz, fw, fh, ex] = cur;
    const dim = cur.slice(10, 14);
    const lift = cur.slice(14, 18);
    const idle = cur[18];

    pmx += (mx - pmx) * Math.min(1, dt * 3);
    pmy += (my - pmy) * Math.min(1, dt * 3);

    rig.position.y = Math.sin(time * 0.9) * 0.07 * idle;
    phone.rotation.set(
      rotX + Math.sin(time * 0.6) * 0.02 * idle + pmy * 0.05 * idle,
      rotY + Math.sin(time * 0.45) * 0.06 * idle + pmx * 0.12 * idle,
      Math.sin(time * 0.7) * 0.012 * idle,
    );
    rig.updateMatrixWorld(true);

    // cards
    cards.forEach((c, i) => {
      const e = ease(clamp((ex - i * 0.06) / 0.82));
      c.mesh.position.lerpVectors(c.flat, c.out, e);
      c.mesh.position.z += lift[i];
      c.mesh.scale.setScalar(0.97 + 0.03 * e);
      const appear = smooth(0.04, 0.28, ex);
      c.mat.opacity = appear * dim[i] * dim[i];
      c.mesh.visible = appear > 0.002;
    });
    const focusAmt = 1 - Math.min(...dim);
    screenMat.color.setScalar(1 - 0.72 * clamp(ex * 1.4) - 0.18 * focusAmt);

    // video choice (swap happens while the back faces the camera)
    const want = clamp(Math.round(rotY / TAU), 0, clips.length - 1);
    if (want !== vidIdx) {
      vidIdx = want;
      playVid(want);
    }
    const m = media[vidIdx];
    const map = m.ready ? m.vt : m.pt;
    if (screenMat.map !== map) {
      screenMat.map = map;
      screenMat.needsUpdate = true;
    }

    // camera
    look.set(tx, ty, tz);
    phone.localToWorld(look);
    const rw = region.x1 - region.x0;
    const rh = region.y1 - region.y0;
    const d = Math.max(fh / (2 * tanH * rh), fw / (2 * tanH * camera.aspect * rw));
    const azm = az + pmx * 0.05 * idle;
    camera.position.set(
      look.x + d * Math.sin(azm) * Math.cos(el),
      look.y + d * Math.sin(el),
      look.z + d * Math.cos(azm) * Math.cos(el),
    );
    camera.lookAt(look);
    camera.updateMatrixWorld();

    glow.position.set(look.x * 0.6, look.y * 0.6, -3.5);
    glow.lookAt(camera.position);
    dust.rotation.y = time * 0.01;
    dust.position.y = Math.sin(time * 0.2) * 0.2;

    // sheen sweeps as the phone turns
    const facing = phone.rotation.y - azm;
    sheenTex.offset.set(Math.sin(facing) * 0.9 - 0.1, 0);
    sheenMat.opacity = (0.1 + 0.25 * Math.abs(Math.sin(facing))) * (1 - 0.6 * ex);

    // labels
    cards.forEach((c, i) => {
      const op = smooth(0.75, 1, ex) * clamp((dim[i] - 0.45) / 0.5);
      if (op < 0.01) {
        if (c.pill.style.opacity !== '0') c.pill.style.opacity = '0';
        return;
      }
      // overview: pill sits left of each card; focus: above the card's top-left corner
      const overview = Math.min(...dim) > 0.5;
      if (overview) corner.set(-c.w / 2, 0, 0);
      else corner.set(-c.w / 2, c.h / 2, 0);
      c.mesh.localToWorld(corner);
      corner.project(camera);
      let x = (corner.x * 0.5 + 0.5) * W;
      let y = (-corner.y * 0.5 + 0.5) * H;
      let tf;
      if (overview && mobile) tf = 'translate(-50%, -50%)';
      else if (overview) tf = 'translate(calc(-100% - 18px), -50%)';
      else {
        y -= 8;
        x = clamp(x, 8, W - c.pill.offsetWidth - 8);
        tf = 'translateY(-100%)';
      }
      c.pill.classList.toggle('badge', overview && mobile);
      c.pill.classList.toggle('side', overview && !mobile);
      c.pill.style.opacity = op.toFixed(3);
      c.pill.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${tf}`;
    });
  }

  let raf = 0;
  let last = performance.now();
  let inView = true;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateCaptions();
    update(dt, now / 1000);
    renderer.render(scene, camera);
  }
  function play() {
    if (raf || document.hidden || !inView) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
    if (vidIdx >= 0) playVid(vidIdx);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    media.forEach((m) => m.v.pause());
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) play();
    else stop();
  }).observe(story);

  // jump straight to the scroll position on load (no fly-in from step 0)
  sample(s);
  for (let j = 0; j < cur.length; j++) cur[j] = tgt[j];
  root.classList.add('gl');
  play();
}

/* boot (after all module constants are initialised) */
if (reduce || !glOK()) {
  goStatic();
} else {
  try {
    start3D();
  } catch (e) {
    console.warn('3D unavailable, showing static page', e);
    goStatic();
  }
}
