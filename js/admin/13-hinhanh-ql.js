// ════════════════════════════════════════════════════════════════════════
//  [v18.232] HÌNH ẢNH CỬA HÀNG — màn QUẢN LÝ (page-hinhanh-ql) · quyền hinhanh.quanly
//  Lưới ảnh mới nhất mọi cửa hàng · lọc · chọn nhiều · IN 1 lần (CHA.inAnh, 2 ảnh/A4 dọc)
//  Chi tiết: ảnh lớn + lưu vết (thời điểm chụp, người gửi, vị trí, thiết bị) + lịch sử ảnh.
//  RPC: fn_cha_ds · fn_cha_lich_su · fn_cha_an. Phần dùng chung: CHA.* (js/pages/15-hinhanh.js)
// ════════════════════════════════════════════════════════════════════════
const CHQ_NGAY_CU = 30;   // ảnh quá số ngày này → nhóm "Quá 30 ngày"
const _chq = { ds: [], tai: false, loi: '', q: '', kv: '', loc: 'all', sx: 'kv', chon: new Set(), dungCu: null };

function chqInitPage(){
  const root = document.getElementById('chq-root'); if (!root) return;
  if (!coQuyen('hinhanh.quanly')) {
    root.innerHTML = '<div class="cc-hero-page"><div class="cc-hero-page-title">Hình ảnh cửa hàng</div><div class="cc-hero-page-sub">Xem · in ảnh toàn hệ thống</div></div><div class="cha-trong-tb nsh-ds nsh-trong">Bạn không có quyền xem mục này.</div>';
    return;
  }
  _chqKhung();
  chqTai();
}
window.chqInitPage = chqInitPage;

// Khu vực được phép xem (QLBH theo khu vực phụ trách); ADMIN → tất cả
function _chqKvChoPhep(){
  if (!SESSION || SESSION.vaiTro === 'ADMIN') return null;
  const kv = (Array.isArray(window.SESSION_KVPT) && window.SESSION_KVPT.length) ? window.SESSION_KVPT
           : (Array.isArray(SESSION.bhKVList) && SESSION.bhKVList.length ? SESSION.bhKVList : null);
  return kv;
}

async function chqTai(){
  _chq.tai = true; _chq.loi = ''; _chqVeLuoi();
  try {
    const r = await supa.rpc('fn_cha_ds', { p_ma: SESSION.ma, p_loai: CHA.LOAI });
    if (r.error) throw new Error(r.error.message || 'Lỗi máy chủ.');
    const d = r.data || {};
    if (!d.ok) throw new Error(d.loi || 'Không tải được dữ liệu.');
    let ds = Array.isArray(d.ds) ? d.ds : [];
    const kv = _chqKvChoPhep();
    if (kv) ds = ds.filter(x => kv.indexOf(x.khu_vuc) !== -1);
    _chq.ds = ds;
    const coAnh = new Set(ds.filter(x => x.anh).map(x => x.ma_ch));
    _chq.chon.forEach(m => { if (!coAnh.has(m)) _chq.chon.delete(m); });
  } catch(e){ _chq.loi = e.message || 'Lỗi.'; }
  _chq.tai = false;
  _chqVeKv(); _chqVeLuoi();
}
window.chqTai = chqTai;

