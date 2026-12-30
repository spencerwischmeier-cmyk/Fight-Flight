#!/bin/bash
# WORKS' looks at the Charterlands: charterviews.sh <sky> <out.jpg> [names, by comma] [columns]      (tools/charterviews.json: where from; tools/areareal.chrome.mjs does it)
cd "$(dirname "$0")/.."; J=$(node -e 'const l=JSON.parse(require("fs").readFileSync("tools/charterviews.json"));const w=(process.argv[2]||"").split(",").filter(Boolean);console.log(JSON.stringify(l.filter(q=>!w.length||w.includes(q.name)).map(q=>({cam:"chase",sky:process.argv[1],...q}))))' "$1" "$3")
AREA=charter MORE=${MORE:-\&rough=8} VW=844 VH=390 DPR=1 node tools/areareal.chrome.mjs "$2" "$J" ${4:-3}
