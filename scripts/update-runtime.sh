#!/bin/sh
# Remet à jour runtime/ depuis les dépôts voisins (le dossier Tessera complet est nécessaire).
#   scripts/update-runtime.sh [viewer|studio|all]      (défaut : all)
# viewer : compile le viewer web du moteur (webgpu et webgl, via _design/build-site-viewer.sh), copie l'élément
#          <tessera-viewer> et son chargeur dans runtime/viewer, pose les mentions de droits et notices tierces.
# studio : compile le Studio web (tessera-studio/web/build.sh --no-ldraw) et le copie dans runtime/studio :
#          pages, scripts et wasm. Ni les modèles de démonstration ni la bibliothèque LDraw n'y sont copiés ;
#          la page reçoit l'adresse de la bibliothèque par ?ldraw=.
# Les fichiers compilés sont commités.
set -e
what=${1:-all}
case $what in viewer|studio|all) ;; *) echo "usage: update-runtime.sh [viewer|studio|all]" >&2; exit 2 ;; esac
root=$(cd "$(dirname "$0")/../.." && pwd)
site="$root/tessera-bricks.github.io"

if [ "$what" = viewer ] || [ "$what" = all ]; then
  echo "==> viewer"
  sh "$root/_design/build-site-viewer.sh"
  for name in tessera-viewer.js ldraw-loader.js loader.svg; do
    cp "$root/tessera-engine/web/src/$name" "$site/runtime/viewer/$name"
  done
  python3 -I "$root/_design/stamp-site.py"
fi

if [ "$what" = studio ] || [ "$what" = all ]; then
  echo "==> studio"
  (cd "$root/tessera-studio" && web/build.sh --no-ldraw)
  out="$site/runtime/studio"
  rm -rf "$out"
  mkdir -p "$out"
  rsync -a --exclude .DS_Store --exclude 'assets/models' --exclude 'ldraw*' "$root/tessera-studio/web/dist/" "$out/"
  cp "$root/tessera-studio/LICENSE" "$root/tessera-studio/NOTICE" "$out/" 2>/dev/null || true
  echo "runtime/studio : $(du -sh "$out" | cut -f1)"
fi
