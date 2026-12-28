#!/usr/bin/env bash
# mix.sh — 10 s stereo bed for the sand short: idle rumble + sand hiss + rail ticks
set -euo pipefail
OUT="${1:-/tmp/sand.m4a}"
cd "$(dirname "$0")/.."

ffmpeg -y -loglevel error \
  -f lavfi -i "sine=frequency=52:r=48000:d=10" \
  -f lavfi -i "sine=frequency=78:r=48000:d=10" \
  -f lavfi -i "anoisesrc=c=brown:a=.30:r=48000:d=10" \
  -f lavfi -i "anoisesrc=c=white:a=.30:r=48000:d=8" \
  -f lavfi -i "anoisesrc=c=pink:a=.14:r=48000:d=10" \
  -filter_complex "
    [0:a]volume=0.60,lowpass=f=110,tremolo=f=0.26:d=0.40[r0];
    [1:a]volume=0.20,lowpass=f=170,tremolo=f=0.17:d=0.50[r1];
    [2:a]lowpass=f=430,volume=0.52[r2];
    [r0][r1][r2]amix=inputs=3:normalize=0[bed];
    [3:a]highpass=f=1400,lowpass=f=7200,volume=0.42,
         afade=t=in:st=0:d=1.2,afade=t=out:st=5.1:d=0.9,
         adelay=2300|2300[hisss];
    [4:a]highpass=f=300,lowpass=f=3400,tremolo=f=5.5:d=0.85,volume=0.20,
         afade=t=in:st=0:d=0.5,afade=t=out:st=8.6:d=0.9[clat];
    [bed][hisss][clat]amix=inputs=3:normalize=0,
    highpass=f=26,
    acompressor=threshold=0.13:ratio=3:attack=14:release=240,
    alimiter=limit=0.94,
    afade=t=in:st=0:d=0.40,afade=t=out:st=9.30:d=0.70,
    volume=2.35
  " -c:a aac -b:a 192k "$OUT"
echo "audio -> $OUT"
