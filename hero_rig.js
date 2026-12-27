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
const INK = 'rgba(24,14,38,.8)', R_GOLD = '#d0ab62', R_GOLDD = '#a68040', R_TEAL = ['#22345e', '#3f5e9a', '#7f9fd0'], R_IND = ['#3b4682', '#272e5e', '#1a1f47'];
const SWA_L = 8 * TAU, SS = .92, SW_LEN = 98 * SS, SW_FAR = 17 * SS, KS = 1.15, SX_LEN = 36 * KS, SB = .74, SBW = .3;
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
   hx,hy cadera · ln inclinación del torso · bd curvatura de la espalda (+ = encorvada, - = arqueada: pecho arriba y cadera atrás) · tw torsión de hombros (+ = hombro cercano adelante)
   flx,fly / frx,fry pie lejano / cercano (punto de apoyo de la suela) · pl,pr cabeceo del pie (+ = talón arriba, sobre la punta) · ap peso del cabeceo automático en el aire
   sa ángulo del espadón · sl escala de largo (escorzo) · ed canto (-1 = filo abajo cuando apunta atrás; +1 = filo abajo cuando apunta adelante)
   nx,ny mano cercana (agarre) relativa al hombro · two 1 = mano lejana en el mango · bx,by mano lejana libre (relativa al hombro)
   wm 0 espadón / 1 seax · ka,kb ángulo del seax cercano / lejano · ea,eb canto de cada seax
   lz capa del espadón: 0 = plano medio (el torso y la pierna cercana lo tapan: así va arrastrado) · 1 = por delante de todo
   nk cabeceo de la cabeza (- = mentón arriba) · sq estirar/aplastar · rot voltereta (giro de cuerpo entero en el plano de la pantalla)
   yw pirueta (giro sobre el eje vertical: se proyecta, el cuerpo pasa de perfil a perfil) · gc 1 = la hoja se recorta a ras de suelo (queda clavada)
   en,ef lado del codo cercano/lejano (+1 atrás/abajo, -1 al otro lado) · op 1 = mano lejana abierta */
const HP0 = { hx: 0, hy: -56, ln: .05, bd: 0, tw: 0, flx: -11, fly: 0, frx: 12, fry: 0, pl: 0, pr: 0, ap: 1, sa: 2.95, sl: 1, ed: -1, nx: -2, ny: 22, two: 1, bx: 6, by: 20,
  wm: 0, ka: -.4, kb: .1, ea: 1, eb: 1, lz: 0, nk: 0, sq: 1, rot: 0, gc: 0, en: 1, ef: 1, op: 0, yw: 0 }, HPK = Object.keys(HP0);
const sp = (o, b) => Object.assign({}, b || HP0, o);
function spMix(a, b, k) { const o = {}; for (let i = 0; i < HPK.length; i++) { const n = HPK[i]; o[n] = a[n] + (b[n] - a[n]) * k; } return o; }
const spSh = S => [S.hx + Math.sin(S.ln) * 31, S.hy - Math.cos(S.ln) * 31];
const spGrip = S => { const s = spSh(S); return [s[0] + S.nx, s[1] + S.ny]; };
const spRel = (S, x, y) => { S.nx = x; S.ny = y; return S; };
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
/* vida: respiración y balanceo suaves sobre cualquier pose (peso w), para que ninguna espera quede congelada */
function alive(S, p, w) {
  const t = p.time, br = Math.sin(t * 2.3), b2 = Math.sin(t * 2.3 - 1), sw = Math.sin(t * .9 + .6);
  S.hy += 1.1 * w * br; S.ln += .022 * w * b2; S.bd -= .022 * w * br; S.nk += .03 * w * b2; S.hx += .9 * w * sw; S.ny += .8 * w * b2; S.by += .9 * w * b2; return S;
}
/* órbita inclinada de la losa: psi = azimut (0 delante · PI detrás · PI..TAU lado lejano, por detrás de ella · 0..PI lado de cámara);
   tU = cuánto sube la punta al pasar por detrás, tD = cuánto baja al pasar por delante. Devuelve [ángulo en pantalla, largo aparente] */
function orb(psi, tU, tD) { const dx = Math.cos(psi), s = Math.sin(psi), dy = s < 0 ? tU * s : tD * s; return [Math.atan2(dy, dx), Math.hypot(dx, dy)]; }
/* filas [t, ángulo, largo, canto, capa] de un tramo de órbita, con el ángulo continuo a partir de a0 */
function orbRows(t0, t1, p0, p1, tU, tD, n, a0, ed0, ed1, lz0, lz1) {
  const R = []; let a = a0;
  for (let i = 0; i <= n; i++) { const k = i / n, o = orb(lerp(p0, p1, k), tU, tD); let b = o[0]; while (b - a > Math.PI) b -= TAU; while (b - a < -Math.PI) b += TAU; a = b; R.push([lerp(t0, t1, k), a, o[1], lerp(ed0, ed1, sst(.3, .7, k)), lerp(lz0, lz1, sst(.45, .9, k))]); }
  return R;
}

/* ---------- posturas base ---------- */
/* guardia baja de combate (la del arrastre): estocada de esgrimista. Rodilla de delante sobre la punta del pie, pierna de atrás en una sola línea larga,
   cadera atrás, espalda larga y arqueada, pecho abierto, cabeza alta; las manos en el mango por delante y la losa descansa detrás */
const stance0 = () => spRest(sp({ hx: -2, hy: -45, ln: .5, bd: -.22, tw: -.2, frx: 17, flx: -45, pl: .45, nk: -.3, nx: -2, ny: 22 }));
const idle0 = stance0;
function spStance(p) {
  const t = p.time, br = Math.sin(t * 2.2), b2 = Math.sin(t * 2.2 - 1), sw = Math.sin(t * .85 + .6), s3 = Math.sin(t * 1.37 + 2);
  return spRest(sp({ hx: -2 + 2.3 * sw, hy: -45 + 1.4 * br - .7 * sw, ln: .5 + .028 * b2 - .02 * sw, bd: -.22 - .03 * br, tw: -.2 + .05 * sw + .02 * s3, frx: 17, flx: -45, pl: .45 - .09 * sw, nk: -.3 + .035 * b2 + .03 * s3, nx: -2 + 1.3 * sw + .6 * s3, ny: 22 + 1.3 * b2 }));
}
/* descanso erguido (tras un momento quieta): contrapposto, peso en la pierna de atrás, rodilla de delante suelta sobre la punta, una mano en el mango a la altura de la cadera
   y la otra en la cintura; la losa se queda con la punta en el suelo, girada a medias de canto para no taparla */
const tall0 = () => spRest(sp({ hx: -3, hy: -55.4, ln: .13, bd: -.03, tw: .1, flx: -21, pl: 0, frx: 13, pr: 0, nk: -.1, two: 0, nx: 4, ny: 27, bx: 3, by: 24, ed: -.62 }));
/* de pie en equilibrio, cargando un arma pesada: pies separados y escalonados (base ancha), rodillas sueltas sin pasar de la punta del pie, cadera centrada entre
   los dos apoyos y el tronco algo adelantado para compensar la hoja que cuelga atrás; la plomada del peso (cuerpo + carga en las manos) cae en el centro de la base.
   El peso pasa despacio de una pierna a la otra sin salirse de ella */
function spTall(p) {
  const t = p.time, br = Math.sin(t * 2), b2 = Math.sin(t * 2 - 1), sw = Math.sin(t * .55 + .6), s3 = Math.sin(t * 1.1 + 2);
  return sp({ hx: -3 + 2.2 * sw, hy: -55.4 + .6 * br + .4 * Math.abs(sw), ln: .13 - .02 * sw + .014 * b2, bd: -.03 - .02 * br, tw: .1 + .04 * sw, flx: -21, pl: 0, frx: 13, pr: 0, nk: -.1 + .025 * b2 + .03 * s3, two: 0, nx: 4 - .6 * sw, ny: 27 + .8 * b2, bx: 3 - .5 * sw, by: 24 + .6 * b2, ed: -.62 });
}
/* frenada: el pie de delante se clava plano por delante del cuerpo, las rodillas ceden y el centro de gravedad queda DETRÁS de ese pie (es lo que la frena);
   luego el pie de atrás da un paso corto para juntarse y se levanta sobre los dos */
const brake0 = () => sp({ hx: -3, hy: -50.5, ln: .16, bd: .02, tw: -.1, flx: -24, pl: .55, frx: 17, pr: 0, nk: -.1, two: 0, nx: 2, ny: 25, bx: 9, by: 21, ed: -.62 });
function spStop(p, T) {
  const t = p.st_t, q = sst(.1, .4, t), S = spMix(brake0(), T, eio(sst(.06, .46, t)));
  S.flx = lerp(-24, T.flx, eio(q)); S.fly = -4.5 * Math.sin(Math.PI * q); S.pl = lerp(.55, T.pl, q) + .3 * Math.sin(Math.PI * q);
  S.frx = lerp(17, T.frx, eio(sst(.3, .6, t))); S.hy += 1.2 * Math.sin(Math.PI * sst(.4, .75, t)); return S;
}
/* parada: siempre de pie. La estocada baja sólo se mantiene un momento si acaba de pelear (since = tiempo desde el último golpe).
   Al frenar, el tronco se va hacia atrás (frena con los talones) y luego se asienta en vertical */
function upK(p) { return sst(.75, 1.35, p.since === undefined ? 9 : p.since); }
function spIdleH(p) {
  const k = upK(p); if (!(k > 0)) return spStance(p);
  let T = spTall(p); if (p.stopV > 0 && p.st_t < .8) T = spStop(p, T);
  return spRest(spMix(spStance(p), T, k));
}
/* carga: se enrosca sobre la pierna de atrás, la de delante estirada en punta; la losa se despega del suelo y tiembla */
const charge0 = () => sp({ hx: -7, hy: -47, ln: .3, bd: -.2, tw: -.75, frx: 20, pr: .5, flx: -20, pl: 0, nk: -.2, nx: -14, ny: 16, sa: Math.PI + .32, ed: 1 });
function spCharge(p) {
  const c = clamp(p.chargeT || 0, 0, 1), k = eio(sst(0, .62, c)), S = spMix(spIdleRec(p), charge0(), k), t = p.time, tr = k * (.35 + .65 * c); S.ed = lerp(-1, 1, sst(.12, .3, c)); S.two = lerp(S.two, 1, sst(0, .2, c));
  S.sa += (Math.sin(t * 61) * .014 + Math.sin(t * 37 + 1) * .01) * tr + .05 * k * Math.sin(t * 2.6); S.hx += Math.sin(t * 53) * .45 * tr; S.nx += Math.sin(t * 47) * .5 * tr; S.bd += Math.sin(t * 43) * .012 * tr; S.nk += Math.sin(t * 39) * .012 * tr;
  S.hy += 1.2 * k * Math.sin(t * 2.6); S.ln += .02 * k * Math.sin(t * 2.6 - 1); return S;
}
/* seax fuera: guardia ligera, erguida, hoja cercana delante y la lejana recogida atrás */
const ready0 = () => sp({ hx: -2, hy: -51, ln: .2, bd: -.18, tw: .3, flx: -15, pl: .45, frx: 14, nk: -.12, two: 0, wm: 1, nx: 20, ny: 12, ka: -.45, bx: -8, by: 22, kb: 2.2, eb: -1, sa: 2.45 });
function spReady(p) {
  const t = p.time, br = Math.sin(t * 2.6), b2 = Math.sin(t * 2.6 - 1.1), sw = Math.sin(t * 1.1 + .4), S = ready0();
  S.hy += br * 1.2; S.hx += sw * 1.4; S.ln += b2 * .025; S.bd -= br * .025; S.by += b2 * .9; S.ny += b2 * 1.1; S.nx += sw * .8; S.ka += b2 * .05; S.kb -= br * .04; S.nk += b2 * .03; return S;
}
/* ---------- marcha: ciclo de carrera hecho desde las articulaciones ----------
   Fase 0 = el pie toca el suelo. Apoyo (38 %): el pie queda quieto en el mundo, rueda del mediopié a la punta y empuja atrás.
   Vuelo (62 %): lo mandan los ángulos de cadera, rodilla y tobillo de una zancada humana: extensión → talón al glúteo → la rodilla adelanta → la pierna se estira y retrocede antes de pisar */
const R_ST = .38, R_ON = 18, R_OFF = -37.6, R_HY = -56, R_AMP = 2.2, R_V = (R_OFF - R_ON) / R_ST;
const runHy = ph => R_HY + R_AMP * Math.cos((ph - .19) * 2 * TAU);   /* más baja a mitad del apoyo, más alta en el vuelo */
const RSW = (() => {                                                /* claves del vuelo: [fracción, flexión de cadera°, flexión de rodilla°, punta°] → pie [x, y, cabeceo] */
  const K = [[.17, -16, 52, 22], [.38, 6, 92, 16], [.6, 27, 82, 8], [.8, 36, 50, 2]], D = Math.PI / 180, o = [[0, R_OFF, 0, 1.08]];
  for (const [u, h, k, pf] of K) {
    const a = h * D, b = (h - k) * D, pit = (k - h + pf) * D, ax = 29 * Math.sin(a) + 26 * Math.sin(b), ay = runHy(R_ST + (1 - R_ST) * u) + 29 * Math.cos(a) + 26 * Math.cos(b), c = Math.cos(pit), s = Math.sin(pit);
    o.push([u, ax - (8 - 8 * c + 5 * s), Math.min(-1.2, ay + 8 * s + 5 * c), pit]);
  }
  o.push([1, R_ON, 0, .08]); return o;
})();
function runFoot(ph) {
  ph -= Math.floor(ph);
  if (ph < R_ST) { const k = ph / R_ST; return [lerp(R_ON, R_OFF, k), 0, k < .45 ? lerp(.08, .05, k / .45) : lerp(.05, 1.08, Math.pow((k - .45) / .55, 1.7))]; }
  const u = (ph - R_ST) / (1 - R_ST), n = RSW.length, vE = [0, R_V * (1 - R_ST), 0, 0], v0 = [0, R_V * (1 - R_ST), -14, 1.7 * 1.03 / (.55 * R_ST) * (1 - R_ST) * .5]; let i = 1; while (i < n - 1 && RSW[i][0] < u) i++;
  const A = RSW[i - 1], B = RSW[i], h = B[0] - A[0], q = (u - A[0]) / h, q2 = q * q, q3 = q2 * q, o = [];
  for (let f = 1; f < 4; f++) { const m0 = i > 1 ? (B[f] - RSW[i - 2][f]) / (B[0] - RSW[i - 2][0]) : v0[f], m1 = i < n - 1 ? (RSW[i + 1][f] - A[f]) / (RSW[i + 1][0] - A[0]) : vE[f];
    o.push((2 * q3 - 3 * q2 + 1) * A[f] + (q3 - 2 * q2 + q) * h * m0 + (-2 * q3 + 3 * q2) * B[f] + (q3 - q2) * h * m1); }
  o[1] = Math.min(0, o[1]); return o;
}
/* brazo en péndulo desde el hombro: k = -1 atrás · +1 adelante; el codo (~90°) se cierra al ir adelante y se abre atrás. Devuelve la mano relativa al hombro */
/* braceo de carrera: el codo pasa por detrás del torso en el retroceso (más abierto) y sube flexionado al frente, como al correr de verdad */
function armSw(k, kl, amp) { const a = .12 + .41 * amp * k + .07 * k * k, e = a + 1.4 + .35 * kl; return [16 * Math.sin(a) + 14.5 * Math.sin(e), 16 * Math.cos(a) + 14.5 * Math.cos(e)]; }
/* tronco: cae hacia delante desde el tobillo (más al arrancar), cede en cada apoyo y se recupera con retraso de pelvis a cabeza; hombros contra caderas.
   Pequeñas variaciones lentas que no se repiten: ningún paso es igual al anterior */
