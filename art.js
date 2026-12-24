'use strict';
/* ===== Arte procedural: fondos pintados, heroína, lobos y criaturas ===== */
let W = 1280; const H = 720, GY = 606, TAU = Math.PI * 2, HSC = 1.27;
function RNG(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hsh = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function hx(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function mixc(a, b, t) { const A = hx(a), B = hx(b); return `rgb(${A[0] + (B[0] - A[0]) * t | 0},${A[1] + (B[1] - A[1]) * t | 0},${A[2] + (B[2] - A[2]) * t | 0})`; }
function rgba(h, a) { const A = hx(h); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }

const THEMES = [
  { id: 0, title: 'JÁRNVIÐR', sub: 'El Bosque de Hierro',
    sky: ['#fbe08a', '#f6b443', '#e07a22', '#b9501a'], haze: '#ffcf7a', far: ['#d98a35', '#c26a24'],
    bark: ['#2c1810', '#5a3520', '#f3b25a'],
    leaf: ['#6e1a10', '#a52c16', '#d9481b', '#ee7a22', '#f7ac32', '#ffd65c'],
    lit: ['#8a3a12', '#c9601a', '#ee8c22', '#f9b634', '#ffd75e', '#fff1a6'],
    grass: ['#c98a1e', '#f2c040', '#ffe586'], fg: '#1c0d07', ray: [255, 226, 150], mote: [255, 238, 170], canopy: 1, trees: 1 },
  { id: 1, title: 'ELDHAUGR', sub: 'La Colina de las Brasas',
    sky: ['#2a1038', '#8a1f3c', '#e2472a', '#ffb04a'], haze: '#ff7a4a', far: ['#7a1f30', '#5a1730'],
    bark: ['#1a0c12', '#3d1a1c', '#ff8a3a'],
    leaf: ['#3a0d14', '#6e1418', '#a51f18', '#d9401b', '#f2781e', '#ffb640'],
    lit: ['#3a1216', '#6e1c18', '#a8321a', '#d9541c', '#f58a26', '#ffc457'],
    grass: ['#7a2418', '#d9541c', '#ffab40'], fg: '#12060a', ray: [255, 150, 90], mote: [255, 170, 90], canopy: .3, trees: .7, sun: 1, stones: 1 },
  { id: 2, title: 'LYNGVI', sub: 'La Isla del Lobo Atado',
    sky: ['#1a1448', '#5a2a9a', '#c05ac8', '#ffc7a0'], haze: '#d9a0f0', far: ['#4a2f8a', '#6a3fa8'],
    bark: ['#1a1830', '#3a3760', '#c9b8ff'],
    leaf: ['#221a4a', '#3a2a7a', '#5a3fa8', '#8a5fd0', '#b88af0', '#e0c0ff'],
    lit: ['#2a2c3e', '#3d4058', '#565a78', '#7a7fa0', '#a0a6c8', '#d0d4ee'],
    grass: ['#c9982a', '#f2c84a', '#fff0a0'], fg: '#0c0a1c', ray: [220, 190, 255], mote: [160, 220, 255], canopy: 0, trees: 0, pillars: 1, stars: 1 }
];

/* ---------- primitivas de pincel ---------- */
function spline(ctx, pts, closed, move) {
  const n = pts.length; if (move !== false) ctx.moveTo(pts[0][0], pts[0][1]);
  const lim = closed ? n : n - 1;
  for (let i = 0; i < lim; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    const p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const p3 = closed ? pts[(i + 2) % n] : pts[Math.min(n - 1, i + 2)];
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
}
function leaf(ctx, x, y, s, rot, col) {
  const c = Math.cos(rot) * s, sn = Math.sin(rot) * s, px = -sn * .5, py = c * .5;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - c, y - sn);
  ctx.quadraticCurveTo(x + px, y + py, x + c, y + sn); ctx.quadraticCurveTo(x - px, y - py, x - c, y - sn); ctx.fill();
}
function spike(ctx, x, y, a, l, w, col) {
  const c = Math.cos(a), s = Math.sin(a), nx = -s * w * .5, ny = c * w * .5;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + nx, y + ny);
  ctx.quadraticCurveTo(x + c * l * .55 + nx * 1.1, y + s * l * .55 + ny * 1.1, x + c * l, y + s * l);
  ctx.quadraticCurveTo(x + c * l * .45 - nx * .7, y + s * l * .45 - ny * .7, x - nx, y - ny); ctx.fill();
}
function foliage(x, r, cx, cy, rx, ry, pal, n, size) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r());
    let s = (Math.cos(a) * .45 - Math.sin(a) * .8) * d * .5 + .5 + (r() - .5) * .4;
    arr.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, clamp(Math.floor(s * pal.length), 0, pal.length - 1), r() * TAU, size * (.6 + r() * .8)]);
  }
  arr.sort((a, b) => a[2] - b[2]);
  for (const l of arr) leaf(x, l[0], l[1], l[4], l[3], pal[l[2]]);
}
function trunk(x, r, cx, baseY, topY, wb, wt, th, roots) {
  const n = 10, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = lerp(baseY, topY, t), w = lerp(wb, wt, Math.pow(t, .6)) * (1 + (r() - .5) * .16), ox = Math.sin(t * 3 + cx) * wb * .14;
    const fl = t < .14 ? Math.pow(1 - t / .14, 2) * wb * .7 : 0;
    L.push([cx + ox - w / 2 - fl, y]); R.push([cx + ox + w / 2 + fl * .8, y]);
  }
  const path = () => { x.beginPath(); spline(x, L, false); const RR = R.slice().reverse(); x.lineTo(RR[0][0], RR[0][1]); spline(x, RR, false, false); x.closePath(); };
  const g = x.createLinearGradient(cx - wb * .6, 0, cx + wb * .6, 0);
  g.addColorStop(0, th.bark[0]); g.addColorStop(.55, th.bark[1]); g.addColorStop(.9, mixc(th.bark[1], th.bark[2], .55)); g.addColorStop(1, th.bark[2]);
  if (roots) {
    x.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const sd = i % 2 ? 1 : -1, ex = cx + sd * (wb * .7 + r() * wb * .9), ey = baseY + 6 + r() * 10;
      x.strokeStyle = sd > 0 ? mixc(th.bark[1], th.bark[2], .3) : th.bark[0]; x.lineWidth = 12 + r() * 16;
      x.beginPath(); x.moveTo(cx + sd * wb * .3, baseY - 50 - r() * 30); x.quadraticCurveTo(cx + sd * wb * .6, baseY - 10, ex, ey); x.stroke();
    }
  }
  path(); x.fillStyle = g; x.fill();
  x.save(); path(); x.clip(); x.lineCap = 'round';
  const k = Math.round(wb * .7);
  for (let i = 0; i < k; i++) {
    let px = cx + (r() - .5) * wb * 1.5, py = lerp(baseY, topY, r()); const len = 50 + r() * 190, lt = r() < .35;
    x.strokeStyle = lt ? rgba(th.bark[2], .1 + r() * .22) : `rgba(10,4,6,${.2 + r() * .35})`; x.lineWidth = 1 + r() * 3.5;
    x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 4; s++) { px += (r() - .5) * 12; py -= len / 4; x.lineTo(px, py); } x.stroke();
  }
  for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(10,4,6,.45)'; x.beginPath(); x.ellipse(cx + (r() - .5) * wb * .5, lerp(baseY, topY, r()), 5 + r() * wb * .07, 9 + r() * wb * .12, 0, 0, TAU); x.fill(); }
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${th.ray},${.05 + r() * .09})`; x.beginPath(); x.ellipse(cx + wb * (.1 + r() * .4), lerp(baseY, topY, r()), 8 + r() * wb * .16, 14 + r() * 40, .3, 0, TAU); x.fill(); }
  x.restore();
}
function branch(x, r, px, py, a, len, w, d, th, tips) {
  const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len, mx = (px + ex) / 2 + (r() - .5) * len * .3, my = (py + ey) / 2 + (r() - .5) * len * .3;
  x.lineCap = 'round'; x.strokeStyle = th.bark[0]; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
  x.strokeStyle = rgba(th.bark[2], .3); x.lineWidth = Math.max(1, w * .22); x.beginPath(); x.moveTo(px + w * .2, py - w * .25); x.quadraticCurveTo(mx + w * .2, my - w * .25, ex, ey); x.stroke();
  if (d > 0) { const k = 2 + (r() < .35 ? 1 : 0); for (let i = 0; i < k; i++) branch(x, r, ex, ey, a + (r() - .5) * 1.4, len * (.58 + r() * .22), w * .6, d - 1, th, tips); }
  if (d <= 1) tips.push([ex, ey]);
}
function stone(x, r, cx, base, w, h, th, glow) {
  const pts = [[cx - w / 2, base + 4], [cx - w * .45 + r() * 8, base - h * .5], [cx - w * .3, base - h * .92], [cx + r() * w * .2, base - h], [cx + w * .38, base - h * .8], [cx + w * .5, base - h * .3], [cx + w / 2 + 6, base + 4]];
  const g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, th.bark[0]); g.addColorStop(.6, th.bark[1]); g.addColorStop(1, mixc(th.bark[1], th.bark[2], .7));
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts) x.lineTo(p[0], p[1]); x.closePath(); x.fillStyle = g; x.fill();
  x.save(); x.clip();
  for (let i = 0; i < 26; i++) { x.strokeStyle = r() < .4 ? rgba(th.bark[2], .22) : 'rgba(0,0,0,.35)'; x.lineWidth = 1 + r() * 2; x.beginPath(); let px = cx + (r() - .5) * w, py = base - r() * h; x.moveTo(px, py); for (let s = 0; s < 3; s++) { px += (r() - .5) * 26; py += 12 + r() * 26; x.lineTo(px, py); } x.stroke(); }
  if (glow) { x.shadowColor = glow; x.shadowBlur = 12; x.strokeStyle = glow; x.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const yy = base - h * (.25 + i * .16); x.beginPath(); x.moveTo(cx - 8, yy); x.lineTo(cx + 2, yy - 14); x.lineTo(cx + 9, yy - 2); if (i % 2) x.lineTo(cx - 3, yy + 8); x.stroke(); } }
  x.restore();
}

/* ---------- capas del escenario ---------- */
function tileLayer(tw, fn) { const c = mk(tw, H), x = c.getContext('2d'); for (const o of [-tw, 0, tw]) { x.save(); x.translate(o, 0); fn(x); x.restore(); } return c; }
function hazeAtop(x, tw, col, a) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, tw, H); x.restore(); }

function buildSky(th) {
  const c = mk(W, H), x = c.getContext('2d'), r = RNG(11 + th.id);
  const g = x.createLinearGradient(0, 0, 0, H * .86); th.sky.forEach((s, i) => g.addColorStop(i / 3, s)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (th.stars) {
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { const cx = r() * W, cy = r() * 380, rr = 120 + r() * 260, gg = x.createRadialGradient(cx, cy, 0, cx, cy, rr); const col = [[255, 120, 220], [120, 150, 255], [255, 190, 140]][i % 3]; gg.addColorStop(0, `rgba(${col},.2)`); gg.addColorStop(1, `rgba(${col},0)`); x.fillStyle = gg; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 320; i++) { const sx = r() * W, sy = r() * r() * 460, s = r() * 1.6 + .3; x.fillStyle = `rgba(255,${230 + r() * 25 | 0},255,${.35 + r() * .65})`; x.beginPath(); x.arc(sx, sy, s, 0, TAU); x.fill(); if (r() < .06) { x.fillRect(sx - 7, sy - .5, 14, 1); x.fillRect(sx - .5, sy - 7, 1, 14); } }
    x.globalCompositeOperation = 'source-over';
  }
  for (let i = 0; i < 80; i++) { x.globalAlpha = .04 + r() * .07; x.fillStyle = r() < .5 ? th.sky[0] : (th.id === 0 ? '#fff6d0' : th.sky[3]); x.beginPath(); x.ellipse(r() * W, r() * 470, 100 + r() * 300, 10 + r() * 40, (r() - .5) * .2, 0, TAU); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'lighter';
  if (th.sun) { const gg = x.createRadialGradient(W * .69, 440, 0, W * .69, 440, 460); gg.addColorStop(0, 'rgba(255,220,150,.9)'); gg.addColorStop(.25, 'rgba(255,140,70,.45)'); gg.addColorStop(1, 'rgba(255,80,40,0)'); x.fillStyle = gg; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff1c4'; x.beginPath(); x.arc(W * .69, 440, 96, 0, TAU); x.fill(); for (let i = 0; i < 9; i++) { x.globalAlpha = .5; x.fillStyle = th.sky[i % 2 + 1]; x.beginPath(); x.ellipse(W * .69 - 180 + r() * 380, 400 + r() * 110, 90 + r() * 160, 5 + r() * 9, 0, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  else if (th.id === 0) { const gg = x.createRadialGradient(W * .72, 110, 0, W * .72, 110, 560); gg.addColorStop(0, 'rgba(255,246,200,.75)'); gg.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = gg; x.fillRect(0, 0, W, H); }
  x.globalCompositeOperation = 'source-over';
  if (th.id === 2) {
    for (let row = 0; row < 6; row++) for (let i = 0; i < 70; i++) { const t = row / 5, cx = r() * W, cy = 430 + row * 26 + r() * 22, rr = 34 + r() * 60 + row * 6; const gg = x.createRadialGradient(cx - rr * .2, cy - rr * .4, 0, cx, cy, rr); gg.addColorStop(0, mixc('#ffd9e8', '#fff4d0', t)); gg.addColorStop(.7, mixc('#d890d8', '#f6c890', t)); gg.addColorStop(1, mixc('#9a5ac0', '#e0a070', t)); x.fillStyle = gg; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill(); }
    const gg = x.createLinearGradient(0, 400, 0, 600); gg.addColorStop(0, 'rgba(255,220,200,0)'); gg.addColorStop(1, 'rgba(255,236,190,.55)'); x.fillStyle = gg; x.fillRect(0, 400, W, 320);
  }
  return c;
}
function buildFar(th) {
  const tw = 1800;
  return [tileLayer(tw, x => {
    const r = RNG(101 + th.id);
    if (th.pillars) {
      for (let i = 0; i < 7; i++) { const cx = r() * tw, w = 90 + r() * 160, y = 250 + r() * 170; x.fillStyle = th.far[i % 2]; x.beginPath(); x.moveTo(cx - w, y); x.lineTo(cx - w * .7, y - 26 - r() * 20); x.lineTo(cx + w * .5, y - 34); x.lineTo(cx + w, y - 6); x.lineTo(cx + w * .4, y + 60 + r() * 60); x.lineTo(cx - w * .2, y + 90 + r() * 50); x.lineTo(cx - w * .7, y + 40); x.fill(); x.fillRect(cx - w * .3, y - 120 - r() * 80, 16 + r() * 12, 130); }
    } else {
      const pal = [th.far[1], th.far[0], mixc(th.far[0], th.haze, .5)];
      for (let i = 0; i < 16; i++) { const cx = r() * tw, w = 16 + r() * 34; x.fillStyle = th.far[1]; x.beginPath(); x.moveTo(cx - w, 600); x.lineTo(cx - w * .5, 60); x.lineTo(cx + w * .5, 60); x.lineTo(cx + w, 600); x.fill(); if (th.canopy > .5) foliage(x, r, cx, 110 + r() * 110, 150 + r() * 70, 90 + r() * 40, pal, 160, 15); else { const tips = []; branch(x, r, cx, 260 + r() * 100, -1.57 + (r() - .5), 110, 12, 2, { bark: [th.far[1], th.far[1], th.far[0]] }, tips); } }
      x.fillStyle = th.far[1]; x.beginPath(); x.moveTo(0, 720); const hp = []; for (let i = 0; i <= 12; i++) hp.push([i * tw / 12, 500 + Math.sin(i * 1.7) * 26 + (i % 12 === 0 ? 0 : r() * 20)]); hp[12][1] = hp[0][1]; x.lineTo(hp[0][0], hp[0][1]); spline(x, hp, false, false); x.lineTo(tw, 720); x.fill();
    }
    hazeAtop(x, tw, th.haze, .5);
  }), .12, tw];
}
function buildMid(th) {
  const tw = 2200;
  return [tileLayer(tw, x => {
    const r = RNG(151 + th.id);
    if (th.pillars) {
      for (let i = 0; i < 6; i++) { const cx = 180 + i * 360 + r() * 120, w = 70 + r() * 50, h = 260 + r() * 300; stone(x, r, cx, 590, w, h, th, i % 2 ? '#7fe8ff' : null); if (r() < .5) { x.save(); x.translate(cx + w, 590); x.rotate(.5 + r() * .4); stone(x, r, 0, 0, w * .8, 120 + r() * 80, th, null); x.restore(); } }
    } else {
      const n = Math.round(7 * th.trees);
      for (let i = 0; i < n; i++) {
        const cx = (i + .5) * tw / n + (r() - .5) * 140, wb = 70 + r() * 60; trunk(x, r, cx, 590, -60, wb, wb * .62, th, false);
        const tips = []; for (let b = 0; b < 3; b++) branch(x, r, cx + (r() - .5) * wb * .4, 90 + r() * 260, -1.57 + (r() < .5 ? -1 : 1) * (.5 + r() * .7), 110 + r() * 80, 20, 2, th, tips);
        if (th.canopy > .5) { foliage(x, r, cx, 40 + r() * 60, 230, 120, th.leaf, 520, 12); for (const t of tips) foliage(x, r, t[0], t[1], 70, 46, th.leaf, 70, 10); }
        else for (const t of tips) if (r() < th.canopy * 2) foliage(x, r, t[0], t[1], 40, 26, th.leaf, 26, 8);
      }
      if (th.stones) for (let i = 0; i < 4; i++) stone(x, r, 260 + i * 560 + r() * 160, 592, 60 + r() * 40, 150 + r() * 130, th, '#ffb060');
    }
    hazeAtop(x, tw, th.haze, .3);
  }), .42, tw];
}
function buildNear(th) {
  const tw = 2600;
  return [tileLayer(tw, x => {
    const r = RNG(201 + th.id);
    if (th.pillars) {
      for (let i = 0; i < 4; i++) { const cx = 220 + i * 640 + r() * 200; stone(x, r, cx, 604, 130 + r() * 60, 380 + r() * 260, th, '#5ff0e0'); }
      for (let i = 0; i < 9; i++) { x.save(); x.translate(r() * tw, 600); x.rotate((r() - .5) * 1.2); stone(x, r, 0, 0, 50 + r() * 50, 30 + r() * 40, th, null); x.restore(); }
    } else {
      const n = th.trees >= 1 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const cx = (i + .5) * tw / n + (r() - .5) * 260, wb = 170 + r() * 90; trunk(x, r, cx, 604, -80, wb, wb * .7, th, true);
        const tips = []; for (let b = 0; b < 2; b++) branch(x, r, cx + (r() - .5) * wb * .3, 120 + r() * 200, -1.57 + (r() < .5 ? -1 : 1) * (.7 + r() * .6), 150 + r() * 90, 34, 2, th, tips);
        for (const t of tips) if (r() < th.canopy + .15) foliage(x, r, t[0], t[1], 80, 50, th.leaf, 110, 11);
        if (th.canopy > .5) for (let v = 0; v < 5; v++) { const vx = cx + (r() - .5) * wb * 2.4, vl = 120 + r() * 260; x.strokeStyle = th.bark[0]; x.lineWidth = 2 + r() * 2.5; x.beginPath(); x.moveTo(vx, -10); x.bezierCurveTo(vx + 30, vl * .4, vx - 30, vl * .7, vx + (r() - .5) * 40, vl); x.stroke(); for (let k = 0; k < 9; k++) leaf(x, vx + (r() - .5) * 26, r() * vl, 5 + r() * 5, r() * TAU, th.leaf[2 + (r() * 4 | 0)]); }
      }
      if (th.canopy > .5) for (let i = 0; i < 9; i++) foliage(x, r, r() * tw, -10 + r() * 50, 190, 70, th.leaf, 260, 13);
      if (th.stones) for (let i = 0; i < 3; i++) stone(x, r, 400 + i * 860 + r() * 200, 606, 90 + r() * 50, 220 + r() * 160, th, '#ffb060');
      for (let i = 0; i < 12; i++) foliage(x, r, r() * tw, 574 + r() * 16, 80 + r() * 90, 30 + r() * 26, th.lit, 200, 9);
    }
    for (let i = 0; i < 900; i++) { const bx = r() * tw, h = 16 + r() * 60, ln = (r() - .5) * 28; x.fillStyle = th.grass[r() * 3 | 0]; x.beginPath(); x.moveTo(bx - 2.5, 606); x.quadraticCurveTo(bx + ln * .3, 606 - h * .6, bx + ln, 606 - h); x.quadraticCurveTo(bx + ln * .5, 606 - h * .5, bx + 3, 606); x.fill(); }
    hazeAtop(x, tw, th.haze, .1);
  }), .8, tw];
}
function buildGround(th) {
  const tw = 2048;
  return [tileLayer(tw, x => {
    const r = RNG(301 + th.id), y0 = 572;
    const g = x.createLinearGradient(0, y0, 0, H); g.addColorStop(0, th.lit[3]); g.addColorStop(.25, th.lit[2]); g.addColorStop(.7, th.lit[1]); g.addColorStop(1, th.lit[0]);
    x.fillStyle = g; x.fillRect(0, y0, tw, H - y0);
    if (th.pillars) {
      for (let row = 0; row < 5; row++) { const yy = y0 + row * 30 + (row ? 4 : 0), hh = 30 + row * 2; let px = -r() * 80; while (px < tw) { const ww = 90 + r() * 150 + row * 20; x.fillStyle = th.lit[clamp(4 - row + (r() * 2 | 0) - 1, 0, 5)]; x.beginPath(); x.moveTo(px + 3, yy + 2); x.lineTo(px + ww - 3 + r() * 4, yy + 2 + r() * 3); x.lineTo(px + ww - 2, yy + hh - 2); x.lineTo(px + 2 + r() * 4, yy + hh - 3); x.fill(); x.strokeStyle = 'rgba(8,6,24,.5)'; x.lineWidth = 1.2; for (let k = 0; k < 2; k++) { x.beginPath(); let cx = px + r() * ww, cy = yy + 4; x.moveTo(cx, cy); for (let s = 0; s < 3; s++) { cx += (r() - .5) * 26; cy += hh / 3.4; x.lineTo(cx, cy); } x.stroke(); } px += ww; } }
      x.fillStyle = 'rgba(6,5,20,.5)'; for (let row = 0; row < 6; row++) x.fillRect(0, y0 + row * 30 + (row ? 2 : 0), tw, 3);
      for (let i = 0; i < 420; i++) { const bx = r() * tw, by = y0 + 2 + Math.floor(r() * 5) * 30 + r() * 6, h = 8 + r() * 22, ln = (r() - .5) * 14; x.fillStyle = th.grass[r() * 3 | 0]; x.beginPath(); x.moveTo(bx - 2, by); x.quadraticCurveTo(bx + ln * .3, by - h * .6, bx + ln, by - h); x.quadraticCurveTo(bx + ln * .5, by - h * .5, bx + 2.5, by); x.fill(); }
      for (let i = 0; i < 70; i++) { const bx = r() * tw, by = y0 + r() * 140; for (let p = 0; p < 5; p++) leaf(x, bx + Math.cos(p * 1.256) * 4, by + Math.sin(p * 1.256) * 3, 3.6, p * 1.256, p % 2 ? '#7ad0ff' : '#b0e8ff'); }
    } else {
      for (let i = 0; i < 11000; i++) { const t = Math.pow(r(), 1.25), y = y0 + 2 + t * (H - y0), idx = clamp(Math.floor(((1 - t) * .62 + r() * .55) * 6), 0, 5); leaf(x, r() * tw, y, 4 + t * 10 + r() * 3, r() * TAU, th.lit[idx]); }
      for (let i = 0; i < 700; i++) { const bx = r() * tw, h = 8 + r() * 22, ln = (r() - .5) * 16; x.fillStyle = th.grass[1 + (r() * 2 | 0)]; x.beginPath(); x.moveTo(bx - 2, y0 + 4); x.quadraticCurveTo(bx + ln * .3, y0 - h * .6, bx + ln, y0 - h); x.quadraticCurveTo(bx + ln * .5, y0 - h * .5, bx + 2.5, y0 + 4); x.fill(); }
    }
    x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(30,8,4,${.1 + r() * .12})`; x.beginPath(); x.ellipse(r() * tw, y0 + 20 + r() * 130, 60 + r() * 200, 8 + r() * 16, 0, 0, TAU); x.fill(); }
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 36; i++) { x.fillStyle = `rgba(${th.ray},${.05 + r() * .08})`; x.beginPath(); x.ellipse(r() * tw, y0 + 14 + r() * 100, 50 + r() * 150, 6 + r() * 12, 0, 0, TAU); x.fill(); }
  }), 1, tw];
}
function buildFg(th) {
  const tw = 2400;
  const raw = tileLayer(tw, x => {
    const r = RNG(401 + th.id); x.fillStyle = th.fg;
    for (let i = 0; i < 6; i++) { const cx = r() * tw, w = 130 + r() * 170, h = 46 + r() * 70; x.beginPath(); spline(x, [[cx - w, 724], [cx - w * .7, 724 - h * .7], [cx - w * .1, 724 - h], [cx + w * .5, 724 - h * .8], [cx + w, 724]], false); x.fill(); }
    for (let i = 0; i < 520; i++) { const bx = r() * tw, h = (22 + r() * 70) * (r() < .1 ? 1.4 : 1), ln = (r() - .5) * 50; x.beginPath(); x.moveTo(bx - 5, 722); x.quadraticCurveTo(bx + ln * .3, 722 - h * .6, bx + ln, 722 - h); x.quadraticCurveTo(bx + ln * .5, 722 - h * .5, bx + 6, 722); x.fill(); }
    if (th.canopy > .5) {
      const pal = [th.fg, mixc(th.fg, th.leaf[1], .4), mixc(th.fg, th.leaf[2], .55)];
      for (let i = 0; i < 6; i++) { const cx = r() * tw; foliage(x, r, cx, -14 + r() * 30, 230, 64, pal, 300, 15); x.strokeStyle = th.fg; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 200, -6); x.quadraticCurveTo(cx, 60, cx + 220, 0); x.stroke(); }
    }
  });
  const c = mk(tw, H), y = c.getContext('2d'); y.filter = 'blur(1.6px)'; y.drawImage(raw, 0, 0); return [c, 1.5, tw];
}
function buildTheme(i) {
  const th = THEMES[i]; if (th.built === W) return th;
  th.skyC = buildSky(th); if (!th.back) { th.back = [buildFar(th), buildMid(th), buildNear(th)]; th.groundL = buildGround(th); th.fgL = buildFg(th); }
  const rc = mk(W, H), x = rc.getContext('2d'), r = RNG(77);
  for (let k = 0; k < 7; k++) { const x0 = (260 + k * 170 + r() * 70) * W / 1280, w = 50 + r() * 90, g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, `rgba(${th.ray},${.14 + r() * .1})`); g.addColorStop(1, `rgba(${th.ray},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(x0, -20); x.lineTo(x0 + w, -20); x.lineTo(x0 + w - 380, 660); x.lineTo(x0 - 430, 660); x.fill(); }
  th.rays = rc;
  const vc = mk(W, H), v = vc.getContext('2d'), vg = v.createRadialGradient(W / 2, H * .46, H * .36, W / 2, H / 2, H * .98); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, rgba(th.fg, .78)); v.fillStyle = vg; v.fillRect(0, 0, W, H);
  th.vig = vc; th.built = W; return th;
}
function drawTile(ctx, L, cam, dy) { const c = L[0], tw = L[2]; let o = -((cam * L[1]) % tw); if (o > 0) o -= tw; for (let x = o; x < W; x += tw) ctx.drawImage(c, Math.round(x), dy || 0); }
function drawBack(ctx, th, cam) { ctx.drawImage(th.skyC, 0, 0); for (const L of th.back) drawTile(ctx, L, cam); drawTile(ctx, th.groundL, cam); }
function drawFront(ctx, th, cam, t) {
  drawTile(ctx, th.fgL, cam);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .75 + Math.sin(t * .7) * .25; ctx.drawImage(th.rays, Math.sin(t * .23) * 30 - 20, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(th.vig, 0, 0);
}

/* ---------- heroína ---------- */
function ik(ax, ay, bx, by, l1, l2, dir) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); const m = l1 + l2 - .01;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; } if (d < 1) d = 1;
  const a = Math.atan2(dy, dx), c = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(a + c * dir) * l1, ay + Math.sin(a + c * dir) * l1, ax + dx, ay + dy];
}
const ATK_ARC = { 1: [-2.3, 1.15], 2: [1.5, -1.6], 3: [-2.95, 1.45], 4: [-2.7, 2.3], 5: [1.57, 1.57], 6: [-3.05, 1.75] };
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function angLerp(a, b, k) { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + d * k; }
function atkCurve(p, u) {
  const arc = ATK_ARC[p.atkN] || ATK_ARC[1], a0 = arc[0], a1 = arc[1], d = Math.sign(a1 - a0) || 1, back = a0 - d * .34;
  if (p.atkN === 5) return { a: a0, e: 1 };
  if (u < .15) { const k = Math.sin(u / .15 * Math.PI / 2); return { a: angLerp(p.swFrom === undefined ? a0 : p.swFrom, back, k), e: -.25 * k }; }
  if (u < .45) { const k = eio((u - .15) / .3); return { a: lerp(back, a1 + d * .22, k), e: lerp(-.25, 1.08, k) }; }
  if (u < .66) { const k = (u - .45) / .21, s = k * k * (3 - 2 * k); return { a: a1 + d * .22 * (1 - s), e: 1.08 - .08 * s }; }
  return { a: a1, e: 1 };
}
function chaikin(pts, it) { for (let n = 0; n < it; n++) { if (pts.length < 3) break; const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); } o.push(pts[pts.length - 1]); pts = o; } return pts; }
function heroPose(p) {
  const t = p.st_t; let hipY = -56, hipX = 0, lean = .05, fL = [-11, 0], fR = [12, 0], swA = 2.5, hand = null, handB = null, tw = 0, bd = 0;
  const br = Math.sin(p.time * 2.6);
  switch (p.state) {
    case 'idle': hipY += br * 1.2 + 6; lean = .3 + br * .012; fL = [-17, 0]; fR = [16, 0]; swA = 2.9 + br * .025; hand = [-9, 22]; handB = [7, 17 + br]; tw = -.3 + br * .03; bd = .1 + br * .015; break;
    case 'run': { const u = p.runT * 13; lean = .34; hipY += 3 - Math.abs(Math.cos(u)) * 3.5; fL = [-Math.cos(u) * 25 - 3, Math.sin(u) > 0 ? -Math.sin(u) * 17 : 0]; fR = [Math.cos(u) * 25 - 3, Math.sin(u) < 0 ? Math.sin(u) * 17 : 0]; swA = 2.86 + Math.sin(u * 2) * .07; hand = [-11.5 + Math.sin(u * 2) * 1.2, 19.5 - Math.abs(Math.cos(u)) * 1.5]; handB = [Math.cos(u) * 13 + 3, 17 - Math.abs(Math.cos(u)) * 4]; tw = -Math.cos(u) * .3; bd = .1 + Math.sin(u * 2) * .03; break; }
    case 'jump': lean = .14; fL = [-15, -8]; fR = [13, -24]; swA = 2.15; handB = [10, -6]; tw = -.25; bd = -.06; break;
    case 'fall': lean = -.08; fL = [-16, -4]; fR = [10, -14]; swA = -2.5; handB = [-12, 6]; tw = .1; bd = .12; break;
    case 'dash': lean = .85; hipY = -40; fL = [-38, -7]; fR = [-16, -14]; swA = 3.0; hand = [-13, 18]; handB = [-16, 6]; tw = .35; bd = .2; break;
    case 'guard': lean = -.1; hipY += 2; fL = [-17, 0]; fR = [16, 0]; swA = -1.2; hand = [17, 6]; handB = [19, 7]; tw = .25; bd = .08; break;
    case 'hurt': lean = -.5; fL = [-6, 0]; fR = [16, -6]; swA = 1.9; handB = [-14, -4]; tw = -.45; bd = -.28; break;
    case 'cast': lean = .24; fL = [-19, 0]; fR = [19, 0]; swA = 2.9; hand = [-11, 20]; handB = [24, -5]; tw = .5; bd = .05; break;
    case 'dead': lean = 1.45; hipY = -10; hipX = -10; fL = [-48, 0]; fR = [-38, -2]; swA = .15; hand = [20, 16]; break;
    case 'atk': {
      const u = clamp(t / Math.min(p.atkDur, .6), 0, 1), cv = atkCurve(p, u), e = cv.e, rise = p.atkN === 2;
      swA = cv.a; lean = p.atkN === 5 ? .1 : rise ? lerp(.42, .02, e) : lerp(-.14, .44, e); hipX = lerp(-2, 7, e); hipY += 2 + e * 2.5; fL = [-19 - e * 5, 0]; fR = [15 + e * 10, 0]; handB = [-13 - e * 5, 11 + e * 4];
      tw = p.atkN === 5 ? .1 : clamp(lerp(-.45, .72, e), -.8, .8); bd = p.atkN === 5 ? .1 : rise ? lerp(.24, -.14, e) : lerp(-.14, .26, e);
      if (!p.onG) { fL = [-15, -6]; fR = [13, -18]; hipY = -56; } break;
    }
  }
  if (p.landT > 0) { hipY += 7 * p.landT / .14; bd += .12 * p.landT / .14; }
  const hip = [hipX, hipY], sh = [hipX + Math.sin(lean) * 31, hipY - Math.cos(lean) * 31 - (p.state === 'idle' ? br * .5 : 0)], head = [sh[0] + Math.sin(lean) * 11.5 + 1.5, sh[1] - Math.cos(lean) * 11.5];
  if (!hand) hand = p.state === 'atk' ? [Math.cos(swA) * 25 + 2, Math.sin(swA) * 25 + 3] : [Math.cos(swA) * 17 + 2, Math.sin(swA) * 17 + 10];
  const hd = [sh[0] + hand[0], sh[1] + hand[1]], hb = handB ? [sh[0] + handB[0], sh[1] + handB[1]] : [sh[0] - 9, sh[1] + 21];
  return { hip, sh, head, fL, fR, swA, hd, hb, lean, tw, bd, raw: p.state === 'atk' };
}
function blendPose(a, b, k) {
  if (!a) return b; const o = {};
  for (const n of ['hip', 'sh', 'head', 'fL', 'fR', 'hd', 'hb']) o[n] = [lerp(a[n][0], b[n][0], k), lerp(a[n][1], b[n][1], k)];
  let d = b.swA - a.swA; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; o.swA = a.swA + d * k; o.lean = lerp(a.lean, b.lean, k); o.tw = lerp(a.tw || 0, b.tw || 0, k); o.bd = lerp(a.bd || 0, b.bd || 0, k);
  if (b.raw) { o.swA = b.swA; o.hd = [o.sh[0] + b.hd[0] - b.sh[0], o.sh[1] + b.hd[1] - b.sh[1]]; } return o;
}
function heroWorld(p, po) {
  const f = p.face, wx = v => p.x + f * v[0] * HSC, wy = v => p.y + v[1] * HSC;
  return { base: [wx(po.hd), wy(po.hd)], tip: [p.x + f * (po.hd[0] + Math.cos(po.swA) * 98) * HSC, p.y + (po.hd[1] + Math.sin(po.swA) * 98) * HSC],
    neck: [wx([po.sh[0] - 4, 0]), wy([0, po.sh[1] - 5])], cape: [wx([po.sh[0] - 6, 0]), wy([0, po.sh[1] + 1])], hair: [wx([po.head[0] - 8, 0]), wy([0, po.head[1] - 1])] };
}
function chainStep(ch, ax, ay, dt, wind, len) {
  ch[0].x = ax; ch[0].y = ay;
  for (let i = 1; i < ch.length; i++) { const p = ch[i], vx = (p.x - p.px) * .9, vy = (p.y - p.py) * .9; p.px = p.x; p.py = p.y; p.x += vx + wind * dt + Math.sin(i * .9 + ay * .02 + ax * .01) * .15; p.y += vy + 420 * dt * dt + .6; }
  for (let k = 0; k < 2; k++) for (let i = 1; i < ch.length; i++) { const a = ch[i - 1], b = ch[i]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; b.x = a.x + dx / d * len; b.y = a.y + dy / d * len; }
}
function drawChain(ctx, ch, w0, w1, col, glow) {
  ctx.lineCap = 'round'; if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 12; }
  for (let i = 1; i < ch.length; i++) { ctx.strokeStyle = col; ctx.lineWidth = lerp(w0, w1, i / ch.length); ctx.beginPath(); ctx.moveTo(ch[i - 1].x, ch[i - 1].y); ctx.lineTo(ch[i].x, ch[i].y); ctx.stroke(); }
  ctx.shadowBlur = 0;
}
function seg(ctx, pts, w, col, out) {
  for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? col : out; ctx.lineWidth = k ? w : w + 3; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
}
const HR = 4; let _HERO = null;
function heroPart(box, draw, dark) {
  const [x0, y0, x1, y1] = box, pad = 2, w = Math.ceil((x1 - x0 + pad * 2) * HR), h = Math.ceil((y1 - y0 + pad * 2) * HR), c = mk(w, h), x = c.getContext('2d');
  x.scale(HR, HR); x.translate(-x0 + pad, -y0 + pad); x.lineCap = 'round'; x.lineJoin = 'round'; draw(x);
  if (dark) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,10,40,.42)'; x.fillRect(0, 0, w, h); }
  const o = mk(w, h), y = o.getContext('2d'), k = HR * .7;
  for (let i = 0; i < 12; i++) y.drawImage(c, Math.cos(i * TAU / 12) * k, Math.sin(i * TAU / 12) * k);
  y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1b1024'; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0);
  return { c: o, ox: x0 - pad, oy: y0 - pad, r: HR };
}
function lin(x, x0, y0, x1, y1, ...cs) { const g = x.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; }
function shp(x, fill, pts, stroke, lw) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let q = 2; q < pts.length; q += 2) x.lineTo(pts[q], pts[q + 1]); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || .6; x.stroke(); } }
function heroSprites() {
  if (_HERO) return _HERO;
  const GOLD = '#f6c954', GL = '#ffeeb0', GD = '#a8721a', ST = ['#eef6ff', '#b4cdea', '#7397c4', '#3c5886'], TEAL = '#34e0cc', S = {};
  const steelV = (x, y0, y1) => lin(x, 0, y0, 0, y1, ST[0], ST[1], ST[2], ST[3]), steelH = (x, x0, x1) => lin(x, x0, 0, x1, 0, ST[3], ST[2], ST[1], ST[0]);
  const mkHead = blink => heroPart([-25, -25, 21, 28], x => {
    x.fillStyle = lin(x, 0, -16, 0, 26, '#efecf9', '#cfc9e4', '#9e97c2'); x.beginPath(); x.moveTo(4, -14.5); x.bezierCurveTo(-9, -18.5, -21, -10, -19.6, 3); x.bezierCurveTo(-21, 14, -17, 21, -11, 26); x.lineTo(-7, 19); x.lineTo(-5, 23); x.lineTo(-2, 8); x.fill();
    x.strokeStyle = 'rgba(120,112,168,.8)'; x.lineWidth = .45; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-2 - i * .8, -13 + i * .7); x.bezierCurveTo(-16 + i * .4, -6, -18 + i * .9, 8, -12 + i * .8, 23 - i * 1.4); x.stroke(); }
    x.fillStyle = '#e9b698'; x.beginPath(); x.ellipse(-3.6, 3.4, 2.5, 3.4, -.2, 0, TAU); x.fill(); x.strokeStyle = '#c98a6e'; x.lineWidth = .5; x.beginPath(); x.arc(-3.4, 3.4, 1.3, .6, 3.6); x.stroke();
    x.fillStyle = TEAL; x.beginPath(); x.moveTo(-3.8, 6.6); x.lineTo(-2.6, 9); x.lineTo(-3.8, 11.6); x.lineTo(-5, 9); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(-3.8, 6.4, .8, 0, TAU); x.fill();
    const sk = x.createRadialGradient(7, -1, 1, 2, 2, 14); sk.addColorStop(0, '#fff1e2'); sk.addColorStop(.6, '#f6d0b2'); sk.addColorStop(1, '#d39a7c');
    x.save(); x.beginPath(); x.moveTo(-6, -9); x.bezierCurveTo(1, -13.5, 9.6, -11, 11.2, -4.6); x.lineTo(11.7, -1.2); x.quadraticCurveTo(11.3, .7, 12.1, 2.3); x.lineTo(14.3, 5.3); x.lineTo(12.3, 6.5); x.lineTo(12.7, 7.6); x.lineTo(13, 8.6); x.lineTo(12.1, 9.4); x.lineTo(12.6, 10.6); x.quadraticCurveTo(12.5, 12.9, 10, 13.7); x.quadraticCurveTo(4, 14.3, -1, 10.5); x.quadraticCurveTo(-5.6, 7, -6.6, 3); x.closePath(); x.fillStyle = sk; x.fill(); x.clip();
    x.fillStyle = 'rgba(140,84,120,.26)'; x.beginPath(); x.ellipse(3, -6.8, 12, 4.4, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(176,104,88,.34)'; x.beginPath(); x.moveTo(-6, 4); x.quadraticCurveTo(-2, 10, 4, 12.2); x.quadraticCurveTo(9, 13.4, 12.6, 11); x.lineTo(12, 15); x.lineTo(-8, 14); x.fill();
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(8.6, 4.6, 2.2, 1.2, .5, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,110,110,.14)'; x.beginPath(); x.ellipse(5.6, 6.4, 3, 1.5, .2, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(176,104,88,.8)'; x.lineWidth = .5; x.beginPath(); x.moveTo(11.6, 2.6); x.quadraticCurveTo(12, 4.6, 13.2, 5.6); x.stroke(); x.fillStyle = 'rgba(120,60,50,.8)'; x.beginPath(); x.ellipse(12.7, 6, .5, .3, .4, 0, TAU); x.fill();
    if (!blink) {
      shp(x, '#fff', [5.4, 1.7, 8, .2, 10.9, .8, 8.8, 2.7]);
      x.fillStyle = '#1a8f9a'; x.beginPath(); x.ellipse(8.5, 1.4, 1.05, 1.2, 0, 0, TAU); x.fill(); x.fillStyle = '#071420'; x.beginPath(); x.arc(8.7, 1.4, .55, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(8.1, 1, .3, 0, TAU); x.fill();
      x.strokeStyle = '#22101c'; x.lineWidth = 1; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(4.4, 1.3); x.lineTo(5.2, 1.9); x.lineTo(8, 0); x.lineTo(11.2, .7); x.stroke(); x.lineWidth = .4; x.beginPath(); x.moveTo(5.6, 2); x.lineTo(8.8, 2.9); x.stroke(); x.lineJoin = 'round';
    } else { x.strokeStyle = '#22101c'; x.lineWidth = .95; x.beginPath(); x.moveTo(5, 1.9); x.quadraticCurveTo(8, 2.6, 11, 1.2); x.stroke(); }
    x.strokeStyle = '#6f688e'; x.lineWidth = 1.15; x.beginPath(); x.moveTo(4.4, -2); x.quadraticCurveTo(7.6, -2.4, 11, -.3); x.stroke();
    shp(x, '#c45c68', [11, 8.5, 12.7, 7.7, 13, 8.6, 12.1, 9.3]); shp(x, '#dc8088', [11.2, 9.2, 12.1, 9.4, 12.5, 10.4, 11.6, 10.4]); x.strokeStyle = '#7a2c38'; x.lineWidth = .4; x.beginPath(); x.moveTo(10.4, 8.8); x.lineTo(12.6, 9); x.stroke();
    x.restore();
    x.fillStyle = lin(x, 0, -17, 0, 16, '#ffffff', '#f1eefa', '#c2bcda'); x.beginPath(); x.moveTo(-13.4, 2); x.bezierCurveTo(-17, -10, -6, -18.4, 3, -16.8); x.bezierCurveTo(12, -15.8, 15.4, -8, 13.8, -1.4);
    x.lineTo(11.4, -5.8); x.lineTo(10.8, -1); x.lineTo(7.8, -6.4); x.lineTo(6.2, -1.2); x.lineTo(3.2, -7); x.lineTo(1.2, .8); x.lineTo(-1, -5.2); x.lineTo(-2.2, 4.4); x.bezierCurveTo(-2.6, 10, -4.4, 15, -6.6, 18.4); x.lineTo(-8, 10); x.lineTo(-10.6, 14.6); x.closePath(); x.fill();
    x.fillStyle = 'rgba(150,140,196,.45)'; x.beginPath(); x.moveTo(-13.4, 2); x.bezierCurveTo(-15.6, -4, -13, -11, -8, -14); x.bezierCurveTo(-11, -8, -11.4, 0, -10.6, 14.6); x.fill();
    x.strokeStyle = 'rgba(140,132,186,.8)'; x.lineWidth = .42; for (const e of [[11.4, -5.8], [9.2, -3.4], [7.8, -6.4], [5, -3.6], [3.2, -7], [.6, -2.4], [-1, -5.2], [-3.6, 8], [-6.4, 16], [-8.4, 9], [-10.4, 12]]) { x.beginPath(); x.moveTo(.6, -16); x.quadraticCurveTo(e[0] * .75 - 1, -12.5, e[0], e[1]); x.stroke(); }
    for (const [sx, sa, sl] of [[9.5, 1.15, 8], [6.5, 1.3, 10], [3, 1.5, 11], [-.5, 1.75, 10], [12, .9, 6]]) { spike(x, sx, -11.5, sa, sl + 1, 4.4, '#a9a2c6'); spike(x, sx, -11.6, sa, sl, 3.4, sx > 5 ? '#ffffff' : '#e6e2f4'); }
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.7; x.beginPath(); x.moveTo(-10, -9.6); x.quadraticCurveTo(0, -15, 10, -10.8); x.stroke(); x.lineWidth = .7; x.beginPath(); x.moveTo(-5.4, 2); x.quadraticCurveTo(-4.6, 9, -6.2, 14); x.stroke();
    for (const [a2, l] of [[-2.2, 15], [-2.48, 12.5], [-2.76, 10], [-3.02, 7.5]]) { spike(x, -6.4, -8.8, a2, l + 1.2, 5.6, GD); spike(x, -6.4, -8.8, a2, l, 4.3, '#fffaea'); spike(x, -6.4, -8.8, a2 + .05, l * .7, 1.4, '#e4d6b4'); }
    x.strokeStyle = GD; x.lineWidth = 2.6; x.beginPath(); x.moveTo(-11.8, -6); x.quadraticCurveTo(0, -11, 13, -6.8); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = 1.7; x.stroke(); x.strokeStyle = GL; x.lineWidth = .5; x.beginPath(); x.moveTo(-11, -6.6); x.quadraticCurveTo(0, -11.5, 12.4, -7.3); x.stroke();
    x.fillStyle = GD; x.beginPath(); x.arc(-6.4, -8.6, 2.6, 0, TAU); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(-6.4, -8.6, 2, 0, TAU); x.fill(); x.fillStyle = TEAL; x.beginPath(); x.arc(-6.4, -8.6, 1, 0, TAU); x.fill();
    shp(x, TEAL, [10.4, -9.6, 11.8, -7.6, 10.4, -5.4, 9, -7.6], GD, .4); x.fillStyle = '#fff'; x.beginPath(); x.arc(10, -8, .4, 0, TAU); x.fill();
  });
  S.head = mkHead(0); S.headB = mkHead(1);
  /* torso en tres piezas: pelvis, pecho (columna de 2 segmentos) y manto de piel (con resorte) */
  const suit = x => { x.fillStyle = lin(x, -10, 0, 10, 0, '#131f42', '#243f7a', '#3862a6'); x.beginPath(); x.moveTo(-6.8, 2.4); x.lineTo(-7.6, -10); x.bezierCurveTo(-10.2, -18, -10.8, -24, -9.2, -30.4); x.lineTo(9.8, -30.4); x.bezierCurveTo(11.4, -23, 9.2, -15, 7.2, -10); x.lineTo(6.8, 2.4); x.closePath(); x.fill(); };
  S.pelvis = heroPart([-14, -20, 14, 8], x => {
    x.save(); x.beginPath(); x.roundRect(-12, -17, 24, 22, 5); x.clip(); suit(x); x.restore();
    for (let i = 0; i < 2; i++) { const y0 = -11.6 + i * 4.2; x.fillStyle = steelV(x, y0, y0 + 4.6); x.beginPath(); x.moveTo(-5.6, y0); x.lineTo(7.4 - i * .3, y0); x.lineTo(7 - i * .3, y0 + 4.4); x.quadraticCurveTo(1, y0 + 5.6, -5.2, y0 + 4.4); x.fill(); x.strokeStyle = GD; x.lineWidth = .5; x.beginPath(); x.moveTo(-5.2, y0 + 4.4); x.quadraticCurveTo(1, y0 + 5.6, 7 - i * .3, y0 + 4.4); x.stroke(); }
    x.fillStyle = lin(x, 0, -3.8, 0, 2.4, '#a86c3a', '#5a3216'); x.fillRect(-7.6, -3.4, 14.6, 5.4); x.strokeStyle = 'rgba(40,18,6,.6)'; x.lineWidth = .4; x.beginPath(); x.moveTo(-7.4, -2.4); x.lineTo(6.8, -2.4); x.moveTo(-7.4, 1); x.lineTo(6.8, 1); x.stroke();
    x.fillStyle = GD; x.fillRect(-.6, -4.6, 5.8, 7.6); x.fillStyle = lin(x, 0, -4, 0, 3, GL, GOLD, GD); x.fillRect(0, -4, 4.6, 6.4); x.fillStyle = TEAL; x.beginPath(); x.arc(2.3, -.8, 1.35, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(1.9, -1.2, .4, 0, TAU); x.fill();
    x.fillStyle = '#6a3e1e'; x.beginPath(); x.roundRect(-7, -1, 4.6, 5.6, 1.2); x.fill(); x.fillStyle = GOLD; x.fillRect(-5.2, .6, 1, 1.2);
  });
  S.chest = heroPart([-18, -44, 18, -5], x => {
    x.fillStyle = '#e9b698'; x.fillRect(-1.5, -38, 5, 9); x.fillStyle = steelV(x, -36, -29); x.beginPath(); x.moveTo(-3.4, -33.5); x.lineTo(5.6, -33.5); x.lineTo(6.6, -29); x.lineTo(-4.4, -29); x.fill();
    x.save(); x.beginPath(); x.roundRect(-14, -34, 28, 25, [0, 0, 6, 6]); x.clip(); suit(x); x.restore();
    x.fillStyle = steelV(x, -30, -10); x.beginPath(); x.moveTo(-3, -29.4); x.lineTo(9.4, -29.4); x.bezierCurveTo(11, -22.5, 9.6, -16, 6.8, -11.2); x.lineTo(-2, -11.2); x.bezierCurveTo(-4.6, -17, -4.4, -24, -3, -29.4); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = .9; x.beginPath(); x.moveTo(7.8, -27); x.quadraticCurveTo(9.6, -20.5, 6.8, -14); x.stroke();
    x.strokeStyle = GD; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-2, -11.2); x.lineTo(6.8, -11.2); x.moveTo(-3, -29.4); x.lineTo(2.6, -23); x.lineTo(9.2, -29.4); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = .9; x.stroke();
    x.strokeStyle = GOLD; x.lineWidth = .55; x.beginPath(); x.moveTo(2.6, -21); x.bezierCurveTo(-1.6, -19, -2, -15, .8, -13.4); x.moveTo(2.6, -21); x.bezierCurveTo(6.8, -19, 7, -15, 4.4, -13.4); x.moveTo(2.6, -22); x.lineTo(2.6, -12.4); x.stroke();
    shp(x, TEAL, [2.6, -20.4, 4.3, -18, 2.6, -15.4, .9, -18], GD, .4); x.fillStyle = '#fff'; x.beginPath(); x.arc(2.2, -18.6, .45, 0, TAU); x.fill();
    x.fillStyle = ST[3]; for (const q of [[-1.6, -26.6], [8, -26.4], [-1, -13.4], [6.2, -13.4]]) { x.beginPath(); x.arc(q[0], q[1], .55, 0, TAU); x.fill(); }
  });
  S.mantle = heroPart([-19, -41, 19, -15], x => {
    x.fillStyle = '#f6f2fc'; x.beginPath(); x.ellipse(0, -31.6, 12.4, 4.8, 0, 0, TAU); x.fill();
    const fc = ['#ffffff', '#ece6f6', '#cbc2e0', '#fbf8ff', '#b4a9d2'];
    for (let i = 0; i < 34; i++) { const t2 = i / 33, px = -13 + t2 * 26, row = i % 3; spike(x, px, -31.6 + row * 1.9 + Math.abs(t2 - .5) * 3.4, Math.PI / 2 + (t2 - .5) * 1.8 + (hsh(i, 3) - .5) * .4, 6.5 + hsh(i, 5) * 5 + row * 1.8, 4.4, fc[(i * 7) % 5]); }
    for (let i = 0; i < 14; i++) spike(x, -10.6 + i * 1.7, -34, -Math.PI / 2 + (i - 6.5) * .15, 3.6 + hsh(i, 8) * 2.2, 3.4, fc[i % 2 ? 0 : 3]);
    x.fillStyle = GD; x.beginPath(); x.arc(4.6, -30, 2.7, 0, TAU); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(4.6, -30, 2.1, 0, TAU); x.fill(); x.fillStyle = TEAL; x.beginPath(); x.arc(4.6, -30, 1.05, 0, TAU); x.fill();
  });
  /* mechón suelto de la nuca (resorte) */
  S.lock = heroPart([-6, -2, 6, 18], x => { for (const [ox, a, l, c] of [[-2.4, 1.75, 15, '#bdb6d8'], [2, 1.42, 13, '#d9d4ec'], [0, 1.6, 16, '#f1eefa']]) { spike(x, ox, 0, a, l, 4.6, c); } x.strokeStyle = 'rgba(140,132,186,.7)'; x.lineWidth = .4; x.beginPath(); x.moveTo(.2, 1); x.quadraticCurveTo(.6, 8, -.4, 14); x.stroke(); });
  const SL0 = '#111d40', SL1 = '#27468a', SL2 = '#3a64ac';
  const trim = (x, q, w) => { x.beginPath(); x.moveTo(q[0], q[1]); if (q.length > 4) x.quadraticCurveTo(q[2], q[3], q[4], q[5]); else x.lineTo(q[2], q[3]); x.strokeStyle = GD; x.lineWidth = w + .75; x.stroke(); x.strokeStyle = GOLD; x.lineWidth = w; x.stroke(); };
  /* brazo: origen en el hombro, +y hacia el codo (16 u). Manga ahusada con bíceps y rerebrace */
  const arm = dk => heroPart([-6, -5, 6, 20.5], x => {
    x.fillStyle = lin(x, -3.6, 0, 3.6, 0, SL0, SL1, SL2); x.beginPath(); x.moveTo(-3.3, 0); x.bezierCurveTo(-3.4, -4.4, 3.4, -4.4, 3.3, 0); x.bezierCurveTo(4, 5, 3.3, 11, 2.7, 15.8); x.bezierCurveTo(2.7, 19.4, -2.7, 19.4, -2.7, 15.8); x.bezierCurveTo(-3.3, 11, -3.7, 5, -3.3, 0); x.fill();
    x.strokeStyle = 'rgba(150,190,255,.3)'; x.lineWidth = .35; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-2.7, 13.6 + i * 1.15); x.quadraticCurveTo(0, 14.5 + i * 1.15, 2.7, 13.6 + i * 1.15); x.stroke(); }
    x.fillStyle = steelH(x, -3.9, 3.9); x.beginPath(); x.moveTo(-3.75, 4.4); x.quadraticCurveTo(0, 3.1, 3.95, 4.4); x.bezierCurveTo(4.1, 7, 3.7, 10, 3.25, 12.3); x.quadraticCurveTo(0, 13.9, -3.2, 12.3); x.bezierCurveTo(-3.6, 10, -3.9, 7, -3.75, 4.4); x.fill();
    x.strokeStyle = 'rgba(30,50,90,.6)'; x.lineWidth = .4; x.beginPath(); x.moveTo(-3.6, 8.2); x.quadraticCurveTo(0, 9.4, 3.7, 8.2); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = .65; x.beginPath(); x.moveTo(2.3, 5.2); x.quadraticCurveTo(2.5, 8.5, 1.9, 11.6); x.stroke();
    trim(x, [-3.2, 12.3, 0, 13.9, 3.25, 12.3], .7);
  }, dk);
  /* antebrazo: origen en el codo, +y hacia la muñeca (14.5 u). Vambrace ahusado con puño dorado */
  const fore = dk => heroPart([-6, -4.5, 6, 18.5], x => {
    x.fillStyle = lin(x, -3, 0, 3, 0, SL0, SL1, SL2); x.beginPath(); x.moveTo(-2.75, 0); x.bezierCurveTo(-2.85, -3.7, 2.85, -3.7, 2.75, 0); x.lineTo(2.7, 5); x.lineTo(-2.7, 5); x.fill();
    x.fillStyle = lin(x, 0, 11, 0, 17, '#6a442a', '#2e1c10'); x.beginPath(); x.roundRect(-2.1, 11, 4.2, 5.8, 1.8); x.fill();
    x.fillStyle = steelH(x, -3.6, 3.6); x.beginPath(); x.moveTo(-3.2, 2.7); x.quadraticCurveTo(0, 1.5, 3.3, 2.7); x.bezierCurveTo(4, 5.6, 3.2, 9.6, 2.6, 13); x.quadraticCurveTo(0, 14, -2.6, 13); x.bezierCurveTo(-3, 9.6, -3.7, 5.6, -3.2, 2.7); x.fill();
    x.strokeStyle = 'rgba(30,50,90,.6)'; x.lineWidth = .4; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(-3.2 + i * .3, 5.6 + i * 3.4); x.quadraticCurveTo(0, 6.6 + i * 3.4, 3.4 - i * .4, 5.6 + i * 3.4); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = .65; x.beginPath(); x.moveTo(2.1, 3.8); x.quadraticCurveTo(2.5, 8, 1.6, 12.2); x.stroke();
    trim(x, [-3.2, 2.7, 0, 1.5, 3.3, 2.7], .6);
    shp(x, GD, [-2.95, 12.1, 2.95, 12.1, 3.45, 14.6, -3.45, 14.6]); shp(x, lin(x, -3, 0, 3, 0, GD, GOLD, GL), [-2.65, 12.45, 2.65, 12.45, 3.05, 14.25, -3.05, 14.25]);
  }, dk);
  /* codal: +y apunta hacia fuera del pliegue */
  const couter = dk => heroPart([-5, -5, 5, 7], x => {
    const pa = () => { x.beginPath(); x.moveTo(-3.2, -1.2); x.quadraticCurveTo(0, -4.4, 3.2, -1.2); x.quadraticCurveTo(3.3, 2.3, 0, 5.4); x.quadraticCurveTo(-3.3, 2.3, -3.2, -1.2); x.closePath(); };
    pa(); x.fillStyle = lin(x, -3, -3, 3, 4, ST[0], ST[1], ST[2], ST[3]); x.fill(); x.strokeStyle = GD; x.lineWidth = 1.1; x.stroke(); x.strokeStyle = GOLD; x.lineWidth = .55; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = .5; x.beginPath(); x.moveTo(-.9, -2.6); x.quadraticCurveTo(-1.6, .6, -.2, 3.6); x.stroke();
    x.fillStyle = GD; x.beginPath(); x.arc(.3, .2, 1.25, 0, TAU); x.fill(); x.fillStyle = GL; x.beginPath(); x.arc(.3, .2, .8, 0, TAU); x.fill();
  }, dk);
  /* guantelete: origen en el centro del agarre, x a lo largo de la empuñadura, muñeca hacia -y */
  const hand = dk => heroPart([-6, -7, 6.5, 6], x => {
    x.fillStyle = lin(x, 0, -6, 0, 0, '#5a3a22', '#2e1c10'); x.beginPath(); x.roundRect(-2.3, -6.2, 4.6, 4, 1.2); x.fill();
    x.fillStyle = lin(x, -4, 0, 4, 0, ST[3], ST[2], ST[1], ST[0]); x.beginPath(); x.moveTo(-2.5, -5.2); x.lineTo(2.5, -5.2); x.quadraticCurveTo(4, -3.2, 4, -.6); x.lineTo(-4, -.6); x.quadraticCurveTo(-4, -3.2, -2.5, -5.2); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = .5; x.beginPath(); x.moveTo(2.4, -4.4); x.quadraticCurveTo(3.2, -3, 3.2, -1.6); x.stroke();
    for (let i = 0; i < 4; i++) { const fx0 = -4 + i * 2, h = 4.5 - Math.abs(i - 1.6) * .4; x.fillStyle = lin(x, 0, -1, 0, 3.8, ST[1], ST[2], ST[3]); x.beginPath(); x.roundRect(fx0 + .08, -.9, 1.84, h, [.2, .2, .95, .95]); x.fill(); x.strokeStyle = 'rgba(20,34,70,.8)'; x.lineWidth = .35; x.stroke(); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(fx0 + 1.2, -.2, .35, 2); x.strokeStyle = 'rgba(20,34,70,.6)'; x.lineWidth = .3; x.beginPath(); x.moveTo(fx0 + .2, 1.5); x.lineTo(fx0 + 1.8, 1.5); x.stroke(); }
    x.fillStyle = lin(x, 0, 0, 0, 3.4, ST[0], ST[2]); x.beginPath(); x.ellipse(3.9, 1, 1.5, 2.3, -.35, 0, TAU); x.fill(); x.strokeStyle = 'rgba(20,34,70,.8)'; x.lineWidth = .35; x.stroke();
    x.fillStyle = GD; x.beginPath(); x.roundRect(-4.3, -1.9, 8.6, 2, .7); x.fill(); x.fillStyle = lin(x, 0, -1.8, 0, 0, GL, GOLD); x.beginPath(); x.roundRect(-4, -1.65, 8, 1.35, .5); x.fill();
    x.fillStyle = GD; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(-3 + i * 2, -1, .38, 0, TAU); x.fill(); }
  }, dk);
  /* hombrera: origen en la articulación del hombro, +y hacia el brazo; láminas + cúpula */
  const pauld = dk => heroPart([-9.5, -9, 9.5, 12.5], x => {
    const lame = (y0, hw, h) => { x.fillStyle = steelV(x, y0 - 2, y0 + h + 1); x.beginPath(); x.moveTo(-hw, y0); x.quadraticCurveTo(0, y0 - 2.2, hw, y0); x.lineTo(hw - .6, y0 + h - 1.6); x.quadraticCurveTo(0, y0 + h + 1.3, -hw + .6, y0 + h - 1.6); x.closePath(); x.fill(); trim(x, [-hw + .6, y0 + h - 1.6, 0, y0 + h + 1.3, hw - .6, y0 + h - 1.6], .6); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = .5; x.beginPath(); x.moveTo(hw * .45, y0 + .6); x.lineTo(hw * .5, y0 + h - 1.6); x.stroke(); };
    lame(5.4, 4.4, 4.8); lame(2.2, 5.1, 5);
    const dome = () => { x.beginPath(); x.moveTo(-6.3, 2.4); x.bezierCurveTo(-7.6, -3.6, -3.8, -7.2, 0, -7.2); x.bezierCurveTo(3.8, -7.2, 7.6, -3.6, 6.3, 2.4); x.quadraticCurveTo(0, 5.6, -6.3, 2.4); x.closePath(); };
    const rg = x.createRadialGradient(2.4, -4, .5, 0, -1, 9); rg.addColorStop(0, '#ffffff'); rg.addColorStop(.3, ST[1]); rg.addColorStop(.75, ST[2]); rg.addColorStop(1, ST[3]); dome(); x.fillStyle = rg; x.fill();
    x.save(); dome(); x.clip(); x.strokeStyle = 'rgba(30,50,90,.5)'; x.lineWidth = .45; x.beginPath(); x.moveTo(-6.6, -.6); x.quadraticCurveTo(0, 2.2, 6.6, -.6); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = .7; x.beginPath(); x.moveTo(1.4, -6.2); x.quadraticCurveTo(5, -4.6, 5.4, -.8); x.stroke(); x.restore();
    trim(x, [-6.3, 2.4, 0, 5.6, 6.3, 2.4], .9);
    x.strokeStyle = GD; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-5.4, -3.4); x.quadraticCurveTo(0, -8.6, 5.4, -3.4); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = .6; x.stroke();
    shp(x, TEAL, [0, -3.6, 1.7, -1.2, 0, 1.4, -1.7, -1.2], GD, .45); x.fillStyle = '#fff'; x.beginPath(); x.arc(-.4, -1.8, .45, 0, TAU); x.fill();
  }, dk);
  const thigh = dk => heroPart([-7.5, -6, 8, 33], x => { x.scale(1, 29 / 24); x.fillStyle = lin(x, -5, 0, 5, 0, '#1a142c', '#352a54', '#4c3e74'); x.beginPath(); x.moveTo(-5.2, -2); x.quadraticCurveTo(0, -5.6, 5.2, -2); x.lineTo(4, 24); x.quadraticCurveTo(0, 26.4, -4, 24); x.closePath(); x.fill();
    x.fillStyle = steelH(x, -2, 6); x.beginPath(); x.moveTo(-1.4, -1); x.quadraticCurveTo(6.4, -1, 6, 8); x.quadraticCurveTo(5.4, 14, 2.4, 16.4); x.quadraticCurveTo(-1.6, 12, -1.4, -1); x.fill(); x.strokeStyle = GD; x.lineWidth = 1; x.beginPath(); x.moveTo(6, 8); x.quadraticCurveTo(5.4, 14, 2.4, 16.4); x.quadraticCurveTo(-1.6, 12, -1.4, -1); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = .5; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = .6; x.beginPath(); x.moveTo(4.6, 1.4); x.quadraticCurveTo(5.4, 6, 4.6, 10); x.stroke();
    x.fillStyle = '#6a3e1e'; x.fillRect(-4.8, 18, 9.2, 1.5); x.fillStyle = GOLD; x.fillRect(-.6, 17.7, 1.6, 2.1); }, dk);
  /* canilla: origen en la rodilla, +y hacia el tobillo (26 u); el pie es un sprite aparte */
  const shin = dk => heroPart([-7, -7, 8, 30], x => { x.scale(1, 29 / 24);
    x.fillStyle = lin(x, -4, 0, 5, 0, '#44281a', '#7c5030', '#96683e'); x.beginPath(); x.moveTo(-4.1, -1); x.bezierCurveTo(-5.2, 5, -4.6, 13, -3.3, 20.4); x.quadraticCurveTo(0, 23.6, 3.5, 20.4); x.lineTo(4.3, -1); x.closePath(); x.fill();
    x.fillStyle = steelH(x, -1, 6); x.beginPath(); x.moveTo(-.6, 2.4); x.quadraticCurveTo(6.2, 2.6, 5.4, 9); x.lineTo(4.4, 18.4); x.lineTo(.4, 18.4); x.quadraticCurveTo(-1.2, 9, -.6, 2.4); x.fill(); x.strokeStyle = GD; x.lineWidth = .9; x.beginPath(); x.moveTo(4.4, 18.4); x.lineTo(.4, 18.4); x.quadraticCurveTo(-1.2, 9, -.6, 2.4); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = .45; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = .6; x.beginPath(); x.moveTo(4.2, 4.6); x.lineTo(3.5, 16); x.stroke();
    x.strokeStyle = '#3a2010'; x.lineWidth = .8; x.beginPath(); x.moveTo(-4.4, 8); x.lineTo(0, 8.4); x.moveTo(-4, 13.6); x.lineTo(.3, 14); x.stroke();
    x.fillStyle = GD; shp(x, GD, [-5.6, -1, 0, -6.4, 6, -1, 4.4, 4.4, 0, 6, -4.2, 4.4]); x.fillStyle = lin(x, 0, -6, 0, 6, GL, GOLD, GD); shp(x, x.fillStyle, [-4.6, -.8, 0, -5.2, 5, -.8, 3.7, 3.7, 0, 5, -3.5, 3.7]); x.fillStyle = TEAL; x.beginPath(); x.arc(.2, -.4, 1.1, 0, TAU); x.fill();
  }, dk);
  /* pie: origen en el tobillo, suela en y=+5, punta hacia +x */
  const foot = dk => heroPart([-7, -6, 14, 7], x => {
    x.fillStyle = lin(x, 0, -4, 0, 5, '#96683e', '#7c5030', '#44281a'); x.beginPath(); x.moveTo(-4, -4.4); x.lineTo(4.1, -4.4); x.bezierCurveTo(4.6, -1.2, 9.4, -.6, 11.4, 2.4); x.quadraticCurveTo(12.2, 4, 11.2, 4.4); x.lineTo(-4.6, 4.4); x.quadraticCurveTo(-5.4, .4, -4, -4.4); x.fill();
    x.fillStyle = '#20120a'; x.beginPath(); x.roundRect(-5, 3.5, 16.8, 1.9, .8); x.fill(); x.fillRect(-5, 2.6, 3.6, 2.8);
    for (let i = 0; i < 3; i++) { x.fillStyle = steelV(x, -1.4, 4); x.beginPath(); x.moveTo(3.6 + i * 2.4, 3.6); x.quadraticCurveTo(4 + i * 2.4, -1.4 + i * .9, 7.2 + i * 2.3, .2 + i * 1); x.lineTo(7 + i * 2.3, 3.6); x.fill(); x.strokeStyle = 'rgba(30,50,90,.7)'; x.lineWidth = .35; x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = .45; x.beginPath(); x.moveTo(5, -.2); x.quadraticCurveTo(8, .4, 10, 2.4); x.stroke();
    x.fillStyle = GD; x.fillRect(-4.6, -1.5, 9, 1.7); x.fillStyle = GOLD; x.fillRect(-4.4, -1.25, 8.6, 1.1);
  }, dk);
  for (const [n, fn] of [['arm', arm], ['fore', fore], ['couter', couter], ['hand', hand], ['pauld', pauld], ['thigh', thigh], ['shin', shin], ['foot', foot]]) { S[n] = fn(0); S[n + 'D'] = fn(1); }
  S.tasset = heroPart([-7, -3, 7, 17], x => { for (let i = 2; i >= 0; i--) { const y0 = i * 4.4, w = 4.6 + i * .5; x.fillStyle = steelV(x, y0 - 1, y0 + 6); x.beginPath(); x.moveTo(-w, y0 - 1); x.lineTo(w, y0 - 1); x.lineTo(w + .4, y0 + 3.6); x.quadraticCurveTo(0, y0 + 7, -w - .4, y0 + 3.6); x.closePath(); x.fill(); x.strokeStyle = GD; x.lineWidth = 1; x.beginPath(); x.moveTo(w + .4, y0 + 3.6); x.quadraticCurveTo(0, y0 + 7, -w - .4, y0 + 3.6); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = .5; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = .5; x.beginPath(); x.moveTo(w * .5, y0); x.lineTo(w * .6, y0 + 3.4); x.stroke(); } });
  const sword = gold => heroPart([-22, -17, 104, 17], x => {
    const c = gold ? ['#fff8dc', '#ffe08a', '#d89a34', '#8a5a12'] : ['#f2fffc', '#a6ece6', '#3fa9b4', '#16586e'];
    x.fillStyle = lin(x, 0, -10, 0, 10, c[0], c[1], c[2], c[3]); x.beginPath(); x.moveTo(5, -6); x.lineTo(13, -9.6); x.lineTo(80, -8.2); x.lineTo(86, -9.4); x.lineTo(100, 1.5); x.lineTo(84, 8.6); x.lineTo(13, 9.6); x.lineTo(5, 6); x.closePath(); x.fill();
    x.fillStyle = gold ? 'rgba(120,70,10,.5)' : 'rgba(14,70,90,.55)'; x.beginPath(); x.moveTo(13, -4.6); x.lineTo(78, -3.8); x.lineTo(84, 0); x.lineTo(78, 4.2); x.lineTo(13, 4.6); x.fill();
    x.strokeStyle = gold ? '#fff6d0' : '#b8fff6'; x.lineWidth = .9; x.shadowColor = gold ? '#ffd060' : '#34e0cc'; x.shadowBlur = 5; x.beginPath(); for (let i = 0; i < 8; i++) { const rx = 16 + i * 8; x.moveTo(rx, 2.6); x.lineTo(rx, -2.6); x.lineTo(rx + 5, -2.6); x.lineTo(rx + 5, 1); x.lineTo(rx + 2.4, 1); x.lineTo(rx + 2.4, -.8); } x.stroke(); x.shadowBlur = 0;
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = .9; x.beginPath(); x.moveTo(13, -8.8); x.lineTo(80, -7.4); x.lineTo(86, -8.6); x.lineTo(98.6, 1.2); x.stroke(); x.strokeStyle = gold ? 'rgba(90,50,6,.7)' : 'rgba(10,50,70,.7)'; x.lineWidth = .7; x.beginPath(); x.moveTo(13, 8.8); x.lineTo(84, 7.8); x.stroke();
    for (let i = 0; i < 3; i++) shp(x, 'rgba(8,30,44,.5)', [30 + i * 22, -9.2, 33 + i * 22, -6.6, 36 + i * 22, -9.1]);
    x.fillStyle = GD; x.beginPath(); x.moveTo(1.4, -15); x.quadraticCurveTo(10, -10.6, 8, -4); x.lineTo(8, 4); x.quadraticCurveTo(10, 10.6, 1.4, 15); x.lineTo(-3, 12.4); x.quadraticCurveTo(2.2, 7, 1.2, 0); x.quadraticCurveTo(2.2, -7, -3, -12.4); x.fill();
    x.fillStyle = lin(x, 0, -14, 0, 14, GL, GOLD, GD); x.beginPath(); x.moveTo(1.6, -13.6); x.quadraticCurveTo(8.6, -10, 7, -4); x.lineTo(7, 4); x.quadraticCurveTo(8.6, 10, 1.6, 13.6); x.lineTo(-1.6, 11.4); x.quadraticCurveTo(3.4, 7, 2.4, 0); x.quadraticCurveTo(3.4, -7, -1.6, -11.4); x.fill();
    shp(x, TEAL, [4.8, -3.2, 7.2, 0, 4.8, 3.2, 2.6, 0], GD, .4); x.fillStyle = '#fff'; x.beginPath(); x.arc(4.3, -1, .5, 0, TAU); x.fill();
    x.fillStyle = '#34200f'; x.fillRect(-15, -2.3, 17, 4.6); x.strokeStyle = '#8a5c36'; x.lineWidth = .6; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(-14.4 + i * 2.3, -2.3); x.lineTo(-12.8 + i * 2.3, 2.3); x.stroke(); }
    x.fillStyle = GD; x.beginPath(); x.arc(-17.4, 0, 3.8, 0, TAU); x.fill(); x.fillStyle = lin(x, 0, -3, 0, 3, GL, GOLD, GD); x.beginPath(); x.arc(-17.4, 0, 3.1, 0, TAU); x.fill(); x.fillStyle = TEAL; x.beginPath(); x.arc(-17.4, 0, 1.4, 0, TAU); x.fill();
  });
  S.sword = sword(0); S.swordG = sword(1);
  return _HERO = S;
}
function bone(ctx, sp, ax, ay, bx, by) { ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); blit(ctx, sp); ctx.restore(); }
function drawCape(ctx, ch, f) {
  const n = ch.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = ch[Math.max(0, i - 1)], b = ch[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, w = lerp(7, 21, Math.pow(i / (n - 1), .8)) * (1 + Math.sin(i * 1.3 + ch[n - 1].x * .02) * .06); L.push([ch[i].x - dy / d * w, ch[i].y + dx / d * w]); R.push([ch[i].x + dy / d * w, ch[i].y - dx / d * w]); }
  const path = (g) => { ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]); const e = ch[n - 1], m = [(L[n - 1][0] + R[n - 1][0]) / 2, (L[n - 1][1] + R[n - 1][1]) / 2]; ctx.lineTo(lerp(L[n - 1][0], m[0], .5) + (e.x - ch[n - 2].x) * .9, lerp(L[n - 1][1], m[1], .5) + (e.y - ch[n - 2].y) * .9); ctx.lineTo(m[0], m[1]); ctx.lineTo(lerp(R[n - 1][0], m[0], .5) + (e.x - ch[n - 2].x) * .9, lerp(R[n - 1][1], m[1], .5) + (e.y - ch[n - 2].y) * .9); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); };
  ctx.lineJoin = 'round'; path(); ctx.strokeStyle = '#1b1024'; ctx.lineWidth = 3.2; ctx.stroke();
  const g = ctx.createLinearGradient(ch[0].x, ch[0].y, ch[n - 1].x, ch[n - 1].y); g.addColorStop(0, '#3a66b4'); g.addColorStop(.5, '#22408a'); g.addColorStop(1, '#101c48'); ctx.fillStyle = g; ctx.fill();
  ctx.save(); path(); ctx.clip();
  for (let k = 0; k < 3; k++) { const t = .25 + k * .25; ctx.strokeStyle = k % 2 ? 'rgba(120,170,255,.28)' : 'rgba(6,10,40,.4)'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < n; i++) { const px = lerp(L[i][0], R[i][0], t), py = lerp(L[i][1], R[i][1], t); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
  const ex = (ch[n - 1].x - ch[n - 2].x) * .9, ey = (ch[n - 1].y - ch[n - 2].y) * .9, mx = (L[n - 1][0] + R[n - 1][0]) / 2, my = (L[n - 1][1] + R[n - 1][1]) / 2;
  ctx.strokeStyle = '#f6c954'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(L[n - 1][0], L[n - 1][1]); ctx.lineTo(lerp(L[n - 1][0], mx, .5) + ex, lerp(L[n - 1][1], my, .5) + ey); ctx.lineTo(mx, my); ctx.lineTo(lerp(R[n - 1][0], mx, .5) + ex, lerp(R[n - 1][1], my, .5) + ey); ctx.lineTo(R[n - 1][0], R[n - 1][1]); ctx.stroke();
  ctx.restore();
}
/* ---------- rig de cuerpo completo: columna de 2 segmentos, hombros/caderas con torsión, IK de 2 huesos con polo fijo, resortes ---------- */
const ARM1 = 16, ARM2 = 14.5, LEG1 = 29, LEG2 = 26, ANK = 5, SPN = 11.5;
function limbIK(ax, ay, tx, ty, l1, l2, dir, lo, hi, smax) {
  const dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || .001, dc = clamp(d, lo, (l1 + l2) * hi), s = clamp(d / dc, .6, smax), a = Math.atan2(dy, dx);
  const c = Math.acos(clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1));
  return { jx: ax + Math.cos(a + c * dir) * l1 * s, jy: ay + Math.sin(a + c * dir) * l1 * s, ex: ax + Math.cos(a) * dc * s, ey: ay + Math.sin(a) * dc * s, a, s };
}
/* resorte amortiguado que hereda la velocidad del objetivo: sólo reacciona a aceleraciones (inercia) */
function rigSpring(R, k, target, w, z, dt, snap) {
  const v = k + 'v', q = k + 't';
  if (snap || R[k] === undefined) { R[k] = target; R[v] = 0; R[q] = target; return; }
  if (dt <= 0) return;
  const tv = (target - R[q]) / dt; R[q] = target; const n = 2, h = dt / n;
  for (let i = 0; i < n; i++) { R[v] += (w * w * (target - R[k]) - 2 * z * w * (R[v] - tv)) * h; R[k] += R[v] * h; }
}
function heroRig(p, po) {
  const f = p.face, { hip, sh, fL, fR, hd, hb, swA, lean } = po, tw = po.tw || 0, bd = po.bd || 0;
  let R = p._rig; const key = p.state + '|' + p.atkN + '|' + p.st_t;
  let dt = R ? p.time - R.t : -1; const snap = !R || dt > .12 || dt < 0 || (dt === 0 && R.key !== key);
  if (!R) R = p._rig = {}; R.t = p.time; R.key = key; dt = clamp(dt, 0, .034);
  /* columna */
  const a0 = lean - bd, wx = hip[0] + Math.sin(a0) * SPN, wy = hip[1] - Math.cos(a0) * SPN, a1 = Math.atan2(sh[0] - wx, wy - sh[1]), cl = Math.hypot(sh[0] - wx, sh[1] - wy);
  const ux = Math.sin(a1), uy = -Math.cos(a1), fx = Math.cos(a1), fy = Math.sin(a1), pt = (xo, yo) => [sh[0] + fx * xo - ux * yo, sh[1] + fy * xo - uy * yo];
  /* inercia: pecho, cadera, cabeza y ángulo del pecho */
  const X = p.x / HSC, Y = p.y / HSC;
  if (!snap && Math.abs(R.cx - (X + f * sh[0])) > 60) { for (const k of ['cx', 'cy', 'hx', 'hy', 'kx', 'ky', 'ca']) R[k] = undefined; }
  rigSpring(R, 'cx', X + f * sh[0], 20, .5, dt, snap); rigSpring(R, 'cy', Y + sh[1], 20, .5, dt, snap);
  rigSpring(R, 'hx', X + f * hip[0], 16, .42, dt, snap); rigSpring(R, 'hy', Y + hip[1], 16, .42, dt, snap);
  rigSpring(R, 'kx', X + f * po.head[0], 13, .36, dt, snap); rigSpring(R, 'ky', Y + po.head[1], 13, .36, dt, snap);
  rigSpring(R, 'ca', a1, 15, .34, dt, snap);
  const two = p.state === 'atk' || p.state === 'guard' || p.state === 'idle' ? 1 : 0; R.gr = snap || R.gr === undefined ? two : R.gr + (two - R.gr) * (1 - Math.exp(-dt * 18));
  const lg = { x: clamp((R.cx - X - f * sh[0]) * f, -7, 7), y: clamp(R.cy - Y - sh[1], -7, 7), a: clamp(R.ca - a1, -.6, .6), hx: clamp((R.hx - X - f * hip[0]) * f, -7, 7), hy: clamp(R.hy - Y - hip[1], -7, 7), kx: clamp((R.kx - X - f * po.head[0]) * f, -8, 8), ky: clamp(R.ky - Y - po.head[1], -8, 8) };
  /* brazos */
  const dx = Math.cos(swA), dy = Math.sin(swA), gr = R.gr, G1 = [hd[0] - dx * 4.6, hd[1] - dy * 4.6], G2 = [lerp(hb[0], hd[0] - dx * 11.6, gr), lerp(hb[1], hd[1] - dy * 11.6, gr)];
  const arm = (S, G, grip, pk) => {
    let ex = G[0] - S[0], ey = G[1] - S[1], d = Math.hypot(ex, ey) || 1; ex /= d; ey /= d; const HW = 2.6, L = (ARM1 + ARM2) * .965; let sx = S[0], sy = S[1], dw = d - HW;
    if (dw > L) { const m = Math.min(dw - L, 3.2); sx += ex * m; sy += ey * m; }
    const k = limbIK(sx, sy, G[0] - ex * HW, G[1] - ey * HW, ARM1, ARM2, 1, 9, .965, 1.14), fr = Math.atan2(k.ey - k.jy, k.ex - k.jx) - Math.PI / 2;
    const ua = Math.atan2(k.jy - sy, k.jx - sx) - Math.PI / 2, rel = ua - a1, lift = Math.max(0, -Math.cos(rel)), up = 1.4 + lift * 1.8 - clamp(lg.y * .45, -1.4, 2);
    return { sx, sy, jx: k.jx, jy: k.jy, wx: k.ex, wy: k.ey, gx: k.ex + ex * HW, gy: k.ey + ey * HW, cr: k.a, hr: fr + grip * .5 * Math.sin(2 * (swA - fr)),
      px: sx + ux * up + fx * pk * .6, py: sy + uy * up + fy * pk * .6, pr: a1 + .5 * Math.sin(rel) + clamp(lg.a * .9 - lg.x * .05, -.4, .4) };
  };
  const aN = arm(pt(-5 + 7.5 * tw, 3.2), G1, 1, -1), aF = arm(pt(5 - 7.5 * tw, 3.6), G2, gr, 1);
  /* piernas: caderas contra-rotan respecto de los hombros; pie plano si está apoyado */
  const leg = (hx, F) => { const k = limbIK(hx, hip[1], F[0], F[1] - ANK, LEG1, LEG2, -1, 16, .985, 1.03), sa = Math.atan2(k.ey - k.jy, k.ex - k.jx) - Math.PI / 2, air = p.state === 'dead' ? 1 : clamp(-F[1] / 7, 0, 1); return { hx, hy: hip[1], kx: k.jx, ky: k.jy, ax: k.ex, ay: k.ey, fr: air * (sa * .75 + .24) }; };
  const lN = leg(hip[0] + 3 - tw * 1.6, fR), lF = leg(hip[0] - 3 + tw * 1.6, fL);
  return { a0, a1, wx, wy, cl, ux, uy, fx, fy, tw, aN, aF, lN, lF, lg, gr };
}
function drawHero(ctx, p, po) {
  const f = p.face, HS = heroSprites();
  if (p.cape && p.cape.length) drawCape(ctx, p.cape, f);
  drawChain(ctx, p.scarf, 6, 1.5, '#46ecd6', '#19d6c8');
  drawChain(ctx, p.hair, 11, 4, '#1b1024', null); drawChain(ctx, p.hair, 8, 2, '#dedaf0', null); drawChain(ctx, p.hair.slice(0, 8), 3, 1, '#ffffff', null);
  const sq = p.landT > 0 ? 1 - .1 * p.landT / .14 : (!p.onG && p.state !== 'dash' ? 1 + clamp(Math.abs(p.vy) / 9000, 0, .08) : 1);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(f * HSC * (2 - sq), HSC * sq); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (p.inv > 0 && p.state !== 'dash' && p.state !== 'dead' && Math.floor(p.time * 28) % 2) ctx.globalAlpha = .5;
  const { hip, sh, head, hd, swA, lean } = po, R = heroRig(p, po), { aN, aF, lN, lF, lg } = R, sw = Math.sin(p.time * 5 + p.x * .03) * 2.5 - clamp(Math.abs(p.vx) / 60, 0, 6);
  const part = (sp, x, y, rot, sx, sy) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (sx !== undefined) ctx.scale(sx, sy); blit(ctx, sp); ctx.restore(); };
  const limb = (sp, ax, ay, bx, by, L) => { ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); ctx.scale(1, clamp(Math.hypot(bx - ax, by - ay) / L, .55, 1.2)); blit(ctx, sp); ctx.restore(); };
  const upper = (A, D) => limb(HS['arm' + D], A.sx, A.sy, A.jx, A.jy, ARM1);
  const foreA = (A, D) => { limb(HS['fore' + D], A.jx, A.jy, A.wx, A.wy, ARM2); part(HS['couter' + D], A.jx, A.jy, A.cr, D ? .82 : .95, D ? .82 : .95); }, handA = (A, D) => part(HS['hand' + D], A.gx, A.gy, A.hr), lower = (A, D) => { foreA(A, D); handA(A, D); };
  const legD = (Lg, D) => { limb(HS['thigh' + D], Lg.hx, Lg.hy, Lg.kx, Lg.ky, LEG1); part(HS['foot' + D], Lg.ax, Lg.ay, Lg.fr); limb(HS['shin' + D], Lg.kx, Lg.ky, Lg.ax, Lg.ay, LEG2); };
  /* brazo lejano: húmero y hombrera detrás del torso */
  upper(aF, 'D'); if (R.gr <= .5) lower(aF, 'D'); part(HS.pauldD, aF.px, aF.py, aF.pr, .76, .76);
  legD(lF, 'D');
  const flap = (x0, x1, tx, ty, c0, c1) => { ctx.fillStyle = '#1b1024'; ctx.beginPath(); ctx.moveTo(hip[0] + x0 - 1, hip[1] - 2); ctx.lineTo(hip[0] + tx - 2, hip[1] + ty + 1.5); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9 + 1.5, hip[1] + ty - 3); ctx.lineTo(hip[0] + x1 + 1, hip[1] - 2); ctx.fill();
    const g = ctx.createLinearGradient(0, hip[1] - 2, 0, hip[1] + ty); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hip[0] + x0, hip[1] - 2); ctx.lineTo(hip[0] + tx, hip[1] + ty); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9, hip[1] + ty - 4); ctx.lineTo(hip[0] + x1, hip[1] - 2); ctx.fill();
    ctx.strokeStyle = '#f6c954'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(hip[0] + tx, hip[1] + ty); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9, hip[1] + ty - 4); ctx.stroke(); };
  const fl = sw + lg.hx * .9;
  flap(-8, 1, -18 + fl, 25, '#22386a', '#12203f');
  legD(lN, '');
  flap(-7, 3, -13 + fl, 19, '#2c4c8a', '#182a54');
  /* pelvis, faldones (resorte), pecho, manto (resorte) */
  part(HS.pelvis, hip[0], hip[1], R.a0);
  const tj = clamp(-lg.hx * .075, -.5, .5), tb = clamp(lg.hy * .05, -.25, .3);
  part(HS.tasset, lN.hx + 1.4, hip[1] - 1, R.a0 * .5 + .1 - sw * .035 - Math.atan2(lN.kx - lN.hx, 26) * .7 + tj - tb);
  part(HS.tasset, lF.hx - .8, hip[1] - 1, R.a0 * .5 + .22 - sw * .05 + tj * 1.2 + tb, .86, .9);
  ctx.save(); ctx.translate(R.wx, R.wy); ctx.rotate(R.a1); ctx.scale(1 + Math.abs(R.tw) * .07, R.cl / (31 - SPN)); ctx.translate(0, SPN); blit(ctx, HS.chest); ctx.restore();
  ctx.save(); ctx.translate(sh[0] + lg.x * .28, sh[1] + lg.y * .3); ctx.rotate(R.a1 + clamp(lg.a * .55 - lg.x * .025, -.3, .3)); ctx.scale(1 - lg.y * .012, 1 + lg.y * .02); ctx.translate(0, 31); blit(ctx, HS.mantle); ctx.restore();
  if (R.gr > .5) lower(aF, 'D');
  /* brazos en alto: el brazo cercano pasa por detrás de la cabeza para no tapar la cara */
  const high = aN.jy < aN.sy - 4 && aN.gy < head[1] + 8; if (high) { upper(aN, ''); foreA(aN, ''); }
  const hr = p.state === 'dead' ? lean * .42 + .5 : lean * .26 + (p.state === 'atk' ? clamp(Math.sin(swA), -1, 1) * .09 : 0);
  ctx.save(); ctx.translate(head[0], head[1]); ctx.rotate(hr); ctx.scale(.72, .72);
  ctx.save(); ctx.translate(-10.5, 9); ctx.rotate(clamp(-lg.kx * .09 + lg.ky * .03, -.7, .7) + .15 - hr); blit(ctx, HS.lock); ctx.restore();
  blit(ctx, (p.time % 3.6 < .11 || p.state === 'hurt' || p.state === 'dead') ? HS.headB : HS.head); ctx.restore();
  ctx.save(); ctx.translate(hd[0], hd[1]); ctx.rotate(swA); const act = p.state === 'atk' || p.counterT > 0; ctx.shadowColor = p.counterT > 0 ? '#ffd870' : '#9fe8ff'; ctx.shadowBlur = act ? 18 : 7; blit(ctx, p.counterT > 0 ? HS.swordG : HS.sword); ctx.restore();
  /* brazo cercano por delante */
  if (high) handA(aN, ''); else { upper(aN, ''); lower(aN, ''); } part(HS.pauld, aN.px, aN.py, aN.pr, .82, .82);
  if (p.state === 'guard') { const a = clamp(1 - p.st_t / .25, 0, 1); ctx.strokeStyle = `rgba(160,240,255,${.35 + a * .65})`; ctx.lineWidth = 2 + a * 3; ctx.shadowColor = '#8ff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(8, -54, 48 + a * 8, -1.25, 1.25); ctx.stroke(); ctx.shadowBlur = 0; }
  ctx.restore();
}

/* ---------- lobo gigante ---------- */
const WOLVES = [
  { name: 'HATI', title: 'El que odia · Cazador de la luna', S: .92, hp: 900, body: '#5d5672', dark: '#353049', belly: '#8d86a6', mane: ['#a394d8', '#cfc6ea', '#ebe6f8', '#ffffff'], ridge: '#7d63c8', horn: ['#213a56', '#8fd8ee'], eye: '#ffd84a', fx: '#bfe6ff', br: ['#2b2740', '#423c58', '#5f5874', '#7f7796', '#a69fbd'], mr: ['#6a5ab0', '#9a8ad4', '#c6baea', '#e9e4f7', '#ffffff'] },
  { name: 'SKÖLL', title: 'El traidor · Devorador del sol', S: 1.02, hp: 1250, body: '#4d2b2a', dark: '#281314', belly: '#7c3d2c', mane: ['#d9431c', '#f58a26', '#ffc64d', '#fff0b4'], ridge: '#b82a16', horn: ['#170d12', '#ff7a2a'], eye: '#fff3c4', fx: '#ffb060', br: ['#1c0d10', '#3a1b1c', '#5a2f28', '#7c4632', '#a3643e'], mr: ['#b0260f', '#e2561a', '#f79a2a', '#ffd15a', '#fff3c0'] },
  { name: 'FENRIR', title: 'Hijo de Loki · La boca que alcanza el cielo', S: 1.24, hp: 1700, body: '#252843', dark: '#11132a', belly: '#3f4674', mane: ['#8fa0e8', '#c2ccff', '#e6ebff', '#ffffff'], ridge: '#4f5cc0', horn: ['#0c1a2a', '#5ff0e0'], eye: '#7ffff0', fx: '#7ffff0', br: ['#0c0e22', '#1a1d3a', '#2b3056', '#454c80', '#6872ac'], mr: ['#4452b8', '#8192e6', '#bcc8fb', '#e5ebff', '#ffffff'] }
];
/* ---------- pelaje pintado (sprites) ---------- */
const WR = 1.3, _tc = mk(1, 1).getContext('2d');
function splinePts(pts, k) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, q = c => .5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3); out.push([q(0), q(1)]); } }
  return out;
}
function pick(ramp, v, r, nz) { v = clamp(v + (r() - .5) * (nz === undefined ? .22 : nz), 0, .999) * (ramp.length - 1); const i = Math.floor(v); return mixc(ramp[i], ramp[i + 1], v - i); }
function furSprite(o, seed) {
  const [x0, y0, x1, y1] = o.box, c = mk(Math.ceil((x1 - x0) * WR), Math.ceil((y1 - y0) * WR)), x = c.getContext('2d'), r = RNG(seed);
  x.scale(WR, WR); x.translate(-x0, -y0);
  const out = splinePts(o.pts, 10), path = new Path2D(); path.moveTo(out[0][0], out[0][1]); for (const p of out) path.lineTo(p[0], p[1]); path.closePath();
  for (let pass = 0; pass < 2; pass++) { if (pass) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .4; x.fillRect(0, 0, c.width, c.height); x.restore(); if (o.before) o.before(x, r); } for (let i = 0; i < out.length; i++) {
    const a = out[i], b = out[(i + 1) % out.length], dx = b[0] - a[0], dy = b[1] - a[1], dd = Math.hypot(dx, dy) || 1; let nx = dy / dd, ny = -dx / dd;
    if (_tc.isPointInPath(path, (a[0] + b[0]) / 2 + nx * 2, (a[1] + b[1]) / 2 + ny * 2)) { nx = -nx; ny = -ny; }
    const steps = Math.max(1, Math.round(dd / 4));
    for (let s = 0; s < steps; s++) { const px = lerp(a[0], b[0], (s + r()) / steps), py = lerp(a[1], b[1], (s + r()) / steps), fa = o.flow(px, py), fx = Math.cos(fa), fy = Math.sin(fa), dot = fx * nx + fy * ny;
      if (dot < -.3) continue; const e = o.edge ? o.edge(px, py, nx, ny, r) : null; if (e === 0) continue;
      const l = ((e && e.len) || o.len(px, py) * (.6 + r() * .6)) * (.55 + Math.max(0, dot) * .6) * (pass ? 1 : 1.25);
      spike(x, px - nx * 5, py - ny * 5, Math.atan2(fy * .8 + ny * .45, fx * .8 + nx * .45) + (r() - .5) * .35, l, o.wid * (.8 + r() * .6) * (pass ? 1 : 1.3), pass ? ((e && e.col) || o.col(px, py, r)) : o.dark); }
  } }
  x.fillStyle = o.base; x.fill(path);
  if (o.under) { x.save(); x.clip(path); o.under(x); x.restore(); }
  const S = [];
  for (let i = 0; i < o.n; i++) { const px = lerp(x0, x1, r()), py = lerp(y0, y1, r()); if (!_tc.isPointInPath(path, px, py)) continue; const fa = o.flow(px, py) + (r() - .5) * .3; const l = o.len(px, py) * (.6 + r() * .7); S.push([px, py, fa, l, o.wid * (.8 + r() * .5) * clamp(l / 22, .6, 1.3), o.col(px, py, r), px * Math.cos(fa) + py * Math.sin(fa)]); }
  S.sort((p, q) => q[6] - p[6]); for (const s of S) spike(x, s[0], s[1], s[2], s[3], s[4], s[5]);
  if (o.after) o.after(x, r);
  return { c, ox: x0, oy: y0 };
}
function blit(ctx, sp) { const r = sp.r || WR; ctx.drawImage(sp.c, sp.ox, sp.oy, sp.c.width / r, sp.c.height / r); }
function poly(x, pts, col) { x.fillStyle = col; x.beginPath(); x.moveTo(pts[0], pts[1]); for (let q = 2; q < pts.length; q += 2) x.lineTo(pts[q], pts[q + 1]); x.fill(); }
function hornShape(x, ox, oy, sc, rot, c0, c1, edge) {
  x.save(); x.translate(ox, oy); x.rotate(rot); x.scale(sc, sc);
  poly(x, [-6, 4, 24, -6, 33, -48, 13, -92, -42, -128, -104, -140, -46, -102, -14, -68, -6, -32], c0);
  poly(x, [24, -6, 33, -48, 13, -92, -42, -128, -104, -140, -40, -112, 0, -80, 16, -46, 12, -8], c1);
  poly(x, [33, -48, 13, -92, -42, -128, -104, -140, -42, -119, 5, -86, 23, -48], edge);
  poly(x, [-6, -32, -14, -68, -46, -102, -104, -140, -60, -104, -26, -70, -14, -34], 'rgba(0,0,10,.35)');
  x.strokeStyle = 'rgba(0,0,10,.4)'; x.lineWidth = 1.6; for (let q = 0; q < 5; q++) { x.beginPath(); x.moveTo(27 - q * 9, -20 - q * 20); x.lineTo(0 - q * 12, -12 - q * 22); x.stroke(); }
  x.restore();
}
function tooth(x, px, py, a, l, w) { spike(x, px, py, a, l + 1.5, w + 2.4, 'rgba(40,10,16,.9)'); spike(x, px, py, a, l, w, '#fff6e2'); spike(x, px - w * .12, py, a, l * .8, w * .4, '#d9c8ae'); }
function ear(x, bx, by, tx, ty, w, c0, c1, c2, r) {
  const dx = tx - bx, dy = ty - by, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy * w, ny = ux * w, an = Math.atan2(dy, dx);
  x.fillStyle = c0; x.beginPath(); x.moveTo(bx - nx, by - ny); x.quadraticCurveTo(bx - nx * 1.3 + dx * .55, by - ny * 1.3 + dy * .55, tx, ty); x.quadraticCurveTo(bx + nx * 1.1 + dx * .5, by + ny * 1.1 + dy * .5, bx + nx, by + ny); x.fill();
  for (let i = 0; i < 46; i++) { const t = r() * .8, s = (r() * 2 - 1) * (1 - t) * .95, inner = s > -.1; spike(x, bx + dx * t + nx * s, by + dy * t + ny * s, an + (r() - .5) * .25 - s * .15, l * (.26 + r() * .16), 4.5, inner ? (r() < .5 ? c1 : c2) : c0); }
  for (let i = 0; i < 10; i++) spike(x, bx - nx * (1 - i * .03) + dx * i * .07, by - ny * (1 - i * .03) + dy * i * .07, an - .12, l * .3, 5, c0);
}
function headSprites(kind) {
  const d = WOLVES[kind], br = d.br, mr = d.mr, box = [-125, -215, 195, 100];
  const flow = (px, py) => Math.atan2((py + 20) / 66, -1);
  const top = (px, py) => py < -25 - (166 - px) * .075;
  const head = furSprite({
    box, base: mr[3], dark: br[1], wid: 6.5, n: 8000,
    under: (x) => { poly(x, [-130, -300, 200, -300, 200, -22, 166, -25, -130, -47], br[3]); x.fillStyle = br[0]; x.beginPath(); x.arc(93, -43, 11, 0, TAU); x.fill(); },
    pts: [[-10, -36], [22, -62], [60, -63], [86, -56], [102, -45], [126, -40], [150, -37], [164, -32], [171, -20], [166, -8], [158, 2], [136, 8], [110, 11], [90, 15], [76, 22], [50, 44], [10, 52], [-20, 22]],
    flow, len: (px, py) => { const t = clamp((170 - px) / 165, 0, 1); return 9 + t * t * 32 + (py > 16 ? 8 : 0); },
    col: (px, py, r) => { const de = Math.hypot(px - 93, py + 43);
      if (de < 13) return pick(br, .12 + de / 60, r, .1);
      if (top(px, py + (r() - .5) * 4)) return pick(br, .55 + (-py - 26) / 60 * .35 + clamp((px - 100) / 60, 0, 1) * .28, r, .08);
      return pick(mr, .6 + (py + 26) / 70 * .3 - (px < 30 ? .14 : 0), r, .14); },
    edge: (px, py, nx, ny, r) => { if (px > 74 && py > -10) return 0; if (py > 16 && px < 64) return { len: 34 + r() * 30, col: pick(mr, .45 + r() * .5, r) }; if (px < 10) return { len: 26 + r() * 20, col: pick(top(px, py) ? br : mr, .5, r) }; return null; },
    before: (x, r) => {
      hornShape(x, 44, -56, .78, -.2, br[0], mixc(d.horn[0], br[0], .5), mixc(d.horn[1], br[0], .6));
      if (kind === 2) hornShape(x, 26, -50, .56, -.42, br[0], mixc(d.horn[0], br[0], .5), mixc(d.horn[1], br[0], .6));
      ear(x, 30, -56, -12, -112, 13, br[0], br[1], br[1], r);
      tooth(x, 160, 2, 1.75, 9, 6); tooth(x, 153, 4, 1.7, 10, 6); tooth(x, 142, 6, 1.72, 27, 10.5);
      for (let i = 0; i < 6; i++) tooth(x, 128 - i * 10, 8 + i * 1.6, 1.62, 13 - (i % 2) * 3 + (i > 3 ? 2 : 0), 8);
    },
    after: (x, r) => {
      x.save(); x.globalCompositeOperation = 'source-atop';
      const g = x.createLinearGradient(0, -66, 0, 56); g.addColorStop(0, rgba(mr[4], .22)); g.addColorStop(.4, rgba(mr[4], 0)); g.addColorStop(.72, 'rgba(8,4,20,0)'); g.addColorStop(1, 'rgba(8,4,20,.34)'); x.fillStyle = g; x.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
      x.strokeStyle = 'rgba(20,6,14,.75)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(165, -6); x.quadraticCurveTo(152, 6, 132, 8.5); x.quadraticCurveTo(100, 11, 78, 21); x.stroke();
      x.restore();
      ear(x, 12, -54, -32, -116, 15, br[1], mixc(mr[2], br[3], .5), mr[3], r);
      hornShape(x, 60, -61, 1, 0, d.horn[0], mixc(d.horn[0], d.horn[1], .6), d.horn[1]);
      if (kind === 2) hornShape(x, 40, -58, .7, -.3, d.horn[0], mixc(d.horn[0], d.horn[1], .6), d.horn[1]);
      for (let i = 0; i < 10; i++) spike(x, 52 + (i % 4) * 5, -60 + (i % 2) * 5, -2.35 - i * .06, 15 + (i % 3) * 5, 7, i % 2 ? br[3] : br[2]);
      poly(x, [156, -36, 166, -35, 173, -25, 172, -14, 164, -8, 156, -13, 153, -25], '#15101a'); x.fillStyle = 'rgba(255,255,255,.32)'; x.beginPath(); x.ellipse(165, -30, 4.5, 2, .5, 0, TAU); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.ellipse(167, -17, 2.6, 1.8, -.5, 0, TAU); x.fill();
      x.fillStyle = '#0d0912'; x.beginPath(); x.moveTo(74, -49); x.quadraticCurveTo(96, -60, 112, -35); x.quadraticCurveTo(92, -32, 74, -49); x.fill();
      for (let i = 0; i < 13; i++) spike(x, 66 + i * 3.6, -62 + i * 2, .58 + (i % 2) * .1, 14 + (i % 3) * 3, 7.5, i % 3 ? br[0] : br[1]);
      for (let i = 0; i < 6; i++) spike(x, 80 - i * 4, -38 + i * 2, 2.8, 12 + i * 3, 4.5, br[0]);
      x.fillStyle = 'rgba(15,8,16,.55)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(126 + (i % 4) * 8, -14 + (i >> 2) * 6 - (i % 2) * 2, 1.1, 0, TAU); x.fill(); }
    }
  }, 500 + kind);
  const jaw = furSprite({
    box: [-40, -34, 115, 52], base: mr[2], dark: br[1], wid: 5.5, n: 1500,
    pts: [[-12, -4], [16, 1], [50, -1], [78, -5], [90, -4], [94, 5], [82, 15], [46, 22], [8, 23], [-14, 10]],
    flow: () => 2.9, len: (px) => 8 + clamp((94 - px) / 94, 0, 1) * 16,
    col: (px, py, r) => py > 10 ? pick(br, .4 + (22 - py) / 30, r, .12) : pick(mr, .55 + (10 - py) / 30, r, .12),
    edge: (px, py) => py < 4 && px > 0 ? 0 : null,
    before: (x) => { tooth(x, 83, -2, -1.42, 21, 9.5); tooth(x, 90, -3, -1.45, 8, 5.5); for (let i = 0; i < 5; i++) tooth(x, 70 - i * 11, -1 + (i > 2 ? 1.5 : 0), -1.5, 10 + (i % 2) * 3, 8); },
    after: (x) => { x.save(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(20,6,14,.7)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(-6, -1); x.quadraticCurveTo(44, 2, 90, -3); x.stroke(); x.restore(); }
  }, 600 + kind);
  return { head, jaw };
}
function limbSprite(L, w0, w1, ramp, v0, v1, bulge, seed, dark) {
  return furSprite({
    box: [-w0 / 2 - 34 - bulge, -w0 * .6 - 8, w0 / 2 + 22, L + w1 * .6 + 18], base: ramp[2], dark, wid: 6, n: Math.round(L * w0 / 3.2),
    pts: [[-w0 / 2 - bulge, 0], [-w0 * .32, -w0 * .44], [w0 * .32, -w0 * .44], [w0 / 2, 0], [w1 / 2 + (w0 - w1) * .14, L * .55], [w1 / 2, L], [0, L + w1 * .46], [-w1 / 2, L], [-w1 / 2 - (w0 - w1) * .22 - bulge * .4, L * .5]],
    flow: () => Math.PI / 2 + .28, len: () => 14, edge: (px, py, nx, ny, r) => ({ len: 9 + r() * 7 }), col: (px, py, r) => pick(ramp, lerp(v0, v1, clamp(py / L, 0, 1)) + px / w0 * .22, r, .16),
    after: (x) => { x.save(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(-w0 / 2 - bulge, 0, w0 / 2, 0); g.addColorStop(0, 'rgba(6,4,18,.4)'); g.addColorStop(.55, 'rgba(6,4,18,0)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); x.fillStyle = g; x.fillRect(-200, -200, 400, 600); x.restore(); }
  }, seed);
}
function bodySprites(kind) {
  const d = WOLVES[kind], br = d.br, mr = d.mr, far = br.map(c => mixc(c, '#07060f', .42)), box = [-235, -310, 215, 0];
  const mw = (px, py) => clamp(1.4 - (Math.pow((px - 92) / 84, 2) + Math.pow((py + 150) / 118, 2)), 0, 1), hw = (px, py) => clamp(1.3 - (Math.pow((px + 108) / 64, 2) + Math.pow((py + 138) / 72, 2)), 0, 1);
  const body = furSprite({
    box, base: br[2], dark: br[0], wid: 9, n: 3600,
    pts: [[112, -236], [60, -247], [-20, -226], [-112, -214], [-157, -176], [-150, -114], [-98, -100], [-20, -98], [58, -92], [120, -106], [146, -146], [142, -196]],
    flow: (px, py) => lerp(lerp(Math.PI - .22, 2.2, hw(px, py)), 2.3 - clamp((px - 60) / 110, -.3, 1) * .55, mw(px, py)),
    len: (px, py) => 24 + mw(px, py) * 20 + hw(px, py) * 6,
    col: (px, py, r) => { const m = mw(px, py); if (r() < m * 1.25) return pick(mr, .08 + (py + 250) / 190 * .92, r, .2); return pick(br, .82 - (py + 245) / 170 * .7 + hw(px, py) * .12, r, .2); },
    edge: (px, py, nx, ny, r) => ny < -.45 && px < 96 && px > -150 ? { len: 34 + r() * 26, col: r() < .65 ? mr[r() < .5 ? 0 : 1] : br[1] } : null,
    after: (x, r) => {
      x.save(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, -250, 0, -40); g.addColorStop(0, rgba(mr[4], .2)); g.addColorStop(.35, rgba(mr[4], 0)); g.addColorStop(.6, 'rgba(6,4,20,0)'); g.addColorStop(1, 'rgba(6,4,20,.5)'); x.fillStyle = g; x.fillRect(box[0], box[1], 450, 310);
      for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? 'rgba(6,4,20,.1)' : rgba(mr[4], .07); x.beginPath(); x.ellipse(-150 + r() * 290, -230 + r() * 150, 20 + r() * 50, 8 + r() * 16, 2.6, 0, TAU); x.fill(); }
      x.restore();
      if (kind === 2) { x.strokeStyle = d.fx; x.lineWidth = 3.4; x.shadowColor = d.fx; x.shadowBlur = 16; x.lineJoin = 'round'; for (let i = 0; i < 5; i++) { const rx = -118 + i * 36, ry = -176 + (i % 2) * 24; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx + 10, ry - 16); x.lineTo(rx + 18, ry); x.lineTo(rx + 8, ry + 12); x.stroke(); } x.shadowBlur = 0; }
      if (kind === 1) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const cx = 40 + r() * 100, cy = -230 + r() * 150, rr = 8 + r() * 16, g2 = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g2.addColorStop(0, 'rgba(255,220,120,.5)'); g2.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g2; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over'; }
    }
  }, 700 + kind);
  const set = (ramp, s) => {
    const pw = [mixc(ramp[2], mr[3], .35), mixc(ramp[3], mr[3], .5), mixc(ramp[4], mr[4], .6), mr[3], mr[4]];
    return { thigh: limbSprite(74, 92, 42, ramp, .62, .4, 16, s + 1, ramp[0]), hlow: limbSprite(72, 42, 28, ramp, .45, .5, 4, s + 2, ramp[0]), meta: limbSprite(45, 28, 27, ramp, .5, .62, 0, s + 3, ramp[0]), fup: limbSprite(70, 62, 38, ramp, .6, .45, 8, s + 4, ramp[0]), flow: limbSprite(66, 38, 30, ramp, .48, .6, 6, s + 5, ramp[0]),
      paw: furSprite({ box: [-46, -40, 84, 26], base: pw[1], dark: pw[0], wid: 6, n: 900, pts: [[-28, -8], [-16, -24], [12, -27], [40, -17], [57, -3], [55, 8], [22, 10], [-24, 10]], flow: () => .3, len: () => 11, col: (px, py, r) => pick(pw, .35 + (10 - py) / 40 * .6, r, .1), edge: (px, py, nx, ny, r) => py > 4 || px > 30 ? 0 : { len: 8 + r() * 5 },
        before: (x) => { for (let i = 0; i < 4; i++) { spike(x, 26 + i * 9, 5, .42 - i * .05, 21, 9.5, 'rgba(8,6,16,.9)'); spike(x, 26 + i * 9, 5, .42 - i * .05, 19, 7, d.horn[1]); spike(x, 26 + i * 9, 3.6, .42 - i * .05, 15, 2.6, 'rgba(255,255,255,.8)'); } },
        after: (x) => { x.save(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(8,6,20,.5)'; x.lineWidth = 2; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(24 + i * 11, -12 + i * 4); x.quadraticCurveTo(30 + i * 11, -2, 28 + i * 10, 9); x.stroke(); } x.restore(); } }, s + 6) };
  };
  return { body, near: set(br, 800 + kind * 20), far: set(far, 810 + kind * 20) };
}
const _HS = {};
function makeWolfFur(kind) {
  const d = WOLVES[kind], F = [], r = RNG(900 + kind);
  const line = (x0, y0, x1, y1, n, ang, l0, l1, w, cols, jx) => { for (let i = 0; i < n; i++) { const t = (i + r() * .6) / n; F.push({ x: lerp(x0, x1, t) + (r() - .5) * jx, y: lerp(y0, y1, t) + (r() - .5) * jx, a: ang + (r() - .5) * .5, l: lerp(l0, l1, r()), w: w * (.7 + r() * .6), c: cols[r() * cols.length | 0], ph: r() * 6 }); } };
  line(70, -92, -80, -98, 16, 1.9, 16, 30, 12, [d.belly, d.dark], 4);
  line(-150, -175, -120, -100, 12, 2.5, 26, 46, 15, [d.body, d.belly, d.mane[0]], 8);
  line(100, -232, -135, -196, 30, -2.45, 22, 44, 13, [d.ridge, d.dark, d.ridge], 5);
  for (let row = 0; row < 6; row++) line(40 - row * 4, -226 + row * 24, 132 - row * 3, -214 + row * 22, 9, 2.25 + row * .06, 42, 74, 19, [d.mane[Math.min(3, (row >> 1) + (row > 3 ? 1 : 0))], d.mane[Math.min(3, row >> 1)]], 10);
  line(134, -190, 92, -92, 13, 1.65, 34, 58, 17, [d.mane[2], d.mane[3], d.mane[1]], 6);
  F.sort((a, b) => (a.x + a.y * .2) - (b.x + b.y * .2));
  F.hs = _HS[kind] || (_HS[kind] = Object.assign(headSprites(kind), bodySprites(kind)));
  return F;
}
function limbSeg(ctx, sp, ax, ay, bx, by, L) { const dd = Math.hypot(bx - ax, by - ay); ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); ctx.scale(1, dd / L); blit(ctx, sp); ctx.restore(); }
function wolfLeg(ctx, ax, ay, fx, fy, hind, S) {
  if (hind) { const j = ik(ax, ay, fx - 20, fy - 50, 74, 72, -1); limbSeg(ctx, S.meta, j[2], j[3], fx, fy - 10, 45); limbSeg(ctx, S.hlow, j[0], j[1], j[2], j[3], 72); limbSeg(ctx, S.thigh, ax, ay, j[0], j[1], 74); }
  else { const j = ik(ax, ay, fx - 4, fy - 34, 70, 66, 1); limbSeg(ctx, S.meta, j[2], j[3], fx, fy - 10, 45); limbSeg(ctx, S.flow, j[0], j[1], j[2], j[3], 66); limbSeg(ctx, S.fup, ax, ay, j[0], j[1], 70); }
  ctx.save(); ctx.translate(fx, fy - 10); blit(ctx, S.paw); ctx.restore();
}
function drawWolf(ctx, b, t) {
  const d = WOLVES[b.kind], p = b.pose, S = b.S, HSp = b.fur.hs;
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.face * S, S);
  const dy = p.crouch * 48 + p.down * 78, rot = p.pitch, cx0 = 0, cy0 = -150;
  const tf = (x, y) => { const c = Math.cos(rot), s = Math.sin(rot), X = x - cx0, Y = y - cy0; return [cx0 + X * c - Y * s, cy0 + X * s + Y * c + dy]; };
  const gy = (b.groundY - b.y) / S, mv = b.moving ? 1 : 0, wk = b.walk;
  const foot = (bx, off, front) => {
    let fx = bx + Math.cos(wk + off) * 44 * mv, fy = gy - Math.max(0, Math.sin(wk + off)) * 26 * mv;
    if (p.down > .01) fx += (front ? 46 : -34) * p.down;
    if (p.stretch > .01) { fx += (front ? 90 : -80) * p.stretch; fy -= (front ? 16 : 0) * p.stretch; }
    const A = front ? tf(88, -150) : tf(-100, -146);
    if (p.air > .01) { fx = lerp(fx, A[0] + (front ? 66 : -74), p.air); fy = lerp(fy, A[1] + (front ? 96 : 104), p.air); }
    return [fx, fy, A];
  };
  const hf = foot(-138, 0, 0), ff = foot(84, Math.PI, 1), hn = foot(-104, Math.PI * .5, 0); let fn = foot(118, Math.PI * 1.5, 1);
  if (p.pawLift > .01) { fn[0] = lerp(fn[0], fn[2][0] + 96, p.pawLift); fn[1] = lerp(fn[1], fn[2][1] - 40, p.pawLift); }
  if (p.pawLift < -.01) { fn[0] += -p.pawLift * 60; }
  const tb = tf(-142, -172); let tx = tb[0], ty = tb[1];
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + .75 - i * .2 + Math.sin(t * 2.4 - i * .55) * .13 + p.tailA * (1 + i * .12) + rot, rr = 22 + 34 * Math.sin(Math.PI * (i + 1) / 10);
    const col = i < 3 ? d.br[2] : i < 6 ? d.mr[1] : d.mr[3];
    for (let k = -3; k <= 3; k++) spike(ctx, tx - Math.sin(a) * k * rr * .2, ty + Math.cos(a) * k * rr * .2, a + k * .16 + Math.sin(t * 3 + i + k) * .06, rr * (1.9 - Math.abs(k) * .12), rr * .62, k === 0 ? col : (k < 0 ? (i < 3 ? d.br[1] : i < 6 ? d.mr[0] : d.mr[2]) : (i < 3 ? d.br[3] : i < 6 ? d.mr[2] : d.mr[4])));
    tx += Math.cos(a) * 33; ty += Math.sin(a) * 33;
  }
  wolfLeg(ctx, hf[2][0] - 26, hf[2][1], hf[0], hf[1], 1, HSp.far);
  wolfLeg(ctx, ff[2][0] - 20, ff[2][1], ff[0], ff[1], 0, HSp.far);
  wolfLeg(ctx, fn[2][0], fn[2][1], fn[0], fn[1], 0, HSp.near);
  ctx.save(); ctx.translate(cx0, cy0 + dy); ctx.rotate(rot); ctx.translate(-cx0, -cy0);
  const brt = 1 + Math.sin(t * 2.2) * .012; ctx.save(); ctx.translate(0, -80); ctx.scale(1, brt); ctx.translate(0, 80); blit(ctx, HSp.body); ctx.restore();
  ctx.restore();
  wolfLeg(ctx, hn[2][0], hn[2][1], hn[0], hn[1], 1, HSp.near);
  ctx.save(); ctx.translate(cx0, cy0 + dy); ctx.rotate(rot); ctx.translate(-cx0, -cy0);
  // cabeza
  ctx.translate(120, -206); ctx.rotate(p.headA);
  for (let i = 0; i < 10; i++) spike(ctx, 30 - i * 7, 16 + i * 5, 1.95 + i * .08 + Math.sin(t * 3 + i) * .06, 42 + (i % 3) * 12, 17, d.mr[1 + (i % 4)]);
  const jr = p.jaw * .7;
  if (p.jaw > .03) {
    ctx.fillStyle = '#2a060e'; ctx.beginPath(); ctx.moveTo(64, 14); ctx.lineTo(160, 2); ctx.lineTo(72 + Math.cos(jr) * 92, 22 + Math.sin(jr) * 92 + 2); ctx.fill();
    ctx.save(); ctx.translate(72, 22); ctx.rotate(jr * .82); ctx.fillStyle = '#7a1c30'; ctx.beginPath(); ctx.moveTo(2, 4); ctx.quadraticCurveTo(44, -15, 80, -3); ctx.quadraticCurveTo(48, 8, 2, 8); ctx.fill(); ctx.fillStyle = '#d2506a'; ctx.beginPath(); ctx.moveTo(8, 3); ctx.quadraticCurveTo(44, -11, 76, -3); ctx.quadraticCurveTo(46, 2, 8, 3); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.translate(72, 22); ctx.rotate(jr); blit(ctx, b.fur.hs.jaw); ctx.restore();
  blit(ctx, b.fur.hs.head);
  const fl = b.eyeFlash || 0; ctx.shadowColor = b.eyeCol || d.eye; ctx.shadowBlur = 12 + fl * 30; ctx.fillStyle = fl > 0 ? (b.eyeCol || d.eye) : d.eye;
  ctx.beginPath(); ctx.moveTo(79, -48); ctx.quadraticCurveTo(96, -55 - fl * 3, 108, -37); ctx.quadraticCurveTo(92, -37, 79, -48); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#120c14'; ctx.beginPath(); ctx.ellipse(96, -44, 2, 4.2, -.5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(99, -47, 1.3, 0, TAU); ctx.fill();
  ctx.restore(); ctx.restore();
}

/* ---------- criaturas menores ---------- */
function drawDraugr(ctx, e, th, t) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.face * 1.15, 1.15); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const rise = clamp(e.spawnT / .6, 0, 1); if (rise > 0) { ctx.translate(0, rise * 110); ctx.globalAlpha = 1 - rise * .6; }
  if (e.dead) ctx.globalAlpha = clamp(1 - e.t / .5, 0, 1);
  const wk = e.state === 'walk' ? Math.sin(t * 7 + e.seed) : 0, glow = e.stun > .4 ? '#46ecd6' : (e.state === 'wind' ? '#ffd24a' : th.id === 1 ? '#ff9a4a' : '#7ff0d8');
  const O = '#0d0608', bk = th.bark;
  seg(ctx, [[-10, -56], [-20 - wk * 6, -28], [-18 - wk * 10, 0], [-6 - wk * 10, 0]], 11, bk[0], O);
  seg(ctx, [[10, -56], [16 + wk * 6, -28], [16 + wk * 10, 0], [30 + wk * 10, 0]], 12, bk[1], O);
  ctx.beginPath(); spline(ctx, [[-22, -52], [-34, -92], [-16, -132], [20, -126], [34, -90], [20, -50]], true);
  const g = ctx.createLinearGradient(-30, 0, 34, 0); g.addColorStop(0, bk[0]); g.addColorStop(.7, bk[1]); g.addColorStop(1, mixc(bk[1], bk[2], .6));
  ctx.fillStyle = g; ctx.strokeStyle = O; ctx.lineWidth = 4; ctx.stroke(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 9, -58); ctx.quadraticCurveTo(-30 + i * 10, -90, -14 + i * 7, -124); ctx.stroke(); }
  ctx.shadowColor = glow; ctx.shadowBlur = 12; ctx.strokeStyle = glow; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(2, -66); ctx.lineTo(-6, -82); ctx.lineTo(6, -94); ctx.lineTo(-2, -110); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, -94); ctx.lineTo(18, -100); ctx.stroke(); ctx.shadowBlur = 0;
  for (let i = 0; i < 9; i++) leaf(ctx, -30 + hsh(i, e.seed) * 30, -128 + hsh(i, 4) * 50, 6 + hsh(i, 2) * 5, hsh(i, 8) * 6 + Math.sin(t * 2 + i) * .2, th.leaf[2 + (i % 4)]);
  ctx.strokeStyle = O; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(8 + s * 4, -134); ctx.quadraticCurveTo(-6 + s * 16, -156, -18 + s * 22, -170); ctx.moveTo(-2 + s * 12, -152); ctx.lineTo(8 + s * 16, -166); ctx.stroke(); }
  ctx.save(); ctx.translate(22, -118); ctx.rotate(.25);
  ctx.fillStyle = O; ctx.beginPath(); ctx.ellipse(0, 0, 16, 22, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#efe4cc'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 19, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d8c8a6'; ctx.beginPath(); ctx.ellipse(-4, 2, 7, 16, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#140a0c'; ctx.beginPath(); ctx.ellipse(-2, -4, 3, 5.5, .3, 0, TAU); ctx.ellipse(7, -5, 3, 5.5, -.2, 0, TAU); ctx.fill();
  ctx.fillStyle = glow; ctx.shadowColor = glow; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(-1.5, -4, 1.6, 0, TAU); ctx.arc(7.5, -5, 1.6, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#140a0c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-3, 9); ctx.lineTo(8, 8); ctx.stroke();
  ctx.restore();
  let aa = 1.2 + Math.sin(t * 2 + e.seed) * .08;
  if (e.state === 'wind') aa = lerp(1.2, -2.2, clamp(e.t / .45, 0, 1)); else if (e.state === 'swing') aa = lerp(-2.2, .9, clamp(e.t / .14, 0, 1)); else if (e.state === 'rec') aa = lerp(.9, 1.2, clamp(e.t / .6, 0, 1));
  const sx = 12, sy = -108, ex = sx + Math.cos(aa) * 42, ey = sy + Math.sin(aa) * 42, hx2 = ex + Math.cos(aa + .5) * 46, hy2 = ey + Math.sin(aa + .5) * 46;
  seg(ctx, [[sx, sy], [ex, ey], [hx2, hy2]], 10, bk[1], O);
  for (let i = -1; i <= 1; i++) spike(ctx, hx2, hy2, aa + .5 + i * .35, 26, 7, e.state === 'wind' || e.state === 'swing' ? '#ffe9a0' : '#efe4cc');
  if (e.stun > .4) { ctx.strokeStyle = '#46ecd6'; ctx.shadowColor = '#46ecd6'; ctx.shadowBlur = 10; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, -50 - i * 30, 36, 8, Math.sin(t * 5 + i) * .15, 0, TAU); ctx.stroke(); } ctx.shadowBlur = 0; }
  ctx.restore();
}
function drawWisp(ctx, e, th, t) {
  ctx.save(); ctx.translate(e.x, e.y); if (e.dead) ctx.globalAlpha = clamp(1 - e.t / .4, 0, 1);
  const c = th.id === 1 ? [255, 150, 70] : th.id === 2 ? [150, 130, 255] : [110, 240, 215], hot = e.cd < .5 && !e.stun;
  ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 58); g.addColorStop(0, `rgba(${c},.85)`); g.addColorStop(.4, `rgba(${c},.3)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 58, 0, TAU); ctx.fill();
  for (let i = 0; i < 7; i++) spike(ctx, -e.face * 6, 6, Math.PI / 2 - e.face * (.9 + i * .22) + Math.sin(t * 6 + i) * .2, 34 + (i % 3) * 14, 12, `rgba(${c},.55)`);
  ctx.globalCompositeOperation = 'source-over'; ctx.scale(e.face, 1);
  ctx.fillStyle = '#12080c'; ctx.beginPath(); ctx.moveTo(-15, -15); ctx.quadraticCurveTo(4, -26, 20, -8); ctx.lineTo(38, 8); ctx.lineTo(14, 9); ctx.quadraticCurveTo(-6, 20, -17, 5); ctx.fill();
  ctx.fillStyle = hot ? '#fff3b0' : '#f1e8d4'; ctx.beginPath(); ctx.moveTo(-12, -12); ctx.quadraticCurveTo(4, -22, 17, -7); ctx.lineTo(32, 6); ctx.lineTo(12, 6); ctx.quadraticCurveTo(-5, 16, -14, 4); ctx.fill();
  ctx.fillStyle = '#12080c'; ctx.beginPath(); ctx.ellipse(5, -5, 4.5, 5.5, .3, 0, TAU); ctx.fill(); ctx.fillStyle = `rgb(${c})`; ctx.beginPath(); ctx.arc(5.5, -5, 2, 0, TAU); ctx.fill();
  ctx.restore();
}
