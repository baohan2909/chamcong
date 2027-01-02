// ═══════════════════════════════════════════════════════════════════════════
//  ĐIỂM HỆ THỐNG — tab "Toàn hệ thống" trong trang Theo dõi phong độ (khung + tab: pd* ở js/pages/12-theodoi.js).
//  [v19.5] Máy tính: BẢNG nhân viên (sắp theo đầu cột, lọc tại chỗ) + ngăn bên phải xem từng lỗi, xóa / khôi phục điểm trừ, lịch sử.
//  Điện thoại: cùng HTML, mỗi người một dòng; ngăn trượt từ dưới lên.
//  RPC: fn_diem_tat_ca / fn_diem_chi_tiet / fn_toggle_mien_diem · fn_bs_ks_list, fn_bs_ks_detail (chỉ đọc, ai có quyền Kiểm soát bổ sung).
// ═══════════════════════════════════════════════════════════════════════════
const _DIEM_MOI_LAN = 100;   // số dòng vẽ mỗi lần (hơn 500 nhân viên)
const DIEM_LOAI = [['QUEN_VAO', 'Quên vào ca', 'Quên vào'], ['QUEN_RA', 'Quên ra ca', 'Quên ra'], ['THIEU_LICH', 'Thiếu lịch', 'Thiếu lịch'],
  ['THIEU_ANH', 'Thiếu ảnh', 'Thiếu ảnh'], ['THIEU_BANGIAO', 'Thiếu bàn giao', 'Bàn giao'], ['BO_SUNG', 'Bổ sung ca', 'Bổ sung']];
const DIEM_XL = { NHAC_NHO: ['mo', 'Nhắc nhở'], NHAC_NHO_BB: ['cho', 'Biên bản'], KY_LUAT: ['loi', 'Kỷ luật'] };
let _diemHub = { list: [], tk: {}, khu: 'all', loai: null, tim: '', nhanh: 'all', sort: 'diem', chieu: 1, thang: null, hien: _DIEM_MOI_LAN, ks: null, ct: {} };
let _diemTimHen, _diemLuot = 0;

function _diemThangHT() {
  const d = new Date();
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
}
function _diemThangShift(thang, delta) {
  let y = parseInt(thang.substring(0, 4), 10), m = parseInt(thang.substring(5, 7), 10) + delta;
  while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; }
  return y + '-' + ('0' + m).slice(-2);
}
function _diemThangChu(thang) { return 'Tháng ' + thang.substring(5, 7) + '/' + thang.substring(0, 4); }
function _diemLoai(loai) { const l = DIEM_LOAI.find(x => x[0] === loai); return l ? l[1] : loai; }
function _diemNgay(s) {
  if (!s) return '';
  const p = String(s).substring(0, 10).split('-');
  return p.length === 3 ? (p[2] + '/' + p[1]) : s;
}
const _diemKv = r => String(r.khu_vuc || '—').replace(/^Khu vực /, '');
// ai được xem trạng thái xử lý + giải trình (cùng luật với trang Kiểm soát bổ sung)
function _diemXemXuLy() {
  return typeof _bskCoQuyen === 'function' && _bskCoQuyen() && (typeof coQuyen !== 'function' || coQuyen('bosung.kiemsoat'));
}

function diemHubOpen() { pdMoTab('diem'); }   // mọi nơi gọi cũ: vào trang Theo dõi phong độ, chọn tab Toàn hệ thống

// Vào tab lần đầu mỗi lượt mở trang: bộ lọc về mặc định, tháng hiện tại
function diemHubKhoiTao() {
  Object.assign(_diemHub, { khu: 'all', loai: null, tim: '', nhanh: 'all', sort: 'diem', chieu: 1, thang: _diemThangHT(), ks: null, ct: {} });
  const c = document.getElementById('diem-hub-controls'); if (c) c.innerHTML = '';
  diemHubLoad();
}

// Hàng công cụ: dựng một lần, sau đó chỉ cập nhật ô chọn → đang gõ tìm không mất con trỏ
function _diemHubVeLoc() {
  const ctr = document.getElementById('diem-hub-controls'); if (!ctr) return;
  const H = _diemHub, opt = (v, t, on) => `<option value="${escHtml(v)}"${on ? ' selected' : ''}>${escHtml(t)}</option>`;
  if (!document.getElementById('diem-tim')) {
    // Nút chỉ chủ hệ thống NS00490 thấy — ràng thêm bằng dãy số bí mật ở máy chủ
    const laChuHT = !!(SESSION && SESSION.ma === 'NS00490');
    ctr.innerHTML = `<div class="nsq-cu pd-cu">
      <div id="diem-thang"></div>
      <input type="search" id="diem-tim" class="nsh-o tim" value="${escHtml(H.tim)}" oninput="diemHubTim(this.value)" placeholder="Tìm tên, mã, cửa hàng" aria-label="Tìm tên, mã nhân viên, cửa hàng" autocomplete="off">
      <select id="diem-kv" class="nsh-o" aria-label="Khu vực" onchange="diemPickKhu(this.value)"></select>
      <select id="diem-loai" class="nsh-o" aria-label="Loại lỗi" onchange="diemHubSetLoai(this.value)"></select>
      <select id="diem-sap" class="nsh-o pd-dt" aria-label="Sắp xếp" onchange="diemHubSort(this.value)">${[['diem:1', 'Điểm tăng dần'], ['diem:-1', 'Điểm giảm dần'], ['so_loi:-1', 'Nhiều lỗi trước'], ['ten:1', 'Tên A → Z'], ['ch:1', 'Cửa hàng A → Z']].map(o => opt(o[0], o[1])).join('')}</select>
      <span class="nsq-dem" id="diem-dem"></span>
      ${laChuHT ? `<button type="button" class="nsq-nut do day" onclick="diemBulkOpen()" title="Xóa điểm trừ hàng loạt (cần dãy số bí mật)" aria-label="Xóa điểm trừ hàng loạt">${PD_IC.thung}<span>Xóa hàng loạt</span></button>` : ''}
    </div>`;
  }
  const kvs = [...new Set(H.list.map(r => r.khu_vuc || '—'))].sort((a, b) => a.localeCompare(b, 'vi'));
  const kv = document.getElementById('diem-kv');
  document.getElementById('diem-thang').innerHTML = pdThangHtml(_diemThangChu(H.thang), 'diemHubThang', true, H.thang < _diemThangHT());
  kv.innerHTML = opt('all', 'Mọi khu vực', H.khu === 'all') + kvs.map(k => opt(k, k.replace(/^Khu vực /, ''), H.khu === k)).join('');
  kv.hidden = kvs.length < 2;
  document.getElementById('diem-loai').innerHTML = opt('', 'Mọi loại lỗi', !H.loai) + DIEM_LOAI.map(l => opt(l[0], l[1] + ' (' + (H.tk[l[0]] || 0) + ')', H.loai === l[0])).join('');
  document.getElementById('diem-sap').value = H.sort + ':' + H.chieu;
}

