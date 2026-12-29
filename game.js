'use strict';
/* ===== LA HIJA DE TÝR — lógica del juego ===== */
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
// El lienzo se pinta a la resolución real de la pantalla (RS píxeles por píxel lógico) y todo el dibujo pasa por una transformación base,
// así que el resto del código sigue trabajando en coordenadas lógicas W x 720. Las sombras/brillos del contexto no siguen la transformación:
// se reescalan aquí para que un shadowBlur de 20 siga midiendo 20 píxeles lógicos.
for (const k of ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']) { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k); Object.defineProperty(ctx, k, { get() { return d.get.call(ctx) / RS; }, set(v) { d.set.call(ctx, v * RS); } }); }
const G = { mode: 'title', act: 0, rt: 0, t: 0, last: 0, cam: 0, shake: 0, hitstop: 0, slow: 0, paused: false, lock: null, goT: 0, red: 0, banner: null, reached: false, deaths: 0, playT: 0, startAct: 0, white: 0 };
let TH = null, enemies = [], boss = null, projs = [], haz = [], fx = [], parts = [], texts = [], amb = [], queue = [], decals = [];
const FT = "'Cinzel',Georgia,serif", FB = "'Cormorant Garamond',Georgia,serif";

const STORY = {
  act: [
    ['Cuentan las sagas que al este de Midgard crece Járnviðr, el Bosque de Hierro. Allí una giganta cría a los hijos del lobo.',
      'Sköll persigue al sol. Hati persigue a la luna. Y su padre, Fenrir, tira cada noche de la cinta que lo ata.',
      'Esa cinta se llama Gleipnir. A Týr, mi padre, le costó la mano derecha: la dejó en la boca del lobo como prenda de una promesa que los dioses no pensaban cumplir.',
      'Hace tres noches los lobos bajaron a mi aldea. Se llevaron a Sigurd, el herrero que forjó esta espada y que iba a casarse conmigo con la luna nueva.',
      'Mi madre, Gróa, me cantó desde su túmulo los conjuros que guardan a quien busca lo que ama. Los llevo grabados en runas.',
      'Me llamo Eyra. Voy por él. Y por la mano de mi padre.'],
    ['Hati no murió. Lo até con la cinta, y la cinta le recordó que antes de ser cazador fue cachorro. Ahora su colmillo corre conmigo.',
      'En su collar colgaba el anillo de Sigurd. Sigue vivo: la giganta del bosque quiere herreros para forjar una cadena que no necesite a los dioses.',
      'Al oeste arde Eldhaugr, la Colina de las Brasas. Allí el día no termina de morir, porque Sköll ya lo tiene entre los dientes.',
      'Si el sol cae, nada de lo que salvé esta noche tendrá un mañana.'],
    ['Dos lobos caminan a mi lado. No me obedecen: me acompañan. Es distinto, y es mejor.',
      'Queda Lyngvi, la isla del lago Ámsvartnir. Allí los dioses ataron a Fenrir con seis cosas que no existen: el ruido de los pasos de un gato, la barba de una mujer, las raíces de una montaña, los tendones de un oso, el aliento de un pez y la saliva de un pájaro.',
      'La cinta está rota. Para atarla de nuevo hace falta una séptima cosa imposible.',
      'Arriba, en lo más alto del risco, la giganta tiene a Sigurd encadenado junto al lobo. Sabe que voy a subir. Cuenta con eso.',
      'Creo que sé cuál es la séptima cosa. Ojalá me equivoque.']
  ],
  win: [
    ['El gran lobo gris cayó de costado sobre las hojas. La luna volvió a moverse.', 'RUNA NUEVA — COLMILLO LUNAR [ I ]: una media luna que atraviesa a todos los enemigos.'],
    ['Sköll soltó el sol. El atardecer, por fin, se atrevió a terminar.', 'RUNA NUEVA — CARGA SOLAR [ O ]: una embestida ardiente que atraviesa al enemigo sin recibir daño.'],
    ['Fenrir dobló las patas. No quedaba cinta con qué atarlo.',
      '«Tu padre me dio su mano y los dioses me mintieron», dijo el lobo. «¿Qué me das tú?»',
      'Le tendí la mía, abierta, sin espada. «Mi palabra. Y yo sí la cumplo.»',
      'Esa era la séptima cosa imposible: la palabra cumplida de alguien que no le debe nada a los dioses. Fenrir cerró la boca… sin morder.',
      'La cadena de Sigurd se abrió sola: la había forjado él, y solo esperaba una palabra así para soltarse.',
      'Subí al risco buscando venganza por la mano de mi padre. Bajé de la mano de Sigurd.',
      'El sol y la luna volvieron a correr, y los lobos detrás, como siempre. Pero ahora corren por gusto.']
  ]
};
// d = draugr · w = fuego fatuo (dispara) · s = escudero (bloquea de frente) · b = brasa (corre y estalla) · h = lobezno (salta atravesándote) · l = lancero (jabalinas a distancia) · k = berserker (rápido, dos tajos) · c = cuervo · v = vǫlva · g = gólem
// encuentros de cada acto. Un arreglo es una pelea normal (dos arreglos = pelea con refuerzos); un objeto es una misión:
//   m:'hold'  -> resiste t segundos mientras llegan enemigos de w · m:'totem' -> destruye n piedras rúnicas; hasta entonces no dejan de llegar enemigos de w
//   m:'amb'   -> emboscada: al llegar al centro del claro el suelo se abre a los dos lados y salen todos a la vez (w, y luego w2)
//   m:'elite' -> un campeón con nombre (k = tipo, hp = multiplicador de vida) con su propia barra, que además abre una senda de runas; w = su escolta
//   m:'run'   -> huida: el hielo del lago se hunde por detrás y hay que correr d píxeles hasta la orilla; w = los que se cruzan en el camino
const WAVES = [
  [['d', 'd', 'h'], [['d', 'h', 'w'], ['h', 'h']], [['w', 'd', 'l'], ['d', 'd', 'h']], { m: 'amb', w: ['d', 'h', 'd'], w2: ['h', 'd', 'c', 'h'] }, { m: 'hold', t: 24, w: ['d', 'h', 'w', 'c', 'l'] }, [['c', 'd', 'c', 'l'], ['d', 's', 'h']],
    [['h', 'h', 'h'], ['h', 'c', 'h', 'c']], { m: 'totem', n: 2, w: ['d', 'c', 's', 'h'] }, [['s', 'l', 'w'], ['k', 'd', 'l']], [['c', 'w', 'c'], ['c', 'l', 'w', 'c']], { m: 'elite', k: 's', hp: 2.6, name: 'HALLVARÐR EL INMÓVIL', w: ['d', 'h'] }, [['s', 'k', 'c'], ['d', 'c', 'l', 's', 'h']]],
  [['d', 's', 'c', 'l'], [['b', 'd', 'b'], ['h', 'h', 'h']], { m: 'totem', n: 3, w: ['d', 'b', 'w', 'l'] }, { m: 'amb', w: ['k', 'h', 'h', 'd'], w2: ['b', 's', 'b', 'c'] }, [['g', 'w', 'l'], ['k', 'h']], [['v', 'k', 'd'], ['b', 'c', 'c', 'l']],
    { m: 'hold', t: 30, w: ['d', 'b', 'c', 's', 'h', 'k'] }, [['l', 'w', 'l', 's'], ['h', 'h', 'c', 'h', 'c']], [['v', 'c', 'v'], ['g', 'h', 'h']], { m: 'elite', k: 'g', hp: 2, name: 'ELDGRÍMR, PUÑO DE ESCORIA', w: ['w', 'l'] }, [['s', 'v', 'l', 's'], ['k', 'b', 'k']], [['g', 's', 'w', 'l'], ['v', 'b', 'k', 'c', 'h']]],
  [['v', 's', 'k', 'c'], [['c', 'c', 'b', 'l'], ['g', 'b', 'w', 'h']], { m: 'totem', n: 3, w: ['k', 'c', 'v', 'h'] }, { m: 'amb', w: ['h', 'k', 'h', 'd'], w2: ['s', 'b', 'v', 'b', 'c'] }, [['v', 'v', 'd', 's', 'l'], ['g', 'k', 'c']], [['l', 'w', 's', 'w'], ['k', 'h', 'h']],
    { m: 'run', d: 3000, w: ['h', 'd', 'h', 's', 'h', 'k', 'd'] }, { m: 'hold', t: 34, w: ['d', 's', 'b', 'c', 'w', 'k', 'h'] }, { m: 'elite', k: 'k', hp: 3, name: 'ÚLFHAMR, EL QUE NO DUERME', w: ['v', 'c'] }, [['g', 'w', 'g'], ['s', 'v', 'k', 'l']], [['g', 's', 'b', 'w', 'l'], ['v', 'g', 'c', 'c', 'k', 'h']]]];
// LV_AT: técnicas que debe tener al superar cada encuentro · BRIDGE_AT / HALL_AT / SET_AT: encuentro donde va el puente, la casa larga y el paraje propio del acto (vado, aldea en llamas, lago helado)
// GAP_AT: encuentros precedidos de un tramo largo y tranquilo con un altar de camino; el altar cura y, una vez encendido, una caída devuelve a él y no al principio del acto (G.ck)
const LV_AT = [[0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3], [4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6]], BRIDGE_AT = [5, -1, 1], HALL_AT = [11, 11, 4], SET_AT = [3, 6, 5], GAP_AT = [[4, 8], [4, 8], [4, 8]];
/* ---------- senda de Týr: técnicas que se aprenden avanzando ----------
   Seis técnicas, una por cada una de las seis cosas imposibles con que los enanos trenzaron la cinta Gleipnir (Edda prosaica).
   P.lv = técnicas aprendidas (0-6); P.wl = nivel del espadón (1-3). Una partida nueva empieza en 0 y 1. */
const TECH = [null,
  { n: 'EL PASO DEL GATO', q: 'Lanzador y Espiral', t: 'Ligero · Ligero · Pesado lanza al enemigo… sigue pulsando y subes con él', k: 'J J K lanza al enemigo… sigue pulsando J y subes con él (↑ + J despega directo)', l: 'Nadie oye el paso del gato: los enanos se lo llevaron para la cinta. A mí me dejó su ligereza.' },
  { n: 'LAS RAÍCES DE LA MONTAÑA', q: 'Golpe cargado', t: 'Mantén Pesado hasta el destello y suelta', k: 'Mantén K hasta el destello y suelta', l: 'Las montañas ya no tienen raíces. Todo su peso cabe en un solo golpe, si sé esperar.' },
  { n: 'LOS TENDONES DEL OSO', q: 'Remate aéreo', t: 'En el aire, junto a un enemigo: Pesado lo estrella contra el suelo', k: 'En el aire, junto a un enemigo: K lo estrella contra el suelo', l: 'La fuerza del oso sin su torpeza: caer con todo, y levantarse entera.' },
  { n: 'EL ALIENTO DEL PEZ', q: 'Filo de Luz', t: 'Ligero · Ligero… espera el destello… Ligero', k: 'J J… espera el destello… J', l: 'El pez no respira y aun así vive. Entre dos golpes también cabe un silencio.' },
  { n: 'LA BARBA DE LA MUJER', q: 'Luna de Jade', t: 'Ligero · Ligero… espera el destello… Pesado', k: 'J J… espera el destello… K', l: 'Lo que no existe no se puede cortar. Lo demás, sí.' },
  { n: 'LA SALIVA DEL PÁJARO', q: 'Martillo de Thor', t: 'Ligero ×3… espera el destello… Pesado', k: 'J J J… espera el destello… K', l: 'La última hebra. Con seis cosas que no existen ataron al lobo; con seis golpes iré a soltarlo.' }];
const WPN = [null, null, { n: 'RUNAS DESPIERTAS', l: 'La sangre de Hati encendió las runas del espadón: +15 % de daño' }, { n: 'FILO SOLAR', l: 'El fuego de Sköll templó la hoja: +30 % de daño' }];
function learn() { if (P.lv >= 6) return; P.lv++; G.learn = { t: 0, k: P.lv }; G.hintT = 18; sfx.heal(); addFx({ type: 'flare', x: P.x, y: P.y - 90, col: '120,240,220', dur: .6, s: 220 }); addFx({ type: 'ring', x: P.x, y: P.y - 80, r0: 20, r1: 260, col: '120,240,220', dur: .5, lw: 7 }); glows(P.x, P.y - 70, 30, '140,255,230', 240, 1.2); snap(); }
const BLESS = [
  { id: 'dmg', n: 'Filo de Týr', d: '+20 % de daño con la espada y las runas', f: () => P.dmgMul += .2 },
  { id: 'hp', n: 'Sangre de Valquiria', d: '+50 de vida máxima', f: () => { P.max += 50; } },
  { id: 'pot', n: 'Cuerno de Hidromiel', d: '+1 poción en cada acto', f: () => P.potMax++ },
  { id: 'fury', n: 'Furia del Norte', d: 'Ganas furia un 50 % más rápido', f: () => P.furyMul += .5 },
  { id: 'parry', n: 'Ojo de Heimdall', d: 'La parada perfecta es más fácil de lograr', f: () => P.parryWin += .07 }
];

/* ---------- entrada ---------- */
const K = {}, KP = {};
const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'J', KeyW: 'J', Space: 'J', ArrowDown: 'D', KeyS: 'D', KeyJ: 'A', KeyZ: 'A', KeyK: 'H', KeyX: 'H', KeyL: 'X', KeyC: 'X', ShiftLeft: 'G', ShiftRight: 'G', KeyV: 'G', KeyU: 'S1', KeyI: 'S2', KeyO: 'S3', KeyH: 'P', KeyQ: 'P', Escape: 'PAUSE', KeyP: 'PAUSE', KeyM: 'MUTE', Enter: 'OK', KeyE: 'Q1', KeyR: 'Q2' };
function press(k) { if (!K[k]) { K[k] = 1; KP[k] = G.rt; } KP.ANY = G.rt; auInit(); }
function took(k, buf) { if (KP[k] !== undefined && G.rt - KP[k] <= (buf || .14)) { delete KP[k]; return true; } return false; }
addEventListener('keydown', e => { const k = MAP[e.code]; if (k) { e.preventDefault(); if (!e.repeat) press(k); } else if (!e.repeat) { KP.ANY = G.rt; auInit(); } });
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) K[k] = 0; });
addEventListener('blur', () => { for (const k in K) K[k] = 0; });
cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (ROT) { G.px = (e.clientY - r.top) / r.height * W; G.py = (r.right - e.clientX) / r.width * H; } else { G.px = (e.clientX - r.left) / r.width * W; G.py = (e.clientY - r.top) / r.height * H; } KP.ANY = G.rt; KP.CLICK = G.rt; auInit(); });
// botones táctiles de las dos habilidades: invisibles, encima del círculo que pinta el marcador (igual que las runas); fit() los coloca
for (const k of ['Q1', 'Q2']) { const b = document.createElement('button'); b.id = 'b' + k; b.dataset.k = k; b.style.cssText = 'opacity:0;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none'; document.getElementById('pt').appendChild(b); }
document.querySelectorAll('[data-k]').forEach(b => {
  const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(k); b.classList.add('on'); });
  const up = () => { K[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
});

/* ---------- jugadora ---------- */
const P = { x: 200, y: GY, vx: 0, vy: 0, face: 1, state: 'idle', st_t: 0, time: 0, runT: 0, hp: 200, max: 200, dhp: 200, fury: 0, pot: 3, potMax: 3, inv: 0, onG: true, lv: 6, wl: 3, jumps: 0, airDash: false, dashCd: 0, atkN: 0, atkDur: .3, atkHit: null, buffer: false, lastN: 0, since: 9, counterT: 0, dmgMul: 1, furyMul: 1, parryWin: .17, skills: [true, false, false], up: [], anima: 0, combo: 0, comboT: 0, best: 0, scarf: [], hair: [], cape: [], landT: 0, trail: [], solar: 0, arcDone: false, castDone: false, chargeT: 0, atkK: 1, buf: null, bufT: 0, buf2: null, buf2T: 0, airN: 0, jumpT: 9, trail2: [], lunged: false, hitAny: false, lbl: false, cFull: false, plunged: false, rsUsed: false, afUsed: false, rising: false, glide: 0, hitK: -1, rsG: 1200 };
// al salir de un ataque hacia reposo o caída, la pulsación en espera que no llegó a salir vuelve a la entrada: saldrá en cuanto pueda (p. ej. al aterrizar)
function pset(s) { if (s !== 'atk') { const h = P.q && P.q[0]; if (h && P.state === 'atk' && (s === 'idle' || s === 'fall') && G.rt - h.t <= BUF) KP[h.k[h.k.length - 1]] = h.t; P.buf = null; if (P.q) P.q.length = 0; } P.state = s; P.st_t = 0; P.stopV = 0; }
function initChains() { P.poS = null; P.cape = []; for (let i = 0; i < 8; i++) P.cape.push({ x: P.x - i * 4, y: P.y - 100 + i * 9, px: P.x - i * 4, py: P.y - 100 + i * 9 }); P.scarf = []; P.hair = []; for (let i = 0; i < 9; i++) P.scarf.push({ x: P.x - i * 6, y: P.y - 90, px: P.x - i * 6, py: P.y - 90 }); for (let i = 0; i < 13; i++) P.hair.push({ x: P.x - i * 5, y: P.y - 110, px: P.x - i * 5, py: P.y - 110 }); }
const appr = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);

// rótulos que no aportan (nombres de golpes, avisos obvios) se dejaron fuera a pedido: quedan solo los que enseñan o avisan algo
const MUTE = new Set(['POR LA ESPALDA', 'LUNA DE JADE', 'GOLPE CARGADO', 'CARGA COMPLETA', 'CARGA SOLAR', 'LLAMARADA SOLAR', 'COLMILLO LUNAR', 'GLEIPNIR', 'COMBO ASCENDENTE', 'REMATE AÉREO', 'ESTRELLADO', 'LANZADO', 'VENCIDO', 'CRÍTICO', 'ESCUDO ROTO', 'LLEGAN MÁS']);
function pop(x, y, s, col, size, label) { if (MUTE.has(s)) return; texts.push({ x, y, s, col, size: size || 22, t: 0, label, vy: label ? -30 : -90 }); }
function sparks(x, y, n, col, pow) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (pow || 420) * (.3 + Math.random() * .9); parts.push({ type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: .18 + Math.random() * .25, max: .4, col, g: 900 }); } }
function leaves(x, y, n, pow, up) { const pal = TH.id === 2 ? TH.grass : TH.lit; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * (up ? 1.4 : 2.8), v = (pow || 320) * (.3 + Math.random()); parts.push({ type: 'leaf', x: x + (Math.random() - .5) * 30, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .7 + Math.random() * .9, max: 1.6, col: pal[2 + (Math.random() * 4 | 0)], g: 700, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, s: 5 + Math.random() * 6, drag: 1.6 }); } }
function glows(x, y, n, col, pow, life) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (pow || 120) * Math.random(); parts.push({ type: 'glow', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: (life || .8) * (.5 + Math.random() * .7), max: life || .8, col, g: -120, s: 2 + Math.random() * 5 }); } }
function addFx(o) { o.t = 0; fx.push(o); return o; }

/* ---------- combate: todo movimiento sale de la tabla MOVES (moves.js) ----------
   Ligero (hojas gemelas): 1-2-3-4 en el suelo, 9-10-11 en el aire. Pesado (espadón): 5 -> 6 -> 7, 7 lanzador, 8 cargado, 12 picada, 13 contragolpe.
   COMBO ASCENDENTE: 7 (lanzador) -> 14 (espiral: sube con el enemigo enganchado) -> 9-10-11 flotando -> 15 (remate que lo estrella contra el suelo).
   CAN[id] = fracción del movimiento desde la que lo corta [un ligero en espera, un pesado en espera, la esquiva, la parada] (2 = nunca). */
const CAN = { 1: [.6, .6, .42, .6], 2: [.6, .6, .42, .6], 3: [.62, .62, .42, .62], 4: [.76, .7, .58, .68], 5: [.78, .74, .64, .78], 6: [.84, .86, .66, .82], 7: [.78, .78, .6, .78], 8: [.84, .86, .54, .78], 9: [.58, .5, .4, 2], 10: [.58, .5, .4, 2], 11: [.72, .55, .5, 2], 12: [2, 2, 2, 2], 13: [.76, .76, .58, .78], 14: [.8, .8, .62, 2], 15: [2, 2, .8, 2], 16: [.76, .76, .58, .78], 17: [.86, .88, .66, .82], 18: [.8, .76, .6, .8] };
// combos con pausa: tras el último golpe se espera PAU[0]..PAU[1] segundos y el siguiente botón saca un remate especial
const PAU = [.2, .8], pauOk = () => P.onG && P.since >= PAU[0] && P.since <= PAU[1];
const CHG_MIN = .35;   // segundos manteniendo pesado a partir de los cuales al soltar sale el golpe cargado (8)
const BUF = .24;       // segundos que una pulsación queda en espera cuando llega un poco antes de tiempo
const RISE_U = .54;    // fracción del lanzador (7) desde la que, si conectó, el siguiente botón despega en espiral (14)
const ALT_MAX = 285;   // altura máxima (píxeles sobre el suelo) a la que la lleva el combo ascendente: ella y el enemigo siguen dentro del cuadro
// hueco hasta el enemigo más cercano delante (y detrás) a la altura del suelo
function nearGap() { let g = 1e9, bk = 1e9; for (const e of targets()) { const r = erect(e); if (r.y1 < P.y - 170) continue; if (P.x > r.x0 && P.x < r.x1) { g = 0; continue; } const d = P.face > 0 ? r.x0 - P.x : P.x - r.x1; if (d >= 0) { if (d < g) g = d; } else { const d2 = P.face > 0 ? P.x - r.x1 : r.x0 - P.x; if (d2 < bk) bk = d2; } } return [g, bk]; }
// qué tan cerca tiene un enemigo delante: frena el paso del golpe para no atravesarlo
function frontK() { const g = nearGap()[0]; return g < 44 ? .15 : g < 100 ? .55 : 1; }
// velocidad del paso de un golpe en el suelo: el paso propio, alargado lo justo para que el tajo alcance al enemigo más cercano (apuntado suave)
function stepV(m) { const g = nearGap()[0], base = m.step * (g < 44 ? .15 : g < 100 ? .55 : 1), need = g < 300 ? clamp(g - m.reach * .45, 0, m.w === 'heavy' ? 150 : 105) * 7.13 : 0; return Math.max(base, need); }
// objetivo de un golpe aéreo: el enemigo más cercano a su alcance (prefiere a los que están en el aire); dx = lo que le falta en horizontal
function airAim(rx) {
  let best = null, bd = 1e9;
  for (const e of targets()) { const r = erect(e), dx = e.isBoss ? (P.x < r.x0 ? r.x0 - P.x : P.x > r.x1 ? r.x1 - P.x : 0) : e.x - P.x, cy = e.isBoss ? clamp(P.y - 60, r.y0, r.y1) : (r.y0 + r.y1) / 2, dy = cy - (P.y - 60);
    if (Math.abs(dx) > rx || Math.abs(dy) > 300) continue; const d = Math.abs(dx) + Math.abs(dy) * .6 + (e.isBoss || isAirb(e) || e.carry > 0 ? 0 : 120); if (d < bd) { bd = d; best = { e, dx, dy }; } }
  return best;
}
// FILO CANSADO: repetir golpes pesados uno tras otro (sin ligeros, esquivas ni técnicas entre medio) les quita fuerza, más cuanto más avanzado el acto
const STALE = [[.8, .55], [.62, .3], [.5, .2]];
function staleK() { const r = P.rep | 0, s = STALE[G.act] || STALE[0]; return r <= 1 ? 1 : Math.max(s[1], Math.pow(s[0], r - 1)); }
function startMove(n, o) {
  o = o || {}; const m = MOVES[n]; if (!m) return 0;
  if (P.since > 2) P.rep = 0; if (m.w === 'heavy' && n !== 13 && n !== 15 && n !== 16 && n !== 17) { P.rep = (P.rep | 0) + 1; if (P.rep === 3) { pop(P.x, P.y - 176, 'FILO CANSADO', '#b9b2a6', 13, 1); if ((G.staleTip | 0) < 3) { G.staleTip = (G.staleTip | 0) + 1; pop(P.x, P.y - 150, 'combina ligeros, esquiva o usa técnicas', '#e8dcc0', 13, 1); } } } else P.rep = 0;
  if (n === 13) P.counterT = 0;
  if (n === 14) { if (P.state === 'atk' && P.atkN === 7) G.riseN = (G.riseN | 0) + 1; texts = texts.filter(t => !t.tut && t.s !== 'LANZADO'); }   // al despegar se retiran los rótulos del lanzador: no se amontonan con los del combo
  P.swFrom = P.po ? P.po.swA : undefined; P.atkN = n; P.atkDur = m.dur; P.atkHit = new Set(); P.arcDone = false; P.plunged = false; P.lunged = false; P.hitAny = false; P.lbl = false; P.impDone = false; P.solar = 0; P.hitK = -1; P.trailSeg = (P.trailSeg | 0) + 1;
  P.atkK = n === 8 ? clamp(o.k === undefined ? 1 : o.k, 0, 1) : 1; if (n !== 8) P.chargeT = 0;
  pset('atk'); if (o.t0) P.st_t = o.t0;
  const d = (K.R ? 1 : 0) - (K.L ? 1 : 0); if (d) P.face = d;
  if (m.air) {
    if (n === 12) { P.vy = Math.max(P.vy, 1000); P.vx = 0; sfx.heavy(n); }
    else {
      // apuntado aéreo: se gira y se acerca al enemigo a su alcance; si lo tiene más arriba, sube hasta él
      const t = airAim(n === 15 ? 330 : 290), e = t && t.e; let tracked = false;
      if (t) { if (!d && Math.abs(t.dx) > 12) P.face = Math.sign(t.dx); const want = e.isBoss ? (t.dx ? t.dx - Math.sign(t.dx) * 36 : 0) : t.dx - P.face * 58; P.vx = clamp(want * 7, -460, 460); }
      else P.vx *= .5;
      if (e && !e.isBoss && isAirb(e)) { e.hang = Math.max(e.hang || 0, m.hit[0] * m.dur + .12); if (e.vy > 0) e.vy *= .25; }
      if (n === 14) {
        // despega: velocidad y gravedad se escalan para que nunca pase de ALT_MAX
        const g14 = (m.rise - 150) / m.dur, full = m.rise * m.dur - .5 * g14 * m.dur * m.dur, k = clamp(ALT_MAX - (GY - P.y), 50, full) / full, gnd = P.onG;
        P.vy = -m.rise * k; P.rsG = g14 * k; P.rsUsed = true; P.rising = true; P.airN = 0; P.onG = false; P.jumps = Math.max(P.jumps, 1); P.jumpT = 9; sfx.rise();
        if (gnd) { dust(P.x - 14, GY, 5, 260, -1, 1.2); dust(P.x + 14, GY, 5, 260, 1, 1.2); leaves(P.x, GY, 12, 420, 1); }
        addFx({ type: 'ring', x: P.x, y: P.y - 4, r0: 12, r1: 120, col: '170,240,255', dur: .28, lw: 6, flat: .28 });
      } else {
        if (e && !e.isBoss && e.y + 22 - P.y < -30) { P.vy = clamp((e.y + 22 - P.y) * 7, -520, -120); tracked = true; }
        if (n === 15) { P.afUsed = true; if (!tracked) P.vy = Math.min(P.vy, -60); sfx.heavy(7); }
        else { P.airN = n - 8; if (!tracked) P.vy = Math.min(P.vy, -120); }
      }
    }
  }
  else {
    // un golpe de suelo pedido en pleno despegue (↑ + pesado con el salto recién salido): el salto se corta y cae sola mientras arma el tajo, sin tirón
    if (!P.onG) P.vy = n === 7 ? Math.max(P.vy, 120) : Math.max(P.vy, Math.min(1500, (GY - P.y) / .1));
    // sin dirección pulsada y sin nadie delante: se vuelve hacia el enemigo que tiene pegado a la espalda
    if (!d) { const g = nearGap(); if (g[0] > 260 && g[1] < 170) P.face = -P.face; }
    if (m.w === 'light') { P.vx = P.face * stepV(m); P.lunged = true; } else P.vx *= .25;
  }
  if (n === 14 || n === 15) { } else if (m.w === 'light') sfx.light(n); else if (n === 8) sfx.release(P.atkK);
  return n;
}
// siguiente ligero según el contexto (0 = no hay)
function nextLight(up) {
  if (P.counterT > 0) return 13;
  if (P.state === 'atk' && P.atkN === 7 && P.hitAny) return 14;          // el lanzador conectó: despega tras el enemigo
  if (up && !P.rsUsed && P.lv >= 1) return 14;                                         // ↑ + ligero: espiral ascendente directa
  if (!P.onG) { if (K.D) return 12; if (P.afUsed) return 0; return P.airN < 3 ? 9 + P.airN : P.lv >= 3 ? 15 : 0; }
  const n = P.lastN; if (n === 2 && pauOk() && P.lv >= 4) return 18; return n >= 1 && n <= 3 && P.since < .4 ? n + 1 : 1;
}
// siguiente pesado según el contexto (-1 = empezar a cargar, 0 = no hay)
function nextHeavy(up) {
  if (P.counterT > 0) return 13;
  if (P.state === 'atk' && P.atkN === 7 && P.hitAny) return 14;
  if (!P.onG) { if (K.D) return 12; if (P.afUsed) return 0; return P.lv >= 3 && airAim(330) ? 15 : 12; }   // en el aire: remate sobre el enemigo a su alcance; sin nadie cerca, picada
  if (up && P.lv >= 1) return 7;
  const n = P.lastN; if (pauOk()) { if ((n === 2 || n === 5) && P.lv >= 5) return 16; if (n === 3 && P.lv >= 6) return 17; } if (P.since < .4) { if (n === 1 || n === 2 || n === 6) return P.lv >= 1 ? 7 : n === 6 ? 5 : 6; if (n === 3 || n === 4 || n === 5 || n === 7 || n === 13) return 6; }
  return -1;
}
function enterCharge() { if (!K.H || P.lv < 2) return startMove(5); pset('charge'); P.chargeT = 0; P.cFull = false; P.cRdy = false; P.cSnd = false; P.vx *= .4; return -1; }
function doLight(up) { const n = nextLight(up); return n ? startMove(n) : 0; }
function doHeavy(up) { P.hvId = (P.hvId | 0) + 1; P.hvT = G.t; const n = nextHeavy(up); return n < 0 ? enterCharge() : n ? startMove(n) : 0; }
// para pruebas y guiones: empiezan ya un ligero / un pesado (sin pasar por la carga)
function startAttack() { return doLight(); }
function startHeavy(up) { const n = nextHeavy(up); return n ? startMove(n < 0 ? 5 : n) : 0; }
// caja de golpe lógica del movimiento n
function moveBox(n) {
  const m = MOVES[n], R = m.reach * (n === 8 ? lerp(.82, 1, P.atkK) : 1), bk = n === 14 ? 66 : n === 15 ? 56 : m.w === 'heavy' ? 46 : 24;
  const up = n === 14 ? 215 : n === 15 ? 180 : m.air ? 195 : n === 7 ? 275 : n === 6 ? 250 : m.w === 'heavy' ? 220 : 165, dn = n === 15 ? 190 : n === 14 ? 70 : m.air ? (n === 12 ? 60 : 84) : 26;
  return { x0: Math.min(P.x - P.face * bk, P.x + P.face * R), x1: Math.max(P.x - P.face * bk, P.x + P.face * R), y0: P.y - up, y1: P.y + dn };
}
const playerRectHits = moveBox;
// aplica el golpe del movimiento n al enemigo e
function moveHit(e, n) {
  const m = MOVES[n], k = n === 8 ? lerp(.6, 1, P.atkK) : 1, fin = n === 4 || n === 11;
  const o = { big: m.big, post: m.post * k, fury: n === 13 ? 10 : m.big ? 2 : fin ? 5 : 3, m: n, hs: m.big ? .1 : fin ? .05 : .03, sh: m.big ? 12 : fin ? 6 : 3, kb: fin ? 300 : 150 };
  if (n === 5) { o.far = 780; } else if (n === 6) { o.slam = 1; o.hs = .12; o.sh = 14; } else if (n === 7) { o.launch = m.launch; o.hs = .09; } else if (n === 8) { o.far = 520 + 320 * P.atkK; o.hs = .12 + .08 * P.atkK; o.sh = 14 + 8 * P.atkK; o.gold = P.atkK >= 1; }
  else if (n === 16) { o.far = 700; o.hs = .14; o.sh = 15; } else if (n === 17) { o.slam = 1; o.hs = .15; o.sh = 18; } else if (n === 18) { o.hs = .02; o.sh = 4; o.kb = 60; }
  else if (n === 12) { o.slam = 1; o.hs = .07; o.sh = 8; } else if (n === 13) { o.far = 640; o.hs = .16; o.sh = 16; o.gold = 1; }
  else if (n === 14) { const last = P.hitK >= (m.hits || 1) - 1; o.carry = Math.max(.08, (1 - P.st_t / P.atkDur) * P.atkDur + .06); o.rel = m.launch; o.hk = Math.max(0, P.hitK); o.hs = last ? .04 : .018; o.sh = last ? 6 : 3; o.fury = 2; o.hold = 1; }
  else if (n === 15) { o.spike = -m.launch; o.hs = .13; o.sh = 17; o.fury = 5; }
  else if (m.launch) o.launch = m.launch;
  // en pleno combo ascendente los cortes ligeros no rematan al enemigo que va por el aire: lo deja vivo para estrellarlo
  if (P.rising && (n === 9 || n === 10 || n === 11) && !e.isBoss && (isAirb(e) || e.carry > 0)) o.hold = 1;
  if (n === 7 && !e.isBoss && (G.riseN | 0) < 3 && !P.hitAny) { pop(P.x - P.face * 30, P.y - 226, TOUCH ? '¡SIGUE PULSANDO!' : '¡SIGUE PULSANDO  J / K!', '#fff2b8', 13, 1); texts[texts.length - 1].tut = 1; }
  if (n === 14 && !P.lbl) { P.lbl = true; pop(P.x - P.face * 150, P.y - 60, 'COMBO ASCENDENTE', '#9ff4ff', 13, 1); }
  const sk = m.w === 'heavy' ? staleK() : 1; if (sk < .75) { o.big = 0; o.stale = 1; o.far = 0; o.slam = 0; o.launch = 0; o.kb = 20; o.hs = .03; o.sh = 3; }
  const first = !P.hitAny; P.hitAny = true; strike(e, m.dmg * k * sk * (n === 12 ? .5 : 1), o);
  if (n === 15) {
    const r = erect(e), bx = clamp(P.x + P.face * 80, r.x0 + 20, r.x1 - 20), by = clamp(P.y - 40, r.y0 + 10, r.y1 - 10);
    if (first) addFx({ type: 'beam', x: bx, y: by - 120, y1: GY, w: e.isBoss ? 30 : 20, dur: .2 });
    if (e.isBoss) { if (first) pop(bx, r.y0 - 30, 'REMATE AÉREO', '#ffd070', 13, 1); G.shake = Math.max(G.shake, 18); sfx.crater(); dust(bx - 30, GY, 8, 460, -1, 1.6); dust(bx + 30, GY, 8, 460, 1, 1.6); leaves(bx, GY, 18, 520); addFx({ type: 'ring', x: bx, y: GY - 4, r0: 20, r1: 230, col: '255,226,160', dur: .32, lw: 8, flat: .26 }); }
  }
}
/* ---------- habilidades con tiempo de recuperación: se tienen desde el principio y no gastan furia ----------
   0 = GRITO DE TÝR (14 s): onda que hiere y despide a todo lo que tenga cerca y deshace los proyectiles enemigos; invulnerable un instante.
   1 = LANZA DE LUZ (9 s): lanza que vuela recta y atraviesa a todos los que encuentra. AB.cd = segundos que faltan; AB.rdy = segundos desde que volvió a estar lista. */
const AB = { cd: [0, 0], max: [14, 9], rdy: [9, 9], no: [9, 9], R: 300 };
function abil(i) {
  if (G.mode !== 'play' || G.trip || overVoid() || (boss && boss.st === 'intro')) return;
  if (AB.cd[i] > 0) { if (AB.no[i] > .3) { AB.no[i] = 0; sfx.ui(); } return; }
  AB.cd[i] = AB.max[i]; pset('cast'); P.castDone = true; P.solar = 0;
  if (i === 0) {
    const cx = P.x, cy = P.y - 84, R = AB.R, low = P.y > GY - 170; P.vx = 0; P.inv = Math.max(P.inv, .4); G.shake = Math.max(G.shake, 15); G.hitstop = Math.max(G.hitstop, .05); sfx.release(1); sfx.thud();
    addFx({ type: 'roar', x: cx, y: cy, r: R, dur: .46 }); addFx({ type: 'tiwaz', x: cx, y: P.y - 214, dur: .8 }); addFx({ type: 'ring', x: cx, y: cy, r0: 30, r1: R, col: '255,222,140', dur: .36, lw: 14 }); addFx({ type: 'ring', x: cx, y: cy, r0: 14, r1: R * .7, col: '255,255,255', dur: .24, lw: 6 }); addFx({ type: 'flare', x: cx, y: cy, col: '255,236,180', dur: .3, s: 210 });
    glows(cx, cy, 26, '255,220,140', 560, .7); if (low) { addFx({ type: 'ring', x: cx, y: GY - 4, r0: 30, r1: R + 30, col: '255,226,160', dur: .42, lw: 9, flat: .24 }); dust(cx - 30, GY, 10, 520, -1, 1.6); dust(cx + 30, GY, 10, 520, 1, 1.6); leaves(cx, GY, 30, 560); }
    for (const e of targets()) { const r = erect(e), dx = Math.max(r.x0 - cx, 0, cx - r.x1), dy = Math.max(r.y0 - cy, 0, cy - r.y1); if (dx * dx + dy * dy > R * R) continue;
      if (e.isBoss) strike(e, 40, { big: 1, post: 18, fury: 2, noBack: 1, hx: cx, hy: cy, hs: .06, sh: 0 });   // al lobo le duele y le gasta postura, pero no le corta el ataque
      else strike(e, 26, { big: 1, fury: 2, noBack: 1, hx: e.x, hy: (r.y0 + r.y1) / 2, far: 430, dirX: Math.sign(e.x - cx) || P.face, stun: 1.1, hs: 0, sh: 0 }); }
    // deshace orbes, jabalinas y runas del suelo (no las ondas de tierra ni lo que ella misma lanzó)
    projs = projs.filter(p => { if (p.type === 'moon' || p.type === 'shock' || p.type === 'quake' || p.type === 'spear' || p.ref || p.done || Math.hypot(p.x - cx, p.type === 'rune' ? 0 : p.y - cy) > R + 20) return true; const py = p.type === 'rune' ? GY - 20 : p.y; sparks(p.x, py, 8, '#ffe9b0', 380); addFx({ type: 'ring', x: p.x, y: py, r0: 6, r1: 46, col: '255,236,190', dur: .2, lw: 4 }); return false; });
  } else {
    const x = P.x + P.face * 46, y = P.y - 92; P.vx = -P.face * 90; G.shake = Math.max(G.shake, 6); sfx.skill(); sfx.launch();
    projs.push({ type: 'spear', x, y, x0: x, vx: P.face * 1900, vy: 0, life: 700 / 1900, hit: new Set(), dmg: 48 });
    addFx({ type: 'flare', x, y, col: '255,236,180', dur: .22, s: 150 }); addFx({ type: 'ring', x, y, r0: 10, r1: 90, col: '255,226,150', dur: .22, lw: 6 }); glows(x, y, 10, '255,220,140', 260, .5); if (P.onG) dust(P.x - P.face * 20, GY, 5, 240, -P.face, 1.1);
  }
}
function skill(i) {
  const cost = [40, 30, 30][i]; if (!P.skills[i]) return; if (P.fury < cost) { pop(P.x, P.y - 150, 'Falta furia', '#ffd070', 16); return; }
  P.fury -= cost; sfx.skill();
  if (i === 0) { pset('cast'); P.castDone = false; P.vx = 0; addFx({ type: 'ribbon', x: P.x, y: P.y - 78, face: P.face, dur: .55 }); pop(P.x, P.y - 160, 'GLEIPNIR', '#7ffff0', 13, 1); }
  else if (i === 1) { pset('cast'); P.castDone = true; projs.push({ type: 'moon', x: P.x + P.face * 40, y: P.y - 76, vx: P.face * 980, vy: 0, life: .95, hit: new Set(), dmg: 46 }); pop(P.x, P.y - 160, 'COLMILLO LUNAR', '#cfe6ff', 13, 1); }
  else { pset('dash'); P.chargeT = 0; P.solar = .4; P.inv = .55; P.vx = P.face * 1350; P.vy = 0; P.atkHit = new Set(); pop(P.x, P.y - 160, 'CARGA SOLAR', '#ffc060', 13, 1); G.shake = 6; if (P.onG) dust(P.x, GY, 9, 300, -P.face, 1.3); }
}
const isAirb = e => !e.isBoss && (e.air || e.fall);
function erect(e) {
  if (e.isBoss) return { x0: e.x - 178 * e.S, x1: e.x + 178 * e.S, y0: e.y - 255 * e.S, y1: e.y }; if (e.type === 'wisp') return e.witch ? { x0: e.x - 30, x1: e.x + 30, y0: e.y - 96, y1: e.y + 60 } : e.crow ? { x0: e.x - 38, x1: e.x + 38, y0: e.y - 34, y1: e.y + 26 } : { x0: e.x - 30, x1: e.x + 30, y0: e.y - 30, y1: e.y + 30 };
  if (e.elite) return e.golem ? { x0: e.x - 66, x1: e.x + 66, y0: e.y - 244, y1: e.y } : { x0: e.x - 42, x1: e.x + 42, y0: e.y - 190, y1: e.y };
  if (e.golem) return { x0: e.x - 54, x1: e.x + 54, y0: e.y - 198, y1: e.y }; if (e.totem) return { x0: e.x - 38, x1: e.x + 38, y0: e.y - 160, y1: e.y };
  if (e.down > 0 && !e.air) return { x0: e.x - 62, x1: e.x + 62, y0: e.y - 56, y1: e.y }; if (e.pup) return { x0: e.x - 56, x1: e.x + 56, y0: e.y - 92, y1: e.y }; return { x0: e.x - 32, x1: e.x + 32, y0: e.y - 150, y1: e.y };
}
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
function targets() { const l = enemies.filter(e => !e.dead && e.spawnT <= 0); if (boss && boss.st !== 'dead' && boss.st !== 'intro') l.push(boss); return l; }

// reacción de un enemigo menor a un golpe: lanzado (launch), estrellado contra el suelo (slam), despedido lejos (far) o empujón ligero
function react(e, o) {
  const f = o.dirX || P.face, st = Math.max(e.stun, o.stun || .3);
  if (e.totem) { e.kb = 0; e.stun = 0; return; }
  if (e.elite) { e.kb = f * (o.big ? 80 : 12); if (o.big && !e.esp && e.state !== 'swing') { e.stun = Math.max(e.stun, .45); e.state = 'walk'; e.t = 0; e.b2 = 0; } return; }
  if (e.golem) { e.kb = f * (o.big ? 90 : 14); if (o.big && e.state !== 'swing') { e.stun = Math.max(e.stun, .6); e.state = 'walk'; e.t = 0; } return; }
  if (e.type === 'draugr' && e.state === 'wind' && !e.bomb && G.act >= 1 && !o.big && !o.carry && !o.spike && !(e.stun > 0) && !isAirb(e)) { e.kb = f * 24; if (G.t - (e.armT || -9) > 1.5) { e.armT = G.t; sparks(e.x, e.y - 90, 6, '#ffb090', 300); } return; }
  if (o.stale && !e.isBoss && !isAirb(e) && !(e.down > 0)) { e.kb = f * 12;
    // desde el acto II, al que insiste con el mismo golpe le responden: contraataque rápido con embestida (hay que esquivarlo o pararlo)
    if (G.act >= 1 && e.type === 'draugr' && !e.golem && !e.bomb && e.state === 'walk' && !(e.stun > 0) && Math.abs(e.x - P.x) < 330) { e.face = Math.sign(P.x - e.x) || 1; e.hop = 0; e.state = 'wind'; e.t = windT() - (G.act > 1 ? .26 : .34); e.lunge = 1; sfx.warn(1); }
    return; }   // filo cansado: el golpe hiere pero no los frena ni los empuja
  if (o.carry) {   // espiral ascendente: queda enganchado delante de ella y sube con cada impacto (lo mueve updateEnemies)
    if (!(e.carry > 0)) { e.jug = (e.jug | 0) + 1; e.rel = o.rel || 300; } e.carry = o.carry; e.stun = Math.max(st, .7); e.kb = 0; e.bnc = 0; e.slam = 0; e.hang = 0;
    if (e.type === 'wisp') e.fall = 1; else { if (e.state !== 'walk') { e.state = 'walk'; e.t = 0; } e.air = true; e.down = 0; e.apex = 0; e.vr = f * (4 + 2.5 * (o.hk | 0)); }
    return;
  }
  if (o.spike) {   // remate aéreo: sale disparado hacia el suelo; al llegar abre un cráter (crater)
    e.carry = 0; e.stun = Math.max(st, .6); e.slam = 2; e.bnc = 0; e.hang = 0; e.vy = o.spike; e.kb = f * 90;
    if (e.type === 'wisp') e.fall = 1; else { if (e.state !== 'walk') { e.state = 'walk'; e.t = 0; } e.air = true; e.down = 0; e.apex = 0; e.vr = f * 10; e.jug++; }
    return;
  }
  if (e.type === 'wisp') {
    e.stun = st;
    if (o.launch) { e.fall = 1; e.bnc = 0; e.hang = 0; e.vy = -o.launch * .55; e.kb = f * 40; }
    else if (o.slam || o.far) { e.fall = 1; e.bnc = 0; e.vy = o.slam ? 1250 : 760; e.kb = f * (o.slam ? 40 : o.far * .5); }
    else { e.kb = f * (o.kb || 170) * (e.fall ? .15 : 1); if (e.fall) { e.vy = Math.min(e.vy, o.hold ? -105 : -170); e.hang = o.hold ? .22 : .14; } }
    return;
  }
  const airb = e.air; if (e.state !== 'walk') { e.state = 'walk'; e.t = 0; }
  if (o.launch) { if (!airb && !P.lbl && o.m) { P.lbl = true; pop(e.x, e.y - 196, 'LANZADO', '#bfe8ff', 13, 1); sfx.launch(); } e.air = true; e.bnc = 0; e.apex = 1; e.hang = 0; e.slam = 0; e.down = 0; e.vy = -o.launch * (1 - Math.min(.3, e.jug * .05)); e.kb = f * 26; e.vr = f * 3; e.jug++; }
  else if (o.slam) { if (airb) { e.vy = 1350; e.kb = f * 50; e.slam = 1; e.bnc = 0; e.hang = 0; e.apex = 0; } else { e.air = true; e.bnc = 1; e.vy = -470; e.kb = f * 70; e.vr = f * 5; e.down = 0; e.jug++; } }
  else if (o.far) { e.air = true; e.bnc = 0; e.hang = 0; e.apex = 0; e.down = 0; e.vy = airb ? -260 : -380; e.kb = f * o.far; e.vr = f * 7; }
  else if (airb) { if (o.hold) { e.vy = -105; e.hang = .22; e.kb = f * 12; } else { e.vy = -Math.max(120, 290 - e.jug * 24); e.hang = .15; e.kb = f * 20; } e.apex = 0; e.vr = f * 2.4; e.jug++; }
  else if (e.down > 0) { e.down = Math.max(e.down, .4); e.kb = f * 60; }
  else e.kb = f * (o.kb || 170);
  e.stun = st;
}
function strike(e, base, o) {
  o = o || {}; if (e.dead || (e.isBoss && e.st === 'dead')) return;
  let d = base * P.dmgMul * (1 + .15 * (P.wl - 1)), back = false;
  if (e.isBoss && e.kind === 1 && e.st !== 'down') { if (G.t - (e.pressT || -9) > 2.2) e.pressN = 0; e.pressN = (e.pressN | 0) + 1; e.pressT = G.t; } const r = erect(e), side = Math.sign(P.x - e.x) || 1, big = !!o.big;
  // escudero: de frente solo lo abre un golpe pesado; los ligeros rebotan (hay que rodearlo o romperle el escudo)
  if (e.shield && !o.noBack && side === e.face && !isAirb(e) && !(e.down > 0) && !(e.stun > 0)) { const hx = e.x + e.face * 34, hy = e.y - 76;
    if (!big) { sparks(hx, hy, 7, '#ffe9b0', 360); addFx({ type: 'ring', x: hx, y: hy, r0: 6, r1: 40, col: '255,240,210', dur: .16, lw: 4 }); sfx.parry(); e.flash = .05; e.kb = -e.face * 50; G.hitstop = Math.max(G.hitstop, .03); if (G.t - (e.blkT || -9) > 1.2) { e.blkT = G.t; pop(hx, hy - 40, 'BLOQUEA', '#e8dcc0', 13, 1); } return; }
    e.shield = 0; e.stun = 1.2; sfx.slam(); sparks(hx, hy, 20, '#d8b070', 560); pop(hx, hy - 44, 'ESCUDO ROTO', '#ffe070', 13, 1); for (let i = 0; i < 6; i++) parts.push({ type: 'glow', x: hx, y: hy, vx: (Math.random() - .3) * e.face * -420, vy: -200 - Math.random() * 300, life: .6, max: .6, col: '150,104,58', g: 1400, s: 4 + Math.random() * 4 }); }
  if (!o.noBack && e.type !== 'wisp' && !e.totem && side === -e.face && !isAirb(e) && !(e.down > 0)) { back = true; d *= 1.5; }
  if (e.isBoss && e.st === 'down') d *= 1.5;
  if (P.keen > 0) { P.keen = 0; d *= 1.7; pop(e.x, r.y0 - 20, 'CRÍTICO', '#a8f0ff', 13, 1); G.hitstop = Math.max(G.hitstop, .07); }
  d = Math.round(d * (.9 + Math.random() * .2)); e.hp -= d; e.flash = o.m === 14 ? .05 : .12; if (o.hold && !e.isBoss && e.hp < 1) e.hp = 1;
  P.combo++; P.comboT = 2.4; P.best = Math.max(P.best, P.combo); P.fury = Math.min(100, P.fury + (o.fury === undefined ? 4 : o.fury) * P.furyMul);
  const hx = clamp(o.hx === undefined ? P.x + P.face * 70 : o.hx, r.x0 + 20, r.x1 - 20), hy = clamp(o.hy === undefined ? P.y - 80 : o.hy, r.y0 + 20, r.y1 - 10);
  pop(hx + (Math.random() - .5) * 40, hy - 30, '' + d, big ? '#ffe070' : back ? '#ff8a6a' : '#ffffff', big ? 34 : back ? 26 : 21);
  if (back && !o.quiet) pop(hx, hy - 64, 'POR LA ESPALDA', '#9fd8ff', 13, 1);
  const light = o.m && !big;
  sparks(hx, hy, big ? 18 : light ? 6 : 9, big ? '#ffe9a0' : light ? '#c8fff6' : '#ffffff', big ? 620 : 420); addFx({ type: 'ring', x: hx, y: hy, r0: 6, r1: big ? 120 : light ? 44 : 56, col: big ? '255,240,200' : '255,255,255', dur: .18, lw: big ? 8 : 4 });
  if (big && o.m) addFx({ type: 'flare', x: hx, y: hy, col: o.gold ? '255,214,120' : '255,244,214', dur: .2, s: o.gold ? 150 : 100 });
  G.hitstop = Math.max(G.hitstop, o.hs === undefined ? (big ? .12 : .05) : o.hs); G.shake = Math.max(G.shake, o.sh === undefined ? (big ? 14 : 5) : o.sh);
  if (o.m === 14) sfx.spiral(o.hk); else if (o.m === 15) sfx.spike(e.isBoss); else if (light) sfx.cut(o.m); else if (o.m) sfx.smash(e.isBoss); else sfx.hit(big || e.isBoss);
  if (e.isBoss) { if (e.st !== 'down') { e.post += (o.post === undefined ? 5 : o.post) * (back ? 1.5 : 1); if (e.post >= 100) bossDown(e); } glows(hx, hy, 4, WOLVES[e.kind].fx, 160, .6); }
  else react(e, o);
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  if (e.isBoss) { e.st = 'dead'; e.t = 0; G.slow = 1.6; G.shake = 22; G.white = .7; haz = []; projs = projs.filter(p => p.type === 'moon' || p.type === 'shock'); sfx.howl(true); sfx.win(); setMusic('off'); pop(e.x, e.y - 330 * e.S, 'VENCIDO', '#ffe9a0', 27, 1); P.anima += 300 + e.kind * 200; dust(e.x, GY, 22, 520, 0, 2); return; }
  e.dead = true; e.t = 0; P.anima += e.type === 'wisp' ? 12 : 18; glows(e.x, e.y - (e.type === 'wisp' ? 0 : 80), 16, '120,255,225', 220, 1); leaves(e.x, e.y - 40, 14, 380); if (e.type === 'wisp') dust(e.x, e.y + 10, 5, 130, 0, 1); else dust(e.x, GY, 9, 230, 0, 1.2); sfx.shard();
}
// el enemigo estrellado por el remate aéreo toca el suelo: cráter, onda que alcanza a los que están cerca, gran pausa y temblor
// hoyo en el suelo que deja un golpe fuerte: se queda todo el acto (como mucho 14; un golpe encima de otro lo reemplaza)
function pit(x, r, cut) { for (const d of decals) if (d.pit && d.out === undefined && Math.abs(d.x - x) < (d.r + r) * .7) { d.out = d.t; } decals.push({ pit: 1, cut: cut ? P.face : 0, x, t: 0, dur: 1e9, r, seed: Math.random() * 99 }); let n = 0; for (let i = decals.length - 1; i >= 0; i--) if (decals[i].pit && decals[i].out === undefined && ++n > 14) decals[i].out = decals[i].t; }
function crater(e) {
  const x = e.x; e.slam = 0; G.hitstop = Math.max(G.hitstop, .09); G.shake = Math.max(G.shake, 19); sfx.crater();
  dust(x - 22, GY, 9, 560, -1, 1.6); dust(x + 22, GY, 9, 560, 1, 1.6); leaves(x, GY, 26, 580); sparks(x, GY - 8, 16, '#ffe2a0', 640);
  addFx({ type: 'ring', x, y: GY - 4, r0: 18, r1: 220, col: '255,226,160', dur: .36, lw: 9, flat: .26 }); addFx({ type: 'ring', x, y: GY - 4, r0: 8, r1: 124, col: '255,255,255', dur: .22, lw: 5, flat: .26 }); addFx({ type: 'flare', x, y: GY - 14, col: '255,236,190', dur: .24, s: 170 });
  decals.push({ x, t: 0, dur: 3.4, r: 98, seed: Math.random() * 99 });
  pop(x, GY - 178, 'ESTRELLADO', '#ffd070', 13, 1);
  if (!e.dead) { const d = Math.round(14 * P.dmgMul); e.hp -= d; e.flash = .12; pop(x + 10, GY - 128, '' + d, '#ffe070', 30); P.combo++; P.comboT = 2.4; P.best = Math.max(P.best, P.combo); if (e.hp <= 0) kill(e); }
  for (const q of enemies) if (q !== e && !q.dead && q.spawnT <= 0 && !(q.carry > 0) && Math.abs(q.x - x) < 185 && q.y > GY - 70) strike(q, 10, { noBack: 1, fury: 1, hx: q.x, hy: GY - 50, far: 240, dirX: Math.sign(q.x - x) || 1, hs: 0, sh: 0 });
  if (boss && boss.st !== 'dead' && boss.st !== 'intro' && Math.abs(boss.x - x) < 178 * boss.S + 110 && boss.y >= GY) strike(boss, 10, { noBack: 1, fury: 1, post: 5, hx: x, hy: GY - 40, hs: 0, sh: 0 });
}
function hurtPlayer(dmg, srcX, o) {
  o = o || {};
  // ESQUIVA PERFECTA: atravesar un golpe con el impulso justo cuando iba a dar -> tiempo lento, impulso disponible de nuevo y el próximo golpe es crítico
  if (P.state === 'dash' && P.st_t < .3 && G.mode === 'play' && !(P.pdCd > 0) && !(P.solar > 0)) { P.pdCd = .7; P.keen = 4; P.rep = 0; P.dashCd = 0; P.airDash = false; P.inv = Math.max(P.inv, .4); G.slow = Math.max(G.slow, .32); P.fury = Math.min(100, P.fury + 14 * P.furyMul); sfx.parry(); pop(P.x, P.y - 170, 'ESQUIVA PERFECTA', '#a8f0ff', 13, 1); addFx({ type: 'ring', x: P.x, y: P.y - 80, r0: 20, r1: 190, col: '168,240,255', dur: .3, lw: 6 }); glows(P.x, P.y - 80, 12, '168,240,255', 260, .5); return null; }
  if (P.inv > 0 || P.state === 'dead' || G.mode !== 'play') return null;
  const facing = Math.sign(srcX - P.x) === P.face || Math.abs(srcX - P.x) < 12;
  if (P.state === 'guard' && !o.unblock && facing) {
    if (P.st_t <= P.parryWin) {
      G.slow = .5; G.hitstop = .1; G.shake = 10; P.counterT = 1.5; P.fury = Math.min(100, P.fury + 25 * P.furyMul); P.inv = .45; sfx.parry();
      pop(P.x, P.y - 170, 'PARADA PERFECTA', '#ffe9a0', 14, 1); sparks(P.x + P.face * 40, P.y - 80, 22, '#fff2b8', 700); addFx({ type: 'ring', x: P.x + P.face * 40, y: P.y - 80, r0: 10, r1: 170, col: '255,236,170', dur: .3, lw: 9 }); addFx({ type: 'flare', x: P.x + P.face * 40, y: P.y - 80, col: '255,244,200', dur: .3, s: 120 });
      if (o.src && o.src.isBoss && o.src.st !== 'down') { o.src.post += 30; if (o.src.post >= 100) bossDown(o.src); }
      if (o.src && !o.src.isBoss) o.src.stun = 1.6;
      return 'parry';
    }
    P.hp -= Math.ceil(dmg * .25); P.vx = -P.face * 300; sfx.block(); sparks(P.x + P.face * 34, P.y - 80, 8, '#bfe8ff', 300); if (P.hp <= 0) die(); return 'block';
  }
  P.hp -= dmg; P.inv = .95; P.vx = (Math.sign(P.x - srcX) || -P.face) * 440; P.vy = -400; P.onG = false; pset('hurt'); P.combo = 0; P.counterT = 0; P.solar = 0;
  G.shake = Math.max(G.shake, 12); G.red = .5; G.hitstop = .06; sfx.hurt(); sparks(P.x, P.y - 70, 12, '#ff7a6a', 380);
  if (P.hp <= 0) die(); return 'hit';
}
function die() { P.hp = 0; pset('dead'); G.slow = 1; G.deaths++; G.mode = 'dead'; G.deadT = 0; setMusic('off'); }

function updatePlayer(dt) {
  P.time += dt; P.st_t += dt; P.inv -= dt; P.dashCd -= dt; P.pdCd -= dt; P.keen -= dt; P.counterT -= dt; P.comboT -= dt; P.since += dt; P.jumpT += dt; if (P.comboT <= 0) P.combo = 0;
  P.dhp = P.dhp > P.hp ? Math.max(P.hp, P.dhp - 60 * dt) : P.hp;
  if (P.turnT > 0) P.turnT = Math.max(0, P.turnT - dt);
  const s = P.state, dir = (K.R ? 1 : 0) - (K.L ? 1 : 0), free = s === 'idle' || s === 'run' || s === 'jump' || s === 'fall', up = !!(K.J || K.U);
  if (s !== 'charge' && !(s === 'atk' && P.atkN === 8)) P.chargeT = 0;
  const tryDash = b => { if (P.dashCd <= 0 && (P.onG || !P.airDash) && took('X', b)) { if (dir) P.face = dir; pset('dash'); P.solar = 0; P.vx = P.face * 940; P.vy = 0; P.inv = Math.max(P.inv, .26); P.dashCd = .5; if (!P.onG) P.airDash = true; sfx.dash(); if (P.onG) { leaves(P.x, P.y, 10, 260, 1); dust(P.x - P.face * 14, GY, 6, 210, -P.face, 1.1); } return true; } return false; };
  // tras el remate aéreo no hay más golpes hasta aterrizar: la pulsación no se gasta y sale al tocar el suelo
  const tryAtk = b => { if (!P.onG && P.afUsed && !K.D) return false; if (took('H', b || BUF) && doHeavy(up)) return true; if (took('A', b || BUF) && doLight(up)) return true; return false; };
  const has = k => KP[k] !== undefined && G.rt - KP[k] <= .16;
  if (s === 'dead') { P.vx *= .92; }
  else if (free) {
    // arranca y frena con rampa; al invertir el sentido derrapa un instante (frenada más fuerte) en vez de girar en seco
    { const rev = dir && P.vx * dir < -40; P.vx = appr(P.vx, dir * 390, dt * (P.onG ? (rev ? 6400 : dir ? 3400 : 3900) : (rev ? 3400 : 2500))); if (rev && P.onG && Math.random() < dt * 40) dust(P.x + Math.sign(P.vx) * 16, GY, 1, 110, Math.sign(P.vx), .7); }
    if (dir) { if (dir !== P.face && P.onG) P.turnT = (P.turnT > 0 ? Math.max(0, TURN_T - P.turnT) : TURN_T) + dt; P.face = dir; }
    // ↑ + pesado = lanzador directo; ↑ + ligero = espiral ascendente directa (también si el salto acaba de despegar)
    const early = P.onG || (P.jumpT < .12 && P.jumps === 1);
    if (has('H') && up && P.counterT <= 0 && early) { delete KP.H; delete KP.J; startMove(7); }
    else if (has('A') && up && P.counterT <= 0 && early && !P.rsUsed) { delete KP.A; delete KP.J; startMove(14); }
    else if (took('J')) { if (P.onG) { P.vy = -830; P.onG = false; P.jumps = 1; P.jumpT = 0; P.airN = 0; sfx.jump(); leaves(P.x, P.y, 6, 200, 1); dust(P.x, GY, 3, 120, 0, .9); } else if (P.jumps < 2) { P.vy = -740; P.jumps = 2; P.airN = 0; sfx.jump(); addFx({ type: 'ring', x: P.x, y: P.y, r0: 6, r1: 60, col: '160,240,255', dur: .25, lw: 4 }); } }
    if (P.state === s) {
      if (tryDash()) { } else if (tryAtk()) { }
      else if (took('G', .1)) { pset('guard'); }
      else if (took('S1')) skill(0); else if (took('S2')) skill(1); else if (took('S3')) skill(2);
      else if (took('Q1', .3)) abil(0); else if (took('Q2', .3)) abil(1);
      if (took('P')) { if (P.pot > 0 && P.hp < P.max) { P.pot--; P.hp = Math.min(P.max, P.hp + 90); sfx.heal(); glows(P.x, P.y - 60, 26, '140,255,190', 160, 1.1); pop(P.x, P.y - 150, '+90', '#9fffc0', 22); } }
    }
    if (P.state === s) { const ns = P.onG ? (Math.abs(P.vx) > 40 ? 'run' : 'idle') : (P.vy < 0 ? 'jump' : 'fall'); if (ns !== s) { if (ns === 'run' && s === 'idle' && P.st_t > .25) P.runT = .035; const brk = ns === 'idle' && s === 'run' && P.st_t > .18; pset(ns); P.stopV = brk ? 1 : 0; } }
    if (P.state === 'run') { P.runT += dt * clamp(Math.abs(P.vx) / 390, .45, 1.1); { const sn = Math.floor(P.runT * 13 / Math.PI + .5); if (sn !== P.stepN) { P.stepN = sn; sfx.step(TH.id); } } if (Math.random() < dt * 9) leaves(P.x - P.face * 10, P.y, 1, 150, 1); if (Math.random() < dt * 8) dust(P.x - P.face * 14, GY, 1, 70, -P.face, .6); }
  }
  else if (s === 'guard') { if (P.onG) P.vx = appr(P.vx, 0, dt * 3000); if (tryDash()) { } else if (tryAtk()) { } else if (!K.G && P.st_t > .18) pset('idle'); }
  else if (s === 'charge') {
    // mantiene pesado: no se mueve (sí puede girarse), la energía se junta en el espadón; al soltar: tajo (toque corto) o golpe cargado
    P.vx = appr(P.vx, 0, dt * 3000); if (dir) P.face = dir; P.chargeT = Math.min(1, P.chargeT + dt); const k = P.chargeT, cx = P.x + P.face * 6, cy = P.y - 80, col = k >= 1 ? '255,214,120' : k >= CHG_MIN ? '255,238,196' : '150,235,255';
    if (Math.random() < dt * (26 + 60 * k)) { const a = Math.random() * TAU, r = 80 + Math.random() * 80; parts.push({ type: 'glow', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * .8, vx: -Math.cos(a) * r * 3.1, vy: -Math.sin(a) * r * 2.5, life: .3, max: .3, col, g: 0, s: 2.2 + Math.random() * 3 }); }
    if (k >= .14 && !P.cSnd) { P.cSnd = true; sfx.charge(); }
    if (k >= CHG_MIN && !P.cRdy) { P.cRdy = true; addFx({ type: 'ring', x: cx, y: cy, r0: 84, r1: 14, col: '255,244,214', dur: .2, lw: 5 }); sfx.ui(); }
    if (k >= CHG_MIN && Math.random() < dt * 14) dust(P.x + (Math.random() - .5) * 80, GY, 1, 90, 0, .8);
    if (k >= 1 && !P.cFull) { P.cFull = true; G.shake = Math.max(G.shake, 7); sfx.chargeFull(); pop(P.x, P.y - 176, 'CARGA COMPLETA', '#ffe070', 13, 1); addFx({ type: 'flare', x: cx, y: cy, col: '255,220,130', dur: .35, s: 150 }); addFx({ type: 'ring', x: P.x, y: GY - 4, r0: 20, r1: 160, col: '255,220,130', dur: .3, lw: 6, flat: .25 }); leaves(P.x, GY, 12, 300, 1); }
    if (P.cFull) G.shake = Math.max(G.shake, 1.6);
    if (!P.onG) pset('fall');
    else if (tryDash()) { } else if (took('G', .1)) pset('guard');
    else if (took('A')) doLight(up);
    else if (took('J')) startMove(7);
    else if (!K.H) { if (k >= CHG_MIN) startMove(8, { k: (k - CHG_MIN) / (1 - CHG_MIN) }); else startMove(5, { t0: Math.min(k, .12) }); }
    else took('H');
  }
  else if (s === 'dash') {
    const dur = P.solar > 0 ? .4 : .22;
    if (P.solar > 0) { P.vx = P.face * 1350; P.inv = Math.max(P.inv, .1); for (const e of targets()) if (!P.atkHit.has(e) && overlap({ x0: P.x - 60, x1: P.x + 60, y0: P.y - 130, y1: P.y }, erect(e))) { P.atkHit.add(e); strike(e, 62, { big: 1, post: 22, fury: 0, noBack: 1, hx: e.x, far: 380 }); } for (let i = 0; i < 3; i++) parts.push({ type: 'glow', x: P.x - P.face * Math.random() * 60, y: P.y - Math.random() * 110, vx: -P.face * 80, vy: -90 * Math.random(), life: .5, max: .5, col: '255,170,70', g: -200, s: 5 + Math.random() * 7 }); }
    else P.vx = P.face * lerp(940, 420, P.st_t / dur);
    P.vy = 0; if (Math.random() < .7) addFx({ type: 'streak', x: P.x, y: P.y, face: P.face, dur: .22, solar: P.solar > 0 });
    if (P.st_t >= dur) { P.solar = 0; P.vx = P.face * 240; pset(P.onG ? 'idle' : 'fall'); }
    else if (!(P.solar > 0) && P.st_t >= .13) { if (tryAtk()) { } else if (P.onG && took('J')) { P.vx = P.face * 430; P.vy = -830; P.onG = false; P.jumps = 1; P.jumpT = 0; P.airN = 0; pset('jump'); sfx.jump(); dust(P.x, GY, 3, 120, 0, .9); } }
  }
  else if (s === 'hurt') { if (P.st_t > .34) { for (const k of ['A', 'H', 'X']) if (KP[k] !== undefined && G.rt - KP[k] <= .5) KP[k] = G.rt; pset(P.onG ? 'idle' : 'fall'); } }   // lo pulsado mientras estaba herida sale al recuperarse
  else if (s === 'cast') {
    P.vx = appr(P.vx, 0, dt * 3000);
    if (!P.castDone && P.st_t > .16) { P.castDone = true; G.shake = 8; const z = { x0: Math.min(P.x, P.x + P.face * 480), x1: Math.max(P.x, P.x + P.face * 480), y0: P.y - 240, y1: P.y + 10 }; for (const e of targets()) if (overlap(z, erect(e))) { strike(e, 30, { post: 34, fury: 0, noBack: 1, stun: 2.6, kb: 20, hx: e.x }); if (e.isBoss && e.st !== 'down' && e.st !== 'dead' && e.y >= GY) { e.bind = 1.4; } } }
    if (P.st_t > .42) pset(P.onG ? 'idle' : 'fall'); else if (P.castDone && P.st_t > .27 && (tryDash(.3) || tryAtk(.4))) { }
  }
  else if (s === 'atk') {
    const n = P.atkN, m = MOVES[n], u = P.st_t / P.atkDur, a0 = m.hit[0], a1 = m.hit[1], c = CAN[n]; P.since = 0; P.lastN = n;
    if (m.air) {
      if (n === 12) { if (!P.plunged) P.vx = 0; }
      else if (n === 14) {
        // espiral ascendente: sube girando (la física le da gravedad suave), deja un tirabuzón de aros y chispas
        P.vx = appr(P.vx, dir * 210, dt * 1500); P.glide = .5;
        P.whT = (P.whT || 0) - dt; if (P.whT <= 0) { P.whT = .075; addFx({ type: 'ring', x: P.x, y: P.y - 26, r0: 30, r1: 74, col: '170,240,255', dur: .24, lw: 3.5, flat: .3 }); }
        for (let i = 0; i < 2; i++) { const a = G.t * 26 + i * Math.PI; parts.push({ type: 'glow', x: P.x + Math.cos(a) * 52, y: P.y - 70 + Math.sin(a) * 30, vx: -Math.sin(a) * 160, vy: 150, life: .26, max: .26, col: '150,235,255', g: 0, s: 2 + Math.random() * 2.5 }); }
      }
      else if (n === 15) {
        // remate aéreo: se queda suspendida mientras da la voltereta y baja con el tajo
        P.vx = appr(P.vx, dir * 150, dt * 1500); P.glide = .6;
        if (u < a0) P.vy = appr(P.vy, -46, dt * 2600); else if (!P.impDone) { P.impDone = true; P.vy = Math.max(P.vy, 360); }
      }
      else { P.vy = Math.min(P.vy, 70); P.vx = appr(P.vx, dir * 220, dt * 1500); P.glide = .4; }   // los cortes aéreos la sostienen un momento en el aire
    }
    else {
      if (P.onG) P.vx *= Math.pow(.0008, dt);
      // el espadón se arma primero y el paso llega justo antes del golpe
      if (!P.lunged && P.st_t >= a0 * m.dur - .1) { P.lunged = true; P.vx = P.face * stepV(m); if (n !== 8) sfx.heavy(n); if (P.onG) dust(P.x - P.face * 20, GY, 5, 220, -P.face, 1.1); }
    }
    if (u >= a0 && !P.arcDone && n !== 12 && n !== 14) {
      P.arcDone = true; const gold = n === 13 || (n === 8 && P.atkK >= 1);

      if (n === 3 || n === 18) addFx({ type: 'lance', x: P.x + P.face * (n === 18 ? 150 : 110), y: P.y - 84, len: n === 18 ? 560 : 300, rot: P.face * .1, dur: n === 18 ? .34 : .2, w: n === 18 ? 9 : 5 });
      if (n >= 16) { pop(P.x, P.y - 190, n === 16 ? 'LUNA DE JADE' : n === 17 ? 'MARTILLO DE THOR' : 'FILO DE LUZ', '#9ff4e4', 14, 1); if (n === 16) { G.shake = 9; addFx({ type: 'lance', x: P.x + P.face * 60, y: P.y - 70, len: 620, rot: 0, dur: .3, w: 8 }); } }
      if (P.onG) { if (n === 3 || n === 4) dust(P.x + P.face * 30, GY, 4, 200, P.face, 1); else if (n === 5) dust(P.x + P.face * 50, GY, 8, 320, P.face, 1.2); else if (n === 7) { dust(P.x + P.face * 40, GY, 6, 240, P.face, 1.1); leaves(P.x + P.face * 50, GY, 10, 420, 1); } else if (n === 13) dust(P.x + P.face * 30, GY, 10, 330, P.face, 1.15); }
      if (n === 13) { pop(P.x, P.y - 190, 'CONTRAGOLPE DE TÝR', '#ffe070', 15, 1); G.shake = 10; }
      if (n === 8) { G.shake = Math.max(G.shake, 7 + 7 * P.atkK); if (gold) pop(P.x, P.y - 190, 'GOLPE CARGADO', '#ffe070', 14, 1); }
      if (n === 15) G.shake = Math.max(G.shake, 6);
    }
    // 6 y 8 terminan clavando el espadón en el suelo
    if ((n === 6 || n === 8 || n === 17) && !P.impDone && u >= a0 + (a1 - a0) * .62 && P.onG) {
      P.impDone = true; const ix = P.x + P.face * m.reach * (n === 8 ? .6 : .74), kk = n === 8 ? .6 + .6 * P.atkK : 1; pit(ix, n === 17 ? 62 : n === 6 ? 42 : 40 + 22 * P.atkK, 1); G.shake = Math.max(G.shake, 9 * kk); sfx.slam(); dust(ix, GY, 12, 380 * kk, 0, 1.4); leaves(ix, GY, 16, 420 * kk);
      addFx({ type: 'ring', x: ix, y: GY - 4, r0: 14, r1: 130 * kk, col: n === 8 && P.atkK >= 1 ? '255,214,120' : '255,236,190', dur: .26, lw: 6, flat: .28 });
      if (n === 17 || (n === 8 && P.atkK >= 1)) projs.push({ type: 'shock', x: ix, y: GY, vx: P.face * 1000, vy: 0, life: .52, hit: new Set(), dmg: 22 });
    }
    if (u >= a0 && u <= a1 && !P.plunged) {
      // movimientos de varios impactos (hits): la ventana se reparte en tramos y cada tramo puede volver a golpear a cada enemigo
      if (m.hits > 1) { const k = Math.min(m.hits - 1, Math.floor((u - a0) / (a1 - a0) * m.hits)); if (k !== P.hitK) { P.hitK = k; P.atkHit = new Set(); sfx.light(k); } }
      const hb = moveBox(n);
      for (const e of targets()) if (!P.atkHit.has(e) && overlap(hb, erect(e))) { P.atkHit.add(e); moveHit(e, n); if (m.air && n !== 12 && n !== 14 && n !== 15) P.vy = Math.min(P.vy, -130); }
      for (const pr of projs) if (pr.type === 'orb' && !pr.ref && pr.x > hb.x0 && pr.x < hb.x1 && pr.y > hb.y0 && pr.y < hb.y1) { pr.ref = true; pr.vx = P.face * 700; pr.vy = -40; sfx.block(); sparks(pr.x, pr.y, 8, '#fff', 300); }
    }
    // entrada en espera: el último botón pulsado sale en cuanto el movimiento lo permite (U delante = con ↑)
    // entradas en espera: cola de hasta 3 pulsaciones (U delante = con ↑) que van saliendo en orden en cuanto cada movimiento lo permite; machacar botones no pierde golpes
    { const q = took('H', .3) ? (up ? 'UH' : 'H') : took('A', .3) ? (up ? 'UA' : 'A') : null, Q = P.q || (P.q = []); while (Q.length && G.rt - Q[0].t > .85) Q.shift();
      if (q) { if (Q.length >= 3) Q[2] = { k: q, t: G.rt }; else Q.push({ k: q, t: G.rt }); } P.buf = Q.length ? Q[0].k : null; }
    const bl = P.buf ? P.buf[P.buf.length - 1] === 'A' : false, bu = P.buf ? P.buf[0] === 'U' : false, riseOk = n === 7 && P.hitAny && u >= RISE_U;
    const useBuf = () => { P.q.shift(); P.buf = null; return bl ? doLight(bu) : doHeavy(bu); };
    if (n === 12) {
      if (P.onG && !P.plunged) { P.plunged = true; pit(P.x + P.face * 34, 40, 1); P.atkDur = P.st_t + .24; G.shake = 13; sfx.thud(); leaves(P.x, P.y, 34, 520); dust(P.x, GY, 16, 460, 0, 1.5); addFx({ type: 'ring', x: P.x, y: P.y - 6, r0: 20, r1: 190, col: '255,230,160', dur: .3, lw: 8, flat: .3 });
        for (const e of targets()) if (Math.abs(e.x - P.x) < 170 + (e.isBoss ? 150 * e.S : 0) && e.y > GY - 120 && (e.isBoss || !P.atkHit.has(e))) strike(e, m.dmg * staleK(), { big: 1, post: m.post, fury: 2, hx: e.x, hy: P.y - 40, m: 12, far: 250, dirX: Math.sign(e.x - P.x) || P.face, hs: .1, sh: 12 }); }
      else if (P.plunged && P.st_t >= P.atkDur - .12) { if (tryDash(.3)) { } else if (P.buf) useBuf(); }
    }
    // tras el lanzador que conectó: cualquier botón de ataque en espera la hace despegar en espiral con el enemigo
    else if (riseOk && P.buf) useBuf();
    // ...o salto para seguirlo a mano (pulsando salto, o manteniendo ↑ si el golpe conectó)
    else if (n === 7 && P.onG && (P.hitAny ? u >= a1 - .06 : u >= a1) && (took('J', .3) || (P.hitAny && up && u >= a1))) { P.vy = -960; P.onG = false; P.jumps = 1; P.jumpT = 9; P.airN = 0; pset('jump'); sfx.jump(); leaves(P.x, P.y, 6, 220, 1); dust(P.x, GY, 4, 150, 0, 1); addFx({ type: 'ring', x: P.x, y: P.y, r0: 6, r1: 70, col: '190,235,255', dur: .25, lw: 4, flat: .3 }); }
    else if ((u >= c[2] || ((n === 5 || n === 6 || n === 7) && u < a0 * .5)) && tryDash(.3)) { }   // la esquiva corta la recuperación y también el arranque del espadón, antes de comprometer el tajo
    else if (u >= c[3] && P.onG && took('G', .1)) pset('guard');
    else if (P.buf && u >= c[bl ? 0 : 1]) useBuf();
    if (P.state === 'atk' && P.st_t >= P.atkDur) pset(P.onG ? 'idle' : 'fall');
  }
  // física
  { const at = P.state === 'atk' ? P.atkN : 0; P.glide -= dt;
    // gravedad: nula en la esquiva, suave mientras sube en espiral, baja con el remate y un rato después de cada golpe aéreo (cae planeando, sin desplomarse)
    const g = P.state === 'dash' ? 0 : at === 14 ? P.rsG : at === 15 ? (P.impDone ? 1500 : 2500) : P.glide > 0 && !P.onG && at !== 12 && P.state !== 'hurt' && P.vy > -260 ? 1500 : 2500;
    P.vy += g * dt; if ((at === 15 || (P.glide > 0 && at !== 12)) && P.vy > 760) P.vy = 760;
    if (GY - P.y > ALT_MAX + 50 && P.vy < 0) P.vy *= Math.pow(.0004, dt);   // techo blando: no se sale del cuadro
  }
  P.x += P.vx * dt; P.y += P.vy * dt;
  if (P.y >= GY && !overVoid()) { if (!P.onG && P.vy > 300 && P.state !== 'dead') { leaves(P.x, GY, 8, 220, 1); dust(P.x, GY, 7, 210, 0, 1); } if (!P.onG && P.vy > 300) P.landT = .14; P.y = GY; P.vy = 0; P.onG = true; P.jumps = 0; P.airDash = false; P.airN = 0; P.rsUsed = P.afUsed = P.rising = false; P.glide = 0; if (P.state === 'fall' || P.state === 'jump' || (P.state === 'atk' && MOVES[P.atkN].air && P.atkN !== 12)) pset('idle'); } else P.onG = false;
  const a = Math.max(G.lock ? G.lock[0] : 0, G.minX || 0), b = G.lock ? G.lock[1] : G.L; P.x = clamp(P.x, a + 34, b - 34);
  P.landT -= dt; const po = P.poS = blendPose(P.poS, heroPose(P), 1 - Math.exp(-dt * (P.state === 'atk' ? 46 : 26)));
  // media vuelta: el cuerpo ya mira al nuevo lado pero de canto, y se abre hasta el perfil en un instante (pivota sobre su eje en vez de invertirse plano)
  // (sigue mirando al lado viejo mientras se estrecha, cruza cuando está de canto y se abre ya mirando al nuevo: sin salto)
  if (P.turnT > 0 && (P.state === 'idle' || P.state === 'run')) { const c = -Math.cos(Math.PI * (1 - clamp(P.turnT / TURN_T, 0, 1))); po.yw = .001; po.yb = (c < 0 ? -1 : 1) * (YBT + (1 - YBT) * Math.abs(c)); } else if (!(P.state === 'atk')) { po.yw = 0; po.yb = 1; }
  const wd = heroWorld(P, po); P.po = po;
  // capa, bufanda y trenza: caen por su peso, se inclinan al correr, se quedan atrás al arrancar o golpear y giran con el cuerpo en la media vuelta (heroChains, en hero_rig.js);
  // vuelan de verdad únicamente con ventisca (subida del acto III)
  const storm = TH && TH.id === 2 ? 70 + 45 * Math.sin(G.t * .9) + 25 * Math.sin(G.t * 4.1) : 0;
  heroChains(P, po, wd, dt, storm, G.t);
  // estela: muestrea la hoja activa (y la de la otra mano si el rig la da) varias veces por cuadro alrededor de la ventana de golpe
  if (P.state === 'atk' && P.atkN !== 12) {
    const m = MOVES[P.atkN], u = P.st_t / P.atkDur;
    if (u > m.hit[0] - .16 && u < m.hit[1] + .14) { const st = P.st_t, kind = P.atkN === 13 || (P.atkN === 8 && P.atkK >= 1) ? 2 : m.w === 'heavy' ? 1 : 0, life = kind ? .15 : .12, sg = P.trailSeg;
      const tp = (h, t, w) => ({ b: [lerp(h[0], t[0], .28), lerp(h[1], t[1], .28)], t, h, a: Math.atan2(t[1] - h[1], (t[0] - h[0]) * P.face), f: P.face, life, l0: life, kind, sg, sc: w.scale || 1, lt: w.light === undefined ? !kind : w.light });
      for (let q = 1; q <= 4; q++) { P.st_t = st - dt * (1 - q / 4); const w = heroWorld(P, heroPose(P)); if (w.base && w.tip) P.trail.push(tp(w.base, w.tip, w)); if (w.base2 && w.tip2) P.trail2.push(tp(w.base2, w.tip2, w)); } P.st_t = st; }
  }
  for (const t of P.trail) t.life -= dt; for (const t of P.trail2) t.life -= dt; P.trail = P.trail.filter(t => t.life > 0); P.trail2 = P.trail2.filter(t => t.life > 0);
}

/* ---------- enemigos menores ---------- */
// brasa: corre hacia la heroína, se enciende y estalla; daña a todo lo que tenga cerca (también a otros enemigos)
function explode(e) {
  const x = e.x; sfx.crater(); G.shake = Math.max(G.shake, 14); addFx({ type: 'flare', x, y: GY - 70, col: '255,170,70', dur: .4, s: 300 }); for (const r of [190, 120]) addFx({ type: 'ring', x, y: GY - 6, r0: 20, r1: r, col: '255,190,90', dur: .34, lw: 10, flat: .3 }); dust(x - 30, GY, 8, 420, -1, 1.5); dust(x + 30, GY, 8, 420, 1, 1.5); sparks(x, GY - 60, 22, '#ffc060', 620); pit(x, 58);
  if (Math.abs(P.x - x) < 165 && P.y > GY - 170) hurtPlayer(20 + G.act * 4, x, { src: e });
  for (const q of enemies) if (q !== e && !q.dead && q.spawnT <= 0 && Math.abs(q.x - x) < 170) { q.hp -= 34; q.flash = .12; q.stun = Math.max(q.stun, .5); q.kb = Math.sign(q.x - x) * 260; if (q.hp <= 0) kill(q); }
  e.hp = 0; kill(e);
}
// agresividad de los draugar (0..1): en el acto I sube con cada encuentro; del acto II en adelante es total. Acorta el aviso del golpe y el descanso, y los hace correr
function windT() { return .64 - .08 * G.act - .07 * (G.ag || 0); }
function spawnEnemy(k, x) {
  const hpM = 1 + G.act * .4 + (G.ag || 0) * .12;
  if (k === 't') { const hp = 130 * hpM; enemies.push({ type: 'draugr', totem: 1, x, y: GY, face: 1, hp, max: hp, state: 'idle', t: 0, stun: 0, kb: 0, seed: Math.random() * 9, spawnT: .6, flash: 0, vy: 0, air: false, down: 0, rot: 0, vr: 0, jug: 0, hang: 0, bnc: 0, apex: 0, slam: 0, lie: 0, carry: 0 }); dust(x, GY, 12, 280, 0, 1.2); return; }
  if (k === 'c') enemies.push({ type: 'wisp', crow: 1, st: 'fly', x, y: GY - 460, face: -1, hp: 30 * hpM, t: Math.random() * 6, stun: 0, kb: 0, cd: 1.2 + Math.random() * 1.6, spawnT: .3, flash: 0, side: x < P.x ? -1 : 1, vy: 0, fall: 0, bnc: 0, hang: 0, carry: 0, slam: 0, dvx: 0, dvy: 0 });
  else if (k === 'v') enemies.push({ type: 'wisp', witch: 1, x, y: GY - 170, face: -1, hp: 58 * hpM, t: Math.random() * 6, stun: 0, kb: 0, cd: 1.8 + Math.random() * 1.2, spawnT: .3, flash: 0, side: x < P.x ? -1 : 1, vy: 0, fall: 0, bnc: 0, hang: 0, carry: 0, slam: 0, cast: 0, tpc: 1.5, blink: 0 });
  else if (k === 'g') enemies.push({ type: 'draugr', golem: 1, x, y: GY, face: x < P.x ? 1 : -1, hp: 210 * hpM, state: 'walk', t: 0, stun: 0, kb: 0, seed: Math.random() * 9, spawnT: .6, flash: 0, vy: 0, air: false, down: 0, rot: 0, vr: 0, jug: 0, hang: 0, bnc: 0, apex: 0, slam: 0, lie: 0, carry: 0 });
  else if (k !== 'w') enemies.push({ type: 'draugr', shield: k === 's' ? 1 : 0, bomb: k === 'b' ? 1 : 0, pup: k === 'h' ? 1 : 0, wk: G.act, bers: k === 'k' ? 1 : 0, spear: k === 'l' ? 1 : 0, cd: .6 + Math.random(), x, y: GY, face: x < P.x ? 1 : -1, hp: (k === 's' ? 92 : k === 'b' ? 30 : k === 'h' ? 34 : k === 'k' ? 104 : k === 'l' ? 50 : 64) * hpM, state: 'walk', t: 0, stun: 0, kb: 0, seed: Math.random() * 9, spawnT: .6, flash: 0, vy: 0, air: false, down: 0, rot: 0, vr: 0, jug: 0, hang: 0, bnc: 0, apex: 0, slam: 0, lie: 0, carry: 0 });
  else enemies.push({ type: 'wisp', x, y: GY - 420, face: -1, hp: 34 * hpM, t: Math.random() * 6, stun: 0, kb: 0, cd: 1.6 + Math.random() * 1.5, spawnT: .3, flash: 0, side: x < P.x ? -1 : 1, vy: 0, fall: 0, bnc: 0, hang: 0, carry: 0, slam: 0 });
  leaves(x, GY, 16, 380, 1); if (k !== 'w' && k !== 'c' && k !== 'v') dust(x, GY, k === 'g' ? 14 : 6, k === 'g' ? 300 : 150, 0, 1.1);
}
function updateEnemies(dt) {
  for (const e of enemies) {
    e.t += dt; e.flash -= dt; if (e.dead) { if (e.air || e.fall) { const gy = e.type === 'wisp' ? GY - 26 : GY; e.vy += 2100 * dt; e.y = Math.min(gy, e.y + e.vy * dt); e.x += e.kb * dt; if (e.vr) e.rot += e.vr * dt; if (e.slam === 2 && e.y >= gy) crater(e); } continue; } if (e.spawnT > 0) { e.spawnT -= dt; continue; }
    if (G.agF !== G.t) { G.agF = G.t; const ei = G.enc ? G.enc.findIndex(q => q.active) : 0; G.ag = clamp(.6 + ei * .48 / Math.max(6, G.enc ? G.enc.length - 1 : 6) + G.act * .28, .6, 1.25); }   // agresividad: sube dentro de cada acto y de un acto a otro
    if (e.golem || e.totem || e.elite) { e.carry = 0; e.air = false; e.y = GY; e.down = 0; if (e.totem) { e.kb = 0; e.stun = 0; } } if (e.crow && e.st !== 'fly' && (e.stun > 0 || e.fall || e.carry > 0)) { e.st = 'fly'; e.cd = 1.6; } if (e.witch) { e.cast = Math.max(0, e.cast - dt); e.blink = Math.max(0, e.blink - dt); e.tpc -= dt; }
    if (e.carry > 0) {
      // enganchado por la espiral ascendente: va delante de ella y un poco más arriba, sube con ella y gira con cada impacto; al acabar la espiral queda flotando
      e.carry -= dt; const k = 1 - Math.exp(-dt * 14), gy = e.type === 'wisp' ? GY - 26 : GY; e.x += (P.x + P.face * 62 - e.x) * k; e.y = Math.min(gy, e.y + 30 * dt, e.y + Math.min(P.vy, 0) * dt * .85 + (P.y - (e.type === 'wisp' ? 104 : 30) - e.y) * k); e.vy = Math.min(P.vy, 0); e.kb = 0; if (e.vr) { e.rot += e.vr * dt; e.vr *= Math.pow(.2, dt); }
      if (G.lock) e.x = clamp(e.x, G.lock[0] + 40, G.lock[1] - 40);
      if (e.carry <= 0 || P.state !== 'atk' || P.atkN !== 14) { e.carry = 0; e.vy = Math.min(e.vy * .5, -(e.rel || 300) * .25); e.hang = .32; e.apex = 0; e.kb = P.face * 12; }
      if (e.type === 'draugr') e.lie = Math.max(0, e.lie - dt * 8); continue;
    }
    const airb = e.air || e.fall; e.x += e.kb * dt; e.kb *= Math.pow(airb ? .3 : .002, dt); if (G.lock) e.x = clamp(e.x, G.lock[0] + 40, G.lock[1] - 40);
    if (e.type === 'draugr') {
      if (e.air) {
        // en el aire: gravedad (cada golpe de malabar pesa más), breve suspensión en lo alto y tras cada golpe aéreo, rebote al caer fuerte y luego derribo
        e.hang -= dt; const pv = e.vy; e.vy += (e.hang > 0 ? 380 : 2100 + Math.min(6, e.jug) * 110) * dt; e.y += e.vy * dt; e.rot += e.vr * dt;
        if (pv < 0 && e.vy >= 0 && e.apex) { e.apex = 0; e.hang = .16; }
        if (e.y >= GY) { e.y = GY; const v = e.vy;
          if (v > 560 && !e.bnc) { e.bnc = 1; e.vy = -v * (e.slam === 2 ? .4 : .34); e.kb *= .55; e.vr *= .6; dust(e.x, GY, 7, 260, 0, 1.2); leaves(e.x, GY, 8, 300, 1); if (e.slam === 2) crater(e); else sfx.slam(); if (e.slam) { e.slam = 0; G.shake = Math.max(G.shake, 8); addFx({ type: 'ring', x: e.x, y: GY - 4, r0: 10, r1: 110, col: '255,236,190', dur: .24, lw: 5, flat: .28 }); } }
          else { e.air = false; e.vy = 0; e.bnc = 0; e.slam = 0; e.down = .62; e.stun = Math.min(e.stun, .3); e.rot = Math.round((e.rot - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; dust(e.x, GY, 4, 160, 0, 1); } }
        e.lie = Math.max(0, e.lie - dt * 8); continue;
      }
      if (e.down > 0) { e.down -= dt; e.lie = Math.min(1, e.lie + dt * 12); if (e.down < .2) { const r0 = Math.round(e.rot / TAU) * TAU; e.rot += (r0 - e.rot) * Math.min(1, dt * 16); e.lie = Math.min(e.lie, Math.max(0, e.down / .2)); } if (e.down <= 0) { e.rot = 0; e.lie = 0; e.jug = 0; e.stun = Math.max(e.stun, .22); e.state = 'walk'; e.t = 0; } continue; }
      e.rot = 0; e.lie = 0;
    } else if (e.fall) {
      // fuego fatuo derribado: cae, rebota y queda aturdido en el suelo
      e.hang = (e.hang || 0) - dt; e.vy += (e.hang > 0 ? 380 : 2100) * dt; e.y += e.vy * dt; const gy = GY - 26;
      if (e.y >= gy) { e.y = gy; if (e.slam === 2) crater(e); if (e.vy > 520 && !e.bnc) { e.bnc = 1; e.vy *= -.3; dust(e.x, GY, 5, 200, 0, 1); sparks(e.x, GY - 10, 8, '#bff', 300); sfx.shard(); } else { e.fall = 0; e.bnc = 0; e.vy = 0; e.stun = Math.max(e.stun, 1.1); } }
      continue;
    }
    if (e.stun > 0) { e.stun -= dt; continue; }
    const dx = P.x - e.x, ad = Math.abs(dx);
    if (e.type === 'draugr') {
      if (e.totem) { }
      else if (e.elite && e.esp) { if (e.esp === 1 && e.t > .85) { e.esp = 2; eliteCast(e); sfx.thud(); G.shake = Math.max(G.shake, 9); dust(e.x + e.face * 60, GY, 8, 320, e.face, 1.4); } if (e.t > 1.5) { e.esp = 0; e.state = 'rec'; e.t = 0; e.ecd = 6 + Math.random() * 2; } }
      else if (e.elite && e.state === 'walk' && (e.ecd -= dt) <= 0 && ad > 150 && ad < 760 && P.state !== 'dead') { e.esp = 1; e.state = 'wind'; e.t = 0; e.face = Math.sign(dx) || 1; sfx.warn(1); pop(e.x, e.y - 250, 'SENDA DE RUNAS', '#ff9a7a', 13, 1); addFx({ type: 'flare', x: e.x, y: e.y - 150, col: '255,90,60', dur: .5, s: 170 }); }
      else if (e.golem) {
        // gólem: lento; alza los puños (aviso rojo) y los descarga: golpea delante y manda dos ondas por el suelo que hay que saltar
        if (e.state === 'walk') { e.face = Math.sign(dx) || 1; if (ad > 150) e.x += e.face * (52 + G.act * 8) * dt; else if (P.state !== 'dead') { e.state = 'wind'; e.t = 0; sfx.warn(1); } }
        else if (e.state === 'wind') { if (e.t > 1 - .1 * G.act) { e.state = 'swing'; e.t = 0; const sx = e.x + e.face * 96; sfx.thud(); G.shake = Math.max(G.shake, 13); dust(sx - 20, GY, 8, 420, -1, 1.5); dust(sx + 20, GY, 8, 420, 1, 1.5); pit(sx, 50); addFx({ type: 'ring', x: sx, y: GY - 4, r0: 14, r1: 150, col: '255,220,170', dur: .3, lw: 8, flat: .28 });
          if (Math.abs(P.x - sx) < 94 && P.y > GY - 120) hurtPlayer(20 + G.act * 6, e.x, { src: e }); for (const s of [-1, 1]) projs.push({ type: 'quake', x: sx + s * 50, y: GY - 12, vx: s * 430, vy: 0, life: .8, dmg: 12 + G.act * 4 }); } }
        else if (e.state === 'swing') { if (e.t > .3) { e.state = 'rec'; e.t = 0; } }
        else if (e.t > 1.1) { e.state = 'walk'; e.t = 0; }
      }
      else if (e.pup) {
        // lobezno: corre, se agazapa un instante (ojos rojos) y salta atravesando a la heroína; obliga a girarse o a saltar
        if (e.state === 'walk') { e.face = Math.sign(dx) || 1; if (ad > 250) e.x += e.face * (235 + G.act * 25) * dt; else if (P.state !== 'dead') { e.state = 'wind'; e.t = 0; } }
        else if (e.state === 'wind') { if (e.t > .44 - .05 * G.act - .08 * (G.ag || 0)) { e.state = 'swing'; e.t = 0; e.hitD = 0; e.ld = e.face; sfx.dive(); dust(e.x, GY, 4, 220, -e.face, 1); } }
        else if (e.state === 'swing') { e.x += e.ld * 940 * dt; if (G.lock) e.x = clamp(e.x, G.lock[0] + 50, G.lock[1] - 50); if (!e.hitD && Math.abs(P.x - e.x) < 56 && P.y > GY - 92) { e.hitD = 1; hurtPlayer(10 + G.act * 3, e.x - e.ld * 60, { src: e }); } if (e.t > .34) { e.state = 'rec'; e.t = 0; } }
        else if (e.t > .7 - .25 * (G.ag || 0)) { e.state = 'walk'; e.t = 0; }
      }
      else if (e.spear && (ad > 130 || e.thr)) {
        // lancero: guarda distancia, apunta (aviso) y lanza una jabalina recta: se salta, se esquiva o se devuelve con un bloqueo justo
        if (e.state === 'walk') { e.face = Math.sign(dx) || 1; e.cd -= dt; if (ad > 540) e.x += e.face * (104 + G.act * 14) * dt; else if (ad < 300) { e.x -= e.face * (70 + G.act * 12) * dt; if (G.lock) e.x = clamp(e.x, G.lock[0] + 50, G.lock[1] - 50); } if (e.cd <= 0 && ad < 680 && P.state !== 'dead') { e.state = 'wind'; e.t = 0; e.thr = 1; sfx.warn(1); } }
        else if (e.state === 'wind') { if (e.t > .66 - .07 * G.act) { e.state = 'swing'; e.t = 0; sfx.slash(1); projs.push({ type: 'jav', x: e.x + e.face * 34, y: GY - 108, vx: e.face * (640 + G.act * 60), vy: -40, g: 150, life: 2, dmg: 14 + G.act * 4, from: e }); } }
        else if (e.state === 'swing') { if (e.t > .18) { e.state = 'rec'; e.t = 0; } }
        else if (e.t > .5) { e.state = 'walk'; e.t = 0; e.thr = 0; e.cd = 2.2 - G.act * .3 + Math.random() * .8; }
      }
      else if (e.hop > 0) { e.hop -= dt; e.x -= e.face * 580 * dt; if (e.hop <= 0) { e.state = 'wind'; e.t = windT() - .34; e.lunge = 1; sfx.warn(1); } }
      else if (e.state === 'walk' && !e.bomb && !e.shield && !e.bers && G.act >= 1 && e._hv !== P.hvId && G.t - (P.hvT || -9) < .12 && ad < 240 && P.state !== 'dead' && (e._hv = P.hvId, Math.random() < (G.act > 1 ? .65 : .4))) { e.hop = .26; e.face = Math.sign(dx) || 1; dust(e.x, GY, 4, 200, e.face, 1); }
      else if (e.state === 'walk') { e.face = Math.sign(dx) || 1; if (ad > (e.bomb ? 118 : 96)) e.x += e.face * (88 + G.act * 14) * (e.bomb ? 2.1 : e.shield ? .78 : e.bers ? 1.5 : 1) * (1 + .4 * (G.ag || 0)) * (ad > 250 && !e.bomb ? 1.9 : 1) * dt; else if (P.state !== 'dead') { e.state = 'wind'; e.t = 0; if (e.bomb) sfx.warn(1); } }
      else if (e.bomb && e.state === 'wind') { if (e.t > .85) explode(e); }
      else if (e.state === 'wind') { if (e.t > windT() * (e.bers ? .8 : 1)) { e.state = 'swing'; e.t = 0; sfx.slash(1); if (e.lunge) { e.lunge = 0; const mv = clamp(ad - 84, 0, 240); e.x += e.face * mv; if (mv > 30) dust(e.x, GY, 6, 320, -e.face, 1.2); } if (Math.abs(P.x - e.x) < 132 && (Math.sign(P.x - e.x) === e.face || ad < 20) && P.y > GY - 120) hurtPlayer(15 + G.act * 5 + (e.bers ? 4 : 0), e.x, { src: e }); } }
      else if (e.state === 'swing') { if (e.t > .18) { if (e.bers && !e.b2 && P.state !== 'dead') { e.b2 = 1; e.face = Math.sign(dx) || 1; e.state = 'wind'; e.t = windT() * .8 - .26; e.lunge = 1; } else { e.b2 = 0; e.state = 'rec'; e.t = 0; } } }   // el berserker encadena un segundo tajo con embestida
      else if (e.t > .75 - .3 * (G.ag || 0)) { e.state = 'walk'; e.t = 0; }
    } else if (e.crow) {
      // cuervo: vuela alto, avisa con el ojo en rojo y cae en picado; si le paras el picado cae aturdido
      if (e.st === 'dive') { e.x += e.dvx * dt; e.y = Math.min(GY - 34, e.y + e.dvy * dt);
        if (!e.hitD && Math.abs(P.x - e.x) < 48 && Math.abs(P.y - 70 - e.y) < 74) { e.hitD = 1; const r = hurtPlayer(12 + G.act * 4, e.x - e.dvx, { src: e }); if (r === 'parry') { e.st = 'fly'; e.cd = 2.6; e.fall = 1; e.vy = -260; e.stun = 1.3; e.kb = -Math.sign(e.dvx) * 220; } }
        if (e.t > e.dT && e.st === 'dive') { e.st = 'fly'; e.cd = 2.3 + Math.random() * 1.4 - G.act * .25; e.side = Math.sign(e.dvx) || 1; } }
      else if (e.st === 'aim') { e.face = Math.sign(dx) || 1; e.y += Math.sin(e.t * 30) * 20 * dt; if (e.t > .55) { const a = Math.atan2(P.y - 70 - e.y, P.x - e.x), sp = 800; e.dvx = Math.cos(a) * sp; e.dvy = Math.sin(a) * sp; e.dT = Math.hypot(P.x - e.x, P.y - 70 - e.y) / sp + .2; e.st = 'dive'; e.t = 0; e.hitD = 0; e.face = Math.sign(e.dvx) || 1; sfx.dive(); } }
      else { e.face = Math.sign(dx) || 1; const tx = P.x + e.side * 250, ty = GY - 350 + Math.sin(e.t * 2.4) * 24; e.x += (tx - e.x) * Math.min(1, dt * 1.8); e.y += (ty - e.y) * Math.min(1, dt * 2.2); e.cd -= dt; if (e.cd <= 0 && P.state !== 'dead' && ad < 560 && e.y < GY - 240) { e.st = 'aim'; e.t = 0; sfx.caw(); } }
    } else if (e.witch) {
      // vǫlva: se mantiene lejos, dibuja runas bajo los pies de la heroína que estallan al poco, y se desvanece al otro lado si te acercas
      e.face = Math.sign(dx) || 1; let tx = P.x + e.side * 400; if (G.lock) tx = clamp(tx, G.lock[0] + 70, G.lock[1] - 70); const ty = GY - 170; e.x += (tx - e.x) * Math.min(1, dt * 1.1); e.y += (ty - e.y) * Math.min(1, dt * 2.4);
      e.cd -= dt; if (e.cd <= 0 && P.state !== 'dead') { e.cd = 3.5 - G.act * .3 + Math.random(); e.cast = .9; sfx.warn(0); const rx = P.x + clamp(P.vx, -400, 400) * .3; for (const o of G.act > 1 ? [0, -170, 170] : G.act ? [0, P.face * 170] : [0]) projs.push({ type: 'rune', x: rx + o, y: GY - 3, vx: 0, vy: 0, life: 1.05, max: 1.05, dmg: 16 + G.act * 4 }); }
      if (ad < 170 && e.tpc <= 0 && !(e.cast > 0)) { e.tpc = 3.2; glows(e.x, e.y - 20, 14, '214,140,255', 200, .8); e.side = -e.side; let nx = P.x + e.side * 430; if (G.lock) nx = clamp(nx, G.lock[0] + 70, G.lock[1] - 70); if (Math.abs(nx - P.x) < 200) { e.side = -e.side; nx = P.x + e.side * 430; if (G.lock) nx = clamp(nx, G.lock[0] + 70, G.lock[1] - 70); } e.x = nx; e.blink = .3; sfx.shard(); }
    } else {
      e.face = Math.sign(dx) || 1; if (ad < 120) e.side = Math.sign(e.x - P.x) || 1;
      const tx = P.x + e.side * 290, ty = GY - 190 + Math.sin(e.t * 2.2) * 26; e.x += (tx - e.x) * Math.min(1, dt * 1.6); e.y += (ty - e.y) * Math.min(1, dt * 2.4);
      e.cd -= dt; if (e.cd <= 0 && P.state !== 'dead') { e.cd = 2.7 - G.act * .25 + Math.random(); const a = Math.atan2(P.y - 60 - e.y, P.x - e.x); projs.push({ type: 'orb', x: e.x, y: e.y, vx: Math.cos(a) * 350, vy: Math.sin(a) * 350, life: 3, dmg: 13 + G.act * 3, from: e }); sfx.orb(); }
    }
  }
  enemies = enemies.filter(e => !(e.dead && e.t > .5));
}
// dibuja un enemigo menor; el draugr gira al salir despedido y queda tendido al caer
function drawSmall(x, e) {
  if (e.elite) { const k = e.golem ? 1.22 : 1.27; if (x === ctx) drawEliteBack(x, e, TH, G.t); x.save(); x.translate(e.x, e.y); x.scale(k, k); x.translate(-e.x, -e.y); drawSmallB(x, e); x.restore(); if (x === ctx) drawEliteBar(x, e, k); return; }
  drawSmallB(x, e);
}
function drawSmallB(x, e) {
  drawSmall0(x, e); if (e.type !== 'draugr' || e.spawnT > 0 || e.dead) return;
  if (e.shield && !e.rot && !e.lie) { const bx = e.x + e.face * 30, by = e.y - 74 + Math.sin(G.t * 3 + e.seed) * 1.5; x.save(); x.translate(bx, by); x.scale(e.face, 1); x.rotate(-.08);
    x.fillStyle = 'rgba(12,8,14,.85)'; x.beginPath(); x.ellipse(0, 0, 23, 39, 0, 0, TAU); x.fill();
    const g = x.createLinearGradient(-20, -30, 20, 30); g.addColorStop(0, '#9a6a3a'); g.addColorStop(.5, '#6e4526'); g.addColorStop(1, '#3e2414'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 20, 36, 0, 0, TAU); x.fill();
    x.save(); x.beginPath(); x.ellipse(0, 0, 20, 36, 0, 0, TAU); x.clip(); x.strokeStyle = 'rgba(30,16,8,.55)'; x.lineWidth = 1.4; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 8, -40); x.lineTo(i * 8 + 2, 40); x.stroke(); } x.fillStyle = 'rgba(160,30,30,.55)'; x.beginPath(); x.moveTo(-20, -6); x.lineTo(20, -14); x.lineTo(20, 4); x.lineTo(-20, 12); x.fill(); x.restore();
    x.strokeStyle = '#8f8a86'; x.lineWidth = 3.2; x.beginPath(); x.ellipse(0, 0, 19, 35, 0, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(0, 0, 19, 35, 0, Math.PI * 1.1, Math.PI * 1.6); x.stroke();
    const b = x.createRadialGradient(-2, -3, 1, 0, 0, 8); b.addColorStop(0, '#e8e4dc'); b.addColorStop(1, '#5c5852'); x.fillStyle = b; x.beginPath(); x.ellipse(0, 0, 6.5, 8, 0, 0, TAU); x.fill(); x.restore(); }
  if (e.bomb) { const w = e.state === 'wind' ? e.t / .85 : 0, pu = .55 + .45 * Math.sin(G.t * (10 + w * 34)), r = 46 + w * 60; x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(e.x, e.y - 78, 2, e.x, e.y - 78, r); g.addColorStop(0, `rgba(255,${200 - w * 60 | 0},90,${(.5 + w * .4) * pu})`); g.addColorStop(.5, `rgba(255,110,30,${(.22 + w * .3) * pu})`); g.addColorStop(1, 'rgba(255,80,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(e.x, e.y - 78, r, 0, TAU); x.fill(); x.restore();
    if (Math.random() < .3 + w) parts.push({ type: 'glow', x: e.x + (Math.random() - .5) * 40, y: e.y - 60 - Math.random() * 60, vx: 0, vy: -90, life: .5, max: .5, col: '255,160,60', g: 0, s: 2 + Math.random() * 3 }); }
}
function drawSmall0(x, e) {
  if (e.type !== 'draugr') return (e.crow ? drawCrow : e.witch ? drawWitch : drawWisp)(x, e, TH, G.t);
  if (e.totem) return drawTotem(x, e, TH, G.t);
  if (e.golem) return drawGolem(x, e, TH, G.t);
  const dd = e.pup ? drawPup : e.bers ? drawBerserk : e.spear ? drawLancer : drawDraugr;
  if (!e.rot && !e.lie) return dd(x, e, TH, G.t);
  const py = 78 - 60 * e.lie; x.save(); x.translate(e.x, e.y - py); x.rotate(e.rot); x.translate(-e.x, -(e.y - 78)); dd(x, e, TH, G.t); x.restore();
}
function updateProjs(dt) {
  for (const p of projs) {
    if (p.g) p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.type === 'moon') { for (const e of targets()) if (!p.hit.has(e) && overlap({ x0: p.x - 50, x1: p.x + 50, y0: p.y - 90, y1: p.y + 90 }, erect(e))) { p.hit.add(e); strike(e, p.dmg, { big: 1, post: 16, fury: 0, noBack: 1, hx: p.x, hy: p.y, far: 300, dirX: Math.sign(p.vx) }); } if (Math.random() < .8) parts.push({ type: 'glow', x: p.x, y: p.y + (Math.random() - .5) * 90, vx: 0, vy: -20, life: .4, max: .4, col: '190,225,255', g: 0, s: 4 + Math.random() * 5 }); }
    else if (p.type === 'shock') { for (const e of targets()) if (!p.hit.has(e) && overlap({ x0: p.x - 46, x1: p.x + 46, y0: GY - 100, y1: GY + 6 }, erect(e))) { p.hit.add(e); strike(e, p.dmg, { big: 1, post: 8, fury: 0, noBack: 1, hx: e.x, hy: GY - 50, far: 280, dirX: Math.sign(p.vx), hs: .05, sh: 6 }); } if (Math.random() < .9) leaves(p.x, GY, 2, 300, 1); if (Math.random() < .5) dust(p.x - Math.sign(p.vx) * 24, GY, 1, 140, -Math.sign(p.vx), 1.3); if (G.lock && (p.x < G.lock[0] || p.x > G.lock[1])) p.life = 0; }
    else if (p.type === 'spear') { const sg = Math.sign(p.vx); for (const e of targets()) if (!p.hit.has(e) && overlap({ x0: p.x - 74, x1: p.x + 74, y0: p.y - 96, y1: p.y + 78 }, erect(e))) { p.hit.add(e); strike(e, p.dmg, { big: 1, post: 14, fury: 2, noBack: 1, hx: e.x, hy: p.y, kb: 260, dirX: sg, stun: .8, hs: .04, sh: 7 }); addFx({ type: 'lance', x: e.x, y: p.y, rot: 0, len: 230, w: 15, dur: .16 }); }
      for (let i = 0; i < 2; i++) parts.push({ type: 'glow', x: p.x - sg * Math.random() * 60, y: p.y + (Math.random() - .5) * 16, vx: -sg * 60, vy: (Math.random() - .5) * 70, life: .34, max: .34, col: '255,214,130', g: 0, s: 2.5 + Math.random() * 3.5 });
      if (p.life <= 0) { addFx({ type: 'flare', x: p.x + sg * 60, y: p.y, col: '255,236,180', dur: .2, s: 90 }); sparks(p.x + sg * 60, p.y, 6, '#ffe9b0', 300); } }
    else if (p.type === 'rune') { if (p.life <= 0 && !p.done) { p.done = 1; sfx.fire(); G.shake = Math.max(G.shake, 7); addFx({ type: 'flare', x: p.x, y: GY - 110, col: '214,140,255', dur: .34, s: 250 }); addFx({ type: 'ring', x: p.x, y: GY - 4, r0: 20, r1: 120, col: '230,180,255', dur: .28, lw: 7, flat: .28 }); for (let i = 0; i < 16; i++) parts.push({ type: 'glow', x: p.x + (Math.random() - .5) * 110, y: GY - Math.random() * 60, vx: 0, vy: -420 - Math.random() * 520, life: .45, max: .45, col: '214,140,255', g: 0, s: 4 + Math.random() * 5 }); if (Math.abs(P.x - p.x) < 72 && P.y > GY - 230) hurtPlayer(p.dmg, p.x, {}); } }
    else if (p.type === 'quake') { if (Math.abs(p.x - P.x) < 34 && P.y > GY - 46 && hurtPlayer(p.dmg, p.x - p.vx, {})) p.life = 0; if (Math.random() < .6) dust(p.x, GY, 1, 150, -Math.sign(p.vx), 1.2); if (G.lock && (p.x < G.lock[0] || p.x > G.lock[1])) p.life = 0; }
    else if (p.ref) { for (const e of targets()) if (overlap({ x0: p.x - 16, x1: p.x + 16, y0: p.y - 16, y1: p.y + 16 }, erect(e))) { strike(e, 40, { noBack: 1, hx: p.x, hy: p.y, fury: 6 }); p.life = 0; break; } }
    else if (Math.abs(p.x - P.x) < 26 && p.y > P.y - 118 && p.y < P.y + 4) { const r = hurtPlayer(p.dmg, p.x - p.vx, {}); if (r === 'parry') { p.ref = true; p.vx = -p.vx * 2; p.vy = -p.vy * 2; p.life = 2; } else if (r) p.life = 0; }
    if (p.y > GY + 10) { p.life = 0; sparks(p.x, GY, 5, '#bff', 300); }
  }
  projs = projs.filter(p => p.life > 0);
}

/* ---------- jefes ---------- */
const BOSS_HP = [2800, 1400, 3200];   // vida de Hati, Sköll y Fenrir (manda sobre WOLVES[k].hp): cada lobo dura entre minuto y medio y dos minutos y medio jugando con cuidado
function mkBoss(kind, x) { const d = WOLVES[kind], hp = BOSS_HP[kind] || d.hp; return { isBoss: true, kind, x, y: GY, groundY: GY, vx: 0, vy: 0, face: -1, S: d.S, hp, max: hp, dhp: hp, post: 0, st: 'intro', t: 0, ph: 1, cool: 1, walk: 0, moving: 1, turnT: 0, bind: 0, flash: 0, eyeFlash: 0, howlCd: 5, spCd: 4, flag: 0, hitDone: 0, rep: 0, fur: makeWolfFur(kind), pose: { crouch: 0, pitch: 0, headA: 0, jaw: 0, tailA: 0, pawLift: 0, air: 0, stretch: 0, down: 0 }, tp: {} }; }
function bset(b, s, cool) { b.st = s; b.t = 0; b.flag = 0; b.hitDone = 0; if (cool !== undefined) b.cool = cool; }
function bossDown(b) { b.post = 100; bset(b, 'down'); b.y = GY; b.vy = 0; G.slow = .5; G.shake = 16; sfx.thud(); pop(b.x, b.y - 300 * b.S, '¡POSTURA ROTA!', '#ffe070', 19, 1); leaves(b.x, GY, 40, 520); dust(b.x, GY, 24, 560, 0, 1.9); haz = haz.filter(h => h.type !== 'sweep'); }
function headPos(b) { return [b.x + b.face * 215 * b.S, b.y - (215 - b.pose.crouch * 48) * b.S]; }
function warn(b, red) { b.eyeFlash = 1; b.eyeCol = red ? '#ff4040' : '#ffffff'; sfx.warn(red); const h = headPos(b); addFx({ type: 'flare', x: h[0] - b.face * 60 * b.S, y: h[1], col: red ? '255,70,60' : '255,255,230', dur: .4, s: 150 }); }
function frontHit(b, from, to, dmg, o) { const a = b.x + b.face * from * b.S, c = b.x + b.face * to * b.S; if (P.x > Math.min(a, c) - 18 && P.x < Math.max(a, c) + 18 && P.y > GY - ((o && o.h) || 200) * b.S) { const r = hurtPlayer(dmg, b.x, Object.assign({ src: b }, o)); if (r === 'parry' && b.st !== 'down') { bset(b, 'recoil'); } return r; } return null; }
function bossChoose(b, ad) {
  const S = b.S, o = []; if (ad < 370 * S) o.push('swipe', 'swipe', 'bite'); else { o.push('pounce', 'pounce'); if (ad < 800) o.push('bite', 'bite'); }
  if (b.spCd <= 0 && b.kind > 0) o.push('special', 'special'); if (b.howlCd <= 0 && (b.ph === 2 || b.kind === 2)) o.push('howl', 'howl');
  let pk = o[Math.random() * o.length | 0]; if (pk === b.last) pk = o[Math.random() * o.length | 0]; b.last = pk; if (pk === 'special') b.spCd = 9; if (pk === 'howl') b.howlCd = 11; b.rep = 0; bset(b, pk);
}
function bossHazards(b) {
  const k = b.kind, dir = Math.sign(P.x - b.x) || 1, A = G.lock;
  if (k === 0 || k === 2) for (let i = 0; i < (b.ph === 2 ? 8 : 6); i++) haz.push({ type: 'shard', x: clamp(P.x + (i - 3) * 135 * (i % 2 ? 1 : -1) * .6 + (Math.random() - .5) * 240, A[0] + 60, A[1] - 60), delay: .3 + i * .22, warn: .75, t: 0, col: k ? '127,255,240' : '190,225,255' });
  if (k === 1 || (k === 2 && b.ph === 2)) for (let i = 0; i < 7; i++) haz.push({ type: 'pillar', x: clamp(b.x + dir * (230 + i * 150), A[0] + 40, A[1] - 40), delay: .5 + i * .15, warn: .7, t: 0, col: k === 1 ? '255,150,60' : '127,255,240' });
}
function updateBoss(b, dt) {
  b.t += dt; b.flash -= dt; b.eyeFlash = Math.max(0, b.eyeFlash - dt * 2.2); b.howlCd -= dt; b.spCd -= dt; b.dhp = b.dhp > b.hp ? Math.max(b.hp, b.dhp - b.max * .12 * dt) : b.hp;
  const S = b.S, dx = P.x - b.x, ad = Math.abs(dx), dir = Math.sign(dx) || 1, sp = b.ph === 2 ? 1.28 : 1, tp = b.tp, A = G.lock;
  tp.crouch = 0; tp.pitch = 0; tp.headA = Math.sin(G.t * 1.6) * .04; tp.jaw = 0; tp.tailA = 0; tp.pawLift = 0; tp.air = 0; tp.stretch = 0; tp.down = 0; b.moving = 0; let rate = 12;
  if (b.st !== 'down' && b.st !== 'dead' && b.post > 0) b.post = Math.max(0, b.post - 2.2 * dt);
  b.flareCd = (b.flareCd || 0) - dt;
  // Sköll castiga la presión continua: 6 golpes seguidos en 2,2 s y estalla (no si tiene la postura rota)
  if (b.kind === 1 && b.pressN >= 6 && b.flareCd <= 0 && !(b.bind > 0) && !['down', 'dead', 'intro', 'flare', 'howl'].includes(b.st)) { b.pressN = 0; b.flareCd = 5; bset(b, 'flare'); warn(b, 1); sfx.charge(); pop(b.x, b.y - 330 * S, 'LLAMARADA SOLAR', '#ffb040', 16, 1); addFx({ type: 'ring', x: b.x, y: GY - 6, r0: 330, r1: 60, col: '255,190,80', dur: .6, lw: 9, flat: .3 }); addFx({ type: 'ring', x: b.x, y: b.y - 120 * S, r0: 330, r1: 40, col: '255,214,120', dur: .6, lw: 6 }); }
  if (b.bind > 0 && b.st !== 'dead' && b.st !== 'down') { b.bind -= dt; tp.crouch = .6; tp.headA = .35; }
  else switch (b.st) {
    case 'flare': {
      if (b.t < .6) { tp.crouch = .9; tp.headA = .4; tp.jaw = .4; rate = 20; if (Math.random() < dt * 60) { const a = Math.random() * TAU; parts.push({ type: 'glow', x: b.x + Math.cos(a) * 300, y: b.y - 120 + Math.sin(a) * 200, vx: -Math.cos(a) * 520, vy: -Math.sin(a) * 340, life: .5, max: .5, col: '255,190,80', g: 0, s: 3 + Math.random() * 3 }); } }
      else { if (!b.flag) { b.flag = 1; b.jd = -(Math.sign(P.x - b.x) || 1); G.shake = Math.max(G.shake, 18); sfx.crater(); addFx({ type: 'flare', x: b.x, y: b.y - 120 * S, col: '255,200,90', dur: .45, s: 420 }); for (const r of [330, 230]) addFx({ type: 'ring', x: b.x, y: GY - 6, r0: 40, r1: r, col: '255,214,120', dur: .4, lw: 12, flat: .3 }); dust(b.x - 80, GY, 10, 520, -1, 1.6); dust(b.x + 80, GY, 10, 520, 1, 1.6); leaves(b.x, GY, 24, 620);
          if (Math.abs(P.x - b.x) < 330 && P.y > GY - 280) hurtPlayer(16, b.x, { src: b }); }
        tp.air = .5; tp.headA = -.3; tp.jaw = 1; if (b.t < 1) { b.x += b.jd * 650 * dt; if (A) b.x = clamp(b.x, A[0] + 190 * S, A[1] - 190 * S); b.walk += dt * 12; b.moving = 1; } }
      if (b.t > 1.15) { b.face = Math.sign(P.x - b.x) || b.face; bset(b, 'idle', .5); } break; }
    case 'intro': if (b.t < 1.3) { b.x -= 240 * dt; b.walk += dt * 9; b.moving = 1; } else { tp.headA = -.75; tp.jaw = 1; tp.pitch = -.16; if (!b.flag) { b.flag = 1; sfx.howl(b.kind === 2); G.shake = 10; } } if (b.t > 2.7) bset(b, 'idle', .6); break;
    case 'idle': {
      b.cool -= dt * sp;
      if (b.ph === 1 && b.hp < b.max * .5) { b.ph = 2; b.howlCd = 11; bset(b, 'howl'); pop(b.x, b.y - 320 * S, '¡FURIA DEL LOBO!', '#ff8060', 17, 1); break; }
      if (dir !== b.face) { b.turnT += dt; if (b.turnT > .5 / sp) { if (ad < 330 * S && Math.random() < .55) bset(b, 'tail'); else { b.face = dir; b.turnT = 0; } } } else b.turnT = 0;
      if (ad > 350 * S && dir === b.face) { b.x += dir * (150 + 35 * b.kind) * sp * dt; b.walk += dt * 8.5 * sp; b.moving = 1; }
      if (b.cool <= 0 && dir === b.face && P.state !== 'dead') bossChoose(b, ad); break;
    }
    case 'bite': { const tel = .62 / sp;
      if (b.t < tel) { tp.crouch = .8; tp.headA = .22; tp.jaw = .35; b.x -= b.face * 50 * dt; if (!b.flag) { b.flag = 1; warn(b); } }
      else if (b.t < tel + .34) { const u = (b.t - tel) / .34; b.x += b.face * 1500 * (1 - u) * S * dt; tp.stretch = 1; tp.jaw = u < .55 ? 1 : 0; tp.headA = -.08; rate = 26; if (b.flag < 2) { b.flag = 2; sfx.slash(3); leaves(b.x, GY, 20, 420); dust(b.x - b.face * 90 * S, GY, 11, 400, -b.face, 1.6); } if (!b.hitDone && frontHit(b, 90, 300, 24 + b.kind * 4)) b.hitDone = 1; }
      else if (b.t < tel + .34 + .6 / sp) { tp.crouch = .35; tp.headA = .2; } else bset(b, 'idle', 1 / sp); break; }
    case 'swipe': { const tel = (b.rep ? .32 : .5) / sp;
      if (b.t < tel) { tp.pawLift = 1; tp.pitch = -.2; tp.headA = -.2; tp.jaw = .4; if (!b.flag) { b.flag = 1; warn(b); } }
      else if (b.t < tel + .16) { tp.pawLift = -.6; tp.pitch = .12; tp.headA = .2; rate = 34; if (b.flag < 2) { b.flag = 2; sfx.slash(3); addFx({ type: 'claw', x: b.x + b.face * 250 * S, y: b.y - 120 * S, face: b.face, s: S, dur: .26, col: WOLVES[b.kind].fx }); leaves(b.x + b.face * 240 * S, GY, 18, 460); dust(b.x + b.face * 240 * S, GY, 9, 340, 0, 1.5); b.x += b.face * 40; } if (!b.hitDone && frontHit(b, 60, 380, 20 + b.kind * 4)) b.hitDone = 1; }
      else if (b.t < tel + .16 + .42 / sp) { tp.crouch = .2; } else if (b.ph === 2 && !b.rep && b.st === 'swipe') { b.rep = 1; b.t = 0; b.flag = 0; b.hitDone = 0; b.face = dir; } else bset(b, 'idle', .9 / sp); break; }
    case 'pounce':
      if (b.flag < 2) { tp.crouch = 1; tp.headA = .3; if (!b.flag) { b.flag = 1; warn(b, true); } if (b.t > .5 / sp) { b.flag = 2; const T = .82; b.vx = (clamp(P.x, A[0] + 190, A[1] - 190) - b.x) / T; b.vy = -2600 * T / 2; sfx.dash(); leaves(b.x, GY, 26, 480); dust(b.x, GY, 12, 430, 0, 1.7); } }
      else if (b.flag === 2) { b.vy += 2600 * dt; b.x += b.vx * dt; b.y += b.vy * dt; tp.air = 1; tp.pitch = b.vy < 0 ? -.32 : .28; tp.jaw = b.vy > 0 ? 1 : 0; rate = 20;
        if (b.y >= GY) { b.y = GY; b.flag = 3; b.t = 0; G.shake = 18; sfx.thud(); leaves(b.x, GY, 50, 620); dust(b.x, GY, 24, 820, 0, 2.2); addFx({ type: 'ring', x: b.x, y: GY - 10, r0: 40, r1: 330, col: '255,230,170', dur: .35, lw: 10 }); for (const s of [-1, 1]) haz.push({ type: 'wave', x: b.x + s * 150 * S, v: s * 600, life: 1.05, t: 0, dmg: 20 + b.kind * 3, delay: 0 }); if (Math.abs(P.x - b.x) < 175 * S && P.y > GY - 150) hurtPlayer(28 + b.kind * 4, b.x, { unblock: 1 }); } }
      else { tp.crouch = .7; tp.headA = .3; if (b.t > .85 / sp) bset(b, 'idle', .7 / sp); } break;
    case 'tail':
      if (b.t < .36) { tp.tailA = -.5; tp.headA = -.15; tp.crouch = .3; if (!b.flag) { b.flag = 1; warn(b); } }
      else if (b.t < .54) { tp.tailA = .7; rate = 30; if (b.flag < 2) { b.flag = 2; sfx.slash(3); addFx({ type: 'claw', x: b.x - b.face * 260 * S, y: b.y - 110 * S, face: -b.face, s: S, dur: .26, col: WOLVES[b.kind].fx }); leaves(b.x - b.face * 250 * S, GY, 22, 460); dust(b.x - b.face * 250 * S, GY, 10, 360, 0, 1.5); } if (!b.hitDone && P.x * -b.face > (b.x - b.face * 40) * -b.face && Math.abs(P.x - b.x) < 370 * S && P.y > GY - 170) { if (hurtPlayer(18 + b.kind * 4, b.x, { src: b })) b.hitDone = 1; } }
      else { b.face = dir; b.turnT = 0; if (b.t > .8) bset(b, 'idle', .5); } break;
    case 'howl': tp.headA = -.8; tp.jaw = 1; tp.pitch = -.2; if (!b.flag && b.t > .2) { b.flag = 1; sfx.howl(b.kind === 2); G.shake = 12; addFx({ type: 'ring', x: headPos(b)[0], y: headPos(b)[1] - 60, r0: 20, r1: 520, col: '255,255,255', dur: .7, lw: 6 }); bossHazards(b); dust(b.x, GY, 10, 420, 0, 1.5); } if (b.t > 1.5) bset(b, 'idle', .8 / sp); break;
    case 'special':
      if (b.kind === 1) {
        if (b.flag < 2) { tp.crouch = .55; tp.pawLift = Math.sin(b.t * 20) > 0 ? .35 : 0; tp.headA = .25; if (!b.flag) { b.flag = 1; warn(b); b.face = dir; } if (Math.random() < .5) leaves(b.x + b.face * 100, GY, 1, 300, 1); if (b.t > .75 / sp) { b.flag = 2; b.t = 0; sfx.fire(); } }
        else if (b.flag === 2) { b.x += b.face * 980 * dt; b.walk += dt * 22; b.moving = 1; if (Math.random() < .5) dust(b.x - b.face * 130 * S, GY, 1, 240, -b.face, 1.7); tp.stretch = .5; tp.headA = .15; tp.jaw = .6; for (let i = 0; i < 2; i++) parts.push({ type: 'glow', x: b.x - b.face * Math.random() * 200, y: GY - Math.random() * 200, vx: 0, vy: -120, life: .6, max: .6, col: '255,150,60', g: -200, s: 6 + Math.random() * 8 });
          if (!b.hitDone && Math.abs(P.x - b.x) < 190 * S && P.y > GY - 210 * S) { const r = hurtPlayer(26, b.x - b.face * 200, { src: b }); if (r) b.hitDone = 1; }
          if (b.t > 1.25 || b.x < A[0] + 240 || b.x > A[1] - 240) { b.flag = 3; b.t = 0; leaves(b.x, GY, 30, 500); dust(b.x + b.face * 80 * S, GY, 14, 520, b.face, 1.8); } }
        else { tp.crouch = .5; b.x += b.face * 300 * Math.max(0, 1 - b.t * 2.4) * dt; if (b.t > .8 / sp) bset(b, 'idle', .8 / sp); }
      } else {
        tp.headA = -.4; tp.pawLift = b.t < .6 ? 1 : -.4; tp.pitch = -.12; if (!b.flag) { b.flag = 1; warn(b, true); haz.push({ type: 'sweep', low: true, delay: 0, warn: .7, t: 0 }); if (b.ph === 2) haz.push({ type: 'sweep', low: false, delay: .75, warn: .6, t: 0 }); }
        if (b.t > (b.ph === 2 ? 1.9 : 1.2)) bset(b, 'idle', .8 / sp);
      } break;
    case 'recoil': tp.headA = -.55; tp.pitch = -.22; tp.crouch = .25; tp.jaw = .7; b.x -= b.face * 120 * Math.max(0, 1 - b.t * 2) * dt; if (b.t > 1) bset(b, 'idle', .5); break;
    case 'down': tp.down = 1; tp.headA = .5; tp.jaw = .4; if (Math.random() < dt * 8) glows(b.x + (Math.random() - .5) * 200, b.y - 220 * S, 1, '255,230,140', 60, .8); if (b.t > 3.4) { b.post = 0; bset(b, 'idle', .5); } break;
    case 'dead': tp.down = 1; tp.headA = .6; rate = 5; b.y = Math.min(GY, b.y + 600 * dt); if (Math.random() < .8) glows(b.x + (Math.random() - .5) * 340 * S, b.y - Math.random() * 240 * S, 2, hx(WOLVES[b.kind].fx).join(','), 90, 1.4);
      if (b.t > 3.6 && G.mode === 'play') bossDefeated(b.kind); break;
  }
  if (b.st !== 'pounce' && b.y < GY) b.y = Math.min(GY, b.y + 1400 * dt);
  if (A) b.x = clamp(b.x, A[0] + 150, A[1] - 150);
  wolfSteps(b);
  const k = Math.min(1, dt * rate); for (const n in b.pose) b.pose[n] += (tp[n] - b.pose[n]) * k;
  if (b.kind === 1 && b.st !== 'dead' && Math.random() < dt * 14) parts.push({ type: 'glow', x: b.x + b.face * (40 + Math.random() * 100) * S, y: b.y - (190 + Math.random() * 60) * S, vx: -b.face * 30, vy: -80, life: .8, max: .8, col: '255,170,70', g: -120, s: 3 + Math.random() * 4 });
}
function updateHaz(dt) {
  const act = G.act;
  for (const h of haz) {
    h.t += dt; const tt = h.t - h.delay; if (tt < 0) continue;
    if (h.type === 'burrow') {
      // grieta de emboscada: tiembla y suelta tierra mientras avisa; al acabar revienta y sale el enemigo
      if (!h.out) { if (Math.random() < dt * 22) dust(h.x + (Math.random() - .5) * 70, GY, 1, 120, 0, .9); if (tt >= h.warn) { h.out = 1; h.ot = 0; spawnEnemy(h.k, h.x); const q = enemies[enemies.length - 1]; if (q) q.spawnT = Math.min(q.spawnT, .42); G.shake = Math.max(G.shake, 7); sfx.thud(); dust(h.x - 20, GY, 6, 380, -1, 1.4); dust(h.x + 20, GY, 6, 380, 1, 1.4); addFx({ type: 'ring', x: h.x, y: GY - 4, r0: 12, r1: 120, col: '255,220,170', dur: .28, lw: 6, flat: .28 }); } }
      else if ((h.ot += dt) > .9) h.dead = 1;
    } else if (h.type === 'shard') {
      if (tt >= h.warn && !h.fell) { h.fell = 1; h.fy = -90; }
      if (h.fell && !h.hit) { h.fy += 1800 * dt; if (h.fy >= GY) { h.hit = 1; h.ht = 0; sfx.shard(); G.shake = Math.max(G.shake, 5); sparks(h.x, GY, 12, `rgb(${h.col})`, 420); leaves(h.x, GY, 10, 320); dust(h.x, GY, 4, 210, 0, 1.1); if (Math.abs(P.x - h.x) < 54 && P.y > GY - 170) hurtPlayer(17 + act * 3, h.x, {}); } }
      if (h.hit) { h.ht += dt; if (h.ht > .55) h.dead = 1; }
    } else if (h.type === 'pillar') {
      if (tt >= h.warn && !h.on) { h.on = 1; h.ot = 0; sfx.fire(); G.shake = Math.max(G.shake, 6); leaves(h.x, GY, 12, 420, 1); dust(h.x, GY, 4, 200, 0, 1.2); }
      if (h.on) { h.ot += dt; if (h.ot < .4 && Math.abs(P.x - h.x) < 50) hurtPlayer(22 + act * 2, h.x, { unblock: 1 }); if (h.ot > .65) h.dead = 1; }
    } else if (h.type === 'wave') {
      h.x += h.v * dt; h.life -= dt; if (Math.random() < .9) leaves(h.x, GY, 2, 300, 1); if (Math.random() < .45) dust(h.x - Math.sign(h.v) * 24, GY, 1, 130, -Math.sign(h.v), 1.35);
      if (Math.abs(P.x - h.x) < 38 && P.y > GY - 46) hurtPlayer(h.dmg, h.x - h.v, { unblock: 1 });
      if (h.life <= 0 || (G.lock && (h.x < G.lock[0] || h.x > G.lock[1]))) h.dead = 1;
    } else if (h.type === 'sweep') {
      if (tt >= h.warn && !h.on) { h.on = 1; h.ot = 0; sfx.slash(3); G.shake = 10; if (h.low ? P.y > GY - 58 : P.y < GY - 74) hurtPlayer(26, boss ? boss.x : P.x - 100, { unblock: 1 }); if (h.low) for (let i = 0; i < 14; i++) { const lx = G.cam + Math.random() * W; leaves(lx, GY, 3, 360, 1); dust(lx, GY, 1, 150, 0, 1.3); } }
      if (h.on) { h.ot += dt; if (h.ot > .3) h.dead = 1; }
    }
  }
  haz = haz.filter(h => !h.dead);
}

/* ---------- flujo ---------- */
function initAmb() {
  amb = []; const r = Math.random;
  for (let i = 0; i < 54; i++) amb.push({ k: 'dustm', x: r() * W, y: r() * 600, vx: -(6 + r() * 16), vy: (r() - .35) * 10, rot: r() * 6, vr: (r() - .5) * 1.5, s: 1.2 + r() * 2.2, z: i % 3 === 0 ? 1 : 0, ph: r() * 6 });
  for (let i = 0; i < 70; i++) { const z = i % 3 === 0 ? 1 : 0; amb.push(TH.id === 2 ? { k: i % 2 ? 'shard' : 'mote', x: r() * W, y: r() * H, vx: -10 - r() * 20, vy: -(14 + r() * 40), rot: r() * 6, vr: (r() - .5) * 2, s: 3 + r() * 5 + z * 3, z } : { k: i % 4 === 3 ? 'mote' : 'leaf', x: r() * W, y: r() * H, vx: -(40 + r() * 70), vy: 36 + r() * 60, rot: r() * 6, vr: (r() - .5) * 5, s: 5 + r() * 6 + z * 6, z, col: TH.leaf[2 + (r() * 4 | 0)], ph: r() * 6 }); }
  // mundo vivo: nieve con viento en la montaña, bandadas que cruzan el cielo, luciérnagas en el bosque y brasas en la colina
  if (TH.id === 2) for (const p of amb) if (p.k === 'shard') { p.k = 'snow'; p.vx = -(70 + r() * 110); p.vy = 45 + r() * 80; p.s = 1.1 + r() * 2 + p.z * 1.6; p.ph = r() * 6; }
  const fl = TH.id === 2 ? 4 : 7, by = 90 + r() * 120; for (let i = 0; i < fl; i++) amb.push({ k: 'bird', x: W * .7 + i * 34 + r() * 16, y: by + Math.abs(i - fl / 2) * 16 + r() * 10, vx: -(64 + r() * 6), vy: 0, rot: 0, vr: 0, s: .8 + r() * .5, z: 0, ph: r() * 6 });
  if (TH.id < 2) for (let i = 0; i < 16; i++) amb.push({ k: 'fly', x: r() * W, y: GY - 16 - r() * (TH.id ? 240 : 150), vx: (r() - .5) * 16, vy: TH.id ? -(10 + r() * 22) : 0, rot: r() * 6, vr: 0, s: 1 + r() * 1.3, z: i % 2, ph: r() * 6 });
}
function startAct(i, atBoss, how, from) {
  from = atBoss ? 0 : Math.min(from | 0, WAVES[i].length - 1); G.ck = from; G.minX = 0; if (G.set && G.set.hc) for (const k in G.set.hc) G.set.hc[k].width = G.set.hc[k].height = 0;
  G.exit = null; G.trip = null; G.grif = null; G.camY = 0; G.cover = 0; G.arr = 0;
  G.act = i; TH = buildTheme(i); enemySprites(i); enemies = []; projs = []; haz = []; fx = []; parts = []; texts = []; queue = []; decals = []; boss = null; G.lock = null; G.goT = 0; G.slow = 0; G.hitstop = 0; G.shake = 0;
  // cada encuentro puede traer una segunda tanda de refuerzos; entre encuentros hay tramos de camino (más largos donde va el puente)
  const n = WAVES[i].length; G.enc = WAVES[i].map((w, k) => { const dn = !!atBoss || k < from; if (!Array.isArray(w)) { const old = w.m === 'hold' || w.m === 'totem'; return { x: 0, w: old ? w.w.slice(0, 2) : w.m === 'run' ? [] : w.w, w2: w.w2 || null, m: w.m, n: w.n, T: w.t, left: w.t, pool: w.w, sp: 2.5, k: w.k, name: w.name, hpk: w.hp, d: w.d || 0, done: dn, active: false }; } const two = Array.isArray(w[0]); return { x: 0, w: two ? w[0] : w, w2: two ? w[1] : null, d: 0, done: dn, active: false }; });
  // separación entre encuentros: más larga donde va el puente, a los lados del paraje del acto, tras el tramo de huida y en los descansos con altar
  { const sa = SET_AT[i], se = sa + (G.enc[sa + 1] && G.enc[sa + 1].m === 'run' ? 1 : 0), gp = GAP_AT[i]; let x = W / 2 + 520; G.shr = [];
    G.enc.forEach((e, k) => { if (k) { x += W + 360 + (k === BRIDGE_AT[i] ? 520 : 0) + (k === BRIDGE_AT[i] + 1 ? 520 : 0) + (k === sa ? (HALL_AT[i] === sa - 1 ? 760 : 420) : 0) + (k === se + 1 ? 420 : 0) + G.enc[k - 1].d; if (gp.includes(k)) { G.shr.push({ x: x - W / 2 + 200, lit: k <= from, t: 9, k }); x += 820; } } e.x = x; });
    const s0 = G.enc[sa], s1 = G.enc[se]; G.set = s0 ? { k: i, x0: s0.x - W / 2 - 400, x1: s1.x + W / 2 + s1.d + 400, cx: -1e9, cv: 0, i0: s0.x - W / 2 - 140, i1: s1.x + W / 2 + s1.d - 300, emT: 2 } : null; if (G.set && i === 2 && from > se) { G.set.cx = G.set.i1 - 40; G.minX = G.set.cx; }
    G.AW = W + 420; G.bx0 = x + W / 2 + G.enc[n - 1].d + 460; G.L = G.bx0 + G.AW; } G.reached = !!atBoss;
  Object.assign(P, { hp: P.max, dhp: P.max, pot: P.potMax, fury: Math.max(P.fury, 40), x: atBoss ? G.bx0 + 140 : from ? G.enc[from].x - W / 2 - 300 : 180, y: GY, vx: 0, vy: 0, inv: 0, face: 1, counterT: 0, combo: 0, onG: true, trail: [], trail2: [], solar: 0, chargeT: 0, buf: null, q: [], airN: 0, lastN: 0, since: 9, jumpT: 9, rsUsed: false, afUsed: false, rising: false, glide: 0, jumps: 0, landT: 0 }); pset('idle'); G.look = 90; AB.cd = [0, 0]; AB.rdy = [9, 9];
  // escenografía: un puente colgante antes del primer encuentro y lienzos a contraluz (se pelea en sombras detrás de ellos) en el segundo
  { const b = G.enc[BRIDGE_AT[i]], h = G.enc[HALL_AT[i]]; G.bridge = b ? { x0: b.x - W / 2 - 460, x1: b.x + W / 2 + 460 } : null; G.hall = h ? { x0: h.x - W / 2 - 150, x1: h.x + W / 2 + 150 } : null; G.veils = h ? [{ x0: h.x - 330, w: 300 }, { x0: h.x + 90, w: 300 }] : []; }
  G.cam = clamp(P.x - 500, 0, G.L - W); initAmb(); initChains(); G.mode = 'play'; setMusic('explore', i); G.banner = { t: 0, title: TH.title, sub: TH.sub }; G.hintT = i === 0 && !atBoss ? 20 : 0; if (P.wlNew) { P.wlNew = false; G.learn = { t: 0, w: P.wl }; } if (how) arrive(how); snap();
}
// ilustraciones de la historia (pintadas por Gemini), una por pantalla de acto
const STIMG = {}; for (const [k, f] of [['ACTO I', 'story1.jpg'], ['ACTO II', 'story2.jpg'], ['ACTO III', 'story3.jpg'], ['FIN', 'story4.jpg'], ['PORTADA', 'cover.jpg'], ['HATI HA CAÍDO', 'win1.jpg'], ['SKÖLL HA CAÍDO', 'win2.jpg'], ['FENRIR HA CAÍDO', 'win3.jpg']]) { const im = new Image(); im.src = f; STIMG[k] = im; }
function showStory(lines, next, theme, head) { if (theme !== undefined) { TH = buildTheme(theme); initAmb(); } G.story = { lines, i: 0, ch: 0, next, head }; G.mode = 'story'; setMusic('story', theme); KP.ANY = undefined; }
function bossDefeated(k) {
  if (k === 0) P.skills[1] = true; if (k === 1) P.skills[2] = true; if (k < 2 && P.wl < k + 2) { P.wl = k + 2; P.wlNew = true; } setMusic('explore', k);
  showStory(STORY.win[k], () => { if (k < 2) toBless(() => openExit(k)); else { G.mode = 'end'; G.endT = 0; G.startAct = 0; snap(); } }, undefined, WOLVES[k].name + ' HA CAÍDO');
}
function toBless(next) { const pool = BLESS.slice().sort(() => Math.random() - .5).slice(0, 3); G.bless = { opts: pool, sel: 1, next, t: 0 }; G.mode = 'bless'; }
/* ---------- viajes entre actos: tras vencer al lobo no hay corte, ella sigue caminando hasta la salida del lugar ----------
   Acto I -> II: el bosque acaba en un risco sobre un barranco de bruma; hay que saltar (salto de fe) y se cae hasta el acto II.
   Acto II -> III: un grifo espera posado en una peña; al llegar a él lo monta, despega y la lleva sobre las nubes hasta la montaña.
   G.exit = salida abierta { k: acto, x: borde del risco o peña }; G.trip = viaje en curso ('fall' cae, 'up' despega, 'in' llega); G.grif = el grifo. */
const SEAT = 8, VOID_D = 6400, MISTC = '244,236,222', CVC = [[[64, 20, 30], [236, 142, 86]], [[8, 14, 40], [74, 104, 156]]];
function overVoid() { const ex = G.exit; return !!ex && ex.k === 0 && P.x > ex.x + 8; }
function openExit(k) {
  boss = null; G.lock = null; haz = []; projs = []; const x = G.bx0 + G.AW + (k ? 760 : 940); G.exit = { k, x, t: 0 }; G.L = x + W * (k ? .5 : .56); G.trip = null; G.camY = 0; G.cover = 0; G.tint = 0;
  G.grif = k ? { x, y: GY - 74, flap: 0, face: 1, t: 0 } : null; G.mode = 'play'; setMusic('explore', k); snap();
}
function arrive(how) {
  G.fade = { c: '8,5,10', a: 1, v: 1.5 };
  if (how === 'fall') { Object.assign(P, { x: 300, y: -1100, vx: 60, vy: 430, onG: false }); pset('fall'); G.arr = 1; G.fade.v = .7; }
  else { G.trip = { k: 'in', t: 0 }; G.grif = { x: -260, y: GY - 470, flap: .8, face: 1, t: 0 }; G.cover = 1; G.tint = 1; Object.assign(P, { x: -270, y: GY - 590 + SEAT, onG: false }); pset('idle'); }
  G.cam = 0; initChains();
}
// pose y cadenas (capa, bufanda, trenza) mientras el juego la mueve a ella (montada en el grifo)
function tripPose(dt, wind) { P.time += dt; P.st_t += dt; P.since += dt; const po = P.po = P.poS = blendPose(P.poS, heroPose(P), 1), wd = heroWorld(P, po); po.yw = 0; po.yb = 1; chainStep(P.cape, wd.cape[0], wd.cape[1], dt, wind * .75, 9.5, .86, .3); chainStep(P.scarf, wd.neck[0], wd.neck[1], dt, wind, 7.5); chainStep(P.hair, wd.hair[0], wd.hair[1], dt, wind * .8, 6.5, .955, .55); }
function tripRide(dt) {
  const T = G.trip, g = G.grif, e = sstep, px = P.x, py = P.y; T.t += dt; g.t += dt; for (const k in KP) if (k !== 'PAUSE') delete KP[k];
  const t = T.t, sit = () => { P.x = g.x - 10; P.y = g.y - 150 + SEAT; if (P.state !== 'idle') pset('idle'); };
  Object.assign(P, { inv: 1, face: 1, vx: 0, vy: 0, onG: false, landT: 0 });
  if (T.k === 'up') {
    const y0 = GY - 74, u = e((t - 1.15) / 2); g.flap = e((t - .55) / .7); g.vx = 660 * e((t - 1.15) / 1.5); g.x += g.vx * dt;
    g.y = y0 + 12 * Math.sin(Math.PI * clamp((t - .5) / .65, 0, 1)) - (y0 - (GY - 236)) * u - Math.sin(g.t * 7) * 9 * u;
    if (t < .5) { const m = e(t / .5); P.x = lerp(T.x0, g.x - 10, m); P.y = lerp(T.y0, g.y - 150 + SEAT, m) - Math.sin(Math.PI * m) * 64; } else sit();
    if (!T.g1 && t > 1.1) { T.g1 = 1; dust(g.x - 60, GY, 12, 420, -1, 1.6); dust(g.x + 80, GY, 8, 380, 1, 1.4); leaves(g.x, GY - 60, 26, 460, 1); sfx.dash(); G.shake = Math.max(G.shake, 4); }
    T.w = (T.w || 0) - dt; if (g.flap > .5 && T.w <= 0) { T.w = TAU / 7; sfx.dash(); }
    g.y -= 130 * e((t - 3.2) / 5); G.cover = e((t - 7) / 2.4); G.tint = .5 * e((t - 5) / 3.6);   // vuelo largo: sigue subiendo sobre el paisaje antes de entrar en las nubes
    // dentro de las nubes: la historia del acto III y, al volver, el descenso sobre la montaña
    if (t > 9.8) { G.exit = null; G.trip = null; G.grif = null; G.cover = 0; P.inv = 0; G.fade = { c: CVC[0][1].map((v, i) => Math.round(lerp(v, CVC[1][1][i], .5))).join(','), a: 1, v: .7 }; showStory(STORY.act[2], () => startAct(2, false, 'griff'), 2, 'ACTO III'); return; }
  } else {
    const LX = 430, T1 = 4.6;
    if (t < T1) { const s = t / T1, m = 1 - (1 - s) * (1 - s); g.x = lerp(-260, LX, m); g.y = lerp(GY - 470, GY, e(s)) - Math.sin(g.t * 7) * 8 * (1 - s); g.flap = lerp(.7, 1, e((s - .55) / .4)); }
    else { if (!T.g1) { T.g1 = 1; sfx.thud(); G.shake = Math.max(G.shake, 7); dust(LX - 70, GY, 12, 420, -1, 1.7); dust(LX + 90, GY, 12, 420, 1, 1.7); leaves(LX, GY, 16, 380, 1); } g.x = LX; g.y = GY + 9 * Math.sin(Math.PI * clamp((t - T1) / .45, 0, 1)); g.flap = 1 - e((t - T1) / .7); }
    G.cover = 1 - e(t / 2.8); G.tint = 1;
    if (t < T1 + .75) sit(); else { const m = e((t - T1 - .75) / .5); if (P.state !== 'jump') { pset('jump'); sfx.jump(); } P.x = lerp(g.x - 10, LX + 160, m); P.y = lerp(g.y - 150 + SEAT, GY, m) - Math.sin(Math.PI * m) * 46;
      if (m >= 1) { Object.assign(P, { y: GY, onG: true, inv: 0, landT: .14, jumps: 0 }); pset('idle'); dust(P.x, GY, 6, 200, 0, 1); G.trip = null; G.cover = 0; g.leave = 0; } }
  }
  tripPose(dt, -(P.x - px) / Math.max(dt, .001) * .05 - 20 * g.flap + Math.sin(G.t * 3) * 7);
}
function stepExit(dt, rdt) {
  const e = sstep;
  // llegada cayendo desde la bruma: golpe contra el suelo, polvo y un pequeño temblor
  if (G.arr && P.onG) { G.arr = 0; G.shake = Math.max(G.shake, 11); sfx.thud(); dust(P.x, GY, 16, 460, 0, 1.8); leaves(P.x, GY, 22, 460, 1); addFx({ type: 'ring', x: P.x, y: GY - 4, r0: 20, r1: 210, col: '255,236,200', dur: .34, lw: 7, flat: .28 }); }
  const g = G.grif; if (g && !G.trip) { g.t += dt;
    // el grifo, ya sin jinete, espera un momento, vuelve a batir las alas y se va
    if (g.leave !== undefined) { g.leave += dt; const u = g.leave - .8; if (u > 0) { if (!g.g2) { g.g2 = 1; sfx.dash(); dust(g.x - 60, GY, 10, 400, -1, 1.5); dust(g.x + 80, GY, 10, 400, 1, 1.5); } const a = e(u / 1.3); g.flap = e(u / .5); g.x += 560 * a * a * dt; g.y -= 470 * a * dt; g.y -= Math.cos(g.t * 7) * 60 * a * dt; if (g.y < -260) G.grif = null; } } }
  const ex = G.exit; if (!ex) return; ex.t += dt;
  if (ex.k === 0) {
    const T = G.trip;
    if (!T) { if (overVoid() && P.y > GY + 4) { G.trip = { k: 'fall', t: 0, w: 0, fog: 0 }; setMusic('off'); P.inv = 9; } }
    else { T.t += rdt; P.inv = 9; P.x = Math.max(P.x, ex.x + 36); P.vy = Math.min(P.vy, 640); const d = P.y - GY;
      G.camY += (Math.max(0, P.y - 290) - G.camY) * (1 - Math.exp(-rdt * 5.5 * e(T.t / .6))); G.camY = Math.max(G.camY, P.y - 610);   // nunca se sale por abajo del cuadro
      T.w -= rdt; if (T.w <= 0) { T.w = .4; sfx.dash(); } T.fog = e((d - 2600) / 2000);
      // ya dentro de la bruma: la historia del acto II y, al volver, la caída sobre la colina
      if (d > 4700) { G.exit = null; G.trip = null; G.camY = 0; P.inv = 0; G.fade = { c: MISTC, a: 1, v: .7 }; showStory(STORY.act[1], () => startAct(1, false, 'fall'), 1, 'ACTO II'); } }
  } else if (!G.trip) {
    if (P.x > ex.x - 205 && P.onG && P.state !== 'dead') { G.trip = { k: 'up', t: 0, x0: P.x, y0: P.y }; G.L = 1e7; pset('jump'); sfx.jump(); P.trail = []; P.trail2 = []; }
    else if (P.x > ex.x - 160) { P.x = ex.x - 160; P.vx = Math.min(P.vx, 0); }
  }
}
let CLD = null;
function cloudSpr() { if (CLD) return CLD; CLD = [[255, 206, 168], [176, 200, 238]].map(col => { const c = mk(256, 96), x = c.getContext('2d'); for (let i = 0; i < 16; i++) { const px = 40 + (i * 53 % 176), py = 56 - (i * 29 % 26) + (i % 3) * 5, r = 26 + (i * 17 % 16), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},.5)`); g.addColorStop(.6, `rgba(${col},.2)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); } return c; }); return CLD; }
// mar de nubes del vuelo: front = 0 tapa el mundo por detrás del grifo; front = 1 es el banco de abajo y los jirones que pasan por delante
function drawCover(front) {
  const c = G.cover || 0; if (c <= .003) return; const tn = G.tint || 0, mix = k => CVC[0][k].map((v, i) => Math.round(lerp(v, CVC[1][k][i], tn))), top = mix(0), bot = mix(1), S = cloudSpr(), t = G.rt, rise = (1 - c) * 560;
  const puff = (x, y, w, h, a) => { if (tn < .99) { ctx.globalAlpha = a * (1 - tn); ctx.drawImage(S[0], x, y, w, h); } if (tn > .01) { ctx.globalAlpha = a * tn; ctx.drawImage(S[1], x, y, w, h); } };
  ctx.save(); ctx.setTransform(G._m0);
  if (!front) {
    ctx.globalAlpha = c; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgb(${top})`); g.addColorStop(.75, `rgb(${bot})`); g.addColorStop(1, `rgb(${bot.map(v => Math.min(255, v + 30))})`); ctx.fillStyle = g; ctx.fillRect(-40, -40, W + 80, H + 80);
    if (tn > .3) { ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { ctx.globalAlpha = c * (tn - .3) * (.3 + (i % 5) * .12) * (.7 + .3 * Math.sin(t * 2 + i)); ctx.fillRect((i * 173.7) % W, (i * 97.3) % 330, 1.6 + i % 2, 1.6 + i % 2); } }
    for (let i = 0; i < 11; i++) { const w = 560 + (i * 97 % 340), sp = 70 + (i % 3) * 80, x = W - ((t * sp + i * 377) % (W + w * 2)) + w; puff(x - w, 150 + (i * 131 % 400) + rise * (.5 + (i % 3) * .3), w, w * .3, c * (.5 + (i % 3) * .14)); }
  } else {
    const y0 = H - 250 + rise, g = ctx.createLinearGradient(0, y0, 0, y0 + 190), lt = bot.map(v => Math.min(255, v + 40)); g.addColorStop(0, `rgba(${lt},0)`); g.addColorStop(1, `rgba(${lt},1)`); ctx.globalAlpha = c; ctx.fillStyle = g; ctx.fillRect(-40, y0, W + 80, 190); ctx.fillStyle = `rgb(${lt})`; ctx.fillRect(-40, y0 + 189, W + 80, 700);
    for (let i = 0; i < 8; i++) { const w = 760, x = W - ((t * 330 + i * 290) % (W + w * 2)) + w; puff(x - w, y0 - 40 + (i % 2) * 46, w, 230, c * .9); }
    for (let i = 0; i < 3; i++) { const w = 1100, x = W - ((t * (900 + i * 240) + i * 977) % (W + w * 2) * 1.7) + w; puff(x - w, 120 + i * 170 + rise * .4, w, 170, c * .3); }
  }
  ctx.restore();
}
// escenografía de las salidas. capa 0: detrás de los personajes (barranco, risco, peña, nubes); 2: por delante de ella (grifo, aviso); 3: sobre el primer plano, en pantalla (bruma de la caída, nubes)
function drawExit(layer) {
  const ex = G.exit, g = G.grif, c = SCN[TH.id], cam = G.cam;
  if (layer === 0) {
    if (ex && ex.k === 0 && ex.x < cam + W + 200) { const x0 = ex.x, cy = G.camY || 0, yb = H + VOID_D;
      // el barranco: por el hueco se vuelve a ver el paisaje lejano, que se pierde en una bruma clara; más abajo, agujas de roca que pasan al caer
      ctx.save(); ctx.beginPath(); ctx.rect(x0, -400, W + 2400, yb + 400); ctx.clip(); const m = ctx.getTransform(); ctx.setTransform(G._m0); drawSky(ctx, TH, cam, 40); ctx.setTransform(m);
      const gm = ctx.createLinearGradient(0, GY - 170, 0, GY + 250); gm.addColorStop(0, `rgba(${MISTC},0)`); gm.addColorStop(.45, `rgba(${MISTC},.5)`); gm.addColorStop(1, `rgba(${MISTC},.95)`); ctx.fillStyle = gm; ctx.fillRect(x0, GY - 170, W + 2400, 421); ctx.fillStyle = `rgba(${MISTC},.95)`; ctx.fillRect(x0, GY + 250, W + 2400, yb);
      for (let i = 0; i < 6; i++) { const x = x0 + 240 + i * 250 + (i % 2) * 70 - (cam - x0) * .14, hh = 20 + (i * 37 % 60), w = 50 + (i * 53 % 46); ctx.fillStyle = i % 2 ? 'rgba(92,70,60,.2)' : 'rgba(110,84,70,.14)'; ctx.beginPath(); ctx.moveTo(x - w, GY + 330); ctx.lineTo(x - w * .5, GY + 96 - hh); ctx.lineTo(x - w * .1, GY + 70 - hh); ctx.lineTo(x + w * .3, GY + 92 - hh); ctx.lineTo(x + w, GY + 330); ctx.fill(); }
      for (let i = 0; i < 12; i++) { const k = .35 + (i % 3) * .16, x = x0 + 190 + (i * 263 % 1250) - (cam - x0) * .1, y = GY + 420 + i * 215 + cy * (1 - k), w = 70 + (i * 37 % 90); ctx.fillStyle = `rgba(96,78,74,${.12 + (i % 3) * .07})`; ctx.beginPath(); ctx.moveTo(x - w, y + 1300); ctx.lineTo(x - w * .7, y + 190); ctx.lineTo(x - w * .28, y + 40); ctx.lineTo(x, y); ctx.lineTo(x + w * .3, y + 70); ctx.lineTo(x + w * .62, y + 240); ctx.lineTo(x + w, y + 1300); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.ellipse(x0 + 120 + (i * 331 % 1500) + Math.sin(G.t * .15 + i) * 36 - (cam - x0) * .06, GY + 60 + i * 118 + cy * .25, 210, 15, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
      // el risco: la roca que sostiene el bosque y la pared que cae a pico
      { const x = x0, g3 = ctx.createLinearGradient(x - 200, GY - 420, x + 60, GY); g3.addColorStop(0, c.wood[1]); g3.addColorStop(.6, c.wood[2]); g3.addColorStop(1, TH.fg); ctx.fillStyle = g3; ctx.beginPath(); ctx.moveTo(x - 330, GY + 4); ctx.lineTo(x - 300, GY - 210); ctx.lineTo(x - 236, GY - 300); ctx.lineTo(x - 190, GY - 520); ctx.lineTo(x - 120, GY - 470); ctx.lineTo(x - 84, GY - 610); ctx.lineTo(x - 30, GY - 540); ctx.lineTo(x + 6, GY - 330); ctx.lineTo(x + 44, GY - 250); ctx.lineTo(x + 30, GY - 120); ctx.lineTo(x + 62, GY - 40); ctx.lineTo(x + 30, GY + 4); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(x - 84, GY - 610); ctx.lineTo(x - 30, GY - 540); ctx.lineTo(x + 6, GY - 330); ctx.lineTo(x - 60, GY - 300); ctx.lineTo(x - 100, GY - 440); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(x - 190, GY - 520); ctx.lineTo(x - 120, GY - 470); ctx.lineTo(x - 150, GY - 200); ctx.lineTo(x - 236, GY - 300); ctx.fill(); }
      ctx.fillStyle = TH.fg; ctx.fillRect(x0 - 3400, H - 6, 3340, yb); const jx = j => x0 + [44, 30, 76, 52, 100, 66, 88, 46, 70, 38][j % 10];
      const g2 = ctx.createLinearGradient(x0 - 60, 0, x0 + 96, 0); g2.addColorStop(0, TH.fg); g2.addColorStop(1, c.wood[2]); ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(x0 - 96, GY - 8); ctx.lineTo(x0 + 14, GY - 4); for (let j = 0, y = GY + 22; y < yb; j++, y += 64) ctx.lineTo(jx(j), y); ctx.lineTo(x0 - 96, yb); ctx.fill();
      const j0 = Math.max(0, Math.floor((cy - 80) / 64)), j1 = j0 + 16; ctx.strokeStyle = 'rgba(255,255,255,.11)'; ctx.lineWidth = 2; ctx.beginPath(); if (!j0) { ctx.moveTo(x0 + 14, GY - 4); } for (let j = j0; j < j1; j++) { const y = GY + 22 + j * 64; j === j0 && j0 ? ctx.moveTo(jx(j), y) : ctx.lineTo(jx(j), y); } ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let j = j0; j < j1; j++) if (j % 2) { const y = GY + 22 + j * 64, x = jx(j); ctx.moveTo(x - 6, y + 3); ctx.lineTo(x - 50 - (j * 31 % 70), y + 9 + (j % 3) * 5); } ctx.stroke();
      // piedra rúnica al borde: marca el sitio del salto
      { const sx = x0 - 430, pl = .5 + .5 * Math.sin(G.t * 1.7), gs = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0); gs.addColorStop(0, c.wood[2]); gs.addColorStop(.55, c.wood[1]); gs.addColorStop(1, c.wood[2]); ctx.fillStyle = gs; ctx.beginPath(); ctx.moveTo(sx - 30, GY + 8); ctx.lineTo(sx - 24, GY - 96); ctx.lineTo(sx - 8, GY - 148); ctx.lineTo(sx + 14, GY - 158); ctx.lineTo(sx + 30, GY - 110); ctx.lineTo(sx + 34, GY + 8); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.moveTo(sx - 8, GY - 148); ctx.lineTo(sx + 14, GY - 158); ctx.lineTo(sx + 30, GY - 110); ctx.lineTo(sx + 8, GY - 104); ctx.fill(); ctx.fillStyle = rgba(TH.fg, .8); ctx.beginPath(); ctx.ellipse(sx + 2, GY + 6, 46, 9, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .16 + .2 * pl; ctx.drawImage(softSprite('70,236,214'), sx - 70, GY - 150, 144, 144); ctx.restore(); ctx.strokeStyle = `rgba(150,255,236,${.55 + .4 * pl})`; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(sx + 2, GY - 52); ctx.lineTo(sx + 2, GY - 112); ctx.moveTo(sx - 12, GY - 96); ctx.lineTo(sx + 2, GY - 114); ctx.lineTo(sx + 16, GY - 96); ctx.stroke(); }
    }
    if (ex && ex.k === 1 && ex.x < cam + W + 300) { const x = ex.x, P2 = [[-178, 8], [-156, -28], [-122, -40], [-104, -66], [-62, -78], [36, -76], [84, -66], [104, -36], [142, -22], [170, 8]];
      // la peña donde espera el grifo
      const gr = ctx.createLinearGradient(0, GY - 80, 0, GY + 8); gr.addColorStop(0, c.wood[1]); gr.addColorStop(.55, c.wood[2]); gr.addColorStop(1, TH.fg); ctx.fillStyle = gr; ctx.beginPath(); P2.forEach((p, i) => i ? ctx.lineTo(x + p[0], GY + p[1]) : ctx.moveTo(x + p[0], GY + p[1])); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.moveTo(x - 62, GY - 78); ctx.lineTo(x + 36, GY - 76); ctx.lineTo(x + 84, GY - 66); ctx.lineTo(x + 30, GY - 58); ctx.lineTo(x - 70, GY - 62); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.moveTo(x - 104, GY - 66); ctx.lineTo(x - 70, GY - 62); ctx.lineTo(x - 96, GY + 8); ctx.lineTo(x - 178, GY + 8); ctx.lineTo(x - 156, GY - 28); ctx.lineTo(x - 122, GY - 40); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 30, GY - 58); ctx.lineTo(x + 46, GY - 20); ctx.lineTo(x + 38, GY + 6); ctx.moveTo(x - 20, GY - 60); ctx.lineTo(x - 30, GY - 30); ctx.stroke();
      if (g && g.y > GY - 110) { ctx.fillStyle = `rgba(0,0,0,${.3 * clamp(1 - (GY - 74 - g.y) / 36, 0, 1)})`; ctx.beginPath(); ctx.ellipse(x, GY - 72, 112, 9, 0, 0, TAU); ctx.fill(); } }
    if (g && !ex) { const k = clamp(1 - (GY - g.y) / 460, 0, 1); if (k > .02) shadow(g.x, GY, 150 * (.5 + .5 * k), .5 * k); }
    drawCover(0);
  } else if (layer === 2) {
    if (g) drawGriffin(ctx, g.x, g.y, g.face, g.flap, g.t);
    if (ex && ex.k === 0 && !G.trip) { const a = clamp((P.x - (ex.x - 560)) / 220, 0, 1) * (.62 + .3 * Math.sin(G.rt * 3)); if (a > .01) { ctx.save(); try { ctx.letterSpacing = '6px'; } catch (e) { } txt('SALTA', ex.x - 60, GY - 226, 21, `rgba(255,246,220,${a})`, 'center', FT, 700, `rgba(40,12,4,${a * .85})`); ctx.restore(); } }
  } else {
    const T = G.trip;
    if (T && T.k === 'fall') { ctx.save(); ctx.setTransform(G._m0); const a = clamp(T.t * 1.4, 0, 1), d = P.y - GY;
      // el borde inferior del paisaje pintado se funde en la bruma del barranco (sin esto se vería una línea recta al bajar la cámara)
      { const cy = G.camY || 0, y1 = H - cy, k = clamp(cy / 140, 0, 1), xl = Math.max(0, ex.x + 30 - cam), gl = ctx.createLinearGradient(0, y1 - 260, 0, y1); gl.addColorStop(0, `rgba(${MISTC},0)`); gl.addColorStop(1, `rgba(${MISTC},${.95 * k})`); gl.addColorStop(.68, `rgba(${MISTC},${.9 * k})`); ctx.fillStyle = gl; ctx.fillRect(xl, y1 - 260, W, 261); const gd = ctx.createLinearGradient(0, y1, 0, y1 + 150); gd.addColorStop(0, `rgba(${MISTC},${.95 * k})`); gd.addColorStop(1, `rgba(${MISTC},0)`); ctx.fillStyle = gd; ctx.fillRect(xl, y1, W, 150); }
      // viento de la caída: rayas que suben y bruma que se va cerrando desde abajo hasta dejarlo todo en blanco
      const gb = ctx.createLinearGradient(0, H * .2, 0, H); gb.addColorStop(0, `rgba(${MISTC},0)`); gb.addColorStop(1, `rgba(${MISTC},${.85 * sstep(d / 1300)})`); ctx.fillStyle = gb; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = (i * 197.3) % W, len = 80 + (i % 4) * 56, y = H + 260 - ((G.rt * (1500 + (i % 5) * 300) + i * 311) % (H + 520)); ctx.globalAlpha = a * (.07 + (i % 3) * .05); ctx.lineWidth = 1.5 + (i % 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.stroke(); }
      ctx.globalAlpha = T.fog; ctx.fillStyle = `rgb(${MISTC})`; ctx.fillRect(-40, -40, W + 80, H + 80); ctx.restore(); }
    drawCover(1);
  }
}
function drawFade() { const f = G.fade; if (!f || f.a <= 0) return; ctx.fillStyle = `rgba(${f.c},${sstep(f.a)})`; ctx.fillRect(0, 0, W, H); }
function snap() { try { window.claude && window.claude.hot && window.claude.hot.snapshot(() => ({ act: G.mode === 'end' ? 0 : G.act + (G.exit ? 1 : 0), up: P.up, sk: P.skills, lv: P.lv, wl: P.wl, ck: G.mode === 'end' || G.exit ? 0 : G.ck | 0 })); } catch (e) { } }
function updateEncounters(dt) {
  if (queue.length) { queue[0].d -= dt; if (queue[0].d <= 0) { const q = queue.shift(); spawnEnemy(q.k, q.x); } }
  if (!G.lock) {
    for (const s of G.shr) if (!s.lit && Math.abs(P.x - s.x) < 90) shrineLit(s);
    for (const e of G.enc) if (!e.done && P.x > e.x - (e.m === 'amb' ? 20 : W * .22)) { e.active = true; G.lock = [e.x - W / 2, e.x + W / 2 + e.d];
      if (e.m === 'amb') { ambush(e.w); sfx.warn(1); G.shake = Math.max(G.shake, 9); pop(P.x, P.y - 200, '¡EMBOSCADA!', '#ff9a7a', 18, 1); }
      else if (e.m === 'run') runStart(e);
      else e.w.forEach((k, i) => queue.push({ k, x: i % 2 ? e.x - W / 2 + 120 + Math.random() * 80 : e.x + W / 2 - 200 + Math.random() * 80, d: i ? .55 : .1 }));
      if (e.m === 'elite') spawnElite(e);
      if (e.m === 'totem') for (let j = 0; j < e.n; j++) spawnEnemy('t', e.x + (j - (e.n - 1) / 2) * 280 + 60); if (e.m) { e.left = e.T; e.sp = 3; if (e.m !== 'amb') sfx.warn(0); } setMusic('combat'); break; }
    if (!boss && !G.exit && G.enc.every(e => e.done) && P.x > G.bx0 + 330) { G.lock = [G.bx0, G.bx0 + G.AW]; G.reached = true; boss = mkBoss(G.act, G.bx0 + G.AW - 180); setMusic('boss', G.act); G.bossBanner = 0; P.vx = 0; }
  } else {
    const e = G.enc.find(e => e.active);
    // misiones: mientras dure el objetivo (aguantar el tiempo o quedar piedras en pie) siguen llegando enemigos
    if (e && e.m) { const live = enemies.filter(q => !q.totem && !q.dead).length, tl = enemies.filter(q => q.totem && !q.dead).length; if (e.m === 'hold') e.left = Math.max(0, e.left - dt); const on = e.m === 'hold' ? e.left > 0 : tl > 0;
      if (on && e.m !== 'amb' && e.m !== 'elite' && e.m !== 'run') { e.sp -= dt; if (e.sp <= 0 && !queue.length && live < (e.m === 'hold' ? 4 : 3)) { e.sp = e.m === 'hold' ? 2.3 : 3.4; queue.push({ k: e.pool[Math.random() * e.pool.length | 0], x: Math.random() < .5 ? e.x - W / 2 + 120 + Math.random() * 80 : e.x + W / 2 - 200 + Math.random() * 80, d: .1 }); } return; } }
    // huida: los que se cruzan salen del hielo un poco por delante de la cámara; se supera al pisar la orilla (el hielo acaba de hundirse solo y se lleva a los que queden)
    if (e && e.m === 'run') { while (e.rs.length && e.rs[0].x < G.cam + W - 40) { const q = e.rs.shift(); spawnEnemy(q.k, q.x); } if (P.x > G.lock[1] - 250) encDone(e); return; }
    if (e && !queue.length && !enemies.length && !haz.some(h => h.type === 'burrow')) { if (e.w2 && !e.w2d) { e.w2d = true; if (e.m === 'amb') ambush(e.w2); else e.w2.forEach((k, i) => queue.push({ k, x: i % 2 ? e.x - W / 2 + 120 + Math.random() * 80 : e.x + W / 2 - 200 + Math.random() * 80, d: i ? .5 : .8 })); pop(P.x, P.y - 190, e.m === 'amb' ? '¡POR LOS DOS LADOS!' : 'LLEGAN MÁS', '#ffd08a', 14, 1); sfx.warn(1); return; } encDone(e); }
  }
}
// encuentro superado: se abre el paso, cura un poco y, si toca, se aprende una técnica; las misiones nuevas dan además furia y un rótulo
const WON = { amb: 'EMBOSCADA ROTA', elite: 'CAMPEÓN ABATIDO', run: 'A SALVO EN LA ORILLA' };
function encDone(e) {
  e.active = false; e.done = true; if (G.act < 2 && P.lv < (LV_AT[G.act][G.enc.indexOf(e)] || 0)) learn(); G.lock = null; G.goT = 2.6; setMusic('explore'); P.hp = Math.min(P.max, P.hp + 15);
  if (WON[e.m]) { pop(P.x, P.y - 200, WON[e.m], '#ffe9a0', 17, 1); P.fury = Math.min(100, P.fury + 25); P.hp = Math.min(P.max, P.hp + 10); sfx.heal(); addFx({ type: 'ring', x: P.x, y: P.y - 80, r0: 20, r1: 210, col: '255,226,150', dur: .45, lw: 5 }); glows(P.x, P.y - 80, 14, '255,226,150', 240, .8); }
  if (e.m === 'run') for (const q of enemies) if (!q.dead && q.x > G.set.i1 - 60) { q.hp = 0; kill(q); }
}
// emboscada: se abre una grieta por cada enemigo, cerca de ella y a los dos lados; tras el aviso salen todos casi a la vez
function ambush(list) { const A = G.lock; list.forEach((k, i) => { const s = i % 2 ? -1 : 1; haz.push({ type: 'burrow', k, x: clamp(P.x + s * (220 + (i >> 1) * 150 + Math.random() * 50), A[0] + 90, A[1] - 90), t: 0, delay: i * .1, warn: 1.05, seed: Math.random() * 9 }); }); }
// campeón: un enemigo normal más grande, con mucha más vida, que no se deja lanzar ni frenar por golpes ligeros
function spawnElite(e) { spawnEnemy(e.k, e.x + W / 2 - 240); const q = enemies[enemies.length - 1]; q.hp *= e.hpk; Object.assign(q, { elite: 1, name: e.name, max: q.hp, dhp: q.hp, ecd: 3.5, esp: 0, spawnT: 1 }); e.el = q; G.shake = Math.max(G.shake, 10); }
// senda de runas del campeón: cinco columnas que avanzan desde él hacia la heroína; se esquivan saliendo de la línea o cruzándola con el impulso
function eliteCast(e) { const d = Math.sign(P.x - e.x) || e.face, col = ['120,255,220', '255,150,70', '170,200,255'][G.act]; for (let i = 0; i < 5; i++) { const x = e.x + d * (150 + i * 128); if (G.lock && (x < G.lock[0] + 30 || x > G.lock[1] - 30)) break; haz.push({ type: 'pillar', x, t: 0, delay: i * .16, warn: .7, col }); } }
// huida por el lago: el frente de hielo roto arranca detrás de ella
function runStart(e) { const s = G.set, n = e.pool.length; s.cx = G.lock[0] - 40; s.cv = 200; s.on = 1; e.rs = e.pool.map((k, i) => ({ k, x: e.x + W * .62 + i * (e.d - W * .3) / n })); sfx.crater(); G.shake = Math.max(G.shake, 14); pop(P.x, P.y - 200, '¡EL HIELO CEDE!', '#bfe8ff', 18, 1); }
// altar de camino: al pasar junto a él se enciende, cura y guarda el avance (una caída devuelve aquí y no al principio del acto)
function shrineLit(s) { s.lit = 1; s.t = 0; G.ck = Math.max(G.ck | 0, s.k); P.hp = Math.min(P.max, P.hp + 40); if (P.pot < P.potMax) P.pot++; sfx.heal(); pop(s.x, GY - 250, 'OFRENDA A TÝR', '#ffe9a0', 16, 1); addFx({ type: 'flare', x: s.x, y: GY - 150, col: '255,226,150', dur: .5, s: 200 }); glows(s.x, GY - 150, 18, '255,226,150', 220, 1); snap(); }
// lo que ocurre en el paraje del acto: brasas que caen en la aldea (II) y el hielo que se hunde en el lago (III)
function stepSet(dt) {
  const s = G.set; for (const q of G.shr) q.t += dt; if (!s) return;
  if (s.k === 0 && P.onG && Math.abs(P.vx) > 120 && P.x > s.x0 + 270 && P.x < s.x1 - 270 && Math.random() < dt * 28) parts.push({ type: 'glow', x: P.x - Math.sign(P.vx) * 14, y: GY - 12, vx: -Math.sign(P.vx) * (40 + Math.random() * 120), vy: -160 - Math.random() * 200, life: .45, max: .45, col: '255,250,224', g: 1300, s: 2 + Math.random() * 3 });
  if (s.k === 1 && P.x > s.x0 + 260 && P.x < s.x1 - 260 && G.mode === 'play' && (s.emT -= dt) <= 0) { s.emT = G.lock ? 1.7 + Math.random() * 1.2 : 2.6 + Math.random(); const A = G.lock || [s.x0 + 200, s.x1 - 200]; haz.push({ type: 'shard', em: 1, x: clamp(P.x + (Math.random() - .5) * 560, A[0] + 60, A[1] - 60), t: 0, delay: 0, warn: 1, col: '255,150,60', seed: Math.random() * 9 }); }
  if (s.k === 2 && s.on && s.cx < s.i1 - 40) {
    const run = G.enc.find(q => q.m === 'run'), fin = run && run.done, gap = P.x - s.cx; s.cv = appr(s.cv, fin ? 760 : gap > 700 ? 640 : gap > 420 ? 398 : 300, dt * 420); s.cx = Math.min(s.i1 - 40, s.cx + s.cv * dt); G.minX = s.cx; G.shake = Math.max(G.shake, 3.5);
    if (Math.random() < dt * 34) { const x = s.cx + Math.random() * 40; parts.push({ type: 'glow', x, y: GY - 6, vx: 60 + Math.random() * 160, vy: -260 - Math.random() * 420, life: .7, max: .7, col: '214,236,255', g: 1500, s: 3 + Math.random() * 5 }); } if ((s.snd = (s.snd || 0) - dt) <= 0) { s.snd = .34; sfx.shard(); }
    for (const q of enemies) if (!q.dead && q.x < s.cx + 14 && q.y > GY - 60) { q.hp = 0; kill(q); glows(q.x, GY - 20, 10, '214,236,255', 300, .7); }
    if (P.x < s.cx + 44 && P.state !== 'dead' && G.mode === 'play') { P.inv = 0; if (hurtPlayer(16, s.cx - 200, { unblock: 1 })) { P.vx = 520; P.vy = -560; P.x = s.cx + 60; pop(P.x, P.y - 190, '¡CORRE!', '#bfe8ff', 14, 1); glows(P.x, GY - 10, 16, '214,236,255', 360, .8); } }
  }
}
function stepPlay(rdt) {
  if (took('PAUSE')) { G.paused = !G.paused; sfx.ui(); } if (G.paused) return;
  if (G.hitstop > 0) { G.hitstop -= rdt; return; }
  let dt = rdt; if (G.slow > 0) { G.slow -= rdt; dt *= .28; }
  for (let i = 0; i < 2; i++) { AB.rdy[i] += rdt; AB.no[i] += rdt; if (AB.cd[i] > 0 && !G.trip && (AB.cd[i] -= dt) <= 0) { AB.cd[i] = 0; AB.rdy[i] = 0; if (G.mode === 'play') sfx.ui(); } }   // recuperación de las habilidades: corre solo mientras se juega
  G.t += dt; G.playT += rdt; G.hintT -= rdt; if (G.learn && (G.learn.t += rdt) > 6.5) G.learn = null; G.goT -= dt; G.red -= rdt; G.white -= rdt; if (G.banner) { G.banner.t += rdt; if (G.banner.t > 4) G.banner = null; } if (G.bossBanner !== undefined) G.bossBanner += rdt;
  const intro = (boss && boss.st === 'intro') || (G.trip && G.trip.k === 'fall');
  if (G.trip && G.trip.k !== 'fall') tripRide(dt); else if (intro) { for (const k in KP) if (k !== 'PAUSE') delete KP[k]; const s = { L: K.L, R: K.R }; K.L = K.R = 0; updatePlayer(dt); K.L = s.L; K.R = s.R; } else updatePlayer(dt);
  updateEnemies(dt); if (boss) updateBoss(boss, dt); updateProjs(dt); updateHaz(dt); stepExit(dt, rdt); stepSet(dt); if (G.mode === 'play' && !G.trip) updateEncounters(dt);
  for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.dur);
  for (const p of parts) { p.life -= dt; p.vy += (p.g || 0) * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * .4 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.rot !== undefined) p.rot += p.vr * dt; if (p.type === 'leaf' && p.y > GY + 6 && p.vy > 0) { p.y = GY + 6; p.vy = 0; p.vx *= .5; p.vr = 0; } else if (p.type === 'spark' && p.y > GY + 4 && p.vy > 0) { p.y = GY + 4; p.vy *= -.38; p.vx *= .55; } } parts = parts.filter(p => p.life > 0); if (parts.length > 700) parts.splice(0, parts.length - 700); VFX.nDust = 0; for (const p of parts) if (p.type === 'dust') VFX.nDust++;
  for (const t of texts) { t.t += rdt; t.y += t.vy * rdt; t.vy *= 1 - 2.5 * rdt; } texts = texts.filter(t => t.t < (t.label ? 1.1 : .8));
  for (const d of decals) { d.t += dt; if (d.pit && d.out !== undefined) d.dur = d.out + .8; } if (decals.length) decals = decals.filter(d => d.t < d.dur);
  // cámara: la mirada hacia delante se desliza (no salta al girarse) y el seguimiento es exponencial
  G.look = (G.look || 0) + (P.face * 90 - (G.look || 0)) * (1 - Math.exp(-dt * 3.4));
  const a = G.lock ? G.lock[0] : 0, b = (G.lock ? G.lock[1] : G.L) - W; let tx = P.x - W / 2 + G.look; if (boss && boss.st !== 'dead') tx = lerp(tx, (P.x + boss.x) / 2 - W / 2, .45);
  const old = G.cam; { const mR = G.mR || 0, a2 = Math.max(0, a - (G.mL || 0)), b2 = Math.max(a2, b + mR); tx = clamp(Math.max(tx, P.x - (W - mR - 70)), a2, b2); } G.cam += (tx - G.cam) * (1 - Math.exp(-dt * 5.2)); G.camD = G.cam - old; G.shake *= Math.pow(.004, rdt);
  stepAmb(dt);
}
function stepAmb(dt) { const cd = G.camD || 0; for (const p of amb) { p.x += p.vx * dt - cd * (p.z ? 1.3 : .7) + (p.ph !== undefined ? Math.sin(G.rt * 1.4 + p.ph) * 24 * dt : 0); p.y += p.vy * dt; p.rot += p.vr * dt; if (p.x < -30) p.x += W + 60; if (p.x > W + 30) p.x -= W + 60; if (p.y > H + 20) p.y = -20; if (p.y < -30) p.y = H + 20; } }
function step(rdt) {
  if (took('MUTE')) auMute(); if (G.fade && (G.fade.a -= rdt * (G.fade.v || 1)) <= 0) G.fade = null;
  switch (G.mode) {
    case 'title': G.t += rdt; G.cam += rdt * 22; G.camD = rdt * 22; stepAmb(rdt); { P.time += rdt; P.x = G.cam + W * .3; P.y = GY; P.face = 1; P.state = 'idle'; P.onG = true; P.inv = 0; P.counterT = 0; P.landT = 0; const po = P.po = heroPose(P), wd = heroWorld(P, po), wn = -50 + Math.sin(G.rt * 2) * 30; chainStep(P.cape, wd.cape[0], wd.cape[1], rdt, wn, 9.5); chainStep(P.scarf, wd.neck[0], wd.neck[1], rdt, wn, 7.5); chainStep(P.hair, wd.hair[0], wd.hair[1], rdt, wn, 6.5); } if (G.rt > .6 && took('ANY', .2)) { sfx.ui(); const a = G.startAct; if (a > 0) startAct(a, false, undefined, G.startCk); else { P.lv = 0; P.wl = 1; showStory(STORY.act[0], () => startAct(0), 0, 'ACTO I'); }  } break;
    case 'story': { const s = G.story, L = s.lines[s.i]; G.t += rdt; G.cam += rdt * 14; G.camD = rdt * 14; stepAmb(rdt); s.ch = Math.min(L.length, s.ch + rdt * 46); if (took('ANY', .2)) { if (s.ch < L.length) s.ch = L.length; else { sfx.page(); s.i++; s.ch = 0; if (s.i >= s.lines.length) { const n = s.next; G.story = null; n(); } } } break; }
    case 'bless': { const B = G.bless; B.t += rdt; G.t += rdt; stepAmb(rdt); if (took('L')) { B.sel = (B.sel + 2) % 3; sfx.ui(); } if (took('R')) { B.sel = (B.sel + 1) % 3; sfx.ui(); } let pick = took('OK') || took('A') || took('H') || took('J');
      if (took('CLICK', .2)) { const i = Math.floor((G.px - (W / 2 - 450)) / 310); if (i >= 0 && i < 3 && G.py > 220 && G.py < 560) { B.sel = i; pick = true; } }
      if (pick && B.t > .5) { const o = B.opts[B.sel]; o.f(); P.up.push(o.id); sfx.heal(); const n = B.next; G.bless = null; n(); } break; }
    case 'dead': G.deadT += rdt; stepPlay(rdt); if (G.mode === 'dead' && G.deadT > 1.4 && took('ANY', .2)) startAct(G.act, G.reached, undefined, G.ck); break;
    case 'end': G.endT += rdt; G.t += rdt; G.cam += rdt * 16; G.camD = rdt * 16; stepAmb(rdt); if (G.endT > 2.5 && took('ANY', .2)) { Object.assign(P, { max: 200, potMax: 3, dmgMul: 1, furyMul: 1, parryWin: .17, skills: [true, false, false], up: [], anima: 0, best: 0, fury: 0 }); G.deaths = 0; G.playT = 0; TH = buildTheme(0); initAmb(); G.mode = 'title'; } break;
    default: stepPlay(rdt);
  }
}

/* ---------- dibujo ---------- */
function txt(s, x, y, size, col, al, font, wt, stroke) { ctx.font = `${wt || 700} ${size}px ${font || FT}`; ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle'; if (stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(3, size * .18); ctx.strokeText(s, x, y); } ctx.fillStyle = col; ctx.fillText(s, x, y); }
function wrap(s, x, y, maxW, lh, size, col, font, wt) { ctx.font = `${wt || 500} ${size}px ${font}`; const ws = s.split(' '); let line = '', yy = y; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; for (const w of ws) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; } ctx.fillText(line, x, yy); return yy; }
/* ---------- VFX: partículas suaves, sombras proyectadas, bruma ---------- */
const VFX = { spr: new Map(), dust: null, dustId: -1, nDust: 0, mist: null, mistId: -1, con: null, conId: -1 };
// luz por acto: L = desplazamiento horizontal de la sombra por unidad de altura (se aleja de la luz), ky = aplastamiento, a = densidad
const LIGHT = [{ L: .8, ky: .2, a: .86 }, { L: 1.6, ky: .19, a: .88 }, { L: .14, ky: .17, a: .86 }];
const sstep = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
const gfade = (y, r) => sstep((GY + r - y) / r);
function softSprite(col) {
  col = String(col); let c = VFX.spr.get(col); if (c) return c; if (VFX.spr.size > 90) VFX.spr.clear();
  c = mk(64, 64); const x = c.getContext('2d'); let g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.16, 'rgba(255,255,255,.62)'); g.addColorStop(.42, 'rgba(255,255,255,.17)'); g.addColorStop(.72, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'source-in'; x.fillStyle = /^\d/.test(col) ? `rgb(${col})` : col; x.fillRect(0, 0, 64, 64);
  x.globalCompositeOperation = 'lighter'; g = x.createRadialGradient(32, 32, 0, 32, 32, 10); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  VFX.spr.set(col, c); return c;
}
function streakSprite(col) {
  const key = 's|' + col; let c = VFX.spr.get(key); if (c) return c; if (VFX.spr.size > 90) VFX.spr.clear();
  c = mk(64, 16); const x = c.getContext('2d'); let g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(255,255,255,.4)'); g.addColorStop(.9, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 16); x.globalCompositeOperation = 'destination-in'; g = x.createLinearGradient(0, 0, 0, 16); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 16);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 64, 16);
  x.globalCompositeOperation = 'lighter'; g = x.createRadialGradient(56, 8, 0, 56, 8, 5); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(40, 0, 24, 16);
  VFX.spr.set(key, c); return c;
}
function dustSprites() {
  if (VFX.dustId === TH.id) return VFX.dust; const r = RNG(91 + TH.id), DC = [['#f3e2bd', '#c9a06c', '#7a4f2c'], ['#e09a6c', '#96503a', '#401a1c'], ['#dad6f2', '#948fbc', '#45406c']][TH.id], arr = [];
  for (let v = 0; v < 6; v++) { const c = mk(96, 96), x = c.getContext('2d');
    for (let i = 0; i < 9; i++) { const bx = 48 + (r() - .5) * 42, by = 50 + (r() - .5) * 34, br = 15 + r() * 15, g = x.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.55, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); }
    x.globalCompositeOperation = 'source-in'; const g = TH.id === 2 ? x.createLinearGradient(48, 14, 48, 84) : x.createLinearGradient(76, 16, 24, 82); g.addColorStop(0, DC[0]); g.addColorStop(.45, DC[1]); g.addColorStop(1, DC[2]); x.fillStyle = g; x.fillRect(0, 0, 96, 96); arr.push(c); }
  VFX.dustId = TH.id; return VFX.dust = arr;
}
function dust(x, y, n, pow, dir, big) {
  if (!n || VFX.nDust > 64) return; big = Math.min(big || 1, 1.7); n = Math.min(n, 18);
  for (let i = 0; i < n; i++) { const d = dir || (Math.random() < .5 ? -1 : 1), v = (pow || 160) * (.2 + Math.random() * .8), l = (.55 + Math.random() * .65) * (.8 + big * .2);
    parts.push({ type: 'dust', x: x + (Math.random() - .5) * (18 + n * 2.2) * big, y: y - Math.random() * 6, vx: d * v, vy: -(8 + Math.random() * .2 * v), life: l, max: l, g: -26, drag: 3.4, s: big * (13 + Math.random() * 13), v: Math.random() * 6 | 0, a: .46 + Math.random() * .26 }); VFX.nDust++; }
}
function wolfSteps(b) {
  const w0 = b._wk === undefined ? b.walk : b._wk, w1 = b.walk; b._wk = w1; if (w1 === w0 || b.y < GY || !TH) return;
  for (const f of [[-138, 0], [84, Math.PI], [-104, Math.PI * .5], [118, Math.PI * 1.5]]) if (Math.floor((w1 + f[1] - Math.PI) / TAU) !== Math.floor((w0 + f[1] - Math.PI) / TAU)) dust(b.x + b.face * (f[0] - 44) * b.S, GY, 2, 90 + (w1 - w0) * 300, -b.face, 1.1 * b.S);
}
function drawParts() {
  const DS = dustSprites(); ctx.globalCompositeOperation = 'source-over';
  for (const p of parts) if (p.type === 'dust') { const u = 1 - p.life / p.max, e = 1 - (1 - u) * (1 - u), s = p.s * (1 + 1.5 * e), a = p.a * Math.min(1, u * 9) * Math.pow(1 - u, 1.35) * gfade(p.y - 14, 22); if (a < .012) continue;
    ctx.globalAlpha = a; ctx.drawImage(DS[p.v], p.x - s, p.y - s * 1.2, s * 2, s * 2); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
  for (const p of parts) {
    if (p.type === 'glow') { const u = 1 - p.life / (p.l0 || (p.l0 = p.life)), a = Math.min(1, u * 10 + .25) * Math.pow(1 - u, 1.25) * gfade(p.y, 20); if (a < .012) continue; const s = p.s * 5.4 * (1.15 - .6 * u); ctx.globalAlpha = a; ctx.drawImage(softSprite(p.col), p.x - s, p.y - s, s * 2, s * 2); }
    else if (p.type === 'spark') { const u = 1 - p.life / (p.l0 || (p.l0 = p.life)), a = (1 - u * u) * gfade(p.y, 14); if (a < .012) continue; const v = Math.hypot(p.vx, p.vy) || 1, len = clamp(v * .05, 7, 48) * (1 - u * .45), wd = 6.5 * (1 - u * .5), cs = p.vx / v, sn = p.vy / v;
      ctx.save(); ctx.transform(cs, sn, -sn, cs, p.x, p.y); ctx.globalAlpha = a; ctx.drawImage(streakSprite(p.col), -len, -wd / 2, len * 1.12, wd); ctx.restore(); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const p of parts) if (p.type === 'leaf') { const a = sstep(p.life / .5) * gfade(p.y, 22); if (a < .012) continue; ctx.globalAlpha = a; leaf(ctx, p.x, p.y, p.s, p.rot, p.col); } ctx.globalAlpha = 1;
}
// bruma baja: mosaico de baja resolución teñido por el tema, dos capas con distinta deriva y paralaje
function mistTile() {
  if (VFX.mistId === TH.id) return VFX.mist; const c = mk(512, 64), x = c.getContext('2d'), r = RNG(55 + TH.id);
  for (let i = 0; i < 44; i++) { const bx = r() * 512, by = 16 + r() * 36, rx = 34 + r() * 80, ry = 7 + r() * 13, a = .1 + r() * .17;
    for (const o of [-512, 0, 512]) { x.save(); x.translate(bx + o, by); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.6, `rgba(255,255,255,${a * .4})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, TAU); x.fill(); x.restore(); } }
  x.globalCompositeOperation = 'destination-in'; let g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,1)'); g.addColorStop(.72, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 64);
  x.globalCompositeOperation = 'source-in'; g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, mixc(TH.haze, '#ffffff', .5)); g.addColorStop(1, mixc(TH.haze, '#ffffff', .15)); x.fillStyle = g; x.fillRect(0, 0, 512, 64);
  VFX.mistId = TH.id; return VFX.mist = c;
}
function drawMist(front) {
  const t = mistTile(), k = front ? 1 : 0; if (!VFX.mistL || VFX.mistL.id !== TH.id) VFX.mistL = { id: TH.id };
  let c = VFX.mistL[k]; if (!c) { const sc = front ? 3 : 2.3; c = VFX.mistL[k] = mk(Math.round(512 * sc), Math.round(64 * sc)); const x = c.getContext('2d'); x.globalAlpha = front ? .42 : .7; x.drawImage(t, 0, 0, c.width, c.height); }
  const tw = c.width, y = front ? GY - 52 : GY - 104; let o = -((G.cam * (front ? 1.14 : .88) + G.rt * (front ? 22 : 12) + (front ? 700 : 0)) % tw); if (o > 0) o -= tw;
  ctx.globalAlpha = .84 + .16 * Math.sin(G.rt * .45 + (front ? 2 : 0)); for (let x = o; x < W; x += tw) ctx.drawImage(c, Math.round(x * RS) / RS, y); ctx.globalAlpha = 1;
}
// brillo de una mota según cruza los haces de luz de drawFront
function shaft(x, y, t) { const k = W / 1280, u = (x + y * .6 - Math.sin(t * .23) * 30 + 20 - 345 * k) / (170 * k); if (u < -.5 || u > 6.5) return 0; const b = .5 + .5 * Math.cos(TAU * u); return b * b * clamp(1 - y / 640, 0, 1); }
// sombras proyectadas: la silueta de cada actor se dibuja ya proyectada sobre el suelo en un búfer de baja resolución,
// se tiñe con el color de sombra del tema y se compone una sola vez (multiplicado); nítida junto al pie y más difusa al alejarse
const SH = { q: 1 / 2, top: GY - 2, fr: 0, cache: new WeakMap(), col: [] };
function shCtx(w, h) {
  const c = mk(w, h), x = c.getContext('2d'), pr = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha'); x._m = 1; x._ga = 1;
  Object.defineProperty(x, 'globalAlpha', { get() { return x._ga; }, set(v) { x._ga = v; pr.set.call(x, v * x._m); } });
  Object.defineProperty(x, 'shadowBlur', { get() { return 0; }, set() { } }); Object.defineProperty(x, 'filter', { get() { return 'none'; }, set() { } });
  x.imageSmoothingQuality = 'medium'; return x;
}
// refresca la silueta proyectada de un actor (coordenadas locales): dibuja, tiñe, y mezcla una copia nítida junto al contacto con otra difusa a distancia
function shRefresh(ce, it, alt, w, Lt, ext, cw, chh) {
  const q = SH.q, x = ce.x, c = x.canvas, cc = SH.col[TH.id] || (SH.col[TH.id] = mixc(TH.fg, '#3a2c5e', .3));
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cw, chh);
  x.save(); x._m = 1; x.globalAlpha = 1; x.setTransform(q, 0, 0, q, -(it.x - ext) * q + 1, -SH.top * q); x.transform(1, 0, Lt.L, -Lt.ky, -Lt.L * GY, GY + 4 + Lt.ky * GY); if (alt > 0) x.translate(0, alt); it.fn(x); x.restore(); x._m = 1; x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-in'; x.fillStyle = cc; x.fillRect(0, 0, cw, chh);
  if (!SH.s1 || SH.s1.canvas.width < cw / 2 + 2) { SH.s1 = mk(Math.ceil(cw / 2) + 4, Math.ceil(chh / 2) + 2).getContext('2d'); SH.s2 = mk(Math.ceil(cw / 2) + 4, Math.ceil(chh / 2) + 2).getContext('2d'); }
  const f = 2 + 2 * w, sw = Math.ceil(cw / f), sh = Math.ceil(chh / f), S1 = SH.s1, S2 = SH.s2, o = 3 / f;
  S1.clearRect(0, 0, sw + 2, sh + 2); S1.drawImage(c, 0, 0, cw, chh, 0, 0, sw, sh);
  S2.globalCompositeOperation = 'source-over'; S2.clearRect(0, 0, sw + 2, sh + 2); S2.globalAlpha = 1; S2.drawImage(S1.canvas, 0, 0, sw, sh, 0, 0, sw, sh); S2.globalAlpha = .5; S2.drawImage(S1.canvas, 0, 0, sw, sh, -o, 0, sw, sh); S2.globalAlpha = .34; S2.drawImage(S1.canvas, 0, 0, sw, sh, o, 0, sw, sh); S2.globalAlpha = 1;
  let g = S2.createLinearGradient(0, 0, 0, sh); g.addColorStop(0, `rgba(0,0,0,${w})`); g.addColorStop(.07, `rgba(0,0,0,${w})`); g.addColorStop(.3, 'rgba(0,0,0,.94)'); g.addColorStop(.6, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,.6)');
  S2.globalCompositeOperation = 'destination-in'; S2.fillStyle = g; S2.fillRect(0, 0, sw + 2, sh + 2);
  g = x.createLinearGradient(0, 0, 0, chh); g.addColorStop(0, `rgba(0,0,0,${1 - w})`); g.addColorStop(.07, `rgba(0,0,0,${1 - w})`); g.addColorStop(.3, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, cw, chh);
  x.globalCompositeOperation = 'lighter'; x.drawImage(S2.canvas, 0, 0, sw, sh, 0, 0, cw, chh); x.globalCompositeOperation = 'source-over';
}
function castShadows(list, cam, ox) {
  if (!list.length) return; const Lt = LIGHT[TH.id], top = SH.top, q = SH.q, bh = H - top, fr = ++SH.fr, chh = Math.ceil(bh * q);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true;
  for (const it of list) { const alt = Math.max(0, it.alt || 0), w = clamp(alt / 110, 0, 1), al = it.al === undefined ? 1 : it.al, sx = it.x - (it.scr ? 0 : cam), ext = it.r + Lt.L * it.h, lx = sx - ext - Lt.L * alt * .42; if (al <= .02 || sx + it.r < -40 || lx > W + 40) continue;
    const cw = Math.ceil((ext + it.r) * q) + 2; let ce = SH.cache.get(it.key);
    if (!ce || ce.x.canvas.width !== cw || ce.th !== TH.id) { ce = { x: shCtx(cw, chh), fr: -1e9, th: TH.id }; SH.cache.set(it.key, ce); }
    // la posición usa siempre el cuadro actual; la pose se refresca cada pocos cuadros, escalonada entre actores
    if (ce.fr < -1e8 || fr < ce.fr || (fr - ce.fr >= (it.every || 1) && (fr + (it.ph || 0)) % (it.every || 1) === 0) || fr - ce.fr > 6) { shRefresh(ce, it, alt, w, Lt, ext, cw, chh); ce.fr = fr; }
    ctx.globalAlpha = Lt.a * al * lerp(1, clamp(1 - alt / 700, .45, 1), w); ctx.drawImage(ce.x.canvas, ox + lx - 1 / q, top + alt * .035, cw / q, chh / q); }
  ctx.restore();
}
function shadow(x, y, w, a) {
  if (VFX.conId !== TH.id) { const c = mk(64, 32), q = c.getContext('2d'); q.scale(1, .5); const g = q.createRadialGradient(32, 32, 0, 32, 32, 32), k = hx(TH.fg).map(v => v * .7 | 0); g.addColorStop(0, `rgba(${k},.95)`); g.addColorStop(.45, `rgba(${k},.6)`); g.addColorStop(.8, `rgba(${k},.14)`); g.addColorStop(1, `rgba(${k},0)`); q.fillStyle = g; q.fillRect(0, 0, 64, 64); VFX.con = c; VFX.conId = TH.id; }
  ctx.globalAlpha = a === undefined ? .5 : a; ctx.drawImage(VFX.con, x - w * 1.25, GY + 5 - w * .2, w * 2.5, w * .4); ctx.globalAlpha = 1;
}
function drawAmb(z) {
  for (const p of amb) { if (p.z !== z) continue;
    if (p.k === 'leaf') leaf(ctx, p.x, p.y, p.s, p.rot, p.col);
    else if (p.k === 'snow') { ctx.fillStyle = `rgba(255,255,255,${p.z ? .85 : .55})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s * 1.5, p.s * .8, -.5, 0, TAU); ctx.fill(); }
    else if (p.k === 'bird') { const a = Math.sin(G.rt * 8 + p.ph) * .55, w = 9 * p.s, y = p.y + Math.sin(G.rt * 1.1 + p.ph) * 5; ctx.strokeStyle = TH.id === 2 ? 'rgba(10,14,34,.75)' : 'rgba(40,18,10,.6)'; ctx.lineWidth = 1.7 * p.s; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(p.x - w, y - Math.sin(a + .25) * w * .7); ctx.quadraticCurveTo(p.x - w * .4, y - w * .28 * Math.cos(a), p.x, y); ctx.quadraticCurveTo(p.x + w * .4, y - w * .28 * Math.cos(a), p.x + w, y - Math.sin(a + .25) * w * .7); ctx.stroke(); }
    else if (p.k === 'fly') { const bl = Math.max(0, Math.sin(G.rt * (TH.id ? 3 : 1.3) + p.ph * 3)), s = p.s * (TH.id ? 4 : 5.5), y = p.y + Math.sin(G.rt * .9 + p.ph) * 7; if (bl < .05) continue; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = bl * .9; ctx.drawImage(softSprite(TH.id ? '255,150,60' : '210,255,130'), p.x - s, y - s, s * 2, s * 2); ctx.fillStyle = TH.id ? '#ffd9a0' : '#f4ffd0'; ctx.beginPath(); ctx.arc(p.x, y, p.s * .7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    else if (p.k === 'mote') { ctx.globalCompositeOperation = 'lighter'; const a = .4 + Math.sin(G.rt * 2 + p.rot) * .28, s = p.s * 3.4; ctx.globalAlpha = a; ctx.drawImage(softSprite(TH.mote), p.x - s, p.y - s, s * 2, s * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    else if (p.k === 'dustm') { const a = (.07 + .93 * shaft(p.x, p.y, G.rt)) * (.55 + .45 * Math.sin(G.rt * 1.7 + p.rot * 3)); if (a < .09) continue; const s = p.s * (2.2 + a * 1.6); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * .8; ctx.drawImage(softSprite(TH.ray), p.x - s, p.y - s, s * 2, s * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${TH.mote},.7)`; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.moveTo(0, -p.s * 1.6); ctx.lineTo(p.s * .6, 0); ctx.lineTo(0, p.s * 1.6); ctx.lineTo(-p.s * .6, 0); ctx.fill(); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; }
  }
}
function drawHaz() {
  for (const h of haz) { const tt = h.t - h.delay; if (tt < 0) continue;
    if (h.type === 'burrow') drawBurrow(ctx, h, tt, TH);
    else if (h.type === 'shard' && h.em) drawEmberFall(ctx, h, tt);
    else if (h.type === 'shard') {
      ctx.globalCompositeOperation = 'lighter';
      if (!h.hit) { const a = clamp(tt / h.warn, 0, 1); ctx.fillStyle = `rgba(${h.col},${.1 + a * .22})`; ctx.fillRect(h.x - 3 - a * 5, 0, 6 + a * 10, GY); ctx.strokeStyle = `rgba(${h.col},${.5 + a * .5})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(h.x, GY + 4, 56 - a * 14, 11, 0, 0, TAU); ctx.stroke(); }
      if (h.fell) { const y = h.hit ? GY : h.fy, a = h.hit ? 1 - h.ht / .55 : 1; ctx.shadowColor = `rgb(${h.col})`; ctx.shadowBlur = 20; ctx.fillStyle = `rgba(${h.col},${a})`; ctx.beginPath(); ctx.moveTo(h.x, y + 8); ctx.lineTo(h.x - 20, y - 60); ctx.lineTo(h.x - 6, y - 130); ctx.lineTo(h.x + 16, y - 70); ctx.fill(); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.moveTo(h.x, y + 8); ctx.lineTo(h.x - 6, y - 130); ctx.lineTo(h.x + 4, y - 60); ctx.fill(); ctx.shadowBlur = 0; }
      ctx.globalCompositeOperation = 'source-over';
    } else if (h.type === 'pillar') {
      ctx.globalCompositeOperation = 'lighter';
      if (!h.on) { const a = clamp(tt / h.warn, 0, 1); ctx.fillStyle = `rgba(${h.col},${.15 + a * .4})`; ctx.beginPath(); ctx.ellipse(h.x, GY + 4, 30 + a * 30, 7 + a * 6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2; ctx.stroke(); }
      else { const u = h.ot / .65, hh = 470 * Math.min(1, h.ot / .1), w = 62 * (1 - u * u); const g = ctx.createLinearGradient(0, GY, 0, GY - hh); g.addColorStop(0, `rgba(255,255,240,${1 - u})`); g.addColorStop(.3, `rgba(${h.col},${.9 * (1 - u)})`); g.addColorStop(1, `rgba(${h.col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(h.x - w, GY + 6); for (let i = 0; i <= 8; i++) ctx.lineTo(h.x - w * (1 - i / 8 * .5) + Math.sin(G.t * 30 + i) * 8, GY - hh * i / 8); for (let i = 8; i >= 0; i--) ctx.lineTo(h.x + w * (1 - i / 8 * .5) + Math.sin(G.t * 26 + i * 2) * 8, GY - hh * i / 8); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
    } else if (h.type === 'wave') {
      const s = Math.sign(h.v), a = clamp(h.life / .3, 0, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,236,180,${.75 * a})`; ctx.beginPath(); ctx.moveTo(h.x - s * 70, GY + 8); ctx.quadraticCurveTo(h.x - s * 10, GY - 8, h.x + s * 22, GY - 62); ctx.quadraticCurveTo(h.x + s * 8, GY - 10, h.x + s * 34, GY + 8); ctx.fill(); ctx.fillStyle = `rgba(255,90,60,${.5 * a})`; ctx.beginPath(); ctx.ellipse(h.x, GY + 6, 46, 7, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    } else if (h.type === 'sweep') {
      const y = h.low ? GY - 26 : GY - 160, x0 = G.cam - 20, x1 = G.cam + W + 20; ctx.globalCompositeOperation = 'lighter';
      if (!h.on) { const a = clamp(tt / h.warn, 0, 1); ctx.strokeStyle = `rgba(255,70,60,${.25 + a * .5})`; ctx.lineWidth = 4 + a * 6; ctx.setLineDash([26, 16]); ctx.lineDashOffset = -G.t * 300; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]); }
      else { const a = 1 - h.ot / .3; ctx.shadowColor = '#7ffff0'; ctx.shadowBlur = 30; ctx.strokeStyle = `rgba(200,255,250,${a})`; ctx.lineWidth = 34 * a + 4; ctx.beginPath(); ctx.moveTo(x0, y); for (let x = x0; x <= x1; x += 60) ctx.lineTo(x, y + Math.sin(x * .05 + G.t * 40) * 8); ctx.stroke(); ctx.shadowBlur = 0; }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}
// cráter que deja un enemigo estrellado: mancha oscura aplastada sobre el suelo con grietas en estrella; se desvanece sola
function drawPit(d) {
  const a = clamp(d.t / .07, 0, 1) * (d.out === undefined ? 1 : clamp(1 - (d.t - d.out) / .8, 0, 1)); if (a < .01) return;
  if (d.cut) {   // tajo de la espada: una raya fina y oscura en el suelo, con el labio de arriba iluminado y un par de grietas cortas
    const L = d.r * (.5 + .5 * clamp(d.t / .08, 0, 1)), rn = i => (Math.sin(d.seed * 7.3 + i * 12.9898) * 43758.5453 % 1 + 1) % 1, th = 2.6 + d.r * .03, g0 = TH && TH.id === 1 ? [150, 80, 60] : TH && TH.id === 2 ? [150, 160, 200] : [190, 140, 80];
    ctx.save(); ctx.translate(d.x, GY + 7); ctx.rotate(-.035 * d.cut); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = `rgba(8,4,6,${.88 * a})`; ctx.beginPath(); ctx.moveTo(-L, 0); for (let i = 1; i < 8; i++) ctx.lineTo(-L + i * L / 4, -th * Math.sin(i * Math.PI / 8) * (.7 + rn(i) * .6)); ctx.lineTo(L, 0); for (let i = 7; i > 0; i--) ctx.lineTo(-L + i * L / 4, th * Math.sin(i * Math.PI / 8) * (.7 + rn(i + 9) * .6)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(${g0},${.45 * a})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-L * .9, -th * .5); ctx.quadraticCurveTo(0, -th * 1.9, L * .9, -th * .5); ctx.stroke();
    ctx.strokeStyle = `rgba(12,6,8,${.6 * a})`; ctx.lineWidth = 1.4; for (let i = 0; i < 4; i++) { const x0 = (rn(i + 20) - .5) * L * 1.5, sg = i % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(x0, sg * th * .6); ctx.lineTo(x0 + (rn(i + 30) - .5) * 14, sg * (th + 3 + rn(i + 40) * 5)); ctx.stroke(); }
    // sobre madera (casa larga o puente) la tabla se astilla: astillas claras levantadas a los lados del tajo
    if ((G.hall && d.x > G.hall.x0 && d.x < G.hall.x1) || (G.bridge && d.x > G.bridge.x0 && d.x < G.bridge.x1)) { for (let i = 0; i < 7; i++) { const x0 = (rn(i + 50) - .5) * L * 1.7, h = 5 + rn(i + 60) * 9, sg = rn(i + 70) < .7 ? -1 : 1, w = 2 + rn(i + 80) * 2.5; ctx.fillStyle = `rgba(${i % 2 ? '236,204,150' : '196,150,96'},${a})`; ctx.beginPath(); ctx.moveTo(x0 - w, sg * th * .5); ctx.lineTo(x0 + (rn(i + 90) - .5) * 8, sg * (th * .5 + h)); ctx.lineTo(x0 + w, sg * th * .5); ctx.fill(); } ctx.strokeStyle = `rgba(250,226,180,${.7 * a})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-L * .9, -th * .5); ctx.quadraticCurveTo(0, -th * 1.9, L * .9, -th * .5); ctx.stroke(); }
    ctx.restore(); return;
  }
  const r = d.r * (.55 + .45 * clamp(d.t / .1, 0, 1)) * (d.out === undefined ? 1 : .6 + .4 * clamp(1 - (d.t - d.out) / .8, 0, 1)), ry = r * .27, rn = i => (Math.sin(d.seed * 7.3 + i * 12.9898) * 43758.5453 % 1 + 1) % 1;
  const g0 = TH && TH.id === 1 ? [92, 40, 30] : TH && TH.id === 2 ? [52, 56, 84] : [112, 72, 34], rim = (k, al) => `rgba(${g0[0] * k | 0},${g0[1] * k | 0},${g0[2] * k | 0},${al * a})`;
  ctx.save(); ctx.translate(d.x, GY + 8); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // grietas que salen del borde
  ctx.strokeStyle = `rgba(16,8,8,${.7 * a})`; for (let i = 0; i < 11; i++) { const an = i * TAU / 11 + d.seed, l = 1.25 + rn(i) * .75, k = (rn(i + 20) - .5) * .5; ctx.lineWidth = 3.4 - (i % 3); ctx.beginPath(); ctx.moveTo(Math.cos(an) * r * .9, Math.sin(an) * ry * .9); ctx.lineTo(Math.cos(an + k * .5) * r * (1 + (l - 1) * .5), Math.sin(an + k * .5) * ry * (1 + (l - 1) * .5)); ctx.lineTo(Math.cos(an - k * .4) * r * l, Math.sin(an - k * .4) * ry * l); ctx.stroke(); }
  // tierra levantada alrededor (trozos del borde)
  for (let i = 0; i < 14; i++) { const an = i * TAU / 14 + d.seed * 2, w = .16 + rn(i + 40) * .12, h = (5 + rn(i + 60) * 9) * (Math.sin(an) > 0 ? .7 : 1.2), o = 1.02 + rn(i + 80) * .1; ctx.fillStyle = rim(Math.sin(an) > 0 ? .62 : 1.05 + rn(i) * .3, 1); ctx.beginPath(); ctx.moveTo(Math.cos(an - w) * r * o, Math.sin(an - w) * ry * o); ctx.lineTo(Math.cos(an - w * .3) * r * (o + .06), Math.sin(an - w * .3) * ry * (o + .06) - h); ctx.lineTo(Math.cos(an + w * .5) * r * (o + .05), Math.sin(an + w * .5) * ry * (o + .05) - h * .7); ctx.lineTo(Math.cos(an + w) * r * o, Math.sin(an + w) * ry * o); ctx.closePath(); ctx.fill(); }
  // boca del hoyo: pared del fondo iluminada arriba, fondo negro abajo
  ctx.beginPath(); ctx.ellipse(0, 0, r, ry, 0, 0, TAU); ctx.fillStyle = rim(.5, 1); ctx.fill(); ctx.save(); ctx.clip();
  const g = ctx.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, rim(.78, 1)); g.addColorStop(.45, rim(.3, 1)); g.addColorStop(1, `rgba(6,3,5,${a})`); ctx.fillStyle = g; ctx.fillRect(-r, -ry, r * 2, ry * 2);
  ctx.strokeStyle = `rgba(10,5,6,${.5 * a})`; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { const x0 = (rn(i + 100) - .5) * r * 1.7; ctx.beginPath(); ctx.moveTo(x0, -ry); ctx.lineTo(x0 + (rn(i + 120) - .5) * 14, -ry * .1); ctx.stroke(); }
  ctx.fillStyle = `rgba(4,2,4,${.92 * a})`; ctx.beginPath(); ctx.ellipse(0, ry * .42, r * .8, ry * .72, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.strokeStyle = `rgba(14,7,8,${.85 * a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, r, ry, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rim(1.5, .7); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, r, ry, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.restore();
}
function drawDecals() {
  for (const d of decals) { if (d.pit) { drawPit(d); continue; } const a = clamp(d.t / .05, 0, 1) * clamp((d.dur - d.t) / 1.4, 0, 1); if (a < .01) continue; const r = d.r * (.7 + .3 * clamp(d.t / .12, 0, 1));
    ctx.save(); ctx.translate(d.x, GY + 7); ctx.scale(1, .2); const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r); g.addColorStop(0, `rgba(14,8,10,${.62 * a})`); g.addColorStop(.55, `rgba(14,8,10,${.34 * a})`); g.addColorStop(1, 'rgba(14,8,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(10,5,8,${.6 * a})`; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const an = i * TAU / 9 + d.seed, l = r * (.75 + .5 * ((Math.sin(d.seed * 7 + i * 2.4) + 1) / 2)), k = Math.sin(d.seed * 3 + i) * .22; ctx.lineWidth = 3.2 - (i % 3) * .7; ctx.beginPath(); ctx.moveTo(Math.cos(an) * r * .12, Math.sin(an) * r * .12); ctx.lineTo(Math.cos(an + k) * l * .55, Math.sin(an + k) * l * .55); ctx.lineTo(Math.cos(an - k * .6) * l, Math.sin(an - k * .6) * l); ctx.stroke(); }
    ctx.restore(); }
}
// estela de una hoja: cinta entre la punta y el tercio de la hoja, con dos "fantasmas" del arma; un tramo por movimiento
function drawTrail(T, off) {
  let i0 = 0; while (i0 < T.length) { let i1 = i0; while (i1 < T.length && T[i1].sg === T[i0].sg) i1++; if (i1 - i0 > 2) trailSeg(T, i0, i1, off); i0 = i1; }
}
function trailSeg(A, i0, i1, off) {
  if (A[i1 - 1].kind && !A[i1 - 1].lt) return trailHeavy(A.slice(i0, i1));
  const T = A.slice(i0, i1), L = T[T.length - 1], kind = L.kind, c = kind === 2 ? '255,206,96' : kind === 1 ? '255,224,170' : '120,236,226', fade = clamp(L.life / L.l0, 0, 1), ext = .97, B = chaikin(T.map(s => s.b), 2), E = chaikin(T.map(s => [s.b[0] + (s.t[0] - s.b[0]) * ext, s.b[1] + (s.t[1] - s.b[1]) * ext]), 2), m = E.length;
  const HS = heroSprites(), sp = L.lt ? (off && HS.seaxD) || HS.seax : kind === 2 ? (HS.swordG || HS.sword) : HS.sword;
  if (sp && sp.c) for (const [gi, ga] of [[T.length - 3, .42], [T.length - 6, .34], [T.length - 9, .26], [T.length - 12, .19], [T.length - 15, .13], [T.length - 18, .08]]) { const s = T[gi]; if (s && s.h) { ctx.save(); ctx.translate(s.h[0], s.h[1]); ctx.scale(s.f * HSC * s.sc, HSC * s.sc); ctx.rotate(s.a); ctx.globalAlpha = ga * fade; blit(ctx, sp); ctx.restore(); } } ctx.globalAlpha = 1;
  const ka = kind ? .72 : .58;
  for (let i = 1; i < m; i++) { const k = i / (m - 1), al = Math.pow(k, 1.7) * fade, b0 = B[i - 1], b1 = B[i], e0 = E[i - 1], e1 = E[i], w = .16 + .42 * k;
    const q0 = [lerp(e0[0], b0[0], w), lerp(e0[1], b0[1], w)], q1 = [lerp(e1[0], b1[0], w), lerp(e1[1], b1[1], w)];
    ctx.fillStyle = `rgba(${c},${al * ka})`; ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(q1[0], q1[1]); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${al * .55})`; ctx.beginPath(); ctx.moveTo(lerp(e0[0], q0[0], .28), lerp(e0[1], q0[1], .28)); ctx.lineTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(lerp(e1[0], q1[0], .28), lerp(e1[1], q1[1], .28)); ctx.fill(); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (let i = Math.floor(m * .35) + 1; i < m; i++) { const k = i / (m - 1); ctx.strokeStyle = `rgba(255,255,255,${k * k * fade})`; ctx.lineWidth = 1 + k * (kind ? 4.5 : 3); ctx.beginPath(); ctx.moveTo(E[i - 1][0], E[i - 1][1]); ctx.lineTo(E[i][0], E[i][1]); ctx.stroke(); }
}
// estela del espadón: UNA sola media luna afilada sobre el camino real de la punta. Sólo la deja el tramo rápido del tajo (el armado, lento, no pinta nada),
// es ancha y brillante junto a la hoja y se afina y se apaga hacia la cola; dos copias tenues de la hoja hacen de barrido en los cuadros más rápidos
function trailHeavy(T) {
  const n = T.length, L = T[n - 1], c = L.kind === 2 ? '255,204,104' : '255,230,186', l0 = T[0].life / T[0].l0, W = [], AL = [];
  ctx.save(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'source-over';      // sin halos heredados de otros efectos (velaban media pantalla)
  for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - 3), i1 = Math.min(n - 1, i + 3), a = T[i0].t, b = T[i1].t, s = T[i], dx = s.t[0] - s.h[0], dy = s.t[1] - s.h[1], v = Math.abs((b[0] - a[0]) * dy - (b[1] - a[1]) * dx) / ((Math.hypot(dx, dy) || 1) * (i1 - i0)), lf = lerp(l0, 1, i / (n - 1));      // sólo cuenta el barrido (lo que la punta avanza de través a la hoja)
    W.push(sst(4, 10, v) * sst(0, .22, i / (n - 1))); AL.push(Math.pow(clamp(lf, 0, 1), 1.5) * W[i]); }
  for (let q = 0; q < 2; q++) for (let i = 1; i < n - 1; i++) { W[i] = (W[i - 1] + 2 * W[i] + W[i + 1]) / 4; AL[i] = (AL[i - 1] + 2 * AL[i] + AL[i + 1]) / 4; }
  const E = chaikin(T.map(s => s.t), 2), Q = chaikin(T.map((s, i) => { const f = .27 * W[i] * Math.pow(clamp(lerp(l0, 1, i / (n - 1)), 0, 1), .9); return [lerp(s.t[0], s.h[0], f), lerp(s.t[1], s.h[1], f)]; }), 2), m = E.length;
  const al = j => { const x = j / (m - 1) * (n - 1), i = Math.min(n - 2, Math.floor(x)); return lerp(AL[i], AL[i + 1], x - i); };
  const HS = heroSprites(), sp = P.counterT > 0 ? (HS.swordG || HS.sword) : HS.sword;
  if (sp && sp.c) for (const [gi, ga] of [[n - 4, .22], [n - 8, .11]]) { const s = T[gi]; if (s && s.h && W[gi] > .25) { ctx.save(); ctx.translate(s.h[0], s.h[1]); ctx.scale(s.f * HSC * s.sc, HSC * s.sc); ctx.rotate(s.a); ctx.globalAlpha = ga * W[gi] * clamp(L.life / L.l0, 0, 1); blit(ctx, sp); ctx.restore(); } } ctx.globalAlpha = 1;
  for (let i = 1; i < m; i++) { const a = al(i - .5); if (a < .012) continue; const e0 = E[i - 1], e1 = E[i], q0 = Q[i - 1], q1 = Q[i];
    ctx.fillStyle = `rgba(${c},${a * .58})`; ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(q1[0], q1[1]); ctx.fill();
    ctx.fillStyle = `rgba(255,253,244,${a * .85})`; ctx.beginPath(); ctx.moveTo(lerp(e0[0], q0[0], .42), lerp(e0[1], q0[1], .42)); ctx.lineTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(lerp(e1[0], q1[0], .42), lerp(e1[1], q1[1], .42)); ctx.fill(); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (let i = 1; i < m; i++) { const a = al(i - .5); if (a < .03) continue; ctx.beginPath(); ctx.moveTo(E[i - 1][0], E[i - 1][1]); ctx.lineTo(E[i][0], E[i][1]); ctx.strokeStyle = `rgba(255,246,220,${a * .2})`; ctx.lineWidth = 5 + 11 * a; ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, a * 1.3)})`; ctx.lineWidth = .8 + 3.6 * a; ctx.stroke(); }
  ctx.restore();
}
// forma del tajo por movimiento: [voltear en Y, giro, apertura, aplastado en Y, segundo arco cruzado]
const ARCS = { 1: [0, .15, 1.15, 1, 0], 2: [1, .15, 1.15, 1, 0], 3: [0, 0, .5, .7, 0], 4: [0, .5, 1.1, 1, 1], 5: [0, .06, 1.45, .5, 0], 6: [0, -.12, 1.5, 1.12, 0], 7: [1, .32, 1.4, 1.1, 0], 8: [0, .05, 1.5, .62, 0], 9: [0, .2, 1.2, 1, 0], 10: [1, .2, 1.2, 1, 0], 11: [0, 0, 1.3, 1, 1], 13: [0, .12, 1.5, .8, 0], 14: [0, -.3, 1.25, .9, 0], 15: [0, .62, 1.55, 1.15, 0], 16: [0, .1, 1.5, .5, 0], 17: [0, -.12, 1.5, 1.15, 0], 18: [0, 0, .5, .6, 0] };
function drawArc(f, u, a) {
  const A = ARCS[f.n] || ARCS[1], hv = MOVES[f.n] && MOVES[f.n].w === 'heavy', R = (f.R || 140) * (hv ? 1.02 : .95) * (1 + u * .08);
  const c = f.gold ? ['255,170,50', '255,220,120'] : ['20,150,190', '110,236,226'], sp = A[2] * (hv ? 1.42 : 1.2), wd = R * (hv ? .4 : .26) * (1 - u * .55), hd = 1 - Math.pow(1 - Math.min(1, u * 2.6 + .25), 3), tl = Math.max(0, u * 1.5 - .45);
  for (let j = 0; j <= A[4]; j++) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.face, (A[0] ^ j ^ (f.flip | 0) ? -1 : 1) * A[3]); ctx.rotate(f.n === 11 ? u * 1.2 + j * .6 : f.rot !== undefined ? f.rot : A[1]);
    ctx.globalCompositeOperation = 'source-over'; const a0 = lerp(-sp, sp, tl), a1 = lerp(-sp, sp, hd), N = 26, aa = Math.min(1, a * 1.7);
    // media luna pintada: cuerpo translúcido, banda interior y filo blanco; se afina hacia la cola
    for (const [w, col] of [[1, `rgba(${c[0]},${aa * .6})`], [.52, `rgba(${c[1]},${aa * .7})`], [.17, `rgba(255,255,255,${aa * .95})`]]) {
      ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i <= N; i++) { const t = lerp(a0, a1, i / N); ctx.lineTo(Math.cos(t) * R, Math.sin(t) * R); }
      for (let i = N; i >= 0; i--) { const k = i / N, t = lerp(a0, a1, k), r = R - wd * w * Math.pow(Math.sin(Math.PI * Math.pow(k, 1.5)), .8); ctx.lineTo(Math.cos(t) * r, Math.sin(t) * r); }
      ctx.fill(); }
    ctx.restore(); }
}
/* estela de siluetas: copias de la heroína que se desvanecen en impulsos, espirales y esquivas */
const GH = { pool: [], i: 0, last: 0 };
function ghostOn() { const s = P.state, n = P.atkN; return s === 'dash' || (s === 'jump' && P.jumpT < .2) || (s === 'atk' && (n === 14 || n === 15 || n === 16 || n === 18)); }
function drawGhosts() {
  const live = GH.pool.filter(g => { const d = G.t - g.t; return d >= 0 && d < .26; });
  for (const g of live) { ctx.globalAlpha = .5 * (1 - (G.t - g.t) / .26); ctx.drawImage(g.c, g.x - 230, g.y - 270, 460, 360); } ctx.globalAlpha = 1;
  if (!ghostOn() || (G.t - GH.last < .045 && G.t >= GH.last)) return; GH.last = G.t;
  const k = Math.min(1.5, RS); let g = GH.pool[GH.i]; if (!g) { g = GH.pool[GH.i] = { c: document.createElement('canvas') }; } GH.i = (GH.i + 1) % 6;
  const w = Math.round(460 * k), h = Math.round(360 * k); if (g.c.width !== w) { g.c.width = w; g.c.height = h; } const x = g.c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
  x.setTransform(k, 0, 0, k, (230 - P.x) * k, (270 - P.y) * k); drawHero(x, P, P.po); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(60,200,205,.45)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; g.t = G.t; g.x = P.x; g.y = P.y;
}
// espadón mejorado: las runas despiertan (nivel 2, jade) y la hoja se templa al sol (nivel 3, oro)
function drawBladeGlow() {
  if (P.wl < 2 || P.state === 'dead') return; const w = heroWorld(P, P.po); if (!w || !w.base || !w.tip || w.light) return;
  const c = P.wl > 2 ? '255,196,90' : '90,240,214', a = .62 + .2 * Math.sin(G.t * 3.2), bx = lerp(w.base[0], w.tip[0], .2), by = lerp(w.base[1], w.tip[1], .2);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const [lw, k] of [[24, .4], [9, .9]]) { ctx.strokeStyle = `rgba(${c},${a * k})`; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(w.tip[0], w.tip[1]); ctx.stroke(); }
  if (P.wl > 2 && Math.random() < .25) parts.push({ type: 'glow', x: lerp(bx, w.tip[0], Math.random()), y: lerp(by, w.tip[1], Math.random()), vx: 0, vy: -60, life: .4, max: .4, col: c, g: 0, s: 2 + Math.random() * 2 });
  ctx.restore();
}
// aviso del combo con pausa: un destello en la mano cuando el remate está listo
function drawPause() {
  const pn = P.lastN; if (P.state === 'atk' || !((pn === 2 && P.lv >= 4) || (pn === 3 && P.lv >= 6) || (pn === 5 && P.lv >= 5)) || !pauOk()) return;
  const u = (P.since - PAU[0]) / (PAU[1] - PAU[0]), a = Math.sin(Math.PI * Math.min(1, u * 1.15 + .12)), s = 34 + 26 * (1 - u); if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(P.x + P.face * 34, P.y - 62); for (const r of [0, Math.PI / 2]) { ctx.save(); ctx.rotate(r + .3); ctx.fillStyle = `rgba(190,255,244,${a})`; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .1, s, 0); ctx.quadraticCurveTo(0, s * .1, -s, 0); ctx.fill(); ctx.restore(); } ctx.restore();
}
// aura mientras carga el golpe pesado: aro que se cierra, medidor en arco y brillo en el suelo
function drawCharge() {
  const k = P.chargeT, cx = P.x + P.face * 6, cy = P.y - 80, full = k >= 1, rdy = k >= CHG_MIN, c = full ? '255,206,96' : rdy ? '255,238,196' : '150,235,255';
  const ph = (G.t * (1.8 + 1.6 * k)) % 1, r = lerp(150, 30, ph), al = Math.min(1, k * 5);
  ctx.strokeStyle = `rgba(${c},${.55 * ph * al})`; ctx.lineWidth = 1.5 + 3.5 * ph; ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .82, 0, 0, TAU); ctx.stroke();
  ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(${c},${.22 * al})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 92, -Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.strokeStyle = `rgba(${c},${.95 * al})`; ctx.lineWidth = full ? 7 : 5; if (full) { ctx.shadowColor = '#ffce60'; ctx.shadowBlur = 16; } ctx.beginPath(); ctx.arc(cx, cy, 92, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); ctx.shadowBlur = 0;
  const ta = -Math.PI / 2 + TAU * CHG_MIN; ctx.strokeStyle = `rgba(255,255,255,${.9 * al})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(ta) * 84, cy + Math.sin(ta) * 84); ctx.lineTo(cx + Math.cos(ta) * 100, cy + Math.sin(ta) * 100); ctx.stroke();
  const s = 70 + 90 * k + (full ? Math.sin(G.t * 30) * 10 : 0); ctx.globalAlpha = (.25 + .45 * k) * al; ctx.drawImage(softSprite(c), P.x - s * 1.6, GY - s * .22, s * 3.2, s * .5); ctx.drawImage(softSprite(c), cx - s * .7, cy - s * .7, s * 1.4, s * 1.4); ctx.globalAlpha = 1;
}
function drawFx() {
  ctx.globalCompositeOperation = 'lighter';
  drawTrail(P.trail2, 1); drawTrail(P.trail, 0); if (P.state === 'charge') drawCharge();
  for (const f of fx) { const u = f.t / f.dur, a = 1 - u;
    if (f.type === 'arc') drawArc(f, u, a);
    else if (f.type === 'lance') { const L = f.len * (.55 + .6 * Math.min(1, u * 3)) / 2, h = f.w * a; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); for (const [q, c] of [[2.6, `rgba(90,226,214,${a * .4})`], [1, `rgba(240,255,252,${a})`]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -h * q, L, 0); ctx.quadraticCurveTo(0, h * q, -L, 0); ctx.fill(); } ctx.restore(); }
    else if (f.type === 'claw') { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.face * f.s, f.s); for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.shadowColor = f.col; ctx.shadowBlur = 20; ctx.lineWidth = 16 * a + 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-150 + k * 26, -170 + k * 30); ctx.quadraticCurveTo(60 + k * 20, -120 + k * 30, 90 - k * 10, 110 - k * 4); ctx.stroke(); } ctx.shadowBlur = 0; ctx.restore(); }
    else if (f.type === 'beam') { const w = f.w * (1 - u * .7), g = ctx.createLinearGradient(0, f.y, 0, f.y1); g.addColorStop(0, 'rgba(255,226,170,0)'); g.addColorStop(.3, `rgba(255,226,170,${a * .26})`); g.addColorStop(1, `rgba(255,244,220,${a * .5})`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x - w * .12, f.y); ctx.lineTo(f.x + w * .12, f.y); ctx.lineTo(f.x + w * .5, f.y1); ctx.lineTo(f.x - w * .5, f.y1); ctx.fill(); }
    else if (f.type === 'ring') { ctx.strokeStyle = `rgba(${f.col},${a})`; ctx.lineWidth = f.lw * a + 1; ctx.beginPath(); ctx.ellipse(f.x, f.y, lerp(f.r0, f.r1, 1 - a * a), lerp(f.r0, f.r1, 1 - a * a) * (f.flat || 1), 0, 0, TAU); ctx.stroke(); }
    else if (f.type === 'flare') { const s = f.s * (.4 + u * .8); for (const r of [0, Math.PI / 2, .78, -.78]) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(r); ctx.fillStyle = `rgba(${f.col},${a * (r === .78 || r === -.78 ? .4 : .9)})`; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .08, s, 0); ctx.quadraticCurveTo(0, s * .08, -s, 0); ctx.fill(); ctx.restore(); } }
    else if (f.type === 'streak') { const c = f.solar ? '255,170,70' : '120,225,255'; ctx.save(); ctx.translate(f.x - f.face * 46, f.y - 64); ctx.scale(1.9, .72); const g = ctx.createRadialGradient(f.face * 14, 0, 2, 0, 0, 46); g.addColorStop(0, `rgba(${c},${a * .34})`); g.addColorStop(.55, `rgba(${c},${a * .14})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.fill(); ctx.restore(); for (let k = 0; k < 3; k++) { const yy = f.y - 30 - k * 30 - (f.x * 7 + k * 13) % 9, g2 = ctx.createLinearGradient(f.x - f.face * 130, 0, f.x, 0); g2.addColorStop(0, `rgba(${c},0)`); g2.addColorStop(1, `rgba(255,255,255,${a * .5})`); ctx.strokeStyle = g2; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(f.x - f.face * (90 + k * 16), yy); ctx.lineTo(f.x - f.face * 8, yy); ctx.stroke(); } }
    else if (f.type === 'roar') {   // grito de Týr: resplandor que se abre y rayas de viento que salen despedidas
      const r = f.r * (1 - a * a); ctx.globalAlpha = a * .5; ctx.drawImage(softSprite('255,214,130'), f.x - r * 1.15, f.y - r * 1.15, r * 2.3, r * 2.3); ctx.globalAlpha = 1; ctx.lineCap = 'round';
      for (let k = 0; k < 26; k++) { const an = k * TAU / 26 + (k % 3) * .07, r0 = r * (.62 + (k % 4) * .06), r1 = r * (1.02 + (k % 5) * .035), cs = Math.cos(an), sn = Math.sin(an); ctx.strokeStyle = `rgba(255,${236 - (k % 3) * 20},${190 - (k % 3) * 30},${a * (.35 + (k % 2) * .4)})`; ctx.lineWidth = 2 + (k % 3) * 1.6; ctx.beginPath(); ctx.moveTo(f.x + cs * r0, f.y + sn * r0); ctx.lineTo(f.x + cs * r1, f.y + sn * r1); ctx.stroke(); } }
    else if (f.type === 'tiwaz') {   // la runa de Týr (ᛏ) se enciende sobre su cabeza
      const s = 1 + .25 * sstep(u * 5), y = f.y - 26 * u, al = Math.min(1, u * 8) * Math.min(1, (1 - u) * 2.2); ctx.globalAlpha = al * .7; ctx.drawImage(softSprite('255,206,110'), f.x - 70, y - 70, 140, 140); ctx.globalAlpha = al; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [lw, c] of [[9, 'rgba(255,190,90,.55)'], [3.5, 'rgba(255,250,232,1)']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(f.x, y + 30 * s); ctx.lineTo(f.x, y - 30 * s); ctx.moveTo(f.x - 20 * s, y - 8 * s); ctx.lineTo(f.x, y - 30 * s); ctx.lineTo(f.x + 20 * s, y - 8 * s); ctx.stroke(); } ctx.globalAlpha = 1; }
    else if (f.type === 'ribbon') { const len = 480 * Math.sin(Math.min(1, u * 1.6) * Math.PI * .5) * (u > .7 ? (1 - u) / .3 : 1); ctx.shadowColor = '#3ff0d8'; ctx.shadowBlur = 22; for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? 'rgba(255,255,255,.95)' : 'rgba(70,236,214,.9)'; ctx.lineWidth = k ? 3 : 11; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 30; i++) { const d = len * i / 30, yy = f.y + Math.sin(i * .7 + G.t * 26) * 22 * (i / 30) * (1 - i / 34); if (i) ctx.lineTo(f.x + f.face * d, yy); else ctx.moveTo(f.x, yy); } ctx.stroke(); } ctx.shadowBlur = 0; }
  }
  drawParts();
  for (const p of projs) {
    if (p.type === 'moon') { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(Math.sign(p.vx), 1); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = '#bfe0ff'; ctx.shadowBlur = 26; ctx.fillStyle = 'rgba(210,235,255,.95)'; ctx.beginPath(); ctx.arc(0, 0, 92, -1.2, 1.2); ctx.arc(-46, 0, 100, .85, -.85, true); ctx.fill(); ctx.restore(); }
    else if (p.type === 'jav') drawJav(ctx, p);
    else if (p.type === 'spear') {   // lanza de luz: halo, estela que se afila hacia atrás, asta y punta en hoja de sauce
      const L = Math.min(340, Math.abs(p.x - p.x0) + 70), a = clamp(p.life / .07, 0, 1); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(Math.sign(p.vx), 1); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * .8; ctx.drawImage(softSprite('255,206,110'), -L * .8, -54, L * .8 + 150, 108); ctx.globalAlpha = a;
      const g = ctx.createLinearGradient(-L, 0, 30, 0); g.addColorStop(0, 'rgba(255,190,90,0)'); g.addColorStop(.6, 'rgba(255,214,130,.5)'); g.addColorStop(1, 'rgba(255,244,214,.95)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(-L * .35, -11, 30, -7); ctx.lineTo(30, 7); ctx.quadraticCurveTo(-L * .35, 11, -L, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,252,240,.95)'; ctx.fillRect(-L * .55, -1.6, L * .55 + 40, 3.2);
      ctx.fillStyle = 'rgba(255,226,150,.9)'; ctx.beginPath(); ctx.moveTo(132, 0); ctx.quadraticCurveTo(84, -17, 34, -8); ctx.lineTo(22, -3); ctx.lineTo(22, 3); ctx.lineTo(34, 8); ctx.quadraticCurveTo(84, 17, 132, 0); ctx.fill();
      ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.moveTo(126, 0); ctx.quadraticCurveTo(84, -8, 40, -3); ctx.lineTo(40, 3); ctx.quadraticCurveTo(84, 8, 126, 0); ctx.fill(); ctx.restore(); }
    else if (p.type === 'rune') { const k = clamp(1 - p.life / p.max, 0, 1), r = 70; ctx.save(); ctx.translate(p.x, GY - 2); ctx.globalCompositeOperation = 'lighter'; const cg = ctx.createLinearGradient(0, -260, 0, 0); cg.addColorStop(0, 'rgba(214,140,255,0)'); cg.addColorStop(1, `rgba(214,140,255,${.08 + .3 * k * k})`); ctx.fillStyle = cg; ctx.fillRect(-r * (.25 + .75 * k), -260, r * 2 * (.25 + .75 * k), 260);
      ctx.scale(1, .26); ctx.strokeStyle = `rgba(230,180,255,${.45 + .55 * k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * .72, 0, TAU); ctx.stroke(); ctx.fillStyle = `rgba(214,140,255,${.12 + .3 * k})`; ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.fill();
      ctx.rotate(G.t * 1.6); ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.moveTo(r * .76, -8); ctx.lineTo(r * .96, 0); ctx.lineTo(r * .76, 8); ctx.moveTo(r * .2, 0); ctx.lineTo(r * .6, 0); ctx.stroke(); } ctx.restore(); }
    else if (p.type === 'quake') { const sg = Math.sign(p.vx), a = clamp(p.life / .2, 0, 1); ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 4; i++) { const x = p.x - sg * i * 22, h = (40 - i * 8) * (.8 + .2 * Math.sin(G.t * 40 + i)); ctx.fillStyle = i ? '#4a443c' : '#857b6b'; ctx.beginPath(); ctx.moveTo(x - 13, GY + 4); ctx.lineTo(x + sg * 8, GY - h); ctx.lineTo(x + 13, GY + 4); ctx.fill(); } ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5 * a; ctx.drawImage(softSprite('255,200,140'), p.x - 50, GY - 44, 100, 60); ctx.restore(); }
    else if (p.type === 'shock') { const sg = Math.sign(p.vx), a = clamp(p.life / .2, 0, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,226,150,${.8 * a})`; ctx.beginPath(); ctx.moveTo(p.x - sg * 90, GY + 8); ctx.quadraticCurveTo(p.x - sg * 10, GY - 10, p.x + sg * 26, GY - 84); ctx.quadraticCurveTo(p.x + sg * 10, GY - 12, p.x + sg * 40, GY + 8); ctx.fill(); ctx.fillStyle = `rgba(255,255,255,${.6 * a})`; ctx.beginPath(); ctx.moveTo(p.x - sg * 40, GY + 8); ctx.quadraticCurveTo(p.x, GY - 8, p.x + sg * 24, GY - 66); ctx.quadraticCurveTo(p.x + sg * 12, GY - 10, p.x + sg * 30, GY + 8); ctx.fill(); ctx.globalAlpha = .5 * a; ctx.drawImage(softSprite('255,200,110'), p.x - 110, GY - 16, 220, 44); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    else { ctx.globalCompositeOperation = 'lighter'; const c = p.ref ? '255,236,170' : TH.id === 1 ? '255,150,70' : TH.id === 2 ? '170,150,255' : '110,240,215'; const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 26); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, `rgba(${c},.8)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  }
}
function drawTexts() {
  for (const t of texts) { const life = t.label ? 1.1 : .8, a = clamp((life - t.t) / .3, 0, 1), sc = 1 + Math.max(0, .12 - t.t) * 5; ctx.globalAlpha = a;
    if (t.label) { ctx.font = `700 ${t.size}px ${FT}`; const w = ctx.measureText(t.s).width + 34, h = t.size + 14; ctx.fillStyle = 'rgba(14,8,18,.78)'; ctx.beginPath(); ctx.moveTo(t.x - w / 2 - 10, t.y); ctx.lineTo(t.x - w / 2, t.y - h / 2); ctx.lineTo(t.x + w / 2, t.y - h / 2); ctx.lineTo(t.x + w / 2 + 10, t.y); ctx.lineTo(t.x + w / 2, t.y + h / 2); ctx.lineTo(t.x - w / 2, t.y + h / 2); ctx.fill(); ctx.strokeStyle = t.col; ctx.lineWidth = 1.5; ctx.stroke(); txt(t.s, t.x, t.y + 1, t.size, t.col, 'center'); }
    else txt(t.s, t.x, t.y, t.size * sc, t.col, 'center', FT, 900, 'rgba(20,6,10,.9)');
    ctx.globalAlpha = 1; }
}
// destello al recibir un golpe: se vuelve a pintar la figura sumando luz. (Antes era ctx.filter = brightness, que obliga al navegador a
// procesar la imagen por software en cada cuadro y hundía los fps justo al pelear.)
function hitFlash(draw, a) { const al = ctx.globalAlpha; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * a; draw(); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al; }
/* ---------- escenografía con profundidad ---------- */
const SCN = [{ sky: ['rgba(255,214,150,0)', '#e9b46a', '#5a3418'], wood: ['#6e4424', '#8a5a30', '#4a2c16'], rope: '#3a2414', cloth: ['rgba(255,214,120,.94)', 'rgba(236,150,56,.95)'], ink: 'rgba(86,44,12,.5)', sil: '#3a1a08' },
  { sky: ['rgba(255,150,90,0)', '#b04a2c', '#2a0c0c'], wood: ['#4a241c', '#6a3426', '#2c120e'], rope: '#1e0c0a', cloth: ['rgba(255,170,96,.94)', 'rgba(214,80,40,.95)'], ink: 'rgba(90,20,10,.5)', sil: '#2a0a06' },
  { sky: ['rgba(170,200,240,0)', '#7f9cc8', '#0c1430'], wood: ['#3a4666', '#55658c', '#1c2440'], rope: '#0e1428', cloth: ['rgba(214,236,255,.9)', 'rgba(150,196,240,.92)'], ink: 'rgba(40,70,130,.45)', sil: '#0c1838' }];
// puente colgante sobre un barranco: el barranco, las tablas y la baranda del fondo van detrás de los personajes; la baranda de delante, por encima
// el puente colgante cede bajo el peso: se hunde en V donde pisa la heroína (más en el centro del vano, nada junto a las torres) y vuelve a subir cuando sale
function deckUpd() { const b = G.bridge; if (!b) { G.brW = 0; return; } const on = P.x > b.x0 && P.x < b.x1 && P.y > GY - 60; if (on && !(G.brW > .02)) G.brX = P.x; G.brX = lerp(G.brX === undefined ? P.x : G.brX, clamp(P.x, b.x0 + 60, b.x1 - 60), .25); G.brW = lerp(G.brW || 0, on ? 1 + (P.landT > 0 ? .5 : 0) : 0, .1); }
function deckY(x) { const b = G.bridge, w = G.brW || 0; if (!b || w < .01 || x <= b.x0 || x >= b.x1) return 0; const xp = G.brX, D = 15 * Math.pow(Math.sin(Math.PI * (xp - b.x0) / (b.x1 - b.x0)), .6) * w, k = x < xp ? (x - b.x0) / (xp - b.x0) : (b.x1 - x) / (b.x1 - xp); return D * Math.pow(clamp(k, 0, 1), 1.25); }
function onDeck(e, fn) { const d = deckY(e.x) * clamp(1 - (GY - e.y) / 160, 0, 1); if (d > .3) { ctx.save(); ctx.translate(0, d); fn(); ctx.restore(); } else fn(); }
function drawBridge(back) {
  const b = G.bridge; if (!b || b.x1 < G.cam - 120 || b.x0 > G.cam + W + 120) return; const c = SCN[TH.id], L = b.x1 - b.x0, sag = x => Math.sin(clamp((x - b.x0) / L, 0, 1) * Math.PI);
  const wv = deckY;
  const rope = (y0, k, lw, col, m) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); for (let x = b.x0 - 40; x <= b.x1 + 40; x += 16) { const y = y0 + sag(x) * k + wv(x) * (m || .85); x === b.x0 - 40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); };
  const tower = (x, h, w) => { const g = ctx.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, c.wood[2]); g.addColorStop(.5, c.wood[1]); g.addColorStop(1, c.wood[2]); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, GY + 20); ctx.lineTo(x - w * .78, GY - h); ctx.lineTo(x, GY - h - 12); ctx.lineTo(x + w * .78, GY - h); ctx.lineTo(x + w, GY + 20); ctx.fill(); ctx.strokeStyle = c.rope; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - w * .86, GY - h + 16 + k * 5); ctx.lineTo(x + w * .86, GY - h + 13 + k * 5); ctx.stroke(); } };
  if (back) {
    // el barranco: se vuelve a ver el paisaje lejano por el hueco, con bruma al fondo y agujas de roca que suben desde abajo
    ctx.save(); ctx.beginPath(); ctx.rect(b.x0, -400, L, H + 800); ctx.clip(); const m = ctx.getTransform(); ctx.setTransform(G._m0); drawSky(ctx, TH, G.cam, 40); ctx.setTransform(m);
    const g = ctx.createLinearGradient(0, GY - 104, 0, H + 40); g.addColorStop(0, c.sky[0]); g.addColorStop(.5, rgba(c.sky[1], .5)); g.addColorStop(1, c.sky[2]); ctx.fillStyle = g; ctx.fillRect(b.x0, GY - 104, L, H - GY + 400);
    for (let i = 0; i < 7; i++) { const x = b.x0 + L * (.08 + i * .14) + (i % 2) * 40 - (G.cam - b.x0) * .12, hh = 30 + (i * 37 % 70), w = 46 + (i * 53 % 50); ctx.fillStyle = i % 2 ? 'rgba(20,24,44,.5)' : 'rgba(30,34,58,.36)'; ctx.beginPath(); ctx.moveTo(x - w, H + 80); ctx.lineTo(x - w * .5, GY + 70 - hh); ctx.lineTo(x - w * .1, GY + 40 - hh); ctx.lineTo(x + w * .3, GY + 62 - hh); ctx.lineTo(x + w, H + 80); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(b.x0 + L * (.06 + i * .115) + Math.sin(G.t * .15 + i) * 30, GY + 46 + i % 3 * 30, 170, 13, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
    // las dos montañas: un peñasco alto a cada lado que cierra el bosque y la pared de roca que cae a pico
    for (const [x, d] of [[b.x0, 1], [b.x1, -1]]) { const g3 = ctx.createLinearGradient(x - d * 200, GY - 420, x + d * 60, GY); g3.addColorStop(0, c.wood[1]); g3.addColorStop(.6, c.wood[2]); g3.addColorStop(1, TH.fg); ctx.fillStyle = g3; ctx.beginPath(); ctx.moveTo(x - d * 330, GY + 4); ctx.lineTo(x - d * 300, GY - 210); ctx.lineTo(x - d * 236, GY - 300); ctx.lineTo(x - d * 190, GY - 520); ctx.lineTo(x - d * 120, GY - 470); ctx.lineTo(x - d * 84, GY - 610); ctx.lineTo(x - d * 30, GY - 540); ctx.lineTo(x + d * 6, GY - 330); ctx.lineTo(x + d * 44, GY - 250); ctx.lineTo(x + d * 30, GY - 120); ctx.lineTo(x + d * 62, GY - 40); ctx.lineTo(x + d * 30, GY + 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(x - d * 84, GY - 610); ctx.lineTo(x - d * 30, GY - 540); ctx.lineTo(x + d * 6, GY - 330); ctx.lineTo(x - d * 60, GY - 300); ctx.lineTo(x - d * 100, GY - 440); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(x - d * 190, GY - 520); ctx.lineTo(x - d * 120, GY - 470); ctx.lineTo(x - d * 150, GY - 200); ctx.lineTo(x - d * 236, GY - 300); ctx.fill(); }
    for (const [x, d] of [[b.x0, 1], [b.x1, -1]]) { const g2 = ctx.createLinearGradient(x - d * 60, 0, x + d * 90, 0); g2.addColorStop(0, TH.fg); g2.addColorStop(1, c.wood[2]); ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(x - d * 90, GY - 8); ctx.lineTo(x + d * 14, GY - 4); ctx.lineTo(x + d * 44, GY + 22); ctx.lineTo(x + d * 30, GY + 60); ctx.lineTo(x + d * 76, GY + 96); ctx.lineTo(x + d * 52, GY + 150); ctx.lineTo(x + d * 110, H + 120); ctx.lineTo(x - d * 90, H + 120); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + d * 14, GY - 4); ctx.lineTo(x + d * 44, GY + 22); ctx.lineTo(x + d * 30, GY + 60); ctx.lineTo(x + d * 76, GY + 96); ctx.stroke(); }
    tower(b.x0 - 30, 150, 11); tower(b.x1 + 30, 150, 11); rope(GY - 142, 62, 3.6, c.rope);
    ctx.strokeStyle = c.rope; ctx.lineWidth = 1.6; for (let x = b.x0 + 20; x < b.x1; x += 60) { ctx.beginPath(); ctx.moveTo(x, GY - 142 + sag(x) * 62 + wv(x) * .85); ctx.lineTo(x + 5, GY - 2 + sag(x) * 3 + wv(x)); ctx.stroke(); }
    rope(GY + 9, 3, 5.5, c.rope, 1);
    for (let x = b.x0 - 8, i = 0; x < b.x1 + 4; x += 25, i++) { const y = GY - 4 + sag(x) * 3 + (i * 7 % 3) * .6 + wv(x + 11); ctx.fillStyle = c.wood[2]; ctx.fillRect(x, y + 7, 22, 6); ctx.fillStyle = c.wood[i % 3 ? 1 : 0]; ctx.fillRect(x, y, 22, 8); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, y, 22, 1.6); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x + 6 + i % 4 * 3, y + 2, 1.2, 5); }
  } else {
    rope(GY - 92, 50, 4.8, c.rope); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let x = b.x0 - 40; x <= b.x1 + 40; x += 16) { const y = GY - 93.6 + sag(x) * 50 + wv(x) * .85; x === b.x0 - 40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
    ctx.strokeStyle = c.rope; ctx.lineWidth = 2.2; for (let x = b.x0 + 50; x < b.x1; x += 60) { ctx.beginPath(); ctx.moveTo(x, GY - 92 + sag(x) * 50 + wv(x) * .85); ctx.lineTo(x - 5, GY + 8 + sag(x) * 3 + wv(x)); ctx.stroke(); }
    tower(b.x0 - 46, 112, 13); tower(b.x1 + 46, 112, 13);
  }
}
// casa larga: un interior de madera (pared, vigas, faroles y suelo de tablas) dentro del cual cuelgan los lienzos; el marco de la puerta y el techo van por delante
function drawHall(back) {
  const h = G.hall; if (!h || h.x1 < G.cam - 160 || h.x0 > G.cam + W + 160) return; const c = SCN[TH.id], L = h.x1 - h.x0, top = GY - 430, warm = TH.id === 2 ? '170,215,255' : '255,190,110';
  if (back) {
    const g = ctx.createLinearGradient(0, top, 0, GY); g.addColorStop(0, c.wood[2]); g.addColorStop(.6, c.wood[0]); g.addColorStop(1, c.wood[2]); ctx.fillStyle = g; ctx.fillRect(h.x0, top - 300, L, GY - top + 304);
    ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2; for (let x = h.x0 + 23; x < h.x1; x += 46) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, GY); ctx.stroke(); }
    ctx.fillStyle = c.wood[2]; ctx.fillRect(h.x0, GY - 286, L, 16); ctx.fillRect(h.x0, GY - 60, L, 12); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(h.x0, GY - 286, L, 3);
    // ventanas altas con luz y escudos colgados
    for (let x = h.x0 + 150, i = 0; x < h.x1 - 100; x += 300, i++) { const wg = ctx.createLinearGradient(0, GY - 400, 0, GY - 310); wg.addColorStop(0, `rgba(${warm},.9)`); wg.addColorStop(1, `rgba(${warm},.35)`); ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(x - 26, GY - 310); ctx.lineTo(x - 26, GY - 380); ctx.quadraticCurveTo(x, GY - 414, x + 26, GY - 380); ctx.lineTo(x + 26, GY - 310); ctx.fill(); ctx.strokeStyle = c.wood[2]; ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, GY - 400); ctx.lineTo(x, GY - 310); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createLinearGradient(x, GY - 380, x + 150, GY); lg.addColorStop(0, `rgba(${warm},.2)`); lg.addColorStop(1, `rgba(${warm},0)`); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - 26, GY - 380); ctx.lineTo(x + 26, GY - 380); ctx.lineTo(x + 230, GY); ctx.lineTo(x + 60, GY); ctx.fill(); ctx.restore();
      const sx = x + 150, sy = GY - 226, cols = ['#8c2a24', '#2c4a7a', '#c9a24a']; ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(sx + 3, sy + 4, 30, 0, TAU); ctx.fill(); ctx.fillStyle = cols[i % 3]; ctx.beginPath(); ctx.arc(sx, sy, 29, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, 29, -.4, 1.1); ctx.fill(); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, 29, Math.PI - .4, Math.PI + 1.1); ctx.fill(); ctx.strokeStyle = '#8f8a86'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sx, sy, 28, 0, TAU); ctx.stroke(); ctx.fillStyle = '#b8b2aa'; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, TAU); ctx.fill(); }
    // pilares del fondo
    for (let x = h.x0 + 300; x < h.x1 - 200; x += 300) { const pg = ctx.createLinearGradient(x - 16, 0, x + 16, 0); pg.addColorStop(0, c.wood[2]); pg.addColorStop(.45, c.wood[1]); pg.addColorStop(1, c.wood[2]); ctx.fillStyle = pg; ctx.fillRect(x - 15, top, 30, GY - top); ctx.fillStyle = c.wood[2]; ctx.fillRect(x - 22, GY - 300, 44, 14); ctx.fillRect(x - 21, GY - 14, 42, 16); }
    // suelo de tablas
    const fg = ctx.createLinearGradient(0, GY - 2, 0, H); fg.addColorStop(0, c.wood[1]); fg.addColorStop(1, c.wood[2]); ctx.fillStyle = fg; ctx.fillRect(h.x0, GY - 3, L, H - GY + 300); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.6; for (let x = h.x0; x < h.x1; x += 62) { ctx.beginPath(); ctx.moveTo(x, GY - 3); ctx.lineTo(x - 40, H + 80); ctx.stroke(); } ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(h.x0, GY - 3, L, 2);
    // faroles
    ctx.save(); for (let x = h.x0 + 230, i = 0; x < h.x1 - 80; x += 300, i++) { const ly = GY - 250 + Math.sin(G.t * 1.3 + i) * 3; ctx.strokeStyle = c.rope; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, ly - 16); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(softSprite(warm), x - 150, ly - 150, 300, 300); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(${warm},1)`; ctx.beginPath(); ctx.moveTo(x - 10, ly - 14); ctx.lineTo(x + 10, ly - 14); ctx.lineTo(x + 13, ly + 12); ctx.lineTo(x - 13, ly + 12); ctx.fill(); ctx.strokeStyle = c.rope; ctx.lineWidth = 2.5; ctx.stroke(); } ctx.restore();
  } else {
    // techo y cabios por delante, y los marcos de las dos puertas
    ctx.fillStyle = c.wood[2]; ctx.fillRect(h.x0 - 30, top - 400, L + 60, 420); ctx.fillStyle = c.wood[0]; for (let x = h.x0; x < h.x1; x += 150) { ctx.beginPath(); ctx.moveTo(x, top + 20); ctx.lineTo(x + 75, top + 62); ctx.lineTo(x + 150, top + 20); ctx.lineTo(x + 150, top + 6); ctx.lineTo(x + 75, top + 46); ctx.lineTo(x, top + 6); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(h.x0 - 30, top + 20, L + 60, 6);
    for (const x of [h.x0, h.x1]) { const pg = ctx.createLinearGradient(x - 26, 0, x + 26, 0); pg.addColorStop(0, c.wood[2]); pg.addColorStop(.5, c.wood[1]); pg.addColorStop(1, c.wood[2]); ctx.fillStyle = pg; ctx.fillRect(x - 24, top, 48, GY - top - 190); ctx.fillStyle = c.wood[2]; ctx.fillRect(x - 34, GY - 204, 68, 16); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, top + 30); ctx.lineTo(x - 8, GY - 206); ctx.stroke(); }
  }
}
// lienzos a contraluz: tapan a los personajes y solo se ve su sombra proyectada en la tela
let SIL = null;
function drawVeils() {
  for (const v of G.veils || []) { if (v.x0 + v.w < G.cam - 60 || v.x0 > G.cam + W + 60) continue;
    const c = SCN[TH.id], n = Math.max(2, Math.round(v.w / 132)), pw = v.w / n, top = GY - 318, P4 = [];
    for (let i = 0; i < n; i++) { const x = v.x0 + i * pw, a = i % 2 ? 16 : 0, b = i % 2 ? 0 : 16, sw = Math.sin(G.t * .8 + i * 1.7) * 3; P4.push([x + 4, top + a, x + pw - 4, top + b, x + pw - 4 + sw, GY + 5, x + 4 + sw, GY + 5]); }
    const path = () => { ctx.beginPath(); for (const p of P4) { ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.lineTo(p[6], p[7]); ctx.closePath(); } };
    // sombras de quien pelea detrás
    const m = ctx.getTransform(), sw = Math.ceil(cv.width / 2), sh = Math.ceil(cv.height / 2); if (!SIL || SIL.width !== sw || SIL.height !== sh) { SIL = document.createElement('canvas'); SIL.width = sw; SIL.height = sh; }
    const sx = SIL.getContext('2d'); sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, sw, sh); sx.setTransform(m.a / 2, m.b / 2, m.c / 2, m.d / 2, m.e / 2, m.f / 2);
    for (const e of enemies) if (e.x > v.x0 - 220 && e.x < v.x0 + v.w + 220) drawSmall(sx, e); if (boss) drawWolf(sx, boss, G.t); if (P.po && P.x > v.x0 - 260 && P.x < v.x0 + v.w + 260) drawHero(sx, P, P.po);
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = c.sil; sx.fillRect(0, 0, sw, sh);
    // tela iluminada desde atrás
    const g = ctx.createLinearGradient(0, top, 0, GY); g.addColorStop(0, c.cloth[0]); g.addColorStop(1, c.cloth[1]); ctx.fillStyle = g; path(); ctx.fill();
    ctx.save(); path(); ctx.clip();
    { const gl = ctx.createRadialGradient(v.x0 + v.w / 2, GY - 150, 20, v.x0 + v.w / 2, GY - 150, v.w * .7); gl.addColorStop(0, 'rgba(255,255,255,.3)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(v.x0, top - 20, v.w, 340); }
    // dibujo de la tela: cenefas, un lobo que persigue al sol y una fila de runas
    ctx.strokeStyle = c.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const p of P4) { const x0 = p[0], x1 = p[2], cx = (x0 + x1) / 2; ctx.lineWidth = 2; for (const y of [top + 40, top + 48, GY - 34, GY - 26]) { ctx.beginPath(); ctx.moveTo(x0 + 8, y); ctx.lineTo(x1 - 8, y); ctx.stroke(); }
      ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = x0 + 10; x <= x1 - 10; x += 4) { const y = top + 62 + Math.sin((x - x0) * .16) * 7; x === x0 + 10 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.beginPath(); for (let x = x0 + 10; x <= x1 - 10; x += 4) { const y = top + 62 - Math.sin((x - x0) * .16) * 7; x === x0 + 10 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
      ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, GY - 196, 22, 0, TAU); ctx.stroke(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 28, GY - 196 + Math.sin(a) * 28); ctx.lineTo(cx + Math.cos(a) * 38, GY - 196 + Math.sin(a) * 38); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - 40, GY - 110); ctx.quadraticCurveTo(cx - 30, GY - 140, cx - 4, GY - 132); ctx.lineTo(cx + 22, GY - 150); ctx.lineTo(cx + 20, GY - 132); ctx.lineTo(cx + 42, GY - 122); ctx.lineTo(cx + 20, GY - 112); ctx.quadraticCurveTo(cx, GY - 96, cx - 40, GY - 110); ctx.stroke();
      ctx.lineWidth = 1.8; for (let k = 0; k < 4; k++) { const rx = x0 + 18 + k * (x1 - x0 - 36) / 3, ry = GY - 70; ctx.beginPath(); ctx.moveTo(rx, ry - 12); ctx.lineTo(rx, ry + 12); if (k % 2) { ctx.moveTo(rx, ry - 12); ctx.lineTo(rx + 8, ry - 4); ctx.lineTo(rx, ry + 2); } else { ctx.moveTo(rx - 7, ry - 6); ctx.lineTo(rx + 7, ry + 6); } ctx.stroke(); } }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = .26; ctx.drawImage(SIL, 10, -6, cv.width + 20, cv.height + 12); ctx.globalAlpha = .82; ctx.drawImage(SIL, 0, 0, cv.width, cv.height); ctx.globalAlpha = 1; ctx.restore();
    // marcos, cuerda y postes
    ctx.strokeStyle = c.rope; ctx.lineWidth = 5; ctx.lineJoin = 'miter'; path(); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.4; ctx.beginPath(); for (const p of P4) { ctx.moveTo(p[0] + 3, p[1] + 3); ctx.lineTo(p[2] - 3, p[3] + 3); } ctx.stroke();
    ctx.strokeStyle = c.rope; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(v.x0 - 30, top - 26); ctx.quadraticCurveTo(v.x0 + v.w / 2, top + 4, v.x0 + v.w + 30, top - 26); ctx.stroke();
    for (const x of [v.x0 - 30, v.x0 + v.w + 30]) { const g2 = ctx.createLinearGradient(x - 9, 0, x + 9, 0); g2.addColorStop(0, c.wood[2]); g2.addColorStop(.5, c.wood[1]); g2.addColorStop(1, c.wood[2]); ctx.fillStyle = g2; ctx.fillRect(x - 8, top - 40, 16, GY - top + 52); }
  }
}
const SLOPE = .1;
function slopeK(cam) { const s = G.set, fl = s && s.k === 2 ? clamp(Math.max(s.x0 - cam - W, cam - s.x1) / 700, 0, 1) : 1; return !G.noSlope && TH && TH.id === 2 && G.mode !== 'story' && G.mode !== 'title' ? SLOPE * clamp((G.bx0 - 200 - cam) / 700, 0, 1) * sstep(fl) : 0; }   // el lago helado es un rellano: la cuesta se allana al acercarse a él
// paraje propio de cada acto y altares de camino (el dibujo está al final de enemies.js)
function drawSet(back) { const s = G.set; if (!s || s.x1 < G.cam - 200 || s.x0 > G.cam + W + 200) return; (s.k === 0 ? drawFord : s.k === 1 ? drawVillage : drawLake)(ctx, s, back, TH, G.t, G.cam); }
function drawShrines() { for (const s of G.shr || []) if (s.x > G.cam - 200 && s.x < G.cam + W + 200) drawShrine(ctx, s, TH, G.t); }
function renderWorld(showActors) {
  // temblor: más corto y con un leve acercamiento que tapa los bordes (antes al sacudirse la pantalla se veía el borde del escenario)
  const shk = Math.min(G.shake, 16) * .7, sx = (Math.random() - .5) * shk * 2, sy = (Math.random() - .5) * shk * 2, cam = G.cam, zz = 1 + shk / 300;
  // cuesta arriba: el mundo se dibuja inclinado (el suelo sube hacia la derecha) y el fondo lejano se hunde al ganar altura; la lógica sigue siendo plana
  const sk = slopeK(cam), shear = () => { ctx.translate(0, sk * W * .45); ctx.transform(1, -sk, 0, 1, 0, 0); };
  ctx.save(); if (shk > .3) { ctx.translate(W / 2, H / 2); ctx.scale(zz, zz); ctx.translate(-W / 2 + sx, -H / 2 + sy); } G._m0 = ctx.getTransform(); if (G.camY) ctx.translate(0, -G.camY);   // caída al barranco: la cámara baja con ella
  if (sk) { drawSky(ctx, TH, cam, cam * .02); ctx.save(); shear(); for (const L of TH.back) { if (L === TH.back[0] && bgOn(TH)) continue; drawTile(ctx, L, cam, Math.min(170, cam * sk * (1 - L[1]) * .3)); } ctx.fillStyle = TH.fg; ctx.fillRect(-20, H - 4, W + 40, 400); drawTile(ctx, TH.groundL, cam); ctx.restore(); } else drawBack(ctx, TH, cam);
  drawMist(0); drawAmb(0);
  ctx.save(); if (sk) shear(); ctx.translate(-cam, 0);
  if (showActors) {
    const sl = [];
    for (const e of enemies) { if (e.x < cam - 400 || e.x > cam + W + 400) continue;
      if (e.type === 'draugr') { const hk = clamp(1 - (GY - e.y) / 420, .35, 1) * (e.golem ? 1.7 : 1); sl.push({ fn: x => drawSmall(x, e), alt: GY - e.y, x: e.x, r: e.golem ? 190 : 130, h: e.golem ? 250 : 190, key: e, every: e.air ? 2 : 4, ph: sl.length % 4 }); if (e.spawnT <= 0) shadow(e.x, e.y, 34 * hk, (e.dead ? clamp(.5 - e.t, 0, .5) : .5) * hk); }
      else { const k = clamp(1 - (GY - e.y) / 520, .25, 1) * (e.dead ? clamp(1 - e.t / .4, 0, 1) : 1), c = TH.id === 1 ? '255,150,70' : TH.id === 2 ? '150,130,255' : '110,240,215'; shadow(e.x, GY, 20, .22 * k); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (e.crow ? 0 : .34) * k; ctx.drawImage(softSprite(e.witch ? '214,140,255' : c), e.x - 120, GY - 12, 240, 44); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }
    if (boss) { const S = boss.S, k = clamp(1 - (GY - boss.y) / 420, 0, 1), fa = boss.st === 'dead' ? clamp(1 - (boss.t - 1.6) / 1.8, 0, 1) : 1; sl.push({ fn: x => drawWolf(x, boss, G.t), alt: GY - boss.y, al: fa, x: boss.x, r: 470 * S, h: 420 * S, key: boss, every: 4 });
      shadow(boss.x - boss.face * 14 * S, GY, 190 * S * (.6 + .4 * k), (.2 + .16 * k) * fa); if (k > .05) { shadow(boss.x - boss.face * 128 * S, GY, 62 * S, .42 * k * fa); shadow(boss.x + boss.face * 100 * S, GY, 62 * S, .42 * k * fa); } }
    if (P.po && !G.trip && !overVoid()) sl.push({ fn: x => drawHero(x, P, P.po), alt: GY - P.y, x: P.x, r: 250, h: 210, key: P, every: 3, ph: 1 });
    castShadows(sl, cam, cam); if (!G.trip && !overVoid()) shadow(P.x, P.y, 26 * clamp(1 - (GY - P.y) / 400, .4, 1), .55 * clamp(1 - (GY - P.y) / 500, .3, 1));
    deckUpd(); drawBridge(1); drawHall(1); drawSet(1); drawShrines(); drawExit(0); drawDecals(); drawHaz();   // las marcas del suelo van encima de las tablas del puente y de la casa
    if (boss) { const dd = boss.st === 'dead'; if (dd) ctx.globalAlpha = clamp(1 - (boss.t - 1.6) / 1.8, 0, 1); drawWolf(ctx, boss, G.t); if (boss.flash > 0) hitFlash(() => drawWolf(ctx, boss, G.t), .42); ctx.globalAlpha = 1;
      if (boss.bind > 0) { ctx.strokeStyle = '#46ecd6'; ctx.shadowColor = '#46ecd6'; ctx.shadowBlur = 16; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(boss.x + (i - 1.5) * 80 * boss.S, boss.y - 130 * boss.S, 40, 120 * boss.S, Math.sin(G.t * 6 + i) * .2, 0, TAU); ctx.stroke(); } ctx.shadowBlur = 0; }
      if (boss.st === 'down') for (let i = 0; i < 3; i++) { const a = G.t * 4 + i * 2.1, h = headPos(boss); txt('✦', h[0] - boss.face * 60 + Math.cos(a) * 46, h[1] + 40 + Math.sin(a) * 14, 26, '#ffe070', 'center'); } }
    for (const e of enemies) onDeck(e, () => { drawSmall(ctx, e); if (e.flash > 0) hitFlash(() => drawSmall(ctx, e), .6); });
    if (P.po) { drawGhosts(); onDeck(P, () => { drawHero(ctx, P, P.po); drawBladeGlow(); }); drawPause(); }
    drawExit(2); drawBridge(0); drawVeils(); drawHall(0); drawSet(0);
    drawFx(); drawTexts();
  }
  ctx.restore(); drawMist(1); drawAmb(1); const bz = G.bridge && G.bridge.x1 > cam && G.bridge.x0 < cam + W ? G.bridge : G.exit && G.exit.k === 0 && G.exit.x < cam + W ? { x0: G.exit.x - 34, x1: G.exit.x + 1e5 } : null, fgClip = () => { if (bz) { ctx.beginPath(); ctx.rect(-60, -400, bz.x0 - cam + 30, H + 900); ctx.rect(bz.x1 - cam + 30, -400, W + 400, H + 900); ctx.clip(); } };
  if (sk) { ctx.save(); shear(); fgClip(); drawTile(ctx, TH.fgL, cam); ctx.fillStyle = TH.fg; ctx.fillRect(-20, H - 2, W + 40, 400); ctx.restore(); } else if (bz) { ctx.save(); fgClip(); drawTile(ctx, TH.fgL, cam); ctx.restore(); } drawFront(ctx, TH, cam, G.rt, !!sk || !!bz); if (showActors) drawExit(3); ctx.restore();
}
function bar(x, y, w, h, v, dv, c0, c1) {
  ctx.fillStyle = 'rgba(10,6,14,.72)'; ctx.beginPath(); ctx.moveTo(x - 8, y + h / 2); ctx.lineTo(x, y - 3); ctx.lineTo(x + w, y - 3); ctx.lineTo(x + w + 8, y + h / 2); ctx.lineTo(x + w, y + h + 3); ctx.lineTo(x, y + h + 3); ctx.fill(); ctx.strokeStyle = 'rgba(232,184,74,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
  if (dv > v) { ctx.fillStyle = 'rgba(255,240,220,.85)'; ctx.fillRect(x, y, w * clamp(dv, 0, 1), h); }
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(x, y, w * clamp(v, 0, 1), h); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, y, w * clamp(v, 0, 1), h * .35);
}
// centro de cada runa en el marcador; en pantalla táctil ese mismo rombo es el botón
function runeXY(i) { const xR = (G.bar ? 330 : 0) + (G.sR || 0); return TOUCH ? [W - 60 - xR - i * 92, 62] : [W - 190 - xR + i * 62, 66 + (i === 1 ? 26 : 0)]; }
// centro y radio de los botones de habilidad: en táctil forman un segundo arco a la izquierda de Pesado y Salto (al alcance del pulgar derecho, sin pisar ningún botón); con teclado van bajo las pociones
function abXY(i) { const vm = G.vm || 7.2; return TOUCH ? [W - Math.max(0, (G.mR || 0) - 244.8) - [39.5, 36][i] * vm, H - [8.5, 21.5][i] * vm, 5 * vm] : [68 + i * 72 + (G.bar ? Math.max(110, G.sL || 0) : (G.sL || 0)), 180, 26]; }
// botón de cada habilidad: icono (cuerno que grita / lanza), cuña oscura que se va cerrando con el tiempo de recuperación, segundos que faltan y destello al quedar lista
function drawAbil() {
  for (let i = 0; i < 2; i++) { const [x, y, r] = abXY(i), cd = AB.cd[i], ok = cd <= 0, dn = !!K['Q' + (i + 1)], fl = clamp(1 - AB.rdy[i] / .5, 0, 1), no = clamp(1 - AB.no[i] / .3, 0, 1), fr = clamp(cd / AB.max[i], 0, 1);
    ctx.save(); ctx.translate(x + Math.sin(no * 19) * 4 * no, y); const sc = (dn ? .94 : 1) * (1 + .12 * fl) * r / 36; ctx.scale(sc, sc); ctx.globalAlpha = TOUCH ? .86 : 1;
    const g = ctx.createRadialGradient(-10, -12, 2, 0, 0, 36); g.addColorStop(0, dn && ok ? 'rgba(255,206,120,.8)' : ok ? 'rgba(104,62,30,.8)' : 'rgba(44,32,30,.72)'); g.addColorStop(1, dn && ok ? 'rgba(160,90,30,.6)' : 'rgba(10,5,8,.8)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 36, 0, TAU); ctx.fill();
    ctx.globalAlpha *= ok ? 1 : .5; ctx.strokeStyle = ctx.fillStyle = '#ffe9c0'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (i === 0) { ctx.beginPath(); ctx.moveTo(-23, 4); ctx.quadraticCurveTo(-13, 3, -6, -19); ctx.lineTo(4, -5); ctx.quadraticCurveTo(-9, 10, -23, 4); ctx.fill(); ctx.lineWidth = 2.6; for (let k = 0; k < 3; k++) { ctx.globalAlpha *= .8; ctx.beginPath(); ctx.arc(-2, -12, 9 + k * 7, -1.05, .5); ctx.stroke(); } }
    else { ctx.save(); ctx.translate(-1, -5); ctx.rotate(-.62); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(10, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(27, 0); ctx.quadraticCurveTo(17, -8, 7, -3.5); ctx.lineTo(3, -8); ctx.lineTo(6, 0); ctx.lineTo(3, 8); ctx.lineTo(7, 3.5); ctx.quadraticCurveTo(17, 8, 27, 0); ctx.fill(); ctx.lineWidth = 1.8; ctx.globalAlpha *= .7; ctx.beginPath(); ctx.moveTo(-22, -7); ctx.lineTo(-10, -7); ctx.moveTo(-24, 7); ctx.lineTo(-14, 7); ctx.stroke(); ctx.restore(); }
    ctx.globalAlpha = (TOUCH ? .86 : 1) * (ok ? .9 : .4); txt(i ? 'LANZA' : 'GRITO', 0, 22, 9.5, '#ffe9c0', 'center', FT, 700);
    ctx.globalAlpha = TOUCH ? .86 : 1;
    if (!ok) { ctx.fillStyle = 'rgba(6,3,8,.62)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 36, -Math.PI / 2 + TAU * (1 - fr), Math.PI * 1.5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,216,144,.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 34.5, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - fr)); ctx.stroke(); if (cd > 1) txt('' + Math.ceil(cd), 0, -4, 25, '#fff4dc', 'center', FT, 900, 'rgba(10,6,14,.9)'); }
    ctx.strokeStyle = ok ? 'rgba(255,224,160,.95)' : 'rgba(255,216,144,.3)'; ctx.lineWidth = ok ? 2.2 : 1.5; ctx.beginPath(); ctx.arc(0, 0, 36, 0, TAU); ctx.stroke();
    if (fl > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,236,180,${fl * .4})`; ctx.beginPath(); ctx.arc(0, 0, 36, 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(255,240,200,${fl})`; ctx.lineWidth = 4 * fl + 1; ctx.beginPath(); ctx.arc(0, 0, 38 + 16 * (1 - fl), 0, TAU); ctx.stroke(); }
    ctx.restore(); if (!TOUCH) txt(i ? 'R' : 'E', x + r - 2, y + r - 2, 13, '#f4ecd8', 'center', FT, 700, 'rgba(10,6,14,.9)'); }
}
function drawHUD() {
  const hg = ctx.createLinearGradient(0, 0, 0, 170); hg.addColorStop(0, 'rgba(8,4,10,.55)'); hg.addColorStop(1, 'rgba(8,4,10,0)'); ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 170);
  const xL = G.bar ? Math.max(110, G.sL || 0) : (G.sL || 0); ctx.save(); ctx.translate(xL, 0);
  ctx.save(); ctx.translate(44, 40); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#12202c'; ctx.fillRect(-13, -13, 26, 26); ctx.strokeStyle = '#46ecd6'; ctx.lineWidth = 2; ctx.shadowColor = '#46ecd6'; ctx.shadowBlur = 10; ctx.strokeRect(-13, -13, 26, 26); ctx.fillStyle = '#46ecd6'; ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  txt('' + P.anima, 70, 41, 20, '#f4ecd8', 'left', FT, 700, 'rgba(10,6,14,.8)');
  bar(40, 66, 300 * P.max / 200, 16, P.hp / P.max, P.dhp / P.max, '#19c8c0', '#7ff7e6'); txt(`${Math.ceil(P.hp)}/${P.max}`, 48, 75, 12, '#06282a', 'left', FT, 900);
  bar(40, 92, 220, 7, P.fury / 100, 0, '#e89a2a', '#ffe27a');
  for (let i = 0; i < P.potMax; i++) { const x = 52 + i * 30, y = 124, on = i < P.pot; ctx.fillStyle = on ? '#7dffb0' : 'rgba(255,255,255,.15)'; ctx.strokeStyle = 'rgba(10,6,14,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 4, y - 14); ctx.lineTo(x + 4, y - 14); ctx.lineTo(x + 4, y - 7); ctx.quadraticCurveTo(x + 12, y - 2, x + 10, y + 7); ctx.quadraticCurveTo(x, y + 14, x - 10, y + 7); ctx.quadraticCurveTo(x - 12, y - 2, x - 4, y - 7); ctx.closePath(); ctx.stroke(); ctx.fill(); }
  if (!TOUCH) txt('H', 52 + P.potMax * 30, 124, 13, 'rgba(255,255,255,.6)', 'left');
  ctx.restore();
  const cost = [40, 30, 30], keys = ['U', 'I', 'O'], cols = ['#46ecd6', '#bfe0ff', '#ffb050'];
  for (let i = 0; i < 3; i++) { if (TOUCH && !P.skills[i]) continue; const [x, y] = runeXY(i), ok = P.skills[i] && P.fury >= cost[i]; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = 'rgba(10,6,14,.75)'; ctx.fillRect(-25, -25, 50, 50); ctx.strokeStyle = P.skills[i] ? (ok ? cols[i] : 'rgba(255,255,255,.3)') : 'rgba(255,255,255,.12)'; ctx.lineWidth = 2.5; if (ok) { ctx.shadowColor = cols[i]; ctx.shadowBlur = 12; } ctx.strokeRect(-25, -25, 50, 50); ctx.restore();
    if (P.skills[i]) { ctx.globalAlpha = ok ? 1 : .4; ctx.strokeStyle = cols[i]; ctx.fillStyle = cols[i]; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      if (i === 0) { ctx.beginPath(); ctx.moveTo(x - 14, y + 6); ctx.bezierCurveTo(x - 4, y - 20, x + 4, y + 20, x + 14, y - 6); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
      else if (i === 1) { ctx.beginPath(); ctx.arc(x - 2, y, 14, -1.3, 1.3); ctx.arc(x - 10, y, 14, .9, -.9, true); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(x + Math.cos(k * .785) * 11, y + Math.sin(k * .785) * 11); ctx.lineTo(x + Math.cos(k * .785) * 16, y + Math.sin(k * .785) * 16); ctx.stroke(); } }
      ctx.globalAlpha = 1; if (!TOUCH) txt(keys[i], x + 24, y + 26, 13, '#f4ecd8', 'center', FT, 700, 'rgba(10,6,14,.9)'); }
  }
  drawAbil();
  if (P.counterT > 0) txt('¡CONTRAGOLPE! pulsa LIGERO o PESADO', W / 2, 170, 20, '#ffe070', 'center', FT, 700, 'rgba(20,8,4,.9)');
  if (P.combo > 1) { const a = clamp(P.comboT / .5, 0, 1), rank = P.combo >= 50 ? 'RAGNARÖK' : P.combo >= 30 ? 'VALQUIRIA' : P.combo >= 18 ? 'FEROZ' : P.combo >= 8 ? 'BRAVA' : ''; ctx.globalAlpha = a; ctx.save(); ctx.translate(-(G.iR || 0), 0); txt('' + P.combo, W - 70, 190, 54, '#fff4d0', 'right', FT, 900, 'rgba(60,14,4,.9)'); txt('GOLPES', W - 62, 200, 14, '#ffd070', 'left', FT, 700, 'rgba(60,14,4,.9)'); if (rank) txt(rank, W - 66, 232, 18, '#ffb050', 'right', FT, 700, 'rgba(60,14,4,.9)'); ctx.restore(); ctx.globalAlpha = 1; }
  if (boss && boss.st !== 'dead') { const d = WOLVES[boss.kind]; const bx = (W - 620) / 2; txt(d.name, bx, 644, 20, '#f4ecd8', 'left', FT, 700, 'rgba(10,6,14,.9)'); if (boss.ph === 2) txt('ENFURECIDO', bx + 620, 646, 12, '#ff8060', 'right', FT, 700, 'rgba(10,6,14,.9)'); bar(bx, 660, 620, 12, boss.hp / boss.max, boss.dhp / boss.max, '#9a1418', '#ff4a3a'); bar(bx, 680, 620, 4, boss.post / 100, 0, '#e8b84a', '#fff0a0');
    if (G.bossBanner < 2.7) { const a = clamp(G.bossBanner / .4, 0, 1) * clamp((2.7 - G.bossBanner) / .4, 0, 1); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(8,4,10,.6)'; ctx.fillRect(0, 250, W, 150); txt(d.name, W / 2, 310, 84, '#fff0d0', 'center', FT, 900, 'rgba(40,8,8,.9)'); txt(d.title, W / 2, 372, 22, '#ffc070', 'center', FB, 600); ctx.globalAlpha = 1; } }
  { const e = G.mode === 'play' && G.enc ? G.enc.find(q => q.active && q.m) : null; if (e) { const tl = enemies.filter(q => q.totem && !q.dead).length, nb = haz.filter(q => q.type === 'burrow' && !q.out).length, lv = enemies.filter(q => !q.dead).length, s2 = e.m === 'amb' ? 'EMBOSCADA  ·  ' + (nb ? '¡YA SALEN!' : 'QUEDAN ' + lv) + (e.w2 ? '  ·  ' + (e.w2d ? 2 : 1) + ' / 2' : '') : e.m === 'elite' ? (e.el && !e.el.dead ? 'ABATE A ' + e.name : 'ACABA CON LOS QUE QUEDAN') : e.m === 'run' ? '¡CORRE!  ·  EL HIELO SE HUNDE  ·  ' + Math.max(0, Math.ceil((G.lock[1] - 250 - P.x) / 100)) + ' m' : e.m === 'hold' ? (e.left > 0 ? 'RESISTE  ·  ' + Math.ceil(e.left) + ' s' : 'ACABA CON LOS QUE QUEDAN') : (tl ?'DESTRUYE LAS PIEDRAS RÚNICAS  ·  ' + (e.n - tl) + ' / ' + e.n : 'ACABA CON LOS QUE QUEDAN');
      ctx.font = `700 17px ${FT}`; const w = ctx.measureText(s2).width + 44; ctx.fillStyle = 'rgba(8,4,10,.55)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 70, w, 32, 16); ctx.fill(); ctx.strokeStyle = 'rgba(255,216,144,.5)'; ctx.lineWidth = 1.2; ctx.stroke(); txt(s2, W / 2, 87, 17, '#ffe2a8', 'center'); } }
  if (G.banner) { const b = G.banner, a = clamp(b.t / .6, 0, 1) * clamp((4 - b.t) / .8, 0, 1); ctx.globalAlpha = a; txt('ACTO ' + ['I', 'II', 'III'][G.act], W / 2, 196, 20, '#ffd890', 'center', FT, 700, 'rgba(20,8,4,.8)'); txt(b.title, W / 2, 252, 76, '#fff4dc', 'center', FT, 900, 'rgba(40,12,4,.85)'); txt(b.sub, W / 2, 308, 26, '#ffe2a8', 'center', FB, 600, 'rgba(40,12,4,.8)'); ctx.globalAlpha = 1; }
  if (0 && G.goT > 0 && !G.lock) { const a = .5 + Math.sin(G.rt * 8) * .5; txt('AVANZA  ➤', W - 60 - (G.iR || 0), 360, 30, `rgba(255,236,170,${a})`, 'right', FT, 900, 'rgba(40,12,4,.8)'); }
  if (G.learn && !G.paused) { const L = G.learn, T = L.w ? WPN[L.w] : TECH[L.k], a = clamp(L.t / .4, 0, 1) * clamp((6.5 - L.t) / .6, 0, 1), y0 = 208 - 14 * (1 - a), col = L.w > 2 ? '#ffd27a' : '#9ff4e4';
    ctx.globalAlpha = a; const g = ctx.createLinearGradient(0, y0 - 60, 0, y0 + 96); g.addColorStop(0, 'rgba(8,4,10,0)'); g.addColorStop(.25, 'rgba(8,4,10,.74)'); g.addColorStop(.8, 'rgba(8,4,10,.74)'); g.addColorStop(1, 'rgba(8,4,10,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0 - 60, W, 156);
    txt(L.w ? 'EL ESPADÓN DESPIERTA' : 'TÉCNICA ' + L.k + ' DE 6  ·  ' + T.q.toUpperCase(), W / 2, y0 - 26, 17, col, 'center', FT, 700, 'rgba(10,6,14,.9)'); txt(T.n, W / 2, y0 + 8, 40, '#fff4dc', 'center', FT, 900, 'rgba(40,12,4,.85)');
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W / 2 - 230, y0 + 34); ctx.lineTo(W / 2 - 14, y0 + 34); ctx.moveTo(W / 2 + 14, y0 + 34); ctx.lineTo(W / 2 + 230, y0 + 34); ctx.stroke(); ctx.save(); ctx.translate(W / 2, y0 + 34); ctx.rotate(Math.PI / 4); ctx.fillStyle = col; ctx.fillRect(-4, -4, 8, 8); ctx.restore();
    txt(T.l, W / 2, y0 + 58, 19, '#f4ecd8', 'center', FB, 600, 'rgba(10,6,14,.8)'); ctx.globalAlpha = 1; }
  if (G.hintT > 0 && !G.paused && !(G.learn && G.learn.t < 6.5 && TOUCH)) { ctx.globalAlpha = clamp(G.hintT, 0, 1); const T = TECH[P.lv], s = T ? T.q.toUpperCase() + ':  ' + (TOUCH ? T.t : T.k) : TOUCH ? 'Ligero ×4  ·  Pesado ×2  ·  Esquiva  ·  Parar justo a tiempo' : 'J ligero ×4  ·  K pesado ×2  ·  L esquivar  ·  Shift parar justo a tiempo';
    if (!TOUCH) { ctx.fillStyle = 'rgba(8,4,10,.66)'; ctx.fillRect(0, H - 70, W, 70); txt(s, W / 2, H - 50, 18, '#ffe2a0', 'center', FB, 600);
      txt('A/D mover  ·  W o Espacio saltar  ·  J ligero  ·  K pesado  ·  L esquivar  ·  Shift parar (justo a tiempo = contragolpe)  ·  U I O runas  ·  E grito  ·  R lanza  ·  H poción  ·  P pausa', W / 2, H - 22, 14.5, '#f4ecd8', 'center', FB, 600); }
    else if (!G.banner && !(boss && G.bossBanner < 2.7)) { ctx.font = `700 22px ${FT}`; const w = ctx.measureText(s).width + 56; ctx.fillStyle = 'rgba(8,4,10,.6)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 148, w, 44, 22); ctx.fill(); txt(s, W / 2, 171, 22, '#ffe2a0', 'center', FT, 700); }
    ctx.globalAlpha = 1; }
  if (G.red > 0) { ctx.fillStyle = `rgba(200,20,20,${G.red * .5})`; ctx.fillRect(0, 0, W, H); } if (G.white > 0) { ctx.fillStyle = `rgba(255,255,255,${G.white})`; ctx.fillRect(0, 0, W, H); }
}
function drawTitleText(big, sub, y) { const g = ctx.createLinearGradient(0, y - 50, 0, y + 50); g.addColorStop(0, '#fffbe8'); g.addColorStop(.5, '#ffd978'); g.addColorStop(1, '#e88a2a'); ctx.shadowColor = 'rgba(40,10,0,.7)'; ctx.shadowBlur = 24; txt(big, W / 2, y, 96, g, 'center', FT, 900, 'rgba(50,14,4,.9)'); ctx.shadowBlur = 0; if (sub) txt(sub, W / 2, y + 74, 28, '#fff0cc', 'center', FB, 600, 'rgba(50,14,4,.8)'); }
// el rótulo del título (texto grande con sombra difusa) es caro de pintar en cada cuadro: se pinta una vez a la resolución real del lienzo y se reutiliza
let TLC = null, FONTV = 0; if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => FONTV++);
function titleLogo(cx, cy) {
  const key = cv.width + '|' + cv.height + '|' + W + '|' + FONTV, T = 'LA HIJA DE TÝR', font = `900 104px ${FT}`;
  if (!TLC || TLC.key !== key) {
    if (TLC) freeC(TLC.c); ctx.save(); ctx.font = font; try { ctx.letterSpacing = '10px'; } catch (e) { } const tw = ctx.measureText(T).width; ctx.restore();
    const sx = cv.width / W, sy = cv.height / H, lw = tw + 200, lh = 290, ox = Math.round((cx + 5 - lw / 2) * sx) / sx, oy = Math.round((cy - lh / 2) * sy) / sy, c = mk(Math.ceil(lw * sx), Math.ceil(lh * sy)), x = c.getContext('2d');
    x.scale(sx, sy); x.translate(-ox, -oy); const tg = x.createLinearGradient(0, cy - 60, 0, cy + 50); tg.addColorStop(0, '#fffdf0'); tg.addColorStop(.45, '#ffdf8a'); tg.addColorStop(1, '#d9781f');
    try { x.letterSpacing = '10px'; } catch (e) { } x.shadowColor = 'rgba(30,6,0,.85)'; x.shadowBlur = 30 * sx; x.shadowOffsetY = 6 * sy; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.strokeStyle = 'rgba(46,12,2,.95)'; x.lineWidth = 104 * .18; x.strokeText(T, cx + 5, cy); x.fillStyle = tg; x.fillText(T, cx + 5, cy);
    TLC = { c, key, ox, oy, w: c.width / sx, h: c.height / sy };
  }
  ctx.drawImage(TLC.c, TLC.ox, TLC.oy, TLC.w, TLC.h);
}
let TB = null;
function render() {
  if (!TH) return;
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';
  if (G.mode === 'title') {
    renderWorld(false); if (!TB) { TB = mkBoss(0, 0); TB.st = 'x'; } TB.x = W * .8; TB.y = GY; TB.face = -1; TB.pose.headA = -.2 + Math.sin(G.rt) * .05; TB.pose.jaw = .3 + Math.sin(G.rt * .7) * .15; TB.pose.crouch = .25;
    { const sl = [{ fn: x => drawWolf(x, TB, G.rt), alt: 0, scr: 1, x: TB.x, r: 470 * TB.S, h: 420 * TB.S, key: TB, every: 4 }]; if (P.po) sl.push({ fn: x => drawHero(x, P, P.po), alt: 0, x: P.x, r: 250, h: 210, key: P, every: 3, ph: 1 }); castShadows(sl, G.cam, 0); shadow(TB.x + 12, GY, 180, .34); shadow(TB.x + 118, GY, 58, .4); shadow(TB.x - 92, GY, 58, .4); shadow(P.x - G.cam, GY, 26, .55); } drawWolf(ctx, TB, G.rt);
    if (P.po) { ctx.save(); ctx.translate(-G.cam, 0); drawHero(ctx, P, P.po); ctx.restore(); }
    drawAmb(1); drawFront(ctx, TH, G.cam, G.rt);
    { const im = STIMG.PORTADA; if (im && im.complete && im.naturalWidth) { const k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1.03 + .02 * Math.sin(G.rt * .15)), iw = im.naturalWidth * k, ih = im.naturalHeight * k; ctx.drawImage(im, (W - iw) / 2, (H - ih) * .4, iw, ih); const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,3,6,.55)'); g.addColorStop(.4, 'rgba(8,3,6,.1)'); g.addColorStop(.7, 'rgba(8,3,6,.25)'); g.addColorStop(1, 'rgba(8,3,6,.8)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } }
    let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(12,4,6,.82)'); g.addColorStop(.42, 'rgba(12,4,6,.18)'); g.addColorStop(.7, 'rgba(12,4,6,0)'); g.addColorStop(1, 'rgba(12,4,6,.8)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = 190; ctx.save(); ctx.translate(cx, cy); ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(0, 0, 10, 0, 0, 330); rg.addColorStop(0, 'rgba(255,190,90,.34)'); rg.addColorStop(1, 'rgba(255,150,40,0)'); ctx.fillStyle = rg; ctx.fillRect(-340, -340, 680, 680);
    ctx.rotate(G.rt * .08); ctx.strokeStyle = 'rgba(255,214,130,.3)'; ctx.lineWidth = 1.5; for (const r of [150, 166]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,224,150,.42)'; ctx.lineWidth = 2; for (let i = 0; i < 24; i++) { ctx.save(); ctx.rotate(i * TAU / 24); ctx.translate(0, -158); ctx.beginPath(); const k = i % 4; if (k === 0) { ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.moveTo(0, -6); ctx.lineTo(5, -1); } else if (k === 1) { ctx.moveTo(-4, 6); ctx.lineTo(0, -6); ctx.lineTo(4, 6); } else if (k === 2) { ctx.moveTo(-3, -6); ctx.lineTo(-3, 6); ctx.moveTo(-3, -6); ctx.lineTo(4, 0); ctx.lineTo(-3, 2); } else { ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.moveTo(-4, -2); ctx.lineTo(4, 2); } ctx.stroke(); ctx.restore(); }
    ctx.restore();
    titleLogo(cx, cy);
    const orn = (y, w) => { ctx.strokeStyle = 'rgba(255,222,150,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - w, y); ctx.lineTo(cx - 16, y); ctx.moveTo(cx + 16, y); ctx.lineTo(cx + w, y); ctx.stroke(); ctx.fillStyle = '#46ecd6'; ctx.shadowColor = '#46ecd6'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(cx, y - 8); ctx.lineTo(cx + 8, y); ctx.lineTo(cx, y + 8); ctx.lineTo(cx - 8, y); ctx.fill(); ctx.shadowBlur = 0; for (const s of [-1, 1]) { ctx.fillStyle = 'rgba(255,222,150,.9)'; ctx.beginPath(); ctx.arc(cx + s * w, y, 3, 0, TAU); ctx.fill(); } };
    orn(cy + 72, 250); ctx.save(); try { ctx.letterSpacing = '6px'; } catch (e) { } txt('UN CANTO DE ESPADA, HOJAS Y LOBOS', cx + 3, cy + 106, 19, '#ffeccb', 'center', FT, 700, 'rgba(46,12,2,.85)'); ctx.restore();
    const pa = .55 + Math.sin(G.rt * 3) * .45, pt = G.startAct > 0 ? 'CONTINUAR  ·  ACTO ' + ['I', 'II', 'III'][G.startAct] : (TOUCH ? 'TOCA PARA COMENZAR' : 'PULSA CUALQUIER TECLA');
    ctx.font = `700 20px ${FT}`; const pw = ctx.measureText(pt).width + 90; ctx.globalAlpha = .55 + pa * .45; ctx.fillStyle = 'rgba(14,6,8,.66)'; ctx.beginPath(); ctx.roundRect(cx - pw / 2, 610, pw, 46, 23); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,130,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); try { ctx.letterSpacing = '4px'; } catch (e) { } txt(pt, cx + 2, 634, 20, '#fff2d0', 'center', FT, 700); ctx.restore(); ctx.globalAlpha = 1;
    txt('Inspirado en la Edda de Snorri  ·  Música: banda sonora de 0 A.D. © Wildfire Games, CC BY-SA 3.0 (wildfiregames.com)', cx, H - 24, 14, 'rgba(255,236,204,.7)', 'center', FB, 500);
    if (G.rt < 1.6) { ctx.fillStyle = `rgba(6,2,4,${1 - G.rt / 1.6})`; ctx.fillRect(0, 0, W, H); } return;
  }
  if (TLC) { freeC(TLC.c); TLC = null; }
  if (G.mode === 'story') { const s = G.story, cx = W / 2, im = STIMG[s.head]; renderWorld(false);
    if (im && im.complete && im.naturalWidth) { const k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1.04 + .03 * Math.sin(G.rt * .12)), iw = im.naturalWidth * k, ih = im.naturalHeight * k; ctx.drawImage(im, (W - iw) / 2, (H - ih) * .35, iw, ih); ctx.fillStyle = 'rgba(8,3,6,.18)'; ctx.fillRect(0, 0, W, H); }
    let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,3,6,.86)'); g.addColorStop(.3, 'rgba(8,3,6,.3)'); g.addColorStop(.5, 'rgba(8,3,6,.42)'); g.addColorStop(.72, 'rgba(8,3,6,.9)'); g.addColorStop(1, 'rgba(8,3,6,.97)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (s.head) { ctx.save(); try { ctx.letterSpacing = '8px'; } catch (e) { } txt(s.head, cx + 4, 96, 34, '#ffe2a8', 'center', FT, 900, 'rgba(40,12,4,.9)'); ctx.restore(); ctx.strokeStyle = 'rgba(255,222,150,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 190, 130); ctx.lineTo(cx - 14, 130); ctx.moveTo(cx + 14, 130); ctx.lineTo(cx + 190, 130); ctx.stroke(); ctx.fillStyle = '#46ecd6'; ctx.beginPath(); ctx.moveTo(cx, 123); ctx.lineTo(cx + 7, 130); ctx.lineTo(cx, 137); ctx.lineTo(cx - 7, 130); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,222,150,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - 470, 452); ctx.lineTo(cx + 470, 452); ctx.stroke();
    ctx.save(); try { ctx.letterSpacing = '5px'; } catch (e) { } txt('EYRA', cx - 470, 432, 17, '#46ecd6', 'left', FT, 700); ctx.restore();
    wrap(s.lines[s.i].slice(0, Math.floor(s.ch)), cx - 470, 494, 940, 42, 31, '#fbf2dc', FB, 500);
    for (let i = 0; i < s.lines.length; i++) { ctx.fillStyle = i === s.i ? '#ffd890' : 'rgba(255,216,144,.3)'; ctx.beginPath(); ctx.arc(cx - (s.lines.length - 1) * 9 + i * 18, 676, i === s.i ? 4.5 : 3, 0, TAU); ctx.fill(); }
    txt(TOUCH ? 'TOCA PARA SEGUIR  ▸' : 'CUALQUIER TECLA  ▸', cx + 470, 676, 14, `rgba(255,220,150,${.45 + Math.sin(G.rt * 5) * .4})`, 'right', FT); drawFade(); return; }
  if (G.mode === 'bless') { const B = G.bless; renderWorld(false); ctx.fillStyle = 'rgba(8,4,10,.7)'; ctx.fillRect(0, 0, W, H); txt('ELIGE UNA BENDICIÓN', W / 2, 130, 44, '#ffe2a8', 'center', FT, 900, 'rgba(40,12,4,.9)'); txt('← →  y  Enter, o toca una carta', W / 2, 180, 20, '#f4ecd8', 'center', FB, 500);
    B.opts.forEach((o, i) => { const x = W / 2 - 440 + i * 310, sel = i === B.sel, y = 230 - (sel ? 14 : 0); ctx.fillStyle = sel ? 'rgba(46,26,14,.96)' : 'rgba(18,10,16,.9)'; ctx.fillRect(x, y, 270, 320); ctx.strokeStyle = sel ? '#ffd070' : 'rgba(232,184,74,.4)'; ctx.lineWidth = sel ? 4 : 2; if (sel) { ctx.shadowColor = '#ffb040'; ctx.shadowBlur = 24; } ctx.strokeRect(x, y, 270, 320); ctx.shadowBlur = 0;
      ctx.save(); ctx.translate(x + 135, y + 80); ctx.rotate(Math.PI / 4 + (sel ? Math.sin(G.rt * 2) * .1 : 0)); ctx.strokeStyle = '#46ecd6'; ctx.lineWidth = 3; ctx.strokeRect(-26, -26, 52, 52); ctx.fillStyle = sel ? '#ffd070' : '#8a7a5a'; ctx.fillRect(-12, -12, 24, 24); ctx.restore();
      txt(o.n, x + 135, y + 166, 23, '#fff0cc', 'center', FT, 700); ctx.save(); wrapC(o.d, x + 135, y + 216, 220, 28, 21, '#e8dcc0'); ctx.restore(); }); return; }
  if (G.mode === 'end') { renderWorld(false); { const im = STIMG.FIN; if (im && im.complete && im.naturalWidth) { const k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * 1.03, iw = im.naturalWidth * k, ih = im.naturalHeight * k; ctx.drawImage(im, (W - iw) / 2, (H - ih) * .4, iw, ih); } } ctx.fillStyle = 'rgba(10,4,14,.42)'; ctx.fillRect(0, 0, W, H); drawTitleText('FIN', 'El sol y la luna siguen corriendo', 210); const m = Math.floor(G.playT / 60), s = Math.floor(G.playT % 60); txt(`Tiempo ${m}:${('0' + s).slice(-2)}   ·   Caídas ${G.deaths}   ·   Mejor cadena ${P.best} golpes   ·   Ánima ${P.anima}`, W / 2, 380, 24, '#fbf2dc', 'center', FB, 600, 'rgba(20,8,20,.8)'); if (G.endT > 2.5) txt('Pulsa una tecla para volver al inicio', W / 2, 450, 22, `rgba(255,244,214,${.55 + Math.sin(G.rt * 3) * .45})`, 'center', FB, 600); return; }
  renderWorld(true); drawHUD(); drawFade();
  if (G.mode === 'dead') { const a = clamp(G.deadT / 1.2, 0, 1); ctx.fillStyle = `rgba(30,0,4,${a * .62})`; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a; txt('HAS CAÍDO', W / 2, 300, 88, '#ff5a4a', 'center', FT, 900, 'rgba(20,0,0,.9)'); if (G.deadT > 1.4) txt(G.reached ? 'Pulsa una tecla: volverás frente al lobo' : G.ck ? 'Pulsa una tecla: volverás al último altar' : 'Pulsa una tecla para reintentar', W / 2, 390, 24, '#fbe4d8', 'center', FB, 600); ctx.globalAlpha = 1; }
  if (G.paused) { ctx.fillStyle = 'rgba(8,4,10,.74)'; ctx.fillRect(0, 0, W, H); txt('PAUSA', W / 2, 138, 60, '#ffe2a8', 'center', FT, 900); txt('Técnicas de Týr: ' + P.lv + ' de 6   ·   Espadón nivel ' + P.wl + (P.lv < 6 ? '   ·   las que faltan se aprenden al superar encuentros' : ''), W / 2, 186, 17, '#9ff4e4', 'center', FT, 700);
    const L = TOUCH ? ['◀ ▶  ·  moverse          ▲ Salto  ·  saltar (doble salto)          ↑  ·  mantenlo junto a un ataque',
      'LIGERO  ·  hojas gemelas: cadena de 4 cortes rápidos; en el aire, 3 cortes que te sostienen flotando',
      'PESADO  ·  espadón: un toque = tajo, remate y lanzador; mantenlo para cargar y suéltalo',
      'COMBO ASCENDENTE  ·  Ligero, Ligero, Pesado lanza al enemigo… y sigue pulsando Ligero o Pesado:',
      'subes girando con él, lo cortas flotando y Pesado lo ESTRELLA contra el suelo.  ↑ + Ligero despega directo;  ↑ + Pesado lanza',
      'CON PAUSA  ·  Ligero, Ligero… espera el destello… Pesado = LUNA DE JADE  o  Ligero = FILO DE LUZ;  con tres Ligeros… Pesado = MARTILLO',
      'PARAR  ·  justo cuando llega el golpe: PARADA PERFECTA, y Ligero o Pesado sueltan el contragolpe',
      'ESQUIVA  ·  invulnerable un instante y corta la recuperación de cualquier golpe          ∞ ☾ ☀  ·  runas          ✚  ·  poción',
      'GRITO  ·  onda que despide a los que te rodean y deshace proyectiles (14 s)          LANZA  ·  atraviesa a todos en línea (9 s)',
      'Por la espalda haces +50 %. Los pesados y el remate aéreo rompen mucho antes la postura del lobo (barra dorada)']
      : ['A / D  o  ← →  ·  moverse          W, ↑ o Espacio  ·  saltar (doble salto)',
      'J  ·  LIGERO, hojas gemelas: cadena de 4 cortes rápidos; en el aire, 3 cortes que te sostienen flotando',
      'K  ·  PESADO, espadón: K K K = tajo, remate y lanzador; mantenlo para cargar y suéltalo; en el aire, remate (↓ + K: caída en picada)',
      'COMBO ASCENDENTE  ·  J J K lanza al enemigo… y sigue pulsando J o K: subes girando con él (ESPIRAL), lo cortas flotando',
      'con J J J y K lo ESTRELLA contra el suelo.  ↑ + J despega directo en espiral;  ↑ + K lanza.  Contra los lobos trepas por su cuerpo',
      'CON PAUSA  ·  J J … (destello) … K = LUNA DE JADE     J J … J = FILO DE LUZ     J J J … K = MARTILLO DE THOR     K … K = LUNA DE JADE',
      'Shift  ·  parar. Justo cuando llega el golpe: PARADA PERFECTA, y J o K sueltan el contragolpe',
      'L  ·  esquivar: invulnerable un instante y corta la recuperación          U  I  O  ·  runas          H  ·  poción          M  ·  silenciar          P  ·  pausa',
      'E  ·  GRITO DE TÝR: onda que despide a los que te rodean y deshace proyectiles (14 s)          R  ·  LANZA DE LUZ: atraviesa a todos en línea (9 s)',
      'Por la espalda haces +50 %. Los pesados y el remate aéreo rompen mucho antes la postura del lobo (barra dorada)']; L.forEach((l, i) => txt(l, W / 2, 218 + i * 38, 20, '#f4ecd8', 'center', FB, 500)); txt('Música: banda sonora de 0 A.D. © Wildfire Games — licencia CC BY-SA 3.0 — wildfiregames.com', W / 2, 610, 16, 'rgba(244,236,216,.75)', 'center', FB, 500); }
}
function wrapC(s, cx, y, maxW, lh, size, col) { ctx.font = `500 ${size}px ${FB}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; const ws = s.split(' '); let line = ''; for (const w of ws) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, cx, y); line = w; y += lh; } else line = t; } ctx.fillText(line, cx, y); }

/* ---------- arranque ---------- */
const TOUCH = matchMedia('(pointer:coarse)').matches; if (TOUCH) document.body.classList.add('touch');
// Resolución de render: RSM = píxeles reales por píxel lógico que pide la pantalla (tamaño CSS del escenario × devicePixelRatio), entre 1 y 3
// y con un tope de píxeles para que un monitor enorme no dispare la memoria. RS = RSM × nivel de calidad adaptable (nunca menos de 1).
const PXB = 4.7e6, RQS = [1, .86, .74, .64, .55, .47, .4, .34];
const RQ = { k: 0, n: 0, sum: 0, wsum: 0, last: 0, bad: 0, good: 0, need: 8, probe: 0, k0: 0, ref: 0, lock: false, trial: 0, skip: 2, dw: 0, dh: 0, exact: false, bq0: 1 };
// a calidad completa el lienzo mide exactamente los píxeles reales del escenario (dw x dh): el navegador no tiene que reescalarlo
function setRS() { RS = Math.max(1, RSM * RQS[RQ.k]); const ex = RQ.k === 0 && RQ.exact, w = ex ? RQ.dw : Math.round(W * RS), h = ex ? RQ.dh : Math.round(H * RS); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } RS = w / W; }
function rqSet(k) { RQ.k = k; RQ.skip = 1; RQ.bad = RQ.good = 0; setRS(); }
// nivel al que bajar: uno, o varios de golpe si va muy lento (el coste de pintar es más o menos proporcional al número de píxeles)
function rqDown(avg) { let k = RQ.k + 1; const f = Math.sqrt(19 / avg); while (k < RQS.length - 1 && RQS[k] > RQS[RQ.k] * f && RSM * RQS[k] > 1) k++; return k; }
function rqReset() { Object.assign(RQ, { k: 0, n: 0, sum: 0, wsum: 0, bad: 0, good: 0, need: 8, probe: 0, lock: false, trial: 0, skip: 2 }); }
// Calidad adaptable. avg = ms entre cuadros (media de una ventana de ~40 cuadros o 0,7 s), work = ms de JS por cuadro. Si el juego va lento (< ~48 fps) baja un nivel y comprueba
// que de verdad mejora; si tras dos niveles no mejora, el límite no es la resolución (p. ej. modo de bajo consumo a 30 fps): vuelve y no insiste.
// Sube de nuevo con cautela: solo tras un rato largo fluido, a prueba, y cada intento fallido duplica la espera. Nunca baja de RS = 1.
function rqEval(avg, work) { /* si la subida inclinada del acto III deja el juego lento (3 mediciones seguidas bajo ~30 fps), se dibuja plana */ if (slopeK(G.cam)) { G.slowN = avg > 33 ? (G.slowN | 0) + 1 : 0; if (G.slowN >= 3) G.noSlope = true; }
  if (RQ.skip > 0) { RQ.skip--; return; }
  const slow = avg > 21, canDown = RS > 1.001 && RQ.k < RQS.length - 1;
  if (RQ.probe) {
    if (avg < RQ.ref * .9) { RQ.probe = 0; RQ.bad = slow ? 1 : 0; } else if (RQ.probe < 2 && canDown) { RQ.probe++; rqSet(RQ.k + 1); } else { RQ.probe = 0; RQ.lock = true; rqSet(RQ.k0); }
    return;
  }
  if (RQ.trial) { if (slow) { RQ.trial = 0; RQ.need = Math.min(64, RQ.need * 2); rqSet(RQ.k + 1); return; } if (!--RQ.trial && RQ.k === 0 && BQ !== RQ.bq0 && TH) { BQ = RQ.bq0; TH = buildTheme(TH.id); RQ.skip = 2; } }
  if (slow) { RQ.good = 0; RQ.bad++;
    if (RQ.bad >= 2 && canDown && !RQ.lock) { RQ.k0 = RQ.k; RQ.ref = avg; RQ.probe = 1; rqSet(rqDown(avg)); }
    // ya a resolución 1 y sigue lento: las capas cercanas del fondo vuelven a 1x (reducirlas al pintar cuesta en equipos sin aceleración)
    else if (RQ.bad >= 3 && RS <= 1.001 && BQ > 1 && TH) { BQ = 1; TH = buildTheme(TH.id); RQ.skip = 2; RQ.bad = 0; } }
  else if (avg < 18.5 && work < 9) { RQ.bad = 0; if (RQ.k > 0 && ++RQ.good >= RQ.need) { RQ.trial = 3; rqSet(RQ.k - 1); } }
  else RQ.bad = RQ.good = 0;
}
// APP = abierta desde el ícono de la pantalla de inicio (sin barras de ningún tipo). ROT = teléfono en vertical: el juego se gira 90° para llenar igual la pantalla
const APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
let ROT = false; const VP = document.createElement('div'); VP.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'; document.body.appendChild(VP);
// Safari acerca la página con toques rápidos o pellizcos aunque se le pida que no: se corta en el origen y, si aun así queda acercada, se devuelve a tamaño real
const zoomed = () => !!(window.visualViewport && visualViewport.scale > 1.02);
for (const t of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
for (const t of ['touchend', 'pointerup', 'click', 'touchstart']) document.addEventListener(t, () => auInit(), { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && AU.ctx && AU.ctx.state !== 'running') { const p = AU.ctx.resume(); if (p && p.catch) p.catch(() => { }); } });   // iOS sólo deja partir el sonido al levantar el dedo
function unzoom() { if (!zoomed()) return; const m = document.querySelector('meta[name=viewport]'), c = 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'; m.setAttribute('content', c + ',shrink-to-fit=no'); setTimeout(() => { m.setAttribute('content', c); scrollTo(0, 0); refit(); }, 60); }
if (window.visualViewport) { let zt = 0; visualViewport.addEventListener('resize', () => { clearTimeout(zt); zt = setTimeout(unzoom, 180); }); }
function fit() {
  if (zoomed()) { unzoom(); return; }   // con zoom las medidas no son reales
  let pw = innerWidth, ph = innerHeight; if (APP) { pw = Math.max(pw, VP.offsetWidth); ph = Math.max(ph, VP.offsetHeight); }   // desde el ícono, iOS a veces informa un alto menor que el real
  ROT = TOUCH && ph > pw * 1.15; const vw = ROT ? ph : pw, vh = ROT ? pw : ph, wr = document.getElementById('wrap').style; wr.right = wr.bottom = 'auto'; wr.width = pw + 'px'; wr.height = ph + 'px';
  const asp = vw / Math.max(1, vh), nW = asp >= 16 / 9 ? clamp(Math.round(720 * asp / 2) * 2, 1280, 2200) : 1280, st = document.getElementById('stage'), dpr = window.devicePixelRatio || 1;
  // el escenario se ajusta a píxeles reales enteros para que el lienzo case 1:1 con la pantalla
  const dw = Math.max(1, Math.floor(Math.min(vw, vh * nW / 720) * dpr + 1e-6)), dh = Math.max(1, Math.round(dw * 720 / nW)), cw = dw / dpr, ch = dh / dpr; st.style.width = cw + 'px'; st.style.height = ch + 'px'; st.style.transform = ROT ? 'rotate(90deg)' : '';
  { // márgenes seguros en el sentido del juego (girado: su izquierda es el borde de arriba del teléfono)
    const se = document.getElementById('sa'), sa = se ? getComputedStyle(se) : null, pv = n => sa ? (parseFloat(sa['padding' + n]) || 0) : 0, k = 720 / Math.max(1, ch), ex = (vw - cw) / 2, ey = (vh - ch) / 2;
    const iT = Math.max(0, pv(ROT ? 'Right' : 'Top') - ey), iL = Math.max(0, pv(ROT ? 'Top' : 'Left') - ex), iR = Math.max(0, pv(ROT ? 'Bottom' : 'Right') - ex), q = APP ? .45 : 1;
    // arriba el notch no estorba (está a media altura): los marcadores se pegan a la esquina y sólo esquivan la curva de la pantalla
    G.bar = !APP && iT * k > 20; G.sT = clamp(iT * k, 0, 160); G.sL = clamp(iL * k * q, 0, 140); G.sR = clamp(iR * k * q, 0, 140); G.iR = clamp(iR * k, 0, 140);
    st.style.setProperty('--pl', iL * (APP ? .4 : .6) + 'px'); st.style.setProperty('--pr', iR * .6 + 'px'); st.style.setProperty('--pt', iT + 'px'); st.style.setProperty('--bx', (G.bar ? 90 / k : 0) + 'px');
    // franjas que ocupan los pulgares (unidades del juego): la cámara no deja a la heroína debajo
    G.mR = TOUCH ? 34 * 7.2 + iR * k * .6 : 0; G.mL = TOUCH ? 90 + iL * k * .4 : 0; for (let i = 0; i < 3; i++) { const ow = W; W = nW; const [x, y] = runeXY(i); W = ow; const b = document.getElementById('b' + (i + 1)).style; b.left = x / k + 'px'; b.top = y / k + 'px'; }
    G.vm = 7.2 * vh / Math.max(1, ch); for (let i = 0; i < 2; i++) { const ow = W; W = nW; const [x, y, r] = abXY(i); W = ow; const b = document.getElementById('bQ' + (i + 1)).style; b.left = (x - r) / k + 'px'; b.top = (y - r) / k + 'px'; b.width = b.height = r * 2 / k + 'px'; } }
  const m = clamp(Math.min(dw / nW, Math.sqrt(PXB / (nW * 720))), 1, 3), bq = m <= 1.15 ? 1 : m <= 1.55 ? 1.5 : 2, nw = nW !== W;
  if (nw || Math.abs(m - RSM) > .004 || dw !== RQ.dw || dh !== RQ.dh) { W = nW; RSM = m; BQ = RQ.bq0 = bq; RQ.dw = dw; RQ.dh = dh; RQ.exact = Math.abs(m - dw / nW) < 1e-9; rqReset(); setRS(); if (TH) { TH = buildTheme(TH.id); if (nw) initAmb(); } }
}
let _ft = 0; const refit = () => { clearTimeout(_ft); _ft = setTimeout(() => { fit(); _ft = setTimeout(fit, 500); }, 120); }; addEventListener('pageshow', refit); document.addEventListener('visibilitychange', refit);
// fuera del ícono, donde el navegador lo permita, el primer toque pide pantalla completa
if (TOUCH && !APP && window.top === window) addEventListener('pointerup', () => { const d = document.documentElement; try { if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().catch(() => { }); } catch (e) { } }, { once: true }); addEventListener('resize', refit); addEventListener('orientationchange', refit);
function frame(ts) {
  if (document.body.dataset.mode !== G.mode) document.body.dataset.mode = G.mode; const sk = '' + P.skills.filter(Boolean).length; if (document.body.dataset.sk !== sk) document.body.dataset.sk = sk; const now = ts / 1000, rdt = Math.min(.034, Math.max(.001, now - (G.last || now - .016))); G.last = now; G.rt += rdt;
  const d = ts - RQ.last, t0 = performance.now(); RQ.last = ts; step(rdt); render();
  if (d > 0 && d < 250 && !document.hidden) { RQ.sum += d; RQ.wsum += performance.now() - t0; if (++RQ.n >= 40 || (RQ.sum >= 700 && RQ.n >= 8)) { const a = RQ.sum / RQ.n, w = RQ.wsum / RQ.n; RQ.n = RQ.sum = RQ.wsum = 0; rqEval(a, w); } } else RQ.n = RQ.sum = RQ.wsum = 0;
  requestAnimationFrame(frame);
}
function boot(d) {
  d = d || {}; if (d.up) for (const id of d.up) { const b = BLESS.find(x => x.id === id); if (b) { b.f(); P.up.push(id); } } if (d.sk) P.skills = d.sk; G.startAct = d.act | 0; G.startCk = d.ck | 0; if (G.startAct > 0) { P.lv = d.lv === undefined ? Math.min(6, G.startAct * 3) : d.lv; P.wl = d.wl === undefined ? Math.min(3, G.startAct + 1) : d.wl; }
  fit(); TH = buildTheme(0); enemySprites(0); initAmb(); initChains(); document.getElementById('load').remove(); requestAnimationFrame(frame);
}
const go = () => { const h = window.claude && window.claude.hot; if (h && h.ready) h.ready(boot); else boot(h && h.data); };
(document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('700 20px Cinzel'), document.fonts.load('500 20px "Cormorant Garamond"')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => setTimeout(go, 30), () => setTimeout(go, 30));
