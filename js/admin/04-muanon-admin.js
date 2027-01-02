// ════════════════════════════════════════════════════════════════════════════
//  MODULE: MẪU NÓN HÀNG TUẦN — QUẢN LÝ (page-muanon-admin)
//  Path: js/admin/04-muanon-admin.js
//  6 tab: Tổng quan · Timeline · Gallery · Nhóm AI · Chưa gửi · Tuân thủ
//  [v19.5] Máy tính = khung quản trị (.nsq-*): dải số, một hàng công cụ, danh sách = bảng, chọn nhiều + thanh .nsq-loat.
//          Cùng một HTML: điện thoại xếp lại thành thẻ/dòng bằng css/ns/mau-non.css (.mn-mt chỉ máy tính · .mn-dt chỉ điện thoại).
// ════════════════════════════════════════════════════════════════════════════

function _mnaNho(khoa, macDinh) { try { const v = JSON.parse(localStorage.getItem(khoa)); return v == null ? macDinh : v; } catch (e) { return macDinh; } }
function _mnaPc() { return window.matchMedia('(min-width:900px)').matches; }

const MUANON_ADMIN = {
  tuanId: null,
  tuanList: [],
  currentTab: 'tongquan',
  filters: { kv: null, ch: null, nv: null, tag: null, trang_thai: null },
  timeRange: { mode: 'all', from: null, to: null, from_date: null, to_date: null },
  tqGroup: localStorage.getItem('muanon_tq_group') || 'kv',
  tqTim: '', tqM: {}, tqDs: [],
  sap: Object.assign({ tq: { k: 'so_anh', giam: true }, cpl: { k: 'pct', giam: false } }, _mnaNho('muanon_sap', {})),   // [v19.5] sắp xếp bằng cách bấm đầu cột
  cplFilter: 'all',  // 'all' | 'good' | 'mid' | 'low' | 'never'
  cplData: [], cplTim: '', cplKv: '',
  cgData: [], cgTong: 0, cgLoc: 'all',   // [v19.5] all | chua | it | nhieu (số lần BQL đã nhắc)
  gridCols: Math.min(5, Math.max(2, _mnaNho('muanon_grid_cols', 3))),
  gridColsPc: _mnaNho('muanon_grid_cols_pc', 0) || (window.innerWidth >= 1700 ? 8 : window.innerWidth >= 1340 ? 7 : 6),
  selectedNV: new Set(),
  galleryData: [],
  galleryTotal: 0,
  galleryOffset: 0,
  galleryLimit: 100,
  selectedTuanIds: [],   // [v16.93] chọn nhiều tuần cho gallery
  facets: { stores: [], employees: [], regions: [] },   // [v16.96] nguồn gợi ý lọc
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
  xemDs: [],            // [v19.5] danh sách ảnh đang xem trong khung ảnh lớn (không đè dữ liệu Gallery)
  lightboxIdx: -1,
  _loaded: false
};

const MUANON_TAGS_ADMIN = [
  { code: 'MUBAOHIEM',    label: 'Mũ bảo hiểm' },
  { code: 'NONKETTHUONG', label: 'Nón kết' },
  { code: 'NONSNAPBACK',  label: 'Snapback' },
  { code: 'NONVANH',      label: 'Nón vành' },
  { code: 'NONDACBIET',   label: 'Đặc biệt' },
  { code: 'NONTREEM',     label: 'Trẻ em' },
  { code: 'KHAC',         label: 'Khác' }
];

function mnaTagLabel(code) {
  const t = MUANON_TAGS_ADMIN.find(x => x.code === code);
  return t ? t.label : code;
}

function _mnaEscAttr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;'); }
function _mnaSo(n) { return Number(n || 0).toLocaleString('vi-VN'); }
function _mnaLe(n) { return Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 }); }
function _mnaKvNgan(kv) { return String(kv || '').replace(/^Khu vực\s+/i, ''); }

