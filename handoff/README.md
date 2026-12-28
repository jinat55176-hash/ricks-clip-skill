# RICKS CLIP — Backup Pack (v1.4, 27 Dec 2026)

**এই ফোল্ডারটা এক জায়গায় রাখুন — এটাই আপনার ব্যাকআপ।** (v1.4 — শুধু অনুমোদিত ১–৩ ফিল্ম + নিয়ম, দেখুন `CLEANUP_LOG.md`)
Everything that still matters lives here: the client brief, reference GIFs and stills, the three
approved films (Drive IDs), the exact prompts, and the working source code of those three films.
**Everything that is not one of the three approved films has been deleted from the workspace** — see
`CLEANUP_LOG.md`.

## কীভাবে ব্যবহার করবেন / How to use

1. **আবার বানাতে** → `code/` ফোল্ডারের যেকোনো একটা নিন, README-এর §7 কমান্ড চালান।
   (`node tools/bundle.mjs` তারপর `node tools/render.mjs out/final 1.0 .92 0-119` তারপর ffmpeg encode)
2. **অন্য AI-কে দিতে** → `rules/HANDOFF_PROMPT.md` পুরোটা কপি করে দিন। ওটাই এক ফাইলে সব স্পেসিফিকেশন।
3. **মানুষের জন্য পড়তে** → `RICKS_CLIP_MASTER_BRIEF.pdf` (১১ পেজ, ছবি সহ)।

## ফোল্ডার ম্যাপ

| Path | কী আছে |
|---|---|
| `RICKS_CLIP_MASTER_BRIEF.pdf` | পূর্ণ ব্রিফ — স্টাইল, নিয়ম, প্রম্পট, পাইপলাইন, চেকলিস্ট, স্টোরিবোর্ড |
| `brief.html` | ওই PDF-এর সোর্স (এডিট করে আবার PDF বানানো যাবে) |
| `PROJECT_HISTORY.md` | **প্রথম ভিডিও (Ghost Army) থেকে আজ পর্যন্ত সব ফিল্মের তালিকা** + Drive ID + ভার্ডিক্ট |
| `rules/HANDOFF_PROMPT.md` | যেকোনো AI-কে দেওয়ার জন্য এক-ফাইল প্রম্পট (সব নিয়ম + প্রম্পট + টেক পাইপলাইন) |
| `ref/` | ৯টা রেফারেন্স স্ক্রিনশট · ২টা রেফারেন্স GIF (আসল কোয়ালিটি টার্গেট) · ক্যারেক্টার কার্ড · ক্লায়েন্টের PDF গাইড |
| `img/` | PDF-এ ব্যবহৃত কনট্যাক্ট শিট/থাম্বনেইল |
| `videos/README.md` | ✅ অনুমোদিত ৩টি ফিল্মের Drive ID |
| `code/approved-films/` | ✅ Ghost Army · Emu War · U-1206 এর পুরো সোর্স |
| `CLEANUP_LOG.md` | কী কী মোছা হলো আর কেন |

## দ্রুত রিক্যাপ (যদি সব ভুলে যান)

- **লুক আসে কোথা থেকে:** ৭০% ডিটেইলড এনভায়রনমেন্ট, ২০% এডিটিং (ক্যাপশন/কাট/গ্রেড/HUD), ১০% ক্যারেক্টার।
- **ফরম্যাট:** 1080×1920 · 30 fps · H.264 High · BT.709 **tv-range** · AAC · `+faststart`।
- **কখনো না:** ফাঁকা গ্রেডিয়েন্ট ব্যাকগ্রাউন্ড, এক লম্বা শট, ক্যাপশন ছাড়া, `yuvj420p`।
- **প্রতিবার:** আগে ২ সেকেন্ডের বেঞ্চমার্ক শট → approve → তারপর বাকি শট।
