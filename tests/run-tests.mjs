// Headless tests for detection logic + end-to-end split on synthetic PDFs.
// Run: npm test
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';

// --- Detection logic (imported from TS source via type stripping) ---
const { detect, findContractNo, findAttachmentStart, missingSerials, isPdfBytes, serialOf } =
  await import('../src/detect.ts');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('detect.ts');

check('finds Chinese contract number', () => {
  assert.equal(findContractNo('合同编号：CJYJ-0000-20260101-00001\n公寓租赁合同'), 'CJYJ-0000-20260101-00001');
});

check('finds contract number with half-width colon', () => {
  assert.equal(findContractNo('合同编号:DEMO-2026-00001'), 'DEMO-2026-00001');
});

check('finds English Contract No.', () => {
  assert.equal(findContractNo('Contract No: ABC-123-4567\nLease'), 'ABC-123-4567');
});

check('generic serial fallback', () => {
  assert.equal(findContractNo('Ref CJYJ-0000-20260101-00001 end'), 'CJYJ-0000-20260101-00001');
});

check('no contract number returns null', () => {
  assert.equal(findContractNo('房屋租赁合同\n甲方（出租方）：某公司'), null);
});

check('attachment heading on page 7', () => {
  const pages = ['合同编号：X-1\n正文', '条款', '条款', '条款', '条款', '签字', '附件一：付款明细表\n账单', '附件二：交接单'];
  const r = findAttachmentStart(pages);
  assert.equal(r.start, 7);
  assert.equal(r.via, 'attachment-heading');
});

check('payment-schedule fallback (5-page template)', () => {
  const pages = ['合同编号：X-2', '条款', '条款', '签字盖章', '付款明细表\n账单名称 账单周期'];
  const r = findAttachmentStart(pages);
  assert.equal(r.start, 5);
  assert.equal(r.via, 'payment-schedule');
});

check('attachment mention mid-page does not trigger', () => {
  const pages = ['合同编号：X-3', '本合同附件一为付款明细表，详见后文。', '条款', '签字', '附件一：付款明细表'];
  assert.equal(findAttachmentStart(pages).start, 5);
});

check('attachment heading below a page header line', () => {
  const pages = ['合同编号：X-5', '条款', 'SAMPLE 页眉\n附件一：付款明细表\n账单'];
  assert.equal(findAttachmentStart(pages).start, 3);
});

check('no attachment returns null', () => {
  const pages = ['合同编号：X-4', '条款', '条款'];
  assert.equal(findAttachmentStart(pages).start, null);
});

check('detect combines both', () => {
  const pages = ['合同编号：DEMO-2026-00007\n公寓租赁合同', '条款', '附件一：付款明细表'];
  const d = detect(pages);
  assert.equal(d.contractNo, 'DEMO-2026-00007');
  assert.equal(d.attachmentStart, 3);
});

check('serialOf + missingSerials', () => {
  assert.equal(serialOf('CJYJ-0000-20260101-00001'), 1);
  const ms = missingSerials(['DEMO-2026-00001', 'DEMO-2026-00002', 'DEMO-2026-00004']);
  assert.deepEqual(ms.missing, ['00003']);
  assert.equal(ms.lo, 1);
  assert.equal(ms.hi, 4);
});

check('isPdfBytes magic check', () => {
  assert.equal(isPdfBytes(new TextEncoder().encode('%PDF-1.7 blah')), true);
  assert.equal(isPdfBytes(new TextEncoder().encode('<!DOCTYPE html>')), false);
});

// --- End-to-end: generate a synthetic PDF, split it, verify page counts ---
console.log('split.ts (via pdf-lib directly)');

const { splitPdf } = await import('../src/split.ts');

async function makePdf(pages) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([595, 842]);
    page.drawText(`Page ${i}`, { x: 60, y: 780, size: 14, font });
  }
  return doc.save();
}

const src = await makePdf(12);
const split = await splitPdf(src, 7);
check('12-page split at 7 gives 6 + 6', () => {
  assert.equal(split.bodyPages, 6);
  assert.equal(split.attachmentPages, 6);
});
const bodyDoc = await PDFDocument.load(split.body);
const attDoc = await PDFDocument.load(split.attachments);
check('output PDFs have correct page counts', () => {
  assert.equal(bodyDoc.getPageCount(), 6);
  assert.equal(attDoc.getPageCount(), 6);
});

const src5 = await makePdf(5);
const split5 = await splitPdf(src5, 5);
check('5-page split at 5 gives 4 + 1', () => {
  assert.equal(split5.bodyPages, 4);
  assert.equal(split5.attachmentPages, 1);
});

console.log(`\nAll ${passed} checks passed.`);

// --- Counter clamp (privacy-safe aggregate only) ---
console.log('counter.ts');
const { clampIncrement } = await import('../src/counter.ts');
check('clampIncrement passes normal counts', () => {
  assert.equal(clampIncrement(3), 3);
  assert.equal(clampIncrement(128), 128);
});
check('clampIncrement caps abuse and rejects junk', () => {
  assert.equal(clampIncrement(100000), 500);
  assert.equal(clampIncrement(0), 0);
  assert.equal(clampIncrement(-5), 0);
  assert.equal(clampIncrement(Number.NaN), 0);
});
console.log(`\nAll ${passed} checks passed (incl. counter).`);
