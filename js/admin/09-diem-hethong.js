// ═══════════════════════════════════════════════════════════════════════════
//  ĐIỂM HỆ THỐNG — [v19] là tab "Toàn hệ thống" trong trang Theo dõi phong độ (page-theodoi),
//  không còn lớp phủ. Khung trang + tab + nút lùi nằm ở js/pages/12-theodoi.js (pd*).
//  RPC: fn_diem_tat_ca (v3: +avatar) / fn_diem_chi_tiet / fn_toggle_mien_diem.
// ═══════════════════════════════════════════════════════════════════════════
let _diemHub = { list: [], tk: {}, khu: 'all', ch: null, nv: null, loai: null, sort: 'diem_asc', thang: null, open: new Set(), ct: {} };
let _diemSearchTimer, _diemLuot = 0;

function _diemThangHT() {
  const d = new Date();
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
}
function _diemThangShift(thang, delta) {
  let y = parseInt(thang.substring(0, 4), 10), m = parseInt(thang.substring(5, 7), 10) + delta;
  while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; }
  return y + '-' + ('0' + m).slice(-2);
}
function _diemMau(diem) {   // → lớp màu trạng thái
  if (diem == null) return '';
  return diem >= 10 ? 'dat' : diem >= 7 ? 'cho' : 'loi';
}
function _diemLoai(loai) {
  return ({ QUEN_RA: 'Quên ra ca', QUEN_VAO: 'Quên vào ca', THIEU_LICH: 'Thiếu lịch', THIEU_ANH: 'Thiếu ảnh',
    THIEU_BANGIAO: 'Thiếu bàn giao', BO_SUNG: 'Bổ sung ca' })[loai] || loai;
}
function _diemNgay(s) {
  if (!s) return '';
  const p = String(s).substring(0, 10).split('-');
  return p.length === 3 ? (p[2] + '/' + p[1]) : s;
}

function diemHubOpen() { pdMoTab('diem'); }   // mọi nơi gọi cũ: vào trang Theo dõi phong độ, chọn tab Toàn hệ thống

// Vào tab lần đầu mỗi lượt mở trang: bộ lọc về mặc định, tháng hiện tại
function diemHubKhoiTao() {
  Object.assign(_diemHub, { khu: 'all', ch: null, nv: null, loai: null, sort: 'diem_asc', thang: _diemThangHT(), open: new Set(), ct: {} });
  diemHubLoad();
}

function _diemHubControlsHtml() {
  const H = _diemHub;
  const hasSearch = H.ch || H.nv || (H.khu && H.khu !== 'all');
  const opt = (v, t, on) => `<option value="${escHtml(v)}"${on ? ' selected' : ''}>${escHtml(t)}</option>`;
  const tkKeys = Object.keys(H.tk || {}).filter(k => (H.tk[k] || 0) > 0 || H.loai === k).sort((a, b) => H.tk[b] - H.tk[a]);
  const kvs = [...new Set(H.list.map(r => r.khu_vuc || '—'))].sort((a, b) => a.localeCompare(b, 'vi'));
  const chip = (k, t, n) => `<button type="button" class="nsh-chip${(H.loai || '') === k ? ' on' : ''}" onclick="diemHubSetLoai('${k}')">${escHtml(t)}${n ? `<i>${n}</i>` : ''}</button>`;
  // [xoahangloat] Nút chỉ chủ hệ thống NS00490 thấy — thao tác risky, ràng bằng mật khẩu bí mật
  const laChuHT = (typeof SESSION !== 'undefined' && SESSION && SESSION.ma === 'NS00490');
  return `
    <div class="nsh-loc pd-loc">
      ${pdThangHtml('Tháng ' + H.thang.substring(5, 7) + '/' + H.thang.substring(0, 4), 'diemHubThang', true, true)}
      <div class="full pd-tim">
        <input type="text" class="nsh-o tim" value="${escHtml(diemSearchLabel())}" oninput="diemSearchInput(this.value)" onfocus="diemSearchInput(this.value)"
          placeholder="Tìm khu vực / cửa hàng / tên NV" aria-label="Tìm khu vực / cửa hàng / tên NV" autocomplete="off">
        ${hasSearch ? `<button type="button" class="pd-xoa" aria-label="Bỏ tìm" onclick="diemSearchClear()">${PD_IC.x}</button>` : ''}
        <div id="diem-search-dd" class="pd-goi-y" style="display:none"></div>
      </div>
      <select class="nsh-o" aria-label="Khu vực" onchange="diemPickKhu(this.value)">${opt('all', 'Mọi khu vực', H.khu === 'all')}${kvs.map(k => opt(k, k, H.khu === k)).join('')}</select>
      <select class="nsh-o" aria-label="Sắp xếp" onchange="diemHubSort(this.value)">${[['diem_asc', 'Điểm tăng dần'], ['diem_desc', 'Điểm giảm dần'], ['loi_desc', 'Lỗi nhiều→ít'], ['ten', 'Tên A→Z']].map(o => opt(o[0], o[1], H.sort === o[0])).join('')}</select>
    </div>
    <div class="pd-hang-chip">${tkKeys.length ? `<div class="nsh-chips" id="diem-hub-chips">${chip('', 'Mọi loại lỗi')}${tkKeys.map(k => chip(k, _diemLoai(k), hasSearch ? 0 : H.tk[k])).join('')}</div>` : ''}${laChuHT ? `<button type="button" class="nsh-nut nguy-phu pd-hang-loat" onclick="diemBulkOpen()" title="Xóa điểm trừ hàng loạt (cần dãy số bí mật)">${PD_IC.thung}Xóa hàng loạt</button>` : ''}</div>`;
}

