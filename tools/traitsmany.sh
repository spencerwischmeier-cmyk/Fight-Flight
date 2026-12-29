#!/bin/bash
# traits flown in missions, with and without: many.sh "<ids>" "<missions>" <flights> <tag>
cd /root/wt/vtraits 2>/dev/null || cd /home/claude/wt/vtraits; mkdir -p shots/tr; i=0
for id in $1; do for u in 1 0; do for lv in easy normal hard; do
 ( TRAIT=$id:$u SOON=1 node tools/missionranks.node.mjs $lv $3 $2 > shots/tr/$4-$id-$u-$lv.txt 2>&1 ) & i=$((i+1)); [ $((i%24)) = 0 ] && wait; done; done; done; wait; echo done
