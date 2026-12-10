/* =========================================================
   POS OFFLINE — standalone cashier page
   ========================================================= */

/* ============ SUPABASE CLIENT GUARD ============ */
let _posClient = null;
let _posInitError = null;

function getConfigValuePOS(name) {
  try {
    if (typeof window[name] !== 'undefined' && window[name]) return window[name];
  } catch (e) {}
  try {
    const val = eval(name);
    if (typeof val !== 'undefined' && val) return val;
  } catch (e) {}
  return '';
}

function getPOSClient() {
  _posInitError = null;

  if (typeof window.supabase === 'undefined' || typeof window.supabase.createClient !== 'function') {
    _posInitError = 'CDN Supabase tidak ter-load.';
    throw new Error(_posInitError);
  }

  const url = getConfigValuePOS('SUPABASE_URL');
  const key = getConfigValuePOS('SUPABASE_ANON_KEY');

  if (!url || !key) {
    _posInitError = 'config.js tidak ter-load / kosong.';
    throw new Error(_posInitError);
  }
  if (url.includes('xxxxx') || key.includes('...')) {
    _posInitError = 'config.js masih placeholder. Isi URL + anon key asli.';
    throw new Error(_posInitError);
  }

  if (_posClient) return _posClient;
  try {
    _posClient = window.supabase.createClient(url, key);
    return _posClient;
  } catch (e) {
    _posInitError = 'createClient gagal: ' + e.message;
    throw new Error(_posInitError);
  }
}

const POS = {
  products: [], cart: {},
  discount: { type: 'percent', value: 0 },
  payment: { method: 'Tunai', amount: 0 },
  settings: {}, session: null,
  deviceId: null, btDevice: null, btCharacteristic: null,
  currentTxn: null, activeCategory: 'Semua', query: ''
};

const POS_KEYS = {
  settings: 'pos_settings_v1',
  transactions: 'pos_transactions_v1',
  products: 'pos_products_v1',
  deviceId: 'pos_device_id',
  pinHash: 'pos_pin_hash',
  storeCache: 'store_settings_cache'
};

const $p = id => document.getElementById(id);
const fmtP = n => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
const nowP = () => new Date().toISOString();
const uid = () => 'POS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

function escP(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function posToast(msg, ms = 2000) {
  const t = $p('posToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(t._tm);
  t._tm = setTimeout(() => t.classList.add('hidden'), ms);
}
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text + ':pos-salt'));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function storageGet(key, def = null) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
  catch { return def; }
}
function storageSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; }
  catch { posToast('⚠️ Storage penuh'); return false; }
}

function loadSettings() {
  POS.settings = storageGet(POS_KEYS.settings, {
    cashierName: 'Kasir',
    printerMode: 'browser',
    autoPrint: false,
    cashDrawer: false,
    autoSync: true,
    footerMsg: 'Terima kasih atas kunjungan Anda 🙏',
    storeName: (typeof STORE !== 'undefined' && STORE.name) || 'TOKO KELONTONG',
    storeAddress: (typeof STORE !== 'undefined' && STORE.address) || '',
    storeCity: (typeof STORE !== 'undefined' && STORE.city) || '',
    storePhone: (typeof STORE !== 'undefined' && STORE.phone) || '',
    storeWA: (typeof STORE !== 'undefined' && STORE.wa) || ''
  });

  // Sync dari cache store_settings (di-set oleh menu ⚙️ → 🏪 Toko)
  try {
    const cache = localStorage.getItem(POS_KEYS.storeCache);
    if (cache) {
      const c = JSON.parse(cache);
      if (c.name) POS.settings.storeName = c.name;
      if (c.address) POS.settings.storeAddress = c.address;
      if (c.city) POS.settings.storeCity = c.city;
      if (c.phone) POS.settings.storePhone = c.phone;
      if (c.wa) POS.settings.storeWA = c.wa;
      if (c.footerMsg) POS.settings.footerMsg = c.footerMsg;
      console.log('[pos-offline] Store settings dari cache:', c.name);
    }
  } catch (e) {
    console.warn('[pos-offline] Cache parse error:', e.message);
  }

  POS.deviceId = localStorage.getItem(POS_KEYS.deviceId) || (() => {
    const id = 'dev_' + crypto.randomUUID().slice(0, 8);
    localStorage.setItem(POS_KEYS.deviceId, id);
    return id;
  })();
}
function saveSettingsBulk(s) {
  POS.settings = { ...POS.settings, ...s };
  storageSet(POS_KEYS.settings, POS.settings);
}
function loadTransactions() { return storageGet(POS_KEYS.transactions, []); }
function saveTransactions(txns) { return storageSet(POS_KEYS.transactions, txns); }
function addTransaction(txn) {
  const txns = loadTransactions();
  txns.unshift(txn);
  if (txns.length > 500) txns.length = 500;
  saveTransactions(txns);
}
function loadProductsCache() { return storageGet(POS_KEYS.products, []); }
function saveProductsCache(prods) { return storageSet(POS_KEYS.products, prods); }