async function diemHubLoad() {
  const body = document.getElementById('diem-hub-body');
  if (!body) return;
  const luot = ++_diemLuot;
  _diemHubVeLoc();
  pdDangTai(body);
  try {
    const { data, error } = await supa.rpc('fn_diem_tat_ca', { p_thang: _diemHub.thang, p_ma_ch: (typeof _laCuaHang==='function'&&_laCuaHang())?(SESSION.cuaHangMa||null):null });  // [v18.29] CH lọc theo cửa hàng mình
    if (luot !== _diemLuot) return;   // đã bấm sang tháng khác
    if (error || !data || !data.success) {
      pdXongTai(body, nsLoiHtml('Lỗi tải điểm: ' + ((data && data.error) || (error && error.message) || ''), 'diemHubLoad()'));
      return;
    }
    let ds = data.danh_sach || [];
    // [v18.140] Ẩn NV có phân quyền khỏi tài khoản cửa hàng (chỉ khi _laCuaHang; admin giữ nguyên)
    if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function') {
      try { if (typeof _loadMaPhanQuyenSet === 'function') await _loadMaPhanQuyenSet(); } catch(e){}
      if (luot !== _diemLuot) return;
      ds = _locPhanQuyenCH(ds, x => x.ma_nv || x.maNV || x.ma);
    }
    Object.assign(_diemHub, { list: ds, tk: data.thong_ke_loai || {}, ct: {}, ks: null, hien: _DIEM_MOI_LAN });
    if (!ds.some(r => (r.khu_vuc || '—') === _diemHub.khu)) _diemHub.khu = 'all';
    pdXongTai(body);
    _diemHubPaint();
    if (_diemXemXuLy()) _diemHubTaiKs();
  } catch (e) {
    if (luot === _diemLuot) pdXongTai(body, nsLoiHtml('Lỗi kết nối', 'diemHubLoad()'));
  }
}
// Trạng thái xử lý (Chờ xử lý / Nhắc nhở / Biên bản / Kỷ luật): lấy sau khi bảng đã hiện, lỗi thì bỏ qua
async function _diemHubTaiKs() {
  const luot = _diemLuot;
  try {
    const { data } = await supa.rpc('fn_bs_ks_list', { p_ma_admin: SESSION.ma, p_thang: _diemHub.thang, p_trang_thai: null });
    if (luot !== _diemLuot || !data || data.ok === false || !Array.isArray(data.ds)) return;
    _diemHub.ks = new Map(data.ds.map(x => [x.ma_nv, x]));
    _diemHubVeSo(); _diemHubRender();
  } catch (e) {}
}

function diemHubThang(delta) {   // giữ nguyên bộ lọc đang chọn khi đổi tháng
  const moi = _diemThangShift(_diemHub.thang, delta);
  if (moi > _diemThangHT()) return;
  _diemHub.thang = moi;
  if (_diemHub.nhanh === 'cho') _diemHub.nhanh = 'all';
  diemHubLoad();
}

function _diemHubPaint() {
  _diemHubVeLoc();
  const body = document.getElementById('diem-hub-body');
  if (!body) return;
  if (!document.getElementById('diem-hub-list')) body.innerHTML = '<div id="diem-hub-so" class="nsq-so-dai"></div><div id="diem-hub-list"></div>';
  _diemHubVeSo();
  _diemHubRender();
}
function _diemLocLai() { _diemHub.hien = _DIEM_MOI_LAN; _diemHubVeSo(); _diemHubRender(); }

function diemHubSort(v) {   // ô chọn trên điện thoại "cot:chieu"
  const p = String(v || 'diem:1').split(':');
  _diemHub.sort = p[0]; _diemHub.chieu = Number(p[1]) || 1; _diemHub.hien = _DIEM_MOI_LAN; _diemHubRender();
}
function diemHubSapCot(cot) {   // bấm đầu cột; bấm lại thì đảo chiều
  const H = _diemHub;
  if (H.sort === cot) H.chieu = -H.chieu; else { H.sort = cot; H.chieu = /^(diem|ten|ch|kv)$/.test(cot) ? 1 : -1; }
  const o = document.getElementById('diem-sap'); if (o) o.value = H.sort + ':' + H.chieu;
  H.hien = _DIEM_MOI_LAN; _diemHubRender();
}
function diemHubSetLoai(v) { _diemHub.loai = v || null; _diemLocLai(); }
function diemPickKhu(k) { _diemHub.khu = k || 'all'; _diemLocLai(); }
function diemHubNhanh(k) { _diemHub.nhanh = (_diemHub.nhanh === k) ? 'all' : k; _diemLocLai(); }
function diemHubTim(v) { clearTimeout(_diemTimHen); _diemTimHen = setTimeout(() => { _diemHub.tim = String(v || '').trim(); _diemLocLai(); }, 130); }
function diemHubThem(het) { _diemHub.hien = het ? Infinity : _diemHub.hien + _DIEM_MOI_LAN; _diemHubRender(); }

