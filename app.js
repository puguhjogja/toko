/* =========================================================
   INIT SUPABASE
   ========================================================= */
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* =========================================================
   STATE
   ========================================================= */
let products = [];
let cart = {};
let activeCat = 'Semua';
let query = '';
let lastOrder = null;
let adminPassword = sessionStorage.getItem('admin_pw') || null;
let currentShareData = null;
let posOfflineConfig = { enabled: false, device_id: null };

/* =========================================================
   UTIL
   ========================================================= */
const $ = id => document.getElementById(id);
const fmt = n => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
const PLACEHOLDER = 'https://placehold.co/300x300/e0f2fe/0284c7?text=No+Image';

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function titleCase(s) { return String(s || '').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); }
function loadCart() { try { cart = JSON.parse(localStorage.getItem('cart') || '{}'); } catch { cart = {}; } }
function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); }
function cartItems() {
  return Object.entries(cart).map(([id, qty]) => {
    const p = products.find(x => String(x.id) === String(id));
    return p ? { ...p, qty } : null;
  }).filter(Boolean);
}
const cartSubtotal = () => cartItems().reduce((s, i) => s + i.price * i.qty, 0);
const cartQtyTotal = () => Object.values(cart).reduce((s, q) => s + q, 0);

function toast(msg) {
  const t = $('toast'); t.textContent = msg;
  t.classList.remove('hide');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add('hide'), 2200);
}
function imgTag(url, alt, className, style = '') {
  const src = url || PLACEHOLDER;
  return `<img src="${esc(src)}" alt="${esc(alt)}" class="${className}" style="${style}" loading="lazy" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">`;
}
function openExternal(url) {
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) toast('⚠️ Popup diblokir — izinkan popup untuk share');
  return win;
}

/* =========================================================
   LOAD PRODUK
   ========================================================= */
async function loadProducts(showToast = false) {
  $('products').innerHTML = `<div class="col-span-full text-center py-16 text-sky-500">
    <div class="text-5xl mb-3" style="animation:pulse 1.5s infinite">🛒</div>
    <p class="text-sm">Memuat produk...</p>
  </div>`;

  const FULL_COLS = 'id, name, price, category, image_url, created_at, stock_qty, low_stock_threshold, base_unit, sku, wholesale_price, wholesale_min_qty, track_stock, has_batch';
  const BASIC_COLS = 'id, name, price, category, image_url, created_at';

  let data = null, error = null;
  try {
    const r = await supabaseClient.from('products')
      .select(FULL_COLS)
      .order('created_at', { ascending: false });
    data = r.data; error = r.error;
  } catch (e) {
    error = e;
  }

  // Fallback: kolom stok belum ada → pakai select basic
  if (error && /column.*does not exist/i.test(error.message || '')) {
    console.warn('⚠️ Kolom stok belum ada, fallback ke select basic. Jalankan ALL-IN-ONE-SETUP.sql.');
    toast('⚠️ Kolom stok belum ada — jalankan ALL-IN-ONE-SETUP.sql');
    const r2 = await supabaseClient.from('products')
      .select(BASIC_COLS)
      .order('created_at', { ascending: false });
    data = r2.data; error = r2.error;
    if (!error && data) {
      data = data.map(p => ({
        ...p,
        stock_qty: 0,
        low_stock_threshold: 5,
        base_unit: 'pcs',
        track_stock: false,
        has_batch: false
      }));
    }
  }

  if (error) {
    console.error('loadProducts:', error);
    $('products').innerHTML = `<div class="col-span-full text-center py-16 text-rose-500">
      <div class="text-5xl mb-3">⚠️</div>
      <p class="text-sm font-semibold">Gagal memuat produk</p>
      <p class="text-xs mt-1">${esc(error.message)}</p>
      <p class="text-[10px] mt-2 text-sky-600">💡 Jika error "column stock_qty does not exist", jalankan <b>ALL-IN-ONE-SETUP.sql</b> di SQL Editor Supabase.</p>
      <button onclick="loadProducts()" class="btn-secondary mt-3" style="flex:none;padding:8px 20px">Coba lagi</button>
    </div>`;
    return;
  }

  products = (data || []).map(p => ({ ...p, price: Number(p.price) }));
  renderCategories();
  refreshAll();
  if (showToast) toast(`✓ ${products.length} produk dimuat`);
}
/* =========================================================
   RENDER KATEGORI & PRODUK
   ========================================================= */
function renderCategories() {
  const cats = ['Semua', ...new Set(products.map(p => p.category).filter(Boolean))];
  $('categories').innerHTML = cats.map(c => {
    const active = activeCat === c;
    const style = active ? 'background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;box-shadow:0 4px 12px rgba(37,99,235,.3);border:1px solid transparent' : '';
    return `<button onclick="setCat('${esc(c).replace(/'/g, "\\'")}')" class="whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition glass text-sky-700 hover:bg-white/70" style="${style}">${esc(c)}</button>`;
  }).join('');
}
function setCat(c) { activeCat = c; renderCategories(); renderProducts(); }

