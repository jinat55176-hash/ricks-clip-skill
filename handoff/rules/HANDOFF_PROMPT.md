# RICKS CLIP — HANDOFF PROMPT (give this whole file to any AI)

> এই ফাইলটা যেকোনো AI (ChatGPT / Claude / Gemini / Sora / Veo / Kling) কে দিলে সে একই কোয়ালিটির ক্লিপ বানাতে পারবে।
> Everything needed is in this one file: style DNA, user constraints, approved references,
> exact prompts, technical pipeline, and an acceptance checklist.
> Last updated: 2026-12-26 · Owner: RICKS CLIP · Format: vertical 9:16 short-form

---

## 0. ONE-PARAGRAPH BRIEF (paste this first)

You are producing a **vertical 9:16 short-form cinematic clip** for the channel **RICKS CLIP**, in the
**"Segment Zero" style**: highly detailed, painterly-3D environments (snow, rails, steam, weathered wood,
rim light, film grade) with **flat 2D "sticker" cartoon characters** (round white head, flat cap, thick brows,
white die-cut outline) composited inside them, plus **bold white word-by-word captions**, a tiny **HUD/watermark**,
and **continuous camera movement**. Every element must be animated independently (character idle/blink/gesture,
particles, camera). Output 1080×1920, 30 fps, H.264 High yuv420p BT.709 tv-range, AAC audio, `+faststart`.
No static frames, no flat gradient backgrounds, no cheap vector-only scenes.

---

## 1. HARD RULES (from the client — do not violate)

| # | Client said (verbatim) | Meaning / rule |
|---|---|---|
| 1 | "ami chassi purota code diye render hobe" | Prefer **code-rendered** output (three.js / WebGL / canvas). AI images are allowed only as *environment plates*; characters must be code-drawn. |
| 2 | "protita bisoy nijesso vabe norbe" | **Every element animates on its own** — character, tag/sign, rope, particles, HUD. No single-group motion. |
| 3 | "high textures hobe" | High **texture detail** (1024+ maps, grime/wear/paper-fibre, halftone) — NOT high polycount. |
| 4 | "ricks clip ar moto charecter hobe" | Characters must look like the RICKS CLIP sticker character (see §3 reference). |
| 5 | "1024 texture ar kotaa bolsi resulation na" | 1024 = texture resolution, not render resolution. |
| 6 | "Ato baze keno?" | Flat, empty, cheap-looking output is rejected. Rich backgrounds are mandatory. |
| 7 | "Tao dekha jasse na" | Drive often shows "still processing" → **always also deliver a directly playable local file** + a light 720p copy. |
| 8 | "5 sec e jeno ekta pic na, camera moving hoy" | Continuous motion — camera + subject, never a held frame. |
| 9 | "eirokom fao animation jate na banao" | Do not deliver faux/cheap cutout animation again. Match the GIF references. |

**Approved so far** (client called these "mota muti chalanor moto" — acceptable):
`horse_hero_5s.mp4`, `horse_rear_5s.mp4`, `horse_rear_5s_v2.mp4`, `horse_720.mp4` (see §5).
**Rejected**: `paper_card_5s.mp4` (empty gradient background, single wide shot, no captions/HUD) — do NOT repeat this.

---

## 2. STYLE DNA — the 8 ingredients (all 8 required)

1. **Environment plate per shot** — detailed, textured, lit: weathered metal, snow, gravel, wood, glass,
   warm window light, cool moonlight, volumetric steam/snow. This is 70% of the perceived quality.
2. **Sticker character(s)** — flat 2D shapes, thick white die-cut border + ink outline, soft drop shadow,
   paper grain + halftone shading. Placed in the scene at correct perspective scale.
3. **Shot length 1–2.5 s**, 8–10 shots per 15–20 s. Fast cutting; every cut has a new camera move.
4. **Camera always moving** — push-in, pan, tilt, subtle handheld drift + roll. No locked-off frames.
5. **Particles in every shot** — snow / steam / dust / sparks / bokeh flakes, in 2–3 depth layers.
6. **Karaoke captions** — bold white sans (Montserrat 900 / Oswald 600), 1–3 words, pop-in with overshoot,
   dark soft shadow, lower third, one caption at a time.
7. **HUD** — small "◉ RICKS CLIP" wordmark top-left (60–80% opacity) + one animated widget
   (hill/route gauge, fuel gauge, counter) top-right.
8. **Grade & finish** — cool shadows / warm highlights, bloom, film grain, strong vignette, subtle
   posterization or paper texture; sound design (wind, steam, whoosh, stamp).

