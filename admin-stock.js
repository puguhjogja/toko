/* =========================================================
   ADMIN STOCK MANAGEMENT
   ========================================================= */
let stockProducts = [];
let stockSettings = null;
let posCart = {};
let stockLoaded = false;

function _sEsc(s) { return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function _sFmt(n) { return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID'); }
function _sNum(n) { return Number(n) || 0; }

async function stockApi(action, payload = {}) {
  const client = getClient();
  const { data, error } = await client.functions.invoke(EDGE_FN_STOCK_MANAGE, {
    body: { action, adminPassword, ...payload }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

async function loadStockProducts() {
  const box = $('stockProductList');
  if (box) box.innerHTML = '<p class="text-center py-4 text-sky-500 text-sm">Memuat...</p>';
  try {
    const res = await stockApi('list');
    stockProducts = res.products || [];
    stockLoaded = true;
    renderStockProducts();
    updateStockAlerts();
    renderPosProducts();
  } catch (err) {
    if (box) box.innerHTML = `<p class="text-center text-rose-500 py-4 text-sm">Gagal: ${_sEsc(err.message)}</p>`;
  }
}

function renderStockProducts() {
  const box = $('stockProductList');
  if (!box) return;
  const search = ($('stockSearch')?.value || '').toLowerCase();
  const filter = $('stockFilter')?.value || 'Semua';
  let list = stockProducts;
  if (search) list = list.filter(p => (p.name || '').toLowerCase().includes(search) || (p.sku || '').toLowerCase().includes(search));
  if (filter === 'low') list = list.filter(p => p.track_stock && p.stock_qty <= p.low_stock_threshold);
  if (filter === 'out') list = list.filter(p => p.track_stock && p.stock_qty <= 0);
  if (filter === 'untracked') list = list.filter(p => !p.track_stock);
  if (!list.length) { box.innerHTML = '<p class="text-center text-sky-500 py-8 text-sm">Tidak ada produk</p>'; return; }
  box.innerHTML = list.map(p => {
    const isLow = p.track_stock && p.stock_qty > 0 && p.stock_qty <= p.low_stock_threshold;
    const isOut = p.track_stock && p.stock_qty <= 0;
    const badge = isOut ? '<span class="stock-badge stock-badge-out">HABIS</span>'
      : isLow ? '<span class="stock-badge stock-badge-low">MENIPIS</span>'
      : p.track_stock ? '<span class="stock-badge stock-badge-ok">OK</span>'
      : '<span class="stock-badge stock-badge-untracked">–</span>';
    const margin = _sNum(p.cost_price) > 0 ? Math.round(((_sNum(p.price) - _sNum(p.cost_price)) / _sNum(p.price)) * 100) : 0;
    return `<div class="stock-row">
      <div class="stock-row-main">
        <div class="stock-row-info">
          <div class="flex items-center gap-2 mb-1"><span class="stock-row-name">${_sEsc(p.name)}</span>${badge}</div>
          <div class="stock-row-meta">${p.sku ? `SKU: ${_sEsc(p.sku)} • ` : ''}${_sFmt(p.price)}${_sNum(p.cost_price) > 0 ? ` • HPP ${_sFmt(p.cost_price)} • margin ${margin}%` : ''}</div>
          <div class="stock-row-qty"><b>${p.track_stock ? p.stock_qty : '–'}</b> ${_sEsc(p.base_unit || 'pcs')}${p.track_stock ? ` • min ${p.low_stock_threshold}` : ' • <i>tidak dilacak</i>'}</div>
        </div>
        <div class="stock-row-actions">
          <button onclick="stockAdjust(${p.id}, 1)" class="stock-btn">+1</button>
          <button onclick="stockAdjust(${p.id}, -1)" class="stock-btn">−1</button>
          <button onclick="stockOpenAdjust(${p.id})" class="stock-btn">±</button>
          <button onclick="stockOpname(${p.id})" class="stock-btn">📋</button>
          <button onclick="stockReceive(${p.id})" class="stock-btn">📥</button>
          <button onclick="stockViewMovements(${p.id})" class="stock-btn">📜</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

async function updateStockAlerts() {
  const banner = $('stockAlertBanner');
  if (!banner) return;
  try {
    const res = await stockApi('low-stock');
    const low = res.products || [];
    if (low.length === 0) { banner.classList.add('hidden'); return; }
    banner.classList.remove('hidden');
    banner.innerHTML = `<div class="stock-alert-content">
      <span class="stock-alert-icon">⚠️</span>
      <div class="stock-alert-text"><b>${low.length} produk stok menipis!</b><span class="stock-alert-list">${low.slice(0, 3).map(p => _sEsc(p.name)).join(', ')}</span></div>
      <button onclick="adminTab('stock')" class="stock-alert-btn">Lihat</button>
    </div>`;
  } catch { banner.classList.add('hidden'); }
}

async function stockAdjust(productId, delta) {
  try {
    await stockApi('adjust', { product_id: productId, qty: delta, notes: `Quick ${delta > 0 ? '+' : ''}${delta}` });
    toast(`✓ Stok ${delta > 0 ? '+' : ''}${delta}`);
    await loadStockProducts();
  } catch (err) { toast('❌ ' + err.message); }
}

async function stockOpenAdjust(productId) {
  const p = stockProducts.find(x => x.id === productId);
  if (!p) return;
  const val = prompt(`Tambah/kurangi stok ${p.name} (${p.base_unit}).\nStok sekarang: ${p.stock_qty}`, '10');
  if (val === null) return;
  const qty = Number(val);
  if (!qty || isNaN(qty)) return toast('Angka tidak valid');
  const notes = prompt('Catatan:', qty > 0 ? 'Restock' : 'Koreksi') || '';
  try {
    await stockApi('adjust', { product_id: productId, qty, notes });
    toast('✓ Stok diperbarui');
    await loadStockProducts();
  } catch (err) { toast('❌ ' + err.message); }
}

async function stockOpname(productId) {
  const p = stockProducts.find(x => x.id === productId);
  if (!p) return;
  const val = prompt(`OPNAME — ${p.name}\nStok fisik aktual (${p.base_unit}):\nSistem: ${p.stock_qty}`, String(p.stock_qty));
  if (val === null) return;
  const qty = Number(val);
  if (isNaN(qty) || qty < 0) return toast('Angka tidak valid');
  try {
    const res = await stockApi('opname', { product_id: productId, qty_actual: qty, notes: 'Stock opname' });
    toast(`✓ Opname: ${res.qty_before} → ${res.qty_after}`);
    await loadStockProducts();
  } catch (err) { toast('❌ ' + err.message); }
}

async function stockReceive(productId) {
  const p = stockProducts.find(x => x.id === productId);
  if (!p) return;
  const qty = Number(prompt(`BARANG MASUK — ${p.name}\nJumlah masuk (${p.base_unit}):`, '10'));
  if (!qty || qty <= 0 || isNaN(qty)) return;
  const cost = Number(prompt('HPP per unit (opsional):', String(p.cost_price || 0))) || 0;
  let batch_code = null, expiry_date = null;
  if (p.has_batch) {
    batch_code = prompt('Kode batch (opsional):', '') || null;
    expiry_date = prompt('Kedaluwarsa YYYY-MM-DD (opsional):', '') || null;
  }
  try {
    await stockApi('receive', {
      product_id: productId, qty, cost_per_unit: cost,
      batch_code, expiry_date, notes: 'Barang masuk dari supplier'
    });
    toast('✓ Barang masuk dicatat');
    await loadStockProducts();
  } catch (err) { toast('❌ ' + err.message); }
}

async function stockViewMovements(productId) {
  const p = stockProducts.find(x => x.id === productId);
  try {
    const res = await stockApi('list-movements', { product_id: productId, limit: 30 });
    const moves = res.movements || [];
    if (!moves.length) return alert('Belum ada riwayat');
    const text = moves.map(m => {
      const sign = m.qty > 0 ? '+' : '';
      return `${new Date(m.created_at).toLocaleString('id-ID')}\n  ${sign}${m.qty} ${m.unit || ''} (${m.type}) — ${m.qty_before}→${m.qty_after}\n  ${m.notes || ''}`;
    }).join('\n\n');
    alert(`RIWAYAT — ${p.name}\n\n${text}`);
  } catch (err) { toast('❌ ' + err.message); }
}

async function loadStockAnalytics() {
  const box = $('stockAnalytics');
  if (!box) return;
  box.innerHTML = '<p class="text-center py-4 text-sky-500 text-sm">Memuat...</p>';
  try {
    const res = await stockApi('analytics');
    box.innerHTML = `
      <div class="grid grid-cols-2 gap-2 mb-3">
        <div class="stat-card"><p class="stat-label">Nilai Inventaris</p><p class="stat-value">${_sFmt(res.inventory_value)}</p></div>
        <div class="stat-card"><p class="stat-label">Nilai Jual</p><p class="stat-value">${_sFmt(res.retail_value)}</p></div>
        <div class="stat-card"><p class="stat-label">Potensi Profit</p><p class="stat-value">${_sFmt(res.potential_profit)}</p></div>
        <div class="stat-card"><p class="stat-label">Stok Menipis</p><p class="stat-value">${res.low_stock_count}</p></div>
      </div>
      <p class="text-xs font-bold text-sky-800 mb-1">🏆 Terlaris 30 hari</p>
      <div class="glass rounded-xl p-2 mb-3 text-xs">
        ${res.top_sold.slice(0, 5).map((p, i) => `<div class="flex justify-between py-1 border-b border-sky-100 last:border-0"><span>${i+1}. ${_sEsc(p.name)}</span><span class="font-bold">${p.qty}×</span></div>`).join('') || '<p class="text-center text-sky-500 py-2">Belum ada</p>'}
      </div>
      <p class="text-xs font-bold text-sky-800 mb-1">🐢 Slow Moving</p>
      <div class="glass rounded-xl p-2 mb-3 text-xs">
        ${res.slow_moving.slice(0, 5).map(p => `<div class="flex justify-between py-1 border-b border-sky-100 last:border-0"><span>${_sEsc(p.name)}</span><span>${p.stock_qty}</span></div>`).join('') || '<p class="text-center text-sky-500 py-2">Semua terjual</p>'}
      </div>
      <p class="text-xs font-bold text-sky-800 mb-1">💀 Dead Stock</p>
      <div class="glass rounded-xl p-2 text-xs">
        ${res.dead_stock.slice(0, 5).map(p => `<div class="flex justify-between py-1 border-b border-sky-100 last:border-0"><span>${_sEsc(p.name)}</span><span>${p.stock_qty}</span></div>`).join('') || '<p class="text-center text-sky-500 py-2">Tidak ada</p>'}
      </div>`;
  } catch (err) {
    box.innerHTML = `<p class="text-center text-rose-500 py-4 text-sm">Gagal: ${_sEsc(err.message)}</p>`;
  }
}

function renderPosProducts() {
  const box = $('posProductGrid');
  if (!box) return;
  const search = ($('posSearch')?.value || '').toLowerCase();
  let list = stockProducts.filter(p => !search || (p.name || '').toLowerCase().includes(search));
  if (!list.length) { box.innerHTML = '<p class="text-xs text-sky-500 text-center py-2">Tidak ada produk</p>'; return; }
  box.innerHTML = list.slice(0, 100).map(p => {
    const out = p.track_stock && p.stock_qty <= 0;
    return `<button onclick="posAddItem(${p.id})" ${out ? 'disabled' : ''} class="pos-product-btn ${out ? 'opacity-40' : ''}">
      <div class="pos-product-name">${_sEsc(p.name)}</div>
      <div class="pos-product-price">${_sFmt(p.price)}</div>
      ${p.track_stock ? `<div class="pos-product-stock">stok ${p.stock_qty}</div>` : ''}
    </button>`;
  }).join('');
}

function posAddItem(productId) {
  const p = stockProducts.find(x => x.id === productId);
  if (!p) return;
  const current = posCart[productId] || 0;
  if (p.track_stock && current >= p.stock_qty) return toast(`⚠️ Maks ${p.stock_qty}`);
  posCart[productId] = current + 1;
  renderPosCart();
}
function posRemoveItem(productId) { delete posCart[productId]; renderPosCart(); }
function posDecItem(productId) {
  if (!posCart[productId]) return;
  posCart[productId]--;
  if (posCart[productId] <= 0) delete posCart[productId];
  renderPosCart();
}

function renderPosCart() {
  const box = $('posCart'); if (!box) return;
  const entries = Object.entries(posCart);
  if (!entries.length) {
    box.innerHTML = '<p class="text-xs text-sky-500 text-center py-2">Belum ada item</p>';
    if ($('posTotal')) $('posTotal').value = '0';
    return;
  }
  let total = 0;
  box.innerHTML = entries.map(([id, qty]) => {
    const p = stockProducts.find(x => String(x.id) === id);
    if (!p) return '';
    total += p.price * qty;
    return `<div class="pos-cart-item">
      <span class="pos-cart-name">${_sEsc(p.name)}</span>
      <div class="pos-cart-qty">
        <button onclick="posDecItem(${p.id})" class="pos-qty-btn">−</button>
        <span>${qty}</span>
        <button onclick="posAddItem(${p.id})" class="pos-qty-btn">+</button>
      </div>
      <span class="pos-cart-sub">${_sFmt(p.price * qty)}</span>
      <button onclick="posRemoveItem(${p.id})" class="pos-remove-btn">✕</button>
    </div>`;
  }).join('');
  if ($('posTotal')) $('posTotal').value = total;
}

async function posSubmit() {
  const phone = $('posPhone')?.value.trim();
  const status = $('posStatus');
  const entries = Object.entries(posCart);
  if (!phone) return toast('HP member wajib');
  if (!entries.length) return toast('Pilih produk dulu');
  const items = entries.map(([id, qty]) => {
    const p = stockProducts.find(x => String(x.id) === id);
    return { id: Number(id), name: p?.name || '', price: p?.price || 0, qty };
  });
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const voucher = $('posVoucher')?.value.trim() || null;
  status.textContent = '⏳ Memproses...';
  try {
    const client = getClient();
    const { data, error } = await client.functions.invoke(EDGE_FN_ADMIN_POS, {
      body: { adminPassword, phone, items, total, voucher_code: voucher }
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    const s = data.summary;
    let msg = `✅ Transaksi ${_sEsc(data.order_id)}<br>Subtotal: ${_sFmt(s.subtotal)}<br>Diskon: -${_sFmt(s.total_discount)}<br><b>Total: ${_sFmt(s.final_total)}</b><br>+${s.points_earned} poin • Tier: ${_sEsc(s.new_tier)}`;
    if (s.reward_issued) msg += '<br>🎁 Reward tercapai!';
    if (s.stock_warnings?.length) msg += `<br>⚠️ Stok: ${_sEsc(s.stock_warnings.join(', '))}`;
    status.innerHTML = msg;
    posCart = {}; renderPosCart();
    $('posPhone').value = ''; $('posVoucher').value = '';
    await loadStockProducts();
    toast('✓ POS dicatat');
  } catch (err) {
    status.textContent = '❌ ' + err.message;
    toast('Gagal');
  }
}

async function initStockTab() {
  if (!adminPassword) return;
  await loadStockProducts();
}