function renderProducts() {
  const list = products.filter(p =>
    (activeCat === 'Semua' || p.category === activeCat) &&
    (p.name || '').toLowerCase().includes(query.toLowerCase())
  );
  $('productCount').textContent = `(${list.length})`;
  if (!list.length) {
    $('products').innerHTML = `<div class="col-span-full text-center py-16 text-sky-500">
      <div class="text-5xl mb-3">📦</div>
      <p class="text-sm font-semibold">Belum ada produk</p>
      <p class="text-xs mt-1">Tambahkan lewat panel admin ⚙️</p>
    </div>`;
    return;
  }
  $('products').innerHTML = list.map(p => {
    const qty = cart[p.id] || 0;
    const stock = Number(p.stock_qty ?? 0);
    const isTracked = p.track_stock === true;
    const isOut = isTracked && stock <= 0;
    const isLow = isTracked && stock > 0 && stock <= (Number(p.low_stock_threshold) || 5);
    const badge = isOut ? '<span class="product-out-badge">HABIS</span>'
      : isLow ? `<span class="product-low-badge">SISA ${stock}</span>` : '';
    return `<div class="product-card ${isOut ? 'is-out' : ''}">
      <button class="product-share" onclick="event.stopPropagation();openShareProduct(${p.id})" title="Bagikan produk">📤</button>
      ${badge}
      ${imgTag(p.image_url, p.name, 'product-img')}
      <h3 class="product-name">${esc(p.name)}</h3>
      <p class="product-cat">${esc(p.category || 'Umum')}${isTracked ? ` • stok ${stock} ${esc(p.base_unit || 'pcs')}` : ''}</p>
      <div class="product-row">
        <span class="product-price">${fmt(p.price)}</span>
        ${isOut ? `<span style="font-size:10px;color:#dc2626;font-weight:700">Stok habis</span>`
          : qty > 0
            ? `<div class="qty-pill"><button onclick="dec(${p.id})" class="qty-btn">−</button><span class="qty-num">${qty}</span><button onclick="add(${p.id})" class="qty-btn" style="background:#0ea5e9;color:#fff">+</button></div>`
            : `<button onclick="add(${p.id})" class="qty-add">+</button>`}
      </div>
    </div>`;
  }).join('');
}

/* =========================================================
   CART ACTIONS
   ========================================================= */
function add(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;
  if (p.track_stock && Number(p.stock_qty) <= 0) return toast('❌ Stok habis');
  const current = cart[id] || 0;
  if (p.track_stock && current >= Number(p.stock_qty)) return toast(`⚠️ Maksimal ${p.stock_qty} ${p.base_unit || 'pcs'}`);
  cart[id] = current + 1;
  saveCart(); refreshAll();
  toast(`✓ ${p.name} ditambahkan`);
}
function dec(id) { if (!cart[id]) return; cart[id]--; if (cart[id] <= 0) delete cart[id]; saveCart(); refreshAll(); }
function removeItem(id) { delete cart[id]; saveCart(); refreshAll(); }
function refreshAll() { renderProducts(); renderCart(); updateBadges(); updateSummary(); }

function updateBadges() {
  const qty = cartQtyTotal(); const total = cartSubtotal();
  const badge = $('cartCount');
  if (qty > 0) { badge.textContent = qty; badge.classList.remove('hidden'); } else badge.classList.add('hidden');
  const fc = $('floatCart');
  const drawerOpen = $('cartDrawer').classList.contains('open');
  if (qty > 0 && !drawerOpen) {
    $('floatCount').textContent = `${qty} item`;
    $('floatTotal').textContent = fmt(total);
    fc.classList.remove('hidden');
  } else fc.classList.add('hidden');
}

/* =========================================================
   CART DRAWER
   ========================================================= */
function renderCart() {
  const items = cartItems(); const box = $('cartItems');
  $('cartItemCount').textContent = `${cartQtyTotal()} produk`;
  if (!items.length) {
    box.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-sky-400 py-16"><div class="text-6xl mb-3">🛒</div><p class="font-semibold text-sky-600">Keranjang masih kosong</p><p class="text-xs mt-1">Yuk pilih produk dulu</p></div>`;
  } else {
    box.innerHTML = items.map(i => `<div class="glass rounded-2xl p-3 flex items-center gap-3">
      ${imgTag(i.image_url, i.name, '', 'width:48px;height:48px;object-fit:cover;border-radius:10px;flex-shrink:0')}
      <div class="flex-1 min-w-0"><p class="font-semibold text-sky-900 text-sm truncate">${esc(i.name)}</p><p class="text-xs text-sky-600">${fmt(i.price)}</p></div>
      <div class="flex items-center gap-1.5"><button onclick="dec(${i.id})" class="qty-btn" style="width:28px;height:28px">−</button><span class="text-sm font-bold text-sky-900" style="width:20px;text-align:center">${i.qty}</span><button onclick="add(${i.id})" class="qty-btn" style="width:28px;height:28px;background:#0ea5e9;color:#fff">+</button></div>
      <div class="text-right" style="width:80px;flex-shrink:0"><p class="font-bold text-sky-900 text-sm">${fmt(i.price * i.qty)}</p><button onclick="removeItem(${i.id})" class="text-[10px] text-rose-500 hover:underline" style="background:none;border:none;cursor:pointer">Hapus</button></div>
    </div>`).join('');
  }
  $('cartSubtotal').textContent = fmt(cartSubtotal());
  $('cartShipping').textContent = items.length ? fmt(ONGKIR) : 'Rp 0';
  $('btnCheckout').disabled = !items.length;
}
function openCart() { $('cartOverlay').classList.remove('hidden'); $('cartDrawer').classList.add('open'); $('cartDrawer').setAttribute('aria-hidden', 'false'); $('floatCart').classList.add('hidden'); renderCart(); }
function closeCart() { $('cartOverlay').classList.add('hidden'); $('cartDrawer').classList.remove('open'); $('cartDrawer').setAttribute('aria-hidden', 'true'); updateBadges(); }