const _DIEM_NHANH = {
  all: () => true, tru: r => (r.so_loi || 0) > 0, sau: r => r.diem != null && r.diem <= 6,
  cho: r => { const k = _diemHub.ks && _diemHub.ks.get(r.ma_nv); return !!k && !k.hinh_thuc; }
};
function _diemHubPhamVi() {   // theo ô tìm / khu vực / loại lỗi (chưa tính ô số đang chọn)
  const H = _diemHub, q = H.tim;
  return H.list.filter(r => (H.khu === 'all' || (r.khu_vuc || '—') === H.khu)
    && (!H.loai || (_diemDem(r)[H.loai] || 0) > 0)
    && (!q || (r.ho_ten || '').nsCo(q) || String(r.ma_nv).nsCo(q) || (r.ten_ch || '').nsCo(q) || String(r.ma_ch || '').nsCo(q) || (r.khu_vuc || '').nsCo(q)));
}
function _diemHubVeSo() {
  const el = document.getElementById('diem-hub-so'); if (!el) return;
  const rows = _diemHubPhamVi(), n = rows.length, H = _diemHub;
  const tong = rows.reduce((t, r) => t + (r.so_loi || 0), 0), ngay = nsSoNgayThang(H.thang);
  const dem = k => rows.filter(_DIEM_NHANH[k]).length, pt = v => n ? Math.round(v * 100 / n) + '%' : '';
  const nut = (k, t, v, lop, phu) => `<button type="button" class="${H.nhanh === k ? 'on' : ''}" aria-pressed="${H.nhanh === k}" onclick="diemHubNhanh('${k}')"><span>${t}</span><b class="${v ? lop : ''}">${v}</b><small>${phu}</small></button>`;
  const o = (t, v, phu) => `<div><span>${t}</span><b>${v}</b><small>${phu}</small></div>`;
  const tru = dem('tru'), sau = dem('sau'), cho = H.ks ? dem('cho') : 0;
  el.innerHTML = nut('all', 'Nhân viên', n, '', 'đang xem')
    + o('Điểm <i class="pd-pc">trung bình</i><i class="pd-dt">TB</i>', n ? nsGio(rows.reduce((t, r) => t + (r.diem || 0), 0) / n) : '–', 'thang 10')
    + o('Tổng lỗi', tong, ngay ? nsGio(tong / ngay) + ' / ngày' : '')
    + nut('tru', 'Bị trừ điểm', tru, '', pt(tru))
    + nut('sau', 'Dưới 7 điểm', sau, 'pd-loi', 'mức biên bản')
    + (H.ks ? nut('cho', 'Chờ xử lý', cho, 'pd-cho-so', 'chưa chốt') : '');
}

// Số lỗi từng loại của một người → { LOAI: số } ; h[LOAI] = true khi mới biết "ít nhất 1" (máy chủ chỉ trả tên loại, mở chi tiết là có số đúng)
function _diemDem(r) {
  const ct = _diemHub.ct[r.ma_nv], o = {};
  if (ct) { ct.forEach(e => { if (!e.da_mien) o[e.loai] = (o[e.loai] || 0) + 1; }); return o; }
  if (r.dem_loai && typeof r.dem_loai === 'object') return r.dem_loai;
  const ds = Array.isArray(r.cac_loai) ? r.cac_loai : [], n = r.so_loi || 0;
  ds.forEach(l => { o[l] = ds.length === 1 ? Math.max(1, n) : 1; });
  if (ds.length > 1 && n > ds.length) o._it = true;
  return o;
}

function _diemHubFiltered() {
  const H = _diemHub, s = H.sort, c = H.chieu, rows = _diemHubPhamVi().filter(_DIEM_NHANH[H.nhanh] || _DIEM_NHANH.all);
  const chu = (a, b) => String(a || '').localeCompare(String(b || ''), 'vi', { numeric: true });
  const xl = r => { const k = H.ks && H.ks.get(r.ma_nv); return !k ? 0 : ({ KY_LUAT: 2, NHAC_NHO_BB: 3, NHAC_NHO: 4 })[k.hinh_thuc] || 1; };   // Chờ xử lý đứng trước, không có thì xuống cuối
  const so = { diem: r => r.diem == null ? 99 : r.diem, so_loi: r => r.so_loi || 0, xl: r => xl(r) ? 9 - xl(r) : 0 };
  const lay = so[s] || (r => _diemDem(r)[s] || 0);
  return rows.sort((a, b) => {
    const kq = s === 'ten' ? 0 : s === 'ch' ? chu(a.ten_ch, b.ten_ch) : s === 'kv' ? chu(a.khu_vuc, b.khu_vuc) : lay(a) - lay(b);
    return (kq * c) || (chu(a.ho_ten, b.ho_ten) * (s === 'ten' ? c : 1));
  });
}

