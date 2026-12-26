# Instrucciones para agentes de código (Jules, Gemini CLI, etc.)

Lee primero `GEMINI.md`: explica el juego, los archivos, lo que ya existe y las reglas de estilo.

## Reglas de trabajo en este repositorio

1. **Nunca cambies la rama `main`** ni abras pull requests contra ella. `main` es el juego publicado.
2. Trabaja siempre a partir de la rama **`gemini`** y abre el pull request **contra `gemini`**.
3. Un pull request = un solo cambio (un mapa, una mecánica o un arreglo). Nada de reescrituras generales ni de reformatear archivos: las líneas son largas a propósito.
4. No agregues dependencias, herramientas de compilación, imágenes ni archivos descargados. Es JavaScript puro sobre Canvas 2D; se prueba abriendo `index.html`.
5. No toques `music/`, `icon-*.png`, `manifest.json` ni la carpeta `gemini/`.
6. Todo el texto visible del juego va en español.
7. Personajes y arte originales: no copies personajes, nombres ni diseños de otros juegos.
8. En la descripción del pull request explica en español: qué cambia, cómo se ejecuta en táctil y en teclado, y cómo probarlo.

## Comprobaciones mínimas antes de entregar

- `node --check` sin errores en cada `.js` modificado.
- El juego carga sin errores en la consola y se puede jugar el Acto I entero.
- Los movimientos de `moves.js` conservan sus ids y nombres de campo (los usan `game.js` y `hero_rig.js`).

Claude revisa cada pull request, lo prueba y solo entonces pasa los cambios a `main`.
