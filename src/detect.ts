// Pure detection logic: contract number + attachment start page.
// Kept dependency-free so it can be unit-tested headlessly in Node.

export interface DetectionResult {
  contractNo: string | null;
  /** 1-based page index where attachments begin, or null. */
  attachmentStart: number | null;
  /** How the attachment start was found. */
  attachmentVia: 'attachment-heading' | 'payment-schedule' | null;
}

const CONTRACT_NO_PATTERNS: RegExp[] = [
  /合同编号[:：]\s*([A-Za-z0-9][A-Za-z0-9\-]*)/,
  /合同号[:：]\s*([A-Za-z0-9][A-Za-z0-9\-]*)/,
  /Contract\s*(?:No\.?|Number|#)[:：]?\s*([A-Za-z0-9][A-Za-z0-9\-]*)/i,
  // Generic serial fallback, e.g. CJYJ-0000-20260101-00001
  /\b([A-Z]{2,6}-\d{2,6}-\d{6,8}-\d{3,6})\b/,
];

export function findContractNo(page1Text: string): string | null {
  for (const re of CONTRACT_NO_PATTERNS) {
    const m = page1Text.match(re);
    if (m && m[1]) return m[1].trim();
  }
  return null;
}

const ATTACHMENT_HEADING = /^\s*附件[一二三四五六七八九十百]/;
const ATTACHMENT_HEADING_EN = /^\s*(Attachment|Appendix|Exhibit)\s+([A-Z0-9一二三四五六七八九十]+)\b/i;
const PAYMENT_SCHEDULE = /^\s*(付款明细表|Payment\s+Schedule)(?=\s|$|[:：])/i;

/** First non-empty line of a page's text. */
export function firstLine(text: string): string {
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (t) return t;
  }
  return '';
}

/** First few non-empty lines of a page's text (headers/footers may precede the heading). */
export function headLines(text: string, max = 4): string[] {
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (t) out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

export function findAttachmentStart(pageTexts: string[]): {
  start: number | null;
  via: DetectionResult['attachmentVia'];
} {
  // Attachment sections never start on page 1. The heading must begin one of
  // the first few lines (a page header may sit above it), which keeps body
  // pages that merely mention attachments from triggering a split.
  for (let i = 1; i < pageTexts.length; i++) {
    for (const head of headLines(pageTexts[i])) {
      if (ATTACHMENT_HEADING.test(head) || ATTACHMENT_HEADING_EN.test(head)) {
        return { start: i + 1, via: 'attachment-heading' };
      }
    }
  }
  for (let i = 1; i < pageTexts.length; i++) {
    for (const head of headLines(pageTexts[i])) {
      if (PAYMENT_SCHEDULE.test(head)) {
        return { start: i + 1, via: 'payment-schedule' };
      }
    }
  }
  return { start: null, via: null };
}

export function detect(pageTexts: string[]): DetectionResult {
  const contractNo = pageTexts.length ? findContractNo(pageTexts[0]) : null;
  const { start, via } = findAttachmentStart(pageTexts);
  return { contractNo, attachmentStart: start, attachmentVia: via };
}

/** Extract the trailing numeric serial from a contract number, if any. */
export function serialOf(contractNo: string): number | null {
  const m = contractNo.match(/(\d+)\s*$/);
  return m ? parseInt(m[1], 10) : null;
}

/** Serial numbers missing inside the [min, max] range of the given contracts. */
export function missingSerials(contractNos: string[]): { missing: string[]; lo: number; hi: number } | null {
  const entries = contractNos
    .map((no) => {
      const m = no.match(/(\d+)\s*$/);
      return m ? { value: parseInt(m[1], 10), width: m[1].length } : null;
    })
    .filter((e): e is { value: number; width: number } => e !== null)
    .sort((a, b) => a.value - b.value);
  if (entries.length < 2) return null;
  const lo = entries[0].value;
  const hi = entries[entries.length - 1].value;
  const width = Math.max(...entries.map((e) => e.width));
  const present = new Set(entries.map((e) => e.value));
  const missing: string[] = [];
  for (let i = lo; i <= hi; i++) {
    if (!present.has(i)) missing.push(String(i).padStart(width, '0'));
  }
  return { missing, lo, hi };
}

export function isPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length > 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}