function _diemAnh(r) {   // ảnh đại diện; hỏng hoặc chưa có → chữ cái đầu của tên gọi
  const av = r.avatar || '', kt = escHtml(String(r.ho_ten || '?').trim().split(/\s+/).pop().charAt(0) || '?');
  if (!av || (window._avatarHong && window._avatarHong.has(av))) return `<span class="nsq-chu">${kt}</span>`;
  return `<img class="nsq-chu pd-anh-nv" src="${escHtml(av)}" alt="" loading="lazy" onmouseenter="diemAvatarZoom(this,'${escHtml(av).replace(/'/g, '')}')" onmouseleave="diemAvatarUnzoom()" onerror="this.hidden=true;this.nextElementSibling.hidden=false;_avHong(this)"><span class="nsq-chu" hidden>${kt}</span>`;
}
function _diemNhanXl(ma) {
  const k = _diemHub.ks && _diemHub.ks.get(ma); if (!k) return '';
  const x = DIEM_XL[k.hinh_thuc] || ['cho', 'Chờ xử lý'];
  return `<span class="nsh-nhan-tt ${k.hinh_thuc ? x[0] : 'cho'}">${x[1]}</span>`;
}
function _diemDauCot(cot, chu, lop) {
  const H = _diemHub, on = H.sort === cot;
  return `<button type="button" class="pd-sap ${lop || ''}${on ? ' on' : ''}" title="Bấm để sắp xếp" onclick="diemHubSapCot('${cot}')">${chu}${on ? nsIc(H.chieu > 0 ? 'len' : 'xuong') : ''}</button>`;
}
function _diemDongHtml(r) {
  const ma = escHtml(r.ma_nv), d = _diemDem(r), n = r.so_loi || 0;
  return `<div class="nsq-dong pd-nv" data-ma="${ma}" onclick="diemNvMo('${ma}')">
    <div class="nsq-nguoi">${_diemAnh(r)}<div class="nsq-ten"><b>${escHtml(r.ho_ten || r.ma_nv)}</b><span>${ma}<i class="pd-dt"> · ${escHtml(r.ten_ch || _diemKv(r))}</i></span></div></div>
    <div class="nsq-ten pd-o-ch"><b>${escHtml(r.ten_ch || '—')}</b><span>${escHtml(_diemKv(r))}</span></div>
    <span class="pd-o-kv">${escHtml(_diemKv(r))}</span>
    <span class="giua pd-o-diem">${pdVong(r.diem, pdMauDiem(r.diem))}</span>
    <div class="pd-loai">${DIEM_LOAI.map(l => { const v = d[l[0]] || 0; return v ? `<span class="co" title="${l[1]}${d._it ? ': ít nhất 1, mở để xem số đúng' : ': ' + v}"><em>${l[1]}</em><b>${v}${d._it ? '+' : ''}</b></span>` : '<span aria-hidden="true">·</span>'; }).join('')}</div>
    <span class="giua nsq-so pd-o-tong${n ? ' pd-loi' : ' pd-khong'}">${n}</span>
    ${_diemXemXuLy() ? `<span class="giua pd-o-xl">${_diemNhanXl(r.ma_nv)}</span>` : ''}
    <div class="nsq-viec"><button type="button" class="nsq-nut" onclick="event.stopPropagation();diemNvMo('${ma}')">Xem lỗi</button><button type="button" class="nsq-nut hinh pd-nut-ls" title="Lịch sử điểm trừ" aria-label="Lịch sử điểm trừ" onclick="event.stopPropagation();diemHistoryOpen('${ma}')">${PD_IC.lichSu}</button></div>
  </div>`;
}
function _diemVeDong(ma) {   // vẽ lại đúng một dòng
  const r = _diemHub.list.find(x => x.ma_nv === ma), cu = document.querySelector('.pd-bang-diem .pd-nv[data-ma="' + CSS.escape(ma) + '"]');
  if (!r || !cu) return;
  const on = cu.classList.contains('on'); cu.outerHTML = _diemDongHtml(r);
  if (on) document.querySelector('.pd-bang-diem .pd-nv[data-ma="' + CSS.escape(ma) + '"]').classList.add('on');
}
function _diemHubRender() {
  const list = document.getElementById('diem-hub-list'); if (!list) return;
  const H = _diemHub, rows = _diemHubFiltered(), coXl = _diemXemXuLy();
  const dem = document.getElementById('diem-dem'); if (dem) dem.innerHTML = '<b>' + rows.length + '</b>' + (rows.length === H.list.length ? '' : '/' + H.list.length) + ' nhân viên';
  if (!rows.length) {
    const loc = H.tim || H.loai || H.khu !== 'all' || H.nhanh !== 'all';
    list.innerHTML = '<div class="nsq-ds">' + pdTrong('<b>Không có nhân viên phù hợp</b>' + (loc ? 'Thử bỏ bớt điều kiện lọc.' : 'Tháng này chưa có dữ liệu điểm.')) + (loc ? '<div class="pd-giua"><button type="button" class="nsq-nut" onclick="diemHubBoLoc()">Bỏ lọc</button></div>' : '') + '</div>';
    return;
  }
  const hien = rows.slice(0, H.hien), con = rows.length - hien.length;
  list.innerHTML = `<div class="nsq-ds pd-bang-diem${coXl ? ' co-xl' : ''}">
    <div class="nsq-dau">${_diemDauCot('ten', 'Nhân viên')}${_diemDauCot('ch', 'Cửa hàng')}${_diemDauCot('kv', 'Khu vực', 'pd-o-kv')}${_diemDauCot('diem', 'Điểm', 'giua')}
      <div class="pd-loai">${DIEM_LOAI.map(l => _diemDauCot(l[0], l[2], 'giua')).join('')}</div>${_diemDauCot('so_loi', 'Tổng lỗi', 'giua')}${coXl ? _diemDauCot('xl', 'Xử lý', 'giua') : ''}<span></span></div>
    ${hien.map(_diemDongHtml).join('')}
    ${con > 0 ? `<div class="nsq-chan"><span>Đang hiện ${hien.length}/${rows.length}</span><button type="button" class="nsq-nut" onclick="diemHubThem()">Hiện thêm ${Math.min(con, _DIEM_MOI_LAN)}</button><button type="button" class="nsq-nut" onclick="diemHubThem(1)">Hiện tất cả</button></div>` : ''}
  </div>`;
  const mo = _diemNv.ma && list.querySelector('.pd-nv[data-ma="' + CSS.escape(_diemNv.ma) + '"]'); if (mo) mo.classList.add('on');
}
function diemHubBoLoc() {
  Object.assign(_diemHub, { tim: '', loai: null, khu: 'all', nhanh: 'all' });
  const o = document.getElementById('diem-tim'); if (o) o.value = '';
  _diemHubVeLoc(); _diemLocLai();
}

// ═══════════════════════════════════════════════════════════════════════════
//  NGĂN CHI TIẾT MỘT NGƯỜI: tab "Tháng đang xem" (từng lỗi, xóa / khôi phục điểm trừ, giải trình) · tab "Lịch sử 12 tháng"
// ═══════════════════════════════════════════════════════════════════════════
const _DIEM_HISTORY_SO_THANG = 12;
let _diemNv = { ma: null, ds: [], tab: 'thang', luot: 0, ct: null, hs: null, ls: null, loi: '' };

function _diemNvNguoi() { return _diemHub.list.find(x => x.ma_nv === _diemNv.ma) || { ma_nv: _diemNv.ma, ho_ten: _diemNv.ten || _diemNv.ma }; }
function diemNvMo(ma, tab) {
  Object.assign(_diemNv, { ma: ma, tab: tab || 'thang', luot: _diemNv.luot + 1, ct: null, hs: null, ls: null, loi: '' });
  let ov = document.getElementById('diem-nv-ov');
  if (!ov) {
    _diemNv.ds = _diemHubFiltered().map(x => x.ma_nv);   // giữ thứ tự lúc mở: xóa điểm trừ làm bảng xếp lại nhưng nút sau/trước không nhảy cóc
    ov = document.createElement('div'); ov.id = 'diem-nv-ov'; ov.className = 'nsh-nen'; ov.style.zIndex = 8900;   // dưới hộp Kiểm soát bổ sung (9000)
    ov.onclick = e => { if (e.target === ov) diemNvDong(); };
    ov.innerHTML = '<div class="nsh-hop ngan pd-ngan" role="dialog" aria-label="Chi tiết điểm phong độ"></div>';
    document.body.appendChild(ov);
  }
  document.querySelectorAll('.pd-bang-diem .pd-nv').forEach(d => d.classList.toggle('on', d.dataset.ma === ma));
  diemAvatarUnzoom(); _diemNvVe(); _diemNvTai();
}
function diemNvDong() {
  const o = document.getElementById('diem-nv-ov'); if (o) o.remove();
  _diemNv.ma = null; _diemNv.luot++;
  document.querySelectorAll('.pd-bang-diem .pd-nv.on').forEach(d => d.classList.remove('on'));
}
function diemNvKe(buoc) {   // sang người trước / sau theo đúng thứ tự bảng đang xem
  const ds = _diemNv.ds, i = ds.indexOf(_diemNv.ma), ma = ds[i + buoc];
  if (i < 0 || !ma) return;
  if (i + buoc >= _diemHub.hien) diemHubThem();
  diemNvMo(ma, _diemNv.tab);
  const d = document.querySelector('.pd-bang-diem .pd-nv.on'); if (d) d.scrollIntoView({ block: 'nearest' });
}
function diemNvTab(tab) { _diemNv.tab = tab; _diemNvVe(); _diemNvTai(); }

