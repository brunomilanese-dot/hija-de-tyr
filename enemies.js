'use strict';
/* ===== Enemigos menores: piezas pintadas + esqueleto =====
   Draugr: cadáver del bosque con cráneo de ciervo, costillar abierto, harapos y hacha oxidada. Fuego fatuo: cráneo de cuervo con llama y espinazo.
   Las piezas se pintan una vez por acto (heroPart: línea fina teñida, luz arriba-derecha) y se animan por articulaciones. */
const EPAL = [
  { b: ['#22140f', '#4b3123', '#7d5a3b', '#b98d5a'], cl: ['#251a20', '#4a3336', '#735046', '#9a7355'], ms: ['#3d4420', '#6c7432', '#a3a04a'], gl: [110, 240, 215], mt: ['#33302f', '#6a5a4e', '#a3866a', '#d9b98c'] },
  { b: ['#150b0d', '#33201f', '#5c342a', '#a8573a'], cl: ['#1f0d13', '#4a1a24', '#7a2f30', '#a84f3c'], ms: ['#3a1a14', '#8a3a1c', '#e0782c'], gl: [255, 146, 60], mt: ['#241d20', '#4f4242', '#8a6a5c', '#d08a5a'] },
  { b: ['#1a1b33', '#3b4068', '#6d769f', '#aebbe0'], cl: ['#121a2e', '#25365a', '#42608e', '#7c9ccc'], ms: ['#8ea8d2', '#cfe0f6', '#ffffff'], gl: [140, 225, 255], mt: ['#25273c', '#545a78', '#8a94b4', '#d4e0f6'] }];
const EBN = ['#6b5747', '#b8a285', '#e6d8ba', '#fbf4e2'];
let _EN = null; const _ENV = {};
// variantes de color del draugr: k = berserker (madera quemada, paño rojo sangre, brasa roja) · l = lancero (abedul pálido, paño verde azulado)
const EVAR = { k: { b: ['#0e0a0c', '#2a1c1e', '#4a3030', '#7a4a40'], cl: ['#2a0a0e', '#6a1418', '#a8201c', '#e0482a'], ms: ['#3a1410', '#8a2a14', '#e05a20'], gl: [255, 70, 44], mt: ['#1c1a1e', '#44424a', '#7c7a84', '#c8c8d4'] },
  l: { b: ['#4a4a4c', '#8e8c86', '#c6c2b6', '#f0ece0'], cl: ['#0e2a2c', '#1c4c4c', '#2e7670', '#5ab0a0'], ms: ['#2c5a4a', '#4c8a6a', '#8ac89a'], gl: [150, 255, 200], mt: ['#2a3030', '#5a6464', '#94a4a0', '#d8e8e0'] } };
