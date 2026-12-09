// Splitting with pdf-lib.
import { PDFDocument } from 'pdf-lib';

export interface SplitResult {
  body: Uint8Array;
  attachments: Uint8Array;
  bodyPages: number;
  attachmentPages: number;
}

/** Split a PDF at the attachment start page (1-based). */
export async function splitPdf(data: Uint8Array, attachmentStart: number): Promise<SplitResult> {
  const src = await PDFDocument.load(data.slice(), { ignoreEncryption: true });
  const total = src.getPageCount();
  if (attachmentStart < 2 || attachmentStart > total) {
    throw new Error(`Invalid attachment start page ${attachmentStart} for ${total}-page PDF`);
  }

  const bodyDoc = await PDFDocument.create();
  const bodyIdx = Array.from({ length: attachmentStart - 1 }, (_, i) => i);
  (await bodyDoc.copyPages(src, bodyIdx)).forEach((p) => bodyDoc.addPage(p));

  const attDoc = await PDFDocument.create();
  const attIdx = Array.from({ length: total - attachmentStart + 1 }, (_, i) => attachmentStart - 1 + i);
  (await attDoc.copyPages(src, attIdx)).forEach((p) => attDoc.addPage(p));

  return {
    body: await bodyDoc.save(),
    attachments: await attDoc.save(),
    bodyPages: bodyIdx.length,
    attachmentPages: attIdx.length,
  };
}
