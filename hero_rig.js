'use strict';
/* ===== Heroína: esqueleto, poses clave, IK y dibujo =====
   Convenciones (unidades locales, antes de HSC): mira hacia +x, y hacia abajo, suelo en y=0.
   Ángulos: 0 = adelante, PI/2 = abajo, -PI/2 = arriba, PI = atrás (crecen en sentido horario en pantalla).
   Espada (contrato con hero_sprites.js): origen = centro del agarre de la mano cercana, empuñadura sobre -x hasta x=-27,
   la mano lejana va en x=-17 y la punta en x=+98. */
function ik(ax, ay, bx, by, l1, l2, dir) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); const m = l1 + l2 - .01;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; } if (d < 1) d = 1;
  const a = Math.atan2(dy, dx), c = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(a + c * dir) * l1, ay + Math.sin(a + c * dir) * l1, ax + dx, ay + dy];
}
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function angLerp(a, b, k) { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + d * k; }
const angN = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
function chaikin(pts, it) { for (let n = 0; n < it; n++) { if (pts.length < 3) break; const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); } o.push(pts[pts.length - 1]); pts = o; } return pts; }

/* ---------- poses clave ("spec"): todo son escalares para poder mezclarlas ----------
   hx,hy cadera · ln inclinación del torso · bd curvatura de la espalda · tw torsión de hombros (+ = hombro cercano adelante)
   flx,fly / frx,fry pie lejano / cercano (punto de apoyo de la suela) · pl,pr cabeceo del pie (+ = talón arriba) · ap peso del cabeceo automático en el aire
   sa ángulo de la espada · ga,gr agarre de la mano cercana en polares alrededor del hombro (los golpes describen arcos)
   two 1 = mano lejana en la empuñadura · bx,by mano lejana libre (relativa al hombro) · nk cabeceo de la cabeza · sq estirar/aplastar · rot giro de cuerpo entero
   gc 1 = la hoja se recorta a ras de suelo (queda clavada) · en,ef lado del codo cercano/lejano (+1 atrás/abajo, -1 al otro lado; pasa de uno a otro en escorzo)
   op 1 = mano lejana abierta (conjuro) */
const HP0 = { hx: 0, hy: -56, ln: .05, bd: 0, tw: 0, flx: -11, fly: 0, frx: 12, fry: 0, pl: 0, pr: 0, ap: 1, sa: 2.62, ga: 1.9, gr: 24, two: 1, bx: 6, by: 20, nk: 0, sq: 1, rot: 0, gc: 0, en: 1, ef: 1, op: 0 }, HPK = Object.keys(HP0);
const SW_LEN = 98, SW_FAR = 17;
const sp = (o, b) => Object.assign({}, b || HP0, o);
function spMix(a, b, k) { const o = {}; for (let i = 0; i < HPK.length; i++) { const n = HPK[i]; o[n] = a[n] + (b[n] - a[n]) * k; } return o; }
const spSh = S => [S.hx + Math.sin(S.ln) * 31, S.hy - Math.cos(S.ln) * 31];
const spGrip = S => { const s = spSh(S); return [s[0] + Math.cos(S.ga) * S.gr, s[1] + 3 + Math.sin(S.ga) * S.gr]; };
/* coloca el agarre en un punto absoluto; near = ángulo de referencia para desenrollar */
function spGripAt(S, x, y, near) { const s = spSh(S), dx = x - s[0], dy = y - s[1] - 3; let a = Math.atan2(dy, dx); if (near !== undefined) { while (a - near > Math.PI) a -= TAU; while (a - near < -Math.PI) a += TAU; } S.ga = a; S.gr = Math.hypot(dx, dy); return S; }
/* ángulo de la espada para que la punta quede a la altura ty (back: apuntando hacia atrás) */
function spTip(S, ty, back) { const g = spGrip(S), a = Math.asin(clamp((ty - g[1]) / SW_LEN, -1, 1)); S.sa = back ? Math.PI - a : a; return S; }

const K_IDLE = spTip(spGripAt(sp({ hx: -2, hy: -45, ln: .46, bd: .14, tw: -.34, flx: -21, frx: 19, pl: .24, nk: -.03 }), 7.5, -44), -2.5, 1);
const K_UP = sp({ hy: -57, ln: .1, bd: -.07, tw: -.22, frx: 13, fry: -28, flx: -12, fly: -3, pl: .7, sa: 2.46, ga: 2.02, gr: 25, two: 1, bx: 6, by: 16, nk: -.12 });
const K_APX = sp({ hy: -56, ln: .24, bd: .14, tw: 0, frx: 12, fry: -25, flx: -3, fly: -18, sa: 3.0, ga: 2.35, gr: 22, two: 1, bx: 6, by: 16, nk: .05 });
const K_DN = sp({ hy: -56, ln: -.06, bd: -.1, tw: .16, frx: 15, fry: -8, flx: -17, fly: -17, pl: .35, sa: 3.85, ga: 2.95, gr: 22, two: 1, bx: 6, by: 16, nk: .14 });
const K_GUARD = sp({ hx: -4, hy: -47, ln: -.03, bd: .1, tw: .32, frx: 21, flx: -19, sa: -1.12, ga: .62, gr: 27, two: 1, nk: .06 });
const K_TUCK = sp({ hx: 0, hy: -58, ln: .5, bd: .32, tw: .15, frx: 13, fry: -33, flx: 3, fly: -27, pl: .4, pr: .4, nk: .3, two: 0, bx: 15, by: 22, ga: -1.3, gr: 27, sa: -1.45, en: -1 });
const K_OPEN = sp({ hx: 0, hy: -57, ln: .26, bd: .08, tw: .4, frx: 12, fry: -9, flx: -12, fly: -17, pl: .3, nk: .1, two: 0, bx: -10, by: 10, ga: 1.15, gr: 25, sa: .9 });
const K_DIVE = (() => { const S = sp({ hx: 0, hy: -56, ln: .35, bd: .2, tw: .3, frx: 7, fry: -22, flx: -14, fly: -30, pl: .6, pr: .3, nk: .12, two: 1, sa: Math.PI / 2 }), s = spSh(S); return spGripAt(S, s[0] + 24, s[1] + 8); })();
const K_IMP = sp({ hx: -2, hy: -40, ln: .2, bd: .2, tw: .35, frx: 16, fry: 0, flx: -20, fly: 0, pl: .5, nk: .34, two: 1, sa: Math.PI / 2, sq: .95 });

/* golpes en tierra: A = pose de partida, W = carga, F = extremo del barrido, R = reposo, C = punto de control del camino de las manos
   (las manos salen de la carga, pasan por delante del pecho —nunca por la cara— y la hoja gira después sobre ellas); step/hop = paso y saltito */