function enemySprites(id, v) {
  const tier = heroTier(); if (v) { const c = _ENV[v + id]; if (c && c.tier >= tier) return c; } else if (_EN && _EN.id === id && _EN.tier >= tier) return _EN;
  const p = (v && EVAR[v]) || EPAL[id] || EPAL[0], R = [3, 3.5, 4][tier - 1], ink = id === 2 ? 'rgba(16,14,44,.82)' : 'rgba(22,9,12,.82)', S = { id, tier, p };
  const rnd = s => { let v = s * 9973 + 17; return () => { v = (v * 16807 + 11) % 2147483647; return v / 2147483647; }; };
  const part = (box, fn, dark, o) => heroPart(box, fn, dark, Object.assign({ res: R, ol: .62, ink, rim: .45 }, o));
  const curve = (P, n) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n * (P.length - 1), k = Math.min(P.length - 2, u | 0), f = u - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)], h = (q, r, s, t) => .5 * (2 * r + (s - q) * f + (2 * q - 5 * r + 4 * s - t) * f * f + (3 * r - q - 3 * s + t) * f * f * f); o.push([h(a[0], b[0], c[0], d[0]), h(a[1], b[1], c[1], d[1])]); } return o; };
  /* tubo orgánico: sigue una curva con grosor variable y nudos; sombra de forma, luz y fibras a lo largo */
  const tube = (x, P, Wd, c, sd, fib) => {
    const r = rnd(sd), n = 26, C = curve(P, n), W = curve(Wd.map(w => [w, 0]), n).map(w => w[0] * (.93 + r() * .16)), N = C.map((q, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const side = (k0, k1) => { const g = new Path2D(); C.forEach((q, i) => g.lineTo(q[0] + N[i][0] * W[i] * k0, q[1] + N[i][1] * W[i] * k0)); for (let i = n; i >= 0; i--) g.lineTo(C[i][0] + N[i][0] * W[i] * k1, C[i][1] + N[i][1] * W[i] * k1); g.closePath(); return g; };
    const e = [C[0], C[n]]; x.fillStyle = c[1]; x.fill(side(-1, 1)); [0, n].forEach((k, j) => { x.beginPath(); x.arc(e[j][0], e[j][1], W[k], 0, TAU); x.fill(); });
    // la normal que mira a la derecha/arriba recibe la luz
    const m = n >> 1, s = N[m][0] - N[m][1] > 0 ? 1 : -1; x.fillStyle = c[0]; x.fill(side(-s, -s * .3)); x.fillStyle = c[2]; x.fill(side(s * .42, s * .86));
    for (let i = 0; i < (fib === undefined ? 11 : fib); i++) { const o = r() * 1.7 - .85, a = r() * n * .6 | 0, b = Math.min(n, a + 4 + (r() * n * .5 | 0)), lt = o * s > .1 && r() < .55; x.strokeStyle = lt ? c[3] : c[0]; x.globalAlpha = lt ? .7 : .75; x.lineWidth = .35 + r() * .6; x.beginPath(); for (let k = a; k <= b; k++) { const oo = o + Math.sin(k * .7 + i) * .06; x.lineTo(C[k][0] + N[k][0] * W[k] * oo, C[k][1] + N[k][1] * W[k] * oo); } x.stroke(); } x.globalAlpha = 1;
  };
  const crack = (x, P, w) => { const g = `rgb(${p.gl})`; x.save(); x.lineJoin = 'miter'; x.strokeStyle = `rgba(${p.gl},.3)`; x.lineWidth = w * 3.4; x.beginPath(); P.forEach(q => x.lineTo(q[0], q[1])); x.stroke(); x.strokeStyle = g; x.lineWidth = w * 1.3; x.stroke(); x.strokeStyle = 'rgba(255,255,240,.9)'; x.lineWidth = w * .5; x.stroke(); x.restore(); };
  const claw = (x, a, b, w, c) => { const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * .22, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * .22, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; x.fillStyle = c[1]; x.beginPath(); x.moveTo(a[0] + nx, a[1] + ny); x.quadraticCurveTo(mx + nx, my + ny, b[0], b[1]); x.quadraticCurveTo(mx - nx, my - ny, a[0] - nx, a[1] - ny); x.fill(); x.fillStyle = c[2]; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(mx, my, b[0], b[1]); x.quadraticCurveTo(mx - nx, my - ny, a[0] - nx, a[1] - ny); x.fill(); };
  // remate de cada acto: hojas y musgo · brasas · cristales de hielo
  const tuft = (x, cx, cy, rx, ry, n, sd) => { const r = rnd(sd); for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()), px = cx + Math.cos(a) * rx * q, py = cy + Math.sin(a) * ry * q, c = p.ms[Math.min(2, (r() * 1.6 + (px - cx) / rx * .6 - (py - cy) / ry * .8 + .3) | 0) < 0 ? 0 : Math.min(2, Math.max(0, (r() * 1.6 + (px - cx) / rx * .6 - (py - cy) / ry * .8 + .3) | 0))];
    if (id === 2) { const h = 3 + r() * 7, w = 1 + r() * 1.6, t = (px - cx) / rx * .7 + r() * .4 - .2; x.save(); x.translate(px, py); x.rotate(t); x.fillStyle = p.ms[1]; x.beginPath(); x.moveTo(-w, 1); x.lineTo(-w * .7, -h * .7); x.lineTo(0, -h); x.lineTo(w, -h * .6); x.lineTo(w, 1); x.fill(); x.fillStyle = p.ms[2]; x.beginPath(); x.moveTo(0, 1); x.lineTo(0, -h); x.lineTo(w, -h * .6); x.lineTo(w, 1); x.fill(); x.restore(); }
    else if (id === 0 && r() < .42) leaf(x, px, py, 3 + r() * 3, r() * 6, ['#a8381e', '#d8662a', '#e89a34', '#c2482a'][r() * 4 | 0]);
    else { x.strokeStyle = c; x.lineWidth = .7 + r() * .9; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px - 1.5, py + 3, px - 3 + r() * 3, py + 4 + r() * 4); x.stroke(); } } };
  const LG = (dk, sd) => ({
    thigh: part([-12, -10, 12, 46], x => { tube(x, [[0, 0], [2.4, 16], [0, 37]], [9.5, 8.2, 5.4], p.b, sd); }, dk),
    shin: part([-10, -8, 10, 44], x => { tube(x, [[0, 0], [-2, 14], [0, 36]], [5.6, 4.6, 3.3], p.b, sd + 1); // vendas podridas
      for (let i = 0; i < 4; i++) { const y = 9 + i * 5.4; x.fillStyle = p.cl[i % 2 ? 1 : 2]; x.beginPath(); x.moveTo(-6.3, y); x.quadraticCurveTo(0, y + 3.4, 4.8, y + .4); x.lineTo(4.8, y + 3.8); x.quadraticCurveTo(0, y + 7, -6.3, y + 3.6); x.fill(); } x.fillStyle = p.cl[1]; x.beginPath(); x.moveTo(-5.5, 27); x.lineTo(-7.6, 37); x.lineTo(-2.6, 30); x.fill(); }, dk),
    foot: part([-13, -8, 24, 8], x => { x.fillStyle = p.b[1]; x.beginPath(); x.moveTo(-8, 5); x.quadraticCurveTo(-8, -6, 1, -6); x.quadraticCurveTo(9, -3, 14, 3); x.lineTo(14, 5); x.fill(); x.fillStyle = p.b[2]; x.beginPath(); x.moveTo(0, -5); x.quadraticCurveTo(8, -3, 13, 2.4); x.quadraticCurveTo(6, .6, 0, -5); x.fill(); for (const [a, b] of [[[4, 1], [16, 5]], [[8, 1], [21, 5]], [[11, 2], [20, 5]]]) { x.strokeStyle = p.b[1]; x.lineWidth = 3.2; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0] - 4, b[1] - 2.6); x.stroke(); claw(x, [b[0] - 5, b[1] - 2.8], b, 1.6, EBN); } claw(x, [-6, 2], [-11, 5], 1.8, EBN); }, dk),
    up: part([-9, -9, 9, 46], x => tube(x, [[0, 0], [1.6, 18], [0, 38]], [6.6, 4.4, 3.9], p.b, sd + 2), dk),
    fore: part([-9, -7, 9, 46], x => { tube(x, [[0, 0], [-1.4, 14], [0, 38]], [4.6, 4, 2.7], p.b, sd + 3); // brazal oxidado
      x.fillStyle = p.mt[1]; x.beginPath(); x.moveTo(-6, 14); x.lineTo(5.6, 13); x.lineTo(4.6, 30); x.lineTo(-4.6, 31); x.fill(); x.fillStyle = p.mt[2]; x.beginPath(); x.moveTo(1, 13.4); x.lineTo(5.6, 13); x.lineTo(4.6, 30); x.lineTo(1.6, 30.5); x.fill(); x.strokeStyle = p.mt[0]; x.lineWidth = .8; for (const y of [17, 21.5, 26.5]) { x.beginPath(); x.moveTo(-5.6, y); x.quadraticCurveTo(0, y + 1.6, 5.2, y - .6); x.stroke(); } x.fillStyle = p.mt[3]; for (const y of [15.2, 28.5]) { x.beginPath(); x.arc(3, y, .8, 0, TAU); x.fill(); } }, dk),
  });
  S.n = LG(false, 3); S.f = LG(true, 31);
  S.fist = part([-8, -8, 10, 10], x => { x.fillStyle = p.b[1]; x.beginPath(); x.ellipse(0, 0, 5.4, 5, 0, 0, TAU); x.fill(); for (let i = 0; i < 4; i++) { x.strokeStyle = i % 2 ? p.b[2] : p.b[1]; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-3.6 + i * 2.5, -4.4); x.quadraticCurveTo(-1.4 + i * 2.5, 0, -3.4 + i * 2.5, 4.4); x.stroke(); } });
  S.claw = part([-14, -7, 20, 34], x => { x.fillStyle = p.b[1]; x.beginPath(); x.ellipse(1, 4, 5, 6.4, 0, 0, TAU); x.fill(); [[-6, 15, -8, 27], [-1, 18, -2, 32], [4, 17, 6, 30], [9, 13, 14, 23], [8, 5, 17, 10]].forEach((q, i) => { x.strokeStyle = p.b[i % 2 ? 1 : 2]; x.lineWidth = 2.6; x.beginPath(); x.moveTo(q[0] * .35 + 1, 6); x.lineTo(q[0], q[1]); x.stroke(); claw(x, [q[0], q[1] - 1], [q[2], q[3]], 1.7, EBN); }); }, true);
  S.axe = part([-34, -10, 62, 30], x => { tube(x, [[-31, 0], [0, 1], [54, -1]], [1.9, 2, 2.2], [p.b[0], '#5e4632', '#8d6e4c', '#c29a68'], 77, 7); for (let i = 0; i < 6; i++) { x.fillStyle = p.cl[i % 2 ? 1 : 2]; x.fillRect(-9 + i * 3, -2.8, 2.6, 5.8); }
    const h = new Path2D('M39,-7 L54,-7 L55,2 C57,10 60,17 58,27 C48,27 36,22 30,12 C36,11 40,8 41,3 Z'); hcel(x, h, p.mt[1], null, () => { x.fillStyle = p.mt[2]; x.beginPath(); x.moveTo(46, -8); x.lineTo(56, -8); x.lineTo(60, 28); x.lineTo(50, 24); x.fill(); x.fillStyle = p.mt[0]; for (const q of [[42, 6, 2.6], [47, 15, 2], [38, 14, 1.6], [51, 2, 1.8]]) { x.globalAlpha = .55; x.beginPath(); x.ellipse(q[0], q[1], q[2], q[2] * .6, .5, 0, TAU); x.fill(); } x.globalAlpha = 1; x.strokeStyle = p.mt[3]; x.lineWidth = 2.4; x.beginPath(); x.moveTo(30, 12); x.bezierCurveTo(36, 22, 48, 27, 58, 27); x.stroke(); });
    x.globalCompositeOperation = 'destination-out'; for (const q of [[37, 21, 40, 17, 43, 24], [50, 28, 51, 23, 54, 28]]) shp(x, '#000', q); x.globalCompositeOperation = 'source-over'; crack(x, [[45, 1], [48, 6], [45, 10], [49, 14]], .7); });
  S.torso = part([-46, -92, 46, 18], x => {
    // cuerpo encorvado: joroba atrás, pecho hundido
    const d = new Path2D('M-14,10 C-20,-4 -26,-18 -32,-36 C-38,-56 -30,-76 -10,-82 C4,-86 20,-82 28,-72 C34,-62 30,-50 27,-42 C20,-34 14,-24 13,-10 C13,0 14,6 12,12 Z');
    hcel(x, d, p.b[1], null, () => {
      x.fillStyle = p.b[0]; x.fill(new Path2D('M-20,14 C-24,-6 -40,-30 -40,-60 L-24,-62 C-24,-40 -10,-16 -6,14 Z')); x.fillStyle = p.b[2]; x.fill(new Path2D('M-12,-84 C6,-90 30,-86 33,-66 C26,-74 10,-78 -8,-74 Z'));
      const r = rnd(5); for (let i = 0; i < 30; i++) { const u = r(), lt = r() < .35; x.strokeStyle = lt ? p.b[3] : p.b[0]; x.globalAlpha = lt ? .5 : .7; x.lineWidth = .4 + r() * .9; const a = -30 + u * 46; x.beginPath(); x.moveTo(a, -78 + r() * 24); x.bezierCurveTo(a - 6, -50, a * .5 - 4, -26, a * .35, 4 - r() * 22); x.stroke(); } x.globalAlpha = 1;
      // cavidad y costillas
      x.fillStyle = '#0c0509'; x.fill(new Path2D('M4,-66 C16,-70 27,-64 27,-54 C26,-42 16,-34 13,-22 C6,-22 -4,-30 -5,-44 C-5,-54 -2,-62 4,-66 Z')); const g = x.createRadialGradient(11, -47, 1, 11, -47, 20); g.addColorStop(0, `rgba(${p.gl},.75)`); g.addColorStop(1, `rgba(${p.gl},0)`); x.fillStyle = g; x.fillRect(-10, -72, 42, 52);
      for (let i = 0; i < 5; i++) { const y = -63 + i * 8.6, e = [28, 28, 25, 20, 15][i]; for (const [w, c, o] of [[4.4, '#2a1a18', .6], [3.2, EBN[1], 0], [1.3, EBN[3], -.7]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-8 + i, y - 1 + o); x.bezierCurveTo(4, y - 6 + o, e - 6, y - 3 + o, e, y + 5 + o); x.stroke(); } }
      x.strokeStyle = p.b[0]; x.lineWidth = 2.2; x.beginPath(); x.moveTo(27, -62); x.quadraticCurveTo(24, -44, 14, -24); x.stroke();
    });
    // vértebras que asoman en la joroba
    for (let i = 0; i < 6; i++) { const a = [[-12, -83], [-23, -76], [-31, -65], [-34, -52], [-31, -38], [-26, -24]][i], b = [[-15, -92], [-30, -85], [-41, -70], [-45, -53], [-40, -36], [-34, -20]][i]; claw(x, a, b, 3, EBN); }
    // correa con hebilla de bronce
    x.strokeStyle = '#1c1012'; x.lineWidth = 6; x.beginPath(); x.moveTo(-26, -66); x.quadraticCurveTo(-8, -34, 13, -8); x.stroke(); x.strokeStyle = p.cl[2]; x.lineWidth = 4.2; x.stroke(); x.strokeStyle = p.cl[3]; x.lineWidth = .8; x.setLineDash([2, 2]); x.stroke(); x.setLineDash([]); hdot(x, -6, -33, 5, p.mt[0]); hdot(x, -6, -33, 4.1, p.mt[2]); hdot(x, -5.4, -33.6, 2.4, p.mt[3]); hdot(x, -6, -33, 1.2, p.mt[0]);
    tuft(x, -14, -74, 20, 9, 46, 9); crack(x, [[-16, -52], [-20, -44], [-15, -37], [-19, -28]], .8);
  }, false, { ol: .7 });
  const ragD = (sd, w, l) => { const r = rnd(sd), P = [[-w, 0], [w, 0]], n = 5; for (let i = 0; i <= n; i++) P.push([w * 1.15 - i * (w * 2.3 / n), l * (i % 2 ? .72 : 1) * (.8 + r() * .25)]); return x => { const d = new Path2D(); P.forEach(q => d.lineTo(q[0], q[1])); d.closePath(); hcel(x, d, p.cl[1], null, () => { x.fillStyle = p.cl[2]; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 2, 0); x.lineTo(w * 2, l); x.lineTo(w * .4, l); x.fill(); x.fillStyle = p.cl[0]; x.fillRect(-w * 1.4, 0, w * .9, l * 1.1); x.lineWidth = .7; for (let i = 0; i < 7; i++) { const a = -w + r() * w * 2; x.strokeStyle = i % 3 ? p.cl[0] : p.cl[3]; x.globalAlpha = .7; x.beginPath(); x.moveTo(a, 0); x.quadraticCurveTo(a + 2, l * .5, a * 1.1, l * (.6 + r() * .4)); x.stroke(); } x.globalAlpha = 1; }); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2; i++) { x.beginPath(); x.ellipse(-w * .4 + r() * w, l * (.45 + r() * .3), 1 + r() * 1.4, 2.4, .3, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over'; }; };
  S.rag = [11, 12, 13].map((s, i) => part([-11, -2, 11, 46], ragD(s, 7 + i, 36 + i * 3))); S.ragD = part([-11, -2, 11, 46], ragD(14, 8, 38), true); S.cape = part([-22, -3, 22, 80], ragD(17, 15, 66), true);
  S.belt = part([-20, -7, 21, 9], x => { hcel(x, 'M-17,-4 C-6,1 8,1 17,-4 L18,3 C8,8 -6,8 -18,3 Z', p.cl[1], [[2, -3, p.cl[2]]], () => { x.strokeStyle = p.cl[0]; x.lineWidth = 1; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(-15 + i * 5, -4); x.lineTo(-12 + i * 5, 7); x.stroke(); } }); hdot(x, 5, 2, 4.4, p.mt[0]); hdot(x, 5, 2, 3.4, p.mt[2]); hdot(x, 5.6, 1.4, 1.6, p.mt[3]); });
  // cráneo de ciervo, de perfil hacia +x; origen en la nuca
  S.skull = part([-12, -26, 52, 16], x => { const d = new Path2D('M-8,-6 C-9,-17 1,-23 12,-21 C19,-20 24,-15 31,-10 C38,-6 45,-3 47,2 C47,5 44,6 40,6 C34,6 28,7 22,9 C14,12 6,11 0,8 C-6,5 -8,0 -8,-6 Z');
    hcel(x, d, EBN[2], null, () => { x.fillStyle = EBN[1]; x.fill(new Path2D('M-10,-8 C-6,2 6,4 18,3 C30,2 40,1 48,4 L46,12 L-10,14 Z')); x.fillStyle = EBN[3]; x.fill(new Path2D('M0,-22 C14,-24 24,-16 34,-9 C24,-12 14,-17 2,-17 Z')); x.fillStyle = EBN[0]; x.globalAlpha = .6; x.fill(new Path2D('M-10,2 C0,8 14,7 26,5 L24,14 L-10,14 Z')); x.globalAlpha = 1; x.strokeStyle = EBN[0]; x.lineWidth = .7; for (const q of ['M4,-20 L7,-15 L5,-11', 'M22,-14 L25,-9 L30,-7', 'M-4,-12 L0,-9 L-1,-4 L3,-1']) x.stroke(new Path2D(q)); if (id === 1) { x.fillStyle = 'rgba(40,14,10,.55)'; x.fill(new Path2D('M-10,-24 L14,-24 C6,-14 2,-8 -2,2 L-10,2 Z')); } });
    // cuenca, orificio nasal y dientes
    x.fillStyle = '#10070b'; x.fill(new Path2D('M3,-12 C9,-11 17,-9 23,-4 C19,-1 12,-1 8,-3 C5,-5 3,-8 3,-12 Z')); x.strokeStyle = EBN[3]; x.lineWidth = 1; x.fillStyle = EBN[3]; x.fill(new Path2D('M-1,-15 C8,-17 19,-13 27,-5 C19,-9 9,-12 2,-12 Z')); x.strokeStyle = EBN[0]; x.lineWidth = .7; x.stroke(new Path2D('M2,-12 C9,-12 19,-9 26,-4.6')); x.fillStyle = '#1a0c10'; x.fill(new Path2D('M33,-6 C38,-5 43,-2 44,1 C40,1 35,0 33,-6 Z')); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? EBN[2] : EBN[3]; x.beginPath(); x.moveTo(16 + i * 3.4, 7.4 - i * .35); x.lineTo(19 + i * 3.4, 7.1 - i * .35); x.lineTo(17.8 + i * 3.4, 11.6 - i * .5); x.fill(); } });
  S.jaw = part([-6, -6, 42, 14], x => { const d = new Path2D('M-3,-3 C2,2 10,3 20,2 C28,1 34,0 38,1 C38,5 30,7 20,8 C8,9 -2,7 -4,1 Z'); hcel(x, d, EBN[1], [[2, -3, EBN[2]]], () => { x.strokeStyle = EBN[0]; x.lineWidth = .7; x.stroke(new Path2D('M2,5 C12,7 24,6 32,4')); }); for (let i = 0; i < 7; i++) { x.fillStyle = EBN[3]; x.beginPath(); x.moveTo(10 + i * 3.8, 2.4); x.lineTo(13 + i * 3.8, 2.2); x.lineTo(11.8 + i * 3.8, -2.6); x.fill(); } });
  const horn = dk => part([-50, -78, 34, 8], x => { const c = id === 1 ? [p.b[0], p.b[1], p.b[2], p.b[3]] : [EBN[0], '#8d755c', EBN[1], EBN[2]]; const T = (P, W, s) => tube(x, P, W, c, s, 5); T([[4, -10], [7, -26], [14, -34]], [2, 1.6, .5], 21); T([[-11, -28], [-6, -42], [2, -52]], [2, 1.5, .4], 22); T([[-22, -42], [-22, -56], [-15, -68]], [1.7, 1.3, .4], 23); T([[-24, -44], [-36, -48], [-46, -58]], [1.7, 1.2, .4], 24); T([[0, 0], [2, -12], [-9, -27], [-23, -43], [-31, -66]], [3.6, 3.2, 2.7, 2, .5], 20); if (id === 1) { crack(x, [[1, -8], [-2, -18], [-8, -25]], .6); crack(x, [[-15, -34], [-20, -40]], .5); } else tuft(x, -12, -28, 7, 9, 10, 4); }, dk);
  S.horn = horn(false); S.hornD = horn(true);
  // fuego fatuo: cráneo de cuervo + vértebra
  S.rav = part([-22, -24, 50, 16], x => { for (const [P, W] of [[[[-6, -12], [-14, -20], [-19, -14], [-15, -7]], [3.2, 2.8, 1.8, .5]]]) tube(x, P, W, [p.b[0], p.b[1], p.b[2], p.b[3]], 41, 6); const d = new Path2D('M-15,-2 C-16,-13 -6,-18 4,-17 C12,-16 17,-12 24,-8 C34,-6 43,0 47,9 C40,5 30,3 20,3 C12,6 2,9 -6,7 C-12,5 -14,2 -15,-2 Z'); hcel(x, d, EBN[2], null, () => { x.fillStyle = EBN[1]; x.fill(new Path2D('M-16,-4 C-6,3 8,1 22,-1 C32,-1 42,4 48,10 L20,14 L-16,12 Z')); x.fillStyle = EBN[3]; x.fill(new Path2D('M-8,-18 C6,-20 18,-14 28,-7 C18,-10 6,-14 -6,-13 Z')); x.strokeStyle = EBN[0]; x.lineWidth = .7; for (const q of ['M18,-10 C20,-5 19,-1 16,3', 'M-10,-10 L-6,-7 L-8,-2 L-3,1', 'M24,-3 C32,-2 38,1 42,5']) x.stroke(new Path2D(q)); }); x.fillStyle = '#10070b'; x.beginPath(); x.moveTo(-2, -9); x.quadraticCurveTo(7, -9, 13, -4); x.quadraticCurveTo(8, 1, 2, -1); x.quadraticCurveTo(-2, -4, -2, -9); x.fill(); x.fillStyle = EBN[3]; x.fill(new Path2D('M-5,-11 C3,-13 11,-10 17,-4.5 C10,-8 4,-9 -3,-8.6 Z')); x.fillStyle = '#1a0c10'; x.beginPath(); x.ellipse(24, -4, 3, 1.2, .3, 0, TAU); x.fill(); crack(x, [[-4, -16], [-2, -12], [-6, -9]], .5); });
  S.beak = part([-4, -5, 40, 12], x => { hcel(x, 'M-2,-1 C8,2 20,1 33,8 C22,8 6,9 -1,5 Z', EBN[1], [[1, -3, EBN[2]]]); });
  S.vert = part([-7, -8, 7, 8], x => { claw(x, [-2, 0], [-6, -7], 1.8, EBN); claw(x, [2, 0], [6, 6], 1.6, EBN); x.fillStyle = EBN[1]; x.beginPath(); x.ellipse(0, 0, 4, 3.4, 0, 0, TAU); x.fill(); x.fillStyle = EBN[3]; x.beginPath(); x.ellipse(.8, -1, 2.2, 1.5, 0, 0, TAU); x.fill(); });
  if (v === 'l') S.axe = part([-36, -12, 64, 12], x => { x.translate(14, 0); drawJavShape(x, 46); });   // el lancero empuña una jabalina
  if (v) return _ENV[v + id] = S;
  return _EN = S;
}
function eDraw(x, s, px, py, a, sx, sy) { x.save(); x.translate(px, py); if (a) x.rotate(a); if (sx) x.scale(sx, sy || 1); x.imageSmoothingQuality = 'high'; x.drawImage(s.c, s.ox, s.oy, s.c.width / s.r, s.c.height / s.r); x.restore(); }
const eIK = (hx, hy, tx, ty, a, b, dir) => { let dx = tx - hx, dy = ty - hy, d = Math.hypot(dx, dy) || 1; const D = Math.min(d, a + b - .3); dx *= D / d; dy *= D / d; const c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), an = Math.atan2(dy, dx) - dir * Math.acos(c); return [hx + Math.cos(an) * a, hy + Math.sin(an) * a, hx + dx, hy + dy]; };
const eA = (x0, y0, x1, y1) => Math.atan2(-(x1 - x0), y1 - y0);   // giro de una pieza que cuelga hacia +y
const eGlow = (x, c, px, py, r, a) => { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha *= a; x.drawImage(softSprite(c), px - r, py - r, r * 2, r * 2); x.restore(); };