async function _diemNvTai() {
  const N = _diemNv, luot = N.luot, ma = N.ma, thang = _diemHub.thang, con = () => luot === N.luot && thang === _diemHub.thang;
  if (N.tab === 'ls') { if (!N.ls) _diemNvTaiLs(); return; }
  if (N.ct) return;
  N.loi = '';
  if (_diemXemXuLy()) supa.rpc('fn_bs_ks_detail', { p_ma_admin: SESSION.ma, p_ma_nv: ma, p_thang: thang })   // giải trình đã nộp / chưa nộp của từng lỗi
    .then(r => { if (con() && r.data && r.data.ok !== false && Array.isArray(r.data.su_kien)) { N.hs = r.data; _diemNvVe(); } }, () => {});
  try {
    const { data, error } = await supa.rpc('fn_diem_chi_tiet', { p_ma_nv: ma, p_thang: thang });
    if (!con()) return;
    if (error || !data || !data.success) N.loi = 'Lỗi tải chi tiết';
    else { N.ct = data; _diemHub.ct[ma] = data.su_kien || []; _diemVeDong(ma); }
  } catch (e) { if (!con()) return; N.loi = 'Lỗi kết nối'; }
  _diemNvVe();
}

function _diemNvVe() {
  const hop = document.querySelector('#diem-nv-ov .nsh-hop'); if (!hop) return;
  const N = _diemNv, r = _diemNvNguoi(), ds = N.ds, i = ds.indexOf(N.ma);
  const than = hop.querySelector('.nsh-hop-than'), cuon = than && than.dataset.k === N.ma + N.tab ? than.scrollTop : 0;
  const tab = (k, t) => `<button type="button" role="tab" aria-selected="${N.tab === k}" class="nsh-tab${N.tab === k ? ' on' : ''}" onclick="diemNvTab('${k}')">${t}</button>`;
  hop.innerHTML = `
    <div class="nsh-hop-dau"><div class="nsq-nguoi">${_diemAnh(r)}<div><h3>${escHtml(r.ho_ten || r.ma_nv)}${_diemNhanXl(r.ma_nv)}</h3><div class="nsh-muc-phu">${[r.ma_nv, r.ten_ch].filter(Boolean).map(escHtml).join(' · ')}${r.khu_vuc ? '<span class="pd-pc"> · ' + escHtml(_diemKv(r)) + '</span>' : ''}</div></div></div>
      <button type="button" class="nsh-icon" aria-label="Đóng" onclick="diemNvDong()">${PD_IC.x}</button></div>
    <div class="pd-ngan-tab"><div class="nsh-tabs" role="tablist">${tab('thang', _diemThangChu(_diemHub.thang || _diemThangHT()))}${tab('ls', 'Lịch sử 12 tháng')}</div></div>
    <div class="nsh-hop-than" data-k="${escHtml(N.ma + N.tab)}">${N.tab === 'ls' ? _diemNvLsHtml() : _diemNvThangHtml()}</div>
    <div class="nsh-hop-chan pd-ngan-chan">
      <div class="pd-ke"><button type="button" class="nsq-nut hinh" title="Người trước" aria-label="Người trước" onclick="diemNvKe(-1)"${i > 0 ? '' : ' disabled'}>${PD_IC.truoc}</button><button type="button" class="nsq-nut hinh" title="Người sau" aria-label="Người sau" onclick="diemNvKe(1)"${i >= 0 && i < ds.length - 1 ? '' : ' disabled'}>${PD_IC.sau}</button>${i >= 0 ? `<span>${i + 1}/${ds.length}</span>` : ''}</div>
      ${_diemXemXuLy() ? `<button type="button" class="nsq-nut chinh" onclick="diemNvXuLy()"${r.so_loi ? '' : ' disabled'}>Xử lý lỗi</button>` : ''}
    </div>`;
  const moi = hop.querySelector('.nsh-hop-than'); if (cuon) moi.scrollTop = cuon;
}

function _diemNvThangHtml() {
  const N = _diemNv;
  if (N.loi) return nsLoiHtml(N.loi, 'diemNvThuLai()');
  if (!N.ct) return '<div class="pd-doi">Đang tải...</div>';
  const sk = N.ct.su_kien || [], con = sk.filter(e => !e.da_mien).length, duoc = _diemDuocMien();
  // ghép từng lỗi với hồ sơ Kiểm soát bổ sung (theo mã, không có thì theo loại + ngày)
  const hs = N.hs ? N.hs.su_kien.slice() : [];
  const ghep = sk.map(e => {
    let k = hs.findIndex(h => h && h.event_key && e.source_key && h.event_key === e.source_key);
    if (k < 0) k = hs.findIndex(h => h && h.loai === e.loai && String(h.ngay || '').slice(0, 5) === _diemNgay(e.ngay));
    const h = k < 0 ? null : hs[k]; if (k >= 0) hs[k] = null; return h;
  });
  const chua = ghep.filter((h, i) => h && !sk[i].da_mien && h.can_giai_trinh && !(h.giai_trinh || []).length).length;
  const o = (t, v, lop) => `<div><b class="${v ? lop || '' : ''}">${v}</b><span>${t}</span></div>`;
  return `<div class="pd-tom-nv">${pdVong(N.ct.diem, pdMauDiem(N.ct.diem))}<div class="pd-tom-so">${o('Lỗi bị trừ', con, 'pd-loi')}${o('Đã xóa', sk.length - con)}${N.hs ? o('Chưa giải trình', chua, 'pd-loi') : ''}</div></div>` +
    (!sk.length ? pdTrong('Không có lỗi nào trong tháng') : '<div class="pd-ds-loi">' + sk.map((e, i) => {
      const h = ghep[i], gt = (h && h.giai_trinh) || [], off = e.da_mien;
      const tt = off ? '<span class="nsh-nhan-tt mo">Đã xóa</span>' : gt.length ? '<span class="nsh-nhan-tt dat">Đã giải trình</span>' : h && h.can_giai_trinh ? '<span class="nsh-nhan-tt loi">Chưa giải trình</span>' : '';
      return `<div class="pd-sk${off ? ' bo' : ''}"><time>${escHtml(_diemNgay(e.ngay))}</time>
        <div class="pd-sk-chu"><b>${escHtml(_diemLoai(e.loai))}</b>${tt}<p>${escHtml(e.mo_ta || '')}</p></div>
        ${duoc ? `<button type="button" class="nsq-nut${off ? '' : ' do'}" onclick="diemHubMien('${escHtml(N.ma)}','${escHtml(e.loai)}','${escHtml((e.source_key || '').replace(/'/g, ''))}','${escHtml(e.ngay || '')}',this)">${off ? 'Khôi phục' : 'Xóa điểm trừ'}</button>` : off ? '<span></span>' : '<b class="pd-tru">−1</b>'}${gt.map(pdGiaiTrinhHtml).join('')}</div>`;
    }).join('') + '</div>');
}
function diemNvThuLai() { _diemNv.loi = ''; _diemNvVe(); _diemNvTai(); }

