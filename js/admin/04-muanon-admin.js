// ════════════════════════════════════════════════════════════════════════════
//  MODULE: MẪU NÓN HÀNG TUẦN — ADMIN side (Phase 4)
//  Path: js/admin/04-muanon-admin.js
//  4 tabs: Tổng quan · Gallery · Chưa gửi · Compliance
// ════════════════════════════════════════════════════════════════════════════

const MUANON_ADMIN = {
  tuanId: null,
  tuanList: [],
  currentTab: 'tongquan',
  filters: { kv: null, ch: null, nv: null, tag: null, trang_thai: null },
  timeRange: { mode: 'all', from: null, to: null, from_date: null, to_date: null },
  // [v11.5] Tổng quan: drill-down + sort 2-cấp
  tqGroup: localStorage.getItem('muanon_tq_group') || 'kv',
  tqExpand: null,  // null | 'dagui' | 'chuagui' | 'bai' | 'anh'
  tqSortStack: (function() {
    try { return JSON.parse(localStorage.getItem('muanon_tq_sortstack') || '[]') || []; }
    catch (e) { return []; }
  })(),
  // [v11.5] Tuân thủ filter
  cplFilter: 'all',  // 'all' | 'good' | 'mid' | 'low' | 'never'
  cplData: [],
  gridCols: parseInt(localStorage.getItem('muanon_grid_cols') || '3', 10),
  selectedNV: new Set(),
  galleryData: [],
  galleryTotal: 0,
  galleryOffset: 0,
  galleryLimit: 100,
  selectedTuanIds: [],   // [v16.93] chọn nhiều tuần cho gallery
  facets: { stores: [], employees: [], regions: [] },   // [v16.96] nguồn gợi ý lọc
  _facetsKey: null,
  galleryOnlyFav: false,
  // [v11.9] Album + multi-select
  albums: [],
  currentAlbumId: null,
  currentAlbumName: null,
  selectMode: false,
  selectedAnh: new Set(),
  timelineData: [],
  timelineTotal: 0,
  timelineOffset: 0,
  timelineLimit: 20,
  lightboxIdx: -1,
  lightboxSource: 'gallery',
  lightboxTimelineRef: null,
  filterSheetOpen: false,
  _loaded: false
};

// Default sort stack nếu chưa có
if (!MUANON_ADMIN.tqSortStack || MUANON_ADMIN.tqSortStack.length === 0) {
  MUANON_ADMIN.tqSortStack = [
    { field: 'count', dir: 'desc' },
    { field: 'name',  dir: 'asc'  }
  ];
}

const MUANON_TAGS_ADMIN = [
  { code: 'MUBAOHIEM',    label: 'Mũ bảo hiểm',   color: '#12305A' },
  { code: 'NONKETTHUONG', label: 'Nón kết',       color: '#2A629F' },
  { code: 'NONSNAPBACK',  label: 'Snapback',      color: '#3B7DC4' },
  { code: 'NONVANH',      label: 'Nón vành',      color: '#1D4A80' },
  { code: 'NONDACBIET',   label: 'Đặc biệt',      color: '#62748F' },
  { code: 'NONTREEM',     label: 'Trẻ em',        color: '#5A93CF' },
  { code: 'KHAC',         label: 'Khác',          color: '#8397B2' }
];

function mnaTagLabel(code) {
  const t = MUANON_TAGS_ADMIN.find(x => x.code === code);
  return t ? t.label : code;
}
function mnaTagColor(code) {
  const t = MUANON_TAGS_ADMIN.find(x => x.code === code);
  return t ? t.color : '#8397B2';
}

