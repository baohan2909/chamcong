/* ═══════════════════════════════════════════════════════════════════════════
 *  NÓN SƠN — BÀN GIAO CA · QUẢN LÝ  [v19.5] khung quản trị
 *
 *  6 tab: Sự vụ · Timeline · Thống kê · AI Báo cáo · In ấn · Mục kiểm tra (js/admin/10-mucbangiao.js)
 *  Máy tính: bảng gọn (.nsq-ds) + khung chi tiết bên phải (.nsq-doi) để xử lý liên tục, không mở/đóng hộp.
 *  Điện thoại: cùng HTML, mỗi dòng thành một thẻ gọn; chi tiết mở trong hộp #bgql-svd-modal.
 *  Mảnh dùng chung với màn cửa hàng (dòng sự vụ, dòng biên bản, đếm hạn) ở js/pages/06-bangiao.js.
 *  Máy chủ: fn_su_vu_list, fn_su_vu_detail, fn_su_vu_phan_hoi, fn_su_vu_dong, fn_su_vu_huy, fn_su_vu_delete(_bulk),
 *           fn_ban_giao_timeline_ql, fn_bg_xac_nhan(_status), fn_bg_thong_ke_ch, fn_report_*, fn_digest_*
 * ═══════════════════════════════════════════════════════════════════════════ */

let bgqlSub = 'suvu';
let bgqlSuVuCache = null;
let bgqlSuVuFilter = { trang_thai:[], muc_do:'all', khu_vuc:'all', nguoi_xu_ly:'all', muc_con:[], q:'' };
let bgqlDanhMucTS = null;          // danh mục tài sản — cho lọc hạng mục 2 cấp
let bgqlHmExpanded = {};           // {key:true} nhóm đang xổ con
let bgqlSuVuSort = 'gap';          // gap (việc gấp trước) | muc_do | cua_hang | thoi_gian
let bgqlSvTimeRange = 'all';       // all|today|7d|30d|custom
let bgqlSvCustomFrom = null, bgqlSvCustomTo = null;
let bgqlSvMo = null;               // sự vụ đang mở ở khung phải (máy tính) / hộp (điện thoại)
let bgqlSvThuTu = [];              // id theo đúng thứ tự đang hiện → nút Trước/Sau
const BGQL_MOI_LAN = 80;           // số dòng vẽ mỗi lần (hệ thống có hàng nghìn sự vụ/biên bản)
let bgqlSvHien = BGQL_MOI_LAN;
let bgqlLocDangMo = false;         // điện thoại: đang xổ các ô lọc
const bgqlCtNho = {};              // id → kết quả fn_su_vu_detail
let bgqlTimelineFilter = { q:'', khu_vuc:'all' };
let bgqlTLSort = 'moi';            // moi | cu | suvu
let bgqlTimelineCache = null;
let bgqlStatsRange = 'today';      // today | day | week | month | all | custom

// ═════════════════════════════════════════════════════════════════════════
//  ENTRY
// ═════════════════════════════════════════════════════════════════════════
function bgqlInitPage(){
  bgqlApQuyenTab();
  const moTab = window._bgqlMoTab; window._bgqlMoTab = null;   // [v19] mở thẳng một tab (mucBGOpen)
  if (moTab) { bgqlSwitchSub(moTab); return; }
  // [v13.27] Giữ tab + cache khi user switch tab về rồi quay lại
  if ((bgqlSuVuCache !== null || bgqlSub === 'muc') && document.getElementById('bgql-sub-suvu')) { bgqlSwitchSub(bgqlSub || 'suvu'); return; }
  bgqlSub = 'suvu';
  bgqlSuVuCache = null;
  bgqlTimelineCache = null;
  bgqlSwitchSub(bgqlChiCoMuc() ? 'muc' : 'suvu');
}
// [v19] Tab "Mục kiểm tra" theo ĐÚNG quyền của ô "Mục kiểm tra bàn giao" trên trang chủ.
//   Người chỉ có quyền mục kiểm tra (không có quyền Bàn giao quản lý) → chỉ thấy tab đó.
function bgqlCoQuyen(quyen, roles){ return typeof _hubItemVisible === 'function' && _hubItemVisible({ roles: roles, quyen: quyen }); }
function bgqlChiCoMuc(){ return bgqlCoQuyen('bangiao.muckiemtra', ['QLNS']) && !bgqlCoQuyen('bangiao.quanly', ['QLNS','QLBH']); }
// [v19] AI Báo cáo: máy chủ chỉ cho ADMIN → người khác không thấy tab (trước: bấm vào mới báo "Tính năng dành cho ADMIN")
function bgqlDungAI(){ return typeof SESSION !== 'undefined' && !!SESSION && SESSION.vaiTro === 'ADMIN'; }
function bgqlLaQL(){ return typeof SESSION !== 'undefined' && !!SESSION && ['ADMIN','QLNS','QLBH'].includes(SESSION.vaiTro); }   // được thao tác hàng loạt
function bgqlChiXem(){ return typeof _laCuaHang === 'function' && _laCuaHang(); }   // [v18.28] tài khoản cửa hàng chỉ XEM sự vụ
function bgqlApQuyenTab(){
  const chiMuc = bgqlChiCoMuc();
  ['suvu','timeline','stats','aibc','print'].forEach(s => { const t = document.getElementById('bgql-subtab-'+s); if (t) t.style.display = (chiMuc || (s === 'aibc' && !bgqlDungAI())) ? 'none' : ''; });
  const m = document.getElementById('bgql-subtab-muc'); if (m) m.style.display = bgqlCoQuyen('bangiao.muckiemtra', ['QLNS']) ? '' : 'none';
}
window.bgqlInitPage = bgqlInitPage;

function bgqlSwitchSub(sub){
  bgqlSub = sub;
  if (sub !== 'suvu') { bgqlForceExitMultiSelect(); bgqlStopSvTimer(); }   // thanh chọn nhiều và đồng hồ hạn không treo sang tab khác
  ['suvu','timeline','stats','aibc','print','muc'].forEach(s => {
    const tab = document.getElementById('bgql-subtab-'+s);
    const body = document.getElementById('bgql-sub-'+s);
    if (tab) tab.classList.toggle('active', s===sub);
    if (body) body.style.display = s===sub ? '' : 'none';
  });
  if (sub==='suvu') bgqlLoadSuVu();
  if (sub==='timeline') bgqlLoadTimeline();
  if (sub==='stats') bgqlLoadStats();
  if (sub==='aibc') bgqlLoadAiBaoCao();
  if (sub==='print') bgqlLoadPrint();
  if (sub==='muc' && typeof mucBGLoad === 'function') mucBGLoad();
}
window.bgqlSwitchSub = bgqlSwitchSub;