// ─── [v19] Vẽ nội dung: giữ nội dung cũ tới khi có mới, giữ con trỏ trong ô tìm, bỏ kết quả về muộn ───
let _mnaTabDaVe = null, _mnaLan = 0;
function _mnaBatDau(tab) {          // mỗi lần tải một số thứ tự: kết quả của lần trước về muộn thì bỏ
  const el = document.getElementById('muanon-admin-content');
  if (el && _mnaTabDaVe === tab) el.classList.add('mn-mo');
  return ++_mnaLan;
}
function _mnaDatNoiDung(html, tab) {
  const el = document.getElementById('muanon-admin-content');
  if (!el || (tab && MUANON_ADMIN.currentTab !== tab)) return false;
  const o = document.activeElement;
  const giu = o && o.dataset && o.dataset.giu && el.contains(o) ? { k: o.dataset.giu, v: o.value, i: o.selectionStart } : null;
  el.innerHTML = html;
  el.classList.remove('mn-mo');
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
function _mnaNguoi(ten, phu) {
  return `<div class="nsq-nguoi"><span class="nsq-chu">${_mnaChuDau(ten)}</span><div class="nsq-ten"><b>${escHtml(ten || '')}</b><span>${phu || ''}</span></div></div>`;
}
function _mnaChiTen(ten, phu) { return `<div class="nsq-ten"><b>${escHtml(ten || '')}</b>${phu ? '<span>' + phu + '</span>' : ''}</div>`; }
function _mnaThanhTyLe(pct, mau) { return `<span class="mn-ty"><i class="mn-thanh-so ${mau || ''}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></i><b>${_mnaLe(pct)}%</b></span>`; }

// ─── [v19.5] Sắp xếp: máy tính bấm đầu cột, điện thoại chọn trong ô "Sắp xếp" ───
function _mnaCot(bang, k, ten, lop) {
  const s = MUANON_ADMIN.sap[bang], on = s.k === k;
  return `<button type="button" class="mn-cot-sap ${lop || ''}${on ? ' on' + (s.giam ? '' : ' tang') : ''}" onclick="mnaSap('${bang}','${k}')" title="Bấm để sắp xếp">${ten}${mnIc('xuong')}</button>`;
}
function _mnaOSap(bang, ds) {
  const s = MUANON_ADMIN.sap[bang];
  return `<select class="nsh-o mn-dt" aria-label="Sắp xếp" onchange="mnaSapChon('${bang}', this.value)">${ds.map(([k, giam, ten]) =>
    `<option value="${k}|${giam ? 1 : 0}"${s.k === k && !!s.giam === !!giam ? ' selected' : ''}>${ten}</option>`).join('')}</select>`;
}
function _mnaVeLai(bang) { if (bang === 'tq') _mnaVeTongQuan(); else mnaRenderCompliance(); }
function mnaSap(bang, k) {
  const s = MUANON_ADMIN.sap[bang], chu = k === 'ten' || k === 'kv' || k === 'ch';
  MUANON_ADMIN.sap[bang] = s.k === k ? { k, giam: !s.giam } : { k, giam: !chu };
  localStorage.setItem('muanon_sap', JSON.stringify(MUANON_ADMIN.sap));
  _mnaVeLai(bang);
}
function mnaSapChon(bang, v) {
  const [k, g] = String(v).split('|');
  MUANON_ADMIN.sap[bang] = { k, giam: g === '1' };
  localStorage.setItem('muanon_sap', JSON.stringify(MUANON_ADMIN.sap));
  _mnaVeLai(bang);
}
function _mnaXep(ds, lay, giam, ten) {
  return [...ds].sort((a, b) => {
    const x = lay(a), y = lay(b);
    const c = typeof x === 'string' || typeof y === 'string' ? String(x || '').localeCompare(String(y || ''), 'vi') : (x || 0) - (y || 0);
    return (giam ? -c : c) || String(ten(a)).localeCompare(String(ten(b)), 'vi');
  });
}

// ─── [v19.5] MỘT HÀNG CÔNG CỤ: ô tìm + lọc (máy tính bày sẵn, điện thoại gom vào nút Bộ lọc) + số kết quả ───
//   Mỗi tab chỉ hiện đúng bộ lọc mà dữ liệu của tab đó nhận được.
const MNA_LOC = { timeline: ['tt', 'tg', 'kv', 'tag'], gallery: ['kv', 'tag'], nhom: ['kv', 'tag'], chuagui: ['kv'] };
function _mnaOKv() {
  const cur = MUANON_ADMIN.filters.kv || '';
  const ds = [...new Set((MUANON_ADMIN.facets.regions || []).concat(cur || []))].sort((a, b) => a.localeCompare(b, 'vi'));
  return '<option value="">Mọi khu vực</option>' + ds.map(k => `<option value="${_mnaEscAttr(k)}"${k === cur ? ' selected' : ''}>${escHtml(_mnaKvNgan(k))}</option>`).join('');
}
function _mnaChonLoc(tab) {
  const f = MUANON_ADMIN.filters, tr = MUANON_ADMIN.timeRange, co = MNA_LOC[tab] || [];
  const o = (v, ten, cur) => `<option value="${v}"${(cur || '') === v ? ' selected' : ''}>${ten}</option>`;
  let h = '';
  if (co.includes('kv')) h += `<select class="nsh-o mn-mt${f.kv ? ' on' : ''}" data-mna-kv aria-label="Khu vực" onchange="mnaLocKv(this.value)">${_mnaOKv()}</select>`;
  if (co.includes('tag')) h += `<select class="nsh-o mn-mt${f.tag ? ' on' : ''}" aria-label="Loại nón" onchange="mnaSetFilter('tag', this.value)">${o('', 'Mọi loại nón', f.tag)}${MUANON_TAGS_ADMIN.map(t => o(t.code, t.label, f.tag)).join('')}</select>`;
  if (co.includes('tt')) h += `<select class="nsh-o mn-mt${f.trang_thai ? ' on' : ''}" aria-label="Trạng thái gửi" onchange="mnaSetFilter('trang_thai', this.value)">${o('', 'Mọi tình trạng', f.trang_thai)}${o('DUNG_HAN', 'Đúng hạn', f.trang_thai)}${o('TRE', 'Trễ', f.trang_thai)}</select>`;
  if (co.includes('tg')) {
    h += `<select class="nsh-o mn-mt${tr.mode !== 'all' ? ' on' : ''}" aria-label="Thời gian gửi" onchange="mnaSetTimeRange(this.value, true)">${o('all', 'Mọi ngày gửi', tr.mode)}${o('today', 'Hôm nay', tr.mode)}${o('week', 'Tuần này', tr.mode)}${o('month', 'Tháng này', tr.mode)}${o('custom', 'Chọn ngày…', tr.mode)}</select>`;
    if (tr.mode === 'custom') h += `<span class="mn-mt mn-ngay"><input type="date" class="nsh-o" aria-label="Từ ngày" value="${tr.from_date || ''}" onchange="mnaSetCustomDate('from', this.value)"/><span>–</span><input type="date" class="nsh-o" aria-label="Đến ngày" value="${tr.to_date || ''}" onchange="mnaSetCustomDate('to', this.value)"/></span>`;
  }
  const n = _mnaDemLoc(tab);
  if (n) h += `<button type="button" class="nsq-nut mn-mt" onclick="mnaClearAllFilters()">${mnIc('x')}Xóa lọc</button>`;
  return h + `<button type="button" class="nsh-nut phu mn-dt mn-cong" onclick="mnaOpenFilterSheet()" aria-label="Bộ lọc">${mnIc('loc')}${_mnaDemLoc(tab, true) ? '<em>' + _mnaDemLoc(tab, true) + '</em>' : ''}</button>`;
}
function _mnaDemLoc(tab, boTim) {
  const f = MUANON_ADMIN.filters, co = MNA_LOC[tab] || [];
  return (co.includes('kv') && f.kv ? 1 : 0) + (co.includes('tag') && f.tag ? 1 : 0) + (co.includes('tt') && f.trang_thai ? 1 : 0) +
    (co.includes('tg') && MUANON_ADMIN.timeRange.mode !== 'all' ? 1 : 0) + (!boTim && f.nv ? 1 : 0) + (!boTim && f.ch && tab !== 'timeline' ? 1 : 0);
}
function _mnaOTim(goiY) {
  return `<input type="search" class="nsh-o tim" data-giu="tim" aria-label="Tìm" placeholder="${goiY}" value="${_mnaEscAttr(MUANON_ADMIN.filters.nv || '')}" oninput="mnaDebounceSearch(this.value)"/>`;
}
function mnaLocKv(v) { MUANON_ADMIN.filters.ch = null; mnaSetFilter('kv', v); }

// Một ô ảnh trong lưới (Gallery + Nhóm AI): góc trái = ô chọn, góc phải = yêu thích
function _mnaOAnh(a, idx) {
  const ten = a.ten_nv || a.ma_nv || '', ch = a.ten_ch || a.ma_ch || '';
  return `
      <div class="mn-the bam ${MUANON_ADMIN.selectedAnh.has(a.anh_id) ? 'selected' : ''}" data-anh-id="${a.anh_id}" data-idx="${idx}" onclick="mnaItemClick(${idx}, ${a.anh_id}, event)">
        <div class="mn-khung"><img src="${_mnaEscAttr(a.url || '')}" alt="${_mnaEscAttr(ten)}" loading="lazy" draggable="false"/>
          ${a.tag ? '<em class="mn-loai">' + escHtml(mnaTagLabel(a.tag)) + '</em>' : ''}
          <button type="button" class="mn-tich" onclick="mnaTichAnh(${idx}, ${a.anh_id}, event)" aria-label="Chọn ảnh">${mnIc('tich')}</button>
          <button type="button" class="mn-nut-anh mn-tim ${a.is_fav ? 'on' : ''}" onclick="mnaToggleFav(${a.anh_id}, event)" aria-label="Yêu thích">${mnIc('tim')}</button>
        </div>
        <div class="mn-chu"><b title="${_mnaEscAttr(ten)}">${escHtml(ten)}</b><span title="${_mnaEscAttr(ch)}">${escHtml(ch)}</span></div>
      </div>`;
}
// Cỡ ảnh: điện thoại 2–5 cột, máy tính 5–10 cột (nhớ riêng từng loại máy)
function _mnaCoAnh() {
  const A = MUANON_ADMIN, pc = _mnaPc();
  return `<label class="mn-cot" title="Cỡ ảnh">${mnIc('luoi')}<input type="range" min="${pc ? 5 : 2}" max="${pc ? 10 : 5}" step="1" value="${pc ? A.gridColsPc : A.gridCols}" oninput="mnaSetZoom(this.value)" aria-label="Số cột ảnh"/><span class="mn-cot-so">${pc ? A.gridColsPc : A.gridCols} cột</span></label>`;
}
function _mnaLuoiStyle() { return `style="--mn-cot:${MUANON_ADMIN.gridCols};--mn-cot-pc:${MUANON_ADMIN.gridColsPc}" data-cot="${MUANON_ADMIN.gridCols}"`; }

// Điện thoại: nhắc đang lọc gì (máy tính thấy ngay trên các ô lọc)
function _mnaRenderActiveFilters(tab) {
  const f = MUANON_ADMIN.filters, co = MNA_LOC[tab] || [], p = [];
  if (co.includes('kv') && f.kv) p.push(['kv', f.kv, '']);
  if (f.ch && tab !== 'timeline') p.push(['ch', _mnaStoreLabel(f.ch), ' pc']);
  if (co.includes('tag') && f.tag) p.push(['tag', mnaTagLabel(f.tag), '']);
  if (co.includes('tt') && f.trang_thai) p.push(['trang_thai', f.trang_thai === 'TRE' ? 'Trễ' : 'Đúng hạn', '']);
  if (!p.length) return '';
  return '<div class="mn-dang-loc mn-dt">' + p.map(([k, ten]) =>
    `<button type="button" class="nsh-nhan-tt" onclick="mnaSetFilter('${k}', '')" title="Bỏ lọc">${escHtml(ten)}${mnIc('x')}</button>`).join('') + '</div>';
}

// ─── ENTRY ──────────────────────────────────────────────────────────────────
async function moPageMuanonAdmin() {
  window._mnDaMo = Object.assign(window._mnDaMo || {}, { 'muanon-admin': 1 });
  goToPage('muanon-admin');
  if (!MUANON_ADMIN._loaded) {
    mnaRenderHeader();   // [v19.5] hiện dải tab ngay, không đợi danh sách tuần
    await mnaLoadTuanList();
    MUANON_ADMIN._loaded = true;
  }
  mnaSwitchTab(MUANON_ADMIN.currentTab);
}

// ─── LOAD TUẦN LIST ─────────────────────────────────────────────────────────
async function mnaLoadTuanList() {
  try {
    // [v19.5] Hai câu hỏi chạy song song; chỉ lấy MỘT dòng bài gửi mới nhất thay vì tải cả bảng
    const [{ data, error }, moiNhat] = await Promise.all([
      supa.from('muanon_tuan')
        .select('id, tuan_code, tuan_so, nam, ngay_bat_dau, ngay_ket_thuc, trang_thai, tong_nv_da_gui, tong_anh, ti_le_tuan_thu')
        .order('id', { ascending: false }),
      supa.from('muanon_baigui').select('tuan_id').eq('trang_thai', 'SUBMITTED').order('tuan_id', { ascending: false }).limit(1)
    ]);
    if (error) throw error;
    MUANON_ADMIN.tuanList = data || [];

    // [v16.94] Mặc định tuần MỚI NHẤT CÓ bài đã gửi (tuần hiện tại còn rỗng thì lùi về tuần trước)
    const coBai = moiNhat.data && moiNhat.data[0] && moiNhat.data[0].tuan_id;
    let defaultTuanId = MUANON_ADMIN.tuanList.some(t => t.id === coBai) ? coBai : null;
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

// ─── TUẦN: Gallery + Nhóm AI gộp được nhiều tuần; các tab còn lại xem đúng MỘT tuần ───
function _mnaTuanTen(t, boNam) {
  const m = /(\d{4})-W(\d+)/.exec(t.tuan_code || '');
  const so = t.tuan_so || (m && +m[2]), nam = t.nam || (m && m[1]);
  return so ? 'Tuần ' + so + (nam && !boNam ? '/' + nam : '') : (t.tuan_code || 'Tuần');
}
function _mnaTuanNgay(t) {
  const d = s => { const x = String(s || '').split('T')[0].split('-'); return x.length === 3 ? x[2] + '/' + x[1] : ''; };
  return d(t.ngay_bat_dau) && d(t.ngay_ket_thuc) ? d(t.ngay_bat_dau) + ' – ' + d(t.ngay_ket_thuc) : '';
}
function _mnaNhieuTuan() { return MUANON_ADMIN.currentTab === 'gallery' || MUANON_ADMIN.currentTab === 'nhom'; }
function _mnaTuanSummary() {
  const A = MUANON_ADMIN, sel = A.selectedTuanIds || [], tong = A.tuanList.length;
  if (_mnaNhieuTuan() && sel.length !== 1) return !sel.length ? 'Chọn tuần' : sel.length === tong ? 'Tất cả ' + tong + ' tuần' : sel.length + ' tuần';
  const t = A.tuanList.find(x => x.id === (_mnaNhieuTuan() ? sel[0] : A.tuanId));
  return t ? _mnaTuanTen(t, !!_mnaTuanNgay(t)) + (_mnaTuanNgay(t) ? ' · ' + _mnaTuanNgay(t) : '') : 'Chọn tuần';
}
function _mnaWeekSelectHtml() {
  const A = MUANON_ADMIN, nhieu = _mnaNhieuTuan(), sel = A.selectedTuanIds || [];
  const chu = t => `<span><b>${escHtml(_mnaTuanTen(t))}</b>${_mnaTuanNgay(t) ? '<small>' + _mnaTuanNgay(t) + '</small>' : ''}</span>${t.trang_thai === 'OPEN' ? '<em class="nsh-nhan-tt dat">Đang mở</em>' : ''}`;
  const dong = A.tuanList.map(t => nhieu
    ? `<label class="mn-tuan-dong"><input type="checkbox" class="mn-tuan-cb" data-tid="${t.id}"${sel.indexOf(t.id) > -1 ? ' checked' : ''} onchange="mnaToggleTuan(${t.id}, this.checked)"/>${chu(t)}</label>`
    : `<button type="button" class="mn-tuan-dong${t.id === A.tuanId ? ' on' : ''}" onclick="mnaChonTuan(${t.id})">${chu(t)}</button>`).join('');
  return `
      <div class="mn-tuan">
        <button type="button" class="nsh-o mn-tuan-nut" onclick="mnaToggleTuanPanel()" aria-label="Chọn tuần">${mnIc('lich')}<span id="mna-tuan-summary">${escHtml(_mnaTuanSummary())}</span>${mnIc('xuong')}</button>
        <div id="mna-tuan-panel" class="mn-tha" style="display:none">
          ${nhieu ? `<label class="mn-tuan-dong tat"><input type="checkbox" id="mna-tuan-all"${A.tuanList.length && sel.length === A.tuanList.length ? ' checked' : ''} onchange="mnaToggleAllTuan(this.checked)"/><span><b>Tất cả tuần</b></span></label>` : ''}
          <div class="mn-tha-ds">${dong}</div>
          ${nhieu ? '<div class="mn-tha-chan"><button type="button" class="nsh-nut nho" onclick="mnaApplyTuan()">Áp dụng</button></div>' : ''}
        </div>
      </div>`;
}

function mnaRenderHeader() {
  const headerEl = document.getElementById('muanon-admin-header');
  if (!headerEl) return;
  const A = MUANON_ADMIN;
  const tabsHtml = [['tongquan', 'Tổng quan'], ['timeline', 'Timeline'], ['gallery', 'Gallery'], ['nhom', 'Nhóm AI'], ['chuagui', 'Chưa gửi'], ['compliance', 'Tuân thủ']].map(([id, ten]) =>
    `<button type="button" class="nsh-tab${A.currentTab === id ? ' active' : ''}" onclick="mnaSwitchTab('${id}')">${ten}</button>`).join('');
  // Tuân thủ, ảnh yêu thích và bộ sưu tập không theo tuần đang chọn → nói rõ thay vì bày ô chọn không có tác dụng
  const phai = A.currentTab === 'compliance' ? '<span class="nsq-dem mn-tuan-chu">12 tuần gần nhất</span>'
    : A.currentTab === 'gallery' && (A.galleryOnlyFav || A.currentAlbumId) ? '<span class="nsq-dem mn-tuan-chu">Ảnh của mọi tuần</span>' : _mnaWeekSelectHtml();

  const cu = headerEl.querySelector('.nsh-tabs'), cuon = cu ? cu.scrollLeft : 0;   // [v19] giữ vị trí cuộn dải tab
  headerEl.innerHTML = '<div class="nsh-tabs">' + tabsHtml + '</div>' + phai;
  const dai = headerEl.querySelector('.nsh-tabs'), on = dai.querySelector('.active');
  dai.scrollLeft = cuon;
  if (on && (on.offsetLeft < dai.scrollLeft || on.offsetLeft + on.offsetWidth > dai.scrollLeft + dai.clientWidth)) dai.scrollLeft = on.offsetLeft - (dai.clientWidth - on.offsetWidth) / 2;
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
  const on = p.style.display === 'block' && p.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}

// [v19] Bấm ra ngoài thì khép bảng chọn tuần
document.addEventListener('click', e => {
  const p = document.getElementById('mna-tuan-panel');
  if (p && p.style.display === 'block' && !(e.target.closest && e.target.closest('.mn-tuan'))) p.style.display = 'none';
});

// [v19.5] Tab một tuần: bấm là đổi ngay
function mnaChonTuan(id) {
  MUANON_ADMIN.selectedTuanIds = [id];
  mnaApplyTuan();
}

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
  const A = MUANON_ADMIN;
  if (!(A.selectedTuanIds || []).length) A.selectedTuanIds = A.tuanId ? [A.tuanId] : [];
  A.selectedTuanIds.sort((a, b) => b - a);
  A.tuanId = A.selectedTuanIds[0];   // tab một tuần dùng tuần MỚI NHẤT trong các tuần đã chọn
  A.filters = { kv: null, ch: null, nv: null, tag: null, trang_thai: null };
  A.selectedNV.clear();
  A.galleryOffset = 0; A.timelineOffset = 0;
  const p = document.getElementById('mna-tuan-panel');
  if (p) p.style.display = 'none';
  mnaSwitchTab(A.currentTab);
}

async function mnaReload() {
  MUANON_ADMIN._loaded = false;
  await mnaLoadTuanList();
  MUANON_ADMIN._loaded = true;
  mnaSwitchTab(MUANON_ADMIN.currentTab);
}

function _mnaTaiTab(tab) {
  if (tab === 'tongquan') return mnaLoadTongQuan();
  if (tab === 'timeline') return mnaLoadTimeline();
  if (tab === 'gallery') return mnaLoadGallery();
  if (tab === 'nhom') return mnaLoadCluster();
  if (tab === 'chuagui') return mnaLoadChuaGui();
  return mnaLoadCompliance();
}

function mnaSwitchTab(tab) {
  MUANON_ADMIN.currentTab = tab;
  mnaRenderHeader();
  const el = document.getElementById('muanon-admin-content');
  if (!el) return;
  _mnaThoatChon();
  el.classList.remove('mn-mo');
  if (_mnaTabDaVe !== tab) el.innerHTML = '<div class="nsh-trong">Đang tải...</div>';
  _mnaTaiTab(tab);
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 1: TỔNG QUAN — dải số + một bảng đổi theo Khu vực / Cửa hàng / Nhân viên / Loại nón
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadTongQuan() {
  const lan = _mnaBatDau('tongquan');
  try {
    const [dashRes, res] = await Promise.all([
      supa.rpc('fn_muanon_admin_dashboard', { p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId }),
      supa.rpc('fn_muanon_admin_groupby', { p_ma_admin: SESSION.ma, p_tuan_id: MUANON_ADMIN.tuanId, p_group: MUANON_ADMIN.tqGroup, p_sort: 'count_desc' })
    ]);
    if (lan !== _mnaLan) return;
    if (dashRes.error) throw dashRes.error;
    if (res.error) throw res.error;
    MUANON_ADMIN.tqM = (dashRes.data && dashRes.data.metrics) || {};
    MUANON_ADMIN.tqDs = (res.data && res.data.data) || [];
    _mnaVeTongQuan();
  } catch (err) {
    if (lan === _mnaLan) _mnaBaoLoi(err, 'tongquan', 'mnaLoadTongQuan()');
  }
}

// Số ngày đã qua của tuần đang xem (tuần đang mở chỉ tính tới hôm nay) → trung bình / ngày
function _mnaSoNgay() {
  const t = MUANON_ADMIN.tuanList.find(x => x.id === MUANON_ADMIN.tuanId);
  const d0 = t && t.ngay_bat_dau ? new Date(String(t.ngay_bat_dau).split('T')[0] + 'T00:00:00') : null;
  if (!d0 || isNaN(d0)) return 7;
  return Math.min(7, Math.max(1, Math.floor((Date.now() - d0.getTime()) / 86400000) + 1));
}

function _mnaVeTongQuan() {
  const A = MUANON_ADMIN, m = A.tqM || {}, grp = A.tqGroup, ngay = _mnaSoNgay();
  const pt = (a, b) => b ? _mnaLe(a * 100 / b) + '%' : '0%';
  const o = (nhan, so, phu, lenh, mau) => `<button type="button" onclick="${lenh}"><span>${nhan}</span><b class="${mau || ''}">${_mnaSo(so)}</b><small>${phu}</small></button>`;
  let html = '<div class="nsq-so-dai">' +
    o('Nhân viên đã gửi', m.so_nv_da_gui, pt(m.so_nv_da_gui, m.tong_nv) + ' của ' + _mnaSo(m.tong_nv) + ' người', "mnaSetGroup('nv')") +
    o('Chưa gửi', m.so_nv_chua_gui, pt(m.so_nv_chua_gui, m.tong_nv) + ' · xem danh sách', "mnaSwitchTab('chuagui')", m.so_nv_chua_gui > 0 ? 'mn-cam' : '') +
    o('Bài đã gửi', m.so_bai, 'TB ' + _mnaLe((m.so_bai || 0) / ngay) + ' / ngày · ' + _mnaSo(m.so_tre) + ' trễ', "mnaSwitchTab('timeline')") +
    o('Ảnh đã gửi', m.so_anh, 'TB ' + _mnaLe((m.so_anh || 0) / ngay) + ' / ngày · ' + _mnaLe(m.avg_anh_per_bai) + ' / bài', "mnaSwitchTab('gallery')") + '</div>';

  const ten = x => grp === 'tag' ? (x.key || x.label ? mnaTagLabel(x.label || x.key) : 'Chưa gắn loại') : (x.label || x.key || '');
  const co = k => A.tqDs.some(x => x[k] != null);
  const q = grp === 'kv' || grp === 'tag' ? '' : A.tqTim.trim();
  let ds = q ? A.tqDs.filter(x => [ten(x), x.key, x.ten_ch, x.ma_ch, x.khu_vuc].join(' ').nsCo(q)) : A.tqDs;
  const tong = ds.reduce((s, x) => s + (x.so_anh || 0), 0), lon = Math.max(1, ...ds.map(x => x.so_anh || 0));
  const tb = x => grp === 'nv' ? (x.so_bai ? (x.so_anh || 0) / x.so_bai : 0) : (x.so_nv ? (x.so_anh || 0) / x.so_nv : 0);
  const gt = { ten, kv: x => _mnaKvNgan(x.khu_vuc), ch: x => x.ten_ch || x.ma_ch || '', so_nv: x => x.so_nv, so_bai: x => x.so_bai, so_anh: x => x.so_anh, tb };
  const s = gt[A.sap.tq.k] ? A.sap.tq : { k: 'so_anh', giam: true };
  ds = _mnaXep(ds, gt[s.k], s.giam, ten);

  const nhan = { kv: 'Khu vực', ch: 'Cửa hàng', nv: 'Nhân viên', tag: 'Loại nón' };
  html += `<div class="nsq-cu mn-cu-tq">
      <div class="nsh-doan mn-doan">${['kv', 'ch', 'nv', 'tag'].map(g => `<button type="button" class="${grp === g ? 'on' : ''}" onclick="mnaSetGroup('${g}')">${nhan[g]}</button>`).join('')}</div>
      ${grp === 'ch' || grp === 'nv' ? `<input type="search" class="nsh-o tim" data-giu="tq" aria-label="Tìm" placeholder="${grp === 'ch' ? 'Cửa hàng' : 'Tên, cửa hàng'}" value="${_mnaEscAttr(A.tqTim)}" oninput="mnaTqTim(this.value)"/>` : ''}
      ${_mnaOSap('tq', [['so_anh', 1, 'Nhiều ảnh nhất'], ['so_anh', 0, 'Ít ảnh nhất'], ['ten', 0, 'Tên A → Z'], ['tb', 1, 'Trung bình cao nhất']])}
      <span class="nsq-dem"><b>${_mnaSo(ds.length)}</b> ${nhan[grp].toLowerCase()}</span>
    </div>`;

  if (!ds.length) { _mnaDatNoiDung(html + mnTrong('danhsach', q ? 'Không có kết quả phù hợp' : 'Chưa có ảnh nào trong tuần này'), 'tongquan'); return; }

  // cột theo từng nhóm: [đầu cột, lưới, ô]
  const so = v => `<span class="nsq-so giua mn-mt">${v}</span>`, cot = [];
  cot.push([_mnaCot('tq', 'ten', nhan[grp]), grp === 'nv' ? 'minmax(0,1.9fr)' : 'minmax(0,1.5fr)', null]);
  if (grp === 'nv') cot.push([_mnaCot('tq', 'ch', 'Cửa hàng'), 'minmax(0,1.4fr)', x => `<span class="mn-mt">${escHtml(x.ten_ch || x.ma_ch || '')}</span>`]);
  if (grp === 'nv' || grp === 'ch') cot.push([_mnaCot('tq', 'kv', 'Khu vực'), 'minmax(0,1fr)', x => `<span class="mn-mt">${escHtml(_mnaKvNgan(x.khu_vuc))}</span>`]);
  if (grp !== 'nv') cot.push([_mnaCot('tq', 'so_nv', 'Người gửi', 'giua'), '104px', x => so(_mnaSo(x.so_nv))]);
  if (co('so_bai')) cot.push([_mnaCot('tq', 'so_bai', 'Số bài', 'giua'), '92px', x => so(_mnaSo(x.so_bai))]);
  cot.push([_mnaCot('tq', 'so_anh', 'Số ảnh', 'giua'), '92px', x => `<span class="nsq-so giua mn-c-so">${_mnaSo(x.so_anh)}<small class="mn-dt"> ảnh</small></span>`]);
  if (grp === 'kv' || grp === 'tag') cot.push(['<span class="giua">TB ảnh / ngày</span>', '108px', x => so(_mnaLe((x.so_anh || 0) / ngay))]);
  cot.push([_mnaCot('tq', 'tb', grp === 'nv' ? 'TB ảnh / bài' : 'TB ảnh / người', 'giua'), '138px', x => so(_mnaLe(tb(x)))]);
  cot.push(['<span>Tỷ trọng ảnh</span>', 'minmax(120px,1fr)', x => `<span class="mn-ty mn-c-ty"><i class="mn-thanh-so"><i style="width:${Math.round(100 * (x.so_anh || 0) / lon)}%"></i></i><b>${tong ? _mnaLe((x.so_anh || 0) * 100 / tong) : 0}%</b></span>`]);

  html += `<div class="nsq-ds mn-bang-tq" style="--cot:${cot.map(c => c[1]).join(' ')} 18px"><div class="nsq-dau">${cot.map(c => c[0]).join('')}<span></span></div>`;
  for (const x of ds) {
    const t = ten(x), ma = x.key && String(x.key) !== String(t) && grp !== 'tag' ? escHtml(x.key) : '';
    const phuDt = grp === 'nv' ? escHtml(x.ten_ch || x.ma_ch || '') + ' · ' + _mnaSo(x.so_bai) + ' bài'
      : (grp === 'ch' && x.khu_vuc ? escHtml(_mnaKvNgan(x.khu_vuc)) + ' · ' : '') + _mnaSo(x.so_nv) + ' người · TB ' + _mnaLe(tb(x)) + ' / người';
    const dau = grp === 'nv' ? `<div class="nsq-nguoi mn-c-ten"><span class="nsq-chu">${_mnaChuDau(t)}</span><div class="nsq-ten"><b>${escHtml(t)}</b><span class="mn-mt">${ma}</span><span class="mn-dt">${phuDt}</span></div></div>`
      : `<div class="nsq-ten mn-c-ten"><b>${escHtml(grp === 'kv' ? _mnaKvNgan(t) : t)}</b>${ma ? '<span class="mn-mt">' + ma + '</span>' : ''}<span class="mn-dt">${phuDt}</span></div>`;
    html += `<button type="button" class="nsq-dong mn-dong-nut" data-k="${_mnaEscAttr(x.key)}" onclick="mnaTqDrillDown('${grp}', this.dataset.k)" title="Xem ảnh">${dau}${cot.slice(1).map(c => c[2](x)).join('')}${mnIc('phai')}</button>`;
  }
  if (ds.length > 1) {
    const cong = k => ds.reduce((a, x) => a + (x[k] || 0), 0), g = { khu_vuc: '', ten_ch: '', so_nv: cong('so_nv'), so_bai: cong('so_bai'), so_anh: tong };
    html += `<div class="nsq-dong mn-tong"><div class="nsq-ten mn-c-ten"><b>Tổng</b></div>${cot.slice(1, -1).map(c => c[2](g)).join('')}<span class="mn-mt"></span><span class="mn-mt"></span></div>`;
  }
  _mnaDatNoiDung(html + '</div>', 'tongquan');
}

function mnaTqTim(v) { MUANON_ADMIN.tqTim = v || ''; clearTimeout(_mnaSearchTimer); _mnaSearchTimer = setTimeout(_mnaVeTongQuan, 180); }

function mnaSetGroup(g) {
  if (MUANON_ADMIN.tqGroup === g) return;
  MUANON_ADMIN.tqGroup = g;
  MUANON_ADMIN.tqTim = '';
  localStorage.setItem('muanon_tq_group', g);
  mnaLoadTongQuan();
}

// Bấm một dòng → mở Gallery đã lọc sẵn (chỉ lọc đúng mục vừa bấm)
function mnaTqDrillDown(key, val) {
  MUANON_ADMIN.filters = { kv: null, ch: null, nv: null, tag: null, trang_thai: null };
  MUANON_ADMIN.filters[key] = val;
  MUANON_ADMIN.galleryOnlyFav = false; MUANON_ADMIN.currentAlbumId = null; MUANON_ADMIN.currentAlbumName = null;
  MUANON_ADMIN.selectedTuanIds = MUANON_ADMIN.tuanId ? [MUANON_ADMIN.tuanId] : [];   // đúng tuần đang xem ở bảng
  MUANON_ADMIN.galleryOffset = 0;
  mnaSwitchTab('gallery');
}

// ════════════════════════════════════════════════════════════════════════════
// TAB: GALLERY — lưới ảnh dày, lọc một hàng, chọn nhiều bằng ô ở góc ảnh
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadGallery() {
  const lan = _mnaBatDau('gallery');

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
    if (lan !== _mnaLan) return;   // [v19] kết quả về muộn (đã đổi bộ lọc hoặc sang tab khác)
    const { data, error } = res;
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi');

    MUANON_ADMIN.galleryData = data.data || [];
    MUANON_ADMIN.galleryTotal = data.total || 0;
    _mnaLoadFacets();   // [v16.96] nạp gợi ý lọc (gộp ảnh đang hiển thị + query bổ sung)
    mnaRenderGallery();
  } catch (err) {
    if (lan === _mnaLan) _mnaBaoLoi(err, 'gallery', 'mnaLoadGallery()');
  }
}

function mnaNguon(k) {   // [v19.5] ba nguồn ảnh: tất cả theo tuần · yêu thích · bộ sưu tập
  const A = MUANON_ADMIN;
  if (k === 'album') { mnaOpenAlbumSheet(); return; }
  if ((k === 'fav') === !!A.galleryOnlyFav && !A.currentAlbumId) return;
  A.galleryOnlyFav = k === 'fav';
  A.currentAlbumId = null; A.currentAlbumName = null;
  A.galleryOffset = 0;
  _mnaThoatChon();
  mnaRenderHeader();
  mnaLoadGallery();
}
function mnaToggleOnlyFav() { mnaNguon(MUANON_ADMIN.galleryOnlyFav ? 'all' : 'fav'); }

function mnaRenderGallery() {
  const A = MUANON_ADMIN, data = A.galleryData, onlyFav = !!A.galleryOnlyFav, inAlbum = !!A.currentAlbumId, thuong = !onlyFav && !inAlbum;
  const nguon = (k, ten, on) => `<button type="button" class="${on ? 'on' : ''}" onclick="mnaNguon('${k}')">${ten}</button>`;
  let html = `<div class="nsq-cu mn-cu-anh">
      <div class="nsh-doan mn-nguon">${nguon('all', 'Theo tuần', thuong)}${nguon('fav', 'Yêu thích', onlyFav)}${nguon('album', 'Bộ sưu tập', inAlbum)}</div>
      ${thuong ? _mnaFacetFilterInputHtml() + _mnaChonLoc('gallery') : ''}
      ${inAlbum ? `<b class="mn-album-ten">${escHtml(A.currentAlbumName || '')}</b><button type="button" class="nsq-nut hinh" onclick="mnaRenameCurrentAlbum()" title="Đổi tên bộ sưu tập" aria-label="Đổi tên bộ sưu tập">${mnIc('sua')}</button><button type="button" class="nsq-nut hinh do" onclick="mnaDeleteCurrentAlbum()" title="Xóa bộ sưu tập" aria-label="Xóa bộ sưu tập">${mnIc('xoa')}</button>` : ''}
      <div class="mn-cu-phai day"><span class="nsq-dem"><b>${_mnaSo(A.galleryTotal)}</b> ảnh</span>${_mnaCoAnh()}
        <button type="button" class="nsq-nut mn-dt" onclick="mnaToggleSelectMode()">${mnIc('chon')}Chọn</button>
        <button type="button" class="nsq-nut" onclick="mnaDownloadAll()" title="Tải tất cả ảnh đang lọc" ${data.length ? '' : 'disabled'}>${mnIc('tai')}Tải hết</button></div>
    </div>` + (thuong ? _mnaRenderActiveFilters('gallery') : '');

  if (!data.length) {
    html += inAlbum ? mnTrong('thumuc', 'Bộ sưu tập trống', 'Chọn ảnh ở mục Theo tuần rồi bấm "Thêm vào bộ sưu tập".')
      : onlyFav ? mnTrong('tim', 'Chưa có ảnh yêu thích', 'Bấm hình trái tim trên ảnh để lưu vào đây.')
      : mnTrong('anh', _mnaDemLoc('gallery') ? 'Không có ảnh phù hợp bộ lọc' : 'Chưa có ảnh nào trong tuần này');
    _mnaDatNoiDung(html, 'gallery');
    _mnaSyncMultiBar();
    return;
  }

  html += `<div class="mn-luoi mn-gallery" ${_mnaLuoiStyle()}>` + data.map((a, idx) => _mnaOAnh(a, idx)).join('') + '</div>';
  if (data.length < A.galleryTotal) {
    html += `<div class="mn-chan"><span>Đang hiện <b>${_mnaSo(data.length)}</b> / ${_mnaSo(A.galleryTotal)} ảnh</span>` +
      (A.galleryTotal > 500 && data.length < 500 ? '<button type="button" class="nsq-nut" onclick="mnaSetGalleryLimit(500)">Hiện 500 ảnh</button>' : '') +
      '<button type="button" class="nsq-nut" onclick="mnaSetGalleryLimit(100000)">Hiện tất cả</button></div>';
  }
  if (!_mnaDatNoiDung(html, 'gallery')) return;
  _mnaSyncMultiBar();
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
  const grid = document.getElementById('muanon-admin-content');   // gắn một lần cho cả vùng nội dung (Gallery + Nhóm AI)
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
      if (dy >= dx) { _MNA_DRAG.startId = null; return; }   // [v19.5] kéo dọc = cuộn trang; chỉ quẹt ngang mới chọn hàng loạt
      // Bắt đầu drag-select
      _MNA_DRAG.active = true;
      _MNA_DRAG.lastId = _MNA_DRAG.startId;
      _MNA_DRAG.action = MUANON_ADMIN.selectedAnh.has(_MNA_DRAG.startId)
        ? 'remove' : 'add';
      _mnaApplyDragSel(_MNA_DRAG.startId);  // ảnh đầu tiên (cú chạm sau đó bị bỏ qua)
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
  if ((_MNA_DRAG.action === 'add') === set.has(anhId)) return;
  if (_MNA_DRAG.action === 'add') set.add(anhId); else set.delete(anhId);
  _mnaVeTich(anhId);
  _mnaSyncMultiBar();
}
function _mnaVeTich(anhId) {
  const el = document.querySelector('#muanon-admin-content .mn-the[data-anh-id="' + anhId + '"]');
  if (el) el.classList.toggle('selected', MUANON_ADMIN.selectedAnh.has(anhId));
}

// Bấm vào ảnh: đang chọn nhiều → đánh dấu; bình thường → xem ảnh lớn
function mnaItemClick(idx, anhId, ev) {
  if (_MNA_DRAG.active) { if (ev && ev.preventDefault) ev.preventDefault(); return; }   // vừa quẹt chọn xong
  if (MUANON_ADMIN.selectMode) mnaTichAnh(idx, anhId, ev); else mnaOpenLightbox(idx);
}

// [v19.5] Ô chọn ở góc ảnh (máy tính luôn thấy): bấm là vào chế độ chọn; giữ Shift để chọn cả đoạn; bỏ hết thì tự thoát
let _mnaTichCuoi = -1;
function mnaTichAnh(idx, anhId, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  if (_MNA_DRAG.active) return;
  const A = MUANON_ADMIN, set = A.selectedAnh, them = !set.has(anhId);
  if (ev && ev.shiftKey && _mnaTichCuoi >= 0 && _mnaTichCuoi !== idx) {
    const a = Math.min(_mnaTichCuoi, idx), b = Math.max(_mnaTichCuoi, idx);
    A.galleryData.slice(a, b + 1).forEach(x => { if (them) set.add(x.anh_id); else set.delete(x.anh_id); _mnaVeTich(x.anh_id); });
  } else {
    if (them) set.add(anhId); else set.delete(anhId);
    _mnaVeTich(anhId);
  }
  _mnaTichCuoi = idx;
  A.selectMode = set.size > 0;
  _mnaSyncMultiBar();
}

function mnaSetFilter(key, val) {
  MUANON_ADMIN.filters[key] = val || null;
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  if (MUANON_ADMIN.currentTab === 'chuagui' && key === 'nv') _mnaVeChuaGui();   // tìm ngay trên danh sách đã tải
  else if (MNA_LOC[MUANON_ADMIN.currentTab]) _mnaTaiTab(MUANON_ADMIN.currentTab);
}

// [v11.2] Gõ xong mới tìm
let _mnaSearchTimer = null;
function mnaDebounceSearch(val) {
  clearTimeout(_mnaSearchTimer);
  _mnaSearchTimer = setTimeout(() => mnaSetFilter('nv', val.trim() || null), MUANON_ADMIN.currentTab === 'chuagui' ? 180 : 350);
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

// Ô chọn khu vực đã vẽ rồi mới có danh sách → thêm lựa chọn tại chỗ
function _mnaDoKv() { document.querySelectorAll('#muanon-admin-content [data-mna-kv]').forEach(s => { if (s !== document.activeElement) s.innerHTML = _mnaOKv(); }); }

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
    _mnaDoKv();
  } catch (e) { console.warn('[muanon] facets exception:', e); MUANON_ADMIN._facetsLoaded = false; }
}

function _mnaStoreLabel(ma) {
  const fc = MUANON_ADMIN.facets;
  if (fc && fc.stores) { const s = fc.stores.find(x => x.ma === ma); if (s) return s.ten; }
  return ma;
}

function _mnaFacetFilterInputHtml() {
  const f = MUANON_ADMIN.filters || {}, cur = f.ch ? _mnaStoreLabel(f.ch) : (f.nv || '');
  return `<div class="mn-goi-y"><input type="search" id="mna-facet-input" data-giu="facet" class="nsh-o tim" autocomplete="off" aria-label="Tìm cửa hàng, nhân viên"
      placeholder="Cửa hàng, nhân viên" value="${_mnaEscAttr(cur)}" oninput="mnaFacetInput(this.value)" onfocus="mnaFacetInput(this.value)"
      onkeydown="if(event.key==='Enter')mnaFacetEnter(this.value)" onblur="setTimeout(function(){var d=document.getElementById('mna-facet-dropdown');if(d)d.style.display='none';},200)"/>
    <div id="mna-facet-dropdown" class="mn-tha" style="display:none"></div></div>`;
}

let _mnaFacetTimer = null;
function mnaFacetInput(val) {
  clearTimeout(_mnaFacetTimer);
  const loc = MUANON_ADMIN.filters;
  if (!val && (loc.ch || loc.nv)) { loc.ch = null; loc.nv = null; MUANON_ADMIN.galleryOffset = 0; _mnaTaiTab(MUANON_ADMIN.currentTab); return; }   // [v19.5] xóa chữ trong ô = bỏ lọc
  _mnaFacetTimer = setTimeout(function () { _mnaRenderFacetSuggestions(val); }, 150);
}

function _mnaRenderFacetSuggestions(val) {
  const dd = document.getElementById('mna-facet-dropdown');
  if (!dd) return;
  const q = (val || '').trim().toLowerCase();
  const fc = MUANON_ADMIN.facets || { stores: [], employees: [], regions: [] };
  const m = (s) => (s || '').nsCo(q);
  const kvNgan = _mnaKvNgan;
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
  regions.forEach(kv => { html += row('kv', kv, kvNgan(kv), ''); });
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
  _mnaTaiTab(MUANON_ADMIN.currentTab);
}

function mnaFacetEnter(val) {
  const dd = document.getElementById('mna-facet-dropdown');
  if (dd) dd.style.display = 'none';
  MUANON_ADMIN.filters.ch = null;
  MUANON_ADMIN.filters.kv = null;
  MUANON_ADMIN.filters.nv = (val || '').trim() || null;
  MUANON_ADMIN.galleryOffset = 0;
  _mnaTaiTab(MUANON_ADMIN.currentTab);
}

function mnaSetZoom(val) {
  const A = MUANON_ADMIN, pc = _mnaPc(); val = parseInt(val, 10);
  A[pc ? 'gridColsPc' : 'gridCols'] = val;
  localStorage.setItem(pc ? 'muanon_grid_cols_pc' : 'muanon_grid_cols', val);
  document.querySelectorAll('#muanon-admin-content .mn-luoi').forEach(g => { g.style.setProperty(pc ? '--mn-cot-pc' : '--mn-cot', val); if (!pc) g.dataset.cot = val; });
  const lbl = document.querySelector('#muanon-admin-content .mn-cot-so');
  if (lbl) lbl.textContent = val + ' cột';
}

// [v16.92] Số ảnh hiển thị: 100 / 500 / Tất cả
function mnaSetGalleryLimit(n) {
  MUANON_ADMIN.galleryLimit = n;
  MUANON_ADMIN.galleryOffset = 0;
  mnaLoadGallery();
}

// ─── XEM ẢNH LỚN — máy tính: ảnh bên trái, thông tin bên phải, phím ← → Esc · điện thoại: vuốt ngang đổi ảnh, vuốt lên đóng ───
function mnaOpenLightbox(idx, ds) {
  MUANON_ADMIN.xemDs = ds || MUANON_ADMIN.galleryData;
  MUANON_ADMIN.lightboxIdx = idx;
  MUANON_ADMIN._xaDoi = false;
  document.addEventListener('keydown', _mnaPhimXa);
  mnaRenderLightbox();
  if (window.nsXetKhoaCuon) setTimeout(window.nsXetKhoaCuon, 60);
}
function _mnaPhimXa(e) {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const hoi = document.getElementById('app-confirm');
  if ((hoi && hoi.classList.contains('show')) || document.getElementById('mna-album-sheet')) return;   // đang mở hộp khác phía trên
  if (e.key === 'Escape') mnaCloseLightbox();
  else if (e.key === 'ArrowLeft') mnaLightboxNav(-1);
  else if (e.key === 'ArrowRight') mnaLightboxNav(1);
}

function mnaCloseLightbox() {
  const A = MUANON_ADMIN, a = A.xemDs[A.lightboxIdx];
  A.lightboxIdx = -1;
  document.removeEventListener('keydown', _mnaPhimXa);
  const lb = document.getElementById('mna-lightbox');
  if (lb) { lb.id = ''; lb.classList.remove('open'); setTimeout(() => lb.remove(), 220); }
  if (A._xaDoi) { _mnaTaiTab(A.currentTab); return; }   // vừa xóa ảnh → tải lại danh sách cho khớp
  // ảnh vừa xem nằm ngoài màn thì cuộn nhẹ tới, còn đang thấy thì giữ nguyên chỗ
  const o = a && document.querySelector('#muanon-admin-content [data-anh-id="' + a.anh_id + '"]');
  if (o) o.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}

function mnaLightboxNav(dir) {
  const len = MUANON_ADMIN.xemDs.length;
  if (len < 2) return;
  MUANON_ADMIN.lightboxIdx = (MUANON_ADMIN.lightboxIdx + dir + len) % len;
  mnaRenderLightbox();
}
function mnaXaToi(i) { MUANON_ADMIN.lightboxIdx = i; mnaRenderLightbox(); }

// [v11.8] Yêu thích: một chỗ xử lý cho lưới ảnh, khung ảnh lớn và chọn nhiều
async function _mnaDoiTim(anhId) {
  const A = MUANON_ADMIN;
  const { data, error } = await supa.rpc('fn_muanon_admin_toggle_fav', { p_ma_admin: SESSION.ma, p_anh_id: anhId });
  if (error) throw error;
  if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
  const dat = ds => (ds || []).forEach(x => { if (x.anh_id === anhId) x.is_fav = data.is_fav; });
  dat(A.galleryData); dat(A.xemDs); A.timelineData.forEach(bg => dat(bg.anh_list));
  if (A._favIdSet) { if (data.is_fav) A._favIdSet.add(anhId); else A._favIdSet.delete(anhId); }
  document.querySelectorAll('[data-anh-id="' + anhId + '"] .mn-tim').forEach(b => b.classList.toggle('on', data.is_fav));
  return data.is_fav;
}
async function mnaLightboxToggleFav() {
  const A = MUANON_ADMIN, a = A.xemDs[A.lightboxIdx];
  if (!a || !a.anh_id) return;
  try {
    const co = await _mnaDoiTim(a.anh_id);
    if (A.currentTab === 'gallery' && A.galleryOnlyFav && !co) A._xaDoi = true;
    if (A.lightboxIdx >= 0) mnaRenderLightbox(true);
  } catch (err) { showToast('Lỗi: ' + (err.message || 'network'), 'err'); }
}
async function mnaToggleFav(anhId, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  if (!anhId) return;
  try {
    const co = await _mnaDoiTim(anhId);
    if (MUANON_ADMIN.currentTab === 'gallery' && MUANON_ADMIN.galleryOnlyFav && !co) mnaLoadGallery();
  } catch (err) { showToast('Lỗi: ' + (err.message || 'network'), 'err'); }
}

function mnaRenderLightbox(giuAnh) {
  const idx = MUANON_ADMIN.lightboxIdx;
  if (idx < 0) return;
  const ds = MUANON_ADMIN.xemDs, a = ds[idx];
  if (!a) return;

  let lb = document.getElementById('mna-lightbox');
  if (!lb) {
    lb = document.createElement('div');
    lb.id = 'mna-lightbox';
    lb.className = 'mn-xem-anh';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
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

  const nut = (lop, lenh, ic, ten) => `<button type="button" class="mn-xa-nut ${lop}" onclick="${lenh}" title="${ten}" aria-label="${ten}">${mnIc(ic)}</button>`;
  const dong = (ten, gt) => gt ? `<div><dt>${ten}</dt><dd>${escHtml(gt)}</dd></div>` : '';
  const cung = ds.map((x, i) => [x, i]).filter(([x]) => x.ma_nv && x.ma_nv === a.ma_nv);
  const vt = Math.max(0, Math.min(cung.findIndex(([, i]) => i === idx) - 3, cung.length - 8));   // 8 ảnh quanh ảnh đang xem
  const dau = `<div class="mn-xa-dau"><span>${idx + 1} / ${ds.length}</span>
      ${nut('tim' + (a.is_fav ? ' on' : ''), 'mnaLightboxToggleFav()', 'tim', a.is_fav ? 'Bỏ yêu thích' : 'Yêu thích')}
      ${nut('', 'mnaLightboxDownload()', 'tai', 'Tải về máy')}
      ${nut('xoa', 'mnaLightboxDelete()', 'xoa', 'Xóa ảnh')}
      ${nut('', 'mnaCloseLightbox()', 'x', 'Đóng')}
    </div>`;
  const cu = lb.querySelector('.mn-xa-dau');
  if (giuAnh && cu) { cu.outerHTML = dau; return; }   // chỉ đổi trái tim, ảnh không chớp
  lb.innerHTML = dau + `
    <div class="mn-xa-san"><img src="${_mnaEscAttr(a.url || '')}" class="mn-xa-anh" alt="" draggable="false" style="transform: translateX(0); opacity: 0; transition: opacity .2s"/></div>
    ${ds.length > 1 ? nut('truoc', 'mnaLightboxNav(-1)', 'trai', 'Ảnh trước (phím ←)') + nut('sau', 'mnaLightboxNav(1)', 'phai', 'Ảnh sau (phím →)') : ''}
    <div class="mn-xa-tin">
      <div class="mn-xa-chu"><b>${escHtml(a.ten_nv || a.ma_nv || '')}</b><span>${escHtml([a.ten_ch || a.ma_ch, _mnaKvNgan(a.khu_vuc), a.tag ? mnaTagLabel(a.tag) : ''].filter(Boolean).join(' · '))}</span></div>
      <dl>${dong('Mã nhân viên', a.ma_nv)}${dong('Cửa hàng', a.ten_ch || a.ma_ch)}${dong('Khu vực', _mnaKvNgan(a.khu_vuc))}${dong('Loại nón', a.tag ? mnaTagLabel(a.tag) : 'Chưa gắn loại')}${dong('Gửi lúc', a.ngay_gui ? _mnaFmtDateTime(a.ngay_gui) : '')}${dong('Tuần', a.tuan_code ? _mnaTuanTen(a) : '')}</dl>
      ${cung.length > 1 ? `<div class="mn-xa-cung"><span>Cùng người gửi · ${cung.length} ảnh</span><div>${cung.slice(vt, vt + 8).map(([x, i]) => `<button type="button" class="${i === idx ? 'on' : ''}" onclick="mnaXaToi(${i})" aria-label="Xem ảnh ${i + 1}"><img src="${_mnaEscAttr(x.url || '')}" alt="" loading="lazy"/></button>`).join('')}</div></div>` : ''}
    </div>`;
  // [v11.12] Ảnh mới hiện êm; tải sẵn ảnh kế bên để bấm là có ngay
  requestAnimationFrame(() => { const img = lb.querySelector('.mn-xa-anh'); if (img) img.style.opacity = '1'; });
  [1, -1].forEach(d => { const k = ds[(idx + d + ds.length) % ds.length]; if (k && k.url) new Image().src = k.url; });
}

// ════════════════════════════════════════════════════════════════════════════
// TAB: CHƯA GỬI — bảng theo khu vực, chọn nhiều để gửi cảnh báo
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadChuaGui() {
  const lan = _mnaBatDau('chuagui');
  _mnaLoadFacets();
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_chua_gui', {
      p_ma_admin: SESSION.ma,
      p_tuan_id: MUANON_ADMIN.tuanId,
      p_kv: MUANON_ADMIN.filters.kv,
      p_ch: MUANON_ADMIN.filters.ch
    });
    if (lan !== _mnaLan) return;
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi');
    MUANON_ADMIN.cgData = data.data || [];
    MUANON_ADMIN.cgTong = data.total || MUANON_ADMIN.cgData.length;
    _mnaVeChuaGui();
  } catch (err) {
    if (lan === _mnaLan) _mnaBaoLoi(err, 'chuagui', 'mnaLoadChuaGui()');
  }
}

