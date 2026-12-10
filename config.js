/* =========================================================
   CONFIG.JS v4.0 — SETUP WIZARD EDITION
   =========================================================
   
   ✨ TIDAK PERLU EDIT FILE INI!
   
   Cukup buka aplikasi → Setup Wizard akan muncul →
   paste Supabase URL + anon key → klik Simpan → selesai
   
   Nilai disimpan otomatis di browser (localStorage).
   ========================================================= */

// ═══════════════════════════════════════════════════════════
// NILAI DEFAULT (fallback jika belum ada konfigurasi)
// ═══════════════════════════════════════════════════════════
const _DEFAULT_URL = 'https://rbvvmelujbzhjvkjazxj.supabase.co/rest/v1/';
const _DEFAULT_KEY = 'sb_publishable_xOwP2R-5_4Ltb_3Uox-YOw_Kq7Al5WU';

// ═══════════════════════════════════════════════════════════
// CEK PLACEHOLDER
// ═══════════════════════════════════════════════════════════
function _isPlaceholder(url, key) {
  if (!url || !key) return true;
  if (url.includes('xxxxx') || key.includes('...')) return true;
  if (url.includes('PASTE_') || key.includes('PASTE_')) return true;
  if (url === _DEFAULT_URL || key === _DEFAULT_KEY) return true;
  return false;
}