function _mnaEscAttr(s) { return String(s || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

// ─── [v19] Vẽ nội dung: giữ nội dung cũ tới khi có mới, giữ con trỏ trong ô tìm, bỏ kết quả về muộn của tab khác ───
let _mnaTabDaVe = null;
function _mnaDatNoiDung(html, tab) {
  const el = document.getElementById('muanon-admin-content');
  if (!el || (tab && MUANON_ADMIN.currentTab !== tab)) return false;
  const o = document.activeElement;
  const giu = o && o.dataset && o.dataset.giu && el.contains(o) ? { k: o.dataset.giu, v: o.value, i: o.selectionStart } : null;
  el.innerHTML = html;
  _mnaTabDaVe = tab || null;
  if (giu) {
    const n = el.querySelector('[data-giu="' + giu.k + '"]');
    if (n) { n.value = giu.v; n.focus({ preventScroll: true }); try { n.setSelectionRange(giu.i, giu.i); } catch (e) {} }
  }
  return true;
}
function _mnaBaoLoi(err, tab, lenh) {
  if (_mnaDatNoiDung(nsLoiHtml('Lỗi: ' + ((err && err.message) || 'network'), lenh), tab)) _mnaTabDaVe = null;
}
function _mnaChuDau(ten) {
  return escHtml(String(ten || '?').trim().split(/\s+/).slice(-2).map(w => w[0]).join('').toUpperCase());
}
function _mnaNutLoc() {
  return '<button type="button" class="nsh-nut phu mn-cong" onclick="mnaOpenFilterSheet()" title="Bộ lọc" aria-label="Bộ lọc">' + mnIc('loc') + '<span>Bộ lọc</span>' + _mnaFilterBadge() + '</button>';
}
function _mnaHangTim() {
  return `<div class="mn-hang-tim">
      <input type="search" class="nsh-o tim" data-giu="tim" placeholder="Tìm tên NV, mã NV, cửa hàng, khu vực..."
        value="${_mnaEscAttr(MUANON_ADMIN.filters.nv || '')}" oninput="mnaDebounceSearch(this.value)"/>
      ${_mnaNutLoc()}
    </div>`;
}
function _mnaHangCot(lenh) {
  return `<label class="mn-cot">${mnIc('luoi')}<input type="range" min="2" max="5" step="1" value="${MUANON_ADMIN.gridCols}" oninput="${lenh}(this.value)" aria-label="Số cột"/><span class="mn-cot-so">${MUANON_ADMIN.gridCols} cột</span></label>`;
}
// Một ô ảnh trong lưới (Gallery + Nhóm AI)
function _mnaOAnh(a, idx, lenh, isSel) {
  return `
      <div class="mn-the bam ${isSel ? 'selected' : ''}" data-anh-id="${a.anh_id}" data-idx="${idx}" onclick="${lenh}">
        <div class="mn-khung"><img src="${_mnaEscAttr(a.url || '')}" alt="${_mnaEscAttr(a.ten_nv || '')}" loading="lazy"/>
          <button type="button" class="mn-nut-anh mn-tim ${a.is_fav ? 'on' : ''}" onclick="mnaToggleFav(${a.anh_id}, event)" aria-label="Yêu thích">${mnIc('tim')}</button>
          <span class="mn-tich">${mnIc('tich')}</span>
        </div>
        <div class="mn-chu">${a.tag ? '<em>' + escHtml(mnaTagLabel(a.tag)) + '</em>' : ''}<b>${escHtml(a.ten_nv || a.ma_nv || '')}</b><span>${escHtml(a.ten_ch || a.ma_ch || '')}${a.khu_vuc ? '<i> · ' + escHtml(a.khu_vuc) + '</i>' : ''}</span></div>
      </div>`;
}
// Thanh công cụ Gallery (một bản duy nhất cho vẽ cả trang và vẽ lại riêng thanh)
function _mnaThanhCongCu() {
  const A = MUANON_ADMIN, onlyFav = !!A.galleryOnlyFav, inAlbum = !!A.currentAlbumId;
  if (A.selectMode) {
    return `<div class="mn-thanh chon">
        <button type="button" class="nsh-nut phu" onclick="mnaToggleSelectMode()">Hủy chọn</button>
        <div class="mn-da-chon">Đã chọn <b>${A.selectedAnh.size}</b></div>
        <button type="button" class="nsh-nut phu" onclick="mnaSelectAllGallery()">Chọn tất cả</button>
      </div>`;
  }
  const nut = (lenh, ic, ten, them) => `<button type="button" class="nsh-nut phu mn-cong ${them || ''}" onclick="${lenh}" aria-label="${ten}" title="${ten}" ${them === 'khoa' ? 'disabled' : ''}>${mnIc(ic)}<span>${ten}</span></button>`;
  return '<div class="mn-thanh">' +
    nut('mnaToggleOnlyFav()', 'tim', onlyFav ? 'Xem tất cả' : 'Chỉ yêu thích', inAlbum ? 'khoa' : (onlyFav ? 'on' : '')) +
    nut('mnaOpenAlbumSheet()', 'thumuc', 'Bộ sưu tập') +
    nut('mnaToggleSelectMode()', 'chon', 'Chọn nhiều') +
    (!inAlbum && !onlyFav ? _mnaNutLoc() : '') +
    `<button type="button" class="nsh-nut phu mn-tai" onclick="mnaDownloadAll()">${mnIc('tai')}<span>${inAlbum ? 'Tải bộ sưu tập' : 'Tải tất cả'}</span></button></div>`;
}

// [v11.2] Render strip các filter đang active (dismissible)
function _mnaRenderActiveFilters() {
  const f = MUANON_ADMIN.filters || {};
  const parts = [];
  if (f.kv) parts.push({ key: 'kv', label: 'Khu vực: ' + f.kv });
  if (f.ch) parts.push({ key: 'ch', label: 'Cửa hàng: ' + _mnaStoreLabel(f.ch) });
  if (f.nv) parts.push({ key: 'nv', label: 'NV: ' + f.nv });
  if (f.tag) parts.push({ key: 'tag', label: 'Loại: ' + mnaTagLabel(f.tag) });
  if (parts.length === 0) return '';
  return '<div class="mn-dang-loc">' + parts.map(p =>
    `<button type="button" class="nsh-nhan-tt" onclick="mnaSetFilter('${p.key}', '')" title="Bỏ lọc">${escHtml(p.label)}${mnIc('x')}</button>`).join('') +
    '<button type="button" class="mn-xoa-loc" onclick="mnaClearAllFilters()">Xóa tất cả</button></div>';
}

// ─── ENTRY ──────────────────────────────────────────────────────────────────
async function moPageMuanonAdmin() {
  goToPage('muanon-admin');
  if (!MUANON_ADMIN._loaded) {
    await mnaLoadTuanList();
    MUANON_ADMIN._loaded = true;
  }
  mnaSwitchTab(MUANON_ADMIN.currentTab);
}

// ─── LOAD TUẦN LIST ─────────────────────────────────────────────────────────
async function mnaLoadTuanList() {
  try {
    const { data, error } = await supa
      .from('muanon_tuan')
      .select('id, tuan_code, tuan_so, nam, ngay_bat_dau, ngay_ket_thuc, trang_thai, tong_nv_da_gui, tong_anh, ti_le_tuan_thu')
      .order('id', { ascending: false });

    if (error) throw error;
    MUANON_ADMIN.tuanList = data || [];

    // [v16.94] Mặc định chọn tuần MỚI NHẤT CÓ bài đã gửi (tránh nhảy vào tuần hiện tại còn rỗng)
    let defaultTuanId = null;
    try {
      const { data: bgRows } = await supa
        .from('muanon_baigui')
        .select('tuan_id')
        .eq('trang_thai', 'SUBMITTED')
        .order('tuan_id', { ascending: false });
      if (bgRows && bgRows.length) {
        const idsCoNoiDung = new Set(bgRows.map(r => r.tuan_id));
        const hit = MUANON_ADMIN.tuanList.find(t => idsCoNoiDung.has(t.id)); // tuanList đã id desc → tuần mới nhất có nội dung
        if (hit) defaultTuanId = hit.id;
      }
    } catch (e) { /* dùng fallback bên dưới */ }

    if (!defaultTuanId) {
      const openTuan = MUANON_ADMIN.tuanList.find(t => t.trang_thai === 'OPEN');
      defaultTuanId = openTuan ? openTuan.id : (MUANON_ADMIN.tuanList[0] && MUANON_ADMIN.tuanList[0].id);
    }
    MUANON_ADMIN.tuanId = defaultTuanId;
    MUANON_ADMIN.selectedTuanIds = MUANON_ADMIN.tuanId ? [MUANON_ADMIN.tuanId] : [];

    mnaRenderHeader();
  } catch (err) {
    const el = document.getElementById('muanon-admin-content');
    if (el) el.innerHTML = nsLoiHtml('Lỗi tải tuần: ' + ((err.message || 'network')), 'mnaReload()');
  }
}

// [v16.96] Khối chọn nhiều tuần (dùng chung cho header + toolbar gallery)
function _mnaWeekSelectHtml() {
  const _selTuan = MUANON_ADMIN.selectedTuanIds || [];
  const _allTuanChecked = MUANON_ADMIN.tuanList.length > 0 && _selTuan.length === MUANON_ADMIN.tuanList.length;
  const tuanRows = MUANON_ADMIN.tuanList.map(t => `
          <label class="mn-tuan-dong"><input type="checkbox" class="mn-tuan-cb" data-tid="${t.id}"${_selTuan.indexOf(t.id) > -1 ? ' checked' : ''} onchange="mnaToggleTuan(${t.id}, this.checked)"/><span>${escHtml(t.tuan_code)}</span>${t.trang_thai === 'OPEN' ? '<span class="nsh-nhan-tt dat">Đang mở</span>' : ''}</label>`).join('');
  return `
      <div class="mn-tuan">
        <button type="button" class="nsh-o mn-tuan-nut" onclick="mnaToggleTuanPanel()">${mnIc('lich')}<span id="mna-tuan-summary">${escHtml(_mnaTuanSummary())}</span>${mnIc('xuong')}</button>
        <div id="mna-tuan-panel" class="mn-tha" style="display:none">
          <label class="mn-tuan-dong tat"><input type="checkbox" id="mna-tuan-all"${_allTuanChecked ? ' checked' : ''} onchange="mnaToggleAllTuan(this.checked)"/><span>Tất cả tuần</span></label>
          <div class="mn-tha-ds">${tuanRows}</div>
          <div class="mn-tha-chan"><button type="button" class="nsh-nut nho full" onclick="mnaApplyTuan()">Áp dụng</button></div>
        </div>
      </div>`;
}

function mnaRenderHeader() {
  const headerEl = document.getElementById('muanon-admin-header');
  if (!headerEl) return;

  const tabs = [
    { id: 'tongquan',   label: 'Tổng quan' },
    { id: 'timeline',   label: 'Timeline' },
    { id: 'gallery',    label: 'Gallery' },
    { id: 'nhom',       label: 'Nhóm AI' },
    { id: 'chuagui',    label: 'Chưa gửi' },
    { id: 'compliance', label: 'Tuân thủ' }
  ];
  const tabsHtml = tabs.map(t =>
    '<button type="button" class="nsh-tab' + (MUANON_ADMIN.currentTab === t.id ? ' active' : '') + '" onclick="mnaSwitchTab(\'' + t.id + '\')">' + t.label + '</button>'
  ).join('');

  // [v16.96] Gallery + Nhóm AI có khối chọn tuần riêng trong nội dung → header ẩn để khỏi trùng id
  const weekHtml = (MUANON_ADMIN.currentTab === 'gallery' || MUANON_ADMIN.currentTab === 'nhom') ? '' : _mnaWeekSelectHtml();

  const cu = headerEl.querySelector('.nsh-tabs'), cuon = cu ? cu.scrollLeft : 0;   // [v19] giữ vị trí cuộn dải tab
  headerEl.innerHTML = '<div class="nsh-tabs">' + tabsHtml + '</div>' + weekHtml;
  const dai = headerEl.querySelector('.nsh-tabs'), on = dai.querySelector('.active');
  dai.scrollLeft = cuon;
  if (on && (on.offsetLeft < dai.scrollLeft || on.offsetLeft + on.offsetWidth > dai.scrollLeft + dai.clientWidth)) dai.scrollLeft = on.offsetLeft - (dai.clientWidth - on.offsetWidth) / 2;
}

function mnaChangeTuan(tuanId) {
  MUANON_ADMIN.tuanId = parseInt(tuanId, 10);
  MUANON_ADMIN.filters = { kv: null, ch: null, nv: null, tag: null };
  MUANON_ADMIN.selectedNV.clear();
  MUANON_ADMIN.galleryOffset = 0;
  mnaSwitchTab(MUANON_ADMIN.currentTab);
}

// [v16.93] ─── Multi-select tuần (gallery gộp nhiều tuần) ───
function _mnaTuanSummary() {
  const sel = MUANON_ADMIN.selectedTuanIds || [];
  const total = MUANON_ADMIN.tuanList.length;
  if (sel.length === 0) return 'Chọn tuần';
  if (total > 0 && sel.length === total) return 'Tất cả tuần (' + total + ')';
  if (sel.length === 1) {
    const t = MUANON_ADMIN.tuanList.find(x => x.id === sel[0]);
    return t ? (t.tuan_code + (t.trang_thai === 'OPEN' ? ' · Đang mở' : '')) : '1 tuần';
  }
  return sel.length + ' tuần';
}

function _mnaSyncTuanUI() {
  const sumEl = document.getElementById('mna-tuan-summary');
  if (sumEl) sumEl.textContent = _mnaTuanSummary();
  const allEl = document.getElementById('mna-tuan-all');
  if (allEl) allEl.checked = (MUANON_ADMIN.tuanList.length > 0 &&
    (MUANON_ADMIN.selectedTuanIds || []).length === MUANON_ADMIN.tuanList.length);
}

function mnaToggleTuanPanel() {
  const p = document.getElementById('mna-tuan-panel');
  if (!p) return;
  p.style.display = (p.style.display === 'none' || !p.style.display) ? 'block' : 'none';
}

// [v19] Bấm ra ngoài thì khép bảng chọn tuần
document.addEventListener('click', e => {
  const p = document.getElementById('mna-tuan-panel');
  if (p && p.style.display === 'block' && !(e.target.closest && e.target.closest('.mn-tuan'))) p.style.display = 'none';
});

function mnaToggleTuan(id, checked) {
  id = parseInt(id, 10);
  const s = new Set(MUANON_ADMIN.selectedTuanIds || []);
  if (checked) s.add(id); else s.delete(id);
  MUANON_ADMIN.selectedTuanIds = Array.from(s);
  _mnaSyncTuanUI();
}

function mnaToggleAllTuan(checked) {
  MUANON_ADMIN.selectedTuanIds = checked ? MUANON_ADMIN.tuanList.map(t => t.id) : [];
  document.querySelectorAll('.mn-tuan-cb').forEach(cb => { cb.checked = checked; });
  _mnaSyncTuanUI();
}

function mnaApplyTuan() {
  if (!(MUANON_ADMIN.selectedTuanIds || []).length) {
    MUANON_ADMIN.selectedTuanIds = MUANON_ADMIN.tuanId ? [MUANON_ADMIN.tuanId] : [];
  }
  MUANON_ADMIN.tuanId = MUANON_ADMIN.selectedTuanIds[0];   // primary cho tab đơn-tuần
  MUANON_ADMIN.filters = { kv: null, ch: null, nv: null, tag: null };
  MUANON_ADMIN.selectedNV.clear();
  MUANON_ADMIN.galleryOffset = 0;
  const p = document.getElementById('mna-tuan-panel');
  if (p) p.style.display = 'none';
  mnaRenderHeader();
  mnaSwitchTab(MUANON_ADMIN.currentTab);
}

async function mnaReload() {
  MUANON_ADMIN._loaded = false;
  await mnaLoadTuanList();
  mnaSwitchTab(MUANON_ADMIN.currentTab);
}

function mnaSwitchTab(tab) {
  MUANON_ADMIN.currentTab = tab;
  mnaRenderHeader();
  const el = document.getElementById('muanon-admin-content');
  if (!el) return;
  // [v19] Rời Gallery → thoát chế độ chọn nhiều, không để thanh thao tác lơ lửng trên tab khác
  if (tab !== 'gallery' && MUANON_ADMIN.selectMode) {
    MUANON_ADMIN.selectMode = false;
    MUANON_ADMIN.selectedAnh.clear();
    _mnaSyncMultiBar();
  }
  el.classList.remove('mn-mo');
  if (_mnaTabDaVe !== tab) el.innerHTML = '<div class="nsh-trong">Đang tải...</div>';

  if (tab === 'tongquan') mnaLoadTongQuan();
  else if (tab === 'timeline') mnaLoadTimeline();
  else if (tab === 'gallery') mnaLoadGallery();
  else if (tab === 'nhom') mnaLoadCluster();
  else if (tab === 'chuagui') mnaLoadChuaGui();
  else if (tab === 'compliance') mnaLoadCompliance();
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 1: TỔNG QUAN
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadTongQuan() {
  try {
    // 1. Metrics
    const dashP = supa.rpc('fn_muanon_admin_dashboard', {
      p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId
    });

    // 2. Drill-down data hoặc group data
    const exp = MUANON_ADMIN.tqExpand;
    let drillP;
    if (exp === 'dagui') {
      drillP = supa.rpc('fn_muanon_admin_groupby', {
        p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId,
        p_group: 'nv', p_sort: 'count_desc'
      });
    } else if (exp === 'chuagui') {
      drillP = supa.rpc('fn_muanon_admin_chua_gui', {
        p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId
      });
    } else if (exp === 'bai') {
      drillP = supa.rpc('fn_muanon_admin_timeline', {
        p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId,
        p_limit: 30, p_offset: 0
      });
    } else if (exp === 'anh') {
      drillP = supa.rpc('fn_muanon_admin_list_anh', {
        p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId,
        p_limit: 30, p_offset: 0
      });
    } else {
      drillP = supa.rpc('fn_muanon_admin_groupby', {
        p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId,
        p_group: MUANON_ADMIN.tqGroup, p_sort: 'count_desc'
      });
    }

    const [dashRes, drillRes] = await Promise.all([dashP, drillP]);
    if (dashRes.error) throw dashRes.error;
    if (drillRes.error) throw drillRes.error;

    const metrics = (dashRes.data && dashRes.data.metrics) || {};
    const drillData = drillRes.data || {};
    mnaRenderTongQuan(metrics, drillData);
  } catch (err) {
    _mnaBaoLoi(err, 'tongquan', 'mnaLoadTongQuan()');
  }
}

// Client-side multi-level sort
function _mnaApplySort(arr, sortStack) {
  return [...arr].sort((a, b) => {
    for (const s of sortStack) {
      let av, bv;
      if (s.field === 'count') { av = a.so_anh || 0; bv = b.so_anh || 0; }
      else { av = String(a.label || a.ten_nv || a.key || '').toLowerCase();
             bv = String(b.label || b.ten_nv || b.key || '').toLowerCase(); }
      let cmp = av < bv ? -1 : (av > bv ? 1 : 0);
      if (s.dir === 'desc') cmp = -cmp;
      if (cmp !== 0) return cmp;
    }
    return 0;
  });
}

function mnaRenderTongQuan(m, drillRes) {
  const tongNv = m.tong_nv || 0;
  const daGui  = m.so_nv_da_gui || 0;
  const chuaGui = m.so_nv_chua_gui || 0;
  const soBai = m.so_bai || 0;
  const soAnh = m.so_anh || 0;
  const dungHan = m.so_dung_han || 0;
  const tre = m.so_tre || 0;
  const avg = m.avg_anh_per_bai || 0;
  const exp = MUANON_ADMIN.tqExpand;

  // ─── 4 THẺ SỐ (bấm để xem chi tiết) ───
  const the = [
    { id: 'dagui',   label: 'Đã gửi',   big: daGui,   sub: '/ ' + tongNv + ' NV', mau: 'dat', ic: 'tich' },
    { id: 'chuagui', label: 'Chưa gửi', big: chuaGui, sub: 'NV', mau: 'cho', ic: 'cam' },
    { id: 'bai',     label: 'Tổng bài', big: soBai,   sub: dungHan + ' đúng · ' + tre + ' trễ', mau: '', ic: 'baidang' },
    { id: 'anh',     label: 'Tổng ảnh', big: soAnh,   sub: 'TB ' + String(avg).replace('.', ',') + '/bài', mau: '', ic: 'anh' }
  ];
  let html = '<div class="nsh-so-luoi">' + the.map(c => `
      <button type="button" class="nsh-so mn-so ${c.mau} ${exp === c.id ? 'on' : ''}" onclick="mnaTqExpand('${c.id}')" aria-pressed="${exp === c.id}">
        <span>${c.label}</span><b>${Number(c.big).toLocaleString('vi-VN')}</b><small>${c.sub}</small>${mnIc(c.ic)}
      </button>`).join('') + '</div>';

  // ─── DRILL-DOWN PANEL ───
  if (exp) {
    html += `<div class="nsh-muc"><span class="nsh-muc-ten">${({
        dagui: 'Nhân viên đã gửi',
        chuagui: 'Nhân viên chưa gửi',
        bai: 'Bài gửi gần nhất',
        anh: 'Ảnh gửi gần nhất'
      })[exp]}</span><button type="button" class="nsh-nut phu nho" onclick="mnaTqExpand(null)">Đóng</button></div>`;
    html += mnaRenderDrillContent(exp, drillRes);
    _mnaDatNoiDung(html, 'tongquan');
    return;
  }

  // ─── GROUP SELECTOR + SORT 2-CẤP (default view) ───
  const groupLabels = { kv: 'Khu vực', ch: 'Cửa hàng', nv: 'Nhân viên', tag: 'Loại nón' };
  html += `
    <div class="mn-xem">
      <div class="mn-xem-o"><span class="nsh-nhan">Xem theo</span>
        <div class="nsh-doan mn-doan">${['kv','ch','nv','tag'].map(g =>
          `<button type="button" class="${MUANON_ADMIN.tqGroup === g ? 'on' : ''}" onclick="mnaSetGroup('${g}')">${groupLabels[g]}</button>`).join('')}</div>
      </div>
      <div class="mn-xem-o"><span class="nsh-nhan">Sắp xếp</span>
        <div class="mn-sap-ds">${MUANON_ADMIN.tqSortStack.map((s, i) => {
          const isCount = s.field === 'count';
          const dirLbl = isCount ? (s.dir === 'desc' ? 'nhiều → ít' : 'ít → nhiều') : (s.dir === 'asc' ? 'A → Z' : 'Z → A');
          return `<div class="mn-sap">
              <button type="button" class="hang" onclick="mnaTqSortPromote(${i})" title="Đổi thứ tự ưu tiên">${i + 1}</button>
              <button type="button" onclick="mnaTqSortToggleField(${i})">${isCount ? 'Số lượng' : 'Tên'}</button>
              <button type="button" onclick="mnaTqSortToggleDir(${i})">${dirLbl}</button>
            </div>`;
        }).join('')}</div>
      </div>
    </div>
  `;

  // ─── GROUP LIST ───
  const groupData = (drillRes && drillRes.data) || [];
  const sorted = _mnaApplySort(groupData, MUANON_ADMIN.tqSortStack);

  if (sorted.length === 0) {
    html += mnTrong('danhsach', 'Chưa có dữ liệu');
  } else {
    const maxAnh = Math.max(...sorted.map(g => g.so_anh || 0), 1);
    const grp = MUANON_ADMIN.tqGroup;
    html += '<div class="nsh-ds">';
    for (const item of sorted) {
      const w = Math.round(100 * (item.so_anh || 0) / maxAnh);
      let sub;
      if (grp === 'kv')      sub = (item.so_nv || 0) + ' NV · ' + (item.so_bai || 0) + ' bài';
      else if (grp === 'ch') sub = (item.khu_vuc ? item.khu_vuc + ' · ' : '') + (item.so_nv || 0) + ' NV';
      else if (grp === 'nv') sub = (item.ten_ch || item.ma_ch || '') + (item.khu_vuc ? ' · ' + item.khu_vuc : '');
      else                   sub = (item.so_nv || 0) + ' NV';

      const label = grp === 'tag' ? mnaTagLabel(item.label) : (item.label || item.key);
      const filterVal = escHtml(String(item.key || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
      html += `
        <button type="button" class="nsh-dong mn-nhom" onclick="mnaTqDrillDown('${grp}', '${filterVal}')">
          <span class="nsh-dong-chu"><b>${escHtml(label)}</b><span>${escHtml(sub)}</span></span>
          <span class="mn-thanh-so"><i style="width:${w}%"></i></span>
          <span class="mn-nhom-so"><b>${item.so_anh || 0}</b> ảnh</span>
          ${mnIc('phai')}
        </button>`;
    }
    html += '</div>';
  }

  _mnaDatNoiDung(html, 'tongquan');
}

// Render drill-down content (4 modes)
function mnaRenderDrillContent(mode, drillRes) {
  const arr = (drillRes && drillRes.data) || [];
  const noiLam = x => escHtml(x.ten_ch || x.ma_ch || '') + (x.khu_vuc ? ' · ' + escHtml(x.khu_vuc) : '');

  if (mode === 'dagui') {
    if (arr.length === 0) return mnTrong('nguoi', 'Chưa có nhân viên nào gửi');
    return '<div class="nsh-ds mn-ds-2">' + arr.map(nv => `
        <button type="button" class="nsh-dong" onclick="mnaTqDrillDown('nv', '${(nv.key || '').replace(/'/g, "\\'")}')">
          <span class="nsh-dong-ic mn-ten">${_mnaChuDau(nv.label || nv.key)}</span>
          <span class="nsh-dong-chu"><b>${escHtml(nv.label || nv.key)}</b><span>${escHtml(nv.key || '')} · ${noiLam(nv)}</span></span>
          <span class="mn-2so"><span><b>${nv.so_bai || 0}</b> bài</span><span><b>${nv.so_anh || 0}</b> ảnh</span></span>
        </button>`).join('') + '</div>';
  }

  if (mode === 'chuagui') {
    if (arr.length === 0) return mnTrong('tich', 'Tất cả nhân viên đều đã gửi!');
    return '<div class="nsh-ds mn-ds-2">' + arr.map(nv => `
        <div class="nsh-dong">
          <span class="nsh-dong-ic mn-ten">${_mnaChuDau(nv.ten_nv || nv.ma_nv)}</span>
          <span class="nsh-dong-chu"><b>${escHtml(nv.ten_nv || '')}</b><span>${escHtml(nv.ma_nv || '')} · ${noiLam(nv)}</span></span>
          ${nv.so_lan_nhac > 0 ? '<span class="nsh-nhan-tt cho">Đã nhắc ' + nv.so_lan_nhac + 'x</span>' : ''}
        </div>`).join('') + '</div>';
  }

  if (mode === 'bai') {
    if (arr.length === 0) return mnTrong('baidang', 'Chưa có bài gửi');
    return '<div class="nsh-luoi mn-bai-luoi">' + arr.map(bg => `
        <div class="nsh-the mn-bai">
          <div class="mn-bai-dau">
            <span class="nsh-dong-ic mn-ten">${_mnaChuDau(bg.ten_nv || bg.ma_nv)}</span>
            <div class="nsh-dong-chu"><b>${escHtml(bg.ten_nv || '')}</b><span>${escHtml(bg.ten_ch || bg.ma_ch || '')}${bg.ngay_gui ? ' · ' + _mnaRelativeTime(bg.ngay_gui) : ''}</span></div>
            <span class="nsh-nhan-tt ${bg.dung_han ? 'dat' : 'cho'}">${bg.dung_han ? 'Đúng hạn' : 'Trễ'}</span>
          </div>
          ${mnDaiAnh(bg.anh_list || [])}
        </div>`).join('') + '</div>';
  }

  if (mode === 'anh') {
    if (arr.length === 0) return mnTrong('anh', 'Chưa có ảnh');
    return '<div class="mn-luoi tu-dong">' + arr.map(a => `
        <div class="mn-the">
          <div class="mn-khung"><img src="${_mnaEscAttr(a.url || '')}" alt="" loading="lazy"/></div>
          <div class="mn-chu">${a.tag ? '<em>' + escHtml(mnaTagLabel(a.tag)) + '</em>' : ''}<b>${escHtml(a.ten_nv || a.ma_nv || '')}</b><span>${escHtml(a.ten_ch || a.ma_ch || '')}</span></div>
        </div>`).join('') + '</div>';
  }

  return mnTrong('danhsach', 'Không có dữ liệu');
}

// Toggle drill-down
function mnaTqExpand(type) {
  MUANON_ADMIN.tqExpand = (MUANON_ADMIN.tqExpand === type) ? null : type;
  mnaLoadTongQuan();
}

function mnaSetGroup(g) {
  MUANON_ADMIN.tqGroup = g;
  localStorage.setItem('muanon_tq_group', g);
  mnaLoadTongQuan();
}

// Sort stack manipulations
function mnaTqSortPromote(idx) {
  // Đưa item idx lên primary (swap với item 0)
  const stack = MUANON_ADMIN.tqSortStack;
  if (idx === 0 || idx >= stack.length) return;
  const tmp = stack[0]; stack[0] = stack[idx]; stack[idx] = tmp;
  localStorage.setItem('muanon_tq_sortstack', JSON.stringify(stack));
  mnaLoadTongQuan();
}
function mnaTqSortToggleField(idx) {
  // Đổi field count <-> name
  const stack = MUANON_ADMIN.tqSortStack;
  if (idx >= stack.length) return;
  const cur = stack[idx];
  cur.field = (cur.field === 'count') ? 'name' : 'count';
  cur.dir = (cur.field === 'count') ? 'desc' : 'asc';
  // Đảm bảo secondary có field khác primary
  if (idx === 0 && stack.length > 1) {
    if (stack[1].field === cur.field) {
      stack[1].field = (cur.field === 'count') ? 'name' : 'count';
      stack[1].dir = (stack[1].field === 'count') ? 'desc' : 'asc';
    }
  }
  localStorage.setItem('muanon_tq_sortstack', JSON.stringify(stack));
  mnaLoadTongQuan();
}
function mnaTqSortToggleDir(idx) {
  const stack = MUANON_ADMIN.tqSortStack;
  if (idx >= stack.length) return;
  stack[idx].dir = (stack[idx].dir === 'asc') ? 'desc' : 'asc';
  localStorage.setItem('muanon_tq_sortstack', JSON.stringify(stack));
  mnaLoadTongQuan();
}

// Tap item → set filter + chuyển Gallery
function mnaTqDrillDown(key, val) {
  MUANON_ADMIN.filters[key] = val;
  MUANON_ADMIN.galleryOffset = 0;
  mnaSwitchTab('gallery');
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 2: GALLERY
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadGallery() {
  const el = document.getElementById('muanon-admin-content');
  if (el && _mnaTabDaVe === 'gallery') el.classList.add('mn-mo');

  try {
    let res;
    // [v11.9] Ưu tiên 1: đang xem album cụ thể
    if (MUANON_ADMIN.currentAlbumId) {
      res = await supa.rpc('fn_muanon_admin_album_anh_list', {
        p_ma_admin: SESSION.ma,
        p_album_id: MUANON_ADMIN.currentAlbumId,
        p_limit: MUANON_ADMIN.galleryLimit,
        p_offset: MUANON_ADMIN.galleryOffset
      });
    }
    // [v11.8] Ưu tiên 2: chỉ yêu thích
    else if (MUANON_ADMIN.galleryOnlyFav) {
      res = await supa.rpc('fn_muanon_admin_list_fav', {
        p_ma_admin: SESSION.ma,
        p_limit: MUANON_ADMIN.galleryLimit,
        p_offset: MUANON_ADMIN.galleryOffset
      });
      if (res.data && res.data.data) {
        res.data.data.forEach(x => { x.is_fav = true; });
      }
    }
    // Mặc định: gallery thường theo tuần
    else {
      const ids = (MUANON_ADMIN.selectedTuanIds && MUANON_ADMIN.selectedTuanIds.length)
        ? MUANON_ADMIN.selectedTuanIds : [MUANON_ADMIN.tuanId];
      if (ids.length > 1) {
        // [v16.93] Gộp nhiều tuần: gọi RPC từng tuần (giữ đúng mapping URL/fav/lọc của server), trộn ở client
        const per = await Promise.all(ids.map(tid => supa.rpc('fn_muanon_admin_list_anh', {
          p_ma_admin: SESSION.ma,
          p_tuan_id: tid,
          p_kv: MUANON_ADMIN.filters.kv,
          p_ch: MUANON_ADMIN.filters.ch,
          p_nv: MUANON_ADMIN.filters.nv,
          p_tag: MUANON_ADMIN.filters.tag,
          p_limit: MUANON_ADMIN.galleryLimit,
          p_offset: 0
        })));
        const errR = per.find(r => r.error);
        if (errR) throw errR.error;
        let merged = [];
        let totalSum = 0;
        per.forEach(r => {
          const d = r.data || {};
          if (d.data && d.data.length) merged = merged.concat(d.data);
          totalSum += (d.total || 0);
        });
        if (MUANON_ADMIN.galleryLimit < 100000) merged = merged.slice(0, MUANON_ADMIN.galleryLimit);
        res = { data: { ok: true, total: totalSum, data: merged }, error: null };
      } else {
        res = await supa.rpc('fn_muanon_admin_list_anh', {
          p_ma_admin: SESSION.ma,
          p_tuan_id: ids[0],
          p_kv: MUANON_ADMIN.filters.kv,
          p_ch: MUANON_ADMIN.filters.ch,
          p_nv: MUANON_ADMIN.filters.nv,
          p_tag: MUANON_ADMIN.filters.tag,
          p_limit: MUANON_ADMIN.galleryLimit,
          p_offset: MUANON_ADMIN.galleryOffset
        });
      }
    }
    const { data, error } = res;
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi');

    if (MUANON_ADMIN.currentTab !== 'gallery') return;   // [v19] kết quả về muộn khi đã sang tab khác
    MUANON_ADMIN.galleryData = data.data || [];
    MUANON_ADMIN.galleryTotal = data.total || 0;
    _mnaLoadFacets();   // [v16.96] nạp gợi ý lọc (gộp ảnh đang hiển thị + query bổ sung)
    mnaRenderGallery();
    if (el) requestAnimationFrame(() => el.classList.remove('mn-mo'));
  } catch (err) {
    if (el) el.classList.remove('mn-mo');
    _mnaBaoLoi(err, 'gallery', 'mnaLoadGallery()');
  }
}

function mnaToggleOnlyFav() {
  MUANON_ADMIN.galleryOnlyFav = !MUANON_ADMIN.galleryOnlyFav;
  MUANON_ADMIN.galleryOffset = 0;
  // Exit album if any
  if (MUANON_ADMIN.galleryOnlyFav && MUANON_ADMIN.currentAlbumId) {
    MUANON_ADMIN.currentAlbumId = null;
    MUANON_ADMIN.currentAlbumName = null;
  }
  mnaLoadGallery();
}

function mnaRenderGallery() {
  const A = MUANON_ADMIN;
  const data = A.galleryData;
  const onlyFav = !!A.galleryOnlyFav;
  const inAlbum = !!A.currentAlbumId;
  const selMode = A.selectMode;

  let html = '';

  // [v11.9] Album header (khi đang xem album)
  if (inAlbum) {
    html += `
      <div class="nsh-ds"><div class="nsh-dong">
        <button type="button" class="nsh-icon" onclick="mnaExitAlbum()" aria-label="Quay lại">${mnIc('trai')}</button>
        <div class="nsh-dong-chu"><b>${escHtml(A.currentAlbumName || '')}</b><span>${A.galleryTotal} ảnh</span></div>
        <button type="button" class="nsh-icon" onclick="mnaRenameCurrentAlbum()" title="Đổi tên" aria-label="Đổi tên">${mnIc('sua')}</button>
        <button type="button" class="nsh-icon mn-do" onclick="mnaDeleteCurrentAlbum()" title="Xóa" aria-label="Xóa">${mnIc('xoa')}</button>
      </div></div>
    `;
  }

  // [v16.96] Hàng: chọn tuần + lọc CH/NV/KV có gợi ý
  html += '<div class="mn-cong-cu">';
  if (!onlyFav && !inAlbum) {
    html += `<div class="mn-hang-loc" ${selMode ? 'style="display:none"' : ''}>${_mnaWeekSelectHtml()}${_mnaFacetFilterInputHtml()}</div>`;
  }
  html += _mnaThanhCongCu() + _mnaRenderActiveFilters();
  html += `<div class="mn-thong-tin">
        <span>Hiển thị <b>${data.length}</b>/${A.galleryTotal} ảnh</span>
        <div class="nsh-doan">${[[100, '100'], [500, '500'], [100000, 'Tất cả']].map(([v, lbl]) =>
          `<button type="button" class="${(v >= 100000 ? A.galleryLimit >= 100000 : A.galleryLimit === v) ? 'on' : ''}" onclick="mnaSetGalleryLimit(${v})">${lbl}</button>`).join('')}</div>
        ${_mnaHangCot('mnaSetZoom')}
      </div>
    </div>`;

  if (data.length === 0) {
    html += inAlbum ? mnTrong('thumuc', 'Bộ sưu tập trống.', 'Vào Gallery chọn ảnh và "Thêm vào bộ sưu tập".') : mnTrong('anh', 'Chưa có ảnh nào');
    _mnaDatNoiDung(html, 'gallery');
    _mnaSyncMultiBar();
    return;
  }

  // [v11.10] Mỗi ô có sẵn cả tim lẫn ô tích — đổi chế độ chọn chỉ cần đổi lớp .sel-mode trên lưới, không vẽ lại
  html += `<div class="mn-luoi mn-gallery ${selMode ? 'sel-mode' : ''}" style="--mn-cot:${A.gridCols}" data-cot="${A.gridCols}">` +
    data.map((a, idx) => _mnaOAnh(a, idx, `mnaItemClick(${idx}, ${a.anh_id}, event)`, A.selectedAnh.has(a.anh_id))).join('') + '</div>';

  if (!_mnaDatNoiDung(html, 'gallery')) return;
  _mnaSyncMultiBar();
  // [v11.11] Setup drag-to-select touch handlers (iPhone Photos style)
  _mnaSetupDragSelect();
}

// [v11.11] Drag-to-select state (iPhone Photos style)
const _MNA_DRAG = {
  startId: null,
  startX: 0,
  startY: 0,
  active: false,       // chỉ true sau khi di chuyển >10px
  action: null,        // 'add' | 'remove'
  lastId: null
};
const _MNA_DRAG_THRESHOLD = 10;

function _mnaSetupDragSelect() {
  const grid = document.querySelector('.mn-gallery');
  if (!grid || grid.dataset.dragBound === '1') return;
  grid.dataset.dragBound = '1';

  grid.addEventListener('touchstart', e => {
    if (!MUANON_ADMIN.selectMode) return;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const item = (e.target.closest && e.target.closest('.mn-the'));
    if (!item) return;
    const anhId = parseInt(item.dataset.anhId, 10);
    if (!anhId) return;
    _MNA_DRAG.startId = anhId;
    _MNA_DRAG.startX = t.clientX;
    _MNA_DRAG.startY = t.clientY;
    _MNA_DRAG.active = false;       // chỉ active sau khi di chuyển
    _MNA_DRAG.action = null;
    _MNA_DRAG.lastId = null;
  }, { passive: true });

  grid.addEventListener('touchmove', e => {
    if (!_MNA_DRAG.startId || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = Math.abs(t.clientX - _MNA_DRAG.startX);
    const dy = Math.abs(t.clientY - _MNA_DRAG.startY);

    // Chưa di chuyển đủ → không drag (giữ scroll bình thường)
    if (!_MNA_DRAG.active) {
      if (Math.max(dx, dy) < _MNA_DRAG_THRESHOLD) return;
      // Bắt đầu drag-select
      _MNA_DRAG.active = true;
      _MNA_DRAG.lastId = _MNA_DRAG.startId;
      _MNA_DRAG.action = MUANON_ADMIN.selectedAnh.has(_MNA_DRAG.startId)
        ? 'remove' : 'add';
      _mnaApplyDragSel(_MNA_DRAG.startId);  // toggle item đầu vì click sẽ suppress
    }

    // Đang drag — check item dưới ngón
    const el = document.elementFromPoint(t.clientX, t.clientY);
    if (!el) return;
    const item = el.closest('.mn-the');
    if (!item) return;
    const anhId = parseInt(item.dataset.anhId, 10);
    if (!anhId || anhId === _MNA_DRAG.lastId) return;
    _MNA_DRAG.lastId = anhId;
    _mnaApplyDragSel(anhId);
    e.preventDefault();  // KHÔNG scroll khi drag-select
  }, { passive: false });

  const endHandler = e => {
    if (_MNA_DRAG.active && e && e.cancelable) {
      e.preventDefault();  // suppress click sau touchend
    }
    // Reset (giữ active 1 frame để click handler biết)
    const wasActive = _MNA_DRAG.active;
    _MNA_DRAG.startId = null;
    _MNA_DRAG.lastId = null;
    _MNA_DRAG.action = null;
    if (wasActive) {
      // Giữ active flag thêm 1 chút để click bị suppress
      setTimeout(() => { _MNA_DRAG.active = false; }, 50);
    } else {
      _MNA_DRAG.active = false;
    }
  };
  grid.addEventListener('touchend', endHandler, { passive: false });
  grid.addEventListener('touchcancel', endHandler, { passive: false });
}

function _mnaApplyDragSel(anhId) {
  const set = MUANON_ADMIN.selectedAnh;
  const wasSel = set.has(anhId);
  if (_MNA_DRAG.action === 'add') {
    if (wasSel) return;
    set.add(anhId);
  } else {
    if (!wasSel) return;
    set.delete(anhId);
  }
  const el = document.querySelector('.mn-gallery .mn-the[data-anh-id="' + anhId + '"]');
  if (el) el.classList.toggle('selected', set.has(anhId));
  _mnaSyncMultiBar();
}

// Click handler thống nhất cho gallery item
function mnaItemClick(idx, anhId, ev) {
  // Nếu vừa drag xong → suppress click (touchend.preventDefault chưa đủ trên 1 số browser)
  if (_MNA_DRAG.active) {
    if (ev && ev.preventDefault) ev.preventDefault();
    return;
  }
  if (MUANON_ADMIN.selectMode) {
    mnaToggleAnhSelect(anhId, ev);
  } else {
    mnaOpenLightbox(idx);
  }
}

function mnaSetFilter(key, val) {
  MUANON_ADMIN.filters[key] = val || null;
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  if (MUANON_ADMIN.currentTab === 'gallery') mnaLoadGallery();
  else if (MUANON_ADMIN.currentTab === 'chuagui') mnaLoadChuaGui();
  else if (MUANON_ADMIN.currentTab === 'timeline') mnaLoadTimeline();
  else if (MUANON_ADMIN.currentTab === 'nhom') mnaLoadCluster();
}

// [v11.2] Debounce search NV
let _mnaSearchTimer = null;
function mnaDebounceSearch(val) {
  clearTimeout(_mnaSearchTimer);
  _mnaSearchTimer = setTimeout(() => {
    mnaSetFilter('nv', val.trim() || null);
  }, 350);
}

// [v16.96] ─── Lọc cửa hàng / nhân viên / khu vực có gợi ý (autocomplete) ───
// Gộp facet từ 1 mảng record (ảnh đang hiển thị HOẶC bài gửi) — dedupe, không xoá cái cũ
function _mnaMergeFacetsFromRows(rows) {
  if (!rows || !rows.length) return;
  if (!MUANON_ADMIN.facets) MUANON_ADMIN.facets = { stores: [], employees: [], regions: [] };
  const fc = MUANON_ADMIN.facets;
  const stSet = new Set(fc.stores.map(s => s.ma));
  const nvSet = new Set(fc.employees.map(e => e.ma));
  const kvSet = new Set(fc.regions);
  rows.forEach(r => {
    if (r.ma_ch && !stSet.has(r.ma_ch)) { stSet.add(r.ma_ch); fc.stores.push({ ma: r.ma_ch, ten: r.ten_ch || r.ma_ch }); }
    if (r.ma_nv && !nvSet.has(r.ma_nv)) { nvSet.add(r.ma_nv); fc.employees.push({ ma: r.ma_nv, ten: r.ten_nv || r.ma_nv }); }
    if (r.khu_vuc && !kvSet.has(r.khu_vuc)) { kvSet.add(r.khu_vuc); fc.regions.push(r.khu_vuc); }
  });
  const byTen = (a, b) => String(a.ten).localeCompare(String(b.ten), 'vi');
  fc.stores.sort(byTen);
  fc.employees.sort(byTen);
  fc.regions.sort((a, b) => String(a).localeCompare(String(b), 'vi'));
}

async function _mnaLoadFacets() {
  // Nguồn 1 (chắc chắn có khi gallery có ảnh): gộp từ ảnh đang hiển thị
  _mnaMergeFacetsFromRows(MUANON_ADMIN.galleryData);
  // Nguồn 2 (đầy đủ mọi tuần): query muanon_baigui — chỉ 1 lần
  if (MUANON_ADMIN._facetsLoaded) return;
  MUANON_ADMIN._facetsLoaded = true;
  try {
    const { data, error } = await supa
      .from('muanon_baigui')
      .select('ma_ch, ten_ch, ma_nv, ten_nv, khu_vuc')
      .eq('trang_thai', 'SUBMITTED')
      .limit(100000);
    if (error) { console.warn('[muanon] facets query lỗi:', error.message); MUANON_ADMIN._facetsLoaded = false; return; }
    _mnaMergeFacetsFromRows(data || []);
    const fc = MUANON_ADMIN.facets || { stores: [], employees: [], regions: [] };
    console.log('[muanon] facets:', fc.stores.length, 'CH ·', fc.employees.length, 'NV ·', fc.regions.length, 'KV');
  } catch (e) { console.warn('[muanon] facets exception:', e); MUANON_ADMIN._facetsLoaded = false; }
}

function _mnaStoreLabel(ma) {
  const fc = MUANON_ADMIN.facets;
  if (fc && fc.stores) { const s = fc.stores.find(x => x.ma === ma); if (s) return s.ten; }
  return ma;
}

function _mnaFacetFilterInputHtml() {
  const f = MUANON_ADMIN.filters || {};
  let cur = '';
  if (f.ch) cur = _mnaStoreLabel(f.ch);
  else if (f.kv) cur = f.kv;
  else if (f.nv) cur = f.nv;
  return '<div class="mn-goi-y">' +
    '<input type="search" id="mna-facet-input" class="nsh-o tim" autocomplete="off" ' +
    'placeholder="Lọc cửa hàng, nhân viên, khu vực…" value="' + _mnaEscAttr(cur) + '" ' +
    'oninput="mnaFacetInput(this.value)" onfocus="mnaFacetInput(this.value)" ' +
    'onkeydown="if(event.key===\'Enter\'){mnaFacetEnter(this.value)}" ' +
    'onblur="setTimeout(function(){var d=document.getElementById(\'mna-facet-dropdown\');if(d)d.style.display=\'none\';},200)"/>' +
    '<div id="mna-facet-dropdown" class="mn-tha" style="display:none"></div>' +
    '</div>';
}

let _mnaFacetTimer = null;
function mnaFacetInput(val) {
  clearTimeout(_mnaFacetTimer);
  _mnaFacetTimer = setTimeout(function () { _mnaRenderFacetSuggestions(val); }, 150);
}

function _mnaRenderFacetSuggestions(val) {
  const dd = document.getElementById('mna-facet-dropdown');
  if (!dd) return;
  const q = (val || '').trim().toLowerCase();
  const fc = MUANON_ADMIN.facets || { stores: [], employees: [], regions: [] };
  const m = (s) => (s || '').nsCo(q);
  let regions, stores, emps;
  if (!q) {
    // Focus/rỗng → duyệt nhanh: các khu vực + vài cửa hàng đầu
    regions = (fc.regions || []).slice(0, 8);
    stores = (fc.stores || []).slice(0, 6);
    emps = [];
  } else {
    regions = (fc.regions || []).filter(m).slice(0, 5);
    stores = (fc.stores || []).filter(s => m(s.ten) || m(s.ma)).slice(0, 8);
    emps = (fc.employees || []).filter(e => m(e.ten) || m(e.ma)).slice(0, 8);
  }
  const typeLbl = { ch: 'Cửa hàng', nv: 'Nhân viên', kv: 'Khu vực' };
  const row = (type, value, label, sub) =>
    '<div class="nsh-dong bam" data-ft="' + type + '" data-fv="' + _mnaEscAttr(value) + '" data-fl="' + _mnaEscAttr(label) + '" onclick="mnaFacetPickEl(this)">' +
    '<span class="nsh-dong-chu"><b>' + escHtml(label) + '</b>' + (sub ? '<span>' + escHtml(sub) + '</span>' : '') + '</span>' +
    '<span class="nsh-nhan-tt">' + typeLbl[type] + '</span></div>';
  let html = '';
  regions.forEach(kv => { html += row('kv', kv, kv, ''); });
  stores.forEach(s => { html += row('ch', s.ma, s.ten, s.ma); });
  emps.forEach(e => { html += row('nv', e.ten, e.ten, e.ma); });
  if (!html) {
    const tongFacet = (fc.stores || []).length + (fc.regions || []).length;
    html = '<div class="nsh-trong">' + (q
      ? ('Không có gợi ý — bấm Enter để tìm “' + escHtml(val) + '”')
      : (tongFacet ? 'Gõ để lọc cửa hàng / nhân viên / khu vực' : 'Đang tải danh sách… thử lại sau giây lát')) + '</div>';
  }
  dd.innerHTML = html;
  dd.style.display = 'block';
}

function mnaFacetPickEl(el) {
  if (!el || !el.dataset) return;
  mnaFacetPick(el.dataset.ft, el.dataset.fv, el.dataset.fl);
}

function mnaFacetPick(type, value) {
  MUANON_ADMIN.filters.ch = null;
  MUANON_ADMIN.filters.nv = null;
  MUANON_ADMIN.filters.kv = null;
  if (type === 'ch') MUANON_ADMIN.filters.ch = value;
  else if (type === 'kv') MUANON_ADMIN.filters.kv = value;
  else MUANON_ADMIN.filters.nv = value;   // nv: khớp text rộng (tên NV)
  const dd = document.getElementById('mna-facet-dropdown');
  if (dd) dd.style.display = 'none';
  MUANON_ADMIN.galleryOffset = 0;
  if (MUANON_ADMIN.currentTab === 'nhom') mnaLoadCluster(); else mnaLoadGallery();
}

function mnaFacetEnter(val) {
  const dd = document.getElementById('mna-facet-dropdown');
  if (dd) dd.style.display = 'none';
  MUANON_ADMIN.filters.ch = null;
  MUANON_ADMIN.filters.kv = null;
  MUANON_ADMIN.filters.nv = (val || '').trim() || null;
  MUANON_ADMIN.galleryOffset = 0;
  if (MUANON_ADMIN.currentTab === 'nhom') mnaLoadCluster(); else mnaLoadGallery();
}

function mnaSetZoom(val) {
  MUANON_ADMIN.gridCols = parseInt(val, 10);
  localStorage.setItem('muanon_grid_cols', val);
  const grid = document.querySelector('.mn-gallery');
  if (grid) { grid.style.setProperty('--mn-cot', val); grid.dataset.cot = val; }
  const lbl = document.querySelector('.mn-cot-so');
  if (lbl) lbl.textContent = val + ' cột';
}

// [v16.92] Chọn nhanh số ảnh hiển thị: 100 / 500 / Tất cả
window.mnaSetGalleryLimit = function(n) {
  MUANON_ADMIN.galleryLimit = n;
  MUANON_ADMIN.galleryOffset = 0;
  mnaLoadGallery();
};

function mnaOpenLightbox(idx) {
  MUANON_ADMIN.lightboxIdx = idx;
  // [v11.8] Lưu scroll position
  MUANON_ADMIN._scrollY = window.scrollY;
  // [v11.12] Lock body scroll khi lightbox mở → grid sau lưng không giật
  document.body.style.overflow = 'hidden';
  document.body.style.position = 'fixed';
  document.body.style.top = '-' + MUANON_ADMIN._scrollY + 'px';
  document.body.style.left = '0';
  document.body.style.right = '0';
  mnaRenderLightbox();
}

function mnaCloseLightbox() {
  const idx = MUANON_ADMIN.lightboxIdx;
  MUANON_ADMIN.lightboxIdx = -1;
  const lb = document.getElementById('mna-lightbox');
  if (lb) { lb.classList.remove('open'); setTimeout(() => lb.remove(), 250); }

  // [v11.12] Unlock body scroll
  const sy = MUANON_ADMIN._scrollY || 0;
  document.body.style.overflow = '';
  document.body.style.position = '';
  document.body.style.top = '';
  document.body.style.left = '';
  document.body.style.right = '';
  window.scrollTo(0, sy);

  // Restore scroll target item into view
  const items = MUANON_ADMIN.galleryData;
  if (idx >= 0 && items && items[idx]) {
    const anhId = items[idx].anh_id;
    requestAnimationFrame(() => {
      const targetEl = document.querySelector('[data-anh-id="' + anhId + '"]');
      if (targetEl) {
        targetEl.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    });
  }
}

function mnaLightboxNav(dir) {
  const len = MUANON_ADMIN.galleryData.length;
  if (len === 0) return;
  let next = MUANON_ADMIN.lightboxIdx + dir;
  if (next < 0) next = len - 1;
  if (next >= len) next = 0;
  MUANON_ADMIN.lightboxIdx = next;
  mnaRenderLightbox();
}

// [v11.8] Toggle yêu thích cho ảnh đang xem trong lightbox
async function mnaLightboxToggleFav() {
  const idx = MUANON_ADMIN.lightboxIdx;
  if (idx < 0) return;
  const a = MUANON_ADMIN.galleryData[idx];
  if (!a || !a.anh_id) return;
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_toggle_fav', {
      p_ma_admin: SESSION.ma, p_anh_id: a.anh_id
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    a.is_fav = data.is_fav;
    // Update tất cả item cùng anh_id trong data hiện tại (Gallery + Timeline)
    MUANON_ADMIN.galleryData.forEach(x => { if (x.anh_id === a.anh_id) x.is_fav = data.is_fav; });
    if (Array.isArray(MUANON_ADMIN.timelineData)) {
      MUANON_ADMIN.timelineData.forEach(bg => {
        (bg.anh_list || []).forEach(x => { if (x.anh_id === a.anh_id) x.is_fav = data.is_fav; });
      });
    }
    mnaRenderLightbox();
    // Cập nhật heart icon ngoài grid (Gallery)
    document.querySelectorAll('[data-anh-id="' + a.anh_id + '"] .mn-tim').forEach(btn => {
      btn.classList.toggle('on', data.is_fav);
    });
  } catch (err) {
    showToast('Lỗi: ' + (err.message || 'network'), 'err');
  }
}

// [v11.8] Toggle fav từ grid (không cần mở lightbox)
async function mnaToggleFav(anhId, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  if (!anhId) return;
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_toggle_fav', {
      p_ma_admin: SESSION.ma, p_anh_id: anhId
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');

    // Cập nhật trạng thái ở mọi nơi (gallery, timeline, fav data)
    const update = (arr) => { if (Array.isArray(arr)) arr.forEach(x => { if (x.anh_id === anhId) x.is_fav = data.is_fav; }); };
    update(MUANON_ADMIN.galleryData);
    if (Array.isArray(MUANON_ADMIN.timelineData)) {
      MUANON_ADMIN.timelineData.forEach(bg => update(bg.anh_list));
    }
    // Update heart icon DOM
    document.querySelectorAll('[data-anh-id="' + anhId + '"] .mn-tim').forEach(btn => {
      btn.classList.toggle('on', data.is_fav);
    });

    // Nếu đang xem mode "Chỉ yêu thích" và unfav → remove item khỏi grid
    if (MUANON_ADMIN.galleryOnlyFav && !data.is_fav) {
      mnaLoadGallery();
    }
  } catch (err) {
    showToast('Lỗi: ' + (err.message || 'network'), 'err');
  }
}

function mnaRenderLightbox() {
  const idx = MUANON_ADMIN.lightboxIdx;
  if (idx < 0) return;
  const a = MUANON_ADMIN.galleryData[idx];
  if (!a) return;

  let lb = document.getElementById('mna-lightbox');
  if (!lb) {
    lb = document.createElement('div');
    lb.id = 'mna-lightbox';
    lb.className = 'mn-xem-anh';
    lb.onclick = e => { if (e.target === lb || e.target.classList.contains('mn-xa-san')) mnaCloseLightbox(); };
    document.body.appendChild(lb);
    requestAnimationFrame(() => lb.classList.add('open'));

    // [v11.12] Smooth swipe: transform translateX follow finger
    let startX = 0, startY = 0, dragX = 0, dragging = false, swiping = false;
    const SWIPE_THRESHOLD = 60;

    lb.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      dragX = 0;
      dragging = true;
      swiping = false;
    }, { passive: true });

    lb.addEventListener('touchmove', e => {
      if (!dragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!swiping) {
        // Decide horizontal swipe (vs vertical = close)
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          swiping = true;
        } else if (Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx) * 1.5) {
          // Vertical: stop drag (cho phép vuốt lên close ở touchend)
          dragging = false;
          return;
        }
      }
      if (swiping) {
        dragX = dx;
        const img = lb.querySelector('.mn-xa-anh');
        if (img) {
          img.style.transition = 'none';
          img.style.transform = 'translateX(' + dx + 'px)';
        }
        e.preventDefault();
      }
    }, { passive: false });

    lb.addEventListener('touchend', e => {
      if (!dragging) {
        // Có thể là vuốt lên (vertical) → close
        const dy = e.changedTouches[0].clientY - startY;
        if (dy < -80) mnaCloseLightbox();
        return;
      }
      dragging = false;
      const img = lb.querySelector('.mn-xa-anh');
      if (!swiping) { dragX = 0; return; }
      swiping = false;
      const w = (img && img.clientWidth) || window.innerWidth;
      if (Math.abs(dragX) > Math.min(SWIPE_THRESHOLD, w / 4)) {
        // Đủ ngưỡng → slide ra → next/prev
        const targetX = dragX < 0 ? -w : w;
        if (img) {
          img.style.transition = 'transform .22s cubic-bezier(.2,.7,.3,1), opacity .22s';
          img.style.transform = 'translateX(' + targetX + 'px)';
          img.style.opacity = '0';
        }
        setTimeout(() => mnaLightboxNav(dragX < 0 ? 1 : -1), 200);
      } else {
        // Bounce back
        if (img) {
          img.style.transition = 'transform .22s cubic-bezier(.2,.7,.3,1)';
          img.style.transform = 'translateX(0)';
        }
      }
      dragX = 0;
    });
  }

  const isFav = !!a.is_fav;
  const nut = (lop, lenh, ic, ten) => `<button type="button" class="mn-xa-nut ${lop}" onclick="${lenh}" title="${ten}" aria-label="${ten}">${mnIc(ic)}</button>`;
  lb.innerHTML = `
    <div class="mn-xa-dau"><span>${idx + 1} / ${MUANON_ADMIN.galleryData.length}</span>
      ${nut('tim' + (isFav ? ' on' : ''), 'mnaLightboxToggleFav()', 'tim', 'Yêu thích')}
      ${nut('', 'mnaLightboxDownload()', 'tai', 'Tải về máy')}
      ${nut('xoa', 'mnaLightboxDelete()', 'xoa', 'Xóa ảnh')}
      ${nut('', 'mnaCloseLightbox()', 'x', 'Đóng')}
    </div>
    <div class="mn-xa-san"><img src="${_mnaEscAttr(a.url || '')}" class="mn-xa-anh" alt="" style="transform: translateX(0); opacity: 0; transition: opacity .2s"/></div>
    ${nut('truoc', 'mnaLightboxNav(-1)', 'trai', 'Ảnh trước')}
    <div class="mn-xa-chu"><b>${escHtml(a.ten_nv || '')} · ${escHtml(a.ma_nv || '')}</b>
      <span>${escHtml(a.ten_ch || a.ma_ch || '')}${a.khu_vuc ? ' · ' + escHtml(a.khu_vuc) : ''}${a.tag ? ' · ' + escHtml(mnaTagLabel(a.tag)) : ''}</span></div>
    ${nut('sau', 'mnaLightboxNav(1)', 'phai', 'Ảnh sau')}
  `;
  // [v11.12] Fade in ảnh mới sau khi đã set src
  requestAnimationFrame(() => {
    const img = lb.querySelector('.mn-xa-anh');
    if (img) { img.style.opacity = '1'; }
  });
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 3: CHƯA GỬI
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadChuaGui() {
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_chua_gui', {
      p_ma_admin: SESSION.ma,
      p_tuan_id: MUANON_ADMIN.tuanId,
      p_kv: MUANON_ADMIN.filters.kv,
      p_ch: MUANON_ADMIN.filters.ch
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi');

    mnaRenderChuaGui(data.data || [], data.total || 0);
  } catch (err) {
    _mnaBaoLoi(err, 'chuagui', 'mnaLoadChuaGui()');
  }
}

function mnaRenderChuaGui(list, total) {
  const selected = MUANON_ADMIN.selectedNV;

  // [v19] Ô tìm trước đây không lọc được gì (máy chủ không nhận tham số tìm) → lọc ngay trên danh sách đã tải
  const q = String(MUANON_ADMIN.filters.nv || '').trim();
  if (q) { list = list.filter(nv => [nv.ten_nv, nv.ma_nv, nv.ten_ch, nv.ma_ch, nv.khu_vuc].join(' ').nsCo(q)); total = list.length; }

  let html = _mnaHangTim() + _mnaRenderActiveFilters();
  html += `
    <div class="mn-thong-tin">
      <span>${total} người chưa gửi · Đã chọn <b id="mna-cg-count">${selected.size}</b></span>
      <div class="nsh-hang">
        <button type="button" class="nsh-nut phu nho" onclick="mnaClearSelect()">Bỏ chọn</button>
        <button type="button" class="nsh-nut phu nho" onclick="mnaSelectAll()">Chọn tất cả</button>
      </div>
    </div>
  `;

  if (list.length === 0) {
    html += q ? mnTrong('nguoi', 'Không có nhân viên phù hợp') : mnTrong('tich', 'Tất cả NV đã gửi!');
    _mnaDatNoiDung(html, 'chuagui');
    return;
  }

  html += '<div class="nsh-ds mn-ds-2">';
  for (const nv of list) {
    const isSelected = selected.has(nv.ma_nv);
    html += `
      <div class="nsh-dong bam mn-nguoi ${isSelected ? 'selected' : ''}" data-ma-nv="${_mnaEscAttr(nv.ma_nv)}" onclick="mnaToggleSelect('${_mnaEscAttr(nv.ma_nv)}')">
        <span class="mn-o-tich">${mnIc('tich')}</span>
        <div class="nsh-dong-chu"><b>${escHtml(nv.ten_nv || '')}</b><span>${escHtml(nv.ma_nv)} · ${escHtml(nv.ma_ch || '')} · ${escHtml(nv.khu_vuc || '')}</span></div>
        ${nv.so_lan_nhac_admin > 0
          ? `<span class="nsh-nhan-tt ${nv.so_lan_nhac_admin >= 3 ? 'loi' : 'cho'}">BQL cảnh báo lần ${nv.so_lan_nhac_admin}</span>`
          : (nv.so_lan_nhac_auto > 0 ? `<span class="nsh-nhan-tt mo">Tự động nhắc ${nv.so_lan_nhac_auto}x</span>` : '')}
      </div>`;
  }
  html += '</div>';

  html += `
    <div class="mn-noi" id="mna-cg-fab" style="display:${selected.size > 0 ? 'flex' : 'none'}">
      <button type="button" class="nsh-nut" id="mna-cg-gui" onclick="mnaNhacBulk()">${mnIc('chuong')}<span>Gửi cảnh báo cho <b id="mna-cg-fab-count">${selected.size}</b> người</span></button>
    </div>
  `;

  _mnaDatNoiDung(html, 'chuagui');
}

function _mnaUpdateItemVisual(el, isSel) {
  if (el) el.classList.toggle('selected', isSel);
}

function mnaToggleSelect(maNv) {
  const set = MUANON_ADMIN.selectedNV;
  if (set.has(maNv)) set.delete(maNv); else set.add(maNv);
  // Update DOM của item này (không reload)
  const el = document.querySelector('.mn-nguoi[data-ma-nv="' + CSS.escape(maNv) + '"]');
  _mnaUpdateItemVisual(el, set.has(maNv));
  mnaUpdateSelectUI();
}

function mnaSelectAll() {
  document.querySelectorAll('.mn-nguoi[data-ma-nv]').forEach(el => {
    const ma = el.getAttribute('data-ma-nv');
    MUANON_ADMIN.selectedNV.add(ma);
    _mnaUpdateItemVisual(el, true);
  });
  mnaUpdateSelectUI();
}

function mnaClearSelect() {
  MUANON_ADMIN.selectedNV.clear();
  document.querySelectorAll('.mn-nguoi').forEach(el => _mnaUpdateItemVisual(el, false));
  mnaUpdateSelectUI();
}

function mnaUpdateSelectUI() {
  const n = MUANON_ADMIN.selectedNV.size;
  const c1 = document.getElementById('mna-cg-count');
  if (c1) c1.textContent = n;
  const c2 = document.getElementById('mna-cg-fab-count');
  if (c2) c2.textContent = n;
  const fab = document.getElementById('mna-cg-fab');
  if (fab) fab.style.display = n > 0 ? 'flex' : 'none';
}

async function mnaNhacBulk() {
  const list = [...MUANON_ADMIN.selectedNV];
  if (list.length === 0) return;
  if (!await appConfirm('Gửi cảnh báo cho ' + list.length + ' nhân viên chưa gửi mẫu nón tuần này?\n\nMỗi nhân viên sẽ nhận thông báo trong app + tăng số lần BQL cảnh báo.', { title:'Gửi cảnh báo', okLabel:'Gửi' })) return;

  const fab = document.getElementById('mna-cg-gui');
  const chuCu = fab ? fab.innerHTML : '';
  if (fab) { fab.disabled = true; fab.innerHTML = '<span>Đang gửi...</span>'; }

  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_nhac_hangloat', {
      p_ma_admin: SESSION.ma,
      p_tuan_id: MUANON_ADMIN.tuanId,
      p_ma_nv_list: list
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data.message || 'Lỗi');

    showToast('✓ Đã nhắc ' + data.so_nguoi_nhac + ' người', 'ok');
    MUANON_ADMIN.selectedNV.clear();
    mnaLoadChuaGui();
  } catch (err) {
    showToast('Lỗi: ' + err.message, 'err');
    if (fab) { fab.disabled = false; fab.innerHTML = chuCu; mnaUpdateSelectUI(); }   // [v19] trả lại chữ trên nút khi lỗi
  }
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 4: COMPLIANCE
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadCompliance() {
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_compliance', {
      p_ma_admin: SESSION.ma, p_so_tuan: 12
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi');

    MUANON_ADMIN.cplData = data.data || [];
    mnaRenderCompliance();
  } catch (err) {
    _mnaBaoLoi(err, 'compliance', 'mnaLoadCompliance()');
  }
}

