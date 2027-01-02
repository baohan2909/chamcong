// ════════════════════════════════════════════════════════════════════════
//  [v18.232] HÌNH ẢNH CỬA HÀNG — màn QUẢN LÝ (page-hinhanh-ql) · quyền hinhanh.quanly
//  [v19.5] Bảng hoặc Lưới (nhớ lựa chọn; máy tính mặc định Bảng, điện thoại mặc định Lưới) · dải số bấm để lọc tình trạng
//  · chọn nhiều → thanh .nsq-loat → IN 1 lần (CHA.inAnh, 2 ảnh/A4 dọc).
//  Chi tiết: ảnh lớn bên trái, lưu vết (thời điểm chụp, người gửi, vị trí, thiết bị) + lịch sử ảnh bên phải; phím ← → sang cửa hàng kế bên, Esc đóng.
//  RPC: fn_cha_ds · fn_cha_lich_su · fn_cha_an. Phần dùng chung: CHA.* (js/pages/15-hinhanh.js)
// ════════════════════════════════════════════════════════════════════════
const CHQ_NGAY_CU = 30;   // ảnh quá số ngày này → nhóm "Quá 30 ngày"
const _chq = { ds: [], tai: false, loi: '', q: '', kv: '', loc: 'all', sx: 'kv', chon: new Set(), dungCu: null,
  kieu: localStorage.getItem('chq_kieu') || (window.matchMedia('(min-width:900px)').matches ? 'bang' : 'luoi') };
function _chqKvNgan(k){ return String(k || '').replace(/^Khu vực\s+/i, ''); }

