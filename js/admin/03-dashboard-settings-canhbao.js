// ════════════════════════════════════════════════════════════════
// QUẢN TRỊ HỆ THỐNG — [v19.5] mỗi việc MỘT thẻ, mỗi danh sách là BẢNG (.nsq-ds, css/51): máy tính thành bảng, điện thoại thành thẻ
// ════════════════════════════════════════════════════════════════
const ADM2 = {
  currentTab: 'tongquan',
  dashboardData: null,
  searchTimer: null,
  acc: { ds: [], gioiHan: 200, mo: null },                          // tài khoản
  cb: { ds: [], gioiHan: 200, chon: new Set(), ten: {} },           // cảnh báo chấm công
  dn: { ds: [], gioiHan: 200 },                                     // đơn nghỉ
  cc: { man: 'nay', ds: [], gioiHan: 300 },                         // chấm công: nay | dong
  ph: { man: 'mo', ds: [] },                                        // phiên bán: mo | nay
};
const ADM2_TAB = ['tongquan','taikhoan','canhbao','nghiphep','chamcong','phienbh','phanquyen','caidat','khancap'];

// ─── Init ──────────────────────────────────────────────────
function adm2InitPage() {
  // [v18.159] Vào trang theo quyền admin.truycap (cho phép admin "một phần" qua phân quyền/Riêng), KHÔNG chỉ vai trò ADMIN cứng.
  var _ok = (typeof coQuyen === 'function') ? coQuyen('admin.truycap') : (SESSION && SESSION.vaiTro === 'ADMIN');
  if (!SESSION || !_ok) {
    document.querySelector('#page-admin .adm2-wrap').innerHTML =
      '<div class="adm2-empty nsh-trong">Không có quyền truy cập.</div>';
    return;
  }
  adm2ApplyTabPerms();   // ẩn tab không được cấp + chọn tab hợp lệ
}

// [v18.159] Quyền TỪNG tab Admin. ADMIN (vai trò) thấy hết; admin "một phần" chỉ thấy tab được cấp.
function adm2CanTab(tab) {
  // [v18.160] "Xóa khẩn cấp" CHỈ chủ hệ thống NS00490 (kể cả ADMIN khác cũng không) — nguy hiểm.
  if (tab === 'khancap') return (typeof SESSION !== 'undefined' && SESSION && SESSION.ma === 'NS00490');
  if (SESSION && SESSION.vaiTro === 'ADMIN') return true;
  if (typeof coQuyen !== 'function') return false;
  switch (tab) {
    case 'tongquan':  return coQuyen('admin.truycap');     // tổng quan = thống kê chỉ xem, đi kèm "vào trang"
    case 'taikhoan':  return coQuyen('admin.taikhoan');
    case 'canhbao':   return coQuyen('admin.chamcong') || coQuyen('giocong.duyet_cb');
    case 'nghiphep':  return coQuyen('duyetyc.duyet');
    case 'chamcong':  return coQuyen('admin.chamcong');
    case 'phienbh':   return coQuyen('admin.phienbh');
    case 'phanquyen': return coQuyen('nhansu.phanquyen');
    case 'caidat':    return coQuyen('admin.caidat');
    default:          return false;
  }
}
function adm2ApplyTabPerms() {
  var firstOk = null;
  ADM2_TAB.forEach(function (t) {
    var btn = document.querySelector('.adm2-tab[data-tab="' + t + '"]');
    var ok = adm2CanTab(t);
    if (btn) btn.style.display = ok ? '' : 'none';
    if (ok && !firstOk) firstOk = t;
  });
  if (!adm2CanTab(ADM2.currentTab)) ADM2.currentTab = firstOk || 'tongquan';
  adm2SwitchTab(ADM2.currentTab);
}

function adm2SwitchTab(tab) {
  // [v18.159] chặn vào tab không có quyền (admin một phần / điều hướng trực tiếp)
  if (!adm2CanTab(tab)) { adm2Toast('Bạn không có quyền xem mục này'); return; }
  ADM2.currentTab = tab;
  document.querySelectorAll('.adm2-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.adm2-pane').forEach(p => p.classList.toggle('active', p.id === 'adm2-pane-' + tab));
  { const t = document.querySelector('.adm2-tab.active'); if (t) t.parentNode.scrollLeft = t.offsetLeft - t.parentNode.offsetLeft - 60; }   // điện thoại: kéo tab đang chọn vào tầm nhìn
  adm2StopLiveTimer();
  if (tab === 'tongquan')  adm2LoadDashboard(); else if (!ADM2.dashboardData) adm2DemLai();   // vào thẳng thẻ khác vẫn có số đếm trên thẻ
  if (tab === 'taikhoan')  adm2SearchAcc();
  if (tab === 'canhbao')   adm2LoadCBList();
  if (tab === 'nghiphep')  adm2LoadDNList();
  if (tab === 'chamcong')  adm2TaiCC();
  if (tab === 'phienbh')   adm2TaiPhien();
  if (tab === 'phanquyen' && typeof pqInit === 'function') pqInit();
  if (tab === 'caidat')    adm2MoCaiDat();
  if (tab === 'khancap' && typeof xkcInit === 'function') xkcInit();
}
// Mở đúng thẻ + đúng màn con (bấm số ở Tổng quan, Trang chủ, ô tìm ở thanh bên)
function adm2DatMan(tab, man) {
  if (!man) return;
  if (tab === 'chamcong') ADM2.cc.man = man;
  if (tab === 'phienbh')  ADM2.ph.man = man;
  if (tab === 'caidat')   { _settingsActiveGroup = man; _settingsSearchQ = ''; }
  if (tab === 'taikhoan') { const s = document.getElementById('adm2-acc-loai'); if (s) s.value = man; }
}
function adm2Toi(tab, man) { adm2DatMan(tab, man); adm2SwitchTab(tab); window.scrollTo(0, 0); }
function adm2MoTrang(tab, man) { adm2DatMan(tab, man); ADM2.currentTab = tab; goToPage('admin'); }   // từ trang khác

