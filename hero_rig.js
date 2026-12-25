'use strict';
/* ===== Heroína: esqueleto, poses clave, IK y dibujo =====
   Convenciones (unidades locales, antes de HSC): mira hacia +x, y hacia abajo, suelo en y=0.
   Ángulos: 0 = adelante, PI/2 = abajo, -PI/2 = arriba, PI = atrás (crecen en sentido horario en pantalla).
   Armas (contrato con hero_sprites.js y moves.js):
   · espadón (S.sword / S.swordG): origen = centro del agarre de la mano cercana, mango sobre -x (la mano lejana va en x=-17), punta en x=+98,
     lomo en -y y filo en +y. Se dibuja a escala SS; en reposo va ARRASTRADO: manos altas delante del pecho, pomo hacia delante y la hoja
     pasa la cadera y descansa de filo en el suelo detrás de ella.
   · seax gemelos (S.seax / S.seaxD): origen = centro del agarre, punta en x=+36; uno en cada mano en los golpes ligeros (el espadón cuelga
     en diagonal a la espalda mientras tanto). wm = 0 espadón en las manos · 1 seax fuera. */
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

/* ---------- armas: escala, silueta del espadón y contacto con el suelo ---------- */
/* tinta y paleta de las piezas que pinta el rig (capa, bufanda, trenza, faldones, fajín): mismas que hero_sprites.js */
const INK = 'rgba(24,14,38,.8)', R_GOLD = '#d0ab62', R_GOLDD = '#a68040', R_TEAL = ['#2f7c7e', '#5fb3aa', '#a6d6cb'], R_IND = ['#3b4682', '#272e5e', '#1a1f47'];
const SWA_L = 8 * TAU, SS = 1.3, SW_LEN = 98 * SS, SW_FAR = 17 * SS, KS = 1.15, SX_LEN = 36 * KS, SB = .74, SBW = .3;
const edS = e => (e < 0 ? -1 : 1) * Math.max(Math.abs(e), .24);          /* giro de la hoja sobre su eje: ±1 de plano, pasa de canto (fina) entre medias */
/* contorno del espadón en unidades del sprite (puntos del filo y del lomo), medido una vez sobre el propio sprite para que la hoja apoye exacta en el suelo */
const SWP0 = [[34, 18], [60, 18], [92, 17], [99, 3], [90, -10], [78, -20], [40, -20]];
let _SWP = SWP0, _SWPs = null;
function swProf() {
  let s = null; try { s = heroSprites().sword; } catch (e) { }
  if (!s || !s.c || s === _SWPs) return _SWP;
  _SWPs = s; _SWP = SWP0;
  try {
    const w = s.c.width, h = s.c.height, d = s.c.getContext('2d').getImageData(0, 0, w, h).data, P = [];
    for (let x = 34; x <= 100; x += 3) { const px = Math.round((x - s.ox) * s.r); if (px < 0 || px >= w) continue; let y0 = -1, y1 = -1; for (let y = 0; y < h; y++) if (d[(y * w + px) * 4 + 3] > 60) { if (y0 < 0) y0 = y; y1 = y; } if (y0 >= 0) P.push([x, y1 / s.r + s.oy], [x, y0 / s.r + s.oy]); }
    if (P.length > 8) _SWP = P;
  } catch (e) { }
  return _SWP;
}
/* punto más bajo de la hoja (agarre a la altura gy, ángulo a, canto ed, escala de largo sl) */
function swLowY(gy, a, ed, sl) { const P = swProf(), s = Math.sin(a) * sl, c = Math.cos(a) * edS(ed); let m = -1e9; for (let i = 0; i < P.length; i++) { const y = P[i][0] * s + P[i][1] * c; if (y > m) m = y; } return gy + m * SS; }
/* ángulo con el que la hoja descansa en el suelo (front: apuntando hacia delante; si no, hacia atrás) */
function swRest(gy, ed, front, clear, sl) {
  let lo = front ? -.5 : Math.PI + .5, hi = front ? 1.35 : Math.PI - 1.35;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (swLowY(gy, m, ed, sl || 1) + clear > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
/* escorzo: mayor largo <= sl con el que la hoja no baja del suelo G (la hoja gira hacia cámara en vez de hundirse) */
function swFit(gy, a, ed, sl, G) {
  const P = swProf(), sn = Math.sin(a), c = Math.cos(a) * edS(ed); let s = sl;
  for (let i = 0; i < P.length; i++) { const k = P[i][0] * sn * SS; if (k <= 1) continue; const lim = (G - gy - P[i][1] * c * SS) / k; if (lim < s) s = lim; }
  return Math.max(s, Math.min(sl, .34));
}

/* ---------- poses clave ("spec"): todo son escalares para poder mezclarlas ----------
   hx,hy cadera · ln inclinación del torso · bd curvatura de la espalda · tw torsión de hombros (+ = hombro cercano adelante)
   flx,fly / frx,fry pie lejano / cercano (punto de apoyo de la suela) · pl,pr cabeceo del pie (+ = talón arriba) · ap peso del cabeceo automático en el aire
   sa ángulo del espadón · sl escala de largo (escorzo) · ed canto (-1 = filo abajo cuando apunta atrás; +1 = filo abajo cuando apunta adelante)
   ga,gr agarre de la mano cercana en polares alrededor del hombro · two 1 = mano lejana en el mango · bx,by mano lejana libre (relativa al hombro)
   wm 0 espadón / 1 seax · ka,kb ángulo del seax cercano / lejano · ea,eb canto de cada seax
   lz capa del espadón: 0 = plano medio (el torso y la pierna cercana lo tapan: así va arrastrado) · 1 = por delante de todo
   nk cabeceo de la cabeza · sq estirar/aplastar · rot giro de cuerpo entero · gc 1 = la hoja se recorta a ras de suelo (queda clavada)
   en,ef lado del codo cercano/lejano (+1 atrás/abajo, -1 al otro lado) · op 1 = mano lejana abierta */
const HP0 = { hx: 0, hy: -56, ln: .05, bd: 0, tw: 0, flx: -11, fly: 0, frx: 12, fry: 0, pl: 0, pr: 0, ap: 1, sa: 2.95, sl: 1, ed: -1, ga: 1.9, gr: 18, two: 1, bx: 6, by: 20,
  wm: 0, ka: -.4, kb: .1, ea: 1, eb: 1, lz: 0, nk: 0, sq: 1, rot: 0, gc: 0, en: 1, ef: 1, op: 0 }, HPK = Object.keys(HP0);
const sp = (o, b) => Object.assign({}, b || HP0, o);
function spMix(a, b, k) { const o = {}; for (let i = 0; i < HPK.length; i++) { const n = HPK[i]; o[n] = a[n] + (b[n] - a[n]) * k; } return o; }
const spSh = S => [S.hx + Math.sin(S.ln) * 31, S.hy - Math.cos(S.ln) * 31];
const spGrip = S => { const s = spSh(S); return [s[0] + Math.cos(S.ga) * S.gr, s[1] + 3 + Math.sin(S.ga) * S.gr]; };
/* agarre en un punto relativo al hombro */
const spRel = (S, x, y) => { S.ga = Math.atan2(y - 3, x); S.gr = Math.hypot(x, y - 3); return S; };
/* apoya la hoja en el suelo */
const spRest = (S, front) => { S.sa = swRest(spGrip(S)[1], S.ed, front, .7, S.sl); return S; };

/* curvas por claves con tangentes monótonas (sin rebasar): K = [[t, v1, v2...]] */
const hmT = (a, b) => a * b <= 0 ? 0 : 2 * a * b / (a + b);
function trk(K, u, j) {
  const n = K.length; if (u <= K[0][0]) return K[0][j]; if (u >= K[n - 1][0]) return K[n - 1][j];
  let i = 1; while (K[i][0] < u) i++;
  const t0 = K[i - 1][0], t1 = K[i][0], h = t1 - t0, y0 = K[i - 1][j], y1 = K[i][j], d = (y1 - y0) / h;
  const m0 = i > 1 ? hmT((y0 - K[i - 2][j]) / (t0 - K[i - 2][0]), d) : 0, m1 = i < n - 1 ? hmT(d, (K[i + 1][j] - y1) / (K[i + 1][0] - t1)) : 0;
  const s = (u - t0) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * h * m1;
}
/* lo mismo para poses completas: B = [[t, spec]] */
function mixKeys(B, u) {
  const n = B.length; if (u <= B[0][0]) return sp(null, B[0][1]); if (u >= B[n - 1][0]) return sp(null, B[n - 1][1]);
  let i = 1; while (B[i][0] < u) i++;
  const t0 = B[i - 1][0], t1 = B[i][0], h = t1 - t0, A = B[i - 1][1], C = B[i][1], L = i > 1 ? B[i - 2] : null, R = i < n - 1 ? B[i + 1] : null;
  const s = (u - t0) / h, s2 = s * s, s3 = s2 * s, h00 = 2 * s3 - 3 * s2 + 1, h10 = (s3 - 2 * s2 + s) * h, h01 = -2 * s3 + 3 * s2, h11 = (s3 - s2) * h, o = {};
  for (let q = 0; q < HPK.length; q++) {
    const f = HPK[q], y0 = A[f], y1 = C[f], d = (y1 - y0) / h;
    o[f] = h00 * y0 + h10 * (L ? hmT((y0 - L[1][f]) / (t0 - L[0]), d) : 0) + h01 * y1 + h11 * (R ? hmT(d, (R[1][f] - y1) / (R[0] - t1)) : 0);
  }
  return o;
}

/* ---------- posturas base ---------- */
/* arrastre (reposo): agazapada muy baja, torso volcado, manos altas en el mango delante del pecho, pomo adelante, la hoja descansa detrás */
const idle0 = () => spRest(spRel(sp({ hx: -6, hy: -37, ln: .93, bd: .2, tw: -.28, flx: -22, pl: .5, frx: 17, nk: .06 }), -8, 16));
function spIdleH(p) {
  const t = p.time, br = Math.sin(t * 2.1), b2 = Math.sin(t * 2.1 - 1.1), sw = Math.sin(t * .8 + .6);
  const S = sp({ hx: -6 + sw * 1.1, hy: -37 + br * 1.1, ln: .93 + b2 * .018, bd: .2 + br * .02, tw: -.28 + sw * .03, flx: -22, pl: .5 + sw * .04, frx: 17, nk: .06 + b2 * .025 });
  return spRest(spRel(S, -8 + sw * .5, 16 + b2 * .8));
}
/* carga: muelle cada vez más prieto, la hoja se despega del suelo y tiembla */
const charge0 = () => { const S = sp({ hx: -11, hy: -33, ln: .94, bd: .3, tw: -.72, frx: 13, flx: -27, pl: .3, nk: .08, sa: Math.PI + .3, ed: 1 }, idle0()); return spRel(S, -11, 17); };
function spCharge(p) {
  const c = clamp(p.chargeT || 0, 0, 1), k = sst(0, .7, c), S = spMix(spIdleRec(p), charge0(), k), t = p.time, tr = k * (.35 + .65 * c); S.ed = lerp(S.ed, 1, sst(.12, .3, c));
  S.sa += (Math.sin(t * 61) * .014 + Math.sin(t * 37 + 1) * .01) * tr; S.hx += Math.sin(t * 53) * .45 * tr; S.gr += Math.sin(t * 47) * .5 * tr; S.bd += Math.sin(t * 43) * .012 * tr; S.nk += Math.sin(t * 39) * .012 * tr;
  return S;
}
/* seax fuera: guardia ligera */
const ready0 = () => spRel(sp({ hx: -2, hy: -44, ln: .5, bd: .1, tw: .2, flx: -19, pl: .3, frx: 18, nk: -.06, two: 0, wm: 1, ka: -.5, kb: -.15, bx: 11, by: 19, sa: 2.45 }), 21, 9);
function spReady(p) {
  const t = p.time, br = Math.sin(t * 2.6), b2 = Math.sin(t * 2.6 - 1.1), S = ready0();
  S.hy += br * 1.1; S.ln += b2 * .02; S.bd += br * .02; S.by += b2 * .8; S.gr += b2 * .6; S.ka += b2 * .03; S.kb -= br * .03; return S;
}
/* pie en carrera: fase 0 = contacto de talón; devuelve [x, y, cabeceo]. El apoyo recorre 55.6 u en el 38 % del ciclo = 390 px/s (velocidad de carrera): el pie no patina */
function runFoot(ph) {
  ph -= Math.floor(ph); const ST = .38;
  if (ph < ST) { const k = ph / ST; return [lerp(27, -28.6, k), 0, k < .22 ? lerp(-.34, 0, k / .22) : k > .55 ? Math.pow((k - .55) / .45, 1.5) * .9 : 0]; }
  const k = (ph - ST) / (1 - ST);
  return [lerp(-28.6, 30, sst(0, .88, k)) - 3 * sst(.88, 1, k), -23 * Math.sin(Math.PI * Math.pow(k, .62)), lerp(.9, -.34, sst(.05, .8, k))];
}
/* carrera con el espadón a rastras: el torso tira, la hoja rebota y araña el suelo con retraso respecto de la zancada */
function spRunH(p) {
  const ph = p.runT * 13 / TAU, c1 = Math.cos(ph * TAU), b = Math.cos((ph - .11) * 2 * TAU), n = runFoot(ph), f = runFoot(ph + .5);
  const S = sp({ hx: 2, hy: -47 + 2.6 * b, ln: .76 + .03 * Math.cos((ph - .03) * 2 * TAU), bd: .12 + .03 * b, tw: -.26 - .13 * c1, frx: n[0], fry: n[1], pr: n[2], flx: f[0], fly: f[1], pl: f[2], ap: 0, nk: -.16 - .02 * b, sq: 1 - .02 * b });
  spRest(spRel(S, -7 - 1.6 * c1, 17 + 1.3 * b));
  const k = Math.max(0, Math.sin((ph - .24) * 2 * TAU)); S.sa += .085 * k * k; return S;
}
function spRunL(p) {
  const ph = p.runT * 13 / TAU, c1 = Math.cos(ph * TAU), b = Math.cos((ph - .11) * 2 * TAU), n = runFoot(ph), f = runFoot(ph + .5);
  const S = sp({ hx: 1, hy: -50 + 2.7 * b, ln: .48 + .03 * Math.cos((ph - .03) * 2 * TAU), bd: .1 + .03 * b, tw: -.36 * c1, frx: n[0], fry: n[1], pr: n[2], flx: f[0], fly: f[1], pl: f[2], ap: 0, nk: -.05 - .02 * b, sq: 1 - .02 * b,
    two: 0, wm: 1, bx: 3 + 15 * c1, by: 18 - 3 * c1, ka: 2.4 - .3 * c1, kb: 2.4 + .3 * c1, ea: -1, eb: -1, sa: 2.45 });
  return spRel(S, 1 - 15 * c1, 19 + 3 * c1);
}
const K_UP = spRel(sp({ hy: -57, ln: .2, bd: -.05, tw: -.2, frx: 13, fry: -27, flx: -12, fly: -3, pl: .7, nk: -.12, sa: 2.5 }), -4, 17);
const K_APX = spRel(sp({ hy: -56, ln: .42, bd: .14, tw: -.2, frx: 12, fry: -25, flx: -3, fly: -18, nk: .02, sa: 2.85 }), -5, 17);
const K_DN = spRel(sp({ hy: -56, ln: .14, bd: -.08, tw: -.1, frx: 15, fry: -8, flx: -17, fly: -17, pl: .35, nk: .1, sa: 3.55 }), -3, 15);
function spAirH(p) {
  const v = clamp((p.vy || 0) / 720, -1, 1), S = v < 0 ? spMix(K_APX, K_UP, sst(0, 1, -v)) : spMix(K_APX, K_DN, sst(0, 1, v));
  S.sq = 1 + clamp(Math.abs(p.vy || 0) / 9000, 0, .07); S.sa += Math.sin(p.time * 7) * .025; return S;
}
/* pasa una pose de espadón a "seax fuera" (k): las manos van a (nx,ny) y (fx,fy) relativas al hombro */
function lightOv(S, k, nx, ny, fx, fy, ka, kb, ea, eb) {
  if (!(k > 0)) return S;
  const s = spSh(S), g = spGrip(S), cx = lerp(S.bx, g[0] - Math.cos(S.sa) * SW_FAR * S.sl - s[0], S.two), cy = lerp(S.by, g[1] - Math.sin(S.sa) * SW_FAR * S.sl - s[1], S.two);
  spRel(S, lerp(g[0] - s[0], nx, k), lerp(g[1] - s[1], ny, k)); S.bx = lerp(cx, fx, k); S.by = lerp(cy, fy, k); S.two *= (1 - k) * (1 - k);
  S.wm = k; S.ka = ka; S.kb = kb; S.ea = ea === undefined ? 1 : ea; S.eb = eb === undefined ? 1 : eb; S.sa = lerp(S.sa, 2.45, k); S.op *= 1 - k; return S;
}
function spAir(p, lk) { const S = spAirH(p), v = clamp((p.vy || 0) / 720, -1, 1); return lightOv(S, lk, 15, 11 - 4 * v, 7, 19 - 3 * v, -.5 - .3 * v, .45 - .5 * v); }
function spDash(p, lk) {
  const k = sst(0, .06, p.st_t);
  if (p.solar > 0) return spRel(sp({ hx: 4, hy: -37, ln: .9, bd: .1, tw: .55, frx: 22, fry: -2, flx: -46, fly: -10, pl: .9, sa: .05, ed: 1, lz: 1, nk: -.3, sq: lerp(.9, .95, k) }), 21, 13);
  const S = spRel(sp({ hx: 2, hy: -33, ln: 1.02, bd: .14, tw: -.2, frx: 18, fry: -3, flx: -48, fly: -12, pl: .9, sa: Math.PI + .07, nk: -.25, sq: lerp(.9, .95, k) }), -9, 14);
  return lightOv(S, lk, -13, 13, -9, 18, 2.95, 3.1, -1, -1);
}
/* guardia: clava la losa delante, de punta, y se cubre detrás empujándola con el hombro y la palma */
const guard0 = () => spRel(sp({ hx: -3, hy: -43, ln: .5, bd: .12, tw: .35, frx: 21, flx: -20, pl: .3, nk: -.05, two: 0, op: 1, bx: 6, by: 20, sa: 1.62, sl: .72, ed: -1, gc: 1, lz: 1 }), 27, 6);
function spGuard(p, lk) {
  const k = 1 - sst(0, .14, p.st_t), br = Math.sin(p.time * 2.3) * .5, S = guard0();
  S.hx += 3 * k; S.hy += br + 2 * k; S.ln += .08 * k; S.gr += 1.5 * k; S.sa -= .1 * k;
  return lightOv(S, lk, 21, 5, 23, 9, -1.2, -1.95);
}
const K_HURT1 = spRel(sp({ hx: -4, hy: -55, ln: -.5, bd: -.3, tw: -.3, frx: 22, fry: -12, flx: 8, fly: -6, sa: 2.45, two: 0, bx: 19, by: -9, nk: -.5, sq: 1.04 }), -10, 15);
const K_HURT2 = spRel(sp({ hx: -2, hy: -54, ln: .25, bd: .3, tw: -.15, frx: 14, fry: -14, flx: -8, fly: -8, sa: 2.8, two: 0, bx: 17, by: 14, nk: .3 }), -6, 16);
function spHurt(p, lk) { return lightOv(spMix(K_HURT1, K_HURT2, sst(.07, .34, p.st_t)), lk, 8, 15, 14, 8, 2.2, .6, -1, 1); }
const K_CAST0 = spRel(sp({ hx: -5, hy: -42, ln: .5, bd: .1, tw: .2, frx: 16, flx: -20, pl: .4, two: 0, bx: 4, by: 20, sa: 2.95 }), -8, 17);
const K_CAST1 = spRel(sp({ hx: 5, hy: -42, ln: .55, bd: 0, tw: -.8, frx: 25, flx: -24, pl: .5, two: 0, bx: 36, by: 0, nk: -.08, op: 1, sa: 2.95 }), -12, 17);
function spCast(p, lk) {
  const t = p.st_t, k = sst(.07, .16, t), o = Math.sin(clamp((t - .16) / .12, 0, 1) * Math.PI) * .12, S = spMix(K_CAST0, K_CAST1, k - o); S.by += 7 * Math.sin(Math.PI * k);
  if (lk > 0) lightOv(S, lk, -8, 16, S.bx, S.by, 2.6, lerp(.3, -1.3, S.op), -1, 1); else spRest(S);
  return S;
}
const K_DEAD0 = spRel(sp({ hx: -4, hy: -52, ln: -.3, bd: -.2, tw: -.2, frx: 10, flx: -12, two: 0, bx: 12, by: 16, nk: -.4, sa: 2.7 }), -8, 16);
const K_DEAD1 = spRel(sp({ hx: -8, hy: -29, ln: .3, bd: .3, frx: -2, flx: -24, two: 0, bx: 12, by: 22, nk: .5, sa: 2.9 }), -6, 17);
const K_DEAD2 = spRel(sp({ hx: -10, hy: -9, ln: 1.47, bd: 0, flx: -50, fly: -1, frx: -41, fry: -3, sa: 3.1, ed: -.24, two: 0, bx: 10, by: 9, nk: .3 }), -21, 5);
function spDead(p, lk) {
  const t = p.st_t, S = t < .3 ? spMix(K_DEAD0, K_DEAD1, sst(.05, .3, t)) : spMix(K_DEAD1, K_DEAD2, sst(.3, .62, t));
  if (!(lk > 0)) return spRest(S);
  return lightOv(S, lk, lerp(4, 22, sst(.3, .62, t)), lerp(18, 6, sst(.3, .62, t)), 12, lerp(18, 9, sst(.3, .62, t)), lerp(1.2, .1, sst(.3, .62, t)), .3);
}

/* ---------- movimientos (tabla MOVES): cada uno es una línea de tiempo en u = st_t/atkDur, con los tiempos sacados de la ventana de golpe hit=[h0,h1]
   B = claves del cuerpo · N / F = camino de la mano cercana / lejana (relativo al hombro) · W = espadón [t, ángulo, largo, canto]
   KA / KB = seax cercano / lejano [t, ángulo, canto] · GC = hoja clavada.  Pesados: la cadera manda, la losa se retrasa y luego azota.  ---------- */
const MVB = {
  /* 1 · L1: corte diagonal con la hoja derecha (cercana) */
  1(h0, h1) {
    const A = ready0(), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5);
    const W = sp({ hx: -4, hy: -45, ln: .42, tw: -.32, frx: 16 }, A), F = sp({ hx: 8, hy: -42, ln: .68, bd: .14, tw: .62, frx: 28, flx: -22, pl: .55, nk: .04 }, A), E = sp({ hx: 6, hy: -43, ln: .6, bd: .1, tw: .48, frx: 26, flx: -21, pl: .45 }, A);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], N: [[0, 21, 9], [tW, 1, 5], [lerp(tW, tF, .5), 25, 2], [tF, 28, 11], [1, 26, 13]], F: [[0, 11, 19], [tW, 15, 13], [tF, -1, 20], [1, 0, 20]],
      KA: [[0, -.5, 1], [tW, -2.0, 1], [tF, .7, 1], [tS, .98, 1], [1, .85, 1]], KB: [[0, -.15, 1], [tW, -.3, 1], [tF, .6, 1], [1, .8, 1]] };
  },
  /* 2 · L2: revés ascendente con la hoja izquierda (lejana) */
  2(h0, h1) {
    const A = mvEnd(1), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5);
    const W = sp({ hx: 4, hy: -43, ln: .62, tw: .72 }, A), F = sp({ hx: 9, hy: -47, ln: .36, bd: -.04, tw: -.55, frx: 27, flx: -19, pl: .5, nk: -.1 }, A), E = sp({ hx: 8, hy: -46, ln: .4, tw: -.45 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], N: [[0, 26, 13], [tW, 22, 14], [tF, -3, 17], [1, -4, 17]], F: [[0, 0, 20], [tW, 2, 19], [lerp(tW, tF, .5), 22, 16], [tF, 30, 1], [1, 29, -1]],
      KA: [[0, .85, 1], [tW, .95, 1], [tF, 2.5, -1], [1, 2.6, -1]], KB: [[0, .8, 1], [tW, 2.3, -1], [tF, -.45, -1], [tS, -.78, -1], [1, -.65, -1]] };
  },
  /* 3 · L3: estocada doble avanzando */
  3(h0, h1) {
    const A = mvEnd(2), R = ready0(), tW = h0 * .8, tF = lerp(h0, h1, .6), tS = lerp(h1, 1, .4);
    const W = sp({ hx: -4, hy: -43, ln: .5, bd: .16, tw: 0, frx: 19, flx: -20, pl: .3 }, R), F = sp({ hx: 16, hy: -39, ln: .88, bd: .06, tw: .25, frx: 38, flx: -32, pl: .85, nk: -.22 }, R), E = sp({ hx: 13, hy: -40, ln: .8, frx: 36, flx: -29 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [tS, F], [1, E]], N: [[0, -4, 17], [tW, 0, 15], [tF, 25, 8], [tS, 25, 8], [1, 23, 9]], F: [[0, 29, -1], [tW, 6, 17], [tF, 27, 13], [tS, 27, 13], [1, 25, 14]],
      KA: [[0, 2.6, -1], [tW, .12, 1], [tF, -.05, 1], [1, 0, 1]], KB: [[0, -.65, -1], [tW, .2, 1], [tF, .1, 1], [1, .12, 1]] };
  },
  /* 4 · L4: remate, las dos hojas se cruzan en X con un saltito: la lejana baja desde atrás (por detrás de la cabeza) y la cercana sube desde la cadera */
  4(h0, h1) {
    const A = mvEnd(3), R = ready0(), tW = h0 * .8, tF = lerp(h0, h1, .8), tM = lerp(tW, tF, .5), tS = lerp(h1, 1, .45);
    const W = sp({ hx: 0, hy: -47, ln: .3, bd: -.08, tw: -.25, frx: 22, flx: -20, pl: .4, nk: -.1, ef: -1 }, R), M = sp({ hx: 7, hy: -51, ln: .5, bd: 0, tw: 0, frx: 28, fry: -7, flx: -22, fly: -3, pl: .7, ef: 0 }, R);
    const F = sp({ hx: 14, hy: -37, ln: .82, bd: .2, tw: .35, frx: 37, flx: -29, pl: .85, sq: .96 }, R), E = sp({ hy: -39, ln: .76, sq: 1 }, F);
    return { B: [[0, A], [tW, W], [tM, M], [tF, F], [1, E]], N: [[0, 23, 9], [tW, -7, 21], [tM, 13, 18], [tF, 26, 9], [tS, 27, 5], [1, 26, 6]], F: [[0, 25, 14], [tW, -7, -9], [tM, 17, -3], [tF, 27, 15], [tS, 21, 21], [1, 20, 21]],
      KA: [[0, 0, 1], [tW, 2.3, -1], [tF, -.8, -1], [tS, -1.3, -1], [1, -1.2, -1]], KB: [[0, .12, 1], [tW, -2.35, 1], [tF, .85, 1], [tS, 1.28, 1], [1, 1.15, 1]] };
  },
  /* 5 · H1: tajo horizontal amplio desde el arrastre: la losa da la vuelta por el lado de cámara (escorzo), barre delante y su peso la deja caer al frente */
  5(h0, h1) {
    const A = idle0(), R0 = A.sa, tW = h0 * .52, t3 = lerp(h1, 1, .45);
    const W = sp({ hx: -10, hy: -35, ln: .82, bd: .24, tw: -.62, frx: 13, flx: -25, pl: .35, nk: .02 }, A), C = sp({ hx: 4, hy: -47, ln: .56, bd: .08, tw: .1, frx: 26, fry: -3, flx: -23, pl: .7, nk: -.05 }, A);
    const F = sp({ hx: 13, hy: -41, ln: .5, bd: 0, tw: .78, frx: 33, flx: -27, pl: .85, nk: -.02 }, A), T = sp({ hx: 15, hy: -44, ln: .28, bd: -.06, tw: .95, frx: 33, flx: -25, pl: .8, nk: .05 }, A);
    const E = spRest(spRel(sp({ hx: 11, hy: -37, ln: .82, bd: .22, tw: .5, frx: 31, flx: -24, pl: .7, nk: .12, ed: 1 }, A), 21, 17), 1);
    return { B: [[0, A], [tW, W], [h0, C], [h1, F], [t3, T], [1, E]], N: [[0, -8, 16], [tW, -11, 17], [h0, 12, 22], [h1, 23, 12], [t3, 19, 3], [1, 21, 17]],
      W: [[0, R0, 1, -1, 0], [tW * .4, R0 + .01, 1, -1, 0], [tW, R0 + .05, 1, 1, 0], [lerp(tW, h0, .62), 2.5, .9, 1, 0], [h0, 1.25, .7, 1, 0], [lerp(h0, h1, .5), .3, .95, 1, 1], [h1, -.3, 1, 1, 1], [t3, -.8, .72, 1, 1], [1, E.sa, 1, 1, 1]] };
  },
  /* 6 · H2: la alza por detrás hasta la vertical con un salto y la descarga de arriba abajo: queda clavada */
  6(h0, h1) {
    const A = idle0(), R0 = A.sa, t1 = h0 * .42, t2 = h0 * .86, ti = lerp(h0, h1, .55), tb = lerp(ti, 1, .28), te = lerp(ti, 1, .62);
    const W1 = sp({ hx: -7, hy: -34, ln: .9, bd: .24, tw: -.4, nk: .05 }, A), W2 = sp({ hx: -2, hy: -62, ln: -.12, bd: -.16, tw: -.35, frx: 12, fry: -9, flx: -12, fly: -5, pl: .5, pr: .4, nk: -.2, sq: 1.05, en: -1 }, A);
    const D = sp({ hx: 6, hy: -52, ln: .35, bd: .05, tw: .2, frx: 26, fry: -4, flx: -18, fly: -3, pl: .6, en: 0 }, A);
    const I = spRest(spRel(sp({ hx: 11, hy: -32, ln: 1.02, bd: .26, tw: .5, frx: 31, flx: -29, pl: .85, nk: .2, sq: .93, ed: 1, gc: 1 }, A), 22, 14), 1); I.sa += .035;
    const Bo = sp({ hx: 13, hy: -41, ln: 1.14, bd: .14, flx: -31, fly: -5, pl: 1, nk: .3, sq: 1.02 }, I), E = sp({ hy: -35, ln: .94, bd: .2, sq: 1, nk: .12 }, I);
    return { B: [[0, A], [t1, W1], [t2, W2], [h0, D], [ti, I], [tb, Bo], [te, E], [1, sp({ hx: 9, hy: -38, ln: .86, bd: .15, nk: .04 }, E)]], N: [[0, -8, 16], [t1, -12, 15], [lerp(t1, t2, .5), -21, 2], [t2, -11, -14], [h0, 6, 6], [ti, 22, 14], [1, 22, 14]],
      W: [[0, R0, 1, -1, 0], [t1 * .45, R0 + .04, 1, -1, 0], [t1, R0 + .25, 1, 1, 0], [t2, 4.42, 1, 1, 0], [h0, 5.15, 1, 1, 0], [ti, TAU + I.sa, 1, 1, 1], [1, TAU + I.sa, 1, 1, 1]], GC: [[0, 0], [h0, 0], [lerp(h0, ti, .7), 1], [1, 1]] };
  },
  /* 7 · HL: lanzador: la saca de atrás por abajo (escorzo) y la sube de filo hasta la vertical, de puntillas; luego cae sola otra vez al arrastre */
  7(h0, h1) {
    const A = idle0(), R0 = A.sa, tW = h0 * .5, t3 = lerp(h1, 1, .5);
    const W = sp({ hx: -8, hy: -33, ln: .96, bd: .26, tw: -.55, frx: 14, flx: -24, nk: .1 }, A), C = sp({ hx: 4, hy: -47, ln: .52, bd: .08, tw: .15, frx: 25, flx: -22, pl: .7 }, A);
    const F = sp({ hx: 8, hy: -60, ln: -.22, bd: -.2, tw: .62, frx: 22, fry: -7, flx: -12, fly: -3, pl: .9, pr: .5, nk: -.3, sq: 1.06 }, A), T = sp({ hx: 5, hy: -54, ln: -.08, bd: -.1, tw: .35, frx: 20, fry: -1, flx: -14, pl: .5, nk: -.12 }, A);
    return { B: [[0, A], [tW, W], [h0, C], [h1, F], [t3, T], [1, A]], N: [[0, -8, 16], [tW, -10, 18], [lerp(tW, h0, .65), 8, 23], [h0, 15, 16], [h1, 20, -8], [t3, 10, 8], [1, -8, 16]],
      W: [[0, R0, 1, -1, 0], [tW, R0 + .03, 1, -1, 0], [lerp(tW, h0, .6), 2.3, .9, -1, 0], [h0, .75, .9, -1, 0], [lerp(h0, h1, .35), 0, 1, -1, 0], [lerp(h0, h1, .7), -1.0, 1, -1, 0], [h1, -1.7, 1, -1, 0], [t3, -2.55, 1, -1, 0], [1, R0 - TAU, 1, -1, 0]] };
  },
  /* 8 · HC: suelta la carga: salto largo y arco enorme por encima que revienta contra el suelo */
  8(h0, h1) {
    const A = charge0(), tW = h0 * .5, ti = lerp(h0, h1, .62), tb = lerp(ti, 1, .22), te = lerp(ti, 1, .55);
    const U = sp({ hx: 0, hy: -58, ln: .05, bd: -.12, tw: -.3, frx: 16, fry: -12, flx: -16, fly: -8, pl: .7, pr: .3, nk: -.18, sq: 1.06, en: -1 }, A), D = sp({ hx: 9, hy: -50, ln: .5, bd: .1, tw: .3, frx: 30, fry: -6, flx: -24, fly: -4, pl: .8, en: 0 }, A);
    const I = spRest(spRel(sp({ hx: 16, hy: -30, ln: 1.12, bd: .28, tw: .6, frx: 38, flx: -35, pl: .9, nk: .22, sq: .91, ed: 1, gc: 1, sl: 1.1 }, A), 24, 13), 1); I.sa += .03;
    const Bo = sp({ hx: 19, hy: -40, ln: 1.2, bd: .14, flx: -38, fly: -8, pl: 1.1, nk: .16, sq: 1.03 }, I), E = sp({ hy: -34, ln: 1.0, sq: 1, bd: .22 }, I);
    return { B: [[0, A], [tW, U], [h0, D], [ti, I], [tb, Bo], [te, E], [1, sp({ hx: 13, hy: -38, ln: .9, bd: .16, nk: .06 }, E)]], N: [[0, -11, 17], [tW * .5, -21, 4], [tW, -11, -13], [h0, 8, 9], [ti, 24, 13], [1, 24, 13]],
      W: [[0, A.sa, 1, 1, 0], [tW, 4.35, 1.08, 1, 0], [h0, 5.2, 1.1, 1, 0], [ti, TAU + I.sa, 1.1, 1, 1], [1, TAU + I.sa, 1.1, 1, 1]], GC: [[0, 0], [h0, 0], [lerp(h0, ti, .7), 1], [1, 1]] };
  },
  /* 9 · AL1 / 10 · AL2: cortes aéreos (mismas manos que L1 y L2, piernas recogidas) */
  9(h0, h1) {
    const A = air0(), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5);
    const W = sp({ ln: .14, tw: -.35, frx: 10, fry: -27 }, A), F = sp({ ln: .62, bd: .16, tw: .62, frx: 19, fry: -13, flx: -17, fly: -23, pl: .8, nk: .05 }, A), E = sp({ ln: .52, tw: .45, frx: 17, fry: -15 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], N: [[0, 15, 11], [tW, 1, 5], [lerp(tW, tF, .5), 25, 2], [tF, 27, 12], [1, 25, 14]], F: [[0, 7, 19], [tW, 14, 13], [tF, -2, 19], [1, -1, 19]],
      KA: [[0, -.5, 1], [tW, -2.0, 1], [tF, .75, 1], [tS, 1.02, 1], [1, .9, 1]], KB: [[0, .45, 1], [tW, -.3, 1], [tF, .7, 1], [1, .9, 1]] };
  },
  10(h0, h1) {
    const A = mvEnd(9), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5);
    const W = sp({ ln: .58, tw: .72 }, A), F = sp({ ln: .08, bd: -.08, tw: -.55, frx: 17, fry: -25, flx: -9, fly: -9, pl: .6, nk: -.12 }, A), E = sp({ ln: .14, tw: -.45 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], N: [[0, 25, 14], [tW, 21, 14], [tF, -3, 17], [1, -4, 17]], F: [[0, -1, 19], [tW, 2, 19], [lerp(tW, tF, .5), 22, 16], [tF, 29, 1], [1, 28, -1]],
      KA: [[0, .9, 1], [tW, .95, 1], [tF, 2.5, -1], [1, 2.6, -1]], KB: [[0, .9, 1], [tW, 2.3, -1], [tF, -.45, -1], [tS, -.78, -1], [1, -.65, -1]] };
  },
  /* 11 · AL3: voltereta con las dos hojas abiertas como aspas; al abrirse cortan hacia abajo */
  11(h0, h1) {
    const A = air0(), t0 = h0 * .6, t1 = lerp(h1, 1, .35), tm = lerp(t0, t1, .5);
    const T = sp({ hy: -57, ln: .5, bd: .3, tw: .1, frx: 12, fry: -32, flx: 2, fly: -27, pl: .5, pr: .4, nk: .25, ef: -1 }, A), T2 = sp({ rot: Math.PI }, T), T3 = sp({ rot: TAU }, T);
    const O = sp({ hy: -56, ln: .3, bd: .06, tw: .4, frx: 13, fry: -10, flx: -12, fly: -18, pl: .4, nk: .08, rot: TAU, ef: 1 }, A);
    return { B: [[0, A], [t0, T], [tm, T2], [t1, T3], [1, O]], N: [[0, 15, 11], [t0, 23, 6], [t1, 23, 6], [1, 23, 15]], F: [[0, 7, 19], [t0, -17, 9], [t1, -17, 9], [1, 3, 21]],
      KA: [[0, -.5, 1], [t0, -.1, 1], [t1, .05, 1], [1, .95, 1]], KB: [[0, .45, 1], [t0, 3.05, -1], [t1, 3.2, -1], [1, 1.5, 1]] };
  },
  /* 13 · CT: contragolpe: arranca la losa clavada de la guardia y le hace dar la rueda entera, de delante hacia arriba y hasta caer otra vez al arrastre */
  13(h0, h1) {
    const A = guard0(), I0 = idle0(), R0 = I0.sa, d = h1 - h0, tW = h0 * .8, tc = h0 + d * .2, tu = h0 + d * .52, tk = h0 + d * .84, te = Math.min(.96, h1 + (1 - h1) * .5);
    const W = sp({ hx: -8, hy: -38, ln: .7, bd: .22, tw: .55, nk: .1 }, A), C = sp({ hx: 6, hy: -43, ln: .5, bd: 0, tw: .1, frx: 28, flx: -22, pl: .7, two: 1, op: 0 }, A);
    const U = sp({ hx: 10, hy: -58, ln: -.2, bd: -.2, tw: -.5, frx: 26, fry: -5, flx: -14, fly: -2, pl: .9, nk: -.28, sq: 1.05, two: 1, op: 0 }, A), K = sp({ hx: 5, hy: -49, ln: .2, bd: -.02, tw: -.6, frx: 22, flx: -18, pl: .5, two: 1, op: 0, nk: -.1 }, A);
    return { B: [[0, A], [tW, W], [tc, C], [tu, U], [tk, K], [te, I0], [1, I0]], N: [[0, 27, 6], [tW, 25, 7], [tc, 24, 10], [tu, 20, -2], [tk, 1, 5], [te, -8, 16], [1, -8, 16]],
      W: [[0, 1.62, .72, -1, 1], [tW, 1.68, .72, -1, 1], [lerp(tW, tc, .45), 1.2, .8, -1, 0], [tc, 0, 1, -1, 0], [tu, -1.57, 1, -1, 0], [tk, -Math.PI, 1, -1, 0], [te, R0 - TAU, 1, -1, 0], [1, R0 - TAU, 1, -1, 0]], GC: [[0, 1], [tW, 1], [lerp(tW, tc, .5), 0], [1, 0]] };
  }
};
const air0 = () => spRel(sp({ hx: 0, hy: -56, ln: .3, bd: .08, tw: .15, frx: 13, fry: -22, flx: -6, fly: -15, pl: .5, pr: .3, two: 0, wm: 1, ka: -.5, kb: .45, bx: 7, by: 19, sa: 2.45 }), 15, 11);
const _MV = {};
const mvDef = n => (typeof MOVES !== 'undefined' && MOVES[n]) || null;
function mvGet(n) {
  const M = mvDef(n), hit = (M && M.hit) || [.25, .6], h0 = clamp(+hit[0] || 0, .04, .9), h1 = clamp(+hit[1] || 0, h0 + .05, .98); let T = _MV[n];
  if (!T || T.h0 !== h0 || T.h1 !== h1 || T.ps !== _SWPs) { T = MVB[n](h0, h1); T.h0 = h0; T.h1 = h1; T.ps = _SWPs; T.light = !T.W; T.tIn = n === 5 || n === 7 ? h0 * .5 : n === 6 ? h0 * .86 : 0; _MV[n] = T; }
  return T;
}
function spMove(n, u, sf) {
  const T = mvGet(n), S = mixKeys(T.B, u);
  if (T.N) spRel(S, trk(T.N, u, 1), trk(T.N, u, 2));
  if (T.F) { S.bx = trk(T.F, u, 1); S.by = trk(T.F, u, 2); }
  if (T.W) { S.sa = trk(T.W, u, 1); S.sl = trk(T.W, u, 2); S.ed = trk(T.W, u, 3); S.lz = clamp(trk(T.W, u, 4), 0, 1); S.wm = 0; } else { S.ka = trk(T.KA, u, 1); S.ea = trk(T.KA, u, 2); S.kb = trk(T.KB, u, 1); S.eb = trk(T.KB, u, 2); S.wm = 1; S.two = 0; }
  if (T.GC) S.gc = clamp(trk(T.GC, u, 1), 0, 1);
  /* encadenado desde un pesado que dejó la losa DELANTE (p.swFrom): en vez de aparecer detrás, parte de donde estaba y se recoge durante la carga
     (5 y 7: vuelve a rastras por el lado de cámara; 6: sube directamente desde delante hasta la vertical) */
  if (T.tIn && sf !== undefined && sf === sf && sf < 20 && Math.cos(sf) > .15 && u < T.tIn) {
    const s = sst(0, T.tIn, u), a1 = trk(T.W, T.tIn, 1); let a = angN(sf); while (a - a1 > Math.PI) a -= TAU; while (a - a1 < -Math.PI) a += TAU;
    S.sa += (a - T.W[0][1]) * (1 - s); S.ed = lerp(1, S.ed, sst(.3, 1, s));
    const g = spGrip(S), h = spSh(S); spRel(S, lerp(21, g[0] - h[0], s), lerp(15, g[1] - h[1], s));
  }
  return S;
}
function mvEnd(n) { const T = mvGet(n); return T.E || (T.E = spMove(n, 1)); }
/* 12 · AH: picado con el espadón hacia abajo a dos manos; al caer queda clavado y el cuerpo se hunde sobre él */
const dive0 = () => spRel(sp({ hx: 0, hy: -56, ln: -.05, bd: -.06, tw: .25, frx: 9, fry: -24, flx: -12, fly: -30, pl: .6, pr: .4, nk: .22, sa: Math.PI / 2 + .04, sl: .86, ed: -1, gc: 1, lz: 1 }), 23, 13);
const imp0 = () => { const D = dive0(), g = spGrip(D), S = sp({ hx: -11, hy: -39, ln: .32, bd: .22, tw: .35, frx: 10, fry: 0, flx: -27, fly: 0, pl: .5, pr: 0, nk: .2, sq: .95 }, D), s = spSh(S); return spRel(S, g[0] - s[0], -64 - s[1]); };
function spPlunge(p) {
  const t = p.st_t, D = dive0();
  if (!p.plunged) { const k = sst(0, .14, t), S = spMix(spAirH(p), D, k); S.sq = 1 + .07 * k; return S; }
  const k = clamp(1 - ((p.atkDur || t) - t) / .24, 0, 1), q = sst(0, .22, k), S = spMix(D, imp0(), q);
  S.hy -= 4 * sst(.5, 1, k); S.sq = lerp(S.sq, 1, sst(.4, 1, k)); return S;
}
const plungeEnd = () => { const S = imp0(); S.hy -= 4; S.sq = 1; return S; };
function spAtk(p) {
  let n = p.atkN; if (!MVB[n] && n !== 12) n = p.onG === false ? 9 : 1;
  if (n === 12) return spPlunge(p);
  const M = mvDef(n), dur = p.atkDur > 0 ? p.atkDur : (M && M.dur) || .3, S = spMove(n, clamp(p.st_t / dur, 0, 1), p.swFrom);
  if (n === 8 && p.atkK < 1) S.sl = 1 + (S.sl - 1) * clamp(p.atkK, 0, 1);      /* golpe cargado a medias: arco algo menor */
  return S;
}
/* ángulos de la hoja activa de cada movimiento (compatibilidad): ATK_ARC[n] = [inicio de la ventana, fin], atkCurve(p,u) = {a, e} */
function atkCurve(p, u) {
  let n = p.atkN; if (!MVB[n]) n = 1; const T = mvGet(n), S = spMove(n, clamp(u, 0, 1));
  return { a: T.light ? S.ka : S.sa, e: clamp((u - T.h0) / (T.h1 - T.h0), -.25, 1.08) };
}
const ATK_ARC = {};
for (let n = 1; n <= 13; n++) Object.defineProperty(ATK_ARC, n, { enumerable: true, get() { if (n === 12) return [Math.PI / 2, Math.PI / 2]; const T = mvGet(n), a = spMove(n, T.h0), b = spMove(n, T.h1); return T.light ? [a.ka, b.ka] : [a.sa, b.sa]; } });

