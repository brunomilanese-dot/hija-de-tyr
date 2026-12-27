'use strict';
/* ===== Heroína: piezas pintadas (sprites) =====
   Estilo ilustrado: formas orgánicas continuas, 3-4 tonos de borde duro (sombra de forma, rebote, luz y brillos), luz desde arriba a la derecha,
   línea fina teñida hacia el color local (más gruesa del lado de sombra). Cada pieza se rasteriza una sola vez a una densidad acorde a la pantalla real (ver heroTier). */
const HR = 4; let _HERO = null, _HERO_CV = null;
/* nivel de detalle según los píxeles reales por unidad lógica: el máximo que pide la pantalla (RSM, art.js) o, en su defecto, el lienzo.
   1: ~720p · 2: móviles retina · 3: pantallas densas. Sólo sube (nunca se regenera a la baja aunque la calidad adaptable reduzca el lienzo). */
/* Densidad de cada pieza ≈ 2x la de pantalla (cuerpo y espada: HSC·k px por unidad; cabeza: .72·HSC·k): al reducir a la mitad el filtro bilineal
   promedia limpio; con más densidad el reescalado se salta píxeles y los rasgos finos (ojo, mechones) parpadean y se ven sucios. */
function heroTier() {
  let k = 1;
  try { _HERO_CV = _HERO_CV || document.getElementById('c'); if (_HERO_CV && _HERO_CV.height) k = _HERO_CV.height / H; } catch (e) { }
  try { if (typeof RSM === 'number' && RSM > k) k = RSM; } catch (e) { }
  return k > 1.9 ? 3 : k > 1.3 ? 2 : 1;
}
/* heroPart(caja, dibujo, oscuro, {res, ol, rim, soft}): res = px por unidad; ol = grosor medio de la línea en unidades (0 = sin línea);
   soft(ctx) = rellena las zonas de unión con otra pieza: ahí no hay línea ni luz de borde, de modo que el miembro continúa sin costura sobre el que tiene debajo */
