#!/bin/bash
# bash tools/encode4.sh : out/final4/%05d.jpg (0..3300) + audio stream copied untouched from willie2.mp4
# 1080x1920, 40 fps, H.264 High CRF 16, AAC stream copy
set -e; cd "$(dirname "$0")/.."
OUT=${OUT:-willie3.mp4}
N=$(ls out/final4/[0-9]*.jpg | wc -l)
echo "frames: $N"
ffmpeg -y -v error -framerate 40 -i out/final4/%05d.jpg -i willie2.mp4 \
  -map 0:v:0 -map 1:a:0 \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -profile:v high -crf 16 -maxrate 12M -bufsize 24M -g 80 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a copy -shortest -movflags +faststart "$OUT"
ls -l "$OUT"