function runBody(p) {
  const ph = p.runT * 13 / TAU, t = p.time, wv = (l, n) => Math.cos((ph - l) * n * TAU), v1 = Math.sin(t * 1.31) * .6 + Math.sin(t * 2.17 + 1) * .4, v2 = Math.sin(t * 1.73 + 2) * .6 + Math.sin(t * .83) * .4, go = 1 - sst(.05, .55, p.st_t);
  const n = runFoot(ph), f = runFoot(ph + .5); n[1] *= 1 + .07 * v1; f[1] *= 1 - .07 * v2;
  return { ph, c1: wv(.05, 1), c2: wv(.1, 1), b: wv(.19, 2), v1, v2, n, f, o: { hx: 1.1 * wv(.44, 2) * .6, hy: runHy(ph), ln: .5 + .1 * go + .03 * wv(.27, 2) + .016 * v1, bd: .1 + .05 * wv(.31, 2), nk: -.1 - .05 * go - .06 * wv(.35, 2) + .022 * v2, sq: 1 - .01 * wv(.19, 2), ap: 0 } };
}
/* brazos de carrera en el marco del TRONCO: (X adelante, Y hacia abajo a lo largo del tronco) desde la articulación del hombro → mano relativa a sh en ejes del mundo.
   Así hombro, brazo y antebrazo giran con la inclinación del tronco en vez de colgar a plomo del mundo. Las mismas articulaciones que usa heroRig: pt(∓5 ± 7.5·tw, 3.2 / 3.6) */
function trArm(S, far, X, Y) {
  const a0 = S.ln - S.bd, wx = S.hx + Math.sin(a0) * SPN, wy = S.hy - Math.cos(a0) * SPN, sh = spSh(S), a1 = Math.atan2(sh[0] - wx, wy - sh[1]), c = Math.cos(a1), s = Math.sin(a1);
  const x = (far ? 5 - 7.5 * S.tw : -5 + 7.5 * S.tw) + X, y = (far ? 3.6 : 3.2) + Y; return [c * x - s * y, s * x + c * y];
}
/* cintura escapular: los hombros van adelantados con el pecho (perfil de carrera) y contra-rotan respecto de la pelvis */
const RUN_TW = .42, RUN_TA = .27;
function spRunH(p) {
  const { ph, c1, c2, b, v1, v2, n, f, o } = runBody(p), h = armSw(c1, c2, 1 + .08 * v1);
  const S = sp(Object.assign(o, { tw: RUN_TW - RUN_TA * c1, frx: n[0], fry: n[1], pr: n[2], flx: f[0], fly: f[1], pl: f[2], two: 0, op: .35, en: 2, ef: 2 }));
  /* brazo del espadón: el húmero va casi paralelo al tronco, algo retrasado; codo ~75° y la mano con el mango por delante de la cadera. Cede un poco en cada apoyo */
  const ua = -.06 - .08 * c2 + .02 * v2, fa = ua + 1.42 + .07 * Math.cos((ph - .26) * 2 * TAU), g = trArm(S, 0, 16 * Math.sin(ua) + 16.6 * Math.sin(fa) + 6 * RUN_TA * c1, 16 * Math.cos(ua) + 16.6 * Math.cos(fa)), q = trArm(S, 1, h[0], h[1]);
  S.nx = g[0]; S.ny = g[1]; S.bx = q[0]; S.by = q[1];
  spRest(S); const k = Math.max(0, Math.sin((ph - .22) * 2 * TAU)); S.sa += (.08 + .03 * v2) * k * k; return S;
}
function spRunL(p) {
  const { c1, c2, v1, v2, n, f, o } = runBody(p), h = armSw(c1, c2, 1 + .08 * v1), g = armSw(-c1, -c2, 1 + .08 * v2);
  const S = sp(Object.assign(o, { tw: RUN_TW - RUN_TA * c1, frx: n[0], fry: n[1], pr: n[2], flx: f[0], fly: f[1], pl: f[2],
    two: 0, wm: 1, ka: 2.35 - .35 * c2, kb: 2.35 + .35 * c2, ea: -1, eb: -1, sa: 2.45, en: 2, ef: 2 })), a = trArm(S, 0, g[0], g[1]), q = trArm(S, 1, h[0], h[1]);
  S.nx = a[0]; S.ny = a[1]; S.bx = q[0]; S.by = q[1]; return S;
}
const runK = p => sst(.04, .92, clamp(Math.abs(p.vx || 0) / 390, 0, 1));
function spRun(p, lk) {
  const k = runK(p); let S = lk > 0 ? spMix(spRunH(p), spRunL(p), lk) : spRunH(p);
  if (k < 1) { const H = spMix(spStance(p), spTall(p), sst(.75, 1.35, p.since === undefined ? 9 : p.since)), I = lk > 0 ? spMix(H, spReady(p), lk) : H; S = spMix(I, S, k); S.ap = k; if (lk < .5) spRest(S); }
  return S;
}
/* aire: sube estirada (rodilla cercana arriba, la otra pierna larga y en punta), flota en lo alto con las dos recogidas y la espalda arqueada,
   y baja buscando el suelo con la punta del pie; la losa va a una mano, de estela */
const K_UP = sp({ hx: 0, hy: -58, ln: .17, bd: -.3, tw: -.28, frx: 13, fry: -22, pr: .85, flx: -17, fly: -1, pl: 1.35, nk: -.2, two: 0, nx: -15, ny: 20, bx: 23, by: -5, op: 1, sa: 2.4 });
const K_APX = sp({ hx: 0, hy: -57, ln: .1, bd: -.3, tw: -.05, frx: 10, fry: -19, pr: 1.05, flx: -10, fly: -11, pl: 1.3, nk: -.08, two: 0, nx: -17, ny: 17, bx: 26, by: 3, op: 1, sa: 2.75 });
const K_DN = sp({ hx: 0, hy: -57, ln: .02, bd: -.2, tw: .1, frx: 9, fry: -5, pr: .55, flx: -15, fly: -15, pl: 1.3, nk: .06, two: 0, nx: -16, ny: 14, bx: 21, by: -8, op: 1, sa: 3.05 });
function spAirH(p) {
  const v = clamp((p.vy || 0) / 720, -1, 1), t = p.time, S = v < 0 ? spMix(K_APX, K_UP, sst(.1, 1, -v)) : spMix(K_APX, K_DN, sst(.1, 1, v));
  S.sq = 1 + clamp(Math.abs(p.vy || 0) / 9000, 0, .06); S.sa = Math.max(S.sa + Math.sin(t * 6) * .03, swRest(spGrip(S)[1] - Math.max(0, (GY - p.y) / HSC), S.ed, 0, 1.5, S.sl)); S.by += Math.sin(t * 5) * 1.2; S.bx += Math.cos(t * 4.3) * 1; S.frx += Math.sin(t * 4.6) * .8; S.fly += Math.cos(t * 5.2) * .8;
  /* al caer cerca del suelo estira las piernas a buscarlo: toca con los pies ya abajo (antes llegaba encogida y los pies flotaban un instante) y la sentadilla del aterrizaje hace el resto */
  if (v > 0) { const k = sst(34, 2, Math.max(0, (GY - p.y) / HSC)) * sst(0, .25, v); S.fry = lerp(S.fry, -.5, k); S.fly = lerp(S.fly, -1.5, k); S.frx = lerp(S.frx, 12, k); S.flx = lerp(S.flx, -13, k); S.pr = lerp(S.pr, .3, k); S.pl = lerp(S.pl, .6, k); S.by = lerp(S.by, 6, k * .6); }
  return S;
}
/* pasa una pose de espadón a "seax fuera" (k): las manos van a (nx,ny) y (fx,fy) relativas al hombro */
function lightOv(S, k, nx, ny, fx, fy, ka, kb, ea, eb) {
  if (!(k > 0)) return S;
  const cx = lerp(S.bx, S.nx - Math.cos(S.sa) * SW_FAR * S.sl, S.two), cy = lerp(S.by, S.ny - Math.sin(S.sa) * SW_FAR * S.sl, S.two);
  S.nx = lerp(S.nx, nx, k); S.ny = lerp(S.ny, ny, k); S.bx = lerp(cx, fx, k); S.by = lerp(cy, fy, k); S.two *= (1 - k) * (1 - k);
  S.wm = k; S.ka = ka; S.kb = kb; S.ea = ea === undefined ? 1 : ea; S.eb = eb === undefined ? 1 : eb; S.sa = lerp(S.sa, 2.45, k); S.op *= 1 - k; return S;
}
function spAir(p, lk) { const S = spAirH(p), v = clamp((p.vy || 0) / 720, -1, 1); return lightOv(S, lk, 16, 9 - 5 * v, -12, 14 - 8 * v, -.5 - .3 * v, 2.6 + .5 * v, 1, -1); }
/* esquiva: deslizamiento bajo en arabesco (patinadora): pierna de apoyo flexionada, la otra larga y alta por detrás, torso tendido, brazo libre adelante y la losa de estela */
function spDash(p, lk) {
  const dur = p.solar > 0 ? .4 : .22, u = clamp(p.st_t / dur, 0, 1), a = sst(0, .4, u), z = sst(.62, 1, u), w = Math.sin(p.time * 9);
  if (p.solar > 0) return sp({ hx: 6, hy: -42, ln: .92, bd: -.2, tw: .55, frx: 20, fry: -1, flx: -42, fly: -16 - 6 * a, nk: -.5, nx: 22, ny: 10, sa: .05 + .02 * w, ed: 1, lz: 1, sq: lerp(.94, 1, a) });
  const S = sp({ hx: 5, hy: -41.5 + 2.5 * z, ln: 1.02 - .2 * z, bd: -.27, tw: -.3 + .1 * z, frx: 17, fry: 0, pr: .15, flx: -38 - 6 * a, fly: -12 - 13 * a + 9 * z, nk: -.52 + .1 * z, two: 0, nx: -17, ny: 15, bx: 24 - 5 * z, by: 7 + 6 * z, op: 1, sa: Math.PI + .12 * a - .08 * z + .015 * w, sq: lerp(.95, 1, a) });
  return lightOv(S, lk, -15, 12, 24, 8, 2.95, -.1, -1, 1);
}
/* guardia: clava la losa delante, de punta, y espera detrás erguida, de perfil, con la palma apoyada en el plano de la hoja */
const guard0 = () => sp({ hx: -5, hy: -49.5, ln: .24, bd: -.17, tw: .32, frx: 16, flx: -23, pl: .22, nk: -.14, two: 0, op: 1, nx: 25, ny: 3, bx: 22, by: 22, sa: 1.62, sl: .72, ed: -1, gc: 1, lz: 1 });
function spGuard(p, lk) {
  const k = 1 - sst(0, .16, p.st_t), S = alive(guard0(), p, .8);
  S.hx += 3 * k; S.hy += 2.5 * k; S.ln += .1 * k; S.nx += 1.5 * k; S.sa -= .08 * k;
  return lightOv(S, lk, 22, 2, 23, 8, -1.25, -1.9);
}
/* golpe recibido: el pecho se arquea hacia atrás, un brazo sale despedido, y vuelve fluyendo a la guardia */
function spHurt(p, lk) {
  const A = sp({ hx: -5, hy: -55, ln: -.34, bd: -.3, tw: -.32, frx: 15, fry: -7, flx: -6, fly: -2, nk: -.48, two: 0, nx: -12, ny: 18, bx: 17, by: -8, op: 1, sa: 2.45, sq: 1.03 });
  const B = sp({ hx: -4, hy: -50, ln: .34, bd: .06, tw: -.1, frx: 13, fry: -3, flx: -22, fly: 0, pl: .5, nk: .16, two: 0, nx: -6, ny: 20, bx: 14, by: 14, sa: 2.7 }), C = stance0();
  const S = spRest(mixKeys([[0, A], [.07, A], [.22, B], [.42, C]], p.st_t));
  return lightOv(S, lk, 8, 15, 14, 8, 2.2, .6, -1, 1);
}
/* runa: gesto amplio del brazo libre, de la cadera al frente, subiendo sobre las puntas con la espalda arqueada */
function spCast(p, lk) {
  const I = stance0(), B0 = { two: 0, sa: I.sa };
  const A = sp(Object.assign({ hx: -4, hy: -47, ln: .36, bd: -.2, tw: .35, frx: 15, flx: -30, pl: .5, nk: -.2, nx: -6, ny: 23, bx: 3, by: 16 }, B0));
  const C = sp(Object.assign({ hx: 4, hy: -52, ln: .2, bd: -.3, tw: -.85, frx: 20, pr: .3, flx: -26, pl: .75, nk: -.3, nx: -13, ny: 22, bx: 30, by: -5, op: 1 }, B0));
  const D = sp(Object.assign({ hx: 3, hy: -51, ln: .22, bd: -.26, tw: -.75, frx: 20, pr: .2, flx: -27, pl: .65, nk: -.26, nx: -12, ny: 22, bx: 27, by: 1, op: 1 }, B0));
  const E = sp(Object.assign({ hx: 0, hy: -48, ln: .36, bd: -.22, tw: -.4, frx: 18, flx: -36, pl: .5, nk: -.28, nx: -7, ny: 22, bx: 17, by: 14, op: 1 }, B0));
  const S = mixKeys([[0, A], [.06, A], [.17, C], [.3, D], [.44, E]], p.st_t); S.bx += 2.2 * Math.sin(clamp((p.st_t - .15) / .1, 0, 1) * Math.PI); alive(S, p, .5);
  if (lk > 0) lightOv(S, lk, -8, 16, S.bx, S.by, 2.6, lerp(.3, -1.3, S.op), -1, 1); else spRest(S);
  return S;
}
function spDead(p, lk) {
  const t = p.st_t, q = sst(.3, .64, t);
  const A = sp({ hx: -4, hy: -53, ln: -.32, bd: -.28, tw: -.2, frx: 10, flx: -12, two: 0, nx: -8, ny: 20, bx: 14, by: 6, op: 1, nk: -.45, sa: 2.7 });
  const B = sp({ hx: -8, hy: -30, ln: .28, bd: .12, frx: -2, flx: -26, pl: .8, two: 0, nx: -6, ny: 22, bx: 12, by: 22, op: 1, nk: .45, sa: 2.9 });
  const C = sp({ hx: -10, hy: -9, ln: 1.47, bd: 0, flx: -50, fly: -1, frx: -41, fry: -3, sa: 3.1, ed: -.24, two: 0, nx: -21, ny: 5, bx: 10, by: 9, op: 1, nk: .3 });
  const S = mixKeys([[0, A], [.06, A], [.32, B], [.66, C]], t);
  if (!(lk > 0)) return spRest(S);
  return lightOv(S, lk, lerp(4, 22, q), lerp(18, 6, q), 12, lerp(18, 9, q), lerp(1.2, .1, q), .3);
}

/* ---------- movimientos (tabla MOVES): cada uno es una línea de tiempo en u = st_t/atkDur, con los tiempos sacados de la ventana de golpe hit=[h0,h1]
   B = claves del cuerpo · N / F = camino de la mano cercana / lejana (relativo al hombro) · W = espadón [t, ángulo, largo, canto, capa]
   KA / KB = seax cercano / lejano [t, ángulo, canto] · GC = hoja clavada · PL = pies plantados [pie (0 lejano, 1 cercano), u0, u1]: entre u0 y u1 ese pie
   queda fijo en el MUNDO (retrocede en local lo que la raíz avanza), así que no patina · P(u, S) = retoque por código (piruetas, volteretas) · q = instante del impacto (vibra la losa)
   Ligeros: coreografía de danza (paso y corte, subir de puntillas, fondo largo, pirueta). Pesados: la cadera manda, la losa se retrasa, pasa por detrás de ella y azota. ---------- */