function heroPart(box, draw, dark, o) {
  o = o || {};
  const res = o.res || HR, ol = o.ol === undefined ? .46 : o.ol;
  const [x0, y0, x1, y1] = box, pad = 2, w = Math.ceil((x1 - x0 + pad * 2) * res), h = Math.ceil((y1 - y0 + pad * 2) * res), c = mk(w, h), x = c.getContext('2d');
  const xf = q => { q.scale(res, res); q.translate(-x0 + pad, -y0 + pad); };
  xf(x); x.lineCap = 'round'; x.lineJoin = 'round'; draw(x);
  let sm = null; if (o.soft) { sm = mk(w, h); const q = sm.getContext('2d'); xf(q); q.fillStyle = '#000'; o.soft(q); }
  /* luz de contorno (arriba-derecha) y oclusión (abajo-izquierda): franjas nítidas y discretas calculadas desde la silueta */
  const rim = o.rim !== undefined ? o.rim : .3;
  if (rim) {
    const edge = (dx, dy, col, a) => { const m = mk(w, h), q = m.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(c, dx, dy); if (sm) q.drawImage(sm, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, w, h); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.drawImage(m, 0, 0); x.restore(); };
    const d = Math.max(1, Math.round(rim * res)); edge(d, -d, '#150c30', .24); edge(-d, d, '#fff2da', .36);
  }
  if (dark) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(20,14,48,.4)'; x.fillRect(0, 0, w, h); }
  if (!ol) return { c, ox: x0 - pad, oy: y0 - pad, r: res };
  /* línea: silueta dilatada con desplazamientos enteros (sin desenfoque), descentrada hacia abajo-izquierda (más peso en la sombra) y
     teñida con el color local de la propia pieza */
  const out = mk(w, h), y = out.getContext('2d'), k = res * ol, n = clamp(Math.ceil(k * 6), 16, 72), bx = -k * .3, by = k * .3;
  y.imageSmoothingEnabled = false;
  for (let i = 0; i < n; i++) y.drawImage(c, Math.round(Math.cos(i * TAU / n) * k + bx), Math.round(Math.sin(i * TAU / n) * k + by));
  for (let i = 0; i < 8; i++) y.drawImage(c, Math.round(Math.cos(i * TAU / 8) * k * .5 + bx), Math.round(Math.sin(i * TAU / 8) * k * .5 + by));
  y.globalCompositeOperation = 'source-atop'; y.fillStyle = o.ink || 'rgba(24,14,38,.8)'; y.fillRect(0, 0, w, h);
  if (sm) { y.globalCompositeOperation = 'destination-out'; y.drawImage(sm, 0, 0); }
  y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0);
  return { c: out, ox: x0 - pad, oy: y0 - pad, r: res };
}
function lin(x, x0, y0, x1, y1, ...cs) { const g = x.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; }
function shp(x, fill, pts, stroke, lw) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let q = 2; q < pts.length; q += 2) x.lineTo(pts[q], pts[q + 1]); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || .6; x.stroke(); } }
/* utilidades de pintura cel */
const hpth = d => typeof d === 'string' ? new Path2D(d) : d;
function hfil(x, d, col) { x.fillStyle = col; x.fill(hpth(d)); }
function hlin(x, d, col, w) { x.strokeStyle = col; x.lineWidth = w; x.stroke(hpth(d)); }
function hdot(x, cx, cy, r, col, ry, rot) { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, r, ry || r, rot || 0, 0, TAU); x.fill(); }
/* relleno base + capas desplazadas (sombra/luz de borde duro) recortadas a la forma + detalle interior */
function hcel(x, d, base, layers, inner) {
  const p = hpth(d); x.fillStyle = base; x.fill(p); x.save(); x.clip(p);
  if (layers) for (const [dx, dy, col] of layers) { x.save(); x.translate(dx, dy); x.fillStyle = col; x.fill(p); x.restore(); }
  if (inner) inner(p); x.restore(); return p;
}
const SKIN = {}, SKIN_O = {"head": [-27, -27], "headB": [-27, -27], "chest": [-20, -46], "pelvis": [-16, -22], "tasset": [-9, -5], "arm": [-8, -7], "armD": [-8, -7], "fore": [-8, -6.5], "foreD": [-8, -6.5], "hand": [-8, -9], "handD": [-8, -9], "thigh": [-9.5, -8], "thighD": [-9.5, -8], "shin": [-9, -9], "shinD": [-9, -9], "foot": [-9, -8], "footD": [-9, -8], "sword": [-39, -25.5], "swordG": [-39, -25.5], "pauld": [-11.5, -11], "pauldD": [-11.5, -11]};
for (const k in SKIN_O) { const im = new Image(); im.onload = () => { _HERO = null; }; im.src = 'skin/' + k + '.png'; SKIN[k] = { im, o: SKIN_O[k] }; }
function heroSprites() {
  const tier = heroTier();
  if (_HERO && _HERO.tier >= tier) return _HERO;
  const Q = (typeof window !== 'undefined' && window.HERO_Q) || {}, RB = Q.body || [3, 4, 5][tier - 1], RH = Q.head || [3, 3, 5][tier - 1], RW = Q.sword || [3, 4, 5][tier - 1], OL = .46;
  /* paleta sobria: añil profundo, turquesa apagado, cuero cálido, lino y piel, oro viejo */
  const GOLD = '#d0ab62', GL = '#f0dfb0', GM = '#a68040', GD = '#684c22', TEAL = '#5fb3aa', TEALD = '#2f7c7e', TEALL = '#bfe3d8', TEALK = '#1c5459';
  const ST = ['#eef2f5', '#bcc7d4', '#8998ad', '#57667f', '#333d55'];           /* acero gastado: brillo, luz, medio, sombra, línea */
  const SU = ['#5a67a2', '#3b4682', '#272e5e', '#171b3c'], SUB = '#3e4486';     /* paño añil: luz, medio, sombra, pliegue · rebote */
  const SK = ['#fdeadb', '#f0cdb4', '#d6a690', '#b07a68'], SKB = '#e2b8aa', SKL = '#8a4f44'; /* piel: brillo, luz, sombra, oclusión · rebote · línea */
  const HA = ['#ffffff', '#eeebfa', '#c9c3e4', '#9c95c6', '#6c6596'];           /* pelo plateado */
  const LE = ['#b08a62', '#86603f', '#593c27', '#321f14'], LEB = '#70503c';     /* cuero */
  const WR = ['#f5edda', '#ddd0b2', '#b3a383', '#7d6f55'], WRB = '#c8bba0';     /* vendas de lino */
  const FU = ['#e6d3b0', '#c2a37a', '#94734c', '#62462a'];                      /* piel de abrigo: puntas, luz, medio, sombra */
  const S = {}; Object.defineProperty(S, 'tier', { value: tier });
  const part = (box, fn, dk, sc, soft) => heroPart(box, fn, dk, { res: RB, ol: OL / (sc || 1), soft });
  const gem = (x, cx, cy, w, h) => { shp(x, GD, [cx, cy - h - .5, cx + w + .5, cy, cx, cy + h + .5, cx - w - .5, cy]); shp(x, TEALD, [cx, cy - h, cx + w, cy, cx, cy + h, cx - w, cy]); shp(x, TEAL, [cx, cy - h, cx + w, cy, cx, cy + h * .25, cx - w * .55, cy - h * .2]); shp(x, TEALL, [cx, cy - h, cx + w * .55, cy - h * .45, cx, cy - h * .1]); };
  const stud = (x, cx, cy, r) => { hdot(x, cx, cy, r + .4, GD); hdot(x, cx, cy, r, GM); hdot(x, cx + r * .2, cy - r * .25, r * .6, GOLD); };
  /* ribete dorado sobre un trazo */
  const trim = (x, d, w) => { const p = hpth(d); hlin(x, p, GD, w + .6); hlin(x, p, GOLD, w); };
  /* cenefa de nudos: cordón de oro viejo con ritmo de dos tonos */
  const knot = (x, d, w) => { const p = hpth(d); hlin(x, p, GD, w + .6); hlin(x, p, GOLD, w); x.save(); x.lineCap = 'butt'; x.setLineDash([1.2, 1.2]); hlin(x, p, GM, w); x.restore(); };
  /* mechón de piel: hoja curvada hacia atrás, en dos tonos */
  const tuft = (x, px, py, a, l, w, c0, c1, hk) => {
    const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c, tx = px + c * l + nx * hk, ty = py + s * l + ny * hk;
    const pa = k => { x.beginPath(); x.moveTo(px - nx * w * .5 * k, py - ny * w * .5 * k); x.quadraticCurveTo(px - nx * w * .62 * k + c * l * .55, py - ny * w * .62 * k + s * l * .55, tx, ty); x.quadraticCurveTo(px + nx * (w * .5 * k + hk * .6) + c * l * .5, py + ny * (w * .5 * k + hk * .6) + s * l * .5, px + nx * w * .5 * k, py + ny * w * .5 * k); x.closePath(); };
    pa(1); x.fillStyle = c0; x.fill(); if (c1) { x.save(); pa(1); x.clip(); x.translate(nx * -w * .34 + .2, ny * -w * .34 - .5); pa(.8); x.fillStyle = c1; x.fill(); x.restore(); }
  };


  /* ---------------- CABEZA (perfil, mira a +x) ----------------
     Se pinta al 85 % alrededor de su origen y un poco más arriba: cabeza pequeña = proporción adulta y cuello largo a la vista.
     Rostro de mujer adulta: frente redondeada, nariz corta, labios llenos, mentón pequeño y mandíbula suave; ojo almendrado con pestaña marcada.
     Cabello: flequillo ladeado, mechón de la sien que el viento lleva hacia atrás, coronilla con volumen y melena larga en ondas. */
  const HK = .84, HY = -4.4;
  const mkHead = blink => heroPart([-25, -25, 21, 28], x => {
    x.scale(HK, HK); x.translate(0, HY);
    /* melena trasera: ondas largas con las puntas hacia atrás */
    hcel(x, 'M2,-15 C-8,-21 -19.6,-17 -21.4,-8 C-22.4,-3 -21.2,2 -21.6,7 C-22,12 -23.6,16.4 -26.6,20 C-24,19.8 -22.2,18.8 -20.8,17.2 C-20.4,22 -21.6,26.6 -24.4,30.4 C-21.2,29.6 -18.8,27.6 -17.2,25 C-17,28.4 -16,31.6 -13.8,34 C-12.8,31 -12.4,28 -12.4,25 L-10,29 L-8.4,20.4 L-5.6,23.6 L-1.4,9 Z', HA[3], [[1.7, -1.3, HA[2]]], () => {
      hfil(x, 'M-17.6,0 C-17.6,7 -19.4,13.6 -23.2,18.6 C-18.8,15.4 -16.2,9 -15.4,0 Z', HA[1]);
      hfil(x, 'M-12.4,4 C-12.6,12 -14.8,20 -19.4,26.6 C-14.2,22 -11.6,14 -10.8,4 Z', HA[1]);
      hfil(x, 'M-6,9 L0,7 L-5.6,23.6 L-7.6,21 Z', HA[4]);
      hfil(x, 'M-15.4,20 C-15.2,25 -14.8,29.6 -13.8,34 C-12.8,31 -12.4,28 -12.4,25 Z', HA[4]);
    });
    /* rostro */
    /* casquete + mechones: mechón corto sobre la frente (A), flequillo ladeado hacia la sien (C), mechón largo de la sien (D) y mechón tras la oreja (E) */
    const hair = hpth('M-13.6,4 C-18.8,-8 -9,-21 2.6,-19.6 C9.8,-19 14,-13.6 13.2,-8.4 L6.6,-8.2 L4.4,-5.4 C4.4,-1.6 3.4,2.4 1.6,5 L-1,8.6 C-4,10 -8,10.6 -9.2,11.4 C-10.6,9.4 -12.4,7 -13.6,4 Z'
      + ' M13.2,-8.8 C13.5,-7.2 12.9,-5.4 11.5,-4.1 C11.7,-5.6 11.4,-7 10.4,-8.4 Z M10.6,-8.6 C9.8,-5.8 8,-3.2 5,-1 C5.4,-3.2 5.2,-5.6 4.4,-7.8 L6.4,-8.8 Z'
      + ' M5.4,-6.4 C5.5,-2.6 5,1.8 3.2,6.4 C1.8,9.8 -.8,13.4 -5.2,16.6 C-3.6,13.4 -2.6,10.4 -2.2,7 C-1.6,2.6 -1,-2 .2,-6.4 Z M-2,3 C-2.6,8.6 -5,13.4 -9.8,17.6 C-8.6,14.4 -8.4,11.6 -8.8,9 Z');
    const face = 'M-6,-9 C0,-13.4 8.6,-12 10.7,-6.2 C11.2,-4.4 11.4,-3 11,-1.5 C11.3,.4 12.6,2.6 14,4.1 C14.5,4.9 13.8,5.9 12.4,6.1 C12.4,6.7 12.7,7.3 13.1,7.9 C13,8.5 12.6,8.8 12.2,9 C12.8,9.4 13.1,10.1 12.6,10.7 C12.1,11.1 11.6,11.5 11.8,12.1 C12.1,13.3 11.2,14.3 9.6,14.3 C6,14.3 2.4,12.2 -.6,9.4 C-3.8,6.6 -6.2,4.8 -6.6,3 Z';
    hcel(x, face, SK[1], null, () => {
      /* sombras de borde duro: la que arroja el cabello y el plano bajo la mandíbula */
      x.save(); x.translate(.8, 1.3); hfil(x, hair, SK[2]); x.restore();
      hfil(x, 'M-2,9.6 C2,12.8 6.4,13.8 11.8,12.4 L12,16 L-4,16 Z', SK[2]);
      /* párpado: sombra malva */
      hfil(x, 'M5.6,.7 C7,-.9 9.4,-1.2 11.3,-.4 L11.3,.9 C9.6,.1 7.4,.3 6,1.9 Z', '#d79d9c');
      /* luces: puente de la nariz, pómulo */
      hfil(x, 'M11.5,.4 C12.1,2 13,3.2 13.8,4.1 C12.9,4.1 11.9,3.1 11.2,1.7 Z', SK[0]);
      hdot(x, 9.2, 5.1, 2.1, SK[0], .9, .4);
      hdot(x, 6.2, 6.9, 2.5, 'rgba(238,120,118,.3)', 1.15, .25);
      /* nariz */
      hlin(x, 'M11.3,4 C11,5 11.3,5.8 12.1,6', SK[3], .45); hdot(x, 12.9, 5.55, .5, '#8a4640', .28, .35);
      /* labios llenos */
      hfil(x, 'M9.9,8.95 C10.9,8 12.1,7.4 12.8,7.5 L13.1,7.9 C13,8.5 12.6,8.8 12.2,9 Z', '#b3405a');
      hfil(x, 'M10.1,9.2 L12.2,9 C12.8,9.4 13.1,10.1 12.6,10.7 C11.6,10.9 10.6,10.4 10.1,9.2 Z', '#e27a8a');
      hlin(x, 'M9.5,8.75 Q10,9.15 12.2,9', '#6a2032', .45); hdot(x, 12, 9.95, .4, '#ffd6d6', .24, .5);
      hlin(x, 'M10.4,12.2 C11,12.6 11.5,12.5 11.8,12.2', SK[3], .4);
      /* ojo almendrado, pequeño; pestaña superior gruesa con rabillo */
      if (!blink) {
        hcel(x, 'M6.4,2.45 C7.1,1.1 8.5,.4 9.8,.45 C10.5,.5 11,.75 11.2,1.1 L10.7,2.7 C9.6,3.25 7.8,3.25 6.4,2.45 Z', '#ffffff', null, () => {
          hfil(x, 'M5,-.2 L11.8,-.2 L11.8,1.2 L5,1.6 Z', '#b9c0de');
          hdot(x, 9.3, 1.9, 1.08, '#0a5a70', 1.36); hdot(x, 9.3, 2.3, .88, '#30dccf', .95); hdot(x, 9.4, 1.85, .5, '#041824', .58);
          hdot(x, 8.7, 1.35, .38, '#ffffff');
        });
        hfil(x, 'M5,.8 L6.3,1.7 C7.1,.75 8.5,.1 9.9,.15 C10.8,.2 11.4,.55 11.65,1.05 L11.15,1.5 C10.7,1.1 10.2,.95 9.6,.95 C8.5,.95 7.5,1.45 6.8,2.4 L6,2.95 C6,2.2 5.7,1.5 5,.8 Z', '#1f0f1c');
        hlin(x, 'M7.2,2.95 C8.2,3.3 9.6,3.3 10.5,2.9', '#9a5a52', .4);
      } else {
        hfil(x, 'M5,1.6 L6.2,2 C7.6,2.95 9.7,2.85 11.5,1.65 L11.3,2.5 C9.7,3.7 7.4,3.8 5.9,2.9 Z', '#1f0f1c');
      }
      /* ceja fina y arqueada */
      hfil(x, 'M5.1,-1.7 C7,-3.5 9.5,-3.5 11.5,-2.3 L11.4,-1.3 C9.5,-2.4 7.4,-2.5 5.1,-1.7 Z', '#4a446e');
    });
    /* cabello delantero: coronilla, flequillo ladeado y mechón de la sien */
    hlin(x, hair, HA[4], 1);
    hcel(x, hair, HA[1], null, () => {
      /* sombras: nuca, bajo la diadema, cara interior de los mechones */
      hfil(x, 'M-13.6,4 C-18.8,-8 -9,-21 2.6,-19.6 C-6,-17.8 -12.6,-9.6 -10.8,1 C-10.4,6 -9.8,12 -9.6,17.4 Z', HA[2]);
      hfil(x, 'M-12.6,-2.8 Q0,-10 14.8,-6 L15.2,-4.2 Q0,-8.2 -12.2,-1 Z', HA[2]);
      hfil(x, 'M10.4,-8.4 C11.2,-7 11.6,-5.6 11.5,-4.1 C10.9,-5.2 10.2,-6 9.4,-6.6 Z M4.4,-7.8 C5.2,-5.6 5.4,-3.2 5,-1 C6.6,-2.4 7.8,-3.8 8.6,-5.2 C7.4,-4.4 6.4,-4 5.6,-4 Z', HA[3]);
      hfil(x, 'M9.6,-8 C9,-6.4 8,-4.8 6.6,-3.4 C7.2,-5 7.6,-6.6 7.8,-8 Z', HA[0]);
      hfil(x, 'M.2,-6.4 C-1,-2 -1.6,2.6 -2.2,7 C-2.6,10.4 -3.6,13.4 -5.2,16.6 C-2.8,13.8 -1.2,10.6 -.4,7 C.6,3.2 .8,-1.6 1.8,-6 Z', HA[3]);
      hfil(x, 'M-8.8,9 C-8.4,11.6 -8.6,14.4 -9.8,17.6 C-7.6,15 -6.4,12 -6,9 Z', HA[3]);
      hlin(x, 'M9,-17.4 C0,-18.6 -8.6,-14.8 -12.2,-7', HA[2], .6); hlin(x, 'M11.6,-14.4 C3,-16 -4.6,-13.6 -9.2,-8', HA[2], .5);
      hlin(x, 'M-6,-2 C-5.4,1.6 -5.6,5 -6.6,8.6', HA[2], .6); hlin(x, 'M-1.4,-3.4 C-1.2,0 -1.8,3 -3,6', HA[2], .5);
      /* brillos nítidos */
      hfil(x, 'M-9.6,-11.4 C-8,-14.4 -5.2,-16.6 -2.2,-17.4 C-4.4,-15.6 -6.6,-13.2 -7.8,-10.4 Z M-.6,-18 C3,-18.6 6.8,-17.4 9.8,-15.2 C6.8,-16.1 3.4,-16.4 0,-16.2 Z M11,-14.4 C12.4,-13.2 13.2,-11.6 13.4,-10 C12.4,-11.2 11.4,-12.2 10.2,-13 Z', HA[0]);
      hfil(x, 'M-11.8,-6.6 C-11.2,-10 -9.6,-12.8 -7.2,-14.8 C-8.8,-12.2 -10,-9.4 -10.4,-6.2 Z', HA[3]);
      hfil(x, 'M4.3,-4.6 C4.4,-1 4,3 2.6,6.6 C1.7,8.8 .4,10.8 -1.2,12.6 C.2,10.2 1.3,7.8 1.9,5.2 C2.7,2 3,-1.4 3.2,-4.6 Z', HA[0]);
      hfil(x, 'M-3.6,-1 C-3.4,2 -3.8,5 -4.8,7.8 C-4.9,5 -4.8,2 -4.7,-1 Z', HA[0]);
    });
    /* ala de la diadema */
    for (const [a, l, w] of [[-2.25, 14, 4], [-2.55, 11.6, 3.8], [-2.85, 9.2, 3.5], [-3.1, 6.6, 3]]) {
      spike(x, -6.4, -8, a, l + 1.1, w + 1.5, GD); spike(x, -6.4, -8, a, l, w, '#fff6dc'); spike(x, -6.4 + Math.cos(a + 1.57) * w * .22, -8 + Math.sin(a + 1.57) * w * .22, a + .04, l * .84, w * .42, '#f1cf86');
    }
    /* diadema fina */
    const band = hpth('M-12.6,-4.8 Q0,-11.6 13,-8.2'); hlin(x, band, GD, 2.5); hlin(x, band, GOLD, 1.5); hlin(x, 'M-11.8,-5.6 Q0,-12.1 12.4,-8.8', GL, .5); hlin(x, 'M-12,-4.2 Q0,-10.9 12.6,-7.6', GM, .45);
    hdot(x, -6.4, -7.8, 2.4, GD); hdot(x, -6.4, -7.8, 1.8, GM); hdot(x, -6.1, -8.1, 1.2, GOLD);
    gem(x, 10.2, -8.9, 1.4, 2);
  }, 0, { res: RH, ol: OL / .72 });
  S.head = mkHead(0); S.headB = mkHead(1);

  /* ---------------- TORSO: pelvis (talle y cadera), pecho (cuello, clavícula y corpiño) y cuello de piel ----------------
     Figura de reloj de arena: busto, talle estrecho y cadera redonda. Corpiño corto de cuello halter (hombros y espalda al aire), torques de oro,
     talle desnudo, cinturón bajo en diagonal con fajín, calzón corto y faldones abiertos por el costado.
     El pecho baja hasta el talle (y=-13.4) con su línea; por debajo acaba en un borde redondo sin línea, centrado en la articulación de la cintura,
     y la pelvis sube en cúpula por dentro: al doblarse el torso no asoman esquinas. */
  S.pelvis = part([-14, -20, 14, 8], x => {
    const bd = 'M-3.2,-16.6 Q.2,-17.5 3.6,-16.6 C4.3,-15.6 4.5,-14.4 4.5,-13.2 C4.5,-11 5.1,-8.6 5.9,-6.6 C6.6,-4.8 7.3,-3 7.4,-1 C7.5,.6 6.7,2.2 4.9,2.9 Q2,3.6 0,3.5 Q-2.6,3.6 -5.4,2.9 C-7.3,2.2 -8.3,.6 -8.3,-1.2 C-8.3,-3.4 -7.4,-5.6 -6.2,-7.6 C-5,-9.6 -4.1,-11.4 -4.05,-13.2 C-4,-14.4 -3.9,-15.6 -3.2,-16.6 Z';
    hcel(x, bd, SK[1], null, () => {
      /* sombra de forma en la espalda y el riñón, rebote, línea del abdomen, luz del vientre y pliegue de la ingle */
      hfil(x, 'M-9,-19.5 L-2.4,-19.5 C-2.9,-16.5 -2.6,-13.5 -1.9,-10.5 C-1.6,-8.6 -2.2,-6.4 -3,-3 L-9,-3 Z', SK[2]);
      hfil(x, 'M-4.4,-13.2 C-4.3,-11.6 -5,-9.8 -6,-8 L-6.7,-8.4 C-5.7,-10 -4.9,-11.6 -5,-13.2 Z', SKB);
      hlin(x, 'M2.7,-18.6 C2.4,-16 2.5,-13 3,-10.6', SK[2], .45);
      hfil(x, 'M3.9,-12.8 C3.9,-10.8 4.5,-8.6 5.3,-6.8 L4.5,-6.6 C3.7,-8.4 3.2,-10.6 3.3,-12.8 Z', SK[0]);
      hdot(x, 3.1, -9.3, .4, SK[3], .8); hdot(x, 3.25, -8.3, .34, SK[0], .2);
      hlin(x, 'M6,-7.4 C5.4,-6 4.4,-4.9 3.2,-4.2', SK[2], .5);
      /* calzón corto */
      hcel(x, 'M-9,-3.4 Q0,-2.6 9,-.4 L9,6 L-9,6 Z', SU[1], null, () => {
        hfil(x, 'M-9,-4 L-3,-4 C-3.4,-1 -3,2 -2.2,6 L-9,6 Z', SU[2]);
        hfil(x, 'M5.2,-2 L6.5,-1.6 C6.6,-.2 6.2,1 5.4,2 L4.2,2.4 C5,1 5.3,-.4 5.2,-2 Z', SU[0]);
        hfil(x, 'M-7.6,-1.4 L-6.8,-1.6 C-6.9,-.2 -6.6,1 -6,2 L-6.8,2.2 C-7.4,1 -7.7,-.2 -7.6,-1.4 Z', SUB);
      });
      /* fajín turquesa apagado bajo el cinturón */
      hcel(x, 'M-9,-4.5 Q0,-3.7 9,-1.5 L9,.1 Q0,-2.1 -9,-2.9 Z', TEALD, null, () => { hfil(x, 'M-1.6,-4.4 Q4,-3.6 9,-2.4 L9,-1.2 Q4,-2.6 -1.6,-3.3 Z', TEAL); hfil(x, 'M3,-3.6 L5.8,-3.1 L5.6,-2.2 L2.9,-2.7 Z', TEALL); hfil(x, 'M-9,-3.4 Q0,-2.6 9,-.4 L9,.2 Q0,-2 -9,-2.8 Z', TEALK); });
      /* cinturón bajo de cuero, en diagonal: alto en la cadera, bajo por delante */
      hcel(x, 'M-9,-6.7 Q0,-5.9 9,-3.7 L9,-1.4 Q0,-3.6 -9,-4.4 Z', LE[1], null, () => { hfil(x, 'M-9,-7 L-2.4,-7 L-2.2,-3 L-9,-3 Z', LE[2]); hfil(x, 'M-2.2,-6.3 Q4,-5.6 9,-4.2 L9,-3.5 Q4,-4.8 -2.2,-5.5 Z', LE[0]); hfil(x, 'M-9,-5 Q0,-4.2 9,-2 L9,-1.2 Q0,-3.4 -9,-4.2 Z', LE[3]); });
    });
    /* hebilla de anilla y nudo del fajín atrás */
    x.save(); x.translate(3.7, -3.75); x.rotate(.2); hfil(x, 'M-1.9,-1.9 L1.9,-1.9 L1.9,1.9 L-1.9,1.9 Z', GD); hcel(x, 'M-1.4,-1.4 L1.4,-1.4 L1.4,1.4 L-1.4,1.4 Z', GM, null, () => hfil(x, 'M-1.4,-1.6 L1.6,-1.6 L1.6,-.4 L-1.4,.1 Z', GOLD)); hfil(x, 'M-.6,-.7 L.6,-.7 L.6,.8 L-.6,.8 Z', LE[3]); x.restore();
    hcel(x, 'M-8,-4.7 L-5,-4.4 L-4.4,-2.2 L-7.2,-1.7 Z', TEALD, null, () => { hfil(x, 'M-6.4,-5 L-4,-5 L-4,-3.4 L-6,-3 Z', TEAL); hfil(x, 'M-8,-2.6 L-4,-3.2 L-4,-1 L-8,-1 Z', TEALK); });
  }, 0, 1, q => q.fillRect(-14, -.4, 28, 9));
  S.chest = part([-18, -44, 18, -5], x => {
    /* cuello fino, hombros caídos, busto y costillar que se estrecha hasta el talle (piel) */
    const torso = 'M-1.3,-42 L2.3,-42 C2.3,-38 2.4,-35.2 2.8,-33.8 C3.6,-32.8 5.6,-31.6 7.2,-30.5 C7.9,-30 8.1,-29 8.2,-27.8 C8.6,-26.9 9.6,-26 10.1,-24.6 C10.5,-23.4 10.4,-21.9 9.4,-20.9 C8.4,-19.9 6.6,-19.6 5.6,-19.3 L5.1,-18.6 C4.8,-16.6 4.5,-14.8 4.5,-13.2 C4.5,-11.4 3.2,-9.6 .2,-9.6 C-2.8,-9.6 -4.05,-11.4 -4.05,-13.2 C-4,-14.8 -4.4,-16.6 -4.9,-18.6 C-5.8,-21 -6.9,-24 -7.1,-26.6 C-7.3,-28.4 -7.2,-29.6 -6.4,-30.3 C-4.6,-31.2 -2.6,-32.2 -1.7,-33.8 C-1.3,-35.4 -1.3,-38 -1.3,-42 Z';
    hcel(x, torso, SK[1], null, () => {
      /* sombras: la que arroja la cabeza, nuca y espalda, bajo la clavícula, talle (igual que en la pelvis) */
      hfil(x, 'M-3,-43 L4,-43 L4,-37.2 C2.2,-36 0,-35.6 -3,-36 Z', SK[2]);
      hfil(x, 'M-3,-43 L-.3,-43 C-.4,-37 -.6,-35 -1.3,-33.2 C-2.4,-32 -4,-30.6 -4.4,-27.6 C-4.6,-24.6 -3.4,-22 -2.4,-19.5 C-2.9,-16.5 -2.6,-13.5 -1.9,-10.5 L-10,-10.5 L-10,-31 Z', SK[2]);
      hlin(x, 'M2.6,-32.4 C4,-31.4 5.6,-30.5 7,-29.8', SK[2], .5);
      hlin(x, 'M3,-33.3 C4.3,-32.2 5.9,-31.2 7.3,-30.5', SK[0], .5);
      hlin(x, 'M2.7,-18.6 C2.4,-16 2.5,-13 3,-10.6', SK[2], .45);
      /* escote: sombra corta entre los senos y luz en lo alto del busto */
      hfil(x, 'M5,-29 C5.3,-27.6 5.8,-26.4 6.4,-25.4 L7,-26 C6.4,-26.9 5.9,-27.9 5.6,-29 Z', SK[2]);
      hfil(x, 'M7.4,-29.4 C7.9,-28.8 8,-28 7.9,-27.4 C7.4,-27.9 7,-28.6 6.8,-29.2 Z', SK[0]);
      /* tirante lejano del halter */
      hlin(x, 'M8.4,-28.2 C6.6,-30 4.6,-32 3,-33.3', SU[3], 1.3); hlin(x, 'M8.4,-28.2 C6.6,-30 4.6,-32 3,-33.3', SU[1], .7);
      /* sombra del corpiño sobre el talle */
      hfil(x, 'M-10,-18.4 L-5.4,-18 Q.6,-16.7 6.4,-18.3 L6.4,-17 Q.6,-15.4 -5.4,-16.7 L-10,-17 Z', SK[2]);
      /* corpiño: dos copas, tirante cercano hasta el cuello, espalda baja */
      hcel(x, 'M-10,-22.4 L-5.8,-22.9 C-3.8,-23.4 -2.6,-24.6 -1.6,-26 C-.4,-27.6 .6,-30.2 .9,-33.3 L2.1,-33.1 C2.2,-30.8 3.2,-28 6.4,-25.4 C7.2,-26.4 7.9,-27.4 8.5,-28.3 L13,-29 L13,-18.4 L6.4,-18.3 Q.6,-16.7 -5.4,-18 L-10,-18.4 Z', SU[1], null, () => {
        hfil(x, 'M-10,-30 L-3.2,-30 C-4.2,-26 -3.8,-22 -2.8,-16 L-10,-16 Z', SU[2]);
        hfil(x, 'M-6,-22 L-5.2,-22.2 C-5.2,-20.8 -4.9,-19.6 -4.5,-18.4 L-5.3,-18.2 C-5.8,-19.4 -6.1,-20.6 -6,-22 Z', SUB);
        /* bajo el busto y entre las copas */
        hfil(x, 'M-1.8,-22.6 C-.4,-20 3.6,-19 7,-20.9 L9,-20.6 L8,-16 L-3,-16 Z', SU[2]);
        hfil(x, 'M-1.8,-22.6 C-.4,-20 3.6,-19 7,-20.9 C3.6,-19.9 0,-20.6 -1.8,-22.6 Z', SU[3]);
        hfil(x, 'M6.4,-25.4 C7.3,-24 7.5,-22.4 7,-20.9 C6.6,-22.4 6.3,-23.8 5.6,-24.9 Z', SU[3]);
        /* luces: alto de cada copa */
        hfil(x, 'M1.6,-26.9 C3.6,-26.8 5.4,-25.8 6,-24.2 C4.8,-25 3.4,-25.5 1.5,-25.6 Z', SU[0]);
        hfil(x, 'M8.7,-27 C9.6,-26.2 10.1,-25 10.1,-23.8 C9.5,-24.8 8.8,-25.6 8,-26.2 Z', SU[0]);
        hfil(x, 'M.7,-31.6 L1.5,-31.6 C1.5,-30 1.9,-28.6 2.5,-27.4 L1.6,-27.2 C1,-28.6 .7,-30 .7,-31.6 Z', SU[0]);
      });
      /* ribete del escote */
      hlin(x, 'M2.1,-33.1 C2.2,-30.8 3.2,-28 6.4,-25.4 C7.2,-26.4 7.9,-27.4 8.5,-28.3', GD, .95); hlin(x, 'M2.1,-33.1 C2.2,-30.8 3.2,-28 6.4,-25.4 C7.2,-26.4 7.9,-27.4 8.5,-28.3', GOLD, .5);
    });
    knot(x, 'M-4.9,-18.2 Q.6,-16.9 5.6,-18.5', 1.1);
    /* torques de oro con colgante */
    hlin(x, 'M-1.5,-34 Q.8,-32.9 2.9,-34.1', GD, 1.5); hlin(x, 'M-1.5,-34 Q.8,-32.9 2.9,-34.1', GOLD, .9); hlin(x, 'M.6,-33.6 Q1.8,-33.5 2.9,-34.2', GL, .4);
    gem(x, 2.4, -32.3, .8, 1.1);
  }, 0, 1, q => q.fillRect(-18, -13.5, 36, 10));
  /* cuello de piel corto sólo sobre la nuca y el hombro de atrás (sujeta la capa); por delante el cuello y la clavícula quedan al aire */
  S.mantle = part([-19, -41, 19, -15], x => {
    const low = [[-9.6, 2.3, 4.4], [-7, 2.1, 5.4], [-4.4, 1.9, 5.2]];
    low.forEach((q, i) => tuft(x, q[0], -30.6 + Math.abs(q[0] + 4) * .1, q[1], q[2], 4.6, i % 2 ? FU[3] : FU[2], i % 2 ? FU[2] : FU[1], -1.2));
    hcel(x, 'M-10.8,-32 C-10.8,-34.6 -2.6,-34.9 -2.6,-32.4 C-2.6,-30 -10.8,-29.6 -10.8,-32 Z', FU[1], null, () => hfil(x, 'M-12,-31.6 C-8,-30.2 -4,-30.2 -2,-31.6 L-2,-27 L-12,-27 Z', FU[2]));
    const mid = [[-8.8, 2.35, 4], [-6.2, 2.1, 4.6], [-3.6, 1.85, 4.4]];
    mid.forEach((q, i) => tuft(x, q[0], -32.2 + Math.abs(q[0] + 4) * .1, q[1], q[2], 4.2, FU[2], i % 2 ? FU[1] : FU[0], -1));
    const top = [[-8.6, -2.3, 2.8], [-6.2, -2.05, 3.4], [-3.8, -1.8, 3]];
    top.forEach(q => tuft(x, q[0], -33.2, q[1], q[2], 3.4, FU[1], FU[0], .9));
  });
  /* mechón suelto de la nuca (resorte): largo y ondulado */
  S.lock = part([-6, -2, 6, 18], x => {
    x.scale(HK, HK);
    hcel(x, 'M-3,0 L3,0 C3.6,4 2.6,7.6 1.4,10.6 C.4,13.4 .4,16.4 1.6,20 C-1.2,18 -2.6,15 -2.4,11.6 C-2.2,8.4 -3.4,4.6 -3,0 Z', HA[2], null, () => {
      hfil(x, 'M-.6,0 L3.2,0 C3.6,4 2.6,7.6 1.4,10.6 C.6,12.8 .4,15 .9,17.6 C-.2,15 -.4,12.4 .2,10 C1,7 1.2,3.6 -.6,0 Z', HA[1]);
      hfil(x, 'M1.6,1 C2.2,4 1.8,6.6 1,9 C1,6.4 1,3.6 .7,1 Z', HA[0]);
      hfil(x, 'M-3,0 L-1.8,0 C-2.2,4 -1.6,8 -1.8,11.6 C-1.9,14 -1.4,16 -.4,18 C-2,16.4 -2.6,14 -2.4,11.6 C-2.2,8.4 -3.4,4.6 -3,0 Z', HA[3]);
    });
  }, 0, .72);

  /* ---------------- BRAZOS ---------------- */
  /* brazo desnudo y fino: origen en el hombro, +y hacia el codo (16 u); hombro redondo, bíceps suave y codo en una sola forma que se afina. El cercano lleva un brazalete en espiral */
  const arm = dk => part([-6, -5, 6, 20.5], x => {
    hcel(x, 'M-2.8,0 C-2.9,-3.9 2.9,-3.9 2.8,0 C3.1,3.4 2.8,6.6 2.5,9.4 C2.2,11.6 2,13.8 2,16 A2,2 0 0 1 -2,16 C-2,13.8 -2.3,11.6 -2.6,9.4 C-3,6.6 -3.1,3.4 -2.8,0 Z', SK[1], null, () => {
      hfil(x, 'M-5,-5 L-1.2,-5 C-1.8,-2 -1.5,1.6 -.6,4.4 C-1.6,6.6 -1.5,9.6 -1.1,12.4 C-.9,14 -.9,16 -.9,20 L-5,20 Z', SK[2]);
      hfil(x, 'M-3.1,2 L-2.4,2 C-2.5,5.6 -2.3,9 -1.9,12.4 L-2.5,12.4 C-2.9,9 -3.2,5.6 -3.1,2 Z', SKB);
      hfil(x, 'M.3,-2.8 C1.7,-2.5 2.5,-1.1 2.5,.9 C2,-.4 1.2,-1.4 .1,-2 Z', SK[0]);
      hfil(x, 'M1.3,4.4 L2.3,4 C2.5,6.2 2.2,8.6 1.9,10.8 L1.2,10.6 C1.5,8.4 1.6,6.4 1.3,4.4 Z', SK[0]);
    });
    if (!dk) { for (const yy of [8.6, 10.2]) { const b = `M-2.9,${yy + .5} Q0,${yy + 1.5} 2.8,${yy} L2.75,${yy + 1} Q0,${yy + 2.5} -2.85,${yy + 1.5} Z`; hfil(x, b, GM); hlin(x, b, GD, .4); hfil(x, `M-.8,${yy + 1.2} Q1,${yy + 1.2} 2.8,${yy + .25} L2.8,${yy + .75} Q1,${yy + 1.7} -.8,${yy + 1.7} Z`, GOLD); } }
  }, dk);
  /* antebrazo: origen en el codo, +y hacia la muñeca (14.5 u); piel junto al codo y vendas de lino hasta la mano. El cercano lleva un brazal ligero de cuero con filo de oro */
  const fore = dk => part([-6, -4.5, 6, 18.5], x => {
    hcel(x, 'M-2,0 A2,2 0 0 1 2,0 C2.4,2.4 2.3,5 1.9,8 C1.6,10.4 1.4,12.4 1.35,14.5 A1.35,1.35 0 0 1 -1.35,14.5 C-1.4,12.4 -1.6,10.4 -1.9,8 C-2.3,5 -2.4,2.4 -2,0 Z', SK[1], null, () => {
      hfil(x, 'M-4,-4 L-.9,-4 C-1.1,0 -1.3,3 -.9,6 L-4,6 Z', SK[2]);
      hfil(x, 'M.9,-.4 L1.7,-.8 C2,1 2,3 1.7,5 L1.1,5 C1.4,3 1.4,1 .9,-.4 Z', SK[0]);
      hcel(x, 'M-4,5.6 L4,4.8 L4,18 L-4,18 Z', WR[1], null, () => {
        hfil(x, 'M-4,4 L-.8,4 L-.5,18 L-4,18 Z', WR[2]);
        hfil(x, 'M.7,5.8 L1.4,5.6 L1.1,13.6 L.5,13.6 Z', WR[0]);
        hfil(x, 'M-3,8.2 L3,7 L3,7.6 L-3,8.8 Z M-3,10.8 L3,9.6 L3,10.2 L-3,11.4 Z M-3,13.4 L3,12.2 L3,12.8 L-3,14 Z', WR[3]);
      });
    });
    if (!dk) {
      hcel(x, 'M-2.5,5.6 Q0,4.5 2.45,5.1 C2.35,7.4 2.1,9.6 1.8,11.6 Q0,12.5 -1.8,12 C-2.1,9.8 -2.4,7.8 -2.5,5.6 Z', LE[1], null, () => {
        hfil(x, 'M-4,4 L-.8,4 L-.6,14 L-4,14 Z', LE[2]); hfil(x, 'M-2.3,6.4 L-1.8,6.4 L-1.5,11.4 L-2,11.4 Z', LEB);
        hfil(x, 'M.6,5 L1.5,4.9 L1.2,11.8 L.4,12 Z', LE[0]);
        hfil(x, 'M-4,4 Q0,4.4 4,4.6 L4,6.1 Q0,5.5 -4,6.6 Z', GM); hfil(x, 'M-.6,4 Q2,4.4 4,4.6 L4,5.4 Q2,5 -.6,5.3 Z', GOLD);
        hfil(x, 'M-4,11 Q0,11.9 4,10.8 L4,14 L-4,14 Z', LE[3]);
      });
    }
  }, dk, 1, q => q.fillRect(-6, -4.5, 12, 5.7));
  /* codo: sin pieza de armadura; sólo la sombra del olécranon, sin línea (+y apunta hacia fuera del pliegue) */
  const couter = dk => heroPart([-5, -5, 5, 7], x => {
    hfil(x, 'M-1.3,.5 Q0,2.2 1.3,.5 Q0,1.4 -1.3,.5 Z', SK[2]);
  }, dk, { res: RB, ol: 0, rim: 0 });
  /* mano: origen en el centro del agarre, x a lo largo de la empuñadura, muñeca hacia -y. Puño fino cerrado: dorso vendado, nudillos, cuatro dedos y pulgar al aire */
  const hand = dk => part([-6, -7, 6.5, 6], x => {
    x.scale(.75, .75);
    hcel(x, 'M-2,-7.4 L2,-7.1 L2.3,-3 L-2.3,-3 Z', WR[1], null, () => hfil(x, 'M-3,-8 L-.7,-8 L-.5,-3 L-3,-3 Z', WR[2]));
    /* dedos plegados sobre la empuñadura: dos falanges, la inferior en sombra */
    const fl = [3.8, 4.5, 4.6, 4];
    for (let i = 0; i < 4; i++) {
      const fx = -4.2 + i * 2.05, b = fl[i], d = `M${fx},-.6 L${fx + 2.05},-.6 L${fx + 2.05},${b - 1} Q${fx + 2.05},${b} ${fx + 1.03},${b} Q${fx},${b} ${fx},${b - 1} Z`;
      hcel(x, d, SK[1], null, () => { hfil(x, `M${fx - .2},2.3 L${fx + 2.3},2.3 L${fx + 2.3},5 L${fx - .2},5 Z`, SK[2]); hfil(x, `M${fx + 1},.5 L${fx + 1.7},.5 L${fx + 1.7},1.9 L${fx + 1},1.9 Z`, SK[0]); });
      hlin(x, d, SKL, .45);
    }
    /* dorso vendado */
    hcel(x, 'M-2.5,-5.3 L2.5,-5.3 C3.9,-4.2 4.5,-2.2 4.3,-.2 Q0,.7 -4.4,-.2 C-4.6,-2.2 -4,-4.2 -2.5,-5.3 Z', WR[1], null, () => {
      hfil(x, 'M-5,-6 L-1.9,-6 C-2.5,-4 -2.5,-2 -2.1,1 L-5,1 Z', WR[2]); hfil(x, 'M1.5,-4.8 C2.7,-4 3.4,-2.6 3.4,-1.2 L2.7,-1.2 C2.7,-2.4 2.2,-3.4 1.3,-4.2 Z', WR[0]);
      hfil(x, 'M-5,-3.6 L5,-4.2 L5,-3.6 L-5,-3 Z M-5,-1.6 L5,-2.2 L5,-1.6 L-5,-1 Z', WR[3]);
    });
    /* nudillos */
    for (let i = 0; i < 4; i++) {
      const cx = -3.15 + i * 2.05, d = `M${cx - .9},-.8 Q${cx},-1.7 ${cx + .9},-.8 L${cx + .9},.5 Q${cx},1.1 ${cx - .9},.5 Z`;
      hfil(x, d, SK[1]); hdot(x, cx + .2, -.55, .4, SK[0]);
    }
    /* pulgar cruzado por delante */
    const th = 'M3.1,-2.2 C4.7,-2.2 5.5,-.7 5.3,1 C5.2,2.6 4.3,3.6 3.2,3.3 C2.6,3.1 2.5,2.2 2.9,1.4 C3.3,.4 2.9,-1 3.1,-2.2 Z';
    hcel(x, th, SK[2], [[.8, -.5, SK[1]]]); hlin(x, th, SKL, .45); hfil(x, 'M3.9,-1.4 C4.6,-1 4.9,-.2 4.8,.6 L4.2,.5 C4.3,-.2 4.2,-.8 3.9,-1.4 Z', SK[0]);
  }, dk);
  /* mano abierta (conjuro): origen en el centro de la palma, muñeca hacia -y, dedos largos y afilados en abanico hacia +y, pulgar hacia +x */
  const palm = dk => part([-7.5, -6.5, 8.5, 9.5], x => {
    x.scale(.84, .84);
    const fin = (bx, by, a, l, w) => {
      x.save(); x.translate(bx, by); x.rotate(a);
      const d = `M${-w / 2},-.6 L${w / 2},-.6 C${w / 2},${l * .5} ${w * .42},${l * .8} ${w * .3},${l - .5} Q0,${l + .5} ${-w * .3},${l - .5} C${-w * .42},${l * .8} ${-w / 2},${l * .5} ${-w / 2},-.6 Z`;
      hcel(x, d, SK[2], [[.6, 0, SK[1]]]); hlin(x, d, SKL, .4);
      x.restore();
    };
    fin(3, -1.6, -1.05, 5.6, 1.9);                                                    /* pulgar */
    fin(-3, .2, .36, 5.8, 1.7); fin(-1.05, .8, .13, 7.3, 1.75); fin(1, .8, -.1, 7.8, 1.75); fin(2.85, .3, -.34, 6.6, 1.7);
    const pm = 'M-2.9,-5.4 Q0,-6.4 2.9,-5.4 C4.3,-3.8 4.7,-1 4.2,1 Q0,2.6 -4.2,1 C-4.7,-1 -4.3,-3.8 -2.9,-5.4 Z';
    hcel(x, pm, WR[1], null, () => { hfil(x, 'M-6,-7 L-1.9,-7 C-2.5,-4 -2.5,-1 -1.9,3 L-6,3 Z', WR[2]); hfil(x, 'M-5,-3 L5,-3.8 L5,-3.2 L-5,-2.4 Z M-5,-.4 L5,-1.2 L5,-.6 L-5,.2 Z', WR[3]); });
    hlin(x, pm, WR[3], .4);
  }, dk);
  /* hombro: origen en la articulación, +y hacia el brazo. Cercano: hombrera pequeña y ceñida de cuero con filo de oro (deja ver el brazo).
     Lejano: hombro desnudo, sin línea hacia el brazo */
  const pauld = dk => dk ? part([-9.5, -9, 9.5, 12.5], x => {
    hcel(x, 'M-3.7,2.6 C-4.2,-2 -2.4,-4.3 0,-4.3 C2.4,-4.3 4.2,-2 3.7,2.6 Z', SK[1], null, () => { hfil(x, 'M-5,-5 L-1.5,-5 C-2.2,-2 -2,1 -1.5,4 L-5,4 Z', SK[2]); hfil(x, 'M.5,-3.5 C2,-3 2.9,-1.7 2.9,.2 C2.4,-1.1 1.5,-2.2 .3,-2.8 Z', SK[0]); });
  }, dk, .8, q => q.fillRect(-9.5, .2, 19, 12)) : part([-9.5, -9, 9.5, 12.5], x => {
    /* dos láminas de cuero solapadas, en punta suave */
    hcel(x, 'M-3.9,1.2 C-3.4,3 -1.6,4.6 .4,5.4 C2.2,4.4 3.6,2.8 4,1 Z', LE[2], null, () => { hfil(x, 'M.2,1 L4.2,1 L3.4,3.4 L.4,5.6 Z', LE[1]); });
    hcel(x, 'M-4.2,-2.6 C-3.2,-4.6 3,-4.8 4.2,-2.8 C4.7,-.6 4.2,1.4 2.6,2.8 Q.2,3.8 -2.6,2.8 C-4.1,1.4 -4.7,-.6 -4.2,-2.6 Z', LE[1], null, () => {
      hfil(x, 'M-6,-6 L-.8,-6 C-1.4,-3 -1.2,0 -.6,4 L-6,4 Z', LE[2]);
      hfil(x, 'M-3.9,-1.4 L-3.3,-1.7 C-3.4,-.2 -3,1 -2.2,2 L-2.8,2.3 C-3.7,1.2 -4,-.2 -3.9,-1.4 Z', LEB);
      hfil(x, 'M.2,-4.2 C1.8,-4.3 3.2,-3.8 3.8,-2.8 C4.1,-1.4 3.9,0 3.2,1.2 C3.3,-.4 3.1,-2 2.4,-3 C1.9,-3.6 1.1,-4 .2,-4.2 Z', LE[0]);
    });
    /* filo de oro viejo y remache */
    x.lineCap = 'butt'; hlin(x, 'M-3,2.5 Q.2,3.8 3,2.4', GD, 1.3); hlin(x, 'M-3,2.5 Q.2,3.8 3,2.4', GOLD, .7);
    hlin(x, 'M-3.6,-2.9 C-2.4,-4.2 2.4,-4.4 3.7,-3', GD, 1.1); hlin(x, 'M-3.6,-2.9 C-2.4,-4.2 2.4,-4.4 3.7,-3', GOLD, .55); x.lineCap = 'round';
    stud(x, .3, -.8, .9);
  }, dk, .8);

  /* ---------------- PIERNAS ---------------- */
  /* muslo: origen en la cadera, +y hacia la rodilla (29 u); lleno arriba y afinado hacia la rodilla. Calzón corto con ribete,
     muslo al aire y arranque de la bota alta de cuero blando, con vuelta y remache */
  const thigh = dk => part([-7.5, -6, 8, 33], x => {
    hcel(x, 'M-5.3,1 C-5.5,-5.8 4.9,-5.8 4.7,1 C5,5 4.9,9.6 4.3,14 C3.8,19 3.1,24.6 3,29 A3,3 0 0 1 -3,29 C-3.1,25.4 -3.7,21.6 -4.3,17.6 C-5,12.4 -5.6,6 -5.3,1 Z', SK[1], null, () => {
      hfil(x, 'M-7,-6 L-2,-6 C-2.6,0 -1.3,6 -2,10.4 C-2.6,14 -2,18 -1.4,23 L-7,23 Z', SK[2]);
      hfil(x, 'M-4.9,7 L-4,7 C-4,10.6 -3.6,14 -3.1,17.4 L-3.9,17.6 C-4.5,14 -4.9,10.6 -4.9,7 Z', SKB);
      hfil(x, 'M2.6,7 C3.7,8.6 3.9,11 3.6,13.6 C3.4,15.6 3.1,17.4 2.8,19 C2.9,15 2.9,10.6 2.6,7 Z', SK[0]);
      /* calzón y la sombra que arroja sobre el muslo */
      hfil(x, 'M-7,-6 L7,-6 L7,5.4 Q1,9.6 -7,8.2 Z', SK[2]);
      hcel(x, 'M-7,-6 L7,-6 L7,4.2 Q1,8.4 -7,7 Z', SU[1], null, () => { hfil(x, 'M-7,-6 L-2.6,-6 C-3.2,0 -2.8,4 -2,9 L-7,9 Z', SU[2]); hfil(x, 'M3,-1 L4.2,-1.4 C4.5,1 4.4,3 4.1,4.6 L3,5.6 C3.3,3.6 3.3,1 3,-1 Z', SU[0]); hfil(x, 'M-7,5.9 Q1,7.3 7,3.1 L7,4.2 Q1,8.4 -7,7 Z', SU[3]); });
      /* ribete del calzón */
      hlin(x, 'M-7,6.6 Q1,8 7,3.8', GM, .55);
      /* bota alta: sombra sobre la piel, caña y vuelta */
      hfil(x, 'M-7,19 Q.4,22 7,18.2 L7,20 Q.4,23.4 -7,20.4 Z', SK[2]);
      hcel(x, 'M-7,20 Q.4,23 7,19.2 L7,34 L-7,34 Z', LE[1], null, () => {
        hfil(x, 'M-7,19 L-1.5,19 C-1.7,24 -1.5,29 -1.3,34 L-7,34 Z', LE[2]);
        hfil(x, 'M-3.6,24 L-3,24 L-2.6,29.6 L-3.2,29.6 Z', LEB);
        hfil(x, 'M1.5,24.4 L2.5,24 L2.3,29.4 L1.4,29.4 Z', LE[0]);
      });
      hcel(x, 'M-7,19.8 Q.4,22.8 7,19 L7,21.8 Q.4,25.8 -7,22.6 Z', LE[0], null, () => { hfil(x, 'M-7,19 L-1.4,19 L-1.2,26 L-7,26 Z', LE[1]); hfil(x, 'M-7,21.8 Q.4,24.8 7,20.9 L7,22 Q.4,26 -7,22.8 Z', LE[3]); });
    });
    hdot(x, 1.5, 23.1, 1, GD); hdot(x, 1.6, 23, .65, GOLD);
  }, dk);
  /* canilla: origen en la rodilla, +y hacia el tobillo (26 u): bota alta de cuero blando; rodilla, gemelo curvo, tobillo fino y dos correas */
  const shin = dk => part([-7, -7, 8, 30], x => {
    hcel(x, 'M-3,0 A3,3 0 0 1 3,0 C3.2,3 3,8 2.6,13 C2.3,17 2,21.5 2,26 A2,2 0 0 1 -2,26 C-2,22 -2.4,18 -3,13.6 C-3.8,9 -3.8,3.6 -3,0 Z', LE[1], null, () => {
      hfil(x, 'M-6,-6 L-1.2,-6 C-1.4,0 -1.9,5 -1.5,10 C-1.3,13 -.9,16 -.7,19 L-.5,30 L-6,30 Z', LE[2]);
      hfil(x, 'M-3.4,3.4 L-2.8,3.4 C-3,7 -2.8,10 -2.4,13 L-3,13 C-3.5,10 -3.7,7 -3.4,3.4 Z', LEB);
      hfil(x, 'M1.5,-2.4 L2.5,-2.4 C2.7,3 2.5,8 2.1,13 C1.9,16 1.7,19 1.7,22 L1,22 C1,18 1.2,15 1.4,12 C1.7,8 1.8,3 1.5,-2.4 Z', LE[0]);
      /* pliegues del tobillo y correas con hebilla */
      hfil(x, 'M-3,21.6 Q0,22.8 3,21.4 L3,22.1 Q0,23.5 -3,22.3 Z M-3,23.8 Q0,24.8 3,23.6 L3,24.2 Q0,25.4 -3,24.4 Z', LE[3]);
      x.lineCap = 'butt'; hlin(x, 'M-4.5,4.6 Q0,6.4 4.5,4', LE[3], 1.5); hlin(x, 'M-4.5,17.6 Q0,19 4.5,17', LE[3], 1.3); x.lineCap = 'round';
    });
    hfil(x, 'M.6,4.3 L2.3,3.9 L2.4,5.6 L.7,6 Z', GD); hfil(x, 'M.9,4.6 L2,4.35 L2.1,5.3 L1,5.6 Z', GOLD);
    hfil(x, 'M.5,17.1 L1.9,16.8 L2,18.2 L.6,18.5 Z', GD); hfil(x, 'M.8,17.4 L1.6,17.2 L1.7,17.9 L.9,18.1 Z', GOLD);
  }, dk, 1, q => { q.fillRect(-7, -7, 15, 8.3); q.fillRect(-7, 25.3, 15, 6); });
  /* pie: origen en el tobillo, suela en y=+5, punta hacia +x. Botín fino de punta afilada con un poco de tacón */
  const foot = dk => part([-7, -6, 14, 7], x => {
    hcel(x, 'M-2.1,0 A2.1,2.1 0 0 1 2.1,0 C2.5,1 3.4,1.6 4.8,1.9 C6.8,2.2 8.8,2.6 10,3.3 C10.9,3.8 11,5 9.8,5 L3.4,5 C2.6,4.3 1.4,4.2 .4,5 L-3,5 Q-3.9,5 -3.9,3.9 C-3.9,2.4 -3.1,1 -2.1,0 Z', LE[1], null, () => {
      hfil(x, 'M-5,-3 L-.9,-3 C-1.3,-.4 -1.1,1.6 -.1,2.8 C3.6,3 7.4,3.4 11,3.8 L11,6 L-5,6 Z', LE[2]);
      hfil(x, 'M-3.5,1.4 L-2.9,1.2 C-3.1,2.2 -3.1,3 -3,3.8 L-3.6,3.8 C-3.7,3 -3.7,2.2 -3.5,1.4 Z', LEB);
      hfil(x, 'M3.4,1.4 C5.2,1.7 7,2.3 8.6,3 L7.8,3.2 C6.4,2.7 4.8,2.3 3.2,2 Z', LE[0]);
      hfil(x, 'M-5,4.3 L11,4.3 L11,6 L-5,6 Z', LE[3]);
    });
  }, dk);
  for (const [n, fn] of [['arm', arm], ['fore', fore], ['couter', couter], ['hand', hand], ['palm', palm], ['pauld', pauld], ['thigh', thigh], ['shin', shin], ['foot', foot]]) { S[n] = fn(0); S[n + 'D'] = fn(1); }
  /* faldón de tela (delante y detrás de la cadera, abierto por el costado): paño estrecho con caída en diagonal, pliegues y cenefa */
  S.tasset = part([-7, -3, 7, 17], x => {
    hcel(x, 'M-2.8,-1.4 L2.8,-1.4 C3.3,1.6 3.7,4.6 3.8,7.4 C2.8,9.8 1.6,11.8 .4,13.4 C-1.2,11.4 -2.6,9 -3.5,6.4 C-3.3,3.8 -3.1,1.2 -2.8,-1.4 Z', SU[1], null, () => {
      hfil(x, 'M-5,-2 L-1,-2 C-1.6,2 -1.4,6 -.7,9.4 L.4,14 L-5,14 Z', SU[2]);
      hfil(x, 'M-3.1,2 L-2.4,2 C-2.7,3.6 -2.7,5 -2.6,6.4 L-3.3,6.4 C-3.4,5 -3.4,3.6 -3.1,2 Z', SUB);
      hfil(x, 'M1.3,-2 L2.4,-2 C2.8,1.2 3.1,4.2 3.2,7 L2.3,7.6 C2.2,4.4 1.8,1.2 1.3,-2 Z', SU[0]);
      hfil(x, 'M.2,-2 C-.2,1.4 0,4.6 .6,7.6 L1.1,7.4 C.6,4.6 .5,1.4 .9,-2 Z', SU[3]);
    });
    knot(x, 'M-3.1,6.6 C-2.2,8.8 -1,10.6 .4,12.1 C1.5,10.9 2.5,9.3 3.3,7.4', 1);
  });

  /* ---------------- ARMAS ----------------
     MANDOBLE «Gleipnir»: losa de piedra de jade tallada, de un solo filo (lomo recto y grueso en -y, filo curvo en +y, punta recortada), gastada y mellada;
     guarnición de bronce viejo con una cabeza de bestia esculpida en bajorrelieve sobre el talón.
     Contrato con el rig: origen (0,0) = centro del agarre de la mano cercana; empuñadura sobre -x de x=+3 a x=-27 (semigrosor 2.4);
     pomo centrado en x≈-30; guarda en x≈+5..+9; la hoja nace en la guarda y la punta está exactamente en x=98 (y=+4).
     Semiancho de la hoja ≈17 (lomo en y≈-16.3, filo en y≈+17.7). El rig la voltea sobre su eje largo: se lee bien de ambas formas. */
  const JADE = ['#e6f3ea', '#aad1c3', '#74ad9e', '#4b8a80', '#346a66', '#234e51', '#15343a'], AURO = ['#fbf3d8', '#ead49a', '#cfa95c', '#a8803a', '#7b5a24', '#513a16', '#33240e'];
  const BZ = ['#dcc594', '#ad8f5a', '#806644', '#5a462e', '#33271a'], PAT = ['#d3ebe1', '#7fc0b4', '#3f8d8a', '#235e62', '#143a40'];   /* bronce viejo · pátina (versión dorada) */
  /* empuñadura de cuero trenzado entre x0 y x1 */
  const grip = (x, x0, x1, hh, n) => hcel(x, `M${x0},${-hh} L${x1},${-hh} L${x1},${hh} L${x0},${hh} Z`, LE[2], null, () => {
    hfil(x, `M${x0 - 1},${-hh - .2} L${x1 + 1},${-hh - .2} L${x1 + 1},${-hh * .4} L${x0 - 1},${-hh * .4} Z`, LE[1]); hfil(x, `M${x0 - 1},${hh * .45} L${x1 + 1},${hh * .45} L${x1 + 1},${hh + .2} L${x0 - 1},${hh + .2} Z`, LE[3]);
    const st = (x1 - x0) / n; x.strokeStyle = LE[3]; x.lineWidth = .7; x.beginPath(); for (let i = 0; i <= n; i++) { x.moveTo(x0 - .4 + i * st, -hh - .2); x.lineTo(x0 + 1.4 + i * st, hh + .2); } x.stroke();
    x.strokeStyle = LE[0]; x.lineWidth = .5; x.beginPath(); for (let i = 0; i <= n; i++) { x.moveTo(x0 + .25 + i * st, -hh - .2); x.lineTo(x0 + .85 + i * st, -hh * .4); } x.stroke();
  });
  const ring = (x, M, rx, w, hh) => hcel(x, `M${rx - w},${-hh} L${rx + w},${-hh} L${rx + w},${hh} L${rx - w},${hh} Z`, M[2], null, () => { hfil(x, `M${rx - w},${-hh} L${rx + w},${-hh} L${rx + w},${-hh * .2} L${rx - w},${-hh * .2} Z`, M[1]); hfil(x, `M${rx - w},${hh * .5} L${rx + w},${hh * .5} L${rx + w},${hh} L${rx - w},${hh} Z`, M[3]); });
  const sword = gold => heroPart([-37, -23.5, 101, 22], x => {
    const J = gold ? AURO : JADE, M = gold ? PAT : BZ;
    /* silueta: talón estrecho, barba, vientre con mellas, punta roma recortada con espolón en el lomo */
    const blade = hpth('M9,-8.6 L13.6,-9 L17,-16 L44.6,-16.26 L45.7,-15 L47,-16.28 L61,-16.42 L61.9,-15.4 L62.9,-16.44 L80,-16.6 L83.6,-19.8 L86.6,-16.4 L98,4 C97.4,10 93.6,15.6 87,17.4 L81,17.5 L80.2,16.5 L79,17.6 L65.2,18 L63.2,15.6 L61.4,18 L40,17.6 L38.9,16.3 L37.6,17.6 L24,17.2 C20.6,16.6 20,11.6 15.4,9.8 L9,8.8 Z');
    hcel(x, blade, J[3], null, () => {
      /* canto del lomo (da a la luz) con desconchones */
      hfil(x, 'M8,-20 L100,-20 L100,-13.9 L80,-13.9 L8,-13.3 Z', J[2]);
      hfil(x, 'M36,-17 L41.6,-17 L40,-13.6 L37.4,-13.6 Z M52.6,-17 L55.4,-17 L56.4,-13.7 L53.6,-13.7 Z M70,-17 L75,-17 L73.2,-13.8 L71.4,-13.8 Z', J[3]);
      /* planos tallados de la piedra: facetas anchas de borde duro, sin reflejos de cristal */
      hfil(x, 'M8,-13.3 L34,-13.5 L30,-6 L38,2 L33,9 L8,9 Z', J[4]);
      hfil(x, 'M58,-13.7 L71,-13.8 L76,-6 L72,3 L62,8.6 L55,2 L60,-5 Z', J[4]);
      hfil(x, 'M38,2 L47,-4.4 L55,2 L50,8.8 L41,8.8 Z', J[2]);
      hfil(x, 'M76,-6 L84,-13.9 L90,-8 L93.4,-1 L86,6 L80,8.3 L72,3 Z', J[2]);
      /* vetas y picaduras */
      x.lineJoin = 'miter'; hlin(x, 'M30,-6 L33.6,-3.4 L32.6,-.6 L35.6,2.4', J[5], .7); hlin(x, 'M76,-6 L78.4,-2.6 L77.4,0 L79.6,3.4', J[5], .7); x.lineJoin = 'round';
      hfil(x, 'M21.4,3.6 L24.4,2.4 L23.2,5.4 Z M85.2,2.6 L87.4,1.2 L87.2,4.2 Z M66,-9.6 L68,-10.4 L67.6,-8.2 Z M49.4,5.4 L51.2,4.6 L50.8,6.6 Z', J[5]);
      /* bisel del filo: plano claro y canto vivo; desconchones y grietas */
      hfil(x, 'M8,8.4 L60,8.8 L84,8.2 L92,6.2 L99,1.8 L99,13 L8,13 Z', J[5]);
      x.save(); x.beginPath(); x.moveTo(8, 10.2); x.lineTo(60, 10.6); x.lineTo(84, 10); x.lineTo(92, 8); x.lineTo(100, 3.2); x.lineTo(101, 23); x.lineTo(8, 23); x.closePath(); x.clip();
      x.fillStyle = J[0]; x.fillRect(8, -2, 94, 26); x.translate(-1.2, -2); x.fillStyle = J[1]; x.fill(blade); x.restore();
      hfil(x, 'M46.4,10.6 L49.8,10.6 L46.4,15.2 L44.6,14.4 Z M71,10.3 L73,10.3 L70.6,13.8 L69.2,13.2 Z M28.4,10.4 L30.2,10.4 L27.8,13.2 Z M55,10.7 L56.6,10.7 L55.2,12.8 Z', J[2]);
      hfil(x, 'M33,10.5 L40,10.6 L38.4,12.6 L34.4,12.4 Z M76,10.2 L82,10.1 L80.4,11.9 L77,12 Z', J[2]);
      x.lineJoin = 'miter'; hlin(x, 'M63.3,16 L62.2,13.4 L63.8,11.8 L63,10.6', J[4], .7); hlin(x, 'M88.6,16.6 L87.4,13.6 L88.6,12', J[4], .7); x.lineJoin = 'round';
      /* bisel de la punta recortada (da a la luz) */
      hfil(x, 'M83.6,-20.6 L89,-18 L100,3.4 L94.5,6 L83.1,-14.4 Z', J[1]); hfil(x, 'M83.1,-14.4 L94.5,6 L93.3,6.6 L81.9,-13.8 Z', J[2]);
      hfil(x, 'M88.4,-12.6 L90.6,-10.6 L89.4,-8 Z M92.6,-3.6 L94.6,-2 L93.6,.6 Z', J[2]);
      /* canal tallado del lomo */
      const ch = hpth('M20,-13.4 L77,-14 L81.6,-9 L77.4,-4.3 L20,-4.5 Z');
      x.save(); x.clip(ch); x.fillStyle = J[5]; x.fillRect(18, -15, 66, 12); hfil(x, 'M18,-15 L84,-15 L84,-12.4 L18,-12 Z', J[6]); hfil(x, 'M18,-5.5 L78.6,-5.5 L77.4,-4.2 L18,-4.2 Z', J[3]);
      /* trenza de dos cabos (la cinta Gleipnir) en relieve, de la misma piedra */
      const x0 = 21, x1 = 81, per = 12.4, yc = -8.95, A = 2.45, sw = 2.2, n = 96;
      const wave = ph => { const p = new Path2D(); for (let i = 0; i <= n; i++) { const t = x0 + (x1 - x0) * i / n, y = yc + A * Math.sin((t - x0) / per * TAU + ph); i ? p.lineTo(t, y) : p.moveTo(t, y); } return p; };
      const strand = p => { hlin(x, p, J[6], sw + 1.3); hlin(x, p, J[3], sw); x.save(); x.translate(0, -sw * .3); hlin(x, p, J[2], sw * .42); x.restore(); };
      const a = wave(0), b = wave(Math.PI); x.lineCap = 'butt'; strand(b); strand(a);
      for (let k = 1; x0 + k * per / 2 < x1; k += 2) { const cx = x0 + k * per / 2; x.save(); x.beginPath(); x.rect(cx - per * .2, -15, per * .4, 12); x.clip(); strand(b); x.restore(); }
      x.restore();
      /* runas talladas en el plano: ᛏ ᚢ ᚱ (Týr) */
      const RUNE = ['M0,-4.1 L0,4.1 M-2.3,-1.5 L0,-4.1 L2.3,-1.5', 'M-2,4.1 L-2,-4.1 L2,-1 L2,4.1', 'M-1.8,4.1 L-1.8,-4.1 L1.9,-2.1 L-1.8,-.1 L2.1,4.1'];
      x.lineJoin = 'miter'; x.miterLimit = 3; x.lineCap = 'butt';
      RUNE.forEach((d, i) => { x.save(); x.translate(43.5 + i * 9.6, 2.1); x.save(); x.translate(.55, .5); hlin(x, d, J[1], 1.4); x.restore(); hlin(x, d, J[5], 1.4); x.restore(); });
      x.lineJoin = 'round'; x.lineCap = 'round';
      /* sombra que arroja la guarnición sobre el talón */
      hfil(x, 'M8,-12 L11.6,-12 L14.6,-1 L18,-1 L13.2,10 L8,10 Z', J[5]);
    });
    /* cabeza de bestia en bajorrelieve (refuerzo de bronce del talón, del lado del lomo): hocico hacia la punta, oreja tendida hacia atrás */
    const beast = 'M8.6,-1.2 L12.4,-.4 L14,2 L16.6,-.6 L18.6,1.4 L20.8,-1.8 L25.4,-3.6 L29.6,-4.8 L32.4,-6.4 L34.2,-9.2 L33.2,-12 L28,-14.4 L23.8,-16.6 L19.6,-17.6 L12.6,-20.4 L13.4,-17.4 L8.6,-17.1 Z';
    hcel(x, beast, M[2], null, () => {
      hfil(x, 'M8,-22 L36,-22 L36,-11.2 L28,-13 L23.4,-14.8 L19,-15.2 L14,-13.2 L8,-12.6 Z', M[1]);                   /* cráneo y caña del hocico a la luz */
      hfil(x, 'M8,-4.8 C13,-6.2 17.6,-5.8 21.4,-6.8 C25,-7.6 28.6,-7.4 31.4,-8.2 L33,-5.8 L26,-2.8 L20.8,-1.2 L8,0 Z', M[3]);   /* quijada en sombra */
      hfil(x, 'M13.3,-19.5 L18.2,-17.5 L15.2,-17.3 Z M20.6,-17 L23.8,-16.2 L27.8,-14.2 L26.2,-14.1 L23.2,-15.3 L20.2,-16 Z M30,-13.2 L32.8,-11.9 L33,-11 L29.8,-12.3 Z', M[0]);
      /* pátina en los huecos */
      if (!gold) hfil(x, 'M9,-3.2 L12.6,-3.8 L13.6,-1.4 L9,-1 Z M17.4,-4 L20.4,-4.6 L20,-2.4 L18.4,-1.6 Z M9,-16.6 L12.6,-16.9 L11.6,-14.9 L9,-14.6 Z', '#5d7f72');
      /* talla: ojo almendrado, comisura, ollar, espiral de la quijada y surcos de la melena */
      hfil(x, 'M20,-13.2 C21.8,-14.3 24,-14 25.5,-12.5 C23.6,-11.7 21.6,-11.9 20,-13.2 Z', M[4]); hdot(x, 22.9, -12.95, .5, M[1]);
      x.lineCap = 'butt'; hlin(x, 'M33,-8.7 C30.4,-8.5 27.8,-8.7 25.4,-9.6 C24.2,-10.1 23.4,-9.6 22.8,-8.7', M[4], .8); hlin(x, 'M31.6,-11.2 L32.7,-10.5', M[4], .8);
      hlin(x, 'M12.6,-4.4 C11,-7.4 13.6,-10.2 16.2,-8.9 C17.9,-7.8 17,-5.5 15.5,-5.9', M[4], .8);
      hlin(x, 'M10.4,-15.4 C12.6,-14 15,-13.7 17.4,-14.2 M9.6,-12 C12,-10.8 14,-11 15.5,-11.7 M18,-3.6 L19.2,-1.2 M14.2,-2.8 L14.8,-.6', M[4], .7); x.lineCap = 'round';
    });
    /* empuñadura larga para dos manos y anillas de bronce */
    grip(x, -27, 3.4, 2.4, 12);
    ring(x, M, -9.4, .7, 2.8); ring(x, M, -25.6, .9, 3.1); ring(x, M, 2.6, .9, 3.3);
    /* pomo trilobulado */
    hcel(x, 'M-26.6,-4.5 L-29.6,-4.5 C-31.8,-4.7 -32.8,-3.5 -32.4,-2 C-34.4,-2.1 -35.2,-.9 -35.2,0 C-35.2,.9 -34.4,2.1 -32.4,2 C-32.8,3.5 -31.8,4.7 -29.6,4.5 L-26.6,4.5 Z', M[2], null, () => {
      hfil(x, 'M-26,-5 L-36,-5 L-36,-1.2 C-33,-2 -30,-1.9 -26,-1.5 Z', M[1]); hfil(x, 'M-26,1.9 C-30,2.3 -33,2.3 -36,1.6 L-36,5 L-26,5 Z', M[3]);
      hfil(x, 'M-27.4,-4.2 L-29.4,-4.2 C-30.6,-4.3 -31.4,-3.9 -31.8,-3.2 L-27.4,-3.2 Z', M[0]); hlin(x, 'M-29.2,-4.5 L-29.2,4.5', M[4], .7);
    });
    /* guarda: barra corta y maciza; el extremo del filo acaba en gancho */
    hcel(x, 'M4.1,-11.9 L10.1,-12.3 L10.7,0 L10.3,10.9 L12.3,13.2 L10.1,15 L6.4,14.1 L4.1,10.8 L3.5,0 Z', M[2], null, () => {
      hfil(x, 'M3,-13 L12,-13 L12,-2 L3,.6 Z', M[1]); hfil(x, 'M3,7.4 L12,6.6 L13,16 L3,16 Z', M[3]);
      hfil(x, 'M8.4,-12.2 L9.7,-12.3 L10.3,0 L10,6 L9,6 L9.2,0 Z', M[0]);
      hlin(x, 'M4.4,-7.2 L10,-7.8 M4.4,6.8 L10.2,7.2', M[4], .7);
      shp(x, M[4], [6.9, -2.2, 8.4, 0, 6.9, 2.2, 5.4, 0]); shp(x, M[1], [6.9, -1.1, 7.7, 0, 6.9, 1.1, 6.1, 0]);
    });
  }, 0, { res: RW, ol: OL });
  S.sword = sword(0); S.swordG = sword(1);
  /* SAX gemelos (ataques ligeros): origen = centro del agarre; mango de x=-7 a x=+4 (semigrosor 1.8); guarda en x≈+5;
     hoja de un filo (lomo en -y, filo en +y), punta recortada en x=36, semiancho ≈4. Misma piedra y bronce que el mandoble. */
  const seax = (gold, dk) => heroPart([-11.5, -7.5, 38.5, 7.5], x => {
    const J = gold ? AURO : JADE, M = gold ? PAT : BZ;
    const blade = hpth('M5.6,-3.3 L22.6,-4.3 L24.4,-5.4 L26,-4.3 L36,1.5 C33,3.7 29,4.5 24,4.5 L10.4,4 L8.6,3.1 L5.6,3.1 Z');
    hcel(x, blade, J[3], null, () => {
      hfil(x, 'M5,-6 L37,-6 L37,-2.2 L5,-1.4 Z', J[2]);
      hfil(x, 'M5,-1.4 L14,-1.6 L12.6,1.6 L5,1.6 Z M21,-1.9 L27,-2.1 L25.4,1.6 L20,1.6 Z', J[4]);
      x.save(); x.beginPath(); x.rect(5, 1.5, 33, 6); x.clip(); x.fillStyle = J[0]; x.fillRect(5, 1, 33, 6); x.translate(-.7, -1); x.fillStyle = J[1]; x.fill(blade); x.restore();
      hfil(x, 'M23.6,-5.6 L26,-5.2 L37,1.2 L34,2 L24,-3.4 Z', J[1]);
      hfil(x, 'M8.6,-3.5 L21.6,-4.2 L23,-2.9 L21.6,-1.6 L8.6,-1.6 Z', J[5]);
      for (let i = 0; i < 4; i++) shp(x, J[2], [10.4 + i * 3.4, -3.3, 11.6 + i * 3.4, -2.6, 10.4 + i * 3.4, -1.9, 9.2 + i * 3.4, -2.6]);
      hfil(x, 'M16,1.6 L17.6,1.6 L16.2,3.4 Z M28.6,1.7 L30,1.7 L29,3.2 Z', J[2]);
    });
    grip(x, -7, 4.2, 1.8, 5);
    /* pomo y guarda de bronce */
    hcel(x, 'M-6.6,-2.2 L-8.5,-2.9 L-10.2,-1.5 L-10.2,1.5 L-8.5,2.9 L-6.6,2.2 Z', M[2], null, () => { hfil(x, 'M-6,-3 L-11,-3 L-11,-.6 L-6,-.9 Z', M[1]); hfil(x, 'M-6,1 L-11,.8 L-11,3 L-6,3 Z', M[3]); });
    hcel(x, 'M3.7,-4.6 L6.6,-4.8 L7,0 L6.6,4.8 L7.6,5.8 L6.3,6.3 L4.6,5.8 L3.7,4.4 Z', M[2], null, () => { hfil(x, 'M3,-6 L8,-6 L8,-.8 L3,.6 Z', M[1]); hfil(x, 'M3,3.4 L8,3 L8,7 L3,7 Z', M[3]); hfil(x, 'M5.6,-4.6 L6.4,-4.7 L6.8,0 L6.5,2 L5.8,2 L5.9,0 Z', M[0]); });
  }, dk, { res: RW, ol: OL });
  S.seax = seax(0, 0); S.seaxD = seax(0, 1); S.seaxG = seax(1, 0); S.seaxGD = seax(1, 1);
  // piel pintada (piezas recortadas de la lámina de Gemini): sustituye a la pieza vectorial del mismo nombre cuando su imagen ya cargó
  for (const k in SKIN) { const im = SKIN[k].im; if (im.complete && im.naturalWidth) { const c = mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); S[k] = { c, ox: SKIN[k].o[0], oy: SKIN[k].o[1], r: 4 }; } }
  if (S.head && S.head.r === 4 && S.headB && S.headB.r === 4 && S.head.c.width === S.headB.c.width) heroFaceParts(S, mk);
  return _HERO = S;
}
/* cara viva a partir de la cabeza pintada (sin tocar píxeles sueltos: solo recortes, máscaras suaves y tiras desplazadas, así sirve también abierta desde archivo):
   lids = los párpados cerrados de headB recortados con borde difuminado (se funden sobre la cabeza: parpadeo, ojos entornados o cerrados);
   jaw1 / jaw2 = la mandíbula de la propia pintura bajada un poco / del todo, girando desde la articulación junto a la oreja: el labio inferior y el mentón bajan,
   la mejilla se estira, y el hueco entre los labios se pinta oscuro con el filo de los dientes de arriba */