function _mnaVeChuaGui() {
  const A = MUANON_ADMIN, selected = A.selectedNV, q = String(A.filters.nv || '').trim();
  const nhac = nv => nv.so_lan_nhac_admin || 0;
  const nhom = { all: () => true, chua: nv => nhac(nv) === 0, it: nv => nhac(nv) > 0 && nhac(nv) < 3, nhieu: nv => nhac(nv) >= 3 };
  // [v19] Máy chủ không nhận tham số tìm → lọc ngay trên danh sách đã tải
  const tim = q ? A.cgData.filter(nv => [nv.ten_nv, nv.ma_nv, nv.ten_ch, nv.ma_ch, nv.khu_vuc].join(' ').nsCo(q)) : A.cgData;
  const ds = _mnaXep(tim.filter(nhom[A.cgLoc]), nv => _mnaKvNgan(nv.khu_vuc) || 'zz', false, nv => (nv.ten_ch || nv.ma_ch || '') + ' ' + (nv.ten_nv || ''));

  const o = (k, ten, phu, mau) => { const n = tim.filter(nhom[k]).length; return `<button type="button" class="${A.cgLoc === k ? 'on' : ''}" aria-pressed="${A.cgLoc === k}" onclick="mnaLocNhac('${k}')"><span>${ten}</span><b class="${n ? mau : ''}">${_mnaSo(k === 'all' && !q ? A.cgTong : n)}</b><small>${phu}</small></button>`; };
  let html = '<div class="nsq-so-dai">' + o('all', 'Chưa gửi', 'nhân viên', '') + o('chua', 'Chưa nhắc lần nào', 'BQL chưa cảnh báo', '') +
    o('it', 'Đã nhắc 1–2 lần', 'BQL đã cảnh báo', 'mn-cam') + o('nhieu', 'Nhắc từ 3 lần', 'vẫn chưa gửi', 'mn-do') + '</div>';
  html += `<div class="nsq-cu mn-cu-cg">${_mnaOTim('Tên, cửa hàng')}${_mnaChonLoc('chuagui')}<span class="nsq-dem"><b>${_mnaSo(ds.length)}</b> người</span>
      <button type="button" class="nsq-nut day" onclick="mnaSelectAll()" ${ds.length ? '' : 'disabled'}>${mnIc('chon')}Chọn hết</button></div>` + _mnaRenderActiveFilters('chuagui');

  if (!ds.length) {
    html += A.cgData.length ? mnTrong('nguoi', 'Không có nhân viên phù hợp') : mnTrong('tich', _mnaDemLoc('chuagui', true) ? 'Khu vực này đã gửi đủ' : 'Tất cả nhân viên đã gửi');
    _mnaDatNoiDung(html, 'chuagui'); mnaUpdateSelectUI();
    return;
  }

  html += `<div class="nsq-ds mn-bang-cg" style="--cot:22px minmax(0,1.3fr) minmax(0,1.5fr) 120px 120px 104px"><div class="nsq-dau"><span></span><span>Nhân viên</span><span>Cửa hàng</span><span class="giua">BQL đã nhắc</span><span class="giua">Tự động nhắc</span><span></span></div>`;
  let kv = null;
  const demKv = {}; ds.forEach(nv => { demKv[nv.khu_vuc || ''] = (demKv[nv.khu_vuc || ''] || 0) + 1; });
  for (const nv of ds) {
    const k = nv.khu_vuc || '';
    if (k !== kv) { kv = k; html += `<div class="nsq-nhom bam mn-nhom-chon" data-kv="${_mnaEscAttr(k)}" onclick="mnaChonNhom(this.dataset.kv)" title="Chọn cả khu vực"><i class="mn-o-tich">${mnIc('tich')}</i>${escHtml(_mnaKvNgan(k) || 'Chưa rõ khu vực')}<span>${_mnaSo(demKv[k])} người</span></div>`; }
    const ma = _mnaEscAttr(nv.ma_nv), a = nhac(nv), t = nv.so_lan_nhac_auto || 0, ch = nv.ten_ch || nv.ma_ch || '';
    html += `
      <div class="nsq-dong bam mn-nguoi ${selected.has(nv.ma_nv) ? 'selected' : ''}" data-ma-nv="${ma}" data-kv="${_mnaEscAttr(k)}" onclick="mnaToggleSelect('${ma}')">
        <i class="mn-o-tich">${mnIc('tich')}</i>
        ${_mnaNguoi(nv.ten_nv || nv.ma_nv, escHtml(nv.ma_nv) + '<span class="mn-dt"> · ' + escHtml(ch) + '</span>')}
        <span class="mn-mt">${escHtml(ch)}</span>
        <span class="giua mn-c-bql">${a > 0 ? `<em class="nsh-nhan-tt ${a >= 3 ? 'loi' : 'cho'}"><i class="mn-dt">Nhắc</i>${a} lần</em>` : '<em class="nsq-phu mn-mt">–</em>'}</span>
        <span class="giua mn-mt nsq-phu">${t > 0 ? t + ' lần' : '–'}</span>
        <div class="nsq-viec mn-mt"><button type="button" class="nsq-nut" onclick="event.stopPropagation();mnaNhacBulk(['${ma}'])">${mnIc('chuong')}Nhắc</button></div>
      </div>`;
  }
  html += `</div>
    <div class="nsq-loat mn-loat" id="mna-cg-fab" style="display:none"><span>Đã chọn <b id="mna-cg-count">0</b><i class="mn-mt"> người</i></span>
      <button type="button" class="nsq-nut" onclick="mnaClearSelect()">Bỏ chọn</button>
      <button type="button" class="nsq-nut" id="mna-cg-gui" onclick="mnaNhacBulk()">${mnIc('chuong')}Gửi cảnh báo</button></div>`;
  _mnaDatNoiDung(html, 'chuagui');
  mnaUpdateSelectUI();
}
function mnaLocNhac(k) { MUANON_ADMIN.cgLoc = MUANON_ADMIN.cgLoc === k ? 'all' : k; _mnaVeChuaGui(); }

