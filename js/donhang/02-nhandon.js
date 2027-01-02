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
let dhNhanLanDau    = false;   // [v19.5] quản trị xem tất cả: vào trang không bung hộp che bảng, chỉ bung khi có đơn MỚI tới sau đó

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
  if (scope) scope.textContent = dhNhanMaCh ? ((SESSION.cuaHangTen || SESSION.ten || 'Cửa hàng') + ' · ' + dhNhanMaCh) : 'Đơn chờ của tất cả cửa hàng';

  const tag = document.getElementById('dh-nhan-demo-tag');
  if (tag) {
    if (cheDo === 'live') { tag.textContent = 'LIVE'; tag.classList.add('dh-tag-live'); }
    else { tag.textContent = 'Demo'; tag.classList.remove('dh-tag-live'); }
  }

  dhNhanSeen = {};
  dhNhanLanDau = !dhNhanMaCh;
  const box0 = document.getElementById('dh-nhan-list');
  if (box0 && !box0.firstChild) _dhVeNeuDoi(box0, DH_CHO);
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
    if (dhNhanLanDau) { dhNhanLanDau = false; list.forEach(d => { dhNhanSeen[d.dp_id] = true; }); }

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
    // im lặng, thử lại lần poll sau — riêng lần tải đầu (bảng còn trống) thì báo để người dùng biết
    const box = document.getElementById('dh-nhan-list');
    if (box && !box.querySelector('.nsq-dong')) _dhVeNeuDoi(box, nsLoiHtml(e.message || '', 'dhNhanPoll()'));
  }
}

function _dhTien(x){ return Number(x||0).toLocaleString('vi-VN'); }
function _dhIsCK(d){ return d.phuong_thuc_tt === 'CK_TRUOC' || d.phuong_thuc_tt === 'SEPAY'; }
// Hình thức trả tiền: [chữ, tình trạng, màu, chữ gộp cho màn hẹp] — dùng chung màn Đơn về CH và Quản lý
function _dhPt(d){
  const da = d.tt_trang_thai === 'DA_TT';
  if (!_dhIsCK(d)) return ['COD', da ? 'đã thu' : 'thu khi giao', da ? 'dat' : '', da ? 'COD · đã thu' : 'COD'];
  return ['Chuyển khoản', da ? 'đã thanh toán' : 'chờ thanh toán', da ? 'dat' : 'cho', da ? 'Đã chuyển khoản' : 'Chờ chuyển khoản'];
}
function _dhO_Tien(d){ const p = _dhPt(d); return `<div class="dh-o-tien phai"><b>${_dhTien(d.gia_tri)}<i>đ</i></b><span class="dh-pt-phu ${p[2]}">${p[3]}</span></div>`; }
function _dhO_Pt(d){ const p = _dhPt(d); return `<div class="dh-o-pt">${p[0]}<span class="${p[2]}">${p[1]}</span></div>`; }
function _dhO_Sp(d){   // máy tính: số lượng có cột riêng; cỡ đã nằm trong tên thì không lặp lại
  const ten = String(d.sp_ten||'--'), co = String(d.sp_size||'').trim(), sl = d.so_luong||1;
  const them = co && !new RegExp('[-\\s]' + co.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '(?![\\wÀ-ỹ])', 'i').test(ten) ? ' · size ' + co : '';
  return `<div class="dh-o-sp"><b title="${escHtml(ten + them)}">${escHtml(ten + them)}</b><span class="dh-sl-phu">SL ${sl}</span></div><div class="dh-o-sl giua${sl > 1 ? ' nhieu' : ''}">${sl}</div>`;
}
function _dhDiaChiGon(s){ return String(s||'').replace(/Thành phố\s+/gi,'TP.\u00a0').replace(/Phường\s+/gi,'P.\u00a0').replace(/Quận\s+/gi,'Q.\u00a0').replace(/Huyện\s+/gi,'H.\u00a0').replace(/TP\.\s*TP\./g,'TP.'); }
function _dhGio(t){ const s = nsGioNhapVN(t); return s ? s.slice(11,16) : ''; }
const _dhKm = d => d.km != null ? Number(d.km).toFixed(1).replace('.',',') + ' km' : '';
// Khung chờ dạng hàng bảng. KHÔNG viết chữ "Đang tải" trong thẻ bảng: bộ khung chờ chung (12-shell-v18) sẽ thay cả thẻ, mất luôn dải lọc và chỗ vẽ.
const DH_CHO = '<div class="dh-cho" aria-busy="true" aria-label="Đang lấy dữ liệu">' + '<div><i class="nsh-cho"></i><i class="nsh-cho"></i><i class="nsh-cho"></i></div>'.repeat(7) + '</div>';
// Hàng của bảng bấm được bằng chuột và bằng phím Enter
const DH_PHIM = `onkeydown="if(event.key==='Enter'&&event.target===this)this.click()"`;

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
  const koGt = document.getElementById('ko-stat-gt'); if (koGt) koGt.textContent = _dhTien(list.reduce((t,d) => t + (Number(d.gia_tri)||0), 0)) + 'đ';
  window._dhNhanData = {};
  list.forEach(d => { window._dhNhanData[d.dp_id] = d; });   // để mở hộp theo mã
  const box = document.getElementById('dh-nhan-list');
  if (!box) return;
  if (!list.length) {
    _dhVeNeuDoi(box, '<div class="nsh-trong">' + nsIc('hop') + '<b>Chưa có đơn nào đang chờ</b>Đơn mới sẽ tự hiện ở đây.</div>');
    return;
  }
  const tatCa = !dhNhanMaCh;   // quản trị xem mọi cửa hàng → thêm cột Cửa hàng
  _dhVeNeuDoi(box, '<div class="dh-luoi-nhan' + (tatCa ? ' tat-ca' : '') + '"><div class="nsq-dau"><span>Mã đơn</span><span>Sản phẩm</span><span class="giua">SL</span><span>Địa chỉ giao</span>' +
      (tatCa ? '<span>Cửa hàng</span>' : '') + '<span class="phai">Khoảng cách</span><span class="phai">Giá trị</span><span class="dh-cot-pt">Thanh toán</span><span class="phai">Việc</span></div>' + list.map(d => `
    <div class="nsq-dong dh-hang dh-hang-nhan" role="button" tabindex="0" onclick="dhNhanShowPopupById(${Number(d.dp_id)})" ${DH_PHIM}>
      <div class="dh-o-ma"><b>${escHtml(d.ma_don||'')}</b><span title="Người tạo: ${escHtml(d.tu_van_ten||'')}">${escHtml(d.tu_van_ten||'')}</span></div>
      ${_dhO_Sp(d)}
      <div class="dh-o-kh"><span title="${escHtml(d.dia_chi_full||'')}">${escHtml(_dhDiaChiGon(d.dia_chi_full)||'--')}</span></div>
      ${tatCa ? `<div class="dh-o-ch">${escHtml(d.ten_ch||d.ma_ch||'--')}</div>` : ''}
      <div class="dh-o-km phai">${_dhKm(d)||'--'}</div>
      ${_dhO_Tien(d)}
      ${_dhO_Pt(d)}
      <div class="nsq-viec" onclick="event.stopPropagation()">
        <button type="button" class="nsq-nut do" onclick="dhNhanShowPopupById(${Number(d.dp_id)});dhNhanOpenReject()">Từ chối</button>
        <button type="button" class="nsq-nut chinh" onclick="dhNhanShowPopupById(${Number(d.dp_id)})">Nhận đơn</button>
      </div>
    </div>`).join('') + '</div>');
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
  document.getElementById('dh-pop-pt').textContent = _dhPt(d).slice(0,2).join(', ');
  document.getElementById('dh-pop-diachi').textContent = d.dia_chi_full || '';
  const crEl = document.getElementById('dh-pop-creator'); if (crEl) crEl.textContent = d.tu_van_ten || '—';
  dhNhanNvSel = null;
  const nvInp = document.getElementById('dh-pop-nv-input'); if (nvInp) nvInp.value = '';
  const nvDd = document.getElementById('dh-pop-nv-dd'); if (nvDd) { nvDd.classList.remove('on'); nvDd.innerHTML=''; }
  dhNhanCheDo(false);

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

