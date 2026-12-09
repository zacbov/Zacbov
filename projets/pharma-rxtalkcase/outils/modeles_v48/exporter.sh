#!/bin/sh
# exporter.sh <blend> <sortie.glb> : glTF (webp) puis Draco, comme la v44
set -e
python3 -c "import sys; sys.argv=['x','$1','/tmp/_full.glb']; exec(open('/home/claude/femme/export.py').read())" >/dev/null 2>&1
/home/claude/work/node_modules/.bin/gltf-transform draco /tmp/_full.glb "$2" >/dev/null 2>&1
ls -l "$2"
