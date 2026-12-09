# LeaseSplit — 合同拆分助手

**Batch-split lease-contract PDFs into body + attachments, 100% in your browser.**
No uploads, no accounts — your contracts never leave your device. The only value sent to AWS is an anonymous integer count of splits (see Backend below).

**Live demo:** https://main.d14vhjfhng46u7.amplifyapp.com
**Try it instantly:** open the app and click **“▶ Try with sample contracts”** — it generates three fictional sample contracts in your browser and runs the full pipeline.

---

## The problem

Property-management staff who archive rental contracts must split every signed contract PDF into the **body （正文）** and its **attachments （附件）** — payment schedules, handover checklists, safety agreements — then file each pair under its contract number. Done by hand, a batch of 100+ contracts means hours of page-counting, renaming, and double-checking, with duplicates and mis-filed attachments creeping in. Uploading tenants' contracts to a random online PDF tool is not an option: they contain names, ID-linked details, and payment data.

## What LeaseSplit does

Drop in a batch of contract PDFs (or a zip of them) and LeaseSplit, entirely client-side:

1. **Validates** each file is really a PDF (catches web pages mis-saved as `.pdf`).
2. **Reads** page text with pdf.js and **detects the contract number** (`合同编号：…`, `Contract No: …`, or a generic serial pattern).
3. **Finds the attachment start page** — the first page headed `附件一/二/三…` (or `Attachment/Appendix`), with a fallback for templates whose attachment is an unlabeled payment-schedule page (`付款明细表`).
4. **Splits** with pdf-lib into `正文_<contract-no>.pdf` and `附件_<contract-no>.pdf`.
5. **Deduplicates** identical files by SHA-256 content hash.
6. **Reports problems honestly** per file: not-a-PDF, missing contract number, no attachment found.
7. **Packages** one zip: a folder per contract number, a `总清单.csv` manifest (contract no, body/attachment page counts, status), and a `总览.txt` overview including **missing serial numbers** in the batch's numbering range — so staff can cross-check gaps against their contract system.
8. Works **offline** after first load; a progress bar handles large batches.

The interface is Chinese-first with an English toggle.

## Why client-side?

Contracts are sensitive. Because every step — parsing, splitting, hashing, zipping — runs in the browser tab, LeaseSplit can be used on real tenant contracts without any data leaving the machine. That constraint shaped the whole design: pdf.js for text extraction, pdf-lib for page surgery, JSZip for packaging, WebCrypto for hashing.

## Run it locally

```bash
npm install
npm run dev      # develop
npm test         # headless tests (detection logic + split verification)
npm run build    # production build into dist/
npm run preview  # preview the production build
```

Requires Node 20+.

## Backend (anonymous counter)

LeaseSplit's document pipeline is 100% client-side. Its only backend is an anonymous, aggregate counter of total contracts split:

- **Lambda** function behind a Function URL (GET returns the total; POST adds a clamped 1–500 increment)
- **DynamoDB** table `leasesplit-counter` (one row; provisioned 5 RCU / 5 WCU to stay in the Always Free tier; writable only by the Lambda role)

The frontend (`src/counter.ts`) reads the total for the page footer and increments it after a successful real batch (samples never count). It sends an integer and nothing else — no file names, contract numbers, or contents. If the endpoint is unreachable or any call fails, the counter silently disables itself and the tool works exactly as before, including offline.

The `amplify/` directory holds the Amplify Gen 2 definition of the same counter (AppSync + DynamoDB + Lambda resolver), designed with the Amplify skill; the live endpoint above is its serverless equivalent while the account's Gen 3 quota increase is pending.

## Deploy (AWS Amplify)

This project is built for the **Amplify Your Ideas** hackathon (Workplace Efficiency category) and deploys to the AWS Amplify free tier. The frontend deploys through Amplify Hosting (classic manual deploy of the built `dist/` while the account's Gen 3 quota increase is pending; `amplify.yml` carries the pipeline-deploy path for Gen 3):

```bash
aws agent-toolkit add-skill --skill-name aws-amplify   # install the Amplify skill
npm ci && npm run build                                # local verification
npx ampx sandbox                                       # local backend dev (writes amplify_outputs.json)
```

Build settings: `npm run build`, output directory `dist`. Current live deployment: classic Amplify Hosting (app `d14vhjfhng46u7`, branch `main`).

## Project structure

```
amplify/
  backend.ts   Gen 2 backend entry (data + counter function; DynamoDB free-tier override)
  data/        AppSync schema: SplitCounter model + incrementSplitCounter mutation
  functions/   Lambda resolver for the counter mutation
src/
  counter.ts   fail-silent anonymous split counter client (integer only)
  detect.ts    contract-number + attachment-page detection (pure, unit-tested)
  pdf.ts       pdf.js text extraction
  split.ts     pdf-lib splitting
  pipeline.ts  batch orchestration (zip expansion, dedupe, statuses)
  package.ts   zip + manifest CSV + overview TXT generation
  samples.ts   in-browser fictional sample contracts for instant demo
  i18n.ts      Chinese/English UI strings
  main.ts      UI wiring
tests/
  run-tests.mjs  headless tests
public/
  sample-font.woff2  subset CJK font used only to render sample contracts
```

## Testing

`npm test` runs headless checks: contract-number patterns (Chinese, English, generic serial), attachment-heading and payment-schedule detection, the mid-page-mention trap (a body page that merely *mentions* 附件一 must not trigger a split), serial-gap computation, PDF magic-byte validation, and end-to-end splits (12 pp → 6+6, 5 pp → 4+1) verified by reloading the outputs.

## Limitations

- Detection relies on extractable text; scanned-image contracts without a text layer are reported as problems rather than guessed at.
- Attachment detection expects an attachment heading or a payment-schedule first page; exotic templates may need a new pattern (they're one regex away in `detect.ts`).

## License

MIT — see [LICENSE](LICENSE).

---

## 中文说明

LeaseSplit 是一个在浏览器本地运行的租赁合同拆分工具：批量拖入合同 PDF（或装有 PDF 的 zip），自动识别合同编号与附件起始页，拆分为「正文」和「附件」，按内容哈希去重，逐份报告问题文件（假 PDF、无编号、找不到附件），并打包为一个压缩包——每份合同一个编号文件夹，附总清单 CSV 与含缺号核对的总览。所有处理都在你的浏览器里完成，合同文件不上传任何服务器，断网也能用。唯一发往 AWS 的是一个匿名整数计数（累计拆分份数），由 Amplify Gen 2 后端（AppSync + DynamoDB + Lambda）维护，不含文件名、合同编号或任何内容。点「用样本合同试一试」即可用虚构样本体验全流程。

本地运行：`npm install && npm run dev`；测试：`npm test`；构建：`npm run build`。