// ─── Helpers ───────────────────────────────────────────────
function adm2Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function adm2FmtTime(iso) {   // "07:32 02/01"
  const t = iso ? _nsIsoVN(iso) : ''; return t ? t.slice(11,16) + ' ' + t.slice(8,10) + '/' + t.slice(5,7) : '';
}
function adm2Gio(iso) { return iso ? new Date(iso).toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit', timeZone:'Asia/Ho_Chi_Minh' }) : ''; }
function adm2So(v) { return v == null || v === '' || isNaN(v) ? '–' : Number(v).toLocaleString('vi-VN'); }
function adm2Thu(ngay) { const d = new Date(String(ngay).slice(0,10) + 'T00:00:00'); return isNaN(d) ? adm2Esc(ngay) : ['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][d.getDay()] + ', ' + pad(d.getDate()) + '/' + pad(d.getMonth()+1) + '/' + d.getFullYear(); }
function adm2TenNV(ma) { const ds = (typeof _lsdNVList !== 'undefined' && _lsdNVList) || []; const r = ds.find(x => x.ma_nv === ma); return r ? r.ten_nv : ''; }
function adm2TenCH(ma) { const r = (typeof CH_LIST !== 'undefined' ? CH_LIST : []).find(x => x.ma === ma); return r ? r.ten : (ma || ''); }
function adm2O(id) { return ((document.getElementById(id) || {}).value || '').trim(); }

// ─── Khuôn bảng: cot = cột lưới máy tính, dau = [[tên cột, lớp]], dong = chuỗi các dòng ───
function adm2Bang(lop, cot, dau, dong, chan) {
  return `<div class="nsq-ds qt-bang ${lop}" style="--cot:${cot}"><div class="nsq-dau">${dau.map(x => `<span class="${x[1] || ''}">${x[0]}</span>`).join('')}</div>${dong}${chan || ''}</div>`;
}
function adm2Nguoi(ma, ten, phu) {
  return `<span class="nsq-nguoi o-ten">${typeof _renderAvatar === 'function' ? _renderAvatar(ma, ten || ma, 34) : ''}<span class="nsq-ten"><b>${adm2Esc(ten || ma)}</b><span>${phu}</span></span></span>`;
}
function adm2CHCua(r) { return r.ten_ch_snapshot ? (typeof _fmtChVoiDoiSale === 'function' ? _fmtChVoiDoiSale(r.ma_nv, r.ten_ch_snapshot, r.ngay, r.ma_ch) : adm2Esc(r.ten_ch_snapshot)) : adm2Esc(r.ma_ch || ''); }
function adm2Trong(chu, hinh) { return `<div class="nsq-ds"><div class="nsh-trong">${nsIc(hinh || 'dung')}<b>${chu}</b></div></div>`; }
function adm2Loi(e, goi) { return `<div class="nsh-bao loi">${nsIc('canh')}<span>Không tải được: ${adm2Esc((e && e.message) || e)}</span><button type="button" class="nsq-nut" onclick="${goi}">Thử lại</button></div>`; }
function adm2Cho(el) { if (!el.querySelector('.nsq-ds')) el.innerHTML = '<div class="nsq-ds"><div class="nsh-trong">Đang tải...</div></div>'; else el.classList.add('qt-tai-lai'); }   // giữ bảng cũ (mờ) tới khi có số mới
function adm2Dem(id, so, tong, chu) { const e = document.getElementById(id); if (e) e.innerHTML = so === tong || tong == null ? `<b>${adm2So(so)}</b> ${chu}` : `<b>${adm2So(so)}</b> / ${adm2So(tong)} ${chu}`; }
function adm2Chan(ds, gioiHan, goi) { return ds.length >= gioiHan ? `<div class="nsq-chan"><span>Đang hiện ${adm2So(ds.length)} dòng mới nhất</span><button type="button" class="nsq-nut" onclick="${goi}">Tải thêm</button></div>` : ''; }

// ─── Toast ────────────────────────────────────────────────
function adm2Toast(msg, type) {
  nsToast(msg, type || 'info');   // [v19] chung một kiểu thông báo nhỏ
}

// ─── Modal custom (thay prompt/alert/confirm) ─────────────
function adm2Modal(opts) {
  // opts: { title, sub, type:'prompt'|'select'|'confirm', value, options, okLabel, danger, onOk }
  return new Promise(resolve => {
    const bg = document.createElement('div');
    bg.className = 'nsh-nen adm2-hop-nen';
    const inputHtml = opts.type === 'prompt'
      ? `<input class="nsh-o" id="adm2-modal-input" type="text" value="${adm2Esc(opts.value || '')}" placeholder="${adm2Esc(opts.placeholder || '')}" />`
      : opts.type === 'select'
        ? `<select class="nsh-o" data-ns-thuong id="adm2-modal-input">${(opts.options||[]).map(o => `<option value="${adm2Esc(o.value)}"${o.value===opts.value?' selected':''}>${adm2Esc(o.label || o.value)}</option>`).join('')}</select>`
        : '';
    bg.innerHTML = `
      <div class="nsh-hop nho" role="dialog" aria-modal="true" onclick="event.stopPropagation()">
        <div class="nsh-hop-dau"><h3>${adm2Esc(opts.title || '')}</h3><button type="button" class="nsh-icon" id="adm2-modal-x" aria-label="Đóng"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
        <div class="nsh-hop-than">${opts.sub ? `<p class="nsh-hop-mo">${adm2Esc(opts.sub)}</p>` : ''}${inputHtml}</div>
        <div class="nsh-hop-chan">
          <button type="button" class="nsh-nut phu" id="adm2-modal-cancel">Hủy</button>
          <button type="button" class="nsh-nut${opts.danger ? ' nguy' : ''}" id="adm2-modal-ok">${adm2Esc(opts.okLabel || 'OK')}</button>
        </div>
      </div>
    `;
    document.body.appendChild(bg);
    const inp = bg.querySelector('#adm2-modal-input');
    if (inp) setTimeout(() => inp.focus(), 50);
    const close = (val) => { bg.remove(); resolve(val); };
    bg.querySelector('#adm2-modal-cancel').onclick = bg.querySelector('#adm2-modal-x').onclick = () => close(null);
    bg.querySelector('#adm2-modal-ok').onclick = () => close(inp ? inp.value : true);
    bg.onclick = () => close(null);
    if (inp) inp.onkeydown = e => { if (e.key === 'Enter') close(inp.value); };
  });
}

// ─── RPC wrapper ──────────────────────────────────────────
async function adm2Rpc(fn, params) {
  const { data, error } = await supa.rpc(fn, params);
  if (error) throw new Error(error.message || 'Network error');
  if (data && data.success === false) throw new Error(data.error || 'Lỗi');
  return data;
}

// ─── 1. TỔNG QUAN ─────────────────────────────────────────
// Ca hệ thống tự đóng trong 30 ngày + phần đã được bổ sung giờ ra (dùng chung cho Tổng quan và thẻ Chấm công)
function adm2Khoang30() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' })), f = x => x.getFullYear() + '-' + pad(x.getMonth()+1) + '-' + pad(x.getDate());
  const den = f(d); d.setDate(d.getDate() - 30); return [f(d), den];
}
async function adm2LoadDashboard() {
  const el = document.getElementById('adm2-stats');
  if (!el.children.length) el.innerHTML = '<div class="nsq-ds"><div class="nsh-trong">Đang tải...</div></div>';   // [v19] giữ số cũ tới khi có số mới
  adm2TqCanhBao(); adm2TqNhatKy();
  try {
    const data = await adm2Rpc('fn_admin_dashboard', { p_admin: SESSION.ma });
    const d = data.data; ADM2.dashboardData = d;
    if (typeof nsNhoTongAdmin === 'function') nsNhoTongAdmin(d);   // [v19] số ở Trang chủ
    try {   // [v10.85] ca bị tự đóng CHƯA được bổ sung giờ ra
      const [yMin, yToday] = adm2Khoang30();
      const [acRes, bsRes] = await Promise.all([
        supa.from('cham_cong').select('ma_nv, ngay')
          .like('ghi_chu', '%AUTO-CLOSED%').lt('ngay', yToday).gte('ngay', yMin),
        supa.from('cham_cong').select('ma_nv, ngay')
          .eq('nguon', 'BO_SUNG_NV').eq('loai', 'RA_CA').lt('ngay', yToday).gte('ngay', yMin)
      ]);
      const boSung = new Set((bsRes.data||[]).map(r => r.ma_nv + '_' + r.ngay));
      d.chua_ket_thuc_ca = (acRes.data||[]).filter(r => !boSung.has(r.ma_nv + '_' + r.ngay)).length;
    } catch(e) { d.chua_ket_thuc_ca = null; }
    adm2VeSo();
  } catch (e) { el.innerHTML = adm2Loi(e, 'adm2LoadDashboard()'); }
}
function adm2VeSo() {
  const d = ADM2.dashboardData, el = document.getElementById('adm2-stats'); if (!d || !el) return;
  const pc = (a, b) => b > 0 ? Math.round(a / b * 100) + '%' : '';
  const o = (ten, v, phu, tab, man, cho) => {
    const mo = adm2CanTab(tab);
    return `<${mo ? `button type="button" onclick="adm2Toi('${tab}','${man || ''}')"` : 'div'}${cho && +v > 0 ? ' class="cho"' : ''}><span>${ten}</span><b>${adm2So(v)}</b><small>${phu || '&nbsp;'}</small></${mo ? 'button' : 'div'}>`;
  };
  const chActive = +d.ch_active || 0;   // cửa hàng ghi trạng thái "ĐANG HOẠT ĐỘNG", máy chủ đếm theo "ACTIVE" nên có khi trả 0 → chỉ hiện tổng
  el.innerHTML =
    `<div class="nsq-so-dai qt-so">` +
      o('Chấm công hôm nay', d.cc_hom_nay, 'lượt', 'chamcong', 'nay') +
      o('Phiên bán hôm nay', d.phien_hom_nay, adm2So(d.phien_da_mua_hom_nay) + ' đã mua · ' + pc(d.phien_da_mua_hom_nay, d.phien_hom_nay), 'phienbh', 'nay') +
      o('Phiên đang mở', d.phien_dang_mo, 'chưa đóng', 'phienbh', 'mo', 1) +
      o('Cảnh báo chờ duyệt', d.cb_chua_duyet, 'chấm công', 'canhbao', '', 1) +
      o('Đơn nghỉ chờ duyệt', d.don_nghi_cho_duyet, 'nghỉ phép', 'nghiphep', '', 1) +
      o('Ca tự đóng 30 ngày', d.chua_ket_thuc_ca, 'TB ' + (d.chua_ket_thuc_ca == null ? '–' : (d.chua_ket_thuc_ca / 30).toLocaleString('vi-VN', { maximumFractionDigits: 1 })) + ' / ngày', 'chamcong', 'dong', 1) +
    `</div><div class="nsq-so-dai qt-so">` +
      o('Nhân viên đang làm', d.nv_active, 'trên ' + adm2So(d.nv_total) + ' tài khoản', 'taikhoan', 'NV') +
      o('Quản lý đang làm', d.ql_active, 'trên ' + adm2So(d.ql_total) + ' tài khoản', 'taikhoan', 'QL') +
      o('Cửa hàng', chActive || d.ch_total, chActive ? 'trên ' + adm2So(d.ch_total) + ' tài khoản' : 'tài khoản', 'taikhoan', 'CH') +
      o('Đã đổi mật khẩu', d.nv_da_doi_mk, pc(d.nv_da_doi_mk, d.nv_total) + ' nhân viên', 'taikhoan', 'ALL') +
    `</div>`;
  const dem = (k, n) => { const i = document.getElementById('adm2-dem-' + k); if (i) { i.textContent = adm2So(n); i.hidden = !(+n > 0); } };
  dem('canhbao', d.cb_chua_duyet); dem('nghiphep', d.don_nghi_cho_duyet);
}
// Cảnh báo mới nhất đang chờ (8 dòng) — duyệt ngay tại Tổng quan
async function adm2TqCanhBao() {
  const el = document.getElementById('adm2-tq-cb'); if (!el) return;
  const co = adm2CanTab('canhbao'); el.closest('section').style.display = co ? '' : 'none';   // không được cấp thì ẩn cả khối, không để tiêu đề trống
  el.closest('.qt-tq').classList.toggle('mot', !co || !adm2CanTab('caidat')); if (!co) return;
  adm2Cho(el);
  try {
    const ds = await adm2LayCB('CHO_DUYET', 8);
    el.classList.remove('qt-tai-lai');
    el.innerHTML = ds.length ? adm2BangCB(ds, 'CHO_DUYET', true) : adm2Trong('Không còn cảnh báo chờ duyệt');
  } catch (e) { el.classList.remove('qt-tai-lai'); el.innerHTML = adm2Loi(e, 'adm2TqCanhBao()'); }
}
async function adm2TqNhatKy() {
  const el = document.getElementById('adm2-tq-nk'); if (!el) return;
  const hop = el.closest('section');
  if (!adm2CanTab('caidat')) { hop.style.display = 'none'; return; }
  hop.style.display = ''; adm2Cho(el);
  try { const ds = await adm2LayNhatKy(12); el.classList.remove('qt-tai-lai'); el.innerHTML = adm2NhatKyGon(ds); }
  catch (e) { el.classList.remove('qt-tai-lai'); el.innerHTML = adm2Loi(e, 'adm2TqNhatKy()'); }
}
// ─── Nhật ký quản trị ─────────────────────────────────────
const ADM2_VIEC = { SET_SETTING:'Đổi cài đặt', RESET_PASSWORD:'Đưa mật khẩu về mặc định', SET_PASSWORD:'Đặt mật khẩu', SET_ROLE:'Đổi vai trò', SET_STATUS:'Đổi trạng thái', FORCE_LOGOUT_ALL:'Đăng xuất toàn bộ', RESET_QUOTA:'Đặt lại lượt bổ sung ca' };
function adm2TenViec(v) { return ADM2_VIEC[v] || (/^[A-Z0-9_]+$/.test(v || '') ? _nsHoa(String(v).replace(/_/g, ' ')) : (v || '')); }
function adm2TenKhoa(k) { let t = ''; SETTINGS_SCHEMA.some(g => g.items.some(i => { if (i.key === k) { t = i.label; return true; } return false; })); return t; }
async function adm2LayNhatKy(n) { const d = await adm2Rpc('fn_admin_get_audit_log', { p_admin: SESSION.ma, p_limit: n }); return (d && d.data) || []; }
function adm2GiaTri(l, v) {
  if (v == null || v === '') return '';
  if (/PASS|PW|MAT_?KHAU/i.test(l.hanh_dong || '')) return '••••••';   // không bao giờ bày mật khẩu trong nhật ký
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v); return s === 'true' ? 'Bật' : s === 'false' ? 'Tắt' : s;
}
function adm2NhatKyGon(ds) {
  if (!ds.length) return adm2Trong('Chưa có thao tác nào', 'bang');
  return '<div class="nsq-ds qt-nk">' + ds.map(l => {
    const cu = adm2GiaTri(l, l.gia_tri_cu), moi = adm2GiaTri(l, l.gia_tri_moi);
    return `<div class="nsq-dong"><div class="nsq-ten"><b>${adm2Esc(adm2TenViec(l.hanh_dong))}</b><span>${adm2Esc(adm2TenKhoa(l.doi_tuong) || l.doi_tuong || '')}${moi ? ': ' + (cu ? adm2Esc(cu) + ' → ' : '') + adm2Esc(moi) : ''}</span></div><span class="nsq-phu">${adm2FmtTime(l.thoi_gian)}<br>${adm2Esc(l.nguoi || '')}</span></div>`;
  }).join('') + '</div>';
}

// ─── 2. CẢNH BÁO CHẤM CÔNG ────────────────────────────────
let _adm2CbFilter = 'CHO_DUYET'; // CHO_DUYET | DA_DUYET | TU_CHOI | ALL
let _adm2DnFilter = 'CHO_DUYET';
function adm2SuaTruoc(loai) { return loai === 'SAI CA' || loai === 'THIẾU CA'; }   // phải sửa giờ rồi mới duyệt được
function adm2NhanTT(tt) { return tt === 'DA_DUYET' ? '<span class="nsh-nhan-tt dat">Đã duyệt</span>' : tt === 'TU_CHOI' ? '<span class="nsh-nhan-tt loi">Từ chối</span>' : tt === 'DA_HUY' ? '<span class="nsh-nhan-tt mo">Đã hủy</span>' : '<span class="nsh-nhan-tt cho">Chờ duyệt</span>'; }

async function adm2LayCB(loc, gioiHan) {
  // [v10.85] Đảm bảo danh sách NV đã nạp để biết đội sale
  if (typeof _lsdNVList !== 'undefined' && !_lsdNVList && typeof _lsdLoadNVList === 'function') await _lsdLoadNVList().catch(()=>{});
  let q = supa.from('canh_bao').select('id, ngay, gio_chamcong, ma_nv, ten_nv_snapshot, ma_ch, ten_ch_snapshot, loai_canh_bao, noi_dung, giai_trinh, trang_thai, nguoi_duyet, thoi_gian_duyet, ghi_chu_duyet');
  if (loc === 'CHO_DUYET') q = q.in('trang_thai', ['DA_GIAI_TRINH','CHUA_GIAI_TRINH']);
  else if (loc === 'DA_DUYET' || loc === 'TU_CHOI') q = q.eq('trang_thai', loc);
  const { data, error } = await q.order('created_at', { ascending:false }).limit(gioiHan);
  if (error) throw error;
  const ds = data || [];
  if (ds.length) window._doiSaleMap = await _loadDoiSaleMapForRecords(ds);   // canh_bao không có device_info → tra thêm từ cham_cong
  ds.forEach(r => { ADM2.cb.ten[r.id] = { ma_nv: r.ma_nv, ngay: r.ngay }; });   // để dựng lại giờ công sau khi duyệt
  return ds;
}
function adm2SetCBFilter(filter){
  _adm2CbFilter = filter; ADM2.cb.chon.clear(); ADM2.cb.gioiHan = 200;
  document.querySelectorAll('.adm2-cb-tab').forEach(b => b.classList.toggle('on', b.dataset.cbFilter === filter));
  adm2LoadCBList();
}
async function adm2LoadCBList(){
  const el = document.getElementById('adm2-cb-listbody'); if (!el) return;
  const luot = ADM2.cb.luot = (ADM2.cb.luot || 0) + 1;
  adm2Cho(el);
  try {
    const ds = await adm2LayCB(_adm2CbFilter, ADM2.cb.gioiHan);
    if (luot !== ADM2.cb.luot) return;   // đã bấm sang bộ lọc khác
    ADM2.cb.ds = ds;
    const s = document.getElementById('adm2-cb-loai'), cu = s ? s.value : '';
    if (s) { const l = [...new Set(ds.map(r => r.loai_canh_bao).filter(Boolean))].sort(); s.innerHTML = '<option value="">Mọi loại cảnh báo</option>' + l.map(x => `<option value="${adm2Esc(x)}"${x === cu ? ' selected' : ''}>${adm2Esc(_nsHoa(x))}</option>`).join(''); }
    adm2VeCB();
  } catch (e) { if (luot === ADM2.cb.luot) el.innerHTML = adm2Loi(e, 'adm2LoadCBList()'); }
  finally { if (luot === ADM2.cb.luot) el.classList.remove('qt-tai-lai'); }
}
function adm2LocCB() {
  const q = adm2O('adm2-cb-tim'), l = adm2O('adm2-cb-loai');
  return ADM2.cb.ds.filter(r => (!l || r.loai_canh_bao === l) && (!q || [r.ten_nv_snapshot, r.ma_nv, r.ten_ch_snapshot, r.noi_dung, r.giai_trinh].some(x => String(x || '').nsCo(q))));
}
function adm2VeCB() {
  const el = document.getElementById('adm2-cb-listbody'); if (!el) return;
  const ds = adm2LocCB(), co = new Set(ds.map(r => String(r.id)));
  ADM2.cb.chon.forEach(id => { if (!co.has(id)) ADM2.cb.chon.delete(id); });
  adm2Dem('adm2-cb-dem', ds.length, ADM2.cb.ds.length, 'cảnh báo');
  el.innerHTML = ds.length ? adm2BangCB(ds, _adm2CbFilter, false) : adm2Trong(ADM2.cb.ds.length ? 'Không có cảnh báo khớp bộ lọc' : 'Không có cảnh báo nào', ADM2.cb.ds.length ? 'tim' : 'dung');
  adm2VeLoat();
}
function adm2BangCB(ds, loc, gon) {
  const cho = loc === 'CHO_DUYET', chonDuoc = !gon && cho;
  const dong = r => {
    const sua = adm2SuaTruoc(r.loai_canh_bao), roi = r.trang_thai === 'DA_DUYET' || r.trang_thai === 'TU_CHOI', id = String(r.id);
    const nutSua = `<button type="button" class="nsq-nut ${sua && !roi ? 'chinh' : 'hinh'}" title="Sửa giờ chấm công" aria-label="Sửa giờ chấm công" onclick="adm2OpenSuaLog('${r.ma_nv}','${r.ngay}','${id}')">${sua && !roi ? 'Sửa giờ' : nsIc('but')}</button>`;
    const viec = nutSua   // sai ca, thiếu ca: nút "Sửa giờ" thay cho Duyệt
      + (r.trang_thai !== 'DA_DUYET' && !sua ? `<button type="button" class="nsq-nut chinh" onclick="adm2DuyetCanhBao('${id}','${r.loai_canh_bao}')">Duyệt</button>` : '')
      + (r.trang_thai !== 'TU_CHOI' ? `<button type="button" class="nsq-nut do" onclick="adm2TuChoiCanhBao('${id}')">Từ chối</button>` : '')
      + (roi ? `<button type="button" class="nsq-nut hinh" title="Đặt lại Chờ duyệt" aria-label="Đặt lại Chờ duyệt" onclick="adm2RevertCanhBao('${id}')">${nsIc('hoanTac')}</button>` : '');
    const ten = r.ten_nv_snapshot || r.ma_nv;
    return `<div class="nsq-dong${ADM2.cb.chon.has(id) && chonDuoc ? ' on' : ''}" id="adm2-cb-${id}">
      ${chonDuoc ? `<span class="o-chon">${sua ? '' : `<input type="checkbox" aria-label="Chọn ${adm2Esc(ten)}"${ADM2.cb.chon.has(id) ? ' checked' : ''} onchange="adm2ChonCB('${id}',this.checked)">`}</span>` : ''}
      ${adm2Nguoi(r.ma_nv, ten, adm2Esc(r.ma_nv) + ' · ' + adm2CHCua(r))}
      <span class="o-gio">${gon ? adm2Esc(fmtNgay(r.ngay)).slice(0,5) + ' ' : ''}${r.gio_chamcong ? String(r.gio_chamcong).substring(0,5) : (gon ? '' : '–')}</span>
      <span class="o-nd"><b>${adm2Esc(_nsHoa(r.loai_canh_bao || ''))}</b>${r.noi_dung ? `<span>${adm2Esc(r.noi_dung)}</span>` : ''}${gon && r.giai_trinh ? `<span><i>Giải trình:</i> ${adm2Esc(r.giai_trinh)}</span>` : ''}</span>
      ${gon ? '' : `<span class="o-gt${r.giai_trinh || r.ghi_chu_duyet ? '' : ' khong'}">${r.giai_trinh ? adm2Esc(r.giai_trinh) : 'Chưa giải trình'}${r.ghi_chu_duyet ? `<span>Quản lý: ${adm2Esc(r.ghi_chu_duyet)}</span>` : ''}</span>`}
      ${cho ? '' : `<span class="o-tt">${adm2NhanTT(r.trang_thai)}${r.nguoi_duyet ? `<small>${adm2Esc(r.nguoi_duyet)}<br>${adm2FmtTime(r.thoi_gian_duyet)}</small>` : ''}</span>`}
      <span class="nsq-viec">${viec}</span>
    </div>`;
  };
  if (gon) return adm2Bang('cb gon', 'minmax(0,1fr) 88px minmax(0,1.25fr) 168px', [['Nhân viên'],['Ngày, giờ'],['Cảnh báo'],['','']], ds.map(dong).join(''));
  const ngay = {}; ds.forEach(r => (ngay[r.ngay] = ngay[r.ngay] || []).push(r));
  const than = Object.keys(ngay).sort().reverse().map(n => `<div class="nsq-nhom">${adm2Thu(n)}<span>${ngay[n].length} cảnh báo</span></div>` + ngay[n].map(dong).join('')).join('');
  const duocChon = ds.filter(r => !adm2SuaTruoc(r.loai_canh_bao)), het = duocChon.length && duocChon.every(r => ADM2.cb.chon.has(String(r.id)));
  return adm2Bang('cb' + (chonDuoc ? ' co-chon' : ''), (chonDuoc ? '18px ' : '') + 'minmax(0,1.15fr) 46px minmax(0,1.1fr) minmax(0,1fr) ' + (cho ? '' : '104px ') + (cho ? '184px' : '176px'),
    (chonDuoc ? [[`<input type="checkbox" aria-label="Chọn tất cả"${het ? ' checked' : ''} onchange="adm2ChonHetCB(this.checked)">`]] : []).concat([['Nhân viên'],['Giờ'],['Cảnh báo'],['Giải trình']], cho ? [] : [['Trạng thái','giua']], [['','']]),
    than, adm2Chan(ADM2.cb.ds, ADM2.cb.gioiHan, 'ADM2.cb.gioiHan+=300;adm2LoadCBList()'));
}
// ─ chọn nhiều
function adm2ChonCB(id, co) { ADM2.cb.chon[co ? 'add' : 'delete'](id); const d = document.getElementById('adm2-cb-' + id); if (d) d.classList.toggle('on', co); adm2VeLoat(); }
function adm2ChonHetCB(co) { ADM2.cb.chon.clear(); if (co) adm2LocCB().forEach(r => { if (!adm2SuaTruoc(r.loai_canh_bao)) ADM2.cb.chon.add(String(r.id)); }); adm2VeCB(); }
function adm2VeLoat() {
  const b = document.getElementById('adm2-cb-loat'); if (!b) return; const n = ADM2.cb.chon.size;
  b.style.display = n ? '' : 'none'; if (n) b.querySelector('span').textContent = 'Đã chọn ' + adm2So(n) + ' cảnh báo';
}
async function adm2LoatCB(duyet) {
  const ids = [...ADM2.cb.chon]; if (!ids.length) return;
  let lyDo = '';
  if (duyet) { if (!(await appConfirm('Các cảnh báo đã chọn được duyệt và tính lại giờ công.', { title:'Duyệt ' + ids.length + ' cảnh báo?', okLabel:'Duyệt' }))) return; }
  else { lyDo = await adm2HoiLyDo('Từ chối ' + ids.length + ' cảnh báo'); if (!lyDo) return; }
  const nut = document.querySelectorAll('#adm2-cb-loat button'); nut.forEach(b => b.disabled = true);
  let ok = 0, loi = '';
  for (const id of ids) {
    try {
      if (duyet) await adm2Rpc('fn_admin_duyet_cb_sau_sua', { p_admin: SESSION.ma, p_cb_id: id, p_da_sua_gio: false, p_ly_do: '' });
      else { const { data: r, error } = await supa.rpc('fn_admin_tu_choi_cb', { p_id: id, p_ly_do: lyDo, p_admin: SESSION.ma }); if (error || !r || !r.ok) throw new Error((r && (r.error || r.message)) || (error && error.message) || 'Không từ chối được'); }
      ok++;
    } catch (e) { loi = e.message; }
  }
  const cap = {}; ids.forEach(id => { const r = ADM2.cb.ten[id]; if (r) cap[r.ma_nv + '|' + r.ngay] = r; });
  for (const k in cap) await _rebuildCong(cap[k].ma_nv, cap[k].ngay);
  nut.forEach(b => b.disabled = false); ADM2.cb.chon.clear();
  adm2Toast((duyet ? 'Đã duyệt ' : 'Đã từ chối ') + ok + '/' + ids.length + (loi ? ' · ' + loi : ''), loi ? 'error' : 'success');
  adm2CbLamMoi();
}
// sau mỗi lần duyệt: làm mới đúng bảng đang hiện + số đếm
function adm2CbLamMoi() {
  if (currentPage === 'nhansu') { if (typeof _nsSubTab !== 'undefined' && _nsSubTab === 'lichsu') taiLichSuDuyet(); return; }   // gọi từ Nhân sự > Lịch sử duyệt
  if (ADM2.currentTab === 'tongquan') adm2LoadDashboard();
  else if (ADM2.currentTab === 'canhbao') { adm2LoadCBList(); adm2DemLai(); }
}
async function adm2DemLai() { try { const d = await adm2Rpc('fn_admin_dashboard', { p_admin: SESSION.ma }); if (d && d.data) { const c = ADM2.dashboardData; ADM2.dashboardData = d.data; if (c) d.data.chua_ket_thuc_ca = c.chua_ket_thuc_ca; adm2VeSo(); } } catch (e) {} }
async function adm2HoiLyDo(tieu) {
  const v = await nsHoiChu({ tieuDe: tieu, moTa: 'Nhân viên sẽ thấy lý do này.', nut: 'Từ chối', batBuoc: true, nhieuDong: true });
  return v == null ? '' : String(v).trim();
}

// [v9.45] Đặt lại trạng thái Chờ duyệt cho cảnh báo đã xử lý
async function adm2RevertCanhBao(id){
  if (!(await appConfirm('Cảnh báo trở về Chờ duyệt, giờ công được tính lại.', { title:'Đặt lại Chờ duyệt?', okLabel:'Đặt lại' }))) return;
  try {
    // [v18.82] Hoàn tác ĐỐI XỨNG với duyệt: RPC đảo cả cham_cong.xac_nhan về đúng trạng thái chờ → giờ công NV về đúng.
    const data = await adm2Rpc('fn_admin_revert_cb', { p_admin: SESSION.ma, p_cb_id: id });
    const _mn = (data && data.ma_nv) || null, _ng = (data && data.ngay) || null;
    if (_mn && _ng) await _rebuildCong(_mn, _ng); else await adm2DungCong(id);
    adm2Toast('Đã đặt lại', 'success');
    adm2CbLamMoi();
  } catch(e) { adm2Toast(e.message, 'error'); }
}

// [v14.6] Dựng lại bảng cặp giờ công cho NV+ngày sau khi sửa/thêm/xóa log hoặc duyệt cảnh báo.
// gio_cong_ngay_ch là bảng tính sẵn — nếu không gọi, giờ công KHÔNG cập nhật dù chấm công gốc đã đúng.
async function _rebuildCong(maNV, ngay) {
  if (!maNV || !ngay) return;
  try { await adm2Rpc('fn_tong_hop_ngay', { p_ma_nv: maNV, p_ngay: ngay }); }
  catch (e) { console.warn('[rebuild cong]', e); }
}
// Cảnh báo mở từ trang Quản trị hay từ Lịch sử duyệt (Nhân sự) đều phải dựng lại giờ công
async function adm2DungCong(id) {
  const r = (window._lsdCachedList || []).find(x => String(x.id) === String(id)) || ADM2.cb.ten[id];
  if (r) await _rebuildCong(r.maNV || r.ma_nv, r.ngay);
}

async function adm2DuyetCanhBao(id, loaiCb) {
  // [v10.85] SAI CA / THIẾU CA: mở thẳng hộp sửa giờ
  if (adm2SuaTruoc(loaiCb)) {
    const r = (window._lsdCachedList || []).find(x => String(x.id) === String(id)) || ADM2.cb.ten[id];
    if (r) { adm2OpenSuaLog(r.maNV || r.ma_nv, r.ngay, id); return; }
    adm2Toast('Cảnh báo "' + _nsHoa(loaiCb) + '" cần sửa giờ chấm công trước khi duyệt.', 'error');
    return;
  }
  try {
    await adm2Rpc('fn_admin_duyet_cb_sau_sua', { p_admin: SESSION.ma, p_cb_id: id, p_da_sua_gio: false, p_ly_do: '' });
    await adm2DungCong(id);   // [v14.6] cộng giờ sau khi duyệt
    adm2Toast('Đã duyệt', 'success');
    adm2BoDong('adm2-cb-' + id);
    adm2CbLamMoi();
  } catch (e) { adm2Toast(e.message, 'error'); }
}
function adm2BoDong(id) { const r = document.getElementById(id); if (r && (ADM2.currentTab !== 'canhbao' || _adm2CbFilter === 'CHO_DUYET')) r.remove(); }

// [v18.103] Từ chối qua fn_admin_tu_choi_cb → cập nhật + GỬI THÔNG BÁO tới chuông NV.
async function adm2TuChoiCanhBao(id) {
  const lyDo = await adm2HoiLyDo('Từ chối cảnh báo'); if (!lyDo) return;
  try {
    const { data: r, error: eRpc } = await supa.rpc('fn_admin_tu_choi_cb', { p_id: id, p_ly_do: lyDo, p_admin: SESSION.ma });
    // [v18.248] Bảng canh_bao đã khóa ghi trực tiếp → chỉ từ chối qua hàm máy chủ
    if (eRpc || !r || !r.ok) throw new Error((r && (r.error || r.message)) || (eRpc && eRpc.message) || 'Không từ chối được cảnh báo');
    await adm2DungCong(id);
    adm2Toast('Đã từ chối và báo nhân viên', 'success');
    adm2BoDong('adm2-cb-' + id);
    adm2CbLamMoi();
  } catch (e) { adm2Toast(e.message, 'error'); }
}
async function adm2DuyetAllCanhBao() {
  const n = ADM2.dashboardData && ADM2.dashboardData.cb_chua_duyet;
  if (!(await appConfirm('Duyệt mọi cảnh báo đang chờ trên toàn hệ thống' + (n ? ' (' + adm2So(n) + ')' : '') + ', kể cả cảnh báo chưa giải trình.', { title:'Duyệt tất cả cảnh báo?', okLabel:'Duyệt tất cả' }))) return;
  try {
    const data = await adm2Rpc('fn_admin_duyet_all_canh_bao', { p_admin: SESSION.ma });
    adm2Toast('Đã duyệt ' + (data.approved || 0) + ' cảnh báo', 'success');
    adm2CbLamMoi();
  } catch (e) { adm2Toast(e.message, 'error'); }
}
// [v8.1] Mở tab Nhân sự > Lịch sử duyệt
function adm2OpenLichSuDuyet() {
  goToPage('nhansu');
  setTimeout(() => { try { setNSSubTab('lichsu'); } catch(e){} }, 100);
}

// ════════════════════════════════════════════════════════════════════
// 3. CÀI ĐẶT HỆ THỐNG — danh mục bên trái | biểu mẫu bên phải (thẻ Cài đặt). dv = đơn vị ghi cạnh ô
//    Sửa bao nhiêu ô cũng được, qua lại giữa các nhóm không mất; bấm Lưu MỘT lần cho tất cả.
// ════════════════════════════════════════════════════════════════════
const SETTINGS_SCHEMA = [
  { group: 'cham_cong', title: 'Chấm công', items: [
    { key:'cc.fresh_seconds',         label:'Vị trí và ảnh còn hiệu lực trong', type:'number', min:15, max:300, dv:'giây' },
    { key:'cc.gps_radius_m',          label:'Bán kính vị trí hợp lệ quanh cửa hàng', type:'number', min:30, max:500, dv:'mét' },
    { key:'cc.gps_weak_threshold_m',  label:'Cảnh báo vị trí yếu khi sai số vượt', type:'number', min:30, max:500, dv:'mét' },
    { key:'cc.bo_sung_lui_days',      label:'Được bổ sung ca lùi tối đa', type:'number', min:0, max:60, dv:'ngày', hint:'0 là chỉ hôm nay, 1 là thêm hôm qua' },
    { key:'cc.bo_sung_quota_thang',   label:'Số lượt bổ sung ca mỗi tháng của một nhân viên', type:'number', min:0, max:30, dv:'lượt' },
    { key:'cc.bo_sung_chan_gio',      label:'Giờ ngừng nhận bổ sung ca của hôm nay', type:'number', min:0, max:24, dv:'giờ', hint:'24 là nhận cả ngày' },
    { key:'cc.auto_close_gio',        label:'Giờ hệ thống tự đóng ca quên ra', type:'number', min:0, max:23, dv:'giờ', hint:'Lưu xong, vào Thao tác hệ thống bấm Áp dụng giờ tự đóng ca' },
    { key:'cc.nhac_chamcong_bat',     label:'Nhắc chấm công', type:'bool' },
    { key:'cc.nhac_chamcong_gio',     label:'Giờ nhắc chấm công', type:'text', hint:'Dạng giờ:phút, ví dụ 07:45' },
  ]},
  { group: 'lich_ca', title: 'Lịch ca', items: [
    { key:'lc.cho_phep_tuan_hien_tai', label:'Nhân viên được gửi, sửa lịch tuần hiện tại', type:'bool',
      hint:'Bật: gửi thẳng, ẩn nút Xin đổi lịch. Tắt: chỉ nghỉ phép đột xuất, hiện nút Xin đổi lịch.' },
  ]},
  { group: 'nghi_phep', title: 'Nghỉ phép', items: [
    { key:'np.bat_buoc_anh',          label:'Bắt buộc ảnh đính kèm', type:'bool' },
    { key:'np.toi_thieu_truoc_ngay',  label:'Xin nghỉ trước ít nhất', type:'number', min:0, max:30, dv:'ngày' },
  ]},
  { group: 'duyet', title: 'Duyệt và thông báo', items: [
    { key:'duyet.auto_gps_yeu_m',     label:'Tự duyệt vị trí yếu khi sai số không quá', type:'number', min:0, max:1000, dv:'mét', hint:'0 là tắt' },
    { key:'duyet.auto_bo_sung_cung_ch', label:'Tự duyệt bổ sung ca cùng cửa hàng', type:'bool' },
    { key:'duyet.gui_tb_qlns_bo_sung',  label:'Báo quản lý nhân sự khi có bổ sung ca', type:'bool' },
  ]},
  { group: 'giao_dien', title: 'Hiển thị và đăng nhập', items: [
    { key:'lichhd.enabled',           label:'Lịch hoạt động cửa hàng', type:'bool' },
    { key:'ui.nv_xem_bxh',            label:'Nhân viên xem bảng xếp hạng bán hàng', type:'bool' },
    { key:'ui.bxh_top_n',             label:'Số nhân viên trong bảng xếp hạng', type:'number', min:5, max:50, dv:'người' },
    { key:'ui.persistent_login',      label:'Nhớ đăng nhập', type:'bool' },
    { key:'ui.session_expire_days',   label:'Hết hạn đăng nhập sau', type:'number', min:1, max:90, dv:'ngày' },
  ]},
  { group: 'he_thong', title: 'Bảo trì', items: [
    { key:'sys.maintenance_mode',     label:'Chế độ bảo trì', type:'bool', warn:true, hint:'Bật là toàn hệ thống không chấm công được' },
    { key:'sys.maintenance_message',  label:'Câu báo khi bảo trì', type:'text', dai:true },
  ]},
];
const SETTINGS_IC = { cham_cong:'gio', lich_ca:'lich', nghi_phep:'bang', duyet:'dung', giao_dien:'manHinh', he_thong:'canh', hanh_dong:'caiDat', nhat_ky:'hoanTac' };

let _settingsLoading = false;
let _settingsActiveGroup = 'cham_cong';
let _settingsSearchQ = '';
let _setNhap = {};   // ô đã sửa chưa lưu: khoá → giá trị

async function adm2MoCaiDat(){
  const el = document.getElementById('adm2-cd'); if (!el) return;
  if (el.children.length) { _settingsRenderPage(); return; }
  if (_settingsLoading) return; _settingsLoading = true;
  el.innerHTML = '<div class="nsq-ds"><div class="nsh-trong">Đang tải...</div></div>';
  try { await _loadAllSettings(); _settingsRenderPage(); }
  catch(e){ el.innerHTML = adm2Loi(e, 'adm2MoCaiDat()'); }
  finally { _settingsLoading = false; }
}
function _setGoc(key){ return _getSetting(key, ''); }
function _setGiaTri(key){ return key in _setNhap ? _setNhap[key] : _setGoc(key); }
function _setMuc(key){ let m = null; SETTINGS_SCHEMA.some(g => g.items.some(i => { if (i.key === key) { m = i; return true; } return false; })); return m; }

function _settingsRenderPage(){
  const el = document.getElementById('adm2-cd'); if (!el) return;
  const muc = (k, ten, so) => `<button type="button" class="qt-cd-muc${_settingsActiveGroup === k && !_settingsSearchQ ? ' on' : ''}" data-nhom="${k}" onclick="_settingsSwitchGroup('${k}')">${nsIc(SETTINGS_IC[k] || 'caiDat')}<span>${ten}</span>${so ? `<i>${so}</i>` : ''}</button>`;
  el.innerHTML = `<div class="qt-cd">
      <aside class="qt-cd-trai">
        <input id="set-search-input" class="nsh-o tim" type="search" placeholder="Tìm cài đặt" aria-label="Tìm cài đặt" value="${adm2Esc(_settingsSearchQ)}" oninput="_settingsOnSearch(this.value)">
        <nav class="qt-cd-nav">${SETTINGS_SCHEMA.map(g => muc(g.group, g.title, g.items.length)).join('')}<hr>${muc('hanh_dong', 'Thao tác hệ thống')}${muc('nhat_ky', 'Nhật ký quản trị')}</nav>
      </aside>
      <div class="qt-cd-phai" id="set-content"></div>
    </div>`;
  _settingsVeThan();
}
function _settingsVeThan(){
  const el = document.getElementById('set-content'); if (!el) return;
  const q = _settingsSearchQ.trim();
  if (q) el.innerHTML = _settingsRenderSearch(q);
  else if (_settingsActiveGroup === 'hanh_dong') el.innerHTML = _settingsRenderActions();
  else if (_settingsActiveGroup === 'nhat_ky') { _settingsNhatKy(el); }
  else el.innerHTML = _settingsRenderGroup(_settingsActiveGroup);
  _setVeChan();
}
function _settingsSwitchGroup(g){
  _settingsActiveGroup = g; _settingsSearchQ = '';
  _settingsRenderPage();
  try { const on = document.querySelector('#adm2-cd .qt-cd-muc.on'); on.parentNode.scrollLeft = on.offsetLeft - 60; } catch(e){}   // điện thoại: giữ mục đang chọn trong tầm nhìn
}
function _settingsOnSearch(q){
  _settingsSearchQ = q || '';
  document.querySelectorAll('#adm2-cd .qt-cd-muc').forEach(b => b.classList.toggle('on', !_settingsSearchQ.trim() && b.dataset.nhom === _settingsActiveGroup));
  _settingsVeThan();
}
function _settingsKhung(ten, phu, dong){
  return `<div class="nsh-the qt-cd-the"><div class="qt-cd-dau"><h3>${ten}</h3><span>${phu}</span></div>${dong}
    <div class="qt-cd-chan" id="set-chan"><span id="set-dem"></span><button type="button" class="nsh-nut phu nho" id="set-bo" onclick="_setBoHet()">Bỏ thay đổi</button><button type="button" class="nsh-nut nho" id="set-luu" onclick="_setLuuHet()">Lưu thay đổi</button></div></div>`;
}
function _settingsRenderSearch(q){
  const ds = [];
  SETTINGS_SCHEMA.forEach(g => g.items.forEach(i => { if (i.label.nsCo(q) || i.key.nsCo(q) || (i.hint||'').nsCo(q) || g.title.nsCo(q)) ds.push([i, g.title]); }));
  if (!ds.length) return adm2Trong('Không có cài đặt khớp "' + adm2Esc(q) + '"', 'tim');
  return _settingsKhung('Kết quả tìm', ds.length + ' mục', ds.map(x => _settingsCardHtml(x[0], x[1])).join(''));
}
function _settingsRenderGroup(group){
  const g = SETTINGS_SCHEMA.find(x => x.group === group); if (!g) return '';
  return _settingsKhung(g.title, g.items.length + ' mục', g.items.map(i => _settingsCardHtml(i)).join(''));
}
function _settingsCardHtml(item, nhom){
  const key = item.key, sk = key.replace(/\./g, '_'), v = _setGiaTri(key), md = window.APP_SETTINGS_DEFAULTS[key];
  const mdChu = item.type === 'bool' ? (String(md) === 'true' ? 'Bật' : 'Tắt') : md + (item.dv ? ' ' + item.dv : '');
  const bat = v === true || v === 'true';
  const o = item.type === 'bool'
    ? `<label class="qt-gat"><input type="checkbox" role="switch" id="set-inp-${sk}"${bat ? ' checked' : ''} onchange="_setMarkDirty('${key}')"><i></i></label>`
    : item.type === 'number'
      ? `<input type="number" inputmode="numeric" id="set-inp-${sk}" class="nsh-o so" value="${adm2Esc(v)}"${item.min != null ? ` min="${item.min}"` : ''}${item.max != null ? ` max="${item.max}"` : ''} oninput="_setMarkDirty('${key}')"><em>${item.dv || ''}</em>`
      : `<input type="text" id="set-inp-${sk}" class="nsh-o${item.dai ? ' dai' : ' ngan'}" value="${adm2Esc(v)}" oninput="_setMarkDirty('${key}')">`;
  return `<div class="qt-cd-dong${key in _setNhap ? ' sua' : ''}${item.warn && bat ? ' canh' : ''}" id="set-card-${sk}" data-key="${adm2Esc(key)}" data-type="${item.type}">
    <label class="qt-cd-chu" for="set-inp-${sk}"><b>${adm2Esc(item.label)}</b><span>${[nhom, item.hint, md !== undefined ? 'Mặc định ' + adm2Esc(mdChu) : ''].filter(Boolean).join(' · ')}</span></label>
    <div class="qt-cd-o">${md !== undefined ? `<button type="button" class="nsq-nut hinh" id="set-reset-${sk}" title="Về mặc định" aria-label="Về mặc định" onclick="_setReset('${key}')"${String(v) === String(md) ? ' style="visibility:hidden"' : ''}>${nsIc('hoanTac')}</button>` : ''}${o}</div>
  </div>`;
}
function _setDoc(key){ const i = document.getElementById('set-inp-' + key.replace(/\./g, '_')), m = _setMuc(key); if (!i || !m) return undefined; return m.type === 'bool' ? i.checked : m.type === 'number' ? (i.value === '' ? NaN : Number(i.value)) : String(i.value); }
function _setMarkDirty(key){
  const sk = key.replace(/\./g, '_'), v = _setDoc(key), md = window.APP_SETTINGS_DEFAULTS[key];
  if (String(v) === String(_setGoc(key))) delete _setNhap[key]; else _setNhap[key] = v;
  const c = document.getElementById('set-card-' + sk), r = document.getElementById('set-reset-' + sk), m = _setMuc(key);
  if (c) { c.classList.toggle('sua', key in _setNhap); c.classList.toggle('canh', !!(m && m.warn && v === true)); }
  if (r) r.style.visibility = String(v) === String(md) ? 'hidden' : '';
  _setVeChan();
}
function _setVeChan(){
  const ks = Object.keys(_setNhap), c = document.getElementById('set-chan');
  if (c) {
    c.classList.toggle('co', !!ks.length);
    document.getElementById('set-dem').textContent = ks.length ? ks.length + ' thay đổi chưa lưu' : 'Chưa có thay đổi';
    document.getElementById('set-luu').disabled = document.getElementById('set-bo').disabled = !ks.length;
  }
  document.querySelectorAll('#adm2-cd .qt-cd-muc').forEach(b => { const g = SETTINGS_SCHEMA.find(x => x.group === b.dataset.nhom); b.classList.toggle('sua', !!(g && g.items.some(i => i.key in _setNhap))); });
}
function _setBoHet(){ _setNhap = {}; _settingsVeThan(); }
function _setReset(key){
  const md = window.APP_SETTINGS_DEFAULTS[key], i = document.getElementById('set-inp-' + key.replace(/\./g, '_')); if (md === undefined || !i) return;
  if (i.type === 'checkbox') i.checked = String(md) === 'true'; else i.value = md;
  _setMarkDirty(key);
}
async function _setLuuHet(){
  const ks = Object.keys(_setNhap); if (!ks.length) return;
  for (const k of ks) {   // ô số trống hoặc ngoài khoảng cho phép → không gửi (trước đây ô trống lưu thành 0)
    const m = _setMuc(k), v = _setNhap[k];
    if (m.type === 'number' && (isNaN(v) || (m.min != null && v < m.min) || (m.max != null && v > m.max))) { nsToast(m.label + ': nhập số từ ' + m.min + ' đến ' + m.max, 'warn'); const i = document.getElementById('set-inp-' + k.replace(/\./g, '_')); if (i) i.focus(); return; }
  }
  if (_setNhap['sys.maintenance_mode'] === true && !(await appConfirm('Mọi cửa hàng sẽ không chấm công được cho tới khi tắt.', { title:'Bật chế độ bảo trì?', okLabel:'Bật bảo trì', danger:true }))) return;
  const nut = document.getElementById('set-luu'); if (nut) { nut.disabled = true; nut.textContent = 'Đang lưu…'; }
  let ok = 0, loi = '';
  for (const k of ks) { const r = await _setSave(k, _setNhap[k]); if (r === true) { delete _setNhap[k]; ok++; } else loi = r; }
  try { localStorage.setItem('_app_settings', JSON.stringify(window.APP_SETTINGS)); } catch(e){}   // [v18.61] đồng bộ bộ nhớ lúc mở app
  _applySettingsToRuntime();
  nsToast(loi ? 'Lưu được ' + ok + '/' + ks.length + ' · ' + loi : 'Đã lưu ' + ok + ' cài đặt', loi ? 'warn' : 'ok');
  _settingsVeThan();
}
async function _setSave(key, value){
  try {
    const { data, error } = await supa.rpc('fn_admin_set_setting', { p_admin: SESSION.ma, p_key: key, p_value: value });
    if (error || !data || !data.success) return (data && data.error) || (error && error.message) || 'Lỗi';
    window.APP_SETTINGS[key] = value; return true;
  } catch(e) { return e.message; }
}

// ─ Thao tác hệ thống
function _settingsRenderActions(){
  const ds = [
    ['tai','Tải Excel chấm công','Mọi lượt chấm công trong một tháng','Tải về','settingsDownloadCCExcel(this)'],
    ['tai','Tải Excel bán hàng','Mọi phiên bán hàng trong một tháng','Tải về','settingsDownloadBHExcel(this)'],
    ['nguoi2','Đồng bộ nhân viên, cửa hàng','Lấy lại danh sách từ Google Sheet, mất 30–60 giây','Đồng bộ','settingsSyncDanhSach(this)'],
    ['hoanTac','Đặt lại lượt bổ sung ca','Cho một nhân viên, trong tháng này','Đặt lại','settingsResetQuotaModal(this)'],
    ['gio','Áp dụng giờ tự đóng ca','Dùng giờ đang đặt ở nhóm Chấm công','Áp dụng','settingsRescheduleAutoClose(this)'],
    ['taiLai','Báo bản mới cho mọi máy','Máy nào đang chạy bản cũ sẽ tự tải bản ' + adm2Esc((window.APP_SETTINGS_DEFAULTS || {})['sys.cache_version'] || ''),'Báo','settingsBumpCacheVersion(this)'],
    ['cam','Đăng xuất toàn bộ người dùng','Ai cũng phải đăng nhập lại, kể cả bạn','Đăng xuất','settingsForceLogoutAll(this)', 1],
  ];
  return `<div class="nsh-the qt-cd-the"><div class="qt-cd-dau"><h3>Thao tác hệ thống</h3></div>${ds.map(a => `<div class="qt-cd-dong"><span class="nsh-dong-ic${a[5] ? ' loi' : ''}">${nsIc(a[0])}</span><div class="qt-cd-chu"><b>${a[1]}</b><span>${a[2]}</span></div><div class="qt-cd-o"><button type="button" class="nsq-nut${a[5] ? ' do' : ''}" onclick="${a[4]}">${a[3]}</button></div></div>`).join('')}</div>`;
}
async function _settingsNhatKy(el){
  el.innerHTML = '<div class="nsq-ds"><div class="nsh-trong">Đang tải...</div></div>';
  try {
    const ds = await adm2LayNhatKy(100);
    if (_settingsActiveGroup !== 'nhat_ky' || _settingsSearchQ.trim()) return;
    el.innerHTML = !ds.length ? adm2Trong('Chưa có thao tác nào', 'bang') : adm2Bang('nk', '96px 84px minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.2fr)', [['Lúc'],['Người'],['Việc'],['Đối tượng'],['Cũ → Mới']], ds.map(l => {
      const cu = adm2GiaTri(l, l.gia_tri_cu), moi = adm2GiaTri(l, l.gia_tri_moi);
      return `<div class="nsq-dong"><span class="o-tt nsq-phu">${adm2FmtTime(l.thoi_gian)}</span><span class="o-phu">${adm2Esc(l.nguoi || '')}</span><b class="o-ten">${adm2Esc(adm2TenViec(l.hanh_dong))}</b><span class="o-phu">${adm2Esc(adm2TenKhoa(l.doi_tuong) || l.doi_tuong || '')}${l.ghi_chu ? `<small>${adm2Esc(l.ghi_chu)}</small>` : ''}</span><span class="o-phu">${cu || moi ? (cu ? adm2Esc(cu) + ' → ' : '') + `<b>${adm2Esc(moi)}</b>` : ''}</span></div>`;
    }).join(''));
  } catch(e) { el.innerHTML = adm2Loi(e, "_settingsSwitchGroup('nhat_ky')"); }
}

// [v10.85] nút đang chạy
function _setActionBusy(btn, busy, busyText){
  if (!btn) return;
  if (busy) { btn._goc = btn.textContent; btn.disabled = true; btn.textContent = busyText || 'Đang chạy…'; }
  else { if (btn._goc) btn.textContent = btn._goc; btn.disabled = false; }
}

function adm2ChonThang(){
  const d = new Date(nsHomNayVN() + 'T00:00:00'), ds = [];
  for (let i = 0; i < 13; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); ds.push({ value: x.getFullYear() + '-' + pad(x.getMonth()+1), label: 'Tháng ' + (x.getMonth()+1) + '/' + x.getFullYear() }); }
  return adm2Modal({ title:'Chọn tháng cần tải', type:'select', value: ds[0].value, options: ds, okLabel:'Tải về' });
}
async function settingsForceLogoutAll(btn){
  const ok = await appConfirm('Mọi người, kể cả bạn, sẽ phải đăng nhập lại.', { title:'Đăng xuất toàn bộ người dùng?', okLabel:'Đăng xuất hết', danger:true });
  if (!ok) return;
  _setActionBusy(btn, true, 'Đang chạy…');
  try {
    const { data, error } = await supa.rpc('fn_admin_force_logout_all', { p_admin: SESSION.ma });
    if (error || !data || !data.success) {
      _setActionBusy(btn, false);
      showToast('⚠ ' + ((data && data.error) || (error && error.message)), 'warn');
      return;
    }
    nsToast('Đã đăng xuất toàn bộ', 'ok');
    setTimeout(()=>location.reload(), 1500);
  } catch(e) { _setActionBusy(btn, false); showToast('⚠ ' + e.message, 'warn'); }
}

