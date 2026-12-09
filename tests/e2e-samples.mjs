// End-to-end check: build the real sample PDFs (src/samples.ts), extract
// text with pdftotext, run detection + split, verify against expectations.
// Run: node --experimental-strip-types tests/e2e-samples.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { buildSamplePdf, SAMPLES } from '../src/samples.ts';
import { sampleFontBytes } from '../src/sample-font.ts';
import { detect, missingSerials } from '../src/detect.ts';
import { splitPdf } from '../src/split.ts';

mkdirSync('/tmp/e2e', { recursive: true });
const fontBytes = sampleFontBytes();

const detectedNos = [];
for (const spec of SAMPLES) {
  const bytes = await buildSamplePdf(spec, fontBytes);
  const path = `/tmp/e2e/${spec.contractNo}.pdf`;
  writeFileSync(path, bytes);
  const pageTexts = [];
  for (let p = 1; p <= spec.totalPages; p++) {
    pageTexts.push(execSync(`pdftotext -f ${p} -l ${p} -layout ${path} -`, { encoding: 'utf8' }));
  }
  const d = detect(pageTexts);
  console.log(`${spec.contractNo}: detected=${JSON.stringify(d)}`);
  assert.equal(d.contractNo, spec.contractNo, 'contract number mismatch');
  assert.equal(d.attachmentStart, spec.attachmentStart, 'attachment start mismatch');
  const s = await splitPdf(bytes, d.attachmentStart);
  assert.equal(s.bodyPages, spec.attachmentStart - 1);
  assert.equal(s.attachmentPages, spec.totalPages - spec.attachmentStart + 1);
  console.log(`  split ${s.bodyPages} + ${s.attachmentPages} ✓`);
  detectedNos.push(d.contractNo);
}

const ms = missingSerials(detectedNos);
assert.deepEqual(ms.missing, ['00003']);
console.log('missing serials:', ms.missing, '✓');
console.log('E2E OK');