function mnaToggleSelect(maNv) {
  const set = MUANON_ADMIN.selectedNV;
  if (set.has(maNv)) set.delete(maNv); else set.add(maNv);
  mnaUpdateSelectUI();
}
function _mnaDongNv(kv) { return [].filter.call(document.querySelectorAll('.mn-nguoi[data-ma-nv]'), el => kv == null || el.dataset.kv === kv); }
function mnaSelectAll() { _mnaDongNv().forEach(el => MUANON_ADMIN.selectedNV.add(el.dataset.maNv)); mnaUpdateSelectUI(); }
function mnaChonNhom(kv) {   // [v19.5] bấm tên khu vực = chọn / bỏ cả khu vực
  const ds = _mnaDongNv(kv).map(el => el.dataset.maNv), set = MUANON_ADMIN.selectedNV, het = ds.every(m => set.has(m));
  ds.forEach(m => { if (het) set.delete(m); else set.add(m); });
  mnaUpdateSelectUI();
}
function mnaClearSelect() { MUANON_ADMIN.selectedNV.clear(); mnaUpdateSelectUI(); }

function mnaUpdateSelectUI() {
  const set = MUANON_ADMIN.selectedNV, n = set.size;
  _mnaDongNv().forEach(el => el.classList.toggle('selected', set.has(el.dataset.maNv)));
  document.querySelectorAll('.mn-nhom-chon').forEach(g => g.classList.toggle('selected', _mnaDongNv(g.dataset.kv).every(el => set.has(el.dataset.maNv))));
  const c = document.getElementById('mna-cg-count'); if (c) c.textContent = _mnaSo(n);
  const fab = document.getElementById('mna-cg-fab'); if (fab) fab.style.display = n > 0 ? '' : 'none';
}