// ─── Mảnh nhỏ dùng trong cả 6 tab ───
const _bgqlOpt = (v, cur, l) => `<option value="${escHtml(v)}"${String(cur)===String(v)?' selected':''}>${escHtml(l)}</option>`;
const _bgqlKV = k => String(k||'').replace(/^Khu vực\s+/i,'');   // "Khu vực Đông Nam Bộ" → "Đông Nam Bộ"
const BGQL_IC = {
  tai: _bgSvg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  loc: _bgSvg('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  chonNhieu: _bgSvg('<path d="M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M4 20l1.500 1.500L8 19M12 6h8M12 13h8M12 20h8"/>'),
  tich: _bgSvg('<path d="M20 6L9 17l-5-5"/>'),
  trai: _bgSvg('<path d="M15 6l-6 6 6 6"/>'), phai: _bgSvg('<path d="M9 6l6 6-6 6"/>'),
  sap: _bgSvg('<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>'), in: _bgSvg('<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>')
};
// Đầu cột bấm được để sắp xếp
function bgqlCotSap(ten, khoa, dang, ham, lop){ return `<button type="button" class="bgn-sap${dang===khoa?' on':''}${lop?' '+lop:''}" onclick="${ham}('${khoa}')">${ten}${BGQL_IC.sap}</button>`; }
function bgqlChanHtml(hien, tong, ham){
  return tong > hien ? `<div class="nsq-chan"><span>Đang hiện <b>${hien.toLocaleString('vi-VN')}</b> / ${tong.toLocaleString('vi-VN')}</span><button class="nsq-nut" onclick="${ham}()">Xem thêm</button></div>` : '';
}
function bgqlTB(n, ngay){ return ngay > 1 ? 'TB ' + nsGio(n/ngay) + ' / ngày' : ''; }   // số trung bình mỗi ngày của kỳ
function bgqlSoNgay(tu, den){ const a = new Date(tu+'T00:00:00'), b = new Date(den+'T00:00:00'); return Math.max(1, Math.round((b-a)/86400000) + 1); }

// ═════════════════════════════════════════════════════════════════════════
//  TAB 1: SỰ VỤ
// ═════════════════════════════════════════════════════════════════════════
async function bgqlLoadSuVu(){
  const list = document.getElementById('bgql-suvu-list');
  if (!bgqlSuVuCache) list.innerHTML = '<div class="ns-empty">Đang tải...</div>';   // [v19] đã có dữ liệu thì giữ tới khi có bản mới
  try {
    const { data, error } = await supa.rpc('fn_su_vu_list', { p_ma_ch: null, p_limit: 1000000, p_offset: 0 });
    if (error) throw error;
    bgqlSuVuCache = data || [];
    // [v13.71] Nạp danh mục tài sản 1 lần (cho lọc hạng mục 2 cấp)
    if (!bgqlDanhMucTS) {
      try { const { data: dm } = await supa.rpc('fn_get_danh_muc_tai_san'); bgqlDanhMucTS = dm || []; }
      catch(e){ bgqlDanhMucTS = []; }
    }
    bgqlRenderSuVuFilters();
    bgqlRenderSuVuList();
  } catch(e){
    list.innerHTML = nsLoiHtml(e.message, 'bgqlLoadSuVu()');
  }
}

const BGQL_DONG = ['DA_XU_LY_XONG','HOAN_TAT','HUY'];          // không còn việc cho người xử lý
const bgqlDangMo = s => !['HOAN_TAT','HUY'].includes(s.trang_thai);
// [v17.43] Sự vụ "trễ" = CÒN CẦN XỬ LÝ (loại Chờ CH xác nhận/Hoàn tất/Hủy) + có hạn + đã quá hạn
function bgqlLaTre(s){ return !!s && !BGQL_DONG.includes(s.trang_thai) && !!s.deadline_xu_ly && new Date(s.deadline_xu_ly).getTime() < Date.now(); }

// Dải số trên bảng — mỗi ô là một bộ lọc tình trạng (bấm được nhiều ô cùng lúc)
function bgqlRenderSvSo(){
  const box = document.getElementById('bgql-sv-so'); if (!box) return;
  const nen = bgqlGetFilteredSuVu({ skipStatus:true, includeHuy:true });
  const co = nen.filter(s => s.trang_thai !== 'HUY');
  const dem = o => nen.filter(s => bgqlMatchStatusOpt(s, o)).length;
  const sel = bgqlSuVuFilter.trang_thai;
  const moc = co.map(s => s.created_at ? new Date(s.created_at).getTime() : NaN).filter(x => !isNaN(x));
  const r = bgqlSvKhoang();
  const tu = r.from ? r.from.getTime() : (moc.length ? moc.reduce((a,b)=>Math.min(a,b)) : Date.now());
  const ngay = Math.max(1, Math.floor((((r.to ? r.to.getTime() : Date.now())) - tu) / 86400000) + 1);
  const dang = nen.filter(s => bgqlMatchStatusOpt(s,'dang_xu_ly'));
  const khan = dang.filter(s => s.muc_do==='KHAN_CAP').length;
  const tre = nen.filter(bgqlLaTre);
  const treMax = tre.reduce((m,s) => Math.max(m, Date.now() - new Date(s.deadline_xu_ly).getTime()), 0) / 86400000;
  const xong = nen.filter(s => s.trang_thai==='HOAN_TAT' && s.thoi_gian_dong && s.created_at);
  const tbXong = xong.length ? xong.reduce((t,s) => t + Math.max(0, new Date(s.thoi_gian_dong) - new Date(s.created_at)), 0) / xong.length / 86400000 : null;
  const o = (k, ten, so, phu, mau) => `<button type="button" class="${mau||''}${(k ? sel.includes(k) : !sel.length)?' on':''}" aria-pressed="${k ? sel.includes(k) : !sel.length}" onclick="bgqlToggleStatusOpt('${k}')"><span>${ten}</span><b>${so.toLocaleString('vi-VN')}</b><small>${phu||'&nbsp;'}</small></button>`;
  box.innerHTML = `<div class="nsq-so-dai bgn-dai">
    ${o('', 'Tất cả', co.length, bgqlTB(co.length, ngay))}
    ${o('dang_xu_ly', 'Đang xử lý', dang.length, khan ? khan + ' khẩn cấp' : '')}
    ${o('tre', 'Quá hạn', tre.length, tre.length ? 'Lâu nhất ' + nsGio(treMax) + ' ngày' : '', tre.length ? 'loi' : '')}
    ${o('cho_ch_xac_nhan', 'Chờ xác nhận', dem('cho_ch_xac_nhan'), '', '')}
    ${o('hoan_tat', 'Hoàn tất', dem('hoan_tat'), tbXong !== null ? 'Xử lý TB ' + nsGio(tbXong) + ' ngày' : '')}
    ${o('huy', 'Đã hủy', dem('huy'), '')}
  </div>`;
}

function bgqlRenderSuVuFilters(){
  const cont = document.getElementById('bgql-suvu-filters'); if (!cont) return;
  const f = bgqlSuVuFilter;
  const co = (bgqlSuVuCache || []).filter(s => s.trang_thai !== 'HUY');
  const khuVucs = [...new Set(co.map(s => s.khu_vuc).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const xlList = [...new Map(co.filter(s=>s.nguoi_xu_ly_ma).map(s=>[s.nguoi_xu_ly_ma, s.nguoi_xu_ly_ten||s.nguoi_xu_ly_ma])).entries()].sort((a,b)=>(a[1]||'').localeCompare(b[1]||'','vi'));
  const soLoc = [f.khu_vuc!=='all', f.muc_do!=='all', f.muc_con.length>0, bgqlSvTimeRange!=='all', f.nguoi_xu_ly!=='all'].filter(Boolean).length;
  const o = _bgqlOpt;
  cont.innerHTML = `<div class="nsq-cu bgn-cu">
    <input type="search" class="nsh-o tim" id="bgql-sv-tim" aria-label="Tìm sự vụ" placeholder="Tìm cửa hàng, hạng mục, nội dung…" value="${escHtml(f.q)}" oninput="bgqlSvTim(this.value)">
    <button class="nsh-nut phu nho bgn-dt" aria-expanded="${bgqlLocDangMo}" onclick="bgqlLocMo()">${BGQL_IC.loc}Bộ lọc${soLoc?`<i class="bgql-nhom-badge">${soLoc}</i>`:''}</button>
    ${bgqlLaQL() ? `<button class="nsh-nut phu nho bgn-dt${bgqlMultiSelectMode?' dang':''}" onclick="bgqlToggleMultiSelect()">${BGQL_IC.chonNhieu}${bgqlMultiSelectMode?'Thôi chọn':'Chọn nhiều'}</button>` : ''}
    <div class="bgn-loc-o${bgqlLocDangMo?' mo':''}">
      ${khuVucs.length>1 ? `<select class="nsh-o" aria-label="Khu vực" onchange="bgqlSetFilterDD('khu_vuc', this.value)">${o('all',f.khu_vuc,'Mọi khu vực')}${khuVucs.map(k=>o(k,f.khu_vuc,_bgqlKV(k))).join('')}</select>` : ''}
      <select class="nsh-o" aria-label="Mức độ" onchange="bgqlSetFilterDD('muc_do', this.value)">${o('all',f.muc_do,'Mọi mức độ')}${o('KHAN_CAP',f.muc_do,'Khẩn cấp')}${o('QUAN_TRONG',f.muc_do,'Quan trọng')}${o('CAN_THIET',f.muc_do,'Cần thiết')}</select>
      <button class="nsh-o bgn-mo" id="bgql-nhom-toggle" aria-expanded="false" onclick="bgqlToggleNhomPanel()"><span>Hạng mục</span><i class="bgql-nhom-badge" id="bgql-nhom-badge"${f.muc_con.length?'':' style="display:none"'}>${f.muc_con.length||''}</i></button>
      <select class="nsh-o" aria-label="Thời gian gửi" onchange="bgqlSetSvTime(this.value)">${o('all',bgqlSvTimeRange,'Mọi lúc')}${o('today',bgqlSvTimeRange,'Hôm nay')}${o('7d',bgqlSvTimeRange,'7 ngày qua')}${o('30d',bgqlSvTimeRange,'30 ngày qua')}${o('custom',bgqlSvTimeRange,'Khoảng ngày')}</select>
      ${xlList.length ? `<select class="nsh-o" aria-label="Người xử lý" onchange="bgqlSetFilterDD('nguoi_xu_ly', this.value)">${o('all',f.nguoi_xu_ly,'Mọi người xử lý')}${xlList.map(([ma,ten])=>o(ma,f.nguoi_xu_ly,ten)).join('')}</select>` : ''}
      <select class="nsh-o bgn-dt" aria-label="Sắp xếp" onchange="bgqlSetSort(this.value)">${o('gap',bgqlSuVuSort,'Việc gấp trước')}${o('muc_do',bgqlSuVuSort,'Theo mức độ')}${o('cua_hang',bgqlSuVuSort,'Theo khu vực')}${o('thoi_gian',bgqlSuVuSort,'Mới gửi trước')}</select>
      ${bgqlSvTimeRange==='custom' ? `<input type="date" class="nsh-o" aria-label="Từ ngày" value="${bgqlSvCustomFrom||''}" onchange="bgqlSetSvCustomFrom(this.value)"><input type="date" class="nsh-o" aria-label="Đến ngày" value="${bgqlSvCustomTo||''}" onchange="bgqlSetSvCustomTo(this.value)">` : ''}
    </div>
    <button class="nsh-nut phu nho day bgn-xuat" title="Xuất Excel" aria-label="Xuất Excel" onclick="bgqlExportSuVu()">${BGQL_IC.tai}<span>Xuất Excel</span></button>
    <div class="bgn-bang cay" id="bgql-nhom-panel" style="display:none"></div>
  </div>`;
}
window.bgqlLocMo = function(){ bgqlLocDangMo = !bgqlLocDangMo; bgqlRenderSuVuFilters(); };

// Đổi bộ lọc: về đầu danh sách, vẽ lại ô lọc + danh sách
function bgqlSvLocLai(){ bgqlSvHien = BGQL_MOI_LAN; bgqlRenderSuVuFilters(); bgqlRenderSuVuList(); }
window.bgqlSetFilterDD = function(key, value){ bgqlSuVuFilter[key] = value || 'all'; bgqlSvLocLai(); };
let _bgqlTimHen = null;
window.bgqlSvTim = function(v){   // gõ là lọc ngay, không mất con trỏ
  bgqlSuVuFilter.q = v; clearTimeout(_bgqlTimHen);
  _bgqlTimHen = setTimeout(() => { bgqlSvHien = BGQL_MOI_LAN; bgqlRenderSuVuList(); }, 160);
};
window.bgqlSetSvTime = function(v){
  bgqlSvTimeRange = v || 'all';
  if (v === 'custom' && (!bgqlSvCustomFrom || !bgqlSvCustomTo)) { bgqlRenderSuVuFilters(); return; }
  bgqlSvLocLai();
};
window.bgqlSetSvCustomFrom = function(v){ bgqlSvCustomFrom = v; if (bgqlSvCustomTo) bgqlRenderSuVuList(); };
window.bgqlSetSvCustomTo = function(v){ bgqlSvCustomTo = v; if (bgqlSvCustomFrom) bgqlRenderSuVuList(); };
window.bgqlSetSort = function(v){ bgqlSuVuSort = v || 'gap'; bgqlRenderSuVuList(); };

// [v17.45] Khớp 1 lựa chọn trạng thái — dùng cho chọn nhiều
function bgqlMatchStatusOpt(s, opt){
  switch(opt){
    case 'tre': return bgqlLaTre(s);
    case 'dang_xu_ly': return ['MOI_TAO','DA_TIEP_NHAN','DANG_XU_LY','DA_PHAN_HOI'].includes(s.trang_thai);
    case 'cho_ch_xac_nhan': return s.trang_thai === 'DA_XU_LY_XONG';
    case 'hoan_tat': return s.trang_thai === 'HOAN_TAT';
    case 'huy': return s.trang_thai === 'HUY';
    default: return true;
  }
}
window.bgqlToggleStatusOpt = function(v){
  const a = bgqlSuVuFilter.trang_thai, i = a.indexOf(v);
  if (!v) a.length = 0; else if (i >= 0) a.splice(i,1); else a.push(v);
  bgqlSvHien = BGQL_MOI_LAN;
  bgqlRenderSuVuList();
};
function bgqlSvKhoang(){
  const now = new Date(), lui = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  let from = null, to = null;
  if (bgqlSvTimeRange === 'today') from = lui(0);
  else if (bgqlSvTimeRange === '7d') from = lui(7);
  else if (bgqlSvTimeRange === '30d') from = lui(30);
  else if (bgqlSvTimeRange === 'custom') {
    if (bgqlSvCustomFrom) from = new Date(bgqlSvCustomFrom + 'T00:00:00');
    if (bgqlSvCustomTo) to = new Date(bgqlSvCustomTo + 'T23:59:59');
    if (from && to && from > to) { from = new Date(bgqlSvCustomTo + 'T00:00:00'); to = new Date(bgqlSvCustomFrom + 'T23:59:59'); }   // chọn ngược thì đổi chỗ, vẫn đủ trọn ngày cuối
  }
  return { from, to };
}
function bgqlGetFilteredSuVu(opts){
  opts = opts || {};
  const f = bgqlSuVuFilter, tt = opts.skipStatus ? [] : f.trang_thai;
  // [v17.49] Ẩn ĐÃ HỦY mặc định; chỉ hiện khi chọn ô "Đã hủy" (hoặc khi đếm số includeHuy)
  const hienHuy = opts.includeHuy || tt.includes('huy');
  const { from, to } = bgqlSvKhoang(), q = (f.q||'').trim();
  return (bgqlSuVuCache || []).filter(s => {
    if (!hienHuy && s.trang_thai === 'HUY') return false;
    if (tt.length && !tt.some(o => bgqlMatchStatusOpt(s, o))) return false;
    if (f.muc_do !== 'all' && s.muc_do !== f.muc_do) return false;
    if (f.khu_vuc !== 'all' && s.khu_vuc !== f.khu_vuc) return false;
    if (f.nguoi_xu_ly !== 'all' && (s.nguoi_xu_ly_ma||'') !== f.nguoi_xu_ly) return false;
    if (from && new Date(s.created_at) < from) return false;
    if (to && new Date(s.created_at) > to) return false;
    if (q && ![s.ten_ch_snapshot, s.ma_ch, s.khu_vuc, s.tieu_de, s.mo_ta, s.ma_sv, s.nguoi_xu_ly_ten, s.nguoi_tao_ten].filter(Boolean).join(' ').nsCo(q)) return false;
    return bgqlSvMatchNhom(s);
  });
}

const BGQL_MD_TT = { KHAN_CAP:0, QUAN_TRONG:1, CAN_THIET:2 };
// Nhóm của một dòng theo cách sắp đang chọn → [thứ tự, tên nhóm, màu]
function bgqlSvNhom(s){
  if (bgqlSuVuSort === 'cua_hang') return [s.khu_vuc||'~', _bgqlKV(s.khu_vuc)||'Chưa rõ khu vực', ''];
  if (bgqlSuVuSort === 'thoi_gian') { const d = s.created_at ? nsNgayVN(new Date(s.created_at)) : ''; return [d, bgqlFmtDayVN(d)||'Chưa rõ ngày', '']; }
  if (s.trang_thai === 'HUY') return [9, 'Đã hủy', ''];
  if (s.trang_thai === 'HOAN_TAT') return [8, 'Hoàn tất', ''];
  if (s.trang_thai === 'DA_XU_LY_XONG') return [7, 'Chờ cửa hàng xác nhận', ''];
  if (bgqlSuVuSort === 'muc_do') return [BGQL_MD_TT[s.muc_do] ?? 3, { KHAN_CAP:'Khẩn cấp', QUAN_TRONG:'Quan trọng', CAN_THIET:'Cần thiết' }[s.muc_do] || 'Chưa phân mức', s.muc_do==='KHAN_CAP'?'loi':''];
  if (!s.deadline_xu_ly) return [4, 'Chưa đặt hạn', ''];
  const con = new Date(s.deadline_xu_ly).getTime() - Date.now();
  return con < 0 ? [1, 'Quá hạn', 'loi'] : con < 86400000 ? [2, 'Sắp đến hạn', 'cho'] : [3, 'Còn hạn', ''];
}
function bgqlSvSap(arr){
  const moi = (a,b) => new Date(b.created_at) - new Date(a.created_at);
  const han = s => s.deadline_xu_ly ? new Date(s.deadline_xu_ly).getTime() : Infinity;
  const ss = (x,y) => x < y ? -1 : x > y ? 1 : 0;
  return arr.map(s => ({ s, n: bgqlSvNhom(s) })).sort((a,b) => {
    if (bgqlSuVuSort === 'thoi_gian') return moi(a.s,b.s);
    if (bgqlSuVuSort === 'cua_hang') return String(a.n[1]).localeCompare(String(b.n[1]),'vi') || (a.s.ten_ch_snapshot||a.s.ma_ch||'').localeCompare(b.s.ten_ch_snapshot||b.s.ma_ch||'','vi') || moi(a.s,b.s);
    return ss(a.n[0],b.n[0]) || (a.n[0] < 7 ? ss(han(a.s),han(b.s)) : 0) || (BGQL_MD_TT[a.s.muc_do] ?? 9) - (BGQL_MD_TT[b.s.muc_do] ?? 9) || moi(a.s,b.s);
  });
}

// Nút việc của một dòng (máy tính: chữ + hình nhỏ ở cột cuối; điện thoại: hai nút ngang)
function bgqlSvViecHtml(s){
  if (bgqlChiXem() || !bgqlDangMo(s)) return '';
  const n = (lop, ham, ten, hinh) => `<button class="nsq-nut ${lop}"${hinh?` title="${ten}"`:''} onclick="event.stopPropagation();${ham}">${hinh||''}<span>${ten}</span></button>`;
  if (s.trang_thai === 'MOI_TAO') return n('hinh do', `bgqlHuy('${s.id}')`, 'Hủy', BG_IC.x) + n('chinh', `bgqlOpenPhanHoi('${s.id}')`, 'Xử lý');
  if (s.trang_thai === 'DA_XU_LY_XONG') return n('chinh', `bgqlHoanTat('${s.id}')`, 'Hoàn tất');
  return n('hinh', `bgqlHoanTat('${s.id}')`, 'Hoàn tất', BGQL_IC.tich) + n('', `bgqlOpenPhanHoi('${s.id}')`, 'Phản hồi');
}

function bgqlRenderSuVuList(){
  const list = document.getElementById('bgql-suvu-list'); if (!list) return;
  bgqlRenderSvSo();
  const ql = bgqlLaQL(), tat = bgqlSvSap(bgqlGetFilteredSuVu());
  bgqlSvThuTu = tat.map(x => x.s.id);
  const coId = new Set(bgqlSvThuTu);
  bgqlSelectedIds = new Set([...bgqlSelectedIds].filter(id => coId.has(id)));   // chỉ giữ dòng còn hiện sau bộ lọc
  if (!tat.length){
    list.innerHTML = '<div class="nsq-ds"><div class="nsh-trong">Không có sự vụ phù hợp.</div></div>';
  } else {
    const demNhom = {}; tat.forEach(x => { const d = demNhom[x.n[1]] = demNhom[x.n[1]] || [0,0]; d[0]++; if (x.s.muc_do==='KHAN_CAP') d[1]++; });
    let nhom = null;
    const dong = tat.slice(0, bgqlSvHien).map(({ s, n }) => {
      let h = '';
      if (n[1] !== nhom) { nhom = n[1]; const d = demNhom[nhom]; h = `<div class="nsq-nhom ${n[2]}">${escHtml(nhom)}<span>${d[0].toLocaleString('vi-VN')} sự vụ${d[1] && !['Khẩn cấp','Hoàn tất','Đã hủy'].includes(nhom) ? ` · ${d[1]} khẩn cấp` : ''}</span></div>`; }
      return h + bgSvDongHtml(s, { chon: ql ? bgqlSelectedIds.has(s.id) : null, hamChon:'bgqlToggleSelect', mo:`bgqlSvBam('${s.id}')`, viec: bgqlSvViecHtml(s), on: s.id === bgqlSvMo });
    }).join('');
    const c = (ten, k, l) => bgqlCotSap(ten, k, bgqlSuVuSort, 'bgqlSetSort', l);
    list.innerHTML = `<div class="nsq-ds bgn-bsv${ql?' co-chon':''}">
      <div class="nsq-dau">${ql?`<label class="bgn-o"><input type="checkbox" aria-label="Chọn tất cả" onchange="bgqlSelectAll()"></label>`:''}<span>${c('Mức độ','muc_do')}</span><span>${c('Cửa hàng','cua_hang')}</span><span>Hạng mục, nội dung</span><span>${c('Ngày gửi','thoi_gian')}</span><span>Người xử lý</span><span>${c('Tình trạng','gap')}</span><span></span></div>
      ${dong}${bgqlChanHtml(Math.min(bgqlSvHien, tat.length), tat.length, 'bgqlSvXemThem')}
    </div>`;
  }
  if (bgqlSvMo && !(bgqlSuVuCache||[]).some(s => s.id === bgqlSvMo)) bgqlSvDongCt();
  bgqlRenderMultiSelectBar();
  bgSuVuStartTimer();
}
window.bgqlSvXemThem = function(){ bgqlSvHien += BGQL_MOI_LAN; bgqlRenderSuVuList(); };
function bgqlStopSvTimer(){ bgSuVuStopTimer(); }

// Bấm vào dòng: đang chọn nhiều (điện thoại) → đánh dấu; còn lại → mở chi tiết
window.bgqlSvBam = function(id){ if (bgqlMultiSelectMode) bgqlToggleSelect(id); else bgqlOpenSuVuDetail(id); };

// ═════════════════════════════════════════════════════════════════════════
//  CHI TIẾT SỰ VỤ — máy tính: khung bên phải danh sách · điện thoại và các tab khác: hộp #bgql-svd-modal
// ═════════════════════════════════════════════════════════════════════════
function bgqlSvTim1(id){ return (bgqlSuVuCache||[]).find(s => s.id === id) || (bgqlCtNho[id] && bgqlCtNho[id].su_vu) || null; }
function bgqlCoKhung(){ return bgMayTinh() && bgqlSub === 'suvu' && !!document.querySelector('#page-bangiao-ql.active'); }

window.bgqlOpenSuVuDetail = async function(id, truong){
  const khung = bgqlCoKhung(), sv = bgqlSvTim1(id);
  bgqlSvMo = khung ? id : null;
  if (khung) bgqlCtVe(id, truong);
  else { bgqlHopMo('Chi tiết sự vụ', sv ? bgqlCtThanHtml(sv, false) : '<div class="ns-empty">Đang tải chi tiết...</div>', sv ? bgqlCtNutHtml(sv, false) : '', id); }
  try {
    const { data, error } = await supa.rpc('fn_su_vu_detail', { p_id: id });
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.error) || 'Không tải được');
    bgqlCtNho[id] = data;
    const hop = document.querySelector('#bgql-svd-modal[data-sv="'+id+'"]');
    if (khung ? bgqlSvMo !== id : !hop) return;      // đã chuyển sang sự vụ khác
    if (!khung && !sv) { bgqlHopMo('Chi tiết sự vụ', bgqlCtThanHtml(data.su_vu, false), bgqlCtNutHtml(data.su_vu, false), id); return; }
    const goc = khung ? document.getElementById('bgql-sv-ct') : hop;
    const dat = (lop, h) => { const e = goc && goc.querySelector(lop); if (e) e.innerHTML = h; };
    dat('.bgn-ct-anh', bgqlCtAnhHtml(data.anh_su_vu, 'Ảnh cửa hàng gửi')); dat('.bgn-ct-anhph', bgqlCtAnhHtml(data.anh_phan_hoi, 'Ảnh phản hồi')); dat('.bgn-ct-goc', bgqlCtGocHtml(data));   // chỉ thay phần có thêm, không đụng ô đang gõ
  } catch(e){
    if (!sv && !khung) document.getElementById('bgql-svd-body').innerHTML = `<div class="nsh-bao loi">Lỗi: ${escHtml(e.message)}</div>`;
    else if (!khung || bgqlSvMo === id) { const e2 = document.querySelector((khung?'#bgql-sv-ct':'#bgql-svd-modal')+' .bgn-ct-goc'); if (e2) e2.innerHTML = `<div class="nsh-bao loi">Chưa tải được ảnh và biên bản gốc: ${escHtml(e.message)}</div>`; }
  }
};
function bgqlHopMo(ten, than, chan, id){   // hộp dùng chung: chi tiết sự vụ · cửa hàng hay có vấn đề · lịch sử thiết bị · cấu hình AI
  const m = document.getElementById('bgql-svd-modal'), c = document.getElementById('bgql-svd-chan'); if (!m) return null;
  m.setAttribute('data-sv', id||'');
  document.getElementById('bgql-svd-title').textContent = ten;
  const b = document.getElementById('bgql-svd-body'); b.innerHTML = than; b.scrollTop = 0;
  c.innerHTML = chan||''; c.style.display = chan ? '' : 'none';
  m.style.display = ''; document.body.style.overflow = 'hidden';
  return b;
}
window.bgqlCloseSuVuDetail = function(){
  const m = document.getElementById('bgql-svd-modal'); if (m) { m.style.display = 'none'; m.removeAttribute('data-sv'); }
  document.body.style.overflow = '';
};

function bgqlCtVe(id, truong){
  const k = document.getElementById('bgql-sv-khung'), ct = document.getElementById('bgql-sv-ct'), s = bgqlSvTim1(id);
  if (!k || !ct || !s) return;
  const i = bgqlSvThuTu.indexOf(id), nut = (d, ten, ic) => `<button class="nsq-nut hinh" title="${ten}" aria-label="${ten}" onclick="bgqlSvBuoc(${d})"${i<0 || !bgqlSvThuTu[i+d] ? ' disabled' : ''}>${ic}</button>`;
  k.classList.add('nsq-doi'); ct.style.display = ''; bgqlCtCao();
  ct.innerHTML = `<div class="bgn-ct-dau"><div class="nsq-ten"><b>${escHtml(s.ten_ch_snapshot||s.ma_ch||'?')}</b><span>${escHtml([_bgqlKV(s.khu_vuc), s.ma_ch, s.ma_sv].filter(Boolean).join(' · '))}</span></div>${nut(-1,'Sự vụ trước',BG_IC.len)}${nut(1,'Sự vụ sau',BG_IC.haxuong)}<button class="nsq-nut hinh" title="Đóng" aria-label="Đóng" onclick="bgqlSvDongCt()">${BG_IC.x}</button></div>
    <div class="bgn-ct-than">${bgqlCtThanHtml(s, true)}</div>${(h => h ? `<div class="bgn-ct-chan">${h}</div>` : '')(bgqlCtNutHtml(s, true))}`;
  document.querySelectorAll('#bgql-suvu-list .nsq-dong').forEach(d => d.classList.toggle('on', d.getAttribute('data-id') === id));
  const dong = document.querySelector('#bgql-suvu-list .nsq-dong.on'); if (dong && dong.scrollIntoView) dong.scrollIntoView({ block:'nearest' });
  if (truong) { const o = document.getElementById({ xl:'bgql-ph-xl-search', deadline:'bgql-ph-deadline' }[truong] || 'bgql-ph-noidung'); if (o) { o.scrollIntoView({ block:'nearest' }); o.focus(); } }
}
// Khung chi tiết luôn vừa khít phần màn còn lại → nút ở chân khung lúc nào cũng thấy
function bgqlCtCao(){
  const k = document.getElementById('bgql-sv-khung'); if (!bgqlSvMo || !k || !k.classList.contains('nsq-doi')) return;
  k.style.setProperty('--ct-cao', Math.max(360, window.innerHeight - Math.max(20, k.getBoundingClientRect().top) - 20) + 'px');
}
document.addEventListener('scroll', bgqlCtCao, { passive:true, capture:true }); window.addEventListener('resize', bgqlCtCao);
window.bgqlSvDongCt = function(){
  bgqlSvMo = null;
  const k = document.getElementById('bgql-sv-khung'), ct = document.getElementById('bgql-sv-ct');
  if (k) k.classList.remove('nsq-doi'); if (ct) { ct.style.display = 'none'; ct.innerHTML = ''; }
  document.querySelectorAll('#bgql-suvu-list .nsq-dong.on').forEach(d => d.classList.remove('on'));
};
window.bgqlSvBuoc = function(d){
  const i = bgqlSvThuTu.indexOf(bgqlSvMo), id = bgqlSvThuTu[i + d]; if (i < 0 || !id) return;
  if (i + d >= bgqlSvHien) { bgqlSvHien += BGQL_MOI_LAN; bgqlRenderSuVuList(); }
  bgqlOpenSuVuDetail(id);
};
// Xử lý xong một sự vụ → tải lại và tự mở sự vụ còn việc kế tiếp
async function bgqlSvXongBuoc(id){
  if (bgqlSub === 'stats') { delete bgqlCtNho[id]; bgqlSuVuCache = null; await bgqlLoadStats(); return; }   // xử lý ngay từ tab Thống kê
  const i = bgqlSvThuTu.indexOf(id);
  const ke = bgqlSvMo === id ? bgqlSvThuTu.slice(i+1).concat(bgqlSvThuTu.slice(0, Math.max(0,i))).find(x => { const s = bgqlSvTim1(x); return s && x !== id && !BGQL_DONG.includes(s.trang_thai); }) : null;
  delete bgqlCtNho[id];
  await bgqlLoadSuVu();
  if (bgqlSvMo === id) { if (ke) bgqlOpenSuVuDetail(ke); else bgqlSvDongCt(); }
}
document.addEventListener('keydown', e => {   // máy tính: ↑ ↓ chuyển sự vụ, Esc đóng khung
  if (!bgqlSvMo || !bgqlCoKhung() || e.ctrlKey || e.metaKey || e.altKey || [...document.querySelectorAll('.nsh-nen')].some(x => x.getClientRects().length)) return;   // đang có hộp nổi thì nhường phím
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName||'') && e.target.type !== 'checkbox') return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bgqlSvBuoc(e.key === 'ArrowDown' ? 1 : -1); }
  else if (e.key === 'Escape') bgqlSvDongCt();
});