const LAMB = 7.13;                                             /* game.js frena el impulso del golpe con vx *= .0008^dt */
const mvUL = M => M.w === 'light' ? 0 : Math.max(0, (M.hit[0] * M.dur - .1) / M.dur);       /* los pesados dan el paso .1 s antes de la ventana */
const air0 = () => sp({ hx: 0, hy: -56, ln: .22, bd: -.2, tw: .15, frx: 14, fry: -24, flx: -12, fly: -12, two: 0, wm: 1, nx: 16, ny: 9, ka: -.5, bx: -12, by: 14, kb: 2.6, eb: -1, sa: 2.45 });
/* constructor del golpe vertical (6 y 17; 106 = saliendo con la losa delante) */
const mvH2 = front => function (h0, h1, M, D) {
  const A = front ? sp(null, mvEnd(5)) : stance0(), R0 = angN(A.sa), t1 = h0 * .4, tm = h0 * (front ? .55 : .62), tk = h0 * .7, t2 = h0 * .83, tq = h0 * .885, tV = h0 * .955, ti = lerp(h0, h1, .55), tb = lerp(ti, 1, .25), te = lerp(ti, 1, .55), uL = mvUL(M), tN = lerp(h0, ti, .7), th = lerp(h0, ti, .5);
  const fx = front ? A.frx - 13 : 11;
  const W1 = front ? sp({ hx: 7, hy: -48, ln: .32, bd: -.22, tw: .15, flx: lerp(A.flx, fx - 21, .55), fly: -5, pl: .8, nk: -.25 }, A) : sp({ hx: -5, hy: -44, ln: .55, bd: -.2, tw: -.38, flx: -34, fly: -2, nk: -.25 }, A);
  const W2 = sp({ hx: fx - 12, hy: -58.5, ln: -.14, bd: -.3, tw: -.3, frx: fx, fry: 0, pr: .75, flx: fx - 20, fly: 0, pl: .75, nk: -.38, sq: 1.04, en: -1 }, A);
  const Dd = sp({ hx: 6, hy: -53, ln: .3, bd: -.12, tw: .2, frx: 30 + D(1) - D(tN), fry: -6, pr: 0, pl: .9, nk: -.2, en: 0, ed: 1 }, W2);
  const I = spRest(sp({ hx: 12, hy: -41, ln: .82, bd: -.13, tw: .5, frx: 32 + D(1) - D(tN), fry: 0, pl: .9, nk: -.12, sq: .95, ed: 1, gc: 1, nx: 22, ny: 15, en: 1 }, Dd), 1); I.sa += .035;
  const Bo = sp({ hx: 13, hy: -44.5, ln: .72, bd: -.2, nk: -.2, sq: 1.02 }, I), E = sp({ hy: -42, ln: .78, bd: -.15, sq: 1 }, I), Z = sp({ hx: 9, hy: -45.5, ln: .6, bd: -.2, nk: -.28 }, E), aI = TAU + I.sa;
  const up = front ? [[0, TAU + R0, 1, 1, 1], [t1 * .3, TAU + R0 - .04, 1, 1, 1], [t1, 5.5, 1, 1, 1], [tm, 4.55, 1, 1, 1], [tk, 3.84, 1, 1, 0], [t2, 3.6, 1, 1, 0]] : [[0, R0, 1, -1, 0], [t1 * .45, R0 + .03, 1, -1, 0], [t1, R0 + .17, 1, -1, 0], [tm, 3.3, 1, 1, 0], [t2, 3.62, 1, 1, 0]];
  return { B: [[0, A], [t1, W1], [t2, W2], [h0, Dd], [ti, I], [tb, Bo], [te, E], [1, Z]], PL: [[0, Math.max(uL, lerp(t1, t2, .75)), 1], [1, tN, 1]], q: ti, aMax: aI,
    N: (front ? [[0, A.nx, A.ny], [t1, 15, 0], [tm, 5, -19]] : [[0, -2, 22], [t1, -9, 21], [tm, -12, 4]]).concat([[t2, -4, -22], [tV, 4, -24], [h0, 12, -18], [th, 22, -3], [ti, 22, 15], [1, 22, 15]]),
    W: up.concat([[tq, 3.9, 1, 1, 0], [tV, 4.52, 1, 1, 0], [h0, 4.95, 1, 1, 1], [ti, aI, 1, 1, 1], [ti + .05, aI + .5, 1, 1, 1], [ti + .12, aI, 1, 1, 1], [1, aI, 1, 1, 1]]),
    ED: front ? [[0, 1], [1, 1]] : [[0, -1], [t1, -1], [tm, 1], [1, 1]], LZ: (front ? [[0, 1], [tm - .008, 1], [tm + .008, 0]] : [[0, 0]]).concat([[tV - .004, 0], [tV + .012, 1], [1, 1]]), GC: [[0, 0], [h0, 0], [lerp(h0, ti, .7), 1], [1, 1]] };
};
const MVB = {
  /* 1 · L1: paso adelante y corte diagonal con la hoja cercana; el otro brazo se abre atrás y la pierna de atrás queda larga */
  1(h0, h1, M, D) {
    const A = ready0(), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5), tM = lerp(tW, tF, .45), Dr = D(1) - D(tF);
    const W = sp({ hx: -4, hy: -52.5, ln: .1, bd: -.24, tw: -.45, frx: 13, fry: -4, pr: .3, nk: -.15 }, A), F = sp({ hx: 9, hy: -46, ln: .46, bd: -.2, tw: .65, frx: 26 + Dr, pl: .8, nk: -.3 }, A), E = sp({ hx: 8, hy: -47, ln: .4, bd: -.22, tw: .5, pl: .7, nk: -.26 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], PL: [[0, 0, 1], [1, tF, 1]],
      N: [[0, 20, 12], [tW, -2, -6], [tM, 21, -9], [tF, 27, 13], [tS, 25, 17], [1, 24, 17]], F: [[0, -8, 22], [tW, 9, 14], [tF, -17, 11], [1, -16, 13]],
      KA: [[0, -.45, 1], [tW, -2.3, 1], [tM, -.75, 1], [tF, .75, 1], [tS, 1.05, 1], [1, .95, 1]], KB: [[0, 2.2, -1], [tW, 1.5, -1], [tF, 2.8, -1], [1, 2.72, -1]] };
  },
  /* 2 · L2: recoge el pie de atrás, sube de puntillas con la espalda arqueada y revés ascendente con la hoja lejana */
  2(h0, h1, M, D) {
    const A = mvEnd(1), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5), tM = lerp(tW, tF, .5), tL = lerp(tW, tF, .8);
    const W = sp({ hx: 6, hy: -47.5, ln: .44, bd: -.16, tw: .8, nk: -.2, flx: A.flx + 6, fly: -3 }, A), F = sp({ hx: 1, hy: -54.5, ln: .1, bd: -.28, tw: -.5, pr: .45, flx: -10 + D(1) - D(tL), fly: 0, pl: .6, nk: -.3 }, A), E = sp({ hy: -53.5, ln: .13, tw: -.42, bd: -.25 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], PL: [[1, 0, 1], [0, tL, 1]],
      N: [[0, 24, 17], [tW, 20, 16], [tF, -14, 15], [1, -15, 17]], F: [[0, -16, 13], [tW, 4, 22], [tM, 22, 12], [tF, 27, -8], [tS, 25, -12], [1, 24, -11]],
      KA: [[0, .95, 1], [tW, 1.1, 1], [tF, 2.5, -1], [1, 2.6, -1]], KB: [[0, 2.72, -1], [tW, 2.0, -1], [tM, .9, -1], [tF, -.7, -1], [tS, -1.0, -1], [1, -.9, -1]] };
  },
  /* 3 · L3: fondo de esgrima, estocada doble (la lejana llega un instante después), pierna de atrás en una línea */
  3(h0, h1, M, D) {
    const A = mvEnd(2), tW = h0 * .8, tF = lerp(h0, h1, .6), tS = lerp(h1, 1, .4), t2 = lerp(tF, tS, .6), Dr = D(1) - D(tF);
    const W = sp({ hx: -1, hy: -50, ln: .22, bd: -.22, tw: -.15, frx: A.frx + 5, fry: -5, pr: .3, nk: -.2 }, A), F = sp({ hx: 12, hy: -41.5, ln: .7, bd: -.25, tw: .3, frx: 35 + Dr, fry: 0, pr: 0, pl: .85, nk: -.5 }, A), E = sp({ hx: 11, hy: -42.5, ln: .66, nk: -.45 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], PL: [[0, 0, 1], [1, tF, 1]],
      N: [[0, -15, 17], [tW, 2, 14], [tF, 27, 5], [tS, 28, 5], [1, 26, 7]], F: [[0, 24, -11], [tW, 5, 16], [tF, 14, 14], [t2, 26, 11], [1, 24, 12]],
      KA: [[0, 2.6, -1], [tW, .2, 1], [tF, -.04, 1], [1, 0, 1]], KB: [[0, -.9, -1], [tW, .15, 1], [tF, .14, 1], [t2, .08, 1], [1, .1, 1]] };
  },
  /* 4 · L4: remate. Sale del fondo sobre el pie de delante, pirueta completa en un saltito con los brazos abiertos (las dos hojas barren) y cae abriendo en diagonal */
  4(h0, h1, M, D) {
    const A = mvEnd(3), tP = .2, tA = .62, tL = .68, tF = .76, tS = .88;
    const P1 = sp({ hx: 19, hy: -52, ln: .2, bd: -.2, tw: -.3, frx: A.frx - D(tP), pr: .6, flx: 13, fly: -9, nk: -.2 }, A), H = sp({ hx: 18, hy: -60, ln: .03, bd: -.22, tw: 0, frx: 19.5, fry: -5, flx: 16.5, fly: -10, nk: -.25, sq: 1.03 }, A);
    const H2 = sp({ hx: 15, hy: -57, ln: .12, tw: .2, frx: 26, fry: -3, flx: 4, fly: -7, sq: 1 }, H), F = sp({ hx: 12, hy: -45, ln: .5, bd: -.22, tw: .5, frx: 34 + D(1) - D(tL), fry: 0, flx: -26, fly: 0, pl: .8, nk: -.3 }, A), E = sp({ hy: -47, ln: .42, bd: -.26, nk: -.26 }, F);
    return { B: [[0, A], [tP, P1], [.42, H], [.6, H2], [tF, F], [1, E]], PL: [[1, 0, tP], [1, tL, 1], [0, tF - .02, 1]],
      N: [[0, 26, 7], [tP, 5, 9], [.36, 26, 2], [tA, 18, -16], [tF, 26, 14], [tS, 25, 17], [1, 24, 16]], F: [[0, 24, 12], [tP, 9, 14], [.36, -22, 6], [tA, -21, 2], [tF, -15, -11], [1, -16, -9]],
      KA: [[0, 0, 1], [tP, .6, 1], [.36, 0, 1], [tA, -1.2, 1], [tF, .9, 1], [tS, 1.1, 1], [1, 1.0, 1]], KB: [[0, .1, 1], [tP, 1.0, 1], [.36, Math.PI, -1], [tA, Math.PI + .1, -1], [tF, 4.1, -1], [1, 4.0, -1]],
      P(u, S) { S.yw = TAU * sst(.17, tA, u); } };
  },
  /* 5 · H1: tajo amplio. Armado: recoge el pie de atrás, carga el peso en él y se enrosca mientras la losa sube despacio por detrás hasta quedar alta sobre el hombro (pausa corta).
     Tajo: la cadera sale primero con el paso, luego los hombros, luego los brazos y al final la hoja, que da UN solo arco continuo por encima (lenta al salir, rapidísima al cruzar
     por delante en la ventana de golpe, frenando después); el pie de delante se planta en el impacto. Remate: el cuerpo sigue el giro, la hoja rebasa, pierde altura y descansa delante */
  5(h0, h1, M, D) {
    const A = stance0(), R0 = A.sa, uL = mvUL(M), tG = h0 * .26, tW = h0 * .6, tH = h0 * .74, tV = h0 * .89, tI = lerp(h0, h1, .3), tF = lerp(h0, h1, .58), tS = lerp(h1, 1, .42), tN = h0;
    const G = sp({ hx: -4, hy: -46, ln: .44, tw: -.45, flx: -24, fly: -6, pl: .8 }, A), W = sp({ hx: -5, hy: -49.5, ln: .2, bd: -.26, tw: -.9, frx: 14, pr: .45, flx: 0, fly: 0, pl: .15, nk: -.2 }, A);
    const Wh = sp({ hx: -3, hy: -48.5, ln: .2, tw: -.86, frx: 18, fry: -3, pr: .3 }, W), V = sp({ hx: 3, hy: -48.5, ln: .27, bd: -.25, tw: -.45, frx: 27 + D(1) - D(tN), fry: -6, pr: -.1, pl: .45, nk: -.26 }, W);
    const C = sp({ hx: 8, hy: -47.5, ln: .37, bd: -.22, tw: .15, frx: 31 + D(1) - D(tN), fry: -2, pr: 0, pl: .7, nk: -.3 }, W), F = sp({ hx: 14, hy: -44, ln: .53, bd: -.18, tw: .9, fry: 0, pl: .9, nk: -.24 }, C);
    const T = sp({ hx: 16, hy: -43.5, ln: .58, bd: -.16, tw: 1.05, pl: .95, nk: -.18 }, F), S2 = sp({ hx: 13, hy: -45.5, ln: .49, bd: -.19, tw: .7, pl: .8, nk: -.23 }, F);
    const E = spRest(sp({ hx: 11, hy: -46, ln: .46, bd: -.2, tw: .55, pl: .7, nk: -.25, ed: 1, nx: 20, ny: 20 }, F), 1), aE = TAU + E.sa;
    return { B: [[0, A], [tG, G], [tW, W], [tH, Wh], [tV, V], [h0, C], [tI, F], [h1, T], [tS, S2], [1, E]], PL: [[0, Math.max(uL, tW), 1], [1, tN, 1]],
      N: [[0, -2, 22], [tG, -7, 20], [tW, -13, 6], [tH, -12, 2], [tV, 0, -15], [h0, 13, -13], [tI, 24, -5], [tF, 27, 3], [h1, 26, 9], [tS, 22, 17], [1, 20, 20]],
      W: [[0, R0, 1, -1, 0], [tG * .5, R0 + .02, 1, -1, 0], [tG, R0 + .2, 1, -1, 0], [tW, 3.72, 1, 1, 0], [tH, 3.86, 1, 1, 0], [tV, 4.45, 1, 1, 0], [h0, 5.32, 1, 1, 1], [tI, 6.3, 1, 1, 1], [tF, 6.56, 1, 1, 1], [h1, 6.69, 1, 1, 1], [tS, aE, 1, 1, 1], [1, aE, 1, 1, 1]],
      ED: [[0, -1], [tG, -1], [tW * .85, 1], [1, 1]], LZ: [[0, 0], [tV - .012, 0], [tV + .004, 1], [1, 1]] };
  },
  /* 6 · H2: golpe vertical. Se agacha, y al crecer de puntillas con la espalda arqueada las manos suben primero y la hoja las sigue colgando por detrás (se retrasa);
     luego la cadera cae al fondo, las manos tiran y la hoja da el latigazo por encima acelerando hasta clavarse (llega al suelo a toda velocidad y vibra). front: variante
     para cuando la losa ya está DELANTE (tras el tajo 5): la levanta de frente hasta la vertical y la deja caer a la espalda en vez de teletransportarla atrás */
  6: mvH2(0), 106: mvH2(1),
  /* 7 · HL: lanzador. La losa sale de atrás barriendo baja por detrás de sus piernas, asoma delante y sube de filo hasta la vertical mientras ella crece de puntillas
     con la pierna de atrás levantada (arabesco); la rueda sigue por arriba y la deja caer otra vez al arrastre */
  7(h0, h1, M, D) {
    const A = stance0(), R0 = A.sa, tW = h0 * .5, t3 = lerp(h1, 1, .5), uL = mvUL(M), tN = lerp(tW, h0, .9), rem = D(1) - D(tN);
    const W = sp({ hx: -6, hy: -43.5, ln: .56, bd: -.2, tw: -.6, frx: 15, flx: -36, pl: .3, nk: -.22 }, A), C = sp({ hx: 5, hy: -46, ln: .42, bd: -.22, tw: .1, frx: 17 + rem, fry: -1, pl: .75, nk: -.3 }, A);
    const F = sp({ hx: 8, hy: -57.5, ln: -.12, bd: -.32, tw: .55, pr: .7, flx: -20, fly: -12, pl: .9, nk: -.42, sq: 1.04 }, C), T = sp({ hx: 5, hy: -52, ln: .02, bd: -.2, tw: .3, pr: .2, flx: -30, fly: -3, pl: .6, nk: -.2, sq: 1 }, C);
    const Wk = [[0, R0, 1, -1, 0], [tW * .6, R0 + .02, 1, -1, 0]].concat(orbRows(tW, h0, Math.PI, 1.9 * Math.PI, -.3, 0, 6, R0, -1, -1, 0, 1), [[lerp(h0, h1, .45), -.6, 1, -1, 1], [h1, -1.65, 1, -1, 1], [t3, -2.6, 1, -1, .7], [1, R0 - TAU, 1, -1, 0]]);
    return { B: [[0, A], [tW, W], [h0, C], [h1, F], [t3, T], [1, sp({ frx: 17 + rem }, A)]], PL: [[0, uL, lerp(h0, h1, .3)], [1, tN, 1]],
      N: [[0, -2, 22], [tW, -9, 24], [lerp(tW, h0, .6), 4, 26], [h0, 16, 22], [lerp(h0, h1, .5), 23, 6], [h1, 13, -15], [t3, 2, 4], [1, -2, 22]], W: Wk };
  },
  /* 8 · HC: suelta la carga: salto largo con la espalda arqueada y arco enorme por encima que revienta contra el suelo */
  8(h0, h1, M, D) {
    const A = charge0(), tW = h0 * .5, tq = h0 * .8, ti = lerp(h0, h1, .62), th = lerp(h0, ti, .5), tb = lerp(ti, 1, .2), te = lerp(ti, 1, .5), tN = ti - .01, tFo = ti + .03;
    const U = sp({ hx: 0, hy: -60, ln: 0, bd: -.3, tw: -.4, frx: 15, fry: -22, pr: 0, flx: -16, fly: -7, pl: .9, nk: -.3, sq: 1.05, en: -1 }, A), Dd = sp({ hx: 9, hy: -54, ln: .4, bd: -.12, tw: .25, frx: 32, fry: -9, pr: 0, flx: -22, fly: -9, pl: .9, nk: -.15, en: 0 }, A);
    const I = spRest(sp({ hx: 15, hy: -40.5, ln: .86, bd: -.12, tw: .6, frx: 36 + D(1) - D(tN), fry: 0, pr: 0, flx: -27, fly: 0, pl: .9, nk: -.1, sq: .93, ed: 1, gc: 1, sl: 1.1, nx: 24, ny: 14, en: 1 }, A), 1); I.sa += .03;
    const Bo = sp({ hx: 17, hy: -45, ln: .74, bd: -.22, nk: -.22, sq: 1.02 }, I), E = sp({ hy: -41.5, ln: .82, sq: 1, bd: -.14 }, I), Z = sp({ hx: 12, hy: -45.5, ln: .6, bd: -.2, nk: -.28 }, E), aI = TAU + I.sa;
    /* la hoja se retrasa al saltar (cede un poco hacia atrás), sube con las manos y da el latigazo acelerando hasta el suelo */
    return { B: [[0, A], [tW, U], [h0, Dd], [ti, I], [tb, Bo], [te, E], [1, Z]], PL: [[1, tN, 1], [0, tFo, 1]], q: ti, aMax: aI,
      N: [[0, -14, 16], [tW * .5, -20, 4], [tW, -7, -20], [tq, 3, -23], [h0, 11, -16], [th, 21, -1], [ti, 24, 14], [1, 24, 14]],
      W: [[0, A.sa, 1, 1, 0], [tW * .32, A.sa - .08, 1.02, 1, 0], [tW, 3.78, 1.08, 1, 0], [tq, 4.4, 1.1, 1, 0], [h0, 4.82, 1.1, 1, 1], [th, 5.58, 1.1, 1, 1], [ti, aI, 1.1, 1, 1], [ti + .05, aI + .5, 1.1, 1, 1], [ti + .12, aI, 1.1, 1, 1], [1, aI, 1.1, 1, 1]],
      LZ: [[0, 0], [lerp(tq, h0, .3) - .006, 0], [lerp(tq, h0, .3) + .008, 1], [1, 1]], GC: [[0, 0], [h0, 0], [lerp(h0, ti, .7), 1], [1, 1]] };
  },
  /* 9 · AL1 / 10 · AL2: cortes aéreos (mismas manos que L1 y L2), piernas en tijera */
  9(h0, h1) {
    const A = air0(), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5), tM = lerp(tW, tF, .45);
    const W = sp({ ln: .08, bd: -.26, tw: -.45, frx: 14, fry: -31, flx: -14, fly: -6, nk: -.18 }, A), F = sp({ ln: .5, bd: -.2, tw: .65, frx: 21, fry: -9, flx: -18, fly: -25, nk: -.3 }, A), E = sp({ ln: .44, tw: .5, frx: 20, fry: -11, flx: -17, fly: -23 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], N: [[0, 16, 9], [tW, -2, -6], [tM, 21, -9], [tF, 27, 13], [tS, 25, 17], [1, 24, 17]], F: [[0, -12, 14], [tW, 9, 14], [tF, -17, 11], [1, -16, 13]],
      KA: [[0, -.5, 1], [tW, -2.3, 1], [tM, -.75, 1], [tF, .75, 1], [tS, 1.05, 1], [1, .95, 1]], KB: [[0, 2.6, -1], [tW, 1.5, -1], [tF, 2.8, -1], [1, 2.72, -1]] };
  },
  10(h0, h1) {
    const A = mvEnd(9), tW = h0 * .8, tF = lerp(h0, h1, .78), tS = lerp(h1, 1, .5), tM = lerp(tW, tF, .5);
    const W = sp({ ln: .48, tw: .8, bd: -.16 }, A), F = sp({ ln: .04, bd: -.32, tw: -.5, frx: -7, fry: -3, flx: 14, fly: -28, nk: -.32 }, A), E = sp({ ln: .08, tw: -.42, bd: -.28 }, F);
    return { B: [[0, A], [tW, W], [tF, F], [1, E]], N: [[0, 24, 17], [tW, 20, 16], [tF, -14, 15], [1, -15, 17]], F: [[0, -16, 13], [tW, 4, 22], [tM, 22, 12], [tF, 27, -8], [tS, 25, -12], [1, 24, -11]],
      KA: [[0, .95, 1], [tW, 1.1, 1], [tF, 2.5, -1], [1, 2.6, -1]], KB: [[0, 2.72, -1], [tW, 2.0, -1], [tM, .9, -1], [tF, -.7, -1], [tS, -1.0, -1], [1, -.9, -1]] };
  },
  /* 11 · AL3: voltereta recogida con las dos hojas abiertas como aspas; al abrirse queda arqueada, un brazo abajo delante y el otro arriba atrás */
  11(h0, h1) {
    const A = air0(), t0 = h0 * .6, t1 = lerp(h1, 1, .35), tm = lerp(t0, t1, .5);
    const T = sp({ hy: -57, ln: .5, bd: .26, tw: .1, frx: 12, fry: -33, flx: 2, fly: -28, nk: .22, ef: -1 }, A), T2 = sp({ rot: Math.PI }, T), T3 = sp({ rot: TAU }, T);
    const O = sp({ hy: -56, ln: .2, bd: -.26, tw: .4, frx: 14, fry: -12, flx: -16, fly: -20, nk: -.15, rot: TAU, ef: 1 }, A);
    return { B: [[0, A], [t0, T], [tm, T2], [t1, T3], [1, O]], N: [[0, 16, 9], [t0, 23, 6], [t1, 23, 6], [1, 24, 14]], F: [[0, -12, 14], [t0, -17, 9], [t1, -17, 9], [1, -15, -9]],
      KA: [[0, -.5, 1], [t0, -.1, 1], [t1, .05, 1], [1, .95, 1]], KB: [[0, 2.6, -1], [t0, 3.05, -1], [t1, 3.2, -1], [1, 4.0, -1]] };
  },
  /* 13 · CT: contragolpe. Arranca la losa clavada de la guardia y sale en un gran paso volado (las piernas abiertas en el aire) mientras la losa da la rueda entera,
     de delante hacia arriba y hasta caer otra vez al arrastre */
  13(h0, h1, M, D) {
    const A = guard0(), I0 = stance0(), R0 = I0.sa, d = h1 - h0, tW = h0 * .8, tc = h0 + d * .2, tu = h0 + d * .52, tk = h0 + d * .84, te = Math.min(.94, h1 + (1 - h1) * .5), tFo = lerp(tk, te, .6);
    const W = sp({ hx: -7, hy: -47.5, ln: .4, bd: -.1, tw: .55, nk: -.05 }, A), C = sp({ hx: 4, hy: -52, ln: .4, bd: -.2, tw: .1, frx: 28, fry: -9, flx: -22, fly: -6, pl: .9, two: 1, op: 0, nk: -.3 }, A);
    const U = sp({ hx: 8, hy: -57.5, ln: -.12, bd: -.32, tw: -.45, frx: 32, fry: -7, flx: -30, fly: -11, pl: .9, nk: -.4, sq: 1.04, two: 1, op: 0 }, A);
    const K = sp({ hx: 4, hy: -51, ln: .22, bd: -.22, tw: -.5, frx: 17 + D(1) - D(tk), fry: 0, flx: -36, fly: -5, pl: .8, two: 1, op: 0, nk: -.25 }, A), E = sp({ frx: K.frx }, I0);
    return { B: [[0, A], [tW, W], [tc, C], [tu, U], [tk, K], [te, E], [1, E]], PL: [[1, tk, 1], [0, tFo, 1]], q: te - .04, qa: -.5,
      N: [[0, 25, 3], [tW, 23, 5], [tc, 24, 8], [tu, 18, -6], [tk, 2, 6], [te, -2, 22], [1, -2, 22]],
      W: [[0, 1.62, .72, -1, 1], [tW, 1.68, .72, -1, 1], [lerp(tW, tc, .45), 1.2, .8, -1, 1], [tc, 0, 1, -1, 1], [tu, -1.57, 1, -1, 1], [tk, -Math.PI, 1, -1, .4], [te, R0 - TAU, 1, -1, 0], [1, R0 - TAU, 1, -1, 0]], GC: [[0, 1], [tW, 1], [lerp(tW, tc, .5), 0], [1, 0]] };
  },
  /* 14 · RS: espiral ascendente. Despega girando sobre su eje con el cuerpo estirado, una pierna en punta y la otra recogida a la rodilla (pirueta), las dos hojas abiertas
     a distinta altura dibujan una hélice; al final se abre arqueada. Vueltas según MOVES.hits */
  14(h0, h1, M) {
    const A = air0(), turns = Math.max(2, Math.round((M.hits || 4) * .6)), tS = Math.min(.14, h0 + .04), tE = Math.max(Math.min(h1, .9), .7), tM = lerp(tS, tE, .5);
    const S1 = sp({ hx: 0, hy: -58, ln: .04, bd: -.16, tw: 0, frx: 7, fry: -25, flx: -1, fly: -1, nk: -.2, sq: 1.04 }, A), S2 = sp({ ln: 0, bd: -.26, frx: 6, fry: -27, nk: -.3 }, S1), S3 = sp({ ln: .02, bd: -.2, fry: -24 }, S1);
    const O = sp({ hx: 0, hy: -56, ln: -.04, bd: -.32, tw: .3, frx: 15, fry: -27, flx: -16, fly: -6, nk: -.35, sq: 1 }, A);
    /* perfil de giro: acelera, velocidad constante, frena; la integral (tabla) da el ángulo y acaba en un número entero de vueltas */
    const Y = [0], spd = u => sst(0, tS + .04, u) * (1 - .8 * sst(tE - .08, 1, u)); for (let i = 1; i <= 64; i++) Y.push(Y[i - 1] + spd((i - .5) / 64));
    const yw = u => { const x = clamp(u, 0, 1) * 64, i = Math.min(63, Math.floor(x)); return TAU * turns * lerp(Y[i], Y[i + 1], x - i) / Y[64]; };
    return { B: [[0, A], [tS, S1], [tM, S2], [tE, S3], [1, O]], N: [[0, 16, 9], [tS, 25, 3], [tE, 21, -17], [1, 24, -4]], F: [[0, -12, 14], [tS, -23, 15], [tE, -23, -2], [1, -20, -8]],
      KA: [[0, -.5, 1], [tS, -.25, 1], [tE, -.8, 1], [1, -.5, 1]], KB: [[0, 2.6, -1], [tS, 2.75, -1], [tE, 3.5, -1], [1, 3.9, -1]], P(u, S) { S.yw = yw(u); } };
  },
  /* 15 · AF: remate aéreo. Se recoge y da una voltereta hacia delante con la losa arriba; al abrirse, arqueada, la losa pasa por encima y cae en vertical */
  15(h0, h1) {
    const A = sp({ two: 1, nx: -6, ny: 18, sa: 3.2, bx: 6, by: 20, op: 0 }, K_APX), tT = h0 * .5, tO = h0, tH = lerp(h0, h1, .55), tE = h1;
    const T = sp({ hy: -57, ln: .55, bd: .26, tw: 0, frx: 12, fry: -34, flx: 3, fly: -29, nk: .25, en: -1 }, A), O = sp({ hy: -57, ln: .05, bd: -.3, tw: .2, frx: -4, fry: -10, flx: -22, fly: -16, nk: -.3, en: -1, sq: 1.04 }, A);
    const Fp = sp({ hy: -55, ln: .55, bd: -.05, tw: .55, frx: 6, fry: -16, flx: -20, fly: -22, nk: .05, en: 0 }, A), E = sp({ ln: .4, bd: -.1, tw: .45, frx: 10, fry: -8, flx: -16, fly: -18, en: 1 }, Fp);
    return { B: [[0, A], [tT, T], [tO, O], [tE, Fp], [1, E]], N: [[0, -6, 18], [tT, 2, -16], [tO, 2, -22], [tH, 22, -6], [tE, 23, 10], [1, 20, 16]],
      W: [[0, 3.2, 1, -1, 0], [tT, 3.9, 1, 1, .3], [tO, 4.75, 1, 1, 1], [tH, TAU + .05, 1, 1, 1], [tE, TAU + 1.2, 1, 1, 1], [1, TAU + 1.42, 1, 1, 1]],
      P(u, S) { S.rot = TAU * sst(.03, tH, u); S.sa -= S.rot; } };
  }
};
const _MV = {};
const mvDef = n => (typeof MOVES !== 'undefined' && MOVES[n > 100 ? n - 100 : n]) || null;      /* 100 + n = variante de animación del movimiento n */
const MV_DEF = { dur: .3, hit: [.25, .6], step: 0, w: 'light' };
function mvGet(n) {
  const M = mvDef(n) || MV_DEF, hit = M.hit || MV_DEF.hit, h0 = clamp(+hit[0] || 0, .04, .9), h1 = clamp(+hit[1] || 0, h0 + .05, .98), key = [h0, h1, M.dur, M.step, M.hits, M.w].join(); let T = _MV[n];
  if (!T || T.key !== key || T.ps !== _SWPs) {
    const M2 = Object.assign({}, MV_DEF, M, { hit: [h0, h1] }), uL = mvUL(M2), D0 = (M2.step || 0) / LAMB / HSC;
    T = { key, ps: _SWPs, h0, h1, uL, M: M2, D: u => u <= uL || M2.air ? 0 : D0 * (1 - Math.exp(-LAMB * (u - uL) * M2.dur)) }; _MV[n] = T;      /* avance nominal de la raíz hasta u (unidades locales) */
    Object.assign(T, MVB[n](h0, h1, M2, T.D)); T.light = !T.W;
    if (T.PL) T.px = T.PL.map(q => mixKeys(T.B, q[1])[q[0] ? 'frx' : 'flx']);
  }
  return T;
}
/* avance real de la raíz hasta u: se deduce de p.vx (game.js sólo la frena con la exponencial), así que cuenta con el enemigo que corta el paso */
function mvDisp(p, T) {
  const M = T.M; if (M.air || p.onG === false || !(M.step > 0)) return null;
  const t = p.st_t, tl = T.uL * M.dur; if (p.lunged === false || t < tl) return () => 0;
  const v0 = clamp((p.vx || 0) * p.face * Math.exp(LAMB * (t - tl)), 0, M.step * 1.05) / LAMB / HSC, un = t / M.dur;
  return u => u <= T.uL ? 0 : v0 * (1 - Math.exp(-LAMB * (Math.min(u, un) - T.uL) * M.dur));
}
function spMove(n, u, D, tA) {
  const T = mvGet(n), S = mixKeys(T.B, u);
  /* acción solapada: el torso llega un pelo después que la cadera y los pies, y la cabeza después que el torso */
  { const s = 4 * u * (1 - u), L1 = mixKeys(T.B, u - .035 * s), L2 = mixKeys(T.B, u - .07 * s); S.ln = L1.ln; S.bd = L1.bd; S.tw = L1.tw; S.nk = L2.nk; }
  if (T.N) { S.nx = trk(T.N, u, 1); S.ny = trk(T.N, u, 2); }
  if (T.F) { S.bx = trk(T.F, u, 1); S.by = trk(T.F, u, 2); }
  if (T.W) { S.sa = trk(T.W, u, 1); S.sl = trk(T.W, u, 2); S.ed = trk(T.W, u, 3); S.lz = clamp(trk(T.W, u, 4), 0, 1); S.wm = 0; } else { S.ka = trk(T.KA, u, 1); S.ea = trk(T.KA, u, 2); S.kb = trk(T.KB, u, 1); S.eb = trk(T.KB, u, 2); S.wm = 1; S.two = 0; }
  if (T.ED) S.ed = trk(T.ED, u, 1) < 0 ? -1 : 1; if (T.LZ) S.lz = clamp(trk(T.LZ, u, 1), 0, 1); if (T.aMax !== undefined && S.sa > T.aMax) S.sa = T.aMax;      /* canto y capa con sus propias claves; la hoja no rebasa el suelo */
  if (T.GC) S.gc = clamp(trk(T.GC, u, 1), 0, 1);
  if (T.P) T.P(u, S);
  /* la losa vibra al clavarse */
  if (T.q !== undefined && u > T.q && tA !== undefined) { const t = (u - T.q) * T.M.dur; S.sa += (T.qa || 1) * .035 * Math.exp(-t / .07) * Math.sin(t * 75); }
  /* pies plantados: fijos en el mundo mientras la raíz avanza */
  if (T.PL) { D = D || T.D;
    for (let i = 0; i < T.PL.length; i++) { const q = T.PL[i]; if (u <= q[1]) continue; const f = q[0] ? 'frx' : 'flx', uu = Math.min(u, q[2]); let x = T.px[i] - (D(uu) - D(q[1]));
      const reach = Math.sqrt(Math.max(1, 53 * 53 - Math.pow(Math.min(0, S.hy + 8), 2))), lo = S.hx - reach + 1; if (x < lo + 4) x = lo + 4 - 4 * (1 - Math.exp((x - lo - 4) / 4));      /* no más lejos de lo que da la pierna */
      S[f] = u > q[2] ? lerp(x, S[f], sst(q[2], Math.min(1, q[2] + .16), u)) : x; if (u <= q[2]) S[q[0] ? 'fry' : 'fly'] *= 1 - sst(q[1], q[1] + .05, u); } }
  return S;
}
function mvEnd(n) { const T = mvGet(n); if (!T.E) { T.E = spMove(n, 1); T.E.rot = 0; T.E.yw = 0; if (T.W) T.E.sa = trk(T.W, 1, 1); } return T.E; }
/* 12 · AH: picado. Cae arqueada con las piernas recogidas atrás y la losa de punta bajo ella; al clavarla aterriza con una rodilla en tierra y se alza */
const dive0 = () => sp({ hx: 0, hy: -56, ln: .1, bd: -.24, tw: .25, frx: 2, fry: -22, flx: -20, fly: -30, nk: .16, sa: Math.PI / 2 + .04, sl: .86, ed: -1, gc: 1, lz: 1, nx: 20, ny: 15 });
const imp0 = () => { const D = dive0(), g = spGrip(D), S = sp({ hx: -11, hy: -33, ln: .3, bd: -.12, tw: .35, frx: 10, fry: 0, flx: -33, fly: 0, pl: 1.1, pr: 0, nk: .16, sq: .95 }, D), s = spSh(S); return spRel(S, g[0] - s[0], -64 - s[1]); };
function spPlunge(p) {
  const t = p.st_t, D = dive0();
  if (!p.plunged) { const k = sst(0, .16, t), S = spMix(spAirH(p), D, k); S.sq = 1 + .06 * k; S.fly += Math.sin(p.time * 9) * 1.2; S.fry += Math.cos(p.time * 8) * 1; return S; }
  const k = clamp(1 - ((p.atkDur || t) - t) / .24, 0, 1), q = sst(0, .3, k), S = spMix(D, imp0(), q), r = sst(.35, 1, k);
  S.hy -= 6 * r; S.nk -= .3 * r; S.bd -= .08 * r; S.sq = lerp(S.sq, 1, sst(.3, .8, k)); if (k > 0) S.sa += .03 * Math.exp(-k * .24 / .07) * Math.sin(k * .24 * 75); return S;
}
const plungeEnd = () => { const S = imp0(); S.hy -= 6; S.nk -= .3; S.bd -= .08; S.sq = 1; return S; };
function spAtk(p) {
  let n = p.atkN; if (!MVB[n] && n !== 12) n = p.onG === false ? 9 : 1;
  if (n === 12) return spPlunge(p);
  if (n === 6 && p.swFrom !== undefined && p.swFrom < SWA_L * .5 && Math.cos(p.swFrom) > .25) n = 106;      /* la losa ya estaba delante: la alza de frente */
  const T = mvGet(n), dur = p.atkDur > 0 ? p.atkDur : T.M.dur, u = clamp(p.st_t / dur, 0, 1), S = spMove(n, u, mvDisp(p, T), p.st_t);
  if (n === 8 && p.atkK < 1) S.sl = 1 + (S.sl - 1) * clamp(p.atkK, 0, 1);      /* golpe cargado a medias: arco algo menor */
  return alive(S, p, .45 * sst(.75, 1, u) + .12);
}
/* ángulos de la hoja activa de cada movimiento (compatibilidad): ATK_ARC[n] = [inicio de la ventana, fin], atkCurve(p,u) = {a, e} */
function atkCurve(p, u) {
  let n = p.atkN; if (!MVB[n]) n = 1; const T = mvGet(n), S = spMove(n, clamp(u, 0, 1));
  return { a: T.light ? S.ka : S.sa + S.rot, e: clamp((u - T.h0) / (T.h1 - T.h0), -.25, 1.08) };
}
const ATK_ARC = {};
MVB[16] = MVB[13]; MVB[17] = MVB[6]; MVB[18] = MVB[3];   /* remates tras pausa: misma coreografía con sus propios tiempos */
for (let n = 1; n <= 18; n++) Object.defineProperty(ATK_ARC, n, { enumerable: true, get() { if (n === 12) return [Math.PI / 2, Math.PI / 2]; const T = mvGet(n), a = spMove(n, T.h0), b = spMove(n, T.h1); return T.light ? [a.ka, b.ka] : [a.sa + a.rot, b.sa + b.rot]; } });

