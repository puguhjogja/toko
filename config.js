/* =========================================================
   KONFIGURASI TOKO — TOKO KELONTONG BERKAH
   =========================================================
   
   ⚠️⚠️⚠️ WAJIB GANTI 2 BARIS DI BAWAH ⚠️⚠️⚠️
   
   CARA ISI:
   1. Buka https://app.supabase.com
   2. Login → pilih proyek Anda
   3. Klik ⚙️ Project Settings → API
   4. Copy "Project URL" → paste ke SUPABASE_URL
   5. Copy "anon public" key → paste ke SUPABASE_ANON_KEY
   6. Simpan file ini → upload → reload browser
   
   ========================================================= */

// ⚠️ GANTI BARIS 1:
// Format: https://xxxxx.supabase.co
// Contoh: https://abcdefghijk.supabase.co
const SUPABASE_URL = 'https://rbvvmelujbzhjvkjazxj.supabase.co/rest/v1/';

// ⚠️ GANTI BARIS 2:
// Format: string panjang dimulai eyJhbGciOi...
// Contoh: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhY...
const SUPABASE_ANON_KEY = 'sb_publishable_xOwP2R-5_4Ltb_3Uox-YOw_Kq7Al5WU';

/* =========================================================
   INFO TOKO DEFAULT
   (bisa diubah dari menu ⚙️ Setelan → 🏪 Toko)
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
   NAMA EDGE FUNCTIONS (JANGAN DIUBAH)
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
   VALIDASI OTOMATIS
   ========================================================= */
(function validateConfig() {
  const urlOk =
    SUPABASE_URL &&
    SUPABASE_URL !== 'PASTE_YOUR_SUPABASE_URL_HERE' &&
    !SUPABASE_URL.includes('xxxxx') &&
    !SUPABASE_URL.includes('PASTE_') &&
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_URL.includes('.supabase.co');

  const keyOk =
    SUPABASE_ANON_KEY &&
    SUPABASE_ANON_KEY !== 'PASTE_YOUR_SUPABASE_ANON_KEY_HERE' &&
    !SUPABASE_ANON_KEY.includes('PASTE_') &&
    !SUPABASE_ANON_KEY.endsWith('...') &&
    SUPABASE_ANON_KEY.length > 100;

  window.__configValid = urlOk && keyOk;
  window.__configError = !urlOk ? 'URL' : !keyOk ? 'KEY' : null;

  console.log('%c[config.js] ═══════════════════════════════', 'color:#0ea5e9;font-weight:bold');
  console.log('[config.js] URL:', SUPABASE_URL);
  console.log('[config.js] Key:', SUPABASE_ANON_KEY ? SUPABASE_ANON_KEY.substring(0, 40) + '...' : '(kosong)');
  console.log('[config.js] URL valid:', urlOk ? '✅' : '❌');
  console.log('[config.js] Key valid:', keyOk ? '✅' : '❌');
  console.log('[config.js] Status:', (urlOk && keyOk) ? '✅ SIAP' : '❌ PERLU DIISI');
  console.log('%c[config.js] ═══════════════════════════════', 'color:#0ea5e9;font-weight:bold');

  if (urlOk && keyOk) {
    console.log('%c[config.js] ✓ Config OK — aplikasi siap berjalan', 'color:#22c55e;font-weight:bold');
    return;
  }

  // ===== PLACEHOLDER MASIH ADA → tampilkan overlay =====
  console.error('%c[config.js] ❌ PLACEHOLDER MASIH ADA', 'color:#dc2626;font-size:16px;font-weight:bold');
  console.error('%c[config.js] Buka file config.js, ganti 2 baris di atas', 'color:#dc2626');

  // Overlay ditampilkan setelah DOM siap
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showConfigOverlay);
  } else {
    showConfigOverlay();
  }
})();

/* =========================================================
   OVERLAY FULL-SCREEN
   Menampilkan instruksi jika placeholder belum diganti
   ========================================================= */
