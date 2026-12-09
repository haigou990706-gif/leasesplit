// Processing pipeline: input files (PDFs and zips) -> split results.
import JSZip from 'jszip';
import { detect, isPdfBytes } from './detect';
import { extractPageTexts } from './pdf';
import { splitPdf } from './split';
import type { ProcessedFile } from './package';

export interface IncomingFile {
  name: string;
  data: Uint8Array;
}

async function sha256Hex(data: Uint8Array): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', data as BufferSource);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Expand zip inputs into their PDF entries; plain PDFs pass through. */
export async function expandInputs(files: File[]): Promise<IncomingFile[]> {
  const out: IncomingFile[] = [];
  for (const f of files) {
    const data = new Uint8Array(await f.arrayBuffer());
    if (/\.zip$/i.test(f.name)) {
      const zip = await JSZip.loadAsync(data);
      for (const entry of Object.values(zip.files)) {
        if (entry.dir) continue;
        if (!/\.pdf$/i.test(entry.name)) continue;
        out.push({ name: entry.name.split('/').pop()!, data: await entry.async('uint8array') });
      }
    } else {
      out.push({ name: f.name, data });
    }
  }
  return out;
}

export async function processFiles(
  inputs: IncomingFile[],
  onProgress: (done: number, total: number, current: string) => void,
): Promise<ProcessedFile[]> {
  const results: ProcessedFile[] = [];
  const seenHashes = new Set<string>();

  for (let i = 0; i < inputs.length; i++) {
    const { name, data } = inputs[i];
    onProgress(i, inputs.length, name);
    const base: ProcessedFile = {
      sourceName: name,
      status: 'error',
      contractNo: null,
      totalPages: 0,
      bodyPages: 0,
      attachmentPages: 0,
    };

    if (!isPdfBytes(data)) {
      results.push({ ...base, status: 'not-a-pdf', note: '文件头不是 PDF，可能是网页误存为 .pdf' });
      continue;
    }

    const hash = await sha256Hex(data);
    if (seenHashes.has(hash)) {
      results.push({ ...base, status: 'duplicate', note: '与已处理文件内容完全相同，已去重' });
      continue;
    }
    seenHashes.add(hash);

    try {
      const { pageCount, pageTexts } = await extractPageTexts(data);
      base.totalPages = pageCount;
      const det = detect(pageTexts);
      base.contractNo = det.contractNo;

      if (!det.contractNo) {
        results.push({ ...base, status: 'no-contract-no', note: '第一页未识别到合同编号' });
        continue;
      }
      if (!det.attachmentStart) {
        results.push({ ...base, status: 'no-attachment', note: '未找到附件起始页（附件一…或付款明细表）' });
        continue;
      }
      const split = await splitPdf(data, det.attachmentStart);
      results.push({
        ...base,
        status: 'ok',
        bodyPages: split.bodyPages,
        attachmentPages: split.attachmentPages,
        body: split.body,
        attachments: split.attachments,
        note: det.attachmentVia === 'payment-schedule' ? '附件以付款明细表页识别（无附件标题）' : undefined,
      });
    } catch (err) {
      results.push({
        ...base,
        status: 'error',
        note: err instanceof Error ? err.message : String(err),
      });
    }
  }
  onProgress(inputs.length, inputs.length, '');
  return results;
}
