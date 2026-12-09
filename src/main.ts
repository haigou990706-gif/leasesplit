import './style.css';
import { STRINGS, type Lang, type StringKey } from './i18n';
import { expandInputs, processFiles } from './pipeline';
import { buildZip, summarize, type ProcessedFile } from './package';
import { generateSampleFiles } from './samples';
import { fetchSplitCount, incrementSplitCount } from './counter';

let lang: Lang = 'zh';
let lastResults: ProcessedFile[] = [];
let lastZipUrl: string | null = null;
let splitTotal: number | null = null;

const t = (k: StringKey) => STRINGS[lang][k];

const app = document.getElementById('app')!;

function statusLabel(r: ProcessedFile): string {
  switch (r.status) {
    case 'ok': return t('statusOk');
    case 'duplicate': return t('statusDuplicate');
    case 'not-a-pdf': return t('statusNotPdf');
    case 'no-contract-no': return t('statusNoContract');
    case 'no-attachment': return t('statusNoAttachment');
    default: return t('statusError');
  }
}

function render() {
  app.innerHTML = `
  <div class="wrap">
    <header>
      <button class="lang-toggle" id="langToggle">${t('langToggle')}</button>
      <h1>${lang === 'zh' ? 'LeaseSplit <span class="en">合同拆分助手</span>' : 'LeaseSplit <span class="en">Contract Splitter</span>'}</h1>
      <p class="subtitle">${t('subtitle')}</p>
      <span class="privacy-badge">${t('privacy')}</span>
    </header>

    <div class="steps">
      <div class="step">${t('step1')}</div>
      <div class="step">${t('step2')}</div>
      <div class="step">${t('step3')}</div>
    </div>

    <div class="dropzone" id="dropzone" role="button" tabindex="0" aria-label="Upload PDFs">
      <div class="big">📄✂️</div>
      <p>${t('dropHere')}</p>
      <input type="file" id="fileInput" accept=".pdf,.zip" multiple hidden />
    </div>

    <div class="actions">
      <button class="secondary" id="sampleBtn">${t('sample')}</button>
    </div>

    <div class="progress-wrap" id="progressWrap">
      <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
      <div class="progress-text" id="progressText"></div>
    </div>

    <div class="results" id="results">
      <div class="stats">
        <div class="stat ok"><div class="num" id="statOk">0</div><div class="label">${t('statOk')}</div></div>
        <div class="stat"><div class="num" id="statDup">0</div><div class="label">${t('statDup')}</div></div>
        <div class="stat warn"><div class="num" id="statProblem">0</div><div class="label">${t('statProblem')}</div></div>
        <div class="stat warn"><div class="num" id="statMissing">0</div><div class="label">${t('statMissing')}</div></div>
      </div>
      <table>
        <thead><tr>
          <th>${t('colFile')}</th><th>${t('colContract')}</th>
          <th>${t('colBody')}</th><th>${t('colAtt')}</th>
          <th>${t('colStatus')}</th><th>${t('colNote')}</th>
        </tr></thead>
        <tbody id="resultRows"></tbody>
      </table>
      <div class="missing-box" id="missingBox"></div>
      <div class="download-row">
        <button class="primary" id="downloadBtn">${t('download')}</button>
      </div>
    </div>

    <footer>${t('footer')}</footer>
    <div class="counter" id="counterLine" hidden></div>
  </div>`;

  wire();
  showCounter();
  if (lastResults.length) showResults(lastResults, false);
}

function showCounter() {
  const el = document.getElementById('counterLine');
  if (!el) return;
  if (splitTotal == null) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.textContent = `${t('counter').replace('{n}', splitTotal.toLocaleString())} · ${t('counterNote')}`;
}

