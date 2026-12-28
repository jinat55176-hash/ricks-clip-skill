#!/usr/bin/env bash
# hook_blender_encode4.sh — v4 grade (Consistency Engine 3D-A) + single-word captions + audio
#   usage: bash hook_blender_encode4.sh <frames_dir> <out.mp4>
#   spec: 1080x1920 master -> 720x1280, 30 fps, 300 f; caption band 78-86 %, one word,
#         cap height 37-43 px @720, white + 4 px #1a1420 stroke, 0.30-0.45 s/word
set -euo pipefail
FRAMES="${1:-/tmp/f4}"
OUT="${2:-/home/user/ricks-clip-skill/checks/hook_v4_720p.mp4}"
MIX=/tmp/bhook4.m4a
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
cd "$(dirname "$0")"

bash hook_blender_mix4.sh "$MIX"

# one word at a time, centred in the 78-86 % band
cap() { # text, start, end, colour
  echo -n "drawtext=fontfile=${FONT}:text='$1':fontcolor=$4:fontsize=50:"
  echo -n "x=(w-text_w)/2:y=h*0.795:borderw=5:bordercolor=0x1a1420@0.95:"
  echo -n "shadowcolor=0x000000@0.45:shadowx=0:shadowy=3:"
  echo -n "enable='between(t,$2,$3)',"
}

CAPS="$(cap 'how'      0.15 0.55 0xFDF7EC)"
CAPS+="$(cap 'do'      0.55 0.90 0xFDF7EC)"
CAPS+="$(cap 'you'     0.90 1.30 0xFDF7EC)"
CAPS+="$(cap 'stop'    1.30 1.75 0xFDF7EC)"
CAPS+="$(cap '1,100'   1.75 2.35 0xFDF7EC)"
CAPS+="$(cap 'panzers' 2.35 2.90 0xFDF7EC)"
CAPS+="$(cap 'with'    2.90 3.30 0xFDF7EC)"
CAPS+="$(cap 'zero'    3.30 3.75 0xFDF7EC)"
CAPS+="$(cap 'tanks?'  3.75 4.45 0xFDF7EC)"
CAPS+="$(cap 'so'      4.70 5.10 0xFDF7EC)"
CAPS+="$(cap 'they'    5.10 5.50 0xFDF7EC)"
CAPS+="$(cap 'built'   5.50 5.95 0xFDF7EC)"
CAPS+="$(cap 'one'     5.95 6.35 0xFDF7EC)"
CAPS+="$(cap 'out'     6.35 6.75 0xFDF7EC)"
CAPS+="$(cap 'of'      6.75 7.15 0xFDF7EC)"
CAPS+="$(cap 'rubber.' 7.15 8.30 0xD9A13B)"
CAPS+="$(cap '1944'    8.50 9.70 0xD9A13B)"

ffmpeg -y -loglevel error \
  -framerate 30 -i "${FRAMES}/h_%04d.png" -i "$MIX" \
  -filter_complex "
    [0:v]scale=720:1280:flags=lanczos,
         lutrgb=r='21*round(val/21)':g='21*round(val/21)':b='21*round(val/21)',
         eq=contrast=1.10:saturation=1.42:brightness=0.012:gamma=0.98,
         colorbalance=rs=0.05:gs=0.00:bs=-0.05:rh=0.06:gh=0.01:bh=-0.07,
         unsharp=5:5:0.40,
         ${CAPS}
         split=2[va][b];
    [b]gblur=sigma=18,eq=brightness=0.03[bl];
    [va][bl]blend=all_mode=screen:all_opacity=0.08[glow];
    [glow]vignette=PI/11,noise=alls=6:allf=t+u,format=yuv420p[v];
    [1:a]asplit=2[al][ar];
    [al]lowpass=f=15000,volume=1.0[al2];
    [ar]highpass=f=130,adelay=8,volume=1.0[ar2];
    [al2][ar2]join=inputs=2:channel_layout=stereo[a]" \
  -map "[v]" -map "[a]" \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest -t 10 "$OUT"

ls -lh "$OUT"
