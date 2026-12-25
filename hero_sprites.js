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
     Se pinta al 85 % alrededor de su origen: cabeza más pequeña = proporción adulta y cuello visible */
  const HK = .85;
  const mkHead = blink => heroPart([-25, -25, 21, 28], x => {
    x.scale(HK, HK);
    /* melena trasera */
    hcel(x, 'M2,-15 C-10,-19.6 -21.6,-11 -20.2,2 C-21.8,12 -18.8,20 -13.8,26.6 L-11.8,20.2 L-8.8,24.6 L-6.8,18 L-4.6,21.6 L-1.4,9 Z', HA[3], [[1.7, -1.3, HA[2]]], () => {
      hfil(x, 'M-17.4,3 C-18,10 -16.6,17.4 -13.8,23.6 C-14.8,16 -15,9 -14.2,2 Z', HA[1]);
      hfil(x, 'M-10.2,8 C-10.6,13 -9.8,18.6 -8.8,23 C-8.5,18 -8.5,12 -8.7,8 Z', HA[1]);
      hfil(x, 'M-7,7 L0,7 L-4.6,22 L-6.8,18.4 Z', HA[4]);
    });
    /* rostro */
    const hair = hpth('M-13.4,2 C-17.2,-10 -6,-18.8 3,-17.2 C11.6,-16.3 15.4,-9.6 14.3,-3 L12.3,-6.4 L10.9,-3.7 L9.5,-6.9 L6.7,-2.9 L4.7,-7.6 L2.5,-.8 L1,-5.6 C1.6,2 .2,9.4 -4.4,15.6 L-6.2,9.4 L-9.6,15.2 Z');
    const face = 'M-6,-9 C1,-13.6 9.4,-11.6 11,-5.4 C11.5,-3.6 11.9,-2.3 11.3,-1 C11.9,1 13.2,3 14.6,4.6 C15,5.5 14,6.3 12.5,6.5 C12.6,7.1 13,7.7 13.2,8.3 C13,8.8 12.5,9 12.2,9.2 C12.8,9.7 13,10.4 12.5,10.9 C11.9,11.3 11.7,11.8 12.1,12.5 C12.4,13.7 11.3,14.6 9.7,14.6 C5.4,14.8 1.4,13 -1.7,10.3 C-4.7,7.7 -6.4,5 -6.6,3 Z';
    hcel(x, face, SK[1], null, () => {
      /* sombras de borde duro: la que arroja el cabello, bajo la mandíbula y cuenca del ojo */
      x.save(); x.translate(.8, 1.3); hfil(x, hair, SK[2]); x.restore();
      hfil(x, 'M-3,9.4 C1,12.8 6,13.9 12.8,11.6 L13,16 L-4,16 Z', SK[2]);
      hfil(x, 'M5.6,-.8 C7.4,-1.7 9.8,-1.6 11.4,-.5 L11.3,1 C9.8,0 7.6,.2 6,1.8 Z', SK[2]);
      /* luces: puente de la nariz, pómulo y labio */
      hfil(x, 'M11.9,.4 C12.5,2 13.5,3.3 14.4,4.5 C13.5,4.5 12.4,3.4 11.6,1.8 Z', SK[0]);
      hdot(x, 9, 5, 2.1, SK[0], .95, .45);
      hdot(x, 5.8, 6.8, 2.3, 'rgba(236,124,116,.26)', 1.05, .25);
      /* nariz */
      hlin(x, 'M11.5,4.3 C11.2,5.4 11.6,6.2 12.4,6.4', SK[3], .5); hdot(x, 13.2, 5.9, .55, '#8a4640', .3, .35);
      /* labios */
      hfil(x, 'M10.2,8.9 C11.2,8.1 12.3,7.5 12.8,7.5 L13.2,8.3 C12.8,8.8 12.4,9 12.2,9.2 Z', '#b3405a');
      hfil(x, 'M10.4,9.25 L12.2,9.2 C12.8,9.7 13,10.4 12.5,10.9 C11.6,10.95 10.8,10.4 10.4,9.25 Z', '#e27a8a');
      hlin(x, 'M9.7,9 L12.2,9.2', '#6a2032', .45); hdot(x, 12.1, 10.1, .34, '#ffd0d0', .22, .5);
      hlin(x, 'M10.5,12.1 C11.1,12.5 11.6,12.4 11.9,12.1', SK[3], .4);
      /* ojo: pequeño y almendrado, pestaña superior gruesa */
      if (!blink) {
        hcel(x, 'M6.6,2.3 C7.3,1.2 8.5,.7 9.7,.75 C10.4,.8 10.9,1 11.05,1.3 L10.5,2.5 C9.5,2.95 7.9,2.95 6.6,2.3 Z', '#ffffff', null, () => {
          hfil(x, 'M5,0 L11.6,0 L11.6,1.25 L5,1.6 Z', '#b9c0de');
          hdot(x, 9.3, 1.85, 1.02, '#0a5a70', 1.28); hdot(x, 9.3, 2.2, .82, '#30dccf'); hdot(x, 9.4, 1.8, .47, '#041824');
          hdot(x, 8.75, 1.35, .37, '#ffffff');
        });
        hfil(x, 'M4.9,1.4 L6.3,1.8 C7.2,.75 8.5,.1 9.8,.15 C10.7,.2 11.35,.6 11.55,1.1 L11.05,1.5 C10.6,1.1 10.1,.95 9.5,.95 C8.4,.95 7.4,1.45 6.7,2.4 L6,2.7 Z', '#1f0f1c');
        hlin(x, 'M7.3,2.85 C8.2,3.15 9.4,3.1 10.2,2.75', '#9a5a52', .4);
      } else {
        hfil(x, 'M4.9,1.7 L6.1,2 C7.5,2.9 9.7,2.8 11.5,1.6 L11.3,2.4 C9.7,3.6 7.3,3.7 5.8,2.8 Z', '#1f0f1c');
      }
      /* ceja firme */
      hfil(x, 'M4.9,-1.35 C7,-3.15 9.6,-3.05 11.5,-1.75 L11.45,-.35 C9.6,-1.4 7.4,-1.6 4.9,-1.35 Z', '#3d375f');
    });
    /* cabello delantero: casquete, flequillo y mechón lateral */
    hlin(x, hair, HA[4], 1);
    hcel(x, hair, HA[1], null, () => {
      /* sombras: nuca, bajo la diadema, separaciones del flequillo y de los mechones */
      hfil(x, 'M-13.4,2 C-17.2,-10 -6,-18.8 3,-17.2 C-6,-16 -12.4,-9 -10.6,1 C-10.2,6 -9.9,11 -9.6,15.2 Z', HA[2]);
      hfil(x, 'M-12,-3.6 Q0,-9.4 14,-4.6 L14.5,-2.9 Q0,-7.6 -11.6,-1.8 Z', HA[2]);
      hfil(x, 'M12.3,-6.4 L10.9,-3.7 L10.5,-6 Z M9.5,-6.9 L6.7,-2.9 L6.9,-6.4 Z M4.7,-7.6 L2.5,-.8 L2.4,-6.2 Z', HA[3]);
      hfil(x, 'M-7,-2.6 C-6.6,2 -6.4,6 -6.2,9.4 C-5.6,6 -5.6,2 -5.9,-2.8 Z', HA[3]);
      hfil(x, 'M-2.4,-3.4 C-2.2,3 -2.8,9 -4.4,15.6 C-3.2,9 -2.9,3 -3.4,-3.4 Z', HA[3]);
      /* brillos nítidos */
      hfil(x, 'M-9,-10.2 C-7.6,-12.8 -5,-14.6 -2.2,-15.2 C-4.2,-13.6 -6.2,-11.6 -7.4,-9.2 Z M-.8,-15.6 C2.6,-16.2 6,-15.2 8.6,-13.2 C6,-13.9 3,-14.2 -.2,-13.9 Z M9.6,-12.6 C11.2,-11.6 12.2,-10.2 12.6,-8.8 C11.4,-9.8 10.2,-10.6 9,-11.3 Z', HA[0]);
      hfil(x, 'M-11.6,-6.4 C-11,-9.6 -9.4,-12.2 -7,-14 C-8.6,-11.6 -9.8,-9 -10.2,-6 Z', HA[3]);
      hfil(x, 'M-.4,-2.4 C0,2.4 -.6,7 -2.2,11 C-1.6,7 -1.5,2 -1.7,-2.6 Z', HA[0]);
      hfil(x, 'M-4.5,-2.6 C-4.2,1.6 -4.4,5.6 -5,9.4 C-5.2,5.6 -5.3,1.6 -5.3,-2.6 Z', HA[0]);
    });
    /* ala de la diadema */
    for (const [a, l, w] of [[-2.2, 15.4, 4.6], [-2.5, 12.6, 4.4], [-2.8, 9.8, 4], [-3.08, 7, 3.4]]) {
      spike(x, -6.4, -8.8, a, l + 1.1, w + 1.5, GD); spike(x, -6.4, -8.8, a, l, w, '#fff6dc'); spike(x, -6.4 + Math.cos(a + 1.57) * w * .22, -8.8 + Math.sin(a + 1.57) * w * .22, a + .04, l * .84, w * .42, '#f1cf86');
    }
    /* diadema */
    const band = hpth('M-12.2,-5.6 Q0,-11.4 13.6,-6.8'); hlin(x, band, GD, 2.9); hlin(x, band, GOLD, 1.9); hlin(x, 'M-11.4,-6.5 Q0,-12 12.8,-7.5', GL, .6); hlin(x, 'M-11.6,-4.9 Q0,-10.6 13.2,-6.1', GM, .5);
    hdot(x, -6.4, -8.6, 2.6, GD); hdot(x, -6.4, -8.6, 2, GM); hdot(x, -6.1, -8.9, 1.3, GOLD);
    gem(x, 10.6, -7.9, 1.5, 2.2);
  }, 0, { res: RH, ol: OL / .72 });
  S.head = mkHead(0); S.headB = mkHead(1);

  /* ---------------- TORSO: pelvis (talle y cadera), pecho (cuello, clavícula y corpiño) y cuello de piel ----------------
     Luchadora ligera: corpiño corto sin mangas, talle al aire, cinturón bajo con fajín, calzón corto y faldones abiertos por el costado. */
  S.pelvis = part([-14, -20, 14, 8], x => {
    const bd = 'M-4.2,-18.5 L4.4,-18.5 C5.3,-15.6 5.2,-13 5,-11.2 C5.5,-8.4 6.8,-5.8 6.8,-2.4 C6.8,-.6 6.2,1.4 4.6,2.6 Q2,3.5 0,3.4 Q-2,3.5 -4.6,2.6 C-6.2,1.4 -6.7,-.6 -6.7,-2.4 C-6.6,-5.8 -5.3,-8.4 -4.9,-11.2 C-5,-13 -5.2,-15.6 -4.2,-18.5 Z';
    hcel(x, bd, SK[1], null, () => {
      /* sombra de forma en la espalda, rebote, línea del abdomen y luz del frente */
      hfil(x, 'M-8,-19 L-2.2,-19 C-2.9,-15.4 -2.8,-12 -2,-9.4 C-2.5,-7.6 -2.5,-5.6 -2,-3.6 L-8,-3.6 Z', SK[2]);
      hfil(x, 'M-4.7,-15.6 L-3.9,-15.6 C-4.2,-13 -4,-10.8 -3.7,-9 L-4.5,-8.6 C-5,-10.8 -5.2,-13 -4.7,-15.6 Z', SKB);
      hfil(x, 'M1.9,-15.8 C1.4,-13.2 1.5,-10.8 2.1,-8.4 L2.9,-8.4 C2.4,-10.8 2.4,-13.2 2.8,-15.8 Z', SK[2]);
      hfil(x, 'M4,-17 L4.9,-17 C4.9,-14 4.7,-12.2 4.7,-11 C4.9,-9.6 5.3,-8.6 5.8,-7.6 L4.9,-7.6 C4.3,-8.8 3.9,-10 3.9,-11.4 C3.9,-13 4.1,-15 4,-17 Z', SK[0]);
      hdot(x, 3.5, -9.3, .42, SK[3], .75);
      /* calzón corto */
      hcel(x, 'M-8,-4 L8,-4 L8,6 L-8,6 Z', SU[1], null, () => { hfil(x, 'M-8,-5 L-2.4,-5 C-2.8,-1 -2.4,2 -1.6,6 L-8,6 Z', SU[2]); hfil(x, 'M4.3,-5 L5.5,-5 C5.6,-2 5.2,0 4.4,2 L3.4,2.4 C4.2,0 4.5,-2 4.3,-5 Z', SU[0]); });
    });
    /* fajín turquesa apagado bajo el cinturón, con su nudo atrás */
    hcel(x, 'M-6.7,-4.6 L6.9,-4.6 L6.9,-1.9 Q0,-.5 -6.7,-2.2 Z', TEALD, null, () => { hfil(x, 'M-1.6,-5 L8,-5 L8,-2.9 Q3,-2 -1,-2.6 Z', TEAL); hfil(x, 'M3,-5 L5.6,-5 L5.2,-3.7 L2.7,-3.6 Z', TEALL); hfil(x, 'M-8,-2.6 Q0,-1 8,-2.4 L8,0 L-8,0 Z', TEALK); });
    /* cinturón bajo de cuero, hebilla de anilla */
    hcel(x, 'M-6.3,-7.7 L6.5,-7.7 Q7.2,-5.7 7.1,-3.5 L-6.9,-3.5 Q-7,-5.7 -6.3,-7.7 Z', LE[1], null, () => { hfil(x, 'M-8,-8 L-2,-8 L-1.8,-3 L-8,-3 Z', LE[2]); hfil(x, 'M-1.6,-8 L8,-8 L8,-6.9 L-1.6,-6.9 Z', LE[0]); hfil(x, 'M-8,-4.3 L8,-4.3 L8,-3 L-8,-3 Z', LE[3]); });
    hfil(x, 'M1.5,-8.1 L5.1,-8.1 L5.1,-3.1 L1.5,-3.1 Z', GD); hcel(x, 'M2,-7.6 L4.6,-7.6 L4.6,-3.6 L2,-3.6 Z', GM, null, () => hfil(x, 'M2,-8 L5,-8 L5,-6.2 L2,-5.6 Z', GOLD)); hfil(x, 'M2.8,-6.7 L3.8,-6.7 L3.8,-4.5 L2.8,-4.5 Z', LE[3]);
    hcel(x, 'M-6.9,-4.3 L-4.3,-4 L-3.7,-1.9 L-6.3,-1.3 Z', TEALD, null, () => { hfil(x, 'M-5.6,-5 L-3,-5 L-3,-3.2 L-5.2,-2.8 Z', TEAL); hfil(x, 'M-7,-2.2 L-3,-2.8 L-3,-1 L-7,-1 Z', TEALK); });
  }, 0, 1, q => q.fillRect(-14, -.4, 28, 9));
  S.chest = part([-18, -44, 18, -5], x => {
    /* cuello, hombros y clavícula (piel) */
    const torso = 'M-1.9,-40 L3.1,-40 C3.2,-36.4 3.5,-34 4.8,-32.6 L8.3,-30.4 C9.6,-27.8 10.4,-25 10.1,-22.6 C9.8,-20.2 8.6,-18.2 7.6,-16.4 Q.6,-14 -6.6,-15.4 C-8.2,-20 -9,-25 -8.2,-29.8 L-3.2,-32.6 C-2.1,-34 -1.9,-36.4 -1.9,-40 Z';
    hcel(x, torso, SK[1], null, () => {
      hfil(x, 'M-3,-41 L5,-41 L5,-37.4 C2.6,-35.8 0,-35.2 -3,-35.6 Z', SK[2]);
      hfil(x, 'M-3,-41 L-.5,-41 C-.6,-36.6 -.9,-34 -2,-32.2 C-3,-31 -4,-30 -4.6,-27 L-10,-27 L-10,-31 Z', SK[2]);
      hfil(x, 'M3.6,-32.4 L7.8,-30 C6.4,-29.9 5,-30.3 3.4,-31.2 Z', SK[0]);
      hfil(x, 'M-.2,-31.4 C2,-30.2 4.4,-29.8 7,-30 L7,-29.3 C4.4,-29 2,-29.5 -.4,-30.7 Z', SK[2]);
      /* corpiño */
      hcel(x, 'M-10,-28.4 L-1.6,-28.8 C.4,-27.6 2,-26.2 3.8,-25.8 C5.8,-26.4 7.6,-27.8 9.2,-29.8 L13,-29 L13,-12 L-10,-12 Z', SU[1], null, () => {
        hfil(x, 'M-10,-30 L-4.4,-30 C-5.4,-25.6 -5,-21 -3.6,-17.4 L-2.8,-13 L-10,-13 Z', SU[2]);
        hfil(x, 'M-8.4,-27 L-7.4,-27.3 C-7.9,-23.4 -7.3,-19.8 -6.2,-16.6 L-7.2,-16.2 C-8.3,-19.6 -8.9,-23.2 -8.4,-27 Z', SUB);
        hfil(x, 'M-.8,-20.4 C3,-18.2 7,-18.8 10.4,-21.8 L8.6,-17.4 L7.2,-15 L-1.2,-14.6 C-1.8,-16.8 -1.6,-18.8 -.8,-20.4 Z', SU[2]);
        hfil(x, 'M-4.4,-23.4 C-1.6,-22 1,-21.6 3.4,-22.4 C1,-20.8 -1.8,-20.8 -4.6,-22.2 Z', SU[3]);
        hfil(x, 'M5.2,-27.2 C7.4,-26.6 9,-25 9.3,-23 C8.2,-24.2 6.6,-25.2 4.8,-25.6 Z', SU[0]);
        hfil(x, 'M8.6,-22 C8.9,-21 8.7,-20.2 8.3,-19.4 L7.6,-19.8 C8.1,-20.6 8.4,-21.2 8.6,-22 Z', SU[0]);
        hfil(x, 'M5.4,-17.6 L6.5,-18 L5.9,-15.2 L5,-15 Z', SUB);
      });
    });
    knot(x, 'M-1.6,-28.8 C.4,-27.6 2,-26.2 3.8,-25.8 C5.8,-26.4 7.6,-27.8 9,-29.5', .9);
    knot(x, 'M-6.3,-16.1 Q.6,-14.9 7.3,-17.2', 1.3);
  });
  /* cuello de piel corto sobre la nuca y los hombros (deja ver el cuello y la clavícula por delante), con broche */
  S.mantle = part([-19, -41, 19, -15], x => {
    const low = [[-10.4, 2.3, 5], [-7.6, 2.1, 6.4], [-4.6, 1.9, 7.2], [-1.6, 1.68, 7], [1.2, 1.45, 5.8], [3.4, 1.2, 4.2]];
    low.forEach((q, i) => tuft(x, q[0], -30.6 + Math.abs(q[0] + 4) * .1, q[1], q[2], 5.2, i % 2 ? FU[3] : FU[2], i % 2 ? FU[2] : FU[1], -1.2));
    hcel(x, 'M-12,-32 C-12,-35.4 4.6,-35.6 4.6,-32.2 C4.6,-29.2 -12,-29 -12,-32 Z', FU[1], null, () => hfil(x, 'M-13,-31.4 C-8,-29.8 0,-29.8 5,-31.4 L5,-27 L-13,-27 Z', FU[2]));
    const mid = [[-9.6, 2.35, 4.6], [-6.6, 2.1, 5.4], [-3.4, 1.85, 6], [-.4, 1.6, 5.6], [2.4, 1.3, 4.4]];
    mid.forEach((q, i) => tuft(x, q[0], -32.4 + Math.abs(q[0] + 4) * .1, q[1], q[2], 4.8, FU[2], i % 2 ? FU[1] : FU[0], -1));
    const top = [[-9.4, -2.3, 3.2], [-6.6, -2.05, 4], [-3.8, -1.8, 3.6], [-1, -1.6, 4.2], [1.8, -1.35, 3.4], [3.8, -1.1, 2.8]];
    top.forEach(q => tuft(x, q[0], -33.6, q[1], q[2], 3.8, FU[1], FU[0], .9));
    stud(x, 3.3, -30.9, 1.1);
  });
  /* mechón suelto de la nuca (resorte) */
  S.lock = part([-6, -2, 6, 18], x => {
    x.scale(HK, HK);
    spike(x, -2.4, 0, 1.75, 15, 4.8, HA[3]); spike(x, 2, 0, 1.42, 13, 4.8, HA[2]); spike(x, 0, 0, 1.6, 16.4, 5, HA[1]); spike(x, .7, .4, 1.57, 12.4, 1.9, HA[0]);
    hfil(x, 'M-1.5,.6 C-2.2,6 -1.6,11 -.7,15.4 C-1,10 -1.2,5 -1.5,.6 Z', HA[3]);
  }, 0, .72);

  /* ---------------- BRAZOS ---------------- */
  /* brazo desnudo: origen en el hombro, +y hacia el codo (16 u); deltoides, bíceps y codo en una sola forma que se afina. El cercano lleva un brazalete */
  const arm = dk => part([-6, -5, 6, 20.5], x => {
    hcel(x, 'M-3.1,0 C-3.2,-4.2 3.2,-4.2 3.1,0 C3.5,3.4 3.2,6.6 2.8,9.4 C2.5,11.6 2.3,13.8 2.3,16 A2.3,2.3 0 0 1 -2.3,16 C-2.3,13.8 -2.6,11.6 -2.9,9.4 C-3.3,6.6 -3.5,3.4 -3.1,0 Z', SK[1], null, () => {
      hfil(x, 'M-5,-5 L-1.3,-5 C-2,-2 -1.6,1.6 -.6,4.4 C-1.8,6.6 -1.7,9.6 -1.2,12.4 C-1,14 -1,16 -1,20 L-5,20 Z', SK[2]);
      hfil(x, 'M-3.4,2 L-2.6,2 C-2.8,5.6 -2.5,9 -2.1,12.4 L-2.8,12.4 C-3.2,9 -3.5,5.6 -3.4,2 Z', SKB);
      hfil(x, 'M.4,-3 C1.9,-2.7 2.8,-1.2 2.8,1 C2.2,-.4 1.4,-1.5 .2,-2.2 Z', SK[0]);
      hfil(x, 'M1.5,4.4 L2.6,4 C2.8,6.2 2.5,8.6 2.1,10.8 L1.4,10.6 C1.7,8.4 1.8,6.4 1.5,4.4 Z', SK[0]);
    });
    if (!dk) { const b = 'M-3,9.6 Q0,10.8 2.9,9.5 L2.8,11.3 Q0,12.6 -2.9,11.4 Z'; hfil(x, b, GM); hlin(x, b, GD, .5); hfil(x, 'M-1,10.5 Q1,10.7 2.9,9.9 L2.9,10.6 Q1,11.4 -1,11.2 Z', GOLD); }
  }, dk);
  /* antebrazo: origen en el codo, +y hacia la muñeca (14.5 u); piel junto al codo y vendas de lino hasta la mano. El cercano lleva un brazal ligero de cuero */
  const fore = dk => part([-6, -4.5, 6, 18.5], x => {
    hcel(x, 'M-2.3,0 A2.3,2.3 0 0 1 2.3,0 C2.7,2.4 2.6,5 2.2,8 C1.9,10.4 1.7,12.4 1.6,14.5 A1.6,1.6 0 0 1 -1.6,14.5 C-1.6,12.4 -1.9,10.4 -2.2,8 C-2.6,5 -2.7,2.4 -2.3,0 Z', SK[1], null, () => {
      hfil(x, 'M-4,-4 L-1,-4 C-1.2,0 -1.4,3 -1,6 L-4,6 Z', SK[2]);
      hfil(x, 'M1.1,-.4 L2,-.8 C2.3,1 2.3,3 2,5 L1.3,5 C1.6,3 1.6,1 1.1,-.4 Z', SK[0]);
      hcel(x, 'M-4,5.2 L4,4.4 L4,18 L-4,18 Z', WR[1], null, () => {
        hfil(x, 'M-4,4 L-.9,4 L-.6,18 L-4,18 Z', WR[2]);
        hfil(x, 'M.9,5.6 L1.7,5.4 L1.3,13.6 L.6,13.6 Z', WR[0]);
        hfil(x, 'M-3,8 L3,6.8 L3,7.5 L-3,8.7 Z M-3,10.8 L3,9.6 L3,10.3 L-3,11.5 Z M-3,13.6 L3,12.4 L3,13.1 L-3,14.3 Z', WR[3]);
      });
    });
    if (!dk) {
      hcel(x, 'M-2.85,5.4 Q0,4.2 2.8,4.9 C2.7,7.4 2.4,9.8 2.1,12 Q0,12.9 -2.1,12.4 C-2.4,10 -2.7,7.8 -2.85,5.4 Z', LE[1], null, () => {
        hfil(x, 'M-4,4 L-.9,4 L-.7,14 L-4,14 Z', LE[2]); hfil(x, 'M-2.6,6.4 L-2,6.4 L-1.7,11.6 L-2.3,11.6 Z', LEB);
        hfil(x, 'M.5,5 L1.9,4.8 L1.6,12.2 L.5,12.4 Z', ST[2]); hfil(x, 'M1.1,5 L1.9,4.8 L1.7,9 L1,9.2 Z', ST[0]);
        hfil(x, 'M-4,11.4 Q0,12.3 4,11.2 L4,14 L-4,14 Z', LE[3]);
      });
    }
  }, dk, 1, q => q.fillRect(-6, -4.5, 12, 5.7));
  /* codo: sin pieza de armadura; sólo la sombra del olécranon, sin línea (+y apunta hacia fuera del pliegue) */
  const couter = dk => heroPart([-5, -5, 5, 7], x => {
    hfil(x, 'M-1.5,.5 Q0,2.5 1.5,.5 Q0,1.5 -1.5,.5 Z', SK[2]);
  }, dk, { res: RB, ol: 0, rim: 0 });
  /* mano: origen en el centro del agarre, x a lo largo de la empuñadura, muñeca hacia -y. Puño cerrado: dorso vendado, nudillos, cuatro dedos y pulgar al aire */
  const hand = dk => part([-6, -7, 6.5, 6], x => {
    x.scale(.82, .82);
    hcel(x, 'M-2.2,-6.9 L2.2,-6.6 L2.4,-3 L-2.4,-3 Z', WR[1], null, () => hfil(x, 'M-3,-7.4 L-.8,-7.4 L-.6,-3 L-3,-3 Z', WR[2]));
    /* dedos plegados sobre la empuñadura: dos falanges, la inferior en sombra */
    const fl = [3.7, 4.3, 4.4, 3.9];
    for (let i = 0; i < 4; i++) {
      const fx = -4.4 + i * 2.15, b = fl[i], d = `M${fx},-.6 L${fx + 2.15},-.6 L${fx + 2.15},${b - 1} Q${fx + 2.15},${b} ${fx + 1.08},${b} Q${fx},${b} ${fx},${b - 1} Z`;
      hcel(x, d, SK[1], null, () => { hfil(x, `M${fx - .2},2.2 L${fx + 2.4},2.2 L${fx + 2.4},5 L${fx - .2},5 Z`, SK[2]); hfil(x, `M${fx + 1},.5 L${fx + 1.8},.5 L${fx + 1.8},1.8 L${fx + 1},1.8 Z`, SK[0]); });
      hlin(x, d, SKL, .5);
    }
    /* dorso vendado */
    hcel(x, 'M-2.7,-5.3 L2.7,-5.3 C4.2,-4.2 4.8,-2.2 4.6,-.2 Q0,.7 -4.6,-.2 C-4.8,-2.2 -4.2,-4.2 -2.7,-5.3 Z', WR[1], null, () => {
      hfil(x, 'M-5,-6 L-2,-6 C-2.6,-4 -2.6,-2 -2.2,1 L-5,1 Z', WR[2]); hfil(x, 'M1.6,-4.8 C2.9,-4 3.6,-2.6 3.6,-1.2 L2.8,-1.2 C2.8,-2.4 2.3,-3.4 1.4,-4.2 Z', WR[0]);
      hfil(x, 'M-5,-3.6 L5,-4.2 L5,-3.5 L-5,-2.9 Z M-5,-1.6 L5,-2.2 L5,-1.5 L-5,-.9 Z', WR[3]);
    });
    /* nudillos */
    for (let i = 0; i < 4; i++) {
      const cx = -3.3 + i * 2.15, d = `M${cx - .95},-.8 Q${cx},-1.8 ${cx + .95},-.8 L${cx + .95},.5 Q${cx},1.2 ${cx - .95},.5 Z`;
      hfil(x, d, SK[1]); hdot(x, cx + .2, -.55, .42, SK[0]);
    }
    /* pulgar cruzado por delante */
    const th = 'M3.3,-2.2 C5,-2.2 5.9,-.7 5.7,1 C5.6,2.6 4.6,3.6 3.4,3.3 C2.8,3.1 2.7,2.2 3.1,1.4 C3.5,.4 3.1,-1 3.3,-2.2 Z';
    hcel(x, th, SK[2], [[.8, -.5, SK[1]]]); hlin(x, th, SKL, .5); hfil(x, 'M4.2,-1.4 C4.9,-1 5.2,-.2 5.1,.6 L4.5,.5 C4.6,-.2 4.5,-.8 4.2,-1.4 Z', SK[0]);
  }, dk);
  /* mano abierta (conjuro): origen en el centro de la palma, muñeca hacia -y, dedos en abanico hacia +y, pulgar hacia +x */
  const palm = dk => part([-7.5, -6.5, 8.5, 9.5], x => {
    x.scale(.9, .9);
    const fin = (bx, by, a, l, w) => {
      x.save(); x.translate(bx, by); x.rotate(a);
      const d = `M${-w / 2},-.6 L${w / 2},-.6 L${w / 2},${l - w / 2} Q${w / 2},${l} 0,${l} Q${-w / 2},${l} ${-w / 2},${l - w / 2} Z`;
      hcel(x, d, SK[2], [[.6, 0, SK[1]]]); hlin(x, d, SKL, .45);
      x.restore();
    };
    fin(3.2, -1.6, -1.05, 5.4, 2.1);                                                    /* pulgar */
    fin(-3.2, .2, .34, 5.2, 1.85); fin(-1.1, .8, .12, 6.5, 1.9); fin(1.05, .8, -.1, 6.9, 1.9); fin(3, .3, -.32, 5.9, 1.85);
    const pm = 'M-3.1,-5.2 Q0,-6.2 3.1,-5.2 C4.6,-3.6 5,-1 4.5,1 Q0,2.6 -4.5,1 C-5,-1 -4.6,-3.6 -3.1,-5.2 Z';
    hcel(x, pm, WR[1], null, () => { hfil(x, 'M-6,-7 L-2,-7 C-2.6,-4 -2.6,-1 -2,3 L-6,3 Z', WR[2]); hfil(x, 'M-5,-3 L5,-3.8 L5,-3.1 L-5,-2.3 Z M-5,-.4 L5,-1.2 L5,-.5 L-5,.3 Z', WR[3]); });
    hlin(x, pm, WR[3], .45);
  }, dk);
  /* hombro: origen en la articulación, +y hacia el brazo. Cercano: una sola hombrera pequeña de cuero con casquete de acero gastado y ribete de piel.
     Lejano: hombro desnudo, sin línea hacia el brazo */
  const pauld = dk => dk ? part([-9.5, -9, 9.5, 12.5], x => {
    hcel(x, 'M-4.1,2.6 C-4.6,-2.2 -2.6,-4.6 0,-4.6 C2.6,-4.6 4.6,-2.2 4.1,2.6 Z', SK[1], null, () => { hfil(x, 'M-5,-5 L-1.6,-5 C-2.4,-2 -2.2,1 -1.6,4 L-5,4 Z', SK[2]); hfil(x, 'M.6,-3.8 C2.2,-3.3 3.2,-1.8 3.2,.2 C2.6,-1.2 1.6,-2.4 .4,-3 Z', SK[0]); });
  }, dk, .8, q => q.fillRect(-9.5, .2, 19, 12)) : part([-9.5, -9, 9.5, 12.5], x => {
    /* forro de piel que asoma por arriba */
    [[-3.8, -2.25, 3.2], [-1.5, -1.9, 3.8], [.9, -1.55, 3.8], [3.2, -1.2, 3.2]].forEach((q, i) => tuft(x, q[0], -3.2, q[1], q[2], 3.6, i % 2 ? FU[2] : FU[1], i % 2 ? FU[1] : FU[0], .8));
    /* espaldar de cuero en punta, con arista central (dos planos) y lámina inferior solapada */
    hcel(x, 'M-4.7,-3.2 C-3.4,-5 3.2,-5.2 4.7,-3.4 C5.3,-.4 4.2,3.6 .5,7.4 C-3.6,3.8 -5.2,-.2 -4.7,-3.2 Z', LE[1], null, () => {
      hfil(x, 'M-6,-6 L-.6,-6 C-1,-2 -.6,3 .5,8 L-6,8 Z', LE[2]);
      hfil(x, 'M-4.4,-1.4 L-3.7,-1.7 C-3.8,.2 -3.2,2.2 -2.2,3.9 L-2.9,4.2 C-4,2.2 -4.5,.2 -4.4,-1.4 Z', LEB);
      hfil(x, 'M.2,-4.6 C2,-4.7 3.6,-4.2 4.2,-3.2 C4.5,-1.4 4.2,.4 3.4,2 C3.6,0 3.4,-2 2.6,-3.4 C2,-4 1.2,-4.4 .2,-4.6 Z', LE[0]);
      hfil(x, 'M-6,.9 Q0,2.9 6,.7 L6,1.9 Q0,4.1 -6,2.1 Z', LE[3]);
      hfil(x, 'M.8,3.4 L2.6,2.9 C2.2,4 1.6,5 .9,5.8 Z', LE[0]);
    });
    /* fleje de acero gastado */
    x.lineCap = 'butt'; hlin(x, 'M-4.7,-2.3 Q0,-.7 4.9,-2.5', ST[4], 1.5); hlin(x, 'M-4.6,-2.3 Q0,-.7 4.8,-2.5', ST[2], .9); hlin(x, 'M1,-1.55 Q3,-1.75 4.8,-2.5', ST[0], .5); x.lineCap = 'round';
  }, dk, .8);

  /* ---------------- PIERNAS ---------------- */
  /* muslo: origen en la cadera, +y hacia la rodilla (29 u). Calzón corto, muslo al aire y arranque de las vendas altas con su liga */
  const thigh = dk => part([-7.5, -6, 8, 33], x => {
    hcel(x, 'M-4.6,0 A4.6,4.6 0 0 1 4.6,0 C5.2,5 5,11 4.3,17 C3.8,21.5 3.2,25.5 3.1,29 A3.1,3.1 0 0 1 -3.1,29 C-3.1,25 -3.6,20 -4.1,14 C-4.6,9 -4.9,4.6 -4.6,0 Z', SK[1], null, () => {
      hfil(x, 'M-6,-6 L-1.6,-6 C-2.2,0 -.9,6 -1.6,10.4 C-2.2,14 -1.6,18 -1,22 L-6,22 Z', SK[2]);
      hfil(x, 'M-4.4,8 L-3.5,8 C-3.6,11.6 -3.2,15 -2.8,18.4 L-3.6,18.4 C-4.1,15 -4.5,11.6 -4.4,8 Z', SKB);
      hfil(x, 'M2.7,8 C3.7,9.4 3.9,11.6 3.6,14 C3.4,15.6 3.1,16.8 2.8,17.8 C2.9,14.6 3,11.4 2.7,8 Z', SK[0]);
      /* calzón y la sombra que arroja sobre el muslo */
      hfil(x, 'M-6,-6 L6,-6 L6,5.8 Q.6,9.6 -6,7.8 Z', SK[2]);
      hcel(x, 'M-6,-6 L6,-6 L6,4.6 Q.6,8.4 -6,6.6 Z', SU[1], null, () => { hfil(x, 'M-6,-6 L-2.2,-6 C-2.8,0 -2.4,4 -1.6,9 L-6,9 Z', SU[2]); hfil(x, 'M3.1,-1 L4.3,-1.4 C4.6,1 4.5,3 4.2,4.8 L3.1,5.6 C3.4,3.4 3.4,1 3.1,-1 Z', SU[0]); hfil(x, 'M-6,5.6 Q.6,7.4 6,3.6 L6,6 Q.6,9.4 -6,7.6 Z', SU[3]); });
      /* vendas altas */
      hcel(x, 'M-6,19.6 L6,18.6 L6,34 L-6,34 Z', WR[1], null, () => {
        hfil(x, 'M-6,18 L-1.3,18 C-1.5,23 -1.3,28 -1.1,34 L-6,34 Z', WR[2]);
        hfil(x, 'M-3.7,21.4 L-2.9,21.4 L-2.5,28.6 L-3.2,28.6 Z', WRB);
        hfil(x, 'M1.8,20 L2.8,19.8 L2.4,27.4 L1.5,27.4 Z', WR[0]);
        hfil(x, 'M-5,23.4 L5,21.8 L5,22.6 L-5,24.2 Z M-5,27 L5,25.4 L5,26.2 L-5,27.8 Z', WR[3]);
      });
      hfil(x, 'M-6,18.9 L6,17.9 L6,19.9 L-6,20.9 Z', LE[2]); hfil(x, 'M-1.3,18.5 L6,17.9 L6,18.7 L-1.3,19.3 Z', LE[0]);
    });
  }, dk);
  /* canilla: origen en la rodilla, +y hacia el tobillo (26 u): gemelo y espinilla vendados con ligas cruzadas, y bota blanda con vuelta */
  const shin = dk => part([-7, -7, 8, 30], x => {
    hcel(x, 'M-3.1,0 A3.1,3.1 0 0 1 3.1,0 C3.4,3 3.3,8 2.9,13 C2.6,17 2.3,21.5 2.3,26 A2.3,2.3 0 0 1 -2.3,26 C-2.3,22 -2.6,18 -3.2,13.6 C-3.9,9 -3.9,3.6 -3.1,0 Z', WR[1], null, () => {
      hfil(x, 'M-6,-6 L-1.1,-6 C-1.3,0 -1.8,5 -1.4,10 C-1.2,13 -.8,16 -.6,19 L-6,19 Z', WR[2]);
      hfil(x, 'M-3.5,3.4 L-2.7,3.4 C-2.9,7 -2.7,10 -2.3,13 L-3.1,13 C-3.6,10 -3.8,7 -3.5,3.4 Z', WRB);
      hfil(x, 'M1.6,-2.4 L2.6,-2.4 C2.8,3 2.7,8 2.3,13 L1.4,13 C1.8,8 1.9,3 1.6,-2.4 Z', WR[0]);
      hfil(x, 'M-5,2 L5,.4 L5,1.2 L-5,2.8 Z', WR[3]);
      x.lineCap = 'butt'; hlin(x, 'M-5,4.4 L5,9.4 M5,4.4 L-5,9.4 M-5,10.6 L5,15.6 M5,10.6 L-5,15.6', LE[2], 1); x.lineCap = 'round';
      /* bota blanda */
      hcel(x, 'M-6,17.6 L6,16.8 L6,30 L-6,30 Z', LE[1], null, () => {
        hfil(x, 'M-6,16 L-.8,16 L-.5,30 L-6,30 Z', LE[2]); hfil(x, 'M-2.4,19.6 L-1.8,19.6 L-1.6,25 L-2.2,25 Z', LEB);
        hfil(x, 'M1,19 L1.9,18.8 L1.8,25 L1,25 Z', LE[0]);
        hfil(x, 'M-3,22 Q0,23.2 3,21.8 L3,22.6 Q0,24 -3,22.8 Z', LE[3]);
      });
    });
    /* vuelta de la bota */
    hcel(x, 'M-3.6,15.8 L3.5,15 L3.6,17.8 Q.2,19.5 -3.5,18.8 Z', LE[0], null, () => { hfil(x, 'M-5,15 L-1,15 L-.8,20 L-5,20 Z', LE[1]); hfil(x, 'M-5,18 Q.2,19 5,17 L5,20 L-5,20 Z', LE[2]); });
  }, dk, 1, q => { q.fillRect(-7, -7, 15, 8.3); q.fillRect(-7, 25.3, 15, 6); });
  /* pie: origen en el tobillo, suela en y=+5, punta hacia +x. Botín blando de suela fina */
  const foot = dk => part([-7, -6, 14, 7], x => {
    hcel(x, 'M-2.4,0 A2.4,2.4 0 0 1 2.4,0 C2.8,1 3.6,1.7 5,2 C7,2.3 9,2.5 10.1,3.2 C10.8,3.7 10.9,5 9.8,5 L-3,5 Q-4.1,5 -4.1,3.9 C-4.1,2.4 -3.4,1 -2.4,0 Z', LE[1], null, () => {
      hfil(x, 'M-5,-3 L-1,-3 C-1.4,-.4 -1.2,1.6 -.2,2.8 C3.6,3 7.4,3.3 11,3.7 L11,6 L-5,6 Z', LE[2]);
      hfil(x, 'M-3.7,1.4 L-3.1,1.2 C-3.3,2.2 -3.3,3 -3.2,3.8 L-3.8,3.8 C-3.9,3 -3.9,2.2 -3.7,1.4 Z', LEB);
      hfil(x, 'M3.6,1.5 C5.4,1.8 7.2,2.3 8.8,3 L8,3.2 C6.6,2.7 5,2.3 3.4,2.1 Z', LE[0]);
      hfil(x, 'M.6,-.4 L1.8,-.9 C2.4,.8 2.6,2.6 2.4,4.4 L1.2,4.4 C1.4,2.8 1.2,1.2 .6,-.4 Z', LE[3]);
      hfil(x, 'M-5,4.2 L11,4.2 L11,6 L-5,6 Z', LE[3]);
    });
  }, dk);
  for (const [n, fn] of [['arm', arm], ['fore', fore], ['couter', couter], ['hand', hand], ['palm', palm], ['pauld', pauld], ['thigh', thigh], ['shin', shin], ['foot', foot]]) { S[n] = fn(0); S[n + 'D'] = fn(1); }
  /* faldón de tela (delante y detrás de la cadera, abierto por el costado): lengua estrecha con pliegues y cenefa */
  S.tasset = part([-7, -3, 7, 17], x => {
    hcel(x, 'M-2.6,-1.4 L2.6,-1.4 C3.2,3 3.6,7 3.7,10.8 L.5,15.6 L-3.5,10.6 C-3.4,7 -3,3 -2.6,-1.4 Z', SU[1], null, () => {
      hfil(x, 'M-5,-2 L-.9,-2 C-1.5,3 -1.3,7 -.6,11 L.2,16 L-5,16 Z', SU[2]);
      hfil(x, 'M-3,3 L-2.3,3 C-2.6,6 -2.6,8 -2.5,10 L-3.2,10 C-3.3,8 -3.3,6 -3,3 Z', SUB);
      hfil(x, 'M1.2,-2 L2.2,-2 C2.7,2 3,6 3.1,10 L2.2,10.4 C2.1,6 1.8,2 1.2,-2 Z', SU[0]);
      hfil(x, 'M.2,-2 C-.2,2 0,6 .6,9.6 L1.1,9.4 C.6,6 .5,2 .9,-2 Z', SU[3]);
    });
    knot(x, 'M-2.9,9.8 L.5,13.9 L3.1,10', 1.1);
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
  return _HERO = S;
}