/* ---------- qué arma lleva fuera de los golpes: sólo depende de p.lastN y p.since ---------- */
const L_HOLD = .5, REC_T = .56, REC_N = { 5: 1, 6: 1, 8: 1, 12: 1, 15: 1 };
function seaxK(p) { const M = mvDef(p.lastN); return M && M.w === 'light' && p.since < L_HOLD + .16 ? 1 - sst(L_HOLD, L_HOLD + .16, p.since) : 0; }
/* tras un pesado que acaba con la losa delante: la desclava y la deja volver sola por DETRÁS de ella (punta arriba, tapada por el cuerpo) hasta el arrastre;
   el cuerpo acompaña el giro: se alza, se abre y vuelve a hundirse en la guardia */
function spRecover(E, S, k) {
  const e = sst(0, .94, k), o = spMix(E, S, eio(sst(.05, 1, k))), a0 = angN(E.sa), aE = S.sa - TAU, a = lerp(a0, aE, e), up = Math.sin(Math.PI * e);      /* un solo giro continuo: de delante, por arriba, hasta el arrastre */
  o.sa = a; o.sl = lerp(E.sl, 1, sst(0, .3, e)) * (1 - .1 * up); o.ed = a > -2.3 ? E.ed : S.ed; o.gc = E.gc * (1 - sst(0, .2, k)); o.lz = a > -1.72 ? E.lz : 0; o.two = lerp(E.two, S.two, sst(.5, 1, k));
  o.ny -= 15 * up; o.nx -= 3 * up;                                                         /* las manos suben con la hoja: pasa por encima del hombro, no por dentro del cuerpo */
  const h = Math.sin(Math.PI * sst(0, 1, k)); o.hy -= 5 * h; o.ln -= .2 * h; o.bd -= .08 * h; o.tw -= .35 * h; o.nk -= .08 * h; return o;
}
function spIdleRec(p) { const n = p.lastN, s = p.since, S = spIdleH(p); return s < REC_T && REC_N[n] && mvDef(n) ? spRecover(n === 12 ? plungeEnd() : mvEnd(n), S, s / REC_T) : S; }
function spIdle(p) {
  const n = p.lastN, s = p.since, M = mvDef(n), S = spIdleRec(p);
  if (!M || !(s < 1) || M.w !== 'light') return S;
  const k = seaxK(p); if (!(k > 0)) return S;
  let L = spReady(p); if (!M.air && MVB[n] && s < .22) L = spMix(mvEnd(n), L, eio(sst(0, .22, s)));
  return spMix(S, L, k);
}

