'use strict';
/* ===== Heroína: esqueleto, poses, IK y dibujo ===== */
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