/* =========================================================
   CHECKOUT
   ========================================================= */
function openCheckout() {
  if (!cartItems().length) return;
  closeCart();
  renderOrderSummary();
  const vSection = $('memberVoucherSection');
  if (vSection) { if (window.memberToken) vSection.classList.remove('hidden'); else vSection.classList.add('hidden'); }
  $('checkoutOverlay').classList.add('show');
  setTimeout(() => { const el = $('checkoutForm').elements.nama; if (el) el.focus(); }, 250);
}
function closeCheckout() { $('checkoutOverlay').classList.remove('show'); updateBadges(); }

function renderOrderSummary() {
  const items = cartItems(); const sub = cartSubtotal();
  $('orderSummary').innerHTML = `<p class="font-semibold text-sky-800 mb-1.5">🧾 Ringkasan (${items.length} produk)</p>
    ${items.map(i => `<div class="flex justify-between text-xs text-sky-700"><span class="truncate pr-2">${i.qty}× ${esc(i.name)}</span><span class="font-semibold text-sky-900 whitespace-nowrap">${fmt(i.price * i.qty)}</span></div>`).join('')}
    <div class="border-t border-sky-200/60 mt-1.5 pt-1.5 flex justify-between font-bold text-sky-900"><span>Subtotal</span><span>${fmt(sub)}</span></div>`;
  updateSummary();
}
function updateSummary() {
  const sub = cartSubtotal();
  const metode = $('checkoutForm')?.elements?.metode?.value || 'Diantar';
  const ship = (metode === 'Diantar' && sub > 0) ? ONGKIR : 0;
  if ($('sumSubtotal')) { $('sumSubtotal').textContent = fmt(sub); $('sumShipping').textContent = fmt(ship); $('sumTotal').textContent = fmt(sub + ship); }
}
document.addEventListener('change', e => { if (e.target && e.target.name === 'metode') updateSummary(); });

function gatherOrder() {
  const form = $('checkoutForm');
  if (!form.reportValidity()) return null;
  const E = form.elements;
  const items = cartItems().map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, unit: i.base_unit || 'pcs' }));
  if (!items.length) { toast('Keranjang kosong'); return null; }
  const metode = E.metode.value;
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const shipping = metode === 'Diantar' ? ONGKIR : 0;
  const now = new Date();
  const ymd = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
  const id = 'INV' + ymd + '-' + String(now.getTime()).slice(-5);
  return {
    id, date: now.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }),
    items, subtotal, shipping, total: subtotal + shipping,
    customer: { name: E.nama.value.trim(), phone: E.hp.value.trim(), address: E.alamat.value.trim(), method: metode, payment: E.bayar.value, notes: E.catatan.value.trim() }
  };
}

function buildWAMessage(o, memberInfo) {
  let m = `*PESANAN BARU - ${STORE.name}*\n━━━━━━━━━━━━━━━━━━━\n`;
  m += `No. Pesanan : *${o.id}*\nTanggal     : ${o.date}\n\n`;
  m += `*DATA PELANGGAN*\nNama     : ${o.customer.name}\nNo. HP   : ${o.customer.phone}\nAlamat   : ${o.customer.address}\nMetode   : ${o.customer.method}\nBayar    : ${o.customer.payment}\n`;
  if (o.customer.notes) m += `Catatan  : ${o.customer.notes}\n`;
  m += `\n*DETAIL PESANAN*\n`;
  o.items.forEach((it, i) => { m += `${i + 1}. ${it.name}\n   ${it.qty} x ${fmt(it.price)} = ${fmt(it.qty * it.price)}\n`; });
  m += `\n━━━━━━━━━━━━━━━━━━━\nSubtotal : ${fmt(o.subtotal)}\n`;
  if (memberInfo && memberInfo.total_discount > 0) m += `Diskon   : -${fmt(memberInfo.total_discount)}\n`;
  m += `Ongkir   : ${fmt(o.shipping)}\n*TOTAL    : ${fmt(o.total)}*\n`;
  if (memberInfo && memberInfo.points_earned > 0) m += `Poin     : +${memberInfo.points_earned}\n`;
  m += `━━━━━━━━━━━━━━━━━━━\n\nMohon konfirmasi pesanan saya ya 🙏\nTerima kasih!`;
  return m;
}