const spRel = (S, x, y) => { S.ga = Math.atan2(y - 3, x); S.gr = Math.hypot(x, y - 3); return S; };
const AK = (() => {
  const t = {}, rel = S => { const g = spGrip(S), s = spSh(S); return [g[0] - s[0], g[1] - s[1]]; };
  { /* 1: tajo diagonal descendente con paso adentro */
    const W = spRel(sp({ hx: -5, hy: -48, ln: .14, bd: -.04, tw: -.6, frx: 13, flx: -20, pl: .1, sa: -2.3, nk: -.06, en: -1 }), -18, 13);
    const F = spTip(sp({ hx: 9, hy: -43, ln: .64, bd: .2, tw: .55, frx: 30, flx: -24, pl: .55, ga: 1.2, gr: 25, nk: .1 }), 5);
    const R = spTip(sp({ hx: 8, hy: -45, ln: .56, bd: .16, tw: .45, ga: 1.25, gr: 24, nk: .06 }, F), -2);
    t[1] = { A: K_IDLE, W, F, R, C: [40, -8], step: 7, hop: 0 };
  }
  { /* 2: tajo ascendente; la hoja sigue hasta el hombro y esa es ya la carga del 3 */
    const R1 = t[1].R;
    const W = spTip(sp({ hx: 3, hy: -41, ln: .66, bd: .26, tw: .75, ga: 1.55, gr: 22, nk: .16 }, R1), 0);
    const F = spRel(sp({ hx: 6, hy: -55, ln: -.14, bd: -.14, tw: -.62, frx: 23, flx: -17, pl: .45, pr: .2, sa: -2.7, nk: -.2, sq: 1.04, en: -1 }), -19, 13);
    const R = spRel(sp({ hx: 3, hy: -50, ln: -.02, bd: -.04, tw: -.6, pl: .15, pr: 0, sa: -2.3, nk: -.08, sq: 1 }, F), -18, 14);
    t[2] = { A: R1, W, F, R, C: [54, 5], step: 0, hop: 4 };
  }
  { /* 3: remate: más carga, salto corto y mandoble a tierra */
    const W = spRel(sp({ hx: -6, hy: -49, ln: -.14, bd: -.12, tw: -.72, frx: 17, flx: -17, sa: -2.6, nk: -.14, en: -1 }), -19, 15);
    const F = spTip(sp({ hx: 13, hy: -36, ln: .82, bd: .24, tw: .45, frx: 35, flx: -35, pl: .75, ga: 1.2, gr: 25, nk: .12, sq: .95 }), 7);
    const R = spTip(sp({ hy: -39, ln: .72, bd: .2, sq: 1 }, F), -2);
    t[3] = { A: t[2].R, W, F, R, C: [40, -13], step: 12, hop: 9 };
  }
  { /* 6: contragolpe: rueda completa desde la cadera */
    const W = sp({ hx: -6, hy: -43, ln: .5, bd: .2, tw: -.75, frx: 14, flx: -22, sa: 2.95, ga: 1.95, gr: 21.5, nk: .1 });
    const F = spTip(sp({ hx: 16, hy: -37, ln: .85, bd: .22, tw: .65, frx: 38, flx: -36, pl: .75, ga: 1.2, gr: 26, nk: .1, sq: .94 }), 8);
    const R = spTip(sp({ hy: -40, ln: .74, bd: .18, sq: 1 }, F), -2);
    F.sa += TAU; R.sa += TAU;
    t[6] = { A: K_GUARD, W, F, R, C: [34, -12], step: 14, hop: 6 };
  }
  for (const n in t) { const K = t[n]; K.gA = rel(K.A); K.gW = rel(K.W); K.gF = rel(K.F); K.gR = rel(K.R); }
  return t;
})();
const ATK_ARC = { 1: [AK[1].W.sa, AK[1].R.sa], 2: [AK[2].W.sa, AK[2].R.sa], 3: [AK[3].W.sa, AK[3].R.sa], 4: [-2.25, 2.3], 5: [1.57, 1.57], 6: [AK[6].W.sa, AK[6].R.sa] };
/* ángulo de la hoja: carga (0-.11), barrido con retraso y látigo (.11-.36), rebote (.36-.56), reposo */
function atkCurve(p, u) {
  const K = AK[p.atkN] || AK[1], w = K.W.sa, f = K.F.sa, r = K.R.sa;
  if (u < .11) { const k = Math.sin(u / .11 * Math.PI / 2); return { a: angLerp(p.swFrom === undefined ? K.A.sa : p.swFrom, w, k), e: -.25 * k }; }
  if (u < .36) { const q = sst(0, 1, Math.pow((u - .11) / .25, 1.4)); return { a: lerp(w, f, q), e: lerp(-.25, 1.08, q) }; }
  if (u < .56) { const s = sst(.36, .56, u); return { a: lerp(f, r, s), e: 1.08 - .08 * s }; }
  return { a: r, e: 1 };
}