async function settingsBumpCacheVersion(btn){
  const ok = await appConfirm('Máy nào đang chạy bản cũ hơn sẽ tự tải bản mới trong lần mở tới.', { title:'Báo bản mới cho mọi máy?', okLabel:'Báo bản mới' });
  if (!ok) return;
  _setActionBusy(btn, true, 'Đang báo…');
  // [v19.5] app so SỐ PHIÊN BẢN (03-router.js) → gửi đúng bản đang chạy; trước đây gửi dấu thời gian nên không máy nào nhận ra bản mới
  const newVer = window.APP_SETTINGS_DEFAULTS['sys.cache_version'];
  try {
    const { data, error } = await supa.rpc('fn_admin_set_setting', { p_admin: SESSION.ma, p_key: 'sys.cache_version', p_value: newVer });
    _setActionBusy(btn, false);
    if (error || !data || !data.success) {
      showToast('⚠ ' + ((data && data.error) || (error && error.message) || 'Lỗi'), 'warn');
      return;
    }
    nsToast('Đã báo bản ' + newVer + ' cho mọi máy', 'ok');
  } catch(e) { _setActionBusy(btn, false); showToast('⚠ ' + e.message, 'warn'); }
}

async function settingsResetQuotaModal(btn){
  const maNV = await adm2Modal({ title:'Đặt lại lượt bổ sung ca', sub:'Nhân viên được dùng lại đủ lượt của tháng này.', type:'prompt', placeholder:'Mã nhân viên, ví dụ NS01234', okLabel:'Đặt lại' });
  if (!maNV) return;
  _setActionBusy(btn, true, 'Đang đặt lại…');
  try {
    const { data, error } = await supa.rpc('fn_admin_reset_quota_bo_sung', {
      p_admin: SESSION.ma, p_ma_nv: maNV.trim(), p_thang: null
    });
    _setActionBusy(btn, false);
    if (error || !data || !data.success) {
      showToast('⚠ ' + ((data && data.error) || (error && error.message)), 'warn');
      return;
    }
    nsToast('Đã đặt lại lượt bổ sung ca cho ' + maNV + ', tháng ' + data.thang, 'ok');
  } catch(e) { _setActionBusy(btn, false); showToast('⚠ ' + e.message, 'warn'); }
}

