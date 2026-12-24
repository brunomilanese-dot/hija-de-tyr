'use strict';
/* ===== Heroína: piezas pintadas (sprites) =====
   Estilo cel: formas limpias en 2-3 tonos, luz desde arriba a la derecha, contorno oscuro de grosor uniforme.
   Cada pieza se rasteriza una sola vez a una densidad acorde a la pantalla real (ver heroTier). */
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
/* heroPart(caja, dibujo, oscuro, {res, ol}): res = px por unidad; ol = grosor del contorno en unidades */
function heroPart(box, draw, dark, o) {
  const res = (o && o.res) || HR, ol = (o && o.ol) || .72;
  const [x0, y0, x1, y1] = box, pad = 2, w = Math.ceil((x1 - x0 + pad * 2) * res), h = Math.ceil((y1 - y0 + pad * 2) * res), c = mk(w, h), x = c.getContext('2d');
  x.scale(res, res); x.translate(-x0 + pad, -y0 + pad); x.lineCap = 'round'; x.lineJoin = 'round'; draw(x);
  /* luz de contorno (arriba-derecha) y sombra de contacto (abajo-izquierda): franjas nítidas calculadas desde la silueta */
  const rim = (o && o.rim !== undefined) ? o.rim : .34;
  if (rim) {
    const edge = (dx, dy, col, a) => { const m = mk(w, h), q = m.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(c, dx, dy); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, w, h); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.drawImage(m, 0, 0); x.restore(); };
    const d = Math.max(1, Math.round(rim * res)); edge(d, -d, '#0c0a2a', .3); edge(-d, d, '#ffffff', .6);
  }
  if (dark) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,10,40,.42)'; x.fillRect(0, 0, w, h); }
  /* contorno: silueta dilatada con desplazamientos enteros (sin remuestreo, sin desenfoque) */
  const out = mk(w, h), y = out.getContext('2d'), k = res * ol, n = clamp(Math.ceil(k * 5), 16, 72);
  y.imageSmoothingEnabled = false;
  for (let i = 0; i < n; i++) y.drawImage(c, Math.round(Math.cos(i * TAU / n) * k), Math.round(Math.sin(i * TAU / n) * k));
  for (let i = 0; i < 8; i++) y.drawImage(c, Math.round(Math.cos(i * TAU / 8) * k * .5), Math.round(Math.sin(i * TAU / 8) * k * .5));
  y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1b1024'; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0);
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
  const Q = (typeof window !== 'undefined' && window.HERO_Q) || {}, RB = Q.body || [3, 4, 5][tier - 1], RH = Q.head || [3, 3, 5][tier - 1], RW = Q.sword || [3, 4, 5][tier - 1], OL = .74;
  const GOLD = '#f6c954', GL = '#fff0b0', GM = '#d9992c', GD = '#96601a', TEAL = '#34e0cc', TEALD = '#128f96', TEALL = '#b6fff2';
  const ST = ['#f6faff', '#c6d9f0', '#8dabd4', '#5573a6', '#2f426f'];           /* acero: brillo, luz, medio, sombra, línea */
  const SU = ['#3a66b0', '#27468a', '#172a5c', '#0e1838'];                      /* traje azul: luz, medio, sombra, línea */
  const SK = ['#fff2e6', '#f9d8be', '#e4ae94', '#c2846e'];                      /* piel */
  const HA = ['#ffffff', '#eeebfa', '#c9c3e4', '#9c95c6', '#6c6596'];           /* pelo plateado */
  const LE = ['#a8764a', '#7c5030', '#4c2e1a', '#2a180c'];                      /* cuero */
  const S = {}; Object.defineProperty(S, 'tier', { value: tier });
  const part = (box, fn, dk, sc) => heroPart(box, fn, dk, { res: RB, ol: OL / (sc || 1) });
  const gem = (x, cx, cy, w, h) => { shp(x, GD, [cx, cy - h - .5, cx + w + .5, cy, cx, cy + h + .5, cx - w - .5, cy]); shp(x, TEALD, [cx, cy - h, cx + w, cy, cx, cy + h, cx - w, cy]); shp(x, TEAL, [cx, cy - h, cx + w, cy, cx, cy + h * .25, cx - w * .55, cy - h * .2]); shp(x, TEALL, [cx, cy - h, cx + w * .55, cy - h * .45, cx, cy - h * .1]); };
  const stud = (x, cx, cy, r) => { hdot(x, cx, cy, r + .5, GD); hdot(x, cx, cy, r, GOLD); hdot(x, cx + r * .25, cy - r * .3, r * .5, GL); };
  /* ribete dorado sobre un trazo: borde oscuro, oro y filo claro */
  const trim = (x, d, w) => { const p = hpth(d); hlin(x, p, GD, w + .8); hlin(x, p, GOLD, w); };

  /* ---------------- CABEZA (perfil, mira a +x) ---------------- */
  const mkHead = blink => heroPart([-25, -25, 21, 28], x => {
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
      hfil(x, 'M-8.6,-11.2 L-5.4,-14 L-3.6,-12.2 L0,-15.4 L2.2,-13 L5.4,-15.2 L7.2,-13 L10.4,-13.8 L11.8,-11 L9,-12 L6.6,-10.6 L4.6,-12.6 L1.8,-10.4 L-.4,-12.8 L-3.8,-9.8 L-5.6,-11.6 Z', HA[0]);
      hfil(x, 'M-.4,-2.4 C0,2.4 -.6,7 -2.2,11 C-1.6,7 -1.5,2 -1.7,-2.6 Z', HA[0]);
      hfil(x, 'M-4.5,-2.6 C-4.2,1.6 -4.4,5.6 -5,9.4 C-5.2,5.6 -5.3,1.6 -5.3,-2.6 Z', HA[0]);
    });
    /* ala de la diadema */
    for (const [a, l, w] of [[-2.2, 15.4, 4.6], [-2.5, 12.6, 4.4], [-2.8, 9.8, 4], [-3.08, 7, 3.4]]) {
      spike(x, -6.4, -8.8, a, l + 1.1, w + 1.5, GD); spike(x, -6.4, -8.8, a, l, w, '#fff6dc'); spike(x, -6.4 + Math.cos(a + 1.57) * w * .22, -8.8 + Math.sin(a + 1.57) * w * .22, a + .04, l * .84, w * .42, '#f1cf86');
    }
    /* diadema */
    const band = hpth('M-12.2,-5.6 Q0,-11.4 13.6,-6.8'); hlin(x, band, GD, 2.9); hlin(x, band, GOLD, 1.9); hlin(x, 'M-11.4,-6.5 Q0,-12 12.8,-7.5', GL, .6); hlin(x, 'M-11.6,-4.9 Q0,-10.6 13.2,-6.1', GM, .5);
    hdot(x, -6.4, -8.6, 2.9, GD); hdot(x, -6.4, -8.6, 2.2, GOLD); hdot(x, -6.4, -8.6, 1.25, TEALD); hdot(x, -6.2, -8.8, .9, TEAL); hdot(x, -6.7, -9.1, .38, '#fff');
    gem(x, 10.6, -7.9, 1.5, 2.2);
  }, 0, { res: RH, ol: OL / .72 });
  S.head = mkHead(0); S.headB = mkHead(1);

  /* ---------------- TORSO: pelvis, pecho y manto ---------------- */
  S.pelvis = part([-14, -20, 14, 8], x => {
    hcel(x, 'M-7.7,-10.4 C-8.6,-13 -8.8,-15 -8.8,-17 L8.6,-17 C8.6,-15 8.2,-12.6 7.3,-10.4 L6.9,1.4 Q6.8,4.4 3.8,4.6 L-3.8,4.6 Q-6.8,4.4 -6.9,1.4 Z', SU[2], [[2.4, 0, SU[1]]], () => hfil(x, 'M4.6,-18 L10,-18 L7.2,5 L5,5 Z', SU[0]));
    /* faldar: dos láminas de acero con ribete */
    for (let i = 0; i < 2; i++) {
      const y0 = -12 + i * 4.3, d = `M-6,${y0} L7.6,${y0} L7.2,${y0 + 4.4} Q1,${y0 + 5.8} -5.6,${y0 + 4.4} Z`;
      hcel(x, d, ST[3], [[1.4, 0, ST[2]], [6.4, 0, ST[1]]], () => hfil(x, `M5.2,${y0 - 1} L6.3,${y0 - 1} L5.9,${y0 + 6} L4.8,${y0 + 6} Z`, ST[0]));
      trim(x, `M-5.6,${y0 + 4.4} Q1,${y0 + 5.8} 7.2,${y0 + 4.4}`, .6);
    }
    /* cinturón, hebilla y bolsa */
    hcel(x, 'M-7.6,-3.4 L7.2,-3.4 L7.2,2 L-7.6,2 Z', LE[2], [[0, -3.2, LE[1]]], () => { hfil(x, 'M-8,-3.4 L8,-3.4 L8,-2.6 L-8,-2.6 Z', LE[0]); });
    hfil(x, 'M-.8,-4.8 L5.6,-4.8 L5.6,3.2 L-.8,3.2 Z', GD); hcel(x, 'M-.2,-4.2 L5,-4.2 L5,2.6 L-.2,2.6 Z', GM, [[0, -2.4, GOLD]], () => hfil(x, 'M-.2,-4.2 L5,-4.2 L5,-3.2 L-.2,-3.2 Z', GL));
    hdot(x, 2.4, -.8, 1.7, GD); hdot(x, 2.4, -.8, 1.3, TEALD); hdot(x, 2.6, -1, .95, TEAL); hdot(x, 2, -1.3, .38, '#fff');
    hcel(x, 'M-7.4,-1.4 L-2.6,-1.4 L-2.6,3.4 Q-2.6,4.8 -4,4.8 L-6,4.8 Q-7.4,4.8 -7.4,3.4 Z', LE[2], [[1.2, -1.2, LE[1]]], () => hfil(x, 'M-7.4,-1.4 L-2.6,-1.4 L-2.6,.4 Q-5,1.6 -7.4,.4 Z', LE[0]));
    hdot(x, -5, .7, .6, GOLD);
  });
  S.chest = part([-18, -44, 18, -5], x => {
    /* cuello y gorguera */
    hcel(x, 'M-1.8,-39 L3.6,-39 L4,-29.5 L-2.6,-29.5 Z', SK[2], [[1.7, 0, SK[1]]], () => hfil(x, 'M-3,-39.4 L5,-39.4 L5,-36.6 L-3,-34.8 Z', SK[3]));
    hcel(x, 'M-3.8,-33.8 L6,-33.8 L7,-29 L-4.8,-29 Z', ST[3], [[1.4, 0, ST[2]], [6, 0, ST[1]]]); trim(x, 'M-3.6,-33.7 L5.8,-33.7', .5);
    /* traje */
    hcel(x, 'M-9.4,-30.6 L9.6,-30.6 C11.4,-24 9.6,-15.5 7.3,-10.6 L7.1,-9.6 Q7,-8.8 6,-8.8 L-6,-8.8 Q-7.2,-8.8 -7.4,-9.8 L-7.7,-10.6 C-10.3,-18 -10.9,-24.5 -9.4,-30.6 Z', SU[2], [[2.6, 0, SU[1]]], () => {
      hlin(x, 'M-6.6,-28 C-7.6,-22 -7,-16 -5.6,-11', SU[3], .5); hlin(x, 'M-8.6,-22 L-4.6,-21.4 M-8,-16.4 L-4.2,-16', SU[3], .45);
    });
    /* peto */
    const bp = 'M-3,-29.6 L9.3,-29.6 C10.7,-27.2 11.7,-24.4 11.3,-21.8 C10.9,-18.6 8.6,-15 7,-11.2 L-2,-11.2 C-4.6,-17 -4.6,-24 -3,-29.6 Z';
    hcel(x, bp, ST[3], [[1.5, 0, ST[2]], [6.2, -1, ST[1]]], () => {
      hfil(x, 'M-4,-17.4 C0,-15.6 6,-16.2 10.4,-19.4 L9,-15.6 C5,-14 0,-14 -4,-15.6 Z', ST[3]);       /* sombra bajo el pecho */
      hfil(x, 'M-4,-15.7 C0,-14.2 5,-14.2 9,-15.7 L8.8,-15 C5,-13.5 0,-13.5 -4,-15 Z', ST[4]);
      hfil(x, 'M8.4,-28 C9.6,-26 10.4,-24 10.2,-22 C9.9,-20.4 9.2,-19.2 8.6,-18.2 C9,-20 9.3,-21.6 9.1,-23 C8.9,-25 8.6,-26.4 8.4,-28 Z', ST[0]);
      hfil(x, 'M6.6,-14.2 L7.6,-14.2 L6.3,-11 L5.3,-11 Z', ST[0]);
    });
    trim(x, 'M-3,-29.6 L2.8,-23.2 L9.3,-29.6', .9); trim(x, 'M-2,-11.2 L7,-11.2', .9);
    hlin(x, 'M2.8,-22 L2.8,-19.6 M2.8,-15 L2.8,-12.4 M2.8,-17.2 m-3.4,0 q0,3.6 3.4,4.2 q3.4,-.6 3.4,-4.2', GOLD, .55);
    gem(x, 2.8, -17.4, 1.7, 2.5);
    for (const q of [[-1.6, -26.8], [-.8, -13.2], [5.8, -13.2]]) hdot(x, q[0], q[1], .55, ST[4]);
  });
  const FU = ['#e9cfa4', '#c39c6c', '#93693f', '#643f22'];                      /* piel del manto: puntas, luz, medio, sombra */
  S.mantle = part([-19, -41, 19, -15], x => {
    /* mechón de piel: hoja curvada hacia atrás, en dos tonos */
    const tuft = (px, py, a, l, w, c0, c1, hk) => {
      const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c, tx = px + c * l + nx * hk, ty = py + s * l + ny * hk;
      const pa = k => { x.beginPath(); x.moveTo(px - nx * w * .5 * k, py - ny * w * .5 * k); x.quadraticCurveTo(px - nx * w * .62 * k + c * l * .55, py - ny * w * .62 * k + s * l * .55, tx, ty); x.quadraticCurveTo(px + nx * (w * .5 * k + hk * .6) + c * l * .5, py + ny * (w * .5 * k + hk * .6) + s * l * .5, px + nx * w * .5 * k, py + ny * w * .5 * k); x.closePath(); };
      pa(1); x.fillStyle = c0; x.fill(); if (c1) { x.save(); pa(1); x.clip(); x.translate(nx * -w * .34 + .2, ny * -w * .34 - .5); pa(.8); x.fillStyle = c1; x.fill(); x.restore(); }
    };
    const low = [[-11.4, 2.2, 8.6], [-8, 2, 10.6], [-4.4, 1.8, 12.4], [-.4, 1.6, 13.6], [3.6, 1.42, 12.6], [7.4, 1.2, 10.6], [10.8, 1, 8.4]];
    low.forEach((q, i) => tuft(q[0], -29.6 + Math.abs(q[0]) * .12, q[1], q[2], 6.6, i % 2 ? FU[3] : FU[2], i % 2 ? FU[2] : FU[1], -1.6));
    hcel(x, 'M-13.2,-31.2 C-13.2,-36 13.2,-36 13.2,-31.2 C13.2,-27 -13.2,-27 -13.2,-31.2 Z', FU[1], null, () => hfil(x, 'M-14,-30.6 C-8,-28.2 8,-28.2 14,-30.6 L14,-26 L-14,-26 Z', FU[2]));
    const mid = [[-10.4, 2.3, 6.4], [-6.6, 2.05, 7.6], [-2.6, 1.8, 8.4], [1.4, 1.55, 8.8], [5.4, 1.3, 7.8], [9.4, 1.05, 6.4]];
    mid.forEach((q, i) => tuft(q[0], -32 + Math.abs(q[0]) * .1, q[1], q[2], 6, FU[2], i % 2 ? FU[1] : FU[0], -1.3));
    const top = [[-9.6, -2.3, 4], [-6.2, -2.05, 5.2], [-2.6, -1.8, 4.4], [1, -1.6, 5.6], [4.6, -1.35, 4.4], [8.2, -1.1, 5], [11, -.85, 3.6]];
    top.forEach((q, i) => tuft(q[0], -33.2, q[1], q[2], 4.6, FU[1], FU[0], 1));
    stud(x, 4.6, -30, 2.3); hdot(x, 4.6, -30, 1.25, TEALD); hdot(x, 4.8, -30.2, .9, TEAL); hdot(x, 4.2, -30.6, .36, '#fff');
  });
  /* mechón suelto de la nuca (resorte) */
  S.lock = part([-6, -2, 6, 18], x => {
    spike(x, -2.4, 0, 1.75, 15, 4.8, HA[3]); spike(x, 2, 0, 1.42, 13, 4.8, HA[2]); spike(x, 0, 0, 1.6, 16.4, 5, HA[1]); spike(x, .7, .4, 1.57, 12.4, 1.9, HA[0]);
    hfil(x, 'M-1.5,.6 C-2.2,6 -1.6,11 -.7,15.4 C-1,10 -1.2,5 -1.5,.6 Z', HA[3]);
  }, 0, .72);

  /* ---------------- BRAZOS ---------------- */
  /* brazo: origen en el hombro, +y hacia el codo (16 u) */
  const arm = dk => part([-6, -5, 6, 20.5], x => {
    hcel(x, 'M-3.3,0 C-3.4,-4.4 3.4,-4.4 3.3,0 C4,5 3.3,11 2.7,15.8 C2.7,19.4 -2.7,19.4 -2.7,15.8 C-3.3,11 -3.7,5 -3.3,0 Z', SU[2], [[1.5, 0, SU[1]], [4.6, 0, SU[0]]], () => {
      hlin(x, 'M-2.8,14 Q0,15 2.8,14 M-2.8,16 Q0,17 2.8,16', SU[3], .45);
    });
    /* brazal superior */
    hcel(x, 'M-3.8,4.2 Q0,2.9 4,4.2 C4.2,7 3.8,10 3.3,12.4 Q0,14 -3.3,12.4 C-3.7,10 -4,7 -3.8,4.2 Z', ST[3], [[1.3, 0, ST[2]], [4.5, 0, ST[1]]], () => {
      hfil(x, 'M2,3 L3,3 C3.3,6.6 3.1,9.8 2.6,13 L1.6,13 C2.1,9.8 2.3,6.6 2,3 Z', ST[0]);
      hlin(x, 'M-3.9,8.3 Q0,9.6 3.9,8.3', ST[4], .5);
    });
    trim(x, 'M-3.3,12.4 Q0,14 3.3,12.4', .75); trim(x, 'M-3.8,4.2 Q0,2.9 4,4.2', .55);
  }, dk);
  /* antebrazo: origen en el codo, +y hacia la muñeca (14.5 u) */
  const fore = dk => part([-6, -4.5, 6, 18.5], x => {
    hcel(x, 'M-2.75,0 C-2.85,-3.7 2.85,-3.7 2.75,0 L2.7,5 L-2.7,5 Z', SU[2], [[1.4, 0, SU[1]]]);
    hcel(x, 'M-2.1,11 L2.1,11 L2.1,15.2 Q2.1,16.8 0,16.8 Q-2.1,16.8 -2.1,15.2 Z', LE[3], [[1.2, 0, LE[2]]]);
    hcel(x, 'M-3.3,2.6 Q0,1.4 3.4,2.6 C4.1,5.6 3.3,9.6 2.7,13 Q0,14 -2.7,13 C-3.1,9.6 -3.8,5.6 -3.3,2.6 Z', ST[3], [[1.2, 0, ST[2]], [4, 0, ST[1]]], () => {
      hfil(x, 'M1.9,1.6 L2.9,1.6 C3.3,5.4 2.8,9.4 2.1,13.4 L1.2,13.4 C1.9,9.4 2.3,5.4 1.9,1.6 Z', ST[0]);
      hlin(x, 'M-3.4,6 Q0,7.2 3.6,6 M-3,9.6 Q0,10.6 3.1,9.6', ST[4], .5);
    });
    trim(x, 'M-3.3,2.6 Q0,1.4 3.4,2.6', .65);
    hfil(x, 'M-3.1,11.9 L3.1,11.9 L3.6,14.8 L-3.6,14.8 Z', GD); hcel(x, 'M-2.7,12.3 L2.7,12.3 L3.1,14.4 L-3.1,14.4 Z', GM, [[1.6, 0, GOLD]], () => hfil(x, 'M1.6,12 L2.5,12 L2.8,14.6 L1.9,14.6 Z', GL));
  }, dk);
  /* codal: +y apunta hacia fuera del pliegue */
  const couter = dk => part([-5, -5, 5, 7], x => {
    const d = 'M-3.2,-1.2 Q0,-4.4 3.2,-1.2 Q3.3,2.3 0,5.4 Q-3.3,2.3 -3.2,-1.2 Z';
    hfil(x, d, ST[2]); hlin(x, d, GD, 1.5); hlin(x, d, GOLD, .8);
    hcel(x, 'M-2.5,-1 Q0,-3.6 2.5,-1 Q2.6,1.8 0,4.4 Q-2.6,1.8 -2.5,-1 Z', ST[3], [[1, -.6, ST[2]], [2.6, -1.4, ST[1]]]);
    stud(x, .2, .2, .95);
  }, dk, .9);
  /* guantelete: origen en el centro del agarre, x a lo largo de la empuñadura, muñeca hacia -y. Puño cerrado: dorso, nudillos, cuatro dedos y pulgar */
  const hand = dk => part([-6, -7, 6.5, 6], x => {
    hcel(x, 'M-2.4,-6.4 L2.4,-6.4 L2.6,-3 L-2.6,-3 Z', LE[3], [[1.4, 0, LE[2]]]);
    /* dedos plegados sobre la empuñadura: dos falanges, la inferior en sombra */
    const fl = [3.7, 4.3, 4.4, 3.9];
    for (let i = 0; i < 4; i++) {
      const fx = -4.4 + i * 2.15, b = fl[i], d = `M${fx},-.6 L${fx + 2.15},-.6 L${fx + 2.15},${b - 1} Q${fx + 2.15},${b} ${fx + 1.08},${b} Q${fx},${b} ${fx},${b - 1} Z`;
      hcel(x, d, ST[2], null, () => { hfil(x, `M${fx - .2},2.2 L${fx + 2.4},2.2 L${fx + 2.4},5 L${fx - .2},5 Z`, ST[3]); hfil(x, `M${fx + 1.2},.6 L${fx + 1.8},.6 L${fx + 1.8},1.9 L${fx + 1.2},1.9 Z`, ST[1]); });
      hlin(x, d, ST[4], .5); hlin(x, `M${fx + .15},2.2 L${fx + 2},2.2`, ST[4], .4);
    }
    /* dorso */
    hcel(x, 'M-2.7,-5.3 L2.7,-5.3 C4.2,-4.2 4.8,-2.2 4.6,-.2 Q0,.7 -4.6,-.2 C-4.8,-2.2 -4.2,-4.2 -2.7,-5.3 Z', ST[3], [[1.3, -.3, ST[2]], [4.4, -.6, ST[1]]], () => {
      hfil(x, 'M2.5,-4.8 C3.4,-3.8 3.8,-2.6 3.7,-1.4 L2.9,-1.4 C3,-2.6 2.8,-3.7 2,-4.6 Z', ST[0]);
    });
    /* nudillos: cuatro placas redondeadas */
    for (let i = 0; i < 4; i++) {
      const cx = -3.3 + i * 2.15, d = `M${cx - .9},-.8 Q${cx},-1.7 ${cx + .9},-.8 L${cx + .9},.5 Q${cx},1.2 ${cx - .9},.5 Z`;
      hfil(x, d, ST[1]); hlin(x, d, ST[4], .45); hdot(x, cx + .25, -.5, .3, ST[0]);
    }
    /* pulgar cruzado por delante */
    const th = 'M3.3,-2.2 C5,-2.2 5.9,-.7 5.7,1 C5.6,2.6 4.6,3.6 3.4,3.3 C2.8,3.1 2.7,2.2 3.1,1.4 C3.5,.4 3.1,-1 3.3,-2.2 Z';
    hcel(x, th, ST[2], [[.9, -.5, ST[1]]]); hlin(x, th, ST[4], .5); hlin(x, 'M3.3,1 L5.5,1.4', ST[4], .4);
    /* puño dorado */
    trim(x, 'M-2.7,-5.2 L2.7,-5.2', .8);
  }, dk);
  /* mano abierta (conjuro): origen en el centro de la palma, muñeca hacia -y, dedos en abanico hacia +y, pulgar hacia +x */
  const palm = dk => part([-7.5, -6.5, 8.5, 9.5], x => {
    const fin = (bx, by, a, l, w) => {
      x.save(); x.translate(bx, by); x.rotate(a);
      const d = `M${-w / 2},-.6 L${w / 2},-.6 L${w / 2},${l - w / 2} Q${w / 2},${l} 0,${l} Q${-w / 2},${l} ${-w / 2},${l - w / 2} Z`;
      hcel(x, d, ST[3], [[.55, 0, ST[2]], [1.25, 0, ST[1]]]); hlin(x, d, ST[4], .5); hlin(x, `M${-w / 2},${l * .5} L${w / 2},${l * .5}`, ST[4], .45);
      x.restore();
    };
    fin(3.2, -1.6, -1.05, 5.4, 2.2);                                                    /* pulgar */
    fin(-3.2, .2, .34, 5.2, 1.95); fin(-1.1, .8, .12, 6.5, 2); fin(1.05, .8, -.1, 6.9, 2); fin(3, .3, -.32, 5.9, 1.95);
    const pm = 'M-3.3,-4.6 Q0,-5.8 3.3,-4.6 C4.6,-3.4 5,-1 4.5,1 Q0,2.6 -4.5,1 C-5,-1 -4.6,-3.4 -3.3,-4.6 Z';
    hcel(x, pm, ST[3], [[1.3, -.3, ST[2]], [4.3, -.6, ST[1]]], () => hfil(x, 'M2.5,-4.2 C3.5,-3.2 3.9,-1.6 3.7,0 L2.8,0 C3,-1.6 2.8,-3 1.9,-4 Z', ST[0]));
    hlin(x, pm, ST[4], .5); trim(x, 'M-3.3,-4.6 Q0,-5.8 3.3,-4.6', .8);
    hdot(x, 0, -1.4, 1.5, GD); hdot(x, 0, -1.4, 1.1, TEALD); hdot(x, .15, -1.55, .75, TEAL); hdot(x, -.3, -1.9, .3, '#fff');
  }, dk);
  /* hombrera: origen en la articulación del hombro, +y hacia el brazo; cúpula + dos láminas */
  const pauld = dk => part([-9.5, -9, 9.5, 12.5], x => {
    const lame = (y0, hw, h) => {
      hcel(x, `M${-hw},${y0} Q0,${y0 - 2.2} ${hw},${y0} L${hw - .6},${y0 + h - 1.6} Q0,${y0 + h + 1.3} ${-hw + .6},${y0 + h - 1.6} Z`, ST[3], [[1.5, 0, ST[2]], [hw * 1.15, 0, ST[1]]], () => hfil(x, `M${hw * .55},${y0 - 2} L${hw * .55 + 1},${y0 - 2} L${hw * .55 + .7},${y0 + h + 1} L${hw * .55 - .3},${y0 + h + 1} Z`, ST[0]));
      trim(x, `M${-hw + .6},${y0 + h - 1.6} Q0,${y0 + h + 1.3} ${hw - .6},${y0 + h - 1.6}`, .65);
    };
    lame(5.4, 4.5, 4.8); lame(2.2, 5.3, 5);
    const dome = 'M-6.4,2.4 C-7.7,-3.6 -3.8,-7.3 0,-7.3 C3.8,-7.3 7.7,-3.6 6.4,2.4 Q0,5.6 -6.4,2.4 Z';
    hcel(x, dome, ST[3], [[1.7, -.9, ST[2]], [5.2, -2.6, ST[1]]], () => {
      hfil(x, 'M2.2,-6.2 C4.4,-5.4 5.8,-3.2 5.7,-.6 L4.7,-.9 C4.7,-3 3.6,-4.6 1.8,-5.4 Z', ST[0]);
      hdot(x, 5, 1, .5, ST[0]);
      hlin(x, 'M-6.8,-.4 Q0,2.4 6.8,-.4', ST[4], .5);
    });
    trim(x, 'M-6.4,2.4 Q0,5.6 6.4,2.4', .95); trim(x, 'M-5.6,-3.2 Q0,-8.8 5.6,-3.2', .6);
    gem(x, 0, -1.4, 1.5, 2.2);
  }, dk, .8);

  /* ---------------- PIERNAS ---------------- */
  /* muslo: origen en la cadera, +y hacia la rodilla (29 u) */
  const thigh = dk => part([-7.5, -6, 8, 33], x => {
    hcel(x, 'M-5.3,-2.4 Q0,-6.6 5.3,-2.4 C5.6,8 4.8,20 4.1,29 Q0,31.8 -4.1,29 C-4.8,20 -5.6,8 -5.3,-2.4 Z', '#201938', [[2, 0, '#342a58'], [6.6, 0, '#4a3e7a']], () => {
      hlin(x, 'M-4.6,24.6 Q0,26.2 4.4,24.6', '#141024', .5);
    });
    /* quijote (placa frontal) */
    const cu = 'M-1.6,-1.6 C3.4,-2.2 6.4,-.6 6.5,4 C6.6,10 6,17 5,22.6 Q2,24.6 -.6,22.6 C-1.8,15 -2.2,7 -1.6,-1.6 Z';
    hcel(x, cu, ST[3], [[1.4, 0, ST[2]], [4.4, 0, ST[1]]], () => {
      hfil(x, 'M4.3,-1 L5.4,-1 C5.8,6 5.4,14 4,21.2 C4.4,14 4.7,6 4.3,-1 Z', ST[0]);
      hlin(x, 'M-1.8,8 Q2.4,9.6 6.4,8 M-1.4,15.4 Q2.4,17 6,15.4', ST[4], .5);
    });
    trim(x, 'M-.6,22.6 Q2,24.6 5,22.6', .8); hlin(x, 'M-1.6,-1.6 C-2.2,7 -1.8,15 -.6,22.6', GD, 1.3); hlin(x, 'M-1.6,-1.6 C-2.2,7 -1.8,15 -.6,22.6', GOLD, .6);
    /* correa */
    hfil(x, 'M-5,4.4 L-1.6,5 L-1.6,7 L-5,6.4 Z', LE[2]); hfil(x, 'M-5,4.4 L-1.6,5 L-1.6,5.7 L-5,5.1 Z', LE[0]);
  }, dk);
  /* canilla: origen en la rodilla, +y hacia el tobillo (26 u); el pie es un sprite aparte */
  const shin = dk => part([-7, -7, 8, 30], x => {
    hcel(x, 'M-4.2,-1.2 C-5.4,6 -4.7,16 -3.4,24.6 Q0,28.4 3.6,24.6 L4.4,-1.2 Z', LE[2], [[1.8, 0, LE[1]]], () => {
      hlin(x, 'M-4.6,9.6 L-.4,10.2 M-4.2,16.4 L-.2,17', LE[3], .7);
    });
    /* greba */
    const gr = 'M-.8,2.6 C4,2.2 6.6,5 5.9,10.6 L4.7,22.4 L.4,22.4 C-1,15 -1.4,9 -.8,2.6 Z';
    hcel(x, gr, ST[3], [[1.3, 0, ST[2]], [4, 0, ST[1]]], () => {
      hfil(x, 'M4,3.6 L5,3.6 C5.2,9 4.6,15 3.5,21.2 C3.9,15 4.2,9 4,3.6 Z', ST[0]);
      hlin(x, 'M-.6,12.4 Q2.6,13.8 5.6,12.4', ST[4], .5);
    });
    trim(x, 'M.4,22.4 L4.7,22.4', .8); hlin(x, 'M-.8,2.6 C-1.4,9 -1,15 .4,22.4', GD, 1.2); hlin(x, 'M-.8,2.6 C-1.4,9 -1,15 .4,22.4', GOLD, .55);
    /* rodillera dorada facetada con gema */
    shp(x, GD, [-5.8, -1.2, 0, -7.4, 6.2, -1.2, 4.6, 5.2, 0, 7.2, -4.4, 5.2]);
    shp(x, GM, [-4.8, -1, 0, -6.2, 5.2, -1, 3.8, 4.4, 0, 6, -3.6, 4.4]);
    shp(x, GOLD, [-4.8, -1, 0, -6.2, 5.2, -1, 3.2, .6, -2.6, .6]); shp(x, GL, [0, -6.2, 5.2, -1, 3.2, .6, 1.4, -2.6]);
    hdot(x, .3, -.4, 1.75, GD); hdot(x, .3, -.4, 1.3, TEALD); hdot(x, .5, -.6, .95, TEAL); hdot(x, 0, -.95, .36, '#fff');
  }, dk);
  /* pie: origen en el tobillo, suela en y=+5, punta hacia +x */
  const foot = dk => part([-7, -6, 14, 7], x => {
    hcel(x, 'M-4,-4.6 L4.2,-4.6 C4.6,-1.6 8.4,-1.2 11,1.2 C12.4,2.4 12.8,3.8 11.8,4.4 L-4.6,4.4 Q-5.4,.4 -4,-4.6 Z', LE[2], [[1, -1.2, LE[1]]]);
    /* suela con tacón */
    hfil(x, 'M-5.2,3.4 L11.8,3.4 C12.9,3.6 12.8,5.4 11.6,5.4 L1.6,5.4 L.8,4.5 L-1,4.5 L-1.6,5.4 L-5.2,5.4 Z', LE[3]);
    /* escarpe: dos láminas y puntera */
    for (const d of ['M3.2,3.5 Q3.5,-2.2 6.8,-.7 L6.5,3.5 Z', 'M5.9,3.5 Q6.2,-1.1 9.3,.5 L9.1,3.5 Z', 'M8.5,3.5 Q8.8,.1 11.2,1.5 Q12.7,2.8 11.9,3.5 Z']) { hcel(x, d, ST[3], [[.3, -1.1, ST[2]], [.9, -2.4, ST[1]]]); hlin(x, d, ST[4], .45); }
    hfil(x, 'M4.5,-.6 Q5.6,-.5 6.4,0 L6.1,.6 Q5.4,.2 4.4,.1 Z M7,.4 Q8,.7 8.8,1.3 L8.5,1.8 Q7.8,1.3 6.9,1 Z', ST[0]);
    hfil(x, 'M-4.8,-1.8 L4.6,-1.8 L4.8,.4 L-4.9,.4 Z', GD); hcel(x, 'M-4.5,-1.4 L4.3,-1.4 L4.5,.05 L-4.6,.05 Z', GM, [[0, -.7, GOLD]]);
  }, dk);
  for (const [n, fn] of [['arm', arm], ['fore', fore], ['couter', couter], ['hand', hand], ['palm', palm], ['pauld', pauld], ['thigh', thigh], ['shin', shin], ['foot', foot]]) { S[n] = fn(0); S[n + 'D'] = fn(1); }
  /* escarcela: tres láminas colgantes */
  S.tasset = part([-7, -3, 7, 17], x => {
    for (let i = 2; i >= 0; i--) {
      const y0 = i * 4.4, w = 4.6 + i * .5, d = `M${-w},${y0 - 1} L${w},${y0 - 1} L${w + .4},${y0 + 3.6} Q0,${y0 + 7} ${-w - .4},${y0 + 3.6} Z`;
      hcel(x, d, ST[3], [[1.5, 0, ST[2]], [w * 1.2, 0, ST[1]]], () => hfil(x, `M${w * .55},${y0 - 2} L${w * .55 + 1},${y0 - 2} L${w * .55 + .8},${y0 + 7} L${w * .55 - .2},${y0 + 7} Z`, ST[0]));
      trim(x, `M${w + .4},${y0 + 3.6} Q0,${y0 + 7} ${-w - .4},${y0 + 3.6}`, .7);
    }
  });

  /* ---------------- ESPADA: mandoble de jade ----------------
     Contrato con el rig: origen (0,0) = centro del agarre de la mano cercana; empuñadura sobre -x de x=+3 a x=-27 (semigrosor 2.4);
     pomo centrado en x=-30; guarda en x≈+5..+9; la hoja nace en la guarda y la punta está exactamente en x=98. */
  const sword = gold => heroPart([-36, -18, 101, 18], x => {
    const J = gold ? ['#fffbe8', '#ffe9a2', '#f4c04e', '#cf8f26', '#93600f', '#5e3a08'] : ['#f4fffd', '#b4f4ec', '#5fd0cc', '#2c9ca8', '#166a80', '#0c4257'];
    /* hoja: bisel superior a la luz, bisel inferior en sombra, plano central */
    const blade = 'M8,-7.4 C12,-7.6 15,-9.6 19,-10 L78,-9 C86,-8.6 93,-4.6 98,0 C92,4.6 86,8.4 78,9 L19,10 C15,9.6 12,7.6 8,7.4 Z';
    hcel(x, blade, J[3], null, () => {
      hfil(x, 'M8,-12 L100,-12 L100,0 L98,0 C92,-3.6 86,-5.8 78,-6.2 L19,-7 C15,-6.8 12,-5.4 8,-5.2 Z', J[1]);        /* bisel superior */
      hfil(x, 'M8,5.2 C12,5.4 15,6.8 19,7 L78,6.2 C86,5.8 92,3.6 98,0 L100,0 L100,12 L8,12 Z', J[4]);                 /* bisel inferior */
      hfil(x, 'M8,-5.2 C12,-5.4 15,-6.8 19,-7 L78,-6.2 C86,-5.8 92,-3.6 98,0 C92,3.6 86,5.8 78,6.2 L19,7 C15,6.8 12,5.4 8,5.2 Z', J[2]);
      hfil(x, 'M8,0 L98,0 C92,3.6 86,5.8 78,6.2 L19,7 C15,6.8 12,5.4 8,5.2 Z', J[3]);                                /* mitad inferior del plano */
      /* reflejos diagonales nítidos */
      hfil(x, 'M30,-7 L37,-7 L31,7 L24,7 Z M40,-7 L42.6,-7 L36.6,7 L34,7 Z M66,-6.6 L70,-6.6 L64.4,6.6 L60.4,6.6 Z', 'rgba(255,255,255,.2)');
      /* acanaladura grabada */
      const fu = 'M20.4,-3.5 L73,-3.2 L78.6,0 L73,3.2 L20.4,3.5 L18,0 Z';
      hfil(x, fu, J[5]); hfil(x, 'M20.8,-2.7 L72.8,-2.4 L77.2,.2 L72.8,2.9 L20.8,3.2 L19,.2 Z', J[4]);
      /* runas grabadas (Tiwaz, la runa de Týr, abre y cierra la inscripción) */
      const RUNE = ['M1.5,-2.3 L1.5,2.3 M0,-.7 L1.5,-2.3 L3,-.7', 'M1.5,-2.3 L1.5,2.3 M0,-2.3 L1.5,-.4 L3,-2.3', 'M.5,2.3 L.5,-2.3 L2.6,-1.1 L.5,.1 L2.7,2.3', 'M0,2.3 L3,-.8 L1.5,-2.3 L0,-.8 L3,2.3', 'M.5,2.3 L.5,-2.3 L2.7,-1 M.5,-.6 L2.7,.7', 'M2.6,-2.3 L.5,-.9 L2.6,.5 L.5,2.3', 'M.2,-2 L.2,2 L2.8,-2 L2.8,2 Z', 'M.5,2.3 L.5,-2.3 M.5,.9 L2.7,-.9 M.5,-.5 L2.7,-2.3', 'M1.5,-2.3 L1.5,2.3 M0,-.7 L1.5,-2.3 L3,-.7'];
      x.lineJoin = 'miter'; x.miterLimit = 2; x.lineCap = 'butt';
      RUNE.forEach((d, i) => { x.save(); x.translate(21.8 + i * 5.8, .15); hlin(x, d, J[5], 1.5); hlin(x, d, J[1], .8); x.restore(); if (i < 8) shp(x, J[2], [26.2 + i * 5.8, -.45, 26.8 + i * 5.8, .15, 26.2 + i * 5.8, .75, 25.6 + i * 5.8, .15]); });
      x.lineJoin = 'round'; x.lineCap = 'round';
      /* filos: canto brillante arriba y abajo */
      hlin(x, 'M8,-7.4 C12,-7.6 15,-9.6 19,-10 L78,-9 C86,-8.6 93,-4.6 98,0', J[0], 1.5);
      hlin(x, 'M98,0 C92,4.6 86,8.4 78,9 L19,10 C15,9.6 12,7.6 8,7.4', J[2], 1.1);
      hlin(x, 'M8,-5.2 C12,-5.4 15,-6.8 19,-7 L78,-6.2 C86,-5.8 92,-3.6 97,-.4', J[0], .45);
      hlin(x, 'M8,5.2 C12,5.4 15,6.8 19,7 L78,6.2 C86,5.8 92,3.6 97,.4', J[5], .5);
    });
    /* refuerzo dorado en la base de la hoja, con dos pequeños ganchos */
    hfil(x, 'M8,-7.7 L11.8,-8.4 L15.4,-4.2 L12,0 L15.4,4.2 L11.8,8.4 L8,7.7 Z', GD);
    hcel(x, 'M8.4,-6.9 L11.5,-7.5 L14.4,-4.2 L11,0 L14.4,4.2 L11.5,7.5 L8.4,6.9 Z', GM, null, () => { hfil(x, 'M8,-12 L18,-12 L18,-3.6 L8,-1.2 Z', GOLD); hfil(x, 'M8.4,-6.9 L11.5,-7.5 L12.4,-6.5 L8.4,-5.7 Z', GL); });
    /* empuñadura larga para dos manos: cuero trenzado y anillos */
    hcel(x, 'M-27,-2.4 L3.4,-2.4 L3.4,2.4 L-27,2.4 Z', LE[2], null, () => {
      hfil(x, 'M-28,-2.6 L4,-2.6 L4,-1 L-28,-1 Z', LE[1]); hfil(x, 'M-28,1.1 L4,1.1 L4,2.6 L-28,2.6 Z', LE[3]);
      x.strokeStyle = LE[3]; x.lineWidth = .55; x.beginPath(); for (let i = 0; i < 13; i++) { x.moveTo(-27.4 + i * 2.5, -2.6); x.lineTo(-25.6 + i * 2.5, 2.6); } x.stroke();
      x.strokeStyle = LE[0]; x.lineWidth = .4; x.beginPath(); for (let i = 0; i < 13; i++) { x.moveTo(-26.75 + i * 2.5, -2.6); x.lineTo(-26.15 + i * 2.5, -1); } x.stroke();
    });
    const ring = (rx, w, hh) => { hfil(x, `M${rx - w - .4},${-hh - .4} L${rx + w + .4},${-hh - .4} L${rx + w + .4},${hh + .4} L${rx - w - .4},${hh + .4} Z`, GD); hcel(x, `M${rx - w},${-hh} L${rx + w},${-hh} L${rx + w},${hh} L${rx - w},${hh} Z`, GM, [[0, -hh * .9, GOLD]], () => hfil(x, `M${rx - w},${-hh} L${rx + w},${-hh} L${rx + w},${-hh + .8} L${rx - w},${-hh + .8} Z`, GL)); };
    ring(-9.4, .7, 2.8); ring(-25.8, .9, 3); ring(3.6, 1, 3.3);
    /* pomo */
    hfil(x, 'M-26.6,-2.6 L-28,-4.3 L-32,-4.3 L-35.4,0 L-32,4.3 L-28,4.3 L-26.6,2.6 Z', GD);
    hcel(x, 'M-27.2,-2.2 L-28.3,-3.6 L-31.7,-3.6 L-34.5,0 L-31.7,3.6 L-28.3,3.6 L-27.2,2.2 Z', GM, [[0, -3.4, GOLD]], () => hfil(x, 'M-28.3,-3.6 L-31.7,-3.6 L-33.6,-1.2 L-27.4,-1.6 Z', GL));
    hdot(x, -30.2, 0, 1.75, GD); hdot(x, -30.2, 0, 1.3, TEALD); hdot(x, -30, -.2, .95, TEAL); hdot(x, -30.6, -.6, .36, '#fff');
    /* guarda alada */
    for (const s of [-1, 1]) {
      x.save(); x.scale(1, s);
      hfil(x, 'M4.2,-3 L9.8,-3 C10.4,-7 12.2,-11.4 14.6,-16.2 C10.6,-15.2 8.6,-13.4 7.6,-11.4 C6.4,-12.2 4.6,-12.2 3,-11.6 C4.4,-10.2 5,-8.6 5,-7.2 C3.8,-7.6 2.6,-7.4 1.6,-6.8 C3,-5.8 3.8,-4.4 4.2,-3 Z', GD);
      hcel(x, 'M4.9,-3 L9.1,-3 C9.7,-7 11.2,-10.8 13.2,-14.8 C10.6,-13.8 9,-12.2 8,-10.2 C6.9,-11.2 5.6,-11.4 4.4,-11.2 C5.4,-10 5.8,-8.4 5.7,-6.4 C4.8,-6.9 3.8,-6.9 3,-6.6 C4,-5.6 4.6,-4.4 4.9,-3 Z', s < 0 ? GOLD : GM, null, () => {
        hfil(x, 'M8,-3 L9.1,-3 C9.7,-7 11.2,-10.8 13.2,-14.8 C11,-11.6 9,-7.4 8,-3 Z', s < 0 ? GL : GOLD);
        hlin(x, 'M5.9,-6.2 C6.8,-5.6 7.4,-4.6 7.6,-3.2 M8.1,-10 C7.8,-8.4 7.8,-6.6 8,-5', GD, .45);
      });
      x.restore();
    }
    hfil(x, 'M4.2,-4.2 L9.8,-4.2 L10.6,0 L9.8,4.2 L4.2,4.2 Z', GD); hcel(x, 'M4.9,-3.6 L9.1,-3.6 L9.8,0 L9.1,3.6 L4.9,3.6 Z', GM, [[0, -3.4, GOLD]], () => hfil(x, 'M4.9,-3.6 L9.1,-3.6 L9.3,-2.6 L4.9,-2.6 Z', GL));
    gem(x, 7.1, 0, 1.6, 2.4);
  }, 0, { res: RW, ol: OL });
  S.sword = sword(0); S.swordG = sword(1);
  return _HERO = S;
}
