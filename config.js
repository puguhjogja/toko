/* =========================================================
   CONFIG.JS — Toko Kelontong Berkah
   =========================================================
   
   ✅ TIDAK PERLU EDIT FILE INI
   
   Konfigurasi Supabase (URL + anon key) diisi lewat
   Setup Wizard yang muncul otomatis saat aplikasi dibuka.
   
   Nilai disimpan di browser (localStorage), bukan di file.
   ========================================================= */

/* =========================================================
   LOAD KONFIGURASI DARI localStorage
   ========================================================= */
function _loadConfig() {
  try {
    const raw = localStorage.getItem('supabase_config_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed.url || !parsed.key) return null;
    if (parsed.url.length < 20 || parsed.key.length < 100) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

const _saved = _loadConfig();

/* =========================================================
   NILAI KONFIGURASI
   Kosong jika belum ada — Setup Wizard akan muncul
   ========================================================= */
const SUPABASE_URL = _saved ? _saved.url : 'https://rbvvmelujbzhjvkjazxj.supabase.co';
const SUPABASE_ANON_KEY = _saved ? _saved.key : 'sb_publishable_xOwP2R-5_4Ltb_3Uox-YOw_Kq7Al5WU';

/* =========================================================
   INFO TOKO (default — bisa diubah dari panel admin)
   ========================================================= */
const STORE = {
  name:      'TOKO KELONTONG BERKAH',
  address:   'Jl. Merdeka No. 123, RT 04/RW 05',
  city:      'Jakarta Selatan',
  phone:     '0812-3456-7890',
  wa:        '6281234567890',
  ongkir:    5000,
  footerMsg: 'Terima kasih atas kunjungan Anda 🙏'
};

const ONGKIR = 5000;
const MAX_IMAGE_MB = 5;

/* =========================================================
   NAMA EDGE FUNCTIONS
   ========================================================= */
const EDGE_FN_ADD_PRODUCT     = 'add-product';
const EDGE_FN_DELETE_PRODUCT  = 'delete-product';
const EDGE_FN_LIST_ORDERS     = 'list-orders';
const EDGE_FN_MEMBER_AUTH     = 'member-auth';
const EDGE_FN_MEMBER_API      = 'member-api';
const EDGE_FN_CHECKOUT        = 'checkout';
const EDGE_FN_ADMIN_MEMBER    = 'admin-member';
const EDGE_FN_ADMIN_POS       = 'admin-pos';
const EDGE_FN_ADMIN_ANALYTICS = 'admin-analytics';
const EDGE_FN_STOCK_MANAGE    = 'stock-manage';
const EDGE_FN_POS_OFFLINE     = 'pos-offline';
const EDGE_FN_STORE_SETTINGS  = 'store-settings';

/* =========================================================
   EXPOSE KE WINDOW
   ========================================================= */
window.SUPABASE_URL = SUPABASE_URL;
window.SUPABASE_ANON_KEY = SUPABASE_ANON_KEY;
window.STORE = STORE;
window.ONGKIR = ONGKIR;
window.MAX_IMAGE_MB = MAX_IMAGE_MB;
window.EDGE_FN_ADD_PRODUCT = EDGE_FN_ADD_PRODUCT;
window.EDGE_FN_DELETE_PRODUCT = EDGE_FN_DELETE_PRODUCT;
window.EDGE_FN_LIST_ORDERS = EDGE_FN_LIST_ORDERS;
window.EDGE_FN_MEMBER_AUTH = EDGE_FN_MEMBER_AUTH;
window.EDGE_FN_MEMBER_API = EDGE_FN_MEMBER_API;
window.EDGE_FN_CHECKOUT = EDGE_FN_CHECKOUT;
window.EDGE_FN_ADMIN_MEMBER = EDGE_FN_ADMIN_MEMBER;
window.EDGE_FN_ADMIN_POS = EDGE_FN_ADMIN_POS;
window.EDGE_FN_ADMIN_ANALYTICS = EDGE_FN_ADMIN_ANALYTICS;
window.EDGE_FN_STOCK_MANAGE = EDGE_FN_STOCK_MANAGE;
window.EDGE_FN_POS_OFFLINE = EDGE_FN_POS_OFFLINE;
window.EDGE_FN_STORE_SETTINGS = EDGE_FN_STORE_SETTINGS;

/* =========================================================
   VALIDASI
   ========================================================= */
function validateURL(url) {
  if (!url) return 'URL belum diisi';
  url = url.trim();
  if (!url.startsWith('https://')) return 'URL harus dimulai dengan https://';
  if (!url.includes('.supabase.co')) return 'URL harus berisi .supabase.co';
  if (url.endsWith('/')) return 'URL tidak boleh diakhiri /';
  if (url.includes('xxxxx')) return 'URL tidak valid (mengandung xxxxx)';
  return null;
}

function validateKey(key) {
  if (!key) return 'Anon key belum diisi';
  key = key.trim();
  if (key.length < 100) return 'Anon key terlalu pendek (minimal 100 karakter)';
  if (!key.startsWith('eyJ')) return 'Anon key harus dimulai dengan eyJ';
  if (key.includes('...')) return 'Anon key tidak valid (mengandung titik-titik)';
  return null;
}

const _urlErr = validateURL(SUPABASE_URL);
const _keyErr = validateKey(SUPABASE_ANON_KEY);
const __configOK = !_urlErr && !_keyErr;

window.__configValid = __configOK;
window.__configURLError = _urlErr;
window.__configKeyError = _keyErr;

/* =========================================================
   CONSOLE LOG
   ========================================================= */
(function logStatus() {
  console.log('%c════════════════════════════════════════', 'color:#0ea5e9;font-weight:bold');
  console.log('%c  CONFIG.JS — Status', 'color:#0ea5e9;font-weight:bold');
  console.log('%c════════════════════════════════════════', 'color:#0ea5e9;font-weight:bold');

  if (__configOK) {
    console.log('%c✅ Konfigurasi Supabase: SIAP', 'color:#22c55e;font-weight:bold');
    console.log('   URL:', SUPABASE_URL);
    console.log('   Key:', SUPABASE_ANON_KEY.substring(0, 40) + '...');
    console.log('   Sumber: localStorage (dari Setup Wizard)');
  } else {
    console.log('%c⏳ Konfigurasi Supabase: BELUM DIISI', 'color:#f59e0b;font-weight:bold');
    console.log('   Setup Wizard akan muncul di halaman');
  }

  console.log('%c════════════════════════════════════════', 'color:#0ea5e9;font-weight:bold');
})();

/* =========================================================
   SETUP WIZARD UI
   ========================================================= */
function showSetupWizard() {
  if (document.getElementById('setupWizardOverlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'setupWizardOverlay';
  overlay.style.cssText = `
    position: fixed; inset: 0; z-index: 2147483647;
    background: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 50%, #dbeafe 100%);
    display: flex; align-items: center; justify-content: center;
    padding: 16px;
    font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  `;

  overlay.innerHTML = `
    <style>
      @keyframes setupIn {
        from { opacity: 0; transform: translateY(24px); }
        to { opacity: 1; transform: translateY(0); }
      }
      #setupWizardOverlay * { box-sizing: border-box; }
      .sw-inp:focus {
        outline: none;
        border-color: #0ea5e9 !important;
        box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.15) !important;
        background: #ffffff !important;
      }
      .sw-btn-primary:hover { transform: translateY(-1px); box-shadow: 0 12px 28px rgba(34,197,94,0.4) !important; }
      .sw-btn-primary:active { transform: translateY(0) scale(0.99); }
      .sw-btn-secondary:hover { background: #e0f2fe !important; }
      .sw-btn-paste:hover { background: #0284c7 !important; }
    </style>

    <div style="
      background: #ffffff;
      border-radius: 24px;
      padding: 32px 24px;
      max-width: 560px;
      width: 100%;
      box-shadow: 0 25px 60px rgba(2, 132, 199, 0.25);
      animation: setupIn 0.4s cubic-bezier(0.22, 1, 0.36, 1);
      margin: auto;
    ">

      <!-- HEADER -->
      <div style="text-align: center; margin-bottom: 28px;">
        <div style="
          width: 84px; height: 84px; margin: 0 auto 16px;
          background: linear-gradient(135deg, #38bdf8, #2563eb);
          border-radius: 24px;
          display: flex; align-items: center; justify-content: center;
          font-size: 48px;
          box-shadow: 0 12px 32px rgba(37, 99, 235, 0.35);
        ">🏪</div>
        <h1 style="
          font-size: 24px; font-weight: 800; color: #075985;
          margin: 0 0 8px 0; letter-spacing: -0.6px;
        ">Hubungkan ke Supabase</h1>
        <p style="
          font-size: 13px; color: #0284c7;
          margin: 0; line-height: 1.5;
        ">
          Setup 1x, aplikasi siap dipakai selamanya
        </p>
      </div>

      <!-- STEP 1: URL -->
      <div style="margin-bottom: 20px;">
        <div style="
          display: flex; justify-content: space-between;
          align-items: center; margin-bottom: 10px;
        ">
          <div style="
            font-size: 13px; font-weight: 700; color: #075985;
            display: flex; align-items: center; gap: 8px;
          ">
            <span style="
              width: 24px; height: 24px;
              background: linear-gradient(135deg, #38bdf8, #2563eb);
              color: #fff; border-radius: 8px;
              display: inline-flex; align-items: center; justify-content: center;
              font-size: 12px; font-weight: 800;
            ">1</span>
            Project URL
          </div>
          <a href="https://app.supabase.com" target="_blank" style="
            font-size: 11px; color: #0ea5e9; text-decoration: underline;
            font-weight: 700;
          ">Buka Dashboard ↗</a>
        </div>
        <div style="position: relative;">
          <input
            id="swUrlInput"
            type="url"
            class="sw-inp"
            placeholder="https://abcdefghijk.supabase.co"
            style="
              width: 100%;
              padding: 14px 90px 14px 14px;
              border: 2px solid #e0f2fe;
              border-radius: 12px;
              font-size: 13px;
              font-family: 'Courier New', monospace;
              color: #075985;
              background: #f0f9ff;
              transition: all 0.15s;
            "
          >
          <button
            type="button"
            onclick="pasteTo('swUrlInput')"
            class="sw-btn-paste"
            style="
              position: absolute; right: 6px; top: 50%;
              transform: translateY(-50%);
              padding: 9px 14px;
              background: #0ea5e9; color: #fff;
              border: none; border-radius: 9px;
              font-size: 11px; font-weight: 700;
              cursor: pointer; font-family: inherit;
              transition: background 0.15s;
            "
          >📋 Paste</button>
        </div>
        <p style="
          font-size: 11px; color: #64748b;
          margin: 8px 0 0 0; line-height: 1.5;
        ">
          Settings → API → <b>Project URL</b>
        </p>
      </div>

      <!-- STEP 2: KEY -->
      <div style="margin-bottom: 20px;">
        <div style="
          display: flex; justify-content: space-between;
          align-items: center; margin-bottom: 10px;
        ">
          <div style="
            font-size: 13px; font-weight: 700; color: #075985;
            display: flex; align-items: center; gap: 8px;
          ">
            <span style="
              width: 24px; height: 24px;
              background: linear-gradient(135deg, #38bdf8, #2563eb);
              color: #fff; border-radius: 8px;
              display: inline-flex; align-items: center; justify-content: center;
              font-size: 12px; font-weight: 800;
            ">2</span>
            Anon Public Key
          </div>
        </div>
        <div style="position: relative;">
          <textarea
            id="swKeyInput"
            class="sw-inp"
            rows="3"
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            style="
              width: 100%;
              padding: 14px;
              padding-right: 90px;
              border: 2px solid #e0f2fe;
              border-radius: 12px;
              font-size: 11px;
              font-family: 'Courier New', monospace;
              color: #075985;
              background: #f0f9ff;
              transition: all 0.15s;
              resize: none;
              word-break: break-all;
              line-height: 1.5;
            "
          ></textarea>
          <button
            type="button"
            onclick="pasteTo('swKeyInput')"
            class="sw-btn-paste"
            style="
              position: absolute; right: 6px; top: 10px;
              padding: 9px 14px;
              background: #0ea5e9; color: #fff;
              border: none; border-radius: 9px;
              font-size: 11px; font-weight: 700;
              cursor: pointer; font-family: inherit;
              transition: background 0.15s;
            "
          >📋 Paste</button>
        </div>
        <p style="
          font-size: 11px; color: #64748b;
          margin: 8px 0 0 0; line-height: 1.5;
        ">
          Settings → API → <b>anon public</b> (bukan service_role)
        </p>
      </div>

      <!-- STATUS -->
      <div id="swStatus" style="
        display: none;
        padding: 12px 14px;
        border-radius: 10px;
        font-size: 12px;
        margin-bottom: 16px;
        line-height: 1.5;
        font-weight: 600;
      "></div>

      <!-- TIPS -->
      <div style="
        background: #fef3c7;
        border: 1px solid #fde68a;
        border-radius: 12px;
        padding: 14px;
        font-size: 11px;
        color: #78350f;
        margin-bottom: 20px;
        line-height: 1.7;
      ">
        <b>💡 Panduan singkat:</b><br>
        1. Buka <a href="https://app.supabase.com" target="_blank" style="color: #d97706; text-decoration: underline; font-weight: 700;">app.supabase.com</a> → login<br>
        2. Pilih proyek Anda<br>
        3. Klik ⚙️ <b>Project Settings</b> → tab <b>API</b><br>
        4. Copy <b>Project URL</b> → klik 📋 Paste di kolom 1<br>
        5. Copy <b>anon public</b> → klik 📋 Paste di kolom 2<br>
        6. Klik <b>Simpan & Hubungkan</b>
      </div>

      <!-- ACTION -->
      <button
        onclick="saveSetup()"
        id="swSaveBtn"
        class="sw-btn-primary"
        style="
          width: 100%;
          padding: 16px;
          border-radius: 14px;
          border: none;
          background: linear-gradient(135deg, #22c55e, #16a34a);
          color: #fff;
          font-weight: 800;
          font-size: 15px;
          cursor: pointer;
          font-family: inherit;
          box-shadow: 0 8px 20px rgba(34, 197, 94, 0.35);
          transition: all 0.15s;
          margin-bottom: 10px;
          letter-spacing: 0.2px;
        "
      >💾 Simpan & Hubungkan</button>

      <button
        onclick="testConnection()"
        id="swTestBtn"
        class="sw-btn-secondary"
        style="
          width: 100%;
          padding: 14px;
          border-radius: 12px;
          border: 2px solid #bae6fd;
          background: #ffffff;
          color: #0369a1;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          font-family: inherit;
          transition: all 0.15s;
          margin-bottom: 12px;
        "
      >🔍 Test Koneksi Dulu</button>

      <p style="
        text-align: center;
        font-size: 10px;
        color: #94a3b8;
        margin: 12px 0 0 0;
        line-height: 1.6;
      ">
        Data disimpan aman di browser Anda<br>
        Tidak di-upload ke server manapun
      </p>
    </div>
  `;

  document.body.appendChild(overlay);
  setTimeout(() => {
    const inp = document.getElementById('swUrlInput');
    if (inp) inp.focus();
  }, 300);
}

/* =========================================================
   HELPER FUNCTIONS
   ========================================================= */
async function pasteTo(inputId) {
  try {
    const text = await navigator.clipboard.readText();
    const el = document.getElementById(inputId);
    if (el) {
      el.value = text.trim();
      el.focus();
      clearStatus();
    }
  } catch (e) {
    showStatus('Izinkan akses clipboard di browser, atau paste manual dengan Ctrl+V', 'info');
  }
}

function showStatus(msg, type = 'error') {
  const el = document.getElementById('swStatus');
  if (!el) return;
  el.style.display = 'block';
  if (type === 'error') {
    el.style.background = '#fee2e2';
    el.style.color = '#991b1b';
    el.innerHTML = '❌ ' + msg;
  } else if (type === 'success') {
    el.style.background = '#dcfce7';
    el.style.color = '#15803d';
    el.innerHTML = '✅ ' + msg;
  } else {
    el.style.background = '#e0f2fe';
    el.style.color = '#075985';
    el.innerHTML = 'ℹ️ ' + msg;
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function clearStatus() {
  const el = document.getElementById('swStatus');
  if (el) el.style.display = 'none';
}

function getValues() {
  return {
    url: (document.getElementById('swUrlInput')?.value || '').trim(),
    key: (document.getElementById('swKeyInput')?.value || '').trim()
  };
}

/* =========================================================
   TEST KONEKSI
   ========================================================= */
async function testConnection() {
  clearStatus();
  const { url, key } = getValues();

  const urlErr = validateURL(url);
  if (urlErr) return showStatus('URL: ' + urlErr);
  const keyErr = validateKey(key);
  if (keyErr) return showStatus('Key: ' + keyErr);

  const btn = document.getElementById('swTestBtn');
  const orig = btn.textContent;
  btn.disabled = true;
  btn.textContent = '⏳ Menguji...';

  try {
    if (typeof window.supabase === 'undefined') {
      throw new Error('CDN Supabase tidak ter-load. Cek koneksi internet.');
    }

    const client = window.supabase.createClient(url, key);
    const { error } = await client.from('products').select('id').limit(1);

    if (error) {
      if (error.message.includes('does not exist')) {
        throw new Error('Tabel "products" belum ada. Jalankan ALL-IN-ONE-SETUP.sql di Supabase SQL Editor.');
      }
      if (error.message.includes('Invalid API key') || error.message.includes('JWT')) {
        throw new Error('Anon key tidak valid. Copy ulang dari Settings → API.');
      }
      throw new Error(error.message);
    }

    showStatus('Koneksi berhasil! Klik "Simpan & Hubungkan" untuk lanjut.', 'success');
  } catch (err) {
    showStatus(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = orig;
  }
}

/* =========================================================
   SIMPAN
   ========================================================= */
function saveSetup() {
  clearStatus();
  const { url, key } = getValues();

  const urlErr = validateURL(url);
  if (urlErr) return showStatus('URL: ' + urlErr);
  const keyErr = validateKey(key);
  if (keyErr) return showStatus('Key: ' + keyErr);

  const btn = document.getElementById('swSaveBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Menyimpan...';

  try {
    localStorage.setItem('supabase_config_v1', JSON.stringify({
      url: url,
      key: key,
      savedAt: new Date().toISOString()
    }));
    showStatus('Berhasil! Memuat ulang aplikasi...', 'success');
    setTimeout(() => location.reload(), 800);
  } catch (e) {
    showStatus('Gagal simpan: ' + e.message + '. Coba buka di mode normal (bukan incognito).', 'error');
    btn.disabled = false;
    btn.textContent = '💾 Simpan & Hubungkan';
  }
}

/* =========================================================
   AUTO SHOW WIZARD
   ========================================================= */
if (!__configOK) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showSetupWizard);
  } else {
    showSetupWizard();
  }
  setTimeout(() => {
    if (!document.getElementById('setupWizardOverlay')) showSetupWizard();
  }, 500);
}

console.log('%c[config.js] Ready — Setup Wizard aktif', 'color:#22c55e;font-weight:bold');
