/* =========================================================
   ADMIN MEMBER / POS / ANALYTICS
   Tidak mendeklarasikan $ (ambil dari app.js)
   ========================================================= */
function _esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function _fmtRp(n) { return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID'); }

async function adminMemberApi(action, payload = {}) {
  const client = getClient();
  const { data, error } = await client.functions.invoke(EDGE_FN_ADMIN_MEMBER, {
    body: { action, adminPassword, ...payload }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

async function loadAdminMembers() {
  const box = $('adminMembers');
  box.innerHTML = '<p class="text-center py-4 text-sky-500 text-sm">Memuat...</p>';
  const search = $('memberSearch')?.value || '';
  const tier = $('memberTierFilter')?.value || 'Semua';
  const status = $('memberStatusFilter')?.value || 'Semua';
  try {
    const res = await adminMemberApi('list', { search, tier, status });
    const members = res.members || [];
    if (!members.length) { box.innerHTML = '<p class="text-center text-sky-500 py-8 text-sm">Belum ada member</p>'; return; }
    box.innerHTML = members.map(m => `<div class="glass rounded-xl p-2 flex items-center gap-2">
      <div class="member-tier-badge tier-${_esc(m.tier.toLowerCase())}">${_esc(m.tier.charAt(0))}</div>
      <div class="flex-1 min-w-0">
        <p class="text-sm font-semibold text-sky-900 truncate">${_esc(m.name)}</p>
        <p class="text-[11px] text-sky-600">${_esc(m.phone)} • ${_esc(m.member_code)}</p>
        <p class="text-[10px] text-sky-500">${m.points_balance} poin • ${_fmtRp(m.total_spend)}</p>
      </div>
      <button onclick="viewAdminMember(${m.id})" style="background:#0ea5e9;color:#fff;border:none;padding:4px 10px;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer">👁</button>
    </div>`).join('');
  } catch (err) {
    box.innerHTML = `<p class="text-center text-rose-500 py-4 text-sm">Gagal: ${_esc(err.message)}</p>`;
  }
}

async function viewAdminMember(id) {
  const box = $('adminMembers');
  box.innerHTML = '<p class="text-center py-4 text-sky-500 text-sm">Memuat detail...</p>';
  try {
    const res = await adminMemberApi('detail', { member_id: id });
    const m = res.member;
    box.innerHTML = `<button onclick="loadAdminMembers()" class="btn-secondary w-full mb-2" style="flex:none;padding:8px">← Kembali</button>
      <div class="glass rounded-xl p-3 mb-2">
        <p class="font-bold text-sky-900">${_esc(m.name)}</p>
        <p class="text-xs text-sky-600">${_esc(m.phone)} • ${_esc(m.member_code)}</p>
        <p class="text-xs text-sky-600">${_esc(m.tier)} • ${m.total_transactions} transaksi • ${_fmtRp(m.total_spend)}</p>
        <p class="text-xs text-sky-600">Poin: ${m.points_balance} • Stamp: ${m.stamps_balance}</p>
      </div>
      <div class="flex gap-1 mb-2">
        <button onclick="adminAdjustPoints(${m.id})" class="btn-secondary" style="flex:1;padding:8px;font-size:11px">⚡ Poin</button>
        <button onclick="adminIssueVoucher(${m.id})" class="btn-secondary" style="flex:1;padding:8px;font-size:11px">🎁 Voucher</button>
        <button onclick="adminEditNotes(${m.id})" class="btn-secondary" style="flex:1;padding:8px;font-size:11px">📝 Catatan</button>
      </div>
      <p class="text-xs font-bold text-sky-800 mt-3 mb-1">Voucher (${res.vouchers.length})</p>
      ${res.vouchers.map(v => `<div class="glass rounded-lg p-2 mb-1 text-xs">
        <div class="flex justify-between"><span class="font-semibold">${_esc(v.code)}</span><span class="${v.status === 'active' ? 'text-emerald-600' : 'text-slate-400'}">${_esc(v.status)}</span></div>
        <p class="text-[10px] text-sky-600">${_esc(v.description || '-')}</p>
      </div>`).join('') || '<p class="text-xs text-sky-500 text-center">Tidak ada voucher</p>'}
      <p class="text-xs font-bold text-sky-800 mt-3 mb-1">Transaksi (${res.orders.length})</p>
      ${res.orders.map(o => `<div class="glass rounded-lg p-2 mb-1 text-xs">
        <div class="flex justify-between"><span>${_esc(o.id)}</span><span class="font-bold">${_fmtRp(o.total)}</span></div>
        <p class="text-[10px] text-sky-500">${new Date(o.created_at).toLocaleString('id-ID')} • +${o.points_earned || 0} poin</p>
      </div>`).join('') || '<p class="text-xs text-sky-500 text-center">Belum ada transaksi</p>'}`;
  } catch (err) {
    box.innerHTML = `<p class="text-center text-rose-500 py-4 text-sm">Gagal: ${_esc(err.message)}</p>`;
  }
}

async function adminAdjustPoints(memberId) {
  const amt = prompt('Jumlah poin (positif tambah, negatif kurang):', '50');
  if (amt === null) return;
  const desc = prompt('Keterangan:', 'Bonus admin') || 'Penyesuaian admin';
  try {
    await adminMemberApi('adjust-points', { member_id: memberId, amount: Number(amt), description: desc });
    toast('✓ Poin diperbarui');
    viewAdminMember(memberId);
  } catch (err) { toast('❌ ' + err.message); }
}

async function adminIssueVoucher(memberId) {
  const val = prompt('Nilai voucher (Rp):', '25000');
  if (val === null) return;
  const days = prompt('Berlaku (hari):', '30') || '30';
  try {
    const res = await adminMemberApi('issue-voucher', {
      member_id: memberId, type: 'fixed', value: Number(val),
      description: `Voucher Rp ${Number(val).toLocaleString('id-ID')}`,
      expires_days: Number(days)
    });
    toast(`✓ Voucher ${res.code} dibuat`);
    viewAdminMember(memberId);
  } catch (err) { toast('❌ ' + err.message); }
}

async function adminEditNotes(memberId) {
  const notes = prompt('Catatan member:');
  if (notes === null) return;
  try {
    await adminMemberApi('update-notes', { member_id: memberId, notes });
    toast('✓ Catatan disimpan');
    viewAdminMember(memberId);
  } catch (err) { toast('❌ ' + err.message); }
}

/* ============ POS (ONLINE) ============ */
async function adminPosSubmit() {
  const phone = $('posPhone').value.trim();
  const total = Number($('posTotal').value);
  const voucher = $('posVoucher').value.trim();
  const status = $('posStatus');
  if (!phone || !total) return toast('HP & total wajib diisi');
  status.textContent = '⏳ Memproses...';
  try {
    const client = getClient();
    const { data, error } = await client.functions.invoke(EDGE_FN_ADMIN_POS, {
      body: { adminPassword, phone, total, voucher_code: voucher || null }
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    const s = data.summary;
    status.innerHTML = `✅ Transaksi ${_esc(data.order_id)}<br>
      Subtotal: ${_fmtRp(s.subtotal)}<br>
      Diskon: -${_fmtRp(s.total_discount)}<br>
      <b>Total: ${_fmtRp(s.final_total)}</b><br>
      +${s.points_earned} poin • Tier: ${_esc(s.new_tier)}${s.reward_issued ? '<br>🎁 Reward tercapai!' : ''}`;
    $('posPhone').value = ''; $('posTotal').value = ''; $('posVoucher').value = '';
    if (typeof loadStockProducts === 'function') await loadStockProducts();
    toast('✓ POS dicatat');
  } catch (err) {
    status.textContent = '❌ ' + err.message;
    toast('Gagal');
  }
}

/* ============ ANALYTICS ============ */
async function loadAdminAnalytics() {
  const box = $('adminAnalytics');
  box.innerHTML = '<p class="text-center py-4 text-sky-500 text-sm">Memuat laporan...</p>';
  try {
    const client = getClient();
    const { data, error } = await client.functions.invoke(EDGE_FN_ADMIN_ANALYTICS, {
      body: { adminPassword }
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    const m = data.members, r = data.revenue, v = data.vouchers;
    box.innerHTML = `
      <div class="grid grid-cols-2 gap-2 mb-3">
        <div class="stat-card"><p class="stat-label">Total Member</p><p class="stat-value">${m.total}</p></div>
        <div class="stat-card"><p class="stat-label">Aktif</p><p class="stat-value">${m.active}</p></div>
        <div class="stat-card"><p class="stat-label">Revenue 30hr</p><p class="stat-value">${_fmtRp(r.last_30_days)}</p></div>
        <div class="stat-card"><p class="stat-label">Revenue Member</p><p class="stat-value">${_fmtRp(r.member_revenue)}</p></div>
      </div>
      <p class="text-xs font-bold text-sky-800 mb-1">🥇 Tier</p>
      <div class="glass rounded-xl p-2 mb-3 text-xs">
        🥈 Silver: ${m.tiers.Silver} • 🥇 Gold: ${m.tiers.Gold} • 💎 Platinum: ${m.tiers.Platinum}
      </div>
      <p class="text-xs font-bold text-sky-800 mb-1">📊 Segmentasi</p>
      <div class="glass rounded-xl p-2 mb-3 text-xs">
        🌱 New: ${m.segmentation.new} • 💚 Loyal: ${m.segmentation.loyal} • 🟡 Active: ${m.segmentation.active}
        <br>⚠️ At-risk: ${m.segmentation.at_risk} • 💤 Dormant: ${m.segmentation.dormant}
      </div>
      <p class="text-xs font-bold text-sky-800 mb-1">🎁 Voucher</p>
      <div class="glass rounded-xl p-2 mb-3 text-xs">
        Active: ${v.active} • Used: ${v.used} • Expired: ${v.expired}<br>
        Redemption rate: <b>${v.redemption_rate}%</b>
      </div>
      <p class="text-xs font-bold text-sky-800 mb-1">🏆 Produk Favorit</p>
      <div class="glass rounded-xl p-2 text-xs">
        ${data.top_products.slice(0, 5).map((p, i) => `<div class="flex justify-between py-1 border-b border-sky-100 last:border-0"><span>${i + 1}. ${_esc(p.name)}</span><span class="font-bold">${p.count}×</span></div>`).join('') || '<p class="text-center text-sky-500 py-2">Belum ada data</p>'}
      </div>`;
  } catch (err) {
    box.innerHTML = `<p class="text-center text-rose-500 py-4 text-sm">Gagal: ${_esc(err.message)}</p>`;
  }
}