function mnaRenderCompliance() {
  const all = MUANON_ADMIN.cplData || [];
  const filterMode = MUANON_ADMIN.cplFilter || 'all';

  // Tính counts cho 4 cards
  const stats = { good: 0, mid: 0, low: 0, never: 0 };
  for (const c of all) {
    const pct = c.ti_le_co_gui_pct || 0;
    if (c.so_tuan_khong_gui === c.tong_tuan) stats.never++;
    else if (pct >= 80) stats.good++;
    else if (pct >= 40) stats.mid++;
    else stats.low++;
  }

  // Filter list theo card đang chọn
  let list = all;
  if (filterMode !== 'all') {
    list = all.filter(c => {
      const pct = c.ti_le_co_gui_pct || 0;
      if (filterMode === 'never') return c.so_tuan_khong_gui === c.tong_tuan;
      if (filterMode === 'good')  return c.so_tuan_khong_gui !== c.tong_tuan && pct >= 80;
      if (filterMode === 'mid')   return c.so_tuan_khong_gui !== c.tong_tuan && pct >= 40 && pct < 80;
      if (filterMode === 'low')   return c.so_tuan_khong_gui !== c.tong_tuan && pct < 40;
      return true;
    });
  }

  const cards = [
    { id: 'all',   label: 'Tất cả',        value: all.length,  mau: '',    sub: 'nhân viên' },
    { id: 'good',  label: 'Tuân thủ tốt',  value: stats.good,  mau: 'dat', sub: '≥ 80%' },
    { id: 'mid',   label: 'Trung bình',    value: stats.mid,   mau: 'cho', sub: '40–79%' },
    { id: 'low',   label: 'Kém',           value: stats.low,   mau: 'loi', sub: '< 40%' },
    { id: 'never', label: 'Chưa từng gửi', value: stats.never, mau: '',    sub: '0 tuần' }
  ];

  let html = '<div class="nsh-so-luoi mn-so-5">' + cards.map(c => `
      <button type="button" class="nsh-so mn-so ${c.mau} ${filterMode === c.id ? 'on' : ''}" onclick="mnaSetCplFilter('${c.id}')" aria-pressed="${filterMode === c.id}">
        <span>${c.label}</span><b>${c.value}</b><small>${c.sub}</small>
      </button>`).join('') + '</div>';

  html += `
    <div class="mn-hang-tim">
      <input type="search" class="nsh-o tim" placeholder="Tìm theo tên, mã NV, cửa hàng..." oninput="mnaFilterCompliance(this.value)"/>
      <span class="mn-dem">${list.length} nhân viên</span>
    </div>
  `;

  if (list.length === 0) {
    html += mnTrong('nguoi', 'Không có nhân viên phù hợp');
    _mnaDatNoiDung(html, 'compliance');
    return;
  }

  html += '<div class="nsh-luoi mn-tt-luoi" id="mna-comp-list">';
  for (const c of list) {
    const pctGui = c.ti_le_co_gui_pct || 0;
    const cls = pctGui >= 80 ? 'dat' : (pctGui >= 40 ? 'cho' : 'loi');
    const search = _mnaEscAttr((c.ma_nv + ' ' + (c.ten_nv || '') + ' ' + (c.ma_ch || '')).toLowerCase());
    html += `
      <div class="nsh-the mn-tt" data-search="${search}">
        <div class="mn-bai-dau">
          <div class="nsh-dong-chu"><b>${escHtml(c.ten_nv || '')}</b><span>${escHtml(c.ma_nv)} · ${escHtml(c.ma_ch || '')}${c.khu_vuc ? ' · ' + escHtml(c.khu_vuc) : ''}</span></div>
          <span class="nsh-nhan-tt ${cls}">${pctGui}%</span>
        </div>
        <div class="mn-thanh-so ${cls}"><i style="width:${pctGui}%"></i></div>
        <div class="mn-tt-so">
          <span><b>${c.tong_tuan}</b>tuần</span><span><b>${c.so_tuan_dung_han}</b>đúng hạn</span><span><b>${c.so_tuan_tre}</b>trễ</span><span><b>${c.so_tuan_khong_gui}</b>không gửi</span>
        </div>
      </div>`;
  }
  html += '</div>';
  _mnaDatNoiDung(html, 'compliance');
}

