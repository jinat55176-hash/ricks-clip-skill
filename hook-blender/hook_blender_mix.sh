#!/usr/bin/env bash
# hook_blender_mix.sh — build the audio bed for the Blender hook clip (10 s, 48 kHz stereo)
set -euo pipefail
OUT="${1:-/tmp/bhook.m4a}"
cd "$(dirname "$0")"

ffmpeg -y -loglevel error \
  -f lavfi -i "sine=frequency=55:r=48000:d=10" \
  -f lavfi -i "sine=frequency=82.5:r=48000:d=10" \
  -f lavfi -i "anoisesrc=c=pink:a=.22:r=48000:d=10" \
  -f lavfi -i "anoisesrc=c=brown:a=.30:r=48000:d=10" \
  -f lavfi -i "sine=frequency=62:r=48000:d=2" \
  -f lavfi -i "anoisesrc=c=white:a=.16:r=48000:d=3" \
  -filter_complex "
    [0:a]volume=0.55,tremolo=f=0.28:d=0.45,lowpass=f=120[a0];
    [1:a]volume=0.22,tremolo=f=0.19:d=0.55,lowpass=f=180[a1];
    [2:a]lowpass=f=2600,tremolo=f=0.11:d=0.35,volume=0.35[a2];
    [3:a]lowpass=f=420,volume=0.55[a3];
    [a0][a1][a2][a3]amix=inputs=4:normalize=0[bed];
    [4:a]afade=t=out:st=0:d=1.6,volume=1.5,adelay=8450|8450[thud];
    [5:a]highpass=f=400,lowpass=f=5000,volume=0.5,afade=t=in:st=0:d=0.6,afade=t=out:st=2.2:d=0.8,adelay=5400|5400[air];
    [bed][thud][air]amix=inputs=3:normalize=0,
    highpass=f=28,
    acompressor=threshold=0.12:ratio=3:attack=12:release=260,
    alimiter=limit=0.94,
    afade=t=in:st=0:d=0.35,afade=t=out:st=9.35:d=0.65,
    volume=2.7
  " -c:a aac -b:a 192k "$OUT"
echo "audio -> $OUT"
