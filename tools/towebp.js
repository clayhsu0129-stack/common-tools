/* ────────────────────────────────────────────
   PNG/JPG/GIF → WebP 轉換工具
   Ported from towebp.py — uses Canvas API
   Supports: PNG, JPG, JPEG, GIF, WEBP as input
──────────────────────────────────────────── */

export function getHTML() {
  return `
<div>
  <div class="tool-header">
    <div class="tool-header-icon" style="background:var(--orange-subtle);color:var(--orange)">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="17 8 12 3 7 8"/>
        <line x1="12" y1="3" x2="12" y2="15"/>
      </svg>
    </div>
    <div>
      <h1 class="tool-header-title">PNG/JPG/GIF → WebP</h1>
      <p class="tool-header-desc">批量將圖片轉換為 WebP 格式，純瀏覽器處理，無需上傳伺服器</p>
    </div>
  </div>

  <!-- Drop zone -->
  <div class="dropzone" id="dropzone">
    <div class="dropzone-icon">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="17 8 12 3 7 8"/>
        <line x1="12" y1="3" x2="12" y2="15"/>
      </svg>
    </div>
    <p class="dropzone-title">拖曳圖片到這裡，或點擊選擇</p>
    <p class="dropzone-sub">支援 PNG、JPG、GIF（可多選）</p>
    <input type="file" id="file-input" accept="image/png,image/jpeg,image/gif,image/webp"
           multiple style="display:none" />
  </div>

  <!-- Options -->
  <div class="panel mt-4" id="options-panel">
    <p class="panel-title">轉換選項</p>
    <div class="form-row" style="align-items:flex-end;flex-wrap:wrap">
      <div class="field" style="flex:0 0 140px">
        <label class="field-label" for="opt-width">寬度（px，留空保持原尺寸）</label>
        <input id="opt-width" class="input" type="number" min="1" max="8000" placeholder="原始" />
      </div>
      <div class="field" style="flex:0 0 140px">
        <label class="field-label" for="opt-height">高度（px，留空保持原尺寸）</label>
        <input id="opt-height" class="input" type="number" min="1" max="8000" placeholder="原始" />
      </div>
      <div class="field" style="flex:1;min-width:200px">
        <label class="field-label">品質：<span id="quality-val">85</span>%</label>
        <input id="opt-quality" type="range" min="1" max="100" value="85" />
      </div>
      <div class="field" style="flex:0 0 auto">
        <label class="field-label">等比縮放</label>
        <div style="height:38px;display:flex;align-items:center;gap:8px">
          <input type="checkbox" id="opt-aspect" checked
            style="width:16px;height:16px;accent-color:var(--accent);cursor:pointer" />
          <label for="opt-aspect" style="font-size:13px;color:var(--text-muted);cursor:pointer">保持比例</label>
        </div>
      </div>
    </div>

    <div class="flex gap-2 mt-4" style="align-items:center;flex-wrap:wrap">
      <button class="btn btn-primary" id="convert-all-btn" disabled>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/>
          <polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/>
        </svg>
        全部轉換
      </button>
      <button class="btn btn-secondary" id="dl-all-btn" disabled>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        全部下載 ZIP
      </button>
      <button class="btn btn-ghost btn-sm" id="clear-btn" style="display:none">清除全部</button>
      <span class="status-text" id="convert-status"></span>
    </div>
  </div>

  <!-- File list -->
  <div class="file-list" id="file-list"></div>
</div>`;
}

/* ─── state ─── */
/** @type {{ file: File, webpBlob: Blob|null, thumbURL: string }[]} */
let files = [];

/* ─── helpers ─── */
function formatBytes(b) {
  if (b < 1024) return b + ' B';
  return (b / 1024).toFixed(1) + ' KB';
}

function savingPercent(orig, next) {
  if (orig === 0) return 0;
  return Math.round(((orig - next) / orig) * 100);
}

/**
 * @param {File} file
 * @param {{ width?:number, height?:number, quality:number, keepAspect:boolean }} opts
 * @returns {Promise<Blob>}
 */
function convertToWebP(file, opts) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const srcURL = URL.createObjectURL(file);

    img.onload = () => {
      let w = img.naturalWidth;
      let h = img.naturalHeight;

      if (opts.width && opts.height && !opts.keepAspect) {
        w = opts.width;
        h = opts.height;
      } else if (opts.width && opts.height && opts.keepAspect) {
        const scaleX = opts.width / img.naturalWidth;
        const scaleY = opts.height / img.naturalHeight;
        const scale = Math.min(scaleX, scaleY);
        w = Math.round(img.naturalWidth * scale);
        h = Math.round(img.naturalHeight * scale);
      } else if (opts.width) {
        const scale = opts.width / img.naturalWidth;
        w = opts.width;
        h = opts.keepAspect ? Math.round(img.naturalHeight * scale) : img.naturalHeight;
      } else if (opts.height) {
        const scale = opts.height / img.naturalHeight;
        h = opts.height;
        w = opts.keepAspect ? Math.round(img.naturalWidth * scale) : img.naturalWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      URL.revokeObjectURL(srcURL);
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('轉換失敗，瀏覽器可能不支援 WebP 輸出'));
      }, 'image/webp', opts.quality / 100);
    };

    img.onerror = () => {
      URL.revokeObjectURL(srcURL);
      reject(new Error('無法讀取圖片'));
    };
    img.src = srcURL;
  });
}

