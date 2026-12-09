# LeaseSplit — Demo Video Script (under 3 minutes)

> **Rules compliance (verified against official Rules, 2026-12-09):** video must be under 3 minutes; it must clearly indicate it was made for this competition, including a verbal mention of the Amplify Your Ideas hackathon (add to the 0:00 hook voiceover: "built for the AWS Amplify Your Ideas hackathon"); the video description must start with #AWSAmplifyCompetition; publish publicly on YouTube, Vimeo, Facebook Video, or Youku and link it in the submission; no unlicensed third-party music, trademarks, or copyrighted material. Category: Workplace Efficiency (#workplace-efficiency).

**Target runtime:** ~2:40. **Format:** screen recording of the live app with English voiceover. Record at 1920×1080, browser window maximized, cursor visible. Speak at a natural pace; pause briefly between segments.

---

## 0:00–0:15 — Hook

**On screen:** Title card: "LeaseSplit — 128 contracts. One afternoon. Zero uploads." Fade to a desktop folder full of contract PDFs (use the sample filenames, not real contracts).

**Voiceover:**
"On one afternoon last December, we split 128 lease contracts into 256 PDFs — by hand, one folder at a time. This is the tool we wished we'd had that morning. It's called LeaseSplit."

## 0:15–0:35 — The problem in one breath

**On screen:** Open the live app: https://main.d14vhjfhng46u7.amplifyapp.com . Slow scroll: headline, privacy badge, three-step how-it-works.

**Voiceover:**
"Every signed lease has two parts: the contract body, and the attachments. Offices split them apart for filing — over and over, contract after contract. LeaseSplit does the whole batch in your browser. And notice this badge: one hundred percent local processing. Your contracts never leave your device."

## 0:35–1:00 — One-click demo

**On screen:** Click "用样本合同试一试" (Try with sample contracts). Show the three SAMPLE contracts being generated and the progress bar running.

**Voiceover:**
"No real contracts handy? The app generates three fictional sample contracts right here in the browser — two standard twelve-page leases, and one short five-page template. Watch what happens when the pipeline runs."

## 1:00–1:35 — Results: detection, honesty, missing serials

**On screen:** Results table. Zoom on the status column and the stats cards （成功 / 重复 / 问题 / 缺号）. Highlight the missing-serial box showing 00003.

**Voiceover:**
"For each file, LeaseSplit reads the text page by page, finds the contract number, and locates where the attachments begin. The short template has no attachment heading — its payment schedule is the last page — and the detector handles that too. Every file gets an honest status: split, duplicate, or a problem it refuses to guess at. And down here, my favorite detail: the samples run 00001, 00002, 00004 — so the app reports serial 00003 as missing. On the real afternoon, that report found 37 gaps."

## 1:35–2:00 — The download

**On screen:** Click the download button. Open the zip: one folder per contract number, each with 正文 and 附件 PDFs. Open 总清单.csv briefly, then 总览.txt.

**Voiceover:**
"One click downloads the result: a folder per contract, body and attachments side by side, a manifest spreadsheet, and an overview report. Exactly the structure we built by hand — produced in seconds."

## 2:00–2:25 — Privacy proof

**On screen:** Re-run the samples with the browser's network tab open. Show an empty network log while processing runs.

**Voiceover:**
"And here's the proof behind the badge. Network tab open, processing running — nothing is uploaded. Lease contracts carry ID numbers and phone numbers. A tool for them has to work like this: pdf.js reads, pdf-lib cuts, JSZip packs — all on your machine."

## 2:25–2:45 — Amplify note + close

**On screen:** Amplify console app page (or the live URL bar), then the GitHub repo page. End card with both URLs.

**Voiceover:**
"LeaseSplit is hosted on AWS Amplify's free tier — running cost, zero dollars — and it was built with the Amplify skill from the AWS Agent Toolkit guiding the deployment. The code is open source under MIT. 128 contracts, one afternoon, zero uploads. Try it yourself — link below."

**End card text:** LeaseSplit · https://main.d14vhjfhng46u7.amplifyapp.com · github.com/haigou990706-gif/leasesplit

---

## Production notes

- Use only the built-in SAMPLE contracts on camera — never real contracts (they contain personal data).
- If the Amplify console is shown, blur or crop the account ID and any billing figures.
- Captions: burn in English subtitles from the voiceover text above; keep each caption ≤ 2 lines.
- Music: optional light background track at low volume; the voiceover must stay intelligible.
- Total voiceover ≈ 330 words ≈ 2:20–2:40 at natural pace, leaving room for pauses and clicks.
