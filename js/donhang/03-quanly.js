/* ════════════════════════════════════════════════════════════════════════
 *  PHÂN HỆ ĐƠN HÀNG ONLINE — TRANG QUẢN LÝ  [v13.46]
 *  3 tab: Theo dõi (list đơn realtime) · Báo cáo (thống kê) · Cài đặt (công tắc).
 * ════════════════════════════════════════════════════════════════════════ */

let dhQLTab        = 'theodoi';
let dhQLPollTimer  = null;
let dhQLFilter     = '';
// [v19.5] danh sách đang giữ trong máy: lọc / tìm / đếm làm tại chỗ, không gọi lại máy chủ mỗi lần bấm
const _dhq = { ds: null, han: 200, conNua: false, vong: 0, lan: 0, hien: [], mo: null, tim: '', ky: '', tu: '', den: '', bcKy: '30', bcTu: '', bcDen: '', bc: null };

const DH_TT = {
  MOI_TAO:        { t:'Mới tạo',        c:'mo'   },
  DANG_DIEU_PHOI: { t:'Đang điều phối', c:''     },
  CHO_CH_NHAN:    { t:'Chờ CH nhận',    c:'cho'  },
  CH_DA_NHAN:     { t:'CH đã nhận',     c:''     },
  DANG_DONG_GOI:  { t:'Đang đóng gói',  c:''     },
  DA_BOOK_SHIP:   { t:'Đã book ship',   c:''     },
  DANG_GIAO:      { t:'Đang giao',      c:''     },
  HOAN_TAT:       { t:'Hoàn tất',       c:'dat'  },
  HUY:            { t:'Hủy',            c:'loi'  }
};
function _dhTTBadge(tt){
  const m = DH_TT[tt] || { t: tt, c:'mo' };
  return `<span class="nsh-nhan-tt ${m.c}">${m.t}</span>`;
}
// 6 bước của đơn + việc kế tiếp của từng bước
const DH_BUOC = [['CHO_CH_NHAN','Chờ nhận'],['CH_DA_NHAN','Đã nhận'],['DANG_DONG_GOI','Đóng gói'],['DA_BOOK_SHIP','Book ship'],['DANG_GIAO','Đang giao'],['HOAN_TAT','Hoàn tất']];
const DH_KE = { CH_DA_NHAN:['DANG_DONG_GOI','Đóng gói'], DANG_DONG_GOI:['DA_BOOK_SHIP','Book ship'], DA_BOOK_SHIP:['DANG_GIAO','Giao hàng'], DANG_GIAO:['HOAN_TAT','Hoàn tất'] };
function _dhTienDo(tt){
  if (tt === 'HUY') return '<div class="nsh-bao loi dh-ct-huy">' + nsIc('sai') + 'Đơn đã hủy</div>';
  const i = DH_BUOC.findIndex(b => b[0] === tt), xongHet = tt === 'HOAN_TAT';
  return '<ol class="dh-buoc">' + DH_BUOC.map((b, k) => {
    const x = k < i || xongHet;
    return '<li class="' + (x ? 'xong' : k === i ? 'dang' : '') + '"' + (k === i ? ' aria-current="step"' : '') + '><i>' + (x ? nsIc('chon') : k + 1) + '</i>' + b[1] + '</li>';
  }).join('') + '</ol>';
}
function _dhVND(x){ return Number(x||0).toLocaleString('vi-VN'); }
const _dhTong = ds => ds.reduce((t, d) => t + (Number(d.gia_tri) || 0), 0);

// ─── Khoảng ngày dùng chung Theo dõi / Báo cáo ──────────────────────────
function _dhLuiNgay(n){ return nsNgayVN(Date.now() - n * 864e5); }
function _dhKy(ky, tu, den){
  const hn = nsHomNayVN();
  if (ky === '1') return [hn, hn];
  if (ky === 'qua') return [_dhLuiNgay(1), _dhLuiNgay(1)];
  if (ky === '7' || ky === '30') return [_dhLuiNgay(Number(ky) - 1), hn];
  if (ky === 'thang') return [hn.slice(0, 8) + '01', hn];
  if (ky === 'truoc') { const c = nsNgayVN(Date.parse(hn.slice(0, 8) + '01T12:00:00+07:00') - 864e5); return [c.slice(0, 8) + '01', c]; }
  if (ky === 'chon') return [tu || '', den || ''];
  return ['', ''];
}
const DH_KY = [['','Mọi ngày'],['1','Hôm nay'],['qua','Hôm qua'],['7','7 ngày qua'],['30','30 ngày qua'],['thang','Tháng này'],['truoc','Tháng trước'],['chon','Chọn ngày...']];
function _dhKyHtml(ma, ky, tu, den, ham, moi){
  return `<select class="nsh-o" id="${ma}-ky" aria-label="Khoảng ngày" data-ns-thuong onchange="${ham}()">` +
    DH_KY.map(k => `<option value="${k[0]}"${k[0] === ky ? ' selected' : ''}>${k[0] === '' ? moi : k[1]}</option>`).join('') + `</select>
    <div class="dh-khoang" id="${ma}-khoang"${ky === 'chon' ? '' : ' style="display:none"'}>
      <input type="date" class="nsh-o" id="${ma}-tu" aria-label="Từ ngày" value="${tu}" onchange="${ham}()"><span>đến</span>
      <input type="date" class="nsh-o" id="${ma}-den" aria-label="Đến ngày" value="${den}" onchange="${ham}()">
    </div>`;
}
function _dhKyDoc(ma){
  const v = id => (document.getElementById(ma + '-' + id) || {}).value || '';
  const k = v('ky'), o = document.getElementById(ma + '-khoang');
  if (o) o.style.display = k === 'chon' ? '' : 'none';
  return [k, v('tu'), v('den')];
}