async function submitOrder(e) {
  e.preventDefault();
  const order = gatherOrder();
  if (!order) return;
  const btn = $('btnSubmitOrder');
  const originalText = btn.textContent;
  btn.disabled = true; btn.textContent = '⏳ Memproses...';
  try {
    let memberInfo = null;
    if (window.memberToken && typeof submitOrderWithMember === 'function') {
      const voucherCode = document.getElementById('voucherCode')?.value?.trim() || null;
      const res = await submitOrderWithMember(order, voucherCode);
      memberInfo = res.summary;
      order.total = res.order.total;
      if (memberInfo.total_discount > 0) toast(`✓ Diskon -${fmt(memberInfo.total_discount)} • +${memberInfo.points_earned} poin`);
    } else {
      await supabaseClient.from('orders').insert({ id: order.id, customer: order.customer, items: order.items, total: order.total });
    }
    lastOrder = { ...order, memberInfo };
    $('printArea').innerHTML = buildReceiptHTML(order, memberInfo);
    const url = `https://wa.me/${STORE.wa}?text=${encodeURIComponent(buildWAMessage(order, memberInfo))}`;
    const win = window.open(url, '_blank');
    if (!win) toast('⚠️ Popup diblokir — izinkan popup untuk kirim WA');
    closeCheckout(); showSuccess(order);
    if (window.memberToken && typeof loadMemberDashboard === 'function') setTimeout(() => loadMemberDashboard(), 500);
    if (typeof loadStockProducts === 'function' && adminPassword) setTimeout(() => loadStockProducts(), 800);
  } catch (err) {
    console.error(err); toast('❌ ' + (err.message || 'Gagal memproses order'));
  } finally { btn.disabled = false; btn.textContent = originalText; }
}

function printOnly() {
  const order = gatherOrder();
  if (!order) return;
  lastOrder = { ...order, memberInfo: null };
  $('printArea').innerHTML = buildReceiptHTML(order, null);
  toast('Menyiapkan nota...');
  setTimeout(() => window.print(), 250);
}

function buildReceiptHTML(o, memberInfo) {
  const line = `<div class="rc-line"></div>`;
  const row = (l, r, style = '') => `<div class="rc-row" style="${style}"><span>${l}</span><span>${r}</span></div>`;
  const itemsHtml = o.items.map(it => `<div style="margin-top:3px">${esc(it.name)}</div>${row(`&nbsp;&nbsp;${it.qty} x ${fmt(it.price)}`, fmt(it.qty * it.price))}`).join('');
  return `
    <div style="text-align:center;font-weight:bold;font-size:13px">${esc(STORE.name)}</div>
    <div style="text-align:center;font-size:9.5px">${esc(STORE.address)}</div>
    <div style="text-align:center;font-size:9.5px">${esc(STORE.city)}</div>
    <div style="text-align:center;font-size:9.5px">Telp/WA: ${esc(STORE.phone)}</div>
    ${line}${row('No. Nota', o.id)}${row('Tanggal', o.date)}${row('Kasir', 'Self-Order')}${line}
    ${row('Pelanggan', esc(o.customer.name))}${row('No. HP', esc(o.customer.phone))}${row('Metode', esc(o.customer.method))}${row('Bayar', esc(o.customer.payment))}
    ${line}<div style="font-weight:bold;font-size:10.5px;margin-bottom:2px">ITEM PESANAN</div>${itemsHtml}${line}
    ${row('Subtotal', fmt(o.subtotal))}
    ${memberInfo && memberInfo.total_discount > 0 ? row('Diskon Member', `-${fmt(memberInfo.total_discount)}`) : ''}
    ${row('Ongkir', fmt(o.shipping))}
    ${row('TOTAL', `<b>${fmt(o.total)}</b>`, 'font-size:12.5px;font-weight:bold')}
    ${memberInfo && memberInfo.points_earned > 0 ? `${line}${row('Poin Didapat', `+${memberInfo.points_earned}`)}` : ''}
    ${line}<div style="font-size:9.5px;text-align:center;margin-top:2px"><b>Alamat Kirim:</b><br>${esc(o.customer.address)}</div>
    ${o.customer.notes ? `<div style="font-size:9.5px;text-align:center;margin-top:3px"><i>Catatan: ${esc(o.customer.notes)}</i></div>` : ''}
    ${line}<div style="text-align:center;font-size:10.5px;margin-top:3px">Terima kasih 🙏</div>
    <div style="height:8mm"></div>`;
}

function showSuccess(order) { $('successId').textContent = order.id; $('successTotal').textContent = fmt(order.total); $('successOverlay').classList.add('show'); }
function printReceipt() { if (!lastOrder) return; $('printArea').innerHTML = buildReceiptHTML(lastOrder, lastOrder.memberInfo); setTimeout(() => window.print(), 150); }
function finishOrder() { $('successOverlay').classList.remove('show'); cart = {}; saveCart(); lastOrder = null; $('checkoutForm').reset(); refreshAll(); toast('Terima kasih! 🙏'); }