function chqInitPage(){
  const root = document.getElementById('chq-root'); if (!root) return;
  if (!coQuyen('hinhanh.quanly')) {
    root.innerHTML = '<div class="cc-hero-page"><div class="cc-hero-page-title">Hình ảnh cửa hàng</div><div class="cc-hero-page-sub">Ảnh mới nhất · chọn để in</div></div><div class="cha-trong-tb nsh-ds nsh-trong">Bạn không có quyền xem mục này.</div>';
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
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  root.innerHTML =
    '<div class="cc-hero-page"><div class="cc-hero-page-title">Hình ảnh cửa hàng</div><div class="cc-hero-page-sub">Ảnh mới nhất · chọn để in</div></div>' +
    '<div class="nsq-so-dai" id="chq-tiles"></div>' +
    '<div class="nsq-cu chq-cu-hang">' +
      '<input type="search" class="nsh-o tim" id="chq-q" aria-label="Tìm cửa hàng" placeholder="Tìm cửa hàng" value="' + CHA.esc(_chq.q) + '" oninput="chqTim(this.value)">' +
      '<select class="nsh-o" id="chq-kv" aria-label="Khu vực" onchange="chqKv(this.value)"><option value="">Mọi khu vực</option></select>' +
      '<select class="nsh-o" id="chq-sx" aria-label="Sắp xếp" onchange="chqSx(this.value)">' +
        '<option value="kv">Theo khu vực</option><option value="moi">Mới cập nhật</option><option value="cu">Lâu chưa cập nhật</option>' +
      '</select>' +
      '<span class="nsq-dem" id="chq-dem"></span>' +
      '<div class="chq-phai day">' +
        '<button type="button" class="nsq-nut" id="chq-tatca" onclick="chqChonHet()"></button>' +
        '<div class="nsh-doan" id="chq-kieu"><button type="button" data-k="bang" onclick="chqKieu(\'bang\')" title="Xem dạng bảng" aria-label="Xem dạng bảng">' + svg('<path d="M3 6h18M3 12h18M3 18h18"/>') + '<span>Bảng</span></button>' +
        '<button type="button" data-k="luoi" onclick="chqKieu(\'luoi\')" title="Xem dạng lưới ảnh" aria-label="Xem dạng lưới ảnh">' + svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>') + '<span>Lưới</span></button></div>' +
      '</div>' +
    '</div>' +
    '<div id="chq-luoi"></div>' +
    '<div class="nsq-loat chq-loat" id="chq-loat" style="display:none"><span></span><button type="button" class="nsq-nut" onclick="chqBoChon()">Bỏ chọn</button><button type="button" class="nsq-nut" id="chq-in" onclick="chqIn()">' + CHA.ic.in + 'In ảnh</button></div>';
  const sx = document.getElementById('chq-sx'); if (sx) sx.value = _chq.sx;
}
function _chqVeKv(){
  const sel = document.getElementById('chq-kv'); if (!sel) return;
  const kvs = Array.from(new Set(_chq.ds.map(x => x.khu_vuc).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'vi'));
  if (_chq.kv && kvs.indexOf(_chq.kv) === -1) _chq.kv = '';
  sel.innerHTML = '<option value="">Mọi khu vực</option>' + kvs.map(k => '<option value="' + CHA.esc(k) + '">' + CHA.esc(_chqKvNgan(k)) + '</option>').join('');
  sel.value = _chq.kv;
  sel.style.display = kvs.length > 1 ? '' : 'none';   // quản lý chỉ phụ trách 1 khu vực thì không cần ô này
}

window.chqTim = function(v){ _chq.q = v || ''; _chqVeLuoi(); };
window.chqKv = function(v){ _chq.kv = v || ''; _chqVeLuoi(); };
window.chqSx = function(v){ _chq.sx = v || 'kv'; _chqVeLuoi(); };
window.chqLoc = function(v){ _chq.loc = (_chq.loc === v ? 'all' : v); _chqVeLuoi(); };
window.chqKieu = function(k){ _chq.kieu = k; localStorage.setItem('chq_kieu', k); _chqVeLuoi(); };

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
  if (_chq.tai && !_chq.ds.length) { luoi.innerHTML = '<div class="nsh-ds nsh-trong">Đang tải…</div>'; return; }
  if (_chq.loi) {
    luoi.innerHTML = '<div class="nsh-ds nsh-trong">' + CHA.ic.loi + e(_chq.loi) + '<button type="button" class="nsh-nut phu nho" onclick="chqTai()">Tải lại</button></div>';
    return;
  }
  const { ds, dem } = _chqBoLoc();
  _chq.dungCu = ds;
  const pt = n => dem.all ? Math.round(n * 100 / dem.all) + '%' : '';
  const tiles = document.getElementById('chq-tiles');
  if (tiles) {
    const o = (k, n, t, phu, mau) => '<button type="button" class="' + (_chq.loc === k ? 'on' : '') + '" aria-pressed="' + (_chq.loc === k) + '" onclick="chqLoc(\'' + k + '\')"><span>' + t + '</span><b class="' + (n ? mau : '') + '">' + n.toLocaleString('vi-VN') + '</b><small>' + phu + '</small></button>';
    tiles.innerHTML = o('all', dem.all, 'Cửa hàng', _chq.kv ? _chqKvNgan(_chq.kv) : 'đang hoạt động', '') + o('co', dem.co, 'Đã có ảnh', pt(dem.co), '') +
      o('chua', dem.chua, 'Chưa có ảnh', pt(dem.chua), 'chq-do') + o('cu', dem.cu, 'Quá ' + CHQ_NGAY_CU + ' ngày', 'nên chụp lại', 'chq-cam');
  }
  const d = document.getElementById('chq-dem'); if (d) d.innerHTML = '<b>' + ds.length.toLocaleString('vi-VN') + '</b> cửa hàng';
  document.querySelectorAll('#chq-kieu button').forEach(b => b.classList.toggle('on', b.dataset.k === _chq.kieu));
  if (!ds.length) { luoi.innerHTML = '<div class="nsh-ds nsh-trong">Không có cửa hàng phù hợp.</div>'; _chqVeChon(); return; }

  // Theo khu vực → có dòng tên khu vực, bấm để chọn cả khu vực
  const nhom = _chq.sx === 'kv', dKV = {}; let kv = null;
  ds.forEach(x => { const k = x.khu_vuc || ''; dKV[k] = (dKV[k] || 0) + 1; });
  const dauNhom = x => {
    const k = x.khu_vuc || ''; if (!nhom || k === kv) return ''; kv = k;
    return '<div class="nsq-nhom chq-nhom" data-kv="' + e(k) + '" onclick="chqChonKv(this.dataset.kv)" title="Chọn cả khu vực"><i class="chq-box">' + CHA.ic.ok + '</i>' + e(_chqKvNgan(k) || 'Chưa rõ khu vực') + '<span>' + dKV[k] + ' cửa hàng</span></div>';
  };
  const tt = x => { const n = x.anh ? CHA.soNgay(x.anh.gui_luc) : null; return n == null ? ['mo', 'Chưa có ảnh'] : n > CHQ_NGAY_CU ? ['cho', n + ' ngày'] : ['dat', 'Còn mới']; };
  const m = x => e(x.ma_ch).replace(/'/g, '');

  if (_chq.kieu === 'bang') {
    luoi.innerHTML = '<div class="nsq-ds chq-bang" style="--cot:20px minmax(0,1.5fr) ' + (nhom ? '' : 'minmax(0,.8fr) ') + 'minmax(0,1.1fr) 150px 84px 112px 32px"><div class="nsq-dau"><span></span><span>Cửa hàng</span>' + (nhom ? '' : '<span>Khu vực</span>') + '<span>Người gửi</span><span class="giua">Ảnh mới nhất</span><span class="giua">Số ảnh</span><span class="giua">Tình trạng</span><span></span></div>' +
      ds.map(x => {
        const a = x.anh, t = tt(x);
        return dauNhom(x) + '<div class="nsq-dong chq-dong' + (a ? ' bam' + (_chq.chon.has(x.ma_ch) ? ' on' : '') : ' trong') + '" data-ma="' + e(x.ma_ch) + '"' + (a ? ' onclick="chqMo(\'' + m(x) + '\')"' : '') + '>' +
          '<button type="button" class="chq-box" aria-label="Chọn"' + (a ? ' onclick="event.stopPropagation();chqChon(\'' + m(x) + '\')"' : ' disabled') + '>' + CHA.ic.ok + '</button>' +
          '<div class="nsq-nguoi"><span class="chq-nho">' + (a ? '<img loading="lazy" src="' + e(CHA.url(a.path_nho)) + '" alt="">' : CHA.ic.anh) + '</span><div class="nsq-ten"><b>' + e(x.ten_ch) + '</b><span><i class="chq-mt">' + e(x.ma_ch) + '</i><i class="chq-dt">' + e(a ? CHA.tuongDoi(a.gui_luc) : _chqKvNgan(x.khu_vuc)) + '</i></span></div></div>' +
          (nhom ? '' : '<span class="chq-mt">' + e(_chqKvNgan(x.khu_vuc)) + '</span>') +
          '<span class="chq-mt">' + e(!a ? '' : a.nguoi_gui_ma === x.ma_ch ? 'Tài khoản cửa hàng' : (a.nguoi_gui_ten || a.nguoi_gui_ma || '')) + '</span>' +
          '<span class="giua chq-mt" title="' + e(a ? CHA.ngayGio(a.gui_luc) : '') + '">' + (a ? e(CHA.ngayGio(a.gui_luc)) : '–') + '</span>' +
          '<span class="giua chq-mt nsq-so">' + (x.so_anh || (a ? 1 : 0)) + '</span>' +
          '<span class="giua"><em class="nsh-nhan-tt ' + t[0] + '">' + t[1] + '</em></span>' +
          '<div class="nsq-viec chq-mt">' + (a ? '<button type="button" class="nsq-nut hinh" title="In ảnh này" aria-label="In ảnh này" onclick="event.stopPropagation();chqInCh(\'' + m(x) + '\')">' + CHA.ic.in + '</button>' : '') + '</div></div>';
      }).join('') + '</div>';
  } else {
    luoi.innerHTML = '<div class="chq-luoi">' + ds.map(x => {
      const a = x.anh, t = tt(x);
      return dauNhom(x) + '<div class="chq-o' + (a ? (_chq.chon.has(x.ma_ch) ? ' on' : '') : ' trong') + '" data-ma="' + e(x.ma_ch) + '"' + (a ? ' onclick="chqMo(\'' + m(x) + '\')"' : '') + '>' +
        '<div class="chq-anh">' + (a ? '<img loading="lazy" src="' + e(CHA.url(a.path_nho)) + '" alt=""><button type="button" class="chq-tick" aria-label="Chọn" onclick="event.stopPropagation();chqChon(\'' + m(x) + '\')">' + CHA.ic.ok + '</button>' + (t[0] === 'cho' ? '<span class="chq-cu">' + t[1] + '</span>' : '')
          : '<span class="chq-trong-ic">' + CHA.ic.anh + '</span>Chưa có ảnh') + '</div>' +
        '<div class="chq-tt"><b title="' + e(x.ten_ch) + '">' + e(x.ten_ch) + '</b><small>' + e([nhom ? '' : _chqKvNgan(x.khu_vuc), a ? CHA.tuongDoi(a.gui_luc) : x.ma_ch].filter(Boolean).join(' · ')) + '</small></div></div>';
    }).join('') + '</div>';
  }
  _chqVeChon();
}

// ─── Chọn + in ───
function _chqCoAnh(){ return (_chq.dungCu || []).filter(x => x.anh); }
window.chqChon = function(ma){
  if (_chq.chon.has(ma)) _chq.chon.delete(ma); else _chq.chon.add(ma);
  _chqVeChon();
};
window.chqChonKv = function(kv){ _chqDao(_chqCoAnh().filter(x => (x.khu_vuc || '') === kv)); };
window.chqChonHet = function(){ _chqDao(_chqCoAnh()); };
window.chqBoChon = function(){ _chq.chon.clear(); _chqVeChon(); };
function _chqDao(ds){   // đã chọn hết → bỏ hết, chưa → chọn hết
  const het = ds.length && ds.every(x => _chq.chon.has(x.ma_ch));
  ds.forEach(x => { if (het) _chq.chon.delete(x.ma_ch); else _chq.chon.add(x.ma_ch); });
  _chqVeChon();
}
function _chqVeChon(){   // chỉ đổi lớp trên dòng/ô đang có, không vẽ lại danh sách
  document.querySelectorAll('#chq-luoi [data-ma]').forEach(o => o.classList.toggle('on', _chq.chon.has(o.dataset.ma)));
  const ds = _chqCoAnh(), het = l => l.length > 0 && l.every(x => _chq.chon.has(x.ma_ch));
  document.querySelectorAll('#chq-luoi .chq-nhom').forEach(g => g.classList.toggle('on', het(ds.filter(x => (x.khu_vuc || '') === g.dataset.kv))));
  const n = _chq.chon.size, t = document.getElementById('chq-tatca');
  if (t) { t.disabled = !ds.length; t.textContent = het(ds) ? 'Bỏ chọn hết' : 'Chọn hết ' + ds.length; }
  const b = document.getElementById('chq-loat');
  if (b) { b.style.display = n ? '' : 'none'; b.firstChild.innerHTML = '<i class="chq-mt">Đã chọn </i><b>' + n + '</b> ảnh · ' + Math.ceil(n / 2) + ' trang A4'; }
}
window.chqInCh = function(ma){
  const x = _chq.ds.find(c => c.ma_ch === ma);
  if (x && x.anh) CHA.inAnh([{ ten: x.ten_ch, url: CHA.url(x.anh.path_in) }]);
};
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
function _chqPhim(ev){
  const hoi = document.getElementById('app-confirm');
  if (document.querySelector('.ns-xa') || (hoi && hoi.classList.contains('show'))) return;   // đang phóng ảnh / đang hỏi xác nhận phía trên
  if (ev.key === 'Escape') chqDong();
  else if (ev.key === 'ArrowLeft') chqKe(-1);
  else if (ev.key === 'ArrowRight') chqKe(1);
}
window.chqKe = function(b){   // sang cửa hàng kế bên theo đúng thứ tự đang xem
  const ds = _chqCoAnh(), i = ds.findIndex(x => _chqCt.ch && x.ma_ch === _chqCt.ch.ma_ch), k = ds[i + b];
  if (i >= 0 && k) chqMo(k.ma_ch);
};
window.chqMo = async function(ma){
  const ch = _chq.ds.find(x => x.ma_ch === ma); if (!ch || !ch.anh) return;
  _chqCt.ch = ch; _chqCt.ds = [ch.anh]; _chqCt.i = 0;
  document.addEventListener('keydown', _chqPhim);
  _chqVeCt();
  try {
    const r = await supa.rpc('fn_cha_lich_su', { p_ma: SESSION.ma, p_ma_ch: ma, p_loai: CHA.LOAI, p_gioi_han: 30 });
    if (_chqCt.ch !== ch) return;
    if (r.data && r.data.ok && Array.isArray(r.data.ds) && r.data.ds.length) { _chqCt.ds = r.data.ds; _chqCt.i = 0; _chqVeCt(); }
  } catch(e){}
};
window.chqDong = function(){
  const r = document.getElementById('chq-modal-root'); if (r) r.innerHTML = '';
  document.removeEventListener('keydown', _chqPhim);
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
  const dsCh = _chqCoAnh(), vtCh = dsCh.findIndex(x => x.ma_ch === ch.ma_ch), X = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  const than = '<a class="chq-ct-anh" href="' + e(CHA.url(a.path_in)) + '" target="_blank" rel="noopener" title="Bấm để phóng to" onclick="if(window.nsXemAnh){event.preventDefault();chqPhong();}"><img src="' + e(CHA.url(a.path_in)) + '" alt=""></a>' +
        '<div class="chq-ct-phai"><div class="chq-ct-tt">' +
          dong('Chụp lúc', e(CHA.ngayGio(a.chup_luc)) + (guiTre ? ' <small>(gửi ' + e(CHA.ngayGio(a.gui_luc)) + ')</small>' : '')) +
          dong('Nguồn ảnh', e(nguon)) +
          dong('Người gửi', e(a.nguoi_gui_ten || '') + ' <small>' + e(a.nguoi_gui_ma || '') + '</small>') +
          dong('Tài khoản', e(CHA.vaiTro(a.vai_tro_gui))) +
          dong('Vị trí', vt) +
          dong('Ảnh gốc', goc) +
          dong('Thiết bị', e(CHA.thietBi(a.thiet_bi))) +
        '</div>' +
        (_chqCt.ds.length > 1 ? '<div class="chq-ct-lsh">Lịch sử · ' + _chqCt.ds.length + ' ảnh</div><div class="chq-ct-ls">' +
          _chqCt.ds.map((x, i) => '<button type="button" class="chq-ct-ls-o' + (i === _chqCt.i ? ' on' : '') + '" onclick="chqXemAnh(' + i + ')">' +
            '<img loading="lazy" src="' + e(CHA.url(x.path_nho)) + '" alt=""><span>' + e(CHA.ngayGio(x.gui_luc).slice(0, 10)) + '</span></button>').join('') + '</div>' : '') +
      '</div>';
  const dau = '<div class="chq-ct-dau"><h3>' + e(ch.ten_ch) + '</h3><div class="nsh-muc-phu">' + e([_chqKvNgan(ch.khu_vuc), ch.ma_ch].filter(Boolean).join(' · ')) + '</div></div>' +
        (vtCh >= 0 && dsCh.length > 1 ? '<span class="nsq-dem">' + (vtCh + 1) + ' / ' + dsCh.length + '</span>' +
          '<button type="button" class="nsh-icon" aria-label="Cửa hàng trước" title="Cửa hàng trước (phím mũi tên trái)" onclick="chqKe(-1)"' + (vtCh ? '' : ' disabled') + '>' + X('M15 18l-6-6 6-6') + '</button>' +
          '<button type="button" class="nsh-icon" aria-label="Cửa hàng sau" title="Cửa hàng sau (phím mũi tên phải)" onclick="chqKe(1)"' + (vtCh < dsCh.length - 1 ? '' : ' disabled') + '>' + X('M9 18l6-6-6-6') + '</button>' : '') +
        '<button type="button" class="nsh-icon" aria-label="Đóng" onclick="chqDong()">' + X('M18 6L6 18M6 6l12 12') + '</button>';
  const chan = '<button type="button" class="nsh-nut nguy-phu" onclick="chqAn()">' + ic.an + 'Ẩn ảnh</button>' +
        '<a class="nsh-nut phu" href="' + e(CHA.url(a.path_goc, true)) + '">' + ic.tai + 'Tải ảnh gốc</a>' +
        '<button type="button" class="nsh-nut" onclick="chqInMot()">' + ic.in + 'In ảnh này</button>';
  // [v19.5] khung giữ nguyên, đổi cửa hàng/ảnh chỉ thay ruột → hộp không chớp, không trượt lại
  const r = _chqModal(), cu = r.querySelector('.chq-modal');
  if (cu) { cu.querySelector('.nsh-hop-dau').innerHTML = dau; cu.querySelector('.chq-ct').innerHTML = than; cu.querySelector('.chq-ct-nut').innerHTML = chan; return; }
  r.innerHTML = '<div class="nsh-nen chq-ov" onclick="if(event.target===this)chqDong()"><div class="nsh-hop chq-modal" role="dialog" aria-modal="true">' +
      '<div class="nsh-hop-dau">' + dau + '</div><div class="nsh-hop-than chq-ct">' + than + '</div><div class="nsh-hop-chan chq-ct-nut">' + chan + '</div></div></div>';
}
window.chqPhong = function(){   // phóng to: xem được cả lịch sử ảnh của cửa hàng
  const ch = _chqCt.ch; if (!ch) return;
  nsXemAnh(_chqCt.ds.map(x => ({ src: CHA.url(x.path_in), goc: CHA.url(x.path_goc), ten: ch.ten_ch + ' · ' + CHA.ngayGio(x.gui_luc) })), _chqCt.i);
};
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
