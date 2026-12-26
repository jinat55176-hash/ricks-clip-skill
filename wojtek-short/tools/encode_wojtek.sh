#!/bin/bash
# bash tools/encode_wojtek.sh : out/final1/%05d.jpg (1350x2400, 1.25x) + out/voice.wav -> wojtek.mp4
set -e; cd "$(dirname "$0")/.."
OUT=${OUT:-wojtek.mp4}
N=$(ls out/final1/[0-9]*.jpg | wc -l); echo "frames: $N"
ffmpeg -y -v error -framerate 30 -i out/final1/%05d.jpg -i out/voice.wav \
  -map 0:v:0 -map 1:a:0 \
  -vf "scale=1080:1920:flags=lanczos+accurate_rnd+full_chroma_int,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1" \
  -c:v libx264 -preset slow -tune animation -profile:v high -level 4.2 -crf 16 -maxrate 7.6M -bufsize 15M -g 80 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$OUT"
ls -l "$OUT"