/* ---------- de la pose clave a la pose dibujable ---------- */
const YB0 = .5;                                               /* ancho mínimo del cuerpo al pasar de frente en una pirueta */
function spPose(S) {
  const sl = Math.sin(S.ln), cl = Math.cos(S.ln), hip = [S.hx, S.hy], sh = [S.hx + sl * 31, S.hy - cl * 31], na = S.ln + S.nk * .35;
  const head = [sh[0] + Math.sin(na) * 10.6 + 1.4, sh[1] - Math.cos(na) * 10.6], hd = [sh[0] + S.nx, sh[1] + S.ny], hb = [sh[0] + S.bx, sh[1] + S.by], fL = [S.flx, S.fly], fR = [S.frx, S.fry];
  hb[0] = lerp(hb[0], hd[0] - Math.cos(S.sa) * SW_FAR * S.sl, S.two); hb[1] = lerp(hb[1], hd[1] - Math.sin(S.sa) * SW_FAR * S.sl, S.two);
  let r = S.rot % TAU; if (r < 0) r += TAU; if (r < 1e-4 || r > TAU - 1e-4) r = 0;
  if (r) { const c = Math.cos(r), s = Math.sin(r), cx = S.hx, cy = S.hy - 8; for (const v of [hip, sh, head, hd, hb, fL, fR]) { const x = v[0] - cx, y = v[1] - cy; v[0] = cx + x * c - y * s; v[1] = cy + x * s + y * c; } }
  let gA = S.sa + r, kA = S.ka + r, kB = S.kb + r, slp = S.sl, ksA = 1, ksB = 1, yw = S.yw % TAU; if (yw < 0) yw += TAU; if (yw < 1e-4 || yw > TAU - 1e-4) yw = 0;
  /* pirueta: lo que se aleja del eje (manos, pies, hojas) se proyecta con el coseno del giro; el cuerpo se dibuja estrechado y pasa de un perfil al otro */
  if (yw) { const c = Math.abs(Math.cos(yw)), m = c / (YB0 + (1 - YB0) * c), cx = hip[0], pj = a => [Math.atan2(Math.sin(a), Math.cos(a) * m), Math.hypot(Math.sin(a), Math.cos(a) * m)];
    for (const v of [sh, head, hd, hb, fL, fR]) v[0] = cx + (v[0] - cx) * m;
    let q = pj(gA); gA = q[0]; slp *= q[1]; q = pj(kA); kA = q[0]; ksA = q[1]; q = pj(kB); kB = q[0]; ksB = q[1]; }
  return { hip, sh, head, fL, fR, hd, hb, gA: angN(gA), sl: slp, ed: S.ed, kA: angN(kA), kB: angN(kB), ksA, ksB, ea: S.ea, eb: S.eb, wm: S.wm, lz: S.lz, lean: S.ln + r, tw: S.tw, bd: S.bd, two: S.two,
    pL: S.pl, pR: S.pr, ap: S.ap, nk: S.nk, sq: S.sq, gc: S.gc, en: S.en, ef: S.ef, op: S.op, rot: r, yw, raw: 0 };
}
/* remata una pose: hoja activa (swA), escorzo contra el suelo (slF) y ancho del cuerpo en la pirueta (yb) */
function poFin(po) {
  po.swA = po.wm > .5 ? po.kA + SWA_L : po.gA;                      /* + 8 vueltas = "era un seax" */
  const G = (po.gy || 0) - .25, f = po.wm > .6 || po.rot ? po.sl : swFit(po.hd[1], po.gA, po.ed, po.sl, G);
  po.slF = lerp(f, po.sl, sst(.3, .7, po.gc || 0));
  const c = Math.cos(po.yw || 0); po.yb = po.yw ? (c < 0 ? -1 : 1) * (YB0 + (1 - YB0) * Math.abs(c)) : 1; return po;
}
/* aterrizaje de gata: se hunde blanda sobre las rodillas, rebota un poco por encima y se asienta. t = segundos desde que tocó el suelo */
function landK(t) { const x = t / .06; return x * Math.exp(1 - x) - .16 * sst(.17, .3, t) * (1 - sst(.3, .5, t)); }
const TURN_T = .2;
const BW = { idle: 13, run: 19, jump: 22, fall: 20, dash: 36, guard: 30, hurt: 44, cast: 30, dead: 24, charge: 17 };
function heroPose(p) {
  let S; const st = p.state, lk = st === 'atk' || st === 'charge' ? 0 : seaxK(p); let bw = BW[st] || 18;
  switch (st) {
    case 'run': S = spRun(p, lk); break;
    case 'jump': case 'fall': S = spAir(p, lk); break;
    case 'dash': S = spDash(p, lk); break;
    case 'guard': S = spGuard(p, lk); break;
    case 'hurt': S = spHurt(p, lk); break;
    case 'cast': S = spCast(p, lk); break;
    case 'dead': S = spDead(p, lk); break;
    case 'charge': S = spCharge(p); break;
    case 'atk': { S = spAtk(p); const M = mvDef(p.atkN); bw = M && M.w === 'light' ? 62 : p.atkN === 13 || p.atkN === 8 ? 44 : 34; break; }
    default: S = spIdle(p);
  }
  const tl = .14 - p.landT;
  if (p.onG !== false && p.landT !== 0 && tl >= 0 && tl < .5 && st !== 'dead' && !S.rot) { const q = landK(tl), g = S.gc < .5 && S.wm < .5 && S.lz < .5 && S.sa > 2.3 && S.sa < 3.6;
    S.hy += 8.5 * q; S.bd += .1 * q; S.ln += .09 * q; S.nk += .12 * q; S.sq *= 1 - .07 * Math.max(0, q); S.pl *= 1 - .6 * Math.max(0, q); S.pr *= 1 - .6 * Math.max(0, q); S.ny += 2 * q; S.by += 3 * q;
    if (g && (st === 'idle' || st === 'run')) spRest(S); }
  /* media vuelta: el cuerpo pivota sobre su eje (de perfil a perfil) en vez de invertirse en un cuadro */
  if (p.turnT > 0 && (st === 'idle' || st === 'run')) { const k = clamp(p.turnT / TURN_T, 0, 1); S.hy += 1.6 * Math.sin(Math.PI * k); }
  const po = spPose(S); po.gy = Math.max(0, (GY - p.y) / HSC); po.t = p.time; po.tag = st === 'atk' ? 'atk' + p.atkN : st; po.stt = p.st_t; po.bw = bw; return poFin(po);
}
/* ---------- mezcla entre poses: inercial. La pose mostrada sigue SIEMPRE a la pose objetivo sin retraso; al cambiar de estado (o reiniciarse el mismo) la diferencia
   entre lo que se veía y el nuevo objetivo se guarda como desfase, con la velocidad que llevaba cada parte, y ese desfase se apaga con un muelle crítico (entra y sale suave).
   Nada salta al cambiar de estado y el cuerpo conserva su impulso. El estado de la mezcla viaja en la pose devuelta (_m). ---------- */