// ═══════════════════════════════════════════════════════════
// LOAD KONFIGURASI
// Prioritas: localStorage → default placeholder
// ═══════════════════════════════════════════════════════════
function _loadSavedConfig() {
  try {
    const raw = localStorage.getItem('supabase_config_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed.url || !parsed.key) return null;
    if (_isPlaceholder(parsed.url, parsed.key)) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

const _saved = _loadSavedConfig();
const SUPABASE_URL = _saved ? _saved.url : _DEFAULT_URL;
const SUPABASE_ANON_KEY = _saved ? _saved.key : _DEFAULT_KEY;

// ═══════════════════════════════════════════════════════════
// INFO TOKO (default, bisa diubah dari admin)
// ═══════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════
// NAMA EDGE FUNCTIONS
// ═══════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════
// EXPOSE KE WINDOW
// ═══════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════
// VALIDASI
// ═══════════════════════════════════════════════════════════
function validateURL(url) {
  if (!url || !url.trim()) return 'URL wajib diisi';
  url = url.trim();
  if (url.includes('xxxxx')) return 'Masih placeholder xxxxx';
  if (url.includes('PASTE_')) return 'Masih placeholder PASTE_';
  if (!url.startsWith('https://')) return 'Harus dimulai https://';
  if (!url.includes('.supabase.co')) return 'Harus mengandung .supabase.co';
  if (url.endsWith('/')) return 'Hapus trailing slash / di akhir';
  return null;
}

function validateKey(key) {
  if (!key || !key.trim()) return 'Key wajib diisi';
  key = key.trim();
  if (key.includes('...')) return 'Masih placeholder (titik-titik)';
  if (key.includes('PASTE_')) return 'Masih placeholder PASTE_';
  if (key.length < 100) return `Terlalu pendek (${key.length} karakter, minimal 100)`;
  if (!key.startsWith('eyJ')) return 'Harus dimulai dengan eyJ';
  return null;
}

const _urlErr = validateURL(SUPABASE_URL);
const _keyErr = validateKey(SUPABASE_ANON_KEY);
const __configOK = !_urlErr && !_keyErr;

window.__configValid = __configOK;
window.__configURLError = _urlErr;
window.__configKeyError = _keyErr;

// ═══════════════════════════════════════════════════════════
// CONSOLE LOG
// ═══════════════════════════════════════════════════════════
(function logStatus() {
  console.log('%c═══════════════════════════════════════', 'color:#0ea5e9;font-weight:bold');
  console.log('%c  CONFIG.JS v4.0 — Setup Wizard', 'color:#0ea5e9;font-weight:bold');
  console.log('%c═══════════════════════════════════════', 'color:#0ea5e9;font-weight:bold');

  if (_saved) {
    console.log('%c📦 Sumber: localStorage (dari Setup Wizard)', 'color:#22c55e;font-weight:bold');
  } else {
    console.log('%c📦 Sumber: default placeholder', 'color:#f59e0b;font-weight:bold');
  }

  console.log('URL:', SUPABASE_URL);
  console.log(`  ${_urlErr ? '❌ ' + _urlErr : '✅ Valid'}`);
  console.log('Key:', SUPABASE_ANON_KEY ? SUPABASE_ANON_KEY.substring(0, 40) + '...' : '(kosong)');
  console.log(`  ${_keyErr ? '❌ ' + _keyErr : '✅ Valid (' + SUPABASE_ANON_KEY.length + ' karakter)'}`);

  console.log('%c═══════════════════════════════════════', 'color:#0ea5e9;font-weight:bold');

  if (__configOK) {
    console.log('%c✅ STATUS: SIAP', 'color:#22c55e;font-weight:bold;font-size:14px');
  } else {
    console.log('%c⚠️  STATUS: BUTUH SETUP', 'color:#f59e0b;font-weight:bold;font-size:14px');
  }
})();

// ═══════════════════════════════════════════════════════════
// SETUP WIZARD
// ═══════════════════════════════════════════════════════════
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
      @keyframes setupSlideIn {
        from { opacity: 0; transform: translateY(30px); }
        to { opacity: 1; transform: translateY(0); }
      }
      #setupWizardOverlay * { box-sizing: border-box; }
      .sw-input:focus {
        outline: none;
        border-color: #0ea5e9 !important;
        box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.15) !important;
      }
    </style>

    <div style="
      background: #ffffff;
      border-radius: 24px;
      padding: 32px 24px;
      max-width: 560px;
      width: 100%;
      box-shadow: 0 25px 60px rgba(2, 132, 199, 0.25);
      animation: setupSlideIn 0.4s cubic-bezier(0.22, 1, 0.36, 1);
      margin: auto;
    ">

      <!-- HEADER -->
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="
          width: 80px; height: 80px; margin: 0 auto 16px;
          background: linear-gradient(135deg, #38bdf8, #2563eb);
          border-radius: 20px;
          display: flex; align-items: center; justify-content: center;
          font-size: 44px;
          box-shadow: 0 12px 32px rgba(37, 99, 235, 0.35);
        ">🏪</div>
        <h1 style="
          font-size: 24px; font-weight: 800; color: #075985;
          margin: 0 0 8px 0; letter-spacing: -0.5px;
        ">Setup Awal Toko</h1>
        <p style="
          font-size: 13px; color: #0284c7;
          margin: 0; line-height: 1.5;
        ">
          Hubungkan aplikasi dengan Supabase<br>
          <span style="font-size: 11px; color: #64748b;">Cukup 1x setup, langsung siap jualan</span>
        </p>
      </div>

      <!-- STEP 1: URL -->
      <div style="margin-bottom: 18px;">
        <label style="
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 8px;
        ">
          <span style="
            font-size: 12px; font-weight: 700; color: #075985;
            display: flex; align-items: center; gap: 6px;
          ">
            <span style="
              width: 22px; height: 22px;
              background: linear-gradient(135deg, #38bdf8, #2563eb);
              color: #fff; border-radius: 50%;
              display: inline-flex; align-items: center; justify-content: center;
              font-size: 11px; font-weight: 800;
            ">1</span>
            Project URL
          </span>
          <a href="https://app.supabase.com" target="_blank" style="
            font-size: 10px; color: #0ea5e9; text-decoration: underline;
            font-weight: 600;
          ">Buka Dashboard ↗</a>
        </label>
        <div style="position: relative;">
          <input
            id="swUrlInput"
            type="url"
            class="sw-input"
            placeholder="https://abcdefghijk.supabase.co"
            value="${_isPlaceholder(SUPABASE_URL, SUPABASE_ANON_KEY) ? '' : SUPABASE_URL}"
            style="
              width: 100%;
              padding: 14px 100px 14px 14px;
              border: 2px solid #e0f2fe;
              border-radius: 12px;
              font-size: 13px;
              font-family: 'Courier New', monospace;
              color: #075985;
              background: #f0f9ff;
              transition: all 0.2s;
            "
          >
          <button
            type="button"
            onclick="navigator.clipboard.readText().then(t => document.getElementById('swUrlInput').value = t.trim()).catch(() => {})"
            style="
              position: absolute; right: 8px; top: 50%;
              transform: translateY(-50%);
              padding: 8px 14px;
              background: #0ea5e9; color: #fff;
              border: none; border-radius: 8px;
              font-size: 11px; font-weight: 700;
              cursor: pointer; font-family: inherit;
            "
          >📋 Paste</button>
        </div>
        <p id="swUrlHelp" style="
          font-size: 11px; color: #64748b;
          margin: 6px 0 0 0; line-height: 1.5;
        ">
          Dari <b>Settings → API</b> → copy <b>Project URL</b>
        </p>
      </div>

      <!-- STEP 2: KEY -->
      <div style="margin-bottom: 18px;">
        <label style="
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 8px;
        ">
          <span style="
            font-size: 12px; font-weight: 700; color: #075985;
            display: flex; align-items: center; gap: 6px;
          ">
            <span style="
              width: 22px; height: 22px;
              background: linear-gradient(135deg, #38bdf8, #2563eb);
              color: #fff; border-radius: 50%;
              display: inline-flex; align-items: center; justify-content: center;
              font-size: 11px; font-weight: 800;
            ">2</span>
            Anon Public Key
          </span>
        </label>
        <div style="position: relative;">
          <textarea
            id="swKeyInput"
            class="sw-input"
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhY..."
            rows="3"
            style="
              width: 100%;
              padding: 14px;
              padding-right: 100px;
              border: 2px solid #e0f2fe;
              border-radius: 12px;
              font-size: 11px;
              font-family: 'Courier New', monospace;
              color: #075985;
              background: #f0f9ff;
              transition: all 0.2s;
              resize: none;
              word-break: break-all;
              line-height: 1.5;
            "
          >${_isPlaceholder(SUPABASE_URL, SUPABASE_ANON_KEY) ? '' : SUPABASE_ANON_KEY}</textarea>
          <button
            type="button"
            onclick="navigator.clipboard.readText().then(t => document.getElementById('swKeyInput').value = t.trim()).catch(() => {})"
            style="
              position: absolute; right: 8px; top: 12px;
              padding: 8px 14px;
              background: #0ea5e9; color: #fff;
              border: none; border-radius: 8px;
              font-size: 11px; font-weight: 700;
              cursor: pointer; font-family: inherit;
            "
          >📋 Paste</button>
        </div>
        <p id="swKeyHelp" style="
          font-size: 11px; color: #64748b;
          margin: 6px 0 0 0; line-height: 1.5;
        ">
          Dari <b>Settings → API</b> → copy <b>anon public</b> (bukan service_role)
        </p>
      </div>

      <!-- STATUS MESSAGE -->
      <div id="swStatus" style="
        display: none;
        padding: 12px 14px;
        border-radius: 10px;
        font-size: 12px;
        margin-bottom: 16px;
        line-height: 1.5;
        font-weight: 600;
      "></div>

      <!-- TIPS BOX -->
      <div style="
        background: #fef3c7;
        border: 1px solid #fde68a;
        border-radius: 12px;
        padding: 12px 14px;
        font-size: 11px;
        color: #78350f;
        margin-bottom: 20px;
        line-height: 1.6;
      ">
        💡 <b>Cara ambil nilai:</b><br>
        1. Buka <a href="https://app.supabase.com" target="_blank" style="color: #d97706; text-decoration: underline; font-weight: 700;">app.supabase.com</a> → login<br>
        2. Pilih proyek Anda<br>
        3. Klik ⚙️ <b>Project Settings</b> → tab <b>API</b><br>
        4. Copy <b>Project URL</b> + <b>anon public</b> key<br>
        5. Paste ke 2 kotak di atas
      </div>

      <!-- BUTTONS -->
      <button
        onclick="saveSetupWizard()"
        id="swSaveBtn"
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
          transition: all 0.2s;
          margin-bottom: 10px;
        "
      >💾 Simpan & Hubungkan</button>

      <button
        onclick="testSetupConnection()"
        id="swTestBtn"
        style="
          width: 100%;
          padding: 12px;
          border-radius: 12px;
          border: 2px solid #bae6fd;
          background: #ffffff;
          color: #0369a1;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          font-family: inherit;
          transition: all 0.2s;
          margin-bottom: 10px;
        "
      >🔍 Test Koneksi</button>

      <button
        onclick="resetSetupWizard()"
        style="
          width: 100%;
          padding: 8px;
          border-radius: 8px;
          border: none;
          background: transparent;
          color: #dc2626;
          font-weight: 600;
          font-size: 11px;
          cursor: pointer;
          font-family: inherit;
          text-decoration: underline;
        "
      >🗑️ Hapus Konfigurasi Tersimpan</button>

      <p style="
        text-align: center;
        font-size: 10px;
        color: #94a3b8;
        margin: 16px 0 0 0;
        line-height: 1.5;
      ">
        Nilai disimpan di browser Anda (localStorage)<br>
        Tidak di-upload ke internet. Aman untuk device pribadi.
      </p>
    </div>
  `;

  document.body.appendChild(overlay);
  setTimeout(() => {
    const inp = document.getElementById('swUrlInput');
    if (inp && !inp.value) inp.focus();
  }, 300);
}

// ═══════════════════════════════════════════════════════════
// HELPERS WIZARD
// ═══════════════════════════════════════════════════════════
function showSetupStatus(msg, type = 'error') {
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
  } else if (type === 'info') {
    el.style.background = '#e0f2fe';
    el.style.color = '#075985';
    el.innerHTML = 'ℹ️ ' + msg;
  }
}

function clearSetupStatus() {
  const el = document.getElementById('swStatus');
  if (el) el.style.display = 'none';
}

function getSetupValues() {
  const url = (document.getElementById('swUrlInput')?.value || '').trim();
  const key = (document.getElementById('swKeyInput')?.value || '').trim();
  return { url, key };
}

// ═══════════════════════════════════════════════════════════
// TEST KONEKSI
// ═══════════════════════════════════════════════════════════
async function testSetupConnection() {
  clearSetupStatus();
  const { url, key } = getSetupValues();

  const urlErr = validateURL(url);
  if (urlErr) return showSetupStatus('URL: ' + urlErr);
  const keyErr = validateKey(key);
  if (keyErr) return showSetupStatus('Key: ' + keyErr);

  const btn = document.getElementById('swTestBtn');
  const orig = btn.textContent;
  btn.disabled = true;
  btn.textContent = '⏳ Menguji koneksi...';

  try {
    if (typeof window.supabase === 'undefined') {
      throw new Error('CDN Supabase tidak ter-load. Cek koneksi internet.');
    }

    const client = window.supabase.createClient(url, key);
    const { data, error } = await client.from('products').select('id').limit(1);

    if (error) {
      if (error.message.includes('does not exist')) {
        throw new Error('Tabel "products" belum dibuat. Jalankan ALL-IN-ONE-SETUP.sql dulu di Supabase SQL Editor.');
      }
      throw new Error(error.message);
    }

    showSetupStatus('Koneksi berhasil! Tabel products ditemukan. Klik "Simpan & Hubungkan" sekarang.', 'success');
  } catch (err) {
    showSetupStatus('Gagal: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = orig;
  }
}

// ═══════════════════════════════════════════════════════════
// SIMPAN & RELOAD
// ═══════════════════════════════════════════════════════════
function saveSetupWizard() {
  clearSetupStatus();
  const { url, key } = getSetupValues();

  const urlErr = validateURL(url);
  if (urlErr) return showSetupStatus('URL: ' + urlErr);
  const keyErr = validateKey(key);
  if (keyErr) return showSetupStatus('Key: ' + keyErr);

  const btn = document.getElementById('swSaveBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Menyimpan...';

  try {
    localStorage.setItem('supabase_config_v1', JSON.stringify({
      url: url,
      key: key,
      savedAt: new Date().toISOString()
    }));
    showSetupStatus('Konfigurasi tersimpan! Memuat ulang aplikasi...', 'success');
    setTimeout(() => location.reload(), 800);
  } catch (err) {
    showSetupStatus('Gagal simpan: ' + err.message, 'error');
    btn.disabled = false;
    btn.textContent = '💾 Simpan & Hubungkan';
  }
}

// ═══════════════════════════════════════════════════════════
// RESET
// ═══════════════════════════════════════════════════════════
function resetSetupWizard() {
  if (!confirm('Hapus konfigurasi Supabase yang tersimpan?\n\nAnda perlu setup ulang.')) return;
  try {
    localStorage.removeItem('supabase_config_v1');
    location.reload();
  } catch (e) {
    showSetupStatus('Gagal reset: ' + e.message, 'error');
  }
}

// ═══════════════════════════════════════════════════════════
// AUTO SHOW WIZARD
// ═══════════════════════════════════════════════════════════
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

console.log('%c[config.js] v4.0 Setup Wizard ready', 'color:#22c55e;font-weight:bold');