function mnaSetCplFilter(mode) {
  MUANON_ADMIN.cplFilter = mode;
  mnaRenderCompliance();
}

function mnaFilterCompliance(q) {
  q = (q || '').trim().toLowerCase();
  document.querySelectorAll('#mna-comp-list .mn-tt').forEach(el => {
    const m = el.getAttribute('data-search') || '';
    el.style.display = (!q || m.includes(q)) ? '' : 'none';
  });
}

// ════════════════════════════════════════════════════════════════════════════
// [v11.3] TAB TIMELINE — sort theo thời gian DESC, filter phong phú
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadTimeline() {
  if (!SESSION || !SESSION.ma) return;
  const tr = _mnaGetTimeRange();

  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_timeline', {
      p_ma_admin: SESSION.ma,
      p_tuan_id: MUANON_ADMIN.tuanId || null,
      p_search: MUANON_ADMIN.filters.nv || null,
      p_tag: MUANON_ADMIN.filters.tag || null,
      p_trang_thai: MUANON_ADMIN.filters.trang_thai || null,
      p_kv: MUANON_ADMIN.filters.kv || null,
      p_tu_ngay: tr.from,
      p_den_ngay: tr.to,
      p_limit: MUANON_ADMIN.timelineLimit,
      p_offset: MUANON_ADMIN.timelineOffset
    });

    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi tải timeline');

    MUANON_ADMIN.timelineData = data.data || [];
    MUANON_ADMIN.timelineTotal = data.total || 0;
    mnaRenderTimeline();
  } catch (err) {
    _mnaBaoLoi(err, 'timeline', 'mnaLoadTimeline()');
  }
}

