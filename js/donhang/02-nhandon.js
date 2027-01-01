/* ════════════════════════════════════════════════════════════════════════
 *  PHÂN HỆ ĐƠN HÀNG ONLINE — MÀN CỬA HÀNG NHẬN ĐƠN  [v13.45]
 *  Polling (nhất quán app, tránh quota Realtime). Popup đếm ngược + cạnh tranh.
 *  Nhận: dh_fn_ch_nhan (atomic). Từ chối: dh_fn_ch_tu_choi (bắt lý do).
 * ════════════════════════════════════════════════════════════════════════ */

let dhNhanPollTimer = null;
let dhNhanCountdown = null;
let dhNhanSeen      = {};      // dp_id đã thấy → phát hiện đơn mới
let dhNhanMaCh      = null;    // mã CH của user (null = ADMIN xem tất cả)
let dhNhanPopupDon  = null;    // đơn đang hiện popup

const DH_LY_DO = ['Hết size', 'Hết màu', 'Hết hàng', 'Đang bận'];

// ─── Init ───────────────────────────────────────────────────────────────
window.dhNhanInit = function(){
  if (!_dhCanAccess()) {
    showToast && showToast('Phân hệ đang chạy thử — chỉ tài khoản NS00490', 'warn');
    goToPage('home'); return;
  }
  const cheDo  = _getSetting('donhang.che_do', 'demo');
  const isCH    = (SESSION && SESSION.vaiTro === 'CUA_HANG');
  // ADMIN xem tất cả (demo); CH thật lọc theo cửa hàng mình
  dhNhanMaCh = (isCH && SESSION.cuaHangMa) ? SESSION.cuaHangMa : null;

  const scope = document.getElementById('dh-nhan-scope');
  if (scope) scope.textContent = dhNhanMaCh ? ('Cửa hàng ' + dhNhanMaCh) : 'Chế độ xem tất cả (ADMIN)';

  const tag = document.getElementById('dh-nhan-demo-tag');
  if (tag) {
    if (cheDo === 'live') { tag.textContent = 'LIVE'; tag.classList.add('dh-tag-live'); }
    else { tag.textContent = 'Demo'; tag.classList.remove('dh-tag-live'); }
  }

  dhNhanSeen = {};
  dhNhanLoadNV();
  dhNhanPoll();
  if (dhNhanPollTimer) clearInterval(dhNhanPollTimer);
  dhNhanPollTimer = setInterval(dhNhanPoll, 4000);
};

window.dhNhanLeave = function(){
  const isCH = (SESSION && SESSION.vaiTro === 'CUA_HANG');
  if (isCH && dhNhanMaCh) return;  // [v13.90] CH: giữ poll nền chạy ở mọi tab
  if (dhNhanPollTimer) { clearInterval(dhNhanPollTimer); dhNhanPollTimer = null; }
  dhNhanClosePopup();
};

// [v13.90] Popup nhận đơn chạy nền cho CỬA HÀNG — hiện ở mọi tab
let dhNhanNotified = {};
function _dhNhanEnsureGlobal(){
  const ov = document.getElementById('dh-nhan-popup');
  if (ov && ov.parentElement !== document.body) document.body.appendChild(ov);
}
window.dhNhanStartGlobal = async function(){
  const isCH = (SESSION && SESSION.vaiTro === 'CUA_HANG');
  dhNhanMaCh = (isCH && SESSION.cuaHangMa) ? SESSION.cuaHangMa : null;
  if (!dhNhanMaCh) return;
  _dhNhanEnsureGlobal();
  dhNhanLoadNV();
  // Lần đầu: nạp đơn hiện có, đánh dấu đã thấy để không bung loạt popup cũ
  try {
    const { data } = await supa.rpc('dh_fn_don_cho_ch', { p_ma_ch: dhNhanMaCh });
    (Array.isArray(data)?data:[]).forEach(d => { dhNhanSeen[d.dp_id] = true; });
  } catch(e){}
  if (dhNhanPollTimer) clearInterval(dhNhanPollTimer);
  dhNhanPollTimer = setInterval(dhNhanPoll, 4000);
};