async function settingsRescheduleAutoClose(btn){
  const ok = await appConfirm('Hệ thống dùng giờ tự đóng ca đang lưu ở nhóm Chấm công.', { title:'Áp dụng giờ tự đóng ca?', okLabel:'Áp dụng' });
  if (!ok) return;
  _setActionBusy(btn, true, 'Đang áp dụng…');
  try {
    const { data, error } = await supa.rpc('fn_admin_reschedule_auto_close', { p_admin: SESSION.ma });
    _setActionBusy(btn, false);
    if (error || !data || !data.success) {
      showToast('⚠ ' + ((data && data.error) || (error && error.message)), 'warn');
      return;
    }
    nsToast('Ca quên ra sẽ tự đóng lúc ' + data.gio_vn + ' giờ', 'ok');
  } catch(e) { _setActionBusy(btn, false); showToast('⚠ ' + e.message, 'warn'); }
}

async function settingsSyncDanhSach(btn){
  const ok = await appConfirm('Lấy lại danh sách nhân viên và cửa hàng từ Google Sheet, mất 30–60 giây.', { title:'Đồng bộ danh sách?', okLabel:'Đồng bộ' });
  if (!ok) return;
  _setActionBusy(btn, true, 'Đang đồng bộ…');
  try {
    const url = SCRIPT_URL + '?action=dongBoToanBo&maNV=' + encodeURIComponent(SESSION.ma);
    const res = await fetch(url);
    const txt = await res.text();
    let data; try { data = JSON.parse(txt); } catch(e) { data = { success: false, error: 'Phản hồi không hợp lệ' }; }
    _setActionBusy(btn, false);
    if (data && data.success) {
      nsToast('Đồng bộ xong', 'ok');
    } else {
      showToast('⚠ ' + (data.error || 'Đồng bộ lỗi'), 'warn');
    }
  } catch(e) { _setActionBusy(btn, false); showToast('⚠ ' + e.message, 'warn'); }
}

// [v10.85] Lazy-load SheetJS để xuất XLSX thật (không phải CSV)
function _loadSheetJS(){
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (window._xlsxLoading) return window._xlsxLoading;
  window._xlsxLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    s.onload = () => resolve(window.XLSX);
    s.onerror = () => reject(new Error('Không tải được thư viện Excel'));
    document.head.appendChild(s);
  });
  return window._xlsxLoading;
}

async function _xlsxDownload(filename, sheetName, rows){
  const XLSX = await _loadSheetJS();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  // Set column width tự động
  if (rows.length) {
    const cols = rows[0].map((_, ci) => {
      let max = 8;
      rows.forEach(r => { const v = r[ci] != null ? String(r[ci]) : ''; if (v.length > max) max = v.length; });
      return { wch: Math.min(max + 2, 40) };
    });
    ws['!cols'] = cols;
  }
  // Style header (bold)
  if (rows[0]) {
    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let c = range.s.c; c <= range.e.c; c++){
      const addr = XLSX.utils.encode_cell({ r:0, c });
      if (ws[addr]) ws[addr].s = { font: { bold: true } };
    }
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName || 'Sheet1');
  XLSX.writeFile(wb, filename);
}

async function settingsDownloadCCExcel(btn){
  const thang = await adm2ChonThang();
  if (thang === null) return;
  let yyyyMm = thang ? thang.trim() : null;
  if (!yyyyMm) {
    const d = new Date();
    yyyyMm = d.getFullYear() + '-' + pad(d.getMonth()+1);
  }
  if (!/^\d{4}-\d{2}$/.test(yyyyMm)) { showToast('Chọn lại tháng','warn'); return; }
  _setActionBusy(btn, true, 'Đang tải…');
  try {
    const startD = yyyyMm + '-01';
    const [y, m] = yyyyMm.split('-').map(Number);
    const endD = new Date(y, m, 0); // ngày cuối tháng
    const endStr = y + '-' + pad(m) + '-' + pad(endD.getDate());
    // Pagination 1000 rows
    let all = []; let offset = 0;
    while (true) {
      const { data, error } = await supa.from('cham_cong')
        .select('ngay, ma_nv, ten_nv_snapshot, ma_ch, ten_ch_snapshot, loai, thoi_gian, xac_nhan, trang_thai_o, gps_accuracy, nguon, ghi_chu')
        .gte('ngay', startD).lte('ngay', endStr)
        .order('ngay', { ascending: false }).order('thoi_gian')
        .range(offset, offset + 999);
      if (error) { _setActionBusy(btn, false); showToast('⚠ ' + error.message, 'warn'); return; }
      if (!data || !data.length) break;
      all = all.concat(data);
      if (data.length < 1000) break;
      offset += 1000;
      if (offset > 50000) break; // safety
    }
    if (!all.length) { _setActionBusy(btn, false); showToast('Không có dữ liệu tháng này', 'warn'); return; }
    const rows = [['Ngày', 'Mã NV', 'Tên NV', 'Mã CH', 'Tên CH', 'Loại', 'Thời gian', 'Xác nhận', 'Trạng thái', 'Sai số vị trí (m)', 'Nguồn', 'Ghi chú']];
    all.forEach(r => rows.push([
      r.ngay, r.ma_nv, r.ten_nv_snapshot||'', r.ma_ch||'', r.ten_ch_snapshot||'',
      r.loai||'', r.thoi_gian||'', r.xac_nhan||'', r.trang_thai_o||'',
      r.gps_accuracy||'', r.nguon||'', r.ghi_chu||''
    ]));
    await _xlsxDownload('cham_cong_' + yyyyMm + '.xlsx', 'Chấm công ' + yyyyMm, rows);
    _setActionBusy(btn, false);
    nsToast('Đã tải ' + all.length + ' dòng', 'ok');
  } catch(e) { _setActionBusy(btn, false); showToast('⚠ ' + e.message, 'warn'); }
}

async function settingsDownloadBHExcel(btn){
  const thang = await adm2ChonThang();
  if (thang === null) return;
  let yyyyMm = thang ? thang.trim() : null;
  if (!yyyyMm) {
    const d = new Date();
    yyyyMm = d.getFullYear() + '-' + pad(d.getMonth()+1);
  }
  if (!/^\d{4}-\d{2}$/.test(yyyyMm)) { showToast('Chọn lại tháng','warn'); return; }
  _setActionBusy(btn, true, 'Đang tải…');
  try {
    const startD = yyyyMm + '-01';
    const [y, m] = yyyyMm.split('-').map(Number);
    const endD = new Date(y, m, 0);
    const endStr = y + '-' + pad(m) + '-' + pad(endD.getDate());
    let all = []; let offset = 0;
    while (true) {
      const { data, error } = await supa.from('phien_ban_hang')
        .select('ngay, ma_ch, ten_ch_snapshot, khu_vuc, ma_nv, ten_nv_snapshot, gio_mo, gio_dong, trang_thai, ket_qua, ly_do_khong_mua, thoi_luong_phut, tong_gia_tri, sp_quan_tam_text, sp_da_mua_text, ghi_chu')
        .gte('ngay', startD).lte('ngay', endStr)
        .order('ngay', { ascending: false }).order('gio_mo')
        .range(offset, offset + 999);
      if (error) { _setActionBusy(btn, false); showToast('⚠ ' + error.message, 'warn'); return; }
      if (!data || !data.length) break;
      all = all.concat(data);
      if (data.length < 1000) break;
      offset += 1000;
      if (offset > 50000) break;
    }
    if (!all.length) { _setActionBusy(btn, false); showToast('Không có dữ liệu tháng này', 'warn'); return; }
    const rows = [['Ngày', 'Mã CH', 'Tên CH', 'Khu vực', 'Mã NV', 'Tên NV', 'Giờ mở', 'Giờ đóng', 'Trạng thái', 'Kết quả', 'Lý do không mua', 'Phút', 'SP quan tâm', 'SP đã mua', 'Ghi chú']];
    all.forEach(r => rows.push([
      r.ngay, r.ma_ch, r.ten_ch_snapshot||'', r.khu_vuc||'',
      r.ma_nv||'', r.ten_nv_snapshot||'', r.gio_mo||'', r.gio_dong||'',
      r.trang_thai||'', r.ket_qua||'', r.ly_do_khong_mua||'',
      r.thoi_luong_phut||'', r.sp_quan_tam_text||'', r.sp_da_mua_text||'', r.ghi_chu||''
    ]));
    await _xlsxDownload('ban_hang_' + yyyyMm + '.xlsx', 'Bán hàng ' + yyyyMm, rows);
    _setActionBusy(btn, false);
    nsToast('Đã tải ' + all.length + ' dòng', 'ok');
  } catch(e) { _setActionBusy(btn, false); showToast('⚠ ' + e.message, 'warn'); }
}


// ─── 4. TÀI KHOẢN — bảng + ngăn bên phải để sửa ───────────
const ADM2_VAI = { NV:'Nhân viên', CTV:'Cộng tác viên', CUA_HANG:'Cửa hàng', QLNS:'Quản lý nhân sự', QLBH:'Quản lý bán hàng', ADMIN:'Quản trị' };
function adm2TenVai(v) { v = String(v || ''); return ADM2_VAI[v] || (/^QLBH/.test(v) ? 'Quản lý bán hàng (' + v.slice(4) + ')' : v); }
function adm2DangDung(a) { return /^(ACTIVE|ĐANG HOẠT ĐỘNG)$/i.test(String(a.trang_thai || '').trim()); }
function adm2TenTT(t) { const x = String(t || '').trim().toUpperCase(); return ({ ACTIVE:'Đang dùng', INACTIVE:'Tạm khóa', NGHI_VIEC:'Nghỉ việc' })[x] || _nsHoa(t || '–'); }

function adm2DebounceSearch() {
  clearTimeout(ADM2.searchTimer);
  ADM2.searchTimer = setTimeout(adm2SearchAcc, 400);
}
async function adm2SearchAcc(themNua) {
  const el = document.getElementById('adm2-acc-list'); if (!el) return;
  ADM2.acc.gioiHan = themNua ? ADM2.acc.gioiHan + 400 : 200;
  const luot = ADM2.acc.luot = (ADM2.acc.luot || 0) + 1;
  adm2Cho(el);
  try {
    const data = await adm2Rpc('fn_admin_search_account', { p_admin: SESSION.ma, p_keyword: adm2O('adm2-acc-kw'), p_loai: adm2O('adm2-acc-loai') || 'ALL', p_limit: ADM2.acc.gioiHan });
    if (luot !== ADM2.acc.luot) return;
    ADM2.acc.ds = data.data || [];
    adm2VeAcc();
  } catch (e) { if (luot === ADM2.acc.luot) el.innerHTML = adm2Loi(e, 'adm2SearchAcc()'); }
  finally { if (luot === ADM2.acc.luot) el.classList.remove('qt-tai-lai'); }
}
function adm2VeAcc() {
  const el = document.getElementById('adm2-acc-list'), vai = adm2O('adm2-acc-vai'), tt = adm2O('adm2-acc-tt'), mk = adm2O('adm2-acc-mk'), goc = ADM2.acc.ds;
  const s = document.getElementById('adm2-acc-vai'), cac = [...new Set(goc.map(a => a.vai_tro).filter(Boolean))].sort();
  if (s && s.dataset.ky !== cac.join()) { s.dataset.ky = cac.join(); s.innerHTML = '<option value="">Mọi vai trò</option>' + cac.map(v => `<option value="${adm2Esc(v)}"${v === vai ? ' selected' : ''}>${adm2Esc(adm2TenVai(v))}</option>`).join(''); }
  const ds = goc.filter(a => (!vai || a.vai_tro === vai) && (!tt || (tt === 'dung') === adm2DangDung(a)) && (!mk || (mk === 'doi') === !!a.da_doi_mk));
  adm2Dem('adm2-acc-dem', ds.length, goc.length, 'tài khoản');
  if (!ds.length) { el.innerHTML = adm2Trong('Không có tài khoản phù hợp', 'tim'); return; }
  el.innerHTML = adm2Bang('acc', 'minmax(0,1.3fr) minmax(0,.9fr) minmax(0,1.2fr) 104px 92px 104px 16px',
    [['Tài khoản'],['Vai trò'],['Cửa hàng, khu vực'],['Điện thoại'],['Mật khẩu','giua'],['Trạng thái','giua'],['']],
    ds.map(a => {
      const k = a.loai + '|' + a.ma, noi = a.loai === 'NV' ? a.cua_hang : '';
      return `<button type="button" class="nsq-dong bam${ADM2.acc.mo === k ? ' on' : ''}" data-k="${adm2Esc(k)}" onclick="adm2MoAcc(this.dataset.k)">
        ${adm2Nguoi(a.ma, a.ten, adm2Esc(a.ma))}
        <span class="o-phu" data-nhan="Vai trò">${adm2Esc(adm2TenVai(a.vai_tro))}</span>
        <span class="o-phu" data-nhan="Nơi làm">${adm2Esc(noi || a.khu_vuc || '–')}${noi && a.khu_vuc ? `<small>${adm2Esc(a.khu_vuc)}</small>` : ''}</span>
        <span class="o-phu" data-nhan="Điện thoại">${adm2Esc(a.so_dien_thoai || '–')}</span>
        <span class="o-phu giua${a.da_doi_mk ? '' : ' nhat'}" data-nhan="Mật khẩu">${a.da_doi_mk ? 'Đã đổi' : 'Mặc định'}</span>
        <span class="o-tt giua"><span class="nsh-nhan-tt ${adm2DangDung(a) ? 'dat' : 'mo'}">${adm2Esc(adm2TenTT(a.trang_thai))}</span></span>
        <span class="o-mui">${nsIc('toi')}</span></button>`;
    }).join(''), adm2Chan(goc, ADM2.acc.gioiHan, 'adm2SearchAcc(true)'));
}
// ─ ngăn sửa tài khoản
function adm2MoAcc(k) {
  const a = ADM2.acc.ds.find(x => x.loai + '|' + x.ma === k); if (!a) return;
  ADM2.acc.mo = k;
  document.querySelectorAll('#adm2-acc-list .nsq-dong').forEach(d => d.classList.toggle('on', d.dataset.k === k));
  let n = document.getElementById('adm2-acc-ngan');
  if (!n) { n = document.createElement('div'); n.id = 'adm2-acc-ngan'; n.className = 'nsh-nen'; n.addEventListener('click', e => { if (e.target === n) adm2DongAcc(); }); document.body.appendChild(n); }
  const vai = a.loai === 'NV' ? ['NV','QLNS','ADMIN','QLBH','QLBHHCM','QLBHMD','QLBHMT','QLBHTTN','QLBHMDTTN','QLBHHNTB'] : ['QLNS','ADMIN','QLBH','QLBHHCM','QLBHMD','QLBHMT','QLBHTTN','QLBHMDTTN','QLBHHNTB'];
  const tt = ['ACTIVE','INACTIVE','NGHI_VIEC'];
  const chon = (ds, cu, ten) => (ds.indexOf(cu) === -1 && cu ? [cu].concat(ds) : ds).map(v => `<option value="${adm2Esc(v)}"${v === cu ? ' selected' : ''}>${adm2Esc(ten(v))}</option>`).join('');
  const dong = (t, v) => v ? `<div><dt>${t}</dt><dd>${adm2Esc(v)}</dd></div>` : '';
  n.innerHTML = `<div class="nsh-hop ngan qt-ngan" role="dialog" aria-modal="true" aria-label="Tài khoản ${adm2Esc(a.ten)}">
    <div class="nsh-hop-dau">${adm2Nguoi(a.ma, a.ten, adm2Esc(a.ma) + ' · ' + ({ NV:'Nhân viên', QL:'Quản lý', CH:'Cửa hàng' }[a.loai] || adm2Esc(a.loai)))}<button type="button" class="nsh-icon" aria-label="Đóng" onclick="adm2DongAcc()">${nsIc('x')}</button></div>
    <div class="nsh-hop-than">
      <dl class="qt-tt">${dong('Cửa hàng', a.loai === 'NV' ? a.cua_hang : '')}${dong('Khu vực', a.khu_vuc)}${dong('Điện thoại', a.so_dien_thoai)}<div><dt>Mật khẩu</dt><dd>${a.mat_khau_plain ? `<span id="qt-mk">••••••</span> <button type="button" class="nsq-nut hinh" title="Xem mật khẩu" aria-label="Xem mật khẩu" onclick="adm2XemMK()">${nsIc('mat')}</button>` : a.da_doi_mk ? 'Người dùng đã đổi' : 'Mặc định'}</dd></div></dl>
      <h4>Vai trò và trạng thái</h4>
      <div class="qt-luoi2">
        ${a.loai !== 'CH' ? `<div class="nsh-truong"><label for="qt-vai">Vai trò</label><select class="nsh-o" id="qt-vai">${chon(vai, a.vai_tro, adm2TenVai)}</select></div>` : ''}
        <div class="nsh-truong"><label for="qt-tt">Trạng thái</label><select class="nsh-o" id="qt-tt">${chon(tt, a.trang_thai, adm2TenTT)}</select></div>
      </div>
      <h4>Đặt mật khẩu mới</h4>
      <div class="qt-mk"><input type="text" class="nsh-o" id="qt-mk-moi" autocomplete="off" placeholder="Ít nhất 6 ký tự" aria-label="Mật khẩu mới"><button type="button" class="nsh-nut phu" onclick="adm2ActSetPw('${a.loai}','${adm2Esc(a.ma)}')">Đặt</button></div>
      <button type="button" class="nsq-nut" onclick="adm2ActResetPw('${a.loai}','${adm2Esc(a.ma)}')">${nsIc('hoanTac')}Đưa về mật khẩu mặc định</button>
    </div>
    <div class="nsh-hop-chan"><button type="button" class="nsh-nut phu" onclick="adm2DongAcc()">Đóng</button><button type="button" class="nsh-nut" id="qt-luu" onclick="adm2LuuAcc()">Lưu thay đổi</button></div>
  </div>`;
  n.style.display = 'flex';
  const xet = () => { document.getElementById('qt-luu').disabled = !adm2AccDoi().length; }; n.querySelectorAll('select').forEach(x => x.addEventListener('change', xet)); xet();
}
function adm2DongAcc() { const n = document.getElementById('adm2-acc-ngan'); if (n) n.remove(); ADM2.acc.mo = null; document.querySelectorAll('#adm2-acc-list .nsq-dong.on').forEach(d => d.classList.remove('on')); }
function adm2AccMo() { return ADM2.acc.ds.find(x => x.loai + '|' + x.ma === ADM2.acc.mo); }
function adm2XemMK() { const a = adm2AccMo(), e = document.getElementById('qt-mk'); if (a && e) e.textContent = e.textContent === '••••••' ? a.mat_khau_plain : '••••••'; }
function adm2AccDoi() {
  const a = adm2AccMo(), ra = []; if (!a) return ra; const v = document.getElementById('qt-vai'), t = document.getElementById('qt-tt');
  if (v && v.value !== String(a.vai_tro || '')) ra.push(['fn_admin_set_role', { p_role: v.value }]);
  if (t && t.value !== String(a.trang_thai || '')) ra.push(['fn_admin_set_status', { p_status: t.value }]);
  return ra;
}
async function adm2LuuAcc() {
  const a = adm2AccMo(), ds = adm2AccDoi(), nut = document.getElementById('qt-luu'); if (!a || !ds.length) return;
  const vai = ds.find(x => x[1].p_role), tt = ds.find(x => x[1].p_status);
  if (vai && (vai[1].p_role === 'ADMIN' || a.vai_tro === 'ADMIN') && !(await appConfirm(vai[1].p_role === 'ADMIN' ? 'Người này sẽ toàn quyền trên hệ thống.' : 'Người này sẽ không còn quyền quản trị.', { title:'Đổi vai trò ' + a.ten + '?', okLabel:'Đổi vai trò', danger:true }))) return;
  if (tt && tt[1].p_status !== 'ACTIVE' && !(await appConfirm('Tài khoản này sẽ không đăng nhập được.', { title: adm2TenTT(tt[1].p_status) + ' ' + a.ten + '?', okLabel:'Lưu', danger:true }))) return;
  nut.disabled = true; nut.textContent = 'Đang lưu…';
  try {
    for (const x of ds) await adm2Rpc(x[0], Object.assign({ p_admin: SESSION.ma, p_loai: a.loai, p_ma: a.ma }, x[1]));
    adm2Toast('Đã lưu ' + a.ten, 'success'); adm2DongAcc();
  } catch (e) { adm2Toast(e.message, 'error'); nut.disabled = false; nut.textContent = 'Lưu thay đổi'; }
  adm2SearchAccGiu();
}
function adm2SearchAccGiu() { ADM2.acc.gioiHan -= 400; adm2SearchAcc(true); }   // tải lại, giữ số dòng đang xem
async function adm2ActSetPw(loai, ma) {
  const pw = adm2O('qt-mk-moi');
  if (pw.length < 6) { adm2Toast('Mật khẩu cần ít nhất 6 ký tự', 'warn'); const o = document.getElementById('qt-mk-moi'); if (o) o.focus(); return; }
  if (!(await appConfirm('Mật khẩu cũ không dùng được nữa.', { title:'Đặt mật khẩu mới cho ' + ma + '?', okLabel:'Đặt mật khẩu' }))) return;
  try {
    await adm2Rpc('fn_admin_set_password', { p_admin: SESSION.ma, p_loai: loai, p_ma: ma, p_new_pw: pw });
    adm2Toast('Đã đặt mật khẩu mới cho ' + ma, 'success');
    adm2DongAcc(); adm2SearchAccGiu();
  } catch (e) { adm2Toast(e.message, 'error'); }
}
async function adm2ActResetPw(loai, ma) {
  if (!(await appConfirm('Người này đăng nhập lại bằng mật khẩu mặc định của hệ thống.', { title:'Đưa mật khẩu ' + ma + ' về mặc định?', okLabel:'Đưa về mặc định' }))) return;
  try {
    await adm2Rpc('fn_admin_reset_password', { p_admin: SESSION.ma, p_loai: loai, p_ma: ma });
    adm2Toast('Đã đưa mật khẩu ' + ma + ' về mặc định', 'success');
    adm2DongAcc(); adm2SearchAccGiu();
  } catch (e) { adm2Toast(e.message, 'error'); }
}