function spIdle(p) {
  const t = p.time, br = Math.sin(t * 2.3), b2 = Math.sin(t * 2.3 - 1.1), sw = Math.sin(t * .83 + .6);
  const S = sp({ hx: -2 + sw * 1.4, hy: -45 + br * 1.1 - sw * .3, ln: .46 + b2 * .016, bd: .14 + br * .018, tw: -.34 + sw * .035, flx: -21, frx: 19, pl: .24 + sw * .05, nk: -.03 + b2 * .02 });
  if (p.lastN === 5 && p.since < .3) S.gc = 1 - sst(.1, .3, p.since);
  spGripAt(S, 7.5 + sw, -44 + b2 * 1.2); return spTip(S, -2.5, 1);
}
/* pie en carrera: fase 0 = contacto de talón; devuelve [x, y, cabeceo]. El apoyo recorre 55.6 u en el 38 % del ciclo = 390 px/s (velocidad de carrera): el pie no patina */
function runFoot(ph) {
  ph -= Math.floor(ph); const ST = .38;
  if (ph < ST) { const k = ph / ST; return [lerp(27, -28.6, k), 0, k < .22 ? lerp(-.34, 0, k / .22) : k > .55 ? Math.pow((k - .55) / .45, 1.5) * .9 : 0]; }
  const k = (ph - ST) / (1 - ST);
  return [lerp(-28.6, 30, sst(0, .88, k)) - 3 * sst(.88, 1, k), -23 * Math.sin(Math.PI * Math.pow(k, .62)), lerp(.9, -.34, sst(.05, .8, k))];
}
function spRun(p) {
  const ph = p.runT * 13 / TAU, c1 = Math.cos(ph * TAU), b = Math.cos((ph - .11) * 2 * TAU), n = runFoot(ph), f = runFoot(ph + .5);
  return sp({ hx: 1, hy: -51 + 2.7 * b, ln: .42 + .03 * Math.cos((ph - .03) * 2 * TAU), bd: .1 + .03 * b, tw: -.36 * c1, frx: n[0], fry: n[1], pr: n[2], flx: f[0], fly: f[1], pl: f[2], ap: 0,
    two: 0, bx: 4 + 16 * c1, by: 18 - 3 * c1, nk: -.03 - .02 * b, ga: 1.98 - .13 * c1, gr: 23 + .8 * b, sa: 2.68 + .075 * Math.sin((ph - .3) * 2 * TAU), sq: 1 - .02 * b });
}
function spAir(p) {
  const v = clamp((p.vy || 0) / 720, -1, 1), S = v < 0 ? spMix(K_APX, K_UP, sst(0, 1, -v)) : spMix(K_APX, K_DN, sst(0, 1, v));
  S.sq = 1 + clamp(Math.abs(p.vy || 0) / 9000, 0, .07); S.sa += Math.sin(p.time * 7) * .03; return S;
}
function spDash(p) {
  const k = sst(0, .06, p.st_t);
  if (p.solar > 0) return sp({ hx: 4, hy: -37, ln: .9, bd: .1, tw: .7, frx: 22, fry: -2, flx: -46, fly: -10, pl: .9, sa: .1, ga: .22, gr: 28, two: 0, bx: -15, by: 9, nk: -.3, sq: lerp(.9, .95, k) });
  return sp({ hx: 2, hy: -33, ln: 1.02, bd: .14, tw: .3, frx: 18, fry: -3, flx: -48, fly: -12, pl: .9, sa: 3.24, ga: 2.5, gr: 22, two: 1, bx: 6, by: 16, nk: -.25, sq: lerp(.9, .95, k) });
}
function spGuard(p) { const k = 1 - sst(0, .14, p.st_t), br = Math.sin(p.time * 2.3) * .5; return sp({ hx: K_GUARD.hx + 3 * k, hy: K_GUARD.hy + br + 2 * k, ln: K_GUARD.ln + .06 * k, gr: K_GUARD.gr + 2.5 * k, sa: K_GUARD.sa + .1 * k }, K_GUARD); }
const K_HURT1 = sp({ hx: -4, hy: -55, ln: -.55, bd: -.3, tw: -.4, frx: 22, fry: -12, flx: 8, fly: -6, sa: 2.75 - TAU, ga: -2.3, gr: 27, two: 0, bx: 19, by: -17, nk: -.5, sq: 1.04, en: -1 });
const K_HURT2 = sp({ hx: -2, hy: -54, ln: .16, bd: .3, tw: -.1, frx: 14, fry: -14, flx: -8, fly: -8, sa: 2.6 - TAU, ga: 1.9 - TAU, gr: 22, two: 0, bx: 21, by: 13, nk: .3 });
function spHurt(p) { return spMix(K_HURT1, K_HURT2, sst(.07, .34, p.st_t)); }
const K_CAST0 = sp({ hx: -3, hy: -48, ln: .2, bd: .05, tw: .35, frx: 16, flx: -18, sa: 2.6, ga: 1.9, gr: 24, two: 0, bx: 0, by: 21 });
const K_CAST1 = sp({ hx: 7, hy: -45, ln: .42, bd: -.02, tw: -.8, frx: 25, flx: -24, pl: .5, sa: 3.0, ga: 2.5, gr: 25, two: 0, bx: 38, by: -3, nk: -.08, op: 1 });
function spCast(p) { const t = p.st_t, k = sst(.07, .16, t), o = Math.sin(clamp((t - .16) / .12, 0, 1) * Math.PI) * .12, S = spMix(K_CAST0, K_CAST1, k - o); S.by += 7 * Math.sin(Math.PI * k); return S; }
const K_DEAD0 = spTip(sp({ hx: -4, hy: -52, ln: -.3, bd: -.2, tw: -.2, frx: 10, flx: -12, ga: 1.2, gr: 24, two: 0, bx: 12, by: 16, nk: -.4 }), 0);
const K_DEAD1 = spTip(sp({ hx: -8, hy: -29, ln: .3, bd: .3, frx: -2, flx: -24, ga: 1.1, gr: 26, two: 0, bx: 12, by: 22, nk: .5 }), 0);
const K_DEAD2 = sp({ hx: -10, hy: -9, ln: 1.47, bd: 0, flx: -50, fly: -1, frx: -41, fry: -3, sa: .03, ga: .28, gr: 26, two: 0, bx: 10, by: 9, nk: .3 });
function spDead(p) { const t = p.st_t; return t < .3 ? spMix(K_DEAD0, K_DEAD1, sst(.05, .3, t)) : spMix(K_DEAD1, K_DEAD2, sst(.3, .62, t)); }

