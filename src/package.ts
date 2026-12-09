// Packaging: build the output zip (per-contract folders + manifest + overview).
import JSZip from 'jszip';
import { missingSerials } from './detect';

export type FileStatus =
  | 'ok'
  | 'duplicate'
  | 'not-a-pdf'
  | 'no-contract-no'
  | 'no-attachment'
  | 'error';

export interface ProcessedFile {
  sourceName: string;
  status: FileStatus;
  contractNo: string | null;
  totalPages: number;
  bodyPages: number;
  attachmentPages: number;
  body?: Uint8Array;
  attachments?: Uint8Array;
  note?: string;
}

export interface PackageSummary {
  processed: number;
  ok: number;
  duplicates: number;
  problems: number;
  missing: string[];
  serialRange: { lo: number; hi: number } | null;
}

export function summarize(results: ProcessedFile[]): PackageSummary {
  const okNos = results.filter((r) => r.status === 'ok' && r.contractNo).map((r) => r.contractNo!);
  const ms = missingSerials(okNos);
  return {
    processed: results.length,
    ok: results.filter((r) => r.status === 'ok').length,
    duplicates: results.filter((r) => r.status === 'duplicate').length,
    problems: results.filter((r) => !['ok', 'duplicate'].includes(r.status)).length,
    missing: ms ? ms.missing : [],
    serialRange: ms ? { lo: ms.lo, hi: ms.hi } : null,
  };
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildManifestCsv(results: ProcessedFile[]): string {
  const rows = [['合同编号', '正文页数', '附件页数', '总页数', '状态', '源文件']];
  for (const r of results) {
    rows.push([
      r.contractNo ?? '',
      String(r.bodyPages || ''),
      String(r.attachmentPages || ''),
      String(r.totalPages || ''),
      r.status,
      r.sourceName,
    ]);
  }
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

export function buildOverviewTxt(results: ProcessedFile[], dateStr: string): string {
  const s = summarize(results);
  const lines: string[] = [];
  lines.push(`LeaseSplit 合同拆分总览（${dateStr}）`);
  lines.push('');
  lines.push(`共处理 ${s.processed} 个文件：拆分成功 ${s.ok} 份，重复文件 ${s.duplicates} 个，问题文件 ${s.problems} 个。`);
  if (s.serialRange) {
    lines.push('');
    lines.push(
      `编号尾号范围 ${String(s.serialRange.lo).padStart(5, '0')} 至 ${String(s.serialRange.hi).padStart(5, '0')}，` +
        `未出现 ${s.missing.length} 个：${s.missing.length ? s.missing.join('、') : '无'}`,
    );
    lines.push('缺号可能属于其他楼栋、未导出的页或作废编号，仅供核对，不代表漏拆。');
  }
  const problems = results.filter((r) => !['ok', 'duplicate'].includes(r.status));
  if (problems.length) {
    lines.push('');
    lines.push('问题文件：');
    for (const p of problems) lines.push(`- ${p.sourceName}：${p.status}${p.note ? `（${p.note}）` : ''}`);
  }
  lines.push('');
  lines.push('本文件由 LeaseSplit 在浏览器本地生成，原始合同未上传任何服务器。');
  return lines.join('\n') + '\n';
}

export async function buildZip(results: ProcessedFile[], dateStr: string): Promise<Blob> {
  const zip = new JSZip();
  for (const r of results) {
    if (r.status !== 'ok' || !r.contractNo || !r.body || !r.attachments) continue;
    const folder = zip.folder(r.contractNo)!;
    folder.file(`正文_${r.contractNo}.pdf`, r.body);
    folder.file(`附件_${r.contractNo}.pdf`, r.attachments);
  }
  zip.file('总清单.csv', buildManifestCsv(results));
  zip.file('总览.txt', buildOverviewTxt(results, dateStr));
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
