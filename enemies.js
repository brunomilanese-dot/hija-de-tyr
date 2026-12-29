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

/* =====================================================================================================================
   PARAJES Y MISIONES NUEVAS (niveles más largos): vado del bosque (acto I), aldea en llamas (acto II), lago helado (acto III),
   altar de camino, grieta de emboscada, brasa que cae y estandarte / barra del campeón. Todo se dibuja en coordenadas del mundo.
   ===================================================================================================================== */
const SETP = [['#a39a82', '#6b6152', '#30291f'], ['#8a5f50', '#4a2f29', '#1c100e'], ['#b9c9e6', '#657aa6', '#27324f']];   // roca por acto: luz, medio, sombra
// roca irregular: cara iluminada arriba a la derecha, cara en sombra a la izquierda, una grieta y, si se pide, musgo o nieve encima
function sRock(c, x, y, w, h, C, seed, cap) {
  const n = 7, Q = []; for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI, r = .82 + hsh(i, seed) * .3; Q.push([x + Math.cos(a) * w * .5 * r, y + Math.sin(a) * h * r]); }
  const g = c.createLinearGradient(x - w / 2, y - h, x + w / 2, y); g.addColorStop(0, C[2]); g.addColorStop(.55, C[1]); g.addColorStop(1, C[0]);
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w * .5, y + 3); for (const p of Q) c.lineTo(p[0], p[1]); c.lineTo(x + w * .5, y + 3); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(Q[4][0], Q[4][1]); c.lineTo(Q[5][0], Q[5][1]); c.lineTo(Q[6][0], Q[6][1]); c.lineTo(x + w * .12, y - h * .35); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.moveTo(Q[0][0], Q[0][1]); c.lineTo(Q[1][0], Q[1][1]); c.lineTo(Q[2][0], Q[2][1]); c.lineTo(x - w * .16, y - h * .3); c.lineTo(x - w * .3, y + 3); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.32)'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(Q[3][0], Q[3][1]); c.lineTo(x - w * .05 + hsh(seed, 3) * 8, y - h * .5); c.lineTo(x + w * .08, y - h * .2); c.stroke();
  if (cap) { c.fillStyle = cap; c.beginPath(); c.moveTo(Q[2][0], Q[2][1]); c.quadraticCurveTo(Q[3][0], Q[3][1] - 6, Q[5][0], Q[5][1]); c.quadraticCurveTo(Q[4][0], Q[4][1] + h * .24, Q[3][0], Q[3][1] + h * .17); c.quadraticCurveTo(Q[2][0] + 5, Q[2][1] + h * .22, Q[2][0], Q[2][1]); c.fill(); }
}
// llama: lenguas de luz que nacen anchas en la base, suben meciéndose, se afinan y se enfrían de amarillo a rojo; sin contorno, como fuego de verdad
const FLC = ['190,34,14', '255,104,24', '255,190,84', '255,244,200'];
function sFlame(c, x, y, w, h, t, seed) {
  const n = w > 55 ? 11 : 8, sp = .85 + hsh(seed, 1) * .35, a0 = c.globalAlpha; c.save();
  for (let L = 0; L < 3; L++) { c.globalCompositeOperation = L ? 'lighter' : 'source-over'; const kw = [1, .74, .42][L], kh = [1.12, .84, .5][L];
    for (let i = 0; i < n; i++) { const r1 = hsh(seed + i * 3.7, 5), r2 = hsh(seed + i * 1.9, 9), u = (t * sp * (.8 + r2 * .5) + r1 + i / n) % 1, q = 1 - u;
      const px = x + (r1 - .5) * w * .8 * kw * (.35 + .65 * q) + Math.sin(t * 5 + seed * 7 + u * 5 + r2 * 2) * w * .13 * u, py = y - h * kh * u * (.72 + r2 * .36);
      const rx = w * .34 * kw * Math.pow(q, .75) * Math.min(1, .5 + u * 4), ry = rx * (1.35 + 1.5 * u); c.globalAlpha = a0 * Math.min(1, u * 7) * Math.min(1, q * 2.4) * [.85, .5, .42][L];
      c.drawImage(softSprite(FLC[L ? (u < .3 ? L + 1 : L) : 0]), px - rx * 1.5, py - ry * 1.5, rx * 3, ry * 3); } }
  c.restore();
}
const sGlow = (c, col, x, y, rx, ry, a) => { if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.drawImage(softSprite(col), x - rx, y - ry, rx * 2, ry * 2); c.restore(); };

/* ---------- altar de camino: mojón de piedras con un poste tallado y un cuenco de ofrendas; al pasar se enciende ---------- */
function drawShrine(c, s, th, t) {
  const C = SETP[th.id], W3 = [['#6e4424', '#8a5a30', '#3a2412'], ['#4a241c', '#6a3426', '#22100c'], ['#3a4666', '#5a6c96', '#1a2240']][th.id], x = s.x, y = GY + 2, lit = s.lit ? clamp(s.t / .6, 0, 1) : 0, fl = .8 + .2 * Math.sin(t * 9) * Math.sin(t * 5.3), cap = ['rgba(118,140,58,.9)', 'rgba(40,18,16,.7)', 'rgba(240,246,255,.95)'][th.id];
  c.save();
  if (lit) sGlow(c, '255,196,110', x, y - 120, 260, 220, .3 * lit * fl);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, y + 2, 120, 12, 0, 0, TAU); c.fill();
  // poste tallado detrás del mojón, con travesaño, cintas y la runa de Týr
  const pg = c.createLinearGradient(x - 14, 0, x + 14, 0); pg.addColorStop(0, W3[2]); pg.addColorStop(.55, W3[1]); pg.addColorStop(1, W3[0]);
  c.fillStyle = pg; c.beginPath(); c.moveTo(x - 13, y - 40); c.lineTo(x - 11, y - 236); c.lineTo(x - 4, y - 262); c.lineTo(x + 5, y - 262); c.lineTo(x + 12, y - 236); c.lineTo(x + 14, y - 40); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x - 9 + i * 4.5, y - 232 + hsh(i, 2) * 30); c.lineTo(x - 9 + i * 4.5 + hsh(i, 5) * 3, y - 150 + hsh(i, 7) * 90); c.stroke(); }
  c.fillStyle = W3[2]; c.beginPath(); c.moveTo(x - 52, y - 214); c.lineTo(x + 52, y - 220); c.lineTo(x + 58, y - 208); c.lineTo(x - 56, y - 202); c.closePath(); c.fill(); c.fillStyle = W3[1]; c.beginPath(); c.moveTo(x - 52, y - 214); c.lineTo(x + 52, y - 220); c.lineTo(x + 53, y - 216); c.lineTo(x - 53, y - 210); c.closePath(); c.fill();
  for (const [dx, col, L] of [[-44, '#b8322a', 62], [-30, '#e8d8b0', 44], [38, '#c9a24a', 56], [48, '#b8322a', 38]]) { const sw = Math.sin(t * 2.2 + dx) * 7; c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + dx, y - 208); c.quadraticCurveTo(x + dx - 6 + sw * .4, y - 208 + L * .5, x + dx - 10 + sw, y - 208 + L); c.stroke(); }
  // cara tallada
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, y - 240); c.lineTo(x - 2, y - 236); c.moveTo(x + 8, y - 240); c.lineTo(x + 3, y - 236); c.moveTo(x - 5, y - 226); c.quadraticCurveTo(x + .5, y - 222, x + 6, y - 226); c.stroke();
  const rc = lit ? `rgba(255,${214 + 30 * fl | 0},150,${.5 + .5 * lit})` : 'rgba(0,0,0,.5)';
  c.save(); if (lit) { c.shadowColor = '#ffc060'; c.shadowBlur = 12 * lit; } c.strokeStyle = rc; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + .5, y - 196); c.lineTo(x + .5, y - 146); c.moveTo(x - 9, y - 184); c.lineTo(x + .5, y - 196); c.lineTo(x + 10, y - 184); c.stroke(); c.restore();
  // mojón: piedras apiladas, de atrás hacia delante
  sRock(c, x - 62, y, 74, 46, C, 3.1, cap); sRock(c, x + 64, y, 80, 42, C, 5.7, cap); sRock(c, x - 4, y - 2, 104, 62, C, 8.3); sRock(c, x - 34, y - 44, 58, 34, C, 2.2, cap); sRock(c, x + 30, y - 46, 60, 32, C, 6.6); sRock(c, x, y - 76, 62, 26, C, 9.4, cap);
  // escudo y asta apoyados
  c.save(); c.translate(x + 92, y - 34); c.rotate(.2); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(3, 3, 24, 34, 0, 0, TAU); c.fill(); const sg = c.createLinearGradient(-20, -30, 20, 30); sg.addColorStop(0, '#9a6a3a'); sg.addColorStop(1, '#3e2414'); c.fillStyle = sg; c.beginPath(); c.ellipse(0, 0, 22, 33, 0, 0, TAU); c.fill(); c.fillStyle = ['#2c6a5a', '#8c2a24', '#2c4a7a'][th.id]; c.beginPath(); c.moveTo(0, 0); c.ellipse(0, 0, 22, 33, 0, -.5, 1.07); c.fill(); c.beginPath(); c.moveTo(0, 0); c.ellipse(0, 0, 22, 33, 0, Math.PI - .5, Math.PI + 1.07); c.fill(); c.strokeStyle = '#8f8a86'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 21, 32, 0, 0, TAU); c.stroke(); c.fillStyle = '#c8c2b8'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.restore();
  // cuenco de bronce sobre el mojón y su llama
  const by = y - 104; c.fillStyle = '#2a1a10'; c.beginPath(); c.moveTo(x - 9, by + 16); c.lineTo(x + 9, by + 16); c.lineTo(x + 5, by + 6); c.lineTo(x - 5, by + 6); c.fill();
  const bg = c.createLinearGradient(x - 30, 0, x + 30, 0); bg.addColorStop(0, '#4a2c14'); bg.addColorStop(.6, '#b07a34'); bg.addColorStop(1, '#f0c878'); c.fillStyle = bg; c.beginPath(); c.moveTo(x - 30, by - 8); c.quadraticCurveTo(x - 26, by + 12, x, by + 12); c.quadraticCurveTo(x + 26, by + 12, x + 30, by - 8); c.closePath(); c.fill(); c.fillStyle = '#1a0e08'; c.beginPath(); c.ellipse(x, by - 8, 30, 5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,236,180,.6)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, by - 8, 30, 5, 0, Math.PI * .1, Math.PI * .9); c.stroke();
  if (lit) { c.save(); c.globalAlpha = lit; sFlame(c, x - 9, by - 8, 22, 44 * lit, t, 1.3); sFlame(c, x + 8, by - 8, 24, 52 * lit, t, 2.9); sFlame(c, x, by - 7, 30, 70 * lit, t, 4.1); c.restore(); sGlow(c, '255,170,70', x, by - 30, 70, 70, .55 * lit * fl); }
  else { sGlow(c, '255,120,50', x, by - 8, 26, 12, .35 + .2 * Math.sin(t * 3)); if (Math.abs(P.x - x) < 520) { c.globalAlpha = .55 + .3 * Math.sin(t * 4); c.fillStyle = '#ffe9a0'; c.font = "700 13px 'Cinzel',Georgia,serif"; c.textAlign = 'center'; c.fillText('ALTAR DE TÝR', x, y - 284); c.globalAlpha = 1; } }
  c.restore();
}