let isOnline = navigator.onLine;
function updateNetworkStatus() {
  isOnline = navigator.onLine;
  const netEl = $p('netStatus');
  if (netEl) {
    netEl.textContent = isOnline ? '🌐 Online' : '📴 Offline';
    netEl.className = 'pos-net ' + (isOnline ? 'online' : 'offline');
  }
  const syncEl = $p('syncStatus');
  if (syncEl) {
    syncEl.textContent = isOnline ? 'Online' : 'Offline';
    syncEl.className = 'pos-sync-badge ' + (isOnline ? 'online' : 'offline');
  }
  updatePendingBadge();
  if (isOnline && POS.settings.autoSync && POS.session) {
    setTimeout(() => syncNow(false), 1500);
  }
}
window.addEventListener('online', () => {
  updateNetworkStatus();
  posToast('🌐 Online — sinkronisasi...');
});
window.addEventListener('offline', () => {
  updateNetworkStatus();
  posToast('📴 Offline mode');
});

async function unlockPOS() {
  const pin = ($p('pinInput').value || '').trim();
  const btn = $p('btnUnlock');
  if (!pin) return showLockError('PIN wajib diisi');
  btn.disabled = true; btn.textContent = '⏳...';
  try {
    if (isOnline) {
      try {
        const client = getPOSClient();
        const { data } = await client.functions.invoke('pos-offline', {
          body: { action: 'verify-pin', pin }
        }).catch(() => ({ data: null }));
        if (data?.error && !data?.ok) throw new Error(data.error);
        if (data?.ok) {
          localStorage.setItem(POS_KEYS.pinHash, data.pin_hash);
          openPOSApp();
          return;
        }
      } catch (e) {
        console.warn('Online verify failed, trying offline:', e.message);
      }
    }
    const cached = localStorage.getItem(POS_KEYS.pinHash);
    if (!cached) {
      throw new Error(isOnline ? 'PIN belum diset admin' : 'Sambungkan internet sekali untuk verifikasi');
    }
    const hash = await sha256(pin);
    if (hash !== cached) throw new Error('PIN salah');
    openPOSApp();
  } catch (err) {
    showLockError(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Buka POS';
  }
}

function showLockError(msg) {
  const el = $p('lockError');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  $p('pinInput').value = '';
  $p('pinInput').focus();
}

function openPOSApp() {
  $p('lockScreen').classList.add('hidden');
  $p('posApp').classList.remove('hidden');
  POS.session = { unlockedAt: nowP(), cashier: POS.settings.cashierName || 'Kasir' };
  $p('posCashier').textContent = POS.session.cashier;
  $p('posStoreName').textContent = POS.settings.storeName || 'POS Kasir';
  initClock();
  renderPOSApp();
  if (isOnline && POS.settings.autoSync) setTimeout(() => syncNow(false), 1000);
}

function lockPOS() {
  if (Object.keys(POS.cart).length > 0 && !confirm('Ada item. Tetap kunci?')) return;
  $p('posApp').classList.add('hidden');
  $p('lockScreen').classList.remove('hidden');
  $p('pinInput').value = '';
  $p('pinInput').focus();
  POS.session = null;
  POS.cart = {};
  POS.discount = { type: 'percent', value: 0 };
}

let clockInterval = null;
function initClock() {
  if (clockInterval) clearInterval(clockInterval);
  const tick = () => {
    const el = $p('posClock');
    if (el) el.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };
  tick();
  clockInterval = setInterval(tick, 30000);
}

function renderPOSApp() { renderCategories(); renderProducts(); renderCart(); }

function renderCategories() {
  const cats = ['Semua', ...new Set(POS.products.map(p => p.category).filter(Boolean))];
  const el = $p('posCategories');
  if (!el) return;
  el.innerHTML = cats.map(c => `
    <button onclick="setCategory('${escP(c).replace(/'/g, "\\'")}')"
      class="pos-cat-btn ${POS.activeCategory === c ? 'active' : ''}">${escP(c)}</button>
  `).join('');
}
function setCategory(c) { POS.activeCategory = c; renderCategories(); renderProducts(); }

function renderProducts() {
  const grid = $p('posProductGrid');
  if (!grid) return;
  let list = POS.products;
  if (POS.activeCategory !== 'Semua') {
    list = list.filter(p => p.category === POS.activeCategory);
  }
  if (POS.query) {
    const q = POS.query.toLowerCase();
    list = list.filter(p =>
      (p.name || '').toLowerCase().includes(q) ||
      (p.sku || '').toLowerCase().includes(q)
    );
  }
  if (!list.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8;font-size:13px">Tidak ada produk</div>';
    return;
  }
  grid.innerHTML = list.map(p => {
    const stock = Number(p.stock_qty) || 0;
    const isOut = p.track_stock && stock <= 0;
    const isLow = p.track_stock && stock > 0 && stock <= (Number(p.low_stock_threshold) || 5);
    const badge = isOut
      ? '<span class="pos-product-badge">HABIS</span>'
      : isLow ? `<span class="pos-product-badge" style="background:#f59e0b">SISA ${stock}</span>` : '';
    const img = p.image_url
      ? `<img src="${escP(p.image_url)}" alt="${escP(p.name)}" onerror="this.style.display='none'">`
      : '<div class="pos-product-noimg">📦</div>';
    return `<button onclick="addToCart(${p.id})" class="pos-product-card ${isOut ? 'is-out' : ''}">
      ${badge}${img}
      <div class="pos-product-name">${escP(p.name)}</div>
      <div class="pos-product-price">${fmtP(p.price)}</div>
      ${p.track_stock ? `<div class="pos-product-stock">Stok: ${stock} ${escP(p.base_unit || 'pcs')}</div>` : ''}
    </button>`;
  }).join('');
}

function addToCart(productId) {
  const p = POS.products.find(x => x.id === productId);
  if (!p) return;
  const current = POS.cart[productId]?.qty || 0;
  if (p.track_stock && current >= Number(p.stock_qty)) {
    return posToast(`⚠️ Stok ${p.name} hanya ${p.stock_qty}`);
  }
  if (POS.cart[productId]) POS.cart[productId].qty++;
  else POS.cart[productId] = { product: p, qty: 1 };
  renderCart();
  posToast(`✓ ${p.name}`);
}
function removeFromCart(id) { delete POS.cart[id]; renderCart(); }
function decQty(id) {
  if (!POS.cart[id]) return;
  POS.cart[id].qty--;
  if (POS.cart[id].qty <= 0) delete POS.cart[id];
  renderCart();
}
function incQty(id) {
  if (!POS.cart[id]) return;
  const p = POS.cart[id].product;
  if (p.track_stock && POS.cart[id].qty >= Number(p.stock_qty)) {
    return posToast(`⚠️ Maks ${p.stock_qty}`);
  }
  POS.cart[id].qty++;
  renderCart();
}
function clearCart() {
  if (Object.keys(POS.cart).length === 0) return;
  if (!confirm('Kosongkan keranjang?')) return;
  POS.cart = {};
  POS.discount = { type: 'percent', value: 0 };
  renderCart();
}
function calcSubtotal() { return Object.values(POS.cart).reduce((s, it) => s + it.product.price * it.qty, 0); }
function calcDiscount() {
  const sub = calcSubtotal();
  if (POS.discount.type === 'percent') {
    return Math.round(sub * (POS.discount.value || 0) / 100);
  }
  return Math.min(Number(POS.discount.value) || 0, sub);
}
function calcTotal() { return Math.max(0, calcSubtotal() - calcDiscount()); }

function renderCart() {
  const items = Object.entries(POS.cart);
  const wrap = $p('posCartItems');
  if (!wrap) return;
  if (!items.length) {
    wrap.innerHTML = `
      <div class="pos-cart-empty">
        <div class="pos-cart-empty-icon">🛒</div>
        <p>Keranjang kosong</p>
        <p style="font-size:10px">Tap produk untuk menambah</p>
      </div>`;
  } else {
    wrap.innerHTML = items.map(([id, it]) => `
      <div class="pos-cart-item">
        <div class="pos-cart-item-top">
          <div class="pos-cart-item-name">${escP(it.product.name)}</div>
          <button onclick="removeFromCart(${id})" class="pos-cart-item-remove">✕</button>
        </div>
        <div class="pos-cart-item-price">${fmtP(it.product.price)} × ${it.qty}</div>
        <div class="pos-cart-item-bottom">
          <div class="pos-cart-qty">
            <button onclick="decQty(${id})" class="minus">−</button>
            <span>${it.qty}</span>
            <button onclick="incQty(${id})">+</button>
          </div>
          <div class="pos-cart-item-subtotal">${fmtP(it.product.price * it.qty)}</div>
        </div>
      </div>`).join('');
  }
  const sub = calcSubtotal(), disc = calcDiscount(), total = calcTotal();
  $p('posSubtotal').textContent = fmtP(sub);
  $p('posDiscountDisplay').textContent = fmtP(disc);
  $p('posTotal').textContent = fmtP(total);
  $p('btnPay').disabled = total <= 0;
  updatePendingBadge();
}

function updatePendingBadge() {
  const badge = $p('pendingBadge');
  if (!badge) return;
  const pending = loadTransactions().filter(t => !t.synced);
  if (pending.length > 0) {
    badge.textContent = pending.length;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function clearPosSearch() {
  POS.query = '';
  $p('posSearch').value = '';
  $p('posSearchClear').classList.add('hidden');
  renderProducts();
}

function openDiscountModal() {
  if (!Object.keys(POS.cart).length) return posToast('Keranjang kosong');
  $p('discountInput').value = POS.discount.value || '';
  setDiscountType(POS.discount.type);
  $p('discountModal').classList.remove('hidden');
}
function closeDiscountModal() { $p('discountModal').classList.add('hidden'); }
function setDiscountType(t) {
  POS.discount.type = t;
  $p('discPercentBtn').classList.toggle('active', t === 'percent');
  $p('discFixedBtn').classList.toggle('active', t === 'fixed');
}
function applyDiscount() {
  const val = Number($p('discountInput').value) || 0;
  POS.discount.value = Math.max(0, val);
  closeDiscountModal();
  renderCart();
  posToast(`✓ Diskon ${POS.discount.type === 'percent' ? val + '%' : fmtP(val)}`);
}

function openPaymentModal() {
  const total = calcTotal();
  if (total <= 0) return posToast('Tidak ada item');
  POS.payment = { method: 'Tunai', amount: 0 };
  $p('payTotalDisplay').textContent = fmtP(total);
  $p('payAmountInput').value = '';
  $p('payCustomerName').value = '';
  $p('payCustomerPhone').value = '';
  $p('changeDisplay').textContent = fmtP(0);
  document.querySelectorAll('.pos-pay-method[data-method]').forEach(b =>
    b.classList.toggle('active', b.dataset.method === 'Tunai')
  );
  $p('cashSection').classList.remove('hidden');
  $p('paymentModal').classList.remove('hidden');
  setTimeout(() => $p('payAmountInput').focus(), 200);
}
function closePaymentModal() { $p('paymentModal').classList.add('hidden'); }
function setPaymentMethod(m) {
  POS.payment.method = m;
  document.querySelectorAll('.pos-pay-method[data-method]').forEach(b =>
    b.classList.toggle('active', b.dataset.method === m)
  );
  $p('cashSection').classList.toggle('hidden', m !== 'Tunai');
}
function setPayAmount(amt) {
  if (amt === -1) amt = calcTotal();
  $p('payAmountInput').value = amt;
  updateChange();
}
function updateChange() {
  const total = calcTotal();
  const paid = Number($p('payAmountInput').value) || 0;
  $p('changeDisplay').textContent = fmtP(Math.max(0, paid - total));
}

async function processPayment() {
  const total = calcTotal();
  const method = POS.payment.method;
  let paid = 0, change = 0;
  if (method === 'Tunai') {
    paid = Number($p('payAmountInput').value) || 0;
    if (paid < total) return posToast('⚠️ Uang kurang');
    change = paid - total;
  } else {
    paid = total;
    change = 0;
  }

  const items = Object.values(POS.cart).map(it => ({
    id: it.product.id, name: it.product.name, price: it.product.price,
    qty: it.qty, unit: it.product.base_unit || 'pcs'
  }));

  const txn = {
    id: uid(), device_id: POS.deviceId,
    cashier_name: POS.settings.cashierName || 'Kasir',
    items, subtotal: calcSubtotal(), discount: calcDiscount(),
    tax: 0, total,
    payment_method: method, payment_amount: paid, change_amount: change,
    customer_name: $p('payCustomerName').value.trim() || null,
    customer_phone: $p('payCustomerPhone').value.trim() || null,
    notes: null, status: 'completed',
    transaction_at: nowP(), synced: false
  };

  addTransaction(txn);
  POS.currentTxn = txn;

  POS.products = POS.products.map(p => {
    const item = items.find(i => i.id === p.id);
    if (item && p.track_stock) {
      return { ...p, stock_qty: Math.max(0, (Number(p.stock_qty) || 0) - item.qty) };
    }
    return p;
  });
  saveProductsCache(POS.products);

  POS.cart = {};
  POS.discount = { type: 'percent', value: 0 };
  closePaymentModal();
  renderCart();
  showReceiptPreview(txn);

  if (POS.settings.autoPrint) {
    setTimeout(() => { closeReceiptModal(); printReceiptNow(txn); }, 800);
  }
  if (POS.settings.cashDrawer && POS.btCharacteristic) {
    try { await triggerCashDrawer(); } catch {}
  }
  if (isOnline && POS.settings.autoSync) setTimeout(() => syncNow(false), 500);
  posToast('✓ Transaksi — ' + fmtP(total));
}

function buildReceiptHTML(txn) {
  const s = POS.settings;
  const line = '<div class="r-line"></div>';
  const row = (l, r) => `<div class="r-row"><span>${l}</span><span>${r}</span></div>`;
  const itemsHtml = txn.items.map(it =>
    `<div style="margin-top:3px">${escP(it.name)}</div>${row(`&nbsp;&nbsp;${it.qty} x ${fmtP(it.price)}`, fmtP(it.qty * it.price))}`
  ).join('');
  const dt = new Date(txn.transaction_at);
  return `
    <div class="r-center r-bold" style="font-size:13px">${escP(s.storeName || 'TOKO')}</div>
    <div class="r-center" style="font-size:9.5px">${escP(s.storeAddress || '')}</div>
    <div class="r-center" style="font-size:9.5px">${escP(s.storeCity || '')}</div>
    <div class="r-center" style="font-size:9.5px">Telp: ${escP(s.storePhone || '')}</div>
    ${line}${row('No.', txn.id)}${row('Tgl', dt.toLocaleString('id-ID'))}${row('Kasir', escP(txn.cashier_name))}${line}
    <div class="r-bold" style="font-size:10.5px;margin-bottom:2px">ITEM</div>${itemsHtml}${line}
    ${row('Subtotal', fmtP(txn.subtotal))}
    ${txn.discount > 0 ? row('Diskon', '-' + fmtP(txn.discount)) : ''}
    ${row('TOTAL', `<b>${fmtP(txn.total)}</b>`)}
    ${line}${row('Bayar (' + txn.payment_method + ')', fmtP(txn.payment_amount))}${row('Kembali', fmtP(txn.change_amount))}${line}
    <div class="r-center" style="font-size:9.5px;margin-top:4px">${escP(s.footerMsg || 'Terima kasih')}</div>
    <div style="height:6mm"></div>`;
}
function showReceiptPreview(txn) {
  $p('receiptPreview').innerHTML = `<div class="receipt">${buildReceiptHTML(txn)}</div>`;
  $p('receiptModal').classList.remove('hidden');
}
function closeReceiptModal() { $p('receiptModal').classList.add('hidden'); }

function shareReceiptWA(txnOverride) {
  const txn = txnOverride || POS.currentTxn;
  if (!txn) return;
  const s = POS.settings;
  const custPhone = (txn.customer_phone || '').replace(/\D/g, '');
  let text = `*${s.storeName || 'TOKO'}*\n${s.storeAddress || ''}\n━━━━━━━━━━━━━\n`;
  text += `No: ${txn.id}\nTgl: ${new Date(txn.transaction_at).toLocaleString('id-ID')}\nKasir: ${txn.cashier_name}\n\n`;
  txn.items.forEach(it => {
    text += `• ${it.name}\n  ${it.qty} x ${fmtP(it.price)} = ${fmtP(it.qty * it.price)}\n`;
  });
  text += `━━━━━━━━━━━━━\nSubtotal: ${fmtP(txn.subtotal)}\n`;
  if (txn.discount > 0) text += `Diskon: -${fmtP(txn.discount)}\n`;
  text += `*TOTAL: ${fmtP(txn.total)}*\nBayar: ${fmtP(txn.payment_amount)}\nKembali: ${fmtP(txn.change_amount)}\n\n${s.footerMsg || 'Terima kasih'}`;
  const target = custPhone ? `62${custPhone.replace(/^0/, '')}` : '';
  const url = target
    ? `https://wa.me/${target}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
}

async function printReceiptNow(txnOverride) {
  const txn = txnOverride || POS.currentTxn;
  if (!txn) return;
  if (POS.settings.printerMode === 'bluetooth' && POS.btCharacteristic) {
    try { await printViaBluetooth(txn); return; }
    catch (err) {
      console.warn('BT print failed:', err);
      posToast('⚠️ BT gagal, fallback browser');
    }
  }
  $p('posPrintArea').innerHTML = buildReceiptHTML(txn);
  setTimeout(() => window.print(), 200);
}

async function connectBluetooth() {
  if (!navigator.bluetooth) return posToast('❌ Browser tidak mendukung BT');
  try {
    const device = await navigator.bluetooth.requestDevice({
      filters: [
        { namePrefix: 'Printer' }, { namePrefix: 'POS' },
        { namePrefix: 'BT' }, { namePrefix: 'RPP' },
        { services: [0xFFE0] }, { services: [0x18F0] }
      ],
      optionalServices: [0xFFE0, 0x18F0, 0x1101]
    });
    const server = await device.gatt.connect();
    let characteristic;
    try {
      const service = await server.getPrimaryService(0xFFE0);
      characteristic = await service.getCharacteristic(0xFFE1);
    } catch {
      const service = await server.getPrimaryService(0x18F0);
      characteristic = await service.getCharacteristic(0x2AF1);
    }
    POS.btDevice = device;
    POS.btCharacteristic = characteristic;
    $p('btStatus').textContent = '✅ Terhubung: ' + (device.name || 'Printer');
    posToast('✓ Printer BT terhubung');
  } catch (err) {
    $p('btStatus').textContent = '❌ Gagal: ' + err.message;
    posToast('❌ ' + err.message);
  }
}
async function triggerCashDrawer() {
  if (!POS.btCharacteristic) return;
  await POS.btCharacteristic.writeValue(new Uint8Array([0x1B, 0x70, 0x00, 0x19, 0xFA]));
}
async function printViaBluetooth(txn) {
  if (!POS.btCharacteristic) throw new Error('Printer BT belum terhubung');
  const escpos = buildESCPOS(txn);
  const chunks = chunkBytes(escpos, 100);
  for (const chunk of chunks) {
    await POS.btCharacteristic.writeValue(chunk);
    await new Promise(r => setTimeout(r, 30));
  }
  posToast('✓ Struk dicetak via BT');
}
function buildESCPOS(txn) {
  const s = POS.settings;
  const enc = new TextEncoder();
  const parts = [];
  const push = (str) => parts.push(enc.encode(str));
  const pushBytes = (arr) => parts.push(new Uint8Array(arr));
  pushBytes([0x1B, 0x40]);
  pushBytes([0x1B, 0x61, 0x01]);
  push((s.storeName || 'TOKO').toUpperCase() + '\n');
  push((s.storeAddress || '') + '\n');
  if (s.storeCity) push(s.storeCity + '\n');
  if (s.storePhone) push('Telp: ' + s.storePhone + '\n');
  push('--------------------------------\n');
  pushBytes([0x1B, 0x61, 0x00]);
  push(`No: ${txn.id}\nTgl: ${new Date(txn.transaction_at).toLocaleString('id-ID')}\nKasir: ${txn.cashier_name}\n`);
  push('--------------------------------\n');
  txn.items.forEach(it => {
    push(`${it.name}\n`);
    const line = `${it.qty} x ${fmtP(it.price)}`;
    const total = fmtP(it.qty * it.price);
    const pad = Math.max(1, 32 - line.length - total.length);
    push(line + ' '.repeat(pad) + total + '\n');
  });
  push('--------------------------------\n');
  push('Subtotal' + ' '.repeat(Math.max(1, 32 - 8 - fmtP(txn.subtotal).length)) + fmtP(txn.subtotal) + '\n');
  if (txn.discount > 0) {
    push('Diskon' + ' '.repeat(Math.max(1, 32 - 6 - ('-' + fmtP(txn.discount)).length)) + '-' + fmtP(txn.discount) + '\n');
  }
  pushBytes([0x1B, 0x45, 0x01]);
  push('TOTAL' + ' '.repeat(Math.max(1, 32 - 5 - fmtP(txn.total).length)) + fmtP(txn.total) + '\n');
  pushBytes([0x1B, 0x45, 0x00]);
  push('Bayar' + ' '.repeat(Math.max(1, 32 - 5 - fmtP(txn.payment_amount).length)) + fmtP(txn.payment_amount) + '\n');
  push('Kembali' + ' '.repeat(Math.max(1, 32 - 7 - fmtP(txn.change_amount).length)) + fmtP(txn.change_amount) + '\n');
  push('--------------------------------\n');
  pushBytes([0x1B, 0x61, 0x01]);
  push((s.footerMsg || 'Terima kasih') + '\n\n\n');
  pushBytes([0x1D, 0x56, 0x42, 0x00]);
  pushBytes([0x1B, 0x70, 0x00, 0x19, 0xFA]);
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  parts.forEach(p => { out.set(p, offset); offset += p.length; });
  return out;
}
function chunkBytes(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
  return chunks;
}

async function syncNow(showToast = false) {
  if (!isOnline) {
    if (showToast) posToast('📴 Offline');
    return;
  }
  const pin = prompt('PIN kasir untuk sinkronisasi:', '');
  if (!pin) return;
  const pending = loadTransactions().filter(t => !t.synced);
  if (!pending.length) {
    if (showToast) posToast('✓ Semua tersinkron');
    return;
  }
  try {
    const client = getPOSClient();
    const { data, error } = await client.functions.invoke('pos-offline', {
      body: { action: 'sync', pin, device_id: POS.deviceId, transactions: pending }
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    const syncedIds = new Set(pending.map(t => t.id));
    const txns = loadTransactions().map(t =>
      syncedIds.has(t.id) ? { ...t, synced: true, synced_at: nowP() } : t
    );
    saveTransactions(txns);
    updatePendingBadge();
    posToast(`✓ ${data.inserted || 0} tersinkron`);
  } catch (err) {
    posToast('❌ Sync: ' + err.message);
  }
}
function openSyncStatus() {
  const pending = loadTransactions().filter(t => !t.synced);
  if (!pending.length) return posToast('✓ Semua tersinkron');
  if (confirm(`Ada ${pending.length} transaksi pending. Sinkronisasi sekarang?`)) syncNow(true);
}

async function refreshProductsCache() {
  if (!isOnline) return posToast('📴 Offline');
  posToast('⏳ Mengambil produk...');
  try {
    const client = getPOSClient();
    const { data, error } = await client.functions.invoke('pos-offline', {
      body: { action: 'get-products' }
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    const products = (data.products || []).map(p => ({ ...p, price: Number(p.price) }));
    POS.products = products;
    saveProductsCache(products);
    renderProducts();
    posToast(`✓ ${products.length} produk dimuat`);
  } catch (err) {
    posToast('❌ ' + err.message);
  }
}

function openHistory() {
  toggleSidebar();
  const txns = loadTransactions().slice(0, 50);
  const list = $p('historyList');
  if (!txns.length) {
    list.innerHTML = '<p style="text-align:center;padding:30px;color:#94a3b8">Belum ada transaksi</p>';
  } else {
    list.innerHTML = txns.map(t => `
      <div class="pos-history-item">
        <div class="pos-history-head">
          <span class="pos-history-id">${escP(t.id)}</span>
          <span class="pos-history-total">${fmtP(t.total)}</span>
        </div>
        <div class="pos-history-meta">${new Date(t.transaction_at).toLocaleString('id-ID')} • ${t.items.length} item • ${t.synced ? '✅' : '⏳'}</div>
        <div class="pos-history-actions">
          <button onclick="reprintTxn('${t.id}')">🖨️ Cetak</button>
          <button onclick="shareWAFromHistory('${t.id}')" class="wa">📱 WA</button>
          <button onclick="deleteTxn('${t.id}')" class="del">🗑</button>
        </div>
      </div>`).join('');
  }
  $p('historyModal').classList.remove('hidden');
}
function closeHistory() { $p('historyModal').classList.add('hidden'); }
function reprintTxn(id) {
  const t = loadTransactions().find(x => x.id === id);
  if (!t) return;
  POS.currentTxn = t;
  closeHistory();
  printReceiptNow(t);
}
function shareWAFromHistory(id) {
  const t = loadTransactions().find(x => x.id === id);
  if (t) shareReceiptWA(t);
}
function deleteTxn(id) {
  if (!confirm('Hapus transaksi?')) return;
  saveTransactions(loadTransactions().filter(t => t.id !== id));
  openHistory();
  posToast('✓ Dihapus');
}

function openReports() { toggleSidebar(); $p('reportsModal').classList.remove('hidden'); loadReport('today'); }
function closeReports() { $p('reportsModal').classList.add('hidden'); }
function loadReport(period) {
  document.querySelectorAll('.pos-report-filter .pos-pay-method').forEach(b => b.classList.remove('active'));
  if (event && event.target) event.target.classList.add('active');
  const all = loadTransactions();
  const now = new Date();
  let start;
  if (period === 'today') start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  else if (period === 'week') start = new Date(now.getTime() - 7 * 86400000);
  else if (period === 'month') start = new Date(now.getFullYear(), now.getMonth(), 1);
  else start = new Date(0);
  const txns = all.filter(t => new Date(t.transaction_at) >= start);
  const total = txns.reduce((s, t) => s + t.total, 0);
  const count = txns.length;
  const avg = count ? Math.round(total / count) : 0;
  const itemCount = txns.reduce((s, t) => s + t.items.reduce((a, i) => a + i.qty, 0), 0);
  const byPay = {};
  txns.forEach(t => { byPay[t.payment_method] = (byPay[t.payment_method] || 0) + t.total; });
  const prodCount = {};
  txns.forEach(t => t.items.forEach(it => { prodCount[it.name] = (prodCount[it.name] || 0) + it.qty; }));
  const topProds = Object.entries(prodCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $p('reportContent').innerHTML = `
    <div class="pos-report-card"><div class="pos-report-label">Total</div><div class="pos-report-value">${fmtP(total)}</div></div>
    <div class="pos-report-card"><div class="pos-report-label">Transaksi</div><div class="pos-report-value">${count}</div></div>
    <div class="pos-report-card"><div class="pos-report-label">Rata-rata</div><div class="pos-report-value">${fmtP(avg)}</div></div>
    <div class="pos-report-card"><div class="pos-report-label">Item Terjual</div><div class="pos-report-value">${itemCount} pcs</div></div>
    <p style="font-weight:800;margin-top:12px;margin-bottom:6px;font-size:12px">💳 Metode</p>
    ${Object.entries(byPay).map(([m, v]) => `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:11px"><span>${escP(m)}</span><b>${fmtP(v)}</b></div>`).join('') || '<p style="font-size:11px;color:#94a3b8">-</p>'}
    <p style="font-weight:800;margin-top:12px;margin-bottom:6px;font-size:12px">🏆 Terlaris</p>
    ${topProds.map(([n, q], i) => `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:11px"><span>${i+1}. ${escP(n)}</span><b>${q}x</b></div>`).join('') || '<p style="font-size:11px;color:#94a3b8">-</p>'}`;
}

function openSettings() {
  toggleSidebar();
  $p('settingCashier').value = POS.settings.cashierName || '';
  $p('settingPrinterMode').value = POS.settings.printerMode || 'browser';
  $p('settingAutoPrint').checked = !!POS.settings.autoPrint;
  $p('settingCashDrawer').checked = !!POS.settings.cashDrawer;
  $p('settingAutoSync').checked = !!POS.settings.autoSync;
  $p('settingFooterMsg').value = POS.settings.footerMsg || '';
  $p('btStatus').textContent = POS.btCharacteristic ? '✅ Terhubung' : 'Belum terhubung';
  $p('settingsModal').classList.remove('hidden');
}
function closeSettings() { $p('settingsModal').classList.add('hidden'); }
function saveSettings() {
  saveSettingsBulk({
    cashierName: $p('settingCashier').value.trim() || 'Kasir',
    printerMode: $p('settingPrinterMode').value,
    autoPrint: $p('settingAutoPrint').checked,
    cashDrawer: $p('settingCashDrawer').checked,
    autoSync: $p('settingAutoSync').checked,
    footerMsg: $p('settingFooterMsg').value.trim() || 'Terima kasih'
  });
  $p('posCashier').textContent = POS.settings.cashierName;
  closeSettings();
  posToast('✓ Pengaturan disimpan');
}

function openBackup() { toggleSidebar(); $p('backupModal').classList.remove('hidden'); }
function closeBackup() { $p('backupModal').classList.add('hidden'); }
function exportBackup() {
  const backup = {
    version: 1, exported_at: nowP(), device_id: POS.deviceId,
    settings: POS.settings, products: loadProductsCache(),
    transactions: loadTransactions()
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pos-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  posToast('✓ Backup diunduh');
}
async function importBackup() {
  const file = $p('backupFileInput').files?.[0];
  if (!file) return posToast('Pilih file dulu');
  if (!confirm('Timpa data dengan backup?')) return;
  try {
    const text = await file.text();
    const backup = JSON.parse(text);
    if (backup.settings) storageSet(POS_KEYS.settings, backup.settings);
    if (backup.products) saveProductsCache(backup.products);
    if (backup.transactions) saveTransactions(backup.transactions);
    loadSettings();
    POS.products = loadProductsCache();
    renderPOSApp();
    closeBackup();
    posToast('✓ Backup dipulihkan');
  } catch (err) {
    posToast('❌ File tidak valid: ' + err.message);
  }
}

function toggleSidebar() {
  const sb = $p('posSidebar'), ov = $p('sidebarOverlay');
  const open = sb.classList.contains('open');
  sb.classList.toggle('open', !open);
  ov.classList.toggle('hidden', open);
}

async function initPOS() {
  loadSettings();
  POS.products = loadProductsCache();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('pos-sw.js').catch(() => {});
  }
  updateNetworkStatus();
  $p('pinInput').addEventListener('keydown', e => { if (e.key === 'Enter') unlockPOS(); });
  setTimeout(() => $p('pinInput').focus(), 300);
  $p('posSearch').addEventListener('input', e => {
    POS.query = e.target.value;
    $p('posSearchClear').classList.toggle('hidden', !POS.query);
    renderProducts();
  });
  $p('payAmountInput').addEventListener('input', updateChange);

  if (isOnline) {
    try {
      const client = getPOSClient();
      const { data } = await client.functions.invoke('pos-offline', {
        body: { action: 'get-status' }
      });
      if (data && !data.enabled) {
        $p('lockSub').textContent = '⚠️ POS offline dinonaktifkan oleh admin';
        $p('btnUnlock').disabled = true;
      } else if (data && data.device_id && !localStorage.getItem(POS_KEYS.deviceId)) {
        localStorage.setItem(POS_KEYS.deviceId, data.device_id);
        POS.deviceId = data.device_id;
      }
      if (data?.enabled) await refreshProductsCache();
    } catch (err) {
      console.warn('Status check failed:', err);
    }
  }
  renderPOSApp();
}

document.addEventListener('DOMContentLoaded', initPOS);