const POSE_V = ['hip', 'sh', 'head', 'fL', 'fR', 'hd', 'hb'], POSE_S = ['tw', 'bd', 'two', 'pL', 'pR', 'ap', 'nk', 'sq', 'gc', 'en', 'ef', 'op', 'sl', 'ea', 'eb', 'wm', 'lz', 'ksA', 'ksB'],
  POSE_A = ['gA', 'kA', 'kB', 'lean', 'rot', 'yw'], POSE_01 = ['two', 'gc', 'op', 'wm', 'lz', 'ap'];
const VMAX = 520, AMAX = 16, SMAX = 9;
function blendPose(a, b, k) {
  const dt = a && a.t !== undefined && b.t !== undefined ? b.t - a.t : -1;
  if (!a || !a.hip || a.gA === undefined || !(dt > 0) || dt > .1) { b._m = null; return b; }
  let m = a._m; const pt = a._tg || a, tr = b.tag !== pt.tag || b.stt < pt.stt - 1e-6, o = Object.assign({}, b), cl = (v, lim) => clamp(v, -lim, lim);
  if (tr) {
    /* nuevo desfase = lo que se veía - el nuevo objetivo; velocidad = la que llevaba lo que se veía */
    const pv = a._pv, pd = a._pd > 0 ? a._pd : 0, n = { w: b.bw || 18, v: {}, s: {}, a: {}, fresh: 1 };
    for (const f of POSE_V) n.v[f] = [a[f][0] - b[f][0], pv && pd ? cl((a[f][0] - pv[f][0]) / pd, VMAX) : 0, a[f][1] - b[f][1], pv && pd ? cl((a[f][1] - pv[f][1]) / pd, VMAX) : 0];
    for (const f of POSE_S) n.s[f] = [(a[f] === undefined ? b[f] : a[f]) - b[f], pv && pd && pv[f] !== undefined ? cl((a[f] - pv[f]) / pd, SMAX) : 0];
    for (const f of POSE_A) { const x = a[f] === undefined ? b[f] : a[f]; n.a[f] = [angN(x - b[f]), pv && pd && pv[f] !== undefined ? cl(angN(x - pv[f]) / pd, AMAX) : 0]; }
    /* la losa nunca cruza por debajo del suelo: si el camino corto pasa por abajo, da la vuelta por arriba */
    if (a.wm < .5 && b.wm < .5 && (b.gy || 0) < 30 && !a.rot && !b.rot) { const d = n.a.gA[0]; let bad = 0;
      for (let i = 1; i < 6 && !bad; i++) { const s = i / 6, y = lerp(b.hd[1], a.hd[1], s) + Math.sin(b.gA + d * s) * SW_LEN * lerp(b.sl, a.sl, s) * .8; if (y > (b.gy || 0) + 14) bad = 1; }
      if (bad) { n.a.gA[0] = d > 0 ? d - TAU : d + TAU; n.a.gA[1] = 0; } }
    m = n;
  } else if (m && m.fresh) {
    /* un cuadro después ya se conoce la velocidad del nuevo objetivo: se descuenta para que la velocidad mostrada sea continua */
    m.fresh = 0;
    for (const f of POSE_V) { m.v[f][1] -= cl((b[f][0] - pt[f][0]) / dt, VMAX); m.v[f][3] -= cl((b[f][1] - pt[f][1]) / dt, VMAX); }
    for (const f of POSE_S) m.s[f][1] -= cl((b[f] - pt[f]) / dt, SMAX);
    for (const f of POSE_A) if (!(f === 'gA' && Math.abs(m.a.gA[0]) > Math.PI)) m.a[f][1] -= cl(angN(b[f] - pt[f]) / dt, AMAX);
  }
  if (m) {
    const w = m.w, e = Math.exp(-w * dt); let big = 0; const stp = (q, i) => { const x = q[i], v = q[i + 1], j = v + w * x; q[i] = (x + j * dt) * e; q[i + 1] = (v - j * w * dt) * e; return q[i]; };
    for (const f of POSE_V) { const q = m.v[f], x = stp(q, 0), y = stp(q, 2); o[f] = [b[f][0] + x, b[f][1] + y]; big = Math.max(big, Math.abs(x), Math.abs(y), Math.abs(q[1]) * .02, Math.abs(q[3]) * .02); }
    for (const f of POSE_S) { const q = m.s[f], x = stp(q, 0); o[f] = b[f] + x; big = Math.max(big, Math.abs(x) * 20, Math.abs(q[1]) * .4); }
    for (const f of POSE_A) { const q = m.a[f], x = stp(q, 0); o[f] = angN(b[f] + x); big = Math.max(big, Math.abs(x) * 30, Math.abs(q[1]) * .6); }
    for (const f of POSE_01) o[f] = clamp(o[f], 0, 1);
    o.sl = Math.max(.2, o.sl); if (o.yw < 0) o.yw += TAU; if (Math.abs(o.yw) < 1e-3 || o.yw > TAU - 1e-3) o.yw = 0; if (Math.abs(o.rot) < 1e-3) o.rot = 0;
    if (big < .02) m = null;
  }
  o._m = m; o._tg = b; o._pv = a; o._pd = dt; a._pv = null; a._tg = null; a._m = null;
  if (!m) { b._m = null; b._tg = null; b._pv = a; b._pd = dt; return b; }
  return poFin(o);
}
/* base/tip = arranque y punta de la hoja ACTIVA en coordenadas de mundo (ligeros: seax de la mano cercana; base2/tip2 = el de la lejana) */
function heroWorld(p, po) {
  const sq = po.sq || 1, kx = p.face * HSC * (2 - sq), ky = HSC * sq, yb = po.yb === undefined ? 1 : po.yb, cx = po.hip[0], W = (x, y) => [p.x + kx * (cx + (x - cx) * yb), p.y + ky * y];
  const r = po.rot || 0, c = Math.cos(r), s = Math.sin(r), off = (b, x, y) => W(b[0] + x * c - y * s, b[1] + x * s + y * c);
  const o = { neck: off(po.sh, -4, -5), cape: off(po.sh, -6, 1), hair: off(po.head, -7.8, 2.7) }, hd = po.hd, hb = po.hb;
  if (po.wm > .5) { const la = SX_LEN * (po.ksA === undefined ? 1 : po.ksA), lb = SX_LEN * (po.ksB === undefined ? 1 : po.ksB);
    o.light = true; o.ang = po.kA; o.scale = KS; o.base = W(hd[0], hd[1]); o.tip = W(hd[0] + Math.cos(po.kA) * la, hd[1] + Math.sin(po.kA) * la); o.base2 = W(hb[0], hb[1]); o.tip2 = W(hb[0] + Math.cos(po.kB) * lb, hb[1] + Math.sin(po.kB) * lb); }
  else { const L = SW_LEN * (po.slF === undefined ? 1 : po.slF); o.light = false; o.ang = po.gA; o.scale = SS; o.base = W(hd[0], hd[1]); o.tip = W(hd[0] + Math.cos(po.gA) * L, hd[1] + Math.sin(po.gA) * L); }
  return o;
}
function chainStep(ch, ax, ay, dt, wind, len, damp, bend) {
  ch[0].x = ax; ch[0].y = ay; const dm = damp || .9;
  for (let i = 1; i < ch.length; i++) { const p = ch[i], vx = (p.x - p.px) * dm, vy = (p.y - p.py) * dm; p.px = p.x; p.py = p.y; p.x += vx + wind * dt + Math.sin(i * .9 + ay * .02 + ax * .01) * .15; p.y += vy + 520 * dt * dt + 1; }
  /* la trenza y la bufanda chocan con la nuca y la espalda (plano inclinado): nunca cruzan por delante de la cara */
  const f = typeof P !== 'undefined' && P && (ch === P.hair || ch === P.scarf) ? P.face * (P.po && P.po.yb < 0 ? -1 : 1) : 0;
  for (let k = 0; k < 2; k++) for (let i = 1; i < ch.length; i++) { const a = ch[i - 1], b = ch[i]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; b.x = a.x + dx / d * len; b.y = a.y + dy / d * len;
    /* la tela y la trenza no se enrollan: cada tramo solo puede doblarse un poco respecto del anterior */
    if (bend && i > 1) { const z = ch[i - 2], a0 = Math.atan2(a.y - z.y, a.x - z.x); let df = Math.atan2(b.y - a.y, b.x - a.x) - a0; while (df > Math.PI) df -= TAU; while (df < -Math.PI) df += TAU; if (Math.abs(df) > bend) { const an = a0 + Math.sign(df) * bend; b.x = a.x + Math.cos(an) * len; b.y = a.y + Math.sin(an) * len; } }
    if (f) { const e = (b.x - ax) * f - 3.5 + i * .9; if (e > 0) b.x -= e * f * .6; } }
}
/* ---------- capa, bufanda y trenza de la heroína: peso y arrastre de verdad ----------
   Las cadenas viven pegadas al cuerpo (se trasladan con su ancla) y sobre ellas actúan: la gravedad, el aire que les llega por la velocidad del cuerpo
   (con tope: se inclinan al correr, nunca se ponen horizontales), la inercia de los acelerones del ancla (arrancar, frenar, golpear: se quedan atrás y luego alcanzan)
   y un aleteo que viaja hacia la punta y crece con la velocidad. Paso fijo pequeño: el movimiento no depende de los cuadros por segundo.
   [cadena, ancla, largo del tramo, gravedad, arrastre, freno, inercia x, inercia y, tope de viento (·g), doblez máx, aleteo, empuje hacia atrás (·g), plano de la espalda, pendiente del plano] */
const HCH = [['cape', 'cape', 9.5, 1500, 2.1, 5.5, .24, .08, 1.05, .3, .05, .2, 1.5, 1.1],
  ['scarf', 'neck', 7.5, 1350, 2.2, 3.8, .1, .05, .55, .42, .12, .1, 3.5, -.9],
  ['hair', 'hair', 6.5, 1900, 1.25, 4.4, .22, .12, .55, .5, .03, .05, 3.5, -.9]];
