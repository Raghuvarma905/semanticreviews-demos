import * as THREE from '../lib/three.module.min.js';

/* =========================================================================
   Vahan concept #2 — "From the register to your phone"
   ========================================================================= */

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

const HAND =
  "'Bradley Hand','Segoe Print','Noteworthy','Marker Felt','Chalkboard SE','Comic Sans MS',cursive";
const SANS =
  "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Telugu','Telugu Sangam MN',sans-serif";

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------------- data */

const ENTRIES = [
  {
    label: 'Lorry 07 · Rent (factory)',
    amt: '₹14,500',
    value: 14500,
    card: { title: 'Trip rent · Lorry 07', sub: '12 Nov · from factory', amt: '+ ₹14,500', kind: 'in' },
    live: 'Rent ₹14,500 is saved as income for Lorry 07.',
  },
  {
    label: 'Diesel',
    amt: '₹7,500',
    value: -7500,
    card: { title: 'Diesel', sub: '12 Nov · Lorry 07', amt: '− ₹7,500', kind: 'out' },
    live: 'Diesel ₹7,500 is saved as a cost of this trip.',
  },
  {
    label: 'Toll',
    amt: '₹860',
    value: -860,
    card: { title: 'Toll', sub: '12 Nov · Lorry 07', amt: '− ₹860', kind: 'out' },
    live: 'Toll ₹860 is taken out too. Vahan does the subtraction.',
  },
  {
    label: 'Driver advance (Ravi)',
    amt: '₹2,000',
    value: 0,
    card: { title: 'Driver advance · Ravi', sub: 'Saved in Ravi’s account', amt: '₹2,000', kind: 'drv' },
    live: 'Driver advance ₹2,000 goes to Ravi’s account, so you always know what he owes.',
  },
];
const ENTRY_ROWS = [1, 2, 3, 4];

const PAGES = {
  L: { seed: 3, date: '7 Nov · Lorry 03', rows: [['Trip rent', '₹12,800'], ['Diesel', '₹6,400'], ['Loading hamali', '₹600'], ['Toll', '₹720']], total: ['5,080'], notes: ['Lorry 11 tyre ₹9,200 — paid half'] },
  F1: { seed: 5, date: '8 Nov · Lorry 07', rows: [['Rent (factory)', '₹15,200'], ['Diesel', '₹8,100'], ['Toll', '₹860'], ['Driver food', '₹300']], total: ['5,940'], notes: ['ask Ravi — 2 receipts missing'] },
  B1: { seed: 7, date: '9 Nov · Lorry 09', rows: [['Rent', '₹11,500'], ['Diesel', '₹5,900'], ['Puncture', '₹350']], total: ['5,250', '5,520'], notes: ['factory due ₹42,000 ??', 'check with munshi'] },
  F2: { seed: 9, date: '10 Nov · Lorry 03', rows: [['Rent', '₹13,000'], ['Diesel', '₹6,850'], ['Toll', '₹640']], total: ['5,510'], notes: ['FC renewal — Dec?'] },
  B2: { seed: 11, date: '11 Nov · Lorry 11', rows: [['Rent', '₹14,000'], ['Diesel', '₹7,200'], ['Tyre', '₹1,200'], ['Toll', '₹780']], total: ['4,820', '4,280'], notes: ['carry forward → next page'] },
  R: { seed: 13, date: '12 Nov', rows: [], totalRow: 6, total: ['6,140', '6,410'], notes: ['tyre check Monday', 'factory: 3 trips pending'], stain: true },
};

/* ------------------------------------------------- register page drawing */

const CW = 1024;
const PAGE_W = 2.0;
const PAGE_H = 2.8;
const CH = Math.round((CW * PAGE_H) / PAGE_W);
const ROW0 = 210;
const ROWH = 96;
const EH = 110; // entry strip height (canvas px)
const lineY = (k) => ROW0 + k * ROWH;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawPaper(ctx, seed, side) {
  const r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, CW, CH);
  g.addColorStop(0, '#f4e7c9');
  g.addColorStop(1, '#ecdab2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CW, CH);
  // aged edges
  const v = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.35, CW / 2, CH / 2, CW * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(140,96,40,0.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, CW, CH);
  // fibres / speckles
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = `rgba(${90 + r() * 60},${60 + r() * 40},${20 + r() * 30},${0.03 + r() * 0.06})`;
    ctx.fillRect(r() * CW, r() * CH, 1 + r() * 2, 1 + r() * 2);
  }
  // ruled lines
  ctx.strokeStyle = 'rgba(70,110,175,0.32)';
  ctx.lineWidth = 2;
  for (let k = 0; lineY(k) < CH - 70; k++) {
    ctx.beginPath();
    ctx.moveTo(0, lineY(k));
    ctx.lineTo(CW, lineY(k));
    ctx.stroke();
  }
  // margins (red)
  const left = side === 'R' ? 150 : 110;
  const amtCol = side === 'R' ? 720 : 680;
  ctx.strokeStyle = 'rgba(196,60,50,0.5)';
  ctx.lineWidth = 2.5;
  for (const x of [left, left + 8, amtCol]) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, CH - 40);
    ctx.stroke();
  }
  // gutter shade
  const gx = side === 'R' ? 0 : CW;
  const gs = ctx.createLinearGradient(gx, 0, side === 'R' ? 160 : CW - 160, 0);
  gs.addColorStop(0, 'rgba(70,45,15,0.38)');
  gs.addColorStop(1, 'rgba(70,45,15,0)');
  ctx.fillStyle = gs;
  ctx.fillRect(side === 'R' ? 0 : CW - 160, 0, 160, CH);
  return { left: left + 26, amtR: side === 'R' ? CW - 64 : CW - 110 };
}

function hand(ctx, text, x, y, opt = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opt.rot || 0);
  ctx.font = `${opt.weight || 600} ${opt.size || 50}px ${HAND}`;
  ctx.fillStyle = opt.color || 'rgba(24,38,110,0.92)';
  ctx.textAlign = opt.align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 0, 0);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

function strike(ctx, x0, x1, y, color = 'rgba(24,38,110,0.85)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0 - 6, y - 12);
  ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, y - 22, x0 + (x1 - x0) * 0.7, y - 6, x1 + 8, y - 18);
  ctx.moveTo(x0 - 4, y - 24);
  ctx.lineTo(x1 + 6, y - 8);
  ctx.stroke();
  ctx.restore();
}