function mnaRenderTimeline() {
  const data = MUANON_ADMIN.timelineData;
  const total = MUANON_ADMIN.timelineTotal;

  let html = _mnaHangTim() + _mnaRenderTimeRangeChips() + _mnaRenderActiveFilters() + `<div class="mn-thong-tin"><span><b>${total}</b> bài gửi</span></div>`;

  if (data.length === 0) {
    html += mnTrong('baidang', 'Không có bài gửi nào phù hợp');
    _mnaDatNoiDung(html, 'timeline');
    return;
  }

  html += '<div class="nsh-luoi mn-bai-luoi">';
  data.forEach((bg, idx) => {
    const ts = bg.ngay_gui ? _mnaRelativeTime(bg.ngay_gui) : '';
    const tsAbs = bg.ngay_gui ? _mnaFmtDateTime(bg.ngay_gui) : '';
    const anhList = bg.anh_list || [];
    html += `
      <div class="nsh-the mn-bai">
        <div class="mn-bai-dau">
          <span class="nsh-dong-ic mn-ten">${_mnaChuDau(bg.ten_nv || bg.ma_nv)}</span>
          <div class="nsh-dong-chu"><b>${escHtml(bg.ten_nv || bg.ma_nv || '')}</b><span>${escHtml(bg.ma_nv || '')} · ${escHtml(bg.ten_ch || bg.ma_ch || '?')}${bg.khu_vuc ? ' · ' + escHtml(bg.khu_vuc) : ''}</span><span title="${escHtml(tsAbs)}">${ts} · ${escHtml(bg.tuan_code || '')}</span></div>
          <span class="nsh-nhan-tt ${bg.dung_han ? 'dat' : 'cho'}">${bg.dung_han ? 'Đúng hạn' : 'Trễ'}</span>
        </div>
        ${bg.mo_ta ? '<p class="mn-bai-mota">' + escHtml(bg.mo_ta) + '</p>' : ''}
        ${mnDaiAnh(anhList, ai => `mnaOpenTimelineLightbox(${idx}, ${ai})`)}
        ${mnDemLoai(anhList, mnaTagLabel)}
      </div>`;
  });
  html += '</div>';

  // Pagination
  if (total > MUANON_ADMIN.timelineLimit) {
    const cur = Math.floor(MUANON_ADMIN.timelineOffset / MUANON_ADMIN.timelineLimit) + 1;
    const maxP = Math.ceil(total / MUANON_ADMIN.timelineLimit);
    html += `
      <div class="mn-trang">
        <button type="button" class="nsh-nut phu nho" ${MUANON_ADMIN.timelineOffset === 0 ? 'disabled' : ''} onclick="mnaTimelinePage(-1)">${mnIc('trai')}Trước</button>
        <span>Trang ${cur} / ${maxP}</span>
        <button type="button" class="nsh-nut phu nho" ${cur >= maxP ? 'disabled' : ''} onclick="mnaTimelinePage(1)">Tiếp${mnIc('phai')}</button>
      </div>
    `;
  }

  _mnaDatNoiDung(html, 'timeline');
}