async function mnaNhacBulk(ds) {
  const list = ds || [...MUANON_ADMIN.selectedNV];
  if (list.length === 0) return;
  if (!await appConfirm('Gửi cảnh báo cho ' + list.length + ' nhân viên chưa gửi mẫu nón?\n\nMỗi người nhận một thông báo trong app và số lần BQL nhắc tăng thêm 1.', { title:'Gửi cảnh báo', okLabel:'Gửi' })) return;

  const nut = document.getElementById('mna-cg-gui'), chuCu = nut ? nut.innerHTML : '';
  if (nut) { nut.disabled = true; nut.textContent = 'Đang gửi...'; }
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_nhac_hangloat', {
      p_ma_admin: SESSION.ma,
      p_tuan_id: MUANON_ADMIN.tuanId,
      p_ma_nv_list: list
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi');
    nsToast('Đã nhắc ' + (data.so_nguoi_nhac != null ? data.so_nguoi_nhac : list.length) + ' người', 'ok');
    list.forEach(m => MUANON_ADMIN.selectedNV.delete(m));
    mnaLoadChuaGui();
  } catch (err) {
    showToast('Lỗi: ' + err.message, 'err');
    if (nut) { nut.disabled = false; nut.innerHTML = chuCu; }   // [v19] trả lại chữ trên nút khi lỗi
  }
}

