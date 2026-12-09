# LeaseSplit: 128 Lease Contracts, One Afternoon, Zero Uploads

**Category:** Workplace Efficiency (#workplace-efficiency)
**Live app:** https://main.d14vhjfhng46u7.amplifyapp.com
**Source code:** https://github.com/haigou990706-gif/leasesplit (MIT)
**Demo video:** [to be added — under 3 minutes, public on YouTube/Vimeo/Facebook Video/Youku]

## What LeaseSplit does

LeaseSplit is a small web app that batch-splits lease-contract PDFs into their two natural parts — the contract body （正文） and the attachments （附件） — entirely inside your browser. Drag in a pile of PDFs (or one zip full of them), and it hands back a single tidy zip: a folder per contract, named by its contract number, containing `正文_<number>.pdf` and `附件_<number>.pdf`, plus a manifest spreadsheet （总清单.csv) and an overview report （总览.txt) listing what was processed, which files were duplicates or problems, and which serial numbers are missing from the sequence.

Everything that touches your documents runs client-side: pdf.js reads text page by page, pdf-lib cuts the pages apart, JSZip packages the result. That is the design, not a marketing line — lease contracts carry ID numbers and phone numbers, and a tool that asks property managers to upload a hundred of those to a stranger's server is a tool they should not use. Open the network tab while it works: no document ever moves.

The one thing LeaseSplit does send to AWS is an anonymous integer: how many contracts were split in a batch. A tiny serverless counter — a Lambda function behind a Function URL, writing to a one-row DynamoDB table — keeps a public running total ("N contracts split with LeaseSplit so far") shown in the page footer. No file names, no contract numbers, no contents, no accounts. The counter is fail-silent: offline or blocked, the tool splits contracts exactly the same. Privacy by architecture, with just enough backend to prove the tool is used.

## The problem, and why it matters

LeaseSplit was born from one real afternoon. On December 8, 2026, I spent the day helping a property-management worker in Jiangsu, China, process signed lease contracts for an apartment complex. By evening we had split **128 contracts into 256 PDFs**, each pair filed under its contract number, with a manifest and a report of **37 serial numbers missing** from the range — gaps the manager needed to chase in their system.

Doing it by hand surfaced every annoyance this paperwork hides. The same contract had been uploaded two or three times. One "PDF" was an HTML error page saved with a .pdf extension. Two templates were in play: a standard 12-page form where attachments begin under a clear 附件一 heading, and a 5-page form where the payment schedule is simply the last page, with no attachment heading at all. And nobody could say, without checking, whether the serials ran complete.

None of this is glamorous, but it is exactly the repetitive, error-prone document handling that eats hours in property management, HR, and legal ops. The rule is simple — body first, attachments after — and miserable to apply 128 times without mistakes. LeaseSplit encodes it plus the afternoon's defensive checks: magic-byte validation so fake PDFs are caught instead of crashing the batch, SHA-256 dedupe, honest per-file statuses (ok / duplicate / not-a-pdf / no-contract-number / no-attachment), and a missing-serial report. That is workplace efficiency in its least fashionable, most honest form: giving a person their afternoon back.

## The "aha" moments

Three bugs taught us more than the features did.

First, JavaScript's `\b` word-boundary anchor does not work after Chinese characters. Our fallback detector for the 5-page template — "the page whose first line is 付款明细表 (payment schedule)" — silently failed because the regex relied on a boundary CJK text never produces. Anchoring on line starts fixed it; the lesson stuck: text-processing assumptions built for English break quietly in Chinese.

Second, the attachment heading is not always first on its page. Some templates print a page header above 附件一， so detection scans the first few lines — but must *not* trigger when 附件一 is merely mentioned mid-page in the body. Heading-near-the-top versus mention-in-prose was the difference between a correct split and a confident wrong one.

