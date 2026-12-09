// Synthetic sample contracts, generated in-browser so judges can demo
// the full pipeline without real files. All data is fictional and labeled.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { sampleFontBytes } from './sample-font.ts';

export interface SampleSpec {
  fileName: string;
  contractNo: string;
  room: string;
  tenant: string;
  totalPages: number;
  attachmentStart: number; // 1-based
  attachmentStyle: 'heading' | 'payment-schedule';
}

export const SAMPLES: SampleSpec[] = [
  {
    fileName: 'SAMPLE_3栋-101室_演示租户甲_20260101.pdf',
    contractNo: 'DEMO-2026-00001',
    room: '3栋-101室',
    tenant: '演示租户甲',
    totalPages: 12,
    attachmentStart: 7,
    attachmentStyle: 'heading',
  },
  {
    fileName: 'SAMPLE_3栋-102室_演示租户乙_20260102.pdf',
    contractNo: 'DEMO-2026-00002',
    room: '3栋-102室',
    tenant: '演示租户乙',
    totalPages: 12,
    attachmentStart: 7,
    attachmentStyle: 'heading',
  },
  {
    fileName: 'SAMPLE_3栋-213室_演示租户丙_20260104.pdf',
    contractNo: 'DEMO-2026-00004',
    room: '3栋-213室',
    tenant: '演示租户丙',
    totalPages: 5,
    attachmentStart: 5,
    attachmentStyle: 'payment-schedule',
  },
];

/** Draw mixed Chinese/ASCII text: CJK runs use the subset font, ASCII runs Helvetica. */
function drawMixed(page: PDFPage, text: string, x: number, y: number, size: number, cjk: PDFFont, latin: PDFFont) {
  let cx = x;
  let run = '';
  let runIsCjk: boolean | null = null;
  const flush = () => {
    if (!run) return;
    const font = runIsCjk ? cjk : latin;
    page.drawText(run, { x: cx, y, size, font, color: rgb(0.1, 0.1, 0.1) });
    cx += font.widthOfTextAtSize(run, size);
    run = '';
  };
  for (const ch of text) {
    const isCjk = ch.charCodeAt(0) > 0x2e7f;
    if (runIsCjk === null) runIsCjk = isCjk;
    if (isCjk !== runIsCjk) {
      flush();
      runIsCjk = isCjk;
    }
    run += ch;
  }
  flush();
}

export async function buildSamplePdf(spec: SampleSpec, cjkFontBytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const cjk = await doc.embedFont(cjkFontBytes, { subset: true });
  const latin = await doc.embedFont(StandardFonts.Helvetica);
  const W = 595;
  const H = 842;
  const draw = (page: PDFPage, text: string, x: number, y: number, size = 12) =>
    drawMixed(page, text, x, y, size, cjk, latin);

  for (let p = 1; p <= spec.totalPages; p++) {
    const page = doc.addPage([W, H]);
    draw(page, `SAMPLE 样本演示 · 虚构数据 · 第 ${p} 页 / 共 ${spec.totalPages} 页`, 60, H - 40, 9);
    if (p === 1) {
      draw(page, `合同编号：${spec.contractNo}`, 60, H - 90, 12);
      draw(page, '公寓租赁合同', 220, H - 140, 20);
      draw(page, '甲方（出租方）：示例物业管理有限公司招商部', 60, H - 190);
      draw(page, `乙方（承租方）：${spec.tenant}`, 60, H - 220);
      draw(page, `甲方将位于示例市示例区阳光花园${spec.room}的房屋租赁于乙方，`, 60, H - 270);
      draw(page, '根据中华人民共和国民法典及相关法律规定，双方约定如下。', 60, H - 295);
      draw(page, '第一条 租赁期限：自2026年1月1日至2026年12月31日。', 60, H - 340);
      draw(page, '第二条 租金：每月人民币2000元，押金2000元。', 60, H - 365);
    } else if (p < spec.attachmentStart) {
      draw(page, '第三条 房屋维护：租赁期间甲方对房屋进行维修时乙方须予以配合。', 60, H - 120);
      draw(page, '第四条 安全管理：乙方不得私拉电线、违规使用大功率电器。', 60, H - 150);
      draw(page, '第五条 退租办理：到期前15日配合看房，验房后结算押金。', 60, H - 180);
      draw(page, '第六条 争议解决：协商不成可向当地人民法院起诉。', 60, H - 210);
      if (p === spec.attachmentStart - 1) {
        draw(page, '甲方（盖章）：示例物业管理有限公司招商部', 60, H - 300);
        draw(page, `乙方（签字）：${spec.tenant}`, 60, H - 330);
      }
    } else if (p === spec.attachmentStart) {
      draw(page, spec.attachmentStyle === 'heading' ? '附件一：付款明细表' : '付款明细表', 60, H - 90, 16);
      draw(page, '账单名称：房屋租金  账单周期：2026年1月  付款金额：2000元', 60, H - 140);
      draw(page, '账单名称：物业费  账单周期：2026年1月  付款金额：150元', 60, H - 170);
      draw(page, '应付款日：每月5日', 60, H - 200);
    } else if (p === spec.attachmentStart + 1) {
      draw(page, '附件二：房屋物品交接单', 60, H - 90, 16);
      draw(page, '钥匙2把、门禁卡1张、空调遥控器1个，入住时清点交接。', 60, H - 140);
    } else {
      draw(page, '附件三：治安安全责任书', 60, H - 90, 16);
      draw(page, '乙方须遵守消防安全规定，配合巡查与隐患整改。', 60, H - 140);
    }
  }
  return doc.save();
}

export async function generateSampleFiles(): Promise<File[]> {
  const fontBytes = sampleFontBytes();
  const files: File[] = [];
  for (const spec of SAMPLES) {
    const bytes = await buildSamplePdf(spec, fontBytes);
    files.push(new File([bytes as BlobPart], spec.fileName, { type: 'application/pdf' }));
  }
  return files;
}
