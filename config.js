/* =========================================================
   KONFIGURASI TOKO — WAJIB DIISI SEBELUM DEPLOY
   ========================================================= */

// ==== SUPABASE ====
const SUPABASE_URL = 'https://woemharrugfgxqsarkyx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_AgAZuYJE3fNgyde84BXuag_bg4R-G9C';

// ==== INFO TOKO ====
const STORE = {
  name:    'TOKO KELONTONG BERKAH',
  address: 'Jl. Merdeka No. 123, RT 04/RW 05',
  city:    'Jakarta Selatan',
  phone:   '0812-3456-7890',
  wa:      '6281234567890'
};

// ==== ONGKOS KIRIM (Rupiah) ====
const ONGKIR = 5000;

// ==== BATAS FOTO PRODUK ====
const MAX_IMAGE_MB = 5;

// ==== NAMA EDGE FUNCTIONS (jangan diubah) ====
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