// ─── Từ chối: hộp chuyển sang chế độ nhập lý do (chân hộp đổi nút, không hiện cùng lúc hai nút từ chối) ───
window.dhNhanCheDo = function(tuChoi){
  const ov = document.getElementById('dh-nhan-popup'), lydo = document.getElementById('dh-pop-lydo');
  if (ov) ov.classList.toggle('tu-choi', !!tuChoi);
  if (lydo) lydo.style.display = tuChoi ? 'flex' : 'none';
};
window.dhNhanOpenReject = function(){
  const lydo = document.getElementById('dh-pop-lydo');
  if (!lydo) return;
  lydo.innerHTML = '<label for="dh-lydo-text">Lý do từ chối</label><div class="dh-lydo-mau">' +
    ['Hết hàng','Hết size khách cần','Đông khách, không kịp giao','Quá xa'].map(x => '<button type="button" class="nsq-nut" onclick="dhNhanLyDo(this.textContent)">' + x + '</button>').join('') +
    '</div><textarea id="dh-lydo-text" class="dh-lydo-ta nsh-o" placeholder="Chọn câu có sẵn hoặc tự nhập" rows="2"></textarea>';
  dhNhanCheDo(true);
  const ta = document.getElementById('dh-lydo-text'); if (ta && window.matchMedia('(min-width:900px)').matches) ta.focus({ preventScroll: true });   // điện thoại: chưa bật bàn phím để còn thấy câu có sẵn
  lydo.scrollIntoView({ block: 'end' });
};
window.dhNhanLyDo = function(x){ const ta = document.getElementById('dh-lydo-text'); if (ta) ta.value = x; };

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
