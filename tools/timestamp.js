/* ────────────────────────────────────────────
   Timestamp 轉換工具
   Logic ported 1:1 from timestamp.py
──────────────────────────────────────────── */

export function getHTML() {
  return `
<div>
  <div class="tool-header">
    <div class="tool-header-icon" style="background:var(--accent-subtle);color:var(--accent)">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
    </div>
    <div>
      <h1 class="tool-header-title">Timestamp 轉換</h1>
      <p class="tool-header-desc">Unix timestamp ↔ 日期時間，自動識別秒 / 毫秒 / 微秒 / 納秒</p>
    </div>
  </div>

  <!-- Section 1: Timestamp → Time -->
  <div class="panel">
    <p class="panel-title">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="5 12 12 12 12 5"/><path d="M12 19V5"/></svg>
      Timestamp → 時間
    </p>

    <div class="field">
      <label class="field-label" for="ts-input">輸入 Timestamp（自動識別單位）</label>
      <div class="flex gap-2">
        <input id="ts-input" class="input input-mono" type="text"
          placeholder="e.g. 1713247200000" autocomplete="off" />
        <button class="btn btn-primary" id="ts-convert-btn">轉換</button>
      </div>
    </div>

    <div id="ts-unit-row" class="mt-3" style="display:none">
      <span class="badge badge-blue" id="ts-unit-badge"></span>
    </div>

    <div class="ts-result-grid mt-4">
      <div class="ts-result-card">
        <div class="ts-result-label">GMT+0 / UTC</div>
        <div class="ts-result-value empty" id="ts-utc">尚未轉換</div>
      </div>
      <div class="ts-result-card">
        <div class="ts-result-label">GMT+8 / Asia/Taipei</div>
        <div class="ts-result-value empty" id="ts-gmt8">尚未轉換</div>
      </div>
    </div>
  </div>

  <div style="height:16px"></div>

  <!-- Section 2: Time → Timestamp -->
  <div class="panel">
    <p class="panel-title">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
      時間 → Timestamp
    </p>

    <div class="form-row">
      <div class="field">
        <label class="field-label" for="date-input">日期（YYYY-MM-DD）</label>
        <input id="date-input" class="input" type="date" />
      </div>
      <div class="field">
        <label class="field-label" for="time-input">時間（HH:MM:SS）</label>
        <input id="time-input" class="input" type="time" step="1" />
      </div>
      <button class="btn btn-primary" id="dt-convert-btn" style="margin-bottom:1px">轉換</button>
    </div>

    <div class="mt-4 field">
      <label class="field-label">Timestamp 結果（秒，GMT+8）</label>
      <div class="result-box empty" id="dt-result">
        <span id="dt-result-text">尚未轉換</span>
        <button class="copy-btn" id="dt-copy-btn" title="複製" style="display:none">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </button>
      </div>
    </div>
  </div>
</div>`;
}

/* ── Business logic (ported from TimestampConversionLogic) ── */

/**
 * @param {string|number} raw
 * @returns {{ utc: string, gmt8: string, unit: string }}
 */
function tsToTime(raw) {
  const num = Number(raw);
  if (isNaN(num)) throw new Error('請輸入有效數字');

  const digits = String(Math.abs(Math.trunc(num))).length;

  let ms;
  let unit;
  if (digits <= 10)      { ms = num * 1000;       unit = '秒 (seconds)'; }
  else if (digits <= 13) { ms = num;               unit = '毫秒 (milliseconds)'; }
  else if (digits <= 16) { ms = num / 1_000;       unit = '微秒 (microseconds)'; }
  else                   { ms = num / 1_000_000;   unit = '納秒 (nanoseconds)'; }

  const d = new Date(ms);
  if (isNaN(d.getTime())) throw new Error('Timestamp 超出範圍');

  return {
    utc:  formatDt(d, 'UTC'),
    gmt8: formatDt(d, 'Asia/Taipei'),
    unit,
  };
}

/**
 * @param {string} dateStr  YYYY-MM-DD
 * @param {string} timeStr  HH:MM:SS
 * @returns {number}  Unix seconds (GMT+8)
 */
function timeToTs(dateStr, timeStr) {
  if (!dateStr || !timeStr) throw new Error('請輸入日期與時間');
  const d = new Date(`${dateStr}T${timeStr}+08:00`);
  if (isNaN(d.getTime())) throw new Error('日期或時間格式不正確');
  return Math.floor(d.getTime() / 1000);
}

/** Format date to "YYYY-MM-DD HH:mm:ss TZ" */
function formatDt(date, timeZone) {
  // sv-SE locale gives ISO-style YYYY-MM-DD HH:mm:ss
  const base = date.toLocaleString('sv-SE', { timeZone });
  const abbr = timeZone === 'UTC' ? 'UTC' : 'GMT+8';
  return `${base}  ${abbr}`;
}

/* ── Today defaults ── */
function todayDate() {
  const d = new Date();
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }); // YYYY-MM-DD
}

function nowTime() {
  const d = new Date();
  return d.toLocaleTimeString('sv-SE', { timeZone: 'Asia/Taipei', hour12: false });
}

/* ── Init ── */
export function init() {
  /* set defaults */
  const dateInput = document.getElementById('date-input');
  const timeInput = document.getElementById('time-input');
  if (dateInput) dateInput.value = todayDate();
  if (timeInput) timeInput.value = nowTime();

  /* Section 1 */
  const tsInput      = document.getElementById('ts-input');
  const tsConvertBtn = document.getElementById('ts-convert-btn');
  const tsUtc        = document.getElementById('ts-utc');
  const tsGmt8       = document.getElementById('ts-gmt8');
  const tsUnitRow    = document.getElementById('ts-unit-row');
  const tsUnitBadge  = document.getElementById('ts-unit-badge');

  function doTs() {
    const raw = tsInput.value.trim();
    if (!raw) { window.showToast('請輸入 Timestamp', 'error'); return; }
    try {
      const { utc, gmt8, unit } = tsToTime(raw);
      tsUtc.textContent  = utc;
      tsGmt8.textContent = gmt8;
      tsUtc.classList.remove('empty');
      tsGmt8.classList.remove('empty');
      tsUnitBadge.textContent = unit;
      tsUnitRow.style.display = '';
    } catch (e) {
      window.showToast(e.message, 'error');
    }
  }

  tsConvertBtn.addEventListener('click', doTs);
  tsInput.addEventListener('keydown', e => { if (e.key === 'Enter') doTs(); });

  /* Section 2 */
  const dtConvertBtn = document.getElementById('dt-convert-btn');
  const dtResultBox  = document.getElementById('dt-result');
  const dtResultText = document.getElementById('dt-result-text');
  const dtCopyBtn    = document.getElementById('dt-copy-btn');

  function doDt() {
    try {
      const ts = timeToTs(dateInput.value, timeInput.value);
      dtResultText.textContent = String(ts);
      dtResultBox.classList.remove('empty');
      dtCopyBtn.style.display = '';
    } catch (e) {
      window.showToast(e.message, 'error');
    }
  }

  dtConvertBtn.addEventListener('click', doDt);
  timeInput.addEventListener('keydown', e => { if (e.key === 'Enter') doDt(); });

  dtCopyBtn.addEventListener('click', () => {
    const val = dtResultText.textContent;
    if (!val || val === '尚未轉換') return;
    navigator.clipboard.writeText(val).then(() => {
      window.showToast('已複製 ' + val);
    });
  });
}