function mnaTimelinePage(dir) {
  MUANON_ADMIN.timelineOffset = Math.max(0, MUANON_ADMIN.timelineOffset + dir * MUANON_ADMIN.timelineLimit);
  mnaLoadTimeline();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function mnaOpenTimelineLightbox(bgIdx, anhIdx) {
  // [v11.8] Flatten TOÀN BỘ ảnh trong timeline (giữ thứ tự) để swipe liên tục
  // qua bài đăng kế tiếp (cross-baigui swipe)
  const items = [];
  let startIdx = 0;
  MUANON_ADMIN.timelineData.forEach((bg, bi) => {
    (bg.anh_list || []).forEach((a, ai) => {
      if (bi === bgIdx && ai === anhIdx) startIdx = items.length;
      items.push({
        anh_id: a.anh_id,
        baigui_id: bg.baigui_id,
        url: a.url, url_full: a.url_full || a.url,
        tag: a.tag,
        is_fav: !!a.is_fav,
        ten_nv: bg.ten_nv, ma_nv: bg.ma_nv,
        ma_ch: bg.ma_ch, ten_ch: bg.ten_ch, khu_vuc: bg.khu_vuc,
        ngay_gui: bg.ngay_gui, tuan_code: bg.tuan_code
      });
    });
  });
  MUANON_ADMIN.lightboxSource = 'timeline';
  MUANON_ADMIN.galleryData = items;  // reuse lightbox renderer
  // [v11.8] Lưu scroll position của Timeline để restore
  MUANON_ADMIN._scrollY = window.scrollY;
  MUANON_ADMIN.lightboxIdx = startIdx;
  mnaRenderLightbox();
}

// ════════════════════════════════════════════════════════════════════════════
// [v11.3] FILTER SHEET (bottom sheet) — bộ lọc đầy đủ
// ════════════════════════════════════════════════════════════════════════════
function mnaOpenFilterSheet() {
  const old = document.getElementById('mna-filter-sheet');
  if (old) old.remove();

  const f = MUANON_ADMIN.filters;
  const tr = MUANON_ADMIN.timeRange;
  const chip = (khoa, gt, ten) => `<button type="button" class="nsh-chip ${(f[khoa] || null) === gt ? 'active' : ''}" data-fs-key="${khoa}" data-fs-val="${gt === null ? '__null__' : _mnaEscAttr(gt)}" onclick="mnaFilterSheetSet('${khoa}', ${gt === null ? 'null' : 'this.dataset.fsVal'})">${escHtml(ten)}</button>`;
  const chipTg = (ma, ten) => `<button type="button" class="nsh-chip ${tr.mode === ma ? 'active' : ''}" data-fs-tg="${ma}" onclick="mnaSetTimeRange('${ma}')">${ten}</button>`;
  const nhom = (ten, chips, them) => `<div class="mn-loc-nhom"><span class="nsh-nhan">${ten}</span><div class="mn-chip-xuong">${chips}</div>${them || ''}</div>`;

  // KV options từ data hiện có (không hardcoded)
  const kvSet = new Set();
  (MUANON_ADMIN.galleryData || []).forEach(d => { if (d.khu_vuc) kvSet.add(d.khu_vuc); });
  (MUANON_ADMIN.timelineData || []).forEach(d => { if (d.khu_vuc) kvSet.add(d.khu_vuc); });
  (MUANON_ADMIN.facets && MUANON_ADMIN.facets.regions || []).forEach(kv => kvSet.add(kv));
  const dsKv = [...kvSet].sort();

  const overlay = document.createElement('div');
  overlay.id = 'mna-filter-sheet';
  overlay.className = 'nsh-nen mn-nen';
  overlay.onclick = e => { if (e.target === overlay) mnaCloseFilterSheet(); };
  overlay.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-modal="true">
      <div class="nsh-hop-dau"><h3>Bộ lọc</h3><button type="button" class="nsh-icon" onclick="mnaCloseFilterSheet()" aria-label="Đóng">${mnIc('x')}</button></div>
      <div class="nsh-hop-than">
        ${nhom('Trạng thái gửi', chip('trang_thai', null, 'Tất cả') + chip('trang_thai', 'DUNG_HAN', 'Đúng hạn') + chip('trang_thai', 'TRE', 'Trễ'))}
        ${nhom('Khoảng thời gian gửi', chipTg('all', 'Tất cả') + chipTg('today', 'Hôm nay') + chipTg('week', 'Tuần này') + chipTg('month', 'Tháng này') + chipTg('custom', 'Tuỳ chọn'), `
          <div class="mn-2o" id="mna-fs-date-row" style="${tr.mode === 'custom' ? '' : 'display:none'}">
            <div class="nsh-truong"><label>Từ ngày</label><input type="date" class="nsh-o" value="${tr.from_date || ''}" onchange="mnaSetCustomDate('from', this.value)"/></div>
            <div class="nsh-truong"><label>Đến ngày</label><input type="date" class="nsh-o" value="${tr.to_date || ''}" onchange="mnaSetCustomDate('to', this.value)"/></div>
          </div>`)}
        ${dsKv.length ? nhom('Khu vực', chip('kv', null, 'Tất cả') + dsKv.map(kv => chip('kv', kv, kv)).join('')) : ''}
        ${nhom('Loại nón', chip('tag', null, 'Tất cả') + MUANON_TAGS_ADMIN.map(t => chip('tag', t.code, t.label)).join(''))}
      </div>
      <div class="nsh-hop-chan">
        <button type="button" class="nsh-nut phu" onclick="mnaClearAllFilters()">Xóa tất cả</button>
        <button type="button" class="nsh-nut" onclick="mnaCloseFilterSheet()">Đóng</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function mnaCloseFilterSheet() {
  const ov = document.getElementById('mna-filter-sheet');
  if (ov) { ov.classList.remove('open'); setTimeout(() => ov.remove(), 220); }
}

function mnaFilterSheetSet(key, val) {
  // Click chip lần 2 trên giá trị đang active = bỏ
  if (MUANON_ADMIN.filters[key] === val) val = null;
  MUANON_ADMIN.filters[key] = val;
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  // Update active state trong sheet (KHÔNG destroy+rebuild → tránh giật)
  _mnaUpdateFilterSheetActive();
  // Reload underlying tab data (sheet vẫn open)
  if (MUANON_ADMIN.currentTab === 'gallery') mnaLoadGallery();
  else if (MUANON_ADMIN.currentTab === 'chuagui') mnaLoadChuaGui();
  else if (MUANON_ADMIN.currentTab === 'timeline') mnaLoadTimeline();
}

function _mnaUpdateFilterSheetActive() {
  const sheet = document.getElementById('mna-filter-sheet');
  if (!sheet) return;
  // Tất cả chip có data-fs-key + data-fs-val
  sheet.querySelectorAll('[data-fs-key]').forEach(btn => {
    const k = btn.getAttribute('data-fs-key');
    const v = btn.getAttribute('data-fs-val');
    const realV = v === '__null__' ? null : v;
    btn.classList.toggle('active', (MUANON_ADMIN.filters[k] || null) === realV);
  });
}

function mnaSetTimeRange(mode) {
  if (MUANON_ADMIN.timeRange.mode === mode) mode = 'all';
  MUANON_ADMIN.timeRange.mode = mode;
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  // Update sheet UI in-place if open
  const dateRow = document.getElementById('mna-fs-date-row');
  if (dateRow) dateRow.style.display = (mode === 'custom') ? '' : 'none';
  _mnaDongBoChipTg();
  if (MUANON_ADMIN.currentTab === 'timeline') mnaLoadTimeline();
  else if (MUANON_ADMIN.currentTab === 'gallery') mnaLoadGallery();
}

// [v19] Chip khoảng thời gian (trong hộp lọc + dải trên Timeline) luôn khớp giá trị đang chọn
function _mnaDongBoChipTg() {
  document.querySelectorAll('[data-fs-tg]').forEach(b => b.classList.toggle('active', b.dataset.fsTg === MUANON_ADMIN.timeRange.mode));
}

function mnaClearAllFilters() {
  MUANON_ADMIN.filters = { kv: null, ch: null, nv: null, tag: null, trang_thai: null };
  MUANON_ADMIN.timeRange = { mode: 'all', from: null, to: null, from_date: null, to_date: null };
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  // Update sheet in-place
  _mnaUpdateFilterSheetActive();
  _mnaDongBoChipTg();
  const dateRow = document.getElementById('mna-fs-date-row');
  if (dateRow) dateRow.style.display = 'none';
  if (MUANON_ADMIN.currentTab === 'gallery') mnaLoadGallery();
  else if (MUANON_ADMIN.currentTab === 'chuagui') mnaLoadChuaGui();
  else if (MUANON_ADMIN.currentTab === 'timeline') mnaLoadTimeline();
  else if (MUANON_ADMIN.currentTab === 'tongquan') mnaLoadTongQuan();
}

function _mnaGetTimeRange() {
  const tr = MUANON_ADMIN.timeRange;
  const m = tr.mode;
  if (m === 'all') return { from: null, to: null };
  if (m === 'custom') {
    return {
      from: tr.from_date ? new Date(tr.from_date + 'T00:00:00+07:00').toISOString() : null,
      to:   tr.to_date   ? new Date(tr.to_date   + 'T23:59:59+07:00').toISOString() : null
    };
  }
  const now = new Date();
  let from;
  if (m === 'today') {
    from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (m === 'week') {
    const dow = (now.getDay() + 6) % 7; // T2=0...CN=6
    from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow);
  } else if (m === 'month') {
    from = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return { from: from ? from.toISOString() : null, to: null };
}

function mnaSetCustomDate(which, val) {
  if (which === 'from') MUANON_ADMIN.timeRange.from_date = val || null;
  else MUANON_ADMIN.timeRange.to_date = val || null;
  // Auto reload
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  if (MUANON_ADMIN.currentTab === 'timeline') mnaLoadTimeline();
  else if (MUANON_ADMIN.currentTab === 'gallery') mnaLoadGallery();
}

function _mnaRenderTimeRangeChips() {
  const m = MUANON_ADMIN.timeRange.mode;
  const opts = [
    { id: 'all', label: 'Tất cả' },
    { id: 'today', label: 'Hôm nay' },
    { id: 'week', label: 'Tuần này' },
    { id: 'month', label: 'Tháng này' }
  ];
  return '<div class="nsh-chips">' + opts.map(o =>
    `<button type="button" class="nsh-chip ${m === o.id ? 'active' : ''}" data-fs-tg="${o.id}" onclick="mnaSetTimeRange('${o.id}')">${o.label}</button>`
  ).join('') + '</div>';
}

function _mnaFilterBadge() {
  const f = MUANON_ADMIN.filters;
  let n = 0;
  if (f.kv) n++;
  if (f.tag) n++;
  if (f.trang_thai) n++;
  if (MUANON_ADMIN.timeRange.mode !== 'all') n++;
  return n > 0 ? '<em>' + n + '</em>' : '';
}

function _mnaRelativeTime(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'Vừa xong';
  if (diff < 3600) return Math.floor(diff / 60) + ' phút trước';
  if (diff < 86400) return Math.floor(diff / 3600) + ' giờ trước';
  if (diff < 604800) return Math.floor(diff / 86400) + ' ngày trước';
  // Trên 1 tuần: hiện date
  const pad = n => String(n).padStart(2, '0');
  return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
}

function _mnaFmtDateTime(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' +
         pad(d.getHours()) + ':' + pad(d.getMinutes());
}

// ════════════════════════════════════════════════════════════════════════════
// [v11.9] MULTI-SELECT + BỘ SƯU TẬP (ALBUM)
// ════════════════════════════════════════════════════════════════════════════

// [v11.10] Toggle select mode CHỈ TOGGLE CSS CLASS — không re-render → mượt 100%
function mnaToggleSelectMode() {
  MUANON_ADMIN.selectMode = !MUANON_ADMIN.selectMode;
  if (!MUANON_ADMIN.selectMode) MUANON_ADMIN.selectedAnh.clear();

  // Toggle class trên container Gallery
  const grid = document.querySelector('.mn-gallery');
  if (grid) grid.classList.toggle('sel-mode', MUANON_ADMIN.selectMode);

  // Toggle toolbar UI (in-place, không re-render)
  _mnaRenderToolbarOnly();
  // Toggle multi-bar
  _mnaSyncMultiBar();
}

// Re-render CHỈ toolbar (không động đến grid)
function _mnaRenderToolbarOnly() {
  const cu = document.querySelector('.mn-cong-cu .mn-thanh');
  if (!cu) return;
  cu.outerHTML = _mnaThanhCongCu();
  // [v16.96] Ẩn hàng chọn tuần + lọc khi đang chọn nhiều / xem yêu thích / xem album
  const hang = document.querySelector('.mn-cong-cu .mn-hang-loc');
  if (hang) hang.style.display = (MUANON_ADMIN.selectMode || MUANON_ADMIN.galleryOnlyFav || MUANON_ADMIN.currentAlbumId) ? 'none' : '';
}

// Hiện/ẩn multi-bar bottom + update count
function _mnaSyncMultiBar() {
  let bar = document.getElementById('mna-multi-bar');
  const selMode = MUANON_ADMIN.selectMode;
  const selCount = MUANON_ADMIN.selectedAnh.size;
  const inAlbum = !!MUANON_ADMIN.currentAlbumId;

  const dem = document.querySelector('.mn-da-chon b');
  if (dem) dem.textContent = selCount;
  if (!selMode || selCount === 0) {
    if (bar) bar.style.display = 'none';
    return;
  }
  if (!bar) {
    // Tạo mới (1 lần) — [v19] đặt TRONG trang để rời trang là ẩn theo, không đè lên trang khác
    bar = document.createElement('div');
    bar.id = 'mna-multi-bar';
    bar.className = 'mn-noi mn-nhieu';
    (document.getElementById('page-muanon-admin') || document.body).appendChild(bar);
  }
  bar.style.display = 'flex';
  const nut = (lenh, ic, ten, lop) => `<button type="button" class="nsh-icon ${lop || ''}" onclick="${lenh}" title="${ten}" aria-label="${ten}">${mnIc(ic)}</button>`;
  bar.innerHTML = '<div class="mn-nhieu-hop"><span>Đã chọn <b>' + selCount + '</b></span>' +
    nut('mnaBulkFav()', 'tim', 'Yêu thích') +
    nut('mnaOpenAlbumSheet()', 'thumuc', 'Thêm vào bộ sưu tập') +
    nut('mnaBulkDownload()', 'tai', 'Tải xuống') +
    nut('mnaBulkShare()', 'chia', 'Chia sẻ') +
    (inAlbum ? nut('mnaBulkRemoveFromAlbum()', 'x', 'Xóa khỏi bộ sưu tập', 'mn-do') : '') +
    nut('mnaBulkDelete()', 'xoa', 'Xóa vĩnh viễn', 'mn-do') + '</div>';
}

function mnaToggleAnhSelect(anhId, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  if (!MUANON_ADMIN.selectMode) return;
  const set = MUANON_ADMIN.selectedAnh;
  if (set.has(anhId)) set.delete(anhId); else set.add(anhId);
  // Update DOM của item này (NO re-render)
  const el = document.querySelector('.mn-gallery .mn-the[data-anh-id="' + anhId + '"]');
  if (el) el.classList.toggle('selected', set.has(anhId));
  _mnaSyncMultiBar();
}

function _mnaUpdateMultiBar() { _mnaSyncMultiBar(); }

function mnaSelectAllGallery() {
  MUANON_ADMIN.galleryData.forEach(a => MUANON_ADMIN.selectedAnh.add(a.anh_id));
  document.querySelectorAll('.mn-gallery .mn-the').forEach(el => el.classList.add('selected'));
  _mnaRenderToolbarOnly();
  _mnaSyncMultiBar();
}

function mnaClearSelectAnh() {
  MUANON_ADMIN.selectedAnh.clear();
  document.querySelectorAll('.mn-gallery .mn-the').forEach(el => el.classList.remove('selected'));
  _mnaSyncMultiBar();
  _mnaRenderToolbarOnly();
}

// ─── Bulk actions ───────────────────────────────────────────────────────────
async function mnaBulkFav() {
  const ids = [...MUANON_ADMIN.selectedAnh];
  if (ids.length === 0) return;
  if (!await appConfirm('Đánh dấu yêu thích ' + ids.length + ' ảnh đã chọn?', { title:'Yêu thích', okLabel:'Đánh dấu' })) return;
  let ok = 0;
  for (const id of ids) {
    try {
      const { data } = await supa.rpc('fn_muanon_admin_toggle_fav', {
        p_ma_admin: SESSION.ma, p_anh_id: id
      });
      if (data && data.ok && data.is_fav) ok++;
    } catch (e) {}
  }
  showToast('✓ Đã yêu thích ' + ok + ' ảnh', 'ok');
  MUANON_ADMIN.selectMode = false;
  MUANON_ADMIN.selectedAnh.clear();
  mnaLoadGallery();
}

// [v11.10] Force download file qua blob (KHÔNG mở link Supabase)
async function _mnaDownloadFile(url, filename) {
  try {
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const blob = await r.blob();
    const objUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
    return true;
  } catch (e) {
    // Fallback: mở link mới (CORS fail)
    window.open(url, '_blank');
    return false;
  }
}

async function mnaBulkDownload() {
  const ids = [...MUANON_ADMIN.selectedAnh];
  if (ids.length === 0) return;
  const items = MUANON_ADMIN.galleryData.filter(a => ids.includes(a.anh_id));
  if (items.length === 0) return;
  await _mnaDownloadZip(items, _mnaZipName('chon'));
}

// Tải 1 ảnh trong lightbox
async function mnaLightboxDownload() {
  const idx = MUANON_ADMIN.lightboxIdx;
  if (idx < 0) return;
  const a = MUANON_ADMIN.galleryData[idx];
  if (!a) return;
  const url = a.url_full || a.url;
  if (!url) return;
  const filename = 'NS_' + (a.ma_nv || '') + '_' + (a.anh_id || '') + '.jpg';
  const ok = await _mnaDownloadFile(url, filename);
  showToast(ok ? '✓ Đã tải về máy' : 'Mở link mới (CORS)', ok ? 'ok' : 'err');
}

// [v16.96] ════════ TẢI ẢNH HÀNG LOẠT (nén ZIP 1 file) ════════
function _mnaImgName(a) {
  const tag = a.tag ? '_' + a.tag : '';
  const raw = 'NS_' + (a.ma_ch || '') + '_' + (a.ma_nv || '') + '_' + (a.anh_id || '') + tag + '.jpg';
  return raw.replace(/[\\/:*?"<>|\s]+/g, '_');
}
function _mnaZipName(prefix) {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  const tag = prefix ? '_' + prefix : '';
  return 'NonSon_anh' + tag + '_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + '.zip';
}
function _mnaEnsureJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    s.onload = () => res(window.JSZip);
    s.onerror = () => rej(new Error('jszip load fail'));
    document.head.appendChild(s);
  });
}
// Overlay tiến độ tải (done<0 = ẩn)
function _mnaDlProgress(done, total, phase) {
  let box = document.getElementById('mna-dl-progress');
  if (done < 0) { if (box) box.remove(); return; }
  if (!box) {
    box = document.createElement('div');
    box.id = 'mna-dl-progress';
    box.className = 'mn-dl-progress';
    box.innerHTML = '<div class="mn-dl-title"></div><div class="mn-dl-track"><div class="mn-dl-fill"></div></div><div class="mn-dl-sub"></div>';
    document.body.appendChild(box);
  }
  const pct = total > 0 ? Math.round(done / total * 100) : 0;
  box.querySelector('.mn-dl-title').textContent = phase || 'Đang tải ảnh…';
  box.querySelector('.mn-dl-fill').style.width = pct + '%';
  box.querySelector('.mn-dl-sub').textContent = done + ' / ' + total + ' ảnh (' + pct + '%)';
}

async function _mnaDownloadZip(items, zipName) {
  items = (items || []).filter(a => (a.url_full || a.url));
  if (items.length === 0) { showToast('Không có ảnh để tải', 'err'); return; }

  // Ít ảnh (≤3): tải lẻ cho nhanh, khỏi nén
  if (items.length <= 3) {
    for (const a of items) {
      await _mnaDownloadFile(a.url_full || a.url, _mnaImgName(a));
      await new Promise(r => setTimeout(r, 200));
    }
    showToast('✓ Đã tải ' + items.length + ' ảnh', 'ok');
    return;
  }

  let JSZipLib;
  try { JSZipLib = await _mnaEnsureJSZip(); }
  catch (e) {
    showToast('Không tải được bộ nén, chuyển tải từng ảnh…', 'err');
    let ok2 = 0;
    for (const a of items) { if (await _mnaDownloadFile(a.url_full || a.url, _mnaImgName(a))) ok2++; await new Promise(r => setTimeout(r, 200)); }
    showToast('✓ Đã tải ' + ok2 + '/' + items.length + ' ảnh', 'ok');
    return;
  }

  const zip = new JSZipLib();
  const usedNames = {};
  let ok = 0, fail = 0;
  const total = items.length;
  _mnaDlProgress(0, total, 'Đang tải ảnh để nén…');
  for (let i = 0; i < total; i++) {
    const a = items[i];
    const url = a.url_full || a.url;
    try {
      const r = await fetch(url, { mode: 'cors' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const blob = await r.blob();
      let name = _mnaImgName(a);
      if (usedNames[name]) { name = name.replace(/\.jpg$/i, '') + '_' + (++usedNames[name]) + '.jpg'; }
      else usedNames[name] = 1;
      zip.file(name, blob);
      ok++;
    } catch (e) { fail++; }
    _mnaDlProgress(i + 1, total, 'Đang tải ảnh để nén…');
  }

  if (ok === 0) {
    // Toàn bộ bị CORS chặn (vd ảnh Google Drive) → fallback tải lẻ
    _mnaDlProgress(-1);
    showToast('Ảnh không cho tải gộp (CORS) — chuyển tải từng ảnh', 'err');
    let done = 0;
    for (const a of items) { if (await _mnaDownloadFile(a.url_full || a.url, _mnaImgName(a))) done++; await new Promise(r => setTimeout(r, 250)); }
    showToast('Đã xử lý ' + done + '/' + items.length + ' ảnh', done ? 'ok' : 'err');
    return;
  }

  _mnaDlProgress(ok, total, 'Đang nén file ZIP…');
  let content;
  try {
    content = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  } catch (e) {
    _mnaDlProgress(-1);
    showToast('Lỗi nén file: ' + (e.message || ''), 'err');
    return;
  }
  _mnaDlProgress(-1);

  const objUrl = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = objUrl;
  link.download = zipName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objUrl), 3000);
  showToast('✓ Đã tải ' + ok + ' ảnh' + (fail ? ' (' + fail + ' lỗi)' : '') + ' — ' + zipName, 'ok');
}

// Tải TẤT CẢ ảnh đang xem (gallery theo tuần/lọc, yêu thích, hoặc bộ sưu tập)
async function mnaDownloadAll() {
  if (MUANON_ADMIN.galleryData.length < MUANON_ADMIN.galleryTotal) {
    if (!await appConfirm('Sẽ tải toàn bộ ' + MUANON_ADMIN.galleryTotal + ' ảnh đang lọc.\nNạp hết ảnh rồi nén thành 1 file ZIP. Tiếp tục?', { title:'Tải tất cả ảnh', okLabel:'Tải về' })) return;
    showToast('Đang nạp toàn bộ ' + MUANON_ADMIN.galleryTotal + ' ảnh…', 'ok');
    MUANON_ADMIN.galleryLimit = 100000;
    await mnaLoadGallery();
  }
  const items = (MUANON_ADMIN.galleryData || []).slice();
  if (items.length === 0) { showToast('Không có ảnh để tải', 'err'); return; }
  const prefix = MUANON_ADMIN.currentAlbumId ? 'bosuutap' : (MUANON_ADMIN.galleryOnlyFav ? 'yeuthich' : 'tatca');
  await _mnaDownloadZip(items, _mnaZipName(prefix));
}

// [v11.10] Xóa nhiều ảnh
async function mnaBulkDelete() {
  const ids = [...MUANON_ADMIN.selectedAnh];
  if (ids.length === 0) return;
  if (!await appConfirm('Xóa ' + ids.length + ' ảnh đã chọn?\n\nẢnh sẽ bị xóa vĩnh viễn khỏi hệ thống (cả tài khoản NV gửi cũng không còn).\nKhông thể hoàn tác.', { title:'Xóa ảnh', okLabel:'Xóa', danger:true })) return;
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_xoa_anh', {
      p_ma_admin: SESSION.ma, p_anh_ids: ids
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    showToast('✓ Đã xóa ' + (data.so_xoa || 0) + ' ảnh', 'ok');
    MUANON_ADMIN.selectMode = false;
    MUANON_ADMIN.selectedAnh.clear();
    mnaLoadGallery();
  } catch (err) {
    showToast('Lỗi: ' + (err.message || 'network'), 'err');
  }
}

// [v11.10] Xóa 1 ảnh trong lightbox
async function mnaLightboxDelete() {
  const idx = MUANON_ADMIN.lightboxIdx;
  if (idx < 0) return;
  const a = MUANON_ADMIN.galleryData[idx];
  if (!a || !a.anh_id) return;
  if (!await appConfirm('Xóa ảnh này?\n\nẢnh sẽ bị xóa vĩnh viễn khỏi hệ thống.', { title:'Xóa ảnh', okLabel:'Xóa', danger:true })) return;
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_xoa_anh', {
      p_ma_admin: SESSION.ma, p_anh_ids: [a.anh_id]
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    showToast('✓ Đã xóa', 'ok');
    // Remove khỏi galleryData + đóng/chuyển ảnh
    MUANON_ADMIN.galleryData.splice(idx, 1);
    if (MUANON_ADMIN.galleryData.length === 0) {
      mnaCloseLightbox();
    } else {
      MUANON_ADMIN.lightboxIdx = Math.min(idx, MUANON_ADMIN.galleryData.length - 1);
      mnaRenderLightbox();
    }
  } catch (err) {
    showToast('Lỗi: ' + (err.message || 'network'), 'err');
  }
}

