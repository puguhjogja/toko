/* =========================================================
   KONFIGURASI TOKO
   Nilai di sini adalah DEFAULT — akan di-override oleh
   pengaturan dari database (menu ⚙️ Setelan → 🏪 Toko)
   ========================================================= */

// ==== SUPABASE (WAJIB GANTI!) ====
// Ambil dari Supabase Dashboard → Project Settings → API
const SUPABASE_URL = 'https://rbvvmelujbzhjvkjazxj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_xOwP2R-5_4Ltb_3Uox-YOw_Kq7Al5WU';

// ==== INFO TOKO DEFAULT ====
const STORE = {
  name:      'TOKO KELONTONG BERKAH',
  address:   'Jl. Merdeka No. 123, RT 04/RW 05',
  city:      'Jakarta Selatan',
  phone:     '0812-3456-7890',
  wa:        '6281234567890',      // format 62xxx, tanpa + dan tanpa 0
  ongkir:    5000,
  footerMsg: 'Terima kasih atas kunjungan Anda 🙏'
};

// ==== FALLBACK (backward compat) ====
const ONGKIR = 5000;
const MAX_IMAGE_MB = 5;

// ==== NAMA EDGE FUNCTIONS (JANGAN DIUBAH) ====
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
   EXPOSE KE WINDOW (agar guard di app.js bisa akses)
   `const` di top-level script TIDAK otomatis jadi window property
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

// ==== DIAGNOSTIC ====
console.log('[config.js] ✓ Loaded');
console.log('[config.js] URL:', SUPABASE_URL);
console.log('[config.js] URL valid:', !SUPABASE_URL.includes('xxxxx'));
console.log('[config.js] Key valid:', !SUPABASE_ANON_KEY.includes('...'));
