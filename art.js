'use strict';
/* ===== Arte procedural: fondos pintados, heroína, lobos y criaturas ===== */
let W = 1280; const H = 720, GY = 606, TAU = Math.PI * 2, HSC = 1.27;
// RS = píxeles reales del lienzo por píxel lógico (lo fija fit() en game.js); RSM = el máximo que admite la pantalla; BQ = resolución de las capas cercanas del fondo
let RS = 1, RSM = 1, BQ = 1;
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
  { id: 2, title: 'LYNGVI', sub: 'El Risco del Lobo Atado',
    sky: ['#0c1436', '#1f2f6a', '#3f5fa8', '#a8c8f0'], haze: '#a9c0e8', far: ['#2a3f70', '#3a5590'],
    bark: ['#121a30', '#2c3a5e', '#b4ccff'],
    leaf: ['#16204a', '#24346e', '#3a5096', '#5f7cc0', '#93aee6', '#d4e2ff'],
    lit: ['#35415f', '#4f5f86', '#7384ad', '#9fb0d4', '#cddaf0', '#f3f7ff'],
    grass: ['#8fa6d0', '#d2def4', '#ffffff'], fg: '#080c1c', ray: [190, 220, 255], mote: [225, 238, 255], canopy: 0, trees: 0, pillars: 1, stars: 1 }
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
// sc = píxeles por unidad lógica de la capa (sin pasar de 4096 px de lado, límite de lienzo en algunos móviles); y0..y1 = franja vertical que ocupa (el resto no se guarda)
function tileLayer(tw, fn, sc, y0, y1) { y0 = y0 || 0; y1 = y1 || H; sc = Math.min(sc || 1, 4096 / tw, 4096 / (y1 - y0)); const c = mk(Math.round(tw * sc), Math.round((y1 - y0) * sc)), x = c.getContext('2d'); x.scale(c.width / tw, c.height / (y1 - y0)); x.translate(0, -y0); for (const o of [-tw, 0, tw]) { x.save(); x.translate(o, 0); fn(x); x.restore(); } return c; }
function hazeAtop(x, tw, col, a) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, x.canvas.width, x.canvas.height); x.restore(); }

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
  }, Math.min(BQ, 1.5)), .42, tw];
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
  }, BQ), .8, tw];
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
  }, BQ, 536, H), 1, tw, 536, H - 536];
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
  const c = mk(tw, H), y = c.getContext('2d'); y.filter = 'blur(1.6px)'; y.drawImage(raw, 0, 0); y.filter = 'none'; freeC(raw); return [c, 1.5, tw];
}
// libera la memoria de un lienzo que ya no se usa (en el teléfono no hay que esperar al recolector)
function freeC(c) { if (c && c.getContext) c.width = c.height = 0; }
function dropTheme(th) { for (const L of th.back || []) freeC(L[0]); if (th.groundL) freeC(th.groundL[0]); if (th.fgL) freeC(th.fgL[0]); freeC(th.skyC); freeC(th.rays); freeC(th.vig); th.back = th.groundL = th.fgL = th.skyC = th.rays = th.vig = null; th.built = 0; }
function buildTheme(i) {
  const th = THEMES[i], key = W + '|' + BQ; if (th.built === key) return th;
  // solo se guarda en memoria el tema del acto en curso; las capas cercanas (árboles próximos y suelo) van a resolución BQ
  for (const o of THEMES) if (o !== th && o.built) dropTheme(o);
  if (th.bq !== BQ) { const b = th.back, g = th.groundL; th.back = th.groundL = null; if (b) for (const L of b) freeC(L[0]); if (g) freeC(g[0]); th.bq = BQ; }
  freeC(th.skyC); freeC(th.rays); freeC(th.vig);
  th.skyC = buildSky(th); if (!th.back) th.back = [buildFar(th), buildMid(th), buildNear(th)]; if (!th.groundL) th.groundL = buildGround(th); if (!th.fgL) th.fgL = buildFg(th);
  const rc = mk(W, H), x = rc.getContext('2d'), r = RNG(77);
  for (let k = 0; k < 7; k++) { const x0 = (260 + k * 170 + r() * 70) * W / 1280, w = 50 + r() * 90, g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, `rgba(${th.ray},${.14 + r() * .1})`); g.addColorStop(1, `rgba(${th.ray},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(x0, -20); x.lineTo(x0 + w, -20); x.lineTo(x0 + w - 380, 660); x.lineTo(x0 - 430, 660); x.fill(); }
  th.rays = rc;
  const vc = mk(W, H), v = vc.getContext('2d'), vg = v.createRadialGradient(W / 2, H * .46, H * .36, W / 2, H / 2, H * .98); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, rgba(th.fg, .78)); v.fillStyle = vg; v.fillRect(0, 0, W, H);
  th.vig = vc; th.built = key; return th;
}
// las capas se colocan sobre la rejilla de píxeles reales (no lógicos) para que el desplazamiento sea suave y sin costuras entre baldosas
function drawTile(ctx, L, cam, dy) { const c = L[0], tw = L[2], y = (L[3] || 0) + (dy || 0), hh = L[4] || H; let o = -((cam * L[1]) % tw); if (o > 0) o -= tw; for (let x = o; x < W; x += tw) { const a = Math.round(x * RS) / RS, b = Math.round((x + tw) * RS) / RS; ctx.drawImage(c, a, y, b - a, hh); } }
// fondo lejano pintado (Gemini) en lugar del cielo liso: cubre la pantalla y se desplaza muy poco con la cámara
const BGIMG = {}; for (const [k, f] of [[0, 'bg1.jpg'], [1, 'bg2.jpg'], [2, 'bg3.jpg']]) { const im = new Image(); im.src = f; BGIMG[k] = im; }
function drawSky(ctx, th, cam, dy) { const im = BGIMG[th.id]; if (!(im && im.complete && im.naturalWidth)) return ctx.drawImage(th.skyC, 0, 0, W, H);
  const k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * 1.16, iw = im.naturalWidth * k, ih = im.naturalHeight * k; ctx.drawImage(im, -Math.min(iw - W, cam * .018), -(ih - H) * .25 + Math.min((ih - H) * .25, dy || 0), iw, ih); }
const bgOn = th => { const im = BGIMG[th.id]; return !!(im && im.complete && im.naturalWidth); };
function drawBack(ctx, th, cam) { drawSky(ctx, th, cam); for (const L of th.back) { if (th.id === 2 && L === th.back[0] && bgOn(th)) continue; drawTile(ctx, L, cam); } drawTile(ctx, th.groundL, cam); }
function drawFront(ctx, th, cam, t, noFg) {
  if (!noFg) drawTile(ctx, th.fgL, cam);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .75 + Math.sin(t * .7) * .25; ctx.drawImage(th.rays, Math.sin(t * .23) * 30 - 20, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(th.vig, 0, 0, W, H);
}

/* ---------- lobo gigante ---------- */
const WOLVES = [
  { name: 'HATI', title: 'El que odia · Cazador de la luna', S: .92, hp: 900, body: '#5d5672', dark: '#353049', belly: '#8d86a6', mane: ['#a394d8', '#cfc6ea', '#ebe6f8', '#ffffff'], ridge: '#7d63c8', horn: ['#213a56', '#8fd8ee'], eye: '#ffd84a', fx: '#bfe6ff', br: ['#2b2740', '#423c58', '#5f5874', '#7f7796', '#a69fbd'], mr: ['#6a5ab0', '#9a8ad4', '#c6baea', '#e9e4f7', '#ffffff'] },
  { name: 'SKÖLL', title: 'El traidor · Devorador del sol', S: 1.02, hp: 1250, body: '#4d2b2a', dark: '#281314', belly: '#7c3d2c', mane: ['#d9431c', '#f58a26', '#ffc64d', '#fff0b4'], ridge: '#b82a16', horn: ['#170d12', '#ff7a2a'], eye: '#fff3c4', fx: '#ffb060', br: ['#1c0d10', '#3a1b1c', '#5a2f28', '#7c4632', '#a3643e'], mr: ['#b0260f', '#e2561a', '#f79a2a', '#ffd15a', '#fff3c0'] },
  { name: 'FENRIR', title: 'Hijo de Loki · La boca que alcanza el cielo', S: 1.24, hp: 1700, body: '#252843', dark: '#11132a', belly: '#3f4674', mane: ['#8fa0e8', '#c2ccff', '#e6ebff', '#ffffff'], ridge: '#4f5cc0', horn: ['#0c1a2a', '#5ff0e0'], eye: '#7ffff0', fx: '#7ffff0', br: ['#0c0e22', '#1a1d3a', '#2b3056', '#454c80', '#6872ac'], mr: ['#4452b8', '#8192e6', '#bcc8fb', '#e5ebff', '#ffffff'] }
];
/* ---------- pelaje pintado (sprites) ---------- */
// WR = resolución base (1x) de los sprites de pelaje; WQ = resolución con la que se pinta el lobo en curso (depende de la pantalla, ver wolfHS)
const WR = 1.3, _tc = mk(1, 1).getContext('2d'); let WQ = WR;
function splinePts(pts, k) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, q = c => .5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3); out.push([q(0), q(1)]); } }
  return out;
}
function pick(ramp, v, r, nz) { v = clamp(v + (r() - .5) * (nz === undefined ? .22 : nz), 0, .999) * (ramp.length - 1); const i = Math.floor(v); return mixc(ramp[i], ramp[i + 1], v - i); }
function furSprite(o, seed) {
  const [x0, y0, x1, y1] = o.box, c = mk(Math.ceil((x1 - x0) * WQ), Math.ceil((y1 - y0) * WQ)), x = c.getContext('2d'), r = RNG(seed);
  x.scale(WQ, WQ); x.translate(-x0, -y0);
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
  return { c, ox: x0, oy: y0, r: WQ };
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
// colmillo curvo de marfil, con contorno, volumen y encía (antes era un triángulo plano)
function tooth(x, px, py, a, l, w) {
  x.save(); x.translate(px, py); x.rotate(a); x.lineJoin = 'round';
  const p = () => { x.beginPath(); x.moveTo(-1.5, -w * .5); x.quadraticCurveTo(l * .6, -w * .46, l, w * .14); x.quadraticCurveTo(l * .5, w * .52, -1.5, w * .5); x.closePath(); };
  p(); x.strokeStyle = 'rgba(40,10,16,.9)'; x.lineWidth = 2.2; x.stroke();
  const g = x.createLinearGradient(0, -w * .5, 0, w * .5); g.addColorStop(0, '#fffdf4'); g.addColorStop(.55, '#f4e8d2'); g.addColorStop(1, '#bfa988'); x.fillStyle = g; p(); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = Math.max(.8, w * .1); x.lineCap = 'round'; x.beginPath(); x.moveTo(1.5, -w * .26); x.quadraticCurveTo(l * .5, -w * .26, l * .82, w * .04); x.stroke();
  x.fillStyle = 'rgba(122,28,48,.6)'; x.beginPath(); x.ellipse(-.5, 0, 2.4, w * .52, 0, 0, TAU); x.fill();
  x.restore();
}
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
      // pelo fino del hocico y la cara: trazos delgados que suavizan los mechones gruesos
      x.lineCap = 'round'; for (let i = 0; i < 1500; i++) { const px = 14 + r() * 150, py = -64 + r() * 92; if (px > 72 && py > -5) continue; if (Math.hypot(px - 93, py + 43) < 15) continue; const fa = flow(px, py) + (r() - .5) * .45, l = 4 + r() * 8 + clamp((120 - px) / 100, 0, 1) * 6; x.strokeStyle = rgba(top(px, py) ? br[2 + (r() * 3 | 0)] : mr[1 + (r() * 4 | 0)], .55); x.lineWidth = .8 + r() * .8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(fa) * l, py + Math.sin(fa) * l); x.stroke(); }
      x.strokeStyle = 'rgba(20,6,14,.75)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(165, -6); x.quadraticCurveTo(152, 6, 132, 8.5); x.quadraticCurveTo(100, 11, 78, 21); x.stroke();
      x.restore();
      ear(x, 12, -54, -32, -116, 15, br[1], mixc(mr[2], br[3], .5), mr[3], r);
      hornShape(x, 60, -61, 1, 0, d.horn[0], mixc(d.horn[0], d.horn[1], .6), d.horn[1]);
      if (kind === 2) hornShape(x, 40, -58, .7, -.3, d.horn[0], mixc(d.horn[0], d.horn[1], .6), d.horn[1]);
      for (let i = 0; i < 10; i++) spike(x, 52 + (i % 4) * 5, -60 + (i % 2) * 5, -2.35 - i * .06, 15 + (i % 3) * 5, 7, i % 2 ? br[3] : br[2]);
      { const g = x.createRadialGradient(165, -29, 1, 164, -22, 17); g.addColorStop(0, '#3a3140'); g.addColorStop(.5, '#17111c'); g.addColorStop(1, '#07050a'); x.fillStyle = g; x.beginPath(); x.moveTo(153, -31); x.bezierCurveTo(158, -39, 171, -37, 174, -27); x.bezierCurveTo(176, -17, 170, -8, 163, -6.5); x.bezierCurveTo(156, -9, 150, -19, 153, -31); x.fill(); } x.fillStyle = 'rgba(255,255,255,.32)'; x.beginPath(); x.ellipse(165, -30, 4.5, 2, .5, 0, TAU); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.ellipse(167, -17, 2.6, 1.8, -.5, 0, TAU); x.fill();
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
/* ---------- piel pintada de los lobos (piezas hechas con Gemini, recortadas y ajustadas a los mismos huecos del esqueleto) ---------- */
const WSKIN = [{"head": [-80, -175], "jaw": [-30, -50], "body": [-140, -262], "tail": [-175, -12], "fup": [-40, -30], "flow": [-26, -20], "meta": [-22, -6], "thigh": [-48, -30], "hlow": [-28, -22], "hmeta": [-22, -10], "paw": [-32, -30], "hpaw": [-32, -34], "eye": [95, -46]}, {"head": [-80, -175], "jaw": [-30, -50], "body": [-140, -278], "tail": [-178, -14], "fup": [-40, -30], "flow": [-26, -20], "meta": [-22, -6], "thigh": [-48, -30], "hlow": [-28, -22], "hmeta": [-22, -10], "paw": [-32, -30], "hpaw": [-32, -34], "eye": [95, -46]}, {"head": [-80, -175], "jaw": [-30, -50], "body": [-140, -282], "tail": [-180, -12], "fup": [-40, -30], "flow": [-30, -20], "meta": [-30, -6], "thigh": [-48, -30], "hlow": [-30, -22], "hmeta": [-30, -10], "paw": [-32, -30], "hpaw": [-32, -34], "eye": [95, -46], "nojaw": 1}], _WSK = {}, WPARTS = ['body', 'tail', 'fup', 'flow', 'meta', 'thigh', 'hlow', 'hmeta', 'paw', 'hpaw'], WLIMBS = ['fup', 'flow', 'meta', 'thigh', 'hlow', 'hmeta', 'paw', 'hpaw'];
function wolfSkin(kind) {
  const m = WSKIN[kind]; if (!m) return null; let s = _WSK[kind];
  if (!s) { s = _WSK[kind] = { n: 0, tot: 0, sp: {} }; const add = (k, f) => { const im = new Image(); s.tot++; im.onload = () => s.n++; im.src = 'wolf/' + kind + '/' + f + '.png'; s.sp[f] = { c: im, ox: m[k][0], oy: m[k][1], r: 2 }; }; for (const k of WPARTS) add(k, k); for (const k of WLIMBS) add(k, k + 'D'); for (let f = 0; f < 3; f++) { add('head', 'head' + f); s.sp['head' + f].ox = -100; s.sp['head' + f].oy = -190; } }   // tres cabezas por lobo (boca cerrada, gruñendo, rugiendo), alineadas por el ojo
  if (s.n < s.tot) return null;
  if (!s.hs) { const sp = s.sp, set = D => { const o = {}; for (const k of WLIMBS) o[k] = sp[k + D]; return o; }; s.hs = { raster: 1, heads: [sp.head0, sp.head1, sp.head2], body: sp.body, tail: sp.tail, near: set(''), far: set('D'), eye: m.eye, nojaw: 1, q: 99 }; }
  return s.hs;
}
for (let k = 0; k < 3; k++) wolfSkin(k);   // se piden al cargar la página: cuando llega el jefe ya están listas (si no, se ve el lobo dibujado por código)
const _HS = {};
// sprites del lobo a la resolución que pide la pantalla (píxeles reales por unidad × escala del lobo, con algo de margen para giros);
// se pintan una vez por lobo y se repintan solo si la pantalla pasa a necesitar bastante más (p. ej. al girar el teléfono)
function wolfRes(kind) { return clamp(Math.ceil(RSM * WOLVES[kind].S * 1.25 * 4) / 4, 2.5, 3.5); }
function wolfHS(kind) {
  const sk = wolfSkin(kind); if (sk) return sk;
  let h = _HS[kind]; const want = wolfRes(kind);
  if (!h || h.q < want - .3) { if (h) { const fr = v => { if (v && typeof v === 'object') { if (v.c) freeC(v.c); else for (const k in v) fr(v[k]); } }; fr(h); }
    const q0 = WQ; WQ = want; h = _HS[kind] = Object.assign(headSprites(kind), bodySprites(kind)); h.q = want; WQ = q0; }
  return h;
}
function makeWolfFur(kind) {
  const d = WOLVES[kind], F = [], r = RNG(900 + kind);
  const line = (x0, y0, x1, y1, n, ang, l0, l1, w, cols, jx) => { for (let i = 0; i < n; i++) { const t = (i + r() * .6) / n; F.push({ x: lerp(x0, x1, t) + (r() - .5) * jx, y: lerp(y0, y1, t) + (r() - .5) * jx, a: ang + (r() - .5) * .5, l: lerp(l0, l1, r()), w: w * (.7 + r() * .6), c: cols[r() * cols.length | 0], ph: r() * 6 }); } };
  line(70, -92, -80, -98, 16, 1.9, 16, 30, 12, [d.belly, d.dark], 4);
  line(-150, -175, -120, -100, 12, 2.5, 26, 46, 15, [d.body, d.belly, d.mane[0]], 8);
  line(100, -232, -135, -196, 30, -2.45, 22, 44, 13, [d.ridge, d.dark, d.ridge], 5);
  for (let row = 0; row < 6; row++) line(40 - row * 4, -226 + row * 24, 132 - row * 3, -214 + row * 22, 9, 2.25 + row * .06, 42, 74, 19, [d.mane[Math.min(3, (row >> 1) + (row > 3 ? 1 : 0))], d.mane[Math.min(3, row >> 1)]], 10);
  line(134, -190, 92, -92, 13, 1.65, 34, 58, 17, [d.mane[2], d.mane[3], d.mane[1]], 6);
  F.sort((a, b) => (a.x + a.y * .2) - (b.x + b.y * .2));
  F.hs = wolfHS(kind);
  return F;
}
function limbSeg(ctx, sp, ax, ay, bx, by, L) { const dd = Math.hypot(bx - ax, by - ay); ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); ctx.scale(1, dd / L); blit(ctx, sp); ctx.restore(); }
function wolfLeg(ctx, ax, ay, fx, fy, hind, S) {
  if (hind) { const j = ik(ax, ay, fx - 20, fy - 50, 74, 72, -1); limbSeg(ctx, S.hmeta || S.meta, j[2], j[3], fx, fy - 10, 45); limbSeg(ctx, S.hlow, j[0], j[1], j[2], j[3], 72); limbSeg(ctx, S.thigh, ax, ay, j[0], j[1], 74); }
  else { const j = ik(ax, ay, fx - 4, fy - 34, 70, 66, 1); limbSeg(ctx, S.meta, j[2], j[3], fx, fy - 10, 45); limbSeg(ctx, S.flow, j[0], j[1], j[2], j[3], 66); limbSeg(ctx, S.fup, ax, ay, j[0], j[1], 70); }
  ctx.save(); ctx.translate(fx, fy - 10); blit(ctx, hind && S.hpaw ? S.hpaw : S.paw); ctx.restore();
}
function drawWolf(ctx, b, t) {
  const d = WOLVES[b.kind], p = b.pose, S = b.S, HSp = wolfHS(b.kind);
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
  if (HSp.raster) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(rot + p.tailA * .8 + Math.sin(t * 2.4) * .09); blit(ctx, HSp.tail); ctx.restore(); }
  else for (let i = 0; i < 9; i++) {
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
  if (!HSp.raster) for (let i = 0; i < 10; i++) spike(ctx, 30 - i * 7, 16 + i * 5, 1.95 + i * .08 + Math.sin(t * 3 + i) * .06, 42 + (i % 3) * 12, 17, d.mr[1 + (i % 4)]);
  const jr = p.jaw * .7;
  if (p.jaw > .03 && !HSp.nojaw) {
    ctx.fillStyle = '#2a060e'; ctx.beginPath(); ctx.moveTo(64, 14); ctx.lineTo(160, 2); ctx.lineTo(72 + Math.cos(jr) * 92, 22 + Math.sin(jr) * 92 + 2); ctx.fill();
    ctx.save(); ctx.translate(72, 22); ctx.rotate(jr * .82); ctx.fillStyle = '#7a1c30'; ctx.beginPath(); ctx.moveTo(2, 4); ctx.quadraticCurveTo(44, -15, 80, -3); ctx.quadraticCurveTo(48, 8, 2, 8); ctx.fill(); ctx.fillStyle = '#d2506a'; ctx.beginPath(); ctx.moveTo(8, 3); ctx.quadraticCurveTo(44, -11, 76, -3); ctx.quadraticCurveTo(46, 2, 8, 3); ctx.fill(); ctx.restore();
  }
  if (!HSp.nojaw) { ctx.save(); ctx.translate(72, 22); ctx.rotate(jr); blit(ctx, HSp.jaw); ctx.restore(); }
  // con piel pintada la boca no gira una mandíbula suelta: se cambia la cabeza entera según cuánto abre (cerrada / gruñido / rugido)
  blit(ctx, HSp.heads ? HSp.heads[p.jaw < .1 ? 0 : p.jaw < .5 ? 1 : 2] : HSp.head);
  // ojo vectorial (siempre nítido): cuenca, iris con degradado, pupila rasgada, párpado, ceja y brillos
  const fl = b.eyeFlash || 0, ec = fl > 0 ? (b.eyeCol || d.eye) : d.eye, dk = '#0b0710';
  if (HSp.raster) { if (fl > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = ec; ctx.shadowBlur = 30; ctx.fillStyle = ec; ctx.globalAlpha = Math.min(1, fl * 1.4); ctx.beginPath(); ctx.ellipse(HSp.eye[0], HSp.eye[1], 13, 7, -.3, 0, TAU); ctx.fill(); ctx.restore(); } }
  else {
  ctx.fillStyle = dk; ctx.beginPath(); ctx.moveTo(73, -50); ctx.bezierCurveTo(85, -63, 104, -53, 113, -34); ctx.bezierCurveTo(98, -32, 83, -38, 73, -50); ctx.fill();
  ctx.save(); ctx.shadowColor = ec; ctx.shadowBlur = 10 + fl * 30; const eg = ctx.createRadialGradient(95, -46, 1, 95, -45, 15); eg.addColorStop(0, fl > 0 ? ec : mixc(ec, '#ffffff', .55)); eg.addColorStop(.45, ec); eg.addColorStop(1, fl > 0 ? ec : mixc(ec, '#3a1200', .6)); ctx.fillStyle = eg;
  ctx.beginPath(); ctx.moveTo(80, -48); ctx.quadraticCurveTo(95, -57.5 - fl * 3, 108, -37.5); ctx.quadraticCurveTo(93, -37.5, 80, -48); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#07040a'; ctx.beginPath(); ctx.ellipse(95.5, -45.2, 1.9, 5, -.48, 0, TAU); ctx.fill();
  ctx.strokeStyle = dk; ctx.lineCap = 'round'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(75, -50); ctx.quadraticCurveTo(95, -61.5, 111, -35.5); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(11,7,16,.7)'; ctx.beginPath(); ctx.moveTo(108, -37); ctx.quadraticCurveTo(117, -32, 123, -23); ctx.stroke();
  ctx.fillStyle = d.br[0]; ctx.beginPath(); ctx.moveTo(68, -57); ctx.quadraticCurveTo(92, -70, 116, -43); ctx.quadraticCurveTo(93, -61, 68, -57); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(99.5, -49, 1.7, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(90.5, -42.5, .9, 0, TAU); ctx.fill();
  }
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

/* ---------- grifo (montura entre el acto II y el III). drawGriffin(ctx, x, y, face, flap, t): (x, y) = punto del suelo bajo el cuerpo; face = 1 mira a la derecha;
   flap = 0 alas plegadas (posado) .. 1 aleteo completo en vuelo; t = tiempo en s. El lomo donde se sienta la jinete queda en (x - 10*face, y - 150). ---------- */
const GRIFO = { body: new Image(), wing: new Image(), ok: 0 }; for (const k of ['body', 'wing']) { GRIFO[k].onload = () => GRIFO.ok++; GRIFO[k].src = 'grifo_' + k + '.png'; }
function drawGriffin(ctx, x, y, face, flap, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1); const wa = flap > .02 ? Math.sin(t * 7) * .7 * flap - .25 * flap : 0;
  if (GRIFO.ok >= 2) { const W = () => ctx.drawImage(GRIFO.wing, -330, -157, 340, 242); ctx.save(); ctx.translate(40, -222); ctx.rotate(-wa * .8 + .12); ctx.filter = 'brightness(.62)'; W(); ctx.restore(); ctx.drawImage(GRIFO.body, -215, -316, 380, 326); ctx.save(); ctx.translate(25, -215); ctx.rotate(-wa); if (flap < .05) ctx.scale(.8, .62); W(); ctx.restore(); }   // ala lejana oscurecida, cuerpo, ala cercana (plegada cuando está posado)
  else {   // respaldo dibujado por código mientras no carga la imagen
    ctx.fillStyle = '#6b4a2a'; ctx.beginPath(); ctx.ellipse(0, -110, 120, 52, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.ellipse(120, -170, 44, 38, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#d9a030'; ctx.beginPath(); ctx.moveTo(150, -178); ctx.lineTo(196, -160); ctx.lineTo(150, -150); ctx.fill();
    ctx.fillStyle = '#4a3220'; for (const lx of [-70, -40, 60, 90]) ctx.fillRect(lx, -70, 16, 70); ctx.save(); ctx.translate(-10, -150); ctx.rotate(wa); ctx.fillStyle = '#8a6a44'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-220, -150); ctx.lineTo(-240, -40); ctx.lineTo(-120, 10); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