const _bgqlGio = t => { if (!t) return ''; const d = new Date(t); return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+' '+pad(d.getHours())+':'+pad(d.getMinutes()); };
function bgqlCtAnhHtml(ds, ten){
  ds = Array.isArray(ds) ? ds : [];
  return ds.length ? `<div class="bgn-muc"><div class="bgn-nhan">${ten} (${ds.length})</div><div class="bgn-anh">${ds.map(u => `<button type="button" aria-label="Xem ảnh" onclick="bgViewImage('${escHtml(u)}')"><img src="${escHtml(u)}" loading="lazy" alt=""></button>`).join('')}</div></div>` : '';
}
function bgqlCtGocHtml(d){
  const bg = d && d.bien_ban; if (!bg) return '';
  const anh = d.anh_bien_ban || [];
  return `<div class="bgn-muc"><div class="bgn-nhan">Biên bản gốc</div>
    <button type="button" class="bgn-goc" onclick="bgqlCloseSuVuDetail(); bgOpenBanGiaoDetail('${bg.id}')">
      <span class="nsh-dong-chu"><b>${escHtml(bgqlFmtDayVN(bg.ngay_ban_giao))} · ${(bg.gio_ban_giao||'').slice(0,5)}</b><span>${escHtml(bg.nguoi_ban_giao_ten||'?')} · ${bgFmtVN(bg.tien_tong||0)} đ · ${anh.length} ảnh</span></span>${BG_IC.mui}
    </button></div>`;
}
function bgqlCtThanHtml(s, khung){
  const mo = bgqlDangMo(s), d = bgqlCtNho[s.id] || null, o = (ten, v) => `<div><dt>${ten}</dt><dd>${v||'–'}</dd></div>`;
  const moc = [];
  if (s.created_at) moc.push({ lbl:'Cửa hàng gửi sự vụ', t:_bgqlGio(s.created_at), who:s.nguoi_tao_ten });
  if (s.thoi_gian_phan_hoi) moc.push({ lbl: s.nguoi_xu_ly_ten ? `Phản hồi và giao cho ${s.nguoi_xu_ly_ten}` : 'Quản lý phản hồi', t:_bgqlGio(s.thoi_gian_phan_hoi), who:s.nguoi_phu_trach_ten });
  if (s.thoi_gian_xu_ly_xong) moc.push({ lbl:'Đã xử lý xong, chờ cửa hàng xác nhận', t:_bgqlGio(s.thoi_gian_xu_ly_xong), who:s.nguoi_xu_ly_ten });
  if (s.thoi_gian_dong) moc.push({ lbl: s.trang_thai==='HUY' ? 'Đã hủy' : 'Hoàn tất', t:_bgqlGio(s.thoi_gian_dong), who:s.nguoi_dong_ten });
  return `<div class="bgn-sv-dau">${bgNhanMucDo(s.muc_do||'CAN_THIET')}${bgNhanTrangThai(s.trang_thai, BG_TEN_TT[s.trang_thai]||s.trang_thai)}<span class="bgn-day"></span>${mo ? bgHanHtml(s.trang_thai==='DA_XU_LY_XONG' ? null : s.deadline_xu_ly) : ''}</div>
    <div class="bgn-sv-ten lon">${escHtml(s.tieu_de||'(không có tiêu đề)')}</div>
    ${s.mo_ta ? `<div class="bgn-sv-mo">${escHtml(s.mo_ta)}</div>` : ''}
    ${s.so_lan_bao_lai > 1 ? `<div class="bgn-sv-lai">Cửa hàng đã báo lại <b>${s.so_lan_bao_lai} lần</b></div>` : ''}
    <dl class="bgn-the">${khung ? '' : o('Cửa hàng', escHtml([s.ten_ch_snapshot||s.ma_ch, _bgqlKV(s.khu_vuc)].filter(Boolean).join(' · ')))}${o('Người gửi', escHtml(s.nguoi_tao_ten||''))}${o('Gửi lúc', _bgqlGio(s.created_at))}${o('Người xử lý', s.nguoi_xu_ly_ten ? escHtml(s.nguoi_xu_ly_ten + (s.nguoi_xu_ly_ch ? ' · ' + s.nguoi_xu_ly_ch : '')) : 'Chưa giao')}${o('Hạn xử lý', _bgqlGio(s.deadline_xu_ly))}${s.ma_sv && !khung ? o('Mã sự vụ', escHtml(s.ma_sv)) : ''}</dl>
    <div class="bgn-ct-anh">${bgqlCtAnhHtml(d ? d.anh_su_vu : s.anh_urls, 'Ảnh cửa hàng gửi')}</div>
    ${s.phan_hoi_xu_ly ? `<div class="bgn-muc"><div class="bgn-nhan">Phản hồi gần nhất${s.nguoi_phu_trach_ten ? ' · ' + escHtml(s.nguoi_phu_trach_ten) : ''}</div><div class="bgn-sv-dap">${escHtml(s.phan_hoi_xu_ly)}</div></div>` : ''}
    <div class="bgn-ct-anhph">${d ? bgqlCtAnhHtml(d.anh_phan_hoi, 'Ảnh phản hồi') : ''}</div>
    ${khung && mo && !bgqlChiXem() ? `<div class="bgn-muc bgn-form"><div class="bgn-nhan">${s.trang_thai==='MOI_TAO' ? 'Phản hồi và giao xử lý' : 'Cập nhật phản hồi, người xử lý, hạn'}</div>${bgqlPhFormHtml(s)}</div>` : ''}
    <div class="bgn-muc"><div class="bgn-nhan">Diễn biến</div>${bgMocDocHtml(moc)}${s.ghi_chu_dong ? `<div class="bgn-sv-dap">${escHtml(s.ghi_chu_dong)}</div>` : ''}</div>
    <div class="bgn-ct-goc">${d ? bgqlCtGocHtml(d) : ''}</div>`;
}
// Nút ở chân: máy tính gửi thẳng biểu mẫu trong khung, điện thoại mở hộp phản hồi
function bgqlCtNutHtml(s, khung){
  const xoa = bgqlDungAI() ? `<button class="nsh-nut nguy-phu bgn-xoa" title="Xóa sự vụ" aria-label="Xóa sự vụ" onclick="bgqlDeleteSuVu('${s.id}')">${BG_IC.thung}</button>` : '';
  if (bgqlChiXem() || !bgqlDangMo(s)) return xoa ? xoa + '<span class="bgn-day"></span>' : '';
  const ph = khung ? `<button class="nsh-nut" id="bgql-ph-submit" onclick="bgqlSubmitPhanHoi('${s.id}')">Gửi phản hồi</button>` : `<button class="nsh-nut" onclick="bgqlCloseSuVuDetail();bgqlOpenPhanHoi('${s.id}')">Phản hồi</button>`;
  const dong = khung ? '' : 'bgqlCloseSuVuDetail();';
  const phu = s.trang_thai === 'MOI_TAO' ? `<button class="nsh-nut nguy-phu" onclick="${dong}bgqlHuy('${s.id}')">Hủy</button>` : `<button class="nsh-nut phu" onclick="${dong}bgqlHoanTat('${s.id}')">Hoàn tất</button>`;
  return xoa + '<span class="bgn-day"></span>' + phu + ph;
}

// ═════════════════════════════════════════════════════════════════════════
//  HÀNH ĐỘNG — Hoàn tất, Hủy, Xóa
// ═════════════════════════════════════════════════════════════════════════
function bgqlChanCH(){ if (!bgqlChiXem()) return false; showToast('Tài khoản cửa hàng chỉ được xem', 'warn'); return true; }
async function bgqlGoi(ham, ts){   // gọi máy chủ, lỗi thì ném ra
  const { data, error } = await supa.rpc(ham, ts);
  if (error || (data && data.ok === false)) throw new Error((data && data.error) || (error || {}).message || 'Lỗi');
  return data;
}
window.bgqlHoanTat = async function(id){
  if (bgqlChanCH()) return;
  const note = await _mucBGPrompt('Ghi chú đóng sự vụ (tùy chọn)', '', 'Hoàn tất');
  if (note === null || window._svActing) return; window._svActing = true;
  try {
    await bgqlGoi('fn_su_vu_dong', { p_id: id, p_ma_nv: SESSION.ma, p_ten_nv: SESSION.ten||SESSION.hoTen, p_vai_tro_dong: 'QUAN_LY', p_ghi_chu: note || null });   // [v16.6] khớp constraint su_vu
    showToast('✓ Đã đóng sự vụ', 'ok');
    await bgqlSvXongBuoc(id);
  } catch(e){ showToast('⚠ '+e.message, 'warn'); }
  finally { window._svActing = false; }
};
window.bgqlHuy = async function(id){
  if (bgqlChanCH()) return;
  const reason = await _mucBGPrompt('Lý do hủy', '', 'Hủy sự vụ');
  if (reason === null) return;
  if (!reason.trim()) { showToast('Cần nhập lý do hủy', 'warn'); return; }
  if (window._svActing) return; window._svActing = true;
  try {
    await bgqlGoi('fn_su_vu_huy', { p_id: id, p_ma_nv: SESSION.ma, p_ten_nv: SESSION.ten||SESSION.hoTen, p_vai_tro: SESSION.vaiTro, p_ly_do: reason.trim() });
    showToast('✓ Đã hủy', 'ok');
    await bgqlSvXongBuoc(id);
  } catch(e){ showToast('⚠ '+e.message, 'warn'); }
  finally { window._svActing = false; }
};
// [v13.33] Xóa sự vụ — chỉ ADMIN
window.bgqlDeleteSuVu = async function(id){
  if (!bgqlDungAI()) { showToast('Chỉ ADMIN được xóa sự vụ', 'warn'); return; }
  if (!await bgHoi('Xóa sự vụ này? Không thể khôi phục.', 'Xóa sự vụ', 'Xóa', true)) return;
  try {
    await bgqlGoi('fn_su_vu_delete', { p_id: id, p_ma_nv: SESSION.ma });
    showToast('✓ Đã xóa sự vụ', 'ok');
    bgqlCloseSuVuDetail();
    await bgqlSvXongBuoc(id);
  } catch(e){ showToast('Lỗi: ' + e.message, 'warn'); }
};

// ═════════════════════════════════════════════════════════════════════════
//  PHẢN HỒI — hạn xử lý BẮT BUỘC. Một biểu mẫu cho: khung phải (máy tính) · hộp (điện thoại) · hàng loạt
// ═════════════════════════════════════════════════════════════════════════
const _bgqlO = k => document.querySelector('.bgql-modal-bg #'+k) || document.getElementById(k);   // đang mở hộp thì lấy ô trong hộp
const _bgqlDT = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
function bgqlHanMacDinh(s){   // hạn cũ còn hiệu lực thì giữ, không thì sau 24 giờ (làm tròn 30 phút)
  const cu = s && s.deadline_xu_ly ? new Date(s.deadline_xu_ly) : null;
  if (cu && cu > new Date()) return _bgqlDT(cu);
  const d = new Date(Date.now() + 86400000); d.setMinutes(Math.ceil(d.getMinutes()/30)*30, 0, 0); return _bgqlDT(d);
}
function bgqlPhFormHtml(s){
  const xl = s && s.nguoi_xu_ly_ma ? { ma:s.nguoi_xu_ly_ma, ten:s.nguoi_xu_ly_ten, loai:s.nguoi_xu_ly_loai, ch_or_role:s.nguoi_xu_ly_ch||'' } : null;
  return `<div class="nsh-truong"><label for="bgql-ph-noidung">Nội dung phản hồi <em>*</em></label>
      <textarea id="bgql-ph-noidung" class="nsh-o" rows="3" placeholder="Hướng xử lý, điều phối, lưu ý cho cửa hàng…">${escHtml((s && s.phan_hoi_xu_ly)||'')}</textarea></div>
    <div class="nsh-truong bgql-xl-wrap" id="bgql-xl-wrap">${bgqlXLHtml(xl)}</div>
    <div class="nsh-truong"><label for="bgql-ph-deadline">Hạn xử lý <em>*</em></label>
      <input type="datetime-local" id="bgql-ph-deadline" class="nsh-o" value="${bgqlHanMacDinh(s)}" step="900">
      <div class="bgn-nhanh">${[[1,'1 ngày'],[2,'2 ngày'],[3,'3 ngày'],[7,'7 ngày']].map(([n,l])=>`<button type="button" onclick="bgqlHanNhanh(${n})">${l}</button>`).join('')}</div></div>`;
}
window.bgqlHanNhanh = function(n){ const d = new Date(Date.now() + n*86400000); d.setMinutes(Math.ceil(d.getMinutes()/30)*30, 0, 0); _bgqlO('bgql-ph-deadline').value = _bgqlDT(d); };
function bgqlXLHtml(xl){
  return `<label for="bgql-ph-xl-search">Người xử lý</label><input type="hidden" id="bgql-ph-xl-data" value="${xl ? escHtml(JSON.stringify(xl)) : ''}">` + (xl
    ? `<div class="bgql-xl-selected"><span><b>${escHtml(xl.ten||xl.ma)}</b>${xl.ch_or_role?` · ${escHtml(xl.ch_or_role)}`:''}</span><button type="button" onclick="bgqlClearNguoiXuLy()" class="bgql-xl-clear" aria-label="Đổi người xử lý" title="Đổi người xử lý">${BG_IC.x}</button></div>`
    : `<input type="text" id="bgql-ph-xl-search" class="nsh-o tim" placeholder="Gõ mã hoặc tên nhân viên, quản lý…" autocomplete="off" oninput="bgqlSearchNguoiXuLy(this.value)"><div class="bgql-xl-dropdown" id="bgql-xl-dropdown" style="display:none"></div>`);
}
let bgqlXLSearchTimer = null, _bgqlXLKq = [];
window.bgqlSearchNguoiXuLy = function(kw){
  clearTimeout(bgqlXLSearchTimer);
  const dd = _bgqlO('bgql-xl-dropdown'); if (!dd) return;
  if (!kw || !kw.trim()) { dd.style.display = 'none'; return; }
  bgqlXLSearchTimer = setTimeout(async () => {
    try {
      const { data, error } = await supa.rpc('fn_search_nguoi_xu_ly', { p_keyword: kw, p_limit: 8 });
      if (error) throw error;
      _bgqlXLKq = Array.isArray(data) ? data : [];
      dd.innerHTML = _bgqlXLKq.length ? _bgqlXLKq.map((it,i) => `<div class="bgql-xl-item" onmousedown="event.preventDefault();bgqlSelectNguoiXuLy(${i})"><div class="bgql-xl-it-name">${escHtml(it.ten||'')} <span class="bgql-xl-it-tag">${it.loai==='QL'?'Quản lý':'Nhân viên'}</span></div><div class="bgql-xl-it-sub">${escHtml([it.ma, it.ch_or_role].filter(Boolean).join(' · '))}</div></div>`).join('') : '<div class="bgql-xl-empty">Không tìm thấy</div>';
    } catch(e){ dd.innerHTML = `<div class="bgql-xl-empty">Lỗi: ${escHtml(e.message||'')}</div>`; }
    dd.style.display = ''; dd.scrollIntoView({ block:'nearest' });
  }, 250);
};
window.bgqlSelectNguoiXuLy = function(i){ const it = _bgqlXLKq[i]; if (it) _bgqlO('bgql-xl-wrap').innerHTML = bgqlXLHtml({ ma:it.ma, ten:it.ten, loai:it.loai, ch_or_role:it.ch_or_role||'' }); };
window.bgqlClearNguoiXuLy = function(){ _bgqlO('bgql-xl-wrap').innerHTML = bgqlXLHtml(null); const o = _bgqlO('bgql-ph-xl-search'); if (o) o.focus(); };

function bgqlHopPhanHoi(ten, than, nut){
  const m = document.createElement('div');
  m.className = 'nsh-nen bgql-modal-bg';
  m.onclick = e => { if (e.target === m) m.remove(); };
  m.innerHTML = `<div class="nsh-hop">
      <div class="nsh-hop-dau"><h3>${ten}</h3><button class="nsh-icon" aria-label="Đóng" onclick="this.closest('.bgql-modal-bg').remove()">${BG_IC.x}</button></div>
      <div class="nsh-hop-than">${than}</div>
      <div class="nsh-hop-chan"><button class="nsh-nut phu" onclick="this.closest('.bgql-modal-bg').remove()">Đóng</button>${nut}</div>
    </div>`;
  document.body.appendChild(m);
  return m;
}
window.bgqlOpenPhanHoi = function(id, truong){
  if (bgqlChanCH()) return;
  const sv = bgqlSvTim1(id); if (!sv) return;
  if (bgqlCoKhung()) { bgqlOpenSuVuDetail(id, truong || 'noidung'); return; }
  bgqlHopPhanHoi('Phản hồi sự vụ', `<div class="bgn-tomtat"><b>${escHtml(sv.tieu_de||'')}</b><span>${escHtml([sv.ten_ch_snapshot||sv.ma_ch, sv.nguoi_tao_ten, sv.ma_sv].filter(Boolean).join(' · '))}</span></div>` + bgqlPhFormHtml(sv),
    `<button class="nsh-nut" id="bgql-ph-submit" onclick="bgqlSubmitPhanHoi('${id}')">Gửi phản hồi</button>`);
};
// Đọc + kiểm biểu mẫu → tham số fn_su_vu_phan_hoi (null nếu chưa đủ)
function bgqlPhDoc(){
  const nd = _bgqlO('bgql-ph-noidung').value.trim(), han = new Date(_bgqlO('bgql-ph-deadline').value);
  if (!nd) { showToast('Nhập nội dung phản hồi', 'warn'); _bgqlO('bgql-ph-noidung').focus(); return null; }
  if (isNaN(han.getTime())) { showToast('Chọn hạn xử lý', 'warn'); return null; }
  if (han < new Date()) { showToast('Hạn xử lý phải sau thời điểm hiện tại', 'warn'); return null; }
  let xl = null; try { const r = _bgqlO('bgql-ph-xl-data').value; if (r) xl = JSON.parse(r); } catch(e){}
  return { p_ma_nv: SESSION.ma, p_ten_nv: SESSION.ten||SESSION.hoTen||'', p_vai_tro: SESSION.vaiTro||'', p_noi_dung: nd, p_deadline_xu_ly: han.toISOString(), p_anh_urls: null,
    p_nguoi_xu_ly_ma: xl ? xl.ma : null, p_nguoi_xu_ly_ten: xl ? xl.ten : null, p_nguoi_xu_ly_loai: xl ? xl.loai : null, p_nguoi_xu_ly_ch: xl ? (xl.ch_or_role||'') : null };
}
window.bgqlSubmitPhanHoi = async function(id){
  const ts = bgqlPhDoc(); if (!ts) return;
  const btn = _bgqlO('bgql-ph-submit'); btn.disabled = true; btn.textContent = 'Đang gửi...';
  try {
    await bgqlGoi('fn_su_vu_phan_hoi', Object.assign({ p_id: id }, ts));
    showToast('✓ Đã gửi phản hồi, cửa hàng sẽ nhận thông báo', 'ok');
    const h = document.querySelector('.bgql-modal-bg'); if (h) h.remove();
    await bgqlSvXongBuoc(id);
  } catch(e){
    btn.disabled = false; btn.textContent = 'Gửi phản hồi';
    showToast('⚠ '+e.message, 'warn');
  }
};

// ═════════════════════════════════════════════════════════════════════════
//  CHỌN NHIỀU — máy tính: ô đánh dấu luôn có ở cột đầu · điện thoại: bật bằng nút "Chọn nhiều"
// ═════════════════════════════════════════════════════════════════════════
let bgqlMultiSelectMode = false;
let bgqlSelectedIds = new Set();

