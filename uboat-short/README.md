# U-1206 short

1080x1920, 40 fps, about 130 s. The German submarine lost on 14 April 1945 after a toilet accident. Everything is rendered from code; there is no watermark.

1. `npm i && node tools/setup.mjs && node tools/bundle.mjs` (in this checkout `node_modules` and `out/chr` may be links into `../ghost-army-short`; remove them first)
2. `python tools/voice.py` (assembles `data/voice/*.flac` at natural speed, writes `data/words.json`), then `python tools/audio.py` (needs numpy, scipy, soundfile, numba, pocketsphinx, ffmpeg)
3. `K3=.75 SKIP=1 node tools/render.mjs out/final 1 .93 0-5197` (split the range over two processes; `SKIP` resumes, so clear `out/final` after any visual change)
4. `bash tools/encode.sh 17 6000k` writes `uboat-1206.mp4`; `python tools/qa.py uboat-1206.mp4` checks it

- `tools/voice.py`: narration text and pauses
- `src/clock.js`: word times that picture and sound share
- `src/captions.js`: subtitle phrases and line breaks
- `src/story.js`: shots, cameras and on-screen labels
- `src/sub.js`: the submarine, its crew, props and sets
- `src/engine.js`: `lite({ met, rgh, wob, spec, shin })` is the reflective metal; each light preset in `src/base.js` supplies the sky, horizon and ground it reflects
- `tools/audio.py`: score, effects, ambience, ducking
- `tools/look.sh 'shot+shot' .3,.8 6 out/x.jpg`: quick contact sheet of named shots

## Facts

Sources: [uboat.net](https://uboat.net/boats/u1206.htm), [Wikipedia](https://en.wikipedia.org/wiki/German_submarine_U-1206), [NUMA](https://numa.net/2025/01/u-1206-flush-ends-wartime-gamble/), [Commonplace Fun Facts](https://commonplacefacts.com/2026/07/24/u-1206-submarine-toilet/).

- Who used the toilet, and who opened the wrong valve, is disputed. The film marks the popular version with "The story goes..." and then gives the captain's own report: he was in the engine room.
- That British aircraft found the boat is widely repeated but not conclusively confirmed.
- A wreck survey suggests the leak could have come from hitting another wreck. The film leaves this out.
- The distance from Scotland is given as 8 to 10 miles.
- Four men died: by the Wikipedia account three drowned after leaving the boat and one had died of illness the day before.
- The on-screen report is a summary, and is stamped as one; it is not a quotation.
