#!/bin/bash
# bash tools/encode_sample.sh <first_frame> <seconds> <out.mp4>
# Encodes a window of out/final4 at final delivery settings (1080x1920, CRF 14) with
# the matching slice of out/voice90.wav, so a sample is exactly what the film will look like.
set -e; cd "$(dirname "$0")/.."
F=${1:-1056}; S=${2:-5}; OUT=${3:-checks/sample5.mp4}
T=$(/home/user/venv/bin/python -c "print($F/30)")
mkdir -p "$(dirname "$OUT")"
ffmpeg -y -v error -framerate 30 -start_number "$F" -i out/final4/%05d.jpg \
  -ss "$T" -t "$S" -i out/voice90.wav \
  -map 0:v:0 -map 1:a:0 \
  -vf "scale=1080:1920:flags=lanczos+accurate_rnd+full_chroma_int,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -tune animation -profile:v high -level 4.2 -crf 14 -maxrate 16M -bufsize 32M -g 80 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$OUT"
ls -l "$OUT"