window.bgqlToggleMultiSelect = function(){
  if (!bgqlLaQL()) { showToast('Chỉ quản lý mới có quyền thao tác hàng loạt', 'warn'); return; }
  bgqlMultiSelectMode = !bgqlMultiSelectMode;
  bgqlSelectedIds = new Set();
  bgqlRenderSuVuFilters(); bgqlRenderSuVuList();
};
// Gọi khi rời trang/tab (js/core/02-system.js) → không còn chế độ chọn treo lại
window.bgqlForceExitMultiSelect = function(){
  const co = bgqlMultiSelectMode || bgqlSelectedIds.size;
  bgqlMultiSelectMode = false; bgqlSelectedIds = new Set();
  if (co) { document.querySelectorAll('#bgql-suvu-list .bgn-o input').forEach(x => { x.checked = false; }); document.querySelectorAll('#bgql-suvu-list .nsq-dong.chon').forEach(x => x.classList.remove('chon')); bgqlRenderMultiSelectBar(); if (bgqlSuVuCache) bgqlRenderSuVuFilters(); }
};
window.bgqlToggleSelect = function(id){
  if (bgqlSelectedIds.has(id)) bgqlSelectedIds.delete(id); else bgqlSelectedIds.add(id);
  const d = document.querySelector('#bgql-suvu-list .nsq-dong[data-id="'+id+'"]'), co = bgqlSelectedIds.has(id);
  if (d) { d.classList.toggle('chon', co); const c = d.querySelector('.bgn-o input'); if (c) c.checked = co; }
  bgqlRenderMultiSelectBar();
};
window.bgqlBoChon = function(){ bgqlSelectedIds = new Set(bgqlSvThuTu); bgqlSelectAll(); };
window.bgqlSelectAll = function(){   // chọn mọi sự vụ khớp bộ lọc hiện tại; đã chọn hết thì bỏ hết
  bgqlSelectedIds = bgqlSelectedIds.size === bgqlSvThuTu.length ? new Set() : new Set(bgqlSvThuTu);
  document.querySelectorAll('#bgql-suvu-list .nsq-dong[data-id]').forEach(d => { const co = bgqlSelectedIds.has(d.getAttribute('data-id')); d.classList.toggle('chon', co); const c = d.querySelector('.bgn-o input'); if (c) c.checked = co; });
  bgqlRenderMultiSelectBar();
};
function bgqlRenderMultiSelectBar(){
  const box = document.getElementById('bgql-sv-loat'), list = document.getElementById('bgql-suvu-list'); if (!box) return;
  const n = bgqlSelectedIds.size, tong = bgqlSvThuTu.length;
  if (list) { list.classList.toggle('bgn-chonnhieu', bgqlMultiSelectMode); const c = list.querySelector('.nsq-dau .bgn-o input'); if (c) { c.checked = !!n && n === tong; c.indeterminate = !!n && n < tong; } }
  box.innerHTML = (n || bgqlMultiSelectMode) ? `<div class="nsq-loat" id="bgql-multiselect-bar"><span>Đã chọn ${n.toLocaleString('vi-VN')} / ${tong.toLocaleString('vi-VN')}</span>
      ${n < tong ? '<button class="nsq-nut" onclick="bgqlSelectAll()">Chọn hết</button>' : ''}<button class="nsq-nut${n < tong ? ' bgn-pc' : ''}" onclick="bgqlBoChon()"${n?'':' disabled'}>Bỏ chọn</button>
      ${bgqlDungAI() ? `<button class="nsq-nut do" onclick="bgqlDeleteBulkConfirm()"${n?'':' disabled'}>Xóa</button>` : ''}
      <button class="nsq-nut" onclick="bgqlBulkHoanTat()"${n?'':' disabled'}>Hoàn tất</button>
      <button class="nsq-nut" onclick="bgqlBulkPhanHoi()"${n?'':' disabled'}>Phản hồi</button></div>` : '';
}
async function bgqlLoatXong(){ bgqlSelectedIds = new Set(); await bgqlLoadSuVu(); if (bgqlSvMo) bgqlOpenSuVuDetail(bgqlSvMo); }
async function bgqlLoatChay(ids, viec, bao){   // chạy 4 việc một lúc, đếm được/lỗi
  let ok = 0, loi = 0;
  await _bgUploadPool(ids, 4, async id => { try { await viec(id); ok++; } catch(e){ loi++; } delete bgqlCtNho[id]; if (bao) bao(ok + loi); });
  return { ok, loi };
}
window.bgqlDeleteBulkConfirm = async function(){
  const ids = Array.from(bgqlSelectedIds); if (!ids.length) { showToast('Chưa chọn sự vụ nào', 'warn'); return; }
  if (!await bgHoi(`Xóa ${ids.length} sự vụ đã chọn? Không thể khôi phục.`, 'Xóa sự vụ', 'Xóa', true)) return;
  try {
    const data = await bgqlGoi('fn_su_vu_delete_bulk', { p_ids: ids, p_ma_nv: SESSION.ma }) || {};
    if (data.so_loi > 0) { showToast(`Đã xóa ${data.so_xoa} · ${data.so_loi} không xóa được (còn dữ liệu liên quan)`, 'warn'); if (data.loi) console.warn('[su_vu_delete] lý do:', data.loi); }
    else showToast(`✓ Đã xóa ${data.so_xoa != null ? data.so_xoa : ids.length} sự vụ`, 'ok');
    await bgqlLoatXong();
  } catch(e){ showToast('Lỗi: ' + e.message, 'warn'); }
};
window.bgqlBulkHoanTat = async function(){
  const ids = Array.from(bgqlSelectedIds).filter(id => { const s = bgqlSvTim1(id); return s && bgqlDangMo(s); });
  if (!ids.length) { showToast('Các sự vụ đã chọn đều đã đóng', 'warn'); return; }
  const note = await _mucBGPrompt(`Hoàn tất ${ids.length} sự vụ — ghi chú (tùy chọn)`, '', 'Hoàn tất');
  if (note === null || window._svActing) return; window._svActing = true;
  try {
    const r = await bgqlLoatChay(ids, id => bgqlGoi('fn_su_vu_dong', { p_id: id, p_ma_nv: SESSION.ma, p_ten_nv: SESSION.ten||SESSION.hoTen, p_vai_tro_dong: 'QUAN_LY', p_ghi_chu: note || null }));
    showToast(`${r.loi?'':'✓ '}Đã đóng ${r.ok} sự vụ${r.loi?' · '+r.loi+' lỗi':''}`, r.loi?'warn':'ok');
    await bgqlLoatXong();
  } finally { window._svActing = false; }
};
// [v13.91] PHẢN HỒI HÀNG LOẠT — 1 nội dung/người xử lý/hạn áp cho nhiều sự vụ
window.bgqlBulkPhanHoi = function(){
  const n = bgqlSelectedIds.size; if (!n) { showToast('Chưa chọn sự vụ nào', 'warn'); return; }
  bgqlHopPhanHoi(`Phản hồi ${n} sự vụ cùng lúc`, `<div class="nsh-bao"><span>Nội dung, người xử lý và hạn dưới đây áp dụng cho cả <b>${n}</b> sự vụ đã chọn.</span></div>` + bgqlPhFormHtml(null),
    `<button class="nsh-nut" id="bgql-ph-submit" onclick="bgqlSubmitPhanHoiBulk()">Gửi cho ${n} sự vụ</button>`);
};
window.bgqlSubmitPhanHoiBulk = async function(){
  const ts = bgqlPhDoc(); if (!ts) return;
  const btn = _bgqlO('bgql-ph-submit'); btn.disabled = true; btn.textContent = 'Đang gửi...';
  const r = await bgqlLoatChay(Array.from(bgqlSelectedIds), id => bgqlGoi('fn_su_vu_phan_hoi', Object.assign({ p_id: id }, ts)));
  showToast(`${r.loi?'':'✓ '}Đã phản hồi ${r.ok} sự vụ${r.loi?' · '+r.loi+' lỗi':''}`, r.loi?'warn':'ok');
  const h = document.querySelector('.bgql-modal-bg'); if (h) h.remove();
  await bgqlLoatXong();
};