/* =========================================================
   SHARE
   ========================================================= */
function getBaseUrl() { return `${location.origin}${location.pathname}`; }
function getProductShareUrl(id) { return `${getBaseUrl()}?produk=${encodeURIComponent(id)}`; }
function getPromoShareUrl() { return `${getBaseUrl()}?promo=1`; }
function buildProductShareText(p) { return `🛒 *${p.name}*\n💰 Harga: ${fmt(p.price)}\n🏪 ${STORE.name}\n\nBeli sekarang:\n${getProductShareUrl(p.id)}\n\nPesan via WhatsApp, bisa diantar! 🛵`; }
function buildPromoShareText() { return `🏪 *${STORE.name}*\n📍 ${STORE.address}, ${STORE.city}\n\nBelanja kebutuhan harian lebih mudah!\n✅ Pesan via WhatsApp\n✅ Diantar ke rumah\n✅ Harga terjangkau\n\nLihat katalog lengkap:\n${getPromoShareUrl()}`; }

function openShareProduct(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return toast('Produk tidak ditemukan');
  const url = getProductShareUrl(p.id);
  currentShareData = { title: p.name, text: `${p.name} - ${fmt(p.price)} di ${STORE.name}`, fullText: buildProductShareText(p), url };
  $('shareTitle').textContent = 'Bagikan Produk';
  $('shareSubtitle').textContent = 'Pilih platform untuk berbagi';
  $('sharePreview').innerHTML = `${imgTag(p.image_url, p.name, '', 'width:64px;height:64px;object-fit:cover;border-radius:12px;flex-shrink:0')}<div class="share-preview-info"><p class="share-preview-name">${esc(p.name)}</p><p class="share-preview-price">${fmt(p.price)}</p><p class="share-preview-store">🏪 ${esc(STORE.name)}</p></div>`;
  $('shareUrlBox').textContent = url;
  $('shareOverlay').classList.add('show');
}
function openSharePromo() {
  const url = getPromoShareUrl();
  currentShareData = { title: STORE.name, text: `${STORE.name} - Belanja kebutuhan harian`, fullText: buildPromoShareText(), url };
  $('shareTitle').textContent = 'Bagikan Toko';
  $('shareSubtitle').textContent = 'Ajak teman belanja di toko kami';
  $('sharePreview').innerHTML = `<div class="logo-badge" style="width:64px;height:64px;font-size:28px">🏪</div><div class="share-preview-info"><p class="share-preview-name">${esc(STORE.name)}</p><p class="share-preview-price">${products.length} produk tersedia</p><p class="share-preview-store">📍 ${esc(STORE.city)}</p></div>`;
  $('shareUrlBox').textContent = url;
  $('shareOverlay').classList.add('show');
}
function closeShare() { $('shareOverlay').classList.remove('show'); currentShareData = null; }
function shareWhatsApp() { if (currentShareData) openExternal(`https://wa.me/?text=${encodeURIComponent(currentShareData.fullText)}`); }
function shareFacebook() { if (currentShareData) openExternal(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentShareData.url)}&quote=${encodeURIComponent(currentShareData.text)}`); }
function shareTwitter() { if (currentShareData) openExternal(`https://twitter.com/intent/tweet?text=${encodeURIComponent(currentShareData.text)}&url=${encodeURIComponent(currentShareData.url)}`); }
function shareTelegram() { if (currentShareData) openExternal(`https://t.me/share/url?url=${encodeURIComponent(currentShareData.url)}&text=${encodeURIComponent(currentShareData.text)}`); }
async function nativeShare() { if (!currentShareData) return; if (!navigator.share) return toast('Browser tidak mendukung share'); try { await navigator.share({ title: currentShareData.title, text: currentShareData.fullText, url: currentShareData.url }); } catch (e) { if (e.name !== 'AbortError') console.warn(e); } }
async function copyShareLink() { if (!currentShareData) return; try { await navigator.clipboard.writeText(currentShareData.url); toast('✓ Link disalin'); } catch { toast('Gagal menyalin'); } }

function handleDeepLink() {
  const params = new URLSearchParams(location.search);
  const productId = params.get('produk');
  if (productId) { const p = products.find(x => String(x.id) === String(productId)); if (p) setTimeout(() => openShareProduct(productId), 350); else toast('Produk tidak ditemukan'); return; }
  if (params.get('promo') === '1') setTimeout(() => openSharePromo(), 350);
}

/* =========================================================
   ADMIN
   ========================================================= */
function openAdmin() {
  $('adminOverlay').classList.add('show');
  if (adminPassword) { $('adminLogin').classList.add('hidden'); $('adminForm').classList.remove('hidden'); adminTab('add'); }
  else { $('adminLogin').classList.remove('hidden'); $('adminForm').classList.add('hidden'); setTimeout(() => $('adminPw').focus(), 200); }
  $('adminStatus').textContent = '';
}
function closeAdmin() { $('adminOverlay').classList.remove('show'); }
function loginAdmin() {
  const pw = $('adminPw').value.trim();
  if (!pw) return toast('Password wajib diisi');
  adminPassword = pw;
  sessionStorage.setItem('admin_pw', pw);
  $('adminPw').value = '';
  $('adminLogin').classList.add('hidden');
  $('adminForm').classList.remove('hidden');
  adminTab('add');
  toast('Login berhasil ✓');
  if (typeof loadPosSettings === 'function') loadPosSettings();
}
function logoutAdmin() {
  adminPassword = null;
  sessionStorage.removeItem('admin_pw');
  $('adminLogin').classList.remove('hidden');
  $('adminForm').classList.add('hidden');
  toast('Logout dari admin');
}