const YBT = .3;                                                 /* ancho mínimo del cuerpo a mitad de la media vuelta */
function heroChains(p, po, wd, dt, storm, t) {
  if (!(dt > 0)) return; dt = Math.min(dt, .05);
  const C = p._ch || (p._ch = {}), yb = po.yb === undefined ? 1 : po.yb, sd = p.face * (yb < 0 ? -1 : 1), cs = Math.abs(yb) < 1 && !po.rot && !(po.yw > .01) ? Math.abs(yb) : 1, ns = Math.max(1, Math.ceil(dt / .0085)), h = dt / ns;
  /* media vuelta: las cadenas giran con el cuerpo. Se pegan al eje mientras él se pone de canto, cruzan al otro lado cuando está más estrecho y se abren a su nueva espalda */
  const pc = C.cs || 1, flip = C.sd && C.sd !== sd, r0 = flip && pc > .98 && cs > .98 ? -.72 : (flip ? -1 : 1) * clamp(cs / pc, .2, 1);
  C.cs = cs; C.sd = sd;
  const airX = clamp(-(p.vx || 0), -1500, 1500) - storm * 9 + Math.sin(t * 1.3) * 26 + Math.sin(t * 3.7 + 1) * 12, airY = clamp(-(p.vy || 0) * .55, -520, 420), sp = Math.min(1, Math.hypot(airX, airY) / 420);
  for (const D of HCH) {
    const ch = p[D[0]], an = wd[D[1]], n = ch.length, len = D[2], g = D[3], cd = D[4], dm = D[5]; if (!ch || !n) continue;
    let S = C[D[0]]; if (!S) S = C[D[0]] = { x: ch[0].x, y: ch[0].y, vx: 0, vy: 0, ax: 0, ay: 0 };
    let dx = an[0] - S.x, dy = an[1] - S.y; const far = Math.hypot(dx, dy) > 110;
    for (let i = 1; i < n; i++) { const q = ch[i]; if (q.vx === undefined || far) { q.vx = q.vy = 0; } q.x += dx; q.y += dy; if (r0 !== 1) { q.x = an[0] + (q.x - an[0]) * r0; q.vx *= r0; } }
    /* aceleración del ancla, suavizada (el vaivén de la zancada no bombea la tela) */
    const vx = far ? 0 : dx / dt, vy = far ? 0 : dy / dt, k = 1 - Math.exp(-dt / .05);
    S.ax += (clamp((vx - S.vx) / dt, -5200, 5200) - S.ax) * k; S.ay += (clamp((vy - S.vy) / dt, -5200, 5200) - S.ay) * k; if (far || flip) { S.ax = S.ay = 0; }
    S.vx = vx; S.vy = vy; S.x = an[0]; S.y = an[1]; ch[0].x = an[0]; ch[0].y = an[1];
    const wx = clamp(cd * airX, -D[8] * g, D[8] * g) - sd * D[11] * g, wy = clamp(cd * airY, -.72 * g, .5 * g), ix = clamp(S.ax, -3600, 3600) * D[6], iy = clamp(S.ay, -3000, 3000) * D[7], fl = D[10] * g * (.25 + .75 * sp), lim = D[8] * g + (.25 + D[11]) * g;
    for (let s = 0; s < ns; s++) {
      const tt = t - dt + (s + 1) * h;
      for (let i = 1; i < n; i++) { const q = ch[i], u = i / (n - 1), a = ch[i - 1], tx = q.x - a.x, ty = q.y - a.y, tl = Math.hypot(tx, ty) || 1, w = fl * u * Math.sin(tt * (7 + 6 * sp) - i * 1.25 + D[2]);
        q.vx += (clamp(wx - ix * (.35 + .65 * u), -lim, lim) - (cd + dm) * q.vx - ty / tl * w) * h; q.vy += (g + wy - iy * (.35 + .65 * u) - (cd + dm) * q.vy + tx / tl * w) * h;
        q.px = q.x; q.py = q.y; q.x += q.vx * h; q.y += q.vy * h; }
      for (let it = 0; it < 2; it++) for (let i = 1; i < n; i++) { const a = ch[i - 1], b = ch[i]; let ex = b.x - a.x, ey = b.y - a.y, d = Math.hypot(ex, ey) || 1; b.x = a.x + ex / d * len; b.y = a.y + ey / d * len;
        if (i > 1) { const z = ch[i - 2], a0 = Math.atan2(a.y - z.y, a.x - z.x), df = angN(Math.atan2(b.y - a.y, b.x - a.x) - a0); if (Math.abs(df) > D[9]) { const q = a0 + Math.sign(df) * D[9]; b.x = a.x + Math.cos(q) * len; b.y = a.y + Math.sin(q) * len; } }
        /* la espalda y la nuca son un plano: nada cruza por delante del cuerpo ni de la cara; y nada sube por encima de su ancla (salvo en la ventisca) */
        const e = (b.x - an[0]) * sd - D[12] * cs - i * D[13] * cs; if (e > 0) b.x -= e * sd * .7;
        const top = a.y - len * (storm ? .55 : .12); if (b.y < top) { b.y = top; const m = Math.sqrt(Math.max(0, len * len - (b.y - a.y) * (b.y - a.y))); b.x = a.x + ((b.x - a.x) * sd > 0 ? sd : -sd) * m; } }
      for (let i = 1; i < n; i++) { const q = ch[i]; q.vx = clamp((q.x - q.px) / h, -900, 900); q.vy = clamp((q.y - q.py) / h, -900, 900); }
    }
    /* al cruzar de lado la cadena llega quieta: lo que la recoloca no cuenta como impulso */
    if (flip) for (let i = 1; i < n; i++) { ch[i].vx *= .15; ch[i].vy *= .15; }
  }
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
  drawTail(ctx, [P[m - 1], pts[n - 2], pts[n - 1]], 6, 2, ['#8f8d98', '#f1efec'], .6, 0);
  const st = 4.3, cnt = Math.max(2, Math.floor(len / st)), lobe = (q, j, k) => {
    const sd = j % 2 ? 1 : -1, w = lerp(4.6, 3.2, k), L = st * .98, cx = q[0] - q[3] * sd * w * .34, cy = q[1] + q[2] * sd * w * .34, a = Math.atan2(q[3], q[2]) + sd * .5;
    const leaf = (l, h) => { ctx.beginPath(); ctx.moveTo(-l, 0); ctx.bezierCurveTo(-l * .4, -h, l * .5, -h, l, 0); ctx.bezierCurveTo(l * .5, h * .8, -l * .4, h * .8, -l, 0); ctx.closePath(); };
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    leaf(L + .7, w + .7); ctx.fillStyle = '#4a4854'; ctx.fill();
    const g = ctx.createLinearGradient(0, -w, 0, w); g.addColorStop(0, '#fbfaf7'); g.addColorStop(.45, '#dcd9dc'); g.addColorStop(1, '#8e8b98'); leaf(L, w); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(70,66,84,.5)'; ctx.lineWidth = .55; for (const o of [-.38, .12, .5]) { ctx.beginPath(); ctx.moveTo(-L * .8, o * w * .5); ctx.quadraticCurveTo(0, o * w * 1.5 - w * .1, L * .85, o * w * .4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(-L * .55, -w * .5); ctx.quadraticCurveTo(0, -w * .82, L * .5, -w * .42); ctx.stroke();
    ctx.restore();
  };
  for (let j = cnt; j >= 0; j--) lobe(at(Math.min(len, j * st)), j, j / cnt);
  /* broche */
  const q = at(len - .5), nx = -q[3], ny = q[2];
  ctx.lineCap = 'round'; ctx.strokeStyle = '#141c36'; ctx.lineWidth = 4.8; ctx.beginPath(); ctx.moveTo(q[0] - nx * 3.3, q[1] - ny * 3.3); ctx.lineTo(q[0] + nx * 3.3, q[1] + ny * 3.3); ctx.stroke();
  ctx.strokeStyle = '#2c4478'; ctx.lineWidth = 3.6; ctx.stroke(); ctx.strokeStyle = '#5f82c0'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(q[0] - nx * 3.3 + .5, q[1] - ny * 3.3 - .7); ctx.lineTo(q[0] + nx * 3.3 + .5, q[1] + ny * 3.3 - .7); ctx.stroke();
}
function seg(ctx, pts, w, col, out) {
  for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? col : out; ctx.lineWidth = k ? w : w + 3; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
}
function bone(ctx, sp, ax, ay, bx, by) { ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2); blit(ctx, sp); ctx.restore(); }
function drawCape(ctx, ch, f) {
  const P = chaikin(ch.map(p => [p.x, p.y]), 2), n = P.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, t = i / (n - 1), w = lerp(8, 23, Math.pow(t, .75)) * (1 + Math.sin(t * 7 + ch[ch.length - 1].x * .02) * .04); L.push([P[i][0] - dy / d * w, P[i][1] + dx / d * w]); R.push([P[i][0] + dy / d * w, P[i][1] - dx / d * w]); }
  /* dobladillo ondulado suave, en la dirección del último tramo */
  const e = P[n - 1], g = P[n - 4], gd = Math.hypot(e[0] - g[0], e[1] - g[1]) || 1, ux = (e[0] - g[0]) / gd, uy = (e[1] - g[1]) / gd, l = L[n - 1], r = R[n - 1], ph = ch[ch.length - 1].x * .03;
  const hem = []; for (let k = 1; k < 12; k++) { const u = k / 12, o = 3.2 + Math.sin(u * Math.PI) * 3 + Math.sin(u * Math.PI * 3 + ph) * 1.6; hem.push([lerp(l[0], r[0], u) + ux * o, lerp(l[1], r[1], u) + uy * o]); }
  const path = () => { ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]); for (const h of hem) ctx.lineTo(h[0], h[1]); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); };
  const across = t => { const o = []; for (let i = 0; i < n; i++) o.push([lerp(L[i][0], R[i][0], t), lerp(L[i][1], R[i][1], t)]); const h = hem[clamp(Math.round(t * 12) - 1, 0, hem.length - 1)]; o.push(h); return o; };
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.save(); ctx.translate(-.5, .7); path(); ctx.stroke(); ctx.restore(); path(); ctx.stroke();
  const gr = ctx.createLinearGradient(P[0][0], P[0][1], e[0], e[1]); gr.addColorStop(0, '#2c3d66'); gr.addColorStop(.35, '#263760'); gr.addColorStop(1, '#141d38'); ctx.fillStyle = gr; ctx.fill();
  ctx.save(); ctx.clip();
  /* pliegues: franjas que nacen estrechas en el cuello y se abren hacia el borde, luz por un lado y sombra por el otro */
  const band = (t0, t1, col) => { const A = across(t0), B = across(t1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(A[0][0], A[0][1]); for (const p of A) ctx.lineTo(p[0], p[1]); for (let i = B.length - 1; i >= 0; i--) ctx.lineTo(B[i][0], B[i][1]); ctx.closePath(); ctx.fill(); };
  band(0, .1, 'rgba(6,8,24,.5)'); band(.16, .3, 'rgba(96,128,190,.24)'); band(.3, .4, 'rgba(6,8,24,.34)'); band(.46, .6, 'rgba(96,128,190,.2)'); band(.6, .7, 'rgba(6,8,24,.36)'); band(.76, .88, 'rgba(110,140,200,.26)'); band(.92, 1, 'rgba(6,8,24,.4)');
  ctx.strokeStyle = 'rgba(170,195,240,.3)'; ctx.lineWidth = .9; for (const t of [.3, .6, .88]) { const A = across(t); ctx.beginPath(); ctx.moveTo(A[2][0], A[2][1]); for (let i = 3; i < A.length; i++) ctx.lineTo(A[i][0], A[i][1]); ctx.stroke(); }
  /* sombra bajo el pelo y ribete dorado del borde */
  const sh = ctx.createLinearGradient(P[0][0], P[0][1], P[Math.min(n - 1, 8)][0], P[Math.min(n - 1, 8)][1]); sh.addColorStop(0, 'rgba(6,8,24,.55)'); sh.addColorStop(1, 'rgba(6,8,24,0)'); ctx.fillStyle = sh; path(); ctx.fill();
  ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(l[0], l[1]); for (const h of hem) ctx.lineTo(h[0], h[1]); ctx.lineTo(r[0], r[1]); ctx.strokeStyle = 'rgba(8,10,30,.6)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#8a6a30'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.strokeStyle = '#e2c478'; ctx.lineWidth = 1; ctx.stroke();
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
  const arm = (S, G, on, pk, sw, ax, id) => {
    const dx = Math.cos(ax), dy = Math.sin(ax);
    let vx = S[0] - G[0], vy = S[1] - G[1]; const vd = Math.hypot(vx, vy) || 1; vx /= vd; vy /= vd;
    let c = -vx * dy + vy * dx; const a = vx * dx + vy * dy, sd = R[id] && Math.abs(c) < .22 ? R[id] : c < 0 ? -1 : 1; R[id] = sd; c = sd * Math.abs(c);      /* el lado de la muñeca no parpadea cuando el antebrazo va en línea con el mango */
    let gx = -dy * c * 3 + dx * a, gy = dx * c * 3 + dy * a; const gd = Math.hypot(gx, gy) || 1;
    let qx = lerp(vx, gx / gd, on), qy = lerp(vy, gy / gd, on); const qd = Math.hypot(qx, qy) || 1; qx /= qd; qy /= qd;
    const Wx = G[0] + qx * HAND_W, Wy = G[1] + qy * HAND_W, hr = Math.atan2(qy, qx) + Math.PI / 2, hm = on > .5 && Math.cos(hr) * dx + Math.sin(hr) * dy < 0 ? -1 : 1;
    let sx = S[0], sy = S[1]; const ex = Wx - sx, ey = Wy - sy, d = Math.hypot(ex, ey) || 1, L = (ARM1 + ARM2) * .975;
    if (d > L) { const m = Math.min(d - L, 3.2); sx += ex / d * m; sy += ey / d * m; }
    /* codo natural: cuando la mano queda por debajo y por detrás del hombro, el codo cuelga hacia abajo en vez de asomar por encima de la espalda */
    const hdx = (Wx - sx) / d, hdy = (Wy - sy) / d, sw2 = clamp(sw, -1, 1) * lerp(1, clamp(hdx / .3, -1, 1), sst(-.2, .5, hdy) * clamp(2 - Math.abs(sw), 0, 1));   /* |en|,|ef| = 2: lado del codo explícito (carrera: lo decide el marco del tronco, no el del mundo) */
    const k = armIK(sx, sy, Wx, Wy, sw2, (-ux * .8 - fx * .6) * ARM1 * .85, (-uy * .8 - fy * .6) * ARM1 * .85), mx = (sx + Wx) / 2, my = (sy + Wy) / 2, cx = k.jx - mx - Math.sin(k.a) * .02, cy = k.jy - my + Math.cos(k.a) * .02;
    const ua = Math.atan2(k.jy - sy, k.jx - sx) - Math.PI / 2, rel = ua - a1, lift = Math.max(0, -Math.cos(rel)), up = 1.4 + lift * 1.8 - clamp(lg.y * .45, -1.4, 2);
    return { sx, sy, jx: k.jx, jy: k.jy, wx: Wx, wy: Wy, gx: G[0], gy: G[1], cr: Math.atan2(cy, cx) - Math.PI / 2, hr, hm,
      px: sx + ux * up + fx * pk * .6, py: sy + uy * up + fy * pk * .6, pr: a1 + .5 * Math.sin(rel) + clamp(lg.a * .9 - lg.x * .05, -.4, .4) };
  };
  const aN = arm(pt(-5 + 7.5 * tw, 3.2), G1, 1, -1, po.en === undefined ? 1 : po.en, aNx, 'sN'), aF = arm(pt(5 - 7.5 * tw, 3.6), G2, Math.max(two, wm), 1, po.ef === undefined ? 1 : po.ef, aFx, 'sF');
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
  const hr = (dead ? (lean - rot) * .42 + .5 : (lean - rot) * .26) + rot + (po.nk || 0) + clamp(lg.a * .3, -.22, .22), fcx = po.head[0] + Math.cos(hr) * 3.7 - Math.sin(hr) * .9, fcy = po.head[1] + Math.sin(hr) * 3.7 + Math.cos(hr) * .9;
  const fd = Math.min(segDist(fcx, fcy, aN.sx, aN.sy, aN.jx, aN.jy), segDist(fcx, fcy, aN.jx, aN.jy, aN.wx, aN.wy)), hi = clamp((10.6 - fd) / 2.5, 0, 1);
  return { a0, a1, wx, wy, cl, ux, uy, fx, fy, tw, aN, aF, lN, lF, lg, two, hr, hi, rot, wm, gA, slF, aNx, aFx, bk: { x: bp[0], y: bp[1], a: ba }, fc: [fcx, fcy] };
}
/* fajín: dos colas cortas que cuelgan del nudo de atrás del cinturón. Son cadenas propias del rig (p._sash), en coordenadas de mundo;
   se integran una sola vez por tic de juego (p.time), así que dibujar varias veces el mismo cuadro (sombras) no las mueve */
function sashStep(p, ax, ay) {
  let S = p._sash; const mk = (n, l) => { const c = []; for (let i = 0; i < n; i++) c.push({ x: ax - p.face * i * 1.5, y: ay + i * l, px: ax - p.face * i * 1.5, py: ay + i * l }); return c; };
  const wind = t => clamp(-(p.vx || 0) * .13, -62, 62) - p.face * 14 + Math.sin(t * 3.1) * 12;   /* cuelgan y se echan atrás al correr, sin ponerse horizontales */
  if (!S || Math.hypot(S.a[0].x - ax, S.a[0].y - ay) > 90 || S.f !== p.face) { S = p._sash = { t: p.time, f: p.face, a: mk(5, 5.2), b: mk(4, 4.6) }; for (let i = 0; i < 26; i++) { chainStep(S.a, ax, ay, .016, wind(p.time), 5.2); chainStep(S.b, ax, ay, .016, wind(p.time) * 1.3, 4.6); } return S; }
  const dt = clamp(p.time - S.t, 0, .034); S.t = p.time;
  /* las colas van cosidas al cinturón: viajan con él y solo se retrasan un poco (antes se quedaban atrás enteras y corrían horizontales como dos palos) */
  if (dt > 0) for (const c of [S.a, S.b]) { const dx = (ax - c[0].x) * .88, dy = (ay - c[0].y) * .8; for (let i = 1; i < c.length; i++) { const q = c[i]; q.x += dx; q.px += dx; q.y += dy; q.py += dy; } }
  if (dt > 0) { chainStep(S.a, ax, ay, dt, wind(p.time), 5.2); chainStep(S.b, ax, ay, dt, wind(p.time + .7) * 1.3, 4.6); } else { S.a[0].x = S.b[0].x = ax; S.a[0].y = S.b[0].y = ay; }
  return S;
}
/* estado de la cara (p._fc): avanza una vez por tic de juego (p.time), así que dibujar varias veces el mismo cuadro no lo mueve.
   e = párpados (0 abiertos, 1 cerrados), m = boca (0 cerrada, 1 grito), n = cabeceo extra en radianes (+ = barbilla abajo), x = cansancio (acelera y ensancha la respiración) */