// ─── 5. CHẤM CÔNG: hôm nay | ca hệ thống tự đóng (30 ngày) ─────────
function adm2CCMan(m) { ADM2.cc.man = m; ADM2.cc.gioiHan = 300; adm2TaiCC(); }
async function adm2TaiCC() {
  const el = document.getElementById('adm2-cc-body'), m = ADM2.cc.man, luot = ADM2.cc.luot = (ADM2.cc.luot || 0) + 1;
  document.querySelectorAll('.adm2-cc-tab').forEach(b => b.classList.toggle('on', b.dataset.man === m));
  const s = document.getElementById('adm2-cc-loai');
  if (s.dataset.man !== m) {
    s.dataset.man = m; el.innerHTML = '';
    s.innerHTML = m === 'nay' ? '<option value="">Mọi lượt</option><option value="VAO_CA">Vào ca</option><option value="RA_GIUA_CA">Ra giữa ca</option><option value="VAO_GIUA_CA">Vào giữa ca</option><option value="RA_CA">Ra ca</option><option value="loi">Không hợp lệ</option>'
      : '<option value="">Mọi trạng thái</option><option value="chua">Chưa bổ sung</option><option value="da">Đã bổ sung</option>';
  }
  adm2Cho(el);
  try {
    let ds;
    if (m === 'nay') {
      const today = new Date(); today.setHours(0,0,0,0);
      const { data, error } = await supa.from('cham_cong')
        .select('id, thoi_gian, ngay, ma_nv, ten_nv_snapshot, ma_ch, ten_ch_snapshot, loai, xac_nhan, ghi_chu, device_info')
        .gte('thoi_gian', today.toISOString()).order('thoi_gian', { ascending:false }).limit(ADM2.cc.gioiHan);
      if (error) throw error; ds = data || [];
    } else {
      const [yMin, yToday] = adm2Khoang30();
      const [ac, bs] = await Promise.all([
        supa.from('cham_cong').select('ma_nv, ten_nv_snapshot, ten_ch_snapshot, ma_ch, ngay, thoi_gian, ghi_chu, device_info')
          .like('ghi_chu', '%AUTO-CLOSED%').lt('ngay', yToday).gte('ngay', yMin).order('ngay', { ascending: false }),
        supa.from('cham_cong').select('ma_nv, ngay, thoi_gian')
          .eq('nguon', 'BO_SUNG_NV').eq('loai', 'RA_CA').lt('ngay', yToday).gte('ngay', yMin)
      ]);
      if (ac.error) throw ac.error;
      const ra = {}; (bs.data || []).forEach(r => { ra[r.ma_nv + '_' + r.ngay] = r.thoi_gian; });
      ds = ac.data || []; ds.forEach(r => { r._ra = ra[r.ma_nv + '_' + r.ngay] || ''; });
    }
    if (luot !== ADM2.cc.luot) return;
    window._doiSaleMap = _buildDoiSaleMap(ds);   // nhận ra lượt của Đội SALE
    ADM2.cc.ds = ds; adm2VeCC();
  } catch (e) { if (luot === ADM2.cc.luot) el.innerHTML = adm2Loi(e, 'adm2TaiCC()'); }
  finally { if (luot === ADM2.cc.luot) el.classList.remove('qt-tai-lai'); }
}
function adm2VeCC() {
  const el = document.getElementById('adm2-cc-body'), m = ADM2.cc.man, q = adm2O('adm2-cc-tim'), l = adm2O('adm2-cc-loai'), goc = ADM2.cc.ds;
  const hl = r => /^(OK|DUYET|DUYỆT)$/i.test(r.xac_nhan || 'OK');
  const ds = goc.filter(r => (!q || [r.ten_nv_snapshot, r.ma_nv, r.ten_ch_snapshot, r.ma_ch].some(x => String(x || '').nsCo(q))) && (!l || (l === 'loi' ? !hl(r) : l === 'da' ? !!r._ra : l === 'chua' ? !r._ra : r.loai === l)));
  const dem = document.getElementById('adm2-cc-dem');
  if (m === 'nay') adm2Dem('adm2-cc-dem', ds.length, goc.length, 'lượt');
  else { const n = ds.filter(r => !r._ra).length; dem.innerHTML = `<b>${adm2So(ds.length)}</b> ca · ${adm2So(n)} chưa bổ sung · TB ${(ds.length / 30).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} / ngày`; }
  if (!ds.length) { el.innerHTML = adm2Trong(goc.length ? 'Không có lượt khớp bộ lọc' : m === 'nay' ? 'Hôm nay chưa ai chấm công' : 'Không có ca nào bị tự đóng trong 30 ngày', goc.length ? 'tim' : 'dung'); return; }
  const sua = r => `<span class="nsq-viec"><button type="button" class="nsq-nut hinh" title="Sửa giờ chấm công" aria-label="Sửa giờ chấm công" onclick="adm2OpenSuaLog('${adm2Esc(r.ma_nv)}','${adm2Esc(r.ngay)}','')">${nsIc('but')}</button></span>`;
  if (m === 'nay') {
    const ten = { VAO_CA:'Vào ca', RA_CA:'Ra ca', RA_GIUA_CA:'Ra giữa ca', VAO_GIUA_CA:'Vào giữa ca' };
    el.innerHTML = adm2Bang('cc', '56px minmax(0,1.1fr) minmax(0,1.2fr) 130px 120px 34px', [['Giờ'],['Nhân viên'],['Cửa hàng'],['Lượt'],['Kết quả','giua'],['']], ds.map(r => `<div class="nsq-dong">
      <span class="nsq-so o-gio">${adm2Gio(r.thoi_gian)}</span>${adm2Nguoi(r.ma_nv, r.ten_nv_snapshot, adm2Esc(r.ma_nv))}<span class="o-phu">${adm2CHCua(r)}</span><span class="o-phu" data-nhan="Lượt">${adm2Esc(ten[r.loai] || r.loai)}</span>
      <span class="o-tt giua"><span class="nsh-nhan-tt ${hl(r) ? 'dat' : 'loi'}">${hl(r) ? 'Hợp lệ' : 'Không hợp lệ'}</span></span>${sua(r)}</div>`).join(''), adm2Chan(goc, ADM2.cc.gioiHan, 'ADM2.cc.gioiHan+=500;adm2TaiCC()'));
    return;
  }
  const ngay = {}; ds.forEach(r => (ngay[r.ngay] = ngay[r.ngay] || []).push(r));
  el.innerHTML = adm2Bang('cc', 'minmax(0,1.1fr) minmax(0,1.2fr) 90px 100px 124px 34px', [['Nhân viên'],['Cửa hàng'],['Vào ca','giua'],['Ra bổ sung','giua'],['Trạng thái','giua'],['']],
    Object.keys(ngay).sort().reverse().map(n => `<div class="nsq-nhom">${adm2Thu(n)}<span>${ngay[n].length} ca</span></div>` + ngay[n].sort((a,b) => (a._ra ? 1 : 0) - (b._ra ? 1 : 0)).map(r => `<div class="nsq-dong">
      ${adm2Nguoi(r.ma_nv, r.ten_nv_snapshot, adm2Esc(r.ma_nv))}<span class="o-phu">${adm2CHCua(r)}</span><span class="nsq-so o-phu giua" data-nhan="Vào ca">${adm2Gio(r.thoi_gian) || '–'}</span><span class="nsq-so o-phu giua" data-nhan="Ra bổ sung">${adm2Gio(r._ra) || '–'}</span>
      <span class="o-tt giua"><span class="nsh-nhan-tt ${r._ra ? 'dat' : 'cho'}">${r._ra ? 'Đã bổ sung' : 'Chưa bổ sung'}</span></span>${sua(r)}</div>`).join('')).join(''));
}

// ─── 6. PHIÊN BÁN HÀNG: đang mở | hôm nay ─────────────────
function adm2PHMan(m) { ADM2.ph.man = m; adm2TaiPhien(); }
async function adm2TaiPhien() {
  const el = document.getElementById('adm2-ph-body'), m = ADM2.ph.man, luot = ADM2.ph.luot = (ADM2.ph.luot || 0) + 1;
  adm2StopLiveTimer();
  document.querySelectorAll('.adm2-ph-tab').forEach(b => b.classList.toggle('on', b.dataset.man === m));
  const s = document.getElementById('adm2-ph-kq'); if (s) s.style.display = m === 'nay' ? '' : 'none';
  if (el.dataset.man !== m) { el.dataset.man = m; el.innerHTML = ''; }
  adm2Cho(el);
  try {
    let q = supa.from('phien_ban_hang').select('id, stt_trong_ngay, ten_ch_snapshot, ma_ch, khu_vuc, ten_nv_snapshot, ma_nv, ngay, gio_mo, gio_dong, ket_qua, trang_thai, thoi_luong_phut, ghi_chu, sp_da_mua_text, yeu_cau_xoa');
    q = m === 'mo' ? q.eq('trang_thai', 'DANG_MO') : q.eq('ngay', nsHomNayVN());
    const { data, error } = await q.order('gio_mo', { ascending:false }).limit(1000);
    if (error) throw error; if (luot !== ADM2.ph.luot) return;
    ADM2.ph.ds = data || []; ADM2.ph.hien = 150; adm2VePhien();
  } catch (e) { if (luot === ADM2.ph.luot) el.innerHTML = adm2Loi(e, 'adm2TaiPhien()'); }
  finally { if (luot === ADM2.ph.luot) el.classList.remove('qt-tai-lai'); }
}
function adm2VePhien() {
  const el = document.getElementById('adm2-ph-body'), mo = ADM2.ph.man === 'mo', q = adm2O('adm2-ph-tim'), kq = mo ? '' : adm2O('adm2-ph-kq'), goc = ADM2.ph.ds;
  const ds = goc.filter(p => (!q || [p.ten_ch_snapshot, p.ma_ch, p.ten_nv_snapshot, p.ma_nv, p.khu_vuc].some(x => String(x || '').nsCo(q))) && (!kq || (kq === 'DANG_MO' ? p.trang_thai === 'DANG_MO' : kq === 'XOA' ? p.yeu_cau_xoa : p.ket_qua === kq)));
  adm2Dem('adm2-ph-dem', ds.length, goc.length, 'phiên');
  if (!ds.length) { el.innerHTML = adm2Trong(goc.length ? 'Không có phiên khớp bộ lọc' : mo ? 'Không có phiên nào đang mở' : 'Hôm nay chưa có phiên nào', goc.length ? 'tim' : 'dung'); return; }
  const nhan = p => p.trang_thai === 'DANG_MO' ? ['','Đang mở'] : ({ MUA:['dat','Đã mua'], CHUA_MUA:['mo','Không mua'], TU_DONG:['cho','Tự đóng'], ADMIN_DONG:['mo','Quản trị đóng'] })[p.ket_qua] || ['mo','–'];
  const ch = p => `<span class="nsq-ten o-ten"><b>${adm2Esc(p.ten_ch_snapshot || p.ma_ch)}</b><span>${adm2Esc(p.khu_vuc || p.ma_ch || '')}</span></span>`;
  const nut = (c, t, h, g) => `<button type="button" class="nsq-nut ${c} hinh" title="${t}" aria-label="${t}" onclick="${g}">${nsIc(h)}</button>`;
  if (mo) {
    el.innerHTML = adm2Bang('ph', '52px minmax(0,1.3fr) minmax(0,1.1fr) 120px 110px 210px', [['Số','giua'],['Cửa hàng'],['Nhân viên'],['Mở lúc','giua'],['Đã mở','giua'],['']], ds.map(p => {
      const t = new Date(p.gio_mo).getTime() || Date.now();
      return `<div class="nsq-dong" id="adm2-phien-${p.id}" data-start="${t}"><span class="nsq-phu giua o-stt">${p.stt_trong_ngay || '–'}</span>${ch(p)}<span class="o-phu" data-nhan="Nhân viên">${adm2Esc(p.ten_nv_snapshot || p.ma_nv || '–')}</span><span class="o-phu giua" data-nhan="Mở lúc">${adm2FmtTime(p.gio_mo)}</span><b class="o-tt giua nsq-so adm2-dem" data-dem>--:--</b>
        <span class="nsq-viec">${nut('', 'Sửa phiên', 'but', `adm2EditPhien('${p.id}')`)}<button type="button" class="nsq-nut" onclick="adm2DongPhien('${p.id}')">Đóng phiên</button></span></div>`; }).join(''));
    adm2StartLiveTimer(); return;
  }
  el.innerHTML = adm2Bang('ph', '40px minmax(0,1.2fr) minmax(0,1fr) 112px 56px 52px 118px 108px', [['Số','giua'],['Cửa hàng'],['Nhân viên'],['Mở – đóng','giua'],['Phút','giua'],['Món','giua'],['Kết quả','giua'],['']], ds.slice(0, ADM2.ph.hien).map(p => {
    const n = nhan(p), sp = p.sp_da_mua_text ? bhCountSpQty(p.sp_da_mua_text.split(/\n|,(?=\s)/).filter(x => x.trim())) : 0;   // mỗi dòng một mã, hậu tố (xN)
    return `<div class="nsq-dong" id="adm2-phien-${p.id}"><span class="nsq-phu giua o-stt">${p.stt_trong_ngay || '–'}</span>${ch(p)}<span class="o-phu" data-nhan="Nhân viên">${adm2Esc(p.ten_nv_snapshot || '–')}${p.ghi_chu ? `<small>${adm2Esc(p.ghi_chu)}</small>` : ''}</span><span class="nsq-so o-phu giua" data-nhan="Giờ">${adm2Gio(p.gio_mo)} – ${adm2Gio(p.gio_dong) || '…'}</span><span class="nsq-so o-phu giua" data-nhan="Phút">${p.thoi_luong_phut == null ? '–' : adm2So(Math.round(p.thoi_luong_phut))}</span><span class="nsq-so o-phu giua" data-nhan="Món">${sp || '–'}</span>
      <span class="o-tt giua"><span class="nsh-nhan-tt ${n[0]}">${n[1]}</span>${p.yeu_cau_xoa ? '<small class="chu-loi">Xin xóa</small>' : ''}</span>
      <span class="nsq-viec">${p.trang_thai === 'DANG_MO' ? nut('', 'Đóng phiên', 'dung', `adm2DongPhien('${p.id}')`) : ''}${nut('', 'Sửa phiên', 'but', `adm2EditPhien('${p.id}')`)}${nut('do', 'Xóa phiên', 'rac', `adm2XoaPhien('${p.id}')`)}</span></div>`; }).join(''),
    ds.length > ADM2.ph.hien ? `<div class="nsq-chan"><span>Đang hiện ${adm2So(ADM2.ph.hien)} / ${adm2So(ds.length)} phiên</span><button type="button" class="nsq-nut" onclick="ADM2.ph.hien+=300;adm2VePhien()">Hiện thêm</button></div>` : '');
}
// đồng hồ phiên đang mở (phút:giây)
function adm2StartLiveTimer() {
  const ve = () => document.querySelectorAll('#adm2-ph-body [data-start]').forEach(d => {
    const s = Math.max(0, Math.floor((Date.now() - Number(d.dataset.start)) / 1000)), m = Math.floor(s / 60), e = d.querySelector('[data-dem]');
    if (e) { e.textContent = m >= 60 ? Math.floor(m / 60) + ':' + pad(m % 60) + ':' + pad(s % 60) : pad(m) + ':' + pad(s % 60); e.classList.toggle('lau', m >= 45); }
  });
  ve(); if (!ADM2.liveTickTimer) ADM2.liveTickTimer = setInterval(() => { if (currentPage !== 'admin') return adm2StopLiveTimer(); ve(); }, 1000);
}
function adm2StopLiveTimer() { if (ADM2.liveTickTimer) { clearInterval(ADM2.liveTickTimer); ADM2.liveTickTimer = null; } }

