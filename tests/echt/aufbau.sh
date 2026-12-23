#!/bin/sh
# Echtes Spiel für Tests aufbauen: sh tests/echt/aufbau.sh [Ziel, Standard /tmp/site]; danach: python3 -m http.server 8790 --directory /tmp/site
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); Z=${1:-/tmp/site}; mkdir -p "$Z/bjs"
if [ ! -f "$Z/bjs/babylon.js" ]; then W=$(mktemp -d); cd "$W"
  for m in babylonjs babylonjs-loaders babylonjs-materials; do npm pack $m@9.38.1 >/dev/null 2>&1; mkdir $m; tar xzf $m-9.38.1.tgz -C $m; done
  cp */package/babylon.js */package/babylonjs.loaders.min.js */package/babylonjs.materials.min.js "$Z/bjs/"; fi
for d in src assets css docs; do ln -sfn "$R/$d" "$Z/$d"; done
ln -sf "$R/tests/echt/harness.js" "$R/tests/echt/fab.js" "$Z/bjs/"
sed -e 's#https://cdn.babylonjs.com/v[0-9.]*/materialsLibrary/#bjs/#' -e 's#https://cdn.babylonjs.com/v[0-9.]*/loaders/\(.*\)"></script>#bjs/\1"></script><script src="bjs/harness.js"></script>#' -e 's#https://cdn.babylonjs.com/v[0-9.]*/#bjs/#' "$R/index.html" > "$Z/index.html"
echo "fertig: $Z"