// ─── Khung trang (vẽ 1 lần — ô tìm không mất con trỏ khi gõ) ───
function _chqKhung(){
  const root = document.getElementById('chq-root');
  root.innerHTML =
    '<div class="cc-hero-page"><div class="cc-hero-page-title">Hình ảnh cửa hàng</div><div class="cc-hero-page-sub">Xem · in ảnh toàn hệ thống</div></div>' +
    '<div class="chq-the-g nsh-so-luoi" id="chq-tiles"></div>' +
    '<div class="chq-bar">' +
      '<input type="search" class="nsh-o tim" id="chq-q" aria-label="Tìm cửa hàng" placeholder="Tìm cửa hàng" value="' + CHA.esc(_chq.q) + '" oninput="chqTim(this.value)">' +
      '<select class="nsh-o" id="chq-kv" aria-label="Khu vực" onchange="chqKv(this.value)"><option value="">Tất cả khu vực</option></select>' +
      '<select class="nsh-o" id="chq-sx" aria-label="Sắp xếp" onchange="chqSx(this.value)">' +
        '<option value="kv">Theo khu vực</option><option value="moi">Mới cập nhật</option><option value="cu">Lâu chưa cập nhật</option>' +
      '</select>' +
      '<label class="chq-chk" id="chq-tatca"><input type="checkbox" onchange="chqChonTatCa(this.checked)"><span class="chq-box">' + CHA.ic.ok + '</span><span class="chq-chk-t">Chọn tất cả</span></label>' +
      '<button type="button" class="nsh-nut chq-in" id="chq-in" onclick="chqIn()" disabled>' + CHA.ic.in + '<span>In ảnh</span></button>' +
    '</div>' +
    '<div id="chq-luoi"></div>';
  const sx = document.getElementById('chq-sx'); if (sx) sx.value = _chq.sx;
}
function _chqVeKv(){
  const sel = document.getElementById('chq-kv'); if (!sel) return;
  const kvs = Array.from(new Set(_chq.ds.map(x => x.khu_vuc).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'vi'));
  if (_chq.kv && kvs.indexOf(_chq.kv) === -1) _chq.kv = '';
  sel.innerHTML = '<option value="">Tất cả khu vực</option>' + kvs.map(k => '<option value="' + CHA.esc(k) + '">' + CHA.esc(k) + '</option>').join('');
  sel.value = _chq.kv;
}

window.chqTim = function(v){ _chq.q = v || ''; _chqVeLuoi(); };
window.chqKv = function(v){ _chq.kv = v || ''; _chqVeLuoi(); };
window.chqSx = function(v){ _chq.sx = v || 'kv'; _chqVeLuoi(); };
window.chqLoc = function(v){ _chq.loc = (_chq.loc === v ? 'all' : v); _chqVeLuoi(); };

function _chqCu(x){ const n = x.anh ? CHA.soNgay(x.anh.gui_luc) : null; return n != null && n > CHQ_NGAY_CU; }
function _chqBoLoc(){
  const q = _chq.q.trim().toLowerCase();
  let ds = _chq.ds.filter(x => {
    if (_chq.kv && x.khu_vuc !== _chq.kv) return false;
    if (q && !((x.ten_ch || '') + ' ' + (x.ma_ch || '')).nsCo(q)) return false;
    return true;
  });
  const dem = { all: ds.length, co: ds.filter(x => x.anh).length, chua: ds.filter(x => !x.anh).length, cu: ds.filter(_chqCu).length };
  if (_chq.loc === 'co') ds = ds.filter(x => x.anh);
  else if (_chq.loc === 'chua') ds = ds.filter(x => !x.anh);
  else if (_chq.loc === 'cu') ds = ds.filter(_chqCu);
  const t = x => x.anh ? new Date(x.anh.gui_luc).getTime() : 0;
  const ten = (a, b) => (a.ten_ch || '').localeCompare(b.ten_ch || '', 'vi');
  if (_chq.sx === 'moi') ds.sort((a, b) => t(b) - t(a) || ten(a, b));
  else if (_chq.sx === 'cu') ds.sort((a, b) => t(a) - t(b) || ten(a, b));
  else ds.sort((a, b) => (a.khu_vuc || 'zz').localeCompare(b.khu_vuc || 'zz', 'vi') || ten(a, b));
  return { ds, dem };
}