// ═════════════════════════════════════════════════════════════════════════
//  BỘ LỌC HẠNG MỤC 2 CẤP — tien=TIEN_LECH · hang=HANG_CHENH/HANG_HOA · kv1/2/4=TAI_SAN_KHONG_DAT (so_lieu.stt)
// ═════════════════════════════════════════════════════════════════════════
window.bgqlToggleNhomPanel = function(mo){
  const p = document.getElementById('bgql-nhom-panel'), t = document.getElementById('bgql-nhom-toggle'); if (!p) return;
  const show = typeof mo === 'boolean' ? mo : p.style.display === 'none';
  if (show) bgqlRefreshHmPanel();
  p.style.display = show ? '' : 'none';
  if (t) { t.classList.toggle('open', show); t.setAttribute('aria-expanded', show); }
};
document.addEventListener('pointerdown', e => {   // bấm ra ngoài → đóng bảng hạng mục
  const p = document.getElementById('bgql-nhom-panel');
  if (p && p.style.display !== 'none' && !e.target.closest('#bgql-nhom-panel,#bgql-nhom-toggle')) bgqlToggleNhomPanel(false);
});
// 5 nhóm lớn → các mục con (món tài sản / loại tiền / nhóm hàng)
function bgqlBuildHmTree(){
  const ts = bgqlDanhMucTS || [];
  const mk = (arr) => arr.map(x => ({ ma:'ts:'+x.stt, ten:x.ten }));
  const goc = [
    { key:'tien', ten:'Tiền mặt', children:[
      {ma:'tien:tien_mat_ket', ten:'Tiền két'},
      {ma:'tien:tien_ban_hang', ten:'Tiền bán hàng'},
      {ma:'tien:tien_chi', ten:'Tiền chi'},
    ]},
    { key:'kv1', ten:'Mặt tiền - hạ tầng', children: mk(ts.filter(x=>x.khu_vuc===1)) },
    { key:'kv2', ten:'Quầy thu ngân & IT', children: mk(ts.filter(x=>x.khu_vuc===2)) },
    { key:'kv4', ten:'Kho, sinh hoạt, công cụ', children: mk(ts.filter(x=>x.khu_vuc===4)) },
    { key:'khac', ten:'Nhóm tự thêm', children: mk(ts.filter(x=>![1,2,4].includes(x.khu_vuc))) },   // nhóm tạo ở tab Mục kiểm tra
    { key:'hang', ten:'Hàng hóa & tồn kho', children:[
      {ma:'hang:Nhóm Nón Vải', ten:'Nón Vải'},
      {ma:'hang:Nhóm Nón Bảo Hiểm', ten:'Nón Bảo Hiểm'},
      {ma:'hang:Nhóm Phụ Kiện (Lưới, kính...)', ten:'Phụ Kiện'},
    ]},
  ];
  return goc.filter(g => g.children.length);
}
function bgqlRenderHmTree(){
  const sel = bgqlSuVuFilter.muc_con || [];
  return bgqlBuildHmTree().map(g => {
    const mas = g.children.map(c=>c.ma), cnt = mas.filter(m=>sel.includes(m)).length, mo = !!bgqlHmExpanded[g.key];
    return `<div class="bgql-hm-group">
      <div class="bgql-hm-cha">
        <label class="bgql-hm-cha-lbl"><input type="checkbox" ${cnt && cnt===mas.length?'checked':''} onchange="bgqlToggleHmCha('${g.key}')"><span class="bgql-hm-cha-ten">${escHtml(g.ten)}${cnt && cnt<mas.length ? ` <span class="bgql-hm-partial">${cnt}/${mas.length}</span>` : ''}</span></label>
        <button type="button" class="bgql-hm-exp${mo?' open':''}" onclick="bgqlToggleHmExpand('${g.key}')" aria-label="${mo?'Thu lại':'Xem mục con'}">${BG_IC.haxuong}</button>
      </div>
      <div class="bgql-hm-children" style="display:${mo?'block':'none'}">${g.children.map(c => `<label class="bgql-hm-con"><input type="checkbox" ${sel.includes(c.ma)?'checked':''} onchange="bgqlToggleHmCon('${c.ma.replace(/'/g,"\\'")}')"><span>${escHtml(c.ten)}</span></label>`).join('')}</div>
    </div>`;
  }).join('');
}
function bgqlRefreshHmPanel(){
  const p = document.getElementById('bgql-nhom-panel'), n = (bgqlSuVuFilter.muc_con||[]).length, b = document.getElementById('bgql-nhom-badge');
  if (p) { const cu = p.querySelector('.bgn-cay-ds'), y = cu ? cu.scrollTop : 0; p.innerHTML = `<div class="bgn-cay-ds">${bgqlRenderHmTree()}</div><div class="bgn-cay-chan"><button class="nsq-nut" onclick="bgqlHmBoLoc()"${n?'':' disabled'}>Bỏ lọc</button><button class="nsq-nut chinh" onclick="bgqlToggleNhomPanel(false)">Xong</button></div>`; p.querySelector('.bgn-cay-ds').scrollTop = y; }
  if (b) { b.style.display = n ? '' : 'none'; b.textContent = n || ''; }
}
function bgqlHmDoi(){ bgqlRefreshHmPanel(); bgqlSvHien = BGQL_MOI_LAN; bgqlRenderSuVuList(); }
window.bgqlHmBoLoc = function(){ bgqlSuVuFilter.muc_con = []; bgqlHmDoi(); };
window.bgqlToggleHmExpand = function(key){ bgqlHmExpanded[key] = !bgqlHmExpanded[key]; bgqlRefreshHmPanel(); };
window.bgqlToggleHmCha = function(key){
  const g = bgqlBuildHmTree().find(x=>x.key===key); if (!g) return;
  const mas = g.children.map(c=>c.ma), sel = bgqlSuVuFilter.muc_con || [];
  bgqlSuVuFilter.muc_con = mas.every(m=>sel.includes(m)) ? sel.filter(m=>!mas.includes(m)) : Array.from(new Set(sel.concat(mas)));
  bgqlHmDoi();
};
window.bgqlToggleHmCon = function(ma){
  const sel = bgqlSuVuFilter.muc_con || [], i = sel.indexOf(ma);
  if (i>=0) sel.splice(i,1); else sel.push(ma);
  bgqlSuVuFilter.muc_con = sel;
  bgqlHmDoi();
};
function bgqlSvParseSoLieu(s){
  if (!s || !s.so_lieu) return null;
  if (typeof s.so_lieu === 'object') return s.so_lieu;
  try { return JSON.parse(s.so_lieu); } catch(e){ return null; }
}
function bgqlSvMatchNhom(s){
  const sel = bgqlSuVuFilter.muc_con || [];
  if (!sel.length) return true;
  const loai = s.loai || '', sl = bgqlSvParseSoLieu(s) || {};
  let ma = null;
  if (loai === 'TIEN_LECH') ma = 'tien:' + (sl.loai || '');
  else if (loai === 'TAI_SAN_KHONG_DAT') ma = 'ts:' + (sl.stt != null ? sl.stt : '');
  else if (loai === 'HANG_CHENH' || loai === 'HANG_HOA') ma = 'hang:' + (sl.nhom || '');
  return ma != null && sel.includes(ma);
}

// ═════════════════════════════════════════════════════════════════════════
//  TAB 2: TIMELINE — biên bản mọi cửa hàng theo ngày (Biên bản | Ảnh)
// ═════════════════════════════════════════════════════════════════════════
let bgqlTLMode = 'don';      // 'don' | 'anh'
let bgqlTLRange = '7d';      // 'today' | '7d' | '30d' | 'custom'
let bgqlTLCustomFrom = null, bgqlTLCustomTo = null;
let bgqlTLCond = 'all';      // all | binh_thuong | co_su_vu | KHAN_CAP | chua_xn
let bgqlTLHien = BGQL_MOI_LAN;
let bgqlTLChon = new Set();  // biên bản đang đánh dấu để xác nhận hàng loạt

async function bgqlLoadTimeline(){
  const list = document.getElementById('bgql-timeline-list');
  if (!bgqlTimelineCache) list.innerHTML = '<div class="ns-empty">Đang tải...</div>';
  else list.classList.add('bgn-cho');   // [v19] giữ nội dung cũ, làm mờ nhẹ khi nạp lại
  bgqlTLThanhCu();
  try {
    const { from, to } = bgqlTimelineGetRange();
    const { data, error } = await supa.rpc('fn_ban_giao_timeline_ql', { p_tu_ngay: from, p_den_ngay: to, p_ma_ch: null, p_khu_vuc: null, p_limit: 1000000 });
    if (error) throw error;
    bgqlTimelineCache = Array.isArray(data) ? data : [];
    bgqlTLChon = new Set(); bgqlTLHien = BGQL_MOI_LAN;
    // [v13.38] Ghép trạng thái xác nhận (một lần cho cả danh sách)
    try {
      const ids = bgqlTimelineCache.map(b => b.id).filter(Boolean);
      if (ids.length > 0) {
        const { data: xns } = await supa.rpc('fn_bg_xac_nhan_status', { p_ids: ids });
        const xnMap = {}; (xns||[]).forEach(x => { xnMap[x.id] = x; });
        bgqlTimelineCache.forEach(b => { const x = xnMap[b.id]; if (x) { b._xn = x.trang_thai === 'DA_XAC_NHAN'; b._xn_ten = x.nguoi_xac_nhan_ten; } });
      }
    } catch(e){ /* không chặn danh sách */ }
    bgqlTLThanhCu();
    bgqlRenderTimeline();
  } catch(e){
    list.innerHTML = nsLoiHtml(e.message, 'bgqlLoadTimeline()');
  }
  list.classList.remove('bgn-cho');
}
function bgqlLuiNgay(n){ const d = new Date(); d.setDate(d.getDate()-n); return nsNgayVN(d); }
function bgqlTimelineGetRange(){
  const to = nsNgayVN(new Date());
  if (bgqlTLRange === 'custom') { const a = bgqlTLCustomFrom || to, b = bgqlTLCustomTo || to; return a > b ? { from:b, to:a } : { from:a, to:b }; }
  return { from: bgqlTLRange === '7d' ? bgqlLuiNgay(7) : bgqlTLRange === '30d' ? bgqlLuiNgay(30) : to, to };
}
// Hàng công cụ — vẽ riêng, không vẽ lại khi gõ tìm
function bgqlTLThanhCu(){
  const box = document.getElementById('bgql-tl-cu'); if (!box) return;
  const o = _bgqlOpt, khuVucs = [...new Set((bgqlTimelineCache||[]).map(b=>b.khu_vuc).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  box.innerHTML = `<div class="nsq-cu bgn-cu">
    <input type="search" class="nsh-o tim" aria-label="Tìm biên bản" placeholder="Tìm cửa hàng, người giao…" value="${escHtml(bgqlTimelineFilter.q)}" oninput="bgqlTLTim(this.value)">
    <div class="bgn-loc-o mo">
      ${khuVucs.length>1 ? `<select class="nsh-o" aria-label="Khu vực" onchange="bgqlSetTLKV(this.value)">${o('all',bgqlTimelineFilter.khu_vuc,'Mọi khu vực')}${khuVucs.map(k=>o(k,bgqlTimelineFilter.khu_vuc,_bgqlKV(k))).join('')}</select>` : ''}
      <select class="nsh-o" aria-label="Thời gian" onchange="bgqlSetTLRange(this.value)">${o('today',bgqlTLRange,'Hôm nay')}${o('7d',bgqlTLRange,'7 ngày qua')}${o('30d',bgqlTLRange,'30 ngày qua')}${o('custom',bgqlTLRange,'Khoảng ngày')}</select>
      <select class="nsh-o" aria-label="Sắp xếp" onchange="bgqlSetTLSort(this.value)">${o('moi',bgqlTLSort,'Mới nhất trước')}${o('cu',bgqlTLSort,'Cũ nhất trước')}${o('suvu',bgqlTLSort,'Nhiều sự vụ trước')}</select>
      ${bgqlTLRange==='custom' ? `<input type="date" class="nsh-o" aria-label="Từ ngày" value="${bgqlTLCustomFrom||''}" onchange="bgqlSetTLCustomFrom(this.value)"><input type="date" class="nsh-o" aria-label="Đến ngày" value="${bgqlTLCustomTo||''}" onchange="bgqlSetTLCustomTo(this.value)">` : ''}
    </div>
    <div class="nsh-doan day bgn-doan" role="group" aria-label="Cách xem"><button class="${bgqlTLMode==='don'?'on':''}" onclick="bgqlSetTLMode('don')">Biên bản</button><button class="${bgqlTLMode==='anh'?'on':''}" onclick="bgqlSetTLMode('anh')">Ảnh</button></div>
  </div>`;
}
function bgqlTLLai(){ bgqlTLHien = BGQL_MOI_LAN; bgqlTLThanhCu(); bgqlRenderTimeline(); }
window.bgqlSetTLMode = function(m){ bgqlTLMode = m; bgqlTLLai(); };
window.bgqlSetTLCond = function(c){ bgqlTLCond = bgqlTLCond === c ? 'all' : c; bgqlTLHien = BGQL_MOI_LAN; bgqlRenderTimeline(); };
window.bgqlSetTLSort = function(s){ bgqlTLSort = s || 'moi'; bgqlTLLai(); };
window.bgqlSetTLKV = function(v){ bgqlTimelineFilter.khu_vuc = v || 'all'; bgqlTLLai(); };
window.bgqlTLTim = function(v){ bgqlTimelineFilter.q = v; clearTimeout(_bgqlTimHen); _bgqlTimHen = setTimeout(() => { bgqlTLHien = BGQL_MOI_LAN; bgqlRenderTimeline(); }, 160); };
window.bgqlSetTLRange = function(r){ bgqlTLRange = r; if (r !== 'custom' || (bgqlTLCustomFrom && bgqlTLCustomTo)) bgqlLoadTimeline(); else bgqlTLThanhCu(); };
window.bgqlSetTLCustomFrom = function(v){ bgqlTLCustomFrom = v; if (bgqlTLCustomTo) bgqlLoadTimeline(); };
window.bgqlSetTLCustomTo = function(v){ bgqlTLCustomTo = v; if (bgqlTLCustomFrom) bgqlLoadTimeline(); };
window.bgqlTLXemThem = function(){ bgqlTLHien += BGQL_MOI_LAN; bgqlRenderTimeline(); };

const BGQL_TL_LOC = { all: () => true, binh_thuong: b => !(b.so_su_vu>0), co_su_vu: b => b.so_su_vu>0, KHAN_CAP: b => b.so_su_vu_khan>0, chua_xn: b => !b._xn };
function bgqlRenderTimeline(){
  const list = document.getElementById('bgql-timeline-list'); if (!list) return;
  const q = (bgqlTimelineFilter.q||'').trim(), kv = bgqlTimelineFilter.khu_vuc;
  const nen = (bgqlTimelineCache || []).filter(b => (kv === 'all' || b.khu_vuc === kv) && (!q || [b.ten_ch_snapshot, b.ma_ch, b.khu_vuc, b.nguoi_ban_giao_ten].filter(Boolean).join(' ').nsCo(q)));
  const { from, to } = bgqlTimelineGetRange(), ngay = bgqlSoNgay(from, to), dem = k => nen.filter(BGQL_TL_LOC[k]).length;
  const o = (k, ten, phu, mau) => { const n = dem(k); return `<button type="button" class="${n && mau ? mau : ''}${bgqlTLCond===k?' on':''}" aria-pressed="${bgqlTLCond===k}" onclick="bgqlSetTLCond('${k}')"><span>${ten}</span><b>${n.toLocaleString('vi-VN')}</b><small>${phu || bgqlTB(n, ngay) || '&nbsp;'}</small></button>`; };
  const so = `<div class="nsq-so-dai bgn-dai nam">${o('all','Biên bản')}${o('chua_xn','Chưa xác nhận')}${o('binh_thuong','Bình thường')}${o('co_su_vu','Có sự vụ')}${o('KHAN_CAP','Có khẩn cấp','','loi')}</div>`;

  const gio = b => String(b.ngay_ban_giao||'') + String(b.gio_ban_giao||'');
  const arr = nen.filter(BGQL_TL_LOC[bgqlTLCond]).sort((a,b) => bgqlTLSort === 'cu' ? gio(a).localeCompare(gio(b))
    : bgqlTLSort === 'suvu' ? String(b.ngay_ban_giao||'').localeCompare(String(a.ngay_ban_giao||'')) || (b.so_su_vu_khan||0)-(a.so_su_vu_khan||0) || (b.so_su_vu||0)-(a.so_su_vu||0) || gio(b).localeCompare(gio(a))
    : gio(b).localeCompare(gio(a)));
  list.innerHTML = so + (!arr.length ? '<div class="nsq-ds"><div class="nsh-trong">Không có biên bản phù hợp.</div></div>' : bgqlTLMode === 'anh' ? bgqlRenderTLAnh(arr) : bgqlRenderTLDon(arr));
  bgqlTLLoat();
}
function bgqlTLXN(){ return typeof SESSION !== 'undefined' && !!SESSION && ['ADMIN','QLNS','QLBH'].some(r => (SESSION.vaiTro||'').startsWith(r)); }   // cùng điều kiện với bgXacNhanHtml
function bgqlRenderTLDon(arr){
  const xn = bgqlTLXN(), demNgay = {};
  arr.forEach(b => { const d = demNgay[b.ngay_ban_giao] = demNgay[b.ngay_ban_giao] || { n:0, sv:0, tien:0 }; d.n++; d.sv += b.so_su_vu||0; d.tien += Number(b.tien_tong)||0; });
  let ngay = null;
  return `<div class="nsq-ds bgn-bbb${xn?' co-chon':''}">
    <div class="nsq-dau">${xn?'<label class="bgn-o"><input type="checkbox" aria-label="Chọn mọi biên bản chưa xác nhận" onchange="bgqlTLChonHet()"></label>':''}<span>Giờ</span><span>Cửa hàng</span><span>Người giao</span><span class="phai">Tổng tiền</span><span class="giua">Không đạt</span><span class="giua">Sự vụ</span><span class="giua">Ảnh</span><span class="giua">Xác nhận</span></div>
    ${arr.slice(0, bgqlTLHien).map(b => {
      let h = '';
      if (b.ngay_ban_giao !== ngay) { ngay = b.ngay_ban_giao; const d = demNgay[ngay]; h = `<div class="nsq-nhom">${bgqlFmtDayVN(ngay)}<span>${d.n} biên bản${d.sv?` · ${d.sv} sự vụ`:''} · ${bgFmtVN(d.tien)} đ</span></div>`; }
      return h + bgBbDongHtml(b, { chon: xn ? (b._xn ? 'khoa' : bgqlTLChon.has(b.id)) : null, hamChon:'bgqlTLChon1', ch:true, xn: b._xn ? `<span class="nsh-nhan-tt dat"${b._xn_ten?` title="${escHtml(b._xn_ten)}"`:''}>Đã xác nhận</span>` : xn ? `<button class="nsq-nut" onclick="event.stopPropagation();bgqlTLXacNhan('${b.id}', this)">Xác nhận</button>` : '<span class="nsh-nhan-tt cho">Chưa xác nhận</span>' });
    }).join('')}${bgqlChanHtml(Math.min(bgqlTLHien, arr.length), arr.length, 'bgqlTLXemThem')}
  </div>`;
}
function bgqlRenderTLAnh(arr){
  const items = [];
  arr.forEach(b => (b.anh_urls||[]).forEach(url => items.push({ url, ngay: b.ngay_ban_giao, time: b.gio_ban_giao, ch: b.ten_ch_snapshot || b.ma_ch, khan: b.so_su_vu_khan>0 })));
  if (!items.length) return '<div class="nsq-ds"><div class="nsh-trong">Không có ảnh phù hợp.</div></div>';
  let ngay = null; const dem = {}; items.forEach(i => { dem[i.ngay] = (dem[i.ngay]||0)+1; });
  let h = '';
  items.slice(0, bgqlTLHien).forEach(it => {
    if (it.ngay !== ngay) { if (ngay !== null) h += '</div>'; ngay = it.ngay; h += `<div class="bg-tl-daysep">${bgqlFmtDayVN(ngay)} · ${dem[ngay]} ảnh</div><div class="bg-tl-anh-grid">`; }
    h += `<div class="bg-tl-anh-cell${it.khan?' khan':''}" onclick="bgViewImage('${escHtml(it.url)}')"><img src="${escHtml(it.url)}" loading="lazy" alt=""><div class="bg-tl-anh-meta">${(it.time||'').slice(0,5)} · ${escHtml(it.ch||'')}</div></div>`;
  });
  const them = bgqlChanHtml(Math.min(bgqlTLHien, items.length), items.length, 'bgqlTLXemThem');
  return h + '</div>' + (them ? `<div class="nsq-ds bgn-them-ds">${them}</div>` : '');
}
// Xác nhận ngay trên dòng / hàng loạt
async function _bgqlXN(id){
  await bgqlGoi('fn_bg_xac_nhan', { p_id: id, p_ma_nv: SESSION.ma, p_ten: SESSION.ten || SESSION.hoTen || '' });
  const b = (bgqlTimelineCache||[]).find(x => x.id === id); if (b) { b._xn = true; b._xn_ten = SESSION.ten || SESSION.hoTen || ''; }
}
window.bgqlTLXacNhan = async function(id, nut){
  nut.disabled = true; nut.textContent = 'Đang lưu…';
  try { await _bgqlXN(id); bgqlTLChon.delete(id); showToast('✓ Đã xác nhận biên bản', 'ok'); bgqlRenderTimeline(); }
  catch(e){ nut.disabled = false; nut.textContent = 'Xác nhận'; showToast('⚠ '+e.message, 'warn'); }
};
window.bgqlTLChon1 = function(id){ if (bgqlTLChon.has(id)) bgqlTLChon.delete(id); else bgqlTLChon.add(id); const d = document.querySelector('#bgql-timeline-list .nsq-dong[data-id="'+id+'"]'); if (d) d.classList.toggle('chon', bgqlTLChon.has(id)); bgqlTLLoat(); };
window.bgqlTLChonHet = function(){   // mọi biên bản chưa xác nhận đang hiện trong bảng
  const o = [...document.querySelectorAll('#bgql-timeline-list .nsq-dong[data-id]')].filter(d => d.querySelector('.bgn-o input:not(:disabled)')), het = o.length && o.every(d => bgqlTLChon.has(d.getAttribute('data-id')));
  o.forEach(d => { const id = d.getAttribute('data-id'); if (het) bgqlTLChon.delete(id); else bgqlTLChon.add(id); d.classList.toggle('chon', !het); d.querySelector('.bgn-o input').checked = !het; });
  bgqlTLLoat();
};
window.bgqlTLBoChon = function(){ bgqlTLChon = new Set(); bgqlRenderTimeline(); };
function bgqlTLLoat(){
  const box = document.getElementById('bgql-tl-loat'), n = bgqlTLChon.size, c = document.querySelector('#bgql-timeline-list .nsq-dau .bgn-o input'); if (!box) return;
  if (c) { c.checked = n > 0; c.indeterminate = false; }
  box.innerHTML = n && bgqlTLMode === 'don' ? `<div class="nsq-loat"><span>Đã chọn ${n} biên bản</span><button class="nsq-nut" onclick="bgqlTLBoChon()">Bỏ chọn</button><button class="nsq-nut" id="bgql-tl-xn" onclick="bgqlTLXacNhanLoat()">Xác nhận ${n} biên bản</button></div>` : '';
}
window.bgqlTLXacNhanLoat = async function(){
  const ids = [...bgqlTLChon], nut = document.getElementById('bgql-tl-xn'); if (!ids.length) return;
  nut.disabled = true;
  const { ok, loi } = await bgqlLoatChay(ids, _bgqlXN, n => { nut.textContent = `Đang xác nhận ${n}/${ids.length}`; });
  bgqlTLChon = new Set(); bgqlRenderTimeline();
  showToast(`${loi?'':'✓ '}Đã xác nhận ${ok} biên bản${loi?' · '+loi+' lỗi':''}`, loi?'warn':'ok');
};

// ═════════════════════════════════════════════════════════════════════════
//  TAB 3: THỐNG KÊ — dải số · bảng khu vực (trái, bấm để lọc) · bảng cửa hàng (phải, bấm để xem sự vụ)
// ═════════════════════════════════════════════════════════════════════════
let bgqlStatsData = null;        // jsonb từ fn_bg_thong_ke_ch
let bgqlStatsKhuVuc = null;
let bgqlStatsQ = '';
let bgqlStatsCardFilter = 'all'; // all | da_gui | chua_gui | co_sv | khan
let bgqlStatsSort = 'suvu';      // suvu | khan | ten | bb
let bgqlStatsOpenedCh = null;    // cửa hàng đang xổ sự vụ
let bgqlStatsDay = null, bgqlStatsCustomFrom = null, bgqlStatsCustomTo = null;
let bgqlStatsHien = BGQL_MOI_LAN;

// [v17.23] Ẩn sự vụ HỦY khỏi Thống kê cho KHỚP tab Sự vụ: trừ khỏi số đếm + bỏ khỏi danh sách
function bgqlStatsStripHuy(data){
  if (!data || !Array.isArray(data.ds_ch)) return data;
  data.ds_ch.forEach(c => {
    const huy = (Array.isArray(c.su_vu_ds) ? c.su_vu_ds : []).filter(sv => sv.trang_thai === 'HUY');
    if (!huy.length) return;
    c.so_su_vu = Math.max(0, (c.so_su_vu||0) - huy.length);
    c.so_su_vu_khan = Math.max(0, (c.so_su_vu_khan||0) - huy.filter(sv => sv.muc_do === 'KHAN_CAP').length);
    c.su_vu_ds = c.su_vu_ds.filter(sv => sv.trang_thai !== 'HUY');
  });
  return data;
}
async function bgqlLoadStats(){
  const cont = document.getElementById('bgql-stats-content'); if (!cont) return;
  if (!bgqlStatsData) cont.innerHTML = '<div class="ns-empty">Đang tải...</div>'; else cont.classList.add('bgn-cho');
  bgqlStatsThanhCu();
  try {
    const { from, to } = bgqlRangeToDates(bgqlStatsRange);
    const { data, error } = await supa.rpc('fn_bg_thong_ke_ch', { p_tu_ngay: from, p_den_ngay: to, p_khu_vuc: null, p_ma_ch: null });   // lọc khu vực/cửa hàng ngay trên máy → bảng khu vực luôn đủ
    if (error) throw error;
    bgqlStatsData = bgqlStatsStripHuy(data || {});
    bgqlStatsThanhCu();
    bgqlRenderStats();
  } catch(e){ cont.innerHTML = nsLoiHtml(e.message, 'bgqlLoadStats()'); }
  cont.classList.remove('bgn-cho');
}
function bgqlRangeToDates(r){
  const to = nsNgayVN(new Date());
  if (r === 'all') return { from: '2000-01-01', to };
  if (r === 'day') { const d = bgqlStatsDay || to; return { from: d, to: d }; }
  if (r === 'custom') { const a = bgqlStatsCustomFrom || to, b = bgqlStatsCustomTo || to; return a > b ? { from:b, to:a } : { from:a, to:b }; }
  return { from: r === 'week' ? bgqlLuiNgay(7) : r === 'month' ? bgqlLuiNgay(30) : to, to };
}
function bgqlStatsThanhCu(){
  const box = document.getElementById('bgql-tk-cu'); if (!box) return;
  const o = _bgqlOpt, kvs = [...new Set(((bgqlStatsData && bgqlStatsData.ds_ch) || []).map(c=>c.khu_vuc).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  box.innerHTML = `<div class="nsq-cu bgn-cu">
    <input type="search" class="nsh-o tim" aria-label="Tìm cửa hàng" placeholder="Tìm cửa hàng…" value="${escHtml(bgqlStatsQ)}" oninput="bgqlStatsTim(this.value)">
    <div class="bgn-loc-o mo">
      <select class="nsh-o" aria-label="Thời gian" onchange="bgqlSetStatsRange(this.value)">${o('today',bgqlStatsRange,'Hôm nay')}${o('day',bgqlStatsRange,'Chọn ngày')}${o('week',bgqlStatsRange,'7 ngày qua')}${o('month',bgqlStatsRange,'30 ngày qua')}${o('custom',bgqlStatsRange,'Khoảng ngày')}${o('all',bgqlStatsRange,'Mọi lúc')}</select>
      ${kvs.length>1 ? `<select class="nsh-o bgn-dt" aria-label="Khu vực" onchange="bgqlStatsPickKV(this.value)">${o('',bgqlStatsKhuVuc||'','Mọi khu vực')}${kvs.map(k=>o(k,bgqlStatsKhuVuc||'',_bgqlKV(k))).join('')}</select>` : ''}
      <select class="nsh-o bgn-dt" aria-label="Sắp xếp" onchange="bgqlSetStatsSort(this.value)">${o('suvu',bgqlStatsSort,'Nhiều sự vụ')}${o('khan',bgqlStatsSort,'Nhiều khẩn cấp')}${o('bb',bgqlStatsSort,'Ít biên bản')}${o('ten',bgqlStatsSort,'Tên cửa hàng')}</select>
      ${bgqlStatsRange==='day' ? `<input type="date" class="nsh-o" aria-label="Chọn ngày" value="${bgqlStatsDay||''}" onchange="bgqlSetStatsDay(this.value)">` : ''}
      ${bgqlStatsRange==='custom' ? `<input type="date" class="nsh-o" aria-label="Từ ngày" value="${bgqlStatsCustomFrom||''}" onchange="bgqlSetStatsCustomFrom(this.value)"><input type="date" class="nsh-o" aria-label="Đến ngày" value="${bgqlStatsCustomTo||''}" onchange="bgqlSetStatsCustomTo(this.value)">` : ''}
    </div>
    <div class="bgn-nutphai day"><button class="nsh-nut phu nho" onclick="bgqlOpenHeatmap()">Cửa hàng hay có vấn đề</button>${bgqlDungAI() ? '<button class="nsh-nut phu nho" onclick="bgqlOpenDigestConfig()">Cấu hình AI sáng</button>' : ''}<button class="nsh-nut phu nho bgn-xuat" title="Xuất Excel" aria-label="Xuất Excel" onclick="bgqlExportThongKe()">${BGQL_IC.tai}<span>Xuất Excel</span></button></div>
  </div>`;
}
window.bgqlStatsTim = function(v){ bgqlStatsQ = v; clearTimeout(_bgqlTimHen); _bgqlTimHen = setTimeout(() => { bgqlStatsHien = BGQL_MOI_LAN; bgqlRenderStats(); }, 160); };
window.bgqlSetStatsRange = function(r){
  bgqlStatsRange = r;
  if ((r === 'day' && !bgqlStatsDay) || (r === 'custom' && (!bgqlStatsCustomFrom || !bgqlStatsCustomTo))) { bgqlStatsThanhCu(); return; }
  bgqlLoadStats();
};
window.bgqlSetStatsDay = function(v){ bgqlStatsDay = v; if (v) bgqlLoadStats(); };
window.bgqlSetStatsCustomFrom = function(v){ bgqlStatsCustomFrom = v; if (bgqlStatsCustomTo) bgqlLoadStats(); };
window.bgqlSetStatsCustomTo = function(v){ bgqlStatsCustomTo = v; if (bgqlStatsCustomFrom) bgqlLoadStats(); };
window.bgqlStatsPickKV = function(kv){ bgqlStatsKhuVuc = (!kv || bgqlStatsKhuVuc === kv) ? null : kv; bgqlStatsHien = BGQL_MOI_LAN; bgqlStatsThanhCu(); bgqlRenderStats(); };
window.bgqlSetStatsCard = function(c){ bgqlStatsCardFilter = bgqlStatsCardFilter === c ? 'all' : c; bgqlStatsOpenedCh = null; bgqlStatsHien = BGQL_MOI_LAN; bgqlRenderStats(); };
window.bgqlOpenChDetail = function(ma){ bgqlStatsOpenedCh = bgqlStatsOpenedCh === ma ? null : ma; bgqlRenderStats(); };
window.bgqlSetStatsSort = function(s){ bgqlStatsSort = s || 'suvu'; bgqlRenderStats(); };
window.bgqlStatsXemThem = function(){ bgqlStatsHien += BGQL_MOI_LAN; bgqlRenderStats(); };

const BGQL_TK_LOC = { all: () => true, da_gui: c => c.so_bg>0, chua_gui: c => !(c.so_bg>0), co_sv: c => c.so_su_vu>0, khan: c => c.so_su_vu_khan>0 };
function bgqlStatsDs(){ const q = bgqlStatsQ.trim(); return ((bgqlStatsData && bgqlStatsData.ds_ch) || []).filter(c => (!bgqlStatsKhuVuc || c.khu_vuc === bgqlStatsKhuVuc) && (!q || [c.ten_ch, c.ma_ch, c.khu_vuc].filter(Boolean).join(' ').nsCo(q))); }
function bgqlStatsNgay(){ if (bgqlStatsRange === 'all') return 0; const { from, to } = bgqlRangeToDates(bgqlStatsRange); return bgqlSoNgay(from, to); }
function bgqlTong(ds, k){ return ds.reduce((t,c) => t + (Number(c[k])||0), 0); }
function bgqlRenderStats(){
  const cont = document.getElementById('bgql-stats-content'); if (!cont || !bgqlStatsData) return;
  const all = bgqlStatsData.ds_ch || [], ds = bgqlStatsDs(), ngay = bgqlStatsNgay(), tt = bgqlStatsData.tom_tat || {};
  const khongLoc = !bgqlStatsKhuVuc && !bgqlStatsQ.trim();
  const tong = khongLoc && tt.tong_ch ? tt.tong_ch : ds.length, gui = khongLoc && tt.da_gui != null ? tt.da_gui : ds.filter(BGQL_TK_LOC.da_gui).length, chua = khongLoc && tt.chua_gui != null ? tt.chua_gui : tong - gui;
  const n = v => v.toLocaleString('vi-VN'), pt = (a,b) => b ? nsGio(a/b*100, 0) + '%' : '–';
  const sv = bgqlTong(ds,'so_su_vu'), kh = bgqlTong(ds,'so_su_vu_khan'), bb = bgqlTong(ds,'so_bg');
  const o = (k, ten, so, phu, mau) => `<button type="button" class="${mau||''}${bgqlStatsCardFilter===k?' on':''}" aria-pressed="${bgqlStatsCardFilter===k}" onclick="bgqlSetStatsCard('${k}')"><span>${ten}</span><b>${so}</b><small>${phu||'&nbsp;'}</small></button>`;
  const so = `<div class="nsq-so-dai bgn-dai nam">
    ${o('da_gui','Đã gửi', `${n(gui)}<i> / ${n(tong)}</i>`, pt(gui, tong))}
    ${o('chua_gui','Chưa gửi', n(chua), pt(chua, tong), chua ? 'cho' : '')}
    <div><span>Biên bản</span><b>${n(bb)}</b><small>${bgqlTB(bb, ngay)||'&nbsp;'}</small></div>
    ${o('co_sv','Sự vụ', n(sv), bgqlTB(sv, ngay) || n(ds.filter(BGQL_TK_LOC.co_sv).length) + ' cửa hàng')}
    ${o('khan','Khẩn cấp', n(kh), bgqlTB(kh, ngay) || n(ds.filter(BGQL_TK_LOC.khan).length) + ' cửa hàng', kh ? 'loi' : '')}
  </div>`;
  // bảng khu vực
  const theoKV = {}; all.forEach(c => { const k = c.khu_vuc || 'Chưa rõ khu vực'; (theoKV[k] = theoKV[k] || []).push(c); });
  const kvDong = Object.keys(theoKV).sort((a,b)=>a.localeCompare(b,'vi')).map(k => { const d = theoKV[k], g = d.filter(BGQL_TK_LOC.da_gui).length, p = d.length ? g/d.length*100 : 0, s1 = bgqlTong(d,'so_su_vu'), k1 = bgqlTong(d,'so_su_vu_khan');
    return `<button type="button" class="nsq-dong bgn-dkv${bgqlStatsKhuVuc===k?' on':''}" aria-pressed="${bgqlStatsKhuVuc===k}" onclick="bgqlStatsPickKV('${escHtml(k)}')"><span class="nsq-ten"><b>${escHtml(_bgqlKV(k))}</b><i class="bgn-thanh"><i style="width:${p.toFixed(1)}%"></i></i></span><span class="giua nsq-so">${g}/${d.length}</span><span class="giua nsq-so">${s1||'–'}</span><span class="giua nsq-so${k1?' bgn-do':''}">${k1||'–'}</span></button>`; }).join('');
  const kvBang = Object.keys(theoKV).length > 1 ? `<div class="nsq-ds bgn-bkv"><div class="nsq-dau"><span>Khu vực</span><span class="giua">Đã gửi</span><span class="giua">Sự vụ</span><span class="giua">Khẩn cấp</span></div>${kvDong}
    <div class="nsq-dong bgn-dkv tong"><span class="nsq-ten"><b>Tất cả</b></span><span class="giua nsq-so">${all.filter(BGQL_TK_LOC.da_gui).length}/${all.length}</span><span class="giua nsq-so">${bgqlTong(all,'so_su_vu')||'–'}</span><span class="giua nsq-so">${bgqlTong(all,'so_su_vu_khan')||'–'}</span></div></div>` : '';
  // bảng cửa hàng
  const ten = (a,b) => (a.ten_ch||a.ma_ch||'').localeCompare(b.ten_ch||b.ma_ch||'','vi');
  const loc = ds.filter(BGQL_TK_LOC[bgqlStatsCardFilter]).sort((a,b) => bgqlStatsSort === 'ten' ? ten(a,b) : bgqlStatsSort === 'bb' ? (a.so_bg||0)-(b.so_bg||0) || ten(a,b) : bgqlStatsSort === 'khan' ? (b.so_su_vu_khan||0)-(a.so_su_vu_khan||0) || (b.so_su_vu||0)-(a.so_su_vu||0) || ten(a,b) : (b.so_su_vu||0)-(a.so_su_vu||0) || (b.so_su_vu_khan||0)-(a.so_su_vu_khan||0) || ten(a,b));
  const c = (t, k, l) => bgqlCotSap(t, k, bgqlStatsSort, 'bgqlSetStatsSort', l);
  const chBang = `<div class="nsq-ds bgn-bch"><div class="nsq-dau"><span>${c('Cửa hàng','ten')}</span><span class="giua">${c('Biên bản','bb')}</span><span class="giua">${c('Sự vụ','suvu')}</span><span class="giua">${c('Khẩn cấp','khan')}</span><span class="giua">Tình trạng</span><span></span></div>
    ${loc.length ? loc.slice(0, bgqlStatsHien).map(x => bgqlChRowHtml(x, x.ma_ch === bgqlStatsOpenedCh, ngay)).join('') : '<div class="nsh-trong">Không có cửa hàng phù hợp.</div>'}${bgqlChanHtml(Math.min(bgqlStatsHien, loc.length), loc.length, 'bgqlStatsXemThem')}</div>`;
  cont.innerHTML = so + `<div class="bgn-tk${kvBang?'':' mot'}">${kvBang}${chBang}</div>`;
}
function bgqlChRowHtml(c, mo, ngay){
  const co = c.so_su_vu > 0, tb = v => ngay > 1 && v ? `<small>TB ${nsGio(v/ngay)}</small>` : '';
  const nhan = !(c.so_bg>0) ? '<span class="nsh-nhan-tt cho">Chưa gửi</span>' : c.so_su_vu_khan > 0 ? '<span class="nsh-nhan-tt loi">Có khẩn cấp</span>' : co ? '<span class="nsh-nhan-tt">Có sự vụ</span>' : '<span class="nsh-nhan-tt dat">Bình thường</span>';
  return `<div class="nsq-dong bgn-dch${mo?' on':''}${co?' bam':''}"${co?` role="button" tabindex="0" aria-expanded="${mo}" onclick="bgqlOpenChDetail('${escHtml(c.ma_ch)}')"`:''}>
      <div class="nsq-ten"><b>${escHtml(c.ten_ch||c.ma_ch)}</b><span>${escHtml([c.ma_ch, _bgqlKV(c.khu_vuc)].filter(Boolean).join(' · '))}</span></div>
      <div class="giua bgn-so2" data-l="biên bản"><b>${c.so_bg||0}</b>${tb(c.so_bg)}</div><div class="giua bgn-so2${co?'':' khong'}" data-l="sự vụ"><b>${c.so_su_vu||'–'}</b>${tb(c.so_su_vu)}</div><div class="giua bgn-so2${c.so_su_vu_khan?' bgn-do':' khong'}" data-l="khẩn cấp"><b>${c.so_su_vu_khan||'–'}</b></div>
      <div class="giua bgn-c-nhan">${nhan}</div><div class="bgn-c-mui">${co ? BG_IC.xuong : ''}</div>
    </div>${mo && co ? `<div class="bgn-ch-ct">${(c.su_vu_ds||[]).map(bgqlSvDetailHtml).join('')}</div>` : ''}`;
}
function bgqlSvDetailHtml(s){
  return `<button type="button" class="bgn-sv-con" onclick="bgqlOpenSuVuDetail('${s.id}')">${bgNhanMucDo(s.muc_do)}<span class="nsq-ten"><b>${escHtml(s.tieu_de||'')}</b><span>${escHtml((s.mo_ta||'').replace(/\s+/g,' ').trim())}</span></span><span class="nsq-phu">${s.created_at ? bgFmtDateTimeShort(s.created_at) : ''}</span>${bgNhanTrangThai(s.trang_thai, BG_TEN_TT[s.trang_thai]||s.trang_thai)}</button>`;
}

// [v13.33] Ngày dd/mm/yyyy, riêng hôm nay ghi "Hôm nay" ([v18.132] chủ app yêu cầu không ghi "Hôm qua / N ngày trước")
function bgqlFmtDayVN(dateStr){
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d)) return dateStr;
  if (dateStr === nsNgayVN(new Date())) return 'Hôm nay';
  return pad(d.getDate()) + '/' + pad(d.getMonth()+1) + '/' + d.getFullYear();
}

// ═════════════════════════════════════════════════════════════════════════
//  TAB 5: IN ẤN — trái: chọn cửa hàng · phải: xem trước đúng tờ giấy A4 sẽ in
// ═════════════════════════════════════════════════════════════════════════
let bgqlPrintCache = null;        // {ma_ch: {ma_ch, ten_ch, khu_vuc, bg_list:[{id, ngay, time, by, anh_urls[]}], total_anh, total_su_vu}}
let bgqlPrintRange = '7d';        // 'today' | '7d' | '30d' | 'custom'
let bgqlPrintCustomFrom = null, bgqlPrintCustomTo = null;
let bgqlPrintFilterKV = null;
let bgqlPrintQ = '';
let bgqlPrintSelectedCH = new Set();
let bgqlPrintLayout = '1';        // [v13.30] mặc định 1 ảnh / trang
let bgqlPrintFilterSV = 'all';    // 'all' | 'co' | 'binh_thuong'
let bgqlPrintFilterTT = 'all';    // 'all' | 'MOI_TAO' | 'DANG_XU_LY' | 'HOAN_TAT'
let bgqlPrintTrang = 0;           // trang đang xem trước

async function bgqlLoadPrint(){
  const cont = document.getElementById('bgql-print-content');
  if (!bgqlPrintCache) cont.innerHTML = '<div class="ns-empty">Đang tải biên bản...</div>';
  bgqlPrintThanhCu();
  try {
    const { from, to } = bgqlPrintGetRange();
    const { data, error } = await supa.rpc('fn_ban_giao_timeline_ql', { p_tu_ngay: from, p_den_ngay: to, p_ma_ch: null, p_khu_vuc: null, p_limit: 1000000 });
    if (error) throw error;
    const byCH = {};
    (data || []).forEach(bg => {
      const c = byCH[bg.ma_ch] = byCH[bg.ma_ch] || { ma_ch: bg.ma_ch, ten_ch: bg.ten_ch_snapshot, khu_vuc: bg.khu_vuc, bg_list: [], total_anh: 0, total_su_vu: 0, _sv_tt: new Set() };
      const urls = bg.anh_urls || [];
      c.bg_list.push({ id: bg.id, ngay: bg.ngay_ban_giao, time: bg.gio_ban_giao, by: bg.nguoi_ban_giao_ten, anh_urls: urls, so_su_vu: bg.so_su_vu||0, so_khan: bg.so_su_vu_khan||0 });
      c.total_anh += urls.length; c.total_su_vu += (bg.so_su_vu||0);
    });
    bgqlPrintCache = byCH;
    // [v13.70] Trạng thái sự vụ của từng cửa hàng (cho bộ lọc tình trạng xử lý)
    try {
      const { data: svs } = await supa.rpc('fn_su_vu_list', { p_tu_ngay: from, p_den_ngay: to, p_limit: 1000000 });
      (svs||[]).forEach(sv => { const c = byCH[sv.ma_ch]; if (c && sv.trang_thai) c._sv_tt.add(sv.trang_thai); });
    } catch(e){ /* không chặn danh sách */ }
    bgqlPrintThanhCu();
    bgqlRenderPrintList();
  } catch(e){ cont.innerHTML = nsLoiHtml(e.message, 'bgqlLoadPrint()'); }
}
function bgqlPrintGetRange(){
  const to = nsNgayVN(new Date());
  if (bgqlPrintRange === 'custom') { const a = bgqlPrintCustomFrom || to, b = bgqlPrintCustomTo || to; return a > b ? { from:b, to:a } : { from:a, to:b }; }
  return { from: bgqlPrintRange === '7d' ? bgqlLuiNgay(7) : bgqlPrintRange === '30d' ? bgqlLuiNgay(30) : to, to };
}
function bgqlPrintThanhCu(){
  const box = document.getElementById('bgql-in-cu'); if (!box) return;
  const o = _bgqlOpt, khuVucs = [...new Set(Object.values(bgqlPrintCache||{}).map(c=>c.khu_vuc).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  box.innerHTML = `<div class="nsq-cu bgn-cu">
    <input type="search" class="nsh-o tim" aria-label="Tìm cửa hàng" placeholder="Tìm cửa hàng…" value="${escHtml(bgqlPrintQ)}" oninput="bgqlPrintTim(this.value)">
    <div class="bgn-loc-o mo">
      <select class="nsh-o" aria-label="Thời gian" onchange="bgqlPrintSetRange(this.value)">${o('today',bgqlPrintRange,'Hôm nay')}${o('7d',bgqlPrintRange,'7 ngày qua')}${o('30d',bgqlPrintRange,'30 ngày qua')}${o('custom',bgqlPrintRange,'Khoảng ngày')}</select>
      ${khuVucs.length>1 ? `<select class="nsh-o" aria-label="Khu vực" onchange="bgqlPrintSetKV(this.value)">${o('',bgqlPrintFilterKV||'','Mọi khu vực')}${khuVucs.map(k=>o(k,bgqlPrintFilterKV||'',_bgqlKV(k))).join('')}</select>` : ''}
      <select class="nsh-o" aria-label="Sự vụ" onchange="bgqlPrintSetSV(this.value)">${o('all',bgqlPrintFilterSV,'Sự vụ: tất cả')}${o('co',bgqlPrintFilterSV,'Có sự vụ')}${o('binh_thuong',bgqlPrintFilterSV,'Không có sự vụ')}</select>
      <select class="nsh-o" aria-label="Tình trạng xử lý" onchange="bgqlPrintSetTT(this.value)">${o('all',bgqlPrintFilterTT,'Xử lý: tất cả')}${o('MOI_TAO',bgqlPrintFilterTT,'Chưa xử lý')}${o('DANG_XU_LY',bgqlPrintFilterTT,'Đang xử lý')}${o('HOAN_TAT',bgqlPrintFilterTT,'Hoàn tất')}</select>
      ${bgqlPrintRange==='custom' ? `<input type="date" class="nsh-o" aria-label="Từ ngày" value="${bgqlPrintCustomFrom||''}" onchange="bgqlPrintSetCustomFrom(this.value)"><input type="date" class="nsh-o" aria-label="Đến ngày" value="${bgqlPrintCustomTo||''}" onchange="bgqlPrintSetCustomTo(this.value)">` : ''}
    </div>
  </div>`;
}
window.bgqlPrintTim = function(v){ bgqlPrintQ = v; clearTimeout(_bgqlTimHen); _bgqlTimHen = setTimeout(bgqlRenderPrintList, 160); };
window.bgqlPrintSetCustomFrom = function(v){ bgqlPrintCustomFrom = v; if (bgqlPrintCustomTo) bgqlLoadPrint(); };
window.bgqlPrintSetCustomTo = function(v){ bgqlPrintCustomTo = v; if (bgqlPrintCustomFrom) bgqlLoadPrint(); };
window.bgqlPrintSetRange = function(r){ bgqlPrintRange = r; if (r === 'custom' && !(bgqlPrintCustomFrom && bgqlPrintCustomTo)) { bgqlPrintThanhCu(); return; } bgqlPrintSelectedCH.clear(); bgqlLoadPrint(); };
function bgqlPrintLocLai(){ bgqlPrintSelectedCH.clear(); bgqlPrintThanhCu(); bgqlRenderPrintList(); }
window.bgqlPrintSetKV = function(v){ bgqlPrintFilterKV = v || null; bgqlPrintLocLai(); };
window.bgqlPrintSetSV = function(v){ bgqlPrintFilterSV = v || 'all'; bgqlPrintLocLai(); };
window.bgqlPrintSetTT = function(v){ bgqlPrintFilterTT = v || 'all'; bgqlPrintLocLai(); };

function bgqlPrintDs(){   // cửa hàng khớp bộ lọc, xếp theo tên
  const q = bgqlPrintQ.trim();
  return Object.values(bgqlPrintCache || {}).filter(c => (!bgqlPrintFilterKV || c.khu_vuc === bgqlPrintFilterKV)
    && (bgqlPrintFilterSV === 'all' || (bgqlPrintFilterSV === 'co') === (c.total_su_vu > 0))
    && (bgqlPrintFilterTT === 'all' || c._sv_tt.has(bgqlPrintFilterTT))
    && (!q || [c.ten_ch, c.ma_ch].filter(Boolean).join(' ').nsCo(q))).sort((a,b) => (a.ten_ch||'').localeCompare(b.ten_ch||'', 'vi'));
}
function bgqlRenderPrintList(){
  const cont = document.getElementById('bgql-print-content'), arr = bgqlPrintDs();
  const coMa = new Set(arr.map(c => c.ma_ch)); bgqlPrintSelectedCH = new Set([...bgqlPrintSelectedCH].filter(m => coMa.has(m)));   // không in cửa hàng đã bị lọc khỏi danh sách
  if (!arr.length){ cont.innerHTML = '<div class="nsq-ds"><div class="nsh-trong">Không có biên bản trong khoảng thời gian này.</div></div>'; return; }
  cont.innerHTML = `<div class="bgn-in2">
    <div class="nsq-ds bgn-bin co-chon">
      <div class="nsq-dau"><label class="bgn-o"><input type="checkbox" id="bgql-in-het" aria-label="Chọn tất cả" onchange="bgqlPrintToggleAll()"></label><span>Cửa hàng</span><span class="giua">Biên bản</span><span class="giua">Ảnh</span><span class="giua">Sự vụ</span><span></span></div>
      ${arr.map(ch => { const on = bgqlPrintSelectedCH.has(ch.ma_ch); return `<div class="nsq-dong bgn-din${on?' chon':''}" data-id="${escHtml(ch.ma_ch)}" onclick="if(!event.target.closest('.bgn-o,button'))bgqlPrintToggleCH('${escHtml(ch.ma_ch)}')">
        <label class="bgn-o"><input type="checkbox" aria-label="Chọn ${escHtml(ch.ten_ch||ch.ma_ch)}"${on?' checked':''} onchange="bgqlPrintToggleCH('${escHtml(ch.ma_ch)}')"></label>
        <div class="nsq-ten"><b>${escHtml(ch.ten_ch||ch.ma_ch)}</b><span>${escHtml([ch.ma_ch, _bgqlKV(ch.khu_vuc)].filter(Boolean).join(' · '))}</span></div>
        <div class="giua bgn-so2" data-l="biên bản"><b>${ch.bg_list.length}</b></div><div class="giua bgn-so2" data-l="ảnh"><b>${ch.total_anh||'–'}</b></div><div class="giua bgn-so2" data-l="sự vụ"><b>${ch.total_su_vu||'–'}</b></div>
        <div class="nsq-viec">${ch.total_anh ? `<button class="nsq-nut hinh" title="Xem ảnh" aria-label="Xem ảnh" onclick="bgqlPrintOpenGallery('${escHtml(ch.ma_ch)}', 0)">${BG_IC.anh}</button>` : ''}</div>
      </div>`; }).join('')}
    </div>
    <div class="nsh-the bgn-xt">
      <div class="bgn-xt-dau"><div class="nsh-doan" role="group" aria-label="Số ảnh mỗi trang">${['1','2','4'].map(l => `<button class="${bgqlPrintLayout===l?'on':''}" data-l="${l}" onclick="bgqlPrintSetLayout('${l}')">${l} ảnh</button>`).join('')}</div>
        <button class="nsh-nut nho" id="bgql-print-btn" onclick="bgqlDoPrint()" disabled>${BGQL_IC.in}<span id="bgql-print-count">In</span></button></div>
      <div class="bgn-giay" id="bgql-in-giay"><div class="nsh-trong">Chọn cửa hàng bên trái để xem trước bản in.</div></div>
      <div class="bgn-xt-chan" id="bgql-in-trang"></div>
    </div>
  </div>`;
  bgqlPrintUpdateBtnState();
}
window.bgqlPrintSetLayout = function(l){ bgqlPrintLayout = l; bgqlPrintTrang = 0; document.querySelectorAll('.bgn-xt-dau .nsh-doan button').forEach(b => b.classList.toggle('on', b.getAttribute('data-l') === l)); bgqlPrintUpdateBtnState(); };
window.bgqlPrintToggleCH = function(ma){
  const on = !bgqlPrintSelectedCH.has(ma); if (on) bgqlPrintSelectedCH.add(ma); else bgqlPrintSelectedCH.delete(ma);
  const d = [...document.querySelectorAll('#bgql-print-content .bgn-din')].find(x => x.getAttribute('data-id') === ma);
  if (d) { d.classList.toggle('chon', on); d.querySelector('input').checked = on; }
  const i = on ? bgqlPrintCacTrang().findIndex(p => p.ch.ma_ch === ma) : bgqlPrintTrang;   // xem ngay trang đầu của cửa hàng vừa chọn
  bgqlPrintTrang = Math.max(0, i);
  bgqlPrintUpdateBtnState();
};
window.bgqlPrintToggleAll = function(){   // theo bộ lọc hiện tại (trước: chọn cả cửa hàng đã bị lọc ẩn)
  const ma = bgqlPrintDs().map(c => c.ma_ch), het = ma.length && bgqlPrintSelectedCH.size === ma.length;
  bgqlPrintSelectedCH = new Set(het ? [] : ma); bgqlPrintTrang = 0;
  document.querySelectorAll('#bgql-print-content .bgn-din').forEach(d => { d.classList.toggle('chon', !het); d.querySelector('input').checked = !het; });
  bgqlPrintUpdateBtnState();
};
// Các trang sẽ in: [{ch, imgs:[{url,bg}], pageNum, totalPages}]
function bgqlPrintCacTrang(){
  const sl = parseInt(bgqlPrintLayout, 10) || 1, pages = [];
  Array.from(bgqlPrintSelectedCH).map(m => (bgqlPrintCache||{})[m]).filter(Boolean).sort((a,b) => (a.ten_ch||'').localeCompare(b.ten_ch||'', 'vi')).forEach(ch => {
    const anh = []; ch.bg_list.forEach(bg => (bg.anh_urls||[]).forEach(url => anh.push({ url, bg })));
    for (let i = 0; i < anh.length; i += sl) pages.push({ ch, imgs: anh.slice(i, i+sl), pageNum: Math.floor(i/sl)+1, totalPages: Math.ceil(anh.length/sl) });
  });
  return pages;
}
function bgqlPrintUpdateBtnState(){
  const btn = document.getElementById('bgql-print-btn'), cnt = document.getElementById('bgql-print-count'), het = document.getElementById('bgql-in-het'); if (!btn || !cnt) return;
  const pages = bgqlPrintCacTrang(), n = bgqlPrintSelectedCH.size, tong = document.querySelectorAll('#bgql-print-content .bgn-din').length;
  cnt.textContent = pages.length ? `In ${pages.length.toLocaleString('vi-VN')} trang` : 'In';
  btn.disabled = !pages.length;
  if (het) { het.checked = n > 0 && n === tong; het.indeterminate = n > 0 && n < tong; }
  bgqlPrintXemTruoc(pages);
}
// Xem trước: cùng khuôn HTML + CSS với bản in, đặt trong khung A4 (794×1123) thu nhỏ cho vừa cột
function bgqlPrintXemTruoc(pages){
  const giay = document.getElementById('bgql-in-giay'), chan = document.getElementById('bgql-in-trang'); if (!giay || !chan) return;
  if (!pages.length) { giay.classList.remove('co'); giay.innerHTML = `<div class="nsh-trong">${bgqlPrintSelectedCH.size ? 'Cửa hàng đã chọn chưa có ảnh để in.' : 'Chọn cửa hàng bên trái để xem trước bản in.'}</div>`; chan.innerHTML = ''; return; }
  const i = bgqlPrintTrang = Math.min(Math.max(0, bgqlPrintTrang), pages.length-1);
  let f = giay.querySelector('iframe');
  if (!f) { giay.classList.add('co'); giay.innerHTML = '<iframe title="Xem trước bản in" tabindex="-1"></iframe>'; f = giay.querySelector('iframe'); const d = f.contentDocument; d.open(); d.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><style>${bgqlPrintCss()} body{padding:12mm 14mm} .print-page{height:calc(297mm - 24mm)}</style></head><body></body></html>`); d.close(); }
  f.contentDocument.body.innerHTML = bgqlPrintTrangHtml(pages[i]);
  f.style.transform = `scale(${giay.clientWidth/794})`;
  chan.innerHTML = `<button class="nsq-nut hinh" aria-label="Trang trước" onclick="bgqlPrintLat(-1)"${i?'':' disabled'}>${BGQL_IC.trai}</button><span>Trang <b>${i+1}</b> / ${pages.length}</span><button class="nsq-nut hinh" aria-label="Trang sau" onclick="bgqlPrintLat(1)"${i<pages.length-1?'':' disabled'}>${BGQL_IC.phai}</button>`;
}
window.bgqlPrintLat = function(d){ bgqlPrintTrang += d; bgqlPrintXemTruoc(bgqlPrintCacTrang()); };
window.addEventListener('resize', () => { const g = document.getElementById('bgql-in-giay'), f = g && g.querySelector('iframe'); if (f && g.clientWidth) f.style.transform = `scale(${g.clientWidth/794})`; });