function getOpts() {
  const w = parseInt(document.getElementById('opt-width').value) || null;
  const h = parseInt(document.getElementById('opt-height').value) || null;
  const q = parseInt(document.getElementById('opt-quality').value) || 85;
  const a = document.getElementById('opt-aspect').checked;
  return { width: w, height: h, quality: q, keepAspect: a };
}

function baseName(filename) {
  return filename.replace(/\.[^/.]+$/, '');
}

function renderFileItem(idx, file, webpBlob) {
  const existing = document.getElementById(`fi-${idx}`);
  const thumbURL = URL.createObjectURL(webpBlob || file);
  const origSize = file.size;
  const webpSize = webpBlob ? webpBlob.size : null;
  const saving = webpSize !== null ? savingPercent(origSize, webpSize) : null;

  const savingHTML = saving !== null
    ? `<span class="size-saving ${saving >= 0 ? 'badge-green' : 'badge-red'}"
         style="background:${saving >= 0 ? 'var(--success-subtle)' : 'var(--danger-subtle)'};
                color:${saving >= 0 ? 'var(--success)' : 'var(--danger)'}">
         ${saving >= 0 ? '↓' : '↑'} ${Math.abs(saving)}%
       </span>`
    : '';

  const sizeHTML = webpSize !== null
    ? `<span>${formatBytes(origSize)}</span>
       <span class="size-arrow">→</span>
       <span class="size-new">${formatBytes(webpSize)}</span>
       ${savingHTML}`
    : `<span>${formatBytes(origSize)}</span>
       <span style="color:var(--text-subtle)">尚未轉換</span>`;

  const dlDisabled = webpBlob ? '' : 'disabled';
  const statusBadge = webpBlob
    ? `<span class="badge badge-green">已轉換</span>`
    : `<span class="badge" style="background:var(--surface-3);color:var(--text-muted)">待處理</span>`;

  const html = `
    <img class="file-thumb" src="${thumbURL}" alt="${file.name}" />
    <div class="file-info">
      <div class="file-name">${file.name}</div>
      <div class="file-sizes">${sizeHTML}</div>
    </div>
    ${statusBadge}
    <button class="btn btn-sm btn-secondary" id="dl-single-${idx}" ${dlDisabled}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      下載
    </button>`;

  if (existing) {
    existing.innerHTML = html;
  } else {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.id = `fi-${idx}`;
    div.innerHTML = html;
    document.getElementById('file-list').appendChild(div);
  }

  if (webpBlob) {
    document.getElementById(`dl-single-${idx}`)
      ?.addEventListener('click', () => {
        downloadBlob(webpBlob, `${baseName(file.name)}.webp`);
      });
  }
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

function addFiles(newFiles) {
  Array.from(newFiles).forEach(f => {
    if (!f.type.startsWith('image/')) return;
    files.push({ file: f, webpBlob: null });
    renderFileItem(files.length - 1, f, null);
  });

  document.getElementById('convert-all-btn').disabled = files.length === 0;
  document.getElementById('clear-btn').style.display = files.length ? '' : 'none';
}

function clearAll() {
  files = [];
  document.getElementById('file-list').innerHTML = '';
  document.getElementById('convert-all-btn').disabled = true;
  document.getElementById('dl-all-btn').disabled = true;
  document.getElementById('clear-btn').style.display = 'none';
  document.getElementById('convert-status').textContent = '';
}

/* ─── init ─── */
export function init() {
  files = [];

  /* quality slider display */
  const qualitySlider = document.getElementById('opt-quality');
  const qualityVal = document.getElementById('quality-val');
  qualitySlider?.addEventListener('input', () => {
    qualityVal.textContent = qualitySlider.value;
  });

  /* dropzone */
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');

  dropzone.addEventListener('click', () => fileInput.click());

  dropzone.addEventListener('dragover', e => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    addFiles(e.dataTransfer.files);
  });

  fileInput.addEventListener('change', () => {
    addFiles(fileInput.files);
    fileInput.value = '';
  });

  /* convert all */
  document.getElementById('convert-all-btn')
    ?.addEventListener('click', async () => {
      if (!files.length) return;
      const btn = document.getElementById('convert-all-btn');
      btn.disabled = true;

      const opts = getOpts();
      const statusEl = document.getElementById('convert-status');
      let done = 0;

      for (let i = 0; i < files.length; i++) {
        statusEl.textContent = `轉換中 ${i + 1} / ${files.length}…`;
        try {
          const blob = await convertToWebP(files[i].file, opts);
          files[i].webpBlob = blob;
          renderFileItem(i, files[i].file, blob);
          done++;
        } catch (e) {
          window.showToast(`${files[i].file.name}: ${e.message}`, 'error');
        }
      }

      btn.disabled = false;
      document.getElementById('dl-all-btn').disabled = done === 0;
      statusEl.textContent = `完成！${done} / ${files.length} 張已轉換`;
      window.showToast(`轉換完成：${done} 張`);
    });

  /* zip all */
  document.getElementById('dl-all-btn')
    ?.addEventListener('click', async () => {
      const converted = files.filter(f => f.webpBlob);
      if (!converted.length) return;

      const statusEl = document.getElementById('convert-status');
      statusEl.textContent = '打包中…';

      const zip = new JSZip();
      for (const { file, webpBlob } of converted) {
        zip.file(`${baseName(file.name)}.webp`, webpBlob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'webp_images.zip');
      statusEl.textContent = '';
      window.showToast(`已打包 ${converted.length} 張 WebP`);
    });

  /* clear */
  document.getElementById('clear-btn')
    ?.addEventListener('click', clearAll);
}
