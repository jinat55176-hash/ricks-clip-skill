#!/bin/bash
# bash tools/encode.sh [crf] [maxrate] : out/final/*.jpg + out/mix.wav -> ${OUT:-out.mp4} (1080x1920, 40 fps, quality first)
set -e; cd "$(dirname "$0")/.."
ffmpeg -y -v error -framerate 40 -i out/final/%05d.jpg -i out/mix.wav \
  -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset slow -profile:v high -crf ${1:-17} -maxrate ${2:-10M} -bufsize 20M -g 80 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 256k -ar 48000 -ac 2 -shortest -movflags +faststart ${OUT:-out.mp4}