async function mnaBulkShare() {
  const ids = [...MUANON_ADMIN.selectedAnh];
  if (ids.length === 0) return;
  const items = MUANON_ADMIN.galleryData.filter(a => ids.includes(a.anh_id));
  const urls = items.map(a => a.url_full || a.url).filter(Boolean);
  if (urls.length === 0) return;

  // Web Share API nếu hỗ trợ (mobile)
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Ảnh mẫu nón Nón Sơn',
        text: 'Chia sẻ ' + items.length + ' ảnh mẫu nón',
        url: urls[0]
      });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }

  // Fallback: copy URLs vào clipboard
  try {
    await navigator.clipboard.writeText(urls.join('\n'));
    showToast('✓ Đã copy ' + urls.length + ' URL vào clipboard', 'ok');
  } catch (e) {
    showToast('Trình duyệt không hỗ trợ chia sẻ', 'err');
  }
}

// ─── Album sheet ────────────────────────────────────────────────────────────
async function mnaOpenAlbumSheet() {
  // Load albums
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_album_list', { p_ma_admin: SESSION.ma });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    MUANON_ADMIN.albums = data.data || [];
  } catch (err) {
    showToast('Lỗi tải bộ sưu tập: ' + err.message, 'err');
    return;
  }

  const old = document.getElementById('mna-album-sheet');
  if (old) old.remove();

  const overlay = document.createElement('div');
  overlay.id = 'mna-album-sheet';
  overlay.className = 'nsh-nen mn-nen';
  overlay.onclick = e => { if (e.target === overlay) mnaCloseAlbumSheet(); };

  const isMulti = MUANON_ADMIN.selectMode && MUANON_ADMIN.selectedAnh.size > 0;
  const albumsHtml = MUANON_ADMIN.albums.length > 0
    ? '<div class="mn-luoi mn-album">' + MUANON_ADMIN.albums.map(al => `
        <div class="mn-the bam" onclick="${isMulti ? 'mnaAddSelToAlbum(' + al.id + ')' : 'mnaOpenAlbum(' + al.id + ', ' + escHtml(JSON.stringify(al.ten)) + ')'}">
          <div class="mn-khung">${al.cover_url ? '<img src="' + _mnaEscAttr(al.cover_url) + '" alt="" loading="lazy"/>' : mnIc('thumuc')}</div>
          <div class="mn-chu"><b>${escHtml(al.ten)}</b><span>${al.so_anh} ảnh</span></div>
        </div>
      `).join('') + '</div>'
    : '<div class="nsh-trong">' + mnIc('thumuc') + 'Chưa có bộ sưu tập nào</div>';

  overlay.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-modal="true">
      <div class="nsh-hop-dau"><h3>${isMulti ? 'Thêm ' + MUANON_ADMIN.selectedAnh.size + ' ảnh vào...' : 'Bộ sưu tập'}</h3><button type="button" class="nsh-icon" onclick="mnaCloseAlbumSheet()" aria-label="Đóng">${mnIc('x')}</button></div>
      <div class="nsh-hop-than">${albumsHtml}</div>
      <div class="nsh-hop-chan"><button type="button" class="nsh-nut" onclick="mnaPromptCreateAlbum(${isMulti ? 'true' : 'false'})">${mnIc('cong')}Tạo bộ sưu tập mới</button></div>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function mnaCloseAlbumSheet() {
  const ov = document.getElementById('mna-album-sheet');
  if (ov) { ov.classList.remove('open'); setTimeout(() => ov.remove(), 220); }
}

async function mnaPromptCreateAlbum(addAfter) {
  const ten = await nsHoiChu({ tieuDe:'Tên bộ sưu tập', nut:'Tạo', batBuoc:true });
  if (!ten || !ten.trim()) return;
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_album_create', {
      p_ma_admin: SESSION.ma, p_ten: ten.trim()
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    showToast('✓ Đã tạo "' + ten + '"', 'ok');
    if (addAfter && MUANON_ADMIN.selectedAnh.size > 0) {
      await mnaAddSelToAlbum(data.album_id);
    } else {
      mnaOpenAlbumSheet();
    }
  } catch (err) {
    showToast('Lỗi: ' + err.message, 'err');
  }
}

async function mnaAddSelToAlbum(albumId) {
  const ids = [...MUANON_ADMIN.selectedAnh];
  if (ids.length === 0) return;
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_album_add', {
      p_ma_admin: SESSION.ma, p_album_id: albumId, p_anh_ids: ids
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    showToast('✓ Đã thêm ' + (data.so_anh_them || ids.length) + ' ảnh', 'ok');
    mnaCloseAlbumSheet();
    MUANON_ADMIN.selectMode = false;
    MUANON_ADMIN.selectedAnh.clear();
    mnaRenderGallery();
  } catch (err) {
    showToast('Lỗi: ' + err.message, 'err');
  }
}

async function mnaOpenAlbum(albumId, albumName) {
  MUANON_ADMIN.currentAlbumId = albumId;
  MUANON_ADMIN.currentAlbumName = albumName;
  MUANON_ADMIN.galleryOnlyFav = false;
  MUANON_ADMIN.galleryOffset = 0;
  mnaCloseAlbumSheet();
  if (MUANON_ADMIN.currentTab !== 'gallery') {
    mnaSwitchTab('gallery');
  } else {
    mnaLoadGallery();
  }
}

function mnaExitAlbum() {
  MUANON_ADMIN.currentAlbumId = null;
  MUANON_ADMIN.currentAlbumName = null;
  MUANON_ADMIN.galleryOffset = 0;
  mnaLoadGallery();
}

async function mnaRenameCurrentAlbum() {
  const id = MUANON_ADMIN.currentAlbumId;
  if (!id) return;
  const ten = await nsHoiChu({ tieuDe:'Đổi tên bộ sưu tập', macDinh: MUANON_ADMIN.currentAlbumName || '', nut:'Lưu', batBuoc:true });
  if (!ten || !ten.trim()) return;
  try {
    const { data } = await supa.rpc('fn_muanon_admin_album_rename', {
      p_ma_admin: SESSION.ma, p_album_id: id, p_ten_moi: ten.trim()
    });
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    MUANON_ADMIN.currentAlbumName = ten.trim();
    showToast('✓ Đã đổi tên', 'ok');
    mnaRenderGallery();
  } catch (err) { showToast('Lỗi: ' + err.message, 'err'); }
}

async function mnaDeleteCurrentAlbum() {
  const id = MUANON_ADMIN.currentAlbumId;
  if (!id) return;
  if (!await appConfirm('Xóa bộ sưu tập "' + MUANON_ADMIN.currentAlbumName + '"?\n\nẢnh gốc vẫn còn, chỉ xóa liên kết album.', { title:'Xóa bộ sưu tập', okLabel:'Xóa', danger:true })) return;
  try {
    const { data } = await supa.rpc('fn_muanon_admin_album_delete', {
      p_ma_admin: SESSION.ma, p_album_id: id
    });
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    showToast('✓ Đã xóa', 'ok');
    mnaExitAlbum();
  } catch (err) { showToast('Lỗi: ' + err.message, 'err'); }
}

// Bulk remove khỏi album (khi đang xem trong album + selectMode)
async function mnaBulkRemoveFromAlbum() {
  const id = MUANON_ADMIN.currentAlbumId;
  if (!id) return;
  const ids = [...MUANON_ADMIN.selectedAnh];
  if (ids.length === 0) return;
  if (!await appConfirm('Xóa ' + ids.length + ' ảnh khỏi bộ sưu tập?\n(Ảnh gốc vẫn còn)', { title:'Bỏ khỏi bộ sưu tập', okLabel:'Xóa', danger:true })) return;
  try {
    const { data } = await supa.rpc('fn_muanon_admin_album_remove', {
      p_ma_admin: SESSION.ma, p_album_id: id, p_anh_ids: ids
    });
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    showToast('✓ Đã xóa ' + (data.so_anh_xoa || 0), 'ok');
    MUANON_ADMIN.selectMode = false;
    MUANON_ADMIN.selectedAnh.clear();
    mnaLoadGallery();
  } catch (err) { showToast('Lỗi: ' + err.message, 'err'); }
}