// ─── Polling: lấy đơn chờ → render list + popup nếu có đơn mới ───────────
async function dhNhanPoll(){
  try {
    const { data, error } = await supa.rpc('dh_fn_don_cho_ch', { p_ma_ch: dhNhanMaCh });
    if (error) throw error;
    const list = Array.isArray(data) ? data : [];
    dhNhanRenderList(list);

    // Phát hiện đơn mới (chưa từng thấy) → hiện popup cho đơn mới nhất
    const moi = list.filter(d => !dhNhanSeen[d.dp_id]);
    if (moi.length && !dhNhanPopupDon) {
      dhNhanShowPopup(moi[0]);
    }
    // [v13.90] Đơn đã thấy mà nay biến mất → cửa hàng khác đã nhận → báo
    const conHien = new Set(list.map(d => d.dp_id));
    Object.keys(dhNhanSeen).forEach(dpId => {
      if (!conHien.has(Number(dpId)) && !dhNhanNotified[dpId]) {
        dhNhanNotified[dpId] = true;
        supa.rpc('dh_fn_ai_nhan', { p_dp_id: Number(dpId) }).then(({ data }) => {
          if (data) showToast && showToast('Cửa hàng ' + data + ' đã nhận đơn', 'info');
        }).catch(()=>{});
      }
    });
    list.forEach(d => { dhNhanSeen[d.dp_id] = true; });
  } catch(e) {
    // im lặng, thử lại lần poll sau
  }
}

function _dhTien(x){ return Number(x||0).toLocaleString('vi-VN'); }
function _dhIsCK(d){ return d.phuong_thuc_tt === 'CK_TRUOC' || d.phuong_thuc_tt === 'SEPAY'; }
function _dhPtBadge(d){
  if (!_dhIsCK(d)) return '<span class="nsh-nhan-tt mo">COD</span>';
  const da = d.tt_trang_thai === 'DA_TT';
  return '<span class="nsh-nhan-tt">Chuyển khoản</span>' +
         '<span class="nsh-nhan-tt ' + (da?'dat':'cho') + '">' + (da?'Đã thanh toán':'Chờ thanh toán') + '</span>';
}

// [v13.88] Autocomplete nhân viên xử lý (nhập tên/mã, gợi ý như chấm công)
let dhNhanNVList = null;
let dhNhanNvSel  = null;
async function dhNhanLoadNV(){
  if (dhNhanNVList) return dhNhanNVList;
  try {
    // [v18.104] + ghi_chu để ẨN mã đã chuyển (CTV→NS): data đã dồn hết sang mã mới
    // [v18.130] + trang_thai → mã ACTIVE (đang dùng) KHÔNG bị ẩn oan dù ghi_chu còn dấu 'đã chuyển' cũ
    const { data } = await supa.from('nhan_vien').select('ma_nv, ho_ten, ghi_chu, trang_thai').order('ho_ten');
    dhNhanNVList = (data||[]).filter(r => !_maDaChuyen(r.ghi_chu, r.trang_thai)).map(r => ({ ma: r.ma_nv, ten: r.ho_ten || r.ma_nv }));
  } catch(e){ dhNhanNVList = []; }
  return dhNhanNVList;
}
window.dhNhanNvInput = function(q){
  dhNhanNvSel = null;
  const dd = document.getElementById('dh-pop-nv-dd');
  if (!dd) return;
  const k = (q||'').trim().toLowerCase();
  if (!k || !dhNhanNVList) { dd.classList.remove('on'); dd.innerHTML=''; return; }
  const hits = dhNhanNVList.filter(n => (n.ten||'').nsCo(k) || (n.ma||'').nsCo(k)).slice(0,6);
  if (!hits.length) { dd.classList.remove('on'); dd.innerHTML=''; return; }
  dd.innerHTML = hits.map(n => `<div class="dh-pop-nv-item" data-ma="${escHtml(n.ma)}" data-ten="${escHtml(n.ten)}" onclick="dhNhanNvPickEl(this)">${escHtml(n.ten)} · ${escHtml(n.ma)}</div>`).join('');
  dd.classList.add('on');
};
window.dhNhanNvPickEl = function(el){
  dhNhanNvSel = { ma: el.dataset.ma, ten: el.dataset.ten };
  const inp = document.getElementById('dh-pop-nv-input'); if (inp) inp.value = dhNhanNvSel.ten + ' · ' + dhNhanNvSel.ma;
  const dd = document.getElementById('dh-pop-nv-dd'); if (dd) { dd.classList.remove('on'); dd.innerHTML=''; }
};

