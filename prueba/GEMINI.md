# La Hija de Týr — guía para colaborar (Gemini u otra IA)

Juego hack and slash 2D de Bruno Milanese, hecho con Claude. Se juega en el teléfono (iPhone, horizontal) y en PC.

- **Jugar (versión estable):** https://brunomilanese-dot.github.io/hija-de-tyr/
- **Repositorio:** https://github.com/brunomilanese-dot/hija-de-tyr
- **Rama `main`:** el juego publicado. NO se toca directamente.
- **Rama `gemini`:** esta rama. Aquí viven esta guía, el archivo único con todo el código y los experimentos.
- **Etiqueta `estable-2026-12-25`:** punto de restauración.

## Tu papel

Proponer **mapas nuevos** y **mecánicas de juego**. Tú no puedes escribir en el repositorio: entregas propuestas en los formatos de abajo, Bruno se las pasa a Claude y Claude las integra, las prueba y las publica. Por eso una propuesta buena es concreta y se puede integrar sin adivinar.

## Qué es técnicamente

- JavaScript puro sobre **Canvas 2D**. Sin librerías, sin compilación, sin imágenes externas: todo el arte se dibuja por código. La música son MP3 con licencia CC BY-SA (carpeta `music/`).
- Lienzo lógico de alto 720 y ancho `W` variable (1280 a 2200 según la pantalla). El suelo está en `GY = 606`. Coordenadas del mundo en píxeles lógicos; `G.cam` es la cámara.
- Debe correr fluido en un iPhone: nada de filtros por cuadro, ni sombras difusas en bucles grandes, ni crear lienzos en cada cuadro.

| Archivo | Qué contiene |
|---|---|
| `index.html` | Página, botones táctiles (`data-k`), orden de carga de los scripts |
| `moves.js` | Tabla `MOVES`: todos los golpes de la heroína (contrato entre mecánica y animación) |
| `art.js` | `THEMES` (los 3 actos), fondos pintados por capas, lobos jefes (`WOLVES`, `drawWolf`) |
| `enemies.js` | Enemigos menores: draugr y espíritu-cuervo, piezas pintadas + esqueleto, paleta por acto (`EPAL`) |
| `hero_sprites.js` | Piezas pintadas de la heroína y sus armas |
| `hero_rig.js` | Esqueleto, poses y animación de la heroína (`heroPose`, `drawHero`) |
| `audio.js` | Efectos sintetizados (`sfx`) y reproductor de música |
| `game.js` | Todo lo demás: entrada, jugadora `P`, combate, enemigos, jefes, cámara, HUD, pantallas |

## Cómo está hecho un mapa hoy

Un acto = un tema de `THEMES` (art.js) + sus oleadas en `WAVES` (game.js) + un jefe de `WOLVES` + textos de historia.

```js
// art.js — un tema
{ id: 0, title: 'JÁRNVIÐR', sub: 'El Bosque de Hierro',
  sky: [4 colores de arriba a abajo], haze: color, far: [2 colores de montañas lejanas],
  bark: [sombra, medio, luz de borde], leaf: [6 tonos], lit: [6 tonos iluminados],
  grass: [3 tonos], fg: color del primer plano, ray: [r,g,b] rayos de luz, mote: [r,g,b] motas,
  canopy: 0..1 (copa de hojas), trees: 0..1 (densidad de árboles),
  // opcionales: sun, stones (menhires con runas), pillars (pilares de piedra), stars }

// game.js — oleadas por acto: 'd' = draugr (cuerpo a cuerpo), 'w' = espíritu que dispara
const WAVES = [[['d','d'], ['d','w','d'], ['d','d','w','w']], ...];
```

El terreno es plano, sin plataformas ni huecos. Cada encuentro cierra la pantalla (`G.lock`) hasta que mueren los enemigos; al final del acto está el jefe.

## Combate actual (para no proponer lo que ya existe)

- Ligero (hojas gemelas) 1-2-3-4; Pesado (espadón) 5-6; lanzador 7; golpe cargado 8; aéreos 9-10-11; picada 12; contragolpe 13 tras parada perfecta.
- Combo ascendente: 7 → 14 (espiral, sube con el enemigo) → 9-10-11 → 15 (remate que lo estrella).
- Combos con pausa: L L · P = 16 «Luna de Jade»; L L L · P = 17 «Martillo de Thor»; L L · L = 18 «Filo de Luz».
- Esquiva con invulnerabilidad, guardia y parada perfecta, doble salto, 3 runas que gastan furia, pociones, bendiciones entre actos (`BLESS`).
- Jefes: Hati, Sköll y Fenrir, con barra de postura que se rompe.