function _chqVeLuoi(){
  const luoi = document.getElementById('chq-luoi'); if (!luoi) return;
  const e = CHA.esc;
  if (_chq.tai && !_chq.ds.length) { luoi.innerHTML = '<div class="cha-trong-tb nsh-ds nsh-trong">Đang tải…</div>'; return; }
  if (_chq.loi) {
    luoi.innerHTML = '<div class="cha-trong-tb nsh-ds nsh-trong">' + CHA.ic.loi + e(_chq.loi) + '<button type="button" class="nsh-nut phu nho" onclick="chqTai()">Tải lại</button></div>';
    return;
  }
  const { ds, dem } = _chqBoLoc();
  _chq.dungCu = ds;
  const tiles = document.getElementById('chq-tiles');
  if (tiles) {
    const o = (k, n, t) => '<button type="button" class="nsh-so chq-so' + (_chq.loc === k ? ' on' : '') + '" aria-pressed="' + (_chq.loc === k) + '" onclick="chqLoc(\'' + k + '\')"><span>' + t + '</span><b>' + n + '</b></button>';
    tiles.innerHTML = o('all', dem.all, 'Cửa hàng') + o('co', dem.co, 'Đã có ảnh') + o('chua', dem.chua, 'Chưa có ảnh') + o('cu', dem.cu, 'Quá ' + CHQ_NGAY_CU + ' ngày');
  }
  if (!ds.length) { luoi.innerHTML = '<div class="cha-trong-tb nsh-ds nsh-trong">Không có cửa hàng phù hợp.</div>'; _chqVeChon(); return; }
  luoi.innerHTML = '<div class="chq-luoi">' + ds.map(x => {
    const a = x.anh, on = _chq.chon.has(x.ma_ch), m = e(x.ma_ch).replace(/'/g, '');
    if (!a) {
      return '<div class="chq-o trong"><div class="chq-anh"><span class="chq-trong-ic">' + CHA.ic.anh + '</span><span class="chq-trong-t">Chưa có ảnh</span></div>' +
             '<div class="chq-tt"><b>' + e(x.ten_ch) + '</b><small>' + e(x.khu_vuc || '') + '</small></div></div>';
    }
    const cu = _chqCu(x);
    return '<div class="chq-o' + (on ? ' on' : '') + '" data-ma="' + e(x.ma_ch) + '">' +
      '<div class="chq-anh" onclick="chqMo(\'' + m + '\')"><img loading="lazy" src="' + e(CHA.url(a.path_nho)) + '" alt="">' +
        '<button type="button" class="chq-tick" aria-label="Chọn" onclick="event.stopPropagation();chqChon(\'' + m + '\')">' + CHA.ic.ok + '</button>' +
        (cu ? '<span class="chq-cu">' + CHA.soNgay(a.gui_luc) + ' ngày</span>' : '') + '</div>' +
      '<div class="chq-tt"><b>' + e(x.ten_ch) + '</b><small>' + e(x.khu_vuc ? x.khu_vuc + ' · ' : '') + e(CHA.tuongDoi(a.gui_luc)) + '</small></div></div>';
  }).join('') + '</div>';
  _chqVeChon();
}

// ─── Chọn + in ───
window.chqChon = function(ma){
  if (_chq.chon.has(ma)) _chq.chon.delete(ma); else _chq.chon.add(ma);
  const o = document.querySelector('#chq-luoi .chq-o[data-ma="' + CSS.escape(ma) + '"]');
  if (o) o.classList.toggle('on', _chq.chon.has(ma));
  _chqVeChon();
};
window.chqChonTatCa = function(bat){
  const ds = (_chq.dungCu || []).filter(x => x.anh);
  ds.forEach(x => { if (bat) _chq.chon.add(x.ma_ch); else _chq.chon.delete(x.ma_ch); });
  _chqVeLuoi();
};
function _chqVeChon(){
  const ds = (_chq.dungCu || []).filter(x => x.anh);
  const daChonHet = ds.length > 0 && ds.every(x => _chq.chon.has(x.ma_ch));
  const cb = document.querySelector('#chq-tatca input'); if (cb) cb.checked = daChonHet;
  const n = _chq.chon.size;
  const t = document.querySelector('#chq-tatca .chq-chk-t'); if (t) t.textContent = n ? 'Đã chọn ' + n : 'Chọn tất cả';
  const b = document.getElementById('chq-in');
  if (b) { b.disabled = !n; b.querySelector('span').textContent = n ? 'In ' + n + ' ảnh · ' + Math.ceil(n / 2) + ' trang' : 'In ảnh'; }
}
window.chqIn = function(){
  // In theo ĐÚNG thứ tự đang hiển thị; cửa hàng đã chọn nhưng đang bị lọc ẩn vẫn in (xếp cuối)
  const thuTu = (_chq.dungCu || []).filter(x => x.anh && _chq.chon.has(x.ma_ch));
  const daCo = new Set(thuTu.map(x => x.ma_ch));
  _chq.ds.forEach(x => { if (x.anh && _chq.chon.has(x.ma_ch) && !daCo.has(x.ma_ch)) thuTu.push(x); });
  CHA.inAnh(thuTu.map(x => ({ ten: x.ten_ch, url: CHA.url(x.anh.path_in) })));
};

// ─── Chi tiết 1 cửa hàng (portal ra body, như bsk v18.73/74) ───
const _chqCt = { ch: null, ds: [], i: 0 };
function _chqModal(){
  let r = document.getElementById('chq-modal-root');
  if (!r) { r = document.createElement('div'); r.id = 'chq-modal-root'; r.className = 'ns18'; document.body.appendChild(r); }
  return r;
}
function _chqEsc(ev){ if (ev.key === 'Escape') chqDong(); }
window.chqMo = async function(ma){
  const ch = _chq.ds.find(x => x.ma_ch === ma); if (!ch || !ch.anh) return;
  _chqCt.ch = ch; _chqCt.ds = [ch.anh]; _chqCt.i = 0;
  document.addEventListener('keydown', _chqEsc);
  _chqVeCt();
  try {
    const r = await supa.rpc('fn_cha_lich_su', { p_ma: SESSION.ma, p_ma_ch: ma, p_loai: CHA.LOAI, p_gioi_han: 30 });
    if (_chqCt.ch !== ch) return;
    if (r.data && r.data.ok && Array.isArray(r.data.ds) && r.data.ds.length) { _chqCt.ds = r.data.ds; _chqCt.i = 0; _chqVeCt(); }
  } catch(e){}
};
window.chqDong = function(){
  const r = document.getElementById('chq-modal-root'); if (r) r.innerHTML = '';
  document.removeEventListener('keydown', _chqEsc);
  _chqCt.ch = null;
};
window.chqXemAnh = function(i){ _chqCt.i = i; _chqVeCt(); };
function _chqVeCt(){
  const ch = _chqCt.ch; if (!ch) return;
  const a = _chqCt.ds[_chqCt.i] || ch.anh, e = CHA.esc, ic = CHA.ic;
  const dong = (k, v) => v ? '<div class="chq-ct-d"><span>' + k + '</span><b>' + v + '</b></div>' : '';
  const guiTre = a.gui_luc && a.chup_luc && (new Date(a.gui_luc) - new Date(a.chup_luc)) > 120000;
  const vt = (a.khoang_cach_m != null) ? 'Cách cửa hàng ' + e(a.khoang_cach_m) + ' m' + (a.gps_acc != null ? ' · GPS ±' + e(Math.round(a.gps_acc)) + ' m' : '') +
             (a.mien_vi_tri ? ' <small>(gửi từ xa)</small>' : '') : '';
  const nguon = a.vua_chup === true ? 'Chụp trực tiếp' : a.vua_chup === false ? 'Ảnh có sẵn trong máy' : '';
  const goc = (a.rong && a.cao) ? e(a.rong) + ' × ' + e(a.cao) + (a.bytes_goc ? ' · ' + e(CHA.mb(a.bytes_goc)) : '') : '';
  _chqModal().innerHTML =
    '<div class="nsh-nen chq-ov" onclick="if(event.target===this)chqDong()"><div class="nsh-hop rong chq-modal" role="dialog" aria-modal="true">' +
      '<div class="nsh-hop-dau"><div><h3>' + e(ch.ten_ch) + '</h3><div class="nsh-muc-phu">' + e([ch.khu_vuc, ch.ma_ch].filter(Boolean).join(' · ')) + '</div></div>' +
        '<button type="button" class="nsh-icon" aria-label="Đóng" onclick="chqDong()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>' +
      '<div class="nsh-hop-than chq-ct">' +
        '<a class="chq-ct-anh" href="' + e(CHA.url(a.path_in)) + '" target="_blank" rel="noopener" onclick="if(window.nsXemAnh){event.preventDefault();nsXemAnh([{src:this.href,ten:' + e(JSON.stringify(ch.ten_ch || '')) + '}],0);}"><img src="' + e(CHA.url(a.path_in)) + '" alt=""></a>' +
        '<div class="chq-ct-tt">' +
          dong('Chụp lúc', e(CHA.ngayGio(a.chup_luc)) + (guiTre ? ' <small>(gửi ' + e(CHA.ngayGio(a.gui_luc)) + ')</small>' : '')) +
          dong('Nguồn ảnh', e(nguon)) +
          dong('Người gửi', e(a.nguoi_gui_ten || '') + ' <small>' + e(a.nguoi_gui_ma || '') + '</small>') +
          dong('Tài khoản', e(CHA.vaiTro(a.vai_tro_gui))) +
          dong('Vị trí', vt) +
          dong('Ảnh gốc', goc) +
          dong('Thiết bị', e(CHA.thietBi(a.thiet_bi))) +
        '</div>' +
        (_chqCt.ds.length > 1 ? '<div class="nsh-muc-ten chq-ct-lsh">Lịch sử · ' + _chqCt.ds.length + ' ảnh</div><div class="chq-ct-ls">' +
          _chqCt.ds.map((x, i) => '<button type="button" class="chq-ct-ls-o' + (i === _chqCt.i ? ' on' : '') + '" onclick="chqXemAnh(' + i + ')">' +
            '<img loading="lazy" src="' + e(CHA.url(x.path_nho)) + '" alt=""><span>' + e(CHA.ngayGio(x.gui_luc).slice(0, 10)) + '</span></button>').join('') + '</div>' : '') +
      '</div>' +
      '<div class="nsh-hop-chan chq-ct-nut">' +
        '<button type="button" class="nsh-nut nguy-phu" onclick="chqAn()">' + ic.an + 'Ẩn ảnh</button>' +
        '<a class="nsh-nut phu" href="' + e(CHA.url(a.path_goc, true)) + '">' + ic.tai + 'Tải ảnh gốc</a>' +
        '<button type="button" class="nsh-nut" onclick="chqInMot()">' + ic.in + 'In ảnh này</button>' +
      '</div>' +
    '</div></div>';
}
window.chqInMot = function(){
  const ch = _chqCt.ch, a = _chqCt.ds[_chqCt.i]; if (!ch || !a) return;
  CHA.inAnh([{ ten: ch.ten_ch, url: CHA.url(a.path_in) }]);
};
window.chqAn = async function(){
  const ch = _chqCt.ch, a = _chqCt.ds[_chqCt.i]; if (!ch || !a) return;
  const ok = await appConfirm('Ẩn ảnh này khỏi danh sách? Ảnh trước đó (nếu có) sẽ thành ảnh mới nhất.', { title: 'Ẩn ảnh', okLabel: 'Ẩn ảnh', danger: true });
  if (!ok) return;
  try {
    const r = await supa.rpc('fn_cha_an', { p_ma: SESSION.ma, p_id: a.id, p_ly_do: null });
    if (r.error || !r.data || !r.data.ok) throw new Error((r.data && r.data.loi) || (r.error && r.error.message) || 'Lỗi.');
    chqDong();
    chqTai();
  } catch(e){ showToast(e.message, 'warn'); }
};