function wire() {
  const dz = document.getElementById('dropzone')!;
  const input = document.getElementById('fileInput') as HTMLInputElement;

  dz.addEventListener('click', () => input.click());
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') input.click(); });
  input.addEventListener('change', () => {
    if (input.files?.length) void run(Array.from(input.files));
    input.value = '';
  });
  for (const ev of ['dragenter', 'dragover']) {
    dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragging'); });
  }
  for (const ev of ['dragleave', 'drop']) {
    dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('dragging'); });
  }
  dz.addEventListener('drop', (e) => {
    const files = Array.from((e as DragEvent).dataTransfer?.files ?? []);
    if (files.length) void run(files);
  });

  document.getElementById('sampleBtn')!.addEventListener('click', async () => {
    setBusy(true);
    try {
      const samples = await generateSampleFiles();
      await run(samples, true);
    } finally {
      setBusy(false);
    }
  });

  document.getElementById('langToggle')!.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    render();
  });

  document.getElementById('downloadBtn')!.addEventListener('click', () => {
    if (!lastZipUrl) return;
    const a = document.createElement('a');
    a.href = lastZipUrl;
    a.download = `leasesplit-${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
  });
}

function setBusy(busy: boolean) {
  const btn = document.getElementById('sampleBtn') as HTMLButtonElement | null;
  if (btn) btn.disabled = busy;
}

function setProgress(done: number, total: number, current: string) {
  const wrap = document.getElementById('progressWrap')!;
  wrap.classList.add('visible');
  const pct = total ? Math.round((done / total) * 100) : 100;
  (document.getElementById('progressFill') as HTMLElement).style.width = `${pct}%`;
  document.getElementById('progressText')!.textContent =
    done >= total ? t('done') : `${t('processing')} ${done}/${total} · ${current}`;
}

async function run(files: File[], fromSample = false) {
  setBusy(true);
  try {
    const inputs = await expandInputs(files);
    if (!inputs.length) return;
    lastResults = await processFiles(inputs, setProgress);
    const dateStr = new Date().toISOString().slice(0, 10);
    const blob = await buildZip(lastResults, dateStr);
    if (lastZipUrl) URL.revokeObjectURL(lastZipUrl);
    lastZipUrl = URL.createObjectURL(blob);
    showResults(lastResults, true);
    // Anonymous counter: real batches only (samples never count). Sends an
    // integer count and nothing else; fail-silent when offline/unavailable.
    if (!fromSample) {
      const okCount = lastResults.filter((r) => r.status === 'ok').length;
      if (okCount > 0) {
        const total = await incrementSplitCount(okCount);
        if (total != null) {
          splitTotal = total;
          showCounter();
        }
      }
    }
  } finally {
    setBusy(false);
  }
}

function showResults(results: ProcessedFile[], scroll: boolean) {
  const s = summarize(results);
  document.getElementById('results')!.classList.add('visible');
  document.getElementById('statOk')!.textContent = String(s.ok);
  document.getElementById('statDup')!.textContent = String(s.duplicates);
  document.getElementById('statProblem')!.textContent = String(s.problems);
  document.getElementById('statMissing')!.textContent = String(s.missing.length);

  const tbody = document.getElementById('resultRows')!;
  tbody.innerHTML = results
    .map(
      (r) => `<tr>
        <td class="file">${escapeHtml(r.sourceName)}</td>
        <td>${escapeHtml(r.contractNo ?? '—')}</td>
        <td>${r.bodyPages || '—'}</td>
        <td>${r.attachmentPages || '—'}</td>
        <td>${statusLabel(r)}</td>
        <td class="note">${escapeHtml(r.note ?? '')}</td>
      </tr>`,
    )
    .join('');

  const box = document.getElementById('missingBox')!;
  if (s.serialRange) {
    box.innerHTML = `<h3>${t('missingTitle')}（${String(s.serialRange.lo).padStart(5, '0')} – ${String(s.serialRange.hi).padStart(5, '0')}）</h3>` +
      (s.missing.length
        ? `<div class="serials">${s.missing.join('、')}</div><div class="hint">${t('missingHint')}</div>`
        : `<div>${t('missingNone')}</div>`);
  } else {
    box.innerHTML = `<h3>${t('missingTitle')}</h3><div class="hint">${t('missingHint')}</div>`;
  }

  if (scroll) document.getElementById('results')!.scrollIntoView({ behavior: 'smooth' });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

render();
void fetchSplitCount().then((n) => {
  if (n != null) {
    splitTotal = n;
    showCounter();
  }
});
