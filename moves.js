'use strict';
/* ===== Tabla de movimientos de la heroína =====
   Contrato compartido: game.js (mecánica) y hero_rig.js (animación) leen esta tabla.
   id = p.atkN mientras p.state === 'atk'.
   w    : arma -> 'light' = dos seax (hojas cortas, una en cada mano) | 'heavy' = espadón a dos manos
   air  : true si es un movimiento aéreo
   dur  : duración total en segundos (game.js puede copiarla a p.atkDur)
   hit  : [inicio, fin] de la ventana de golpe como fracción de dur; la hoja debe barrer delante de ella en esa ventana
   dmg, post (daño de postura al jefe), reach (alcance lógico hacia delante), step (impulso hacia delante),
   launch (velocidad vertical que da a enemigos pequeños; 0 = no lanza), big (golpe pesado: más pausa de impacto y temblor)
   Los ids y nombres de campo NO deben cambiar; los números sí se pueden ajustar.
   hits (opcional): número de impactos repartidos en la ventana; rise (opcional): velocidad vertical que gana ELLA al empezar. */
const MOVES = {
  1:  { key: 'L1', w: 'light', air: false, dur: .22, hit: [.22, .60], dmg: 6,  post: 1.5, reach: 118, step: 190, launch: 0,   big: false, desc: 'corte rápido con la hoja derecha' },
  2:  { key: 'L2', w: 'light', air: false, dur: .22, hit: [.22, .60], dmg: 7,  post: 1.5, reach: 118, step: 190, launch: 0,   big: false, desc: 'revés con la hoja izquierda' },
  3:  { key: 'L3', w: 'light', air: false, dur: .24, hit: [.22, .62], dmg: 8,  post: 2,  reach: 126, step: 230, launch: 0,   big: false, desc: 'estocada doble avanzando' },
  4:  { key: 'L4', w: 'light', air: false, dur: .34, hit: [.25, .60], dmg: 13, post: 3,  reach: 140, step: 300, launch: 0,   big: false, desc: 'cruce de las dos hojas (remate ligero)' },
  5:  { key: 'H1', w: 'heavy', air: false, dur: .62, hit: [.42, .66], dmg: 30, post: 9,  reach: 210, step: 320, launch: 0,   big: true,  desc: 'tajo horizontal amplio: el espadón viene arrastrado desde atrás' },
  6:  { key: 'H2', w: 'heavy', air: false, dur: .72, hit: [.45, .68], dmg: 40, post: 13, reach: 200, step: 260, launch: 0,   big: true,  desc: 'golpe vertical por encima de la cabeza que se clava en el suelo' },
  7:  { key: 'HL', w: 'heavy', air: false, dur: .56, hit: [.34, .60], dmg: 22, post: 8,  reach: 170, step: 180, launch: 900, big: true,  desc: 'tajo ascendente que lanza al enemigo al aire (lanzador)' },
  8:  { key: 'HC', w: 'heavy', air: false, dur: .70, hit: [.22, .50], dmg: 80, post: 30, reach: 250, step: 420, launch: 0,   big: true,  desc: 'golpe cargado: se suelta tras mantener pesado; gran arco y onda en el suelo' },
  9:  { key: 'AL1', w: 'light', air: true, dur: .20, hit: [.20, .62], dmg: 6,  post: 1.5, reach: 120, step: 0,   launch: 0,   big: false, desc: 'corte aéreo 1' },
  10: { key: 'AL2', w: 'light', air: true, dur: .20, hit: [.20, .62], dmg: 7,  post: 1.5, reach: 120, step: 0,   launch: 0,   big: false, desc: 'corte aéreo 2' },
  11: { key: 'AL3', w: 'light', air: true, dur: .30, hit: [.22, .62], dmg: 11, post: 2.5, reach: 136, step: 0,   launch: 0,   big: false, desc: 'giro aéreo con las dos hojas' },
  12: { key: 'AH', w: 'heavy', air: true, dur: 9,   hit: [0, 1],     dmg: 26, post: 9,  reach: 110, step: 0,   launch: 0,   big: true,  desc: 'caída en picada con el espadón hacia abajo; termina al tocar el suelo con impacto en área' },
  13: { key: 'CT', w: 'heavy', air: false, dur: .56, hit: [.20, .56], dmg: 74, post: 28, reach: 226, step: 640, launch: 0,   big: true,  desc: 'contragolpe tras parada perfecta: rueda completa del espadón' }  ,
  /* --- combo ascendente (nuevo): tras el lanzador 7 ella sube con el enemigo --- */
  14: { key: 'RS', w: 'light', air: true,  dur: .52, hit: [.10, .86], dmg: 5,  post: 2,  reach: 130, step: 0, launch: 520, big: false, hits: 4, rise: 760, desc: 'espiral ascendente: despega girando con las dos hojas, golpea 4 veces mientras sube y arrastra al enemigo hacia arriba' },
  15: { key: 'AF', w: 'heavy', air: true,  dur: .50, hit: [.38, .70], dmg: 34, post: 16, reach: 190, step: 0, launch: -1500, big: true, hits: 1, rise: 0, desc: 'remate aéreo: voltereta en el aire y tajo descendente con el espadón que estrella al enemigo contra el suelo (launch negativo = lo lanza hacia abajo)' },
  /* --- combos con pausa: golpes, una pausa corta (destello en la hoja) y el remate --- */
  16: { key: 'PH1', w: 'heavy', air: false, dur: .58, hit: [.22, .56], dmg: 54, post: 20, reach: 226, step: 460, launch: 0, big: true, desc: 'LUNA DE JADE (ligero, ligero, pausa, pesado): rueda completa del espadón' },
  17: { key: 'PH2', w: 'heavy', air: false, dur: .74, hit: [.44, .66], dmg: 70, post: 26, reach: 215, step: 420, launch: 0, big: true, desc: 'MARTILLO DE THOR (ligero x3, pausa, pesado): golpe vertical con onda en el suelo' },
  18: { key: 'PL', w: 'light', air: false, dur: .40, hit: [.18, .62], dmg: 9, post: 3, reach: 190, step: 760, launch: 0, big: false, hits: 4, desc: 'FILO DE LUZ (ligero, ligero, pausa, ligero): estocada larguísima de varios impactos' }
};
/* Estado extra: p.state === 'charge' mientras se mantiene pesado en el suelo (p.chargeT = segundos cargando, tope 1.0). */