function adminTab(tab) {
  ['add', 'list', 'orders', 'members', 'pos', 'analytics', 'stock', 'settings'].forEach(t => {
    const pane = $('pane-' + t);
    const btn = $('tab-' + t);
    if (pane) pane.classList.toggle('hidden', t !== tab);
    if (btn) btn.classList.toggle('active', t === tab);
  });
  if (tab === 'list') renderAdminProducts();
  if (tab === 'orders') loadOrders();
  if (tab === 'members' && typeof loadAdminMembers === 'function') loadAdminMembers();
  if (tab === 'analytics' && typeof loadAdminAnalytics === 'function') loadAdminAnalytics();
  if (tab === 'stock' && typeof initStockTab === 'function') initStockTab();
  if (tab === 'pos' && typeof renderPosProducts === 'function') {
    if (typeof stockProducts !== 'undefined' && !stockProducts.length && typeof loadStockProducts === 'function') loadStockProducts();
    else { renderPosProducts(); renderPosCart(); }
  }
  if (tab === 'settings') loadPosSettings();
}

function previewImage(e) {
  const file = e.target.files?.[0];
  const preview = $('imagePreview'); const placeholder = $('uploadPlaceholder'); const img = $('imagePreviewImg');
  if (!file) { preview.classList.add('hidden'); placeholder.classList.remove('hidden'); return; }
  if (!file.type.startsWith('image/')) { toast('File harus berupa gambar'); e.target.value = ''; return; }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) { toast(`Foto maksimal ${MAX_IMAGE_MB}MB`); e.target.value = ''; return; }
  const reader = new FileReader();
  reader.onload = ev => { img.src = ev.target.result; preview.classList.remove('hidden'); placeholder.classList.add('hidden'); };
  reader.readAsDataURL(file);
}
function clearImage(e) { e.preventDefault(); e.stopPropagation(); $('newImage').value = ''; $('imagePreview').classList.add('hidden'); $('uploadPlaceholder').classList.remove('hidden'); $('imagePreviewImg').src = ''; }

async function addProduct() {
  const name = $('newName').value.trim();
  const price = Number($('newPrice').value);
  const category = $('newCategory').value.trim() || 'Sembako';
  const file = $('newImage').files?.[0];
  const status = $('adminStatus'); const btn = $('btnAddProduct');
  if (!name || !price) return toast('Nama & harga wajib diisi');
  if (!file) return toast('Pilih foto produk dulu');
  if (!adminPassword) return toast('Silakan login dulu');
  btn.disabled = true; status.textContent = '⏳ Mengunggah foto...';
  try {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('price', String(price));
    formData.append('category', category);
    formData.append('adminPassword', adminPassword);
    formData.append('image', file);
    formData.append('stock_qty', String(Number($('newStock')?.value) || 0));
    formData.append('low_stock_threshold', String(Number($('newLowStock')?.value) || 5));
    formData.append('base_unit', $('newBaseUnit')?.value.trim() || 'pcs');
    formData.append('sku', $('newSku')?.value.trim() || '');
    formData.append('cost_price', String(Number($('newCost')?.value) || 0));
    formData.append('wholesale_price', String(Number($('newWholesale')?.value) || 0));
    formData.append('wholesale_min_qty', String(Number($('newWholesaleMin')?.value) || 0));
    formData.append('track_stock', $('newTrackStock')?.checked ? 'true' : 'false');
    formData.append('has_batch', $('newHasBatch')?.checked ? 'true' : 'false');

    const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_ADD_PRODUCT, { body: formData });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    status.textContent = '✅ Produk berhasil ditambahkan!';
    ['newName','newPrice','newCategory','newSku','newCost','newWholesale','newWholesaleMin'].forEach(id => { const el = $(id); if (el) el.value = ''; });
    if ($('newStock')) $('newStock').value = '0';
    if ($('newLowStock')) $('newLowStock').value = '5';
    if ($('newBaseUnit')) $('newBaseUnit').value = 'pcs';
    if ($('newHasBatch')) $('newHasBatch').checked = false;
    if ($('newTrackStock')) $('newTrackStock').checked = true;
    $('newImage').value = '';
    $('imagePreview').classList.add('hidden');
    $('uploadPlaceholder').classList.remove('hidden');
    $('imagePreviewImg').src = '';
    await loadProducts();
    renderAdminProducts();
    if (typeof loadStockProducts === 'function') loadStockProducts();
    toast('Produk baru ditambahkan ✓');
  } catch (err) {
    console.error(err); status.textContent = '❌ ' + (err.message || 'Gagal'); toast('Gagal menambahkan produk');
  } finally { btn.disabled = false; }
}