/* ---------- emboscada: grieta en el suelo (o burbujeo en el vado) que avisa de por dónde van a salir ---------- */
function drawBurrow(c, h, tt, th) {
  const u = h.out ? 1 : clamp(tt / h.warn, 0, 1), fade = h.out ? clamp(1 - h.ot / .9, 0, 1) : 1, gl = ['150,255,214', '255,150,70', '170,205,255'][th.id], x = h.x + (h.out ? 0 : Math.sin(tt * 60 + h.seed) * 1.6 * u), y = GY + 4, s = G.set, wet = s && s.k === 0 && h.x > s.x0 + 250 && h.x < s.x1 - 250;
  c.save(); c.globalAlpha = fade;
  if (wet) { for (let i = 0; i < 3; i++) { const q = (tt * 1.6 + i / 3) % 1; c.strokeStyle = `rgba(255,250,220,${(1 - q) * (.35 + u * .5)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, GY - 13, 16 + q * 60 * (.5 + u), 3 + q * 8, 0, 0, TAU); c.stroke(); } for (let i = 0; i < 6; i++) { const q = (tt * 2.2 + hsh(i, h.seed)) % 1; c.fillStyle = `rgba(255,255,240,${(1 - q) * .7 * u})`; c.beginPath(); c.arc(x + (hsh(i, 3 + h.seed) - .5) * 60, GY - 14 - q * 26 * u, 2 + hsh(i, 9) * 3, 0, TAU); c.fill(); } sGlow(c, gl, x, GY - 12, 90, 22, .25 + u * .45); c.restore(); return; }
  sGlow(c, gl, x, y - 4, 80 + u * 60, 18 + u * 12, .3 + u * .6); sGlow(c, gl, x, y - 90, 46 + u * 20, 130, .12 + u * .3);
  // boca oscura de la grieta con labios levantados y un filo de luz dentro
  const w = 34 + u * 46; c.fillStyle = 'rgba(8,4,6,.85)'; c.beginPath(); c.moveTo(x - w, y); for (let i = 1; i < 8; i++) c.lineTo(x - w + i * w / 4, y - (i % 2 ? 5 + u * 5 : 1) - hsh(i, h.seed) * 3); c.lineTo(x + w, y); for (let i = 7; i > 0; i--) c.lineTo(x - w + i * w / 4, y + (i % 2 ? 2 : 6 + u * 3)); c.closePath(); c.fill();
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${gl},${.35 + u * .65})`; c.lineWidth = 1.5 + u * 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - w * .8, y + 1); for (let i = 1; i < 8; i++) c.lineTo(x - w * .8 + i * w * .2, y + (i % 2 ? -2 : 3)); c.stroke(); c.restore();
  // grietas que se abren hacia fuera y terrones que saltan
  c.strokeStyle = 'rgba(8,4,6,.7)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, l = (26 + hsh(i, h.seed + 1) * 40) * u; c.moveTo(x + d * w * .9, y + (i - 2) * 2); c.lineTo(x + d * (w + l * .5), y + (i - 2) * 4 - 3); c.lineTo(x + d * (w + l), y + (i - 2) * 5 + 2); } c.stroke();
  if (!h.out) for (let i = 0; i < 5; i++) { const q = (tt * 2.4 + hsh(i, h.seed + 4)) % 1, px = x + (hsh(i, h.seed + 2) - .5) * w * 1.8, py = y - Math.sin(q * Math.PI) * (16 + u * 26); c.fillStyle = i % 2 ? th.fg : 'rgba(40,24,18,.9)'; c.beginPath(); c.moveTo(px - 4, py); c.lineTo(px, py - 5); c.lineTo(px + 5, py - 1); c.lineTo(px + 1, py + 4); c.fill(); }
  c.restore();
}

/* ---------- brasa que cae en la aldea: un madero ardiendo; avisa con un cerco de luz en el suelo ---------- */
function drawEmberFall(c, h, tt) {
  const x = h.x, t = G.t;
  if (!h.hit) { const a = clamp(tt / h.warn, 0, 1); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,120,40,${.1 + a * .2})`; c.beginPath(); c.ellipse(x, GY + 4, 60 - a * 8, 12, 0, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,${170 + a * 60 | 0},90,${.45 + a * .55})`; c.lineWidth = 3; c.setLineDash([14, 9]); c.lineDashOffset = -t * 60; c.beginPath(); c.ellipse(x, GY + 4, 60 - a * 8, 12, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 5; i++) { const q = (t * 1.3 + hsh(i, h.seed)) % 1; c.fillStyle = `rgba(255,190,90,${(1 - q) * a})`; c.fillRect(x + (hsh(i, h.seed + 2) - .5) * 70, GY - 600 * (1 - q) * .9 - 20, 2.4, 9); } c.restore(); }
  if (h.fell) { const y = h.hit ? GY : h.fy, a = h.hit ? clamp(1 - h.ht / .55, 0, 1) : 1, rot = h.hit ? .5 : -.5 + (h.fy / GY) * 1; c.save(); c.globalAlpha = a; sGlow(c, '255,130,50', x, y - 30, 120, 110, .6);
    c.translate(x, y - 26); c.rotate(rot); const g = c.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#5a2a18'); g.addColorStop(.5, '#1c0c0a'); g.addColorStop(1, '#0a0404'); c.fillStyle = g; c.beginPath(); c.moveTo(-58, -9); c.lineTo(-40, -12); c.lineTo(52, -10); c.lineTo(62, -2); c.lineTo(54, 10); c.lineTo(-44, 12); c.lineTo(-62, 5); c.closePath(); c.fill();
    c.strokeStyle = '#ff8a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-40, -12); c.lineTo(52, -10); c.stroke(); c.strokeStyle = '#ffd070'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-30, 2); c.lineTo(-8, -3); c.lineTo(10, 3); c.lineTo(34, -1); c.stroke();
    c.rotate(-rot); for (let i = 0; i < 3; i++) sFlame(c, -34 + i * 34, -4 - (i % 2) * 4, 30, h.hit ? 74 : 96, t, h.seed + i); c.restore(); }
}

/* ---------- campeón: estandarte a la espalda (detrás del cuerpo) y barra de vida con su nombre sobre la cabeza ---------- */
function drawEliteBack(c, e, th, t) {
  if (e.dead) return; const k = e.golem ? 1.22 : 1.27, f = e.face, a = clamp(1 - e.spawnT / .6, 0, 1), top = (e.golem ? 300 : 262) * k, bx = e.x - f * 16 * k, by = e.y - 96 * k, tx = bx - f * 16, ty = e.y - top, cl = [['#0e3a34', '#1f7a66', '#d8c070'], ['#3a0a0e', '#b8281c', '#ffc060'], ['#16264e', '#5f86c8', '#e8f2ff']][th.id];
  if (a <= 0) return; c.save(); c.globalAlpha = a;
  sGlow(c, ['90,255,200', '255,110,50', '150,190,255'][th.id], e.x, e.y - 20, 150, 46, .3 + .1 * Math.sin(t * 4));
  c.strokeStyle = '#140a08'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); c.stroke(); c.strokeStyle = '#6a4a2a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); c.stroke();
  // paño de dos puntas que ondea hacia atrás
  const L = 96, Hh = 78, w1 = Math.sin(t * 3.1 + e.seed) * 7, w2 = Math.sin(t * 3.1 + e.seed + 1.4) * 10, d = -f, g = c.createLinearGradient(tx, ty, tx + d * L, ty + Hh); g.addColorStop(0, cl[1]); g.addColorStop(1, cl[0]);
  c.fillStyle = g; c.beginPath(); c.moveTo(tx, ty + 8); c.quadraticCurveTo(tx + d * L * .5, ty + 2 + w1, tx + d * L, ty + 12 + w2); c.lineTo(tx + d * L * .72, ty + 8 + Hh * .5 + w2 * .8); c.lineTo(tx + d * L * .96, ty + Hh + w2); c.quadraticCurveTo(tx + d * L * .5, ty + Hh - 4 + w1, tx, ty + Hh - 6); c.closePath(); c.fill(); c.strokeStyle = 'rgba(8,4,6,.7)'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke();
  c.strokeStyle = cl[2]; c.lineWidth = 2; c.beginPath(); c.moveTo(tx + d * 6, ty + 15); c.quadraticCurveTo(tx + d * L * .5, ty + 9 + w1, tx + d * L * .9, ty + 19 + w2); c.moveTo(tx + d * 6, ty + Hh - 13); c.quadraticCurveTo(tx + d * L * .5, ty + Hh - 11 + w1, tx + d * L * .86, ty + Hh - 7 + w2); c.stroke();
  // cabeza de lobo bordada
  const mx = tx + d * L * .4, my = ty + Hh * .5 + w1 * .6; c.lineWidth = 2.6; c.beginPath(); c.moveTo(mx - 14, my - 12); c.lineTo(mx - 8, my + 2); c.lineTo(mx, my + 14); c.lineTo(mx + 8, my + 2); c.lineTo(mx + 14, my - 12); c.lineTo(mx + 5, my - 5); c.lineTo(mx - 5, my - 5); c.closePath(); c.stroke();
  // remate de asta: cuernos
  c.strokeStyle = '#e6d8ba'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx - 14, ty - 6, tx - 15, ty - 22); c.moveTo(tx, ty); c.quadraticCurveTo(tx + 14, ty - 6, tx + 15, ty - 22); c.stroke(); c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(tx, ty, 4.5, 0, TAU); c.fill();
  c.restore();
}
function drawEliteBar(c, e, k) {
  if (e.dead || e.spawnT > 0) return; e.dhp = e.dhp === undefined ? e.hp : e.dhp + (e.hp - e.dhp) * .08; const w = 168, x = e.x - w / 2, y = e.y - (e.golem ? 300 : 262) * k - 40, v = clamp(e.hp / e.max, 0, 1), dv = clamp(e.dhp / e.max, 0, 1);
  c.save(); c.font = "700 13px 'Cinzel',Georgia,serif"; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,6,14,.9)'; c.strokeText(e.name, e.x, y - 7); c.fillStyle = '#ffe2a8'; c.fillText(e.name, e.x, y - 7);
  c.fillStyle = 'rgba(8,4,10,.8)'; c.beginPath(); c.moveTo(x - 8, y + 4); c.lineTo(x - 2, y - 2); c.lineTo(x + w + 2, y - 2); c.lineTo(x + w + 8, y + 4); c.lineTo(x + w + 2, y + 10); c.lineTo(x - 2, y + 10); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,216,144,.7)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#ffe9c0'; c.fillRect(x, y + 1, w * dv, 6); const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#8a1418'); g.addColorStop(1, '#ff5a3a'); c.fillStyle = g; c.fillRect(x, y + 1, w * v, 6); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x, y + 1, w * v, 1.6);
  if (e.esp === 1) { c.globalAlpha = .6 + .4 * Math.sin(G.t * 30); c.fillStyle = '#ff5a4a'; c.font = "900 22px 'Cinzel',Georgia,serif"; c.fillText('!', e.x, y - 26); }
  c.restore();
}