// Mở hộp xử lý của Kiểm soát bổ sung ngay trên ngăn; đóng lại thì cập nhật cột Xử lý
function diemNvXuLy() {
  if (typeof bskOpenNV !== 'function') return;
  _bskThang = _diemHub.thang; bskOpenNV(_diemNv.ma);
  const goc = document.getElementById('bsk-modal-root'); if (!goc) return;
  const mo = new MutationObserver(() => { if (goc.childElementCount) return; mo.disconnect(); _diemHubTaiKs().then(_diemNvVe); });
  mo.observe(goc, { childList: true });
}

// ── Lịch sử 12 tháng: gọi song song fn_diem_chi_tiet từng tháng ──
async function _diemNvTaiLs() {
  const N = _diemNv, luot = N.luot, ma = N.ma, months = [];
  let t = _diemThangHT();
  for (let i = 0; i < _DIEM_HISTORY_SO_THANG; i++) { months.push(t); t = _diemThangShift(t, -1); }
  const kq = await Promise.all(months.map(m => supa.rpc('fn_diem_chi_tiet', { p_ma_nv: ma, p_thang: m }).then(r => ({ m, d: r && r.data }), () => ({ m, d: null }))));
  if (luot !== N.luot) return;
  N.ls = kq; if (N.tab === 'ls') _diemNvVe();
}
function _diemNvLsHtml() {
  const ls = _diemNv.ls;
  if (!ls) return '<div class="pd-doi">Đang tải lịch sử...</div>';
  const hong = ls.filter(x => !x.d || !x.d.success).length;
  if (hong === ls.length) return nsLoiHtml('Lỗi tải lịch sử', 'diemNvLsLai()');
  let html = '', tong = 0, xoa = 0, thang = 0;
  ls.forEach(({ m, d }) => {
    const sk = (d && d.success && d.su_kien) || []; if (!sk.length) return;
    const con = sk.filter(e => !e.da_mien).length; tong += con; xoa += sk.length - con; thang++;
    html += `<section class="pd-ls"><div class="nsq-nhom">${_diemThangChu(m)}<span>${con} lỗi${sk.length > con ? ' · ' + (sk.length - con) + ' đã xóa' : ''}</span><b class="pd-diem-chu ${pdMauDiem(d.diem)}">${d.diem}<small>/10</small></b></div>` +
      sk.map(e => `<div class="pd-sk${e.da_mien ? ' bo' : ''}"><time>${escHtml(_diemNgay(e.ngay))}</time><div class="pd-sk-chu"><b>${escHtml(_diemLoai(e.loai))}</b><p>${escHtml(e.mo_ta || '')}</p></div>${e.da_mien ? '<span class="nsh-nhan-tt mo">Đã xóa</span>' : '<b class="pd-tru">−1</b>'}</div>`).join('') + '</section>';
  });
  if (!html) return pdTrong('Không có điểm trừ nào trong ' + _DIEM_HISTORY_SO_THANG + ' tháng qua');
  return `<div class="pd-tom-so pd-ls-tom"><div><b>${tong}</b><span>Lỗi bị trừ</span></div><div><b>${xoa}</b><span>Đã xóa</span></div><div><b>${thang}</b><span>Tháng có lỗi</span></div></div>` +
    (hong ? '<div class="nsh-bao cho"><div>Có ' + hong + ' tháng chưa tải được.</div></div>' : '') + html;
}
function diemNvLsLai() { _diemNv.ls = null; _diemNvVe(); _diemNvTaiLs(); }
function diemHistoryOpen(maNv, hoTen) { _diemNv.ten = hoTen || ''; if (!_diemHub.thang) _diemHub.thang = _diemThangHT(); diemNvMo(maNv, 'ls'); }

document.addEventListener('keydown', function (e) {
  if (!document.getElementById('diem-nv-ov') && !document.getElementById('diem-bulk-ov')) return;
  const xn = document.getElementById('app-confirm'), bsk = document.getElementById('bsk-modal-root');
  if (document.querySelector('.ns-sel-nen') || (xn && xn.classList.contains('show')) || (bsk && bsk.childElementCount)) return;
  if (e.key === 'Escape') { if (document.getElementById('diem-bulk-ov')) diemBulkClose(); else diemNvDong(); }
  else if (document.getElementById('diem-nv-ov') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) diemNvKe(e.key === 'ArrowLeft' ? -1 : 1);
}, true);

// ── Rê chuột phóng to ảnh NV ──
window.diemAvatarZoom = function (el, url) {
  if (!url || !matchMedia('(hover:hover)').matches) return;
  let p = document.getElementById('diem-av-zoom');
  if (!p) { p = document.createElement('div'); p.id = 'diem-av-zoom'; document.body.appendChild(p); }
  const r = el.getBoundingClientRect();
  let left = r.right + 10; if (left + 180 > window.innerWidth) left = r.left - 190;
  if (left < 8) left = 8;
  let top = r.top - 60; if (top < 8) top = 8; if (top + 180 > window.innerHeight) top = window.innerHeight - 188;
  p.style.left = left + 'px'; p.style.top = top + 'px';
  p.innerHTML = `<img src="${url}" alt="">`;
  p.style.display = 'block';
};
function diemAvatarUnzoom() { const p = document.getElementById('diem-av-zoom'); if (p) p.style.display = 'none'; }
window.diemAvatarUnzoom = diemAvatarUnzoom;

