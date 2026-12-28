#!/usr/bin/env bash
# hook_blender_encode.sh — grade + caption + encode the Blender hook clip
#   usage: bash hook_blender_encode.sh <frames_dir> <out.mp4>
set -euo pipefail
FRAMES="${1:-/tmp/bframes}"
OUT="${2:-/home/user/ricks-clip-skill/checks/hook_blender_10s.mp4}"
MIX=/tmp/bhook.m4a
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
cd "$(dirname "$0")"

bash hook_blender_mix.sh "$MIX"

cap() { # text, start, end
  echo -n "drawtext=fontfile=${FONT}:text='$1':fontcolor=0xF7F0E4:fontsize=46:"
  echo -n "x=(w-text_w)/2:y=h*0.775:borderw=2:bordercolor=0x000000@0.55:"
  echo -n "shadowcolor=0x000000@0.7:shadowx=0:shadowy=4:"
  echo -n "enable='between(t,$2,$3)',"
}

CAPS="$(cap 'WHY BUILD A FAKE TANK?' 0.35 2.85)"
CAPS+="$(cap 'BECAUSE PLANES ONLY SEE SHAPES.' 3.10 5.45)"
CAPS+="$(cap '1,100 MEN. ZERO TANKS.' 6.00 8.05)"
CAPS+="$(cap '1944. THE GHOST ARMY.' 8.45 9.85)"

ffmpeg -y -loglevel error \
  -framerate 30 -i "${FRAMES}/f_%04d.png" -i "$MIX" \
  -filter_complex "
    [0:v]scale=1080:1920:flags=lanczos,unsharp=5:5:0.65,
         eq=contrast=1.30:saturation=1.55:brightness=0.11:gamma=0.82,
         colorbalance=rs=0.14:gs=0.02:bs=-0.12:rh=0.15:gh=0.03:bh=-0.15,
         ${CAPS}
         split=2[a][b];
    [b]gblur=sigma=26,eq=brightness=0.05[bl];
    [a][bl]blend=all_mode=screen:all_opacity=0.17[glow];
    [glow]vignette=PI/4.6,noise=alls=7:allf=t+u,format=yuv420p[v]" \
  -map "[v]" -map 1:a \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest "$OUT"

ffmpeg -y -loglevel error -i "$OUT" -vf "scale=720:1280:flags=lanczos" \
  -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -movflags +faststart \
  -c:a copy "${OUT%.mp4}_720p.mp4"

ls -lh "$OUT" "${OUT%.mp4}_720p.mp4"