function heroFaceParts(S, mk) {
  const H = S.head.c, w = H.width, h = H.height, o = { ox: S.head.ox, oy: S.head.oy, r: 4 }, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const soft = (x, cx, cy, rx, ry, k) => { x.save(); x.globalCompositeOperation = 'destination-in'; x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, rx * k, 0, 0, rx); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4); x.restore(); };
  { const c = mk(w, h), x = c.getContext('2d'); x.drawImage(S.headB.c, 0, 0); soft(x, 148.5, 114, 15, 8.5, .55); S.lids = Object.assign({ c }, o); }
  const jaw = d => { const c = mk(w, h), x = c.getContext('2d'); x.drawImage(H, 0, 0);
    for (let sx = 126; sx < 167; sx++) { const dy = d * Math.pow(cl((sx - 126) / 27, 0, 1), 1.4); if (dy < .04) continue;
      const ly = sx >= 148.5 ? 141.8 - (sx - 148.5) * .19 : 141.8 + (148.5 - sx) * .2, mo = cl((sx - 148.5) / 5, 0, 1), g = dy * mo * mo * (3 - 2 * mo), y1 = 164, y2 = 184;
      /* el hueco de la boca solo se pinta donde ya había cara (source-atop): no asoma por delante de los labios */
      x.globalCompositeOperation = 'source-atop';
      if (g > .05) { const q = x.createLinearGradient(0, ly - .6, 0, ly + g + .6); q.addColorStop(0, '#6b2f2c'); q.addColorStop(.35, '#35120f'); q.addColorStop(1, '#4a1c1b'); x.fillStyle = q; x.fillRect(sx, ly - .6, 1, g + 1.4);
        if (g > 2 && sx >= 152 && sx < 157) { x.fillStyle = sx < 153 ? 'rgba(232,220,206,.55)' : '#ece0d2'; x.fillRect(sx, ly - .2, 1, Math.min(1.2, g * .24)); } }
      x.globalCompositeOperation = 'source-over'; x.clearRect(sx, ly + g + .7, 1, y2 - ly - g - .7);
      if (sx >= 157 && g > .3) x.clearRect(sx, ly + (sx >= 158 ? .2 : .9), 1, g + .6);          /* de perfil, la boca abierta es una muesca en la silueta */
      x.drawImage(H, sx, ly, 1, y1 - ly, sx, ly + g, 1, y1 + dy - ly - g); x.drawImage(H, sx, y1, 1, y2 - y1, sx, y1 + dy, 1, y2 - y1 - dy); }
    soft(x, 146, 159, 36, 31, .8); return Object.assign({ c }, o); };
  S.jaw1 = jaw(2.4); S.jaw2 = jaw(6.5);
}