// [v19] màn tự tải lại vài giây một lần: chỉ vẽ khi nội dung đổi → không nhấp nháy
function _dhVeNeuDoi(box, html){ if (box._html === html && box.firstChild) return; box._html = html; box.innerHTML = html; }

function dhNhanRenderList(list){
  const koCho = document.getElementById('ko-stat-cho'); if (koCho) koCho.textContent = list.length;
  const box = document.getElementById('dh-nhan-list');
  if (!box) return;
  if (!list.length) {
    _dhVeNeuDoi(box, '<div class="nsh-ds nsh-trong"><svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7L12 12l8.700-5M12 22V12"/></svg>Chưa có đơn nào đang chờ.</div>');
    return;
  }
  _dhVeNeuDoi(box, '<div class="nsh-luoi">' + list.map(d => `
    <div class="dh-don nsh-the bam" onclick='dhNhanShowPopupById(${d.dp_id})'>
      <div class="dh-don-dau">
        <span class="dh-don-ma">${escHtml(d.ma_don||'')}</span>
        <span class="dh-don-km">${d.km!=null? Number(d.km).toFixed(1).replace('.',',')+' km':''}</span>
      </div>
      <div class="dh-don-sp">${escHtml(d.sp_ten||'')}${d.sp_size?(' · '+escHtml(d.sp_size)):''} · SL ${d.so_luong||1}</div>
      <div class="dh-don-chan">
        <span class="dh-don-nhan">${_dhPtBadge(d)}</span>
        <b class="dh-don-gt">${_dhTien(d.gia_tri)}đ</b>
      </div>
    </div>`).join('') + '</div>');
  // lưu để mở popup theo id
  window._dhNhanData = {};
  list.forEach(d => { window._dhNhanData[d.dp_id] = d; });
}

window.dhNhanShowPopupById = function(dpId){
  const d = window._dhNhanData && window._dhNhanData[dpId];
  if (d) dhNhanShowPopup(d);
};

// ─── Popup nhận đơn + đếm ngược ─────────────────────────────────────────
function dhNhanShowPopup(d){
  _dhNhanEnsureGlobal();
  dhNhanPopupDon = d;
  const ov = document.getElementById('dh-nhan-popup');
  if (!ov) return;

  document.getElementById('dh-pop-madon').textContent = d.ma_don || '';
  document.getElementById('dh-pop-sp').textContent = (d.sp_ten||'') + (d.sp_size? (' · Size '+d.sp_size):'');
  document.getElementById('dh-pop-sl').textContent = 'SL ' + (d.so_luong||1);
  document.getElementById('dh-pop-km').textContent = (d.km!=null? Number(d.km).toFixed(1).replace('.',',')+' km' : '--');
  document.getElementById('dh-pop-gt').textContent = _dhTien(d.gia_tri) + 'đ';
  document.getElementById('dh-pop-pt').textContent = _dhIsCK(d) ? ('Chuyển khoản' + (d.tt_trang_thai==='DA_TT' ? ' · Đã thanh toán' : ' · Chờ thanh toán')) : 'COD - thu khi giao';
  document.getElementById('dh-pop-diachi').textContent = d.dia_chi_full || '';
  const crEl = document.getElementById('dh-pop-creator'); if (crEl) crEl.textContent = d.tu_van_ten || '—';
  dhNhanNvSel = null;
  const nvInp = document.getElementById('dh-pop-nv-input'); if (nvInp) nvInp.value = '';
  const nvDd = document.getElementById('dh-pop-nv-dd'); if (nvDd) { nvDd.classList.remove('on'); nvDd.innerHTML=''; }
  // ẩn modal lý do nếu đang mở
  const lydo = document.getElementById('dh-pop-lydo'); if (lydo) lydo.style.display = 'none';

  ov.style.display = 'flex';

  // Đếm ngược từ timeout setting
  let secs = parseInt(_getSetting('donhang.timeout_giay', 180)) || 180;
  const timerEl = document.getElementById('dh-pop-timer');
  const _fmt = s => Math.floor(s/60) + ':' + String(s%60).padStart(2,'0');
  if (timerEl) { timerEl.textContent = _fmt(secs); timerEl.classList.remove('dh-timer-red'); }
  if (dhNhanCountdown) clearInterval(dhNhanCountdown);
  dhNhanCountdown = setInterval(() => {
    secs--;
    if (timerEl) {
      timerEl.textContent = _fmt(Math.max(0,secs));
      if (secs <= 30) timerEl.classList.add('dh-timer-red');
    }
    if (secs <= 0) { clearInterval(dhNhanCountdown); dhNhanClosePopup(); }
  }, 1000);
}

