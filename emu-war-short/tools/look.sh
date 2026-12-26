#!/bin/bash
# bash tools/look.sh <shots|*> <u1,u2,..> <cols> <out.jpg> : quick contact sheet of named shots
cd "$(dirname "$0")/.."; . /home/user/venv/bin/activate; rm -rf out/s; node tools/bundle.mjs && K3=.75 node tools/render.mjs out/s .4 .88 "S:$1,$2" | grep -E "ERR|WIDE|FAIL|done"; python tools/sheet.py out/s "$4" "$3"; python -c "
import sys;from PIL import Image
i=Image.open('$4');i.thumbnail((2000,2400));i.save('$4',quality=88)"