function renderAdminProducts() {
  const box = $('adminProducts');
  if (!products.length) { box.innerHTML = `<p class="text-center text-sky-500 py-8 text-sm">Belum ada produk</p>`; return; }
  box.innerHTML = products.map(p => `<div class="glass rounded-xl p-2 flex items-center gap-2">
    ${imgTag(p.image_url, p.name, '', 'width:44px;height:44px;object-fit:cover;border-radius:8px;flex-shrink:0')}
    <div class="flex-1 min-w-0"><p class="text-sm font-semibold text-sky-900 truncate">${esc(p.name)}</p><p class="text-xs text-sky-600">${fmt(p.price)} • ${esc(p.category || 'Umum')}</p></div>
    <button onclick="deleteProduct(${p.id})" style="background:#f43f5e;border:none;cursor:pointer;color:#fff;padding:4px 8px;border-radius:8px;font-size:12px;font-weight:600">🗑</button>
  </div>`).join('');
}

async function deleteProduct(id) {
  if (!confirm('Yakin hapus produk ini?')) return;
  if (!adminPassword) return toast('Silakan login dulu');
  try {
    const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_DELETE_PRODUCT, { body: { id, adminPassword } });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    toast('Produk dihapus');
    await loadProducts(); renderAdminProducts();
    if (typeof loadStockProducts === 'function') loadStockProducts();
  } catch (err) { toast('Gagal hapus: ' + (err.message || 'error')); }
}

async function loadOrders() {
  if (!adminPassword) return toast('Silakan login dulu');
  const box = $('adminOrders');
  box.innerHTML = `<p class="text-center text-sky-500 py-4 text-sm">Memuat pesanan...</p>`;
  try {
    const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_LIST_ORDERS, { body: { adminPassword } });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    const orders = data?.orders || [];
    if (!orders.length) { box.innerHTML = `<p class="text-center text-sky-500 py-8 text-sm">Belum ada pesanan</p>`; return; }
    box.innerHTML = orders.map(o => `<div class="glass rounded-xl p-3">
      <div class="flex justify-between items-start mb-1"><div><p class="text-xs font-bold text-sky-900">${esc(o.id)}</p><p class="text-[10px] text-sky-600">${new Date(o.created_at).toLocaleString('id-ID')}</p></div><span class="text-xs font-bold text-sky-900">${fmt(o.total)}</span></div>
      <p class="text-xs text-sky-800 font-semibold truncate">${esc(o.customer?.name || '-')}</p>
      <p class="text-[11px] text-sky-600 truncate">${esc(o.customer?.phone || '-')} • ${esc(o.customer?.method || '-')}</p>
      <p class="text-[11px] text-sky-600 mt-1">${(o.items || []).length} produk • ${esc(o.customer?.payment || '-')}</p>
    </div>`).join('');
  } catch (err) { box.innerHTML = `<p class="text-center text-rose-500 py-4 text-sm">Gagal: ${esc(err.message)}</p>`; }
}

/* =========================================================
   MODERN BUTTONS
   ========================================================= */
async function handleRefresh() {
  const btn = $('btnRefreshProducts');
  if (!btn || btn.disabled) return;
  btn.disabled = true;
  btn.classList.add('is-loading');
  try { await loadProducts(true); }
  finally { btn.classList.remove('is-loading'); btn.disabled = false; }
}
function updateClearBtnVisibility() {
  const btn = $('btnClearSearch');
  if (!btn) return;
  if (query.trim()) btn.classList.remove('is-hidden');
  else btn.classList.add('is-hidden');
}

/* =========================================================
   SEARCH
   ========================================================= */
function initSearch() {
  $('search').addEventListener('input', e => {
    query = e.target.value;
    updateClearBtnVisibility();
    renderProducts();
  });
  updateClearBtnVisibility();
}
function clearSearch() {
  $('search').value = ''; query = ''; activeCat = 'Semua';
  updateClearBtnVisibility(); renderCategories(); renderProducts();
  const input = $('search');
  input.focus();
  input.classList.add('search-focus-anim');
  setTimeout(() => input.classList.remove('search-focus-anim'), 400);
}

/* =========================================================
   POS OFFLINE SETTINGS
   ========================================================= */
