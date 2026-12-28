#!/usr/bin/env bash
# hook_blender_encode3.sh — posterized painterly grade + captions + audio for the v3 clip
#   usage: bash hook_blender_encode3.sh <frames_dir> <out.mp4>
set -euo pipefail
FRAMES="${1:-/tmp/f3}"
OUT="${2:-/home/user/ricks-clip-skill/checks/hook_v3_720p.mp4}"
MIX=/tmp/bhook3.m4a
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
cd "$(dirname "$0")"

bash hook_blender_mix.sh "$MIX"

cap() { # text, start, end, colour
  echo -n "drawtext=fontfile=${FONT}:text='$1':fontcolor=$4:fontsize=42:"
  echo -n "x=(w-text_w)/2:y=h*0.795:borderw=4:bordercolor=0x120f0c@0.92:"
  echo -n "shadowcolor=0x000000@0.55:shadowx=0:shadowy=3:"
  echo -n "enable='between(t,$2,$3)',"
}

CAPS="$(cap 'rubber' 0.40 2.55 0xF7C948)"
CAPS+="$(cap '1,100 men' 2.90 5.10 0xFDF7EC)"
CAPS+="$(cap 'zero tanks' 5.50 7.70 0xFDF7EC)"
CAPS+="$(cap '1944' 8.00 9.70 0xF7C948)"

ffmpeg -y -loglevel error \
  -framerate 30 -i "${FRAMES}/g_%04d.png" -i "$MIX" \
  -filter_complex "
    [0:v]lutrgb=r='21*round(val/21)':g='21*round(val/21)':b='21*round(val/21)',
         eq=contrast=1.14:saturation=1.34:brightness=0.015:gamma=0.96,
         colorbalance=rs=0.06:gs=0.01:bs=-0.05:rh=0.07:gh=0.02:bh=-0.08,
         unsharp=5:5:0.45,
         ${CAPS}
         split=2[a][b];
    [b]gblur=sigma=20,eq=brightness=0.04[bl];
    [a][bl]blend=all_mode=screen:all_opacity=0.14[glow];
    [glow]vignette=PI/4.6,noise=alls=6:allf=t+u,format=yuv420p[v]" \
  -map "[v]" -map 1:a \
  -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest -t 10 "$OUT"

ls -lh "$OUT"
