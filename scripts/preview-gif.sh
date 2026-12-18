#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p output/候选/宣传片
"${FFMPEG:-ffmpeg}" -hide_banner -loglevel error -y -ss 5.2 -t 8.8 -i web/showcase/media/watch/film.mp4 \
  -filter_complex 'fps=8,scale=640:400:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle' \
  -loop 0 output/候选/宣传片/项目预览.gif