function dhNhanClosePopup(){
  if (dhNhanCountdown) { clearInterval(dhNhanCountdown); dhNhanCountdown = null; }
  dhNhanPopupDon = null;
  const ov = document.getElementById('dh-nhan-popup');
  if (ov) ov.style.display = 'none';
}
window.dhNhanClosePopup = dhNhanClosePopup;

// ─── Nhận đơn (ATOMIC) ──────────────────────────────────────────────────
window.dhNhanAccept = async function(){
  const d = dhNhanPopupDon;
  if (!d) return;
  if (!dhNhanNvSel) { showToast && showToast('Chọn nhân viên xử lý đơn', 'warn'); return; }
  const btn = document.getElementById('dh-pop-btn-nhan');
  if (btn) { btn.disabled = true; btn.textContent = 'Đang nhận...'; }
  try {
    const { data, error } = await supa.rpc('dh_fn_ch_nhan', {
      p_don_id: d.don_id, p_ma_ch: d.ma_ch, p_ten_ch: d.ten_ch
    });
    if (error) throw error;
    if (data && data.ok) {
      try { await supa.rpc('dh_fn_ghi_nv_nhan', { p_don_id: d.don_id, p_nv_ma: dhNhanNvSel.ma, p_nv_ten: dhNhanNvSel.ten }); } catch(e){}
      dhNhanNotified[d.dp_id] = true;
      const koN = document.getElementById('ko-stat-nhan'); if (koN) koN.textContent = (parseInt(koN.textContent)||0) + 1;
      showToast && showToast('Đã nhận đơn ' + (d.ma_don||'') + ' — ' + dhNhanNvSel.ten, 'success');
      dhNhanClosePopup();
      dhNhanPoll();
    } else {
      showToast && showToast((data && data.error) || 'Đơn đã có cửa hàng khác nhận', 'warn');
      dhNhanClosePopup();
      dhNhanPoll();
    }
  } catch(e) {
    showToast && showToast('Lỗi: ' + (e.message||e), 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Nhận đơn'; }
  }
};

// ─── Từ chối: mở chọn lý do ─────────────────────────────────────────────
window.dhNhanOpenReject = function(){
  const lydo = document.getElementById('dh-pop-lydo');
  if (!lydo) return;
  lydo.innerHTML = '<textarea id="dh-lydo-text" class="dh-lydo-ta nsh-o" aria-label="Lý do từ chối" placeholder="Nhập lý do từ chối..." rows="2"></textarea>'
    + '<button class="nsh-nut nguy full" onclick="dhNhanRejectSubmit()">Gửi từ chối</button>';
  lydo.style.display = 'flex';
  const ta = document.getElementById('dh-lydo-text'); if (ta) ta.focus({ preventScroll: true });
  lydo.scrollIntoView({ block: 'end' });   // [v19] thấy đủ cả ô lý do lẫn nút gửi
};

window.dhNhanRejectSubmit = function(){
  const ta = document.getElementById('dh-lydo-text');
  const lyDo = (ta && ta.value || '').trim();
  if (!lyDo) { showToast && showToast('Nhập lý do từ chối', 'warn'); return; }
  dhNhanReject(lyDo);
};

window.dhNhanReject = async function(lyDo){
  const d = dhNhanPopupDon;
  if (!d) return;
  try {
    const { data, error } = await supa.rpc('dh_fn_ch_tu_choi', {
      p_don_id: d.don_id, p_ma_ch: d.ma_ch, p_ly_do: lyDo
    });
    if (error) throw error;
    showToast && showToast('Đã từ chối đơn (' + lyDo + ')', 'info');
    dhNhanClosePopup();
    dhNhanPoll();
  } catch(e) {
    showToast && showToast('Lỗi: ' + (e.message||e), 'error');
  }
};
