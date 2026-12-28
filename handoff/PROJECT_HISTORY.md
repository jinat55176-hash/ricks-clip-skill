# RICKS CLIP — PROJECT HISTORY (from the very first film)

Production order, oldest → newest. Every film was **100 % code-rendered** (three.js + canvas, headless
Chromium, ffmpeg). Drive IDs are public view links; the local copies that still exist are listed too.

| # | Date | Film | Spec | Length | Where it is | Verdict |
|---|---|---|---|---|---|---|
| 1 | 2026-12-23 | **Ghost Army** (WW2 short) — v1 → **v2** | 1080×1920 · 40 fps | ~110 s | Drive `1wLjRQQs9HVDZNQ7a8-HeFLS3iULl_TI_` (101 MB) · source `ghost-army-short/` | ✅ foundation film — code-only, narration, captions |
| 2 | 2026-12-23 | **The Great Emu War of 1932** | 1080×1920 · 40 fps | ~127 s | Drive `1IFgCA42naEm32qNqUz9159-cbJRM9sFY` (102 MB) · source `emu-war-short/` | ✅ accepted |
| 3 | 2026-12-24 | **The Submarine Sunk by a Toilet — U-1206** | 1080×1920 · 40 fps | ~130 s | Drive `1H7oklgFfj0zaThAg74TxFZslb2tKTsOL` (104 MB) · source `uboat-short/` | ✅ accepted |
| 4 | 2026-12-25 | **Willie** (3 revisions, v1→v3) | 1080×1920 | — | ❌ **deleted locally** (Drive uploads exist) | ❌ after film 3 → bad |
| 5 | 2026-12-26 | **Unsinkable Sam** — film D **v5** (realism pass) | 1080×1920 · −15.4 LUFS | ~90 s | Drive `1SgAVfHm-dKciul1N7vEw2_SAF-OhRHog` (78 MB) · local copy deleted | ❌ deleted (after film 3) |
| 6 | 2026-12-26 | **Wojtek** — film C **v5** (realism pass) | 1080×1920 · −15.4 LUFS | ~81 s | Drive `1x7J-98KU7SN_qWUtHdPYTaWrt7g033o3` (71 MB) · local copy deleted | ❌ deleted (after film 3) |
| 7 | 2026-12-26 13:30 | **Horse rearing** (3D code build, v1) | 1080×1920 · 30 fps · 5 s | 5 s | Drive `1RZM5agGFDiNvHiUY2o1pgWRCMzpOiUnv` · local deleted | ❌ deleted |
| 8 | 2026-12-26 13:35 | **Horse v2 re-encode** (plays everywhere) | 1080×1920 · BT.709 tv | 5 s | Drive `1PS-sUlPTDE5UXWb7Lg8hNMCzKSsCzsv1` · local deleted | ❌ deleted |
| 9 | 2026-12-26 13:36 | **Horse 720p light** | 720×1280 | 5 s | Drive `1SvRO-2E0LDxYbfEUb4TvmAFIIHJRwEq7` · local deleted | ❌ deleted |
| 10 | 2026-12-26 14:51 | **Horse — hero version** (detailed art plate + camera move + wind) | 1080×1920 · 30 fps | 5 s | local deleted | ❌ deleted |
| 11 | 2026-12-26 15:09 | **Paper-cutout card** ("+$53K per month") | 1080×1920 · 30 fps | 5 s | local deleted | ❌ rejected + deleted |
| 12 | 2026-12-26 (unfinished) | **Segment Zero style comp** (rail-yard plate + sticker porter + karaoke caption + HUD + snow) | 1080×1920 · 30 fps | 4 s | `sz-short/` — deleted | ❌ rejected |
| 15 | 2026-12-27 | **Lituya Bay 1958** — realistic version (film F) | 1080×1920 · 30 fps | ~66 s | Drive `1RBpEEtN9tsBTmeIjCdBvIVCmYnugqBSH` · local `checks/lituya_1m06.mp4` | ❌ rejected look |
| 16 | 2026-12-27 | **Lituya Bay 1958 — cartoon rebuild** (Ghost Army / Emu War language, diorama shore set) | 1080×1920 · 30 fps | 66 s | Drive `1619W5YIktc5lBG0pL6BfR9SNg0tB7sr4` (17 MB) · local `checks/lituya_cartoon_1m06.mp4` (101 MB master), `_720p.mp4`, `_drive.mp4` · source `lituya-short/` | 🟡 complete cut, art still under the reference bar |
| 17 | 2026-12-27 | **PEAK** — 20 s winter gorge showcase (displaced terrain, 2100 instanced pines, slope-masked snow, evening shadows, light shafts, GPU snowfall, mist, rock collapse) | 1080×1920 · 30 fps | 20.5 s | Drive `1CRG6bNdWSW72eMv2TO4akViKSojjdnMt` (30 MB) · local `checks/peak_20s.mp4`, `_720p.mp4` · source `lituya-short/src/peak.js` | 🟡 stylised, not photoreal |
| — | unmade | **Hitler 4-film scripts** | — | — | `docs/next4-scripts.md` (A/B unmade) | 📄 scripts only |

