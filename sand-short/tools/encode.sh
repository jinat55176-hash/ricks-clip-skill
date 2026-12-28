#!/usr/bin/env bash
# encode.sh — 720x1280 30fps delivery with the stereo bed
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-out/sand_short_v8.mp4}"
AUD="${2:-/tmp/sand.m4a}"
ffmpeg -y -loglevel error \
  -framerate 30 -i out/final/%05d.jpg \
  -i "$AUD" \
  -vf "scale=720:1280:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.1 \
  -x264-params "keyint=60:min-keyint=30:ref=4:bframes=3" \
  -af aformat=channel_layouts=stereo -c:a aac -b:a 192k -ar 48000 \
  -shortest -movflags +faststart "$OUT"
echo "video -> $OUT"
