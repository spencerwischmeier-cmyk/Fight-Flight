#!/bin/bash
# Before a merge: this tree's shared code with every aircraft's own files from the other bots' trees, in shots/mix, to run the checks and the
# viewers on what will be. Their trees are only read.   bash tools/mixtrees.sh [folder of the trees (..)] [ids...]     then: cd shots/mix; ID=cd33 node tools/geartest.node.mjs
R=$(cd "$(dirname "$0")/.." && pwd); T=${1:-$R/..}; shift; M=$R/shots/mix; mkdir -p "$M"
for d in src tools docs; do mkdir -p "$M/$d"; cp -ru "$R/$d/." "$M/$d/"; done
cp -u "$R/package.json" "$R/index.html" "$M/"; [ -e "$M/node_modules" ] || ln -s "$(readlink -f "$R/node_modules")" "$M/node_modules"
for i in ${@:-lb09 nf12 cd33 gw34 bx27 pa60 sj50 sv21 qm88 hd90}; do W=$T/$i/src; [ -d "$W" ] || continue; cp "$W/airframe-$i.js" "$M/src/"; cp "$W"/aircraft/$i*.js "$W/aircraft/fit-$i.js" "$M/src/aircraft/"; done