drawDraugr = function (ctx, e, th, t) {
  const S = enemySprites(th.id, e.bers ? 'k' : e.spear ? 'l' : 0), sd = e.seed, st = e.state, air = e.air || e.lie > .3, stun = e.stun > .15 && !air, dd = e.dead ? clamp(e.t / .5, 0, 1) : 0;
  // fase del paso según lo que avanza de verdad: los pies no patinan
  if (e._lx === undefined) { e._lx = e.x; e._ph = sd; e._w = 0; } const mv = (e.x - e._lx) * e.face; if (Math.abs(mv) < 40) e._ph += mv / 74; e._w += ((st === 'walk' && Math.abs(mv) > .15 ? 1 : 0) - e._w) * .16; if (e._ft !== t) { e._ft = t; e._lx = e.x; }
  const w = e._w, ph = e._ph, sT = Math.sin(t * 1.9 + sd), bob = Math.cos(ph * 2 * TAU) * 2 * w;
  // claves de la postura: [inclinación, brazo, antebrazo, hacha, brazo libre, antebrazo libre, mandíbula, cabeza]
  const REST = [.1 + .03 * sT, 1.75 + .06 * sT + .16 * w * Math.sin(ph * TAU), .75 + .05 * sT, .1 + .06 * sT, 1.35 - .3 * w * Math.sin(ph * TAU), .75 + .08 * sT, .1 + .05 * sT, .12 + .05 * Math.sin(t * 1.3 + sd)], WIND = [-.2, -1.75, -2.3, -2.75, .35, -.25, .62, -.3], HIT = [.5, .5, .72, 1.02, 2.5, 2.9, .3, .3];
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), ez = k => k * k * (3 - 2 * k); let K = REST;
  if (st === 'wind') { const k = clamp(e.t / .46, 0, 1); K = mix(REST, WIND, ez(Math.min(1, k * 1.25))); K[0] -= .04 * Math.sin(k * 26) * k; } else if (st === 'swing') K = mix(WIND, HIT, 1 - Math.pow(1 - clamp(e.t / .13, 0, 1), 2.4)); else if (st === 'rec') K = mix(HIT, REST, ez(clamp((e.t - .22) / .5, 0, 1)));
  if (stun) K = mix(K, [-.3, 1.9, 2.3 + .2 * sT, 1.5, 2.2, 2.6, .5, -.55], .85); if (air) { const f = Math.sin(t * 13 + sd) * .35; K = [-.15, .2 + f, -.5 + f, -.9 + f, 2.7 - f, 2.2 - f * 1.4, .6, -.4]; } if (dd) K = mix(K, [.75, 1.6, 1.7, 1.4, 1.7, 1.8, .7, .8], ez(dd));
  const gl = e.stun > .4 ? [70, 236, 214] : st === 'wind' ? [255, 206, 80] : S.p.gl, pul = .7 + .3 * Math.sin(t * 5 + sd) + (st === 'wind' ? .5 : 0);
  ctx.save(); ctx.translate(e.x, e.y); const rise = clamp(e.spawnT / .6, 0, 1); if (rise > 0) { ctx.beginPath(); ctx.rect(-200, -400, 400, 404); ctx.clip(); ctx.translate(Math.sin(t * 40) * 1.5 * rise, rise * 190); }
  ctx.scale(e.face * 1.03, 1.03); if (dd) ctx.globalAlpha *= clamp(1.7 - dd * 1.7, 0, 1);
  const hip = [-3 + (st === 'swing' || st === 'rec' ? 4 : 0) - (st === 'wind' ? 5 : 0), -62 + bob + (st === 'swing' ? 5 : 0) + dd * 40 + sT * .7], ln = K[0], cs = Math.cos(ln), sn = Math.sin(ln), T = (x, y) => [hip[0] + x * cs - y * sn, hip[1] + x * sn + y * cs];
  const foot = o => { let q = ph + o; q -= Math.floor(q); const stw = st === 'wind' || st === 'swing' || st === 'rec', rx = (o ? -17 : 13) + (stw ? (o ? -5 : 9) : 0); if (air) return [(o ? -14 : 12) + Math.sin(t * 11 + o * 5) * 8, -10, .7]; const f = q < .6 ? [lerp(20, -20, q / .6), 0, 0] : [lerp(-20, 20, ez((q - .6) / .4)), -11 * Math.sin(Math.PI * (q - .6) / .4), .5 * Math.sin(Math.PI * (q - .6) / .4)]; return [lerp(rx, f[0], w), f[1] * w, f[2] * w]; };
  const leg = (L, o, hx) => { const f = foot(o), k = eIK(hip[0] + hx, hip[1] + 2, f[0], f[1] - 6, 36, 34, 1); eDraw(ctx, L.thigh, hip[0] + hx, hip[1] + 2, eA(hip[0] + hx, hip[1] + 2, k[0], k[1])); eDraw(ctx, L.foot, k[2], k[3] + 1, f[2]); eDraw(ctx, L.shin, k[0], k[1], eA(k[0], k[1], k[2], k[3])); };
  const arm = (L, s, a, b) => { const ex = s[0] + Math.cos(a) * 37, ey = s[1] + Math.sin(a) * 37, hx = ex + Math.cos(b) * 38, hy = ey + Math.sin(b) * 38; eDraw(ctx, L.up, s[0], s[1], a - Math.PI / 2); eDraw(ctx, L.fore, ex, ey, b - Math.PI / 2); return [hx, hy]; };
  const sway = i => Math.sin(t * 2.6 + i * 1.3 + sd) * .1 + w * .16 + (st === 'swing' ? .5 : st === 'wind' ? -.2 : 0);
  // --- de atrás hacia delante
  { const c = T(-22, -70); eDraw(ctx, S.cape, c[0], c[1], .22 + sway(0) * .8, 1, 1 + .03 * sT); }
  { const s = T(16, -66), h = arm(S.f, s, K[4], K[5]); eDraw(ctx, S.claw, h[0], h[1], K[5] - Math.PI / 2 - .2); }
  leg(S.f, .5, 5); for (const [i, x] of [[1, -9], [2, 9]]) eDraw(ctx, S.ragD, hip[0] + x, hip[1] + 4, .1 + sway(i));
  const nk = T(26, -73), ha = K[7] + ln * .35; ctx.save(); ctx.translate(nk[0], nk[1]); ctx.rotate(ha); ctx.scale(.86, .86); eDraw(ctx, S.hornD, 9, -18, .2, .78); ctx.restore();
  eDraw(ctx, S.torso, hip[0], hip[1], ln); { const c = T(11, -47); eGlow(ctx, gl, c[0], c[1], 26, .55 * pul); }
  leg(S.n, 0, -3); eDraw(ctx, S.rag[0], hip[0] - 11, hip[1] + 5, .16 + sway(3)); eDraw(ctx, S.rag[1], hip[0] + 8, hip[1] + 5, -.04 + sway(4)); eDraw(ctx, S.rag[2], hip[0] - 2, hip[1] + 4, .06 + sway(5)); eDraw(ctx, S.belt, hip[0], hip[1] + 3, ln * .4);
  // cabeza
  ctx.save(); ctx.translate(nk[0], nk[1]); ctx.rotate(ha); ctx.scale(.86, .86); eDraw(ctx, S.jaw, 3, 7, K[6]); eDraw(ctx, S.skull, 0, 0, 0); eDraw(ctx, S.horn, 3, -17, 0, .84); eGlow(ctx, gl, 13, -5.5, 13, .75 * Math.min(1.2, pul)); ctx.fillStyle = `rgb(${gl})`; ctx.beginPath(); ctx.moveTo(8, -8); ctx.quadraticCurveTo(14, -7, 18.5, -3.8); ctx.quadraticCurveTo(12, -2.6, 8, -8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(13.4, -5.4, 1.5, .8, .4, 0, TAU); ctx.fill();
  if (st === 'wind' || st === 'swing') eGlow(ctx, gl, 34, 10, 16, .35); ctx.restore();
  // brazo del hacha y estela del golpe
  const s = T(6, -68), hx = s[0] + Math.cos(K[1]) * 37 + Math.cos(K[2]) * 38, hy = s[1] + Math.sin(K[1]) * 37 + Math.sin(K[2]) * 38;
  if (!e.spear && (st === 'swing' || (st === 'rec' && e.t < .12))) { const a = st === 'swing' ? 1 : 1 - e.t / .12, a1 = K[3] - .1, a0 = lerp(a1, -2.5, st === 'swing' ? .85 : .35); ctx.save(); for (const [r, wd, c] of [[108, 34, `rgba(${S.p.gl},${.4 * a})`], [110, 10, `rgba(255,248,225,${.85 * a})`]]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i <= 18; i++) { const q = lerp(a0, a1, i / 18); ctx.lineTo(s[0] + Math.cos(q) * r, s[1] + 6 + Math.sin(q) * r); } for (let i = 18; i >= 0; i--) { const k = i / 18, q = lerp(a0, a1, k), rr = r - wd * Math.sin(Math.PI * Math.pow(k, 1.6)); ctx.lineTo(s[0] + Math.cos(q) * rr, s[1] + 6 + Math.sin(q) * rr); } ctx.fill(); } ctx.restore(); }
  if (!(e.spear && e.thr && (st === 'swing' || st === 'rec'))) eDraw(ctx, S.axe, hx, hy, K[3]); if (st === 'wind') { const k = clamp(e.t / .46, 0, 1); eGlow(ctx, gl, hx + Math.cos(K[3]) * 48, hy + Math.sin(K[3]) * 48, 16 + 20 * k, .8 * k); } arm(S.n, s, K[1], K[2]); eDraw(ctx, S.fist, hx, hy, K[3]);
  if (e.stun > .4) { ctx.strokeStyle = 'rgba(70,236,214,.85)'; ctx.lineWidth = 2.4; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(4, -46 - i * 28, 34, 7, Math.sin(t * 5 + i) * .15, 0, TAU); ctx.stroke(); } }
  ctx.restore();
};
drawWisp = function (ctx, e, th, t) {
  const S = enemySprites(th.id), c = e.stun > .1 ? [150, 150, 160] : S.p.gl, hot = e.cd < .55 && !(e.stun > 0), k = hot ? 1 - e.cd / .55 : 0, f = e.face, sd = e.side * 2 + (e._s = e._s || Math.random() * 9);
  ctx.save(); ctx.translate(e.x, e.y); if (e.dead) ctx.globalAlpha *= clamp(1 - e.t / .4, 0, 1); if (e.spawnT > 0) ctx.globalAlpha *= clamp(1 - e.spawnT / .3, 0, 1); ctx.scale(f * 1.08, 1.08);
  eGlow(ctx, c, -4, 0, 74 + 6 * Math.sin(t * 6 + sd), .5);
  // fuego: lenguas gruesas que nacen del cráneo, se curvan hacia arriba y ondulan; tres tonos sobre una masa común
  for (const [z, col] of [[1, `rgb(${c.map(v => v * .42 | 0)})`], [.74, `rgb(${c})`], [.44, 'rgb(255,255,226)']]) { ctx.save(); ctx.globalAlpha *= z === 1 ? .7 : .92; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-3, -2, 21 * z + 2, 19 * z + 2, 0, 0, TAU);
    for (let i = 0; i < 7; i++) { const u = i / 6, a0 = Math.PI * (.72 + u * .8), L = (34 + 30 * Math.sin(Math.PI * (.15 + u * .75))) * z * (.8 + .22 * Math.sin(t * 6.5 + i * 2.4 + sd)) * (1 + .3 * k), W = (9.5 - Math.abs(u - .5) * 5) * (.35 + .65 * z), A = [], B = []; let x = -4 + Math.cos(a0) * 9 * z, y = -2 + Math.sin(a0) * 9 * z, a = a0;
      for (let q = 0; q <= 9; q++) { const v = q / 9, w = W * Math.pow(1 - v, .8) * (1 + .5 * Math.sin(v * Math.PI)), up = Math.PI * 1.36; A.push([x - Math.sin(a) * w, y + Math.cos(a) * w]); B.push([x + Math.sin(a) * w, y - Math.cos(a) * w]); a += (up - a) * .1 + Math.sin(t * 8 - q * .8 + i * 1.9 + sd) * .13; x += Math.cos(a) * L / 9; y += Math.sin(a) * L / 9; }
      ctx.moveTo(A[0][0], A[0][1]); for (const p of A) ctx.lineTo(p[0], p[1]); for (let q = 9; q >= 0; q--) ctx.lineTo(B[q][0], B[q][1]); ctx.closePath(); }
    ctx.fill('nonzero'); ctx.restore(); }
  // espinazo que cuelga y ondula
  let px = -9, py = 8, a = 2; for (let i = 0; i < 7; i++) { a = 1.95 + Math.sin(t * 3.4 - i * .75 + sd) * (.18 + i * .07) + i * .06; const z = 1 - i * .1; eDraw(ctx, S.vert, px, py, a - Math.PI / 2, z, z); px += Math.cos(a) * 8.4 * z; py += Math.sin(a) * 8.4 * z; }
  ctx.rotate((e.stun > .1 ? .7 : 0) + Math.sin(t * 2.4 + sd) * .07 - k * .16); eDraw(ctx, S.beak, 10, 4, .1 + k * .55); if (k > 0) eGlow(ctx, [255, 226, 140], 38, 12, 12 + 26 * k, k); eDraw(ctx, S.rav, 0, 0, 0);
  eGlow(ctx, hot ? [255, 210, 90] : c, 6, -5, 14, .9); ctx.fillStyle = hot ? '#ffe9a0' : `rgb(${c})`; ctx.beginPath(); ctx.moveTo(1, -7); ctx.quadraticCurveTo(7, -6.4, 11, -3.8); ctx.quadraticCurveTo(5, -1.6, 1, -7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(6, -5, 1.4, .8, .4, 0, TAU); ctx.fill(); ctx.restore();
};

