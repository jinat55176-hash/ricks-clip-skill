# hook-blender — the Ghost Army hook, rendered in real 3D (Blender / bpy)

The 10 s reference clip re-done as an actual Cycles render instead of a canvas drawing:
a rubber inflatable tank, tethered by four guy-wires, floating over a golden-hour grass field.

## Environment (headless, no GPU, no apt)

```bash
python3 -m venv /home/user/bl && /home/user/bl/bin/pip install bpy   # bpy 5.0.1
```

`import bpy` needs X/GL libraries the sandbox does not have. We build stub shared objects:

```bash
# /home/user/stub : gen.c generated from `nm -D --undefined-only` over every bpy .so,
# keeping X*/_X*/xkb*/glX*/gl*/ICE*/SM* symbols
gcc -shared -fPIC -Wl,-soname,libGL.so.1 -o libGL.so.1 gen.c
for L in libXrender.so.1 libXi.so.6 libXfixes.so.3 libSM.so.6 libICE.so.6 libxkbcommon.so.0; do cp libGL.so.1 $L; done
LD_LIBRARY_PATH=/home/user/stub /home/user/bl/bin/python -c "import bpy; print(bpy.app.version_string)"
```

Cycles runs on the CPU only (2 cores here → ~10 s/frame at 648×1152, 6 samples + OIDN).

## Render

```bash
LD_LIBRARY_PATH=/home/user/stub /home/user/bl/bin/python scene.py /tmp/bframes 1 100 6 0.6
#   args: outdir  first_frame  last_frame  samples  resolution_scale
#   preview one frame: DBG=1 ... scene.py x 1 1 8 1   -> /tmp/dbg.png
```

Rendered in three 100-frame chunks because one bpy process runs ~17 min per 100 frames.

## Finish

```bash
bash hook_blender_encode.sh /tmp/bframes ../checks/hook_blender_10s.mp4
```

Upscales to 1080×1920 (lanczos + unsharp), warm teal/amber grade, bloom, vignette, grain,
four captions, plus the synthesized 10 s audio bed (`hook_blender_mix.sh`: 55 Hz + 82.5 Hz drone,
pink/brown noise wind, 62 Hz thud at 8.45 s, air swish at 5.4 s).

## Notes

- `scene.py` is fully procedural: puffy (bevel + subsurf) primitives = the balloon tank,
  a dome turret, rubber track tubes, seams, 18 000-triangle grass mesh, sky gradient world,
  dust motes, low sun for the silhouette + area fill for the ground bounce.
- The scene writes PNG frames only; nothing large is committed to the repo.

---

## v4 — built to `Shorts_Consistency_Engine.pdf` (3D-A palette · Balloon-Head v1)

| File | What it is |
|---|---|
| `scene4.py` | the consistency-engine build: 3D-A palette dict `PAL`, unit scale `U = 1.75/100`, Balloon-Head v1 character at the bible's ratios (head Ø36 u @ 82 u, eyes r 2.1 u, torso 22→27 u, arms 22 u, legs 26 u, feet 14×8 u, helmet dome 17 u + brim 1.25 Ø), inflatable rubber tank joined from `tbox`/`tcyl` primitives, canyon buttes, 150 stones, 1500 brush tufts (one mesh, no shadow), telegraph poles, three-source rig (key 1.0 / fill 0.30 @7500 K / rim 1.3 @3000 K), one sun at α = 24° → shadow L = 2.25 h, AgX Medium High Contrast, 28 mm push-in 4.35 → 3.50 m |
| `hook_blender_encode4.sh` | grade → luma mean 106.5, σ 63, S 0.35, mean RGB #8F5C60; 17 single-word captions in the 78–86 % band (white 50 px + 5 px `#1a1420` stroke) |
| `hook_blender_mix4.sh` | stereo bed (mono split with a 130 Hz high-pass + 8 ms delay on the right), mean −17.3 dB, peak −1.5 dB |

```bash
LD_LIBRARY_PATH=/home/user/stub /home/user/bl/bin/python scene4.py /tmp/f4 1 100 2 0.6667   # 720×1280, ~10 s/frame
bash hook_blender_encode4.sh /tmp/f4 ../checks/hook_v4_720p.mp4
```

Output: `checks/hook_v4_720p.mp4` — 720×1280, 30 fps, 10.00 s, stereo, 7.0 MB.