Third, the built-in sample contracts — three fictional leases generated in-browser so anyone can try the pipeline without real files — hit font trouble: CFF-flavored CJK fonts embed invalidly through fontkit, producing PDFs that parse as garbage. We switched to a glyf-based subset font embedded as base64, so samples generate correctly and the app works offline after load. Same flavor, smaller detail: missing-serial padding must preserve digit width, or "00003" becomes "3" and the report stops matching the manager's system.

A fourth, quieter lesson came with the counter backend: the correct amount of cloud for a privacy-first tool is almost none. We designed the endpoint so the public can read exactly one integer and add a clamped amount (1–500) to it — the DynamoDB table itself is writable only by the Lambda function's role. Deciding what the backend must *never* be able to see was the real design work.

## A tip for others building on Amplify

Install the Amplify skill from the AWS Agent Toolkit before writing deployment config, and let it drive. We built LeaseSplit with the `aws-amplify` skill installed in the project, and it shaped decisions we would otherwise have fumbled: verify credentials first, build locally before deploying, treat preview as the default environment, take URLs from CLI output instead of guessing. Its references are organized by task — getting started, deployment, git, troubleshooting, Gen 2 data schemas — so a failure means reading two or three pages, not spelunking the whole docs tree. With an AI coding agent, that is the difference between improvised AWS commands and the platform's own playbook.

One honest note: our account's Amplify Gen 3 app quota was 0, so the first public deployment went out through classic Amplify Hosting manual deploy while a quota increase is pending. The counter backend was designed as Amplify Gen 2 (the schema lives in the repo's `amplify/` directory), and its live equivalent — Lambda + DynamoDB — is deployed today so the counter does not wait on the Gen 3 quota. Check your quotas at project setup, not on launch day.

## Lessons learned

Next time, we would write detector test fixtures first: the mid-page-mention trap and heading-below-header case both appeared in real contracts before our tests, and fixtures built from the two real templates on day one would have caught them sooner. We would check account quotas alongside Node versions. And we would keep the "honest statuses" principle from the start — LeaseSplit's most useful behavior may be refusing to guess: a scanned contract with no text layer is reported as a problem, never silently mis-split. For document tools, a clear "I can't do this one" beats a wrong answer every time.

## Running cost

LeaseSplit runs on the AWS free tier at **$0**: static hosting on Amplify, plus a counter backend sized to stay inside the always-free allowances — the DynamoDB counter table is provisioned at 5 RCU / 5 WCU (free allowance: 25/25 plus 25 GB), and Lambda's free tier covers 1M requests a month, while the counter needs one read per page load and one increment per batch. Because document processing happens in the visitor's browser, cost does not grow with usage — a hundred contracts cost the same as one.

Try the built-in samples, then a folder of your own: https://main.d14vhjfhng46u7.amplifyapp.com — and if your office splits documents by a rule of its own, the MIT-licensed code is waiting: https://github.com/haigou990706-gif/leasesplit

---

## Submission metadata (not part of the article body)

- **Title (≤255 chars):** LeaseSplit: 128 Lease Contracts, One Afternoon, Zero Uploads
- **Description (460/512 chars):** LeaseSplit batch-splits lease-contract PDFs into body + attachments entirely in your browser — no uploads. It auto-detects contract numbers, finds attachment pages, dedupes by hash, flags problem files, and reports missing serials, then packs one tidy zip with a manifest. Built for property-management staff who archive hundreds of contracts. An anonymous serverless counter (Lambda + DynamoDB) tallies total splits; files never leave the device.
- **Category:** Workplace Efficiency — tag #workplace-efficiency
- **Cover:** cover-1200x675.png (1200×675)
- **Demo video checklist:** under 3 minutes; verbally mention the Amplify Your Ideas competition; video description must start with #AWSAmplifyCompetition; public on YouTube, Vimeo, Facebook Video, or Youku; no unlicensed third-party music/trademarks.
- **Status notes (2026-12-09):** Counter backend live (Lambda Function URL + DynamoDB, verified); footer counter verified on the deployed app. Rules-text deadline is Jan 30, 2027 23:59 PT; the hackathon page timeline says projects due Jan 15 — plan to Jan 15.