/* ---------- ACTO I · vado del bosque: un arroyo ancho y poco hondo que hay que cruzar a pie; el agua tapa los tobillos ---------- */
// (x) -> orilla inclinada: el borde del agua se abre hacia la cámara
const fordL = (s, y) => s.x0 + 250 - (y - GY + 20) * .62, fordR = (s, y) => s.x1 - 250 + (y - GY + 20) * .62;
function drawFord(c, s, back, th, t, cam) {
  const a = s.x0 + 250, b = s.x1 - 250, yS = GY - 20, v0 = Math.max(a - 120, cam - 120), v1 = Math.min(b + 120, cam + W + 120), C = SETP[0], MOSS = 'rgba(112,134,52,.92)';
  const body = () => { c.beginPath(); c.moveTo(fordL(s, yS), yS + 2); for (let x = a + 40; x < b; x += 40) c.lineTo(x, yS + Math.sin(x * .013) * 2.5); c.lineTo(fordR(s, yS), yS + 2); c.lineTo(fordR(s, H + 80), H + 80); c.lineTo(fordL(s, H + 80), H + 80); c.closePath(); };
  if (back) {
    // lecho y agua: arriba refleja el cielo dorado, hacia la cámara se vuelve verde oscuro
    const g = c.createLinearGradient(0, yS, 0, GY + 120); g.addColorStop(0, '#fff3c0'); g.addColorStop(.08, '#f0c468'); g.addColorStop(.3, '#a8904e'); g.addColorStop(.62, '#4c6450'); g.addColorStop(1, '#1f3832'); c.fillStyle = g; body(); c.fill();
    c.save(); body(); c.clip();
    // reflejo de los troncos: bandas oscuras que tiemblan
    for (let k = Math.floor(v0 / 230); k * 230 < v1; k++) { const x = k * 230 + hsh(k, 1) * 120, w = 34 + hsh(k, 2) * 46; c.fillStyle = `rgba(70,34,10,${.13 + hsh(k, 3) * .1})`; c.beginPath(); for (let y = yS; y <= GY + 96; y += 12) c.lineTo(x - w / 2 + Math.sin(y * .22 + t * 1.8 + k) * 3.5 - (y - yS) * .1, y); for (let y = GY + 96; y >= yS; y -= 12) c.lineTo(x + w / 2 + Math.sin(y * .22 + t * 1.8 + k + 1) * 3.5 + (y - yS) * .1, y); c.fill(); }
    // guijarros del fondo que se ven bajo el agua
    for (let k = Math.floor(v0 / 54); k * 54 < v1; k++) { const x = k * 54 + hsh(k, 11) * 40, y = GY + 14 + hsh(k, 12) * 84, r = 7 + hsh(k, 13) * 12; c.fillStyle = hsh(k, 14) < .5 ? 'rgba(20,34,30,.3)' : 'rgba(214,190,130,.14)'; c.beginPath(); c.ellipse(x, y, r, r * .36, 0, 0, TAU); c.fill(); }
    // destellos del sol y ondas de corriente
    for (let k = Math.floor(v0 / 46); k * 46 < v1; k++) { const x = k * 46 + hsh(k, 4) * 40 + Math.sin(t * .6 + k) * 6, y = yS + 5 + hsh(k, 5) * hsh(k, 5) * 96, al = .2 + .5 * Math.sin(t * 2.2 + k * 1.7); if (al <= 0) continue; c.fillStyle = `rgba(255,248,214,${al * (1 - (y - yS) / 150)})`; c.fillRect(x, y, 12 + hsh(k, 6) * 34, 1.8); }
    c.strokeStyle = 'rgba(255,250,224,.2)'; c.lineWidth = 1.4; for (let r = 0; r < 4; r++) { const y = yS + 16 + r * 24; c.beginPath(); for (let x = Math.floor(v0 / 24) * 24; x <= v1; x += 24) { const yy = y + Math.sin(x * .021 + t * 1.5 + r * 2) * (2 + r); x <= v0 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke(); }
    c.restore();
    // orilla del fondo: labio de tierra en sombra y su reflejo claro
    c.strokeStyle = 'rgba(74,40,12,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(fordL(s, yS) - 6, yS + 1); for (let x = a + 40; x < b; x += 40) c.lineTo(x, yS - 1 + Math.sin(x * .013) * 2.5); c.lineTo(fordR(s, yS) + 6, yS + 1); c.stroke();
    c.strokeStyle = 'rgba(255,246,206,.75)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(fordL(s, yS), yS + 4.5); for (let x = a + 40; x < b; x += 40) c.lineTo(x, yS + 3 + Math.sin(x * .013) * 2.5); c.lineTo(fordR(s, yS), yS + 4.5); c.stroke();
    // juncos de la orilla del fondo
    for (let k = Math.floor(v0 / 150); k * 150 < v1; k++) { const x0 = k * 150 + hsh(k, 21) * 90; if (x0 < a + 30 || x0 > b - 30 || hsh(k, 20) < .25) continue; for (let i = 0; i < 6; i++) { const x = x0 + (i - 2.5) * 7 + hsh(i, k) * 5, hh = 44 + hsh(i, k + 3) * 46, sw = Math.sin(t * 1.3 + k + i * .6) * 5 + (hsh(i, k + 5) - .5) * 14; c.strokeStyle = i % 2 ? '#8a6a1e' : '#c99a34'; c.lineWidth = 2.6 - (i % 3) * .5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, yS + 3); c.quadraticCurveTo(x + sw * .3, yS - hh * .6, x + sw, yS - hh); c.stroke(); if (i % 3 === 0) { c.strokeStyle = '#4a2810'; c.lineWidth = 6; c.beginPath(); c.moveTo(x + sw * .8, yS - hh * .86); c.lineTo(x + sw, yS - hh); c.stroke(); } } }
    // tronco caído y musgoso que cruza el fondo del vado, con su raíz en la orilla izquierda
    { const x0 = a + 70, x1 = a + 760, y0 = yS - 44, y1 = yS - 6; if (x1 > cam - 100 && x0 < cam + W + 100) { const lg = c.createLinearGradient(0, y0 - 34, 0, y1 + 30); lg.addColorStop(0, '#c98a42'); lg.addColorStop(.3, '#7a4a24'); lg.addColorStop(1, '#24120a');
        c.fillStyle = 'rgba(40,20,8,.3)'; c.beginPath(); c.moveTo(x0 + 80, yS + 6); c.lineTo(x1, y1 + 30); c.lineTo(x1 - 20, y1 + 62); c.lineTo(x0 + 120, yS + 40); c.fill();
        c.fillStyle = lg; c.beginPath(); c.moveTo(x0, y0 - 34); c.bezierCurveTo(x0 + 220, y0 - 30, x1 - 220, y1 - 30, x1, y1 - 20); c.quadraticCurveTo(x1 + 12, y1, x1, y1 + 22); c.bezierCurveTo(x1 - 220, y1 + 26, x0 + 220, y0 + 34, x0, y0 + 30); c.closePath(); c.fill();
        c.save(); c.clip(); c.strokeStyle = 'rgba(20,8,4,.45)'; c.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const u = i / 9; c.beginPath(); c.moveTo(x0 + 10, y0 - 26 + u * 54); c.bezierCurveTo(x0 + 220, y0 - 22 + u * 52 + hsh(i, 31) * 6, x1 - 220, y1 - 24 + u * 46, x1, y1 - 16 + u * 36); c.stroke(); } c.fillStyle = 'rgba(255,236,170,.16)'; c.fillRect(x0, y0 - 40, x1 - x0, 16); c.restore();
        // musgo por encima, setas de repisa y ramas rotas
        c.fillStyle = MOSS; for (let i = 0; i < 6; i++) { const u = .06 + i * .16 + hsh(i, 33) * .04, mx = lerp(x0, x1, u), my = lerp(y0 - 34, y1 - 21, u) + 1, mw = 40 + hsh(i, 34) * 50; c.beginPath(); c.moveTo(mx - mw / 2, my + 2); c.quadraticCurveTo(mx - mw * .2, my - 9, mx + mw * .1, my - 5); c.quadraticCurveTo(mx + mw * .4, my - 8, mx + mw / 2, my + 3); c.quadraticCurveTo(mx + mw * .2, my + 12 + hsh(i, 35) * 8, mx - mw * .1, my + 7); c.quadraticCurveTo(mx - mw * .3, my + 13, mx - mw / 2, my + 2); c.fill(); }
        c.fillStyle = 'rgba(190,214,110,.5)'; for (let i = 0; i < 6; i++) { const u = .08 + i * .16, mx = lerp(x0, x1, u), my = lerp(y0 - 34, y1 - 21, u); c.beginPath(); c.ellipse(mx + 6, my - 2, 12, 2.6, 0, 0, TAU); c.fill(); }
        for (const [u, d, L] of [[.3, -1, 58], [.55, 1, 44], [.78, -1, 36]]) { const bx = lerp(x0, x1, u), by = lerp(y0 - 30, y1 - 18, u); c.strokeStyle = '#3a200e'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + d * L * .5, by - L); c.stroke(); c.strokeStyle = '#a8703a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(bx + 3, by - 4); c.lineTo(bx + d * L * .5 + 3, by - L); c.stroke(); }
        for (const u of [.2, .24, .47, .7]) { const mx = lerp(x0, x1, u), my = lerp(y0 + 4, y1 + 4, u); c.fillStyle = '#f0d9a0'; c.beginPath(); c.ellipse(mx, my, 11, 5, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#b8823a'; c.beginPath(); c.ellipse(mx, my, 11, 2, 0, 0, Math.PI); c.fill(); }
        // corte del tronco con sus anillos
        { const rg = c.createLinearGradient(x0 - 16, y0 - 30, x0 + 14, y0 + 30); rg.addColorStop(0, '#e0a860'); rg.addColorStop(1, '#7a4a22'); c.fillStyle = rg; c.beginPath(); c.ellipse(x0, y0 - 2, 17, 33, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(70,36,12,.55)'; c.lineWidth = 1.3; for (const q of [.75, .5, .26]) { c.beginPath(); c.ellipse(x0 + 1, y0 - 2, 17 * q, 33 * q, 0, 0, TAU); c.stroke(); } c.strokeStyle = '#3a200e'; c.lineWidth = 3; c.beginPath(); c.ellipse(x0, y0 - 2, 17, 33, 0, 0, TAU); c.stroke(); }
        c.strokeStyle = 'rgba(255,250,224,.5)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x1 - 60, y1 + 24, 90 + Math.sin(t * 2) * 6, 5, 0, 0, TAU); c.stroke(); } }
    // piedras del fondo, con musgo y un cerco de agua
    for (let k = Math.floor(v0 / 290); k * 290 < v1; k++) { const x = k * 290 + 60 + hsh(k, 41) * 150; if (x < a + 60 || x > b - 60) continue; const w = 56 + hsh(k, 42) * 60, y = yS + 14 + hsh(k, 43) * 16; c.fillStyle = 'rgba(30,40,30,.3)'; c.beginPath(); c.ellipse(x, y + 12, w * .6, 9, 0, 0, TAU); c.fill(); sRock(c, x, y, w, 22 + hsh(k, 44) * 26, C, k + .5, MOSS); const q = (t * .5 + hsh(k, 45)) % 1; c.strokeStyle = `rgba(255,250,224,${.5 * (1 - q)})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y + 3, w * (.56 + q * .3), 4 + q * 4, 0, 0, TAU); c.stroke(); }
    // orillas laterales: franja de tierra mojada, arena y espuma
    for (const [fn, d] of [[fordL, -1], [fordR, 1]]) { c.lineCap = 'round'; for (const [lw, col, off] of [[34, '#4a2a12', -12], [16, '#8a5a2a', -2], [5, '#d9b06a', 5]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let y = yS - 2; y <= H + 80; y += 22) c.lineTo(fn(s, y) - d * off + hsh(y, 51) * 8, y); c.stroke(); } c.strokeStyle = `rgba(255,252,236,${.45 + .2 * Math.sin(t * 2)})`; c.lineWidth = 2; c.beginPath(); for (let y = yS + 2; y <= H + 80; y += 22) c.lineTo(fn(s, y) - d * (11 + Math.sin(t * 1.6 + y * .1) * 3) + hsh(y, 51) * 8, y); c.stroke(); for (let i = 0; i < 4; i++) { const y = yS + 10 + i * 26; sRock(c, fn(s, y) + d * (20 + hsh(i, 52) * 16), y + 8, 30 + hsh(i, 53) * 22, 14 + hsh(i, 54) * 10, C, i + d, i % 2 ? MOSS : null); } }
  } else {
    // agua por delante: tapa los tobillos de todos, con brillo en la superficie
    const top = GY - 13, g = c.createLinearGradient(0, top, 0, GY + 40); g.addColorStop(0, 'rgba(232,190,110,.3)'); g.addColorStop(.35, 'rgba(120,128,84,.56)'); g.addColorStop(1, 'rgba(46,78,66,.86)');
    c.fillStyle = g; c.beginPath(); c.moveTo(fordL(s, top), top); for (let x = Math.max(a, v0); x <= Math.min(b, v1); x += 24) c.lineTo(x, top + Math.sin(x * .05 + t * 2.2) * 1.4); c.lineTo(fordR(s, top), top); c.lineTo(fordR(s, GY + 40), GY + 40); c.lineTo(fordL(s, GY + 40), GY + 40); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,248,214,.6)'; c.lineWidth = 1.6; c.beginPath(); for (let x = Math.max(fordL(s, top), v0); x <= Math.min(fordR(s, top), v1); x += 24) { const y = top + Math.sin(x * .05 + t * 2.2) * 1.4; c.lineTo(x, y); } c.stroke();
    c.save(); c.beginPath(); c.moveTo(fordL(s, top), top); c.lineTo(fordR(s, top), top); c.lineTo(fordR(s, GY + 40), GY + 40); c.lineTo(fordL(s, GY + 40), GY + 40); c.clip();
    for (let k = Math.floor(v0 / 70); k * 70 < v1; k++) { const x = k * 70 + hsh(k, 61) * 60 + t * 14 % 70, y = top + 8 + hsh(k, 62) * 40, al = .16 + .3 * Math.sin(t * 1.8 + k * 2.3); if (al > 0) { c.fillStyle = `rgba(255,250,224,${al})`; c.fillRect(x, y, 16 + hsh(k, 63) * 30, 1.6); } }
    // ondas alrededor de quien está de pie en el agua
    const ring = (x, sd, big) => { if (x < fordL(s, top) + 20 || x > fordR(s, top) - 20) return; for (let i = 0; i < 2; i++) { const q = (t * .9 + sd + i * .5) % 1; c.strokeStyle = `rgba(255,252,232,${(1 - q) * .6})`; c.lineWidth = 1.8; c.beginPath(); c.ellipse(x, top + 3, (20 + q * 36) * big, (3 + q * 5) * big, 0, 0, TAU); c.stroke(); } };
    if (P.y > GY - 6) ring(P.x, 0, 1); for (const e of enemies) if (e.type === 'draugr' && !e.dead && e.spawnT <= 0 && e.y > GY - 6) ring(e.x, e.seed, e.golem ? 1.6 : 1);
    c.restore();
    // primer plano: piedras oscuras y juncos a contraluz en la orilla de acá
    for (let k = Math.floor(v0 / 470); k * 470 < v1; k++) { const x = k * 470 + 90 + hsh(k, 71) * 240; if (x < a - 40 || x > b + 40) continue; const w = 130 + hsh(k, 72) * 90, y = H + 6; sRock(c, x, y, w, 62 + hsh(k, 73) * 30, ['#7a4a22', '#3a1e0e', '#160a05'], k + .2, 'rgba(70,84,30,.9)');
      c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const rx = x + w * .5 + 10 + i * 9, hh = 80 + hsh(i, k + 74) * 70, sw = Math.sin(t * 1.2 + k + i * .5) * 8 + (hsh(i, k + 75) - .3) * 26; c.strokeStyle = i % 3 ? '#1c0d07' : '#3a2410'; c.lineWidth = 4 - (i % 3); c.beginPath(); c.moveTo(rx, H + 10); c.quadraticCurveTo(rx + sw * .3, H - hh * .6, rx + sw, H - hh); c.stroke(); if (i % 3 === 1) { c.strokeStyle = '#2a1408'; c.lineWidth = 8; c.beginPath(); c.moveTo(rx + sw * .8, H - hh * .84); c.lineTo(rx + sw, H - hh); c.stroke(); } } }
  }
}

/* ---------- ACTO II · aldea en llamas: una calle entre casas que arden; caen maderos encendidos ---------- */
const VILW = ['#1a0b0b', '#3a1814', '#5a2a1c'];
function sHouse(c, x, w, hW, hR, st, seed, t, hc) {
  const yb = GY - 6, yw = yb - hW, ya = yw - hR, fl = .75 + .25 * Math.sin(t * 8 + seed * 5) * Math.sin(t * 5.1 + seed), ov = 24;
  // humo detrás de la casa
  for (let j = 0; j < 3; j++) { const u = (t * .1 + j / 3 + hsh(seed, 1)) % 1, sz = 90 + u * 230; c.globalAlpha = (1 - u) * .42 * Math.min(1, u * 6); c.drawImage(softSprite('46,22,26'), x - 40 * u * 3 - sz / 2 + Math.sin(u * 5 + j) * 20 + (st === 1 ? w * .2 : 0), ya + 20 - u * 420 - sz / 2, sz, sz); } c.globalAlpha = 1;
  sGlow(c, '255,110,40', x, ya + 40, w * .9, 240, .34 * fl);
  // llamas que asoman por detrás del tejado
  if (st !== 1) for (let i = 0; i < 2; i++) sFlame(c, x - w * .2 + i * w * .36 + hsh(i, seed) * 20, yw - hR * (.5 + .22 * i), 90 + hsh(i, seed) * 50, 170 + hsh(i, seed + 2) * 90, t, seed + i);
  // el cuerpo de la casa no cambia: se pinta una vez en un lienzo aparte y luego solo se copia (lo que se mueve va antes y después)
  const cw = w + 190, ch = hW + hR + 124; let sp = hc && hc[seed]; if (!sp) { sp = mk(Math.ceil(cw * 1.5), Math.ceil(ch * 1.5)); const b = sp.getContext('2d'); b.scale(1.5, 1.5); b.translate(cw / 2 - x, 70 - ya); sHouseBody(b, x, w, hW, hR, st, seed); if (hc) hc[seed] = sp; }
  c.drawImage(sp, x - cw / 2, ya - 70, cw, ch);
  sFlame(c, x - w * .08, yb + 2, 44, 84, t, seed + 40); sGlow(c, '255,150,60', x - w * .08, yb + 6, 190, 34, .5 * fl);
  if (st === 1) { sFlame(c, x + w * .16, yw - hR * .16, 86, 190, t, seed + 9); sFlame(c, x + w * .36, yw + 2, 64, 120, t, seed + 10); }
  // llamas por delante del tejado
  if (st === 2) { sFlame(c, x - w * .26, yw - hR * .22, 70, 150, t, seed + 20); sFlame(c, x + w * .1, yw - hR * .6, 60, 130, t, seed + 21); }
  if (st === 0) sFlame(c, x + w * .3, yw - hR * .12, 62, 130, t, seed + 31);
}
function sHouseBody(c, x, w, hW, hR, st, seed) {
  const yb = GY - 6, yw = yb - hW, ya = yw - hR, ov = 24;
  // muro de tablones
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, VILW[0]); g.addColorStop(.6, VILW[1]); g.addColorStop(1, '#4a2018'); c.fillStyle = g; c.fillRect(x - w / 2, yw, w, hW + 4);
  c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 2; for (let yy = yw + 15; yy < yb; yy += 15) { c.beginPath(); c.moveTo(x - w / 2, yy); c.lineTo(x + w / 2, yy + hsh(yy, seed) * 2 - 1); c.stroke(); } c.strokeStyle = 'rgba(255,150,80,.13)'; c.lineWidth = 1.2; for (let yy = yw + 17; yy < yb; yy += 15) { c.beginPath(); c.moveTo(x - w / 2, yy); c.lineTo(x + w / 2, yy); c.stroke(); }
  { const lg = c.createLinearGradient(0, yw, 0, yb); lg.addColorStop(0, 'rgba(0,0,0,.4)'); lg.addColorStop(.35, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(255,110,40,.26)'); c.fillStyle = lg; c.fillRect(x - w / 2, yw, w, hW + 4); }
  // zócalo de piedra
  for (let xx = x - w / 2 + 12; xx < x + w / 2; xx += 30) sRock(c, xx + 6, yb + 4, 34, 15 + hsh(xx, seed + 3) * 7, SETP[1], xx);
  // puerta y ventanas: dentro arde
  const fire = (px, py, pw, ph, arch) => { const fg = c.createLinearGradient(0, py - ph, 0, py); fg.addColorStop(0, '#e8521c'); fg.addColorStop(.5, '#ffa838'); fg.addColorStop(1, '#fff0b0'); c.fillStyle = fg; c.beginPath(); c.moveTo(px - pw / 2, py); c.lineTo(px - pw / 2, py - ph + (arch ? pw * .4 : 0)); if (arch) c.quadraticCurveTo(px, py - ph - pw * .2, px + pw / 2, py - ph + pw * .4); else c.lineTo(px + pw / 2, py - ph); c.lineTo(px + pw / 2, py); c.closePath(); c.fill();
    if (!arch) { c.strokeStyle = '#0e0606'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - ph); c.moveTo(px - pw / 2, py - ph * .5); c.lineTo(px + pw / 2, py - ph * .5); c.stroke(); }
    c.beginPath(); c.moveTo(px - pw / 2, py); c.lineTo(px - pw / 2, py - ph + (arch ? pw * .4 : 0)); if (arch) c.quadraticCurveTo(px, py - ph - pw * .2, px + pw / 2, py - ph + pw * .4); else c.lineTo(px + pw / 2, py - ph); c.lineTo(px + pw / 2, py); if (!arch) c.closePath(); c.strokeStyle = '#0e0606'; c.lineWidth = arch ? 8 : 6; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = 'rgba(255,170,90,.55)'; c.lineWidth = 1.4; c.stroke(); };
  fire(x - w * .08, yb, 54, 104, 1); fire(x + w * .3, yb - 56, 28, 34, 0); if (w > 250) fire(x - w * .36, yb - 56, 28, 34, 0);
  // postes de esquina con canto iluminado
  for (const px of [x - w / 2, x + w / 2]) { c.fillStyle = VILW[0]; c.fillRect(px - 9, yw - 6, 18, hW + 10); c.fillStyle = 'rgba(255,140,70,.35)'; c.fillRect(px + 5, yw - 6, 3, hW + 10); }
  // tejado de paja: entero, o medio hundido con las costillas al aire
  const roof = () => { c.beginPath(); c.moveTo(x - w / 2 - ov, yw + 8); c.lineTo(x - 6, ya); if (st === 1) { c.lineTo(x + w * .08, ya + hR * .18); c.lineTo(x + w * .02, yw - hR * .3); c.lineTo(x + w * .16, yw - hR * .12); c.lineTo(x + w * .1, yw + 8); } else { c.lineTo(x + 6, ya); c.lineTo(x + w / 2 + ov, yw + 8); } c.closePath(); };
  const rg = c.createLinearGradient(x - w / 2, ya, x + w / 2, yw); rg.addColorStop(0, '#120808'); rg.addColorStop(.5, '#2c1410'); rg.addColorStop(1, '#5a2616'); c.fillStyle = rg; roof(); c.fill();
  c.save(); roof(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const yy = ya + (i + 1) * hR / 9; c.beginPath(); c.moveTo(x - w, yy); for (let xx = x - w; xx < x + w; xx += 14) c.lineTo(xx + 7, yy + (((xx / 14) | 0) % 2 ? 5 : 0)); c.stroke(); } c.strokeStyle = 'rgba(255,140,60,.28)'; c.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const u = hsh(i, seed + 7), xx = x + (u - .2) * w * .6; c.beginPath(); c.moveTo(xx, ya + hsh(i, seed + 8) * hR); c.lineTo(xx + 5, ya + hsh(i, seed + 8) * hR + 16); c.stroke(); } c.restore();
  if (st === 1) { c.strokeStyle = '#0e0606'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const u = .2 + i * .22; c.beginPath(); c.moveTo(x + 6 + u * (w / 2 + ov - 6), ya + u * (hR + 8) - (i % 2) * 20 + 30); c.lineTo(x + 6 + u * (w / 2 + ov - 6) + 4, yw + 8); c.stroke(); } c.beginPath(); c.moveTo(x + 4, ya + 4); c.lineTo(x + w / 2 + ov * .6, yw - 12); c.stroke(); c.strokeStyle = 'rgba(255,150,70,.6)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 6, ya + 2); c.lineTo(x + w / 2 + ov * .6, yw - 14); c.stroke(); }
  // canto del alero iluminado por el fuego y vigas cruzadas con cabeza tallada en el caballete
  c.strokeStyle = 'rgba(255,150,70,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2 - ov, yw + 8); c.lineTo(x - 6, ya); c.stroke();
  for (const d of [-1, 1]) { if (st === 1 && d === -1) continue; c.strokeStyle = '#0e0606'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + d * 60, ya + hR * .42); c.lineTo(x - d * 22, ya - 34); c.quadraticCurveTo(x - d * 30, ya - 52, x - d * 46, ya - 46); c.stroke(); c.strokeStyle = 'rgba(255,150,70,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - d * 20, ya - 30); c.quadraticCurveTo(x - d * 30, ya - 50, x - d * 44, ya - 46); c.stroke(); }
}
function drawVillage(c, s, back, th, t, cam) {
  const a = s.x0 + 200, b = s.x1 - 200, v0 = cam - 260, v1 = cam + W + 260, yT = GY - 10;
  if (back) {
    // casas lejanas en la bruma, detrás de todo (se mueven más despacio)
    for (let k = 0; k < 40; k++) { const x = a - 100 + k * 310 + hsh(k, 76) * 90 + (cam - s.x0) * .16; if (x > b - 160) break; if (x < a + 160 || x < v0 - 60 || x > v1 + 60) continue; const w = 150 + hsh(k, 77) * 50, hh = 80 + hsh(k, 78) * 26, rr = 110 + hsh(k, 79) * 40, yb = yT - 2; c.fillStyle = '#4e1c22'; c.beginPath(); c.moveTo(x - w / 2, yb); c.lineTo(x - w / 2, yb - hh); c.lineTo(x - w / 2 - 14, yb - hh + 6); c.lineTo(x, yb - hh - rr); c.lineTo(x + w / 2 + 14, yb - hh + 6); c.lineTo(x + w / 2, yb - hh); c.lineTo(x + w / 2, yb); c.fill(); c.fillStyle = 'rgba(255,170,90,.2)'; c.beginPath(); c.moveTo(x, yb - hh - rr); c.lineTo(x + w / 2 + 14, yb - hh + 6); c.lineTo(x + w / 2 + 6, yb - hh + 6); c.lineTo(x, yb - hh - rr + 12); c.fill(); c.fillStyle = 'rgba(255,180,90,.8)'; c.fillRect(x - 7, yb - hh * .72, 14, 17); c.fillStyle = '#4e1c22'; c.fillRect(x - 1, yb - hh * .72, 2, 17); if (k % 2) { c.globalAlpha = .8; sFlame(c, x + w * .12, yb - hh - rr * .4, 60, 130, t, k + 50.5); c.globalAlpha = 1; } }
    { const hz = c.createLinearGradient(0, yT - 300, 0, yT); hz.addColorStop(0, 'rgba(255,122,74,0)'); hz.addColorStop(1, 'rgba(255,122,74,.3)'); c.fillStyle = hz; c.fillRect(v0, yT - 300, v1 - v0, 300); }
    // cerca de estacas al fondo, entre las casas
    for (let x = Math.max(a, Math.floor(v0 / 44) * 44); x < Math.min(b, v1); x += 44) { const k = Math.round(x / 44); if (hsh(k, 81) < .22) continue; const hh = 70 + hsh(k, 82) * 34, lean = (hsh(k, 83) - .5) * 10; c.fillStyle = k % 2 ? '#1c0c0c' : '#2a1210'; c.beginPath(); c.moveTo(x - 9, yT + 6); c.lineTo(x - 8 + lean, yT - hh); c.lineTo(x + lean, yT - hh - 16); c.lineTo(x + 8 + lean, yT - hh); c.lineTo(x + 9, yT + 6); c.fill(); c.fillStyle = 'rgba(255,130,60,.22)'; c.beginPath(); c.moveTo(x + 5, yT + 6); c.lineTo(x + 4 + lean, yT - hh); c.lineTo(x + 8 + lean, yT - hh); c.lineTo(x + 9, yT + 6); c.fill(); }
    // casas
    for (let k = 0; ; k++) { const x = a + 190 + k * 392; if (x > b - 150) break; if (x < v0 - 60 || x > v1 + 60) continue; const w = 230 + hsh(k, 84) * 70; sHouse(c, x, w, 128 + hsh(k, 85) * 30, 150 + hsh(k, 86) * 50, k % 3, k * 3.7 + 1, t, s.hc || (s.hc = {})); }
    // calle de tierra batida y ceniza, con losas y brasas
    const g = c.createLinearGradient(0, yT, 0, H); g.addColorStop(0, '#8a3a22'); g.addColorStop(.14, '#58261c'); g.addColorStop(.55, '#2c1212'); g.addColorStop(1, '#100606'); c.fillStyle = g; c.beginPath(); c.moveTo(a - 150, H + 80); for (let y = H + 80; y >= yT; y -= 20) c.lineTo(a - 60 + hsh(y, 87) * 70 - (y - yT) * .5, y); for (let x = a + 30; x < b; x += 60) c.lineTo(x, yT + hsh(x, 88) * 3); for (let y = yT; y <= H + 80; y += 20) c.lineTo(b + 60 - hsh(y, 89) * 70 + (y - yT) * .5, y); c.closePath(); c.fill();
    for (let r = 0; r < 4; r++) { const y = yT + 12 + r * r * 9 + r * 12, sp = 74 + r * 26; for (let k = Math.floor(Math.max(a, v0) / sp); k * sp < Math.min(b, v1); k++) { const x = k * sp + hsh(k, 90 + r) * sp * .6, rw = (26 + hsh(k, 94 + r) * 22) * (1 + r * .3); if (hsh(k, 98 + r) < .3) continue; c.fillStyle = hsh(k, 99) < .5 ? 'rgba(120,62,40,.34)' : 'rgba(10,4,4,.34)'; c.beginPath(); c.ellipse(x, y, rw, rw * .2, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,150,80,.16)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, rw, rw * .2, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
    c.strokeStyle = 'rgba(255,170,90,.3)'; c.lineWidth = 2; c.beginPath(); for (let x = Math.max(a, v0); x < Math.min(b, v1); x += 60) c.lineTo(x, yT + 1 + hsh(Math.round(x / 60) * 60, 88) * 3); c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter'; for (let k = Math.floor(Math.max(a, v0) / 38); k * 38 < Math.min(b, v1); k++) { const x = k * 38 + hsh(k, 101) * 30, y = yT + 8 + hsh(k, 102) * hsh(k, 102) * 100, al = .35 + .5 * Math.sin(t * (2 + hsh(k, 103) * 3) + k); if (al <= 0) continue; c.fillStyle = `rgba(255,${130 + hsh(k, 104) * 90 | 0},50,${al})`; c.fillRect(x, y, 2.4 + hsh(k, 105) * 2.4, 1.8); } c.restore();
    // carro volcado y tonel, al fondo de la calle
    { const x = a + 392 + 196; if (x > v0 - 150 && x < v1 + 150) { c.save(); c.translate(x, yT + 4); c.rotate(-.16); c.fillStyle = '#160a0a'; c.fillRect(-70, -52, 132, 30); c.fillStyle = '#3a1814'; c.fillRect(-70, -52, 132, 6); c.strokeStyle = '#0e0606'; c.lineWidth = 6; c.beginPath(); c.moveTo(62, -34); c.lineTo(130, -70); c.stroke(); c.lineWidth = 5; c.beginPath(); c.arc(-34, -14, 30, 0, TAU); c.stroke(); c.lineWidth = 2.4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-34 + Math.cos(i * .785) * 30, -14 + Math.sin(i * .785) * 30); c.lineTo(-34 - Math.cos(i * .785) * 30, -14 - Math.sin(i * .785) * 30); c.stroke(); } c.strokeStyle = 'rgba(255,150,70,.5)'; c.lineWidth = 1.4; c.beginPath(); c.arc(-34, -14, 32, -1.2, .4); c.stroke(); c.restore(); sFlame(c, x + 10, yT - 44, 40, 80, t, 7.7); sGlow(c, '255,130,50', x + 10, yT - 60, 110, 110, .4); } }
  } else {
    // primer plano: humo bajo que cruza, y astas quemadas con un pendón que arde
    for (let j = 0; j < 4; j++) { const sp = 30 + j * 14, x = cam + W + 300 - ((t * sp + j * 700) % (W + 800)), sz = 420 + j * 90; if (x + sz < a || x > b) continue; c.globalAlpha = .2; c.drawImage(softSprite('30,12,16'), x, GY - 250 + j * 46, sz, sz * .5); } c.globalAlpha = 1;
    for (const px of [a + 130, b - 130]) { if (px < v0 || px > v1) continue; const g = c.createLinearGradient(px - 22, 0, px + 22, 0); g.addColorStop(0, '#080404'); g.addColorStop(.6, '#1c0c0a'); g.addColorStop(1, '#5a2414'); c.fillStyle = g; c.beginPath(); c.moveTo(px - 26, H + 20); c.lineTo(px - 18, GY - 150); c.lineTo(px - 14, -40); c.lineTo(px + 14, -40); c.lineTo(px + 17, GY - 150); c.lineTo(px + 24, H + 20); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(px - 12 + i * 5, 40 + hsh(i, px) * 200); c.lineTo(px - 12 + i * 5 + 2, 200 + hsh(i, px + 1) * 380); c.stroke(); }
      c.fillStyle = '#080404'; c.fillRect(px - 120, 96, 240, 18); c.fillStyle = 'rgba(255,140,60,.35)'; c.fillRect(px - 120, 96, 240, 3);
      const d = px < (a + b) / 2 ? 1 : -1, w1 = Math.sin(t * 2.4 + px) * 8; c.fillStyle = '#5a1410'; c.beginPath(); c.moveTo(px + d * 30, 112); c.lineTo(px + d * 112, 112); c.lineTo(px + d * 108 + w1, 210); c.lineTo(px + d * 86 + w1, 190); c.lineTo(px + d * 70 + w1 * .8, 236); c.lineTo(px + d * 50 + w1 * .6, 200); c.lineTo(px + d * 32 + w1 * .3, 250); c.closePath(); c.fill(); c.strokeStyle = '#ffb050'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(px + d * 108 + w1, 210); c.lineTo(px + d * 86 + w1, 190); c.lineTo(px + d * 70 + w1 * .8, 236); c.lineTo(px + d * 50 + w1 * .6, 200); c.lineTo(px + d * 32 + w1 * .3, 250); c.stroke(); c.strokeStyle = 'rgba(255,200,120,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(px + d * 72, 152, 16, 0, TAU); c.moveTo(px + d * 72, 136); c.lineTo(px + d * 72, 168); c.stroke();
      sFlame(c, px + d * 70 + w1, 240, 40, 70, t, px); sGlow(c, '255,130,50', px + d * 70, 200, 130, 130, .35); }
    // restos calcinados en el borde de acá
    for (let k = Math.floor(Math.max(a, v0) / 520); k * 520 < Math.min(b, v1); k++) { const x = k * 520 + 120 + hsh(k, 111) * 260; c.save(); c.translate(x, H + 4); c.fillStyle = '#080404'; for (let i = 0; i < 4; i++) { const px = (i - 1.5) * 44, hh = 50 + hsh(i, k + 112) * 54, ln = (hsh(i, k + 113) - .5) * 16; c.beginPath(); c.moveTo(px - 9, 8); c.lineTo(px - 7 + ln, -hh); c.lineTo(px + 2 + ln, -hh - 12); c.lineTo(px + 8 + ln, -hh + 4); c.lineTo(px + 9, 8); c.fill(); } c.strokeStyle = '#080404'; c.lineWidth = 7; c.beginPath(); c.moveTo(-80, -30); c.lineTo(84, -44); c.stroke(); c.strokeStyle = 'rgba(255,140,60,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-78, -33); c.lineTo(84, -47); c.stroke(); c.restore(); sFlame(c, x + 40, H - 40, 26, 46, t, k + .4); }
  }
}

/* ---------- ACTO III · lago helado: hielo agrietado que refleja la aurora; en la huida se hunde por detrás (s.cx = frente roto) ---------- */
const lakeL = (s, y) => s.i0 - (y - GY + 12) * .7, lakeR = (s, y) => s.i1 + (y - GY + 12) * .7;
// témpano: cara de arriba clara, canto azul hacia la cámara; tilt lo ladea y sink lo hunde
function sFloe(c, x, y, w, d, tilt, sink, seed, al) {
  c.save(); c.translate(x, y + sink); c.rotate(tilt); c.globalAlpha *= al === undefined ? 1 : al; const j = i => (hsh(i, seed) - .5) * w * .16, Q = [[-w / 2 + j(1), -d / 2 + j(2) * .3], [-w * .1 + j(3), -d / 2 - 3], [w / 2 + j(4), -d / 2 + j(5) * .3], [w / 2 - 10 + j(6), d / 2], [w * .05 + j(7), d / 2 + 3], [-w / 2 - 10 + j(8), d / 2]];
  c.fillStyle = '#4f78ba'; c.beginPath(); c.moveTo(Q[5][0], Q[5][1]); c.lineTo(Q[4][0], Q[4][1]); c.lineTo(Q[3][0], Q[3][1]); c.lineTo(Q[3][0] - 1, Q[3][1] + 10); c.lineTo(Q[4][0], Q[4][1] + 11); c.lineTo(Q[5][0] + 1, Q[5][1] + 10); c.closePath(); c.fill();
  const g = c.createLinearGradient(0, -d / 2, 0, d / 2); g.addColorStop(0, '#f6faff'); g.addColorStop(1, '#b4cff0'); c.fillStyle = g; c.beginPath(); for (const q of Q) c.lineTo(q[0], q[1]); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(Q[0][0], Q[0][1]); c.lineTo(Q[1][0], Q[1][1]); c.lineTo(Q[2][0], Q[2][1]); c.stroke(); c.strokeStyle = 'rgba(60,100,170,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(Q[1][0], Q[1][1] + 3); c.lineTo(Q[4][0] - w * .1, Q[4][1] - 2); c.stroke(); c.restore();
}
// cristales de hielo (crestas de presión): agujas facetadas
function sCrystal(c, x, y, h, w, lean, dark) {
  const tx = x + lean, ty = y - h; c.fillStyle = dark ? '#3b5896' : '#86a9e0'; c.beginPath(); c.moveTo(x - w, y); c.lineTo(tx, ty); c.lineTo(x + w * .15, y); c.fill(); c.fillStyle = dark ? '#7f9fda' : '#e4f0ff'; c.beginPath(); c.moveTo(x + w * .15, y); c.lineTo(tx, ty); c.lineTo(x + w, y); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x + w * .15, y); c.stroke();
}
function sShip(c, x, y, t) {
  // drakkar atrapado en el hielo, escorado: casco de tingladillo, escudos, mástil roto con jirones de vela y carámbanos
  const Wd = ['#1a2242', '#34446e', '#5d72a4']; c.save(); c.translate(x, y); c.rotate(-.07);
  c.strokeStyle = Wd[0]; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, -40); c.lineTo(64, -292); c.stroke(); c.strokeStyle = Wd[2]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(35, -44); c.lineTo(68, -288); c.stroke();
  c.strokeStyle = Wd[0]; c.lineWidth = 8; c.beginPath(); c.moveTo(-70, -236); c.lineTo(170, -262); c.stroke();
  const sw = Math.sin(t * 1.1) * 5; c.fillStyle = 'rgba(190,214,244,.5)'; c.beginPath(); c.moveTo(-64, -232); c.lineTo(164, -257); c.lineTo(150 + sw, -170); c.lineTo(118 + sw, -196); c.lineTo(92 + sw, -128); c.lineTo(60 + sw * .6, -176); c.lineTo(20 + sw * .5, -110); c.lineTo(-10 + sw * .4, -168); c.lineTo(-48 + sw * .2, -140); c.closePath(); c.fill(); c.strokeStyle = 'rgba(150,60,70,.4)'; c.lineWidth = 9; for (const u of [.2, .5, .8]) { c.beginPath(); c.moveTo(-64 + u * 228, -232 - u * 25 + 4); c.lineTo(-54 + u * 200 + sw * u, -150 + (u === .5 ? 16 : -16)); c.stroke(); }
  c.fillStyle = '#eef5ff'; for (let i = 0; i < 9; i++) { const ix = -60 + i * 27, iy = -234 - i * 2.9; c.beginPath(); c.moveTo(ix - 3, iy + 4); c.lineTo(ix, iy + 16 + hsh(i, 3) * 26); c.lineTo(ix + 3, iy + 4); c.fill(); }
  c.strokeStyle = 'rgba(14,20,40,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(64, -288); c.lineTo(-228, -66); c.moveTo(64, -288); c.lineTo(232, -92); c.stroke();
  // casco
  const hull = () => { c.beginPath(); c.moveTo(-250, -128); c.quadraticCurveTo(-246, -70, -214, -54); c.bezierCurveTo(-120, -8, 120, -8, 214, -62); c.quadraticCurveTo(256, -92, 262, -168); c.lineTo(248, -170); c.quadraticCurveTo(238, -106, 204, -84); c.bezierCurveTo(110, -56, -110, -54, -206, -78); c.quadraticCurveTo(-230, -88, -236, -128); c.closePath(); };
  const hg = c.createLinearGradient(0, -90, 0, 0); hg.addColorStop(0, Wd[2]); hg.addColorStop(.4, Wd[1]); hg.addColorStop(1, Wd[0]); c.fillStyle = hg; hull(); c.fill(); c.strokeStyle = 'rgba(8,12,28,.7)'; c.lineWidth = 2; c.stroke();
  c.save(); hull(); c.clip(); c.strokeStyle = 'rgba(8,12,28,.5)'; c.lineWidth = 1.6; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-240, -70 + i * 12); c.bezierCurveTo(-120, -50 + i * 13, 120, -50 + i * 13, 240, -80 + i * 12); c.stroke(); } c.restore();
  // cabeza de dragón en la roda y voluta en la popa
  c.strokeStyle = Wd[1]; c.lineWidth = 13; c.beginPath(); c.moveTo(255, -166); c.quadraticCurveTo(262, -226, 236, -250); c.stroke(); c.fillStyle = Wd[1]; c.beginPath(); c.moveTo(246, -262); c.lineTo(196, -252); c.lineTo(190, -240); c.lineTo(222, -238); c.lineTo(232, -226); c.lineTo(250, -240); c.closePath(); c.fill(); c.fillStyle = '#bfe8ff'; c.beginPath(); c.arc(228, -250, 2.6, 0, TAU); c.fill(); c.strokeStyle = Wd[2]; c.lineWidth = 2; c.beginPath(); c.moveTo(246, -262); c.lineTo(198, -252); c.stroke();
  c.strokeStyle = Wd[1]; c.lineWidth = 11; c.beginPath(); c.moveTo(-243, -126); c.quadraticCurveTo(-250, -180, -226, -196); c.quadraticCurveTo(-206, -204, -204, -184); c.stroke();
  // escudos en la borda y nieve
  for (let i = 0; i < 6; i++) { const sx = -170 + i * 66, sy = -72 - Math.abs(i - 2.5) * 5 + (i > 2 ? -6 : 0); c.fillStyle = 'rgba(8,12,28,.5)'; c.beginPath(); c.arc(sx + 2, sy + 3, 21, 0, TAU); c.fill(); c.fillStyle = ['#7a3a44', '#3c5c94', '#b09a5a'][i % 3]; c.beginPath(); c.arc(sx, sy, 20, 0, TAU); c.fill(); c.strokeStyle = '#aab6cc'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#d4dcec'; c.beginPath(); c.arc(sx, sy, 5, 0, TAU); c.fill(); c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(sx - 19, sy - 7); c.quadraticCurveTo(sx, sy - 30, sx + 19, sy - 7); c.quadraticCurveTo(sx, sy - 16, sx - 19, sy - 7); c.fill(); }
  c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(-236, -128); c.quadraticCurveTo(-228, -90, -206, -80); c.bezierCurveTo(-110, -57, 110, -59, 204, -86); c.lineTo(204, -92); c.bezierCurveTo(110, -68, -110, -66, -204, -90); c.quadraticCurveTo(-224, -100, -230, -128); c.closePath(); c.fill();
  c.restore();
}
function drawLake(c, s, back, th, t, cam) {
  const a = s.i0, b = s.i1, yS = GY - 12, cx = clamp(s.cx, a - 200, b), v0 = cam - 140, v1 = cam + W + 140, Y1 = H + 90;
  const clipL = () => { c.beginPath(); c.moveTo(lakeL(s, yS), yS); c.lineTo(lakeR(s, yS), yS); c.lineTo(lakeR(s, Y1), Y1); c.lineTo(lakeL(s, Y1), Y1); c.closePath(); c.clip(); };
  // borde roto del hielo (igual forma siempre; se desplaza con el frente)
  const edge = y => cx + 30 + hsh(Math.round(y / 13), 7) * 44 - (y - yS) * .12;
  if (back) {
    c.save(); clipL();
    const wet = cx > a - 100;
    if (wet && cx + 90 > v0) {
      // agua abierta donde el hielo ya cedió: negra y honda, con el verde de la aurora rielando
      const x1 = Math.min(cx + 90, v1), g = c.createLinearGradient(0, yS, 0, H); g.addColorStop(0, '#2c4e86'); g.addColorStop(.12, '#12264e'); g.addColorStop(1, '#040a1c'); c.fillStyle = g; c.fillRect(v0, yS, x1 - v0, Y1 - yS);
      c.save(); c.globalCompositeOperation = 'lighter'; for (let k = Math.floor(v0 / 64); k * 64 < x1; k++) { const x = k * 64 + hsh(k, 121) * 50 + Math.sin(t * .7 + k) * 8, y = yS + 8 + hsh(k, 122) * 120, al = .12 + .22 * Math.sin(t * 1.6 + k * 1.3); if (al > 0) { c.fillStyle = `rgba(${hsh(k, 123) < .5 ? '110,255,200' : '190,220,255'},${al})`; c.fillRect(x, y, 20 + hsh(k, 124) * 44, 1.8); } } c.restore();
      // témpanos sueltos que se mecen
      for (let r = 0; r < 3; r++) { const y = yS + 22 + r * 34, sp = 150 + r * 40; for (let k = Math.floor(v0 / sp); k * sp < x1; k++) { const x = k * sp + hsh(k, 130 + r) * sp * .7; if (x > cx - 150 || x < a + 40 || hsh(k, 133 + r) < .34) continue; sFloe(c, x, y, (64 + hsh(k, 136 + r) * 70) * (1 + r * .25), 16 + r * 7, Math.sin(t * .9 + k + r) * .05, Math.sin(t * 1.3 + k * 2 + r) * 2.5, k + r * 9, .92); } }
    }
    if (v1 > cx) {
      // hielo: capa azul que se aclara hacia el fondo, con el borde del frente dentado
      const x0 = Math.max(cx - 20, v0), g = c.createLinearGradient(0, yS, 0, H); g.addColorStop(0, '#f4f9ff'); g.addColorStop(.035, '#c9dff8'); g.addColorStop(.3, '#8fb0e2'); g.addColorStop(.68, '#5273b4'); g.addColorStop(1, '#2a3f7c'); c.fillStyle = g;
      if (wet && cx > v0 - 100) { c.beginPath(); c.moveTo(edge(yS), yS); for (let y = yS; y <= Y1; y += 13) c.lineTo(edge(y), y); c.lineTo(v1, Y1); c.lineTo(v1, yS); c.closePath(); c.fill(); c.save(); c.clip(); } else { c.fillRect(x0, yS, v1 - x0, Y1 - yS); c.save(); }
      // aurora y luna reflejadas
      c.globalCompositeOperation = 'lighter'; for (let k = Math.floor(v0 / 330); k * 330 < v1; k++) { const x = k * 330 + hsh(k, 141) * 200 + Math.sin(t * .23 + k) * 50; c.globalAlpha = .2 + .1 * Math.sin(t * .5 + k * 2); c.drawImage(softSprite(hsh(k, 142) < .7 ? '80,255,170' : '150,120,255'), x - 120, yS - 60, 240, 330); }
      { const mx = cam + W * .64; c.globalAlpha = .34; c.drawImage(softSprite('230,240,255'), mx - 70, yS - 40, 140, 300); c.globalAlpha = 1; for (let i = 0; i < 12; i++) { const y = yS + 6 + i * 9.5, w = (14 + i * 5) * (.6 + .4 * Math.sin(t * 2 + i * 1.3)); c.fillStyle = `rgba(255,255,255,${.5 - i * .03})`; c.fillRect(mx - w / 2 + Math.sin(t * 1.1 + i) * 5, y, w, 1.8); } }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      // manchas de nieve barrida por el viento
      for (let k = Math.floor(x0 / 210); k * 210 < v1; k++) { const x = k * 210 + hsh(k, 151) * 170, y = yS + 12 + hsh(k, 152) * 110, w = 70 + hsh(k, 153) * 110; c.fillStyle = 'rgba(244,249,255,.5)'; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w * .1, y - 7, x + w / 2, y - 1); c.quadraticCurveTo(x + w * .1, y + 8, x - w / 2, y); c.fill(); }
      // grietas: línea blanca con su sombra azul debajo, ramificadas; más y más anchas cerca del frente roto
      c.lineJoin = 'round'; c.lineCap = 'round'; for (let k = Math.floor(x0 / 170) - 1; k * 170 < v1; k++) { let x = k * 170 + hsh(k, 161) * 120, y = yS + 8 + hsh(k, 162) * 60; const near = wet ? clamp(1 - (x - cx) / 520, 0, 1) : 0, Q = [[x, y]]; for (let i = 0; i < 5; i++) { x += 22 + hsh(k * 7 + i, 163) * 50; y += (hsh(k * 7 + i, 164) - .3) * 34; Q.push([x, y]); }
        for (const [col, lw, oy] of [['rgba(30,56,120,.4)', 2.2 + near * 3, 2.4], ['rgba(255,255,255,.75)', 1.2 + near * 1.6, 0]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const q of Q) c.lineTo(q[0], q[1] + oy); c.moveTo(Q[2][0], Q[2][1] + oy); c.lineTo(Q[2][0] + 30, Q[2][1] + 26 + oy); c.lineTo(Q[2][0] + 22, Q[2][1] + 50 + oy); c.moveTo(Q[3][0], Q[3][1] + oy); c.lineTo(Q[3][0] + 26, Q[3][1] - 16 + oy); if (near > .3) { c.moveTo(Q[1][0], Q[1][1] + oy); c.lineTo(Q[1][0] - 14, Q[1][1] + 40 + oy); c.lineTo(Q[1][0] + 10, Q[1][1] + 90 + oy); c.moveTo(Q[4][0], Q[4][1] + oy); c.lineTo(Q[4][0] + 8, Q[4][1] + 60 + oy); } c.stroke(); } }
      // burbujas atrapadas
      c.fillStyle = 'rgba(255,255,255,.5)'; for (let k = Math.floor(x0 / 90); k * 90 < v1; k++) { const x = k * 90 + hsh(k, 171) * 80, y = yS + 30 + hsh(k, 172) * 90; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + i * 7, y + i * 4 * (hsh(k, 173) - .5), 1.4 + hsh(k + i, 174) * 1.6, 0, TAU); c.fill(); } }
      // reflejo de quien pisa el hielo
      if (typeof drawHero === 'function') { c.save(); c.translate(0, 2 * GY + 6); c.scale(1, -1); c.globalAlpha = .2; for (const e of enemies) if (e.x > v0 && e.x < v1 && e.x > cx && !e.dead) drawSmallB(c, e); if (P.po && P.x > cx && !G.trip) drawHero(c, P, P.po); c.restore(); c.globalAlpha = 1; }
      c.restore();
      // labio del frente: canto claro, losas que se ladean y se hunden, y espuma
      if (wet && cx > v0 - 200 && cx < v1 + 100 && cx < b - 4) { c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); for (let y = yS; y <= Y1; y += 13) c.lineTo(edge(y), y); c.stroke(); c.strokeStyle = 'rgba(60,100,170,.7)'; c.lineWidth = 5; c.beginPath(); for (let y = yS; y <= Y1; y += 13) c.lineTo(edge(y) - 4, y + 3); c.stroke();
        for (let i = 0; i < 7; i++) { const u = i / 7, k = Math.floor((cx - i * 62) / 62), x = k * 62 + 31, age = clamp((cx - x) / 430, 0, 1), y = yS + 26 + hsh(k, 181) * 96; sFloe(c, x, y, 78 + hsh(k, 182) * 50, 22 + hsh(k, 183) * 14, (hsh(k, 184) - .5) * 1.5 * age + Math.sin(t * 3 + k) * .04, age * age * 30, k, 1 - age * .7); }
        // ola de placas que se alzan justo donde rompe, con su nube de hielo molido
        sGlow(c, '214,232,255', cx + 10, yS - 30, 190, 150, .5); for (let k = Math.floor((cx - 150) / 46); k * 46 < cx + 70; k++) { const x = k * 46 + hsh(k, 186) * 20, u = clamp(1 - Math.abs(x - cx + 30) / 110, 0, 1); if (u <= 0) continue; sCrystal(c, x, yS + 14 + hsh(k, 187) * 44, (40 + hsh(k, 188) * 70) * sstep(u), 12 + hsh(k, 189) * 10, -18 - hsh(k, 190) * 26, k % 2); }
        c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 9; i++) { const y = yS + 6 + i * 15, q = (t * 2.4 + i * .37) % 1; c.beginPath(); c.arc(edge(y) - 8 - q * 26, y - q * (14 + (i % 3) * 10), 3.2 * (1 - q) + 1, 0, TAU); c.fill(); } }
    }
    c.restore();
    // orilla del fondo: ribete de nieve con juncos escarchados
    c.fillStyle = '#f2f7ff'; c.beginPath(); c.moveTo(Math.max(a - 40, v0), yS + 3); for (let x = Math.max(a - 40, Math.floor(v0 / 46) * 46); x <= Math.min(b + 40, v1); x += 46) c.quadraticCurveTo(x + 23, yS - 9 - hsh(x, 191) * 9, x + 46, yS + 2); c.lineTo(Math.min(b + 86, v1 + 46), yS + 5); c.lineTo(Math.max(a - 40, v0), yS + 5); c.fill();
    c.lineCap = 'round'; for (let k = Math.floor(v0 / 190); k * 190 < v1; k++) { const x0 = k * 190 + hsh(k, 192) * 120; if (x0 < a + 20 || x0 > b - 20 || hsh(k, 193) < .3) continue; for (let i = 0; i < 5; i++) { const x = x0 + (i - 2) * 8, hh = 30 + hsh(i, k + 194) * 44, sw = Math.sin(t * 1.5 + k + i) * 3 + (hsh(i, k + 195) - .5) * 16; c.strokeStyle = i % 2 ? '#5a6c96' : '#dfe9fb'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, yS); c.quadraticCurveTo(x + sw * .3, yS - hh * .6, x + sw, yS - hh); c.stroke(); } }
    // drakkar atrapado, en mitad del claro del primer combate
    { const x = a + W * .5 + 250; if (x > v0 - 300 && x < v1 + 300 && x > cx + 200) sShip(c, x, yS + 22, t); }
    // orillas laterales: ventisqueros
    for (const [fn, d, on] of [[lakeL, -1, 1], [lakeR, 1, 1]]) { const xe = fn(s, yS); if (xe < v0 - 300 || xe > v1 + 300) continue; const g2 = c.createLinearGradient(0, yS - 30, 0, H); g2.addColorStop(0, '#ffffff'); g2.addColorStop(.4, '#cfdef6'); g2.addColorStop(1, '#7f98cc'); c.fillStyle = g2; c.beginPath(); c.moveTo(xe + d * 150, yS - 8); c.quadraticCurveTo(xe + d * 60, yS - 34, xe - d * 10, yS - 4); for (let y = yS + 10; y <= Y1; y += 24) c.quadraticCurveTo(fn(s, y) - d * (34 + hsh(y, 196) * 26), y - 16, fn(s, y) - d * 6, y); c.lineTo(fn(s, Y1) + d * 240, Y1); c.closePath(); c.fill(); c.strokeStyle = 'rgba(70,100,170,.35)'; c.lineWidth = 3; c.beginPath(); for (let y = yS; y <= Y1; y += 24) c.lineTo(fn(s, y) - d * (16 + hsh(y, 196) * 12), y + 4); c.stroke(); for (let i = 0; i < 3; i++) sRock(c, xe + d * (40 + i * 46), yS + 16 + i * 30, 44 + i * 16, 26 + i * 8, SETP[2], i + d * 3, 'rgba(244,249,255,.96)'); }
  } else {
    // primer plano: crestas de cristales sobre el hielo y témpanos grandes en el agua
    c.save(); for (let k = Math.floor(v0 / 560); k * 560 < v1; k++) { const x = k * 560 + 120 + hsh(k, 201) * 300; if (x < a + 60 || x > b - 60) continue; if (x > cx + 120) { sGlow(c, '150,200,255', x, H - 30, 150, 70, .3); for (let i = 0; i < 6; i++) sCrystal(c, x + (i - 2.5) * 30 + hsh(i, k + 202) * 14, H + 12, 56 + hsh(i, k + 203) * 76, 13 + hsh(i, k + 204) * 9, (i - 2.5) * 9 + hsh(i, k + 205) * 10, i % 2); } else if (x < cx - 160) sFloe(c, x, H - 28, 210 + hsh(k, 206) * 80, 40, Math.sin(t * .8 + k) * .04, Math.sin(t * 1.2 + k) * 3, k + 3, 1); } c.restore();
  }
}