// ─── Init ───────────────────────────────────────────────────────────────
window.dhQLInit = function(){
  if (!_dhCanAccess()) {
    showToast && showToast('Phân hệ đang chạy thử, chỉ tài khoản NS00490', 'warn');
    goToPage('home'); return;
  }
  dhQLSwitchTab('theodoi');
};
window.dhQLLeave = function(){
  if (dhQLPollTimer) { clearInterval(dhQLPollTimer); dhQLPollTimer = null; }
  dhQLCloseDetail(); dhQRClose();   // [v19] hộp nằm ngoài trang → rời trang phải đóng
};

window.dhQLSwitchTab = function(tab){
  dhQLTab = tab;
  if (dhQLPollTimer) { clearInterval(dhQLPollTimer); dhQLPollTimer = null; }
  document.querySelectorAll('.dh-ql-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tab); t.setAttribute('aria-selected', t.dataset.tab === tab);
  });
  const cu = document.getElementById('dh-ql-cu'); if (cu) cu.innerHTML = '';
  if (tab === 'theodoi') {
    dhQLRenderTheoDoiShell();
    dhQLLoadDon();
    dhQLPollTimer = setInterval(() => { if (!document.hidden) dhQLLoadDon(true); }, 5000);
  } else if (tab === 'baocao') {
    dhQLLoadThongKe();
  } else if (tab === 'caidat') {
    dhQLLoadSettings();
  }
};

// ─── TAB THEO DÕI ───────────────────────────────────────────────────────
// Dải trạng thái: cộng các mục lại đúng bằng "Tất cả"
const DH_LOC = [['','Tất cả'],['MOI','Mới tạo'],['CHO_CH_NHAN','Chờ nhận'],['CH_DA_NHAN','Đã nhận'],['DANG_DONG_GOI','Đóng gói'],['DA_BOOK_SHIP','Book ship'],['DANG_GIAO','Đang giao'],['HOAN_TAT','Hoàn tất'],['HUY','Hủy']];
const _dhNhomTT = tt => tt === 'MOI_TAO' || tt === 'DANG_DIEU_PHOI' ? 'MOI' : tt;

function dhQLRenderTheoDoiShell(){
  document.getElementById('dh-ql-cu').innerHTML = `
    <input class="nsh-o tim" id="dh-ql-tim" type="search" aria-label="Tìm đơn" placeholder="Mã đơn, khách, số điện thoại, cửa hàng" value="${escHtml(_dhq.tim)}" oninput="dhQLTim(this.value)">
    ${_dhKyHtml('dh-ql', _dhq.ky, _dhq.tu, _dhq.den, 'dhQLDoiKy', 'Mọi ngày')}
    <span class="nsq-dem day" id="dh-ql-dem"></span>`;
  document.getElementById('dh-ql-body').innerHTML = `
    <div class="nsq-ds dh-bang dh-bang-ql">
      <div class="dh-loc" id="dh-ql-loc" role="tablist" aria-label="Lọc theo trạng thái"></div>
      <div id="dh-ql-don-list">${DH_CHO}</div>
    </div>`;
  _dhqVe();
}
window.dhQLSetFilter = function(f){
  dhQLFilter = f;
  _dhqVe();
  // đơn cũ hơn phần đang giữ: hỏi riêng trạng thái này rồi ghép vào
  if (f && f !== 'MOI') _dhqTai(f, 60, true).catch(() => {});
};
window.dhQLTim = function(q){ _dhq.tim = q; _dhqVe(); };
window.dhQLDoiKy = function(){ [_dhq.ky, _dhq.tu, _dhq.den] = _dhKyDoc('dh-ql'); _dhqVe(); };
window.dhQLXoaLoc = function(){ dhQLFilter = ''; _dhq.tim = ''; _dhq.ky = ''; dhQLRenderTheoDoiShell(); };
window.dhQLTaiThem = function(nut){ if (nut) { nut.disabled = true; nut.textContent = 'Đang tải...'; } _dhq.han += 200; dhQLLoadDon(); };

// Lấy đơn từ máy chủ. ghep = chỉ cập nhật / thêm vào phần đang giữ
async function _dhqTai(tt, han, ghep){
  const lan = ghep ? _dhq.lan : ++_dhq.lan;
  const { data, error } = await supa.rpc('dh_fn_list_don', { p_trang_thai: tt || null, p_limit: han });
  if (error) throw error;
  if (lan !== _dhq.lan) return;   // đã có lượt tải đầy đủ mới hơn
  const moi = Array.isArray(data) ? data : [];
  if (ghep && _dhq.ds) {
    const m = new Map(_dhq.ds.map(d => [d.id, d]));
    moi.forEach(d => m.set(d.id, d));
    _dhq.ds = [...m.values()];
  } else {
    const cuoi = moi.length ? String(moi[moi.length - 1].created_at || '') : '', co = new Set(moi.map(d => d.id));
    _dhq.conNua = moi.length >= han;   // còn đơn cũ hơn: giữ lại các đơn cũ đã tải riêng theo trạng thái
    _dhq.ds = moi.concat(_dhq.conNua && _dhq.ds ? _dhq.ds.filter(d => !co.has(d.id) && String(d.created_at || '') < cuoi) : []);
  }
  _dhq.ds.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')) || b.id - a.id);
  _dhqVe();
}
// ngam = nhịp 5 giây: chỉ hỏi 60 đơn mới nhất, mỗi phút hỏi lại đủ một lần
async function dhQLLoadDon(ngam){
  const nhe = ngam === true && !!_dhq.ds && (++_dhq.vong % 12 !== 0);
  try {
    await _dhqTai(null, nhe ? 60 : _dhq.han, nhe);
    if (!nhe && _dhq.conNua && dhQLFilter && dhQLFilter !== 'MOI') await _dhqTai(dhQLFilter, 60, true);
  }
  catch(e){
    const box = document.getElementById('dh-ql-don-list');
    if (box && !_dhq.ds) { box._html = null; box.innerHTML = nsLoiHtml(e.message || '', 'dhQLLoadDon()'); }   // đang có bảng thì giữ bảng, nhịp sau thử lại
  }
}