// [v19] Xóa / khôi phục điểm trừ: cần quyền diem.quanly (ADMIN luôn có; QLNS có mặc định). Cửa hàng chỉ xem.
function _diemDuocMien() {
  if (typeof _laCuaHang === 'function' && _laCuaHang()) return false;
  return typeof coQuyen !== 'function' || coQuyen('diem.quanly');
}
async function diemHubMien(maNv, loai, sourceKey, ngay, nut) {
  if (!_diemDuocMien()) { showToast('Bạn chỉ được xem điểm, không được xóa điểm trừ', 'warn'); return; }
  if (nut) nut.disabled = true;
  try {
    const { data, error } = await supa.rpc('fn_toggle_mien_diem', {
      p_ma_ql: SESSION.ma, p_ma_nv: maNv, p_loai: loai,
      p_source_key: sourceKey, p_ngay: ngay || null, p_ly_do: null
    });
    if (error || !data || !data.success) { showToast((data && data.error) || 'Không có quyền', 'err'); if (nut) nut.disabled = false; return; }
    // sửa ngay trên màn: lỗi vừa bấm, điểm + số lỗi + loại lỗi của dòng đó, số đếm theo loại
    const ct = _diemHub.ct[maNv] || [], e = ct.find(x => x.loai === loai && (x.source_key || '').replace(/'/g, '') === sourceKey && (x.ngay || '') === (ngay || ''));
    if (e) e.da_mien = !!data.da_mien;
    const nv = _diemHub.list.find(r => r.ma_nv === maNv);
    if (nv) {
      nv.so_loi = e ? ct.filter(x => !x.da_mien).length : Math.max(0, (nv.so_loi || 0) + (data.da_mien ? -1 : 1));
      nv.diem = Math.max(0, 10 - nv.so_loi);
      if (e) nv.cac_loai = [...new Set(ct.filter(x => !x.da_mien).map(x => x.loai))];
      if (_diemNv.ma === maNv && _diemNv.ct) _diemNv.ct.diem = nv.diem;
    }
    _diemHub.tk[loai] = Math.max(0, (_diemHub.tk[loai] || 0) + (data.da_mien ? -1 : 1));
    _diemHubPaint(); _diemNvVe();
  } catch (e) { showToast('Lỗi kết nối', 'err'); if (nut) nut.disabled = false; }
}

// ═══════════════════════════════════════════════════════════════════════════
//  MIỄN ĐIỂM TRỪ HÀNG LOẠT — chỉ NS00490 · RPC fn_diem_mien_hang_loat
//  Filter: tháng + (cửa hàng / khu vực / loại lỗi / ngày cụ thể) — optional
//  Preview trước (dry-run) → hiện số điểm sẽ xóa → xác thực dãy số bí mật → chạy thật
// ═══════════════════════════════════════════════════════════════════════════
let _diemBulk = { loading: false, previewed: null };

function diemBulkOpen() {
  if (!SESSION || SESSION.ma !== 'NS00490') { showToast('Chỉ chủ hệ thống (NS00490) được thao tác này', 'err'); return; }
  _diemBulk = { loading: false, previewed: null };
  let ov = document.getElementById('diem-bulk-ov');
  if (!ov) { ov = document.createElement('div'); ov.id = 'diem-bulk-ov'; document.body.appendChild(ov); }
  ov.className = 'nsh-nen'; ov.style.zIndex = 9600;
  ov.onclick = function (e) { if (e.target === ov) diemBulkClose(); };

  // Danh sách cửa hàng / khu vực suy ra từ dữ liệu đang xem; khu vực + loại lỗi lấy sẵn theo bộ lọc ngoài bảng
  const kvSet = new Set(), chMap = new Map();
  (_diemHub.list || []).forEach(r => {
    if (r.khu_vuc) kvSet.add(r.khu_vuc);
    if (r.ma_ch && !chMap.has(r.ma_ch)) chMap.set(r.ma_ch, r.ten_ch || r.ma_ch);
  });
  const opt = (v, t, on) => `<option value="${escHtml(String(v))}"${on ? ' selected' : ''}>${escHtml(t)}</option>`;
  const kvOpts = opt('', 'Mọi khu vực') + [...kvSet].sort((a, b) => a.localeCompare(b, 'vi')).map(k => opt(k, k.replace(/^Khu vực /, ''), _diemHub.khu === k)).join('');
  const chOpts = opt('', 'Mọi cửa hàng') + [...chMap.entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'vi')).map(([m, t]) => opt(m, t)).join('');
  const loaiOpts = opt('', 'Mọi loại lỗi') + DIEM_LOAI.filter(l => _diemHub.tk[l[0]] > 0).map(l => opt(l[0], l[1] + ' (' + _diemHub.tk[l[0]] + ')', _diemHub.loai === l[0])).join('');
  const o = (nhan, trong, cls) => `<div class="nsh-truong ${cls || ''}"><label>${nhan}</label>${trong}</div>`;
  ov.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-label="Xóa điểm trừ hàng loạt">
      <div class="nsh-hop-dau"><h3>Xóa điểm trừ hàng loạt</h3><button type="button" class="nsh-icon" aria-label="Đóng" onclick="diemBulkClose()">${PD_IC.x}</button></div>
      <div id="diem-bulk-body" class="nsh-hop-than" onchange="diemBulkDoiLoc(event)">
        <div class="pd-luoi2">
          ${o('Tháng', `<input id="bulk-thang" class="nsh-o" type="month" value="${_diemHub.thang}">`)}
          ${o('Chỉ một ngày (nếu cần)', '<input id="bulk-ngay" class="nsh-o" type="date">')}
          ${o('Khu vực', `<select id="bulk-kv" class="nsh-o">${kvOpts}</select>`)}
          ${o('Cửa hàng', `<select id="bulk-ch" class="nsh-o">${chOpts}</select>`)}
          ${o('Loại lỗi', `<select id="bulk-loai" class="nsh-o">${loaiOpts}</select>`)}
          ${o('Dãy số bí mật', '<input id="bulk-pw" class="nsh-o" type="password" autocomplete="new-password" placeholder="Của NS00490" oninput="diemBulkCheck()">')}
          ${o('Lý do (được ghi lại)', '<input id="bulk-lydo" class="nsh-o" type="text" placeholder="Ví dụ: tháng lễ, đối chiếu công">', 'full')}
        </div>
        <div id="bulk-preview" class="nsh-bao"><div>${_DIEM_BULK_NHAC}</div></div>
        <div id="bulk-result"></div>
      </div>
      <div class="nsh-hop-chan">
        <button type="button" class="nsh-nut phu" onclick="diemBulkPreview()" id="bulk-btn-preview">Xem trước</button>
        <button type="button" class="nsh-nut nguy" id="bulk-btn-run" onclick="diemBulkExecute()" disabled>Xóa điểm trừ</button>
      </div>
    </div>`;
}
const _DIEM_BULK_NHAC = 'Chọn phạm vi, nhập dãy số bí mật rồi bấm "Xem trước" để đếm. Điểm đã xóa vẫn được lưu lại, khôi phục được từng lỗi.';
function _diemBulkBao(id, loai, html) { const b = document.getElementById(id); if (b) { b.className = 'nsh-bao ' + loai; b.innerHTML = '<div>' + html + '</div>'; } }
// [v19] Đổi phạm vi sau khi đã xem trước → phải xem trước lại (tránh xóa khác với số đã đếm)
function diemBulkDoiLoc(e) {
  if (!e || !e.target || e.target.id === 'bulk-pw' || e.target.id === 'bulk-lydo' || !_diemBulk.previewed) return;
  _diemBulk.previewed = null; _diemBulkBao('bulk-preview', '', _DIEM_BULK_NHAC); diemBulkCheck();
}
window.diemBulkDoiLoc = diemBulkDoiLoc;

function diemBulkClose() { const o = document.getElementById('diem-bulk-ov'); if (o) o.remove(); }

function _diemBulkArgs() {
  const val = id => (document.getElementById(id) || {}).value || '';
  return {
    p_ma_ql: SESSION.ma, p_password: val('bulk-pw'),
    p_thang: val('bulk-thang'),
    p_ma_ch: val('bulk-ch') || null, p_khu_vuc: val('bulk-kv') || null,
    p_loai: val('bulk-loai') || null, p_ngay: val('bulk-ngay') || null,
    p_ly_do: val('bulk-lydo') || null
  };
}

async function diemBulkPreview() {
  const btn = document.getElementById('bulk-btn-preview');
  const box = document.getElementById('bulk-preview');
  if (!btn || !box) return;
  btn.disabled = true; btn.textContent = 'Đang đếm...';
  try {
    const args = _diemBulkArgs();
    // Preview không cần mật khẩu → gửi chuỗi rỗng đủ để RPC báo "sai mật khẩu"?
    // Không: RPC yêu cầu password TRƯỚC khi làm gì. Nên preview cần password đúng.
    // → Cho preview bằng cách gọi cùng RPC nhưng p_preview=true; nếu chưa có password, báo NV nhập trước.
    if (!args.p_password) { _diemBulkBao('bulk-preview', 'cho', 'Nhập dãy số bí mật rồi bấm "Xem trước"'); return; }
    const { data, error } = await supa.rpc('fn_diem_mien_hang_loat', { ...args, p_preview: true });
    if (error || !data || !data.success) {
      _diemBulkBao('bulk-preview', 'loi', escHtml((data && data.error) || (error && error.message) || 'Lỗi kiểm tra'));
      _diemBulk.previewed = null; diemBulkCheck(); return;
    }
    const n = data.so_diem_tru || 0, nnv = data.so_nhan_vien || 0;
    if (n === 0) {
      _diemBulkBao('bulk-preview', 'dat', 'Không có điểm trừ nào khớp bộ lọc');
      _diemBulk.previewed = null;
    } else {
      _diemBulkBao('bulk-preview', 'loi', 'Sẽ xóa <b>' + n + '</b> điểm trừ của <b>' + nnv + '</b> nhân viên · ' + _diemThangChu(args.p_thang).toLowerCase());
      _diemBulk.previewed = { n, nnv, args };
    }
    diemBulkCheck();
  } catch (e) {
    _diemBulkBao('bulk-preview', 'loi', 'Lỗi kết nối');
  } finally {
    btn.disabled = false; btn.textContent = 'Xem trước';
  }
}

function diemBulkCheck() {
  const btn = document.getElementById('bulk-btn-run');
  const pw = ((document.getElementById('bulk-pw') || {}).value || '').trim();
  if (!btn) return;
  btn.disabled = !(_diemBulk.previewed && pw.length > 0 && !_diemBulk.loading);
  if (!_diemBulk.loading) btn.textContent = _diemBulk.previewed ? 'Xóa ' + _diemBulk.previewed.n + ' điểm trừ' : 'Xóa điểm trừ';
}

async function diemBulkExecute() {
  if (!_diemBulk.previewed) { showToast('Bấm "Xem trước" đã', 'warn'); return; }
  const p = _diemBulk.previewed;
  if (!(await appConfirm('Xóa ' + p.n + ' điểm trừ của ' + p.nnv + ' nhân viên?\n\nĐiểm bị xóa vẫn ghi audit + khôi phục cá nhân được.', { title: 'Xóa điểm trừ', okLabel: 'Xóa', danger: true }))) return;
  if (_diemBulk.loading || _diemBulk.previewed !== p) return;
  _diemBulk.loading = true; diemBulkCheck();
  const btn = document.getElementById('bulk-btn-run');
  if (btn) btn.textContent = 'Đang xóa...';
  try {
    const args = _diemBulkArgs();
    const { data, error } = await supa.rpc('fn_diem_mien_hang_loat', { ...args, p_preview: false });
    if (error || !data || !data.success) {
      _diemBulkBao('bulk-result', 'loi', 'Lỗi: ' + escHtml((data && data.error) || (error && error.message) || 'không rõ'));
      return;
    }
    _diemBulkBao('bulk-result', 'dat', 'Đã xóa ' + (data.so_diem_tru || 0) + ' điểm trừ (' + (data.so_nhan_vien || 0) + ' nhân viên)');
    showToast('✓ Đã xóa ' + (data.so_diem_tru || 0) + ' điểm trừ', 'ok');
    _diemBulk.previewed = null;
    // Reload hub để cập nhật số liệu
    setTimeout(() => { diemBulkClose(); diemHubLoad(); }, 1400);
  } catch (e) {
    _diemBulkBao('bulk-result', 'loi', 'Lỗi kết nối');
  } finally {
    _diemBulk.loading = false; diemBulkCheck();
  }
}

window.diemBulkOpen = diemBulkOpen;
window.diemBulkClose = diemBulkClose;
window.diemBulkPreview = diemBulkPreview;
window.diemBulkCheck = diemBulkCheck;
window.diemBulkExecute = diemBulkExecute;

Object.assign(window, { diemHubOpen, diemHubLoad, diemHubThang, diemHubSort, diemHubSapCot, diemHubSetLoai, diemHubNhanh, diemHubTim, diemHubThem, diemHubBoLoc, diemPickKhu, diemHubMien,
  diemNvMo, diemNvDong, diemNvKe, diemNvTab, diemNvThuLai, diemNvXuLy, diemNvLsLai, diemHistoryOpen });
