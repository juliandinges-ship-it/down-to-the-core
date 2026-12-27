#!/bin/sh
# Echtes Spiel für Tests aufbauen: sh tests/echt/aufbau.sh [Ziel, Standard /tmp/site]; danach: python3 -m http.server 8790 --directory /tmp/site
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); Z=${1:-/tmp/site}; mkdir -p "$Z/bjs"
for d in src assets css docs lib; do ln -sfn "$R/$d" "$Z/$d"; done
ln -sf "$R/tests/echt/harness.js" "$R/tests/echt/fab.js" "$Z/bjs/"
sed -e 's#\(lib/babylon/babylonjs.loaders.min.js"></script>\)#\1<script src="bjs/harness.js"></script>#' "$R/index.html" > "$Z/index.html"
echo "fertig: $Z"