function coffeeStain(ctx, x, y, rad) {
  ctx.save();
  const f = ctx.createRadialGradient(x, y, rad * 0.2, x, y, rad);
  f.addColorStop(0, 'rgba(150,95,35,0.07)');
  f.addColorStop(0.85, 'rgba(140,85,30,0.13)');
  f.addColorStop(1, 'rgba(120,70,20,0)');
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(115,65,20,${0.18 - i * 0.03})`;
    ctx.lineWidth = 6 - i;
    ctx.beginPath();
    ctx.ellipse(x + i * 1.5, y - i, rad * (0.92 - i * 0.012), rad * (0.88 - i * 0.01), 0.2, 0.3 + i * 0.4, Math.PI * 2 - 0.2 + i * 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(120,70,20,0.15)';
  ctx.beginPath();
  ctx.arc(x + rad * 1.05, y + rad * 0.5, 9, 0, Math.PI * 2);
  ctx.arc(x - rad * 0.4, y + rad * 1.1, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEntryInto(ctx, e, baseline, m, r) {
  hand(ctx, e.label, m.left, baseline, { rot: (r() - 0.5) * 0.02 });
  hand(ctx, e.amt, m.amtR, baseline, { align: 'right', rot: (r() - 0.5) * 0.02 });
}

function drawPage(key, side, withEntries = false) {
  const spec = PAGES[key];
  const c = mkCanvas(CW, CH);
  const ctx = c.getContext('2d');
  const r = rng(spec.seed * 31);
  const m = drawPaper(ctx, spec.seed, side);
  if (spec.stain) coffeeStain(ctx, CW - 230, 330, 118);
  // header
  hand(ctx, spec.date, m.left, lineY(0) - 26, { size: 60, weight: 700, rot: -0.01 });
  ctx.strokeStyle = 'rgba(24,38,110,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(m.left, lineY(0) - 12);
  ctx.lineTo(m.left + 380, lineY(0) - 16);
  ctx.stroke();
  spec.rows.forEach(([label, amt], i) => {
    const y = lineY(i + 1) - 20;
    hand(ctx, label, m.left, y, { rot: (r() - 0.5) * 0.025 });
    hand(ctx, amt, m.amtR, y, { align: 'right', rot: (r() - 0.5) * 0.02 });
  });
  if (withEntries) {
    ENTRIES.forEach((e, i) => drawEntryInto(ctx, e, lineY(ENTRY_ROWS[i]) - 20, m, rng(100 + i)));
  }
  // total
  const tr = spec.totalRow || spec.rows.length + 2;
  const ty = lineY(tr) - 20;
  ctx.strokeStyle = 'rgba(24,38,110,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(m.amtR - 220, lineY(tr - 1) + 10);
  ctx.lineTo(m.amtR + 6, lineY(tr - 1) + 6);
  ctx.stroke();
  hand(ctx, 'Total', m.left, ty, { weight: 700 });
  const [right, wrong] = spec.total;
  let ax = m.amtR;
  if (wrong) {
    const ww = hand(ctx, wrong, m.amtR - 200, ty, { align: 'right' });
    strike(ctx, m.amtR - 200 - ww, m.amtR - 200, ty);
    ax = m.amtR;
  }
  const rw = hand(ctx, right, ax, ty, { align: 'right', color: 'rgba(170,40,35,0.92)', weight: 700 });
  ctx.save();
  ctx.strokeStyle = 'rgba(180,45,40,0.75)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(ax - rw / 2, ty - 16, rw / 2 + 26, 40, -0.05, 0.2, Math.PI * 2 + 0.05);
  ctx.stroke();
  ctx.restore();
  // pencil notes
  (spec.notes || []).forEach((n, i) => {
    hand(ctx, n, m.left + 10, lineY(tr + 2 + i) - 22, { size: 42, color: 'rgba(70,70,78,0.7)', weight: 500, rot: -0.025 });
  });
  if (key === 'R') {
    // a doodled sum in the margin, the way owners check their maths
    hand(ctx, '14500', m.amtR - 40, lineY(tr + 5) - 20, { size: 38, color: 'rgba(70,70,78,0.6)', align: 'right', weight: 500 });
    hand(ctx, '−8360', m.amtR - 40, lineY(tr + 6) - 26, { size: 38, color: 'rgba(70,70,78,0.6)', align: 'right', weight: 500 });
  }
  return c;
}

function drawEntryStrip(i) {
  const c = mkCanvas(CW, EH);
  const ctx = c.getContext('2d');
  const m = { left: 150 + 26, amtR: CW - 64 };
  drawEntryInto(ctx, ENTRIES[i], EH - 26, m, rng(100 + i));
  return c;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCard(i) {
  const W = 1024;
  const H = 246;
  const c = mkCanvas(W, H);
  const ctx = c.getContext('2d');
  const d = ENTRIES[i].card;
  const accent = d.kind === 'in' ? '#2f5fd0' : d.kind === 'out' ? '#f5a01a' : '#6b7fb3';
  ctx.shadowColor = 'rgba(5,15,45,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, 14, 10, W - 28, H - 34, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // icon
  ctx.fillStyle = accent;
  roundRect(ctx, 52, 52, 118, 118, 30);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `800 64px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(d.kind === 'in' ? '₹' : d.kind === 'out' ? '−' : 'D', 111, 114);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0b1a40';
  ctx.font = `700 56px ${SANS}`;
  ctx.fillText(d.title, 200, 104);
  ctx.fillStyle = '#5b6a90';
  ctx.font = `500 40px ${SANS}`;
  ctx.fillText(d.sub, 200, 160);
  ctx.textAlign = 'right';
  ctx.fillStyle = d.kind === 'in' ? '#1e46a8' : d.kind === 'out' ? '#c97a00' : '#40507a';
  ctx.font = `800 60px ${SANS}`;
  ctx.fillText(d.amt, W - 56, 132);
  return c;
}