/* ---------- qué arma lleva fuera de los golpes: sólo depende de p.lastN y p.since ---------- */
const L_HOLD = .5, REC_T = .38;
function seaxK(p) { const M = mvDef(p.lastN); return M && M.w === 'light' && p.since < L_HOLD + .16 ? 1 - sst(L_HOLD, L_HOLD + .16, p.since) : 0; }
/* tras un pesado que acaba con la losa delante: la recoge a rastras por el lado de cámara hasta dejarla otra vez detrás */
function spRecover(E, S, k) {
  const e = sst(.06, .94, k), o = spMix(E, S, sst(0, 1, k)), a0 = angN(E.sa);
  o.sa = lerp(a0, S.sa, e); o.sl = lerp(E.sl, 1, e) * (1 - .5 * Math.sin(Math.PI * e)); o.ed = lerp(E.ed, S.ed, sst(.76, .98, e)); o.gc = E.gc * (1 - sst(0, .3, k)); o.lz = E.lz * (1 - sst(.06, .3, e));
  const h = Math.sin(Math.PI * k); o.hx -= 4 * h; o.hy -= 9 * h; o.ln -= .3 * h; o.bd -= .08 * h; o.tw -= .25 * h; return o;
}
function spIdleRec(p) { const n = p.lastN, s = p.since, S = spIdleH(p); return s < REC_T && (n === 5 || n === 6 || n === 8 || n === 12) && mvDef(n) ? spRecover(n === 12 ? plungeEnd() : mvEnd(n), S, s / REC_T) : S; }
function spIdle(p) {
  const n = p.lastN, s = p.since, M = mvDef(n), S = spIdleRec(p);
  if (!M || !(s < 1) || M.w !== 'light') return S;
  const k = seaxK(p); if (!(k > 0)) return S;
  let L = spReady(p); if (!M.air && MVB[n] && s < .16) L = spMix(mvEnd(n), L, sst(0, .16, s));
  return spMix(S, L, k);
}