function _diemHubVeLoc() {
  const ctr = document.getElementById('diem-hub-controls'); if (!ctr) return;
  const cu = document.getElementById('diem-hub-chips'), x = cu ? cu.scrollLeft : 0;
  ctr.innerHTML = _diemHubControlsHtml();
  const moi = document.getElementById('diem-hub-chips'); if (moi) moi.scrollLeft = x;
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
    _diemHub.list = ds;
    _diemHub.tk = data.thong_ke_loai || {};
    _diemHub.open = new Set(); _diemHub.ct = {};
    pdXongTai(body);
    _diemHubPaint();
  } catch (e) {
    if (luot === _diemLuot) pdXongTai(body, nsLoiHtml('Lỗi kết nối', 'diemHubLoad()'));
  }
}

function diemHubThang(delta) {
  _diemHub.thang = _diemThangShift(_diemHub.thang, delta);
  _diemHub.khu = 'all'; _diemHub.ch = null; _diemHub.nv = null; _diemHub.loai = null;
  diemHubLoad();
}

function _diemHubPaint() {
  _diemHubVeLoc();
  const body = document.getElementById('diem-hub-body');
  if (!body) return;
  if (!document.getElementById('diem-hub-list')) body.innerHTML = '<div id="diem-hub-so" class="nsh-so-luoi"></div><div id="diem-hub-list"></div>';
  _diemHubVeSo();
  _diemHubRender();
}

function diemHubSort(v) { _diemHub.sort = v || 'diem_asc'; _diemHubRender(); }
function diemHubSetLoai(v) { _diemHub.loai = v || null; _diemHubPaint(); }
function diemHubLoai(loai) { _diemHub.loai = (_diemHub.loai === loai) ? null : loai; _diemHubPaint(); }

function _diemHubVeSo() {
  const el = document.getElementById('diem-hub-so'); if (!el) return;
  const rows = _diemHubPhamVi(), n = rows.length;
  const o = (t, v, k) => `<div class="nsh-so ${k || ''}"><span>${t}</span><b>${v}</b></div>`;
  const biTru = rows.filter(r => (r.so_loi || 0) > 0).length, loi = rows.reduce((t, r) => t + (r.so_loi || 0), 0);
  el.innerHTML = o('Nhân viên', n) + o('Điểm TB', n ? (rows.reduce((t, r) => t + (r.diem || 0), 0) / n).toFixed(1).replace('.', ',') : '—')
    + o('NV bị trừ', biTru, biTru ? 'cho' : '') + o('Tổng lỗi', loi, loi ? 'loi' : '');
}

function _diemHubPhamVi() {   // theo ô tìm / khu vực (chưa lọc loại lỗi)
  return _diemHub.list.filter(r => (_diemHub.khu === 'all' || (r.khu_vuc || '—') === _diemHub.khu)
    && (!_diemHub.ch || r.ma_ch === _diemHub.ch) && (!_diemHub.nv || r.ma_nv === _diemHub.nv));
}