function faceStep(p) {
  const t = p.time, st = p.state; let F = p._fc; if (!F) F = p._fc = { t, e: 0, m: 0, n: 0, nv: 0, x: 0, bp: 0, nb: t + 1.2, bt: -9, sd: 48271 };
  const dt = clamp(t - F.t, 0, .05); if (t < F.t || F.nb > t + 9) { F.nb = t + 1; F.bt = -9; } F.t = t; if (!(dt > 0)) return F;
  /* parpadeo: intervalos irregulares (1,6 a 5,8 s) y de vez en cuando doble */
  if (t >= F.nb) { F.bt = t; F.sd = (F.sd * 16807 + 11) % 2147483647; const r = F.sd / 2147483647; F.nb = t + (r < .2 ? .24 : 1.6 + r * 4.2); }
  const u = t - F.bt, bl = u < 0 || u > .19 ? 0 : u < .045 ? u / .045 : u < .085 ? 1 : 1 - (u - .085) / .105;
  const busy = st === 'run' || st === 'atk' || st === 'dash' || st === 'hurt' || st === 'charge'; F.x = clamp(F.x + dt * (busy ? .45 : -.28), 0, 1); F.bp += dt * (2.1 + 5.2 * F.x);
  const br = .5 + .5 * Math.sin(F.bp); let eT = 0, mT = (.1 + .32 * F.x) * br + .12 * F.x, nT = .014 * Math.sin(F.bp - .9) * (1 + F.x);
  if (st === 'hurt') { eT = 1; mT = p.st_t < .12 ? 1 : .55; nT = -.1; }
  else if (st === 'dead') { eT = 1; mT = .4; nT = .05; }
  else if (st === 'guard') { eT = p.st_t < .12 ? .7 : .3; mT = 0; nT = .07; }
  else if (st === 'charge') { eT = .32; mT = 0; nT = .06; }
  else if (st === 'cast') { mT = .75 * sst(.08, .2, p.st_t) * (1 - sst(.34, .5, p.st_t)); nT = -.05; }
  else if (st === 'dash') { eT = .3; mT = .12; nT = .05; }
  else if (st === 'jump' || st === 'fall') { mT = Math.max(mT, st === 'jump' && p.st_t < .2 ? .5 : .22); nT = clamp((p.vy || 0) / 9000, -.06, .08); }
  else if (st === 'atk') { const M = mvDef(p.atkN) || MV_DEF, hv = M.w !== 'light', q = clamp(p.st_t / (M.dur > 4 ? .4 : M.dur), 0, 1), k = sst(M.hit[0] - .16, M.hit[0], q), r = sst(M.hit[1], Math.min(1, M.hit[1] + .3), q);
    mT = hv ? k * (1 - .45 * r) : .2 + .45 * k * (1 - .5 * r); eT = (hv ? .42 : .25) * k * (1 - r); nT = (hv ? .11 : .05) * k * (1 - .7 * r) - (hv ? .07 : .02) * (1 - k); }
  if (p.landT > 0 && p.onG !== false && st !== 'dead') { eT = Math.max(eT, .5); mT = Math.max(mT, .45); }
  eT = Math.max(eT, bl);
  F.e += (eT - F.e) * (1 - Math.exp(-dt * (eT > F.e ? 70 : 24))); F.m += (mT - F.m) * (1 - Math.exp(-dt * (mT > F.m ? 38 : 11)));
  /* cabeceo con muelle: llega con un poco de inercia y se asienta */
  F.nv += (160 * (nT - F.n) - 17 * F.nv) * dt; F.n += F.nv * dt; return F;
}
const HFRONT = { im: new Image(), ok: 0 }; HFRONT.im.onload = () => HFRONT.ok = 1; HFRONT.im.src = 'hero_front.png';
function drawHero(ctx, p, po) {
  const f = p.face, HS = heroSprites(), sq = po.sq || 1, gold = p.counterT > 0;
  const A0 = p.inv > 0 && p.state !== 'dash' && p.state !== 'dead' && Math.floor(p.time * 28) % 2 ? .5 : 1;
  const R = heroRig(p, po), { hip, sh, head, hd } = po, { aN, aF, lN, lF, lg, rot, wm } = R, sw = Math.sin(p.time * 5 + p.x * .03) * 2.5 - clamp(Math.abs(p.vx) / 60, 0, 6);
  const yb = po.yb === undefined ? 1 : po.yb;
  /* giro: en los cuadros del medio se ve de frente (lámina pintada), en vez de aplastar el perfil hasta una línea */
  if (HFRONT.ok && p.turnT > 0 && (p.state === 'idle' || p.state === 'run')) { const q = 1 - Math.abs(Math.cos(Math.PI * (1 - clamp(p.turnT / TURN_T, 0, 1)))) / .7;
    if (q > 0) { const h = 147, w = h * HFRONT.im.width / HFRONT.im.height; ctx.save(); ctx.translate(p.x, p.y + 2); ctx.scale(-f * (.74 + .26 * Math.min(1, q * 1.6)), 1); ctx.globalAlpha *= A0; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(HFRONT.im, -w * .56, -h, w, h); ctx.restore(); return; } }
  const local = () => { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(f * HSC * (2 - sq), HSC * sq); if (yb !== 1) { ctx.translate(hip[0], 0); ctx.scale(yb, 1); ctx.translate(-hip[0], 0); } ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = A0; };
  /* espadón: en las manos (delante de todo) o colgado a la espalda (detrás del cuerpo); el cambio es una interpolación corta entre los dos sitios */
  const g = sst(0, 1, wm), act = p.state === 'atk' || gold, gc = po.gc || 0;
  const lz = (po.lz || 0) > .5 ? 1 : 0;   // capa del espadón sin fundido: o va por detrás del cuerpo o por delante, nunca las dos a medias
  const sword = al => {
    const S = gold ? HS.swordG : HS.sword; if (!S) return;
    ctx.save(); ctx.globalAlpha = A0 * al;
    if (g < .5 && !rot) { ctx.beginPath(); ctx.rect(-900, -900, 1800, 900 + (GY - p.y) / (HSC * sq) + 3.5); ctx.clip(); }
    ctx.translate(lerp(hd[0], R.bk.x, g), lerp(hd[1], R.bk.y, g)); ctx.rotate(angLerp(R.gA, R.bk.a, g)); ctx.scale(lerp(SS * R.slF, SS * SB, g), SS * lerp(1, SBW, g) * edS(lerp(po.ed === undefined ? -1 : po.ed, -1, g)));
    if (g < .5) { ctx.shadowColor = gold ? 'rgba(255,214,130,.75)' : 'rgba(170,222,216,.5)'; ctx.shadowBlur = act ? 8 : 2.5; } blit(ctx, S); ctx.restore();
  };
  const seax = (S, x, y, a, e, ks) => { if (!S) return; const k = sst(.3, .8, wm); if (k <= 0) return; ctx.save(); ctx.globalAlpha = A0 * k; ctx.translate(x, y); ctx.rotate(a); ctx.scale(KS * (.6 + .4 * k) * (ks === undefined ? 1 : ks), KS * edS(e === undefined ? 1 : e)); if (act) { ctx.shadowColor = gold ? 'rgba(255,214,130,.75)' : 'rgba(170,222,216,.5)'; ctx.shadowBlur = 5; } blit(ctx, S); ctx.restore(); };
  /* losa arrastrada: va por su lado lejano, detrás de la capa, la trenza y todo el cuerpo (no la tapa) */
  if (g < .5 && lz < 1) { local(); sword(1); ctx.restore(); }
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
  const handA = (A, D) => D && open && !(HS.handD && HS.handD.r === 4) ? part(HS.palmD, A.gx, A.gy, A.hr - 1.15) : part(HS['hand' + D], A.gx, A.gy, A.hr, A.hm, 1);
  /* rodilla: una rodillera redonda de cuero tapa el corte entre el muslo y la bota, así la pierna se dobla sin que asome el extremo del muslo */
  const knee = (Lg, D) => { const a = Math.atan2(Lg.ay - Lg.ky, Lg.ax - Lg.kx), b = Math.atan2(Lg.ky - Lg.hy, Lg.kx - Lg.hx), m = (a + b) / 2 + (Math.abs(a - b) > Math.PI ? Math.PI : 0), ox = Math.cos(m - Math.PI / 2) * 1.1, oy = Math.sin(m - Math.PI / 2) * 1.1; ctx.save(); ctx.translate(Lg.kx + ox, Lg.ky + oy); ctx.rotate(m - Math.PI / 2); ctx.scale(.74, .8);
    ctx.fillStyle = D ? '#221a1c' : '#2a1f1c'; ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 7.4, 0, 0, TAU); ctx.fill(); const g = ctx.createRadialGradient(1.6, -1.5, .5, 0, 0, 6.6); g.addColorStop(0, D ? '#5a4a4a' : '#7a5d4a'); g.addColorStop(.6, D ? '#3c3034' : '#4e3a30'); g.addColorStop(1, D ? '#2a2226' : '#33261f'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 5.7, 6.6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = D ? 'rgba(150,130,110,.5)' : 'rgba(214,180,120,.75)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.ellipse(.6, 0, 3.4, 4.2, 0, -1.9, 1.9); ctx.stroke(); ctx.restore(); };
  const legD = (Lg, D) => { limb(HS['thigh' + D], Lg.hx, Lg.hy, Lg.kx, Lg.ky, LEG1); part(HS['foot' + D], Lg.ax, Lg.ay, Lg.fr); limb(HS['shin' + D], Lg.kx, Lg.ky, Lg.ax, Lg.ay, LEG2); knee(Lg, D); };
  /* brazo lejano completo detrás del torso (con su seax); cuando agarra el espadón, antebrazo y mano se repiten por delante con un fundido */
  const fa = sst(.2, .8, R.two) * (1 - g);
  upper(aF, 'D'); foreA(aF, 'D'); seax(gold ? HS.seaxGD : HS.seaxD, aF.gx, aF.gy, po.kB, po.eb, po.ksB); handA(aF, 'D'); part(HS.pauldD, aF.px, aF.py, aF.pr, .76, .76);
  legD(lF, 'D');
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(rot); ctx.translate(-hip[0], -hip[1]);
  const flap = (x0, x1, tx, ty, c0, c1) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(hip[0] + x0 - .6, hip[1] - 2); ctx.lineTo(hip[0] + tx - .9, hip[1] + ty + .7); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9 + .6, hip[1] + ty - 3.6); ctx.lineTo(hip[0] + x1 + .5, hip[1] - 2); ctx.fill();
    const g = ctx.createLinearGradient(0, hip[1] - 2, 0, hip[1] + ty); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hip[0] + x0, hip[1] - 2); ctx.lineTo(hip[0] + tx, hip[1] + ty); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9, hip[1] + ty - 4); ctx.lineTo(hip[0] + x1, hip[1] - 2); ctx.fill();
    ctx.strokeStyle = R_GOLD; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(hip[0] + tx + .3, hip[1] + ty - .6); ctx.lineTo(hip[0] + tx + (x1 - x0) * .9 - .2, hip[1] + ty - 4.5); ctx.stroke(); };
  const fl = sw + lg.hx * .9;
  flap(-8, 1, -18 + fl, 25, '#2e376f', R_IND[2]); ctx.restore();
  legD(lN, '');
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(rot); ctx.translate(-hip[0], -hip[1]); flap(-7, 3, -13 + fl, 19, R_IND[0], R_IND[1]); ctx.restore();
  /* pelvis, faldones (resorte), pecho, manto (resorte) */
  part(HS.pelvis, hip[0], hip[1], R.a0);
  { const ca = Math.cos(R.a0), sa = Math.sin(R.a0), kx = hip[0] - 5.4 * ca + 2.6 * sa, ky = hip[1] - 5.4 * sa - 2.6 * ca, wx = f * HSC * (2 - sq), wy = HSC * sq, S = sashStep(p, p.x + wx * (hip[0] + (kx - hip[0]) * yb), p.y + wy * ky), L = c => c.map(q => [hip[0] + ((q.x - p.x) / wx - hip[0]) / yb, (q.y - p.y) / wy]);
    drawTail(ctx, L(S.b), 2.6, 2, [R_TEAL[0], '#35508a'], .4, 0); drawTail(ctx, L(S.a), 3.2, 2.6, R_TEAL, .42, 1); }
  const tj = clamp(-lg.hx * .075, -.5, .5), tb = clamp(lg.hy * .05, -.25, .3), ta = angN(R.a0 - rot) * .5 + rot, kr = Math.cos(rot), ks = Math.sin(rot);
  part(HS.tasset, lN.hx + 1.4 * kr + ks, lN.hy + 1.4 * ks - kr, ta + .1 - sw * .035 - Math.atan2((lN.kx - lN.hx) * kr + (lN.ky - lN.hy) * ks, 26) * .7 + tj - tb);
  part(HS.tasset, lF.hx - .8 * kr + ks, lF.hy - .8 * ks - kr, ta + .22 - sw * .05 + tj * 1.2 + tb, .86, .9);
  ctx.save(); ctx.translate(R.wx, R.wy); ctx.rotate(R.a1); ctx.scale(1 + Math.abs(R.tw) * .07, R.cl / (31 - SPN)); ctx.translate(0, SPN); blit(ctx, HS.chest); ctx.restore();
  ctx.save(); ctx.translate(sh[0] + lg.x * .28, sh[1] + lg.y * .3); ctx.rotate(R.a1 + clamp(lg.a * .55 - lg.x * .025, -.3, .3)); ctx.scale(1 - lg.y * .012, 1 + lg.y * .02); ctx.translate(0, 31); blit(ctx, HS.mantle); ctx.restore();
  if (fa > 0) { ctx.globalAlpha = A0 * fa; foreA(aF, 'D'); ctx.globalAlpha = A0; }
  if (R.hi > 0) { upper(aN, ''); foreA(aN, ''); }
  /* espadón en las manos: en los golpes a tierra no se dibuja por debajo del suelo (queda clavado) */
  if (g < .5 && lz > 0) sword(lz);
  ctx.save(); ctx.translate(head[0], head[1]); ctx.rotate(R.hr); ctx.scale(HEAD_SC, HEAD_SC);
  ctx.save(); ctx.translate(-10.5, 9); ctx.rotate(clamp(-lg.kx * .09 + lg.ky * .03, -.7, .7) + .15 - (R.hr - rot)); blit(ctx, HS.lock); ctx.restore();
  /* cara viva: la cabeza cabecea un poco desde la base del cuello (respira, acompaña la zancada y el golpe), parpadea a ratos irregulares, cierra los ojos cuando está indefensa
     y mueve la boca (respira, jadea, grita al golpear, aprieta en guardia). Párpados y mandíbula son recortes de la propia cabeza pintada (hero_sprites.js) */
  { const F = faceStep(p), nd = clamp(F.n + lg.ky * .022 - lg.kx * .014, -.2, .2); ctx.translate(4.2, 19); ctx.rotate(nd); ctx.translate(-4.2 + clamp(lg.kx * .1, -.8, .8), -19 + clamp(lg.ky * .12, -.9, .9));
    if (HS.lids) { blit(ctx, HS.head); const a = ctx.globalAlpha;
      if (F.m > .02) { ctx.globalAlpha = a * clamp(F.m / .4, 0, 1); blit(ctx, HS.jaw1); if (F.m > .4) { ctx.globalAlpha = a * clamp((F.m - .4) / .6, 0, 1); blit(ctx, HS.jaw2); } }
      if (F.e > .02) { ctx.globalAlpha = a * clamp(F.e * 1.15, 0, 1); blit(ctx, HS.lids); } ctx.globalAlpha = a; }
    else blit(ctx, F.e > .5 ? HS.headB : HS.head); }
  ctx.restore();
  /* manos por delante del mango; brazo cercano por delante de todo, con su seax */
  if (fa > 0) { ctx.globalAlpha = A0 * fa; handA(aF, 'D'); ctx.globalAlpha = A0; }
  if (R.hi < 1) { ctx.globalAlpha = A0 * (1 - R.hi); upper(aN, ''); foreA(aN, ''); ctx.globalAlpha = A0; }
  seax(gold ? HS.seaxG : HS.seax, aN.gx, aN.gy, po.kA, po.ea, po.ksA);
  handA(aN, ''); part(HS.pauld, aN.px, aN.py, aN.pr, .82, .82);
  /* la punta arrastrada araña el suelo en carrera: tres chispas cortas en el punto de contacto, al ritmo de la zancada */
  if (p.state === 'run' && g < .1 && (po.lz || 0) < .5 && !rot && R.gA > 2.4) {
    const c = Math.cos(R.gA), s = Math.sin(R.gA), e = edS(po.ed), cx = hd[0] + (90 * c - 17 * e * s) * SS * R.slF, cy = hd[1] + (90 * R.slF * s + 17 * e * c) * SS, on = clamp((cy + 5) / 4, 0, 1);
    if (on > 0) for (let i = 0; i < 3; i++) { const q = (p.runT * (5.3 + i * 1.7) + i * .37) % 1, l = (3 + 5 * i) * (1 - q), ax = cx - q * (7 + i * 4), ay = Math.min(cy, -.4) - q * (2 + i * 2.5); ctx.strokeStyle = `rgba(255,${228 - i * 20},${170 - i * 30},${on * (1 - q) * .8})`; ctx.lineWidth = .9 - i * .15; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - l, ay - l * (.25 + i * .2)); ctx.stroke(); }
  }
  if (p.state === 'guard') { const a = clamp(1 - p.st_t / .25, 0, 1); ctx.strokeStyle = `rgba(190,232,228,${.3 + a * .6})`; ctx.lineWidth = 1.6 + a * 2.6; ctx.shadowColor = 'rgba(150,230,225,.8)'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(14, -54, 52 + a * 8, -1.25, 1.25); ctx.stroke(); ctx.shadowBlur = 0; }
  ctx.restore();
}