// ════════════════════════════════════════════════════════════════════════════
// TAB: TUÂN THỦ — 12 tuần gần nhất, mỗi nhân viên một dòng
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadCompliance() {
  const lan = _mnaBatDau('compliance');
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_compliance', { p_ma_admin: SESSION.ma, p_so_tuan: 12 });
    if (lan !== _mnaLan) return;
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi');
    MUANON_ADMIN.cplData = data.data || [];
    mnaRenderCompliance();
  } catch (err) {
    if (lan === _mnaLan) _mnaBaoLoi(err, 'compliance', 'mnaLoadCompliance()');
  }
}

function mnaRenderCompliance() {
  const A = MUANON_ADMIN, q = A.cplTim.trim();
  const pct = c => c.ti_le_co_gui_pct || 0, chua = c => c.so_tuan_khong_gui === c.tong_tuan;
  const nhom = { all: () => true, good: c => !chua(c) && pct(c) >= 80, mid: c => !chua(c) && pct(c) >= 40 && pct(c) < 80, low: c => !chua(c) && pct(c) < 40, never: chua };
  const loc = A.cplData.filter(c => (!A.cplKv || c.khu_vuc === A.cplKv) && (!q || [c.ma_nv, c.ten_nv, c.ma_ch, c.ten_ch, c.khu_vuc].join(' ').nsCo(q)));
  const gt = { ten: c => c.ten_nv || '', ch: c => c.ten_ch || c.ma_ch || '', kv: c => _mnaKvNgan(c.khu_vuc), dung: c => c.so_tuan_dung_han, tre: c => c.so_tuan_tre, khong: c => c.so_tuan_khong_gui, pct };
  const s = gt[A.sap.cpl.k] ? A.sap.cpl : { k: 'pct', giam: false };
  const list = _mnaXep(loc.filter(nhom[A.cplFilter] || nhom.all), gt[s.k], s.giam, gt.ten);

  const o = (k, ten, phu, mau) => { const n = loc.filter(nhom[k]).length; return `<button type="button" class="${A.cplFilter === k ? 'on' : ''}" aria-pressed="${A.cplFilter === k}" onclick="mnaSetCplFilter('${k}')"><span>${ten}</span><b class="${n ? mau : ''}">${_mnaSo(n)}</b><small>${phu}${k !== 'all' && loc.length ? ' · ' + _mnaLe(n * 100 / loc.length) + '%' : ''}</small></button>`; };
  let html = '<div class="nsq-so-dai mn-so-5">' + o('all', 'Nhân viên', '12 tuần gần nhất', '') + o('good', 'Gửi đều', 'từ 80%', 'mn-xanh') + o('mid', 'Gửi vừa', '40–79%', 'mn-cam') +
    o('low', 'Gửi ít', 'dưới 40%', 'mn-do') + o('never', 'Chưa từng gửi', '0 tuần', 'mn-do') + '</div>';

  const kvs = [...new Set(A.cplData.map(c => c.khu_vuc).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  html += `<div class="nsq-cu mn-cu-tt">
      <input type="search" class="nsh-o tim" data-giu="cpl" aria-label="Tìm" placeholder="Tên, cửa hàng" value="${_mnaEscAttr(A.cplTim)}" oninput="mnaFilterCompliance(this.value)"/>
      ${kvs.length > 1 ? `<select class="nsh-o${A.cplKv ? ' on' : ''}" aria-label="Khu vực" onchange="mnaCplKv(this.value)"><option value="">Mọi khu vực</option>${kvs.map(k => `<option value="${_mnaEscAttr(k)}"${k === A.cplKv ? ' selected' : ''}>${escHtml(_mnaKvNgan(k))}</option>`).join('')}</select>` : ''}
      ${_mnaOSap('cpl', [['pct', 0, 'Gửi ít nhất trước'], ['pct', 1, 'Gửi đều nhất trước'], ['tre', 1, 'Trễ nhiều nhất'], ['ten', 0, 'Tên A → Z']])}
      <span class="nsq-dem"><b>${_mnaSo(list.length)}</b> nhân viên</span></div>`;

  if (!list.length) { _mnaDatNoiDung(html + mnTrong('nguoi', 'Không có nhân viên phù hợp'), 'compliance'); return; }

  html += `<div class="nsq-ds mn-bang-tt" style="--cot:minmax(0,1.7fr) minmax(0,1.4fr) minmax(0,.8fr) 88px 66px 94px 176px"><div class="nsq-dau">${_mnaCot('cpl', 'ten', 'Nhân viên')}${_mnaCot('cpl', 'ch', 'Cửa hàng')}${_mnaCot('cpl', 'kv', 'Khu vực')}${_mnaCot('cpl', 'dung', 'Đúng hạn', 'giua')}${_mnaCot('cpl', 'tre', 'Trễ', 'giua')}${_mnaCot('cpl', 'khong', 'Không gửi', 'giua')}${_mnaCot('cpl', 'pct', 'Tuần có gửi')}</div>`;
  for (const c of list) {
    const p = pct(c), ch = c.ten_ch || c.ma_ch || '';
    const so = (v, ten, mau) => `<span class="nsq-so giua mn-c-tt ${v ? mau : 'mn-mo-so'}">${v || 0}<small class="mn-dt"> ${ten}</small></span>`;
    html += `<div class="nsq-dong">${_mnaNguoi(c.ten_nv || c.ma_nv, escHtml(c.ma_nv) + '<span class="mn-dt"> · ' + escHtml(ch) + '</span>')}
        <span class="mn-mt">${escHtml(ch)}</span><span class="mn-mt">${escHtml(_mnaKvNgan(c.khu_vuc))}</span>
        ${so(c.so_tuan_dung_han, 'đúng hạn', '')}${so(c.so_tuan_tre, 'trễ', 'mn-cam')}${so(c.so_tuan_khong_gui, 'không gửi', '')}
        ${_mnaThanhTyLe(p, p >= 80 ? 'dat' : p >= 40 ? 'cho' : 'loi')}</div>`;
  }
  _mnaDatNoiDung(html + '</div>', 'compliance');
}

function mnaSetCplFilter(mode) { MUANON_ADMIN.cplFilter = MUANON_ADMIN.cplFilter === mode ? 'all' : mode; mnaRenderCompliance(); }
function mnaCplKv(v) { MUANON_ADMIN.cplKv = v || ''; mnaRenderCompliance(); }
function mnaFilterCompliance(q) { MUANON_ADMIN.cplTim = q || ''; clearTimeout(_mnaSearchTimer); _mnaSearchTimer = setTimeout(mnaRenderCompliance, 180); }

// ════════════════════════════════════════════════════════════════════════════
// [v11.3] TAB TIMELINE — bài gửi mới nhất trước, gom theo ngày
// ════════════════════════════════════════════════════════════════════════════
async function mnaLoadTimeline() {
  if (!SESSION || !SESSION.ma) return;
  const tr = _mnaGetTimeRange(), lan = _mnaBatDau('timeline');
  _mnaLoadFacets();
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
    if (lan !== _mnaLan) return;
    if (error) throw error;
    if (!data || !data.ok) throw new Error((data && data.message) || 'Lỗi tải timeline');
    MUANON_ADMIN.timelineData = data.data || [];
    MUANON_ADMIN.timelineTotal = data.total || 0;
    mnaRenderTimeline();
  } catch (err) {
    if (lan === _mnaLan) _mnaBaoLoi(err, 'timeline', 'mnaLoadTimeline()');
  }
}

function _mnaNgayChu(iso) {
  const d = new Date(iso); if (isNaN(d)) return 'Chưa rõ ngày';
  const p = n => String(n).padStart(2, '0');
  return ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][d.getDay()] + ', ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
}