async function adm2DongPhien(id) {
  if (!(await appConfirm('Phiên tính là Không mua, không hoàn tác được.', { title:'Đóng phiên này?', okLabel:'Đóng phiên' }))) return;
  try {
    await adm2Rpc('fn_bh_dong_phien', { p_phien_id: id, p_ma_nguoi_dong: SESSION.ma });
    adm2Toast('Đã đóng phiên', 'success'); adm2TaiPhien();
  } catch (e) { adm2Toast(e.message, 'error'); }
}
// [v5.5] Mở màn giám sát bán hàng của quản lý
function adm2OpenQLBHView() { goToPage('banhang'); }
// Xóa phiên theo khoảng ngày — trong hộp riêng, không bày sẵn trên màn
function adm2MoXoaPhien() {
  const n = document.createElement('div'); n.className = 'nsh-nen adm2-hop-nen'; n.id = 'adm2-xoa-hop';
  n.addEventListener('click', e => { if (e.target === n) n.remove(); });
  n.innerHTML = `<div class="nsh-hop nho" role="dialog" aria-modal="true" aria-label="Xóa phiên theo khoảng ngày"><div class="nsh-hop-dau"><h3>Xóa phiên theo khoảng ngày</h3><button type="button" class="nsh-icon" aria-label="Đóng" onclick="document.getElementById('adm2-xoa-hop').remove()">${nsIc('x')}</button></div>
    <div class="nsh-hop-than"><p class="nsh-hop-mo">Xóa vĩnh viễn mọi phiên bán hàng trong khoảng này, không khôi phục được.</p><div class="qt-luoi2"><div class="nsh-truong"><label for="adm2-xoa-tu">Từ ngày</label><input type="date" id="adm2-xoa-tu" class="nsh-o"></div><div class="nsh-truong"><label for="adm2-xoa-den">Đến ngày</label><input type="date" id="adm2-xoa-den" class="nsh-o"></div></div></div>
    <div class="nsh-hop-chan"><button type="button" class="nsh-nut phu" onclick="document.getElementById('adm2-xoa-hop').remove()">Hủy</button><button type="button" class="nsh-nut nguy" onclick="adm2XoaPhienTheoNgay()">Xóa phiên</button></div></div>`;
  document.body.appendChild(n);
  if (window.nsQuetThanhPhan) nsQuetThanhPhan(n);
}
async function adm2XoaPhienTheoNgay() {
  const tu = adm2O('adm2-xoa-tu'), den = adm2O('adm2-xoa-den');
  if (!tu || !den) { adm2Toast('Chọn đủ 2 ngày', 'warn'); return; }
  if (tu > den) { adm2Toast('Từ ngày phải trước Đến ngày', 'warn'); return; }
  const ky = _nsNgayVN(tu) + ' – ' + _nsNgayVN(den);
  if (!(await appConfirm('Xóa vĩnh viễn, không khôi phục được.', { title:'Xóa phiên ' + ky + '?', okLabel:'Xóa', danger:true }))) return;
  if (!(await appConfirm('Xác nhận lần cuối: xóa toàn bộ phiên ' + ky + '.', { title:'Chắc chắn xóa?', okLabel:'Xóa vĩnh viễn', danger:true }))) return;
  try {
    const data = await adm2Rpc('fn_admin_xoa_phien_theo_ngay', { p_admin: SESSION.ma, p_tu_ngay: tu, p_den_ngay: den });
    const h = document.getElementById('adm2-xoa-hop'); if (h) h.remove();
    adm2Toast('Đã xóa ' + adm2So(data.deleted || 0) + ' phiên', 'success'); adm2TaiPhien();
  } catch (e) { adm2Toast(e.message, 'error'); }
}