## Why the early films look better than the later 5-second ones

1. **They are long-form with narration + word-timed captions** — picture and sound share one clock
   (`src/clock.js`), so every shot has a reason and a beat.
2. **Rich procedural environments** per story beat (weather, props, light) — never an empty gradient.
3. **They were built on the full engine** (`ghost-army-short/src/engine.js` is the ancestor of every later build).

## What this means for the next clip

Use the **Ghost Army / Emu War pipeline** (clock + captions + narrated beats) and only swap the art
direction to the **Segment Zero / sticker character** look. That combination is the one that has never
been tried and is the most likely to hit the client's bar.

| 13 | 2026-12-22 | North Ridge — 10 s clip v3 (superseded by #14) | 1080×1920 · 30 fps · 10.00 s | 10 s | deleted (superseded) | — |
| 15 | 2026-12-27 | **Why Lituya Bay Threw a 524 m Wave** — new realistic look (terrain/water/mist), 10 shots, narrated | 1080×1920 · 30 fps · 1:06.00 | 66 s | `checks/lituya_1m06.mp4` (+720p) · `lituya-short/` · Drive `1RBpEEtN9tsBTmeIjCdBvIVCmYnugqBSH` (public) | 🆕 awaiting feedback |
| 14 | 2026-12-27 | **Why Every Train Carries Sand** — 12 shots, narrated, sandbox physics story | 1080×1920 · 30 fps · 1:20.00 | 80 s | `checks/sand_1m20.mp4` (+720p) · `sand-short/` · `handoff/code/sand-1m20/` · Drive `1ssJ0d6fbf3NjhCcvgBdj52-PrH5mKUO1` (public) | 🆕 awaiting feedback |
| 18 | 2026-12-27 | **PEAK — 80 s narrated winter-gorge story** ("The Pass"): day-to-night storm, avalanche, sunrise; 6 shots, one climber, English voiceover, 10 captions, **no watermark** | 1080×1920 · 30 fps · 1:20.00 | 80 s | `checks/peak_80s.mp4` (108 MB master, local) · `checks/peak_80s_720p.mp4` · `checks/peak_80s_drive.mp4` · `lituya-short/src/peakstory.js` · `lituya-short/tools/{peak80_chunks,mix80,encode80}` · Drive `1mK8ffLoFtzCyRreXctICetUauB3MwZxY` (public) | 🆕 awaiting feedback |

## Cleanup note (26 Dec 2026, v1.2)
Per the client's instruction, everything after film #3 that was judged bad — plus the 5 s horse set,
the paper card, the sz benchmark and the intermediate experiments — was **deleted from the workspace**
(see `CLEANUP_LOG.md`). Film #13 is the only new clip kept. Approved films #1–#3 live on Drive.

| 19 | 2026-12-27 | **HOOK — 10 s reference clip**: question hook ("Why did twenty tanks float?") → reveal ("because they were inflatable") → payoff ("1,100 men. One big lie." / "1944. Not one shot fired."), one continuous shot, golden-hour field, four GIs carrying an inflatable tank | 1080×1920 · 30 fps · 10.00 s | 10 s | `checks/hook_10s.mp4` (23 MB) · `checks/hook_10s_720p.mp4` · source `ghost-army-short/src/{hook,hookmain}.js` + `tools/hook_{bundle,render,chunks,mix}.*` · Drive `1KizZeD8WSX37BgkhX6A1pn2G2zfIjayc` (public) | 🆕 reference clip |
| 20 | 2026-12-27 | **HOOK v2 — Blender edition (3D)**: same Ghost Army question hook, now a real Cycles render — inflatable rubber tank tethered by four guy-wires, floating over a golden-hour grass field, dust motes, sun-glow grade | 1080×1920 · 30 fps · 10.00 s (rendered 648×1152 @ 6 samples + denoise, upscaled) | 10 s | `checks/hook_blender_10s.mp4` (22 MB) · `checks/hook_blender_10s_720p.mp4` · source `hook-blender/scene.py` + `hook_blender_{mix,encode}.sh` · Drive `1rnTw77JFJ3yMH7xeALNnihnk89yRUkwc` (public) | 🆕 3D proof — first Blender/bpy clip |
| 21 | 2026-12-28 | **HOOK v3 — painterly miniature edition**: tiny cartoon GI walks a WW2 road leading an inflatable rubber tank on a leash; one continuous low-angle shot that cranes back to reveal the field (fence, DUMMY CO. sign, poles, barn, hills, sunset); 1-3 word captions ("rubber" / "1,100 men" / "zero tanks" / "1944"); posterized painterly grade + grain + bloom | 720×1280 · 30 fps · 10.00 s | 10 s | `checks/hook_v3_720p.mp4` (6.3 MB) · source `hook-blender/scene3.py` + `hook_blender_encode3.sh` · Drive `1edyqgodific6uZ_Q6sXygqyOZ5ngJoF6` (public) | 🆕 follows the R1-R5 reference style |

| 22 | 2026-12-22 | **HOOK v4 — Consistency-Engine build**: same Ghost Army hook rebuilt to `Shorts_Consistency_Engine.pdf` — Balloon-Head v1 character (head Ø 36 u @ 82 u, helmet dome 17 u, torso 22→27 u × 33 u, mittens, boots) walking a canyon road under a tethered inflatable rubber tank, 3D-A palette (`#d9652f` rock / `#e9bb85` sand / `#2f4bb5` sky / `#3a3d85` shade / `#2e8f96` teal / `#d9a13b` brass), one sun at α = 24° (shadow = 2.25 h), three-source rig (key 1.0 / fill 0.30 @7500 K / rim 1.3 @3000 K), single-word captions in the 78–86 % band | 720×1280 · 30 fps · 10.00 s | 10 s | `checks/hook_v4_720p.mp4` (7.0 MB) · source `hook-blender/scene4.py` + `hook_blender_{encode4,mix4}.sh` · Drive `1P3SvYaeIoC2HA2XQqkpli1s1l2umxFf1` (public) | 🆕 first clip built to the production bible |

| 23 | 2026-12-22 | **HOOK v5 — dense miniature portrait** (rebuilt after the "same-same" note): close-up Balloon-Head with white sclera/eyes, flat cap, blush and smile, 35 mm f/1.6 shallow-DOF portrait push; set dressed with rust crates, teal jerrycans, sandbag wall, red canvas tent, painted signboard, mesas and the tethered rubber tank 11 m back; 300 dust motes; HUD progress rail + single-word captions | 720×1280 · 30 fps · 10.00 s | 10 s | `checks/hook_v5_720p.mp4` (8.6 MB) · source `hook-blender/scene5.py` + `hook_blender_encode5.sh` | 🆕 new look, awaiting reaction |

## Cleanup note (27 Dec 2026, v1.4)

Per the client's instruction — *"keep only the first three projects and my rules, delete everything else"* —
the workspace now holds **only the three approved films' source** (`ghost-army-short/`, `emu-war-short/`,
`uboat-short/`, mirrored in `handoff/code/approved-films/`), the handoff pack, the audio folder and the skills.
Deleted from the workspace (Drive copies / Drive IDs above are the only surviving copies):

`lituya-short/` (film #16 cartoon + #17 PEAK 20 s + #18 PEAK 80 s + all render frames), `sand-short/` (#14),
`willie-short/` (#4), `station-short/`, `horse-short/`, `wip/`, `handoff/code/{sand-1m20,station-10s}`,
`docs/{LITUYA_SCRIPT,SAND_FILM_SCRIPT}.md`, and every local mp4 in `checks/` and `handoff/videos/`.

No PEAK source archive was kept (client's explicit choice: delete it entirely).
