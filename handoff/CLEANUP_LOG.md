# CLEANUP LOG — 26 Dec 2026 (v1.2)

ক্লায়েন্টের নির্দেশ: *"সব প্রম্পট + ক্লিপ ১–৩ + শেষটা রাখো, বাকি যেগুলো খারাপ আর মাঝখানে ভুলে
যাওয়া — ওগুলো ডিলিট করে দাও, যাতে আর কনফিউশন না থাকে।"*

## রাখা হয়েছে (KEEP)

| Path | কী |
|---|---|
| `handoff/RICKS_CLIP_MASTER_BRIEF.pdf`, `brief.html` | পুরো ব্রিফ — স্টাইল, নিয়ম, প্রম্পট, পাইপলাইন |
| `handoff/rules/HANDOFF_PROMPT.md` | অন্য AI-কে দেওয়ার এক-ফাইল প্রম্পট |
| `handoff/PROJECT_HISTORY.md` | ফিল্ম #১ থেকে আজ পর্যন্ত টাইমলাইন (ভার্ডিক্ট সহ) |
| `handoff/ref/` | ক্লায়েন্টের দেওয়া সব স্ক্রিনশট, ২টা ট্রেন-GIF, Segment Zero গাইড PDF |
| `handoff/img/` | রেফারেন্স কার্ড/থাম্বনেইল (শুধু রেফারেন্স) |
| `handoff/videos/` | ক্লিপ ১–৩ এর Drive ID + সর্বশেষ 10 s ক্লিপ |
| `handoff/code/approved-films/` | Ghost Army · Emu War · U-1206 এর পুরো সোর্স |
| `handoff/code/station-10s/` | নতুন 10 s ক্লিপের পুরো সোর্স |
| `ghost-army-short/`, `emu-war-short/`, `uboat-short/` | অনুমোদিত ৩টি ফিল্মের ওয়ার্কিং সোর্স |
| `station-short/` | চলতি 10 s বিল্ড |
| `willie-short/{node_modules,tools,out/chr}` | রেন্ডার টুলচেইন (three, esbuild, puppeteer-core, Chromium) |
| `horse-short/{node_modules,tools}` | শেয়ার্ড `node_modules` লিংক + PDF টুল |
| `docs/next4-scripts.md` | পরের ৪টি ফিল্মের লক করা স্ক্রিপ্ট |
| `audio/` | আপনার নিজের ভয়েস রেকর্ডিং (মুছিনি) |
| `checks/station_10s_v3.mp4` | সর্বশেষ ডেলিভারি |
| `checks/ricksclip_master_backup.zip` | এই ফোল্ডারের জিপ |

## মোছা হয়েছে (DELETED) — এবং কেন

| যা মোছা | কেন |
|---|---|
| `checks/horse_hero_5s.mp4`, `horse_rear_5s.mp4`, `horse_rear_5s_v2.mp4`, `horse_720.mp4` | ৫-সেকেন্ডের ঘোড়া সেট — "খারাপ" তালিকায় |
| `checks/paper_card_5s.mp4` | ❌ রিজেক্টেড ("fao animation") — নেগেটিভ উদাহরণ |
| `checks/sam_unsinkable_v5.mp4`, `checks/wojtek_v5.mp4` | ক্লিপ ১–৩ এর পরে, আপনার ভার্ডিক্টে খারাপ |
| `checks/sz_benchmark_4s.mp4` | ❌ রিজেক্টেড বেঞ্চমার্ক |
| `checks/station_10s.mp4`, `station_10s_v2.mp4` | এই ক্লিপের পুরনো/ভুল ভার্সন (v3 ভালো) |
| `checks/qa_*.jpg`, `f4*.jpg`, `s670*.jpg`, `s900*.jpg`, `w*.jpg` | পরীক্ষার ফ্রেম/কনট্যাক্ট শিট |
| `ricks-short/` | আমার ফেল করা ফ্ল্যাট-ক্যানভাস বিল্ড |
| `sz-short/`, `paper-short/`, `sam-short/`, `wojtek-short/` | রিজেক্টেড ফিল্মগুলোর সোর্স |
| `hitler-short/` | অসম্পূর্ণ স্টাব |
| `willie-short/{src,data,checks}` | Willie ফিল্মের কনটেন্ট (টুলচেইন রেখে) |
| `horse-short/{src,out}` | ঘোড়া বিল্ডের কনটেন্ট (`node_modules` রেখে) |
| `handoff/videos/*.mp4` (horse ×4 + paper) | রিজেক্টেড ক্লিপ |
| `handoff/code/{horse-3d,paper-cutout,segment-zero}` | রিজেক্টেড বিল্ডের কোড |
| `handoff/img/v_*.jpg` | রিজেক্টেড ক্লিপের থাম্বনেইল |

> নোট: উপরের যেগুলো Git-এ ট্র্যাক করা ছিল (`sz-short`, `paper-short`, `sam-short`, `wojtek-short`,
> `checks/sz_benchmark_4s.mp4`, `station_10s.mp4`, `station_10s_v2.mp4`) সেগুলো Git হিস্টরিতে
> (এই কমিটের আগের কমিটে) ফিরে পাওয়া যাবে। বাকি মিডিয়া ফাইল permaneent delete।

## 2026-12-27 — নতুন ফিল্ম আসার পর

| কী মোছা হলো | কেন |
|---|---|
| `checks/station_10s_v3.mp4` | #14 (1:20 ফিল্ম) এটাকে ছাড়িয়ে গেছে — শুধু সর্বশেষ ক্লিপ রাখার নিয়ম |
| `handoff/videos/latest_10s_v3.mp4` | একই কারণ |

যোগ হলো: `checks/sand_1m20.mp4` (মাস্টার 1080×1920), `checks/sand_1m20_720p.mp4`,
`handoff/videos/sand_1m20_720p.mp4`, `handoff/code/sand-1m20/` (src + tools + SCRIPT.md)।