function _diemHubFiltered() {
  let rows = _diemHubPhamVi();
  if (_diemHub.loai) rows = rows.filter(r => Array.isArray(r.cac_loai) && r.cac_loai.indexOf(_diemHub.loai) >= 0);
  const s = _diemHub.sort;
  const byName = (a, b) => (a.ho_ten || '').localeCompare(b.ho_ten || '', 'vi');
  rows.sort((a, b) => {
    if (s === 'diem_asc') return ((a.diem || 0) - (b.diem || 0)) || byName(a, b);
    if (s === 'diem_desc') return ((b.diem || 0) - (a.diem || 0)) || byName(a, b);
    if (s === 'loi_desc') return ((b.so_loi || 0) - (a.so_loi || 0)) || byName(a, b);
    if (s === 'ten') return byName(a, b);
    return 0;
  });
  return rows;
}

function _diemHubRender() {
  const list = document.getElementById('diem-hub-list'); if (!list) return;
  const rows = _diemHubFiltered();
  if (!rows.length) { list.innerHTML = '<div class="nsh-ds">' + pdTrong('Không có nhân viên phù hợp') + '</div>'; return; }
  list.innerHTML = '<div class="nsh-ds">' + rows.map(r => {
    const ma = escHtml(r.ma_nv), isOpen = _diemHub.open.has(r.ma_nv), av = r.avatar || '';
    const ten = escHtml((r.ho_ten || r.ma_nv || '').replace(/['\\]/g, ''));
    const chu = `<div class="nsh-dong-ic pd-av"`, kt = escHtml((r.ho_ten || '?').trim().charAt(0) || '?');
    const avHtml = (av && !(window._avatarHong && window._avatarHong.has(av)))
      ? `<img class="pd-av" src="${escHtml(av)}" alt="" loading="lazy" onmouseenter="diemAvatarZoom(this,'${escHtml(av).replace(/'/g, '')}')" onmouseleave="diemAvatarUnzoom()" onerror="this.hidden=true;this.nextElementSibling.hidden=false;_avHong(this)">${chu} hidden>${kt}</div>`
      : `${chu}>${kt}</div>`;
    return `<div class="pd-nv${isOpen ? ' mo' : ''}" id="diem-nv-${ma}">
      <div class="nsh-dong bam" onclick="diemHubToggle('${ma}')">
        ${avHtml}
        <div class="nsh-dong-chu"><b>${escHtml(r.ho_ten || r.ma_nv)}</b><span>${escHtml(r.ten_ch || r.khu_vuc || '—')}</span>${r.so_loi ? `<span class="pd-dt pd-so-loi">${r.so_loi} lỗi</span>` : ''}</div>
        <span class="pd-pc pd-kv">${escHtml(r.khu_vuc || '—')}</span>
        <span class="pd-pc pd-cot-loi">${r.so_loi ? `<span class="nsh-nhan-tt loi">${r.so_loi} lỗi</span>` : (r.diem >= 10 ? '<span class="nsh-nhan-tt dat">Không lỗi</span>' : '—')}</span>
        ${pdVong(r.diem, _diemMau(r.diem))}
        <button type="button" class="nsh-icon pd-pc" title="Lịch sử điểm trừ" aria-label="Lịch sử điểm trừ" onclick="event.stopPropagation();diemHistoryOpen('${ma}','${ten}')">${PD_IC.lichSu}</button>
        ${PD_IC.mui}
      </div>
      <div class="pd-ct" id="diem-ct-${ma}"${isOpen ? '' : ' hidden'}>${_diemHub.ct[r.ma_nv] || _diemCtCho()}</div>
    </div>`;
  }).join('') + '</div>';
}
function _diemCtCho() { return '<p class="pd-ct-chu">Đang tải...</p>'; }

function diemHubToggle(maNv) {   // chỉ mở/đóng đúng dòng đó, không vẽ lại cả danh sách
  const mo = !_diemHub.open.has(maNv);
  if (mo) _diemHub.open.add(maNv); else _diemHub.open.delete(maNv);
  const dong = document.getElementById('diem-nv-' + maNv), box = document.getElementById('diem-ct-' + maNv);
  if (dong) dong.classList.toggle('mo', mo);
  if (box) box.hidden = !mo;
  if (mo) _diemHubLoadCt(maNv);
}

async function _diemHubLoadCt(maNv) {
  const thang = _diemHub.thang;
  const ve = h => {
    if (thang !== _diemHub.thang) return;
    _diemHub.ct[maNv] = h;
    const box = document.getElementById('diem-ct-' + maNv); if (box) box.innerHTML = h;
  };
  const r0 = _diemHub.list.find(x => x.ma_nv === maNv) || {};
  const ten = escHtml((r0.ho_ten || maNv).replace(/['\\]/g, ''));
  const nutLs = `<button type="button" class="nsh-nut phu nho" onclick="diemHistoryOpen('${escHtml(maNv)}','${ten}')">${PD_IC.lichSu}Lịch sử điểm trừ</button>`;
  const chan = t => `<div class="pd-ct-chan"><span>${t}</span>${nutLs}</div>`;
  const loi = t => `<p class="pd-ct-chu loi">${t}</p>`;
  try {
    const { data, error } = await supa.rpc('fn_diem_chi_tiet', { p_ma_nv: maNv, p_thang: thang });
    if (error || !data || !data.success) { ve(loi('Lỗi tải chi tiết')); _diemHub.ct[maNv] = ''; return; }
    const sk = data.su_kien || [];
    if (!sk.length) { ve(chan('Không có lỗi nào trong tháng')); return; }
    const chiXem = !_diemDuocMien();
    ve(sk.map(e => {
      const off = e.da_mien;
      return `<div class="pd-sk${off ? ' bo' : ''}">
        <div class="nsh-dong-chu"><b>${escHtml(_diemLoai(e.loai))}</b><span>${escHtml(_diemNgay(e.ngay))} · ${escHtml(e.mo_ta || '')}</span></div>
        ${chiXem ? '' : `<button type="button" class="nsh-nut nho ${off ? 'phu' : 'nguy-phu'}" onclick="diemHubMien('${escHtml(maNv)}','${escHtml(e.loai)}','${escHtml((e.source_key || '').replace(/'/g, ''))}','${escHtml(e.ngay || '')}')">${off ? 'Khôi phục' : 'Xóa điểm trừ'}</button>`}
      </div>`;
    }).join('') + chan(`Điểm: <b>${data.diem}/10</b> · ${data.so_su_kien} lỗi · ${data.so_mien} đã xóa`));
  } catch (e) { ve(loi('Lỗi kết nối')); _diemHub.ct[maNv] = ''; }
}

// ── Tìm kiếm gợi ý: khu vực / cửa hàng / nhân viên ──
function diemSearchLabel() {
  if (_diemHub.nv) { const r = _diemHub.list.find(x => x.ma_nv === _diemHub.nv); return r ? (r.ho_ten || r.ma_nv) : _diemHub.nv; }
  if (_diemHub.ch) { const r = _diemHub.list.find(x => x.ma_ch === _diemHub.ch); return r ? ('CH: ' + (r.ten_ch || r.ma_ch)) : _diemHub.ch; }
  if (_diemHub.khu !== 'all') return 'Khu vực: ' + _diemHub.khu;
  return '';
}
window.diemSearchInput = function (kw) {
  clearTimeout(_diemSearchTimer);
  const dd = document.getElementById('diem-search-dd'); if (!dd) return;
  if (!kw || kw.length < 1) { dd.style.display = 'none'; return; }
  _diemSearchTimer = setTimeout(() => {
    const low = kw.toLowerCase();
    const list = _diemHub.list;
    const kvs = [...new Set(list.map(r => r.khu_vuc).filter(k => k && k.nsCo(low)))].slice(0, 3);
    const chMap = new Map();
    list.forEach(r => { if (r.ma_ch && !chMap.has(r.ma_ch)) { const t = r.ten_ch || r.ma_ch; if (t.nsCo(low) || String(r.ma_ch).nsCo(low)) chMap.set(r.ma_ch, t); } });
    const chs = [...chMap.entries()].slice(0, 5);
    const nvs = list.filter(r => (r.ho_ten || '').nsCo(low) || String(r.ma_nv).nsCo(low)).slice(0, 6);
    const lbl = t => `<div class="pd-goi-muc">${t}</div>`;
    const it = (act, html) => `<button type="button" onclick="${act}">${html}</button>`;
    let html = '';
    if (kvs.length) html += lbl('Khu vực') + kvs.map(k => it(`diemPickKhu('${escHtml(k)}')`, escHtml(k))).join('');
    if (chs.length) html += lbl('Cửa hàng') + chs.map(([m, t]) => it(`diemPickCh('${escHtml(String(m))}')`, `<b>${escHtml(t)}</b> <small>${escHtml(String(m))}</small>`)).join('');
    if (nvs.length) html += lbl('Nhân viên') + nvs.map(r => it(`diemPickNv('${escHtml(String(r.ma_nv))}')`, `<b>${escHtml(r.ho_ten || r.ma_nv)}</b> <small>${escHtml(r.khu_vuc || '')}</small>`)).join('');
    if (!html) html = '<div class="pd-goi-muc">Không tìm thấy</div>';
    dd.innerHTML = html; dd.style.display = '';
  }, 160);
};
window.diemPickKhu = function (k) { _diemHub.khu = k; _diemHub.ch = null; _diemHub.nv = null; _diemHubPaint(); };
window.diemPickCh = function (m) { _diemHub.ch = m; _diemHub.nv = null; _diemHub.khu = 'all'; _diemHubPaint(); };
window.diemPickNv = function (m) { _diemHub.nv = m; _diemHub.ch = null; _diemHubPaint(); };
window.diemSearchClear = function () { _diemHub.ch = null; _diemHub.nv = null; _diemHub.khu = 'all'; _diemHubPaint(); };

// ── Rê chuột phóng to ảnh NV ──
window.diemAvatarZoom = function (el, url) {
  if (!url) return;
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
window.diemAvatarUnzoom = function () { const p = document.getElementById('diem-av-zoom'); if (p) p.style.display = 'none'; };

// [v19] Xóa / khôi phục điểm trừ: cần quyền diem.quanly (ADMIN luôn có; QLNS có mặc định). Cửa hàng chỉ xem.
function _diemDuocMien() {
  if (typeof _laCuaHang === 'function' && _laCuaHang()) return false;
  return typeof coQuyen !== 'function' || coQuyen('diem.quanly');
}
async function diemHubMien(maNv, loai, sourceKey, ngay) {
  if (!_diemDuocMien()) { showToast('Bạn chỉ được xem điểm, không được xóa điểm trừ', 'warn'); return; }
  try {
    const { data, error } = await supa.rpc('fn_toggle_mien_diem', {
      p_ma_ql: SESSION.ma, p_ma_nv: maNv, p_loai: loai,
      p_source_key: sourceKey, p_ngay: ngay || null, p_ly_do: null
    });
    if (error || !data || !data.success) { showToast((data && data.error) || 'Không có quyền', 'err'); return; }
    showToast(data.da_mien ? '✓ Đã xóa điểm trừ' : '✓ Đã khôi phục điểm trừ', 'ok');
    const nv = _diemHub.list.find(r => r.ma_nv === maNv);
    if (nv) { nv.so_loi = Math.max(0, (nv.so_loi || 0) + (data.da_mien ? -1 : 1)); nv.diem = Math.max(0, 10 - nv.so_loi); }
    if (loai && _diemHub.tk) _diemHub.tk[loai] = Math.max(0, (_diemHub.tk[loai] || 0) + (data.da_mien ? -1 : 1));
    _diemHubPaint();       // repaint thẻ (điểm + số lỗi) + đếm loại ở dropdown/filter
    _diemHubLoadCt(maNv);  // repaint hộp chi tiết (trạng thái đã xóa / khôi phục)
  } catch (e) { showToast('Lỗi kết nối', 'err'); }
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

  // Danh sách cửa hàng / khu vực suy ra từ dữ liệu đang xem (tháng hiện tại)
  const rows = _diemHub.list || [];
  const kvSet = new Set(), chMap = new Map();
  rows.forEach(r => {
    if (r.khu_vuc) kvSet.add(r.khu_vuc);
    if (r.ma_ch && !chMap.has(r.ma_ch)) chMap.set(r.ma_ch, r.ten_ch || r.ma_ch);
  });
  const kvOpts = '<option value="">Mọi khu vực</option>' + [...kvSet].sort().map(k => `<option value="${escHtml(k)}">${escHtml(k)}</option>`).join('');
  const chOpts = '<option value="">Mọi cửa hàng</option>' + [...chMap.entries()].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'vi')).map(([m,t]) => `<option value="${escHtml(String(m))}">${escHtml(t)}</option>`).join('');
  const tkKeys = Object.keys(_diemHub.tk || {}).filter(k => (_diemHub.tk[k] || 0) > 0).sort((a,b)=>_diemHub.tk[b]-_diemHub.tk[a]);
  const loaiOpts = '<option value="">Mọi loại lỗi</option>' + tkKeys.map(k => `<option value="${k}">${escHtml(_diemLoai(k))} (${_diemHub.tk[k]})</option>`).join('');
  const thang = _diemHub.thang;

  const o = (nhan, trong, cls) => `<div class="nsh-truong ${cls || ''}"><label>${nhan}</label>${trong}</div>`;
  ov.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-label="Xóa điểm trừ hàng loạt">
      <div class="nsh-hop-dau"><h3>Xóa điểm trừ hàng loạt</h3><button type="button" class="nsh-icon" aria-label="Đóng" onclick="diemBulkClose()">${PD_IC.x}</button></div>
      <div id="diem-bulk-body" class="nsh-hop-than" onchange="diemBulkDoiLoc(event)">
        <div class="nsh-bao">Chọn phạm vi bên dưới. Điểm bị xóa vẫn được ghi lại (audit + khôi phục cá nhân được).</div>
        <div class="pd-luoi2">
          ${o('Tháng', `<input id="bulk-thang" class="nsh-o" type="month" value="${thang}">`)}
          ${o('Ngày cụ thể (tuỳ chọn)', '<input id="bulk-ngay" class="nsh-o" type="date">')}
          ${o('Khu vực', `<select id="bulk-kv" class="nsh-o">${kvOpts}</select>`)}
          ${o('Loại lỗi', `<select id="bulk-loai" class="nsh-o">${loaiOpts}</select>`)}
          ${o('Cửa hàng (theo NV đang xem tháng này)', `<select id="bulk-ch" class="nsh-o">${chOpts}</select>`, 'full')}
          ${o('Lý do (tuỳ chọn — ghi vào audit)', '<input id="bulk-lydo" class="nsh-o" type="text" placeholder="VD: Tháng lễ, đối chiếu công theo yêu cầu BGĐ">', 'full')}
          ${o('Dãy số bí mật (mật khẩu NS00490)', '<input id="bulk-pw" class="nsh-o" type="password" autocomplete="new-password" placeholder="Nhập dãy số bí mật của anh" oninput="diemBulkCheck()">', 'full')}
        </div>
        <div id="bulk-preview" class="nsh-bao">${_DIEM_BULK_NHAC}</div>
        <div id="bulk-result"></div>
      </div>
      <div class="nsh-hop-chan">
        <button type="button" class="nsh-nut phu" onclick="diemBulkPreview()" id="bulk-btn-preview">Xem trước</button>
        <button type="button" class="nsh-nut nguy" id="bulk-btn-run" onclick="diemBulkExecute()" disabled>Miễn điểm hàng loạt</button>
      </div>
    </div>`;
}
const _DIEM_BULK_NHAC = 'Bấm "Xem trước" để đếm số điểm trừ sẽ bị xóa';
function _diemBulkBao(id, loai, html) { const b = document.getElementById(id); if (b) b.innerHTML = '', b.className = 'nsh-bao ' + loai, b.innerHTML = '<div>' + html + '</div>'; }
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
      _diemBulkBao('bulk-preview', 'loi', 'Sẽ xóa <b>' + n + '</b> điểm trừ của <b>' + nnv + '</b> nhân viên · tháng ' + escHtml(args.p_thang));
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
    if (btn) btn.textContent = 'Miễn điểm hàng loạt';
  }
}

window.diemBulkOpen = diemBulkOpen;
window.diemBulkClose = diemBulkClose;
window.diemBulkPreview = diemBulkPreview;
window.diemBulkCheck = diemBulkCheck;
window.diemBulkExecute = diemBulkExecute;

// ═══════════════════════════════════════════════════════════════════════════
//  LỊCH SỬ ĐIỂM TRỪ (mỗi NV) — gom nhiều tháng, tái dùng fn_diem_chi_tiet
//  Frontend-only: gọi song song 12 tháng gần nhất, gộp sự kiện theo tháng.
// ═══════════════════════════════════════════════════════════════════════════
const _DIEM_HISTORY_SO_THANG = 12;

async function diemHistoryOpen(maNv, hoTen) {
  let ov = document.getElementById('diem-history-ov');
  if (!ov) { ov = document.createElement('div'); ov.id = 'diem-history-ov'; document.body.appendChild(ov); }
  ov.className = 'nsh-nen'; ov.style.zIndex = 9500;
  ov.onclick = function (e) { if (e.target === ov) diemHistoryClose(); };
  ov.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-label="Lịch sử điểm trừ">
      <div class="nsh-hop-dau"><div><h3>Lịch sử điểm trừ</h3><div class="nsh-muc-phu">${escHtml(hoTen || maNv)} · ${_DIEM_HISTORY_SO_THANG} tháng gần nhất</div></div>
        <button type="button" class="nsh-icon" aria-label="Đóng" onclick="diemHistoryClose()">${PD_IC.x}</button></div>
      <div id="diem-history-body" class="nsh-hop-than"><div class="nsh-trong">Đang tải lịch sử...</div></div>
    </div>`;
  const luot = ov._luot = (ov._luot || 0) + 1;

  const months = [];
  let t = _diemThangHT();
  for (let i = 0; i < _DIEM_HISTORY_SO_THANG; i++) { months.push(t); t = _diemThangShift(t, -1); }
  try {
    const results = await Promise.all(months.map(m =>
      supa.rpc('fn_diem_chi_tiet', { p_ma_nv: maNv, p_thang: m })
        .then(r => ({ m, d: r && r.data })).catch(() => ({ m, d: null }))
    ));
    const body = document.getElementById('diem-history-body');
    if (!body || !ov.isConnected || ov._luot !== luot) return;
    let html = '', tongLoi = 0, tongMien = 0;
    results.forEach(({ m, d }) => {
      if (!d || !d.success) return;
      const sk = d.su_kien || [];
      if (!sk.length) return;
      const active = sk.filter(e => !e.da_mien).length;
      const mien = sk.filter(e => e.da_mien).length;
      tongLoi += active; tongMien += mien;
      html += `<section class="pd-ls"><div class="pd-ls-dau">${pdVong(d.diem, _diemMau(d.diem))}<div class="nsh-dong-chu"><b>Tháng ${m.substring(5, 7)}/${m.substring(0, 4)}</b><span>${active} lỗi${mien ? ' · ' + mien + ' đã xóa' : ''}</span></div></div>` +
        sk.map(e => `<div class="pd-sk${e.da_mien ? ' bo' : ''}"><div class="nsh-dong-chu"><b>${escHtml(_diemLoai(e.loai))}</b><span>${escHtml(_diemNgay(e.ngay))} · ${escHtml(e.mo_ta || '')}</span></div>${e.da_mien ? '<span class="nsh-nhan-tt mo">đã xóa</span>' : '<b class="pd-tru">−1</b>'}</div>`).join('') + '</section>';
    });
    if (!html) {
      body.innerHTML = pdTrong('Không có điểm trừ nào trong ' + _DIEM_HISTORY_SO_THANG + ' tháng qua');
      return;
    }
    body.innerHTML = `<p class="nsh-muc-phu">Tổng <b>${tongLoi}</b> lỗi còn tính${tongMien ? ' · <b>' + tongMien + '</b> đã xóa' : ''}</p>` + html;
  } catch (e) {
    const body = document.getElementById('diem-history-body');
    if (body) body.innerHTML = nsLoiHtml('Lỗi tải lịch sử');
  }
}
function diemHistoryClose() { const o = document.getElementById('diem-history-ov'); if (o) o.remove(); }
window.diemHistoryOpen = diemHistoryOpen;
window.diemHistoryClose = diemHistoryClose;

window.diemHubOpen = diemHubOpen;
window.diemHubLoad = diemHubLoad;
window.diemHubThang = diemHubThang;
window.diemHubSort = diemHubSort;
window.diemHubSetLoai = diemHubSetLoai;
window.diemHubLoai = diemHubLoai;
window.diemHubToggle = diemHubToggle;
window.diemHubMien = diemHubMien;
