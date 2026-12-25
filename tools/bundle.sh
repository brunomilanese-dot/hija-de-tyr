#!/bin/sh
# Junta todo el código en un solo archivo de texto para adjuntarlo a otra IA. Uso: sh tools/bundle.sh
cd "$(dirname "$0")/.." || exit 1
out=gemini/JUEGO-COMPLETO.txt
{ echo "LA HIJA DE TÝR — código completo en un solo archivo (generado por tools/bundle.sh)"; echo "Lee primero GEMINI.md, incluido a continuación."; echo
  for f in GEMINI.md index.html moves.js art.js enemies.js hero_sprites.js hero_rig.js audio.js game.js; do echo; echo "=================== ARCHIVO: $f ==================="; cat "$f"; echo; done; } > "$out"
wc -c "$out"
