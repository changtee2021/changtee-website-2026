/* ---------- เครื่องยนต์ภาพม่าน: ห้อง (พื้นหลัง) + ม่านสีกลาง (Master) + Mask + Color-Lock ---------- */
const W = 1200, H = 800, TAU = Math.PI * 2;
const mk = (w = W, h = H) => {
  if (typeof document === 'undefined') {
    return { width: w, height: h, getContext: () => null };
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const logoW = { naturalWidth: 0 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* แปลงสี HEX <-> LAB */
const toLin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const toSrgb = v => 255 * clamp(v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, 0, 1);
const labF = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
const labI = t => t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787;
function hexToLab(hex) {
  const n = parseInt(hex.slice(1), 16), r = toLin(n >> 16), g = toLin(n >> 8 & 255), b = toLin(n & 255);
  const x = labF((.4124 * r + .3576 * g + .1805 * b) / .95047), y = labF(.2126 * r + .7152 * g + .0722 * b), z = labF((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function labToRgb(L, a, b) {
  const y = (L + 16) / 116, x = .95047 * labI(y + a / 500), z = 1.08883 * labI(y - b / 200), Y = labI(y);
  return [toSrgb(3.2406 * x - 1.5372 * Y - .4986 * z), toSrgb(-.9689 * x + 1.8758 * Y + .0415 * z), toSrgb(.0557 * x - .204 * Y + 1.057 * z)];
}

/* ตำแหน่งหน้าต่างของห้องตัวอย่าง */
const SCENE_WIN = {
  living: { x: 290, y: 150, w: 620, h: 400, floor: 662 },
  bedroom: { x: 330, y: 150, w: 580, h: 370, floor: 652 },
  condo: { x: 210, y: 118, w: 780, h: 520, floor: 668 },
};
function geom(d) {
  let w, floor;
  if (d.img) { w = { x: d.win.x * W, y: d.win.y * H, w: d.win.w * W, h: d.win.h * H }; floor = Math.min(H - 6, w.y + w.h + 34); }
  else { w = SCENE_WIN[d.scene]; floor = w.floor; }
  if (['blinds', 'roller', 'roman'].includes(d.type))
    return { w, L: Math.max(0, w.x - 14), R: Math.min(W, w.x + w.w + 14), T: Math.max(0, w.y - 22), B: Math.min(H, w.y + w.h + 12) };
  return { w, L: Math.max(0, w.x - 78), R: Math.min(W, w.x + w.w + 78), T: Math.max(0, w.y - 46), B: floor };
}

/* ม่านสีกลาง 1 ครั้งต่อทรง: เก็บเฉพาะแสงเงา (ใช้เป็น Mask ไปในตัว) */
const masters = new Map();
function master(d) {
  const g = geom(d), key = [d.type, d.dir, d.black, d.open, g.L | 0, g.R | 0, g.T | 0, g.B | 0].join();
  if (masters.has(key)) return masters.get(key);
  const c = mk(), x = c.getContext('2d');
  if (!x) return { c, g, rings: [] };
  const im = x.createImageData(W, H), p = im.data, o = d.open / 100;
  const put = (X, Y, l, a = 255) => {
    if (X < 0 || Y < 0 || X >= W || Y >= H) return;
    const i = (Y * W + X) * 4, n = ((X * 7919 ^ Y * 10473) & 7) - 3.5;
    p[i] = p[i + 1] = p[i + 2] = clamp(l + n * .9, 0, 255); p[i + 3] = a;
  };
  const glow = (X, Y) => !d.black && X > g.w.x && X < g.w.x + g.w.w && Y > g.w.y && Y < g.w.y + g.w.h ? 13 * clamp(Math.min(X - g.w.x, g.w.x + g.w.w - X, Y - g.w.y, g.w.y + g.w.h - Y) / 40, 0, 1) : 0;
  const rings = [], span = g.R - g.L, ht = g.B - g.T;
  if (d.type === 'blinds') {
    const step = 21, gap = o * 13;
    for (let Y = g.T | 0; Y < g.B; Y++) { const s = (Y - g.T) % step, k = (Y - g.T) / step | 0; if (s > step - gap && Y > g.T + step) continue;
      for (let X = g.L | 0; X < g.R; X++) put(X, Y, 172 - 62 * (s / step) + 7 * Math.sin(X * .021 + k * 5.1) + 4 * Math.sin(X * .09 + k * 2.3)); }
    for (const f of [.1, .5, .9]) for (let Y = g.T | 0; Y < g.B; Y++) for (let X = 0; X < 7; X++) put((g.L + span * f | 0) + X, Y, 128 + (X === 3 ? 26 : 0));
  } else if (d.type === 'roman' || d.type === 'roller') {
    const hh = ht * (1 - .58 * o), folds = 5;
    for (let Y = 0; Y < hh; Y++) { let l = 156;
      if (d.type === 'roman') { const s = Y / hh * folds % 1; l = 164 - 66 * s ** 9 - 10 * s + 12 * Math.exp(-s * 9); }
      else if (Y > hh - 13) l = 112 + (Y > hh - 10 && Y < hh - 6 ? 40 : 0);
      for (let X = g.L | 0; X < g.R; X++) { const e = Math.min(X - g.L, g.R - X); put(X, Y + g.T | 0, l + glow(X, Y + g.T) - (e < 5 ? 14 - e * 2 : 0)); } }
  } else {
    const dens = { wave: 9, pleat: 10, grommet: 6.5 }[d.type];
    const panel = (x0, x1, N) => {
      const pw = x1 - x0;
      for (let X = x0 | 0; X < x1; X++) {
        const u = (X - x0) / pw, base = TAU * u * N;
        const bot = g.B + (d.type === 'pleat' ? 3 : 6) * Math.cos(base) - 5;
        for (let Y = g.T | 0; Y < bot; Y++) {
          const v = (Y - g.T) / ht, ph = base + v * .55 * Math.sin(u * 13 + v * 2.4);
          let l;
          if (d.type === 'wave') l = 88 + 104 * (.5 + .5 * Math.cos(ph)) ** .85 + 7 * Math.sin(ph * 2 + 1);
          else if (d.type === 'grommet') { const q = .5 + .5 * Math.cos(ph); l = 78 + 116 * q * q * (3 - 2 * q); }
          else { const s = ((ph / TAU) % 1 + 1) % 1, soft = clamp((v - .06) * 5, .35, 1);
            l = 150 + soft * (44 * Math.cos(TAU * s) + 20 * Math.cos(TAU * s * 2 + 1.1 + Math.sin(u * 21)));
            if (v < .085) { const r = Math.abs(s - .5); l = r < .17 ? 126 + 60 * Math.abs(Math.sin(s * TAU * 4.5)) : 168 - r * 40; } }
          l += glow(X, Y) - 16 * v + (v < .025 ? -14 : 0);
          if (Y > g.B - 30 && Y < g.B - 27) l -= 13;
          put(X, Y, l);
        }
      }
      if (d.type === 'grommet') for (let i = 0; i < N; i++) rings.push([x0 + (i + .5) / N * pw, clamp(pw / N * .22, 5, 13)]);
    };
    const n = s => Math.max(3, Math.round(dens * s / 360));
    if (d.dir === 'center') { const pw = span * (.502 - .33 * o); panel(g.L, g.L + pw, n(span / 2)); panel(g.R - pw, g.R, n(span / 2)); }
    else { const pw = span * (1 - .68 * o), N = n(span); d.dir === 'left' ? panel(g.L, g.L + pw, N) : panel(g.R - pw, g.R, N); }
  }
  x.putImageData(im, 0, 0);
  const m = { c, g, rings };
  if (masters.size > 14) masters.delete(masters.keys().next().value);
  masters.set(key, m); return m;
}

/* Color-Lock: เปลี่ยนเฉพาะพิกเซลใน Mask แสงเงาลอนเดิมยังอยู่ ไม่เรียก AI */
let tint = null, tintX = null;
function tintCanvas() {
  if (!tint) {
    tint = mk();
    tintX = tint.getContext('2d', { willReadFrequently: true });
  }
  return tint;
}
function colorLock(m, hex) {
  const canvas = tintCanvas();
  const [L, a, b] = hexToLab(hex), k = .2 + L * .0028, lut = [];
  for (let i = 0; i < 256; i++) { const l = clamp(L + (i - 158) * k, 2, 99); const c = clamp(.45 + .55 * l / Math.max(L, 1), .4, 1); lut.push(labToRgb(l, a * c, b * c)); }
  const im = m.c.getContext('2d').getImageData(0, 0, W, H), p = im.data;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const c = lut[p[i]]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
  tintX.putImageData(im, 0, 0); return canvas;
}

/* ---------- วาดห้องตัวอย่าง ---------- */
const lg = (x, a, b, c, d, ...s) => { const g = x.createLinearGradient(a, b, c, d); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
const box = (x, a, b, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
const oval = (x, a, b, rx, ry, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, TAU); x.fill(); };
const poly = (x, f, ...p) => { x.fillStyle = f; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.fill(); };
const PAL = {
  living: { wall: ['#fbfaf8', '#efedea'], floor: ['#d3bd9f', '#e6d5bd'], fr: '#4a5056' },
  bedroom: { wall: ['#faf9f7', '#edebe8'], floor: ['#d8c6ac', '#eadcc8'], fr: '#f7f6f3' },
  condo: { wall: ['#f9fafa', '#eaedee'], floor: ['#c9c2b8', '#dfdad2'], fr: '#30363b' },
};
function roomBack(x, s) {
  const P = PAL[s], w = SCENE_WIN[s], fy = 640;
  x.fillStyle = lg(x, 0, 0, W, 0, P.wall[1], P.wall[0], P.wall[1]); x.fillRect(0, 0, W, H);
  x.fillStyle = lg(x, 0, 0, 0, 64, '#ffffff', '#f1efec'); x.fillRect(0, 0, W, 60);
  x.fillStyle = 'rgba(60,50,40,.12)'; x.fillRect(0, 60, W, 4);
  for (const lx of [150, 420, 780, 1050]) { oval(x, lx, 34, 20, 5, '#fff3d2'); const r = x.createRadialGradient(lx, 60, 4, lx, 130, 150); r.addColorStop(0, 'rgba(255,246,225,.3)'); r.addColorStop(1, 'rgba(255,240,205,0)'); x.fillStyle = r; x.fillRect(lx - 160, 62, 320, 240); }
  x.fillStyle = lg(x, 0, fy, 0, H, ...P.floor); x.fillRect(0, fy, W, H - fy);
  x.strokeStyle = 'rgba(90,65,35,.13)'; x.lineWidth = 1.5;
  for (let i = -14; i < 15; i++) { x.beginPath(); x.moveTo(600 + i * 74, fy); x.lineTo(600 + i * 150, H); x.stroke(); }
  for (const y of [664, 696, 742]) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.globalAlpha = .4; x.stroke(); x.globalAlpha = 1; }
  x.fillStyle = '#faf8f5'; x.fillRect(0, fy - 16, W, 16); x.fillStyle = 'rgba(40,30,20,.18)'; x.fillRect(0, fy, W, 4);
  poly(x, 'rgba(255,244,214,.3)', [w.x + 60, fy + 6], [w.x + w.w - 60, fy + 6], [w.x + w.w + 60, H], [w.x - 20, H]);
  /* วิวนอกหน้าต่าง */
  x.save(); x.beginPath(); x.rect(w.x, w.y, w.w, w.h); x.clip();
  if (s === 'condo') {
    x.fillStyle = lg(x, 0, w.y, 0, w.y + w.h, '#8fb6d6', '#cfe0ea', '#f3e6d6'); x.fillRect(w.x, w.y, w.w, w.h);
    const far = [[0, 210], [70, 270], [150, 190], [230, 330], [300, 240], [390, 300], [470, 200], [540, 350], [620, 250], [700, 310]];
    far.forEach(([a, h]) => box(x, w.x + a, w.y + w.h - h, 66, h, 0, '#a9bccb'));
    [[20, 170, 90], [140, 250, 74], [250, 140, 110], [400, 220, 84], [520, 160, 100], [650, 270, 92]].forEach(([a, h, b], i) => {
      box(x, w.x + a, w.y + w.h - h, b, h, 0, lg(x, w.x + a, 0, w.x + a + b, 0, '#7e95a8', '#647c90'));
      x.fillStyle = 'rgba(255,240,205,.5)';
      for (let q = 0; q < h / 20 - 1; q++) for (let z = 0; z < b / 18 - 1; z++) if ((q * 3 + z * 5 + i) % 4) x.fillRect(w.x + a + 8 + z * 17, w.y + w.h - h + 10 + q * 20, 9, 10);
    });
  } else {
    x.fillStyle = lg(x, 0, w.y, 0, w.y + w.h, '#a8d0ea', '#e4f1f6', '#fdf5e2'); x.fillRect(w.x, w.y, w.w, w.h);
    oval(x, w.x + 470, w.y + 74, 74, 17, 'rgba(255,255,255,.85)'); oval(x, w.x + 520, w.y + 60, 48, 20, 'rgba(255,255,255,.85)'); oval(x, w.x + 130, w.y + 110, 62, 13, 'rgba(255,255,255,.7)');
    oval(x, w.x + 170, w.y + w.h, 330, 150, '#a9c79b'); oval(x, w.x + 520, w.y + w.h + 20, 300, 140, '#8fb583');
    [[60, 150, 66], [150, 110, 50], [500, 160, 74], [585, 120, 56]].forEach(([a, h, r]) => { box(x, w.x + a - 5, w.y + w.h - h, 10, h, 0, '#7a6249'); oval(x, w.x + a, w.y + w.h - h, r, r * 1.05, '#5f8f5f'); oval(x, w.x + a - r * .25, w.y + w.h - h - r * .25, r * .6, r * .55, '#7dab74'); });
    x.fillStyle = '#86b070'; x.fillRect(w.x, w.y + w.h - 34, w.w, 34);
  }
  poly(x, 'rgba(255,255,255,.13)', [w.x + 80, w.y], [w.x + 210, w.y], [w.x + 60, w.y + w.h], [w.x - 70, w.y + w.h]);
  x.restore();
  x.strokeStyle = P.fr; x.lineWidth = 13; x.strokeRect(w.x, w.y, w.w, w.h);
  x.fillStyle = P.fr; const n = s === 'condo' ? 4 : 3;
  for (let i = 1; i < n; i++) x.fillRect(w.x + w.w * i / n - 4, w.y, 8, w.h);
  if (s === 'bedroom') box(x, w.x - 20, w.y + w.h + 5, w.w + 40, 13, 3, '#fbfaf8');
}
function roomFront(x, s) {
  const sh = (a, b, rx, ry) => oval(x, a, b, rx, ry, 'rgba(35,25,15,.2)');
  if (s === 'living') {
    oval(x, 600, 762, 440, 36, '#f0ece5'); oval(x, 600, 760, 405, 28, '#f8f5f0');
    sh(600, 744, 285, 13);
    box(x, 352, 568, 496, 120, 26, lg(x, 0, 568, 0, 690, '#e4e2de', '#cfccc6'));
    [[372, 226], [602, 226]].forEach(([a, b]) => box(x, a, 580, b, 92, 16, lg(x, 0, 580, 0, 672, '#efedea', '#dcd9d4')));
    box(x, 340, 656, 520, 72, 16, lg(x, 0, 656, 0, 728, '#eceae6', '#c9c5be')); x.fillStyle = 'rgba(30,40,50,.25)'; x.fillRect(599, 658, 2, 40);
    box(x, 318, 606, 62, 126, 20, lg(x, 318, 0, 380, 0, '#e6e4e0', '#d0ccc5')); box(x, 820, 606, 62, 126, 20, lg(x, 820, 0, 882, 0, '#dcd9d4', '#c2beb6'));
    [[344, 730], [842, 730]].forEach(([a, b]) => box(x, a, b, 12, 16, 2, '#4a3524'));
    x.save(); x.translate(430, 618); x.rotate(-.12); box(x, -38, -38, 76, 76, 12, lg(x, 0, -38, 0, 38, '#e9dcc8', '#cdbb9f')); x.restore();
    x.save(); x.translate(772, 620); x.rotate(.14); box(x, -36, -36, 72, 72, 12, lg(x, 0, -36, 0, 36, '#c4564d', '#9f3f39')); x.restore();
    sh(1035, 742, 70, 9); box(x, 1024, 520, 8, 214, 3, '#51463b'); box(x, 992, 730, 72, 9, 4, '#51463b'); poly(x, '#fbf1da', [992, 440], [1064, 440], [1088, 526], [968, 526]);
    const r = x.createRadialGradient(1028, 490, 10, 1028, 490, 170); r.addColorStop(0, 'rgba(255,228,160,.55)'); r.addColorStop(1, 'rgba(255,228,160,0)'); x.fillStyle = r; x.fillRect(850, 320, 350, 340);
    plant(x, 130, 738, 1.15);
  } else if (s === 'bedroom') {
    oval(x, 560, 768, 480, 26, '#efe8dd'); sh(590, 752, 380, 13);
    box(x, 196, 470, 40, 268, 12, lg(x, 196, 0, 236, 0, '#b08e69', '#8f6f4e'));
    box(x, 226, 676, 700, 54, 8, lg(x, 0, 676, 0, 730, '#b9976f', '#957350'));
    box(x, 232, 600, 690, 92, 24, lg(x, 0, 600, 0, 692, '#ffffff', '#dedad4'));
    box(x, 420, 590, 512, 116, 26, lg(x, 0, 590, 0, 706, '#e3e7e9', '#c6cfd4')); box(x, 418, 590, 74, 114, 20, '#eef2f4');
    x.strokeStyle = 'rgba(60,80,95,.18)'; x.lineWidth = 3; [560, 660, 770, 860].forEach(a => { x.beginPath(); x.moveTo(a, 596); x.quadraticCurveTo(a - 22, 650, a + 6, 702); x.stroke(); });
    box(x, 246, 560, 150, 52, 24, lg(x, 0, 560, 0, 612, '#ffffff', '#e2ded8')); box(x, 268, 528, 118, 50, 22, lg(x, 0, 528, 0, 578, '#e8dac6', '#cbb79b'));
    sh(106, 740, 74, 9); box(x, 48, 628, 118, 108, 6, lg(x, 0, 628, 0, 736, '#c4a27a', '#a27f59')); x.fillStyle = 'rgba(60,40,20,.3)'; x.fillRect(54, 680, 106, 3);
    box(x, 101, 572, 12, 56, 3, '#efe9df'); poly(x, '#fff4db', [72, 512], [142, 512], [158, 580], [56, 580]);
    const r = x.createRadialGradient(107, 550, 8, 107, 550, 150); r.addColorStop(0, 'rgba(255,226,160,.6)'); r.addColorStop(1, 'rgba(255,226,160,0)'); x.fillStyle = r; x.fillRect(0, 380, 280, 320);
    plant(x, 1066, 742, 1);
  } else {
    oval(x, 640, 764, 400, 28, '#d9d3ca'); sh(420, 750, 150, 11);
    box(x, 306, 560, 220, 130, 40, lg(x, 0, 560, 0, 690, '#d2b48f', '#b08f69')); box(x, 296, 652, 240, 66, 20, lg(x, 0, 652, 0, 718, '#dcc09c', '#b3916a'));
    box(x, 282, 614, 46, 104, 20, '#c3a27c'); box(x, 504, 614, 46, 104, 20, '#ae8c66');
    [[312, 716], [512, 716]].forEach(([a, b]) => box(x, a, b, 9, 32, 2, '#2f2a26'));
    x.save(); x.translate(424, 630); x.rotate(.1); box(x, -34, -30, 68, 62, 12, '#f4efe7'); x.restore();
    sh(668, 754, 84, 9); oval(x, 668, 684, 88, 16, '#3a3f45'); oval(x, 668, 680, 88, 16, '#50575f'); box(x, 663, 692, 10, 58, 2, '#33383d'); oval(x, 668, 752, 42, 7, '#33383d');
    box(x, 636, 652, 26, 28, 4, '#fafafa'); box(x, 682, 664, 40, 7, 2, '#b8443c'); box(x, 686, 657, 34, 7, 2, '#e8dfd2');
    plant(x, 1080, 744, 1.25);
  }
}
function plant(x, px, py, k) {
  oval(x, px, py + 2, 52 * k, 9, 'rgba(35,25,15,.2)');
  x.save(); x.translate(px, py - 62 * k); x.scale(k, k);
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * .24, l = 118 + (i * 37 % 46); x.save(); x.rotate(a); x.fillStyle = lg(x, 0, 0, l, 0, '#3f6b4a', i % 2 ? '#6f9f6c' : '#558a5c'); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .55, -21, l, 0); x.quadraticCurveTo(l * .55, 21, 0, 0); x.fill(); x.restore(); }
  x.restore(); poly(x, lg(x, px - 36 * k, 0, px + 36 * k, 0, '#fdfcfa', '#d5cfc6'), [px - 36 * k, py - 66 * k], [px + 36 * k, py - 66 * k], [px + 27 * k, py], [px - 27 * k, py]);
}

/* เลเยอร์ห้องคงที่ วาดครั้งเดียวแล้วใช้ซ้ำ */
const layers = new Map(), photos = new Map();
const layer = (k, fn) => { if (!layers.has(k)) { const c = mk(); fn(c.getContext('2d')); layers.set(k, c); } return layers.get(k); };
function loadPhoto(src) {
  if (photos.has(src)) return Promise.resolve(photos.get(src));
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => { photos.set(src, i); ok(i); }; i.onerror = no; i.src = src; });
}

function compose(x, d, { before = false, hex = d.hex, mark = false } = {}) {
  x.clearRect(0, 0, W, H);
  if (d.img) {
    const i = photos.get(d.img); x.fillStyle = '#d5dade'; x.fillRect(0, 0, W, H);
    if (i) { const s = Math.max(W / i.width, H / i.height); x.drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s); }
  } else x.drawImage(layer('b' + d.scene, c => roomBack(c, d.scene)), 0, 0);
  if (!before) {
    const m = master(d), { g } = m, o = d.open / 100, fab = !['blinds', 'roller', 'roman'].includes(d.type);
    if (fab) {
      if (d.type === 'grommet') { box(x, g.L - 34, g.T + 17, g.R - g.L + 68, 11, 6, lg(x, 0, g.T + 17, 0, g.T + 28, '#f3f3f2', '#8d9094', '#54585d')); oval(x, g.L - 38, g.T + 22, 12, 12, '#7c8086'); oval(x, g.R + 38, g.T + 22, 12, 12, '#7c8086'); }
      else box(x, g.L - 10, g.T - 9, g.R - g.L + 20, 13, 3, lg(x, 0, g.T - 9, 0, g.T + 4, '#ffffff', '#c3c6c9'));
      if (d.layers === 'double') { x.save(); x.beginPath(); x.rect(g.L + 8, g.T + 4, g.R - g.L - 16, g.B - g.T - 14); x.clip();
        for (let X = g.L; X < g.R; X += 2) { x.fillStyle = `rgba(255,255,255,${.5 + .2 * Math.sin(X * .19 + Math.sin(X * .02) * 2)})`; x.fillRect(X, g.T, 2, g.B - g.T); } x.restore(); }
    } else box(x, g.L - 3, g.T - 13, g.R - g.L + 6, 17, 4, lg(x, 0, g.T - 13, 0, g.T + 4, '#ffffff', '#b9bcc0'));
    x.save(); x.shadowColor = 'rgba(25,20,15,.38)'; x.shadowBlur = 16; x.shadowOffsetX = 5; x.shadowOffsetY = 5; x.drawImage(colorLock(m, hex), 0, 0); x.restore();
    m.rings.forEach(([rx, r]) => { x.strokeStyle = '#e9eaeb'; x.lineWidth = 4; x.beginPath(); x.ellipse(rx, g.T + 22, r, 12, 0, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(50,55,60,.55)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(rx, g.T + 22, r + 2, 14, 0, 0, TAU); x.stroke(); });
    if (!d.img) x.drawImage(layer('f' + d.scene, c => roomFront(c, d.scene)), 0, 0);
    const dark = (d.black ? .36 : .1) * (1 - o); if (dark > .01) { x.fillStyle = `rgba(18,24,36,${dark})`; x.fillRect(0, 0, W, H); }
  } else if (!d.img) x.drawImage(layer('f' + d.scene, c => roomFront(c, d.scene)), 0, 0);
  if (mark) { x.save(); x.font = '600 23px Prompt, sans-serif'; x.fillStyle = 'rgba(255,255,255,.75)'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 5; x.textAlign = 'right'; x.fillText('ช่างตี๋ ผ้าม่าน · ภาพจำลอง', W - 24, H - 24); if (logoW.naturalWidth) { x.globalAlpha = .8; x.drawImage(logoW, W - 24 - x.measureText('ช่างตี๋ ผ้าม่าน · ภาพจำลอง').width - 52, H - 56, 42, 40); } x.restore(); }
}

/* ภาพย่อ */
const thumbs = new Map();
let big, bigX;
function thumb(d, before) {
  if (!big) { big = mk(); bigX = big.getContext('2d'); }
  const k = [before, d.scene, d.img ? d.img.length + d.img.slice(-60) + JSON.stringify(d.win) : '', d.type, d.hex, d.layers, d.dir, d.black, d.open].join('|');
  if (!thumbs.has(k)) { if (d.img && !photos.has(d.img)) return ''; compose(bigX, d, { before }); const c = mk(600, 400), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, 600, 400); thumbs.set(k, c.toDataURL('image/jpeg', .82)); }
  return thumbs.get(k);
}

export { W, H, SCENE_WIN, compose, thumb, loadPhoto };