function _dhNgayChu(n){
  if (!n) return 'Không rõ ngày';
  const hn = nsHomNayVN(), p = n.split('-'), so = p[2] + '/' + p[1] + (p[0] === hn.slice(0, 4) ? '' : '/' + p[0]);
  if (n === hn) return 'Hôm nay, ' + so;
  if (n === _dhLuiNgay(1)) return 'Hôm qua, ' + so;
  return ['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][new Date(n + 'T12:00:00Z').getUTCDay()] + ', ' + so;
}
function _dhqDong(d){
  const ke = DH_KE[d.trang_thai], gio = _dhGio(d.created_at);
  return `<div class="nsq-dong dh-hang dh-hang-ql${_dhq.mo === d.id ? ' on' : ''}" role="button" tabindex="0" data-id="${Number(d.id)}" onclick="dhQLDetail(${Number(d.id)})" ${DH_PHIM}>
      <div class="dh-o-ma"><b>${escHtml(d.ma_don||'')}</b><span class="dh-gio-phu">${gio}</span></div>
      ${_dhO_Sp(d)}
      <div class="dh-o-kh"><b>${escHtml(d.khach_ten||'Khách lẻ')}</b><span title="${escHtml(d.dia_chi_full||'')}">${escHtml(_dhDiaChiGon(d.dia_chi_full))}</span></div>
      <div class="dh-o-ch${d.ch_nhan_ten ? '' : ' chua'}">${escHtml(d.ch_nhan_ten||'Chưa có cửa hàng')}</div>
      ${_dhO_Tien(d)}
      ${_dhO_Pt(d)}
      <div class="dh-o-tt giua">${_dhTTBadge(d.trang_thai)}</div>
      <div class="dh-o-gio giua">${gio}</div>
      <div class="nsq-viec" onclick="event.stopPropagation()">${ke ? `<button type="button" class="nsq-nut" onclick="dhQLChuyenTT(${Number(d.id)},'${ke[0]}',this)">${ke[1]}</button>` : ''}</div>
    </div>`;
}
function _dhqVe(){
  const box = document.getElementById('dh-ql-don-list'), loc = document.getElementById('dh-ql-loc');
  if (!box || !loc) return;
  const nut = (f, n) => `<button type="button" role="tab" class="${dhQLFilter === f[0] ? 'on' : ''}" aria-selected="${dhQLFilter === f[0]}" onclick="dhQLSetFilter('${f[0]}')">${f[1]}${n == null ? '' : '<i>' + n + '</i>'}</button>`;
  if (!_dhq.ds) { _dhVeNeuDoi(loc, DH_LOC.filter(f => f[0] !== 'MOI').map(f => nut(f)).join('')); return; }   // chưa có dữ liệu: dải trạng thái hiện trước, chưa có số
  const [tu, den] = _dhKy(_dhq.ky, _dhq.tu, _dhq.den), q = _dhq.tim.trim();
  const nen = _dhq.ds.filter(d => {
    const n = nsNgayVN(d.created_at);
    return (!tu || n >= tu) && (!den || n <= den) &&
      (!q || [d.ma_don, d.sp_ten, d.khach_ten, d.khach_sdt, d.dia_chi_full, d.ch_nhan_ten, d.ch_nhan_ma, d.tu_van_ten].some(x => x && String(x).nsCo(q)));
  });
  const dem = {}; nen.forEach(d => { const k = _dhNhomTT(d.trang_thai); dem[k] = (dem[k] || 0) + 1; });
  _dhVeNeuDoi(loc, DH_LOC.filter(f => f[0] !== 'MOI' || dem.MOI || dhQLFilter === 'MOI').map(f =>
    nut(f, f[0] ? dem[f[0]] || 0 : nen.length)).join(''));
  const ds = dhQLFilter ? nen.filter(d => _dhNhomTT(d.trang_thai) === dhQLFilter) : nen;
  _dhq.hien = ds.map(d => d.id);
  const oDem = document.getElementById('dh-ql-dem');
  if (oDem) _dhVeNeuDoi(oDem, '<b>' + _dhVND(ds.length) + '</b> đơn · <b>' + _dhVND(_dhTong(ds)) + 'đ</b>');
  const them = _dhq.conNua ? `<div class="nsq-chan"><span>Đang xem ${_dhVND(_dhq.ds.length)} đơn mới nhất</span><button type="button" class="nsq-nut day" onclick="dhQLTaiThem(this)">Tải thêm đơn cũ</button></div>` : '';
  if (!ds.length) {
    const coLoc = dhQLFilter || q || _dhq.ky;
    _dhVeNeuDoi(box, '<div class="nsh-trong">' + nsIc(coLoc ? 'tim' : 'hop') + (coLoc ? '<b>Không có đơn phù hợp</b>Đổi trạng thái, khoảng ngày hoặc từ khóa.<br><button type="button" class="nsq-nut" onclick="dhQLXoaLoc()">Xóa bộ lọc</button>' : '<b>Chưa có đơn nào</b>Đơn mới tạo sẽ hiện ở đây.') + '</div>' + them);
    return;
  }
  const nhom = []; let g = null;
  ds.forEach(d => { const n = nsNgayVN(d.created_at); if (!g || g.n !== n) nhom.push(g = { n, ds: [] }); g.ds.push(d); });
  _dhVeNeuDoi(box, `<div class="nsq-dau"><span>Mã đơn</span><span>Sản phẩm</span><span class="giua">SL</span><span>Khách hàng</span><span>Cửa hàng</span><span class="phai">Giá trị</span><span class="dh-cot-pt">Thanh toán</span><span class="giua">Trạng thái</span><span class="giua dh-cot-gio">Giờ tạo</span><span class="phai">Việc tiếp</span></div>` +
    nhom.map(x => `<div class="nsq-nhom">${_dhNgayChu(x.n)}<span>${x.ds.length} đơn · ${_dhVND(_dhTong(x.ds))}đ</span></div>` + x.ds.map(_dhqDong).join('')).join('') + them);
}

// ─── Ngăn chi tiết (bên phải trên máy tính, trượt từ dưới trên điện thoại) ───
function _dhqDanhDau(id){
  _dhq.mo = id;
  document.querySelectorAll('#dh-ql-don-list .nsq-dong').forEach(e => e.classList.toggle('on', Number(e.dataset.id) === id));
  const i = _dhq.hien.indexOf(id), a = document.getElementById('dh-ct-truoc'), b = document.getElementById('dh-ct-sau');
  if (a) a.disabled = i <= 0; if (b) b.disabled = i < 0 || i >= _dhq.hien.length - 1;
}
window.dhQLDetailKe = function(buoc){
  const i = _dhq.hien.indexOf(_dhq.mo), id = _dhq.hien[i + buoc];
  if (i < 0 || id == null) return;
  dhQLDetail(id);
  const e = document.querySelector('#dh-ql-don-list .nsq-dong[data-id="' + id + '"]'); if (e) e.scrollIntoView({ block: 'nearest' });
};
function _dhCtDau(d){ return `<h3>${escHtml(d.ma_don||'')}</h3>${_dhTTBadge(d.trang_thai)}<span>${d.created_at ? _dhGio(d.created_at) + ' ' + nsNgayVN(d.created_at).split('-').reverse().join('/') : ''}</span>`; }
const _dhCtHang = (ten, gt) => `<div class="dh-ct-hang"><span>${ten}</span><b>${gt}</b></div>`;
const _dhCtNhom = (ten, than, phu) => `<section class="dh-ct-nhom"><h4>${ten}${phu ? '<span>' + phu + '</span>' : ''}</h4>${than}</section>`;

window.dhQLDetail = async function(donId){
  const ov = document.getElementById('dh-ql-detail'), than = document.getElementById('dh-ql-detail-body'), chan = document.getElementById('dh-ql-detail-chan');
  const san = (_dhq.ds || []).find(d => d.id === donId), dangMo = ov.style.display === 'flex';
  const moiMo = !dangMo || _dhq.mo !== donId;
  _dhqDanhDau(donId);
  if (moiMo) {   // mở ngay với phần đã có, chi tiết điền sau
    document.getElementById('dh-ql-detail-dau').innerHTML = san ? _dhCtDau(san) : '<h3>Chi tiết đơn</h3>';
    than.innerHTML = (san ? _dhTienDo(san.trang_thai) : '') + DH_CHO;
    chan.innerHTML = ''; than.scrollTop = 0;
    ov.style.display = 'flex';
  }
  try {
    const { data, error } = await supa.rpc('dh_fn_don_chi_tiet', { p_don_id: donId });
    if (error) throw error;
    if (_dhq.mo !== donId) return;   // đã chuyển sang đơn khác
    if (!data || !data.ok) throw new Error((data && data.error) || 'Không tìm thấy đơn này');
    const d = data.don, dp = data.dieu_phoi || [], hh = data.hoa_hong, pt = _dhPt(d), sdt = String(d.khach_sdt||'').trim();
    document.getElementById('dh-ql-detail-dau').innerHTML = _dhCtDau(d);
    than.innerHTML = _dhTienDo(d.trang_thai) +
      _dhCtNhom('Sản phẩm', `<div class="dh-ct-sp"><div><b>${escHtml(d.sp_ten||'--')}</b><span>${d.sp_size ? 'Size ' + escHtml(d.sp_size) + ' · ' : ''}SL ${d.so_luong||1}</span></div><b>${_dhVND(d.gia_tri)}đ</b></div>` +
        _dhCtHang('Thanh toán', pt[0] + (_dhIsCK(d) ? (d.phuong_thuc_tt === 'SEPAY' ? ' qua SePay' : ' qua VietQR') : '') + `, <em class="${pt[2]}">${pt[1]}</em>`) + _dhCtHang('Số đơn POS', d.so_don_pos ? escHtml(d.so_don_pos) : '<i>chưa khớp</i>')) +
      _dhCtNhom('Khách hàng', _dhCtHang('Tên', escHtml(d.khach_ten||'--')) + _dhCtHang('Số điện thoại', /^[+\d\s.]{8,}$/.test(sdt) ? `<a href="tel:${sdt.replace(/[^+\d]/g,'')}">${escHtml(sdt)}</a>` : escHtml(sdt||'--')) + _dhCtHang('Địa chỉ giao', escHtml(d.dia_chi_full||'--'))) +
      _dhCtNhom('Người tham gia', _dhCtHang('Người tư vấn', escHtml(d.tu_van_ten||d.tu_van_ma||'--') + (hh ? `<small>${hh.pct_tu_van}% hoa hồng · ${_dhVND(hh.tien_tu_van)}đ</small>` : '')) +
        _dhCtHang('Cửa hàng bán', d.ch_nhan_ten ? escHtml(d.ch_nhan_ten) + (hh ? `<small>${hh.pct_ban}% hoa hồng · ${_dhVND(hh.tien_ban)}đ</small>` : '') : '<i>chưa có cửa hàng nhận</i>')) +
      _dhCtNhom('Điều phối', dp.length ? dp.map(x => `
        <div class="dh-det-dp">
          <div><b>${escHtml(x.ten_ch||x.ma_ch)}</b>${x.trang_thai==='TU_CHOI' && x.ly_do_tu_choi ? `<span>${escHtml(x.ly_do_tu_choi)}</span>` : ''}</div>
          <span class="dh-det-km">${x.khoang_cach_km!=null ? Number(x.khoang_cach_km).toFixed(1).replace('.',',')+' km' : ''}</span>
          <span class="nsh-nhan-tt ${({NHAN:'dat',TU_CHOI:'loi',HET_GIO:'mo'})[x.trang_thai]||'cho'}">${({NHAN:'đã nhận',TU_CHOI:'từ chối',HET_GIO:'hết giờ'})[x.trang_thai]||'đang chờ'}</span>
        </div>`).join('') : '<div class="dh-det-empty">Chưa gửi cửa hàng nào</div>', dp.length ? dp.length + ' cửa hàng' : '');
    const ke = DH_KE[d.trang_thai], choCk = _dhIsCK(d) && d.tt_trang_thai !== 'DA_TT' && d.trang_thai !== 'HUY';
    chan.innerHTML = (choCk ? (d.phuong_thuc_tt === 'SEPAY'
        ? `<button type="button" class="nsh-nut phu" onclick="dhShowSepayWait(${Number(d.id)},${Math.round(Number(d.gia_tri)||0)},'${escHtml(sdt.replace(/[^+\d]/g,''))}','${escHtml(String(d.ma_don||'').replace(/['\\]/g,''))}')">Hiện QR SePay</button>`
        : `<button type="button" class="nsh-nut phu" onclick="dhQLShowQR(${Number(d.id)})">Hiện QR thanh toán</button>`) : '') +
      (ke ? `<button type="button" class="nsh-nut" onclick="dhQLChuyenTT(${Number(d.id)},'${ke[0]}',this)">${ke[1]}</button>` : '');
  } catch(e){
    if (_dhq.mo !== donId) return;
    if (moiMo) than.innerHTML = nsLoiHtml(e.message || '', 'dhQLDetail(' + Number(donId) + ')');
    else showToast && showToast('Lỗi: '+(e.message||e), 'error');
  }
};
window.dhQLCloseDetail = function(){
  const ov = document.getElementById('dh-ql-detail');
  if (ov) ov.style.display = 'none';
  _dhq.mo = null;
  document.querySelectorAll('#dh-ql-don-list .nsq-dong.on').forEach(e => e.classList.remove('on'));
};
document.addEventListener('keydown', e => {   // ngăn chi tiết: Esc đóng, ↑ ↓ sang đơn kề
  const ov = document.getElementById('dh-ql-detail');
  if (!ov || ov.style.display !== 'flex' || document.querySelector('#dh-qr-overlay[style*="flex"],#dh-sepay-wait[style*="flex"],#app-confirm.show')) return;
  if (e.key === 'Escape') dhQLCloseDetail();
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); dhQLDetailKe(e.key === 'ArrowUp' ? -1 : 1); }
});