**Palette**: deep teal-navy `#0a2c3c` / `#0d3b4a`, warm amber `#ffb45a`, paper white `#f8f4ea`,
ink `#16212b`, accent red `#d1402f`, accent yellow `#ffd21e`, teal `#1f8a8c`.

---

## 3. CHARACTER SPEC (code-drawn sticker — reuse in every clip)

- Round cream head (`#fbf1e2`), big head-to-body ratio ~1:2.6, tiny straight legs, mitten hands.
- **Striped cap** (blue/white striped crown + darker visor), brown sideburn.
- Thick angled brows, half-lidded eyes with pupil + specular dot, smirk with teeth, white beard/stubble,
  red neckerchief, teal vest `#1c8b8d` over white shirt, dark belt with brass buckle, cream trousers, sandals.
- Each limb is a **separate paper part** with its own pivot (head, torso, upper arm L/R, forearm L/R, leg L/R,
  eyelid L/R). Blink = eyelid plane scaling from the top.
- Tint the whole character slightly cool (`#e8eef4` multiply) so it sits inside the scene grade.

---

## 4. PROMPT PACK (copy-paste)

### 4.1 Environment plate (image model, 9:16)
```
Cinematic still from a stylised 3D animated short film, vertical 9:16 composition.
{SCENE}. Deep teal-blue palette with warm amber rim light, volumetric {STEAM/SNOW}, snowflakes in the air,
painterly textured surfaces with wear, grime and chipped paint, shallow depth of field, subtle film grain,
soft vignette. Empty foreground area on the {left/right} for a character, no people, no text, no watermark.
```
**Proven SCENE values**
- *Winter rail yard*: "an old red-and-black steam locomotive standing on snowy rails at dusk in a mountain rail yard: snow-covered pine trees, a tall wooden water tower, a small wooden station hut with warm lit windows, drifts of snow on the tracks, gravel ballast — empty snow-covered platform in the lower right foreground"
- *Forest meadow (golden hour)*: "a glossy chestnut horse rearing on its hind legs in a sunlit forest meadow, tall pines, god rays, wildflowers and tall grass in the foreground, waterfall and mountain in the far background"
- *Kitchen / interior*: "a warm 1980s kitchen, checkered floor, yellow curtains, sunlight through the window, old stove and table"

### 4.2 Character (code, not a prompt)
Draw with canvas 2D at 160 px per world unit: `shadow pass (blur 14, offset 6/16) → white border stroke
(2×11 px) → flat fill → radial multiply shading → halftone dots → ink outline (3.4 px) → paper grain (2400 fibres)`.

### 4.3 Captions
```
font: Montserrat 900, white #fff, 12px dark stroke + blurred shadow, pop-in: scale .80→1.00 with back-ease
over 0.34 s, one caption at a time, lower third, 1–3 words, no more than 2.2 s per caption.
```

### 4.4 Shot prompt (for AI-video models — Veo / Kling / Runway)
```
Style: Segment Zero — cinematic stylised 3D short, painterly textures, cold teal + warm amber grade, film grain.
Shot: {camera move, e.g. slow dolly-in from the snowy platform} on {subject}. {action over 4 seconds}.
A flat 2D cartoon sticker porter (round white head, striped cap, teal vest) stands in the {position},
idling, blinking, breath fog. Snow falls in three depth layers. Vertical 9:16, 30 fps, no text.
```

---

## 5. APPROVED / REJECTED DELIVERABLES

| File | Verdict | Why |
|---|---|---|
| `videos/horse_hero_5s.mp4` | ✅ best | AI-quality plate + smooth push-in + grain + wind audio |
| `videos/horse_rear_5s.mp4` / `_v2.mp4` | ✅ ok | full 3D code build (lofted horse, 24k grass tufts, rider); v2 re-encode plays everywhere |
| `videos/horse_720.mp4` | ✅ ok | light 720p copy for weak connections |
| `videos/paper_card_5s.mp4` | ❌ rejected | empty gradient background, one long shot, no captions/HUD → "fao animation" |

Drive IDs (Google Drive, public): horse v1 `1RZM5agGFDiNvHiUY2o1pgWRCMzpOiUnv`,
v2 `1PS-sUlPTDE5UXWb7Lg8hNMCzKSsCzsv1`, light 720p `1SvRO-2E0LDxYbfEUb4TvmAFIIHJRwEq7`,
`horse_hero_5s` → `videos/` only (local).

---

## 6. TECHNICAL PIPELINE (this sandbox / any Node box)