async function loadPosSettings() {
  try {
    const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_POS_OFFLINE, { body: { action: 'get-status' } });
    if (error) throw error;
    posOfflineConfig = data || { enabled: false };
    renderPosSettings();
  } catch (err) {
    const el = $('posSettingsStatus');
    if (el) el.textContent = 'Gagal cek status: ' + err.message;
  }
}
function renderPosSettings() {
  const el = $('posSettingsStatus');
  if (!el) return;
  if (posOfflineConfig.enabled) {
    el.innerHTML = `✅ <b>POS Offline AKTIF</b><br><small>Device ID: ${esc(posOfflineConfig.device_id || '-')}</small>`;
    el.style.background = '#dcfce7';
    el.style.color = '#15803d';
  } else {
    el.innerHTML = `⛔ <b>POS Offline NONAKTIF</b>`;
    el.style.background = '#fee2e2';
    el.style.color = '#991b1b';
  }
}
async function togglePosOffline() {
  if (!adminPassword) return toast('Login admin dulu');
  const wantEnabled = !posOfflineConfig.enabled;
  const msg = wantEnabled
    ? 'Aktifkan POS Offline?\n\nPastikan Anda sudah set PIN kasir. Kasir akan membuka halaman pos-offline.html di device ini.'
    : 'Nonaktifkan POS Offline?\n\nKasir tidak akan bisa mengakses halaman POS.';
  if (!confirm(msg)) return;
  try {
    const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_POS_OFFLINE, {
      body: { action: 'toggle', adminPassword, enabled: wantEnabled }
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    posOfflineConfig = { enabled: data.enabled, device_id: data.device_id };
    renderPosSettings();
    toast(wantEnabled ? '✓ POS Offline diaktifkan' : '✓ POS Offline dinonaktifkan');
    if (wantEnabled) {
      setTimeout(() => {
        if (confirm('Buka halaman POS sekarang?')) window.open('pos-offline.html', '_blank');
      }, 500);
    }
  } catch (err) { toast('❌ ' + err.message); }
}

/* =========================================================
   ADMIN — SET PIN KASIR (via modal, FIXED)
   ========================================================= */
function setPosPin() {
  if (!adminPassword) return toast('Login admin dulu');
  if (!$('pinModal')) return toast('❌ Modal PIN tidak ditemukan di HTML');
  $('newPinInput').value = '';
  $('confirmPinInput').value = '';
  $('pinModalStatus').textContent = '';
  $('pinModalStatus').style.color = '';
  $('pinModal').classList.add('show');
  setTimeout(() => $('newPinInput').focus(), 250);
}

function closePinModal() {
  $('pinModal').classList.remove('show');
}

async function confirmSetPin() {
  const pin1 = $('newPinInput').value.trim();
  const pin2 = $('confirmPinInput').value.trim();
  const status = $('pinModalStatus');
  const btn = $('btnConfirmPin');

  status.style.color = '#dc2626';
  status.textContent = '';

  if (!pin1) { status.textContent = 'PIN wajib diisi'; return; }
  if (!/^\d{4,8}$/.test(pin1)) { status.textContent = 'PIN harus 4-8 digit angka'; return; }
  if (pin1 !== pin2) { status.textContent = 'PIN tidak sama'; return; }
  if (!adminPassword) { status.textContent = 'Sesi admin berakhir, login ulang'; return; }

  btn.disabled = true;
  const orig = btn.textContent;
  btn.textContent = '⏳ Menyimpan...';
  status.style.color = '#0369a1';
  status.textContent = 'Mengirim ke server...';

  try {
    console.log('[set-pin] invoking pos-offline action=set-pin');
    const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_POS_OFFLINE, {
      body: { action: 'set-pin', adminPassword, pin: pin1 }
    });
    console.log('[set-pin] response:', { data, error });

    if (error) {
      throw new Error(error.message || 'Gagal menghubungi server. Pastikan Edge Function "pos-offline" sudah di-deploy.');
    }
    if (data?.error) {
      throw new Error(data.error + (data.hint ? ' — ' + data.hint : ''));
    }
    if (!data?.ok || !data?.pin_hash) {
      throw new Error('Server tidak mengembalikan konfirmasi PIN. Cek logs Edge Function.');
    }

    localStorage.setItem('pos_pin_hash', data.pin_hash);

    status.style.color = '#15803d';
    status.innerHTML = '✅ PIN berhasil disimpan!';
    toast('✓ PIN kasir diset');
    setTimeout(() => closePinModal(), 1200);
  } catch (err) {
    console.error('[set-pin] ERROR:', err);
    let msg = err.message || 'Gagal menyimpan PIN';
    status.style.color = '#dc2626';
    status.innerHTML = '❌ ' + esc(msg);

    const lower = msg.toLowerCase();
    if (lower.includes('failed to send') || lower.includes('failed to fetch') || lower.includes('networkerror')) {
      status.innerHTML += '<br><small style="color:#0369a1">💡 Edge Function belum di-deploy? Jalankan:<br><code style="font-size:9px">supabase functions deploy pos-offline --no-verify-jwt</code></small>';
    } else if (lower.includes('column') && lower.includes('does not exist')) {
      status.innerHTML += '<br><small style="color:#0369a1">💡 Jalankan <code>pos-offline-schema.sql</code> di SQL Editor Supabase.</small>';
    } else if (lower.includes('unauthorized')) {
      status.innerHTML += '<br><small style="color:#0369a1">💡 Password admin salah. Logout & login ulang.</small>';
    }
  } finally {
    btn.disabled = false;
    btn.textContent = orig;
  }
}

function openPosOfflinePage() { window.open('pos-offline.html', '_blank'); }

/* =========================================================
   INIT
   ========================================================= */
(async function init() {
  loadCart();
  initSearch();
  $('storeName').textContent = titleCase(STORE.name);
  await loadProducts();
  handleDeepLink();
})();