function spAtk(p) {
  const n = p.atkN; if (n === 5) return spPlunge(p); if (n === 4) return spSpin(p);
  const K = AK[n] || AK[1], u = clamp(p.st_t / Math.min(p.atkDur, .6), 0, 1), cv = atkCurve(p, u);
  /* el cuerpo va primero (kb), luego las manos (kh) y la hoja la última (atkCurve); ks = rebote y asentamiento */
  const ka = Math.sin(clamp(u / .11, 0, 1) * Math.PI / 2), kb = eio(clamp((u - .06) / .25, 0, 1)), kh = sst(.08, .35, u), ks = sst(.36, .58, u), kr = sst(.6, 1, u);
  const S = spMix(spMix(spMix(K.A, K.W, ka), K.F, kb), K.R, ks);
  const m = 1 - kh, x0 = lerp(K.gA[0], K.gW[0], ka), y0 = lerp(K.gA[1], K.gW[1], ka);
  const gx = lerp(m * m * x0 + 2 * m * kh * K.C[0] + kh * kh * K.gF[0], K.gR[0], ks), gy = lerp(m * m * y0 + 2 * m * kh * K.C[1] + kh * kh * K.gF[1], K.gR[1], ks);
  spRel(S, gx, gy); S.sa = cv.a; S.two = 1; S.gc = 1;
  const arc = Math.sin(Math.PI * kb); S.fry -= (K.step + K.hop * .9) * arc; S.fly -= K.hop * .7 * arc; S.hy -= K.hop * arc; if (K.hop) S.sq = lerp(S.sq, 1.05, arc);
  /* recuperación: se incorpora antes de volver a la guardia; tras un tajo a tierra recoge la hoja hacia sí (manos arriba y atrás, la punta sigue a ras de suelo) */
  S.hy -= 3 * kr; S.ln -= .07 * kr * Math.sign(S.ln); S.bd *= 1 - .3 * kr;
  if (kr > 0 && n !== 2) { S.hx -= 3 * kr; const g = spGrip(S); spGripAt(S, g[0] - 4 * kr, g[1] - 5 * kr, S.ga); S.sa = K.R.sa - angN(K.R.sa) + Math.asin(clamp((-2 - (g[1] - 5 * kr)) / SW_LEN, -1, 1)); }
  return S;
}
/* 4: voltereta en el aire con la hoja como radio de la rueda y tajo final al abrirse */
function spSpin(p) {
  const u = clamp(p.st_t / Math.min(p.atkDur, .6), 0, 1), ka = Math.sin(clamp(u / .12, 0, 1) * Math.PI / 2), k = clamp((u - .1) / .54, 0, 1);
  const S = spMix(spMix(spAir(p), K_TUCK, ka), K_OPEN, sst(.56, .86, u));
  S.rot = TAU * (k - Math.sin(TAU * k) / TAU * .55); S.two = 0; S.sq = 1;
  S.sa = u < .12 ? angLerp(p.swFrom === undefined ? 2.6 : p.swFrom, -2.25, ka) : lerp(-2.25, -1.45, sst(.12, .24, u)) + 2.35 * sst(.5, .68, u) + 1.4 * sst(.72, 1, u);
  S.ga = lerp(lerp(lerp(2.3 - TAU, -2.45, ka), -1.3, sst(.12, .26, u)), 1.15, sst(.5, .68, u)) + .5 * sst(.74, 1, u);
  S.gr = lerp(lerp(lerp(21, 20, ka), 27, sst(.12, .26, u)), 24, sst(.5, .68, u));
  return S;
}
/* 5: estocada en picado a dos manos; al caer la hoja queda clavada y el cuerpo se hunde sobre ella */
function spPlunge(p) {
  const t = p.st_t;
  if (!p.plunged) { const k = Math.sin(clamp(t / .13, 0, 1) * Math.PI / 2), S = spMix(spAir(p), K_DIVE, k); S.sa = angLerp(p.swFrom === undefined ? 2.4 : p.swFrom, Math.PI / 2, k); S.sq = 1 + .07 * k; S.two = k; S.gc = 1; return S; }
  const k = clamp(1 - (p.atkDur - t) / .24, 0, 1), q = sst(0, .22, k), S = spMix(K_DIVE, K_IMP, q), g = spGrip(K_DIVE);
  S.hy -= 4 * sst(.5, 1, k); S.sq = lerp(S.sq, 1, sst(.4, 1, k));
  spGripAt(S, g[0], lerp(g[1], -66, q) - 3 * sst(.55, 1, k)); S.sa = Math.PI / 2; S.two = 1; S.gc = 1; return S;
}

function spPose(S, raw) {
  const sl = Math.sin(S.ln), cl = Math.cos(S.ln), hip = [S.hx, S.hy], sh = [S.hx + sl * 31, S.hy - cl * 31], na = S.ln + S.nk * .35;
  const head = [sh[0] + Math.sin(na) * 11.5 + 1.5, sh[1] - Math.cos(na) * 11.5], hd = [sh[0] + Math.cos(S.ga) * S.gr, sh[1] + 3 + Math.sin(S.ga) * S.gr], hb = [sh[0] + S.bx, sh[1] + S.by], fL = [S.flx, S.fly], fR = [S.frx, S.fry];
  hb[0] = lerp(hb[0], hd[0] - Math.cos(S.sa) * SW_FAR, S.two); hb[1] = lerp(hb[1], hd[1] - Math.sin(S.sa) * SW_FAR, S.two);
  let r = S.rot % TAU; if (r < 1e-4 || r > TAU - 1e-4) r = 0;
  if (r) { const c = Math.cos(r), s = Math.sin(r), cx = S.hx, cy = S.hy - 8; for (const v of [hip, sh, head, hd, hb, fL, fR]) { const x = v[0] - cx, y = v[1] - cy; v[0] = cx + x * c - y * s; v[1] = cy + x * s + y * c; } }
  return { hip, sh, head, fL, fR, swA: angN(S.sa + r), hd, hb, lean: S.ln + r, tw: S.tw, bd: S.bd, two: S.two, pL: S.pl, pR: S.pr, ap: S.ap, nk: S.nk, sq: S.sq, gc: S.gc, en: S.en, ef: S.ef, op: S.op, rot: r, raw: raw || 0 };
}
function heroPose(p) {
  let S, raw = 0;
  switch (p.state) {
    case 'run': S = spRun(p); break;
    case 'jump': case 'fall': S = spAir(p); break;
    case 'dash': S = spDash(p); break;
    case 'guard': S = spGuard(p); break;
    case 'hurt': S = spHurt(p); break;
    case 'cast': S = spCast(p); break;
    case 'dead': S = spDead(p); break;
    case 'atk': S = spAtk(p); raw = clamp(p.st_t / (p.atkN === 5 ? .05 : Math.min(p.atkDur, .6) * .06), 0, 1); break;
    default: S = spIdle(p);
  }
  if (p.landT > 0) { const q = sst(0, 1, p.landT / .14); S.hy += 8 * q; S.bd += .14 * q; S.ln += .08 * q; S.nk += .15 * q; S.sq *= 1 - .09 * q; }
  const po = spPose(S, raw); po.gy = Math.max(0, (GY - p.y) / HSC); return po;
}
const POSE_V = ['hip', 'sh', 'head', 'fL', 'fR', 'hd', 'hb'], POSE_S = ['tw', 'bd', 'two', 'pL', 'pR', 'ap', 'nk', 'sq', 'gc', 'en', 'ef', 'op'];
function blendPose(a, b, k) {
  if (!a || a.two === undefined) return b;
  if (b.raw) k += (1 - k) * b.raw; if (k > .999) return b;
  const o = {};
  for (const n of POSE_V) o[n] = [lerp(a[n][0], b[n][0], k), lerp(a[n][1], b[n][1], k)];
  for (const n of POSE_S) o[n] = lerp(a[n], b[n], k);
  /* hoja: giro normal por el camino corto; si ese camino pasa por la vertical hacia abajo y la punta se hundiría en el suelo,
     la hoja gira en escorzo (hacia cámara): se mezcla como vector y se acorta (sl) en vez de atravesar el suelo */
  const sa = a.sl === undefined ? 1 : a.sl, d = angN(b.swA - a.swA), q = angN(Math.PI / 2 - a.swA), gy = b.gy || 0;
  if (sa < .999 || (((d > 0 && q > .02 && q < d) || (d < 0 && q < -.02 && q > d)) && Math.max(a.hd[1], b.hd[1]) + SW_LEN * .96 > gy + 3)) {
    const vx = lerp(sa * Math.cos(a.swA), Math.cos(b.swA), k), vy = lerp(sa * Math.sin(a.swA), Math.sin(b.swA), k), l = Math.hypot(vx, vy);
    o.swA = l > .02 ? Math.atan2(vy, vx) : b.swA; o.sl = l > .985 ? 1 : Math.max(l, .3);
  } else { o.swA = angN(angLerp(a.swA, b.swA, k)); o.sl = 1; }
  o.gy = gy; o.lean = angLerp(a.lean, b.lean, k); o.rot = angN(angLerp(a.rot, b.rot, k)); o.raw = b.raw; return o;
}
function heroWorld(p, po) {
  const sq = po.sq || 1, kx = p.face * HSC * (2 - sq), ky = HSC * sq, W = (x, y) => [p.x + kx * x, p.y + ky * y];
  const r = po.rot || 0, c = Math.cos(r), s = Math.sin(r), off = (b, x, y) => W(b[0] + x * c - y * s, b[1] + x * s + y * c);
  return { base: W(po.hd[0], po.hd[1]), tip: W(po.hd[0] + Math.cos(po.swA) * SW_LEN * (po.sl || 1), po.hd[1] + Math.sin(po.swA) * SW_LEN * (po.sl || 1)), neck: off(po.sh, -4, -5), cape: off(po.sh, -6, 1), hair: off(po.head, -8.5, 3) };
}
function chainStep(ch, ax, ay, dt, wind, len) {
  ch[0].x = ax; ch[0].y = ay;
  for (let i = 1; i < ch.length; i++) { const p = ch[i], vx = (p.x - p.px) * .9, vy = (p.y - p.py) * .9; p.px = p.x; p.py = p.y; p.x += vx + wind * dt + Math.sin(i * .9 + ay * .02 + ax * .01) * .15; p.y += vy + 420 * dt * dt + .6; }
  /* la trenza y la bufanda chocan con la nuca y la espalda (plano inclinado): nunca cruzan por delante de la cara */
  const f = typeof P !== 'undefined' && P && (ch === P.hair || ch === P.scarf) ? P.face : 0;
  for (let k = 0; k < 2; k++) for (let i = 1; i < ch.length; i++) { const a = ch[i - 1], b = ch[i]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; b.x = a.x + dx / d * len; b.y = a.y + dy / d * len; if (f) { const e = (b.x - ax) * f - 1.5 + i * 1.6; if (e > 0) b.x -= e * f; } }
}
/* cinta sobre una cadena (bufanda, punta de la trenza): contorno uniforme y tonos de borde duro (sombra abajo-izquierda, brillo arriba-derecha); sin desenfoque.
   fork = 1 termina en cola de golondrina; 0 termina en punta */
