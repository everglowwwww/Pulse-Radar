#!/bin/bash
# Run from project root after exporting v1 and v2.
set -eu
out=build/watch-v2
mkdir -p "$out/v1"
cp build/watch/{1,2,3}.webp "$out/v1/"
cp design/watch-v2/index.html "$out/"
cd "$out"
zip -q -X PulseRadar-关键画面.tmp.zip index.html {1,2,3}.{png,webp} v1/{1,2,3}.webp
unzip -tq PulseRadar-关键画面.tmp.zip
mv PulseRadar-关键画面.tmp.zip PulseRadar-关键画面.zip