function showConfigOverlay() {
  if (document.getElementById('configErrorOverlay')) return;

  const urlOk =
    SUPABASE_URL &&
    SUPABASE_URL !== 'PASTE_YOUR_SUPABASE_URL_HERE' &&
    !SUPABASE_URL.includes('xxxxx') &&
    !SUPABASE_URL.includes('PASTE_') &&
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_URL.includes('.supabase.co');

  const keyOk =
    SUPABASE_ANON_KEY &&
    SUPABASE_ANON_KEY !== 'PASTE_YOUR_SUPABASE_ANON_KEY_HERE' &&
    !SUPABASE_ANON_KEY.includes('PASTE_') &&
    !SUPABASE_ANON_KEY.endsWith('...') &&
    SUPABASE_ANON_KEY.length > 100;

  if (urlOk && keyOk) return;

  const overlay = document.createElement('div');
  overlay.id = 'configErrorOverlay';
  overlay.style.cssText = `
    position: fixed; inset: 0; z-index: 99999;
    background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
    display: flex; align-items: center; justify-content: center;
    padding: 20px; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
    overflow-y: auto;
  `;

  overlay.innerHTML = `
    <div style="
      background: #fff;
      border-radius: 20px;
      padding: 32px 28px;
      max-width: 560px;
      width: 100%;
      box-shadow: 0 25px 50px rgba(220,38,38,0.25);
      border: 2px solid #fecaca;
    ">
      <div style="text-align:center;margin-bottom:20px">
        <div style="font-size:56px;margin-bottom:8px">⚙️</div>
        <h1 style="
          font-size:22px;font-weight:800;color:#991b1b;
          margin:0 0 6px 0;letter-spacing:-0.5px;
        ">Config Belum Diisi</h1>
        <p style="font-size:13px;color:#dc2626;margin:0">
          File <code style="background:#fef2f2;padding:2px 6px;border-radius:4px;font-size:12px">config.js</code> masih berisi placeholder
        </p>
      </div>

      <div style="
        background:#fef2f2;border:1px solid #fecaca;
        border-radius:12px;padding:14px;margin-bottom:20px;
        font-size:12px;line-height:1.6;color:#7f1d1d;
      ">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <span style="font-weight:600">SUPABASE_URL</span>
          <span style="font-size:11px;background:${urlOk ? '#dcfce7' : '#fee2e2'};color:${urlOk ? '#15803d' : '#991b1b'};padding:2px 8px;border-radius:6px;font-weight:700">
            ${urlOk ? '✅ OK' : '❌ BELUM'}
          </span>
        </div>
        <code style="font-size:10px;word-break:break-all;color:#7f1d1d">${SUPABASE_URL}</code>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;margin-bottom:6px">
          <span style="font-weight:600">SUPABASE_ANON_KEY</span>
          <span style="font-size:11px;background:${keyOk ? '#dcfce7' : '#fee2e2'};color:${keyOk ? '#15803d' : '#991b1b'};padding:2px 8px;border-radius:6px;font-weight:700">
            ${keyOk ? '✅ OK' : '❌ BELUM'}
          </span>
        </div>
        <code style="font-size:10px;word-break:break-all;color:#7f1d1d">${SUPABASE_ANON_KEY ? SUPABASE_ANON_KEY.substring(0, 60) + (SUPABASE_ANON_KEY.length > 60 ? '...' : '') : '(kosong)'}</code>
      </div>

      <h2 style="font-size:14px;font-weight:800;color:#991b1b;margin:0 0 12px 0">
        📋 Cara Memperbaiki:
      </h2>

      <ol style="
        margin:0 0 20px 0;padding-left:20px;
        font-size:13px;line-height:1.8;color:#7f1d1d;
      ">
        <li>Buka <a href="https://app.supabase.com" target="_blank" style="color:#0ea5e9;text-decoration:underline;font-weight:600">app.supabase.com</a> → login</li>
        <li>Pilih proyek Anda → klik ⚙️ <b>Project Settings</b></li>
        <li>Buka tab <b>API</b></li>
        <li>Copy <b>Project URL</b> → paste ke baris <code style="background:#fef2f2;padding:1px 4px;border-radius:3px;font-size:11px">const SUPABASE_URL</code></li>
        <li>Copy <b>anon public</b> key → paste ke baris <code style="background:#fef2f2;padding:1px 4px;border-radius:3px;font-size:11px">const SUPABASE_ANON_KEY</code></li>
        <li>Simpan <code style="background:#fef2f2;padding:1px 4px;border-radius:3px;font-size:11px">config.js</code> → upload ke GitHub</li>
        <li>Reload halaman ini (Ctrl+Shift+R)</li>
      </ol>

      <div style="
        background:#fef3c7;border:1px solid #fde68a;
        border-radius:10px;padding:10px 12px;
        font-size:11px;color:#78350f;margin-bottom:20px;
        line-height:1.5;
      ">
        💡 <b>Tips:</b> Jangan copy yang <code>service_role</code> — copy yang <code>anon</code> / <code>public</code>.
        Key asli biasanya <b>300+ karakter</b>, bukan <code>...</code>
      </div>

      <div style="display:flex;gap:8px">
        <button onclick="location.reload()" style="
          flex:1;padding:14px;border-radius:12px;border:none;
          background:linear-gradient(135deg,#0ea5e9,#2563eb);
          color:#fff;font-weight:700;font-size:14px;cursor:pointer;
          font-family:inherit;
          box-shadow:0 6px 16px rgba(37,99,235,0.3);
        ">
          🔄 Saya Sudah Edit, Reload
        </button>
        <a href="https://app.supabase.com" target="_blank" style="
          flex:1;padding:14px;border-radius:12px;border:none;
          background:#fff;color:#0369a1;
          border:1px solid #bae6fd;
          font-weight:700;font-size:14px;cursor:pointer;
          text-align:center;text-decoration:none;
          font-family:inherit;
          box-shadow:0 2px 8px rgba(2,132,199,0.1);
        ">
          🔗 Buka Supabase
        </a>
      </div>

      <p style="
        text-align:center;font-size:10px;
        color:#94a3b8;margin:16px 0 0 0;
      ">
        Setelah config diisi & di-upload, halaman ini akan hilang otomatis
      </p>
    </div>
  `;

  document.body.appendChild(overlay);
}

/* =========================================================
   LOG VERSI
   ========================================================= */
console.log('%c[config.js] v2.0 — Anti-Placeholder Edition', 'color:#0ea5e9;font-weight:bold;font-size:12px');
