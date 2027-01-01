// ════════════════════════════════════════════════════════════════════════════
//  MODULE: MẪU NÓN HÀNG TUẦN — NV side (Phase 3)
//  Path: js/pages/05-muanon.js
//  Phụ thuộc: supa client, SESSION, showToast, goToPage
// ════════════════════════════════════════════════════════════════════════════

// ─── STATE ──────────────────────────────────────────────────────────────────
let _muanonTuan = null;
let _muanonBaigui = null;
let _muanonAnhList = [];      // [{file?, blob?, dataUrl, url?, tag, width, height, size_bytes, _existed, _uploading}]
let _muanonMoTa = '';
let _muanonHistory = [];
let _muanonLoaded = false;

// [v11.2] State cho Timeline + Gallery
let _muanonTab = 'upload';          // 'upload' | 'timeline' | 'gallery'
let _muanonAllAnh = [];             // flat list ảnh đã gửi (cho gallery)
let _muanonTuanGroups = [];         // grouped theo tuần (cho timeline)
let _muanonGalleryFilter = null;    // null | tag code
let _muanonLightbox = null;         // null | { items, idx }

// ─── TAG DEFINITIONS ────────────────────────────────────────────────────────
const MUANON_TAGS = [
  { code: 'MUBAOHIEM',    label: 'Mũ bảo hiểm',     short: 'BH',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13a9 9 0 0 1 18 0v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><line x1="3" y1="13" x2="21" y2="13"/></svg>' },
  { code: 'NONKETTHUONG', label: 'Nón kết thường',  short: 'Kết',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17c0-5 4-9 8-9s8 4 8 9"/><path d="M2 17h14l4-2"/></svg>' },
  { code: 'NONSNAPBACK',  label: 'Snapback',        short: 'Snap',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 16c0-4 3-8 7-8s7 4 7 8"/><path d="M5 16h14"/><path d="M19 16l3 0"/></svg>' },
  { code: 'NONVANH',      label: 'Nón vành',        short: 'Vành',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15c0-3 2-6 5-6s5 3 5 6"/><line x1="2" y1="15" x2="22" y2="15"/></svg>' },
  { code: 'NONDACBIET',   label: 'Đặc biệt',        short: 'ĐB',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15 9 22 9 17 14 19 21 12 17 5 21 7 14 2 9 9 9"/></svg>' },
  { code: 'NONTREEM',     label: 'Trẻ em',          short: 'TE',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>' },
  { code: 'KHAC',         label: 'Khác',            short: '...',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>' }
];

function muanonTagLabel(code) {
  const t = MUANON_TAGS.find(x => x.code === code);
  return t ? t.label : '';
}
function muanonTagShort(code) {
  const t = MUANON_TAGS.find(x => x.code === code);
  return t ? t.short : '';
}

// ─── [v19] BIỂU TƯỢNG dùng chung cho 2 màn mẫu nón (nhân viên + quản trị) ───
const MN_IC = {
  anh: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  baidang: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  cam: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  chia: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.800 4M15.400 6.500l-6.800 4"/>',
  chon: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  chuong: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.700 21a2 2 0 0 1-3.400 0"/>',
  cong: '<path d="M12 5v14M5 12h14"/>',
  danhsach: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  dongho: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  gui: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
  lich: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  loc: '<path d="M22 3H2l8 9.500V19l4 2v-8.500z"/>',
  luoi: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  nguoi: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.900M16 3.100a4 4 0 0 1 0 7.800"/>',
  phai: '<path d="M9 18l6-6-6-6"/>',
  sua: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.500 2.500a2.100 2.100 0 0 1 3 3L12 15l-4 1 1-4z"/>',
  tai: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
  thumuc: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  tich: '<path d="M20 6L9 17l-5-5"/>',
  tim: '<path d="M20.800 4.600a5.500 5.500 0 0 0-7.800 0L12 5.700l-1.100-1.100a5.500 5.500 0 0 0-7.800 7.800l1.100 1.100L12 21.200l7.800-7.800 1.100-1.100a5.500 5.500 0 0 0-.100-7.700z"/>',
  trai: '<path d="M15 18l-6-6 6-6"/>',
  tre: '<path d="M10.300 3.900L1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z"/><path d="M12 9v4M12 17h.01"/>',
  vitri: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  xoa: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4h6v2"/>',
  xuong: '<path d="M6 9l6 6 6-6"/>'
};
function mnIc(ten) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (MN_IC[ten] || '') + '</svg>';
}
function mnTrong(ic, ten, phu) {
  return '<div class="nsh-the nsh-trong">' + mnIc(ic) + '<b>' + ten + '</b>' + (phu || '') + '</div>';
}

// ─── ENTRY POINT ────────────────────────────────────────────────────────────
async function moPageMuanon() {
  goToPage('muanon');
  if (!_muanonLoaded) {
    await taiMuanonTuan();
    _muanonLoaded = true;
  } else {
    muanonRender();
  }
}

// ─── LOAD DATA ──────────────────────────────────────────────────────────────
async function taiMuanonTuan() {
  if (!SESSION || !SESSION.ma) return;
  const containerEl = document.getElementById('muanon-content');
  if (containerEl && !_muanonTuan) containerEl.innerHTML = '<div class="nsh-trong">Đang tải...</div>';

  try {
    // 1. Tuần OPEN
    const { data: tuanRes, error: tuanErr } = await supa.rpc('fn_muanon_tuan_hien_tai');
    if (tuanErr) throw tuanErr;
    if (!tuanRes || !tuanRes.ok) {
      _muanonTuan = null;
      muanonRender();
      return;
    }
    _muanonTuan = tuanRes;

    // 2. [v11.3] Bài đã gửi tuần này (chỉ để hiện số đếm trên status card)
    //    KHÔNG load ảnh cũ vào form — form luôn empty, mỗi submit là bài mới
    const { data: bgRes, error: bgErr } = await supa.rpc('fn_muanon_my_baigui', { p_ma_nv: SESSION.ma });
    if (bgErr) throw bgErr;

    _muanonAnhList = [];
    _muanonBaigui = null;
    _muanonMoTa = '';

    if (bgRes && bgRes.ok && bgRes.so_bai > 0) {
      // Chỉ lưu meta (số bài, số ảnh tuần) — không lấy ảnh
      _muanonBaigui = { trang_thai: 'SUBMITTED', so_bai: bgRes.so_bai, so_anh: bgRes.so_anh };
    }

    // 3. History 4 tuần (cho lịch sử ngắn ở cuối tab upload)
    const { data: histRes } = await supa.rpc('fn_muanon_my_history', { p_ma_nv: SESSION.ma, p_so_tuan: 4 });
    _muanonHistory = (histRes && histRes.ok && histRes.data) || [];

    // 4. [v11.2] Toàn bộ ảnh + groups theo tuần (cho Timeline + Gallery)
    try {
      const { data: anhRes } = await supa.rpc('fn_muanon_my_anh_list', { p_ma_nv: SESSION.ma, p_so_tuan: 12 });
      _muanonAllAnh = (anhRes && anhRes.ok && anhRes.anh_flat) || [];
      _muanonTuanGroups = (anhRes && anhRes.ok && anhRes.tuan_groups) || [];
    } catch (e) {
      _muanonAllAnh = [];
      _muanonTuanGroups = [];
    }

    muanonRender();
  } catch (err) {
    if (containerEl) containerEl.innerHTML = nsLoiHtml('Lỗi tải: ' + ((err.message || 'network')), 'taiMuanonTuan()');
  }
}

// ─── RENDER ─────────────────────────────────────────────────────────────────
function muanonRender() {
  const el = document.getElementById('muanon-content');
  if (!el) return;

  if (!_muanonTuan) {
    el.innerHTML = mnTrong('lich', 'Hiện chưa có tuần thu thập ảnh đang mở.', 'Vui lòng quay lại sau!');
    return;
  }

  // Compact: bỏ slot null ở giữa
  _muanonAnhList = _muanonAnhList.filter(a => a);

  let html = '';

  // 1. Status card (luôn hiện)
  html += muanonRenderStatusCard();

  // 2. Tab bar segment (3 tab)
  html += muanonRenderTabBar();

  // 3. Content theo tab
  if (_muanonTab === 'timeline') {
    html += muanonRenderTimelineTab();
  } else if (_muanonTab === 'gallery') {
    html += muanonRenderGalleryTab();
  } else {
    html += muanonRenderUploadTab();
  }

  el.innerHTML = html;

  // Render lightbox vào body (nếu có) — overlay riêng
  muanonRenderLightbox();
}

// ─── HELPERS RENDER ─────────────────────────────────────────────────────────
function muanonRenderStatusCard() {
  const remainHrs = _muanonTuan.gio_con_lai || 0;
  const remainText = remainHrs > 48
    ? Math.floor(remainHrs / 24) + ' ngày ' + (remainHrs % 24) + ' giờ'
    : remainHrs + ' giờ';

  // [v11.3] Đếm số bài + tổng ảnh tuần này từ _muanonTuanGroups
  const tuanThisWeek = (_muanonTuanGroups || []).filter(g => g.tuan_id === _muanonTuan.tuan_id);
  const soBai = tuanThisWeek.length;
  const soAnh = tuanThisWeek.reduce((s, g) => s + (g.so_anh || 0), 0);
  const daGui = soBai > 0;

  const title = daGui
    ? 'Đã gửi ' + soBai + ' bài · ' + soAnh + ' ảnh'
    : 'Chưa gửi tuần này';

  return `
    <div class="nsh-ds">
      <div class="nsh-dong">
        <span class="nsh-dong-ic ${daGui ? 'mn-dat' : 'mn-cho'}">${mnIc(daGui ? 'tich' : 'dongho')}</span>
        <div class="nsh-dong-chu"><b>${title}</b><span>${escHtml(_muanonTuan.tuan_code)}</span></div>
        <span class="nsh-nhan-tt ${daGui ? 'dat' : 'cho'}">còn ${remainText}</span>
      </div>
    </div>
  `;
}

function muanonRenderTabBar() {
  const totalAnh = _muanonAllAnh.length;
  const totalTuan = _muanonTuanGroups.length;
  const tab = (id, ic, ten, so) =>
    `<button type="button" class="nsh-tab ${_muanonTab === id ? 'active' : ''}" onclick="muanonSwitchTab('${id}')">${mnIc(ic)}<span>${ten}</span>${so > 0 ? '<i>' + so + '</i>' : ''}</button>`;
  return '<div class="nsh-tabs mn-tabs">' +
    tab('upload', 'gui', 'Gửi bài', 0) + tab('timeline', 'danhsach', 'Timeline', totalTuan) + tab('gallery', 'luoi', 'Bộ sưu tập', totalAnh) +
    '</div>';
}

function muanonSwitchTab(tab) {
  _muanonTab = tab;
  muanonRender();
  // Scroll lên đầu
  const sc = document.querySelector('.page.active') || window;
  if (sc.scrollTo) sc.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── TAB 1: UPLOAD (form gửi bài) ───────────────────────────────────────────
function muanonRenderUploadTab() {
  // Tính số slot hiển thị: min(max(3, đã có + 1), 20)
  const MIN_SLOTS = 3;
  const numFilled = _muanonAnhList.length;
  const numSlots = Math.max(MIN_SLOTS, numFilled + (numFilled < 20 ? 1 : 0));   // [v19] không giấu ảnh thứ 21 trở đi (chọn nhiều cho tới 200)
  const coLichSu = _muanonHistory && _muanonHistory.length > 0;

  let html = '<div class="mn-gui' + (coLichSu ? ' hai' : '') + '"><div class="nsh-the">';

  // [v11.1] Section title + nút áp tag hàng loạt
  const noTagCount = _muanonAnhList.filter(a => a && !a.tag).length;
  html += '<div class="nsh-muc mn-muc-dau"><span class="nsh-muc-ten">Ảnh đã chọn' + (numFilled > 0 ? ' · ' + numFilled : '') + '</span>';
  if (noTagCount >= 2) {
    html += '<button type="button" class="nsh-nut phu nho" onclick="muanonBulkTagOpen()">Chọn loại cho ' + noTagCount + ' ảnh</button>';
  }
  html += '</div><div class="mn-chon">';
  for (let i = 0; i < numSlots; i++) {
    const a = _muanonAnhList[i];
    if (a) {
      html += `
        <div class="mn-the" data-idx="${i}">
          <div class="mn-khung"><img src="${escHtml(a.url || a.dataUrl)}" alt="ảnh ${i + 1}"/>
            <button type="button" class="mn-nut-anh" onclick="muanonXoaAnh(${i})" title="Xóa ảnh" aria-label="Xóa ảnh">${mnIc('x')}</button>
          </div>
          <button type="button" class="mn-loai-nut ${a.tag ? 'co' : ''}" onclick="muanonChonTag(${i})">${a.tag ? escHtml(muanonTagLabel(a.tag)) : mnIc('cong') + 'Loại'}</button>
        </div>`;
    } else {
      html += `<button type="button" class="mn-the mn-them" onclick="muanonClickSlot(${i})" data-idx="${i}">${mnIc('cong')}<span>Thêm ảnh</span></button>`;
    }
  }
  html += '</div>';

  // Mô tả + nút gửi
  html += `
      <div class="nsh-truong mn-mota">
        <label for="muanon-mota">Mô tả (không bắt buộc)</label>
        <textarea id="muanon-mota" class="nsh-o" rows="3"
          placeholder="Ghi chú thêm về xu hướng, lý do bạn thích các mẫu này..."
          oninput="_muanonMoTa = this.value">${escHtml(_muanonMoTa)}</textarea>
      </div>
      <button type="button" class="nsh-nut full" id="muanon-submit-btn" onclick="muanonSubmit()">${mnIc('tich')}Lưu bài gửi</button>
    </div>
  `;

  // History
  if (coLichSu) {
    html += '<div><div class="nsh-muc mn-muc-dau"><span class="nsh-muc-ten">Lịch sử 4 tuần gần nhất</span></div><div class="nsh-ds">';
    for (const h of _muanonHistory) {
      let nhan, mau, ic;
      if (h.trang_thai_tuan === 'OPEN')               { nhan = 'Tuần này (đang nhận)'; mau = '';     ic = 'dongho'; }
      else if (h.trang_thai_tuan_thu === 'DUNG_HAN')  { nhan = 'Đã gửi đúng hạn';      mau = 'dat';  ic = 'tich'; }
      else if (h.trang_thai_tuan_thu === 'TRE')       { nhan = 'Gửi trễ hạn';          mau = 'cho';  ic = 'tre'; }
      else                                            { nhan = 'Không gửi';            mau = 'loi';  ic = 'x'; }
      const dateRange = _muanonFmtDate(h.ngay_bat_dau) + ' – ' + _muanonFmtDate(h.ngay_ket_thuc);
      html += `
        <div class="nsh-dong">
          <span class="nsh-dong-ic ${mau ? 'mn-' + mau : ''}">${mnIc(ic)}</span>
          <div class="nsh-dong-chu"><b>${escHtml(h.tuan_code)}</b><span>${dateRange}${h.so_anh > 0 ? ' · ' + h.so_anh + ' ảnh' : ''}</span></div>
          <span class="nsh-nhan-tt ${mau}">${nhan}</span>
        </div>`;
    }
    html += '</div></div>';
  }

  return html + '</div>';
}

// ─── TAB 2: TIMELINE (Zalo-style cards) ─────────────────────────────────────
function muanonRenderTimelineTab() {
  if (!_muanonTuanGroups || _muanonTuanGroups.length === 0) {
    return mnTrong('lich', 'Chưa có bài gửi nào', 'Bài đã gửi sẽ hiện ở đây theo từng tuần');
  }

  let html = '<div class="nsh-luoi mn-bai-luoi">';
  _muanonTuanGroups.forEach((g, gi) => {
    const isOpen = g.tuan_trang_thai === 'OPEN';
    const dateGui = g.ngay_gui ? _muanonFmtDateTime(g.ngay_gui) : '';
    const dateRange = _muanonFmtDate(g.ngay_bat_dau) + ' – ' + _muanonFmtDate(g.ngay_ket_thuc);
    const anhList = g.anh_list || [];
    html += `
      <div class="nsh-the mn-bai">
        <div class="mn-bai-dau">
          <div class="nsh-dong-chu"><b>${escHtml(g.tuan_code)}</b><span>${dateRange}${dateGui ? ' · gửi ' + dateGui : ''}</span></div>
          <span class="nsh-nhan-tt ${isOpen ? '' : (g.dung_han ? 'dat' : 'cho')}">${isOpen ? 'Tuần này' : (g.dung_han ? 'Đúng hạn' : 'Trễ')}</span>
        </div>
        ${g.mo_ta ? '<p class="mn-bai-mota">' + escHtml(g.mo_ta) + '</p>' : ''}
        ${mnDaiAnh(anhList, idx => `muanonOpenLightboxGroup(${g.tuan_id}, ${idx}, ${gi})`)}
        ${mnDemLoai(anhList, muanonTagLabel)}
      </div>`;
  });
  return html + '</div>';
}

// [v19] Dải 4 ảnh vuông đều nhau của một bài; ảnh thứ 4 hiện "+N" nếu còn nữa
function mnDaiAnh(anhList, lenhMo) {
  const showMax = 4, du = anhList.length - showMax;
  return '<div class="mn-dai">' + anhList.slice(0, showMax).map((a, i) => `
    <button type="button" class="mn-khung" data-anh-id="${a.anh_id || ''}" ${lenhMo ? 'onclick="' + lenhMo(i) + '"' : 'tabindex="-1"'} aria-label="Xem ảnh">
      <img src="${escHtml(a.url)}" alt="" loading="lazy"/>${i === showMax - 1 && du > 0 ? '<span class="mn-du">+' + du + '</span>' : ''}
      ${a.is_fav ? '<span class="mn-dau-tim">' + mnIc('tim') + '</span>' : ''}
    </button>`).join('') + '</div>';
}
function mnDemLoai(anhList, tenLoai) {
  const dem = {};
  anhList.forEach(a => { if (a.tag) dem[a.tag] = (dem[a.tag] || 0) + 1; });
  const ds = Object.keys(dem);
  return ds.length ? '<div class="mn-loai-ds">' + ds.map(c => '<span class="nsh-nhan-tt">' + escHtml(tenLoai(c)) + ' · ' + dem[c] + '</span>').join('') + '</div>' : '';
}

// ─── TAB 3: GALLERY (masonry + filter) ──────────────────────────────────────
function muanonRenderGalleryTab() {
  if (!_muanonAllAnh || _muanonAllAnh.length === 0) {
    return mnTrong('anh', 'Bộ sưu tập trống', 'Tất cả ảnh đã gửi sẽ hiện tại đây');
  }

  // Filter chips: Tất cả + các tag có ảnh
  const tagCount = {};
  _muanonAllAnh.forEach(a => { if (a.tag) tagCount[a.tag] = (tagCount[a.tag] || 0) + 1; });
  const chip = (ma, ten, so) =>
    `<button type="button" class="nsh-chip ${(_muanonGalleryFilter || '') === ma ? 'active' : ''}" onclick="muanonFilterTag(${ma ? "'" + ma + "'" : 'null'})">${ten}<i>${so}</i></button>`;
  let html = '<div class="nsh-chips">' + chip('', 'Tất cả', _muanonAllAnh.length);
  for (const t of MUANON_TAGS) if (tagCount[t.code]) html += chip(t.code, escHtml(t.label), tagCount[t.code]);
  html += '</div>';

  // Filter list
  const filtered = _muanonGalleryFilter
    ? _muanonAllAnh.filter(a => a.tag === _muanonGalleryFilter)
    : _muanonAllAnh;

  html += '<div class="mn-luoi tu-dong">';
  filtered.forEach((a, idx) => {
    const date = a.ngay_gui ? _muanonFmtDate(a.ngay_gui) : '';
    html += `
      <div class="mn-the bam" onclick="muanonOpenLightboxFlat(${idx})">
        <div class="mn-khung"><img src="${escHtml(a.url)}" alt="" loading="lazy"/></div>
        <div class="mn-chu">${a.tag ? '<em>' + escHtml(muanonTagLabel(a.tag)) + '</em>' : ''}<span>${escHtml(a.tuan_code)}${date ? ' · ' + date : ''}</span></div>
      </div>`;
  });
  return html + '</div>';
}

function muanonFilterTag(code) {
  _muanonGalleryFilter = code;
  muanonRender();
}

// ─── LIGHTBOX (full-screen swipeable) ───────────────────────────────────────
function muanonOpenLightboxGroup(tuanId, startIdx, viTri) {
  // [v19] Một tuần có thể gửi nhiều bài → mở đúng bài theo vị trí, không lấy bài đầu tiên của tuần
  const group = (viTri != null && _muanonTuanGroups[viTri]) || _muanonTuanGroups.find(g => g.tuan_id === tuanId);
  if (!group) return;
  _muanonLightbox = { items: group.anh_list || [], idx: startIdx || 0, source: 'group', tuan_code: group.tuan_code };
  muanonRenderLightbox();
}

function muanonOpenLightboxFlat(idx) {
  // Áp dụng filter hiện tại
  const filtered = _muanonGalleryFilter
    ? _muanonAllAnh.filter(a => a.tag === _muanonGalleryFilter)
    : _muanonAllAnh;
  _muanonLightbox = { items: filtered, idx: idx || 0, source: 'flat' };
  muanonRenderLightbox();
}

function muanonCloseLightbox() {
  _muanonLightbox = null;
  const ov = document.getElementById('muanon-lightbox');
  if (ov) {
    ov.classList.remove('open');
    setTimeout(() => ov.remove(), 200);
  }
}

function muanonLightboxNav(dir) {
  if (!_muanonLightbox) return;
  const n = _muanonLightbox.items.length;
  _muanonLightbox.idx = (_muanonLightbox.idx + dir + n) % n;
  muanonRenderLightbox(true);
}

function muanonRenderLightbox(noAnimate) {
  // [v18.249] Dùng bộ xem ảnh chung (vuốt qua lại, chụm phóng to, tải ảnh gốc)
  if (_muanonLightbox && typeof nsXemAnh === 'function') {
    const L = _muanonLightbox;
    nsXemAnh(L.items.map(it => ({
      src: it.url_full || it.url,
      ten: [it.tag ? muanonTagLabel(it.tag) : '', it.tuan_code || L.tuan_code || '', it.ngay_gui ? _muanonFmtDateTime(it.ngay_gui) : ''].filter(Boolean).join(' · ')
    })), L.idx);
    _muanonLightbox = null;
    return;
  }
  // Cleanup nếu đã đóng
  if (!_muanonLightbox) {
    const old = document.getElementById('muanon-lightbox');
    if (old) old.remove();
    return;
  }

  const item = _muanonLightbox.items[_muanonLightbox.idx];
  if (!item) return;

  const total = _muanonLightbox.items.length;
  const tagLabel = item.tag ? muanonTagLabel(item.tag) : '';
  const date = item.ngay_gui ? _muanonFmtDateTime(item.ngay_gui) : '';
  const tuan = item.tuan_code || _muanonLightbox.tuan_code || '';

  let ov = document.getElementById('muanon-lightbox');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'muanon-lightbox';
    ov.className = 'muanon-lightbox';
    document.body.appendChild(ov);
  }

  ov.innerHTML = `
    <div class="muanon-lb-bar">
      <button class="muanon-lb-close" onclick="muanonCloseLightbox()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <div class="muanon-lb-info">
        <div class="muanon-lb-title">${escHtml(tuan)}${tagLabel ? ' · ' + escHtml(tagLabel) : ''}</div>
        <div class="muanon-lb-sub">${date ? 'Gửi ' + date + ' · ' : ''}${_muanonLightbox.idx + 1}/${total}</div>
      </div>
    </div>
    <div class="muanon-lb-stage">
      <img src="${escHtml(item.url_full || item.url)}" alt="full" class="muanon-lb-img"/>
    </div>
    ${total > 1 ? `
      <button class="muanon-lb-nav prev" onclick="muanonLightboxNav(-1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="24" height="24"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <button class="muanon-lb-nav next" onclick="muanonLightboxNav(1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="24" height="24"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    ` : ''}
  `;
  if (!noAnimate) requestAnimationFrame(() => ov.classList.add('open'));
}

// ─── FORMAT HELPER bổ sung ──────────────────────────────────────────────────
function _muanonFmtDateTime(s) {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

// ─── FILE PICKER + UPLOAD HANDLER ──────────────────────────────────────────
function muanonClickSlot(idx) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/jpeg,image/png,image/webp,image/heic';
  input.multiple = true;  // [v11.1] cho phép chọn nhiều ảnh cùng lúc
  input.onchange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (files.length === 1) {
      // 1 ảnh: giữ flow cũ (auto-open tag picker)
      await muanonHandleFile(files[0], idx);
      return;
    }

    // Nhiều ảnh: append tuần tự, KHÔNG auto-open tag từng cái
    showToast('Đang xử lý ' + files.length + ' ảnh...', 'ok');
    let added = 0;
    for (const file of files) {
      if (_muanonAnhList.length >= 200) {
        showToast('Tối đa 200 ảnh, bỏ qua phần còn lại', 'err');
        break;
      }
      try {
        const result = await muanonCompressAnh(file);
        _muanonAnhList.push({
          file, blob: result.blob, dataUrl: result.dataUrl, url: result.dataUrl,
          width: result.width, height: result.height,
          size_bytes: result.blob.size, mime_type: 'image/jpeg',
          tag: null, _existed: false
        });
        added++;
      } catch (err) {
        console.warn('[muanon] compress fail:', err);
      }
    }
    muanonRender();
    if (added > 0) {
      showToast('✓ Đã thêm ' + added + ' ảnh, nhấn "Chọn loại cho tất cả" hoặc tap từng ảnh', 'ok');
    }
  };
  input.click();
}

async function muanonHandleFile(file, idx) {
  if (!file) return;

  // Validate size
  if (file.size > 15 * 1024 * 1024) {
    showToast('Ảnh quá lớn (> 15MB)', 'err');
    return;
  }

  try {
    showToast('Đang xử lý ảnh...', 'ok');
    const result = await muanonCompressAnh(file);

    // Insert vào slot
    if (idx < _muanonAnhList.length) {
      _muanonAnhList[idx] = {
        file, blob: result.blob, dataUrl: result.dataUrl, url: result.dataUrl,
        width: result.width, height: result.height,
        size_bytes: result.blob.size, mime_type: 'image/jpeg',
        tag: null, _existed: false
      };
    } else {
      _muanonAnhList.push({
        file, blob: result.blob, dataUrl: result.dataUrl, url: result.dataUrl,
        width: result.width, height: result.height,
        size_bytes: result.blob.size, mime_type: 'image/jpeg',
        tag: null, _existed: false
      });
    }

    muanonRender();

    // Auto-open tag picker sau 200ms
    const newIdx = idx < _muanonAnhList.length ? idx : _muanonAnhList.length - 1;
    setTimeout(() => muanonChonTag(newIdx), 220);
  } catch (err) {
    showToast('Lỗi: ' + err.message, 'err');
  }
}

function muanonCompressAnh(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1600;
        let w = img.naturalWidth, h = img.naturalHeight;
        if (w > MAX || h > MAX) {
          if (w >= h) { h = Math.round(h * MAX / w); w = MAX; }
          else        { w = Math.round(w * MAX / h); h = MAX; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(blob => {
          if (!blob) return reject(new Error('Compress fail'));
          const dataUrl = canvas.toDataURL('image/jpeg', 0.5); // dataUrl chỉ dùng preview → quality thấp
          resolve({ blob, dataUrl, width: w, height: h });
        }, 'image/jpeg', 0.8);
      };
      img.onerror = () => reject(new Error('Đọc ảnh lỗi'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Đọc file lỗi'));
    reader.readAsDataURL(file);
  });
}

// ─── TAG BOTTOM SHEET ───────────────────────────────────────────────────────
function muanonChonTag(idx) {
  const a = _muanonAnhList[idx];
  _muanonMoHopLoai('Chọn loại nón cho ảnh này', a ? a.tag : null, code => `muanonGanTag(${idx}, '${code}')`);
}

// [v19] Hộp chọn loại nón — dùng chung cho 1 ảnh và nhiều ảnh
function _muanonMoHopLoai(tieuDe, dangChon, lenh) {
  const old = document.getElementById('muanon-tag-sheet-overlay');
  if (old) old.remove();
  const overlay = document.createElement('div');
  overlay.id = 'muanon-tag-sheet-overlay';
  overlay.className = 'nsh-nen mn-nen';
  overlay.onclick = e => { if (e.target === overlay) muanonCloseTagSheet(); };
  overlay.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-modal="true">
      <div class="nsh-hop-dau"><h3>${tieuDe}</h3><button type="button" class="nsh-icon" onclick="muanonCloseTagSheet()" aria-label="Đóng">${mnIc('x')}</button></div>
      <div class="nsh-hop-than"><div class="mn-loai-luoi">${MUANON_TAGS.map(t => `
        <button type="button" class="mn-loai-o ${t.code === dangChon ? 'on' : ''}" onclick="${lenh(t.code)}"><span>${t.icon}</span><b>${escHtml(t.label)}</b></button>`).join('')}
      </div></div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function muanonCloseTagSheet() {
  const overlay = document.getElementById('muanon-tag-sheet-overlay');
  if (overlay) {
    overlay.classList.remove('open');
    setTimeout(() => overlay.remove(), 250);
  }
}

function muanonGanTag(idx, tagCode) {
  if (_muanonAnhList[idx]) {
    _muanonAnhList[idx].tag = tagCode;
  }
  // [v11.8] Render NGAY để feedback tức thì + close sheet sau
  muanonRender();
  muanonCloseTagSheet();
}

// [v11.1] Mở bottom sheet áp tag cho TẤT CẢ ảnh chưa có tag
function muanonBulkTagOpen() {
  const noTagCount = _muanonAnhList.filter(a => a && !a.tag).length;
  _muanonMoHopLoai('Chọn loại cho ' + noTagCount + ' ảnh chưa gắn loại', null, code => `muanonBulkTagApply('${code}')`);
}

function muanonBulkTagApply(tagCode) {
  let applied = 0;
  for (const a of _muanonAnhList) {
    if (a && !a.tag) {
      a.tag = tagCode;
      applied++;
    }
  }
  muanonCloseTagSheet();
  setTimeout(() => {
    muanonRender();
    showToast('✓ Đã áp loại cho ' + applied + ' ảnh', 'ok');
  }, 100);
}

async function muanonXoaAnh(idx) {
  if (!await appConfirm('Xóa ảnh này?', { title:'Xóa ảnh', okLabel:'Xóa', danger:true })) return;
  _muanonAnhList.splice(idx, 1);
  muanonRender();
}

// ─── SUBMIT ─────────────────────────────────────────────────────────────────
async function muanonSubmit() {
  const valid = _muanonAnhList.filter(a => a);
  if (valid.length === 0) {
    showToast('Vui lòng thêm ít nhất 1 ảnh', 'err');
    return;
  }
  const missingTag = valid.find(a => !a.tag);
  if (missingTag) {
    showToast('Vui lòng chọn loại nón cho tất cả ảnh', 'err');
    return;
  }

  const btn = document.getElementById('muanon-submit-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Đang gửi...'; }

  try {
    const anhFinal = [];
    for (let i = 0; i < valid.length; i++) {
      const a = valid[i];

      if (a._existed) {
        anhFinal.push({
          ten_file: a.ten_file || ('existing_' + a.id),
          supabase_path: a.supabase_path,
          supabase_url: a.url,
          width: a.width || null,
          height: a.height || null,
          size_bytes: a.size_bytes || null,
          mime_type: 'image/jpeg',
          tag: a.tag,
          thu_tu: i + 1
        });
      } else {
        // Upload mới
        if (btn) btn.textContent = `Đang upload ${i+1}/${valid.length}...`;
        const ts = Date.now() + '_' + i;
        const fname = String(i+1).padStart(2,'0') + '_' + ts + '.jpg';
        const path = 'muanon/' + _muanonTuan.tuan_code + '/' + SESSION.ma + '/' + fname;

        const { error: upErr } = await supa.storage.from('muanon-images').upload(path, a.blob, {
          contentType: 'image/jpeg',
          upsert: true,
          cacheControl: '3600'
        });
        if (upErr) throw upErr;

        const { data: urlData } = supa.storage.from('muanon-images').getPublicUrl(path);
        anhFinal.push({
          ten_file: fname,
          supabase_path: path,
          supabase_url: urlData.publicUrl,
          width: a.width, height: a.height,
          size_bytes: a.size_bytes,
          mime_type: 'image/jpeg',
          tag: a.tag,
          thu_tu: i + 1
        });
      }
    }

    if (btn) btn.textContent = 'Đang lưu...';
    const { data: res, error: rpcErr } = await supa.rpc('fn_muanon_submit', {
      p_ma_nv: SESSION.ma,
      p_anh_list: anhFinal,
      p_mo_ta: _muanonMoTa || null
    });

    if (rpcErr) throw rpcErr;
    if (!res || !res.ok) throw new Error((res && res.message) || 'Lỗi DB');

    showToast('✓ Đã gửi ' + valid.length + ' ảnh', 'ok');

    // [v11.3] Reset form sau submit thành công — mỗi bài là 1 lần gửi độc lập
    _muanonAnhList = [];
    _muanonMoTa = '';
    _muanonBaigui = null;

    // Reload data (cập nhật my_baigui đếm số bài, my_anh_list cho Timeline + Gallery)
    _muanonLoaded = false;
    await taiMuanonTuan();
    _muanonLoaded = true;

    // Sau khi reload, switch sang Timeline để NV xem bài vừa gửi
    _muanonTab = 'timeline';
    muanonRender();
  } catch (err) {
    showToast('Lỗi gửi: ' + (err.message || 'unknown'), 'err');
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Lưu bài gửi';
    }
  }
}

// ─── HELPERS ────────────────────────────────────────────────────────────────
function _muanonFmtDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return String(dt.getDate()).padStart(2,'0') + '/' + String(dt.getMonth()+1).padStart(2,'0');
}

// Expose globals
window.moPageMuanon = moPageMuanon;
window.taiMuanonTuan = taiMuanonTuan;
window.muanonClickSlot = muanonClickSlot;
window.muanonChonTag = muanonChonTag;
window.muanonGanTag = muanonGanTag;
window.muanonBulkTagOpen = muanonBulkTagOpen;
window.muanonBulkTagApply = muanonBulkTagApply;
window.muanonCloseTagSheet = muanonCloseTagSheet;
window.muanonXoaAnh = muanonXoaAnh;
window.muanonSubmit = muanonSubmit;
// [v11.2] Timeline + Gallery + Lightbox
window.muanonSwitchTab = muanonSwitchTab;
window.muanonFilterTag = muanonFilterTag;
window.muanonOpenLightboxGroup = muanonOpenLightboxGroup;
window.muanonOpenLightboxFlat = muanonOpenLightboxFlat;
window.muanonCloseLightbox = muanonCloseLightbox;
window.muanonLightboxNav = muanonLightboxNav;