// ─── TAB BÁO CÁO ────────────────────────────────────────────────────────
// Số theo kỳ + bảng cửa hàng / người tư vấn: cộng từ danh sách đơn (dh_fn_list_don) nên bảng luôn khớp dải số.
// Phản hồi của cửa hàng (nhận / từ chối / lý do): dh_fn_thong_ke, tính từ trước tới nay.
const DH_BC_HAN = 1000;
async function dhQLLoadThongKe(){
  document.getElementById('dh-ql-cu').innerHTML = _dhKyHtml('dh-bc', _dhq.bcKy, _dhq.bcTu, _dhq.bcDen, 'dhQLBcKy', 'Từ trước tới nay') + '<span class="nsq-dem day" id="dh-bc-dem"></span>';
  const body = document.getElementById('dh-ql-body');
  if (_dhq.bc) _dhBcVe(); else body.innerHTML = '<div class="nsh-ds">' + DH_CHO + '</div>';
  try {
    const [a, b] = await Promise.all([supa.rpc('dh_fn_list_don', { p_trang_thai: null, p_limit: DH_BC_HAN }), supa.rpc('dh_fn_thong_ke')]);
    if (a.error) throw a.error; if (b.error) throw b.error;
    _dhq.bc = { ds: Array.isArray(a.data) ? a.data : [], s: b.data || {} };
    if (dhQLTab === 'baocao') _dhBcVe();
  } catch(e){
    if (dhQLTab === 'baocao' && !_dhq.bc) body.innerHTML = nsLoiHtml(e.message || '', 'dhQLLoadThongKe()');
  }
}
window.dhQLBcKy = function(){ [_dhq.bcKy, _dhq.bcTu, _dhq.bcDen] = _dhKyDoc('dh-bc'); if (_dhq.bc) _dhBcVe(); };
const _dhPct = (a, b) => b ? (a / b * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%' : '0%';
const _dhTbTien = (t, n) => n > 0 ? _dhVND(Math.round(t / n)) : '--';

function _dhBcBang(tenCot, ds, khoa, trong, soNgay, du){
  const m = new Map();
  ds.forEach(d => { const k = khoa(d) || ''; if (!m.has(k)) m.set(k, { ten: k || trong, rong: !k, n: 0, xong: 0, huy: 0, tien: 0 }); const o = m.get(k); o.n++; if (d.trang_thai === 'HOAN_TAT') { o.xong++; o.tien += Number(d.gia_tri) || 0; } else if (d.trang_thai === 'HUY') o.huy++; });
  const hang = [...m.values()].sort((a, b) => a.rong - b.rong || b.n - a.n || b.tien - a.tien);
  const t = hang.reduce((x, o) => ({ n: x.n + o.n, xong: x.xong + o.xong, huy: x.huy + o.huy, tien: x.tien + o.tien }), { n: 0, xong: 0, huy: 0, tien: 0 });
  const dong = (o, ten, lop) => `<tr${lop ? ' class="' + lop + '"' : ''}><td class="trai">${ten}</td><td>${_dhVND(o.n)}</td><td class="dh-may">${nsTbNgay(o.n, soNgay)}</td><td>${_dhVND(o.xong)}</td>${du ? `<td class="dh-may">${_dhVND(o.n - o.xong - o.huy)}</td><td class="dh-may">${_dhVND(o.huy)}</td>` : ''}<td class="tien">${_dhVND(o.tien)}<small>${_dhTbTien(o.tien, soNgay)}/ngày</small></td><td class="tien dh-may">${_dhTbTien(o.tien, soNgay)}</td></tr>`;
  return `<div class="nsh-bang-khung"><table class="nsh-bang dh-bc-bang"><thead><tr><th class="trai">${tenCot}</th><th>Số đơn</th><th class="dh-may">Đơn/ngày</th><th>Hoàn tất</th>${du ? '<th class="dh-may">Đang xử&nbsp;lý</th><th class="dh-may">Hủy</th>' : ''}<th class="tien">Giá trị (đ)</th><th class="tien dh-may">TB/ngày</th></tr></thead><tbody>` +
    (hang.length ? hang.map(o => dong(o, o.rong ? '<i>' + escHtml(o.ten) + '</i>' : escHtml(o.ten))).join('') + dong(t, 'Tổng cộng', 'tong') : `<tr><td colspan="${du ? 8 : 6}"><div class="dh-det-empty">Không có đơn trong khoảng này</div></td></tr>`) + '</tbody></table></div>';
}
function _dhBcPhanHoi(s){
  const gui = Number(s.so_gui) || 0, nhan = Number(s.so_nhan) || 0, tc = Number(s.so_tu_choi) || 0, con = Math.max(0, gui - nhan - tc), ld = s.ly_do_tu_choi || [];
  const d = (t, n, tong, lop) => `<tr${lop ? ' class="' + lop + '"' : ''}><td class="trai">${t}</td><td>${_dhVND(n)}</td><td>${_dhPct(n, tong)}</td></tr>`;
  const tongLd = ld.reduce((x, c) => x + (Number(c.c) || 0), 0);
  return '<div class="nsh-bang-khung"><table class="nsh-bang dh-bc-bang"><thead><tr><th class="trai">Kết quả</th><th>Lượt</th><th>Tỷ lệ</th></tr></thead><tbody>' +
    d('Cửa hàng nhận', nhan, gui) + d('Từ chối', tc, gui) + d('Hết giờ hoặc đang chờ', con, gui) + d('Tổng lượt gửi', gui, gui, 'tong') + '</tbody></table></div>' +
    (ld.length ? '<div class="nsh-bang-khung"><table class="nsh-bang dh-bc-bang"><thead><tr><th class="trai">Lý do từ chối</th><th>Số lần</th><th>Tỷ lệ</th></tr></thead><tbody>' + ld.map(c => d(escHtml(c.ly_do || 'Không ghi lý do'), Number(c.c) || 0, tongLd)).join('') + '</tbody></table></div>' : '');
}
function _dhBcVe(){
  const body = document.getElementById('dh-ql-body'); if (!body || !_dhq.bc) return;
  const het = _dhq.bc.ds.length < DH_BC_HAN;
  let [tu, den] = _dhKy(_dhq.bcKy, _dhq.bcTu, _dhq.bcDen);
  const ngay = _dhq.bc.ds.map(d => nsNgayVN(d.created_at)).filter(Boolean).sort(), dau = ngay[0] || '';
  const ds = _dhq.bc.ds.filter(d => { const n = nsNgayVN(d.created_at); return (!tu || n >= tu) && (!den || n <= den); });
  const thieu = !het && (!tu || tu < dau);
  if (dau && (!tu || (tu < dau && dau <= (den || dau)))) tu = dau;   // không chia cho những ngày trước khi có đơn đầu tiên
  const n = nsSoNgayKy(tu, den), xong = ds.filter(d => d.trang_thai === 'HOAN_TAT'), huy = ds.filter(d => d.trang_thai === 'HUY').length, dang = ds.length - xong.length - huy, tien = _dhTong(xong);
  const vn = x => x ? x.split('-').reverse().join('/') : '';
  document.getElementById('dh-bc-dem').innerHTML = n ? '<b>' + n + '</b> ngày · ' + vn(tu) + (n > 1 ? ' đến ' + vn(!den || den > nsHomNayVN() ? nsHomNayVN() : den) : '') : '';
  const o = (t, v, p) => `<div><span>${t}</span><b>${v}</b><small>${p}</small></div>`;
  body.innerHTML = (thieu ? `<div class="nsh-bao">${nsIc('tin')}Số liệu tính trên ${_dhVND(DH_BC_HAN)} đơn mới nhất, từ ngày ${vn(dau)}.</div>` : '') + `
    <div class="nsq-so-dai dh-bc-so">
      ${o('Tổng đơn', _dhVND(ds.length), 'TB/ngày ' + nsTbNgay(ds.length, n))}
      ${o('Hoàn tất', _dhVND(xong.length), _dhPct(xong.length, ds.length) + ' · TB/ngày ' + nsTbNgay(xong.length, n))}
      ${o('Đang xử lý', _dhVND(dang), _dhPct(dang, ds.length))}
      ${o('Hủy', _dhVND(huy), _dhPct(huy, ds.length))}
      ${o('Giá trị hoàn tất', _dhVND(tien) + 'đ', 'TB/ngày ' + _dhTbTien(tien, n) + 'đ')}
      ${o('Giá trị mỗi đơn', (xong.length ? _dhVND(Math.round(tien / xong.length)) : '0') + 'đ', 'TB đơn hoàn tất')}
    </div>
    <div class="dh-bc-hai">
      <section><div class="nsh-muc"><h3>Cửa hàng nhận đơn</h3></div>${_dhBcBang('Cửa hàng', ds, d => d.ch_nhan_ten, 'Chưa có cửa hàng nhận', n, true)}</section>
      <div>
        <section><div class="nsh-muc"><h3>Người tư vấn</h3></div>${_dhBcBang('Người tư vấn', ds, d => d.tu_van_ten || d.tu_van_ma, 'Không ghi tên', n, false)}</section>
        <section><div class="nsh-muc"><h3>Phản hồi của cửa hàng</h3><span class="nsh-muc-phu">Từ trước tới nay</span></div>${_dhBcPhanHoi(_dhq.bc.s)}</section>
      </div>
    </div>`;
}

// ─── TAB CÀI ĐẶT (công tắc + tham số) ───────────────────────────────────
const DH_CD = [   // [nhóm, mô tả, [[khóa, nhãn, mặc định, kiểu, đơn vị]]]
  ['Điều phối', 'Cách chọn và chờ cửa hàng nhận đơn', [['ban_kinh_km','Bán kính mỗi đợt',2,'so','km'],['timeout_giay','Thời gian chờ nhận',180,'so','giây'],['canhbao_phut','Nhắc khi chưa lên POS',30,'so','phút']]],
  ['Hoa hồng', 'Chia khi đơn hoàn tất', [['pct_tu_van','Người tư vấn',50,'so','%'],['pct_ban','Cửa hàng bán',50,'so','%']]],
  ['Nhận tiền qua VietQR', 'Tài khoản in trên mã QR, kiểm tra tiền bằng tay', [['tt_ngan_hang','Mã ngân hàng','','chu','VCB, MB, TCB'],['tt_so_tk','Số tài khoản','','chu'],['tt_ten_tk','Tên chủ tài khoản','','chu'],['tt_tien_to','Chữ đầu nội dung chuyển khoản','NS','chu']]],
  ['Nhận tiền qua SePay', 'Hệ thống tự xác nhận khi tiền vào', [['sepay_ngan_hang','Ngân hàng đã nối SePay','','chu','TPBank'],['sepay_so_tk','Số tài khoản','','chu'],['sepay_ten_tk','Tên chủ tài khoản','','chu']]]
];
async function dhQLLoadSettings(){
  const body = document.getElementById('dh-ql-body');
  body.innerHTML = '<div class="nsh-ds dh-cd">' + DH_CHO + '</div>';
  let s;
  try {
    const { data, error } = await supa.rpc('dh_fn_get_settings');
    if (error) throw error;
    s = data || {};
  } catch(e){   // [v19.5] trước đây lỗi vẫn hiện biểu mẫu trống, bấm Lưu là ghi đè mất số tài khoản
    if (dhQLTab === 'caidat') body.innerHTML = nsLoiHtml(e.message || '', 'dhQLLoadSettings()');
    return;
  }
  if (dhQLTab !== 'caidat') return;
  const g = (k, d) => (s['donhang.'+k] !== undefined && s['donhang.'+k] !== null) ? s['donhang.'+k] : d;
  const nhom = (ten, mo, than) => `<section class="dh-cd-nhom"><div class="dh-cd-ten"><h3>${ten}</h3><p>${mo}</p></div><div class="dh-cd-than">${than}</div></section>`;
  const congTac = (k, ten, mo, ds) => `<div class="dh-cd-toggle"><div><b>${ten}</b><span>${mo}</span></div><div class="dh-seg nsh-doan" data-khoa="${k}">` +
    ds.map(x => `<button type="button" class="dh-seg-btn ${g(k, ds[0][0]) === x[0] ? 'active' : ''}" aria-pressed="${g(k, ds[0][0]) === x[0]}" data-gt="${x[0]}" onclick="dhQLSetSeg('${k}','${x[0]}',this)">${x[1]}</button>`).join('') + '</div></div>';
  body.innerHTML = `<div class="dh-cd nsh-the">` +
    nhom('Công tắc', 'Bấm là lưu ngay', congTac('che_do', 'Chế độ phân hệ', 'Chạy thử: chỉ quản trị dùng. Chạy thật: nhân viên và cửa hàng cùng dùng.', [['demo','Chạy thử'],['live','Chạy thật']]) +
      congTac('ahamove_env', 'Giao hàng Ahamove', 'Thử: không gọi tài xế. Thật: gọi tài xế và tính phí.', [['sandbox','Thử'],['production','Thật']])) +
    DH_CD.map(n => nhom(n[0], n[1], '<div class="dh-luoi2">' + n[2].map(o => {
      const v = escHtml(g(o[0], o[2])), so = o[3] === 'so';
      return `<div class="nsh-truong"><label for="cd-${o[0]}">${o[1]}</label><div class="dh-cd-o${so ? ' so' : ''}"><input class="dh-cd-inp nsh-o" id="cd-${o[0]}" ${so ? 'type="number" inputmode="decimal" min="0" step="any"' : 'type="text" autocomplete="off"' + (o[4] ? ' placeholder="Ví dụ ' + o[4] + '"' : '')} value="${v}" data-goc="${v}" oninput="dhQLCdDoi()">${so ? '<span>' + o[4] + '</span>' : ''}</div></div>`;
    }).join('') + '</div>')).join('') +
    `<div class="dh-cd-chan"><span id="dh-cd-tt">Chưa có thay đổi</span><button type="button" class="nsh-nut phu" id="dh-cd-huy" onclick="dhQLCdHuy()" disabled>Hoàn lại</button><button type="button" class="dh-cd-save nsh-nut" id="dh-cd-luu" onclick="dhQLSaveSettings()" disabled>Lưu cấu hình</button></div></div>`;
}
const _dhCdO = () => [...document.querySelectorAll('#dh-ql-body .dh-cd-inp')];
window.dhQLCdDoi = function(){
  const n = _dhCdO().filter(o => o.value.trim() !== o.dataset.goc).length;
  document.getElementById('dh-cd-tt').textContent = n ? n + ' mục chưa lưu' : 'Chưa có thay đổi';
  document.getElementById('dh-cd-luu').disabled = document.getElementById('dh-cd-huy').disabled = !n;
};
window.dhQLCdHuy = function(){ _dhCdO().forEach(o => { o.value = o.dataset.goc; }); dhQLCdDoi(); };
async function _dhCdGhi(khoa, gt){
  const { error } = await supa.rpc('dh_fn_update_setting', { p_key: 'donhang.' + khoa, p_value: gt });
  if (error) throw error;
  if (window.APP_SETTINGS) window.APP_SETTINGS['donhang.' + khoa] = gt;   // các màn khác thấy ngay
}

// Công tắc → lưu ngay; sang chế độ thật thì hỏi lại; lỗi thì trả về chỗ cũ
window.dhQLSetSeg = async function(key, val, el){
  const grp = el.parentElement, cu = grp.querySelector('.active');
  if (cu === el) return;
  const cau = { live: 'Nhân viên và cửa hàng toàn hệ thống sẽ thấy và dùng phân hệ Đơn hàng Online ngay.', production: 'Từ giờ đặt giao hàng sẽ gọi tài xế thật và tính phí thật.' }[val];
  if (cau && !await appConfirm(cau, { title: 'Chuyển sang chạy thật?', okLabel: 'Chuyển sang thật' })) return;
  const dat = b => grp.querySelectorAll('.dh-seg-btn').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
  dat(el);
  try { await _dhCdGhi(key, val); showToast && showToast('Đã chuyển sang ' + el.textContent.toLowerCase(), 'success'); }
  catch(e){ if (cu) dat(cu); showToast && showToast('Chưa lưu được: '+(e.message||e), 'error'); }
};

window.dhQLSaveSettings = async function(){
  const doi = _dhCdO().filter(o => o.value.trim() !== o.dataset.goc), ten = o => o.closest('.nsh-truong').querySelector('label').textContent;
  for (const o of doi) {
    if (o.type !== 'number') continue;
    const v = parseFloat(o.value), pct = o.id.indexOf('cd-pct_') === 0;
    if (isNaN(v) || v < 0 || (!pct && v === 0) || (pct && v > 100)) { showToast && showToast(ten(o) + (pct ? ' phải từ 0 đến 100' : ' phải lớn hơn 0'), 'warn'); o.focus(); return; }
  }
  const btn = document.getElementById('dh-cd-luu');
  btn.disabled = true; btn.textContent = 'Đang lưu...';
  try {
    for (const o of doi) {
      await _dhCdGhi(o.id.slice(3), o.type === 'number' ? parseFloat(o.value) : o.value.trim());
      o.dataset.goc = o.value.trim();
    }
    showToast && showToast('Đã lưu cấu hình', 'success');
  } catch(e){ showToast && showToast('Chưa lưu được: '+(e.message||e), 'error'); }
  finally { btn.textContent = 'Lưu cấu hình'; if (document.getElementById('dh-cd-tt')) dhQLCdDoi(); }
};

// ─── Chuyển trạng thái đơn (đóng gói → ship → giao → hoàn tất) ──────────
window.dhQLChuyenTT = async function(donId, tt, nut){
  const d = (_dhq.ds || []).find(x => x.id === donId) || {};
  if (tt === 'HOAN_TAT' && !await appConfirm('Đơn ' + (d.ma_don || '') + ' sẽ được chốt và chia hoa hồng cho người tư vấn và cửa hàng.', { title: 'Hoàn tất đơn?', okLabel: 'Hoàn tất' })) return;
  if (nut) nut.disabled = true;
  try {
    let res;
    if (tt === 'HOAN_TAT') res = await supa.rpc('dh_fn_hoan_tat', { p_don_id: donId });
    else res = await supa.rpc('dh_fn_trang_thai', { p_don_id: donId, p_trang_thai: tt });
    if (res.error) throw res.error;
    if (res.data && res.data.ok === false) throw new Error(res.data.error || 'Máy chủ không nhận');
    showToast && showToast(tt==='HOAN_TAT' ? 'Đơn hoàn tất, đã chia hoa hồng' : 'Đã chuyển sang ' + DH_TT[tt].t.toLowerCase(), 'success');
    if (_dhq.mo === donId) dhQLDetail(donId);
    dhQLLoadDon();
  } catch(e){ if (nut) nut.disabled = false; showToast && showToast('Lỗi: '+(e.message||e), 'error'); }
};

// ─── QR thanh toán VietQR (động, miễn phí qua img.vietqr.io) ────────────
window.dhQLShowQR = async function(donId){
  try {
    const { data, error } = await supa.rpc('dh_fn_tao_thanh_toan', { p_don_id: donId });
    if (error) throw error;
    if (!data || !data.ok) { showToast && showToast((data&&data.error)||'Lỗi tạo thanh toán', 'warn'); return; }

    const bank = _getSetting('donhang.tt_ngan_hang', '');
    const acc  = _getSetting('donhang.tt_so_tk', '');
    const name = _getSetting('donhang.tt_ten_tk', '');
    if (!bank || !acc) { showToast && showToast('Chưa có tài khoản nhận tiền, vào tab Cài đặt để nhập', 'warn'); return; }

    const amt  = Math.round(Number(data.so_tien) || 0);
    const ndck = data.noi_dung_ck;
    const qrUrl = 'https://img.vietqr.io/image/' + encodeURIComponent(bank) + '-' + encodeURIComponent(acc)
                + '-compact2.png?amount=' + amt + '&addInfo=' + encodeURIComponent(ndck)
                + '&accountName=' + encodeURIComponent(name);

    document.getElementById('dh-qr-img').src = qrUrl;
    document.getElementById('dh-qr-amt').textContent = _dhVND(amt) + 'đ';
    document.getElementById('dh-qr-ndck').textContent = ndck;
    document.getElementById('dh-qr-bank').textContent = String(bank).toUpperCase() + ' · ' + acc;
    document.getElementById('dh-qr-name').textContent = name || '--';
    window._dhQRDonId = donId;
    document.getElementById('dh-qr-overlay').style.display = 'flex';
  } catch(e){ showToast && showToast('Lỗi: '+(e.message||e), 'error'); }
};
window.dhQRClose = function(){ const o = document.getElementById('dh-qr-overlay'); if (o) o.style.display = 'none'; };

// Xác nhận đã nhận tiền (thủ công; SePay tự xác nhận riêng)
window.dhQLXacNhanTT = async function(){
  const donId = window._dhQRDonId;
  if (!donId) return;
  const btn = event && event.target;
  if (btn) { btn.disabled = true; btn.textContent = 'Đang xác nhận...'; }
  try {
    const { error } = await supa.rpc('dh_fn_xac_nhan_tt', { p_don_id: donId });
    if (error) throw error;
    showToast && showToast('Đã xác nhận thanh toán', 'success');
    dhQRClose();
    dhQLDetail(donId);
    dhQLLoadDon();
  } catch(e){ showToast && showToast('Lỗi: '+(e.message||e), 'error'); }
  finally { if (btn) { btn.disabled = false; btn.textContent = 'Xác nhận đã nhận tiền'; } }
};