```
paper-short/ or sz-short/ or horse-short/
  src/engine.js      # THREE re-exports, easing, canvas/tex helpers, Post FX (AO, DOF, bloom, grade, grain)
  src/kit.js         # sticker drawing kit (cut/sheet/part/halftone/grain) + character parts
  src/main.js        # scene, per-element animation, window.init / window.render / window.draw
  tools/bundle.mjs   # esbuild bundle + writes out/index.html (fonts inlined)
  tools/render.mjs   # puppeteer + chromium → out/<dir>/%05d.jpg   (args: dir scale quality frames)
```
Run: `node tools/bundle.mjs && node tools/render.mjs out/final 1.0 .92 0-119`
(frames = `a-b[:step]`; the first frame is slow — shader compile — later frames ~0.1–2 s at 1080×1920.)
Preview server for the client: `python3 tools/serve.py 8080` serves `out/` with HTTP Range support.

### 6.1 Final encode (proven — plays on Drive, iOS, Android, browsers)
```bash
ffmpeg -y -framerate 30 -i out/final/%05d.jpg \
  -f lavfi -i anullsrc=r=48000:cl=stereo \
  -vf "scale=1080:1920:flags=lanczos,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1" \
  -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.0 -pix_fmt yuv420p -g 60 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 128k -shortest -movflags +faststart out/clip.mp4
```
Never use `yuvj420p` / full-range for Drive — it stalls in "processing".
Always ship a 720p light copy (`scale=720:1280`, crf 24) + a decode test.

### 6.2 Runtime parameters that produced the approved look
- Camera: `fov 24–37`, push-in 1.5–2 % over the clip, `position.y` drift ±0.1, `rotation.z` ±0.005.
- Post: `dof .5–.8`, `foc` = camera distance to subject, `bloom .10–.30`, `vig .30–.42`,
  `warm [1.05,1.00,.90]`, `cool [.86,.94,1.12]`, `sat 1.06–1.14`, `con 1.06–1.08`.
- Render: 150 frames for 5 s @30 fps; 120 frames for 4 s.

---

## 7. ACCEPTANCE CHECKLIST (run before delivering)

- [ ] Background is a detailed, textured environment (not a gradient, not empty).
- [ ] Character reads as the RICKS CLIP sticker (white die-cut border + ink outline).
- [ ] Every element has its own motion (character parts, props, particles, HUD).
- [ ] Camera moves for the entire duration; no held frame; no repeated loop stutter.
- [ ] Snow/steam/dust in ≥2 depth layers; none of them hide the subject.
- [ ] One caption at a time, correct spelling, high contrast, lower third.
- [ ] HUD wordmark + widget present, 60–80 % opacity.
- [ ] Grade: cool shadows, warm highlights, grain, vignette.
- [ ] 1080×1920, 30 fps, BT.709 tv-range, AAC audio, `+faststart`; decode test passes.
- [ ] Delivered as a local playable file **and** a Drive link (plus 720p light copy).

---

## 8. NEXT 5 SHOTS (storyboard template — RICKS CLIP, rickshaw / railway world)

| # | Shot | Camera | Action | Caption |
|---|---|---|---|---|
| 1 | Porter on the snowy platform, steam around | slow dolly-in | he blinks, breath fog, snow | "He poured" |
| 2 | Close-up of the sand-box on the locomotive | push-in on the hatch | lid flips open, sand glints | "the sand" |
| 3 | Wide rail yard at dusk, train pulling out | lateral track (truck) | wheels turn, steam bursts | "into the boiler" |
| 4 | Rickshaw puller under a street lamp in the rain | slow tilt-up | bicycle-rickshaw canopy drips, he wipes his brow | "and the wheels" |
| 5 | Pay-off card: yellow tag swinging over the yard | push-in + pendulum | tag swings, dust motes, stamp lands | "+$53K per month" |

Fill each row into §4.4 and produce one **2-second benchmark shot first**; get approval; then batch the rest.

---

## 9. ASSET MANIFEST (this backup)

```
ref/     9 reference screenshots (Segment Zero stills) + 2 reference GIFs (the quality target)
         + image-1.png (paper price-tag character card) + the client's PDF guide
img/     contact sheets + thumbnails used in the PDF brief
videos/  approved clips (4) + the rejected example (1)
code/    horse-3d (lofted horse + cowboy, full 3D), paper-cutout (sticker card), segment-zero (plate + sticker comp)
rules/   this file, the PDF brief, and the client's verbatim constraints
```
