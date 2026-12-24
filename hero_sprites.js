'use strict';
/* ===== Heroína: piezas pintadas (sprites) ===== */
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
