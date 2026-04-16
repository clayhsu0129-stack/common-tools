import { getHTML as tsHTML, init as tsInit } from './tools/timestamp.js';
import { getHTML as dlHTML, init as dlInit } from './tools/download.js';
import { getHTML as webpHTML, init as webpInit } from './tools/towebp.js';
import { getHTML as scoreHTML, init as scoreInit } from './tools/score_cal.js';

/* ── globals exposed for tool files ── */
window.showToast = showToast;
window.navigate = navigate;

/* ── home page ── */
function homeHTML() {
  return `
<div class="home-page">
  <div class="home-hero">
    <div class="home-badge">
      <span class="badge-dot"></span>
      純靜態網站 
    </div>
    <h1 class="home-title">日常<span class="gradient-text">Tools</span></h1>
    <p class="home-subtitle">日常輔助小工具集合，純前端實作，開箱即用。</p>
  </div>

  <div class="tool-cards">
    <div class="tool-card" style="--card-accent: var(--accent)">
      <div class="tool-card-icon" style="background:var(--accent-subtle);color:var(--accent)">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
        </svg>
      </div>
      <h3 class="tool-card-title">Timestamp 轉換</h3>
      <p class="tool-card-desc">Unix timestamp 與日期時間互轉，自動識別秒 / 毫秒 / 微秒 / 納秒，支援複製。</p>
      <button class="btn btn-primary" data-nav="timestamp">開始使用 →</button>
    </div>

    <div class="tool-card" style="--card-accent: var(--purple)">
      <div class="tool-card-icon" style="background:var(--purple-subtle);color:var(--purple)">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
      </div>
      <h3 class="tool-card-title">隨機圖片下載</h3>
      <p class="tool-card-desc">指定尺寸，從 Lorem Picsum 批量下載隨機圖片，支援預覽與 ZIP 打包下載。</p>
      <button class="btn btn-primary" data-nav="download"
        style="background:var(--purple);border-color:var(--purple);box-shadow:none">
        開始使用 →
      </button>
    </div>

    <div class="tool-card" style="--card-accent: var(--orange)">
      <div class="tool-card-icon" style="background:var(--orange-subtle);color:var(--orange)">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" y1="3" x2="12" y2="15"/>
        </svg>
      </div>
      <h3 class="tool-card-title">PNG → WebP</h3>
      <p class="tool-card-desc">批量將 PNG / JPG 轉換為 WebP 格式，可調整品質與尺寸，顯示壓縮比。</p>
      <button class="btn btn-primary" data-nav="towebp"
        style="background:var(--orange);border-color:var(--orange);color:#1a0f00;box-shadow:none">
        開始使用 →
      </button>
    </div>

    <div class="tool-card" style="--card-accent: var(--success)">
      <div class="tool-card-icon" style="background:var(--success-subtle);color:var(--success)">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
        </svg>
      </div>
      <h3 class="tool-card-title">熱門池帖子 Score 計算機</h3>
      <p class="tool-card-desc">Score = P / (T + 2)^G × 1000 公式計算工具，可自動計算發布時間衰減。</p>
      <button class="btn btn-primary" data-nav="score"
        style="background:var(--success);border-color:var(--success);color:#1a0f00;box-shadow:none">
        開始使用 →
      </button>
    </div>
  </div>
</div>`;
}

function homeInit() { }

/* ── tool registry ── */
const tools = {
  home: { html: homeHTML, init: homeInit },
  timestamp: { html: tsHTML, init: tsInit },
  download: { html: dlHTML, init: dlInit },
  towebp: { html: webpHTML, init: webpInit },
  score: { html: scoreHTML, init: scoreInit },
};

/* ── routing ── */
const content = document.getElementById('content');

function navigate(name) {
  if (!tools[name]) return;

  /* update sidebar active state */
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const navEl = document.getElementById(`nav-${name}`);
  if (navEl) navEl.classList.add('active');

  /* fade out */
  content.classList.add('fade-out');

  setTimeout(() => {
    content.innerHTML = tools[name].html();
    content.classList.remove('fade-out');
    tools[name].init();

    /* wire home card buttons */
    content.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.nav));
    });
  }, 180);
}

/* ── sidebar click listeners ── */
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => navigate(btn.dataset.tool));
});

/* ── toast ── */
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('show'));
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 250);
  }, 2600);
}

/* ── init ── */
navigate('home');