function drawTile(kind) {
  const W = 1024;
  const H = 330;
  const c = mkCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, 20, 16, W - 40, H - 48, 48);
  ctx.fillStyle = kind === 'te' ? '#0f2c6e' : '#ffffff';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  if (kind === 'excel') {
    ctx.fillStyle = '#1d7a45';
    roundRect(ctx, 64, 64, 150, 150, 30);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 6;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(92, 96 + k * 30);
      ctx.lineTo(186, 96 + k * 30);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(130, 90);
    ctx.lineTo(130, 190);
    ctx.stroke();
    text(ctx, 'Lorry 07 · Nov report', 250, 128, 58, 700, '#0b1a40');
    text(ctx, 'Downloaded to Excel', 250, 196, 44, 500, '#4b5a80');
  } else if (kind === 'wa') {
    ctx.fillStyle = '#25a35a';
    ctx.beginPath();
    ctx.arc(139, 139, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    roundRect(ctx, 96, 104, 88, 60, 16);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(110, 160);
    ctx.lineTo(100, 186);
    ctx.lineTo(132, 162);
    ctx.fill();
    text(ctx, 'Sent on WhatsApp', 250, 128, 58, 700, '#0b1a40');
    text(ctx, 'To your partner or accountant', 250, 196, 44, 500, '#4b5a80');
  } else {
    text(ctx, 'లారీలు రోడ్డు మీద.', 70, 128, 66, 700, '#ffd28a');
    text(ctx, 'లెక్కలు మీ ఫోన్‌లో.', 70, 220, 66, 700, '#ffffff');
  }
  return c;
}
function text(ctx, s, x, y, size, weight, color) {
  ctx.font = `${weight} ${size}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.fillText(s, x, y);
}

/* ------------------------------------------------------------ captions */

const story = $('#story');
const caps = [...document.querySelectorAll('.cap')];
const ranges = caps.map((c) => c.dataset.range.split(',').map(Number));
const ledgerRows = [...document.querySelectorAll('#ledger li')];
const advRow = $('.lg-adv');
const profitEl = $('#profit');
const liveEl = $('#live');
const bar = $('#bar');
const header = $('#top');

function storyProgress() {
  const total = story.offsetHeight - innerHeight;
  return clamp(-story.getBoundingClientRect().top / total);
}

let lastLive = -2;
let lastProfit = -1;
const rowState = [false, false, false, false];
function updateUI(p, lands) {
  caps.forEach((c, i) => c.classList.toggle('on', p >= ranges[i][0] && p < ranges[i][1]));
  bar.style.width = (p * 100).toFixed(2) + '%';
  let profit = 0;
  lands.forEach((l, i) => {
    profit += ENTRIES[i].value * l;
    const on = l > 0.5;
    if (on !== rowState[i]) {
      rowState[i] = on;
      const el = i < 3 ? ledgerRows[i] : advRow;
      el.classList.toggle('on', on);
      if (on && el.animate) el.animate([{ background: 'rgba(245,160,26,0.28)' }, { background: 'transparent' }], { duration: 700 });
    }
  });
  const rp = Math.round(profit);
  if (rp !== lastProfit) {
    lastProfit = rp;
    profitEl.textContent = inr(rp);
  }
  // live sentence: which entry is moving right now
  let cur = -1;
  ENTRY_T.forEach(([s], i) => {
    if (p >= s - 0.004) cur = i;
  });
  if (cur !== lastLive) {
    lastLive = cur;
    liveEl.textContent = cur < 0 ? 'Watch each line leave the page and go into Vahan.' : `${cur + 1} of 4 · ${ENTRIES[cur].live}`;
  }
}
addEventListener(
  'scroll',
  () => header.classList.toggle('solid', scrollY > story.offsetHeight - innerHeight * 1.05),
  { passive: true },
);

// entry timing in story progress
const ENTRY_T = ENTRIES.map((_, i) => [0.312 + i * 0.058, 0.312 + i * 0.058 + 0.07]);

/* -------------------------------------------------------- static mode */

function initStatic(noGL) {
  document.documentElement.classList.add('static');
  if (noGL) $('#glNote').hidden = false;
  for (const cap of caps) {
    const fig = cap.querySelector('.fig');
    const kind = cap.dataset.fig;
    if (!fig || !kind) continue;
    if (kind === 'register' || kind === 'pages') {
      const left = drawPage(kind === 'register' ? 'B2' : 'L', 'L');
      const right = drawPage(kind === 'register' ? 'R' : 'F1', 'R', kind === 'register');
      const both = mkCanvas(CW * 2, CH);
      const ctx = both.getContext('2d');
      ctx.drawImage(left, 0, 0);
      ctx.drawImage(right, CW, 0);
      const img = new Image();
      img.className = 'page';
      img.alt = 'An illustrated handwritten account register';
      img.src = both.toDataURL('image/jpeg', 0.85);
      fig.appendChild(img);
    } else {
      const name = kind.split(':')[1];
      fig.innerHTML = `<div class="phone-fig"><img src="../p/${name}.jpg" alt="Vahan app screen" loading="lazy"></div>`;
    }
  }
  ledgerRows.forEach((r) => r.classList.add('on'));
  advRow.classList.add('on');
  profitEl.textContent = inr(6140);
  liveEl.textContent = 'Rent comes in, diesel and toll go out. Vahan does the sum: ₹6,140.';
}

/* ------------------------------------------------------------ 3D mode */

function hasGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

if (reduceMotion || !hasGL()) initStatic(!reduceMotion);
else {
  try {
    init3D();
  } catch (err) {
    console.warn('3D failed, using static view', err);
    initStatic(true);
  }
}

function init3D() {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const WARM_BG = new THREE.Color('#140d07');
  const COOL_BG = new THREE.Color('#0a1a46');
  scene.background = WARM_BG.clone();
  scene.fog = new THREE.Fog(scene.background.clone(), 11, 26);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);

  const tex = (c, { srgb = true, rep } = {}) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    if (rep) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep[0], rep[1]);
    }
    return t;
  };
  const mirrored = (c) => {
    const t = tex(c);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = -1;
    t.offset.x = 1;
    return t;
  };

  const oldWorld = []; // materials that fade out with the "old way"

  /* ---- lights ---- */
  const hemi = new THREE.HemisphereLight(0xffe0b8, 0x2a1a0c, 0.45);
  scene.add(hemi);
  const lampPos = new THREE.Vector3(-2.7, 3.9, -1.9);
  const spot = new THREE.SpotLight(0xffb36b, 120, 18, 0.66, 0.6, 2);
  spot.position.copy(lampPos);
  spot.target.position.set(0.7, 0, 0.4);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.camera.near = 1;
  spot.shadow.camera.far = 14;
  scene.add(spot, spot.target);
  const warmFill = new THREE.PointLight(0xff9a55, 6, 14, 2);
  warmFill.position.set(2.5, 3, 4.5);
  scene.add(warmFill);
  const coolKey = new THREE.DirectionalLight(0x7d9cff, 0);
  coolKey.position.set(3, 6, 6);
  scene.add(coolKey);
  const orangeRim = new THREE.PointLight(0xf5a01a, 0, 14, 2);
  orangeRim.position.set(3.6, 3.0, -1.4);
  scene.add(orangeRim);
  const blueRim = new THREE.PointLight(0x2f5fd0, 0, 14, 2);
  blueRim.position.set(-1.6, 2.6, -1.2);
  scene.add(blueRim);

  /* ---- desk ---- */
  const wood = mkCanvas(1024, 1024);
  {
    const ctx = wood.getContext('2d');
    const r = rng(42);
    for (let p = 0; p < 4; p++) {
      const x0 = p * 256;
      const base = [[92, 52, 26], [104, 60, 30], [86, 48, 24], [98, 56, 28]][p];
      ctx.fillStyle = `rgb(${base})`;
      ctx.fillRect(x0, 0, 256, 1024);
      for (let i = 0; i < 90; i++) {
        const x = x0 + r() * 256;
        ctx.strokeStyle = `rgba(${r() > 0.5 ? '40,20,8' : '150,95,50'},${0.08 + r() * 0.12})`;
        ctx.lineWidth = 1 + r() * 3;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 0; y <= 1024; y += 64) ctx.lineTo(x + Math.sin(y * 0.01 + i) * 6 * r(), y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(20,10,4,0.6)';
      ctx.fillRect(x0, 0, 3, 1024);
    }
  }
  const deskMat = new THREE.MeshStandardMaterial({ map: tex(wood, { rep: [3, 3] }), roughness: 0.62, metalness: 0.0 });
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), deskMat);
  desk.rotation.x = -Math.PI / 2;
  desk.rotation.z = Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);

  /* ---- book ---- */
  const book = new THREE.Group();
  book.rotation.y = 0.05;
  scene.add(book);

  const cloth = mkCanvas(256, 256);
  {
    const ctx = cloth.getContext('2d');
    const r = rng(9);
    ctx.fillStyle = '#5e1c1a';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,200,170' : '0,0,0'},${r() * 0.07})`;
      ctx.fillRect(r() * 256, r() * 256, 2, 1);
    }
  }
  const clothMat = new THREE.MeshStandardMaterial({ map: tex(cloth, { rep: [4, 4] }), roughness: 0.85 });
  const edge = mkCanvas(64, 256);
  {
    const ctx = edge.getContext('2d');
    ctx.fillStyle = '#e8d5ab';
    ctx.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = `rgba(120,90,40,${0.1 + Math.random() * 0.15})`;
      ctx.fillRect(0, y, 64, 1);
    }
  }
  const edgeTex = tex(edge);
  edgeTex.rotation = Math.PI / 2;
  const edgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.95 });
  const paperTopMat = new THREE.MeshStandardMaterial({ color: 0xead8b0, roughness: 0.95 });
  oldWorld.push(clothMat, edgeMat, paperTopMat);

  const BOARD_T = 0.05;
  const BLOCK_TOP = 0.29;
  const PIVOT_Y = 0.265;
  const CLOSE_Y = 0.305;

  function half(sign) {
    const g = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.22, BOARD_T, 3.02), clothMat);
    board.position.set(sign * 1.11, BOARD_T / 2, 0);
    const blockMats = [edgeMat, edgeMat, paperTopMat, paperTopMat, edgeMat, edgeMat];
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.84, BLOCK_TOP - BOARD_T, 2.84), blockMats);
    block.position.set(sign * (0.28 + 0.92), BOARD_T + (BLOCK_TOP - BOARD_T) / 2, 0);
    for (const m of [board, block]) {
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }
  const leftHalf = half(-1);
  book.add(leftHalf);
  const rightPivot = new THREE.Group();
  rightPivot.position.set(0, CLOSE_Y, 0);
  book.add(rightPivot);
  const rightHalf = half(1);
  rightHalf.position.y = -CLOSE_Y;
  rightPivot.add(rightHalf);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2 * CLOSE_Y, 3.02), clothMat);
  spine.position.set(-0.02, CLOSE_Y, 0);
  spine.scale.y = 0.001;
  spine.castShadow = true;
  book.add(spine);

  // bendable pages
  const SEG = 30;
  function pageGeo() {
    const g = new THREE.BufferGeometry();
    const n = (SEG + 1) * 2;
    const uv = new Float32Array(n * 2);
    const idx = [];
    for (let i = 0; i <= SEG; i++) {
      uv[i * 4] = i / SEG;
      uv[i * 4 + 1] = 1;
      uv[i * 4 + 2] = i / SEG;
      uv[i * 4 + 3] = 0;
    }
    for (let i = 0; i < SEG; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  function bend(g, theta, curl) {
    const p = g.attributes.position.array;
    const ds = PAGE_W / SEG;
    let x = 0;
    let y = 0;
    for (let i = 0; i <= SEG; i++) {
      const s = i * ds;
      const k = i * 6;
      p[k] = x;
      p[k + 1] = y;
      p[k + 2] = -PAGE_H / 2;
      p[k + 3] = x;
      p[k + 4] = y;
      p[k + 5] = PAGE_H / 2;
      const phi = theta + curl * (s / PAGE_W) + 0.222 * Math.exp(-s / 0.18) * Math.cos(theta);
      x += Math.cos(phi) * ds;
      y += Math.sin(phi) * ds;
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
  function makePage(frontCanvas, backCanvas, parent, yOff) {
    const g = pageGeo();
    const grp = new THREE.Group();
    grp.position.set(0, PIVOT_Y + yOff, 0);
    const fm = new THREE.MeshStandardMaterial({ map: tex(frontCanvas), roughness: 0.93, side: THREE.FrontSide });
    const f = new THREE.Mesh(g, fm);
    grp.add(f);
    let bm = null;
    if (backCanvas) {
      bm = new THREE.MeshStandardMaterial({ map: mirrored(backCanvas), roughness: 0.93, side: THREE.BackSide });
      const b = new THREE.Mesh(g, bm);
      b.castShadow = true;
      b.receiveShadow = true;
      grp.add(b);
    }
    f.castShadow = true;
    f.receiveShadow = true;
    oldWorld.push(fm);
    if (bm) oldWorld.push(bm);
    parent.add(grp);
    return { g, grp };
  }

  const cv = {
    L: drawPage('L', 'L'),
    F1: drawPage('F1', 'R'),
    B1: drawPage('B1', 'L'),
    F2: drawPage('F2', 'R'),
    B2: drawPage('B2', 'L'),
    R: drawPage('R', 'R'),
  };
  // left page shows its back side (reads correctly when lying at theta = PI)
  const leftPage = makePage(cv.R, cv.L, book, 0);
  bend(leftPage.g, Math.PI, 0);
  const rightPage = makePage(cv.R, null, rightHalf, 0);
  rightPage.grp.position.y = PIVOT_Y;
  bend(rightPage.g, 0, 0);
  const flip1 = makePage(cv.F1, cv.B1, book, 0.006);
  const flip2 = makePage(cv.F2, cv.B2, book, 0.003);
  bend(flip1.g, 0, 0);
  bend(flip2.g, 0, 0);

  /* ---- desk props ---- */
  const props = new THREE.Group();
  scene.add(props);
  // calculator
  {
    const calc = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.5, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 1.4), bodyMat);
    body.position.y = 0.05;
    body.castShadow = body.receiveShadow = true;
    calc.add(body);
    const lcdC = mkCanvas(256, 80);
    const lc = lcdC.getContext('2d');
    lc.fillStyle = '#9aa58a';
    lc.fillRect(0, 0, 256, 80);
    lc.fillStyle = '#26301f';
    lc.font = `600 54px ${SANS}`;
    lc.textAlign = 'right';
    lc.fillText('6410.', 238, 62);
    const lcdMat = new THREE.MeshStandardMaterial({ map: tex(lcdC), roughness: 0.4 });
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.24), lcdMat);
    lcd.rotation.x = -Math.PI / 2;
    lcd.position.set(0, 0.102, -0.48);
    calc.add(lcd);
    const keyMat = new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.6 });
    const keyGeo = new THREE.BoxGeometry(0.15, 0.04, 0.13);
    const keys = new THREE.InstancedMesh(keyGeo, keyMat, 20);
    const mtx = new THREE.Matrix4();
    let n = 0;
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 4; c++) {
        mtx.makeTranslation(-0.3 + c * 0.2, 0.115, -0.2 + r * 0.19);
        keys.setMatrixAt(n++, mtx);
      }
    keys.castShadow = true;
    calc.add(keys);
    calc.position.set(-3.25, 0, 0.9);
    calc.rotation.y = 0.35;
    props.add(calc);
    oldWorld.push(bodyMat, lcdMat, keyMat);
  }
  // mug
  {
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.35 });
    const mug = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.78, 40, 1, true), mugMat);
    wall.position.y = 0.39;
    const mugIn = new THREE.MeshStandardMaterial({ color: 0xcfc6b5, roughness: 0.4, side: THREE.BackSide });
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.31, 0.76, 40, 1, true), mugIn);
    inner.position.y = 0.4;
    const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x2a140a, roughness: 0.15 });
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.335, 40), coffeeMat);
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.64;
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.33, 40), mugMat);
    bottom.rotation.x = -Math.PI / 2;
    bottom.position.y = 0.005;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.05, 14, 30, Math.PI * 1.2), mugMat);
    handle.position.set(0.38, 0.4, 0);
    handle.rotation.z = -Math.PI * 0.6;
    for (const m of [wall, inner, coffee, bottom, handle]) {
      m.castShadow = true;
      m.receiveShadow = true;
      mug.add(m);
    }
    mug.position.set(-3.0, 0, -1.05);
    props.add(mug);
    oldWorld.push(mugMat, mugIn, coffeeMat);
  }
  // pen
  {
    const penMat = new THREE.MeshStandardMaterial({ color: 0x1c2d6b, roughness: 0.3, metalness: 0.3 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 0.8 });
    const pen = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 16), penMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 16), capMat);
    tip.position.y = 0.81;
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.4, 0.03), capMat);
    clip.position.set(0.04, -0.5, 0);
    pen.add(barrel, tip, clip);
    pen.children.forEach((m) => (m.castShadow = true));
    pen.rotation.set(Math.PI / 2, 0, 0.5);
    pen.position.set(2.45, 0.04, 1.0);
    props.add(pen);
    oldWorld.push(penMat, capMat);
  }
  // lamp
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0d0 });
  {
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x1d3b2c, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide });
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08a3e, roughness: 0.3, metalness: 0.9 });
    const lamp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.12, 40), lampMat);
    const basePos = new THREE.Vector3(-4.2, 0.06, -2.9);
    base.position.copy(basePos);
    const elbow = new THREE.Vector3(-3.9, 2.9, -2.8);
    const shadeAt = lampPos.clone().add(new THREE.Vector3(-0.15, 0.25, -0.12));
    const cyl = (a, b, r) => {
      const d = b.clone().sub(a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), brass);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      return m;
    };
    lamp.add(base, cyl(basePos, elbow, 0.045), cyl(elbow, shadeAt, 0.04));
    const coneGeo = new THREE.ConeGeometry(0.62, 0.75, 40, 1, true);
    coneGeo.rotateX(-Math.PI / 2);
    const shade = new THREE.Mesh(coneGeo, lampMat);
    shade.position.copy(shadeAt);
    shade.lookAt(spot.target.position);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), bulbMat);
    bulb.position.copy(lampPos);
    lamp.add(shade, bulb);
    lamp.children.forEach((m) => (m.castShadow = m !== bulb));
    props.add(lamp);
    oldWorld.push(lampMat, brass);
  }

  /* ---- dust in the lamp light ---- */
  const dustN = 240;
  const dustGeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(dustN * 3);
  const dseed = new Float32Array(dustN);
  {
    const r = rng(77);
    for (let i = 0; i < dustN; i++) {
      dpos[i * 3] = -3 + r() * 8;
      dpos[i * 3 + 1] = 0.3 + r() * 3.5;
      dpos[i * 3 + 2] = -2.5 + r() * 5;
      dseed[i] = r() * 100;
    }
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dotC = mkCanvas(64, 64);
  {
    const ctx = dotC.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const dotTex = tex(dotC);
  const dustMat = new THREE.PointsMaterial({
    size: 0.05, map: dotTex, color: 0xffc98a, transparent: true, opacity: 0.55,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  /* ---- phone ---- */
  function rrShape(w, h, r) {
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
  const phone = new THREE.Group();
  phone.rotation.order = 'YXZ';
  scene.add(phone);
  const PH_D = 0.07;
  const bodyGeo = new THREE.ExtrudeGeometry(rrShape(1.2, 2.1, 0.17), {
    depth: PH_D, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 5, curveSegments: 14,
  });
  bodyGeo.translate(0, 0, -PH_D / 2);
  const phoneMat = new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.28, metalness: 0.75 });
  const phoneBody = new THREE.Mesh(bodyGeo, phoneMat);
  phoneBody.castShadow = true;
  phone.add(phoneBody);
  const SCR_W = 1.125;
  const SCR_H = 2.0;
  const SCR_Z = PH_D / 2 + 0.031;
  const scrGeo = new THREE.ShapeGeometry(rrShape(SCR_W, SCR_H, 0.12), 12);
  {
    const p = scrGeo.attributes.position;
    const uv = scrGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SCR_W + 0.5, p.getY(i) / SCR_H + 0.5);
  }
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  const screen = new THREE.Mesh(scrGeo, screenMat);
  screen.position.z = SCR_Z;
  phone.add(screen);
  // glass sheen
  const sheenC = mkCanvas(256, 512);
  {
    const ctx = sheenC.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 512);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.62, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
  }
  const sheen = new THREE.Mesh(scrGeo, new THREE.MeshBasicMaterial({ map: tex(sheenC), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sheen.position.z = SCR_Z + 0.004;
  phone.add(sheen);
  // camera notch
  const notch = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), new THREE.MeshBasicMaterial({ color: 0x05070c }));
  notch.position.set(0, 0.93, SCR_Z + 0.002);
  phone.add(notch);
  // soft glow behind phone (new world)
  const haloC = mkCanvas(256, 256);
  {
    const ctx = haloC.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.25)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const haloTex = tex(haloC);
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({ map: haloTex, color: 0x2f5fd0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  halo.position.z = -0.3;
  phone.add(halo);

  // videos
  function makeVideo(name) {
    const v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('muted', '');
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    v.src = `../v/${name}.mp4`;
    const vt = new THREE.VideoTexture(v);
    vt.colorSpace = THREE.SRGBColorSpace;
    const poster = new THREE.TextureLoader().load(`../p/${name}.jpg`);
    poster.colorSpace = THREE.SRGBColorSpace;
    return { v, vt, poster, playing: false };
  }
  const videos = { home: makeVideo('home'), reports: makeVideo('reports'), telugu: makeVideo('telugu') };
  let activeVid = null;
  function setVideo(name) {
    if (activeVid === name) return;
    for (const [k, o] of Object.entries(videos)) {
      if (k !== name && !o.v.paused) o.v.pause();
    }
    activeVid = name;
    const o = videos[name];
    o.v.play().catch(() => {});
  }
  function screenTexture(name) {
    const o = videos[name];
    return o.v.readyState >= 2 ? o.vt : o.poster;
  }

  /* ---- entries → cards ---- */
  const glowMats = [];
  const entries = ENTRIES.map((e, i) => {
    const grp = new THREE.Group();
    const handTex = tex(drawEntryStrip(i));
    const handMat = new THREE.MeshStandardMaterial({
      map: handTex, transparent: true, roughness: 0.95, emissive: 0xff9a3c, emissiveMap: handTex,
      emissiveIntensity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    });
    const handMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, (PAGE_W * EH) / CW), handMat);
    const cardMat = new THREE.MeshBasicMaterial({ map: tex(drawCard(i)), transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.04, (1.04 * 246) / 1024), cardMat);
    cardMesh.renderOrder = 5;
    const glowMat = new THREE.MeshBasicMaterial({ map: haloTex, color: 0xff9a3c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), glowMat);
    glow.position.z = -0.01;
    glowMats.push(glowMat);
    grp.add(glow, handMesh, cardMesh);
    scene.add(grp);
    // rest position on the right page
    const baseline = lineY(ENTRY_ROWS[i]) - 20;
    const cy = baseline - (EH - 26) + EH / 2;
    const local = new THREE.Vector3(PAGE_W / 2, PIVOT_Y + 0.04 + 0.0012, -PAGE_H / 2 + (cy / CH) * PAGE_H);
    return { grp, handMat, cardMat, glowMat, local, cardMesh };
  });
  book.updateMatrixWorld(true);
  const flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, book.rotation.y, 0, 'YXZ'));

  /* ---- new-world tiles ---- */
  function tile(kind, w) {
    const m = new THREE.MeshBasicMaterial({ map: tex(drawTile(kind)), transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * 330) / 1024), m);
    mesh.renderOrder = 6;
    phone.add(mesh);
    return mesh;
  }
  const tExcel = tile('excel', 1.15);
  const tWa = tile('wa', 1.15);
  const tTe = tile('te', 1.7);

  /* ---- poses ---- */
  const Q = (x, y, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  const PH = {
    flat: { p: new THREE.Vector3(3.45, 0.065, 0.75), q: Q(-Math.PI / 2, -0.32) },
    stand: { p: new THREE.Vector3(3.05, 1.4, 0.55), q: Q(-0.3, -0.26) },
    center: { p: new THREE.Vector3(1.3, 1.62, 0.7), q: Q(-0.1, -0.14) },
  };
  const CAM = [
    [0.0, [0.45, 7.0, 5.6], [0.45, 0.0, 0.2]],
    [0.07, [0.4, 6.4, 5.0], [0.4, 0.05, 0.15]],
    [0.21, [0.6, 5.6, 5.0], [0.5, 0.1, 0.1]],
    [0.3, [2.2, 4.1, 7.2], [2.05, 0.75, 0.0]],
    [0.555, [2.3, 3.9, 7.0], [2.1, 0.8, 0.05]],
    [0.68, [1.35, 2.3, 5.9], [1.3, 1.55, 0.6]],
    [0.8, [1.0, 2.2, 5.7], [1.3, 1.6, 0.6]],
    [1.0, [1.6, 2.0, 5.5], [1.3, 1.6, 0.6]],
  ].map(([t, p, l]) => ({ t, p: new THREE.Vector3(...p), l: new THREE.Vector3(...l) }));

  const camPos = new THREE.Vector3();
  const camTgt = new THREE.Vector3();
  function cameraAt(p) {
    let i = 0;
    while (i < CAM.length - 2 && p > CAM[i + 1].t) i++;
    const a = CAM[i];
    const b = CAM[i + 1];
    const t = ease(clamp((p - a.t) / (b.t - a.t)));
    camPos.lerpVectors(a.p, b.p, t);
    camTgt.lerpVectors(a.l, b.l, t);
  }

  /* ---- layout ---- */
  let W = 0;
  let H = 0;
  let distK = 1;
  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    const small = W < 760;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const aspect = W / H;
    distK = aspect < 1.45 ? Math.pow(1.45 / aspect, small ? 0.5 : 0.7) : 1;
    scene.fog.near = 11 * distK;
    scene.fog.far = 26 * distK;
    camera.fov = small ? 40 : 34;
    // shift the scene away from the captions: right on desktop, up on phones
    if (small) camera.setViewOffset(W, H, 0, H * 0.2, W, H);
    else camera.setViewOffset(W, H, -W * 0.17, 0, W, H);
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  /* ---- per-frame update ---- */
  const tmpV = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const phoneQ = new THREE.Quaternion();
  const c0 = new THREE.Color();
  const lands = [0, 0, 0, 0];
  let fadedState = false;

  function setOldOpacity(o) {
    const fading = o < 0.999;
    if (fading !== fadedState) {
      fadedState = fading;
      for (const m of oldWorld) {
        m.transparent = fading;
        m.needsUpdate = true;
      }
    }
    for (const m of oldWorld) m.opacity = o;
    book.visible = props.visible = o > 0.01;
  }

  function update(p, time) {
    /* page flips */
    const f1 = ease(smooth(0.085, 0.15, p));
    const f2 = ease(smooth(0.135, 0.205, p));
    bend(flip1.g, f1 * Math.PI, -1.25 * Math.sin(f1 * Math.PI));
    bend(flip2.g, f2 * Math.PI, -1.25 * Math.sin(f2 * Math.PI));
    flip1.grp.position.y = PIVOT_Y + lerp(0.006, 0.003, f1);
    flip2.grp.position.y = PIVOT_Y + lerp(0.003, 0.006, f2);

    /* phone pose */
    const rise = ease(smooth(0.215, 0.29, p));
    const toCenter = ease(smooth(0.565, 0.675, p));
    phone.position.lerpVectors(PH.flat.p, PH.stand.p, rise);
    phone.quaternion.slerpQuaternions(PH.flat.q, PH.stand.q, rise);
    if (rise > 0) phone.position.y += Math.sin(rise * Math.PI) * 0.35;
    if (toCenter > 0) {
      phone.position.lerp(PH.center.p, toCenter);
      phone.quaternion.slerp(PH.center.q, toCenter);
    }
    // gentle idle float + turn in the final beats
    const idle = smooth(0.25, 0.32, p);
    phone.position.y += Math.sin(time * 1.1) * 0.025 * idle;
    const turn = smooth(0.7, 1, p);
    tmpQ.setFromEuler(new THREE.Euler(0, Math.sin(time * 0.5) * 0.05 * turn + (turn - 0.5) * 0.18 * toCenter, 0));
    phone.quaternion.multiply(tmpQ);
    phone.updateMatrixWorld(true);
    phone.getWorldQuaternion(phoneQ);

    /* screen */
    const vidName = p < 0.68 ? 'home' : p < 0.8 ? 'reports' : 'telugu';
    if (p > 0.2) setVideo(vidName);
    const on = smooth(0.245, 0.285, p);
    const dip = Math.min(1, Math.abs(p - 0.68) / 0.008, Math.abs(p - 0.8) / 0.008);
    screenMat.map = on > 0 ? screenTexture(vidName) : null;
    screenMat.color.setScalar(on * (0.25 + 0.75 * dip));
    screenMat.needsUpdate = screenMat.userData.last !== screenMat.map;
    screenMat.userData.last = screenMat.map;

    /* entries lift → glow → fly → land */
    entries.forEach((e, i) => {
      const [s, en] = ENTRY_T[i];
      const t = clamp((p - s) / (en - s));
      const lift = ease(smooth(0, 0.28, t));
      const fly = ease(smooth(0.24, 0.92, t));
      const morph = smooth(0.3, 0.62, t);
      const land = smooth(0.85, 1, t);
      lands[i] = land;
      // start on paper
      const start = book.localToWorld(tmpV.copy(e.local));
      start.y += lift * 0.55;
      // target on phone screen (stacked list)
      const target = phone.localToWorld(tmpV2.set(0, -0.02 - i * 0.285, SCR_Z + 0.02 + i * 0.002));
      const ctrl = new THREE.Vector3().addVectors(start, target).multiplyScalar(0.5);
      ctrl.y += 1.4;
      ctrl.z += 0.6;
      const u = fly;
      const a = (1 - u) * (1 - u);
      const b = 2 * (1 - u) * u;
      const c = u * u;
      e.grp.position.set(
        a * start.x + b * ctrl.x + c * target.x,
        a * start.y + b * ctrl.y + c * target.y,
        a * start.z + b * ctrl.z + c * target.z,
      );
      e.grp.quaternion.slerpQuaternions(flatQ, phoneQ, ease(smooth(0.2, 0.9, t)));
      const sc = 1 + Math.sin(lift * Math.PI * 0.5) * 0.08 * (1 - fly) + Math.sin(fly * Math.PI) * 0.55;
      e.grp.scale.setScalar(sc);
      // fade cards away once the book is closed
      const gone = smooth(0.565, 0.6, p);
      e.handMat.opacity = 1 - morph;
      e.handMat.emissiveIntensity = lift * 1.6;
      e.cardMat.opacity = morph * (1 - gone);
      const glowAmt = Math.sin(clamp(t * 1.2) * Math.PI) * (t > 0 ? 1 : 0);
      e.glowMat.opacity = glowAmt * 0.85;
      c0.set(0xff9a3c).lerp(new THREE.Color(0x4f7dff), morph);
      e.glowMat.color.copy(c0);
      e.grp.visible = e.handMat.opacity > 0.01 || e.cardMat.opacity > 0.01;
    });

    /* book closes, old world fades */
    const close = ease(smooth(0.565, 0.625, p));
    rightPivot.rotation.z = close * Math.PI;
    spine.scale.y = Math.max(0.001, smooth(0.4, 1, close));
    spine.position.y = CLOSE_Y * spine.scale.y;
    const fade = smooth(0.605, 0.655, p);
    book.position.y = -fade * 0.15;
    setOldOpacity(1 - fade);

    /* warm → cool */
    const cool = smooth(0.575, 0.7, p);
    scene.background.copy(WARM_BG).lerp(COOL_BG, cool);
    scene.fog.color.copy(scene.background);
    spot.intensity = 120 * (1 - cool);
    warmFill.intensity = 6 * (1 - cool);
    bulbMat.color.setRGB(1, 0.94, 0.82).multiplyScalar(1 - cool);
    hemi.color.set(0xffe0b8).lerp(new THREE.Color(0x9db6ff), cool);
    hemi.groundColor.set(0x2a1a0c).lerp(new THREE.Color(0x0b1a40), cool);
    hemi.intensity = 0.45 + cool * 0.4;
    coolKey.intensity = cool * 2.2;
    orangeRim.intensity = cool * 30;
    blueRim.intensity = cool * 26;
    deskMat.color.set(0xffffff).lerp(new THREE.Color(0x24366a), cool);
    const deskFade = smooth(0.585, 0.665, p);
    if ((deskFade > 0) !== deskMat.transparent) {
      deskMat.transparent = deskFade > 0;
      deskMat.needsUpdate = true;
    }
    deskMat.opacity = 1 - deskFade;
    desk.visible = deskFade < 0.999;
    halo.material.opacity = smooth(0.26, 0.4, p) * 0.35 + cool * 0.4;
    dustMat.color.set(0xffc98a).lerp(new THREE.Color(0x8fb1ff), cool);
    dustMat.opacity = 0.55 * (1 - cool * 0.4);

    /* reports / telugu tiles */
    const rIn = smooth(0.7, 0.75, p) * (1 - smooth(0.79, 0.81, p));
    const tIn = smooth(0.82, 0.86, p) * (1 - smooth(0.985, 1.0, p) * 0);
    tExcel.material.opacity = rIn;
    tWa.material.opacity = smooth(0.73, 0.77, p) * (1 - smooth(0.79, 0.81, p));
    tTe.material.opacity = W < 760 ? 0 : tIn;
    const small = W < 760;
    const wo = tWa.material.opacity;
    if (small) {
      tExcel.position.set(lerp(0, -0.5, rIn), lerp(0.2, 0.78, rIn), 0.3);
      tWa.position.set(lerp(0, 0.5, wo), lerp(-0.2, -0.78, wo), 0.35);
      tTe.position.set(0, lerp(-0.6, -1.4, tIn), 0.3);
    } else {
      tExcel.position.set(lerp(-0.2, -0.98, rIn), lerp(0.45, 0.62, rIn), 0.18);
      tWa.position.set(lerp(-0.2, -0.98, wo), lerp(-0.1, -0.02, wo), 0.22);
      tTe.position.set(lerp(0, -1.45, tIn), lerp(0, 0.55, tIn), 0.3);
    }
    for (const t of [tExcel, tWa, tTe]) {
      t.visible = t.material.opacity > 0.01;
      t.scale.setScalar((0.7 + 0.3 * t.material.opacity) * (small ? 0.85 : 1));
    }

    /* dust drift */
    const dp = dustGeo.attributes.position.array;
    for (let i = 0; i < dustN; i++) {
      const s = dseed[i];
      dp[i * 3 + 1] += Math.sin(time * 0.3 + s) * 0.0009;
      dp[i * 3] += Math.cos(time * 0.2 + s) * 0.0007;
    }
    dustGeo.attributes.position.needsUpdate = true;

    /* camera */
    cameraAt(p);
    const k = lerp(distK, Math.max(1, distK * 0.78), toCenter);
    camera.position.copy(camTgt).add(tmpV.copy(camPos).sub(camTgt).multiplyScalar(k));
    if (W < 760) {
      camera.setViewOffset(W, H, 0, H * lerp(0.2, 0.14, toCenter), W, H);
      // on phones keep the phone + book centred horizontally
      const cx = p < 0.565 ? lerp(0.3, 1.95, smooth(0.2, 0.3, p)) : lerp(1.95, 1.3, smooth(0.565, 0.675, p));
      camera.position.x += cx - camTgt.x;
      camTgt.x = cx;
    }
    camera.lookAt(camTgt);
  }

  /* ---- loop ---- */
  let raf = 0;
  let running = false;
  let inView = true;
  let cur = storyProgress();
  let last = performance.now();
  const clock0 = last;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const target = storyProgress();
    cur += (target - cur) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(target - cur) < 0.00005) cur = target;
    update(cur, (now - clock0) / 1000);
    updateUI(cur, lands);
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
    for (const o of Object.values(videos)) if (!o.v.paused) o.v.pause();
    activeVid = null;
  }
  const sync = () => (document.hidden || !inView ? stop() : start());
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver((es) => {
    inView = es[0].isIntersecting;
    sync();
  }).observe(story);
  canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    stop();
  });
  // first frame immediately (avoids a blank stage)
  update(cur, 0);
  updateUI(cur, lands);
  renderer.render(scene, camera);
  start();
  window.__vahan = { setP: (v) => (cur = v) };
}
