/* =========================================================
   MEMBER — helper
   PENTING: File ini TIDAK mendeklarasikan:
   - $  (sudah global const di app.js)
   - esc (sudah global function di app.js)
   - toast (sudah global function di app.js)
   - fmt (sudah global const di app.js)
   
   Hanya mendeklarasikan fungsi/variabel unik:
   - fmtRp (formatter Rupiah khusus member)
   - state: currentMember, memberToken, memberSettings
   ========================================================= */

const fmtRp = n => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');

let currentMember = null;
let memberToken = localStorage.getItem('member_token') || null;
let memberSettings = null;
window.memberToken = memberToken;

/* ============ API ============ */
async function callMemberApi(action, payload = {}) {
  const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_MEMBER_API, {
    body: { action, token: memberToken, ...payload }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

async function callMemberAuth(action, payload = {}) {
  const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_MEMBER_AUTH, {
    body: { action, ...payload }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

/* ============ OPEN/CLOSE ============ */
function openMember() {
  $('memberOverlay').classList.add('show');
  if (memberToken) loadMemberDashboard();
  else showMemberLogin();
}

function closeMember() {
  $('memberOverlay').classList.remove('show');
}

function showMemberLogin() {
  $('memberLogin').classList.remove('hidden');
  $('memberRegister').classList.add('hidden');
  $('memberDashboard').classList.add('hidden');
}

function showMemberRegister() {
  $('memberLogin').classList.add('hidden');
  $('memberRegister').classList.remove('hidden');
  $('memberDashboard').classList.add('hidden');
}

/* ============ LOGIN / REGISTER ============ */
async function memberLogin() {
  const phone = $('loginPhone').value.trim();
  const pin = $('loginPin').value.trim();
  if (!phone || !pin) return toast('HP dan PIN wajib diisi');

  const btn = $('btnLogin');
  btn.disabled = true;
  btn.textContent = '⏳...';
  try {
    const res = await callMemberAuth('login', { phone, pin });
    memberToken = res.token;
    window.memberToken = memberToken;
    currentMember = res.member;
    localStorage.setItem('member_token', memberToken);
    toast('✓ Login berhasil');
    loadMemberDashboard();
    updateMemberBadge();
  } catch (err) {
    toast('❌ ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Masuk';
  }
}

async function memberRegister() {
  const name = $('regName').value.trim();
  const phone = $('regPhone').value.trim();
  const pin = $('regPin').value.trim();
  const birth = $('regBirth').value;
  const referral = $('regReferral').value.trim().toUpperCase();
  const consentPrivacy = $('regConsentPrivacy').checked;
  const consentMarketing = $('regConsentMarketing').checked;

  if (!name || !phone || !pin) return toast('Nama, HP, PIN wajib diisi');
  if (!consentPrivacy) return toast('Persetujuan privasi wajib dicentang');

  const btn = $('btnRegister');
  btn.disabled = true;
  btn.textContent = '⏳...';
  try {
    const res = await callMemberAuth('register', {
      name, phone, pin,
      birth_date: birth || null,
      referral_code: referral || null,
      consent_privacy: consentPrivacy,
      consent_marketing: consentMarketing
    });
    memberToken = res.token;
    window.memberToken = memberToken;
    currentMember = res.member;
    localStorage.setItem('member_token', memberToken);
    toast('✓ Registrasi berhasil');
    loadMemberDashboard();
    updateMemberBadge();
  } catch (err) {
    toast('❌ ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Daftar';
  }
}

function memberLogout() {
  if (!confirm('Keluar dari akun member?')) return;
  callMemberApi('logout').catch(() => {});
  memberToken = null;
  window.memberToken = null;
  currentMember = null;
  memberSettings = null;
  localStorage.removeItem('member_token');
  updateMemberBadge();
  closeMember();
  toast('Logout');
}

/* ============ DASHBOARD ============ */
async function loadMemberDashboard() {
  $('memberLogin').classList.add('hidden');
  $('memberRegister').classList.add('hidden');
  $('memberDashboard').classList.remove('hidden');
  $('memberDashBody').innerHTML = '<p class="text-center py-6 text-sky-500">Memuat...</p>';

  try {
    const res = await callMemberApi('me');
    currentMember = res.member;
    memberSettings = res.settings;
    renderMemberDashboard(res);
  } catch (err) {
    if (err.message?.toLowerCase().includes('sesi')) {
      memberToken = null;
      window.memberToken = null;
      currentMember = null;
      localStorage.removeItem('member_token');
      updateMemberBadge();
      showMemberLogin();
      toast('Sesi berakhir, silakan login ulang');
    } else {
      toast('Gagal memuat: ' + err.message);
    }
  }
}

function renderMemberDashboard({ member, vouchers, history, settings }) {
  const tierColor = member.tier === 'Platinum' ? 'linear-gradient(135deg,#a855f7,#6366f1)'
                  : member.tier === 'Gold'     ? 'linear-gradient(135deg,#f59e0b,#d97706)'
                  : 'linear-gradient(135deg,#94a3b8,#64748b)';
  const tierIcon = member.tier === 'Platinum' ? '💎' : member.tier === 'Gold' ? '🥇' : '🥈';

  $('memberDashBody').innerHTML = `
    <div class="member-card" style="background:${tierColor}">
      <div class="member-card-top">
        <div>
          <p class="member-card-label">MEMBER CARD</p>
          <p class="member-card-tier">${tierIcon} ${esc(member.tier)}</p>
        </div>
        <div class="member-card-logo">🏪</div>
      </div>
      <p class="member-card-code">${esc(member.member_code)}</p>
      <p class="member-card-name">${esc(member.name)}</p>
      <div class="member-card-bottom">
        <div><p class="member-card-small">Poin</p><p class="member-card-value">${member.points_balance}</p></div>
        <div><p class="member-card-small">Stamp</p><p class="member-card-value">${member.stamps_balance}/${settings?.stamp_target || 8}</p></div>
        <div><p class="member-card-small">Total Belanja</p><p class="member-card-value">${fmtRp(member.total_spend)}</p></div>
      </div>
      <div class="member-card-footer">
        <span>${member.total_transactions} transaksi</span>
        <span>Ref: ${esc(member.referral_code)}</span>
      </div>
    </div>

    <div class="member-quick">
      <button onclick="memberRedeem()" class="member-quick-btn">
        <div class="member-quick-icon">🎁</div>
        <div class="member-quick-label">Tukar Poin</div>
      </button>
      <button onclick="memberShowHistory()" class="member-quick-btn">
        <div class="member-quick-icon">📜</div>
        <div class="member-quick-label">Riwayat</div>
      </button>
      <button onclick="memberCopyReferral()" class="member-quick-btn">
        <div class="member-quick-icon">🔗</div>
        <div class="member-quick-label">Ajak Teman</div>
      </button>
    </div>

    <div class="member-section">
      <h3 class="member-section-title">🎟️ Voucher Aktif (${vouchers.length})</h3>
      ${vouchers.length ? vouchers.map(v => `
        <div class="member-voucher">
          <div>
            <p class="member-voucher-code">${esc(v.code)}</p>
            <p class="member-voucher-desc">${esc(v.description || v.type)}</p>
            <p class="member-voucher-exp">s/d ${new Date(v.expires_at).toLocaleDateString('id-ID')}</p>
          </div>
          <button onclick="copyText('${esc(v.code)}')" class="btn-secondary" style="flex:none;padding:6px 12px;font-size:11px">Salin</button>
        </div>`).join('')
      : '<p class="text-center text-sky-500 py-4 text-xs">Belum ada voucher aktif</p>'}
    </div>

    <div class="member-section">
      <h3 class="member-section-title">🕐 Transaksi Terakhir</h3>
      ${history.length ? history.slice(0, 5).map(h => `
        <div class="member-history-row">
          <div>
            <p class="member-history-id">${esc(h.id)}</p>
            <p class="member-history-date">${new Date(h.created_at).toLocaleString('id-ID')}</p>
          </div>
          <div style="text-align:right">
            <p class="member-history-total">${fmtRp(h.total)}</p>
            <p class="member-history-points">+${h.points_earned || 0} poin</p>
          </div>
        </div>`).join('')
      : '<p class="text-center text-sky-500 py-4 text-xs">Belum ada transaksi</p>'}
    </div>

    <div class="flex gap-2 mt-4">
      <button onclick="memberEditProfile()" class="btn-secondary">✏️ Edit Profil</button>
      <button onclick="memberLogout()" class="btn-secondary" style="color:#f43f5e">🚪 Keluar</button>
    </div>`;

  updateMemberBadge();
}

function updateMemberBadge() {
  const btn = $('memberBtn');
  if (!btn) return;
  if (currentMember) {
    btn.innerHTML = `<span style="font-size:14px">👤</span><span style="font-size:9px;font-weight:700">${currentMember.points_balance ?? 0}p</span>`;
    btn.title = `${currentMember.name} • ${currentMember.points_balance ?? 0} poin`;
  } else {
    btn.innerHTML = '👤';
    btn.title = 'Login Member';
  }
}

/* ============ ACTIONS ============ */
async function memberRedeem() {
  if (!memberSettings) return toast('Memuat pengaturan...');
  const min = memberSettings.min_redeem_points || 50;
  const val = memberSettings.points_value_rp || 100;
  const max = currentMember.points_balance;

  const input = prompt(
    `Tukar poin (minimal ${min} poin, 1 poin = Rp ${val.toLocaleString('id-ID')}):\nSaldo Anda: ${max} poin`,
    String(min)
  );
  if (!input) return;
  const points = Number(input);
  if (!points || points < min || points > max) return toast(`Poin harus ${min}-${max}`);

  try {
    const res = await callMemberApi('redeem-points', { points });
    toast(`✓ Voucher ${res.voucher_code} (Rp ${res.voucher_value.toLocaleString('id-ID')})`);
    loadMemberDashboard();
  } catch (err) {
    toast('❌ ' + err.message);
  }
}

async function memberShowHistory() {
  try {
    const res = await callMemberApi('history');
    alert(
      `Riwayat lengkap:\n\n` +
      `• Transaksi: ${res.orders.length}\n` +
      `• Log poin: ${res.points.length}\n\n` +
      `Detail tersedia di panel admin ⚙️ tab Member.`
    );
  } catch (err) {
    toast('❌ ' + err.message);
  }
}

function memberCopyReferral() {
  if (!currentMember) return;
  const code = currentMember.referral_code;
  const url = `${location.origin}${location.pathname}?ref=${code}`;
  const text = `Yuk daftar member ${STORE.name} pakai kode ${code}, dapat bonus poin!\n${url}`;
  copyText(text).then(() => toast('✓ Kode referral disalin'));
}

async function memberEditProfile() {
  const name = prompt('Nama baru:', currentMember.name);
  if (name === null) return;
  const email = prompt('Email (opsional):', currentMember.email || '');
  if (email === null) return;
  try {
    await callMemberApi('update-profile', { name, email });
    toast('✓ Profil diperbarui');
    loadMemberDashboard();
  } catch (err) {
    toast('❌ ' + err.message);
  }
}

/* ============ UTIL ============ */
async function copyText(txt) {
  try {
    await navigator.clipboard.writeText(txt);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

/* ============ CHECKOUT INTEGRATION ============ */
async function submitOrderWithMember(order, voucherCode) {
  const { data, error } = await supabaseClient.functions.invoke(EDGE_FN_CHECKOUT, {
    body: { order, member_token: memberToken, voucher_code: voucherCode || null }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

/* ============ INIT ============ */
async function initMember() {
  const params = new URLSearchParams(location.search);
  const ref = params.get('ref');
  if (ref) {
    setTimeout(() => {
      openMember();
      showMemberRegister();
      const el = $('regReferral');
      if (el) el.value = ref.toUpperCase();
    }, 400);
  }

  if (memberToken) {
    try {
      const res = await callMemberApi('me');
      currentMember = res.member;
      memberSettings = res.settings;
    } catch {
      memberToken = null;
      window.memberToken = null;
      localStorage.removeItem('member_token');
    }
  }
  updateMemberBadge();
}

document.addEventListener('DOMContentLoaded', initMember);
