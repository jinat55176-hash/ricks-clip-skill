#!/bin/bash
# One-shot rebuild of everything that lives outside git (venv, ffmpeg, npm deps, Chromium).
set -e
cd "$(dirname "$0")/.."
ROOT=$PWD
export PATH=/home/user/bin:$PATH

echo "[1/4] venv"
if [ ! -x /home/user/venv/bin/python ]; then
  python3 -m venv /home/user/venv
  /home/user/venv/bin/pip -q install numpy soundfile pillow pocketsphinx scipy imageio-ffmpeg
fi
mkdir -p /home/user/bin
if [ ! -x /home/user/bin/ffmpeg ]; then
  ln -sf "$(/home/user/venv/bin/python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')" /home/user/bin/ffmpeg
fi

echo "[2/4] npm deps"
[ -d node_modules ] || npm i --silent

echo "[3/4] chromium"
if [ ! -x out/chr/chromium ]; then node tools/setup.mjs; fi

echo "[4/4] fonts + bundle"
node tools/bundle.mjs
echo "SETUP OK"