/* ---------- enemigos nuevos: cuervo de Hel (cae en picado), vǫlva espectral (runas que estallan bajo los pies) y gólem de piedra (golpe que hace temblar el suelo) ---------- */
function drawCrow(ctx, e, th, t) {
  const hot = e.st === 'aim' || e.st === 'dive', gl = e.stun > .1 ? [150, 150, 160] : hot ? [255, 84, 60] : enemySprites(th.id).p.gl, dive = e.st === 'dive', sd = e._s = e._s || Math.random() * 9;
  const fl = e.fall ? Math.sin(t * 34 + sd) * .5 : dive ? .95 : Math.sin(t * (e.st === 'aim' ? 17 : 9.5) + sd), tilt = dive ? Math.atan2(e.dvy, Math.abs(e.dvx)) : e.st === 'aim' ? -.3 : .1 * Math.sin(t * 2 + sd) + (e.fall ? .9 : 0);
  ctx.save(); ctx.translate(e.x, e.y + (dive || e.fall ? 0 : -fl * 5)); if (e.dead) ctx.globalAlpha *= clamp(1 - e.t / .4, 0, 1); if (e.spawnT > 0) ctx.globalAlpha *= clamp(1 - e.spawnT / .3, 0, 1); ctx.scale(e.face * 1.2, 1.2); ctx.rotate(tilt);
  if (hot) eGlow(ctx, gl, 6, -2, 60, .45);
  const wing = (a, sc, c0, c1) => { ctx.save(); ctx.translate(-3, -7); ctx.rotate(a); ctx.scale(sc, sc); const g = ctx.createLinearGradient(0, 0, -6, -62); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(10, 2); ctx.quadraticCurveTo(17, -30, 7, -64); ctx.lineTo(1, -52); ctx.lineTo(-4, -60); ctx.lineTo(-8, -46); ctx.lineTo(-14, -52); ctx.lineTo(-16, -36); ctx.lineTo(-22, -40); ctx.lineTo(-21, -22); ctx.lineTo(-26, -22); ctx.lineTo(-13, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(190,200,255,.2)'; ctx.lineWidth = 1; for (const [x0, y0, x1, y1] of [[6, -8, 5, -52], [0, -6, -5, -48], [-6, -4, -13, -40], [-10, -2, -19, -28]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } ctx.restore(); };
  const wa = dive ? -2.05 : -(1.0 + fl * 1.05);
  wing(wa - .22, dive ? .8 : .94, '#0b0a12', '#191726');
  // cola en abanico
  ctx.fillStyle = '#0d0c14'; ctx.beginPath(); ctx.moveTo(-14, -5); ctx.lineTo(-46, -9); ctx.lineTo(-42, -3); ctx.lineTo(-50, 0); ctx.lineTo(-43, 4); ctx.lineTo(-46, 10); ctx.lineTo(-14, 6); ctx.fill();
  // patas con garras (adelantadas en el picado)
  ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; for (const o of [0, 5]) { const k = dive ? 1 : 0; ctx.beginPath(); ctx.moveTo(-2 + o, 8); ctx.lineTo(lerp(-8, 14, k) + o, lerp(18, 20, k)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(lerp(-8, 14, k) + o, lerp(18, 20, k)); ctx.lineTo(lerp(-3, 22, k) + o, lerp(22, 24, k)); ctx.moveTo(lerp(-8, 14, k) + o, lerp(18, 20, k)); ctx.lineTo(lerp(-13, 20, k) + o, lerp(22, 17, k)); ctx.stroke(); }
  // cuerpo y cabeza
  const g = ctx.createLinearGradient(0, -14, 0, 12); g.addColorStop(0, '#2a2838'); g.addColorStop(.5, '#14121c'); g.addColorStop(1, '#07060b'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 24, 12, -.08, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -9); ctx.quadraticCurveTo(22, -20, 31, -10); ctx.quadraticCurveTo(32, -1, 20, 4); ctx.fill();
  ctx.fillStyle = 'rgba(160,170,230,.16)'; ctx.beginPath(); ctx.ellipse(-2, -5, 17, 4, -.1, 0, TAU); ctx.fill();
  // plumas erizadas del cuello y pico de hueso
  ctx.fillStyle = '#14121c'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(8 + i * 3, -8 - i); ctx.lineTo(3 + i * 3, -17 - i * 1.5 - Math.sin(t * 7 + i) * 1.5); ctx.lineTo(14 + i * 3, -9 - i); ctx.fill(); }
  const bk = e.st === 'aim' ? .28 : 0; ctx.fillStyle = '#e2d2a6'; ctx.beginPath(); ctx.moveTo(28, -12); ctx.quadraticCurveTo(42, -11 - bk * 10, 50, -3 - bk * 12); ctx.lineTo(29, -5); ctx.fill(); ctx.fillStyle = '#a58c5c'; ctx.beginPath(); ctx.moveTo(29, -5); ctx.lineTo(46, -1 + bk * 8); ctx.lineTo(28, -1); ctx.fill();
  eGlow(ctx, gl, 25, -10, 11, .9); ctx.fillStyle = `rgb(${gl})`; ctx.beginPath(); ctx.arc(25, -10, 2.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(25.6, -10.6, 1, 0, TAU); ctx.fill();
  wing(wa, dive ? .86 : 1, '#1c1a28', '#34324a');
  ctx.restore();
}
function drawWitch(ctx, e, th, t) {
  const gl = e.stun > .1 ? [150, 150, 160] : [214, 140, 255], k = clamp((e.cast || 0) / .9, 0, 1), ck = Math.sin(k * Math.PI), sd = e._s = e._s || Math.random() * 9, bob = Math.sin(t * 1.7 + sd) * 5;
  ctx.save(); ctx.translate(e.x, e.y + bob); let al = 1; if (e.dead) al *= clamp(1 - e.t / .4, 0, 1); if (e.spawnT > 0) al *= clamp(1 - e.spawnT / .3, 0, 1); if (e.blink > 0) al *= clamp(1 - e.blink / .3, 0, 1); ctx.globalAlpha *= al; ctx.scale(e.face * 1.12, 1.12); if (e.fall) ctx.rotate(-.5);
  eGlow(ctx, gl, 0, -6, 92, .2 + .3 * ck);
  // báculo con astas y brasa mágica
  const sx = 30 + ck * 6, sy = -86 - ck * 14; ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(24, 56); ctx.quadraticCurveTo(22, -10, sx, sy + 10); ctx.stroke();
  ctx.strokeStyle = '#d9cdb0'; ctx.lineWidth = 2.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx, sy + 10); ctx.quadraticCurveTo(sx + s * 13, sy + 4, sx + s * 12, sy - 12); ctx.moveTo(sx + s * 10, sy + 2); ctx.lineTo(sx + s * 19, sy - 3); ctx.stroke(); }
  eGlow(ctx, gl, sx, sy, 20 + ck * 26, .8 + ck * .6); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy, 3 + ck * 2.5, 0, TAU); ctx.fill();
  // brazo lejano alzado al conjurar
  ctx.fillStyle = '#120f1b'; ctx.beginPath(); ctx.moveTo(-8, -44); ctx.lineTo(lerp(-20, -30, ck), lerp(-12, -78, ck)); ctx.lineTo(lerp(-26, -22, ck), lerp(8, -58, ck)); ctx.lineTo(-14, -26); ctx.fill(); if (ck > .05) eGlow(ctx, gl, lerp(-20, -30, ck), lerp(-12, -82, ck), 16, ck);
  // manto: oscuro arriba y se deshace en jirones transparentes
  const g = ctx.createLinearGradient(0, -50, 0, 78); g.addColorStop(0, '#221b33'); g.addColorStop(.55, '#191427'); g.addColorStop(1, 'rgba(25,20,39,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-17, -46); ctx.quadraticCurveTo(-30, 6, -38 + Math.sin(t * 2 + sd) * 4, 54);
  for (let i = 0; i <= 8; i++) ctx.lineTo(-38 + i * 9.5 + Math.sin(t * 2.6 + i * 1.3 + sd) * 4, (i % 2 ? 80 : 56) + Math.sin(t * 3.1 + i + sd) * 5); ctx.quadraticCurveTo(30, 6, 17, -46); ctx.fill();
  // pliegues y cenefa de runas
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.6; for (const x of [-14, -2, 11]) { ctx.beginPath(); ctx.moveTo(x * .5, -34); ctx.quadraticCurveTo(x * 1.2, 10, x * 1.9 + Math.sin(t * 2.6 + x + sd) * 3, 58); ctx.stroke(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${gl},${.5 + .5 * ck})`; ctx.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const y = -24 + i * 15; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(i % 2 ? 5 : -5, y + 5); ctx.lineTo(0, y + 10); if (i % 2) { ctx.moveTo(-4, y + 2); ctx.lineTo(4, y + 8); } ctx.stroke(); } ctx.restore();
  // brazo del báculo
  ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.moveTo(8, -44); ctx.lineTo(sx - 4, lerp(-22, -40, ck)); ctx.lineTo(sx - 8, lerp(0, -18, ck)); ctx.lineTo(4, -22); ctx.fill(); ctx.fillStyle = '#cfc4b4'; ctx.beginPath(); ctx.arc(sx - 5, lerp(-18, -36, ck), 4, 0, TAU); ctx.fill();
  // capucha puntiaguda, hueco del rostro y ojos
  ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.moveTo(-19, -40); ctx.quadraticCurveTo(-27, -78, -12, -96); ctx.quadraticCurveTo(-2, -88, 12, -84); ctx.quadraticCurveTo(24, -70, 19, -46); ctx.lineTo(12, -38); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(-12, -96); ctx.quadraticCurveTo(-2, -88, 12, -84); ctx.quadraticCurveTo(0, -80, -12, -64); ctx.fill();
  ctx.fillStyle = '#040308'; ctx.beginPath(); ctx.ellipse(6, -60, 10, 14, .12, 0, TAU); ctx.fill();
  for (const x of [3, 11]) { eGlow(ctx, gl, x, -62, 7, 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, -62, 1.8, 1.1, 0, 0, TAU); ctx.fill(); }
  // collar de huesos
  ctx.fillStyle = '#d9cdb0'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-9 + i * 5, -39 + Math.sin(i * 1.5) * 2.5 + 3, 1.6, 3.4, i * .3 - .6, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawGolem(ctx, e, th, t) {
  const C = [['#8d8472', '#5a5246', '#2f2a24'], ['#74524a', '#432e29', '#1f1311'], ['#9db0cf', '#5c6d92', '#28324e']][th.id] || ['#8d8472', '#5a5246', '#2f2a24'], cap = ['#6f8a3a', '#ff8a3a', '#f2f6ff'][th.id], sd = e.seed, st = e.state, stun = e.stun > .15, dd = e.dead ? clamp(e.t / .5, 0, 1) : 0;
  const gl = stun ? [70, 236, 214] : st === 'wind' ? [255, 90, 50] : enemySprites(th.id).p.gl, pul = .7 + .3 * Math.sin(t * 4 + sd) + (st === 'wind' ? .6 : 0), ez = k => k * k * (3 - 2 * k);
  if (e._lx === undefined) { e._lx = e.x; e._ph = sd; } const mv = (e.x - e._lx) * e.face; if (Math.abs(mv) < 40) e._ph += mv / 110; if (e._ft !== t) { e._ft = t; e._lx = e.x; } const ph = e._ph * TAU, wk = st === 'walk' && !stun ? 1 : 0;
  let aF = .12 + .2 * Math.sin(ph) * wk, aB = .1 - .2 * Math.sin(ph) * wk, lean = .05 + .03 * Math.sin(t * 1.6 + sd), drop = 0;
  if (st === 'wind') { const k = ez(clamp(e.t / .6, 0, 1)); aF = lerp(aF, -2.75, k); aB = lerp(aB, -2.5, k); lean = lerp(lean, -.2, k) + Math.sin(e.t * 30) * .012 * k; }
  else if (st === 'swing') { const k = 1 - Math.pow(1 - clamp(e.t / .12, 0, 1), 2.4); aF = lerp(-2.75, -.95, k); aB = lerp(-2.5, -.8, k); lean = lerp(-.2, .42, k); drop = 16 * k; }
  else if (st === 'rec') { const k = ez(clamp((e.t - .35) / .7, 0, 1)); aF = lerp(-.95, .12, k); aB = lerp(-.8, .1, k); lean = lerp(.42, .05, k); drop = 16 * (1 - k); }
  if (stun) { lean = -.22; aF = .5; aB = .45; }
  ctx.save(); ctx.translate(e.x, e.y); const rise = clamp(e.spawnT / .6, 0, 1); if (rise > 0) { ctx.beginPath(); ctx.rect(-220, -420, 440, 424); ctx.clip(); ctx.translate(Math.sin(t * 40) * 2 * rise, rise * 230); }
  ctx.scale(e.face, 1); if (dd) { ctx.globalAlpha *= clamp(1.6 - dd * 1.6, 0, 1); ctx.translate(0, dd * 50); }
  const rock = (p, dk) => { let cx = 0, cy = 0; for (const q of p) { cx += q[0]; cy += q[1]; } cx /= p.length; cy /= p.length; ctx.fillStyle = C[1]; ctx.beginPath(); for (const q of p) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy, l = Math.hypot(mx, my) || 1, k = (-mx * .55 - my * .83) / l - (dk || 0); ctx.fillStyle = k > 0 ? `rgba(255,250,235,${.2 * k})` : `rgba(8,6,14,${-.42 * k})`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(cx, cy); ctx.fill(); }
    ctx.strokeStyle = 'rgba(10,8,14,.55)'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.beginPath(); for (const q of p) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.stroke(); };
  const arm = (sx, sy, a, dk) => { ctx.save(); ctx.translate(sx, sy); ctx.rotate(a); rock([[-17, -6], [15, -10], [20, 46], [-13, 52]], dk); rock([[-27, 46], [8, 38], [30, 52], [33, 86], [10, 112], [-22, 104], [-32, 74]], dk);
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${gl},${.55 * pul})`; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-14, 66); ctx.lineTo(-2, 74); ctx.lineTo(-8, 88); ctx.lineTo(8, 96); ctx.stroke(); ctx.restore(); };
  const leg = (x, o) => { const s = Math.sin(ph + o) * wk, lift = Math.max(0, Math.cos(ph + o)) * 10 * wk, fx = x + s * 18; rock([[fx - 21, -66 + drop * .4], [fx + 17, -70 + drop * .4], [fx + 24, -30 - lift], [fx + 28, -lift], [fx - 24, -lift], [fx - 26, -34 - lift]], o ? .25 : 0); };
  leg(-24, Math.PI); ctx.save(); ctx.translate(0, -64 + drop); ctx.rotate(lean);
  arm(-30, -92, aB, .3);
  ctx.restore(); leg(22, 0); ctx.save(); ctx.translate(0, -64 + drop + Math.sin(ph * 2) * 2 * wk); ctx.rotate(lean);
  // torso: un peñasco con grieta luminosa
  rock([[-54, -92], [-36, -122], [4, -130], [44, -116], [62, -84], [56, -36], [26, -2], [-28, 0], [-58, -40]]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; eGlow(ctx, gl, 10, -58, 44, .35 * pul); ctx.strokeStyle = `rgba(${gl},${Math.min(1, .8 * pul)})`; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-8, -98); ctx.lineTo(8, -78); ctx.lineTo(-2, -62); ctx.lineTo(16, -44); ctx.lineTo(8, -24); ctx.moveTo(8, -78); ctx.lineTo(26, -72); ctx.moveTo(-2, -62); ctx.lineTo(-20, -54); ctx.stroke(); ctx.restore();
  // cabeza hundida entre los hombros
  rock([[24, -128], [40, -148], [62, -142], [70, -122], [58, -104], [34, -106]]);
  for (const x of [50, 61]) { eGlow(ctx, gl, x, -126, 9, Math.min(1.2, pul)); ctx.fillStyle = `rgb(${gl})`; ctx.fillRect(x - 3, -128, 6, 3); }
  // musgo, brasas o nieve encima
  ctx.fillStyle = cap; ctx.globalAlpha *= th.id === 1 ? .55 : .9; ctx.beginPath(); ctx.moveTo(-52, -94); ctx.quadraticCurveTo(-40, -130, 2, -133); ctx.quadraticCurveTo(26, -132, 40, -150); ctx.quadraticCurveTo(54, -152, 62, -143); ctx.quadraticCurveTo(46, -140, 40, -124); ctx.quadraticCurveTo(10, -120, -4, -122); ctx.quadraticCurveTo(-30, -116, -40, -98); ctx.fill(); ctx.globalAlpha /= th.id === 1 ? .55 : .9;
  arm(34, -96, aF, 0);
  ctx.restore();
  if (stun && e.stun > .4) { ctx.strokeStyle = 'rgba(70,236,214,.85)'; ctx.lineWidth = 2.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(6, -60 - i * 44, 52, 9, Math.sin(t * 5 + i) * .12, 0, TAU); ctx.stroke(); } }
  ctx.restore();
}

