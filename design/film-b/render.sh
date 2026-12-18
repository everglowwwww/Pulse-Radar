#!/bin/bash
set -euo pipefail
base=design/film-a
export PR_STUDIO=1
tmp=build/film-b
out="output/宣传片/看一眼-v2"
mkdir -p "$tmp" "$out"
ff=${FFMPEG:-ffmpeg}
if [[ "${1:-}" != audio ]]; then
  if [[ "${1:-}" != picture ]]; then node "$base/layers.cjs"; fi
  node design/film-b/drawing.cjs
  swiftc -O "$base/render.swift" -o "$tmp/film"
  "$tmp/film" 1920 0 1080 1 20 | "$ff" -hide_banner -loglevel error -y -f rawvideo -pix_fmt rgba -s 1920x1200 -framerate 60 -i - -vf "scale=in_range=full:out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p" -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:v libx264 -crf 14 -preset fast -threads 7 -g 120 -an "$tmp/picture.mp4"
fi
[[ "${1:-}" != picture ]] || exit 0
python3 "$base/sound.py"
master="$out/PulseRadar-看一眼-18s.mp4"
"$ff" -v error -y -i "$tmp/picture.mp4" -i "$tmp/stereo.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -t 18 "$master"
"$ff" -v error -y -i "$master" -vf 'scale=1440:900:flags=lanczos' -c:v libx264 -crf 18 -preset fast -threads 7 -g 120 -c:a copy -movflags +faststart "$out/PulseRadar-看一眼-web.mp4"
"$ff" -v error -y -ss 1.30 -i "$master" -frames:v 1 -q:v 2 "$out/封面.jpg"
cp design/film-b/index.html "$out/看一眼.html"