// ════════════════════════════════════════════════════════════════════════════
// [v17.0] NHÓM AI THEO TAG — lưới ảnh như Gallery + thanh zoom
//   Mỗi tag (ngành hàng nhân viên gắn khi đăng) là 1 section. Trong section:
//   lưới ảnh thật, AI sắp mẫu giống nhau (cùng màu+kiểu) liền nhau,
//   cụm nhiều ảnh nhất (nhiều CH gửi cùng mẫu) đứng trước. Khỏi chạy lại AI.
// ════════════════════════════════════════════════════════════════════════════

// Nhãn/màu cho tag (tag rỗng = chưa gắn thẻ)
function _mnaTagLabelSafe(tag) { return tag ? mnaTagLabel(tag) : 'Chưa gắn thẻ'; }
function _mnaTagColorSafe(tag) { return tag ? (mnaTagColor(tag) || '#62748F') : '#8397B2'; }

// ─── Tải tab Nhóm AI (stats + ảnh đã sắp xếp theo cụm) ───────────────────────
async function mnaLoadCluster() {
  const el = document.getElementById('muanon-admin-content');
  if (el && !MUANON_ADMIN.aiAnalyzing && _mnaTabDaVe !== 'nhom') el.innerHTML = '<div class="nsh-trong">Đang tải nhóm AI...</div>';

  _mnaLoadFacets();   // nạp gợi ý CH/NV/KV cho ô lọc
  const f = MUANON_ADMIN.filters || {};
  const sel = MUANON_ADMIN.selectedTuanIds || [];
  const tuanIds = sel.length ? sel : null;

  try {
    const [stRes, imRes] = await Promise.all([
      supa.rpc('fn_muanon_ai_stats',  { p_ma_admin: SESSION.ma, p_tuan_id: null }),
      supa.rpc('fn_muanon_ai_sorted', { p_ma_admin: SESSION.ma, p_tuan_ids: tuanIds,
        p_kv: f.kv || null, p_ch: f.ch || null, p_nv: f.nv || null, p_tag: f.tag || null })
    ]);
    if (stRes.error) throw stRes.error;
    if (imRes.error) throw imRes.error;
    MUANON_ADMIN.aiStats = (stRes.data && stRes.data.ok) ? stRes.data : { tong: 0, da_phan_tich: 0, con_lai: 0 };
    const imgs = (imRes.data && imRes.data.ok) ? (imRes.data.data || []) : [];
    const favSet = await _mnaEnsureFavSet();
    imgs.forEach(a => { a.is_fav = favSet.has(a.anh_id); });
    MUANON_ADMIN.aiImages = imgs;
    if (MUANON_ADMIN.currentTab !== 'nhom') return;   // [v19] đã sang tab khác → không đè dữ liệu ảnh của tab đó
    MUANON_ADMIN.galleryData = imgs;   // tái dùng lightbox + điều hướng
    mnaRenderCluster();
  } catch (err) {
    _mnaBaoLoi(err, 'nhom', 'mnaLoadCluster()');
  }
}

function mnaSetClusterScope(scope) {
  // [v17.1] giữ lại để tương thích — scope thay bằng bộ lọc tuần (selectedTuanIds)
  mnaLoadCluster();
}

// Đổi cỡ ảnh (số cột) cho mọi nhóm — không render lại
function mnaSetZoomAI(val) {
  MUANON_ADMIN.gridCols = parseInt(val, 10);
  localStorage.setItem('muanon_grid_cols', val);
  document.querySelectorAll('.mn-ai').forEach(g => { g.style.setProperty('--mn-cot', val); g.dataset.cot = val; });
  const lbl = document.querySelector('.mn-cot-so');
  if (lbl) lbl.textContent = val + ' cột';
}

// ─── Render tab: thẻ tiến độ + thanh zoom + các section theo tag ──────────────
function mnaRenderCluster() {
  const stats = MUANON_ADMIN.aiStats || { tong: 0, da_phan_tich: 0, con_lai: 0 };
  const imgs = MUANON_ADMIN.aiImages || [];
  const f = MUANON_ADMIN.filters || {};
  const analyzing = !!MUANON_ADMIN.aiAnalyzing;
  const pct = stats.tong > 0 ? Math.round(stats.da_phan_tich * 100 / stats.tong) : 0;
  const cols = MUANON_ADMIN.gridCols || 3;

  const chip = (ma, ten) => `<button type="button" class="nsh-chip ${(f.tag || '') === ma ? 'active' : ''}" onclick="mnaSetFilter('tag', ${ma ? "'" + ma + "'" : 'null'})">${escHtml(ten)}</button>`;

  let html = `
    <div class="mn-hang-loc">${_mnaWeekSelectHtml()}${_mnaFacetFilterInputHtml()}</div>
    <div class="nsh-chips">${chip('', 'Tất cả')}${MUANON_TAGS_ADMIN.map(t => chip(t.code, t.label)).join('')}</div>

    <div class="nsh-the mn-ai-the" id="mna-ai-stat">
      <div class="mn-ai-chu"><span>Đã phân tích AI</span><span><b id="mna-ai-done">${stats.da_phan_tich}</b> / ${stats.tong} ảnh</span></div>
      <div class="mn-thanh-so"><i id="mna-ai-fill" style="width:${pct}%"></i></div>
      <div class="mn-ai-nut" id="mna-ai-foot">${_mnaAnalyzeBtnHtml(stats, analyzing)}</div>
    </div>
  `;

  if (imgs.length === 0) {
    html += stats.da_phan_tich === 0
      ? (stats.tong === 0 ? mnTrong('anh', 'Chưa có ảnh nào được gửi.') : mnTrong('anh', 'Chưa phân tích ảnh nào.', 'Bấm "Phân tích AI" để bắt đầu.'))
      : mnTrong('anh', 'Không có ảnh.');
    _mnaDatNoiDung(html, 'nhom');
    return;
  }

  // Thanh số cột (như Gallery) — chỉnh cỡ ảnh tất cả nhóm
  html += '<div class="mn-thong-tin"><span><b>' + imgs.length + '</b> ảnh</span>' + _mnaHangCot('mnaSetZoomAI') + '</div>';

  let curTag = '\u0000';
  let open = false;
  imgs.forEach((a, idx) => {
    const tagKey = (a.tag == null) ? '' : a.tag;
    if (tagKey !== curTag) {
      if (open) html += '</div>';
      curTag = tagKey;
      html += `
        <div class="nsh-muc"><span class="nsh-muc-ten">${escHtml(_mnaTagLabelSafe(a.tag))}</span><span class="nsh-nhan-tt">${a.tag_total} ảnh</span></div>
        <div class="mn-luoi mn-ai" style="--mn-cot:${cols}" data-cot="${cols}">`;
      open = true;
    }
    html += _mnaOAnh(a, idx, `mnaOpenLightbox(${idx})`, false);
  });
  if (open) html += '</div>';

  _mnaDatNoiDung(html, 'nhom');
}

// Nút phân tích / dừng (trong thẻ stat)
function _mnaAnalyzeBtnHtml(stats, analyzing) {
  if (analyzing) {
    return '<span class="mn-ai-chay" id="mna-ai-running">Đang phân tích…</span>'
         + '<button type="button" class="nsh-nut nguy-phu nho" onclick="mnaStopAnalyze()">Dừng</button>';
  }
  if (stats.con_lai > 0) {
    return '<button type="button" class="nsh-nut" onclick="mnaAIAnalyze()">Phân tích AI · còn ' + stats.con_lai + ' ảnh</button>';
  }
  return '<span class="nsh-nhan-tt dat">' + mnIc('tich') + 'Đã phân tích xong toàn bộ</span>';
}

// ─── Vòng phân tích AI theo lô ───────────────────────────────────────────────
async function mnaAIAnalyze() {
  if (MUANON_ADMIN.aiAnalyzing) return;
  MUANON_ADMIN.aiAnalyzing = true;
  MUANON_ADMIN._aiStop = false;
  const tuanId = null;   // phân tích TẤT CẢ ảnh chưa phân tích (mọi tuần), không theo bộ lọc xem
  let saved = 0, errs = 0;
  mnaRenderCluster();

  try {
    while (!MUANON_ADMIN._aiStop) {
      const pend = await supa.rpc('fn_muanon_ai_pending', { p_ma_admin: SESSION.ma, p_tuan_id: tuanId, p_limit: 12 });
      if (pend.error) throw pend.error;
      const items = (pend.data && pend.data.data) || [];
      if (items.length === 0) break;

      const { data: fnData, error: fnErr } = await supa.functions.invoke('muanon-ai-tag', { body: { items } });
      if (fnErr) throw new Error(await _mnaFnErr(fnErr));
      if (!fnData || !fnData.ok) throw new Error((fnData && fnData.message) || 'Edge Function trả lỗi');

      const results = fnData.results || [];
      errs += (fnData.errors ? fnData.errors.length : 0);
      if (results.length) {
        const sv = await supa.rpc('fn_muanon_ai_save', { p_ma_admin: SESSION.ma, p_items: results });
        if (sv.error) throw sv.error;
        saved += (sv.data && sv.data.saved) || 0;
      }

      const st = await supa.rpc('fn_muanon_ai_stats', { p_ma_admin: SESSION.ma, p_tuan_id: tuanId });
      if (st.data && st.data.ok) MUANON_ADMIN.aiStats = st.data;
      _mnaUpdateAnalyzeUI(saved, errs);

      if (MUANON_ADMIN.aiStats && MUANON_ADMIN.aiStats.con_lai === 0) break;
    }
    showToast('Đã phân tích ' + saved + ' ảnh' + (errs ? ' · ' + errs + ' lỗi' : ''), errs ? 'err' : 'ok');
  } catch (err) {
    showToast('Lỗi AI: ' + (err.message || 'network'), 'err');
  } finally {
    MUANON_ADMIN.aiAnalyzing = false;
    MUANON_ADMIN._aiStop = false;
    mnaLoadCluster();
  }
}

function mnaStopAnalyze() {
  MUANON_ADMIN._aiStop = true;
  showToast('Sẽ dừng sau lô hiện tại…', 'ok');
}

// Cập nhật thanh tiến độ khi đang chạy (không render lại cả tab)
function _mnaUpdateAnalyzeUI(saved, errs) {
  const stats = MUANON_ADMIN.aiStats || {};
  const pct = stats.tong > 0 ? Math.round(stats.da_phan_tich * 100 / stats.tong) : 0;
  const doneEl = document.getElementById('mna-ai-done');
  const fillEl = document.getElementById('mna-ai-fill');
  const runEl  = document.getElementById('mna-ai-running');
  if (doneEl) doneEl.textContent = stats.da_phan_tich != null ? stats.da_phan_tich : '';
  if (fillEl) fillEl.style.width = pct + '%';
  if (runEl)  runEl.textContent = 'Đang phân tích… đã xử lý ' + saved + (errs ? ' (' + errs + ' lỗi)' : '');
}

// Trích thông điệp lỗi từ Edge Function (FunctionsHttpError)
async function _mnaFnErr(fnErr) {
  try {
    if (fnErr && fnErr.context && typeof fnErr.context.json === 'function') {
      const j = await fnErr.context.json();
      if (j && j.message) return j.message;
    }
  } catch (e) {}
  const m = (fnErr && fnErr.message) || 'Edge Function lỗi';
  if (/secret|api[_ ]?key|anthropic/i.test(m)) return 'Thiếu hoặc sai secret API key — kiểm tra tên Secret trong Edge Functions';
  return m;
}

// Tập anh_id đã yêu thích (cache) — hiện đúng trạng thái tim trong nhóm
async function _mnaEnsureFavSet() {
  if (MUANON_ADMIN._favIdSet) return MUANON_ADMIN._favIdSet;
  const set = new Set();
  try {
    const { data } = await supa.rpc('fn_muanon_admin_list_fav', {
      p_ma_admin: SESSION.ma, p_limit: 100000, p_offset: 0
    });
    if (data && data.data) data.data.forEach(x => set.add(x.anh_id));
  } catch (e) {}
  MUANON_ADMIN._favIdSet = set;
  return set;
}

// ─── Globals ────────────────────────────────────────────────────────────
window.mnaLoadCluster = mnaLoadCluster;
window.mnaSetClusterScope = mnaSetClusterScope;
window.mnaSetZoomAI = mnaSetZoomAI;
window.mnaAIAnalyze = mnaAIAnalyze;
window.mnaStopAnalyze = mnaStopAnalyze;

// ════════════════════════════════════════════════════════════════════════════
// [v12.0] GLOBALS
// ════════════════════════════════════════════════════════════════════════════
window.moPageMuanonAdmin = moPageMuanonAdmin;
window.mnaChangeTuan = mnaChangeTuan;
window.mnaToggleTuanPanel = mnaToggleTuanPanel;
window.mnaToggleTuan = mnaToggleTuan;
window.mnaToggleAllTuan = mnaToggleAllTuan;
window.mnaApplyTuan = mnaApplyTuan;
window.mnaReload = mnaReload;
window.mnaSwitchTab = mnaSwitchTab;
window.mnaSetFilter = mnaSetFilter;
window.mnaSetZoom = mnaSetZoom;
window.mnaOpenLightbox = mnaOpenLightbox;
window.mnaCloseLightbox = mnaCloseLightbox;
window.mnaLightboxNav = mnaLightboxNav;
window.mnaToggleSelect = mnaToggleSelect;
window.mnaSelectAll = mnaSelectAll;
window.mnaClearSelect = mnaClearSelect;
window.mnaNhacBulk = mnaNhacBulk;
window.mnaFilterCompliance = mnaFilterCompliance;
window.mnaDebounceSearch = mnaDebounceSearch;
window.mnaFacetInput = mnaFacetInput;
window.mnaFacetEnter = mnaFacetEnter;
window.mnaFacetPickEl = mnaFacetPickEl;
window.mnaClearAllFilters = mnaClearAllFilters;
// [v11.3] Timeline + Filter sheet
window.mnaTimelinePage = mnaTimelinePage;
window.mnaOpenTimelineLightbox = mnaOpenTimelineLightbox;
window.mnaOpenFilterSheet = mnaOpenFilterSheet;
window.mnaCloseFilterSheet = mnaCloseFilterSheet;
window.mnaFilterSheetSet = mnaFilterSheetSet;
window.mnaSetTimeRange = mnaSetTimeRange;
// [v11.5] Tổng quan drill-down + sort 2-cấp + Tuân thủ filter
window.mnaSetGroup = mnaSetGroup;
window.mnaTqExpand = mnaTqExpand;
window.mnaTqSortPromote = mnaTqSortPromote;
window.mnaTqSortToggleField = mnaTqSortToggleField;
window.mnaTqSortToggleDir = mnaTqSortToggleDir;
window.mnaTqDrillDown = mnaTqDrillDown;
window.mnaSetCustomDate = mnaSetCustomDate;
window.mnaSetCplFilter = mnaSetCplFilter;
// [v11.8] Yêu thích + swipe lightbox
window.mnaToggleFav = mnaToggleFav;
window.mnaLightboxToggleFav = mnaLightboxToggleFav;
window.mnaToggleOnlyFav = mnaToggleOnlyFav;
// [v11.9] Album + multi-select
window.mnaToggleSelectMode = mnaToggleSelectMode;
window.mnaToggleAnhSelect = mnaToggleAnhSelect;
window.mnaSelectAllGallery = mnaSelectAllGallery;
window.mnaClearSelectAnh = mnaClearSelectAnh;
window.mnaBulkFav = mnaBulkFav;
window.mnaBulkDownload = mnaBulkDownload;
window.mnaBulkShare = mnaBulkShare;
window.mnaBulkRemoveFromAlbum = mnaBulkRemoveFromAlbum;
window.mnaOpenAlbumSheet = mnaOpenAlbumSheet;
window.mnaCloseAlbumSheet = mnaCloseAlbumSheet;
window.mnaPromptCreateAlbum = mnaPromptCreateAlbum;
window.mnaAddSelToAlbum = mnaAddSelToAlbum;
window.mnaOpenAlbum = mnaOpenAlbum;
window.mnaExitAlbum = mnaExitAlbum;
window.mnaRenameCurrentAlbum = mnaRenameCurrentAlbum;
window.mnaDeleteCurrentAlbum = mnaDeleteCurrentAlbum;
// [v11.10] Xóa ảnh + download + click handler
window.mnaItemClick = mnaItemClick;
window.mnaBulkDelete = mnaBulkDelete;
window.mnaLightboxDelete = mnaLightboxDelete;
window.mnaLightboxDownload = mnaLightboxDownload;
window.mnaDownloadAll = mnaDownloadAll;