// Xem ảnh của một cửa hàng, lướt qua lại ([v18.249] bộ xem ảnh chung)
window.bgqlPrintOpenGallery = function(ma_ch, startIdx){
  const ch = (bgqlPrintCache||{})[ma_ch]; if (!ch) return;
  const imgs = []; ch.bg_list.forEach(bg => (bg.anh_urls||[]).forEach(u => imgs.push(u)));
  if (imgs.length) nsXemAnh(imgs.map(u => ({ src: u, ten: ch.ten_ch || ch.ma_ch })), Math.max(0, Math.min(startIdx||0, imgs.length-1)));
};

// ─── Khuôn tờ giấy (GIỮ NGUYÊN bố cục bản in đang dùng) ──
function bgqlPrintCss(){ return `
@page { size: A4; margin: 12mm 14mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; padding: 0; background: #fff; color: #000; font-family: 'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, sans-serif; }
.print-page { 
  page-break-after: always; page-break-inside: avoid;
  break-after: page; break-inside: avoid;
  width: 100%; height: 100vh;
  display: flex; flex-direction: column;
  overflow: hidden;
}
.print-page:last-child { page-break-after: auto !important; break-after: auto !important; }
.print-header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 6mm; margin-bottom: 6mm; border-bottom: 1.5pt solid #12305A; flex-shrink: 0; }
.print-header-l { flex: 1; }
.print-ch-name { font-size: 16pt; font-weight: 800; color: #12305A; line-height: 1.15; margin-bottom: 2mm; }
.print-ch-sub { font-size: 10pt; font-weight: 600; color: #465872; }
.print-header-r { text-align: right; font-size: 9.5pt; color: #465872; font-weight: 600; line-height: 1.5; }
.print-header-r b { color: #12305A; font-weight: 800; }
.print-grid { flex: 1 1 auto; display: grid; gap: 6mm; min-height: 0; overflow: hidden; }
.print-layout-1 .print-grid { grid-template-columns: 1fr; grid-template-rows: 1fr; }
.print-layout-2 .print-grid { grid-template-columns: 1fr; grid-template-rows: repeat(2, 1fr); }
.print-layout-4 .print-grid { grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(2, 1fr); }
.print-cell { display: flex; flex-direction: column; background: #fff; border: 0.5pt solid #C5D3E5; border-radius: 2pt; overflow: hidden; min-height: 0; page-break-inside: avoid; break-inside: avoid; }
.print-cell-img { flex: 1 1 auto; overflow: hidden; display: flex; align-items: center; justify-content: center; padding: 3mm; min-height: 0; }
.print-cell-img img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; display: block; }
.print-cell-meta { padding: 2.5mm 4mm; font-size: 8.5pt; color: #0F1E38; background: #F1F6FC; border-top: 0.5pt solid #C5D3E5; flex-shrink: 0; font-weight: 400; }
.print-cell-meta b { color: #12305A; font-weight: 600; }
.print-footer { margin-top: 5mm; padding-top: 3mm; border-top: 0.5pt solid #C5D3E5; display: flex; justify-content: space-between; font-size: 8.5pt; color: #62748F; flex-shrink: 0; }
.print-footer b { color: #12305A; }
`; }
function bgqlPrintTrangHtml(p){
  const printDateStr = new Date().toLocaleDateString('vi-VN', {day:'2-digit', month:'2-digit', year:'numeric'});
  const esc = s => String(s||'').replace(/[<>&"\']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"\'":'&#39;'})[c]);
  return `
<div class="print-page print-layout-${parseInt(bgqlPrintLayout, 10) || 1}">
  <div class="print-header">
    <div class="print-header-l">
      <div class="print-ch-name">${esc(p.ch.ten_ch||p.ch.ma_ch)}</div>
      <div class="print-ch-sub">${esc(p.ch.ma_ch)} · Biên bản bàn giao ca</div>
    </div>
    <div class="print-header-r">
      <div>Ngày in: <b>${printDateStr}</b></div>
      <div>Trang <b>${p.pageNum}/${p.totalPages}</b></div>
    </div>
  </div>
  <div class="print-grid">
    ${p.imgs.map(({url, bg}) => `
      <div class="print-cell">
        <div class="print-cell-img"><img src="${esc(url)}" crossorigin="anonymous"></div>
        <div class="print-cell-meta">
          <b>${esc(bg.by||'-')}</b> · Lúc ${(bg.time||'').slice(0,5)} ngày ${bg.ngay}${bg.so_su_vu>0?` · <b style="color:#BE2D37">${bg.so_su_vu} sự vụ</b>`:''}
        </div>
      </div>
    `).join('')}
  </div>
  <div class="print-footer">
    <span>Nón Sơn · Hệ thống chấm công &amp; bàn giao</span>
    <span>Cửa hàng: <b>${esc(p.ch.ma_ch)}</b></span>
  </div>
</div>
`;
}
window.bgqlDoPrint = async function(){
  // [v13.37] In qua IFRAME ẨN cách ly hoàn toàn: in thân trang chính luôn lộ các trang khác → ra trang trắng
  if (!bgqlPrintSelectedCH.size){ showToast('Vui lòng chọn ít nhất 1 cửa hàng', 'warn'); return; }
  const pages = bgqlPrintCacTrang();
  if (pages.length === 0) { showToast('Không có ảnh để in', 'warn'); return; }
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>In biên bản bàn giao · Nón Sơn</title><style>${bgqlPrintCss()}</style></head><body>${pages.map(bgqlPrintTrangHtml).join('')}</body></html>`;
  // Xóa iframe cũ nếu có
  const old = document.getElementById('bgql-print-iframe');
  if (old) old.remove();
  
  showToast('Đang chuẩn bị bản in...', 'info');
  
  // Tạo iframe ẩn — sandbox HOÀN TOÀN tách biệt với app
  const iframe = document.createElement('iframe');
  iframe.id = 'bgql-print-iframe';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;z-index:-1;';
  document.body.appendChild(iframe);
  
  // Write HTML vào iframe
  const idoc = iframe.contentDocument || iframe.contentWindow.document;
  idoc.open();
  idoc.write(html);
  idoc.close();
  
  // Đợi ảnh load TRONG IFRAME
  const imgs = idoc.querySelectorAll('img');
  await Promise.all(Array.from(imgs).map(img => {
    if (img.complete && img.naturalHeight > 0) return Promise.resolve();
    return new Promise(resolve => {
      img.addEventListener('load', resolve, {once:true});
      img.addEventListener('error', resolve, {once:true});
      setTimeout(resolve, 5000);  // Safety 5s/ảnh
    });
  }));
  
  // Đợi 1 frame để layout settle
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  
  // Print iframe (KHÔNG print body chính)
  try {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  } catch(e) {
    console.error('Print error:', e);
    showToast('Lỗi mở dialog in: ' + e.message, 'warn');
  }
  
  // Cleanup sau 3s (đủ cho user thấy dialog + cancel/in xong)
  setTimeout(() => { 
    try { iframe.remove(); } catch(e){}
  }, 3000);
};



// ═════════════════════════════════════════════════════════════════════════
//  [v13.38] HEATMAP — CH hay có vấn đề (30 ngày)
// ═════════════════════════════════════════════════════════════════════════
window.bgqlOpenHeatmap = async function(){
  const body = bgqlHopMo('Cửa hàng hay có vấn đề · 30 ngày', '<div class="ns-empty">Đang phân tích...</div>'); if (!body) return;
  try {
    const { data, error } = await supa.rpc('fn_bg_heatmap_ch', {});
    if (error) throw error;
    const arr = Array.isArray(data) ? data : [];
    if (arr.length === 0) { body.innerHTML = '<div class="nsh-trong">Chưa có dữ liệu sự vụ 30 ngày qua.</div>'; return; }
    body.innerHTML = '<div class="bgn-phang">' + arr.map((c, i) => `
      <div class="nsh-dong bam" onclick="bgqlOpenThietBi('${escHtml(c.ma_ch)}','${escHtml(c.ten_ch||c.ma_ch)}')">
        <div class="bgn-hang-so${i<3?' dau':''}">${i+1}</div>
        <div class="nsh-dong-chu">
          <b>${escHtml(c.ten_ch||c.ma_ch)}</b>
          <span>${escHtml(c.ma_ch)}${c.khu_vuc?' · '+escHtml(c.khu_vuc):''}</span>
          ${(c.lap_lai && c.lap_lai.length>0)?`<span>${c.lap_lai.map(l=>`${escHtml(l.ten)} ×${l.so_lan}`).join(' · ')}</span>`:''}
        </div>
        <div class="bgn-cap-so"><div><b>${c.tong_su_vu}</b><small>sự vụ</small></div>${c.so_khan>0?`<div class="loi"><b>${c.so_khan}</b><small>khẩn</small></div>`:''}</div>
        ${BG_IC.mui}
      </div>
    `).join('') + '</div>';
  } catch(e){
    body.innerHTML = `<div class="nsh-bao loi">Lỗi: ${escHtml(e.message)}</div>`;
  }
};

// ═════════════════════════════════════════════════════════════════════════
//  [v13.38] LỊCH SỬ THIẾT BỊ — hạng mục hư lặp lại của 1 CH (6 tháng)
// ═════════════════════════════════════════════════════════════════════════
window.bgqlOpenThietBi = async function(ma_ch, ten_ch){
  const body = bgqlHopMo('Lịch sử thiết bị · ' + (ten_ch||ma_ch), '<div class="ns-empty">Đang tải...</div>'); if (!body) return;
  try {
    const { data, error } = await supa.rpc('fn_thiet_bi_history', { p_ma_ch: ma_ch });
    if (error) throw error;
    const arr = Array.isArray(data) ? data : [];
    if (arr.length === 0) { body.innerHTML = '<div class="nsh-trong">Cửa hàng này không có hạng mục hư hỏng trong 6 tháng.</div>'; return; }
    body.innerHTML = `<div class="nsh-bao"><span>Thống kê tài sản hư hỏng 6 tháng gần nhất. Hạng mục từ 3 lần trở lên nên cân nhắc thay mới.</span></div><div class="bgn-phang">` +
      arr.map(t => `
      <div class="bgn-tb">
        <div class="bgn-sv-dau"><b class="bgn-sv-ten">${escHtml(t.hang_muc)}</b><span class="bgn-day"></span><span class="nsh-nhan-tt${t.canh_bao_thay_moi?' loi':''}">${t.so_lan} lần</span></div>
        ${t.canh_bao_thay_moi?'<div class="bgn-tb-nhac">Hư lặp lại nhiều - đề xuất thay mới thay vì sửa</div>':''}
        ${(t.chi_tiet||[]).slice(0,5).map(c=>`<div class="bgn-tb-d"><span>${c.ngay} · ${escHtml(c.mo_ta||'')}</span><small class="${c.trang_thai==='HOAN_TAT'?'dat':'cho'}">${c.trang_thai==='HOAN_TAT'?'Đã xử lý':'Đang mở'}</small></div>`).join('')}
      </div>
    `).join('') + '</div>';
  } catch(e){
    body.innerHTML = `<div class="nsh-bao loi">Lỗi: ${escHtml(e.message)}</div>`;
  }
};

// ═════════════════════════════════════════════════════════════════════════
//  [v13.38] EXPORT CSV (Excel mở được) — sự vụ + thống kê
// ═════════════════════════════════════════════════════════════════════════

// [v13.74] Xuất Excel thật (.xlsx) qua SheetJS
function _bgqlLoadSheetJS(){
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
async function bgqlExportXlsx(filename, sheetName, headers, rows){
  try {
    const XLSX = await _bgqlLoadSheetJS();
    const aoa = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = headers.map((_, ci) => {
      let max = 8;
      aoa.forEach(r => { const v = r[ci]!=null?String(r[ci]):''; if (v.length>max) max=v.length; });
      return { wch: Math.min(max+2, 45) };
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName || 'Sheet1');
    XLSX.writeFile(wb, filename);
  } catch(e){ showToast('Lỗi xuất Excel: ' + e.message, 'warn'); }
}
window.bgqlExportSuVu = function(){
  const arr = bgqlGetFilteredSuVu();
  if (arr.length === 0) { showToast('Không có dữ liệu để xuất', 'warn'); return; }
  const fmtT = t => t ? new Date(t).toLocaleString('vi-VN') : '';
  bgqlExportXlsx(
    'su_vu_' + nsHomNayVN() + '.xlsx',
    'Sự vụ',
    ['Mã sự vụ','Cửa hàng','Mã CH','Tiêu đề','Mô tả','Mức độ','Trạng thái','Người tạo','Người phụ trách','Người xử lý','Phản hồi','Hạn xử lý','Tạo lúc'],
    arr.map(s => [
      s.ma_sv||'', s.ten_ch_snapshot||'', s.ma_ch||'', s.tieu_de||'', s.mo_ta||'',
      ({ KHAN_CAP:'Khẩn cấp', QUAN_TRONG:'Quan trọng', CAN_THIET:'Cần thiết' })[s.muc_do]||s.muc_do||'', BG_TEN_TT[s.trang_thai]||s.trang_thai||'', s.nguoi_tao_ten||'', s.nguoi_phu_trach_ten||'',
      s.nguoi_xu_ly_ten||'', s.phan_hoi_xu_ly||'', fmtT(s.deadline_xu_ly), fmtT(s.created_at)
    ])
  );
  showToast('✓ Đã xuất ' + arr.length + ' sự vụ', 'ok');
};

window.bgqlExportThongKe = function(){
  const ds = bgqlStatsDs().filter(BGQL_TK_LOC[bgqlStatsCardFilter]), ngay = bgqlStatsNgay(), tb = v => ngay ? Math.round((v||0)/ngay*10)/10 : '';   // đúng bộ lọc đang xem
  if (ds.length === 0) { showToast('Không có dữ liệu để xuất', 'warn'); return; }
  bgqlExportXlsx(
    'thong_ke_bg_' + nsHomNayVN() + '.xlsx',
    'Thống kê',
    ['Mã CH','Tên CH','Khu vực','Đã gửi','Số biên bản','Biên bản TB/ngày','Số sự vụ','Sự vụ TB/ngày','Số khẩn cấp'],
    ds.map(c => [c.ma_ch||'', c.ten_ch||'', c.khu_vuc||'', c.so_bg>0?'Có':'Chưa', c.so_bg||0, tb(c.so_bg), c.so_su_vu||0, tb(c.so_su_vu), c.so_su_vu_khan||0])   // trước đọc cột da_gui không có trong dữ liệu → luôn ra "Chưa"
  );
  showToast('✓ Đã xuất ' + ds.length + ' cửa hàng', 'ok');
};

// ═════════════════════════════════════════════════════════════════════════
//  [v13.39] CẤU HÌNH AI TỔNG HỢP SÁNG — quản lý người nhận (ADMIN)
// ═════════════════════════════════════════════════════════════════════════
let bgqlDigestOptions = null;

window.bgqlOpenDigestConfig = async function(){
  const body = bgqlHopMo('Cấu hình AI Tổng hợp sáng', '<div class="ns-empty">Đang tải...</div>'); if (!body) return;
  await bgqlRenderDigestConfig();
};

async function bgqlRenderDigestConfig(){
  const body = document.getElementById('bgql-svd-body');
  if (!body) return;
  try {
    const [listRes, optRes, enRes] = await Promise.all([
      supa.rpc('fn_digest_recipients_list'),
      supa.rpc('fn_digest_options'),
      supa.from('app_settings').select('value').eq('key','digest.enabled').single().then(r=>r).catch(()=>({data:null}))
    ]);
    const list = Array.isArray(listRes.data) ? listRes.data : [];
    bgqlDigestOptions = optRes.data || { roles: [], bo_phan: [] };
    const enabled = enRes.data && (enRes.data.value === true || enRes.data.value === 'true');

    const loaiLabel = { NGUOI:'Người', ROLE:'Vai trò', BO_PHAN:'Bộ phận' };

    body.innerHTML = `
      <div class="nsh-bao"><span>AI đọc toàn bộ biên bản và sự vụ của ngày vừa qua, gửi bản phân tích chi tiết lúc 07:00 mỗi sáng. Số tiền chỉ hiển thị khi có lệch tiền.</span></div>
      <div class="bgn-hang">
        <div class="bgn-hang-ten">Trạng thái: <b class="${enabled?'bgn-dat':''}">${enabled?'Đang bật':'Đã tắt'}</b></div>
        <button class="nsh-nut nho${enabled?' phu':''}" onclick="bgqlDigestToggle(${!enabled})">${enabled?'Tắt':'Bật'}</button>
      </div>
      <div class="bgn-muc"><div class="bgn-nhan">Người nhận hiện tại (${list.length})</div>
        ${list.length===0 ? '<div class="nsh-trong">Chưa có người nhận nào.</div>' :
          '<div class="bgn-phang">' + list.map(r => `
            <div class="nsh-dong">
              <div class="nsh-dong-chu"><b>${escHtml(r.ten_hien_thi||r.gia_tri)}</b><span>${loaiLabel[r.loai]||r.loai}${!r.active?' · đã tắt':''}</span></div>
              <button class="nsh-icon nguy" onclick="bgqlDigestRemove('${r.id}')" aria-label="Xóa">${BG_IC.thung}</button>
            </div>`).join('') + '</div>'}
      </div>
      <div class="bgn-muc"><div class="bgn-nhan">Thêm người nhận</div>
        <div class="bgn-cot">
          <select class="nsh-o" id="bgql-dg-loai" onchange="bgqlDigestLoaiChange()">
            <option value="NGUOI">Người cụ thể</option>
            <option value="ROLE">Theo vai trò</option>
            <option value="BO_PHAN">Theo bộ phận</option>
          </select>
          <div id="bgql-dg-value-wrap" class="bgn-cot">
            <input type="text" class="nsh-o tim" id="bgql-dg-search" placeholder="Tìm theo tên hoặc mã..." oninput="bgqlDigestSearchPerson(this.value)" autocomplete="off">
            <div id="bgql-dg-search-results" class="bgn-kq"></div>
          </div>
        </div>
      </div>
    `;
  } catch(e){
    body.innerHTML = `<div class="nsh-bao loi">Lỗi: ${escHtml(e.message)}</div>`;
  }
}

window.bgqlDigestLoaiChange = function(){
  const loai = document.getElementById('bgql-dg-loai').value;
  const wrap = document.getElementById('bgql-dg-value-wrap');
  if (!wrap) return;
  if (loai === 'NGUOI') {
    wrap.innerHTML = `<input type="text" class="nsh-o tim" id="bgql-dg-search" placeholder="Tìm theo tên hoặc mã..." oninput="bgqlDigestSearchPerson(this.value)" autocomplete="off">
      <div id="bgql-dg-search-results" class="bgn-kq"></div>`;
  } else {
    const opts = loai === 'ROLE' ? (bgqlDigestOptions.roles||[]) : (bgqlDigestOptions.bo_phan||[]);
    wrap.innerHTML = `<select class="nsh-o" id="bgql-dg-select">
        ${opts.length===0?'<option value="">(không có)</option>':opts.map(o=>`<option value="${escHtml(o)}">${escHtml(o)}</option>`).join('')}
      </select>
      <button class="nsh-nut full" onclick="bgqlDigestAddRoleOrDept()">Thêm</button>`;
  }
};

let bgqlDigestSearchTimer = null;
window.bgqlDigestSearchPerson = function(kw){
  clearTimeout(bgqlDigestSearchTimer);
  const box = document.getElementById('bgql-dg-search-results');
  if (!box) return;
  if (!kw || kw.length < 1) { box.innerHTML = ''; return; }
  bgqlDigestSearchTimer = setTimeout(async () => {
    try {
      const { data } = await supa.rpc('fn_search_nguoi_xu_ly', { p_keyword: kw, p_limit: 8 });
      const arr = Array.isArray(data) ? data : [];
      box.innerHTML = arr.length===0 ? '<div class="bgql-stats-dd-empty">Không tìm thấy</div>' :
        arr.map(p => `<div class="bgql-stats-dd-it" onclick="bgqlDigestAddPerson('${escHtml(p.ma)}','${escHtml((p.ten||'').replace(/'/g,''))}')">
          <b>${escHtml(p.ten)}</b> <small>${escHtml(p.ma)}${p.ch_or_role?' · '+escHtml(p.ch_or_role):''}</small>
        </div>`).join('');
    } catch(e){ box.innerHTML = ''; }
  }, 250);
};

window.bgqlDigestAddPerson = async function(ma, ten){
  await bgqlDigestDoAdd('NGUOI', ma, ten);
};
window.bgqlDigestAddRoleOrDept = async function(){
  const loai = document.getElementById('bgql-dg-loai').value;
  const sel = document.getElementById('bgql-dg-select');
  if (!sel || !sel.value) { showToast('Chưa chọn giá trị', 'warn'); return; }
  await bgqlDigestDoAdd(loai, sel.value, sel.value);
};

async function bgqlDigestDoAdd(loai, giaTri, ten){
  try {
    const { data, error } = await supa.rpc('fn_digest_recipient_add', {
      p_ma_nv: SESSION.ma, p_loai: loai, p_gia_tri: giaTri, p_ten: ten
    });
    if (error || (data && data.ok === false)) throw new Error((data&&data.error)||(error||{}).message);
    showToast('✓ Đã thêm người nhận', 'ok');
    bgqlRenderDigestConfig();
  } catch(e){ showToast('⚠ ' + e.message, 'warn'); }
}

window.bgqlDigestRemove = async function(id){
  if (!await bgHoi('Xóa người nhận này khỏi danh sách nhận bản tổng hợp?', 'Xóa người nhận', 'Xóa', true)) return;
  try {
    const { data, error } = await supa.rpc('fn_digest_recipient_remove', { p_ma_nv: SESSION.ma, p_id: id });
    if (error || (data && data.ok === false)) throw new Error((data&&data.error)||(error||{}).message);
    showToast('✓ Đã xóa', 'ok');
    bgqlRenderDigestConfig();
  } catch(e){ showToast('⚠ ' + e.message, 'warn'); }
};

window.bgqlDigestToggle = async function(turnOn){
  try {
    // [v18.248] Qua hàm máy chủ có kiểm quyền ADMIN + mã phiên (thôi ghi thẳng bảng app_settings)
    const { data: _r, error } = await supa.rpc('fn_admin_set_setting', { p_admin: SESSION.ma, p_key: 'digest.enabled', p_value: !!turnOn });
    if (error) throw error;
    if (!_r || !_r.success) throw new Error((_r && _r.error) || 'Không lưu được');
    showToast(turnOn?'✓ Đã bật bản tổng hợp sáng':'Đã tắt bản tổng hợp sáng', 'ok');
    bgqlRenderDigestConfig();
  } catch(e){ showToast('⚠ ' + e.message, 'warn'); }
};



// ═════════════════════════════════════════════════════════════════════════
//  TAB 4: AI BÁO CÁO — trái: lịch sử · phải: đọc báo cáo (điện thoại: mở hộp)
// ═════════════════════════════════════════════════════════════════════════
let bgqlAibcSelectedRange = '7d';  // today | 7d | 30d | custom
let bgqlAibcCustomFrom = null, bgqlAibcCustomTo = null;
let bgqlAibcCache = null;
let bgqlAibcGenerating = false;
let bgqlAibcMo = null;             // báo cáo đang mở
const _bgqlAibcNho = {};

window.bgqlLoadAiBaoCao = async function(){
  bgqlRenderAibcUI();
  if (!bgqlAibcCache) await bgqlAibcLoadHistory(); else bgqlAibcRenderHistory();
};
function bgqlRenderAibcUI(){
  const cont = document.getElementById('bgql-aibc-content'); if (!cont) return;
  if (!bgqlDungAI()) { cont.innerHTML = '<div class="nsq-ds"><div class="nsh-trong">Tính năng dành cho ADMIN.</div></div>'; return; }
  const r = bgqlAibcSelectedRange, n = (k,l) => `<button class="${r===k?'on':''}" onclick="bgqlAibcSetRange('${k}')">${l}</button>`;
  const cu = `<div class="nsh-doan bgn-doan">${n('today','Hôm nay')}${n('7d','7 ngày')}${n('30d','30 ngày')}${n('custom','Chọn ngày')}</div>
    ${r==='custom' ? `<input type="date" class="nsh-o bgn-o-ngay" aria-label="Từ ngày" value="${bgqlAibcCustomFrom||''}" onchange="bgqlAibcCustomFrom=this.value"><input type="date" class="nsh-o bgn-o-ngay" aria-label="Đến ngày" value="${bgqlAibcCustomTo||''}" onchange="bgqlAibcCustomTo=this.value">` : ''}
    <button class="nsh-nut" onclick="bgqlAibcGenerate()"${bgqlAibcGenerating?' disabled':''}>${bgqlAibcGenerating ? 'AI đang phân tích…' : 'Tạo báo cáo'}</button>
    <span class="nsq-phu">Mất khoảng 20–40 giây</span>`;
  if (!document.getElementById('aibc-history-list')) cont.innerHTML = `<div class="nsq-cu bgn-cu bgn-ai-cu" id="aibc-cu"></div><div class="bgn-ai2"><div id="aibc-history-list"><div class="nsq-ds bgn-cho-ds">${'<div class="nsh-cho"></div>'.repeat(6)}</div></div><article class="nsh-the bgn-doc" id="aibc-doc"><div class="nsh-trong">Chọn một báo cáo để đọc.</div></article></div>`;
  document.getElementById('aibc-cu').innerHTML = cu;
}
window.bgqlAibcSetRange = function(r){ bgqlAibcSelectedRange = r; bgqlRenderAibcUI(); };
async function bgqlAibcLoadHistory(){
  try {
    const { data, error } = await supa.rpc('fn_report_list', { p_ma_nv: SESSION.ma, p_limit: 1000000 });
    if (error) throw error;
    bgqlAibcCache = Array.isArray(data) ? data : [];
    bgqlAibcRenderHistory();
    if (bgMayTinh() && !bgqlAibcMo && bgqlAibcCache.length) bgqlAibcOpenReport(bgqlAibcCache[0].id);   // máy tính: mở sẵn bản mới nhất
  } catch(e){
    const box = document.getElementById('aibc-history-list'); if (box) box.innerHTML = nsLoiHtml(e.message, 'bgqlAibcLoadHistory()');
  }
}
function bgqlAibcRenderHistory(){
  const box = document.getElementById('aibc-history-list'); if (!box) return;
  const arr = bgqlAibcCache || [];
  box.innerHTML = `<div class="nsq-ds bgn-bai-ds"><div class="nsq-nhom">Lịch sử báo cáo<span>${arr.length}</span></div>` + (arr.length ? arr.map(r => `<button type="button" class="nsq-dong${r.id===bgqlAibcMo?' on':''}" data-id="${r.id}" onclick="bgqlAibcOpenReport('${r.id}')"><span class="nsq-ten"><b>${escHtml(r.tieu_de)}</b><span>${_bgqlGio(r.created_at)} · ${escHtml(r.nguoi_tao_ten||r.nguoi_tao_ma||'')}</span></span></button>`).join('') : '<div class="nsh-trong">Chưa có báo cáo nào. Bấm "Tạo báo cáo" để bắt đầu.</div>') + '</div>';
}
window.bgqlAibcGenerate = async function(){
  if (bgqlAibcGenerating) return;
  const tc = bgqlAibcSelectedRange === 'custom';
  if (tc && (!bgqlAibcCustomFrom || !bgqlAibcCustomTo)) { showToast('Chọn cả ngày bắt đầu và ngày kết thúc', 'warn'); return; }
  if (tc && bgqlAibcCustomFrom > bgqlAibcCustomTo) { showToast('Ngày bắt đầu phải trước ngày kết thúc', 'warn'); return; }
  bgqlAibcGenerating = true;
  bgqlRenderAibcUI();
  try {
    const payload = { ma_nv: SESSION.ma, ten_nv: SESSION.ten || SESSION.hoTen || '', range_loai: bgqlAibcSelectedRange };
    if (tc) { payload.range_from = new Date(bgqlAibcCustomFrom + 'T00:00:00').toISOString(); payload.range_to = new Date(bgqlAibcCustomTo + 'T23:59:59').toISOString(); }
    const { data: result, error: invokeErr } = await supa.functions.invoke('ai-report', { body: payload });
    if (invokeErr) throw new Error(invokeErr.message || 'Lỗi kết nối AI');
    if (!result || !result.ok) throw new Error((result && result.error) || 'Lỗi tạo báo cáo');
    showToast('✓ Đã tạo báo cáo AI', 'ok');
    bgqlAibcMo = result.id || null;
    await bgqlAibcLoadHistory();
    bgqlAibcShowReport({ id: result.id, tieu_de: result.tieu_de, noi_dung: result.noi_dung, created_at: new Date().toISOString(), nguoi_tao_ten: SESSION.ten || SESSION.hoTen });
  } catch(e){ showToast('⚠ ' + e.message, 'warn'); }
  bgqlAibcGenerating = false;
  bgqlRenderAibcUI();
};
window.bgqlAibcOpenReport = async function(id){
  bgqlAibcMo = id;
  document.querySelectorAll('#aibc-history-list .nsq-dong').forEach(d => d.classList.toggle('on', d.getAttribute('data-id') === String(id)));
  try {
    if (!_bgqlAibcNho[id]) _bgqlAibcNho[id] = (await bgqlGoi('fn_report_get', { p_id: id, p_ma_nv: SESSION.ma })).report;
    if (bgqlAibcMo === id) bgqlAibcShowReport(_bgqlAibcNho[id]);
  } catch(e){ showToast('⚠ ' + e.message, 'warn'); }
};
// Chữ thường có xuống dòng (đôi khi có dấu # * - của AI) → mục, gạch đầu dòng, đoạn
function bgqlAibcBai(t){
  const dam = s => escHtml(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); let ds = false, h = '';
  String(t||'').split('\n').forEach(d => {
    const s = d.trim(), g = s.match(/^[-•*]\s+(.*)$/);
    if (g) { if (!ds) { h += '<ul>'; ds = true; } h += `<li>${dam(g[1])}</li>`; return; }
    if (ds) { h += '</ul>'; ds = false; }
    if (!s || /^[-=_*]{3,}$/.test(s)) return;
    const m = s.match(/^#{1,4}\s+(.*)$/);
    h += m ? `<h4>${dam(m[1])}</h4>` : (s.length < 70 && s === s.toUpperCase() && /[A-ZĐÀ-Ỹ]{3}/.test(s)) ? `<h4>${dam(s)}</h4>` : `<p>${dam(s)}</p>`;
  });
  return h + (ds ? '</ul>' : '');
}
function bgqlAibcShowReport(r){
  const phu = `Tạo lúc ${_bgqlGio(r.created_at)} · ${escHtml(r.nguoi_tao_ten||'?')}`, doc = document.getElementById('aibc-doc');
  if (bgMayTinh() && doc) {
    doc.innerHTML = `<div class="bgn-doc-dau"><div><h3>${escHtml(r.tieu_de)}</h3><span>${phu}</span></div>${bgqlDungAI() && r.id ? `<button class="nsq-nut do" onclick="bgqlAibcDeleteReport('${r.id}')">Xóa báo cáo</button>` : ''}</div><div class="bgn-bai">${bgqlAibcBai(r.noi_dung)}</div>`;
    return;
  }
  const cu = document.getElementById('aibc-report-modal'); if (cu) cu.remove();
  const m = document.createElement('div'); m.id = 'aibc-report-modal'; m.className = 'nsh-nen';
  m.innerHTML = `<div class="nsh-hop">
      <div class="nsh-hop-dau"><h3>${escHtml(r.tieu_de)}</h3><button class="nsh-icon" aria-label="Đóng" onclick="document.getElementById('aibc-report-modal').remove()">${BG_IC.x}</button></div>
      <div class="nsh-hop-than"><div class="bgn-bai">${bgqlAibcBai(r.noi_dung)}</div><div class="bgn-chu-nho">${phu}</div></div>
      ${bgqlDungAI() && r.id ? `<div class="nsh-hop-chan"><button class="nsh-nut nguy-phu" onclick="bgqlAibcDeleteReport('${r.id}')">Xóa báo cáo</button></div>` : ''}
    </div>`;
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  document.body.appendChild(m);
}
window.bgqlAibcDeleteReport = async function(id){
  if (!await bgHoi('Xóa báo cáo này? Không thể khôi phục.', 'Xóa báo cáo', 'Xóa', true)) return;
  try {
    await bgqlGoi('fn_report_delete', { p_id: id, p_ma_nv: SESSION.ma });
    showToast('✓ Đã xóa', 'ok');
    const m = document.getElementById('aibc-report-modal'); if (m) m.remove();
    bgqlAibcMo = null; delete _bgqlAibcNho[id];
    const doc = document.getElementById('aibc-doc'); if (doc) doc.innerHTML = '<div class="nsh-trong">Chọn một báo cáo để đọc.</div>';
    await bgqlAibcLoadHistory();
  } catch(e){ showToast('⚠ ' + e.message, 'warn'); }
};