function mnaRenderTimeline() {
  const A = MUANON_ADMIN, data = A.timelineData, total = A.timelineTotal;
  let html = `<div class="nsq-cu">${_mnaOTim('Tên, cửa hàng')}${_mnaChonLoc('timeline')}<span class="nsq-dem"><b>${_mnaSo(total)}</b> bài gửi</span></div>` + _mnaRenderActiveFilters('timeline');

  if (!data.length) {
    _mnaDatNoiDung(html + mnTrong('baidang', _mnaDemLoc('timeline') ? 'Không có bài gửi phù hợp bộ lọc' : 'Chưa có bài gửi nào trong tuần này'), 'timeline');
    return;
  }

  html += `<div class="nsq-ds mn-bang-bai" style="--cot:minmax(0,1fr) minmax(0,1fr) 262px minmax(0,1.25fr) 56px 88px"><div class="nsq-dau"><span>Nhân viên</span><span>Cửa hàng</span><span>Ảnh</span><span>Ghi chú</span><span class="giua">Giờ gửi</span><span class="giua">Tình trạng</span></div>`;
  let ngay = null;
  const dem = {}; data.forEach(bg => { const k = _mnaNgayChu(bg.ngay_gui); dem[k] = (dem[k] || 0) + 1; });
  data.forEach((bg, idx) => {
    const k = _mnaNgayChu(bg.ngay_gui), ds = bg.anh_list || [], gio = bg.ngay_gui ? _mnaFmtDateTime(bg.ngay_gui).slice(-5) : '';
    if (k !== ngay) { ngay = k; html += `<div class="nsq-nhom">${k}<span>${dem[k]} bài</span></div>`; }
    html += mnDongBai({
      ten: bg.ten_nv || bg.ma_nv || '', ma: bg.ma_nv || '', ch: bg.ten_ch || bg.ma_ch || '', kv: _mnaKvNgan(bg.khu_vuc), gio, gioDu: bg.ngay_gui ? _mnaFmtDateTime(bg.ngay_gui) : '',
      moTa: bg.mo_ta, loai: mnDemLoai(ds, mnaTagLabel), anh: mnDaiAnh(ds, ai => `mnaOpenTimelineLightbox(${idx}, ${ai})`), dung: bg.dung_han
    });
  });
  html += '</div>';

  if (total > A.timelineLimit) {
    const cur = Math.floor(A.timelineOffset / A.timelineLimit) + 1, maxP = Math.ceil(total / A.timelineLimit);
    html += `<div class="mn-chan"><button type="button" class="nsq-nut" ${cur === 1 ? 'disabled' : ''} onclick="mnaTimelinePage(-1)">${mnIc('trai')}Trước</button><span>Trang <b>${cur}</b> / ${maxP}</span><button type="button" class="nsq-nut" ${cur >= maxP ? 'disabled' : ''} onclick="mnaTimelinePage(1)">Tiếp${mnIc('phai')}</button></div>`;
  }
  _mnaDatNoiDung(html, 'timeline');
}

async function mnaTimelinePage(dir) {
  MUANON_ADMIN.timelineOffset = Math.max(0, MUANON_ADMIN.timelineOffset + dir * MUANON_ADMIN.timelineLimit);
  await mnaLoadTimeline();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function mnaOpenTimelineLightbox(bgIdx, anhIdx) {
  // [v11.8] Nối toàn bộ ảnh đang hiện để vuốt liền sang bài kế tiếp
  const items = []; let bd = 0;
  MUANON_ADMIN.timelineData.forEach((bg, bi) => (bg.anh_list || []).forEach((a, ai) => {
    if (bi === bgIdx && ai === anhIdx) bd = items.length;
    items.push({ anh_id: a.anh_id, url: a.url, url_full: a.url_full || a.url, tag: a.tag, is_fav: !!a.is_fav,
      ten_nv: bg.ten_nv, ma_nv: bg.ma_nv, ma_ch: bg.ma_ch, ten_ch: bg.ten_ch, khu_vuc: bg.khu_vuc, ngay_gui: bg.ngay_gui, tuan_code: bg.tuan_code });
  }));
  mnaOpenLightbox(bd, items);
}

// ════════════════════════════════════════════════════════════════════════════
// [v11.3] HỘP BỘ LỌC (điện thoại) — [v19.5] chỉ bày nhóm lọc mà tab đang mở dùng được
// ════════════════════════════════════════════════════════════════════════════
function mnaOpenFilterSheet() {
  const old = document.getElementById('mna-filter-sheet');
  if (old) old.remove();

  const f = MUANON_ADMIN.filters;
  const tr = MUANON_ADMIN.timeRange;
  const chip = (khoa, gt, ten) => `<button type="button" class="nsh-chip ${(f[khoa] || null) === gt ? 'active' : ''}" data-fs-key="${khoa}" data-fs-val="${gt === null ? '__null__' : _mnaEscAttr(gt)}" onclick="mnaFilterSheetSet('${khoa}', ${gt === null ? 'null' : 'this.dataset.fsVal'})">${escHtml(ten)}</button>`;
  const chipTg = (ma, ten) => `<button type="button" class="nsh-chip ${tr.mode === ma ? 'active' : ''}" data-fs-tg="${ma}" onclick="mnaSetTimeRange('${ma}')">${ten}</button>`;
  const nhom = (ten, chips, them) => `<div class="mn-loc-nhom"><span class="nsh-nhan">${ten}</span><div class="mn-chip-xuong">${chips}</div>${them || ''}</div>`;

  const co = MNA_LOC[MUANON_ADMIN.currentTab] || [];
  const dsKv = [...new Set((MUANON_ADMIN.facets.regions || []).concat(f.kv || []))].sort((a, b) => a.localeCompare(b, 'vi'));

  const overlay = document.createElement('div');
  overlay.id = 'mna-filter-sheet';
  overlay.className = 'nsh-nen mn-nen';
  overlay.onclick = e => { if (e.target === overlay) mnaCloseFilterSheet(); };
  overlay.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-modal="true">
      <div class="nsh-hop-dau"><h3>Bộ lọc</h3><button type="button" class="nsh-icon" onclick="mnaCloseFilterSheet()" aria-label="Đóng">${mnIc('x')}</button></div>
      <div class="nsh-hop-than">
        ${!co.includes('tt') ? '' : nhom('Trạng thái gửi', chip('trang_thai', null, 'Tất cả') + chip('trang_thai', 'DUNG_HAN', 'Đúng hạn') + chip('trang_thai', 'TRE', 'Trễ'))}
        ${!co.includes('tg') ? '' : nhom('Khoảng thời gian gửi', chipTg('all', 'Tất cả') + chipTg('today', 'Hôm nay') + chipTg('week', 'Tuần này') + chipTg('month', 'Tháng này') + chipTg('custom', 'Tuỳ chọn'), `
          <div class="mn-2o" id="mna-fs-date-row" style="${tr.mode === 'custom' ? '' : 'display:none'}">
            <div class="nsh-truong"><label>Từ ngày</label><input type="date" class="nsh-o" value="${tr.from_date || ''}" onchange="mnaSetCustomDate('from', this.value)"/></div>
            <div class="nsh-truong"><label>Đến ngày</label><input type="date" class="nsh-o" value="${tr.to_date || ''}" onchange="mnaSetCustomDate('to', this.value)"/></div>
          </div>`)}
        ${co.includes('kv') && dsKv.length ? nhom('Khu vực', chip('kv', null, 'Tất cả') + dsKv.map(kv => chip('kv', kv, _mnaKvNgan(kv))).join('')) : ''}
        ${!co.includes('tag') ? '' : nhom('Loại nón', chip('tag', null, 'Tất cả') + MUANON_TAGS_ADMIN.map(t => chip('tag', t.code, t.label)).join(''))}
      </div>
      <div class="nsh-hop-chan">
        <button type="button" class="nsh-nut phu" onclick="mnaClearAllFilters()">Xóa lọc</button>
        <button type="button" class="nsh-nut" onclick="mnaCloseFilterSheet()">Xem kết quả</button>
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
  if (key === 'kv') MUANON_ADMIN.filters.ch = null;
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  // Update active state trong sheet (KHÔNG destroy+rebuild → tránh giật)
  _mnaUpdateFilterSheetActive();
  _mnaTaiTab(MUANON_ADMIN.currentTab);   // tải lại phía dưới, hộp lọc vẫn mở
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

function mnaSetTimeRange(mode, tuO) {
  if (!tuO && MUANON_ADMIN.timeRange.mode === mode) mode = 'all';
  MUANON_ADMIN.timeRange.mode = mode;
  MUANON_ADMIN.galleryOffset = 0;
  MUANON_ADMIN.timelineOffset = 0;
  // Update sheet UI in-place if open
  const dateRow = document.getElementById('mna-fs-date-row');
  if (dateRow) dateRow.style.display = (mode === 'custom') ? '' : 'none';
  _mnaDongBoChipTg();
  if (MUANON_ADMIN.currentTab === 'timeline') mnaLoadTimeline();
}

// [v19] Chip khoảng thời gian trong hộp lọc luôn khớp giá trị đang chọn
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
  _mnaTaiTab(MUANON_ADMIN.currentTab);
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

// Chọn ảnh chỉ đổi lớp trên vùng nội dung, không vẽ lại lưới. Thanh .nsq-loat nằm TRONG trang → rời trang là ẩn theo.
function mnaToggleSelectMode() {
  if (MUANON_ADMIN.selectMode) { _mnaThoatChon(); return; }
  MUANON_ADMIN.selectMode = true;
  _mnaSyncMultiBar();
}
function _mnaThoatChon() {
  MUANON_ADMIN.selectMode = false;
  MUANON_ADMIN.selectedAnh.clear();
  _mnaTichCuoi = -1;
  document.querySelectorAll('#muanon-admin-content .mn-the.selected').forEach(el => el.classList.remove('selected'));
  _mnaSyncMultiBar();
}

function _mnaSyncMultiBar() {
  const A = MUANON_ADMIN, n = A.selectedAnh.size, vung = document.getElementById('muanon-admin-content');
  if (vung) vung.classList.toggle('sel-mode', A.selectMode);
  let bar = document.getElementById('mna-multi-bar');
  if (!A.selectMode) { if (bar) bar.style.display = 'none'; return; }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'mna-multi-bar';
    bar.className = 'nsq-loat mn-loat anh';
    (document.getElementById('page-muanon-admin') || document.body).appendChild(bar);
  }
  const ky = (n ? 1 : 0) + '|' + (A.currentAlbumId || '') + '|' + _mnaPc();
  if (bar.dataset.ky !== ky) {   // chỉ dựng lại khi đổi kiểu thanh; thường chỉ đổi con số
    bar.dataset.ky = ky;
    const nut = (lenh, ic, ten, lop) => `<button type="button" class="nsq-nut ${lop || ''}" onclick="${lenh}" title="${ten}" aria-label="${ten}"${n ? '' : ' disabled'}>${mnIc(ic)}<span>${ten}</span></button>`;
    bar.innerHTML = `<span class="mn-loat-so"></span>
      <button type="button" class="nsq-nut mn-loat-het" onclick="mnaSelectAllGallery()">Chọn hết</button>
      <div class="mn-loat-viec">` +
      nut('mnaBulkFav()', 'tim', 'Yêu thích') +
      nut('mnaOpenAlbumSheet()', 'thumuc', 'Bộ sưu tập') +
      nut('mnaBulkDownload()', 'tai', 'Tải về') +
      nut('mnaBulkShare()', 'chia', _mnaPc() ? 'Chép link' : 'Chia sẻ') +
      (A.currentAlbumId ? nut('mnaBulkRemoveFromAlbum()', 'x', 'Bỏ khỏi bộ') : '') +
      nut('mnaBulkDelete()', 'xoa', 'Xóa', 'do') +
      `</div><button type="button" class="nsq-nut hinh mn-loat-x" onclick="mnaToggleSelectMode()" title="Thoát chọn" aria-label="Thoát chọn">${mnIc('x')}</button>`;
  }
  bar.querySelector('.mn-loat-so').innerHTML = n ? 'Đã chọn <b>' + _mnaSo(n) + '</b> ảnh' : 'Chạm vào ảnh để chọn';
  bar.style.display = '';
}

function mnaSelectAllGallery() {
  MUANON_ADMIN.galleryData.forEach(a => MUANON_ADMIN.selectedAnh.add(a.anh_id));
  document.querySelectorAll('#muanon-admin-content .mn-gallery .mn-the').forEach(el => el.classList.add('selected'));
  _mnaSyncMultiBar();
}

// ─── Bulk actions ───────────────────────────────────────────────────────────
async function mnaBulkFav() {
  // [v19.5] Máy chủ chỉ có lệnh ĐẢO trạng thái → bỏ qua ảnh đã yêu thích sẵn, nếu không sẽ bị bỏ tim
  const chon = MUANON_ADMIN.galleryData.filter(a => MUANON_ADMIN.selectedAnh.has(a.anh_id)), ids = chon.filter(a => !a.is_fav).map(a => a.anh_id);
  if (!chon.length) return;
  if (!ids.length) { nsToast(chon.length + ' ảnh này đã có trong mục Yêu thích', 'info'); return; }
  _mnaThoatChon();   // cất thanh ngay → không bấm trúng lần hai làm bỏ tim
  let ok = 0;
  for (let i = 0; i < ids.length; i += 5) {
    await Promise.all(ids.slice(i, i + 5).map(id => _mnaDoiTim(id).then(co => { if (co) ok++; }).catch(() => {})));
  }
  nsToast(ok < ids.length ? 'Đã yêu thích ' + ok + '/' + ids.length + ' ảnh, phần còn lại bị lỗi' : 'Đã thêm ' + ok + ' ảnh vào Yêu thích', ok < ids.length ? 'warn' : 'ok');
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
  const a = MUANON_ADMIN.xemDs[idx];
  if (!a) return;
  const url = a.url_full || a.url;
  if (!url) return;
  const filename = 'NS_' + (a.ma_nv || '') + '_' + (a.anh_id || '') + '.jpg';
  const ok = await _mnaDownloadFile(url, filename);
  nsToast(ok ? 'Đã tải ảnh về máy' : 'Đã mở ảnh ở thẻ mới, bấm giữ để lưu', ok ? 'ok' : 'info');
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
    nsToast('Đã xóa ' + (data.so_xoa || ids.length) + ' ảnh', 'ok');
    _mnaThoatChon();
    _mnaTaiTab(MUANON_ADMIN.currentTab);
  } catch (err) {
    showToast('Lỗi: ' + (err.message || 'network'), 'err');
  }
}