function spPose(S, raw) {
  const sl = Math.sin(S.ln), cl = Math.cos(S.ln), hip = [S.hx, S.hy], sh = [S.hx + sl * 31, S.hy - cl * 31], na = S.ln + S.nk * .35;
  const head = [sh[0] + Math.sin(na) * 10.6 + 1.4, sh[1] - Math.cos(na) * 10.6], hd = [sh[0] + Math.cos(S.ga) * S.gr, sh[1] + 3 + Math.sin(S.ga) * S.gr], hb = [sh[0] + S.bx, sh[1] + S.by], fL = [S.flx, S.fly], fR = [S.frx, S.fry];
  hb[0] = lerp(hb[0], hd[0] - Math.cos(S.sa) * SW_FAR * S.sl, S.two); hb[1] = lerp(hb[1], hd[1] - Math.sin(S.sa) * SW_FAR * S.sl, S.two);
  let r = S.rot % TAU; if (r < 1e-4 || r > TAU - 1e-4) r = 0;
  if (r) { const c = Math.cos(r), s = Math.sin(r), cx = S.hx, cy = S.hy - 8; for (const v of [hip, sh, head, hd, hb, fL, fR]) { const x = v[0] - cx, y = v[1] - cy; v[0] = cx + x * c - y * s; v[1] = cy + x * s + y * c; } }
  return { hip, sh, head, fL, fR, hd, hb, gA: angN(S.sa + r), sl: S.sl, ed: S.ed, kA: angN(S.ka + r), kB: angN(S.kb + r), ea: S.ea, eb: S.eb, wm: S.wm, lz: S.lz, lean: S.ln + r, tw: S.tw, bd: S.bd, two: S.two,
    pL: S.pl, pR: S.pr, ap: S.ap, nk: S.nk, sq: S.sq, gc: S.gc, en: S.en, ef: S.ef, op: S.op, rot: r, raw: raw || 0 };
}
/* remata una pose: hoja activa (swA) y escorzo contra el suelo (slF) */
function poFin(po) {
  po.swA = po.wm > .5 ? po.kA + SWA_L : po.gA;                      /* + 8 vueltas = "era un seax": mismo ángulo, y spAtk lo distingue en p.swFrom */
  const G = (po.gy || 0) - .25, f = po.wm > .6 || po.rot ? po.sl : swFit(po.hd[1], po.gA, po.ed, po.sl, G);
  po.slF = lerp(f, po.sl, sst(.3, .7, po.gc || 0)); return po;
}
function heroPose(p) {
  let S, raw = 0; const st = p.state, lk = st === 'atk' || st === 'charge' ? 0 : seaxK(p);
  switch (st) {
    case 'run': S = lk > 0 ? spMix(spRunH(p), spRunL(p), lk) : spRunH(p); break;
    case 'jump': case 'fall': S = spAir(p, lk); break;
    case 'dash': S = spDash(p, lk); break;
    case 'guard': S = spGuard(p, lk); break;
    case 'hurt': S = spHurt(p, lk); break;
    case 'cast': S = spCast(p, lk); break;
    case 'dead': S = spDead(p, lk); break;
    case 'charge': S = spCharge(p); break;
    case 'atk': S = spAtk(p); raw = sst(.04, .11, p.st_t); break;
    default: S = spIdle(p);
  }
  if (p.landT > 0) { const q = sst(0, 1, p.landT / .14); S.hy += 7 * q; S.bd += .12 * q; S.ln += .06 * q; S.nk += .15 * q; S.sq *= 1 - .09 * q;
    if ((st === 'idle' || st === 'run') && S.wm < .5 && S.lz < .5 && S.gc < .5 && S.sa > 2.3 && S.sa < 3.6) S.sa = Math.max(S.sa, swRest(spGrip(S)[1], S.ed, 0, .7, S.sl)); }
  const po = spPose(S, raw); po.gy = Math.max(0, (GY - p.y) / HSC); return poFin(po);
}
const POSE_V = ['hip', 'sh', 'head', 'fL', 'fR', 'hd', 'hb'], POSE_S = ['tw', 'bd', 'two', 'pL', 'pR', 'ap', 'nk', 'sq', 'gc', 'en', 'ef', 'op', 'sl', 'ed', 'ea', 'eb', 'wm', 'lz'];
function blendPose(a, b, k) {
  if (!a || a.two === undefined || a.gA === undefined) return b;
  if (b.raw) k += (1 - k) * b.raw; if (k > .999) return b;
  const o = {};
  for (const n of POSE_V) o[n] = [lerp(a[n][0], b[n][0], k), lerp(a[n][1], b[n][1], k)];
  for (const n of POSE_S) o[n] = lerp(a[n], b[n], k);
  o.wm = lerp(a.wm, b.wm, k > .98 ? k : k * .55);          /* el cambio de arma dura unos cuadros más que la pose: se lee */
  /* las hojas giran por el camino corto; si el del espadón pasa por el suelo, poFin lo acorta (escorzo) en vez de hundirlo */
  o.gA = angN(angLerp(a.gA, b.gA, k)); o.kA = angN(angLerp(a.kA, b.kA, k)); o.kB = angN(angLerp(a.kB, b.kB, k));
  o.gy = b.gy || 0; o.lean = angLerp(a.lean, b.lean, k); o.rot = angN(angLerp(a.rot, b.rot, k)); o.raw = b.raw; return poFin(o);
}
/* base/tip = arranque y punta de la hoja ACTIVA en coordenadas de mundo (ligeros: seax de la mano cercana; base2/tip2 = el de la lejana) */
function heroWorld(p, po) {
  const sq = po.sq || 1, kx = p.face * HSC * (2 - sq), ky = HSC * sq, W = (x, y) => [p.x + kx * x, p.y + ky * y];
  const r = po.rot || 0, c = Math.cos(r), s = Math.sin(r), off = (b, x, y) => W(b[0] + x * c - y * s, b[1] + x * s + y * c);
  const o = { neck: off(po.sh, -4, -5), cape: off(po.sh, -6, 1), hair: off(po.head, -7.8, 2.7) }, hd = po.hd, hb = po.hb;
  if (po.wm > .5) { o.light = true; o.ang = po.kA; o.scale = KS; o.base = W(hd[0], hd[1]); o.tip = W(hd[0] + Math.cos(po.kA) * SX_LEN, hd[1] + Math.sin(po.kA) * SX_LEN); o.base2 = W(hb[0], hb[1]); o.tip2 = W(hb[0] + Math.cos(po.kB) * SX_LEN, hb[1] + Math.sin(po.kB) * SX_LEN); }
  else { const L = SW_LEN * (po.slF === undefined ? 1 : po.slF); o.light = false; o.ang = po.gA; o.scale = SS; o.base = W(hd[0], hd[1]); o.tip = W(hd[0] + Math.cos(po.gA) * L, hd[1] + Math.sin(po.gA) * L); }
  return o;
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
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = ol * 2; ctx.save(); ctx.translate(-ol * .45, ol * .55); path(); ctx.stroke(); ctx.restore(); path(); ctx.stroke(); ctx.fillStyle = cols[0]; ctx.fill();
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
  drawTail(ctx, [P[m - 1], pts[n - 2], pts[n - 1]], 6, 2, ['#9c95c6', '#eeebfa'], .6, 0);
  const st = 4.7, cnt = Math.max(2, Math.floor(len / st)), lobe = (q, j, k) => {
    const sd = j % 2 ? 1 : -1, w = lerp(8.6, 6.6, k), cx = q[0] - q[3] * sd * w * .17, cy = q[1] + q[2] * sd * w * .17, a = Math.atan2(q[3], q[2]) + sd * .62;
    ctx.fillStyle = '#4c4672'; ctx.beginPath(); ctx.ellipse(cx - .2, cy + .25, st * .98 + .6, w * .34 + .6, a, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a8a1d0'; ctx.beginPath(); ctx.ellipse(cx, cy, st * .98, w * .34, a, 0, TAU); ctx.fill();
    ctx.fillStyle = '#eeebfa'; ctx.beginPath(); ctx.ellipse(cx + .55, cy - .8, st * .86, w * .27, a, 0, TAU); ctx.fill();
  };
  for (let j = cnt; j >= 0; j--) lobe(at(Math.min(len, j * st)), j, j / cnt);
  /* broche */
  const q = at(len - .5), nx = -q[3], ny = q[2];
  ctx.lineCap = 'round'; ctx.strokeStyle = '#4a3418'; ctx.lineWidth = 4.8; ctx.beginPath(); ctx.moveTo(q[0] - nx * 3.3, q[1] - ny * 3.3); ctx.lineTo(q[0] + nx * 3.3, q[1] + ny * 3.3); ctx.stroke();
  ctx.strokeStyle = R_GOLDD; ctx.lineWidth = 3.6; ctx.stroke(); ctx.strokeStyle = R_GOLD; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(q[0] - nx * 3.3 + .5, q[1] - ny * 3.3 - .7); ctx.lineTo(q[0] + nx * 3.3 + .5, q[1] + ny * 3.3 - .7); ctx.stroke();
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
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.save(); ctx.translate(-.5, .7); path(); ctx.stroke(); ctx.restore(); path(); ctx.stroke();
  const gr = ctx.createLinearGradient(P[0][0], P[0][1], e[0], e[1]); gr.addColorStop(0, '#46528f'); gr.addColorStop(.45, R_IND[0]); gr.addColorStop(1, R_IND[1]); ctx.fillStyle = gr; ctx.fill();
  ctx.save(); ctx.clip();
  for (let k = 0; k < 3; k++) { const t = .25 + k * .25; ctx.strokeStyle = k % 2 ? 'rgba(128,140,205,.26)' : 'rgba(16,16,52,.34)'; ctx.lineWidth = k % 2 ? 2.2 : 3.4; ctx.beginPath(); for (let i = 0; i < n; i++) { const px = lerp(L[i][0], R[i][0], t), py = lerp(L[i][1], R[i][1], t); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
  ctx.strokeStyle = 'rgba(20,18,54,.5)'; ctx.lineWidth = 6.4; ctx.beginPath(); ctx.moveTo(l[0], l[1]); for (const h of hem) ctx.lineTo(h[0], h[1]); ctx.lineTo(r[0], r[1]); ctx.stroke(); ctx.strokeStyle = R_GOLD; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.restore();
}

/* ---------- rig de cuerpo completo: columna de 2 segmentos, hombros/caderas con torsión, IK de 2 huesos, resortes ---------- */
const HEAD_SC = .66, ARM1 = 16, ARM2 = 14.5, LEG1 = 29, LEG2 = 26, ANK = 5, SPN = 11.5, HAND_W = 2.8;
function limbIK(ax, ay, tx, ty, l1, l2, dir, lo, hi, smax) {
  const dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || .001, dc = clamp(d, lo, (l1 + l2) * hi), s = clamp(d / dc, .6, smax), a = Math.atan2(dy, dx);
  const c = Math.acos(clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1));
  return { jx: ax + Math.cos(a + c * dir) * l1 * s, jy: ay + Math.sin(a + c * dir) * l1 * s, ex: ax + Math.cos(a) * dc * s, ey: ay + Math.sin(a) * dc * s, a, s };
}
/* codo con giro explícito s en [-1,1]: pasa de un lado a otro de forma continua (escorzo), nunca de golpe */
function armIK(sx, sy, tx, ty, s, rx, ry) {
  const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || .001, ux = dx / d, uy = dy / d, st = clamp(d / ((ARM1 + ARM2) * .975), 1, 1.12), l1 = ARM1 * st, l2 = ARM2 * st, dc = clamp(d, 8.5, (l1 + l2) * .999);
  const ca = clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1), sn = Math.sqrt(1 - ca * ca);
  let jx = sx + (ux * ca - uy * sn * s) * l1, jy = sy + (uy * ca + ux * sn * s) * l1;
  /* mano pegada al hombro: la dirección hombro-mano deja de significar nada y el codo saltaría de lado; se lleva a un sitio fijo (atrás y abajo del torso) */
  if (rx !== undefined && d < 16) { const w = sst(16, 7, d); jx = lerp(jx, sx + rx, w); jy = lerp(jy, sy + ry, w); }
  return { jx, jy, a: Math.atan2(dy, dx), s };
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
  const f = p.face, { hip, sh, fL, fR, hd, hb, lean } = po, tw = po.tw || 0, bd = po.bd || 0, rot = po.rot || 0, two = po.two === undefined ? 1 : po.two, cr = Math.cos(rot), sr = Math.sin(rot);
  const wm = po.wm || 0, gA = po.gA === undefined ? po.swA : po.gA, slF = po.slF === undefined ? 1 : po.slF;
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
  /* brazos: la mano se alinea con el mango que empuña (muñeca perpendicular al mango, del lado del antebrazo) y el antebrazo llega a la muñeca */
  const gdx = Math.cos(gA), gdy = Math.sin(gA), aNx = angLerp(gA, po.kA === undefined ? gA : po.kA, wm), aFx = angLerp(gA, po.kB === undefined ? gA : po.kB, wm);
  const G1 = [hd[0], hd[1]], G2 = [lerp(hb[0], hd[0] - gdx * SW_FAR * slF, two), lerp(hb[1], hd[1] - gdy * SW_FAR * slF, two)];
  const arm = (S, G, on, pk, sw, ax) => {
    const dx = Math.cos(ax), dy = Math.sin(ax);
    let vx = S[0] - G[0], vy = S[1] - G[1]; const vd = Math.hypot(vx, vy) || 1; vx /= vd; vy /= vd;
    const c = -vx * dy + vy * dx, a = vx * dx + vy * dy; let gx = -dy * c * 3 + dx * a, gy = dx * c * 3 + dy * a; const gd = Math.hypot(gx, gy) || 1;
    let qx = lerp(vx, gx / gd, on), qy = lerp(vy, gy / gd, on); const qd = Math.hypot(qx, qy) || 1; qx /= qd; qy /= qd;
    const Wx = G[0] + qx * HAND_W, Wy = G[1] + qy * HAND_W, hr = Math.atan2(qy, qx) + Math.PI / 2, hm = on > .5 && Math.cos(hr) * dx + Math.sin(hr) * dy < 0 ? -1 : 1;
    let sx = S[0], sy = S[1]; const ex = Wx - sx, ey = Wy - sy, d = Math.hypot(ex, ey) || 1, L = (ARM1 + ARM2) * .975;
    if (d > L) { const m = Math.min(d - L, 3.2); sx += ex / d * m; sy += ey / d * m; }
    const k = armIK(sx, sy, Wx, Wy, sw, (-ux * .8 - fx * .6) * ARM1 * .85, (-uy * .8 - fy * .6) * ARM1 * .85), mx = (sx + Wx) / 2, my = (sy + Wy) / 2, cx = k.jx - mx - Math.sin(k.a) * .02, cy = k.jy - my + Math.cos(k.a) * .02;
    const ua = Math.atan2(k.jy - sy, k.jx - sx) - Math.PI / 2, rel = ua - a1, lift = Math.max(0, -Math.cos(rel)), up = 1.4 + lift * 1.8 - clamp(lg.y * .45, -1.4, 2);
    return { sx, sy, jx: k.jx, jy: k.jy, wx: Wx, wy: Wy, gx: G[0], gy: G[1], cr: Math.atan2(cy, cx) - Math.PI / 2, hr, hm,
      px: sx + ux * up + fx * pk * .6, py: sy + uy * up + fy * pk * .6, pr: a1 + .5 * Math.sin(rel) + clamp(lg.a * .9 - lg.x * .05, -.4, .4) };
  };
  const aN = arm(pt(-5 + 7.5 * tw, 3.2), G1, 1, -1, clamp(po.en === undefined ? 1 : po.en, -1, 1), aNx), aF = arm(pt(5 - 7.5 * tw, 3.6), G2, Math.max(two, wm), 1, clamp(po.ef === undefined ? 1 : po.ef, -1, 1), aFx);
  /* espadón a la espalda (seax fuera): cuelga en diagonal del hombro, con la punta siempre por encima del suelo */
  const bp = pt(-9.5, -1), LB = SW_LEN * SB; let ba = Math.PI / 2 + .16 + angN(a1 - rot) + rot;
  if (!rot) { const lim = ((po.gy || 0) - 6 - bp[1]) / LB; if (lim < 1 && Math.sin(ba) > lim) ba = Math.PI - Math.asin(clamp(lim, -1, 1)); }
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
  const hr = (dead ? (lean - rot) * .42 + .5 : (lean - rot) * .26) + rot + (po.nk || 0), fcx = po.head[0] + Math.cos(hr) * 3.7 - Math.sin(hr) * .9, fcy = po.head[1] + Math.sin(hr) * 3.7 + Math.cos(hr) * .9;
  const fd = Math.min(segDist(fcx, fcy, aN.sx, aN.sy, aN.jx, aN.jy), segDist(fcx, fcy, aN.jx, aN.jy, aN.wx, aN.wy)), hi = clamp((10.6 - fd) / 2.5, 0, 1);
  return { a0, a1, wx, wy, cl, ux, uy, fx, fy, tw, aN, aF, lN, lF, lg, two, hr, hi, rot, wm, gA, slF, aNx, aFx, bk: { x: bp[0], y: bp[1], a: ba }, fc: [fcx, fcy] };
}
/* fajín: dos colas cortas que cuelgan del nudo de atrás del cinturón. Son cadenas propias del rig (p._sash), en coordenadas de mundo;
   se integran una sola vez por tic de juego (p.time), así que dibujar varias veces el mismo cuadro (sombras) no las mueve */
function sashStep(p, ax, ay) {
  let S = p._sash; const mk = (n, l) => { const c = []; for (let i = 0; i < n; i++) c.push({ x: ax - p.face * i * 1.5, y: ay + i * l, px: ax - p.face * i * 1.5, py: ay + i * l }); return c; };
  const wind = t => -(p.vx || 0) * .7 - p.face * 16 + Math.sin(t * 3.1) * 20;
  if (!S || Math.hypot(S.a[0].x - ax, S.a[0].y - ay) > 90 || S.f !== p.face) { S = p._sash = { t: p.time, f: p.face, a: mk(5, 5.2), b: mk(4, 4.6) }; for (let i = 0; i < 26; i++) { chainStep(S.a, ax, ay, .016, wind(p.time), 5.2); chainStep(S.b, ax, ay, .016, wind(p.time) * 1.3, 4.6); } return S; }
  const dt = clamp(p.time - S.t, 0, .034); S.t = p.time;
  if (dt > 0) { chainStep(S.a, ax, ay, dt, wind(p.time), 5.2); chainStep(S.b, ax, ay, dt, wind(p.time + .7) * 1.3, 4.6); } else { S.a[0].x = S.b[0].x = ax; S.a[0].y = S.b[0].y = ay; }
  return S;
}
function drawHero(ctx, p, po) {
  const f = p.face, HS = heroSprites(), sq = po.sq || 1, gold = p.counterT > 0;
  const A0 = p.inv > 0 && p.state !== 'dash' && p.state !== 'dead' && Math.floor(p.time * 28) % 2 ? .5 : 1;
  const R = heroRig(p, po), { hip, sh, head, hd } = po, { aN, aF, lN, lF, lg, rot, wm } = R, sw = Math.sin(p.time * 5 + p.x * .03) * 2.5 - clamp(Math.abs(p.vx) / 60, 0, 6);
  const local = () => { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(f * HSC * (2 - sq), HSC * sq); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = A0; };
  /* espadón: en las manos (delante de todo) o colgado a la espalda (detrás del cuerpo); el cambio es una interpolación corta entre los dos sitios */
  const g = sst(0, 1, wm), act = p.state === 'atk' || gold, gc = po.gc || 0;
  const lz = sst(.12, .88, po.lz || 0);
  const sword = al => {
    const S = gold ? HS.swordG : HS.sword; if (!S) return;
    ctx.save(); ctx.globalAlpha = A0 * al;
    if (g < .5 && !rot) { ctx.beginPath(); ctx.rect(-900, -900, 1800, 900 + (GY - p.y) / (HSC * sq) + 3.5); ctx.clip(); }
    ctx.translate(lerp(hd[0], R.bk.x, g), lerp(hd[1], R.bk.y, g)); ctx.rotate(angLerp(R.gA, R.bk.a, g)); ctx.scale(lerp(SS * R.slF, SS * SB, g), SS * lerp(1, SBW, g) * edS(lerp(po.ed === undefined ? -1 : po.ed, -1, g)));
    if (g < .5) { ctx.shadowColor = gold ? 'rgba(255,214,130,.75)' : 'rgba(170,222,216,.5)'; ctx.shadowBlur = act ? 8 : 2.5; } blit(ctx, S); ctx.restore();
  };
  const seax = (S, x, y, a, e) => { if (!S) return; const k = sst(.3, .8, wm); if (k <= 0) return; ctx.save(); ctx.globalAlpha = A0 * k; ctx.translate(x, y); ctx.rotate(a); ctx.scale(KS * (.6 + .4 * k), KS * edS(e === undefined ? 1 : e)); if (act) { ctx.shadowColor = gold ? 'rgba(255,214,130,.75)' : 'rgba(170,222,216,.5)'; ctx.shadowBlur = 5; } blit(ctx, S); ctx.restore(); };
  if (p.cape && p.cape.length) drawCape(ctx, p.cape, f);
  if (g >= .5) { local(); sword(1); ctx.restore(); }
  drawTail(ctx, p.scarf.map(q => [q.x, q.y]), 4.8, 4, R_TEAL, .65, 1);
  drawBraid(ctx, p.hair, Math.min(p.hair.length, 10));
  local();
  const part = (sp, x, y, r, sx, sy) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); if (sx !== undefined) ctx.scale(sx, sy); blit(ctx, sp); ctx.restore(); };
  const limb = (sp, ax, ay, bx, by, L) => { ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); ctx.scale(1, clamp(Math.hypot(bx - ax, by - ay) / L, .5, 1.2)); blit(ctx, sp); ctx.restore(); };
  const upper = (A, D) => limb(HS['arm' + D], A.sx, A.sy, A.jx, A.jy, ARM1);
  const foreA = (A, D) => { limb(HS['fore' + D], A.jx, A.jy, A.wx, A.wy, ARM2); part(HS['couter' + D], A.jx, A.jy, A.cr, D ? .82 : .95, D ? .82 : .95); };
  const open = (po.op || 0) > .5 && R.two < .5 && wm < .5;
  const handA = (A, D) => D && open ? part(HS.palmD, A.gx, A.gy, A.hr - 1.15) : part(HS['hand' + D], A.gx, A.gy, A.hr, A.hm, 1);
  const legD = (Lg, D) => { limb(HS['thigh' + D], Lg.hx, Lg.hy, Lg.kx, Lg.ky, LEG1); part(HS['foot' + D], Lg.ax, Lg.ay, Lg.fr); limb(HS['shin' + D], Lg.kx, Lg.ky, Lg.ax, Lg.ay, LEG2); };
  /* brazo lejano completo detrás del torso (con su seax); cuando agarra el espadón, antebrazo y mano se repiten por delante con un fundido */
  const fa = sst(.2, .8, R.two) * (1 - g);
  upper(aF, 'D'); foreA(aF, 'D'); seax(gold ? HS.seaxGD : HS.seaxD, aF.gx, aF.gy, po.kB, po.eb); handA(aF, 'D'); part(HS.pauldD, aF.px, aF.py, aF.pr, .76, .76);
  legD(lF, 'D');
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(rot); ctx.translate(-hip[0], -hip[1]);
  const flap = (x0, x1, tx, ty, c0, c1) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(hip[0] + x0 - .6, hip[1] - 2); ctx.lineTo(hip[0] + tx - .9, hip[1] + ty + .7); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9 + .6, hip[1] + ty - 3.6); ctx.lineTo(hip[0] + x1 + .5, hip[1] - 2); ctx.fill();
    const g = ctx.createLinearGradient(0, hip[1] - 2, 0, hip[1] + ty); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hip[0] + x0, hip[1] - 2); ctx.lineTo(hip[0] + tx, hip[1] + ty); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9, hip[1] + ty - 4); ctx.lineTo(hip[0] + x1, hip[1] - 2); ctx.fill();
    ctx.strokeStyle = R_GOLD; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(hip[0] + tx + .3, hip[1] + ty - .6); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9 - .2, hip[1] + ty - 4.5); ctx.stroke(); };
  const fl = sw + lg.hx * .9;
  flap(-8, 1, -18 + fl, 25, '#2e376f', R_IND[2]); ctx.restore();
  /* espadón arrastrado: en el plano medio, por delante del lado lejano y por detrás de la pierna cercana y el torso */
  if (g < .5 && lz < 1) sword(1);
  legD(lN, '');
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(rot); ctx.translate(-hip[0], -hip[1]); flap(-7, 3, -13 + fl, 19, R_IND[0], R_IND[1]); ctx.restore();
  /* pelvis, faldones (resorte), pecho, manto (resorte) */
  part(HS.pelvis, hip[0], hip[1], R.a0);
  { const ca = Math.cos(R.a0), sa = Math.sin(R.a0), kx = hip[0] - 5.4 * ca + 2.6 * sa, ky = hip[1] - 5.4 * sa - 2.6 * ca, wx = f * HSC * (2 - sq), wy = HSC * sq, S = sashStep(p, p.x + wx * kx, p.y + wy * ky), L = c => c.map(q => [(q.x - p.x) / wx, (q.y - p.y) / wy]);
    drawTail(ctx, L(S.b), 2.6, 2, [R_TEAL[0], '#3d8f8c'], .4, 0); drawTail(ctx, L(S.a), 3.2, 2.6, R_TEAL, .42, 1); }
  const tj = clamp(-lg.hx * .075, -.5, .5), tb = clamp(lg.hy * .05, -.25, .3), ta = angN(R.a0 - rot) * .5 + rot, kr = Math.cos(rot), ks = Math.sin(rot);
  part(HS.tasset, lN.hx + 1.4 * kr + ks, lN.hy + 1.4 * ks - kr, ta + .1 - sw * .035 - Math.atan2((lN.kx - lN.hx) * kr + (lN.ky - lN.hy) * ks, 26) * .7 + tj - tb);
  part(HS.tasset, lF.hx - .8 * kr + ks, lF.hy - .8 * ks - kr, ta + .22 - sw * .05 + tj * 1.2 + tb, .86, .9);
  ctx.save(); ctx.translate(R.wx, R.wy); ctx.rotate(R.a1); ctx.scale(1 + Math.abs(R.tw) * .07, R.cl / (31 - SPN)); ctx.translate(0, SPN); blit(ctx, HS.chest); ctx.restore();
  ctx.save(); ctx.translate(sh[0] + lg.x * .28, sh[1] + lg.y * .3); ctx.rotate(R.a1 + clamp(lg.a * .55 - lg.x * .025, -.3, .3)); ctx.scale(1 - lg.y * .012, 1 + lg.y * .02); ctx.translate(0, 31); blit(ctx, HS.mantle); ctx.restore();
  if (fa > 0) { ctx.globalAlpha = A0 * fa; foreA(aF, 'D'); ctx.globalAlpha = A0; }
  if (R.hi > 0) { upper(aN, ''); foreA(aN, ''); }
  ctx.save(); ctx.translate(head[0], head[1]); ctx.rotate(R.hr); ctx.scale(HEAD_SC, HEAD_SC);
  ctx.save(); ctx.translate(-10.5, 9); ctx.rotate(clamp(-lg.kx * .09 + lg.ky * .03, -.7, .7) + .15 - (R.hr - rot)); blit(ctx, HS.lock); ctx.restore();
  blit(ctx, (p.time % 3.6 < .11 || p.state === 'hurt' || p.state === 'dead') ? HS.headB : HS.head); ctx.restore();
  /* espadón en las manos: en los golpes a tierra no se dibuja por debajo del suelo (queda clavado) */
  if (g < .5 && lz > 0) sword(lz);
  /* manos por delante del mango; brazo cercano por delante de todo, con su seax */
  if (fa > 0) { ctx.globalAlpha = A0 * fa; handA(aF, 'D'); ctx.globalAlpha = A0; }
  if (R.hi < 1) { ctx.globalAlpha = A0 * (1 - R.hi); upper(aN, ''); foreA(aN, ''); ctx.globalAlpha = A0; }
  seax(gold ? HS.seaxG : HS.seax, aN.gx, aN.gy, po.kA, po.ea);
  handA(aN, ''); part(HS.pauld, aN.px, aN.py, aN.pr, .82, .82);
  /* la punta arrastrada araña el suelo en carrera: tres chispas cortas en el punto de contacto, al ritmo de la zancada */
  if (p.state === 'run' && g < .1 && (po.lz || 0) < .5 && !rot && R.gA > 2.4) {
    const c = Math.cos(R.gA), s = Math.sin(R.gA), e = edS(po.ed), cx = hd[0] + (90 * c - 17 * e * s) * SS * R.slF, cy = hd[1] + (90 * R.slF * s + 17 * e * c) * SS, on = clamp((cy + 5) / 4, 0, 1);
    if (on > 0) for (let i = 0; i < 3; i++) { const q = (p.runT * (5.3 + i * 1.7) + i * .37) % 1, l = (3 + 5 * i) * (1 - q), ax = cx - q * (7 + i * 4), ay = Math.min(cy, -.4) - q * (2 + i * 2.5); ctx.strokeStyle = `rgba(255,${228 - i * 20},${170 - i * 30},${on * (1 - q) * .8})`; ctx.lineWidth = .9 - i * .15; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - l, ay - l * (.25 + i * .2)); ctx.stroke(); }
  }
  if (p.state === 'guard') { const a = clamp(1 - p.st_t / .25, 0, 1); ctx.strokeStyle = `rgba(190,232,228,${.3 + a * .6})`; ctx.lineWidth = 1.6 + a * 2.6; ctx.shadowColor = 'rgba(150,230,225,.8)'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(14, -54, 52 + a * 8, -1.25, 1.25); ctx.stroke(); ctx.shadowBlur = 0; }
  ctx.restore();
}
