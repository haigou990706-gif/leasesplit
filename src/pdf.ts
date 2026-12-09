// pdf.js text extraction (browser).
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface ExtractedPdf {
  pageCount: number;
  pageTexts: string[];
}

/** Extract per-page text. Lines are reconstructed from text-item positions. */
export async function extractPageTexts(data: Uint8Array): Promise<ExtractedPdf> {
  const doc = await pdfjs.getDocument({ data: data.slice() }).promise;
  const pageTexts: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    let text = '';
    let lastY: number | null = null;
    for (const item of tc.items) {
      if (!('str' in item)) continue;
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 2) text += '\n';
      text += item.str;
      if (item.hasEOL) text += '\n';
      lastY = y;
    }
    pageTexts.push(text);
  }
  await doc.destroy();
  return { pageCount: doc.numPages, pageTexts };
}