// [v11.10] Xóa 1 ảnh trong lightbox
async function mnaLightboxDelete() {
  const idx = MUANON_ADMIN.lightboxIdx;
  if (idx < 0) return;
  const a = MUANON_ADMIN.xemDs[idx];
  if (!a || !a.anh_id) return;
  if (!await appConfirm('Xóa ảnh này?\n\nẢnh sẽ bị xóa vĩnh viễn khỏi hệ thống.', { title:'Xóa ảnh', okLabel:'Xóa', danger:true })) return;
  try {
    const { data, error } = await supa.rpc('fn_muanon_admin_xoa_anh', {
      p_ma_admin: SESSION.ma, p_anh_ids: [a.anh_id]
    });
    if (error) throw error;
    if (!data || !data.ok) throw new Error(data && data.message || 'Lỗi');
    nsToast('Đã xóa ảnh', 'ok');
    const A = MUANON_ADMIN, ds = A.xemDs;
    ds.splice(idx, 1);
    A._xaDoi = true;   // đóng khung ảnh → tải lại danh sách phía sau
    A.lightboxIdx = Math.min(idx, ds.length - 1);
    if (!ds.length) mnaCloseLightbox(); else mnaRenderLightbox();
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

  // Điện thoại: bảng chia sẻ của máy · máy tính: chép liên kết
  if (navigator.share && !_mnaPc()) {
    try {
      await navigator.share({
        title: 'Ảnh mẫu nón Nón Sơn',
        text: items.length + ' ảnh mẫu nón\n' + urls.join('\n')   // [v19.5] đủ liên kết của mọi ảnh đã chọn, trước chỉ gửi ảnh đầu
      });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }

  // Fallback: copy URLs vào clipboard
  try {
    await navigator.clipboard.writeText(urls.join('\n'));
    nsToast('Đã chép ' + urls.length + ' liên kết ảnh', 'ok');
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

  if (!document.getElementById('page-muanon-admin').classList.contains('active')) return;   // [v19.5] đã rời trang trong lúc tải → không bật hộp ở trang khác
  const old = document.getElementById('mna-album-sheet');
  if (old) old.remove();

  const overlay = document.createElement('div');
  overlay.id = 'mna-album-sheet';
  overlay.className = 'nsh-nen mn-nen';
  overlay.onclick = e => { if (e.target === overlay) mnaCloseAlbumSheet(); };

  const isMulti = MUANON_ADMIN.selectMode && MUANON_ADMIN.selectedAnh.size > 0;
  const albumsHtml = MUANON_ADMIN.albums.length > 0
    ? '<div class="mn-luoi mn-album">' + MUANON_ADMIN.albums.map(al => `
        <div class="mn-the bam" onclick="${isMulti ? 'mnaAddSelToAlbum(' + al.id + ')' : 'mnaOpenAlbum(' + al.id + ', ' + _mnaEscAttr(JSON.stringify(al.ten)) + ')'}">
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
    nsToast('Đã thêm ' + (data.so_anh_them || ids.length) + ' ảnh vào bộ sưu tập', 'ok');
    mnaCloseAlbumSheet();
    _mnaThoatChon();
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
  mnaSwitchTab('gallery');
}

function mnaExitAlbum() {
  MUANON_ADMIN.currentAlbumId = null;
  MUANON_ADMIN.currentAlbumName = null;
  MUANON_ADMIN.galleryOffset = 0;
  mnaSwitchTab('gallery');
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
  if (!await appConfirm('Xóa bộ sưu tập "' + MUANON_ADMIN.currentAlbumName + '"?\n\nẢnh gốc vẫn còn.', { title:'Xóa bộ sưu tập', okLabel:'Xóa', danger:true })) return;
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
    nsToast('Đã bỏ ' + (data.so_anh_xoa || ids.length) + ' ảnh khỏi bộ sưu tập', 'ok');
    _mnaThoatChon();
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

// ─── Tải tab Nhóm AI (stats + ảnh đã sắp xếp theo cụm) ───────────────────────
async function mnaLoadCluster() {
  const lan = _mnaBatDau('nhom');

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
    if (lan !== _mnaLan) return;   // [v19] đã sang tab khác hoặc đổi bộ lọc
    if (stRes.error) throw stRes.error;
    if (imRes.error) throw imRes.error;
    MUANON_ADMIN.aiStats = (stRes.data && stRes.data.ok) ? stRes.data : { tong: 0, da_phan_tich: 0, con_lai: 0 };
    const imgs = (imRes.data && imRes.data.ok) ? (imRes.data.data || []) : [];
    const favSet = await _mnaEnsureFavSet();
    imgs.forEach(a => { a.is_fav = favSet.has(a.anh_id); });
    if (lan !== _mnaLan) return;
    MUANON_ADMIN.aiImages = imgs;
    MUANON_ADMIN.galleryData = imgs;   // dùng chung xem ảnh lớn, chọn nhiều
    MUANON_ADMIN.galleryTotal = imgs.length;
    mnaRenderCluster();
  } catch (err) {
    if (lan === _mnaLan) _mnaBaoLoi(err, 'nhom', 'mnaLoadCluster()');
  }
}

// ─── Một hàng công cụ + dải tiến độ AI + các nhóm theo loại nón ───
function mnaRenderCluster() {
  const A = MUANON_ADMIN, stats = A.aiStats || { tong: 0, da_phan_tich: 0, con_lai: 0 }, imgs = A.aiImages || [];
  const pct = stats.tong > 0 ? Math.round(stats.da_phan_tich * 100 / stats.tong) : 0;
  let html = `<div class="nsq-cu mn-cu-anh">${_mnaFacetFilterInputHtml()}${_mnaChonLoc('nhom')}
      <div class="mn-cu-phai day"><span class="nsq-dem"><b>${_mnaSo(imgs.length)}</b> ảnh</span>${_mnaCoAnh()}<button type="button" class="nsq-nut mn-dt" onclick="mnaToggleSelectMode()">${mnIc('chon')}Chọn</button></div></div>` +
    _mnaRenderActiveFilters('nhom') + `
    <div class="mn-ai-the" id="mna-ai-stat">
      <span>AI đã xem <b id="mna-ai-done">${_mnaSo(stats.da_phan_tich)}</b> / ${_mnaSo(stats.tong)} ảnh</span>
      <i class="mn-thanh-so"><i id="mna-ai-fill" style="width:${pct}%"></i></i>
      <div class="mn-ai-nut" id="mna-ai-foot">${_mnaAnalyzeBtnHtml(stats, !!A.aiAnalyzing)}</div>
    </div>`;

  if (!imgs.length) {
    html += stats.da_phan_tich === 0
      ? (stats.tong === 0 ? mnTrong('anh', 'Chưa có ảnh nào được gửi') : mnTrong('anh', 'AI chưa xem ảnh nào', 'Bấm "Phân tích" để bắt đầu.'))
      : mnTrong('anh', 'Không có ảnh phù hợp');
    _mnaDatNoiDung(html, 'nhom');
    _mnaSyncMultiBar();
    return;
  }

  const dem = {}; imgs.forEach(a => { dem[a.tag || ''] = (dem[a.tag || ''] || 0) + 1; });
  let cur = null;
  imgs.forEach((a, idx) => {
    const k = a.tag || '';
    if (k !== cur) {
      html += (cur === null ? '' : '</div>') + `<div class="nsh-muc mn-muc-ai"><span class="nsh-muc-ten">${escHtml(_mnaTagLabelSafe(a.tag))} <small>${_mnaSo(a.tag_total || dem[k])} ảnh</small></span></div><div class="mn-luoi mn-gallery mn-ai" ${_mnaLuoiStyle()}>`;
      cur = k;
    }
    html += _mnaOAnh(a, idx);
  });
  if (_mnaDatNoiDung(html + '</div>', 'nhom')) _mnaSetupDragSelect();
  _mnaSyncMultiBar();
}

// Nút phân tích / dừng (trong thẻ stat)
function _mnaAnalyzeBtnHtml(stats, analyzing) {
  if (analyzing) {
    return '<span class="mn-ai-chay" id="mna-ai-running">Đang phân tích…</span>'
         + '<button type="button" class="nsq-nut do" onclick="mnaStopAnalyze()">Dừng</button>';
  }
  if (stats.con_lai > 0) {
    return '<button type="button" class="nsq-nut chinh" onclick="mnaAIAnalyze()">Phân tích ' + _mnaSo(stats.con_lai) + ' ảnh còn lại</button>';
  }
  return '<span class="nsh-nhan-tt dat">' + mnIc('tich') + 'Đã xem hết</span>';
}

// ─── Vòng phân tích AI theo lô ───────────────────────────────────────────────
async function mnaAIAnalyze() {
  if (MUANON_ADMIN.aiAnalyzing) return;
  MUANON_ADMIN.aiAnalyzing = true;
  MUANON_ADMIN._aiStop = false;
  const tuanId = null;   // phân tích TẤT CẢ ảnh chưa phân tích (mọi tuần), không theo bộ lọc xem
  let saved = 0, errs = 0;
  if (MUANON_ADMIN.currentTab === 'nhom') mnaRenderCluster();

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
    nsToast('Đã phân tích ' + saved + ' ảnh' + (errs ? ' · ' + errs + ' lỗi' : ''), errs ? 'err' : 'ok');
  } catch (err) {
    showToast('Lỗi AI: ' + (err.message || 'network'), 'err');
  } finally {
    MUANON_ADMIN.aiAnalyzing = false;
    MUANON_ADMIN._aiStop = false;
    if (MUANON_ADMIN.currentTab === 'nhom') mnaLoadCluster();   // [v19.5] đang xem tab khác thì không kéo dữ liệu nhóm AI vào
  }
}

function mnaStopAnalyze() {
  MUANON_ADMIN._aiStop = true;
  nsToast('Sẽ dừng sau lô đang chạy', 'info');
}

// Cập nhật thanh tiến độ khi đang chạy (không render lại cả tab)
function _mnaUpdateAnalyzeUI(saved, errs) {
  const stats = MUANON_ADMIN.aiStats || {};
  const pct = stats.tong > 0 ? Math.round(stats.da_phan_tich * 100 / stats.tong) : 0;
  const doneEl = document.getElementById('mna-ai-done');
  const fillEl = document.getElementById('mna-ai-fill');
  const runEl  = document.getElementById('mna-ai-running');
  if (doneEl) doneEl.textContent = _mnaSo(stats.da_phan_tich);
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

// ─── Hàm gọi từ nút trong HTML ───
Object.assign(window, {
  moPageMuanonAdmin, mnaReload, mnaSwitchTab, mnaToggleTuanPanel, mnaChonTuan, mnaToggleTuan, mnaToggleAllTuan, mnaApplyTuan,
  mnaSetFilter, mnaLocKv, mnaDebounceSearch, mnaFacetInput, mnaFacetEnter, mnaFacetPickEl, mnaClearAllFilters,
  mnaOpenFilterSheet, mnaCloseFilterSheet, mnaFilterSheetSet, mnaSetTimeRange, mnaSetCustomDate, mnaTimelinePage,
  mnaSetGroup, mnaTqTim, mnaTqDrillDown, mnaSap, mnaSapChon, mnaSetZoom, mnaSetGalleryLimit, mnaNguon, mnaToggleOnlyFav,
  mnaItemClick, mnaTichAnh, mnaToggleFav, mnaToggleSelectMode, mnaSelectAllGallery, mnaDownloadAll,
  mnaBulkFav, mnaBulkDownload, mnaBulkShare, mnaBulkDelete, mnaBulkRemoveFromAlbum,
  mnaOpenLightbox, mnaOpenTimelineLightbox, mnaCloseLightbox, mnaLightboxNav, mnaXaToi, mnaLightboxToggleFav, mnaLightboxDelete, mnaLightboxDownload,
  mnaOpenAlbumSheet, mnaCloseAlbumSheet, mnaPromptCreateAlbum, mnaAddSelToAlbum, mnaOpenAlbum, mnaExitAlbum, mnaRenameCurrentAlbum, mnaDeleteCurrentAlbum,
  mnaToggleSelect, mnaSelectAll, mnaChonNhom, mnaClearSelect, mnaNhacBulk, mnaLocNhac, mnaSetCplFilter, mnaCplKv, mnaFilterCompliance,
  mnaLoadCluster, mnaAIAnalyze, mnaStopAnalyze
});