function drawTail(ctx, pts, w0, w1, cols, ol, fork) {
  pts = chaikin(pts, 2);
  const m = pts.length, L = [], R = [];
  for (let i = 0; i < m; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, t = i / (m - 1), w = lerp(w0, w1, Math.pow(t, 1.25)) * .5; L.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); R.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]); }
  const e = pts[m - 1], g = pts[Math.max(0, m - 4)], gd = Math.hypot(e[0] - g[0], e[1] - g[1]) || 1, ux = (e[0] - g[0]) / gd, uy = (e[1] - g[1]) / gd, k = fork ? w1 * 1.5 : w1 * 1.7;
  const path = () => { ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < m; i++) ctx.lineTo(L[i][0], L[i][1]);
    if (fork) { ctx.lineTo(L[m - 1][0] + ux * k, L[m - 1][1] + uy * k); ctx.lineTo(e[0] - ux * k * .2, e[1] - uy * k * .2); ctx.lineTo(R[m - 1][0] + ux * k, R[m - 1][1] + uy * k); } else ctx.lineTo(e[0] + ux * k, e[1] + uy * k);
    for (let i = m - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); };
  ctx.lineJoin = 'round'; path(); ctx.strokeStyle = '#1b1024'; ctx.lineWidth = ol * 2; ctx.stroke(); ctx.fillStyle = cols[0]; ctx.fill();
  ctx.save(); ctx.clip(); const s1 = w0 * .2, s2 = w0 * .62;
  ctx.translate(s1 * .7, -s1); path(); ctx.fillStyle = cols[1]; ctx.fill();
  if (cols[2]) { ctx.translate(s2 * .7 - s1 * .7, -s2 + s1); path(); ctx.fillStyle = cols[2]; ctx.fill(); }
  ctx.restore();
}
/* trenza: gajos alternos solapados (de la punta a la raíz), broche dorado y mechón final */
function drawBraid(ctx, ch, n) {
  const pts = []; for (let i = 0; i < n; i++) pts.push([ch[i].x, ch[i].y]);
  const P = chaikin(pts.slice(0, n - 2), 2), m = P.length, acc = [0]; for (let i = 1; i < m; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const len = acc[m - 1], at = d => { let i = 1; while (i < m - 1 && acc[i] < d) i++; const k = clamp((d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1), 0, 1), a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  /* mechón final */
  drawTail(ctx, [P[m - 1], pts[n - 2], pts[n - 1]], 6.4, 2.2, ['#9c95c6', '#eeebfa'], 1.1, 0);
  const st = 4.7, cnt = Math.max(2, Math.floor(len / st)), lobe = (q, j, k) => {
    const sd = j % 2 ? 1 : -1, w = lerp(8.6, 6.6, k), cx = q[0] - q[3] * sd * w * .17, cy = q[1] + q[2] * sd * w * .17, a = Math.atan2(q[3], q[2]) + sd * .62;
    ctx.fillStyle = '#1b1024'; ctx.beginPath(); ctx.ellipse(cx, cy, st * .98 + 1.1, w * .34 + 1.1, a, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a8a1d0'; ctx.beginPath(); ctx.ellipse(cx, cy, st * .98, w * .34, a, 0, TAU); ctx.fill();
    ctx.fillStyle = '#eeebfa'; ctx.beginPath(); ctx.ellipse(cx + .55, cy - .8, st * .86, w * .27, a, 0, TAU); ctx.fill();
  };
  for (let j = cnt; j >= 0; j--) lobe(at(Math.min(len, j * st)), j, j / cnt);
  /* broche */
  const q = at(len - .5), nx = -q[3], ny = q[2];
  ctx.lineCap = 'round'; ctx.strokeStyle = '#1b1024'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(q[0] - nx * 3.3, q[1] - ny * 3.3); ctx.lineTo(q[0] + nx * 3.3, q[1] + ny * 3.3); ctx.stroke();
  ctx.strokeStyle = '#d9992c'; ctx.lineWidth = 3.6; ctx.stroke(); ctx.strokeStyle = '#f6c954'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(q[0] - nx * 3.3 + .5, q[1] - ny * 3.3 - .7); ctx.lineTo(q[0] + nx * 3.3 + .5, q[1] + ny * 3.3 - .7); ctx.stroke();
}
function seg(ctx, pts, w, col, out) {
  for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? col : out; ctx.lineWidth = k ? w : w + 3; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
}
function bone(ctx, sp, ax, ay, bx, by) { ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); blit(ctx, sp); ctx.restore(); }
function drawCape(ctx, ch, f) {
  const P = chaikin(ch.map(p => [p.x, p.y]), 2), n = P.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, t = i / (n - 1), w = lerp(7, 21, Math.pow(t, .8)) * (1 + Math.sin(t * 9 + ch[ch.length - 1].x * .02) * .05); L.push([P[i][0] - dy / d * w, P[i][1] + dx / d * w]); R.push([P[i][0] + dy / d * w, P[i][1] - dx / d * w]); }
  /* dobladillo en dos picos, en la dirección del último tramo */
  const e = P[n - 1], g = P[n - 4], gd = Math.hypot(e[0] - g[0], e[1] - g[1]) || 1, ex = (e[0] - g[0]) / gd * 8.5, ey = (e[1] - g[1]) / gd * 8.5, l = L[n - 1], r = R[n - 1], mx = (l[0] + r[0]) / 2, my = (l[1] + r[1]) / 2;
  const hem = [[lerp(l[0], mx, .5) + ex, lerp(l[1], my, .5) + ey], [mx, my], [lerp(r[0], mx, .5) + ex, lerp(r[1], my, .5) + ey]];
  const path = () => { ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]); for (const h of hem) ctx.lineTo(h[0], h[1]); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); };
  ctx.lineJoin = 'round'; path(); ctx.strokeStyle = '#1b1024'; ctx.lineWidth = 3.2; ctx.stroke();
  const gr = ctx.createLinearGradient(P[0][0], P[0][1], e[0], e[1]); gr.addColorStop(0, '#3a66b4'); gr.addColorStop(.5, '#22408a'); gr.addColorStop(1, '#101c48'); ctx.fillStyle = gr; ctx.fill();
  ctx.save(); ctx.clip();
  for (let k = 0; k < 3; k++) { const t = .25 + k * .25; ctx.strokeStyle = k % 2 ? 'rgba(120,170,255,.28)' : 'rgba(6,10,40,.4)'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < n; i++) { const px = lerp(L[i][0], R[i][0], t), py = lerp(L[i][1], R[i][1], t); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
  ctx.strokeStyle = '#f6c954'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(l[0], l[1]); for (const h of hem) ctx.lineTo(h[0], h[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
  ctx.restore();
}

/* ---------- rig de cuerpo completo: columna de 2 segmentos, hombros/caderas con torsión, IK de 2 huesos, resortes ---------- */
const ARM1 = 16, ARM2 = 14.5, LEG1 = 29, LEG2 = 26, ANK = 5, SPN = 11.5, HAND_W = 2.8;
function limbIK(ax, ay, tx, ty, l1, l2, dir, lo, hi, smax) {
  const dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || .001, dc = clamp(d, lo, (l1 + l2) * hi), s = clamp(d / dc, .6, smax), a = Math.atan2(dy, dx);
  const c = Math.acos(clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1));
  return { jx: ax + Math.cos(a + c * dir) * l1 * s, jy: ay + Math.sin(a + c * dir) * l1 * s, ex: ax + Math.cos(a) * dc * s, ey: ay + Math.sin(a) * dc * s, a, s };
}
/* codo con giro explícito s en [-1,1]: pasa de un lado a otro de forma continua (escorzo), nunca de golpe */
function armIK(sx, sy, tx, ty, s) {
  const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || .001, ux = dx / d, uy = dy / d, st = clamp(d / ((ARM1 + ARM2) * .975), 1, 1.12), l1 = ARM1 * st, l2 = ARM2 * st, dc = clamp(d, 8.5, (l1 + l2) * .999);
  const ca = clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1), sn = Math.sqrt(1 - ca * ca);
  return { jx: sx + (ux * ca - uy * sn * s) * l1, jy: sy + (uy * ca + ux * sn * s) * l1, a: Math.atan2(dy, dx), s };
}
/* resorte amortiguado que hereda la velocidad del objetivo: sólo reacciona a aceleraciones (inercia) */
function rigSpring(R, k, target, w, z, dt, snap) {
  const v = k + 'v', q = k + 't';
  if (snap || R[k] === undefined) { R[k] = target; R[v] = 0; R[q] = target; return; }
  if (dt <= 0) return;
  const tv = (target - R[q]) / dt; R[q] = target; const n = 2, h = dt / n;
  for (let i = 0; i < n; i++) { R[v] += (w * w * (target - R[k]) - 2 * z * w * (R[v] - tv)) * h; R[k] += R[v] * h; }
}
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); };
function heroRig(p, po) {
  const f = p.face, { hip, sh, fL, fR, hd, hb, swA, lean } = po, tw = po.tw || 0, bd = po.bd || 0, rot = po.rot || 0, two = po.two === undefined ? 1 : po.two, cr = Math.cos(rot), sr = Math.sin(rot);
  let R = p._rig; const key = p.state + '|' + p.atkN + '|' + p.st_t;
  let dt = R ? p.time - R.t : -1; const snap = !R || dt > .12 || dt < 0 || (dt === 0 && R.key !== key);
  if (!R) R = p._rig = {}; R.t = p.time; R.key = key; dt = clamp(dt, 0, .034);
  /* columna */
  const a0 = lean - bd, wx = hip[0] + Math.sin(a0) * SPN, wy = hip[1] - Math.cos(a0) * SPN, a1 = Math.atan2(sh[0] - wx, wy - sh[1]), cl = Math.hypot(sh[0] - wx, sh[1] - wy);
  const ux = Math.sin(a1), uy = -Math.cos(a1), fx = Math.cos(a1), fy = Math.sin(a1), pt = (xo, yo) => [sh[0] + fx * xo - ux * yo, sh[1] + fy * xo - uy * yo];
  /* inercia: pecho, cadera, cabeza y ángulo del pecho */
  const X = p.x / HSC, Y = p.y / HSC;
  if (!snap && Math.abs(R.cx - (X + f * sh[0])) > 60) { for (const k of ['cx', 'cy', 'hx', 'hy', 'kx', 'ky', 'ca']) R[k] = undefined; }
  if (!snap && R.ca !== undefined && Math.abs(R.ca - a1) > 2) { R.ca = undefined; }
  rigSpring(R, 'cx', X + f * sh[0], 20, .5, dt, snap); rigSpring(R, 'cy', Y + sh[1], 20, .5, dt, snap);
  rigSpring(R, 'hx', X + f * hip[0], 16, .42, dt, snap); rigSpring(R, 'hy', Y + hip[1], 16, .42, dt, snap);
  rigSpring(R, 'kx', X + f * po.head[0], 13, .36, dt, snap); rigSpring(R, 'ky', Y + po.head[1], 13, .36, dt, snap);
  rigSpring(R, 'ca', a1, 15, .34, dt, snap);
  const lg = { x: clamp((R.cx - X - f * sh[0]) * f, -7, 7), y: clamp(R.cy - Y - sh[1], -7, 7), a: clamp(R.ca - a1, -.6, .6), hx: clamp((R.hx - X - f * hip[0]) * f, -7, 7), hy: clamp(R.hy - Y - hip[1], -7, 7), kx: clamp((R.kx - X - f * po.head[0]) * f, -8, 8), ky: clamp(R.ky - Y - po.head[1], -8, 8) };
  /* brazos: la mano se alinea con la empuñadura (muñeca perpendicular al mango, del lado del antebrazo) y el antebrazo llega a la muñeca */
  const dx = Math.cos(swA), dy = Math.sin(swA);
  const G1 = [hd[0], hd[1]], G2 = [lerp(hb[0], hd[0] - dx * SW_FAR * (po.sl || 1), two), lerp(hb[1], hd[1] - dy * SW_FAR * (po.sl || 1), two)];
  const arm = (S, G, on, pk, sw) => {
    let vx = S[0] - G[0], vy = S[1] - G[1]; const vd = Math.hypot(vx, vy) || 1; vx /= vd; vy /= vd;
    const c = -vx * dy + vy * dx, a = vx * dx + vy * dy; let gx = -dy * c * 3 + dx * a, gy = dx * c * 3 + dy * a; const gd = Math.hypot(gx, gy) || 1;
    let qx = lerp(vx, gx / gd, on), qy = lerp(vy, gy / gd, on); const qd = Math.hypot(qx, qy) || 1; qx /= qd; qy /= qd;
    const Wx = G[0] + qx * HAND_W, Wy = G[1] + qy * HAND_W, hr = Math.atan2(qy, qx) + Math.PI / 2, hm = on > .5 && Math.cos(hr) * dx + Math.sin(hr) * dy < 0 ? -1 : 1;
    let sx = S[0], sy = S[1]; const ex = Wx - sx, ey = Wy - sy, d = Math.hypot(ex, ey) || 1, L = (ARM1 + ARM2) * .975;
    if (d > L) { const m = Math.min(d - L, 3.2); sx += ex / d * m; sy += ey / d * m; }
    const k = armIK(sx, sy, Wx, Wy, sw), mx = (sx + Wx) / 2, my = (sy + Wy) / 2, cx = k.jx - mx - Math.sin(k.a) * .02, cy = k.jy - my + Math.cos(k.a) * .02;
    const ua = Math.atan2(k.jy - sy, k.jx - sx) - Math.PI / 2, rel = ua - a1, lift = Math.max(0, -Math.cos(rel)), up = 1.4 + lift * 1.8 - clamp(lg.y * .45, -1.4, 2);
    return { sx, sy, jx: k.jx, jy: k.jy, wx: Wx, wy: Wy, gx: G[0], gy: G[1], cr: Math.atan2(cy, cx) - Math.PI / 2, hr, hm,
      px: sx + ux * up + fx * pk * .6, py: sy + uy * up + fy * pk * .6, pr: a1 + .5 * Math.sin(rel) + clamp(lg.a * .9 - lg.x * .05, -.4, .4) };
  };
  const aN = arm(pt(-5 + 7.5 * tw, 3.2), G1, 1, -1, clamp(po.en === undefined ? 1 : po.en, -1, 1)), aF = arm(pt(5 - 7.5 * tw, 3.6), G2, two, 1, clamp(po.ef === undefined ? 1 : po.ef, -1, 1));
  /* piernas: caderas contra-rotan respecto de los hombros; el pie rueda sobre el talón o sobre la punta */
  const dead = p.state === 'dead';
  const leg = (ho, F, pit) => {
    const hx = hip[0] + ho * cr, hy = hip[1] + ho * sr, pv = pit >= 0 ? 8 : -4, c = Math.cos(pit), s = Math.sin(pit), lx = pv + (-pv) * c + ANK * s, ly = (-pv) * s - ANK * c;
    const ax = F[0] + lx * cr - ly * sr, ay = F[1] + lx * sr + ly * cr, k = limbIK(hx, hy, ax, ay, LEG1, LEG2, -1, 16, .985, 1.03);
    const sa = angN(Math.atan2(k.ey - k.jy, k.ex - k.jx) - Math.PI / 2 - rot), air = (dead || rot ? 1 : clamp(-F[1] / 7, 0, 1)) * (po.ap === undefined ? 1 : po.ap);
    return { hx, hy, kx: k.jx, ky: k.jy, ax: k.ex, ay: k.ey, fr: rot + pit + air * (sa * .75 + .24) };
  };
  const lN = leg(3 - tw * 1.6, fR, po.pR || 0), lF = leg(-3 + tw * 1.6, fL, po.pL || 0);
  /* cabeza y cara: si el brazo cercano cruza la cara, pasa por detrás de la cabeza (fundido continuo, sin salto de capa) */
  const hr = (dead ? (lean - rot) * .42 + .5 : (lean - rot) * .26) + rot + (po.nk || 0), fcx = po.head[0] + Math.cos(hr) * 4 - Math.sin(hr) * 1, fcy = po.head[1] + Math.sin(hr) * 4 + Math.cos(hr) * 1;
  const fd = Math.min(segDist(fcx, fcy, aN.sx, aN.sy, aN.jx, aN.jy), segDist(fcx, fcy, aN.jx, aN.jy, aN.wx, aN.wy)), hi = clamp((11.5 - fd) / 2.5, 0, 1);
  return { a0, a1, wx, wy, cl, ux, uy, fx, fy, tw, aN, aF, lN, lF, lg, two, hr, hi, rot };
}
function drawHero(ctx, p, po) {
  const f = p.face, HS = heroSprites(), sq = po.sq || 1;
  if (p.cape && p.cape.length) drawCape(ctx, p.cape, f);
  drawTail(ctx, p.scarf.map(q => [q.x, q.y]), 5.2, 4.4, ['#128f96', '#34e0cc', '#b6fff2'], 1.1, 1);
  drawBraid(ctx, p.hair, Math.min(p.hair.length, 10));
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(f * HSC * (2 - sq), HSC * sq); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const A0 = p.inv > 0 && p.state !== 'dash' && p.state !== 'dead' && Math.floor(p.time * 28) % 2 ? .5 : 1; ctx.globalAlpha = A0;
  const { hip, sh, head, hd, swA } = po, R = heroRig(p, po), { aN, aF, lN, lF, lg, rot } = R, sw = Math.sin(p.time * 5 + p.x * .03) * 2.5 - clamp(Math.abs(p.vx) / 60, 0, 6);
  const part = (sp, x, y, r, sx, sy) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); if (sx !== undefined) ctx.scale(sx, sy); blit(ctx, sp); ctx.restore(); };
  const limb = (sp, ax, ay, bx, by, L) => { ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); ctx.scale(1, clamp(Math.hypot(bx - ax, by - ay) / L, .5, 1.2)); blit(ctx, sp); ctx.restore(); };
  const upper = (A, D) => limb(HS['arm' + D], A.sx, A.sy, A.jx, A.jy, ARM1);
  const foreA = (A, D) => { limb(HS['fore' + D], A.jx, A.jy, A.wx, A.wy, ARM2); part(HS['couter' + D], A.jx, A.jy, A.cr, D ? .82 : .95, D ? .82 : .95); };
  const open = (po.op || 0) > .5 && R.two < .5;
  const handA = (A, D) => D && open ? part(HS.palmD, A.gx, A.gy, A.hr - 1.15) : part(HS['hand' + D], A.gx, A.gy, A.hr, A.hm, 1);
  const legD = (Lg, D) => { limb(HS['thigh' + D], Lg.hx, Lg.hy, Lg.kx, Lg.ky, LEG1); part(HS['foot' + D], Lg.ax, Lg.ay, Lg.fr); limb(HS['shin' + D], Lg.kx, Lg.ky, Lg.ax, Lg.ay, LEG2); };
  /* brazo lejano completo detrás del torso; cuando agarra la espada, antebrazo y mano se repiten por delante con un fundido */
  const fa = sst(.2, .8, R.two);
  upper(aF, 'D'); foreA(aF, 'D'); handA(aF, 'D'); part(HS.pauldD, aF.px, aF.py, aF.pr, .76, .76);
  legD(lF, 'D');
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(rot); ctx.translate(-hip[0], -hip[1]);
  const flap = (x0, x1, tx, ty, c0, c1) => { ctx.fillStyle = '#1b1024'; ctx.beginPath(); ctx.moveTo(hip[0] + x0 - 1, hip[1] - 2); ctx.lineTo(hip[0] + tx - 2, hip[1] + ty + 1.5); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9 + 1.5, hip[1] + ty - 3); ctx.lineTo(hip[0] + x1 + 1, hip[1] - 2); ctx.fill();
    const g = ctx.createLinearGradient(0, hip[1] - 2, 0, hip[1] + ty); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hip[0] + x0, hip[1] - 2); ctx.lineTo(hip[0] + tx, hip[1] + ty); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9, hip[1] + ty - 4); ctx.lineTo(hip[0] + x1, hip[1] - 2); ctx.fill();
    ctx.strokeStyle = '#f6c954'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(hip[0] + tx, hip[1] + ty); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9, hip[1] + ty - 4); ctx.stroke(); };
  const fl = sw + lg.hx * .9;
  flap(-8, 1, -18 + fl, 25, '#22386a', '#12203f'); ctx.restore();
  legD(lN, '');
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(rot); ctx.translate(-hip[0], -hip[1]); flap(-7, 3, -13 + fl, 19, '#2c4c8a', '#182a54'); ctx.restore();
  /* pelvis, faldones (resorte), pecho, manto (resorte) */
  part(HS.pelvis, hip[0], hip[1], R.a0);
  const tj = clamp(-lg.hx * .075, -.5, .5), tb = clamp(lg.hy * .05, -.25, .3), ta = angN(R.a0 - rot) * .5 + rot, kr = Math.cos(rot), ks = Math.sin(rot);
  part(HS.tasset, lN.hx + 1.4 * kr + ks, lN.hy + 1.4 * ks - kr, ta + .1 - sw * .035 - Math.atan2((lN.kx - lN.hx) * kr + (lN.ky - lN.hy) * ks, 26) * .7 + tj - tb);
  part(HS.tasset, lF.hx - .8 * kr + ks, lF.hy - .8 * ks - kr, ta + .22 - sw * .05 + tj * 1.2 + tb, .86, .9);
  ctx.save(); ctx.translate(R.wx, R.wy); ctx.rotate(R.a1); ctx.scale(1 + Math.abs(R.tw) * .07, R.cl / (31 - SPN)); ctx.translate(0, SPN); blit(ctx, HS.chest); ctx.restore();
  ctx.save(); ctx.translate(sh[0] + lg.x * .28, sh[1] + lg.y * .3); ctx.rotate(R.a1 + clamp(lg.a * .55 - lg.x * .025, -.3, .3)); ctx.scale(1 - lg.y * .012, 1 + lg.y * .02); ctx.translate(0, 31); blit(ctx, HS.mantle); ctx.restore();
  if (fa > 0) { ctx.globalAlpha = A0 * fa; foreA(aF, 'D'); ctx.globalAlpha = A0; }
  if (R.hi > 0) { upper(aN, ''); foreA(aN, ''); }
  ctx.save(); ctx.translate(head[0], head[1]); ctx.rotate(R.hr); ctx.scale(.72, .72);
  ctx.save(); ctx.translate(-10.5, 9); ctx.rotate(clamp(-lg.kx * .09 + lg.ky * .03, -.7, .7) + .15 - (R.hr - rot)); blit(ctx, HS.lock); ctx.restore();
  blit(ctx, (p.time % 3.6 < .11 || p.state === 'hurt' || p.state === 'dead') ? HS.headB : HS.head); ctx.restore();
  /* espada: en los golpes no se dibuja por debajo del suelo (queda clavada) */
  ctx.save(); const gc = po.gc || 0; if (gc > .02) { ctx.beginPath(); ctx.rect(-600, -600, 1200, 600 + (GY - p.y) / (HSC * sq) + 3.5 + (1 - gc) * (1 - gc) * 170); ctx.clip(); }
  ctx.translate(hd[0], hd[1]); ctx.rotate(swA); ctx.scale(po.sl || 1, Math.sin(swA) + Math.cos(swA) < 0 ? -1 : 1); const act = p.state === 'atk' || p.counterT > 0; ctx.shadowColor = p.counterT > 0 ? '#ffd870' : '#9fe8ff'; ctx.shadowBlur = act ? 18 : 7; blit(ctx, p.counterT > 0 ? HS.swordG : HS.sword); ctx.restore();
  /* manos por delante de la empuñadura; brazo cercano por delante de todo */
  if (fa > 0) { ctx.globalAlpha = A0 * fa; handA(aF, 'D'); ctx.globalAlpha = A0; }
  if (R.hi < 1) { ctx.globalAlpha = A0 * (1 - R.hi); upper(aN, ''); foreA(aN, ''); ctx.globalAlpha = A0; }
  handA(aN, ''); part(HS.pauld, aN.px, aN.py, aN.pr, .82, .82);
  if (p.state === 'guard') { const a = clamp(1 - p.st_t / .25, 0, 1); ctx.strokeStyle = `rgba(160,240,255,${.35 + a * .65})`; ctx.lineWidth = 2 + a * 3; ctx.shadowColor = '#8ff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(8, -54, 48 + a * 8, -1.25, 1.25); ctx.stroke(); ctx.shadowBlur = 0; }
  ctx.restore();
}