/* piedra rúnica (misión "destruye las piedras"): no se mueve ni ataca; mientras quede alguna en pie siguen llegando enemigos */
function drawTotem(ctx, e, th, t) {
  const C = [['#8d8472', '#5a5246', '#2f2a24'], ['#74524a', '#432e29', '#1f1311'], ['#9db0cf', '#5c6d92', '#28324e']][th.id] || ['#8d8472', '#5a5246', '#2f2a24'], gl = enemySprites(th.id).p.gl, dmg = 1 - clamp(e.hp / (e.max || 1), 0, 1), dd = e.dead ? clamp(e.t / .5, 0, 1) : 0, pul = .65 + .35 * Math.sin(t * 3 + e.seed), sh = e.flash > 0 ? Math.sin(t * 90) * 2.5 : 0;
  ctx.save(); ctx.translate(e.x + sh, e.y); const rise = clamp(e.spawnT / .6, 0, 1); if (rise > 0 || dd) { ctx.beginPath(); ctx.rect(-120, -260, 240, 264); ctx.clip(); ctx.translate(0, rise * 180 + dd * 170); } if (dd) ctx.globalAlpha *= 1 - dd * .6;
  eGlow(ctx, gl, 0, -80, 110, .22 * pul);
  const P = [[-30, 4], [-36, -60], [-26, -128], [-6, -158], [16, -150], [32, -104], [36, -40], [30, 4]];
  const g = ctx.createLinearGradient(-36, 0, 36, 0); g.addColorStop(0, C[0]); g.addColorStop(.45, C[1]); g.addColorStop(1, C[2]); ctx.fillStyle = g; ctx.beginPath(); for (const q of P) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(10,8,14,.6)'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,250,235,.12)'; ctx.beginPath(); ctx.moveTo(-36, -60); ctx.lineTo(-26, -128); ctx.lineTo(-6, -158); ctx.lineTo(-10, -100); ctx.lineTo(-22, -40); ctx.fill();
  ctx.fillStyle = ['#6f8a3a', '#ff8a3a', '#f2f6ff'][th.id]; ctx.globalAlpha *= .8; ctx.beginPath(); ctx.moveTo(-27, -124); ctx.quadraticCurveTo(-8, -166, 17, -152); ctx.quadraticCurveTo(26, -138, 30, -116); ctx.quadraticCurveTo(10, -140, -8, -140); ctx.quadraticCurveTo(-18, -134, -27, -124); ctx.fill(); ctx.globalAlpha /= .8;
  // runas talladas que laten; se apagan a medida que la piedra se agrieta
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${gl},${(1 - dmg * .6) * pul})`; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = `rgb(${gl})`; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(-2, -132); ctx.lineTo(-2, -104); ctx.moveTo(-2, -132); ctx.lineTo(10, -122); ctx.lineTo(-2, -114); ctx.moveTo(-10, -90); ctx.lineTo(8, -70); ctx.moveTo(8, -90); ctx.lineTo(-10, -70); ctx.moveTo(0, -56); ctx.lineTo(0, -26); ctx.moveTo(-10, -46); ctx.lineTo(0, -56); ctx.lineTo(10, -46); ctx.stroke(); ctx.restore();
  // grietas según el daño
  if (dmg > .15) { ctx.strokeStyle = 'rgba(8,6,12,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-22, -120); ctx.lineTo(-8, -96); ctx.lineTo(-16, -78); if (dmg > .45) { ctx.lineTo(-2, -60); ctx.lineTo(-12, -36); ctx.moveTo(26, -90); ctx.lineTo(12, -72); ctx.lineTo(20, -50); } if (dmg > .75) { ctx.lineTo(6, -30); ctx.lineTo(14, -6); ctx.moveTo(-8, -96); ctx.lineTo(14, -110); } ctx.stroke(); }
  ctx.restore();
}

/* ---------- lobezno: cría de la manada del lobo del acto; usa la misma piel pintada que su jefe, en pequeño ---------- */
function drawPup(ctx, e, th, t) {
  const p = e._pp || (e._pp = { crouch: 0, pitch: 0, headA: 0, jaw: 0, tailA: 0, pawLift: 0, air: 0, stretch: 0, down: 0 });
  const w = e.state === 'wind', s = e.state === 'swing', u = s ? clamp(e.t / .34, 0, 1) : 0, st = e.stun > .1;
  const tg = { crouch: w ? .9 : st ? .5 : 0, pitch: s ? lerp(-.3, .25, u) : w ? .08 : 0, headA: w ? .3 : s ? -.25 : st ? .35 : Math.sin(t * 3 + e.seed) * .05, jaw: w ? .3 : s ? 1 : 0, tailA: w ? -.3 : 0, pawLift: 0, air: s ? 1 : 0, stretch: s ? 1 : 0, down: 0 };
  for (const k in tg) p[k] += (tg[k] - p[k]) * .35;
  const rise = clamp(e.spawnT / .6, 0, 1), hop = Math.sin(u * Math.PI) * 44;
  ctx.save(); ctx.globalAlpha *= e.dead ? clamp(1 - e.t / .5, 0, 1) : 1 - rise * .7;
  drawWolf(ctx, { kind: e.wk || 0, S: .36, x: e.x, y: e.y - hop + rise * 40, face: e.face, groundY: e.y, moving: e.state === 'walk' && !st, walk: t * 15 + e.seed * 3, pose: p, eyeFlash: w ? 1 : 0, eyeCol: '#ff5a4a' }, t);
  ctx.restore();
}
/* ---------- berserker: draugr de madera quemada y paño rojo; más grande, rápido y pega dos veces ---------- */
function drawBerserk(ctx, e, th, t) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1.17, 1.17); ctx.translate(-e.x, -e.y);
  if (!(e.spawnT > 0) && !e.dead) eGlow(ctx, [255, 60, 30], e.x, e.y - 8, 70, .28 + .12 * Math.sin(t * 7 + e.seed) + (e.state === 'wind' ? .3 : 0));
  drawDraugr(ctx, e, th, t); ctx.restore();
}
/* ---------- lancero: draugr pálido de abedul con haz de jabalinas a la espalda; guarda distancia y lanza ---------- */
function drawJavShape(ctx, len) { ctx.strokeStyle = '#0d0608'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len * .6, 0); ctx.stroke(); ctx.strokeStyle = '#b89468'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len * .6, 0); ctx.stroke();
  ctx.fillStyle = '#e9eef2'; ctx.strokeStyle = '#0d0608'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(len, 0); ctx.lineTo(len * .55, -6); ctx.lineTo(len * .62, 0); ctx.lineTo(len * .55, 6); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.strokeStyle = '#7fd8f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-len * .8, -4); ctx.lineTo(-len * .95, -9); ctx.moveTo(-len * .8, 4); ctx.lineTo(-len * .95, 9); ctx.stroke(); }
function drawLancer(ctx, e, th, t) {
  if (!(e.spawnT > 0) && !e.air && !(e.lie > .3)) { ctx.save(); if (e.dead) ctx.globalAlpha *= clamp(1 - e.t / .5, 0, 1); ctx.translate(e.x, e.y); ctx.scale(e.face * 1.03, 1.03); for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-24 - i * 5, -112); ctx.rotate(-1.3 - i * .1); drawJavShape(ctx, 50); ctx.restore(); } ctx.restore(); }
  drawDraugr(ctx, e, th, t);
}
function drawJav(ctx, p) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(-110, 0, 30, 0); g.addColorStop(0, 'rgba(140,220,255,0)'); g.addColorStop(1, p.ref ? 'rgba(255,230,150,.5)' : 'rgba(140,220,255,.4)'); ctx.fillStyle = g; ctx.fillRect(-110, -4, 140, 8); ctx.globalCompositeOperation = 'source-over'; drawJavShape(ctx, 46); ctx.restore(); }