## Formato de una PROPUESTA DE MAPA

```json
{ "tipo": "mapa",
  "titulo": "NOMBRE", "subtitulo": "frase corta",
  "idea": "2-3 frases: lugar, hora del día, sensación",
  "tema": { "sky": [], "haze": "", "far": [], "bark": [], "leaf": [], "lit": [], "grass": [], "fg": "", "ray": [], "mote": [], "canopy": 0, "trees": 0 },
  "elementos_nuevos": [ { "nombre": "", "capa": "fondo|medio|primer plano", "descripcion": "forma, tamaño en px lógicos, cómo se repite, si se mueve" } ],
  "oleadas": [["d","d"], ["d","w"]],
  "enemigo_nuevo": null,
  "peligros": [ { "nombre": "", "que_hace": "", "aviso_al_jugador": "", "daño": 0 } ],
  "jefe": { "idea": "", "ataques": [ { "nombre": "", "aviso": "", "como_se_esquiva": "" } ] },
  "historia": ["líneas en español, en primera persona de la heroína"] }
```

Si propones un elemento visual nuevo, mejor aún si incluyes la **función de dibujo en Canvas 2D** (`function dibujar(ctx, x, y, t, tema) { ... }`), usando solo los colores del tema.

## Formato de una PROPUESTA DE MECÁNICA

```json
{ "tipo": "mecanica",
  "nombre": "", "que_siente_el_jugador": "1-2 frases",
  "como_se_ejecuta": "botones exactos, en táctil y teclado",
  "reglas": ["números concretos: daño, duración en segundos, ventanas, costes"],
  "interaccion_con_lo_existente": "qué movimientos de MOVES toca, qué puede romper",
  "funciones_afectadas": ["nombres reales del código"],
  "codigo": "funciones completas listas para pegar, o null",
  "como_probarla": "qué debería pasar al hacerlo" }
```

## Reglas que hay que respetar

1. **Personajes y arte originales.** El juego se inspira en el *estilo de movimiento* de otros hack and slash, pero no copia personajes, nombres ni diseños de ningún juego, película o serie.
2. **Calidad visual:** nada de figuras primitivas sin trabajar ni colores planos. Formas orgánicas, 3-4 tonos por superficie, luz desde arriba a la derecha, línea fina teñida.
3. La heroína es una mujer adulta; el tono es de aventura nórdica. Nada explícito.
4. Todo el texto del juego en **español**.
5. Sin dependencias externas ni recursos descargados.
6. Los botones táctiles son pocos (mover, ↑, Ligero, Pesado, Salto, Esquiva, Parar, 3 runas, poción). Una mecánica nueva debe salir de combinaciones o ritmo, no de botones nuevos.
7. Cambios pequeños y probables de integrar valen más que rediseños completos.

## Ronda 2 (25-dic-2026) — lo que Claude integró en la rama `gemini`
- **Llamarada Solar de Sköll** (propuesta de Gemini): 6 golpes en 2,2 s → aviso 0,6 s → explosión (daño 16, radio 330) → salta al lado contrario; enfriamiento 5 s; no ocurre con la postura rota.
- **Senda de Týr**: la partida empieza solo con lo básico y se aprenden 6 técnicas, una por encuentro superado en los actos I y II (tabla `TECH` en game.js). `P.lv` = técnicas, `P.wl` = nivel del espadón (sube al vencer a Hati y a Sköll, +15 % de daño por nivel).
- Primer encuentro más fácil (1 draugr) y avisos de ataque más largos en el acto I.

### Lo que se le pide a Gemini para la ronda 3 (responder en un Google Doc nuevo en el buzón, texto plano, sin bloques de código)
1. Repetir completas las propuestas "Fiordo helado de Niflstrond" y "Paso de escarcha".
2. Proponer 3 enemigos nuevos (uno por acto) con números: vida, daño, aviso en segundos, patrón.
3. Proponer 6 líneas de historia cortas (máx. 20 palabras) para los momentos en que se aprende cada técnica.