// Sửa phiên (toàn quyền). Cửa hàng và nhân viên chỉ để xem: hàm máy chủ fn_admin_phien_sua không nhận hai ô này
async function adm2EditPhien(id){
  try {
    const { data: p, error } = await supa.from('phien_ban_hang').select('*').eq('id', id).single();
    if (error || !p) { adm2Toast('Không tìm thấy phiên', 'error'); return; }
    let modal = document.getElementById('adm2-edit-phien-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'adm2-edit-phien-modal';
    modal.className = 'nsh-nen';
    modal.onclick = (e) => { if(e.target === modal) modal.remove(); };
    const dong = "document.getElementById('adm2-edit-phien-modal').remove()";
    const ma = (ds, cu) => ds.map(x => `<option value="${x[0]}"${(cu || '') === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('');
    modal.innerHTML = `
      <div class="nsh-hop" role="dialog" aria-modal="true" aria-label="Sửa phiên">
        <div class="nsh-hop-dau"><div><h3>Sửa phiên số ${p.stt_trong_ngay || '–'}</h3><div class="nsh-muc-phu">${adm2Esc(p.ten_ch_snapshot || p.ma_ch || '')}${p.ten_nv_snapshot || p.ma_nv ? ' · ' + adm2Esc(p.ten_nv_snapshot || p.ma_nv) : ''}</div></div><button type="button" class="nsh-icon" aria-label="Đóng" onclick="${dong}">${nsIc('x')}</button></div>
        <div class="nsh-hop-than"><div class="qt-luoi2">
          <div class="nsh-truong"><label for="aep-gio-mo">Giờ mở</label><input id="aep-gio-mo" type="datetime-local" value="${nsGioNhapVN(p.gio_mo)}" class="nsh-o"></div>
          <div class="nsh-truong"><label for="aep-gio-dong">Giờ đóng</label><input id="aep-gio-dong" type="datetime-local" value="${nsGioNhapVN(p.gio_dong)}" class="nsh-o"></div>
          <div class="nsh-truong"><label for="aep-ket-qua">Kết quả</label><select id="aep-ket-qua" class="nsh-o">${ma([['','Chưa có'],['MUA','Đã mua'],['CHUA_MUA','Không mua'],['TU_DONG','Tự đóng'],['ADMIN_DONG','Quản trị đóng']], p.ket_qua)}</select></div>
          <div class="nsh-truong"><label for="aep-trang-thai">Trạng thái</label><select id="aep-trang-thai" class="nsh-o">${ma([['DANG_MO','Đang mở'],['DA_DONG','Đã đóng'],['DA_HUY','Đã hủy']], p.trang_thai)}</select></div>
        </div>
        <div class="nsh-truong"><label for="aep-ghi-chu">Ghi chú</label><textarea id="aep-ghi-chu" rows="2" class="nsh-o">${adm2Esc(p.ghi_chu||'')}</textarea></div>
        </div>
        <div class="nsh-hop-chan"><button type="button" onclick="${dong}" class="nsh-nut phu">Hủy</button><button type="button" onclick="adm2SaveEditPhien('${id}')" class="nsh-nut">Lưu</button></div>
      </div>`;
    document.body.appendChild(modal);
  } catch(e) { adm2Toast(e.message, 'error'); }
}

async function adm2SaveEditPhien(id){
  try {
    const gio = i => { const v = adm2O(i); return v ? new Date(v).toISOString() : null; };
    const mo = gio('aep-gio-mo'), dong = gio('aep-gio-dong');
    if (mo && dong && dong < mo) { adm2Toast('Giờ đóng phải sau giờ mở', 'warn'); return; }
    // [v18.248] Qua hàm máy chủ (bảng phien_ban_hang đã khóa ghi trực tiếp)
    const { data: r, error } = await supa.rpc('fn_admin_phien_sua', {
      p_admin: SESSION.ma, p_id: id, p_gio_mo: mo, p_gio_dong: dong,
      p_ket_qua: adm2O('aep-ket-qua') || null, p_trang_thai: adm2O('aep-trang-thai'), p_ghi_chu: adm2O('aep-ghi-chu') || null });
    if(error) throw error;
    if(!r || !r.success) throw new Error((r && r.error) || 'Không lưu được');
    adm2Toast('Đã lưu', 'success');
    document.getElementById('adm2-edit-phien-modal').remove();
    adm2TaiPhien();
  } catch(e) { adm2Toast(e.message, 'error'); }
}

async function adm2XoaPhien(id){
  if (!(await appConfirm('Xóa vĩnh viễn, không hoàn tác được.', { title:'Xóa phiên này?', okLabel:'Xóa', danger:true }))) return;
  if (!(await appConfirm('Xác nhận lần cuối.', { title:'Chắc chắn xóa phiên?', okLabel:'Xóa vĩnh viễn', danger:true }))) return;
  try {
    // [v18.248] Qua hàm máy chủ (bảng phien_ban_hang đã khóa ghi trực tiếp)
    const { data: r, error } = await supa.rpc('fn_admin_phien_xoa', { p_admin: SESSION.ma, p_id: id });
    if(error) throw error;
    if(!r || !r.success) throw new Error((r && r.error) || 'Không xóa được');
    adm2Toast('Đã xóa phiên', 'success'); adm2TaiPhien();
  } catch(e) { adm2Toast(e.message, 'error'); }
}

// ─── 7. NGHỈ PHÉP ─────────────────────────────────────────
function adm2SetDNFilter(filter){
  _adm2DnFilter = filter; ADM2.dn.gioiHan = 200;
  document.querySelectorAll('.adm2-dn-tab').forEach(b => b.classList.toggle('on', b.dataset.dnFilter === filter));
  adm2LoadDNList();
}
async function adm2LoadDNList(){
  const el = document.getElementById('adm2-dn-listbody'); if (!el) return;
  const luot = ADM2.dn.luot = (ADM2.dn.luot || 0) + 1;
  adm2Cho(el);
  try {
    if (typeof _lsdNVList !== 'undefined' && !_lsdNVList && typeof _lsdLoadNVList === 'function') await _lsdLoadNVList().catch(()=>{});   // don_nghi chỉ có mã → tra tên
    let q = supa.from('don_nghi').select('id, ma_nv, ma_ch, ngay_nghi, loai_nghi, ly_do, anh_url, trang_thai, nguoi_duyet, thoi_gian_duyet, ghi_chu_duyet, created_at');
    if (_adm2DnFilter !== 'ALL') q = q.eq('trang_thai', _adm2DnFilter);
    const { data, error } = await q.order('created_at', { ascending:false }).limit(ADM2.dn.gioiHan);
    if (error) throw error; if (luot !== ADM2.dn.luot) return;
    ADM2.dn.ds = data || []; adm2VeDN();
  } catch (e) { if (luot === ADM2.dn.luot) el.innerHTML = adm2Loi(e, 'adm2LoadDNList()'); }
  finally { if (luot === ADM2.dn.luot) el.classList.remove('qt-tai-lai'); }
}
function adm2VeDN(){
  const el = document.getElementById('adm2-dn-listbody'), q = adm2O('adm2-dn-tim'), goc = ADM2.dn.ds, cho = _adm2DnFilter === 'CHO_DUYET';
  const ds = goc.filter(r => !q || [r.ma_nv, adm2TenNV(r.ma_nv), adm2TenCH(r.ma_ch), r.ly_do, r.loai_nghi].some(x => String(x || '').nsCo(q)));
  adm2Dem('adm2-dn-dem', ds.length, goc.length, 'đơn');
  if (!ds.length) { el.innerHTML = adm2Trong(goc.length ? 'Không có đơn khớp bộ lọc' : 'Không có đơn nghỉ nào', goc.length ? 'tim' : 'dung'); return; }
  el.innerHTML = adm2Bang('dn', 'minmax(0,1.25fr) 96px 92px minmax(0,1.5fr) ' + (cho ? '92px 150px' : '110px 172px'), [['Nhân viên'],['Ngày nghỉ','giua'],['Loại'],['Lý do'],[cho ? 'Gửi lúc' : 'Trạng thái','giua'],['']], ds.map(r => {
    const roi = r.trang_thai === 'DA_DUYET' || r.trang_thai === 'TU_CHOI';
    const viec = (r.trang_thai !== 'DA_DUYET' ? `<button type="button" class="nsq-nut chinh" onclick="adm2DuyetDN('${r.id}','Đã duyệt')">Duyệt</button>` : '')
      + (r.trang_thai !== 'TU_CHOI' ? `<button type="button" class="nsq-nut do" onclick="adm2DuyetDN('${r.id}','Từ chối')">Từ chối</button>` : '')
      + (roi ? `<button type="button" class="nsq-nut hinh" title="Đặt lại Chờ duyệt" aria-label="Đặt lại Chờ duyệt" onclick="adm2RevertDN('${r.id}')">${nsIc('hoanTac')}</button>` : '');
    return `<div class="nsq-dong" id="adm2-dn-${r.id}">${adm2Nguoi(r.ma_nv, adm2TenNV(r.ma_nv), adm2Esc(r.ma_nv) + (r.ma_ch ? ' · ' + adm2Esc(adm2TenCH(r.ma_ch)) : ''))}
      <b class="nsq-so o-phu giua" data-nhan="Ngày nghỉ">${adm2Esc(fmtNgay(r.ngay_nghi))}</b><span class="o-phu" data-nhan="Loại">${adm2Esc(r.loai_nghi || '–')}</span>
      <span class="o-gt">${adm2Esc(r.ly_do || 'Không ghi lý do')}${r.ghi_chu_duyet ? `<span>Quản lý: ${adm2Esc(r.ghi_chu_duyet)}</span>` : ''}${r.anh_url ? `<a class="adm2-anh" href="${adm2Esc(r.anh_url)}" target="_blank" rel="noopener" onclick="if(window.nsMoAnh){event.preventDefault();nsMoAnh(this.href)}">${nsIc('kep')}Xem ảnh</a>` : ''}</span>
      ${cho ? `<span class="nsq-phu o-tt giua">${adm2FmtTime(r.created_at)}</span>` : `<span class="o-tt giua">${adm2NhanTT(r.trang_thai)}${r.nguoi_duyet ? `<small>${adm2Esc(r.nguoi_duyet)}<br>${adm2FmtTime(r.thoi_gian_duyet)}</small>` : ''}</span>`}
      <span class="nsq-viec">${viec}</span></div>`; }).join(''), adm2Chan(goc, ADM2.dn.gioiHan, 'ADM2.dn.gioiHan+=300;adm2LoadDNList()'));
}

async function adm2DuyetDN(id, quyetDinh){
  let lyDo = null;
  if (quyetDinh === 'Từ chối') { lyDo = await adm2HoiLyDo('Từ chối đơn nghỉ'); if (!lyDo) return; }
  try {
    await adm2Rpc('fn_duyet_don_nghi', { p_id: id, p_quyet_dinh: quyetDinh, p_ma_nguoi_duyet: SESSION.ma, p_ghi_chu: lyDo });
    adm2Toast(quyetDinh === 'Đã duyệt' ? 'Đã duyệt' : 'Đã từ chối', 'success');
    adm2LoadDNList(); adm2DemLai();
  } catch (e) { adm2Toast(e.message, 'error'); }
}
async function adm2RevertDN(id){
  if (!(await appConfirm('Đơn trở về Chờ duyệt.', { title:'Đặt lại Chờ duyệt?', okLabel:'Đặt lại' }))) return;
  try {
    // [v18.248] Qua hàm máy chủ (bảng don_nghi / lich_ca đã khóa ghi trực tiếp); chỉ đặt lại dòng lịch CÙNG NGÀY nghỉ
    const { data: r, error } = await supa.rpc('fn_admin_dat_lai_don_nghi', { p_admin: SESSION.ma, p_id: id });
    if (error) throw error;
    if (!r || !r.success) throw new Error((r && r.error) || 'Không đặt lại được');
    adm2Toast('Đã đặt lại', 'success');
    adm2LoadDNList(); adm2DemLai();
  } catch(e) { adm2Toast(e.message, 'error'); }
}

// ═══════════════════════════════════════════════════════════════
// [v6.1] MODAL: SỬA LỊCH CHẤM CÔNG
// ═══════════════════════════════════════════════════════════════
let _suaLogState = { maNV: null, ngay: null, cbId: null, daSuaGio: false };

// [v16.1] Nhận diện vị trí di động (Đội SALE + Cơ Động) cho form sửa lịch.
//   Ưu tiên hàm chuẩn _laViTriDiDong (js/core/02-system.js); fallback nếu chưa load.
function _slLaDiDong(tenCH, maCH){
  if (typeof _laViTriDiDong === 'function') return _laViTriDiDong(tenCH || '', maCH || '');
  const t = (tenCH || '').trim().toLowerCase();
  const m = (maCH || '').trim().toUpperCase();
  return m === 'CODONG'
    || t.startsWith('đội sale') || t.startsWith('doi sale')
    || t.startsWith('cơ động')  || t.startsWith('co dong');
}

async function adm2OpenSuaLog(maNV, ngay, cbId) {
  _suaLogState = { maNV, ngay, cbId, daSuaGio: false };
  let modal = document.getElementById('adm2-sua-log-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'adm2-sua-log-modal';
    modal.className = 'ns-hop-phu nsh-nen'; modal.style.cssText = 'display:none;z-index:9999';
    modal.innerHTML = `
      <div class="nsh-hop rong slg-hop" role="dialog" aria-modal="true" aria-labelledby="adm2-sua-log-title">
        <div class="nsh-hop-dau">
          <div><h3 id="adm2-sua-log-title">Sửa lịch chấm công</h3><div class="nsh-muc-phu" id="adm2-sua-log-sub">--</div></div>
          <button class="nsh-icon" aria-label="Đóng" onclick="adm2CloseSuaLog()"><svg viewBox="0 0 24 24" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>
        <div class="nsh-hop-than" id="adm2-sua-log-body"><div class="nsh-trong">Đang tải...</div></div>
        <div class="nsh-hop-chan">
          <button class="nsh-nut phu" onclick="adm2CloseSuaLog()">Đóng</button>
          <button class="nsh-nut phu" onclick="adm2ThemLogPrompt()">${nsIc('cong')}<span>Thêm log thiếu</span></button>
        </div>
      </div>`;
    modal.addEventListener('click', e => { if (e.target === modal) adm2CloseSuaLog(); });
    // [v19.5] dòng nào đã đổi thì nút Lưu của dòng đó mới nổi lên
    const doi = e => { const d = e.target.closest('.slg-dong'); if (d) d.classList.add('doi'); };
    modal.addEventListener('input', doi); modal.addEventListener('change', doi);
    document.body.appendChild(modal);
  }
  modal.style.display = 'flex';
  const _ten = ((typeof nsData !== 'undefined' && nsData.find(n => n.ma === maNV)) || {}).ten || ((typeof _lsdNVList !== 'undefined' && _lsdNVList && _lsdNVList.find(n => n.ma_nv === maNV)) || {}).ten_nv || '';
  document.getElementById('adm2-sua-log-sub').textContent = [_ten, maNV, _nsdThu(ngay)].filter(Boolean).join(' · ');
  adm2EnsureChDatalist();
  // [v10.85] Pre-load CH list để autocomplete trong row sửa hoạt động
  if (!window._bscChList || !window._bscChList.length) {
    try {
      const { data } = await supa.from('cua_hang')
        .select('ma_ch, ten_ch, khu_vuc')
        .eq('trang_thai', 'ĐANG HOẠT ĐỘNG')
        .order('khu_vuc').order('ten_ch');
      if (data) window._bscChList = data;
    } catch (e) {}
  }
  // [v10.85] Build doiMap cho NV+ngày này để sub title row log hiển thị "Đội SALE XX - CH thực"
  try {
    const { data: ccData } = await supa.from('cham_cong')
      .select('id, ma_nv, ngay, ma_ch, ten_ch_snapshot, ghi_chu, device_info, nguon')
      .eq('ma_nv', maNV).eq('ngay', ngay);
    window._doiSaleMap = _buildDoiSaleMap(ccData || []);
    // [v18.90] map raw theo id log → nhận cơ động/sale THEO TỪNG LOG (không lây theo ngày+CH)
    window._suaLogRawById = {};
    (ccData || []).forEach(r => { if (r.id != null) window._suaLogRawById[r.id] = r; });
  } catch (e) {}
  await adm2LoadSuaLogBody();
}

function adm2CloseSuaLog() {
  const m = document.getElementById('adm2-sua-log-modal');
  if (m) m.style.display = 'none';
  if ((_suaLogState.daSuaGio || _suaLogState.daDuyet) && typeof nsdSauSuaLich === 'function') nsdSauSuaLich(_suaLogState.maNV, _suaLogState.ngay);
  if ((_suaLogState.daSuaGio || _suaLogState.daDuyet) && currentPage === 'admin') { ADM2.currentTab === 'chamcong' ? adm2TaiCC() : adm2CbLamMoi(); }   // bảng phía sau ở trang Quản trị theo đúng số mới
  _suaLogState.daSuaGio = _suaLogState.daDuyet = false;
}

async function adm2LoadSuaLogBody() {
  const body = document.getElementById('adm2-sua-log-body');
  const _khoa = _suaLogState.maNV + '|' + _suaLogState.ngay;   // [v19] tải lại cùng ngày → giữ nội dung cũ (mờ), không nháy
  if (body.dataset.khoa === _khoa) body.classList.add('gcx-dang-tai'); else body.innerHTML = '<div class="nsh-trong">Đang tải...</div>';
  window._suaChDirty = {};   // [v18.210] reset cờ "đã chọn lại ô cửa hàng" mỗi lần dựng lại danh sách
  try {
    const d = await adm2Rpc('fn_admin_get_logs_ngay', { p_ma_nv: _suaLogState.maNV, p_ngay: _suaLogState.ngay });
    const logs = (d && d.logs) || [];
    const cbs  = (d && d.cb)   || [];
    // [v18.84] Gắn cảnh báo vào ĐÚNG log theo cham_cong_id (KHÔNG theo giờ HH:MM) —
    //   trước đây map theo giờ nên nhiều log cùng giờ đều bị hiện cảnh báo (lây chéo cả CH khác).
    let cbByCC = {};
    try {
      const { data: cbRows } = await supa.from('canh_bao')
        .select('id, cham_cong_id, loai_canh_bao, trang_thai')
        .eq('ma_nv', _suaLogState.maNV).eq('ngay', _suaLogState.ngay);
      (cbRows || []).forEach(cb => {
        if (cb.cham_cong_id) { (cbByCC[cb.cham_cong_id] = cbByCC[cb.cham_cong_id] || []).push(cb); }
      });
    } catch (e) {}
    // [v18.95] Số "Bổ sung ca lần N" trong THÁNG — rank theo THỜI ĐIỂM XIN (created_at log bổ sung),
    //   khớp Theo dõi phong độ / Kiểm soát bổ sung (không theo ngày ca nữa).
    let bsLanById = {};
    try {
      const _ym = String(_suaLogState.ngay || '').slice(0,7);
      const _yy = parseInt(_ym.slice(0,4),10), _mm = parseInt(_ym.slice(5,7),10);
      const _mStart = _ym + '-01';
      const _mNext = (_mm===12) ? ((_yy+1)+'-01-01') : (_yy+'-'+String(_mm+1).padStart(2,'0')+'-01');
      const [_cbRes, _logRes] = await Promise.all([
        supa.from('canh_bao').select('id, ngay')
          .eq('ma_nv', _suaLogState.maNV).eq('loai_canh_bao', 'BỔ SUNG CA')
          .gte('ngay', _mStart).lt('ngay', _mNext),
        supa.from('cham_cong').select('ngay, created_at')
          .eq('ma_nv', _suaLogState.maNV).eq('nguon', 'BO_SUNG_NV')
          .gte('ngay', _mStart).lt('ngay', _mNext)
      ]);
      // thời điểm xin sớm nhất theo NGÀY ca
      const _timeByNgay = {};
      (_logRes.data || []).forEach(r => {
        const d = String(r.ngay||''), t = String(r.created_at||'');
        if (!(d in _timeByNgay) || t < _timeByNgay[d]) _timeByNgay[d] = t;
      });
      const _ord = (d) => { const t = _timeByNgay[String(d||'')]; return t ? Date.parse(t) : Infinity; };
      (_cbRes.data || []).sort((a,b) =>
          (_ord(a.ngay) - _ord(b.ngay))
          || String(a.ngay||'').localeCompare(String(b.ngay||''))
          || String(a.id||'').localeCompare(String(b.id||'')))
        .forEach((r,i) => { bsLanById[r.id] = i+1; });
    } catch (e) {}
    // [#6] Lấy truong_ca hiện tại của từng log → default checkbox TC
    // [v18.102] + ghi_chu/nguon → ẨN log tự chuyển khi đổi trưởng ca (AUTO_CHUYEN_TC)
    let _tcMap = {}, _autoTcById = {};
    try {
      const { data: _tcRows } = await supa.from('cham_cong')
        .select('id, truong_ca, ghi_chu, nguon, ma_nv, ngay, ma_ch, ten_ch_snapshot, device_info, chuc_vu_ca')
        .eq('ma_nv', _suaLogState.maNV).eq('ngay', _suaLogState.ngay);
      (_tcRows || []).forEach(r => {
        _tcMap[r.id] = !!r.truong_ca;
        const _isAuto = (r.nguon === 'AUTO_CHUYEN_TC')
          || (typeof _ccHideAutoTc === 'function' && _ccHideAutoTc(r.ghi_chu));
        if (_isAuto) _autoTcById[r.id] = true;
      });
      // [v18.145] Làm mới cache nhận diện Đội SALE theo DỮ LIỆU TƯƠI sau mỗi reload (kể cả sau khi Lưu sửa)
      //   → tránh hiển thị tên đội CŨ (cache chỉ dựng lúc mở modal ở adm2OpenSuaLog).
      if (typeof _buildDoiSaleMap === 'function') window._doiSaleMap = _buildDoiSaleMap(_tcRows || []);
      window._suaLogRawById = {};
      (_tcRows || []).forEach(r => { if (r.id != null) window._suaLogRawById[r.id] = r; });
    } catch (e) {}
    const LOAI_OPTIONS = ['VAO_CA','RA_GIUA_CA','VAO_GIUA_CA','RA_CA'];
    const LOAI_TEXT = {'VAO_CA':'Vào ca','RA_GIUA_CA':'Ra giữa ca','VAO_GIUA_CA':'Vào giữa ca','RA_CA':'Ra ca'};
    const CV_CA_OPT = ['Trưởng ca','Nhân viên bán hàng','Cộng tác viên','Trưởng nhóm sale','Cung ứng','Thu ngân','Quản lý bán hàng sale','Hoạt náo','Tổ trưởng giữ xe','Nhân viên giữ xe','Cơ động'];

    // [v18.102] Ẩn log tự chuyển khi đổi trưởng ca (không cho sửa/hiển thị trong modal Sửa lịch)
    const _logsView = logs.filter(l => !_autoTcById[l.id]);
    const logsHtml = _logsView.length === 0
      ? '<div class="nsh-trong">Chưa có log chấm công nào trong ngày</div>'
      : `<div class="slg-bang"><div class="slg-dau"><span>Giờ</span><span>Loại ca</span><span>Cửa hàng</span><span>Chức vụ ca</span><span class="giua">Trưởng ca</span><span>Trạng thái</span><span></span></div>` + _logsView.map(l => {
        const initVal = l.maCH ? ((l.tenCH || l.maCH) + ' (' + l.maCH + ')') : '';
        const initIsDoi = _slLaDiDong(l.tenCH || '', l.maCH || '');
        // [v18.90] Nhãn CH THEO TỪNG LOG: khớp log với ghi_chu/device_info của chính nó (theo id)
        //   → chỉ ca thật sự cơ động/sale mới gắn nhãn; ca thường cùng CH cùng ngày chỉ hiện tên CH.
        const _raw0 = (window._suaLogRawById && window._suaLogRawById[l.id]) || null;
        const _cvCa0 = (_raw0 && _raw0.chuc_vu_ca) || '';
        const _team = (typeof _nhanDoiSaleLog === 'function') ? _nhanDoiSaleLog(_raw0) : null;
        const _logCbs = cbByCC[l.id] || [], xn = nsXacNhan(l.xacNhan), choDuyet = _logCbs.filter(cb => cb.trang_thai !== 'DA_DUYET');
        const cbBadges = _logCbs.map(cb => {
          const c = cb.trang_thai==='DA_DUYET' ? 'dat' : cb.trang_thai==='TU_CHOI' ? 'loi' : 'cho';
          const _lan = (cb.loai_canh_bao === 'BỔ SUNG CA' && bsLanById[cb.id]) ? (' lần ' + bsLanById[cb.id]) : '';
          return `<i class="nsn-nho ${c}" title="${c==='dat'?'Đã duyệt':c==='loi'?'Từ chối':'Chờ duyệt'}">${adm2Esc(_nsHoa(cb.loai_canh_bao || ''))}${_lan}</i>`;
        }).join('');
        return `
        <div class="slg-dong">
          <div class="slg-ten"><b>${adm2Esc(l.loaiText)} · ${adm2Esc(l.gio)}</b></div>
          <div class="nsh-truong slg-gio"><label for="sua-gio-${l.id}">Giờ</label><input type="time" class="nsh-o" id="sua-gio-${l.id}" value="${l.gio}"></div>
          <div class="nsh-truong slg-loai"><label for="sua-loai-${l.id}">Loại ca</label><select class="nsh-o" id="sua-loai-${l.id}">
              ${LOAI_OPTIONS.map(o => `<option value="${o}" ${o===l.loai?'selected':''}>${LOAI_TEXT[o]}</option>`).join('')}
            </select></div>
          <div class="nsh-truong gcx-o-ch slg-ch"><label for="sua-ch-inp-${l.id}">Cửa hàng</label><input type="text" class="nsh-o" id="sua-ch-inp-${l.id}" value="${adm2Esc(initVal)}"
                oninput="suaCHOnInput('${l.id}')" onfocus="suaCHShowSug('${l.id}')" onblur="suaCHHideSug('${l.id}')"
                placeholder="Mã CH / Đội SALE" autocomplete="off">
              <input type="hidden" id="sua-ch-${l.id}" value="${adm2Esc(l.maCH || '')}">
              <div class="gcx-sug" id="sua-ch-sug-${l.id}" style="display:none"></div>${_team ? `<small>${adm2Esc(_team)} hỗ trợ cửa hàng này</small>` : ''}</div>
          <div class="nsh-truong slg-cv"><label for="sua-cv-${l.id}">Chức vụ ca</label><select class="nsh-o" id="sua-cv-${l.id}">
              <option value="">Chưa chọn</option>
              ${(_cvCa0 && !CV_CA_OPT.includes(_cvCa0) ? [_cvCa0].concat(CV_CA_OPT) : CV_CA_OPT).map(o => '<option value="'+adm2Esc(o)+'" '+(o===_cvCa0?'selected':'')+'>'+adm2Esc(o)+'</option>').join('')}
            </select></div>
          <label class="gcx-tich slg-tc" title="Đánh dấu trưởng ca"><input type="checkbox" id="sua-tc-${l.id}" aria-label="Trưởng ca" ${_tcMap[l.id]?'checked':''}><span>Trưởng ca</span></label>
          <div class="slg-tt"><span class="nsh-nhan-tt ${xn[1]}">${adm2Esc(xn[0])}</span>${cbBadges}</div>
          <div class="nsq-viec slg-viec">
            <button class="nsq-nut hinh do" title="Xóa log" aria-label="Xóa log" onclick="adm2XoaLog('${l.id}')">${nsIc('rac')}</button>
            ${choDuyet.length ? `<button class="nsq-nut" title="Duyệt cảnh báo của lần chấm này" onclick="adm2DuyetLogCB('${choDuyet.map(c => c.id).join(',')}')">Duyệt</button>` : ''}
            <button class="nsq-nut slg-luu" onclick="adm2SuaLog('${l.id}','${_suaLogState.ngay}')">Lưu</button>
          </div>
          <!-- [v10.85] Ô cửa hàng thực khi đã chọn Đội SALE -->
          <div class="slg-chthuc" id="sua-chthuc-wrap-${l.id}" style="display:${initIsDoi?'':'none'}">
            <div class="nsh-truong gcx-o-ch">
              <label for="sua-chthuc-inp-${l.id}">Cửa hàng NV đang hỗ trợ <em class="gcx-sao">*</em></label>
              <input type="text" class="nsh-o" id="sua-chthuc-inp-${l.id}" placeholder="Gõ mã hoặc tên cửa hàng thực tế..." autocomplete="off"
                oninput="suaCHThucOnInput('${l.id}')" onfocus="suaCHThucShowSug('${l.id}')" onblur="suaCHThucHideSug('${l.id}')">
              <input type="hidden" id="sua-chthuc-${l.id}" value="">
              <div class="gcx-sug" id="sua-chthuc-sug-${l.id}" style="display:none"></div>
            </div>
            <div class="slg-mo">Lần chấm được ghi vào cửa hàng thực tế, kèm ghi chú "[Đội SALE X] hỗ trợ ..."</div>
          </div>
        </div>`;
      }).join('') + '</div>';

    const cbsHtml = cbs.length === 0 ? '' : `
      <div class="slg-cb"><h4>Cảnh báo trong ngày</h4>
        ${cbs.map(cb => { const t = ({DA_DUYET:['dat','Đã duyệt'],TU_CHOI:['loi','Từ chối'],CHUA_GIAI_TRINH:['cho','Chưa giải trình']})[cb.trangThai] || ['cho','Chờ duyệt']; return `<div><span class="nsh-nhan-tt ${t[0]}">${t[1]}</span><p><b>${adm2Esc(_nsHoa(cb.loaiCB))}</b>${cb.giaiTrinh?'<br>Giải trình: '+adm2Esc(cb.giaiTrinh):''}</p></div>`; }).join('')}
      </div>`;

    body.classList.remove('gcx-dang-tai'); body.dataset.khoa = _khoa;
    body.innerHTML = `${logsHtml}${cbsHtml}<div class="slg-mo">Bấm Lưu ở từng dòng sau khi sửa. Mọi lần sửa đều được lưu vết.</div>`;
    nsdGio24(body);
  } catch (e) {
    body.classList.remove('gcx-dang-tai'); delete body.dataset.khoa;
    body.innerHTML = '<div class="nsh-bao loi">Lỗi: ' + adm2Esc(e.message) + '</div>';
  }
}

async function adm2SuaLog(id, ngay) {
  const gio  = document.getElementById('sua-gio-' + id).value;
  const loai = document.getElementById('sua-loai-' + id).value;
  const maCH = (document.getElementById('sua-ch-' + id).value || '').trim();
  const tenCHChon = document.getElementById('sua-ch-inp-' + id).value || '';
  if (!gio) { adm2Toast('Cần nhập giờ', 'error'); return; }

  // [v10.85] Detect vị trí di động → bắt buộc nhập CH thực
  // [v18.189] GIỮ marker đội SALE xử lý ở SERVER (fn_admin_sua_cham_cong): khi KHÔNG chọn đội SALE
  //   mới, server giữ nguyên device_info cũ ([SALE_ORIGIN]). Client giữ nguyên hành vi gốc.
  let maChFinal = maCH || null;
  let lyDoFinal = 'Sửa từ form duyệt CB';
  // [v18.210] CHỈ đổi nhãn đội khi admin ĐÃ CHỌN LẠI ô cửa hàng (suaCHPick). Không đụng ô CH → giữ nguyên đội + CH.
  const _storeDirty = !!(window._suaChDirty && window._suaChDirty[id]);
  const _raw = (window._suaLogRawById && window._suaLogRawById[id]) || null;
  const _hadMarker = !!(_raw && (
    (typeof _nhanDoiSaleLog === 'function' && _nhanDoiSaleLog(_raw)) ||
    _raw.nguon === 'CO_DONG' ||
    _slLaDiDong(_raw.ten_ch_snapshot || '', _raw.ma_ch || '')
  ));
  const isDoi = _storeDirty && maCH && _slLaDiDong(tenCHChon, maCH);
  // [v16.2] Cơ Động cần ghi nguon='CO_DONG' để fn_tong_hop_ngay bỏ lỗi "khác CH" → tính giờ
  const isCoDong = !!(isDoi && (typeof _laCoDong === 'function') && _laCoDong(tenCHChon, maCH));
  // Chọn lại ô CH = cửa hàng THƯỜNG + log vốn có đánh dấu đội → GỠ marker (giữ cửa hàng vừa chọn)
  const boDoi = _storeDirty && !isDoi && _hadMarker;
  if (boDoi) {
    lyDoFinal = 'Bỏ đánh dấu Đội SALE/Cơ động (giữ cửa hàng)';
  } else if (isDoi) {
    const maChThuc = (document.getElementById('sua-chthuc-' + id).value || '').trim();
    const tenChThuc = document.getElementById('sua-chthuc-inp-' + id).value || '';
    if (!maChThuc) {
      adm2Toast('Đã chọn vị trí di động — vui lòng chọn cửa hàng đang hỗ trợ.', 'error');
      return;
    }
    maChFinal = maChThuc;
    const tenDoi = tenCHChon.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const tenChThucClean = tenChThuc.replace(/\s*\([^)]*\)\s*$/, '').trim();
    lyDoFinal = `[${tenDoi}] hỗ trợ ${tenChThucClean} · Sửa từ form duyệt CB`;
  }

  const thoiGian = ngay + 'T' + gio + ':00+07:00';
  try {
    const _tcEl = document.getElementById('sua-tc-' + id);
    const _cvEl = document.getElementById('sua-cv-' + id);
    const d = await adm2Rpc('fn_admin_sua_cham_cong', {
      p_admin: SESSION.ma, p_id: id,
      p_thoi_gian: thoiGian, p_loai: loai,
      p_ma_ch: maChFinal, p_ly_do: lyDoFinal,
      p_nguon: isCoDong ? 'CO_DONG' : null,
      p_truong_ca: _tcEl ? _tcEl.checked : null,
      p_bo_doi_sale: boDoi || null,
      p_chuc_vu_ca: _cvEl ? (_cvEl.value || null) : null
    });
    if (d && d.success === false) { adm2Toast(d.error || 'Lỗi', 'error'); return; }
    _suaLogState.daSuaGio = true;
    await _rebuildCong(_suaLogState.maNV, _suaLogState.ngay);
    adm2Toast('Đã lưu', 'success');
    adm2LoadSuaLogBody();
  } catch (e) { adm2Toast(e.message, 'error'); }
}

// [v10.85] Autocomplete CH + Đội SALE cho row sửa log admin
function suaCHOnInput(logId) {
  const inp = document.getElementById('sua-ch-inp-' + logId);
  if (!inp.value.trim()) document.getElementById('sua-ch-' + logId).value = '';
  suaCHShowSug(logId);
}
function suaCHShowSug(logId) {
  const inp = document.getElementById('sua-ch-inp-' + logId);
  const sug = document.getElementById('sua-ch-sug-' + logId);
  const list = window._bscChList || [];
  if (!list.length) { sug.style.display = 'none'; return; }
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 12);
  else matched = list.filter(ch =>
    (ch.ma_ch||'').nsCo(q) ||
    (ch.ten_ch||'').nsCo(q) ||
    (ch.khu_vuc||'').nsCo(q)
  ).slice(0, 15);
  if (!matched.length) { sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(ch => {
    const isDoi = _slLaDiDong(ch.ten_ch || '', ch.ma_ch || '');
    const tagHtml = isDoi ? '<i>Di động</i>' : '';
    return `<div class="gcx-sug-dong" onmousedown="event.preventDefault();suaCHPick('${logId}','${ch.ma_ch}', \`${(ch.ten_ch||'').replace(/`/g,"'")}\`)"><div>
      <b>${(ch.ten_ch||'').replace(/</g,'&lt;')}</b>
      <span>${ch.ma_ch}${ch.khu_vuc ? ' · ' + ch.khu_vuc.replace(/</g,'&lt;') : ''}</span></div>${tagHtml}</div>`;
  }).join('');
  sug.style.display = 'block';
}
function suaCHHideSug(logId) { setTimeout(()=>{ const s=document.getElementById('sua-ch-sug-'+logId); if (s) s.style.display='none'; }, 200); }
function suaCHPick(logId, ma, ten) {
  // [v18.210] Đánh dấu "admin ĐÃ CHỌN LẠI ô cửa hàng" → lúc Lưu mới đổi nhãn đội theo lựa chọn.
  if (!window._suaChDirty) window._suaChDirty = {};
  window._suaChDirty[logId] = true;
  document.getElementById('sua-ch-inp-' + logId).value = ten + ' (' + ma + ')';
  document.getElementById('sua-ch-' + logId).value = ma;
  document.getElementById('sua-ch-sug-' + logId).style.display = 'none';
  const isDoi = _slLaDiDong(ten, ma);
  const wrap = document.getElementById('sua-chthuc-wrap-' + logId);
  if (wrap) {
    wrap.style.display = isDoi ? '' : 'none';
    if (!isDoi) {
      const inpT = document.getElementById('sua-chthuc-inp-' + logId);
      const hT = document.getElementById('sua-chthuc-' + logId);
      if (inpT) inpT.value = '';
      if (hT) hT.value = '';
    }
  }
}
// CH thực
function suaCHThucOnInput(logId) {
  const inp = document.getElementById('sua-chthuc-inp-' + logId);
  if (!inp.value.trim()) document.getElementById('sua-chthuc-' + logId).value = '';
  suaCHThucShowSug(logId);
}
function suaCHThucShowSug(logId) {
  const inp = document.getElementById('sua-chthuc-inp-' + logId);
  const sug = document.getElementById('sua-chthuc-sug-' + logId);
  const list = (window._bscChList || []).filter(ch => !_slLaDiDong(ch.ten_ch || '', ch.ma_ch || ''));
  if (!list.length) { sug.style.display = 'none'; return; }
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 12);
  else matched = list.filter(ch =>
    (ch.ma_ch||'').nsCo(q) ||
    (ch.ten_ch||'').nsCo(q) ||
    (ch.khu_vuc||'').nsCo(q)
  ).slice(0, 15);
  if (!matched.length) { sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(ch =>
    `<div class="gcx-sug-dong" onmousedown="event.preventDefault();suaCHThucPick('${logId}','${ch.ma_ch}', \`${(ch.ten_ch||'').replace(/`/g,"'")}\`)"><div>
      <b>${(ch.ten_ch||'').replace(/</g,'&lt;')}</b>
      <span>${ch.ma_ch}${ch.khu_vuc ? ' · ' + ch.khu_vuc.replace(/</g,'&lt;') : ''}</span></div></div>`
  ).join('');
  sug.style.display = 'block';
}
function suaCHThucHideSug(logId) { setTimeout(()=>{ const s=document.getElementById('sua-chthuc-sug-'+logId); if (s) s.style.display='none'; }, 200); }
function suaCHThucPick(logId, ma, ten) {
  document.getElementById('sua-chthuc-inp-' + logId).value = ten + ' (' + ma + ')';
  document.getElementById('sua-chthuc-' + logId).value = ma;
  document.getElementById('sua-chthuc-sug-' + logId).style.display = 'none';
}

// [v9.45] Load datalist CH 1 lần cho dropdown gợi ý CH
async function adm2EnsureChDatalist() {
  if (document.getElementById('adm2-ch-datalist')) return;
  try {
    const { data } = await supa.from('cua_hang')
      .select('ma_ch, ten_ch')
      .eq('trang_thai', 'ĐANG HOẠT ĐỘNG').limit(500);
    const dl = document.createElement('datalist');
    dl.id = 'adm2-ch-datalist';
    window._adm2ChSet = new Set();
    (data || []).forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.ma_ch;
      opt.label = c.ten_ch;
      opt.textContent = c.ten_ch;
      dl.appendChild(opt);
      window._adm2ChSet.add(c.ma_ch);
    });
    document.body.appendChild(dl);
  } catch (e) { console.warn('[adm2] load CH list error:', e); }
}

async function adm2XoaLog(id) {
  if (!(await appConfirm('Xóa log này? (không hoàn tác được)', { title:'Xóa log', okLabel:'Xóa', danger:true }))) return;
  try {
    const d = await adm2Rpc('fn_admin_xoa_cham_cong', { p_admin: SESSION.ma, p_id: id });
    if (d && d.success === false) { adm2Toast(d.error || 'Lỗi', 'error'); return; }
    _suaLogState.daSuaGio = true;
    await _rebuildCong(_suaLogState.maNV, _suaLogState.ngay);
    adm2Toast('Đã xóa log', 'success');
    adm2LoadSuaLogBody();
  } catch (e) { adm2Toast(e.message, 'error'); }
}

async function adm2ThemLogPrompt() {
  // [v10.85.1] Mở modal mới có autocomplete CH (NV + ngày đã có context từ _suaLogState)
  openAdminThemLog({
    maNV: _suaLogState.maNV,
    ngay: _suaLogState.ngay,
    mode: 'add_log',
    onSuccess: async () => { _suaLogState.daSuaGio = true; await _rebuildCong(_suaLogState.maNV, _suaLogState.ngay); adm2LoadSuaLogBody(); }
  });
}

// [v18.191] Duyệt cảnh báo THEO TỪNG LOG (thay nút gộp "Tôi đã sửa xong - Duyệt CB").
//   Duyệt xong KHÔNG đóng modal → admin duyệt tiếp log khác; badge tự chuyển DA_DUYET.
async function adm2DuyetLogCB(cbIdsStr) {
  const ids = String(cbIdsStr || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);
  if (!ids.length) return;
  try {
    for (const cbId of ids) {
      const d = await adm2Rpc('fn_admin_duyet_cb_sau_sua', {
        p_admin: SESSION.ma, p_cb_id: cbId,
        p_da_sua_gio: !!_suaLogState.daSuaGio,
        p_ly_do: 'Duyệt sau khi sửa lịch (từng log)'
      });
      if (d && d.success === false) { adm2Toast(d.error || 'Lỗi duyệt', 'error'); return; }
    }
    _suaLogState.daDuyet = true;
    await _rebuildCong(_suaLogState.maNV, _suaLogState.ngay);
    // Gỡ dòng cảnh báo tương ứng khỏi danh sách ngoài (giống hành vi nút gộp cũ)
    ids.forEach(function(cbId){ var r = document.getElementById('adm2-cb-' + cbId); if (r) r.remove(); });
    adm2Toast('✓ Đã duyệt cảnh báo', 'success');
    adm2LoadSuaLogBody();   // làm mới modal, giữ mở để duyệt tiếp
  } catch (e) { adm2Toast(e.message, 'error'); }
}

// ═══════════════════════════════════════════════════════════════════
// [v10.86] CHUYỂN ĐỔI MÃ NV (CTV → NS)
// ═══════════════════════════════════════════════════════════════════
// [v13.99] Hướng chuyển đổi: 'CTV_NV' (mặc định) hoặc 'NV_CTV'. Logic chuyển/khóa mã giữ nguyên — chỉ đổi nhãn để rõ nghĩa.
let cdmHuong = 'CTV_NV';
function cdmSetHuong(h){
  cdmHuong = h;
  const isCtvNv = (h === 'CTV_NV');
  const b1 = document.getElementById('cdm-huong-ctvnv');
  const b2 = document.getElementById('cdm-huong-nvctv');
  if (b1) b1.classList.toggle('active', isCtvNv);
  if (b2) b2.classList.toggle('active', !isCtvNv);
  const roleCu = isCtvNv ? 'CTV' : 'Nhân viên';
  const roleMoi = isCtvNv ? 'Nhân viên' : 'CTV';
  const lblCu = document.getElementById('cdm-lbl-cu');
  const lblMoi = document.getElementById('cdm-lbl-moi');
  if (lblCu) lblCu.textContent = 'Mã cũ (' + roleCu + ')';
  if (lblMoi) lblMoi.textContent = 'Mã mới (' + roleMoi + ')';
  const cuInp = document.getElementById('cdm-cu-inp');
  const moiInp = document.getElementById('cdm-moi-inp');
  if (cuInp) cuInp.placeholder = 'Gõ mã hoặc tên ' + roleCu + '...';
  if (moiInp) moiInp.placeholder = 'Gõ mã hoặc tên ' + roleMoi + '...';
  const lydo = document.getElementById('cdm-lydo');
  if (lydo) lydo.placeholder = isCtvNv
    ? 'VD: CTV ký HĐ chính thức tháng 6/2026...'
    : 'VD: Chuyển nhân viên sang cộng tác viên tháng 6/2026...';
}

function cdmInit(){
  if (typeof _lsdLoadNVList === 'function' && !_lsdNVList) {
    _lsdLoadNVList().catch(()=>{});
  }
  cdmReset();
  if (typeof cdmSetHuong === 'function') cdmSetHuong(cdmHuong || 'CTV_NV');
}

function cdmReset(){
  ['cdm-cu-inp','cdm-cu-ma','cdm-moi-inp','cdm-moi-ma','cdm-lydo'].forEach(id=>{
    const el = document.getElementById(id); if (el) el.value = '';
  });
  const pv = document.getElementById('cdm-preview'); if (pv){ pv.style.display='none'; pv.innerHTML=''; }
  const rs = document.getElementById('cdm-result'); if (rs){ rs.style.display='none'; rs.innerHTML=''; }
  ['cdm-cu-sug','cdm-moi-sug'].forEach(id=>{
    const el = document.getElementById(id); if (el) el.style.display='none';
  });
}

// ─── Autocomplete mã cũ ─────────────────────────────────
function cdmOnCuInput(){
  const inp = document.getElementById('cdm-cu-inp');
  const hid = document.getElementById('cdm-cu-ma');
  if (!inp.value.trim()){ hid.value=''; }
  cdmShowCuSug();
  cdmUpdatePreview();
}
async function cdmShowCuSug(){
  const inp = document.getElementById('cdm-cu-inp');
  const sug = document.getElementById('cdm-cu-sug');
  if (!inp || !sug) return;
  const list = await _lsdLoadNVList();
  const q = (inp.value || '').trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 10);
  else matched = list.filter(nv =>
    (nv.ma_nv||'').nsCo(q) || (nv.ten_nv||'').nsCo(q)
  ).slice(0, 15);
  if (!matched.length){ sug.style.display='none'; return; }
  sug.innerHTML = matched.map(nv =>
    `<div onmousedown="event.preventDefault();cdmPickCu('${nv.ma_nv}','${(nv.ten_nv||'').replace(/'/g,"\\'")}','${nv.role||''}')" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${escHtml(nv.ten_nv||'')}</div>
      <div class="nsd-gy-phu">${escHtml(nv.ma_nv||'')}${nv.role && nv.role!=='NV' ? ' · '+escHtml(nv.role) : ''}</div>
    </div>`
  ).join('');
  sug.style.display='block';
}
function cdmHideCuSug(){
  setTimeout(()=>{const s=document.getElementById('cdm-cu-sug'); if(s) s.style.display='none';}, 200);
}
function cdmPickCu(ma, ten, role){
  document.getElementById('cdm-cu-inp').value = ten + ' (' + ma + ')';
  document.getElementById('cdm-cu-ma').value = ma;
  document.getElementById('cdm-cu-sug').style.display='none';
  cdmUpdatePreview();
}

// ─── Autocomplete mã mới ────────────────────────────────
function cdmOnMoiInput(){
  const inp = document.getElementById('cdm-moi-inp');
  const hid = document.getElementById('cdm-moi-ma');
  if (!inp.value.trim()){ hid.value=''; }
  cdmShowMoiSug();
  cdmUpdatePreview();
}
async function cdmShowMoiSug(){
  const inp = document.getElementById('cdm-moi-inp');
  const sug = document.getElementById('cdm-moi-sug');
  if (!inp || !sug) return;
  const list = await _lsdLoadNVList();
  const maCu = document.getElementById('cdm-cu-ma').value;
  const q = (inp.value || '').trim().toLowerCase();
  let matched;
  if (!q) matched = list.filter(nv => nv.ma_nv !== maCu).slice(0, 10);
  else matched = list.filter(nv =>
    nv.ma_nv !== maCu &&
    ((nv.ma_nv||'').nsCo(q) || (nv.ten_nv||'').nsCo(q))
  ).slice(0, 15);
  if (!matched.length){ sug.style.display='none'; return; }
  sug.innerHTML = matched.map(nv =>
    `<div onmousedown="event.preventDefault();cdmPickMoi('${nv.ma_nv}','${(nv.ten_nv||'').replace(/'/g,"\\'")}','${nv.role||''}')" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${escHtml(nv.ten_nv||'')}</div>
      <div class="nsd-gy-phu">${escHtml(nv.ma_nv||'')}${nv.role && nv.role!=='NV' ? ' · '+escHtml(nv.role) : ''}</div>
    </div>`
  ).join('');
  sug.style.display='block';
}
function cdmHideMoiSug(){
  setTimeout(()=>{const s=document.getElementById('cdm-moi-sug'); if(s) s.style.display='none';}, 200);
}
function cdmPickMoi(ma, ten, role){
  document.getElementById('cdm-moi-inp').value = ten + ' (' + ma + ')';
  document.getElementById('cdm-moi-ma').value = ma;
  document.getElementById('cdm-moi-sug').style.display='none';
  cdmUpdatePreview();
}

// ─── Preview số bản ghi sẽ chuyển ───────────────────────
async function cdmUpdatePreview(){
  const maCu = document.getElementById('cdm-cu-ma').value;
  const maMoi = document.getElementById('cdm-moi-ma').value;
  const pv = document.getElementById('cdm-preview');
  if (!maCu || !maMoi){ pv.style.display='none'; return; }
  if (maCu === maMoi){
    pv.style.display='block';
    pv.innerHTML = '<div class="nsd-chu-loi">Mã cũ và mã mới giống nhau</div>';
    return;
  }
  pv.style.display='block';
  pv.innerHTML = '<div class="nsh-muc-phu">Đang đếm bản ghi...</div>';
  try {
    const [cc, cb, dn, lc, pbh, tht] = await Promise.all([
      supa.from('cham_cong').select('id', {count:'exact', head:true}).eq('ma_nv', maCu),
      supa.from('canh_bao').select('id', {count:'exact', head:true}).eq('ma_nv', maCu),
      supa.from('don_nghi').select('ma_nv', {count:'exact', head:true}).eq('ma_nv', maCu),
      supa.from('lich_ca').select('ma_nv', {count:'exact', head:true}).eq('ma_nv', maCu),
      supa.from('phien_ban_hang').select('id', {count:'exact', head:true}).eq('ma_nv', maCu),
      supa.from('tong_hop_thang').select('ma_nv', {count:'exact', head:true}).eq('ma_nv', maCu)
    ]);
    const tong = (cc.count||0)+(cb.count||0)+(dn.count||0)+(lc.count||0)+(pbh.count||0)+(tht.count||0);
    const _o = (n, chu) => `<div><b>${(n||0).toLocaleString('vi-VN')}</b><span>${chu}</span></div>`;
    pv.innerHTML = `
      <div class="nsd-xem-ten">Dữ liệu sẽ chuyển từ <b>${escHtml(maCu)}</b> → <b>${escHtml(maMoi)}</b>:</div>
      <div class="nsd-cap ba">${_o(cc.count,'chấm công')}${_o(cb.count,'cảnh báo')}${_o(dn.count,'đơn nghỉ')}${_o(lc.count,'lịch ca')}${_o(pbh.count,'phiên bán hàng')}${_o(tht.count,'tổng hợp tháng')}</div>
      <div class="nsh-muc-phu">Tổng <b>${tong.toLocaleString('vi-VN')}</b> bản ghi, chưa kể các bảng phụ (bảng xếp hạng, checklist, thông báo).</div>`;
  } catch(e){
    pv.innerHTML = '<div class="nsd-chu-loi">Chưa đếm được dữ liệu: '+escHtml(e.message||'')+'</div>';
  }
}

// ─── Confirm + Call RPC ─────────────────────────────────
async function cdmConfirm(){
  const maCu = document.getElementById('cdm-cu-ma').value;
  const maMoi = document.getElementById('cdm-moi-ma').value;
  const lyDo = document.getElementById('cdm-lydo').value.trim();
  if (!maCu){ showToast('Vui lòng chọn mã cũ', 'err'); return; }
  if (!maMoi){ showToast('Vui lòng chọn mã mới', 'err'); return; }
  if (maCu === maMoi){ showToast('Mã cũ và mã mới giống nhau', 'err'); return; }

  if (!SESSION || (SESSION.vaiTro !== 'ADMIN' && SESSION.vaiTro !== 'QLNS')){
    showToast('Chỉ ADMIN hoặc QLNS được phép', 'err'); return;
  }

  const ok1 = await appConfirm(
    `Chuyển toàn bộ dữ liệu từ ${maCu} sang ${maMoi}?\nMã cũ sẽ bị khóa, không đăng nhập được nữa.\nKhông thể hoàn tác.`,
    { title:'Xác nhận chuyển đổi mã NV', okLabel:'Chuyển đổi', danger:true }
  );
  if (!ok1) return;

  const ok2 = await appConfirm(
    `Bạn chắc chắn 100% chuyển ${maCu} → ${maMoi}?`,
    { title:'Xác nhận lần cuối', okLabel:'Chắc chắn', danger:true }
  );
  if (!ok2) return;

  const btn = document.getElementById('cdm-btn-go');
  if (btn){ btn.disabled = true; btn.textContent = 'Đang chuyển...'; btn.style.opacity = '0.6'; }

  try {
    const { data, error } = await supa.rpc('fn_chuyen_doi_ma_nv', {
      p_admin: SESSION.ma,
      p_ma_cu: maCu,
      p_ma_moi: maMoi,
      p_ly_do: lyDo || null
    });
    if (error) throw error;
    if (!data || !data.success) throw new Error('RPC trả về không thành công');

    const c = data.count || {};
    const tong = Object.values(c).reduce((s,n)=>s+(n||0), 0);
    const rs = document.getElementById('cdm-result');
    rs.style.display = 'block';
    rs.innerHTML = `
      <div class="nsh-the">
        <div class="nsh-bao dat"><div><b>Chuyển đổi thành công</b><br>
          <b>${escHtml(data.ten_cu||'')}</b> (${escHtml(data.ma_cu||'')}) → <b>${escHtml(data.ten_moi||'')}</b> (${escHtml(data.ma_moi||'')})<br>
          Lúc: ${escHtml(data.thoi_gian||'')} bởi ${escHtml(data.admin||'')}</div></div>
        <div class="nsd-tieu">Chi tiết bản ghi đã chuyển (tổng: ${tong}):</div>
        ${Object.entries(c).map(([k,v]) => `<div class="nsd-dg"><span>${escHtml(({cham_cong:'Chấm công',canh_bao:'Cảnh báo',don_nghi:'Đơn nghỉ',lich_ca:'Lịch ca',phien_ban_hang:'Phiên bán hàng',tong_hop_thang:'Tổng hợp tháng',thong_bao:'Thông báo',bang_xep_hang:'Bảng xếp hạng',gio_cong_ngay_ch:'Giờ công ngày'})[k] || _nsHoa(k.replace(/_/g,' ').toUpperCase()))}</span><b>${v}</b></div>`).join('')}
        <p class="nsh-muc-phu">Mã ${escHtml(data.ma_cu||'')} đã bị khóa và được ghi chú lịch sử chuyển mã.</p>
      </div>`;
    showToast('✓ Đã chuyển ' + tong + ' bản ghi', 'ok');
    document.getElementById('cdm-cu-inp').value = '';
    document.getElementById('cdm-cu-ma').value = '';
    document.getElementById('cdm-moi-inp').value = '';
    document.getElementById('cdm-moi-ma').value = '';
    document.getElementById('cdm-lydo').value = '';
    document.getElementById('cdm-preview').style.display = 'none';
    try { if (typeof _lsdNVList !== 'undefined') _lsdNVList = null; } catch(e){}
  } catch(e){
    console.error('[cdmConfirm] Lỗi:', e);
    showToast('Lỗi: ' + (e.message || e), 'err');
    const rs = document.getElementById('cdm-result');
    rs.style.display = 'block';
    rs.innerHTML = `<div class="nsh-bao loi"><div><b>Lỗi chuyển đổi:</b><br>${escHtml(e.message || String(e))}</div></div>`;
  } finally {
    if (btn){ btn.disabled = false; btn.textContent = 'Chuyển đổi'; btn.style.opacity = '1'; }
  }
}
