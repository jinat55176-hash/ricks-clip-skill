#!/usr/bin/env bash
# hook_blender_encode5.sh — v5 grade (warm miniature) + HUD progress bar + single-word captions + stereo bed
#   usage: bash hook_blender_encode5.sh <frames_dir> <out.mp4>
set -euo pipefail
FRAMES="${1:-/tmp/f5}"
OUT="${2:-/home/user/ricks-clip-skill/checks/hook_v5_720p.mp4}"
MIX=/tmp/bhook5.m4a
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
cd "$(dirname "$0")"

bash hook_blender_mix4.sh "$MIX"

cap() { # text, start, end, colour
  echo -n "drawtext=fontfile=${FONT}:text='$1':fontcolor=$4:fontsize=54:"
  echo -n "x=(w-text_w)/2:y=h*0.775:borderw=6:bordercolor=0x1a1420@0.96:"
  echo -n "shadowcolor=0x000000@0.45:shadowx=0:shadowy=4:"
  echo -n "enable='between(t,$2,$3)',"
}

CAPS="$(cap 'how'      0.15 0.60 0xFBF4E6)"
CAPS+="$(cap 'do'      0.60 1.00 0xFBF4E6)"
CAPS+="$(cap 'you'     1.00 1.45 0xFBF4E6)"
CAPS+="$(cap 'stop'    1.45 1.95 0xFBF4E6)"
CAPS+="$(cap '1,100'   1.95 2.60 0xFBF4E6)"
CAPS+="$(cap 'panzers' 2.60 3.25 0xFBF4E6)"
CAPS+="$(cap 'with'    3.25 3.65 0xFBF4E6)"
CAPS+="$(cap 'zero'    3.65 4.15 0xFBF4E6)"
CAPS+="$(cap 'tanks?'  4.15 4.95 0xFBF4E6)"
CAPS+="$(cap 'so'      5.15 5.55 0xFBF4E6)"
CAPS+="$(cap 'they'    5.55 6.00 0xFBF4E6)"
CAPS+="$(cap 'built'   6.00 6.50 0xFBF4E6)"
CAPS+="$(cap 'one'     6.50 6.90 0xFBF4E6)"
CAPS+="$(cap 'out'     6.90 7.30 0xFBF4E6)"
CAPS+="$(cap 'of'      7.30 7.70 0xFBF4E6)"
CAPS+="$(cap 'rubber.' 7.70 9.10 0xE0A95A)"
CAPS+="$(cap '1944'    9.10 9.90 0xE0A95A)"

# HUD: thin progress rail with three chapter ticks (reference-short family)
HUD="drawbox=x=(iw-330)/2:y=ih*0.052:w=330:h=7:color=0x1a1420@0.45:t=fill"
HUD+=",drawbox=x=(iw-330)/2:y=ih*0.052:w='(330)*min(1,t/10)':h=7:color=0xF3DDBA@0.95:t=fill"
HUD+=",drawbox=x=(iw-330)/2+109:y=ih*0.046:w=3:h=19:color=0x1a1420@0.55:t=fill"
HUD+=",drawbox=x=(iw-330)/2+219:y=ih*0.046:w=3:h=19:color=0x1a1420@0.55:t=fill"

ffmpeg -y -loglevel error \
  -framerate 30 -i "${FRAMES}/v5_%04d.png" -i "$MIX" \
  -filter_complex "
    [0:v]scale=720:1280:flags=lanczos,
         eq=contrast=1.16:saturation=1.30:brightness=0.006:gamma=0.97,
         colorbalance=rs=-0.02:gs=0.0:bs=0.10:rh=0.06:gh=0.02:bh=-0.05:rm=0.0:bm=0.02,
         unsharp=5:5:0.55,
         split=2[va][vb];
    [vb]gblur=sigma=22,eq=brightness=0.05[bl];
    [va][bl]blend=all_mode=screen:all_opacity=0.10[glow];
    [glow]vignette=PI/11,${HUD},${CAPS}noise=alls=7:allf=t+u,format=yuv420p[v];
    [1:a]asplit=2[al][ar];
    [al]lowpass=f=15000,volume=1.0[al2];
    [ar]highpass=f=130,adelay=8,volume=1.0[ar2];
    [al2][ar2]join=inputs=2:channel_layout=stereo[a]" \
  -map "[v]" -map "[a]" \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest -t 10 "$OUT"

ls -lh "$OUT"
