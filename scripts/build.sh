#!/bin/sh
# Construit le site publié dans dist/ : la vitrine (site/), le viewer et ses données (runtime/, publié sous /runtime/),
# et la doc (docs/, construite par Astro, publiée sous /docs/).
# --no-docs : ne reconstruit pas la doc, reprend docs/dist s'il existe.
set -e
root=$(cd "$(dirname "$0")/.." && pwd)
if [ "$1" != --no-docs ]; then
  (cd "$root/docs" && ASTRO_TELEMETRY_DISABLED=1 npm run build)
fi
rm -rf "$root/dist"
mkdir -p "$root/dist/runtime"
rsync -a --exclude .DS_Store "$root/site/" "$root/dist/"
rsync -a --exclude .DS_Store "$root/runtime/" "$root/dist/runtime/"
[ -d "$root/docs/dist" ] && cp -R "$root/docs/dist" "$root/dist/docs"
echo "dist/ prêt"
