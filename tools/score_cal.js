/* ────────────────────────────────────────────
   Score 計算機工具
   Logic ported from score_cal.py
──────────────────────────────────────────── */

export function getHTML() {
  return `
<div>
  <div class="tool-header">
    <div class="tool-header-icon" style="background:var(--success-subtle);color:var(--success)">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
      </svg>
    </div>
    <div>
      <h1 class="tool-header-title">熱門池Score 計算機</h1>
      <p class="tool-header-desc">公式：Score = P / (T + 2)^G × 1000</p>
    </div>
  </div>

  <div class="panel">
    <div class="field" style="margin-bottom: 20px;">
      <label class="field-label" style="font-size: 13px;">P (自動計算): 按讚數×1 + 點擊數×1</label>
      <input id="p-result" class="input input-mono" type="text" value="0.0" readonly style="background:var(--surface-2); color:var(--text-muted); cursor:not-allowed;" />
    </div>

    <div class="form-row" style="margin-bottom: 20px;">
      <div class="field">
        <label class="field-label" for="likes-input">按讚數 (可留空):</label>
        <input id="likes-input" class="input" type="number" placeholder="0" />
      </div>
      <div class="field">
        <label class="field-label" for="clicks-input">點擊數 (可留空):</label>
        <input id="clicks-input" class="input" type="number" placeholder="0" />
      </div>
    </div>

    <div class="form-row" style="margin-bottom: 20px;">
      <div class="field">
        <label class="field-label" for="date-input">發布日期:</label>
        <input id="date-input" class="input" type="date" />
      </div>
      <div class="field" style="flex: 0 0 80px;">
        <label class="field-label" for="hour-input">時:</label>
        <select id="hour-input" class="input"></select>
      </div>
      <div class="field" style="flex: 0 0 80px;">
        <label class="field-label" for="minute-input">分:</label>
        <select id="minute-input" class="input"></select>
      </div>
      <div class="field" style="flex: 0 0 auto; justify-content: flex-end;">
         <button class="btn btn-secondary" id="now-btn">此刻</button>
      </div>
    </div>

    <div class="form-row" style="margin-bottom: 20px;">
      <div class="field">
        <label class="field-label" for="t-input">T (Time, hr) 自動計算:</label>
        <input id="t-input" class="input input-mono" type="text" value="" readonly style="background:var(--surface-2); color:var(--text-muted); cursor:not-allowed;" />
      </div>
      <div class="field">
        <label class="field-label" for="g-input">G (Gravity):</label>
        <input id="g-input" class="input" type="number" step="0.1" value="1.2" />
      </div>
    </div>

    <div class="flex gap-2 mt-4" style="align-items:center;flex-wrap:wrap">
      <button class="btn btn-primary btn-lg" id="calculate-btn" style="width: 100%;">
        計算分數
      </button>
    </div>

    <div class="mt-4 field">
      <label class="field-label">計算結果</label>
      <div class="result-box empty" id="score-result" style="font-size: 18px; font-weight: bold; justify-content: center;">
        Score: -
      </div>
    </div>
    
    <div style="margin-top: 15px; font-size: 11px; color: var(--text-subtle);">
      規則：P 不可輸入，固定使用 按讚數 + 點擊數。
    </div>
  </div>
</div>`;
}

function computeTimeHours(dateStr, hourStr, minuteStr) {
  if (!dateStr) throw new Error("請選擇發布日期");
  const publishDt = new Date(`${dateStr}T${hourStr}:${minuteStr}:00`);
  if (isNaN(publishDt.getTime())) throw new Error("發布時間格式錯誤");

  const now = new Date();
  const diffMs = now - publishDt;
  const hours = diffMs / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100;
}

export function init() {
  const likesInput = document.getElementById('likes-input');
  const clicksInput = document.getElementById('clicks-input');
  const pResult = document.getElementById('p-result');

  const dateInput = document.getElementById('date-input');
  const hourInput = document.getElementById('hour-input');
  const minuteInput = document.getElementById('minute-input');
  const nowBtn = document.getElementById('now-btn');

  const tInput = document.getElementById('t-input');
  const gInput = document.getElementById('g-input');
  const calculateBtn = document.getElementById('calculate-btn');
  const scoreResult = document.getElementById('score-result');

  // Populate hour and minute dropdowns
  for (let i = 0; i < 24; i++) {
    const option = document.createElement('option');
    option.value = String(i).padStart(2, '0');
    option.textContent = String(i).padStart(2, '0');
    hourInput.appendChild(option);
  }
  for (let i = 0; i < 60; i++) {
    const option = document.createElement('option');
    option.value = String(i).padStart(2, '0');
    option.textContent = String(i).padStart(2, '0');
    minuteInput.appendChild(option);
  }

  function setNow() {
    const now = new Date();
    // Format YYYY-MM-DD
    const pad = (n) => String(n).padStart(2, '0');
    dateInput.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    hourInput.value = pad(now.getHours());
    minuteInput.value = pad(now.getMinutes());
  }

  // Set default to now
  setNow();

  nowBtn.addEventListener('click', setNow);

  calculateBtn.addEventListener('click', () => {
    try {
      const likesText = likesInput.value.trim();
      const clicksText = clicksInput.value.trim();

      const likes = likesText === "" ? 0.0 : parseFloat(likesText);
      const clicks = clicksText === "" ? 0.0 : parseFloat(clicksText);

      if (isNaN(likes)) throw new Error("按讚數必須是數字");
      if (isNaN(clicks)) throw new Error("點擊數必須是數字");

      const points = likes * 1.0 + clicks * 1.0;

      const timeHours = computeTimeHours(dateInput.value, hourInput.value, minuteInput.value);

      const gravityText = gInput.value.trim();
      if (gravityText === "") throw new Error("G 必須是數字");
      const gravity = parseFloat(gravityText);
      if (isNaN(gravity)) throw new Error("G 必須是數字");

      if (timeHours <= -2) throw new Error("T 必須大於 -2");
      if (gravity <= 0) throw new Error("G 必須大於 0");
      if (points < 0) throw new Error("P 必須大於或等於 0");

      const score = (points / Math.pow((timeHours + 2), gravity)) * 1000;

      pResult.value = points.toFixed(1);
      tInput.value = timeHours;

      scoreResult.classList.remove('empty');
      scoreResult.style.color = "var(--accent)";
      scoreResult.textContent = `Score: ${score.toFixed(2)} (整數: ${Math.floor(score)})`;

    } catch (e) {
      window.showToast(e.message, 'error');
    }
  });
}
