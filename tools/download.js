/* ────────────────────────────────────────────
   隨機圖片下載工具
   Ported from download.py — uses picsum.photos
──────────────────────────────────────────── */

export function getHTML() {
  return `
<div>
  <div class="tool-header">
    <div class="tool-header-icon" style="background:var(--purple-subtle);color:var(--purple)">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <circle cx="8.5" cy="8.5" r="1.5"/>
        <polyline points="21 15 16 10 5 21"/>
      </svg>
    </div>
    <div>
      <h1 class="tool-header-title">隨機圖片下載</h1>
      <p class="tool-header-desc">從 Lorem Picsum 下載指定尺寸的隨機圖片，支援 ZIP 打包</p>
    </div>
  </div>

  <div class="panel">
    <p class="panel-title">參數設定</p>
    <div class="form-row">
      <div class="field">
        <label class="field-label" for="dl-width">寬度（px）</label>
        <input id="dl-width" class="input" type="number" min="1" max="4000" value="500" />
      </div>
      <div class="field">
        <label class="field-label" for="dl-height">高度（px）</label>
        <input id="dl-height" class="input" type="number" min="1" max="4000" value="500" />
      </div>
      <div class="field">
        <label class="field-label" for="dl-count">數量（max 100）</label>
        <input id="dl-count" class="input" type="number" min="1" max="100" value="6" />
      </div>
    </div>

    <div class="flex gap-2 mt-4" style="align-items:center;flex-wrap:wrap">
      <button class="btn btn-primary btn-lg" id="dl-start-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <polygon points="10 8 16 12 10 16 10 8"/>
        </svg>
        開始下載
      </button>
      <button class="btn btn-secondary" id="dl-zip-btn" disabled>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        下載全部 ZIP
      </button>
      <span class="status-text" id="dl-status"></span>
    </div>

    <div id="dl-progress-wrap" style="display:none;margin-top:16px">
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);margin-bottom:6px">
        <span id="dl-progress-label">準備中...</span>
        <span id="dl-progress-pct">0%</span>
      </div>
      <div class="progress-wrap">
        <div class="progress-bar" id="dl-progress-bar" style="width:0%"></div>
      </div>
    </div>
  </div>

  <div id="image-grid" class="image-grid"></div>
</div>`;
}

/* ─── state ─── */
let fetchedBlobs = []; // [{ blob, filename, url }]

/* ─── helpers ─── */
function validateInputs(w, h, n) {
  if (!w || w < 1 || w > 4000) return '寬度需在 1~4000 之間';
  if (!h || h < 1 || h > 4000) return '高度需在 1~4000 之間';
  if (!n || n < 1 || n > 100)  return '數量需在 1~100 之間';
  return null;
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  return (bytes / 1024).toFixed(1) + ' KB';
}

function addPlaceholder(grid, i) {
  const div = document.createElement('div');
  div.className = 'image-card';
  div.id = `img-card-${i}`;
  div.innerHTML = `
    <div class="image-placeholder">
      <div class="spinner"></div>
      <span>#${String(i).padStart(2, '0')}</span>
    </div>`;
  grid.appendChild(div);
  return div;
}

function fillCard(card, i, blob, objectURL) {
  card.innerHTML = `
    <span class="image-card-num">#${String(i).padStart(2, '0')}</span>
    <img src="${objectURL}" alt="picture ${i}" loading="lazy" />
    <div class="image-card-overlay">
      <button class="btn btn-sm btn-primary" data-dl="${i}" title="下載此圖">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        下載
      </button>
    </div>`;

  card.querySelector('[data-dl]').addEventListener('click', (e) => {
    e.stopPropagation();
    downloadBlob(blob, `picture_${String(i).padStart(2, '0')}.jpg`);
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

/* ─── main download logic ─── */
async function startDownload(w, h, n, { onProgress, onDone, onError }) {
  fetchedBlobs = [];
  const grid = document.getElementById('image-grid');
  grid.innerHTML = '';

  // create placeholders
  for (let i = 1; i <= n; i++) addPlaceholder(grid, i);

  let success = 0;
  let fail = 0;

  for (let i = 1; i <= n; i++) {
    const card = document.getElementById(`img-card-${i}`);
    try {
      const url = `https://picsum.photos/${w}/${h}?random=${Date.now()}_${i}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const objectURL = URL.createObjectURL(blob);

      fetchedBlobs.push({
        blob,
        filename: `picture_${String(i).padStart(2, '0')}.jpg`,
        objectURL,
      });

      fillCard(card, i, blob, objectURL);
      success++;
    } catch (e) {
      fail++;
      if (card) {
        card.innerHTML = `<div class="image-placeholder" style="color:var(--danger)">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/>
            <line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
          <span style="font-size:11px">失敗</span>
        </div>`;
      }
    }

    onProgress(i, n, success, fail);
    // small delay to avoid hammering
    if (i < n) await sleep(300);
  }

  onDone(success, fail);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/* ─── ZIP download ─── */
async function downloadAllZip(w, h) {
  if (!fetchedBlobs.length) return;
  const zip = new JSZip();
  const folder = zip.folder(`pictures_${w}x${h}`);
  for (const { blob, filename } of fetchedBlobs) {
    folder.file(filename, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(zipBlob, `pictures_${w}x${h}.zip`);
  window.showToast(`已打包 ${fetchedBlobs.length} 張圖片`);
}

/* ─── init ─── */
export function init() {
  fetchedBlobs = [];

  const startBtn      = document.getElementById('dl-start-btn');
  const zipBtn        = document.getElementById('dl-zip-btn');
  const statusEl      = document.getElementById('dl-status');
  const progressWrap  = document.getElementById('dl-progress-wrap');
  const progressBar   = document.getElementById('dl-progress-bar');
  const progressLabel = document.getElementById('dl-progress-label');
  const progressPct   = document.getElementById('dl-progress-pct');

  startBtn.addEventListener('click', async () => {
    const w = parseInt(document.getElementById('dl-width').value);
    const h = parseInt(document.getElementById('dl-height').value);
    const n = parseInt(document.getElementById('dl-count').value);

    const err = validateInputs(w, h, n);
    if (err) { window.showToast(err, 'error'); return; }

    startBtn.disabled = true;
    zipBtn.disabled   = true;
    progressWrap.style.display = '';
    progressBar.style.width    = '0%';
    statusEl.textContent       = '';

    await startDownload(w, h, n, {
      onProgress(i, total, ok, fail) {
        const pct = Math.round((i / total) * 100);
        progressBar.style.width = pct + '%';
        progressLabel.textContent = `下載中 ${i} / ${total}…`;
        progressPct.textContent   = pct + '%';
      },
      onDone(ok, fail) {
        startBtn.disabled = false;
        zipBtn.disabled   = ok === 0;
        progressLabel.textContent = `完成！成功 ${ok} 張，失敗 ${fail} 張`;
        progressPct.textContent   = '100%';
        window.showToast(`下載完成：${ok} 張成功${fail ? `，${fail} 張失敗` : ''}`);
      },
      onError(msg) {
        window.showToast(msg, 'error');
      },
    });
  });

  zipBtn.addEventListener('click', () => {
    const w = parseInt(document.getElementById('dl-width').value);
    const h = parseInt(document.getElementById('dl-height').value);
    downloadAllZip(w, h);
  });
}
