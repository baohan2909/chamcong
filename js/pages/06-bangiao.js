/* ═══════════════════════════════════════════════════════════════════════════
 *  NÓN SƠN — BÀN GIAO CA v1.0 — NV VIEW (Sprint 1)
 *
 *  Kế thừa HOÀN TOÀN UX/UI của module Kiểm tra cửa hàng:
 *    • Dùng class CSS chk-* có sẵn (không viết CSS mới)
 *    • Pattern: cc-hero-page banner + chk-topbar subtabs + chk-group accordion
 *    • Default item: chưa chọn → BT/VD toggle 
 *    • Nút "Tất cả bình thường" trên đầu mỗi nhóm
 *    • Item BT collapse → chỉ hiện toggle
 *    • Item VD expand → mức độ + mô tả + ảnh
 *    • Ảnh: file picker → CamScanner v2 căn chỉnh perspective
 *
 *  Backend: schema 9 bảng `ban_giao*` + `su_vu*` + 17 RPCs đã chạy SQL.
 * ═══════════════════════════════════════════════════════════════════════════ */

// ─── [v19] Mảnh giao diện dùng chung cho cả phân hệ Bàn giao (NV · QL · Sự vụ khu vực · Mục kiểm tra) ───
const _bgSvg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const BG_IC = {
  x: _bgSvg('<path d="M18 6L6 18M6 6l12 12"/>'),
  ghi: _bgSvg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  anh: _bgSvg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>'),
  gio: _bgSvg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  mui: '<svg class="nsh-mui" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  xuong: '<svg class="nsh-mui" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  len: _bgSvg('<path d="M6 15l6-6 6 6"/>'),
  haxuong: _bgSvg('<path d="M6 9l6 6 6-6"/>'),
  but: _bgSvg('<path d="M12 20h9"/><path d="M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  thung: _bgSvg('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
  keo: _bgSvg('<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01"/>')
};
// Nhãn mức độ / trạng thái sự vụ — một khuôn cho mọi màn
function bgNhanMucDo(md){
  const l = { KHAN_CAP:'Khẩn cấp', QUAN_TRONG:'Quan trọng', CAN_THIET:'Cần thiết' }[md] || md || '';
  return l ? `<span class="nsh-nhan-tt ${md==='KHAN_CAP'?'loi':md==='QUAN_TRONG'?'cho':''}">${escHtml(l)}</span>` : '';
}
function bgNhanTrangThai(tt, lbl){
  return lbl ? `<span class="nsh-nhan-tt ${tt==='HOAN_TAT'?'dat':tt==='DA_XU_LY_XONG'?'cho':tt==='MOI_TAO'?'':'mo'}">${escHtml(lbl)}</span>` : '';
}
const BG_TEN_TT = { MOI_TAO:'Mới gửi', DA_TIEP_NHAN:'Đã tiếp nhận', DANG_XU_LY:'Đang xử lý', DA_PHAN_HOI:'Đã phản hồi', DA_XU_LY_XONG:'Chờ xác nhận', HOAN_TAT:'Hoàn tất', HUY:'Đã hủy' };
function bgMayTinh(){ try { return window.matchMedia('(min-width:900px)').matches; } catch(e){ return false; } }
// Hạn xử lý đếm ngược: từ 1 ngày trở lên ghi theo ngày, dưới 1 ngày ghi giờ:phút. Đỏ = quá hạn, cam = còn dưới 1 ngày.
function _bgHan(dl){
  const ms = new Date(dl).getTime() - Date.now(), p = Math.floor(Math.abs(ms)/60000);
  return { chu: (ms < 0 ? 'Quá hạn ' : 'Còn ') + (p >= 1440 ? nsGio(p/1440, p < 4320 ? 1 : 0) + ' ngày' : pad(Math.floor(p/60)) + ':' + pad(p%60)), lop: ms < 0 ? 'qua' : ms < 86400000 ? 'sap' : '' };
}
function bgHanHtml(dl){ if (!dl) return ''; const h = _bgHan(dl); return `<span class="bgn-dem-han ${h.lop}" data-deadline="${escHtml(dl)}" title="Hạn ${bgFmtDateTimeShort(dl)}">${h.chu}</span>`; }

// ─── [v19.5] MỘT DÒNG SỰ VỤ — bảng ở máy tính, thẻ gọn ở điện thoại (css/ns/bangiao.css xếp lại theo ô .bgn-c-*) ───
//   o: { chon: true|false|null (null = không có cột chọn), hamChon, mo: mã bấm vào dòng, viec: html nút, on, han: hạn hiệu lực, phu: dòng phụ }
function bgSvDongHtml(s, o){
  const mo = !['DA_XU_LY_XONG','HOAN_TAT','HUY'].includes(s.trang_thai), g = s.created_at ? new Date(s.created_at) : null;
  const han = o.han !== undefined ? o.han : s.deadline_xu_ly, moTa = (s.mo_ta||'').replace(/\s+/g,' ').trim();
  return `<div class="nsq-dong bgn-dsv${o.on?' on':''}${o.chon?' chon':''}" data-id="${s.id}" onclick="if(!event.target.closest('a,button,input,label')){${o.mo}}">
    ${o.chon === null || o.chon === undefined ? '' : `<label class="bgn-o"><input type="checkbox" aria-label="Chọn sự vụ"${o.chon?' checked':''} onchange="${o.hamChon}('${s.id}')"></label>`}
    <div class="bgn-c-md">${bgNhanMucDo(s.muc_do||'CAN_THIET')}</div>
    <div class="nsq-ten bgn-c-ch"><b>${escHtml(s.ten_ch_snapshot||s.ma_ch||'?')}</b><span>${escHtml(String(s.khu_vuc||s.ma_ch||'').replace(/^Khu vực\s+/i,''))}</span></div>
    <div class="nsq-ten bgn-c-nd"><b>${escHtml(s.tieu_de||'')}${s.so_lan_bao_lai > 1 ? `<em>báo lại ${s.so_lan_bao_lai} lần</em>` : ''}</b>${moTa?`<span>${escHtml(moTa)}</span>`:''}</div>
    <div class="bgn-c-ng"><b>${g ? pad(g.getDate())+'/'+pad(g.getMonth()+1) : ''}</b><span>${g ? pad(g.getHours())+':'+pad(g.getMinutes()) : ''}</span></div>
    <div class="bgn-c-xl">${s.nguoi_xu_ly_ten ? escHtml(s.nguoi_xu_ly_ten) : '<i>Chưa giao</i>'}</div>
    <div class="bgn-c-tt">${bgNhanTrangThai(s.trang_thai, BG_TEN_TT[s.trang_thai]||s.trang_thai)}${mo ? bgHanHtml(han) : ''}</div>
    <div class="nsq-viec">${o.viec||''}</div>
  </div>`;
}
// ─── [v19.5] MỘT DÒNG BIÊN BẢN — Timeline quản lý (o.ch = có cột cửa hàng) và Timeline cửa hàng ───
//   o.chon: true|false|'khoa' (đã xác nhận, không chọn được)|null
function bgBbDongHtml(b, o){
  const so = (n, l, lop) => `<div class="giua bgn-so2 ${n>0?lop||'':'khong'}" data-l="${l}"><b>${n>0?n:'–'}</b></div>`;
  return `<div class="nsq-dong bgn-dbb${o.chon===true?' chon':''}" data-id="${b.id}" onclick="if(!event.target.closest('button,input,label'))bgOpenBanGiaoDetail('${b.id}')">
    ${o.chon === null || o.chon === undefined ? '' : `<label class="bgn-o"><input type="checkbox" aria-label="Chọn biên bản"${o.chon===true?' checked':''}${o.chon==='khoa'?' disabled':''} onchange="${o.hamChon}('${b.id}')"></label>`}
    <b class="bgn-c-gio">${b.gio_ban_giao ? String(b.gio_ban_giao).slice(0,5) : '–'}</b>
    ${o.ch ? `<div class="nsq-ten bgn-c-ch"><b>${escHtml(b.ten_ch_snapshot||b.ma_ch||'')}</b><span>${escHtml(String(b.khu_vuc||b.ma_ch||'').replace(/^Khu vực\s+/i,''))}</span></div>` : ''}
    <div class="bgn-c-ng2">${escHtml(b.nguoi_ban_giao_ten||'?')}</div>
    <div class="phai nsq-so bgn-c-tien">${bgFmtVN(b.tien_tong||0)}<i> đ</i></div>
    ${so(b.so_item_khong_dat||0,'không đạt','bgn-do')}${so(b.so_su_vu||0, b.so_su_vu_khan>0 ? 'sự vụ, '+b.so_su_vu_khan+' khẩn cấp' : 'sự vụ', b.so_su_vu_khan>0?'bgn-do':'bgn-cam')}${so(b.so_anh||(b.anh_urls||[]).length||0,'ảnh')}
    ${o.xn !== undefined ? `<div class="giua bgn-c-xn">${o.xn}</div>` : ''}
  </div>`;
}
// Dòng mốc dọc. ds: [{lbl, who, t}]
function bgMocDocHtml(ds){
  return `<div class="bgn-moc">${ds.map(m=>`<div class="bgn-moc-d"><i></i><div><b>${escHtml(m.lbl)}</b>${(m.who||m.t)?`<span>${[m.t,m.who?escHtml(m.who):''].filter(Boolean).join(' · ')}</span>`:''}</div></div>`).join('')}</div>`;
}
// Hộp hỏi / hộp nhập theo khuôn chung (thay hộp đen của trình duyệt)
function bgHoi(msg, title, ok, nguy){ return appConfirm(msg, { title: title, okLabel: ok, danger: !!nguy }); }

// ─── State module (toàn cục, prefix bg*) ─────────────────────────────────
let bgGroups = [];          // [{key, ten, type:'tien'|'taisan'|'hang'|'anh', items:[...]}]
let bgState = {};           // {itemKey: {...}}  - varies theo type
let bgCurrentCH = null;     // {ma, ten, khuVuc}
let bgSub = 'new';
let bgDanhMucCache = null;
let bgNhomCache = null;      // [v3-bg] danh sách nhóm tài sản động (fn_bg_nhom_list); null → dùng 3 nhóm gốc mặc định
let bgSoLuongSet = new Set(); // [18/07] stt các mục admin bật "cần số lượng" → biên bản hiện ô nhập số
let bgPhotos = [];          // [{ blob, dataUrl }]
// [v18.229] WAKE LOCK — giữ MÀN HÌNH SÁNG suốt lúc gửi bàn giao. Chống: màn tự khóa giữa upload
//   chậm (wifi yếu) → iOS đưa PWA xuống nền → iOS TỰ TẢI LẠI app → VĂNG RA MÀN HÌNH CHÍNH, mất biên bản.
//   (iOS 16.4+ / Safari hỗ trợ Screen Wake Lock. Không hỗ trợ thì bỏ qua êm.)
let _bgWakeLock = null;
async function _bgWakeLockOn(){
  try { if (navigator.wakeLock && !_bgWakeLock){ _bgWakeLock = await navigator.wakeLock.request('screen');
    try { _bgWakeLock.addEventListener('release', function(){ _bgWakeLock = null; }); } catch(_){ } } } catch(e){}
}
function _bgWakeLockOff(){
  try { if (_bgWakeLock){ _bgWakeLock.release(); _bgWakeLock = null; } } catch(e){}
}
// Wake Lock tự nhả khi app ẩn → xin lại khi app sáng lại NẾU đang còn gửi
try { document.addEventListener('visibilitychange', function(){ if (document.visibilityState==='visible' && window._bgSubmitting) _bgWakeLockOn(); }); } catch(e){}

// [v18.231] TẠO ẢNH PREVIEW NHỎ (~200px) để hiển thị — chống HẾT RAM (iOS tắt app/tab khi gửi
//   bàn giao). Trước đây giữ base64 ĐỘ PHÂN GIẢI ĐẦY ĐỦ cho mỗi ảnh preview → iOS giải mã bitmap
//   lớn (ảnh 1500px ≈ 12MB/ảnh) × nhiều ảnh → OOM → văng. Nay chỉ giữ thumbnail nhỏ + blob gốc để upload.
function _bgMakeThumb(blob){
  return new Promise(function(resolve){
    try {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function(){
        try {
          var MAX = 200;
          var w = img.naturalWidth || 200, h = img.naturalHeight || 200;
          var sc = Math.min(1, MAX / Math.max(w, h));
          w = Math.max(1, Math.round(w*sc)); h = Math.max(1, Math.round(h*sc));
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          var thumb = cv.toDataURL('image/jpeg', 0.6);
          try { URL.revokeObjectURL(url); } catch(_){}
          resolve(thumb);
        } catch(e){ try{URL.revokeObjectURL(url);}catch(_){} resolve(url); }   // lỗi canvas → dùng objectURL (vẫn hiện)
      };
      img.onerror = function(){ try{URL.revokeObjectURL(url);}catch(_){} resolve(''); };
      img.src = url;
    } catch(e){ resolve(''); }
  });
}

// [B1] Cơ động = NV có phạm vi khu vực (chức danh CDxx) → xem sự vụ cả VÙNG
function _bgLaCoDong(){
  return (typeof SESSION!=='undefined' && SESSION && SESSION.vaiTro==='NV' &&
          window.SESSION_PHAMVI==='khuvuc' && Array.isArray(window.SESSION_KVPT) && window.SESSION_KVPT.length>0)
      || /^CD/.test(window.SESSION_CHUCDANH||'');
}
// Cơ động: ẩn tab "Tạo bàn giao" + "Timeline", chỉ chừa "Sự vụ"
function _bgApDungTabCoDong(){
  const co = _bgLaCoDong();
  const tNew = document.getElementById('bg-subtab-new');
  const tTl  = document.getElementById('bg-subtab-timeline');
  if (tNew) tNew.style.display = co ? 'none' : '';
  if (tTl)  tTl.style.display  = co ? 'none' : '';
  if (tNew && tNew.parentElement) tNew.parentElement.style.display = co ? 'none' : '';   // [v19] chỉ còn 1 tab → ẩn cả thanh
  return co;
}

// ═════════════════════════════════════════════════════════════════════════
//  ENTRY POINT
// ═════════════════════════════════════════════════════════════════════════
async function bgInitPage(){
  // [v13.27] Skip rebuild nếu đã có state + CH không đổi
  // → Khi user qua Chấm công rồi quay lại, KHÔNG mất dữ liệu đang nhập
  if (bgCurrentCH && bgGroups.length > 0 && document.getElementById('bg-ch-info')) {
    // Refresh hiển thị CH (đề phòng đổi tài khoản, nhưng state form vẫn giữ)
    const chNameEl = document.getElementById('bg-ch-name');
    const chSubEl = document.getElementById('bg-ch-sub');
    if (chNameEl) chNameEl.textContent = bgCurrentCH.ten;
    if (chSubEl) chSubEl.textContent = bgCurrentCH.ma + (bgCurrentCH.khuVuc ? ' · ' + bgCurrentCH.khuVuc : '');
    return;
  }
  document.getElementById('bg-ch-name').textContent = 'Đang xác định cửa hàng...';
  document.getElementById('bg-ch-sub').textContent = '';
  await bgXacDinhCH();
  if (!bgCurrentCH) {
    document.getElementById('bg-ch-name').textContent = 'Chưa xác định được cửa hàng';
    document.getElementById('bg-ch-sub').textContent = 'Chấm công vào ca để lập biên bản. Sự vụ được giao cho bạn xem ở tab Sự vụ.';
    document.getElementById('bg-groups').innerHTML = '<div class="nsh-trong">Cần chấm công vào ca tại cửa hàng để bàn giao.<br>Sự vụ được giao cho bạn vẫn xem được ở tab <b>Sự vụ</b> bên trên.</div>';
    // [v15.8] Cơ động không có cửa hàng cố định → vẫn cho xem sự vụ được giao xử lý cho mình
    try { _bgApDungTabCoDong(); bgSwitchSub('suvu'); bgRenderSuVu(); } catch(e){}
    return;
  }
  document.getElementById('bg-ch-name').textContent = bgCurrentCH.ten;
  document.getElementById('bg-ch-sub').textContent = bgCurrentCH.ma + (bgCurrentCH.khuVuc ? ' · ' + bgCurrentCH.khuVuc : '');

  // Load danh mục items master + danh sách nhóm động (cache)
  if (!bgDanhMucCache) {
    try {
      const [dmRes, nhomRes, slRes] = await Promise.all([
        supa.rpc('fn_get_danh_muc_tai_san'),
        supa.rpc('fn_bg_nhom_list').then(r => r).catch(() => ({ data: null })),  // [v3-bg] nhóm động; lỗi/chưa có → fallback
        supa.rpc('fn_bg_soluong_stts').then(r => r).catch(() => ({ data: null })) // [18/07] mục cần nhập số lượng
      ]);
      if (dmRes.error) throw dmRes.error;
      bgDanhMucCache = dmRes.data || [];
      bgNhomCache = (nhomRes && Array.isArray(nhomRes.data) && nhomRes.data.length) ? nhomRes.data : null;
      bgSoLuongSet = new Set(Array.isArray(slRes && slRes.data) ? slRes.data : []);
    } catch(e){
      document.getElementById('bg-groups').innerHTML = nsLoiHtml('Lỗi tải danh mục: ' + (e.message));
      return;
    }
  }
  bgBuildGroups();
  bgState = {};
  bgPhotos = [];
  bgRenderForm();
  if (_bgApDungTabCoDong()) { bgSwitchSub('suvu'); } else { bgSwitchSub('new'); }
}

// Xác định CH (giống chkXacDinhCH)
async function bgXacDinhCH(){
  bgCurrentCH = null;
  if (SESSION.vaiTro === 'CUA_HANG' && SESSION.cuaHangMa) {
    bgCurrentCH = { ma:SESSION.cuaHangMa, ten:SESSION.cuaHangTen||SESSION.cuaHangMa, khuVuc:SESSION.khuVuc||'' };
    return;
  }
  try {
    const now = new Date();
    const today = now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
    const { data } = await supa.from('cham_cong')
      .select('ma_ch, ten_ch_snapshot, thoi_gian')
      .eq('ma_nv', SESSION.ma).eq('ngay', today).eq('loai','VAO_CA')
      .order('thoi_gian', { ascending:false }).limit(1);
    if (data && data.length) {
      const r = data[0];
      let kv = '';
      if (window.CH_LIST) { const f = CH_LIST.find(c=>c.ma===r.ma_ch); if (f) kv = f.khuVuc||''; }
      bgCurrentCH = { ma:r.ma_ch, ten:r.ten_ch_snapshot||r.ma_ch, khuVuc:kv };
      return;
    }
  } catch(e){}
  if (SESSION.cuaHangMa) {
    bgCurrentCH = { ma:SESSION.cuaHangMa, ten:SESSION.cuaHangTen||SESSION.cuaHangMa, khuVuc:SESSION.khuVuc||'' };
  }
}

// Build nhóm: Tiền · (các nhóm tài sản ĐỘNG) · Hàng hóa · Ảnh
function bgBuildGroups(){
  bgGroups = [];

  // Group 1: Tiền mặt
  bgGroups.push({
    key:'tien', ten:'Tiền mặt', type:'tien',
    items: [
      { id:'tien_mat_ket', ten:'Tiền mặt trong két & trong kho' },
      { id:'tien_ban_hang', ten:'Tiền bán hàng thu trong ca' },
      { id:'tien_chi', ten:'Tiền chi trong ca' }
    ]
  });

  // Groups tài sản: ĐỘNG theo bgNhomCache (fallback 3 nhóm gốc nếu chưa có RPC nhóm)
  const nhomList = (Array.isArray(bgNhomCache) && bgNhomCache.length) ? bgNhomCache : [
    { khu_vuc:1, ten:'Mặt tiền, hạ tầng', thu_tu:1 },
    { khu_vuc:2, ten:'Quầy thu ngân & IT', thu_tu:2 },
    { khu_vuc:4, ten:'Kho, sinh hoạt, công cụ', thu_tu:3 }
  ];
  const taiSan = bgDanhMucCache || [];
  for (const nh of nhomList) {
    const kv = nh.khu_vuc;
    const items = taiSan.filter(x => x.khu_vuc === kv);
    if (!items.length) continue;   // nhóm rỗng (mới tạo, chưa có mục) → không hiện cho cửa hàng
    bgGroups.push({
      key:'ts_kv'+kv, ten:nh.ten, type:'taisan',
      items: items.map(it => ({ id:'ts_'+it.stt, stt:it.stt, ten:it.ten, don_vi:it.don_vi||'', khu_vuc:kv, can_so_luong: bgSoLuongSet.has(it.stt) }))
    });
  }

  // Group 5: Hàng hóa & tồn kho — render thành 3 sub-section theo khu vực
  const KV_HANG_LABEL = { 'SANH':'Trưng bày', 'KHO':'Kho', 'NIEM_PHONG':'Niêm phong' };
  const NHOM_HANG = [
    { key:'NON_VAI', ten:'Nhóm Nón Vải' },
    { key:'NON_BH',  ten:'Nhóm Nón Bảo Hiểm' },
    { key:'PHU_KIEN',ten:'Nhóm Phụ Kiện (Lưới, kính...)' }
  ];
  const hangItems = [];
  // Sắp xếp: 3 KV × 3 nhóm — KV trước, nhóm sau (anh đã yêu cầu hierarchy KV → nhóm)
  for (const kv of ['SANH','KHO','NIEM_PHONG']) {
    for (const nh of NHOM_HANG) {
      hangItems.push({
        id:'hg_'+kv+'_'+nh.key,
        khu_vuc:kv, khu_vuc_label:KV_HANG_LABEL[kv],
        nhom_hang:nh.ten, nhom_key:nh.key,
        ten: nh.ten
      });
    }
  }
  bgGroups.push({ key:'hang', ten:'Hàng hóa & tồn kho', type:'hang', items: hangItems });

  // Group 6: Ảnh biên bản giấy
  bgGroups.push({ key:'anh', ten:'Ảnh biên bản giấy đã ký', type:'anh', items:[] });
}

// ═════════════════════════════════════════════════════════════════════════
//  SUBTABS
// ═════════════════════════════════════════════════════════════════════════
function bgSwitchSub(sub){
  bgSub = sub;
  ['new','suvu','timeline'].forEach(s => {
    document.getElementById('bg-subtab-'+s).classList.toggle('active', s===sub);
    document.getElementById('bg-sub-'+s).style.display = s===sub ? '' : 'none';
  });
  if (sub==='suvu') bgRenderSuVu();
  if (sub==='timeline') bgRenderTimeline();
}
window.bgSwitchSub = bgSwitchSub;

// ═════════════════════════════════════════════════════════════════════════
//  TAB 1: TẠO BIÊN BẢN — RENDER FORM
// ═════════════════════════════════════════════════════════════════════════
function bgRenderForm(){
  let html = '';
  bgGroups.forEach((g, gi) => {
    let bodyHtml = '';
    if (g.type === 'tien') {
      bodyHtml = bgRenderGroupTien(g);
    } else if (g.type === 'taisan') {
      bodyHtml = bgRenderGroupTaiSan(g);
    } else if (g.type === 'hang') {
      bodyHtml = bgRenderGroupHang(g);
    } else if (g.type === 'anh') {
      bodyHtml = bgRenderGroupAnh(g);
    }
    const stat = g.items.length>0 ? (g.type==='anh' ? _bgAnhStatusText() : g.items.length+' mục') : '';
    html += `<div class="chk-group" id="bg-g-${g.key}" data-key="${g.key}">
      <div class="chk-group-head" onclick="bgToggleGroup('${g.key}')">
        <div class="chk-group-num" id="bg-gnum-${g.key}">${gi+1}</div>
        <div class="chk-group-title">${escHtml(g.ten)}</div>
        <div class="chk-group-status" id="bg-gstatus-${g.key}">${stat}</div>
        <svg class="chk-group-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
      </div>
      <div class="chk-group-body">
        ${g.type==='taisan' ? `<div class="chk-group-quick">
          <button class="chk-quick-ok" id="bg-quick-${g.key}" onclick="bgQuickOK('${g.key}')">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Tất cả bình thường
          </button>
        </div>` : ''}
        ${bodyHtml}
      </div>
    </div>`;
  });
  document.getElementById('bg-groups').innerHTML = html;
  document.getElementById('bg-progress-wrap').style.display = '';
  document.getElementById('bg-submit-zone').style.display = '';
  // Điện thoại mở sẵn nhóm đầu (Tiền mặt); máy tính đủ chỗ → mở hết, nhìn một lượt cả biên bản
  if (bgMayTinh()) document.querySelectorAll('#bg-groups .chk-group').forEach(g => g.classList.add('open'));
  else document.getElementById('bg-g-tien').classList.add('open');
  bgUpdateProgress();
}

// ─── Group Tiền mặt (3 dòng input + tổng tự tính) ─────────────────────
function bgRenderGroupTien(g){
  let rows = g.items.map(it => {
    const stored = bgState[it.id]&&bgState[it.id].so_tien;
    const v = stored || 0;
    const displayVal = stored ? bgFmtVN(v) : '';  // empty khi chưa nhập (hiển thị placeholder)
    const note = (bgState[it.id]&&bgState[it.id].ghi_chu)||'';
    return `<div class="bgn-tien1"><div class="bgn-hang bg-tien-row">
      <div class="bgn-hang-ten">${escHtml(it.ten)}</div>
      <input type="text" inputmode="numeric" class="nsh-o bgn-so bg-tien-input" id="bg-tien-${it.id}" aria-label="${escHtml(it.ten)}"
        value="${displayVal}" placeholder="0"
        onfocus="this.value=(bgState['${it.id}']&&bgState['${it.id}'].so_tien)||'';"
        onblur="bgUpdateTien('${it.id}', this.value);">
      <button class="nsh-icon bg-note-btn ${note?'has':''}" onclick="bgToggleTienNote('${it.id}')" aria-label="Ghi chú">${BG_IC.ghi}</button>
    </div>
    <div class="bgn-ghi" id="bg-tien-note-${it.id}" style="display:${note?'block':'none'}">
      <textarea class="nsh-o" oninput="bgUpdateTienNote('${it.id}', this.value)"
        placeholder="Ghi chú / giải trình (nếu lệch)...">${escHtml(note)}</textarea>
    </div></div>`;
  }).join('');
  rows += `<div class="bgn-tong">
    <span>Tổng tiền bàn giao (1 + 2 − 3)</span>
    <b id="bg-tien-tong">0</b>
  </div>`;
  return rows;
}
function bgUpdateTienTong(){
  const a = (bgState['tien_mat_ket']&&bgState['tien_mat_ket'].so_tien)||0;
  const b = (bgState['tien_ban_hang']&&bgState['tien_ban_hang'].so_tien)||0;
  const c = (bgState['tien_chi']&&bgState['tien_chi'].so_tien)||0;
  const el = document.getElementById('bg-tien-tong');
  if (el) el.textContent = bgFmtVN(a+b-c);
}
window.bgUpdateTien = function(id, raw){
  const v = parseInt(String(raw).replace(/[^\d]/g,''), 10) || 0;
  if (!bgState[id]) bgState[id] = {};
  bgState[id].so_tien = v;
  const inp = document.getElementById('bg-tien-'+id);
  if (inp) inp.value = bgFmtVN(v);
  bgUpdateTienTong();
  bgUpdateProgress();
};
window.bgToggleTienNote = function(id){
  const el = document.getElementById('bg-tien-note-'+id);
  if (!el) return;
  el.style.display = el.style.display==='none' ? 'block' : 'none';
  if (el.style.display==='block') setTimeout(()=>{ const t = el.querySelector('textarea'); if (t) t.focus(); }, 50);
};
window.bgUpdateTienNote = function(id, val){
  if (!bgState[id]) bgState[id] = {};
  bgState[id].ghi_chu = val;
  bgUpdateProgress();
};
function bgFmtVN(n){ return (n||0).toLocaleString('vi-VN'); }

// ─── Group Tài sản (45 items, default chưa chọn, BT/VD toggle) ────────
function bgRenderGroupTaiSan(g){
  return g.items.map(it => bgItemTaiSanHtml(it)).join('');
}

function bgItemTaiSanHtml(it){
  const st = bgState[it.id] || {};
  // [18/07] Mục "cần số lượng": BỎ 3 nút trạng thái, chỉ ô nhập số ở BÊN PHẢI cùng dòng (chỗ 3 nút cũ)
  if (it.can_so_luong) {
    return `<div class="chk-item" id="bg-item-${it.id}">
      <div class="chk-item-row">
        <div class="chk-item-name">${escHtml(it.ten)}${it.don_vi?` <small>(${escHtml(it.don_vi)})</small>`:''}</div>
        <div class="bgn-sl">
          <input type="number" inputmode="numeric" min="0" step="1" value="${(st.so_luong!=null?st.so_luong:'')}" placeholder="Nhập số"
            oninput="bgSetTaiSanSL('${it.id}', this.value)" class="nsh-o bgn-so" aria-label="${escHtml(it.ten)}">
        </div>
      </div>
    </div>`;
  }
  const showDetail = st.status === 'VD';
  return `<div class="chk-item" id="bg-item-${it.id}">
    <div class="chk-item-row">
      <div class="chk-item-name">${escHtml(it.ten)}${it.don_vi?` <small>(${escHtml(it.don_vi)})</small>`:''}</div>
      <div class="chk-item-toggle">
        <button class="chk-tg ko ${st.status==='KO'?'active':''}" onclick="bgSetTaiSan('${it.id}','KO')">Không có</button>
        <button class="chk-tg bt ${st.status==='BT'?'active':''}" onclick="bgSetTaiSan('${it.id}','BT')">Bình thường</button>
        <button class="chk-tg vd ${st.status==='VD'?'active':''}" onclick="bgSetTaiSan('${it.id}','VD')">Có sự cố</button>
      </div>
    </div>
    <div id="bg-detail-${it.id}">${showDetail?bgItemTaiSanDetailHtml(it):''}</div>
  </div>`;
}

function bgItemTaiSanDetailHtml(it){
  const st = bgState[it.id] || {};
  // anh_urls giữ {blob, thumb} (chưa gửi) hoặc đường dẫn sẵn
  const photos = (st.anh_urls||[]).map((p,i)=>`<div class="chk-photo-wrap"><img class="chk-photo-thumb" src="${typeof p==='string'?p:(p.thumb||p.dataUrl||'')}" alt=""><button type="button" class="chk-photo-del" aria-label="Xóa ảnh" onclick="bgDelTaiSanPhoto('${it.id}',${i})">${BG_IC.x}</button></div>`).join('');
  return `<div class="chk-vd-detail">
    <div class="chk-mucdo-row">
      <button class="chk-mucdo nhe ${st.muc_do==='CAN_THIET'?'active':''}" onclick="bgSetMucDo('${it.id}','CAN_THIET')">Cần thiết</button>
      <button class="chk-mucdo vua ${st.muc_do==='QUAN_TRONG'?'active':''}" onclick="bgSetMucDo('${it.id}','QUAN_TRONG')">Quan trọng</button>
      <button class="chk-mucdo khan ${st.muc_do==='KHAN_CAP'?'active':''}" onclick="bgSetMucDo('${it.id}','KHAN_CAP')">Khẩn cấp</button>
    </div>
    <textarea class="nsh-o" placeholder="Mô tả vấn đề (bắt buộc)..."
      oninput="bgUpdateTaiSanMoTa('${it.id}', this.value)">${escHtml(st.mo_ta||'')}</textarea>
    <div class="chk-photo-row">
      ${photos}
      <label class="chk-photo-add">
        ${BG_IC.anh}
        Ảnh
        <input type="file" accept="image/*" style="display:none" onchange="bgAddTaiSanPhoto('${it.id}', this)">
      </label>
    </div>
  </div>`;
}

// [18/07] Ô số lượng cho mục tài sản admin bật "cần số lượng" — không âm; rỗng = null (không lưu)
window.bgSetTaiSanSL = function(id, v){
  if (!bgState[id]) bgState[id] = {};
  const n = parseFloat(v);
  bgState[id].so_luong = (v === '' || isNaN(n)) ? null : Math.max(0, n);
  bgUpdateProgress();
};

window.bgSetTaiSan = function(id, status){
  if (!bgState[id]) bgState[id] = {};
  bgState[id].status = status;
  if (status === 'BT' || status === 'KO') {
    delete bgState[id].muc_do;
    delete bgState[id].mo_ta;
    delete bgState[id].anh_urls;
  } else if (!bgState[id].muc_do) {
    bgState[id].muc_do = 'CAN_THIET';
  }
  const row = document.getElementById('bg-item-'+id);
  // Tìm trong group nào để re-render item
  const g = bgGroups.find(g=>g.items.some(x=>x.id===id));
  const it = g.items.find(x=>x.id===id);
  if (row) row.outerHTML = bgItemTaiSanHtml(it);
  bgUpdateGroupStatusForItem(id);
  bgUpdateProgress();
};

window.bgSetMucDo = function(id, m){
  if (!bgState[id]) bgState[id] = { status:'VD' };
  bgState[id].muc_do = m;
  // Re-render only the muc-do row to update active state
  const g = bgGroups.find(g=>g.items.some(x=>x.id===id));
  const it = g.items.find(x=>x.id===id);
  document.getElementById('bg-detail-'+id).innerHTML = bgItemTaiSanDetailHtml(it);
};

window.bgUpdateTaiSanMoTa = function(id, v){
  if (!bgState[id]) bgState[id] = { status:'VD' };
  bgState[id].mo_ta = v;
  bgUpdateProgress();
};

window.bgAddTaiSanPhoto = function(id, input){
  const f = input.files && input.files[0];
  if (!f) return;
  // Mở CamScanner perspective crop
  if (typeof csOpenFromFile === 'function') {
    csOpenFromFile(f, {
      onComplete: blob => {
        _bgMakeThumb(blob).then(thumb => {   // [v18.231] thumbnail nhỏ, giữ blob gốc để upload
          if (!bgState[id]) bgState[id] = { status:'VD' };
          if (!bgState[id].anh_urls) bgState[id].anh_urls = [];
          if (bgState[id].anh_urls.length >= 20) { showToast('Tối đa 20 ảnh / mục', 'warn'); return; }
          bgState[id].anh_urls.push({ blob, thumb });
          const g = bgGroups.find(g=>g.items.some(x=>x.id===id));
          const it = g.items.find(x=>x.id===id);
          bgWarnAnhLe(bgState[id].anh_urls.length, 'Ảnh mục "' + it.ten + '"');
          document.getElementById('bg-detail-'+id).innerHTML = bgItemTaiSanDetailHtml(it);
        });
      },
      onCancel: ()=>{}
    });
  } else {
    showToast('Module CamScanner chưa tải xong', 'warn');
  }
  input.value = '';
};

window.bgDelTaiSanPhoto = function(id, idx){
  if (bgState[id] && bgState[id].anh_urls){
    bgState[id].anh_urls.splice(idx, 1);
    const g = bgGroups.find(g=>g.items.some(x=>x.id===id));
    const it = g.items.find(x=>x.id===id);
    bgWarnAnhLe(bgState[id].anh_urls.length, 'Ảnh mục "' + it.ten + '"');
    document.getElementById('bg-detail-'+id).innerHTML = bgItemTaiSanDetailHtml(it);
  }
};

// Quick OK: tick "Bình thường" tất cả items trong nhóm tài sản
window.bgQuickOK = function(groupKey){
  const g = bgGroups.find(x=>x.key===groupKey);
  if (!g || g.type !== 'taisan') return;
  g.items.forEach(it => { if (!it.can_so_luong) bgState[it.id] = { status:'BT' }; });   // mục nhập số lượng: giữ số đã nhập
  g.items.forEach(it => {
    const el = document.getElementById('bg-item-'+it.id);
    if (el) el.outerHTML = bgItemTaiSanHtml(it);
  });
  bgUpdateGroupStatus(groupKey);
  bgUpdateProgress();
  // Highlight quick button briefly
  const btn = document.getElementById('bg-quick-'+groupKey);
  if (btn){ btn.classList.add('active'); setTimeout(()=>btn.classList.remove('active'), 600); }
};

window.bgToggleGroup = function(key){
  document.getElementById('bg-g-'+key).classList.toggle('open');
};

// ─── Group Hàng hóa (3 sub-section KV × 3 nhóm hàng) ──────────────────
function bgRenderGroupHang(g){
  let html = '';
  let lastKV = null;
  g.items.forEach(it => {
    if (it.khu_vuc !== lastKV) {
      html += (lastKV !== null ? '</div>' : '') + `<div class="bgn-kvh"><div class="bg-subhead">Khu vực: ${escHtml(it.khu_vuc_label)}</div>`;
      lastKV = it.khu_vuc;
    }
    const st = bgState[it.id] || {};
    const sl = (st.so_luong!==undefined && st.so_luong !== null) ? st.so_luong : '';
    const note = st.ghi_chu || '';
    html += `<div class="bgn-hang bg-hang-row">
      <div class="bgn-hang-ten">${escHtml(it.ten)}</div>
      <input type="number" inputmode="numeric" min="0" class="nsh-o bgn-so ngan" aria-label="${escHtml(it.ten)}"
        value="${sl}" placeholder="-"
        onchange="bgUpdateHang('${it.id}', this.value)">
      <button class="nsh-icon bg-note-btn ${note?'has':''}" onclick="bgToggleHangNote('${it.id}')" aria-label="Ghi chú">${BG_IC.ghi}</button>
    </div>
    <div class="bgn-ghi" id="bg-hang-note-${it.id}" style="display:${note?'block':'none'}">
      <textarea class="nsh-o" oninput="bgUpdateHangNote('${it.id}', this.value)"
        placeholder="Ghi chú / chênh lệch...">${escHtml(note)}</textarea>
    </div>`;
  });
  return html + (lastKV !== null ? '</div>' : '');
}
window.bgUpdateHang = function(id, raw){
  const v = parseInt(raw, 10);
  if (!bgState[id]) bgState[id] = {};
  bgState[id].so_luong = isNaN(v) ? null : Math.max(0, v);   // không cho số lượng âm
  bgUpdateProgress();
};
window.bgToggleHangNote = function(id){
  const el = document.getElementById('bg-hang-note-'+id);
  if (!el) return;
  el.style.display = el.style.display==='none' ? 'block' : 'none';
};
window.bgUpdateHangNote = function(id, v){
  if (!bgState[id]) bgState[id] = {};
  bgState[id].ghi_chu = v;
};

const BG_ANH_TOI_DA = 50;
// ─── Group Ảnh biên bản giấy ───────────────────────────────────────────
function bgRenderGroupAnh(g){
  const photos = bgPhotos.map((p,i) => 
    `<div class="chk-photo-wrap"><img class="chk-photo-thumb" src="${p.thumb||p.dataUrl||''}" alt=""><button type="button" class="chk-photo-del" aria-label="Xóa ảnh" onclick="bgDelBienBanPhoto(${i})">${BG_IC.x}</button></div>`
  ).join('');
  const canAdd = bgPhotos.length < BG_ANH_TOI_DA;   // [v19] trước chặn ở 6 trong khi bước thêm ảnh cho tới 50
  return `<div class="chk-photo-row" id="bg-anh-row">
    ${photos}
    ${canAdd ? `<label class="chk-photo-add">
      ${BG_IC.anh}
      Chọn ảnh
      <input type="file" accept="image/*" style="display:none" onchange="bgAddBienBanPhoto(this)">
    </label>` : ''}
  </div>`;
}

// [chan-le] Số ảnh biên bản phải CHẴN (2,4,6...) để in 2 mặt đúng. Helper cảnh báo dùng chung.
function bgWarnAnhLe(count, label){
  if (count > 0 && count % 2 !== 0){
    showToast(label + ': đang ' + count + ' ảnh (số lẻ) — thêm/bớt 1 ảnh để in 2 mặt đúng.', 'warn');
  }
}
// [chan-le] Text hiển thị số ảnh biên bản kèm indicator chẵn/lẻ
function _bgAnhStatusText(){
  if (!bgPhotos.length) return '0 ảnh';
  return bgPhotos.length + ' ảnh' + (bgPhotos.length % 2 !== 0 ? ' · lẻ' : '');
}

// [v18.182] Upload SONG SONG có giới hạn luồng (nhanh hơn trên wifi cửa hàng yếu,
//   nhưng không mở quá nhiều kết nối cùng lúc gây nghẽn). Giữ NGUYÊN thứ tự kết quả.
async function _bgUploadPool(items, limit, taskFn){
  const results = new Array(items.length);
  let next = 0;
  async function worker(){
    while (true){
      const i = next++; if (i >= items.length) break;
      results[i] = await taskFn(items[i], i);
    }
  }
  const n = Math.min(limit, items.length);
  const workers = [];
  for (let k = 0; k < n; k++) workers.push(worker());
  await Promise.all(workers);
  return results;
}

// [v18.184] Upload 1 ảnh có TỰ ĐỘNG THỬ LẠI khi rớt mạng ("Load failed" trên wifi yếu).
//   upsert:true để lần thử lại ghi đè đúng path (tránh lỗi "đã tồn tại" nếu lần trước
//   đã lên server nhưng mất phản hồi). Thử tối đa `tries` lần, giãn cách tăng dần.
// [v18.211] Upload 1 lần CÓ GIỚI HẠN THỜI GIAN — mạng "full cột nhưng không có internet" làm fetch upload
//   TREO VÔ HẠN (không trả lỗi) → kẹt "Đang gửi..." mãi, retry không cứu được (không có lỗi để bắt).
//   Race upload vs timeout → quá giờ coi như thất bại → thử lại (upsert:true nên lần treo cũ lên muộn cũng vô hại).
function _bgUploadOnce(bucket, path, blob, ms){
  return Promise.race([
    supa.storage.from(bucket).upload(path, blob, { contentType:'image/jpeg', upsert:true }),
    new Promise((_, rej) => setTimeout(() => rej(new Error('Quá thời gian (mạng chậm)')), ms))
  ]);
}
// [v18.217] Kiểm ảnh ĐÃ lên server chưa — mạng chập ở CH yếu: upload XONG server nhưng gói "thành công" RỚT
//   → client tưởng lỗi, kẹt "Tải ảnh 1/2..." dù ảnh đã có. Request list nhẹ (metadata) nên dễ qua hơn upload.
async function _bgObjExists(bucket, path){
  try {
    const i = path.lastIndexOf('/');
    const dir = i >= 0 ? path.slice(0, i) : '';
    const fname = i >= 0 ? path.slice(i + 1) : path;
    const { data } = await supa.storage.from(bucket).list(dir, { search: fname, limit: 100 });
    return !!(data && data.some(o => o && o.name === fname));
  } catch(e){ return false; }
}
async function _bgUploadRetry(bucket, path, blob, tries){
  tries = tries || 4;
  let lastErr = null;
  for (let t = 0; t < tries; t++){
    if (t > 0) await new Promise(r => setTimeout(r, 800 * t));   // backoff: 0 / 800 / 1600 / 2400ms
    try {
      const { error } = await _bgUploadOnce(bucket, path, blob, 45000);   // [v18.217] 20s→45s: ảnh ~650KB mạng CH yếu cần ~40s
      if (!error) return true;
      lastErr = error;
    } catch(e){ lastErr = e; }
    // [v18.217] Có thể upload ĐÃ xong server nhưng mất phản hồi → kiểm tồn tại, có thì coi như xong (hết kẹt)
    try { if (await _bgObjExists(bucket, path)) return true; } catch(e){}
  }
  throw (lastErr || new Error('Tải ảnh thất bại'));
}

window.bgAddBienBanPhoto = function(input){
  const f = input.files && input.files[0];
  if (!f) return;
  if (bgPhotos.length >= BG_ANH_TOI_DA) { showToast('Tối đa ' + BG_ANH_TOI_DA + ' ảnh biên bản', 'warn'); input.value=''; return; }
  if (typeof csOpenFromFile !== 'function') { showToast('Module xử lý ảnh chưa tải xong', 'warn'); return; }
  csOpenFromFile(f, {
    onComplete: blob => {
      // [v18.231] chỉ giữ thumbnail nhỏ để hiện (RAM thấp); blob gốc để upload
      _bgMakeThumb(blob).then(thumb => {
        bgPhotos.push({ blob, thumb });
        document.getElementById('bg-g-anh').querySelector('.chk-group-body').innerHTML = bgRenderGroupAnh({type:'anh',items:[]});
        document.getElementById('bg-gstatus-anh').textContent = _bgAnhStatusText();
        bgUpdateProgress();
        bgWarnAnhLe(bgPhotos.length, 'Ảnh biên bản');
      });
    },
    onCancel: ()=>{}
  });
  input.value = '';
};
window.bgDelBienBanPhoto = function(i){
  bgPhotos.splice(i,1);
  document.getElementById('bg-g-anh').querySelector('.chk-group-body').innerHTML = bgRenderGroupAnh({type:'anh',items:[]});
  document.getElementById('bg-gstatus-anh').textContent = _bgAnhStatusText();
  bgUpdateProgress();
  bgWarnAnhLe(bgPhotos.length, 'Ảnh biên bản');
};

// ═════════════════════════════════════════════════════════════════════════
//  PROGRESS & GROUP STATUS
// ═════════════════════════════════════════════════════════════════════════
function bgUpdateGroupStatusForItem(itemId){
  const g = bgGroups.find(g=>g.items.some(x=>x.id===itemId));
  if (g) bgUpdateGroupStatus(g.key);
}
// Mục coi là xong: đã chọn tình trạng, hoặc (mục chỉ cần số lượng) đã nhập số
function bgMucXong(it){ const st = bgState[it.id]; return !!st && (!!st.status || (it.can_so_luong && st.so_luong != null)); }
function bgUpdateGroupStatus(key){
  const g = bgGroups.find(x=>x.key===key);
  if (!g || g.type !== 'taisan') return;
  const items = g.items;
  const checked = items.filter(bgMucXong).length;
  const issues = items.filter(it=>bgState[it.id] && bgState[it.id].status==='VD').length;
  const gel = document.getElementById('bg-g-'+key);
  const sel = document.getElementById('bg-gstatus-'+key);
  gel.classList.remove('done-ok','done-issue');
  if (checked === items.length) {
    if (issues > 0) { gel.classList.add('done-issue'); sel.textContent = issues + ' vấn đề'; }
    else { gel.classList.add('done-ok'); sel.textContent = 'Đã đủ ' + items.length + ' mục'; }
  } else {
    sel.textContent = checked + '/' + items.length;
  }
}

function bgUpdateProgress(){
  // Đếm "phần" hoàn thành: tiền · từng nhóm tài sản · hàng hóa · ảnh
  let doneCount = 0;
  let issues = 0;
  let anyHang = false; // [v13.40.1] hoist
  let anhOK = bgPhotos.length >= 1;

  // Tiền: cần nhập đủ 3 dòng tiền (>=0 cũng tính là nhập nếu user đã chạm — kiểm bằng key tồn tại)
  const tienOK = ['tien_mat_ket','tien_ban_hang','tien_chi'].every(k => bgState[k] && bgState[k].so_tien !== undefined);
  if (tienOK) doneCount++;

  // Nhóm tài sản: mọi mục đã đánh giá (chỉ để đếm tiến độ; KHÔNG bắt buộc gửi)
  for (const g of bgGroups.filter(x=>x.type==='taisan')) {   // mọi nhóm, kể cả nhóm tự thêm ở tab Mục kiểm tra
    const filled = g.items.every(bgMucXong);
    if (filled) doneCount++;
    issues += g.items.filter(it=>bgState[it.id] && bgState[it.id].status==='VD').length;
    bgUpdateGroupStatus(g.key);
  }

  // Hàng: cần nhập ít nhất 1 dòng (>=0)
  const hangG = bgGroups.find(x=>x.key==='hang');
  if (hangG){
    anyHang = hangG.items.some(it=>bgState[it.id] && bgState[it.id].so_luong !== undefined && bgState[it.id].so_luong !== null);
    if (anyHang) doneCount++;
  }

  // Ảnh: >= 1
  if (anhOK) doneCount++;

  const txt = document.getElementById('bg-progress-text');
  const isb = document.getElementById('bg-progress-issues');
  const fill = document.getElementById('bg-progress-fill');
  const btn = document.getElementById('bg-submit-btn');
  const tongPhan = bgGroups.length || 6;
  if (txt) txt.textContent = 'Hoàn thành '+doneCount+'/'+tongPhan+' phần';
  if (isb) isb.textContent = issues > 0 ? (issues + ' vấn đề') : '';
  if (fill) fill.style.width = (doneCount/tongPhan*100) + '%';
  if (btn) {
    // [v13.40.1] FIX: 3 KV tài sản KHÔNG bắt buộc — hạng mục chưa chọn sẽ tự lưu 'KHÔNG CÓ'.
    // Chỉ cần Tiền + Hàng + Ảnh là gửi được.
    const required = tienOK && anyHang && anhOK;
    btn.disabled = !required;
  }
}

// ═════════════════════════════════════════════════════════════════════════
//  SUBMIT
// ═════════════════════════════════════════════════════════════════════════
async function bgSubmit(){
  const btn = document.getElementById('bg-submit-btn');
  
  // Validate items VD cần có mô tả
  const itemsVD = [];
  bgGroups.filter(g=>g.type==='taisan').forEach(g => {
    g.items.forEach(it => {
      const st = bgState[it.id];
      if (st && st.status === 'VD' && (!st.mo_ta || !st.mo_ta.trim())) {
        itemsVD.push(it.ten);
      }
    });
  });
  if (itemsVD.length > 0){
    showToast('Mục "Có vấn đề" cần nhập mô tả: '+itemsVD[0]+(itemsVD.length>1?' và '+(itemsVD.length-1)+' mục khác':''), 'warn');
    return;
  }

  // [v16.3] Biên bản giấy phải up SỐ CHẴN (2,4,6...) — mỗi tờ gồm 2 mặt
  if (bgPhotos.length === 0 || bgPhotos.length % 2 !== 0){
    showToast('Số ảnh biên bản phải chẵn (2, 4, 6...). Hiện có ' + bgPhotos.length + ' ảnh — vui lòng up đủ cả 2 mặt mỗi tờ.', 'warn');
    return;
  }
  // [chan-le] Mỗi mục "Có vấn đề" nếu có ảnh thì SỐ ẢNH cũng phải chẵn (in 2 mặt hàng loạt)
  const itemsAnhLe = [];
  bgGroups.filter(g=>g.type==='taisan').forEach(g => {
    g.items.forEach(it => {
      const st = bgState[it.id];
      if (st && st.status === 'VD' && st.anh_urls && st.anh_urls.length > 0 && st.anh_urls.length % 2 !== 0){
        itemsAnhLe.push({ ten: it.ten, n: st.anh_urls.length });
      }
    });
  });
  if (itemsAnhLe.length > 0){
    const first = itemsAnhLe[0];
    const them = itemsAnhLe.length > 1 ? ' (và ' + (itemsAnhLe.length - 1) + ' mục khác)' : '';
    showToast('Ảnh mục "' + first.ten + '" đang ' + first.n + ' (lẻ)' + them + '. Cần chẵn để in 2 mặt.', 'warn');
    return;
  }

  if (window._bgSubmitting) return;   // chống gửi biên bản đúp (double-submit)
  window._bgSubmitting = true;
  // [v18.228] Đang gửi bàn giao (upload ảnh, có thể lâu trên wifi yếu) → HOÃN auto-reload khi có
  //   bản mới (SW). Nếu không, user khóa màn/chuyển app giữa upload → app ẩn → _nsReloadIfSafe()
  //   reload → VĂNG RA MÀN HÌNH CHÍNH, mất biên bản. Giống cơ chế quét mặt (face-recognition.js).
  try { window._nsBusy = true; } catch(e){}
  _bgWakeLockOn();   // [v18.229] giữ màn sáng → chống iOS tải lại app giữa upload
  btn.disabled = true;
  btn.innerHTML = 'Đang gửi...';

  try {
    // 1) Upload ảnh biên bản giấy
    const anhUrls = [], anhPaths = [];
    const bucket = 'bien-ban-ban-giao';
    // [fix-ngay] Ngày LOCAL VN — trước dùng toISOString() (UTC) → up sáng sớm (00:00-06:59) bị lùi 1 ngày → biên bản "mất" khi lọc đúng ngày
    const _dNow = new Date();
    const ngay = _dNow.getFullYear() + '-' + String(_dNow.getMonth()+1).padStart(2,'0') + '-' + String(_dNow.getDate()).padStart(2,'0');
    // [v18.211] Upload TUẦN TỰ (1 ảnh/lần) — wifi cửa hàng yếu: 2 luồng song song tranh băng thông → cùng rớt/treo.
    //   1 ảnh/lần cho mỗi ảnh trọn băng thông, chậm hơn chút nhưng chắc ăn hơn (kèm timeout + 4 lần thử ở _bgUploadRetry).
    let _xong = 0; const _tong = bgPhotos.length;
    const _resPaths = await _bgUploadPool(bgPhotos, 1, async (p, i) => {
      const path = `${bgCurrentCH.ma}/${ngay}/${Date.now()}_${i}_${SESSION.ma}.jpg`;
      try { await _bgUploadRetry(bucket, path, p.blob, 4); }
      catch(ue){ throw new Error('Upload ảnh '+(i+1)+': '+((ue&&ue.message)||'rớt mạng')); }
      _xong++; btn.innerHTML = 'Tải ảnh '+_xong+'/'+_tong+'...';
      return path;
    });
    _resPaths.forEach(path => {
      const { data: pub } = supa.storage.from(bucket).getPublicUrl(path);
      anhUrls.push(pub.publicUrl);
      anhPaths.push(path);
    });

    // 2) Upload ảnh per-item (chỉ items VD)
    btn.innerHTML = 'Tải ảnh hạng mục...';
    const itemAnh = {};  // {itemId: [urls]}
    for (const g of bgGroups.filter(g=>g.type==='taisan')){
      for (const it of g.items){
        const st = bgState[it.id];
        if (st && st.status === 'VD' && st.anh_urls && st.anh_urls.length){
          // [v18.211] Ảnh mỗi hạng mục cũng upload TUẦN TỰ (1 ảnh/lần) + timeout + 4 lần thử — bền trên wifi yếu
          const _res = await _bgUploadPool(st.anh_urls, 1, async (p, i) => {
            if (!p.blob) return (p.dataUrl || p);
            const path = `${bgCurrentCH.ma}/${ngay}/item_${it.stt}_${Date.now()}_${i}_${SESSION.ma}.jpg`;
            try { await _bgUploadRetry(bucket, path, p.blob, 4); }
            catch(_){ return null; }
            const { data: pub } = supa.storage.from(bucket).getPublicUrl(path);
            return pub.publicUrl;
          });
          itemAnh[it.id] = _res.filter(u => u != null);
        }
      }
    }

    // 3) Build chi tiết tài sản (45 items)
    btn.innerHTML = 'Đang lưu biên bản...';
    const chi_tiet_tai_san = [];
    bgGroups.filter(g=>g.type==='taisan').forEach(g => {
      g.items.forEach(it => {
        const st = bgState[it.id] || {};
        // [v13.71] "KHÔNG CÓ" chỉ khi NV bấm nút "Không có" (status KO); giữ backward các mã cũ
        const isKhongCo = st.status === 'KO' || st.status === 'K' || st.status === 'KC' || st.status === 'KHONG_CO';
        chi_tiet_tai_san.push({
          stt: it.stt, ten: it.ten, don_vi: it.don_vi, khu_vuc: it.khu_vuc,
          // [18/07] Mục số lượng: không có trạng thái → luôn dat=true, ghi_chu=null, chỉ lưu số
          dat: it.can_so_luong ? true : (st.status !== 'VD'),
          ghi_chu: it.can_so_luong ? null : (st.status==='VD' ? (st.mo_ta||null) : (isKhongCo ? 'KHÔNG CÓ' : null)),
          so_luong: (it.can_so_luong && st.so_luong != null) ? st.so_luong : null
        });
      });
    });

    // 4) Build hàng
    const chi_tiet_hang = [];
    const hangG = bgGroups.find(g=>g.key==='hang');
    if (hangG){
      hangG.items.forEach(it => {
        const st = bgState[it.id] || {};
        if (st.so_luong !== undefined && st.so_luong !== null){
          chi_tiet_hang.push({
            khu_vuc: it.khu_vuc,
            nhom_hang: it.nhom_hang,
            so_luong_thuc_te: st.so_luong,
            ghi_chu: st.ghi_chu || null
          });
        }
      });
    }

    // 5) Gọi RPC tạo biên bản
    const { data: banGiaoId, error: ce } = await supa.rpc('fn_ban_giao_create', {
      p_ma_ch: bgCurrentCH.ma,
      p_ten_ch_snapshot: bgCurrentCH.ten,
      p_nguoi_ban_giao_ma_nv: SESSION.ma,
      p_nguoi_ban_giao_ten: SESSION.ten || SESSION.hoTen || '',
      p_nguoi_ban_giao_chuc_vu: SESSION.vaiTro || 'NV',
      p_ngay_ban_giao: ngay,
      p_gio_ban_giao: new Date().toTimeString().slice(0,8),
      p_thoi_gian_chot_tu: null,
      p_thoi_gian_chot_den: null,
      p_tien_mat_ket: (bgState['tien_mat_ket']&&bgState['tien_mat_ket'].so_tien)||0,
      p_tien_mat_ket_ghi_chu: (bgState['tien_mat_ket']&&bgState['tien_mat_ket'].ghi_chu)||null,
      p_tien_ban_hang: (bgState['tien_ban_hang']&&bgState['tien_ban_hang'].so_tien)||0,
      p_tien_ban_hang_ghi_chu: (bgState['tien_ban_hang']&&bgState['tien_ban_hang'].ghi_chu)||null,
      p_tien_chi: (bgState['tien_chi']&&bgState['tien_chi'].so_tien)||0,
      p_tien_chi_ghi_chu: (bgState['tien_chi']&&bgState['tien_chi'].ghi_chu)||null,
      p_ghi_chu_chung: document.getElementById('bg-ghichu').value || null,
      p_anh_urls: anhUrls,
      p_anh_storage_paths: anhPaths,
      p_chi_tiet_tai_san: chi_tiet_tai_san,
      p_chi_tiet_hang: chi_tiet_hang
    });
    if (ce) throw ce;
    // [fix-mat] KHÔNG nhận được mã biên bản = server CHƯA lưu (RPC trả null không kèm error).
    // Ném lỗi để rơi vào catch → toast cảnh báo, GIỮ nút + GIỮ dữ liệu, KHÔNG reset form → chống "báo thành công giả rồi mất".
    if (!banGiaoId || typeof banGiaoId !== 'string') {
      throw new Error('Server chưa lưu được biên bản (không nhận mã) — vui lòng bấm GỬI LẠI, dữ liệu chưa mất.');
    }

    // 6) Auto tạo sự vụ cho từng item VD + chênh tiền + chênh hàng
    btn.innerHTML = 'Tạo sự vụ...';
    let svCount = 0;
    let svTrung = 0;
    let svFail = 0;
    const _demSv = (r)=>{ if (!r || r.error || !r.data) { svFail++; return; } if (r.data.trung) svTrung++; else svCount++; };
    for (const g of bgGroups.filter(g=>g.type==='taisan')){
      for (const it of g.items){
        const st = bgState[it.id];
        if (st && st.status === 'VD'){
          await supa.rpc('fn_su_vu_create', {
            p_ban_giao_id: banGiaoId,
            p_loai: 'TAI_SAN_KHONG_DAT',
            p_ma_ch: bgCurrentCH.ma,
            p_ten_ch_snapshot: bgCurrentCH.ten,
            p_nguoi_tao_ma_nv: SESSION.ma,
            p_nguoi_tao_ten: SESSION.ten || SESSION.hoTen || '',
            p_nguoi_tao_chuc_vu: SESSION.vaiTro || 'NV',
            p_tieu_de: it.ten,
            p_mo_ta: st.mo_ta || '',
            p_so_lieu: { stt:it.stt, khu_vuc:it.khu_vuc, nhom_hang:null },
            p_anh_urls: itemAnh[it.id] || [],
            p_muc_do: st.muc_do || 'CAN_THIET'
          }).then(_demSv);
        }
      }
    }
    // Tiền lệch
    for (const k of ['tien_mat_ket','tien_ban_hang','tien_chi']){
      const note = bgState[k] && bgState[k].ghi_chu;
      if (note && note.trim()){
        const LBL = { tien_mat_ket:'Tiền két', tien_ban_hang:'Tiền bán hàng', tien_chi:'Tiền chi' }[k];
        await supa.rpc('fn_su_vu_create', {
          p_ban_giao_id: banGiaoId, p_loai:'TIEN_LECH',
          p_ma_ch: bgCurrentCH.ma, p_ten_ch_snapshot: bgCurrentCH.ten,
          p_nguoi_tao_ma_nv: SESSION.ma, p_nguoi_tao_ten: SESSION.ten||SESSION.hoTen||'',
          p_nguoi_tao_chuc_vu: SESSION.vaiTro || 'NV',
          p_tieu_de: LBL,
          p_mo_ta: note,
          p_so_lieu: { loai:k, so_tien: bgState[k].so_tien||0 },
          p_anh_urls: [], p_muc_do: (k === 'tien_chi' ? 'QUAN_TRONG' : 'KHAN_CAP')
        }).then(_demSv);
      }
    }
    // Hàng có ghi chú
    if (hangG){
      for (const it of hangG.items){
        const st = bgState[it.id];
        if (st && st.ghi_chu && st.ghi_chu.trim()){
          await supa.rpc('fn_su_vu_create', {
            p_ban_giao_id: banGiaoId, p_loai:'HANG_CHENH',
            p_ma_ch: bgCurrentCH.ma, p_ten_ch_snapshot: bgCurrentCH.ten,
            p_nguoi_tao_ma_nv: SESSION.ma, p_nguoi_tao_ten: SESSION.ten||SESSION.hoTen||'',
            p_nguoi_tao_chuc_vu: SESSION.vaiTro || 'NV',
            p_tieu_de: (function(){
              var kvMap = { 'SANH':'Trưng bày', 'KHO':'Kho', 'NIEM_PHONG':'Niêm phong' };
              var nhom = (it.nhom_hang||'').replace(/^Nhóm\s+/i, '').replace(/\s*\(.+?\)\s*$/,'').trim();
              var kv = kvMap[it.khu_vuc] || it.khu_vuc || '';
              return nhom + (kv ? ' - ' + kv : '');
            })(),
            p_mo_ta: st.ghi_chu,
            p_so_lieu: { khu_vuc:it.khu_vuc, nhom:it.nhom_hang, sl:st.so_luong||0 },
            p_anh_urls: [], p_muc_do: 'QUAN_TRONG'
          }).then(_demSv);
        }
      }
    }

    let _svMsg = '✓ Đã gửi biên bản';
    if (svCount) _svMsg += ' · ' + svCount + ' sự vụ mới';
    if (svTrung) _svMsg += ' · ' + svTrung + ' cập nhật vào sự vụ đang mở';
    if (svFail)  _svMsg += ' · ' + svFail + ' sự vụ tạo lỗi';
    showToast(_svMsg, svFail ? 'warn' : 'ok');
    // Reset
    bgState = {}; bgPhotos = [];
    document.getElementById('bg-ghichu').value = '';
    bgRenderForm();
    bgTimelineCache = null;   // [fix-cache] buộc timeline nạp lại từ server → thấy ngay biên bản vừa gửi (trước dùng cache cũ, tưởng "mất")
    bgSwitchSub('timeline');
    window._bgSubmitting = false;
    // [v18.228] Gửi xong → cho phép auto-reload bản mới trở lại (reload khi app chuyển nền)
    try { window._nsBusy = false; if (typeof window.nsReloadIfPending === 'function') window.nsReloadIfPending(); } catch(e){}
    _bgWakeLockOff();   // [v18.229] nhả wake lock
  } catch(e){
    console.error(e);
    window._bgSubmitting = false;
    try { window._nsBusy = false; if (typeof window.nsReloadIfPending === 'function') window.nsReloadIfPending(); } catch(_){}
    _bgWakeLockOff();   // [v18.229] nhả wake lock
    showToast('⚠ ' + (e.message||'Lỗi gửi'), 'warn');
    btn.disabled = false; btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg> Hoàn tất & gửi';
  }
}
window.bgSubmit = bgSubmit;

// ═════════════════════════════════════════════════════════════════════════
//  TAB 2: SỰ VỤ — danh sách sự vụ phát sinh từ biên bản bàn giao
// ═════════════════════════════════════════════════════════════════════════
// [v16.4] Chế độ xem: 'dang' = đang xử lý | 'lichsu' = đã hoàn tất/hủy (kiểm soát tập trung)
let _bgSuVuViewMode = 'dang';
window.bgSuVuSetView = function(mode){
  _bgSuVuViewMode = mode;
  if (window._bgSuVuCache) bgSuVuRenderFromCache(); else bgRenderSuVu();
};
async function bgRenderSuVu(){
  const list = document.getElementById('bg-suvu-list');
  if (!window._bgSuVuCache) list.innerHTML = '<div class="ns-empty">Đang tải...</div>';   // [v19] có sẵn thì giữ nội dung cũ, không nhấp nháy
  const ma = (typeof SESSION!=='undefined' && SESSION) ? SESSION.ma : '';
  try {
    // [Lớp 1] Đội cơ động cùng nhóm (nạp 1 lần) — để hiện tên ở stepper + lộ trình
    if (_bgLaCoDong() && !window._bgCoDongNhom){
      try { const _r = await supa.rpc('fn_co_dong_cung_nhom', { p_ma_nv: ma }); window._bgCoDongNhom = (Array.isArray(_r.data)?_r.data:[]).map(x=>x.ho_ten).filter(Boolean); }
      catch(_e){ window._bgCoDongNhom = []; }
    }
    // [B1] Cơ động: lấy CẢ KHU VỰC (mọi sự vụ đang mở) — ai trong vùng cũng xử lý được
    let reqs;
    if (_bgLaCoDong()){
      reqs = [ supa.rpc('fn_su_vu_co_dong_all', { p_ma_nv: ma }) ];
    } else {
      // Nguồn 1: sự vụ ĐƯỢC GIAO XỬ LÝ cho mình (mọi cửa hàng)
      reqs = [ supa.rpc('fn_su_vu_list', { p_nguoi_xu_ly: ma, p_limit: 1000000, p_offset: 0 }) ];
      // Nguồn 2: sự vụ của CỬA HÀNG mình (nếu có cửa hàng)
      if (bgCurrentCH && bgCurrentCH.ma) {
        reqs.push(supa.rpc('fn_su_vu_list', { p_ma_ch: bgCurrentCH.ma, p_limit: 1000000, p_offset: 0 }));
      }
    }
    const results = await Promise.all(reqs);
    let merged = [];
    results.forEach(r => { if (!r.error && Array.isArray(r.data)) merged = merged.concat(r.data); });
    // Gộp trùng theo id
    const seen = new Set(); const data = [];
    merged.forEach(s => { if (!seen.has(s.id)) { seen.add(s.id); data.push(s); } });
    // Sắp xếp: đang mở trước, rồi mới nhất trước
    data.sort((a,b)=>{
      const oa = ['HOAN_TAT','HUY'].includes(a.trang_thai)?1:0;
      const ob = ['HOAN_TAT','HUY'].includes(b.trang_thai)?1:0;
      if (oa!==ob) return oa-ob;
      return new Date(b.created_at) - new Date(a.created_at);
    });
    window._bgSuVuCache = data;   // [Lớp 1] để popup chi tiết tra theo id
    bgSuVuRenderFromCache();
  } catch(e){ list.innerHTML = nsLoiHtml(e.message, 'bgRenderSuVu()'); }
}

// [v17.21] Vẽ danh sách + bộ lọc. ẨN sự vụ ĐÃ HỦY ở mọi tài khoản.
// Cơ động: dải số + bộ lọc đầy đủ như quản lý. Nhân viên / cửa hàng: Đang xử lý | Lịch sử.
function bgSuVuRenderFromCache(){
  const list = document.getElementById('bg-suvu-list');
  if (!list) return;
  const all = (window._bgSuVuCache || []).filter(s => s.trang_thai !== 'HUY');
  const cd = _bgLaCoDong();
  const cnt = document.getElementById('bg-suvu-count');
  const openCnt = all.filter(s => s.trang_thai !== 'HOAN_TAT').length;
  if (cnt){ cnt.style.display = openCnt > 0 ? '' : 'none'; cnt.textContent = openCnt; }
  let dau, data;
  if (cd){ dau = bgSvFilterBarHtml(all); data = bgSvSortData(bgSvApplyFilter(all)); }
  else {
    const ls = _bgSuVuViewMode === 'lichsu', o = (k, ten, n, on) => `<button class="${on?'on':''}" onclick="bgSuVuSetView('${k}')">${ten}${n?' ('+n+')':''}</button>`;
    data = all.filter(s => (s.trang_thai === 'HOAN_TAT') === ls);
    dau = all.length ? `<div class="nsq-cu bgn-cu"><div class="nsh-doan bgn-doan">${o('dang','Đang xử lý',openCnt,!ls)}${o('lichsu','Lịch sử',all.length-openCnt,ls)}</div></div>` : '';
  }
  const o = document.getElementById('bg-sv-store-inp'), dangGo = o && document.activeElement === o ? o.selectionStart : null;
  list.innerHTML = dau + `<div class="nsq-ds bgn-bsv${cd?'':' hai'}">` + (data.length
    ? `<div class="nsq-dau"><span>Mức độ</span><span>Cửa hàng</span><span>Hạng mục, nội dung</span><span>Ngày gửi</span><span>Người xử lý</span><span>Tình trạng</span><span></span></div>` + data.map(s => bgSvDongHtml(s, { chon:null, mo:`bgSuVuOpenDetail('${s.id}')`, viec: bgSvNut(s).map(n => `<button class="nsq-nut ${n[2]}" onclick="event.stopPropagation();${n[1]}">${n[0]}</button>`).join(''), han:_bgEffDeadline(s) })).join('')
    : `<div class="nsh-trong">${!all.length ? 'Chưa có sự vụ nào.' : cd ? 'Không có sự vụ phù hợp bộ lọc.' : _bgSuVuViewMode==='lichsu' ? 'Chưa có sự vụ đã hoàn tất.' : 'Không có sự vụ đang xử lý.'}</div>`) + '</div>';
  if (dangGo !== null) { const m = document.getElementById('bg-sv-store-inp'); if (m) { m.focus(); try { m.setSelectionRange(dangGo, dangGo); } catch(e){} } }   // đang gõ tìm thì giữ con trỏ
  if (data.length) bgSuVuStartTimer(); else bgSuVuStopTimer();
}
// Nút việc theo vai trò: [chữ, mã bấm, lớp]. Dùng cho dòng trong bảng và chân hộp chi tiết
function bgSvNut(s){
  if (['HOAN_TAT','HUY'].includes(s.trang_thai)) return [];
  if (_bgLaCoDong()) return [['Xử lý', `bgSuVuOpenDetail('${s.id}')`, 'chinh']];
  const ma = (typeof SESSION!=='undefined' && SESSION) ? SESSION.ma : '', v = (typeof SESSION!=='undefined' && SESSION) ? (SESSION.vaiTro||'') : '', ds = [];
  if (s.nguoi_xu_ly_ma && s.nguoi_xu_ly_ma === ma && s.trang_thai !== 'DA_XU_LY_XONG') ds.push(['Đã xử lý xong', `bgSuVuXacNhanXong('${s.id}')`, 'chinh']);
  // [v16.74] Quyền đóng: Ban Quản lý hoặc tài khoản cửa hàng · [v16.89] nhân sự đang trực đúng cửa hàng của sự vụ
  const dong = v==='ADMIN' || v==='ADMINBH' || v==='QLNS' || /^QLBH/.test(v) || v==='CUA_HANG' || !!(bgCurrentCH && bgCurrentCH.ma && s.ma_ch === bgCurrentCH.ma);
  if (dong) ds.unshift(['Hoàn tất', `bgSuVuDong('${s.id}')`, ds.length ? '' : 'chinh']);
  return ds;
}

// Sự vụ trễ: còn cần xử lý, có hạn và đã quá hạn
function bgLaTre(s){ return !!s && !['DA_XU_LY_XONG','HOAN_TAT','HUY'].includes(s.trang_thai) && !!s.deadline_xu_ly && new Date(s.deadline_xu_ly).getTime() < Date.now(); }

// [v17.21] Bộ lọc đầy đủ giống admin: mức độ · trạng thái · thời gian · cửa hàng/khu vực
function bgSvApplyFilter(data, opts){
  const f = window._bgSvFilter || {};
  let out = data;
  const ma = (typeof SESSION!=='undefined' && SESSION) ? SESSION.ma : '';
  if (f.scope === 'mine') out = out.filter(s => (s.nguoi_xu_ly_ma||'') === ma);
  if (f.muc_do && f.muc_do !== 'all') out = out.filter(s => s.muc_do === f.muc_do);
  if (!(opts && opts.skipStatus)){
    const tt = Array.isArray(f.trang_thai) ? f.trang_thai : [];
    if (tt.length) out = out.filter(s => tt.some(o => bgSvMatchStatusOpt(s, o)));
  }
  if (f.time && f.time !== 'all'){
    const now = new Date();
    let from=null, to=null;
    if (f.time==='today') from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    else if (f.time==='7d') from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    else if (f.time==='30d') from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
    else if (f.time==='custom'){ if (f.from) from = new Date(f.from+'T00:00:00'); if (f.to) to = new Date(f.to+'T23:59:59'); if (from && to && from > to){ const _t=from; from=to; to=_t; } }
    if (from) out = out.filter(s => new Date(s.created_at) >= from);
    if (to) out = out.filter(s => new Date(s.created_at) <= to);
  }
  if (f.store && f.store.trim()){
    const q = f.store.trim().toLowerCase();
    out = out.filter(s => [s.ten_ch_snapshot, s.ma_ch, s.khu_vuc, s.tieu_de, s.mo_ta, s.ma_sv].filter(Boolean).join(' ').nsCo(q));
  }
  return out;
}

function bgSvSortData(data){
  const sort = (window._bgSvFilter||{}).sort || 'muc_do';
  const arr = data.slice();
  if (sort === 'cua_hang'){
    arr.sort((a,b)=>{ const c=(a.ten_ch_snapshot||a.ma_ch||'').localeCompare(b.ten_ch_snapshot||b.ma_ch||'','vi'); return c!==0?c:(new Date(b.created_at)-new Date(a.created_at)); });
  } else if (sort === 'thoi_gian'){
    arr.sort((a,b)=> new Date(b.created_at)-new Date(a.created_at));
  } else if (sort === 'thoi_han'){
    arr.sort((a,b)=>{ const da=a.deadline_xu_ly?new Date(a.deadline_xu_ly).getTime():Infinity, db=b.deadline_xu_ly?new Date(b.deadline_xu_ly).getTime():Infinity; return da!==db?da-db:(new Date(b.created_at)-new Date(a.created_at)); });
  } else {
    // [v17.47] "Mức độ" = ưu tiên theo hạn: việc CÒN HẠN lên đầu; ĐÃ XONG / Chờ CH xuống cuối
    const now = Date.now();
    const md = { KHAN_CAP:0, QUAN_TRONG:1, CAN_THIET:2 };
    const done = s => ['DA_XU_LY_XONG','HOAN_TAT'].includes(s.trang_thai);
    arr.sort((a,b)=>{ const ad=done(a), bd=done(b); if(ad!==bd) return ad?1:-1; if(!ad){ const ra=a.deadline_xu_ly?(new Date(a.deadline_xu_ly).getTime()-now):Infinity, rb=b.deadline_xu_ly?(new Date(b.deadline_xu_ly).getTime()-now):Infinity; if(ra!==rb) return ra-rb; } const da=(md[a.muc_do]??9), db=(md[b.muc_do]??9); return da!==db?da-db:(new Date(b.created_at)-new Date(a.created_at)); });
  }
  return arr;
}

function bgSvFilterBarHtml(all){
  const f = window._bgSvFilter = window._bgSvFilter || { scope:'all', muc_do:'all', trang_thai:[], time:'all', from:'', to:'', store:'', sort:'muc_do' };
  const sel = Array.isArray(f.trang_thai) ? f.trang_thai : [], nen = bgSvApplyFilter(all, { skipStatus:true });
  const o = (v,cur,lbl)=>`<option value="${v}"${cur===v?' selected':''}>${lbl}</option>`;
  const so = (k, ten, mau) => { const n = k ? nen.filter(s => bgSvMatchStatusOpt(s,k)).length : nen.length; return `<button type="button" class="${n && mau ? mau : ''}${(k ? sel.includes(k) : !sel.length)?' on':''}" onclick="bgSvToggleStatusOpt('${k}')"><span>${ten}</span><b>${n}</b></button>`; };
  return `<div class="nsq-so-dai bgn-dai nam">${so('','Tất cả')}${so('dang_xu_ly','Đang xử lý')}${so('tre','Quá hạn','loi')}${so('cho_ch_xac_nhan','Chờ xác nhận')}${so('hoan_tat','Hoàn tất')}</div>
  <div class="nsq-cu bgn-cu">
    <input type="search" id="bg-sv-store-inp" class="nsh-o tim" value="${escHtml(f.store||'')}" oninput="bgSvTim(this.value)" aria-label="Tìm sự vụ" placeholder="Tìm cửa hàng, hạng mục, nội dung…" autocomplete="off">
    <div class="bgn-loc-o mo">
      <select class="nsh-o" aria-label="Phạm vi" onchange="bgSvSetField('scope',this.value)">${o('all',f.scope,'Cả khu vực')}${o('mine',f.scope,'Giao cho tôi')}</select>
      <select class="nsh-o" aria-label="Mức độ" onchange="bgSvSetField('muc_do',this.value)">${o('all',f.muc_do,'Mọi mức độ')}${o('KHAN_CAP',f.muc_do,'Khẩn cấp')}${o('QUAN_TRONG',f.muc_do,'Quan trọng')}${o('CAN_THIET',f.muc_do,'Cần thiết')}</select>
      <select class="nsh-o" aria-label="Thời gian" onchange="bgSvSetField('time',this.value)">${o('all',f.time,'Mọi lúc')}${o('today',f.time,'Hôm nay')}${o('7d',f.time,'7 ngày qua')}${o('30d',f.time,'30 ngày qua')}${o('custom',f.time,'Khoảng ngày')}</select>
      <select class="nsh-o" aria-label="Sắp xếp" onchange="bgSvSetField('sort',this.value)">${o('muc_do',f.sort,'Việc gấp trước')}${o('cua_hang',f.sort,'Theo cửa hàng')}${o('thoi_gian',f.sort,'Mới gửi trước')}</select>
      ${f.time==='custom' ? `<input type="date" class="nsh-o" aria-label="Từ ngày" value="${escHtml(f.from||'')}" onchange="bgSvSetField('from',this.value)"><input type="date" class="nsh-o" aria-label="Đến ngày" value="${escHtml(f.to||'')}" onchange="bgSvSetField('to',this.value)">` : ''}
    </div>
  </div>`;
}
window.bgSvSetField = function(k,v){ (window._bgSvFilter=window._bgSvFilter||{})[k]=v; bgSuVuRenderFromCache(); };
let _bgSvSearchTimer = null;
window.bgSvTim = function(v){ (window._bgSvFilter=window._bgSvFilter||{}).store = v; clearTimeout(_bgSvSearchTimer); _bgSvSearchTimer = setTimeout(bgSuVuRenderFromCache, 200); };
// [v17.50] Bộ lọc trạng thái chọn nhiều cho cơ động — giống QL bàn giao
function bgSvMatchStatusOpt(s, opt){
  switch(opt){
    case 'tre': return bgLaTre(s);
    case 'dang_xu_ly': return ['MOI_TAO','DA_TIEP_NHAN','DANG_XU_LY','DA_PHAN_HOI'].includes(s.trang_thai);
    case 'cho_ch_xac_nhan': return s.trang_thai === 'DA_XU_LY_XONG';
    case 'hoan_tat': return s.trang_thai === 'HOAN_TAT';
    default: return true;
  }
}
window.bgSvToggleStatusOpt = function(v){
  const f = window._bgSvFilter = window._bgSvFilter || {};
  if (!Array.isArray(f.trang_thai)) f.trang_thai = [];
  const i = f.trang_thai.indexOf(v);
  if (!v) f.trang_thai = []; else if (i >= 0) f.trang_thai.splice(i,1); else f.trang_thai.push(v);
  bgSuVuRenderFromCache();
};

// Lộ trình xử lý — dựng từ các mốc thời gian trong bảng su_vu
function bgSuVuLoTrinh(s){
  const steps = [];
  steps.push({ lbl:'Tạo sự vụ', who:s.nguoi_tao_ten, t:s.created_at });
  if (s.thoi_gian_tiep_nhan)     steps.push({ lbl:'Tiếp nhận', who:s.nguoi_phu_trach_ten, t:s.thoi_gian_tiep_nhan });
  if (s.thoi_gian_bat_dau_xu_ly) steps.push({ lbl:'Bắt đầu xử lý', who:s.nguoi_phu_trach_ten, t:s.thoi_gian_bat_dau_xu_ly });
  if (s.thoi_gian_phan_hoi)      steps.push({ lbl:'Phản hồi'+(s.nguoi_xu_ly_ten?' · giao '+s.nguoi_xu_ly_ten:''), t:s.thoi_gian_phan_hoi });
  if (s.thoi_gian_xu_ly_xong)    steps.push({ lbl:'Đã xử lý xong', who:s.nguoi_xu_ly_ten, t:s.thoi_gian_xu_ly_xong, hi:true });
  if (s.thoi_gian_dong)          steps.push({ lbl:'Hoàn tất · đóng', who:s.nguoi_dong_ten, t:s.thoi_gian_dong, hi:true });
  return `<div class="bgn-muc"><div class="bgn-nhan">Lộ trình xử lý</div>${bgMocDocHtml(steps.map(st=>({ lbl:st.lbl, who:st.who, t:bgFmtDateTimeShort(st.t) })))}</div>`;
}

// ─── [v16.4] Đếm ngược deadline xử lý — đồng hồ chạy cho cơ động/người xử lý ───
// Deadline hiệu lực: ưu tiên giá trị lưu; thiếu thì tính từ created_at + cấp độ
function _bgEffDeadline(s){
  if (s.deadline_xu_ly) return s.deadline_xu_ly;
  if (!s.created_at) return null;
  const hrs = s.muc_do==='KHAN_CAP'?24:s.muc_do==='QUAN_TRONG'?48:168;
  return new Date(new Date(s.created_at).getTime() + hrs*3600000).toISOString();
}

// Cập nhật chữ "Còn … / Quá hạn …" của mọi dòng đang hiện (cả màn cửa hàng lẫn màn quản lý)
function bgSuVuTickCountdowns(){
  const els = document.querySelectorAll('.bgn-dem-han[data-deadline]');
  if (!els.length) { bgSuVuStopTimer(); return; }
  els.forEach(el => { const h = _bgHan(el.getAttribute('data-deadline')); if (el.textContent !== h.chu) el.textContent = h.chu; el.classList.toggle('qua', h.lop==='qua'); el.classList.toggle('sap', h.lop==='sap'); });
}

let _bgSuVuTimer = null;
function bgSuVuStartTimer(){
  bgSuVuStopTimer();
  _bgSuVuTimer = setInterval(bgSuVuTickCountdowns, 20000);
}
function bgSuVuStopTimer(){
  if (_bgSuVuTimer){ clearInterval(_bgSuVuTimer); _bgSuVuTimer = null; }
}

// ═════════════════════════════════════════════════════════════════════════
//  [Lớp 1] POPUP CHI TIẾT SỰ VỤ (cơ động) — lộ trình + ảnh + phản hồi/hoàn tất
// ═════════════════════════════════════════════════════════════════════════
window.bgSuVuOpenDetail = function(id){
  const s = (window._bgSuVuCache||[]).find(x => x.id === id);
  if (!s){ showToast('Không tìm thấy sự vụ', 'warn'); return; }
  let ov = document.getElementById('bgsv-detail');
  if (!ov){ ov = document.createElement('div'); ov.id='bgsv-detail'; document.body.appendChild(ov); }
  ov.className = 'nsh-nen';
  ov.onclick = bgSuVuCloseDetail;
  ov.innerHTML = bgSuVuDetailHtml(s);
  bgSuVuStartTimer();
};
window.bgSuVuCloseDetail = function(){ const o=document.getElementById('bgsv-detail'); if(o) o.remove(); };

function bgSuVuDetailHtml(s){
  const isOpen = !['HOAN_TAT','HUY'].includes(s.trang_thai);
  const laCD = _bgLaCoDong();

  let imgs = '';
  if (Array.isArray(s.anh_urls) && s.anh_urls.length){
    imgs = `<div class="bgn-muc"><div class="bgn-nhan">Ảnh đính kèm (${s.anh_urls.length})</div>
      <div class="bgn-anh">${s.anh_urls.map(u=>`<button type="button" onclick="bgSuVuLightbox('${escHtml(u)}')" aria-label="Xem ảnh"><img src="${escHtml(u)}" loading="lazy" alt=""></button>`).join('')}</div></div>`;
  }
  const baoLai = s.so_lan_bao_lai>1 ? `<div class="bgn-sv-lai">Cửa hàng đã báo lại <b>${s.so_lan_bao_lai} lần</b> · cùng một sự vụ, không tạo mới</div>` : '';
  const phanHoiCu = s.phan_hoi_xu_ly ? `<div class="bgn-sv-dap"><b>Phản hồi gần nhất:</b> ${escHtml(s.phan_hoi_xu_ly)}</div>` : '';
  const thaoTac = laCD && isOpen, nut = laCD ? [] : bgSvNut(s);
  const o = (ten, v) => `<div><dt>${ten}</dt><dd>${v||'–'}</dd></div>`, han = isOpen && s.trang_thai !== 'DA_XU_LY_XONG' ? _bgEffDeadline(s) : null;

  return `<div class="nsh-hop ngan bgsv-detail-sheet" onclick="event.stopPropagation()">
    <div class="nsh-hop-dau">
      <h3>${escHtml(s.ten_ch_snapshot||s.ma_ch||'')}</h3>
      <button class="nsh-icon" aria-label="Đóng" onclick="bgSuVuCloseDetail()">${BG_IC.x}</button>
    </div>
    <div class="nsh-hop-than">
      <div class="bgn-sv-dau">${bgNhanMucDo(s.muc_do)}${bgNhanTrangThai(s.trang_thai, BG_TEN_TT[s.trang_thai]||s.trang_thai)}<span class="bgn-day"></span>${bgHanHtml(han)}</div>
      <div class="bgn-sv-ten lon">${escHtml(s.tieu_de||'')}</div>
      ${s.mo_ta?`<div class="bgn-sv-mo">${escHtml(s.mo_ta)}</div>`:''}
      ${baoLai}
      <dl class="bgn-the">${o('Người gửi', escHtml(s.nguoi_tao_ten||''))}${o('Gửi lúc', bgFmtDateTimeShort(s.created_at))}${o('Người xử lý', escHtml(s.nguoi_xu_ly_ten||'Chưa giao'))}${o('Hạn xử lý', han ? bgFmtDateTimeShort(han) : '')}${s.ma_sv ? o('Mã sự vụ', escHtml(s.ma_sv)) : ''}</dl>
      ${imgs}
      ${laCD ? bgSuVuDetailFlow(s) : bgSuVuLoTrinh(s)}
      ${phanHoiCu}
      ${thaoTac?`<div class="bgn-muc">
        <div class="nsh-truong"><label for="bgsv-ph-noidung">Trao đổi với cửa hàng (tùy chọn)</label>
          <textarea id="bgsv-ph-noidung" class="nsh-o" rows="3" placeholder="Nhập nội dung phản hồi nếu cần..."></textarea></div>
        <div class="nsh-truong"><label for="bgsv-ph-deadline">Gia hạn đến:</label>
          <input type="datetime-local" id="bgsv-ph-deadline" class="nsh-o"></div>
      </div>`:''}
    </div>
    ${thaoTac?`<div class="nsh-hop-chan">
      <button class="nsh-nut phu" id="bgsv-ph-btn" onclick="bgSuVuDetailPhanHoi('${s.id}')">Gửi phản hồi</button>
      <button class="nsh-nut" onclick="bgSuVuDetailHoanTat('${s.id}')">Đã xử lý</button>
    </div>`:nut.length?`<div class="nsh-hop-chan">${nut.map(n => `<button class="nsh-nut${n[2]==='chinh'?'':' phu'}" onclick="bgSuVuCloseDetail();${n[1]}">${n[0]}</button>`).join('')}</div>`:''}
  </div>`;
}

// Lộ trình kết nối: tạo → điều phối → tiếp nhận → phản hồi → xong → hoàn tất
function bgSuVuDetailFlow(s){
  const team = window._bgCoDongNhom || [];
  const steps = [];
  steps.push({ lbl:'Cửa hàng tạo sự vụ', who:s.nguoi_tao_ten, t:s.created_at });
  steps.push({ lbl:'Điều phối', who:'Ban quản lý', t:null });
  const xlWho = s.nguoi_xu_ly_ten || (team.length ? team.join(', ') : 'Cơ động khu vực');
  steps.push({ lbl: s.thoi_gian_xu_ly_xong ? 'Đã xử lý xong' : 'Đang xử lý', who: xlWho, t: s.thoi_gian_xu_ly_xong || s.thoi_gian_bat_dau_xu_ly });
  if (s.thoi_gian_phan_hoi) steps.push({ lbl:'Phản hồi cửa hàng', who:s.nguoi_xu_ly_ten, t:s.thoi_gian_phan_hoi });
  if (s.thoi_gian_dong) steps.push({ lbl:'Hoàn tất & đóng', who:s.nguoi_dong_ten, t:s.thoi_gian_dong });
  return `<div class="bgn-muc"><div class="bgn-nhan">Lộ trình xử lý</div>${bgMocDocHtml(steps.map(st=>({ lbl:st.lbl, who:st.who, t:st.t?bgFmtDateTimeShort(st.t):'' })))}</div>`;
}

window.bgSuVuLightbox = function(url){ nsXemAnh([url], 0); };   // [v18.249] bộ xem ảnh chung

window.bgSuVuDetailPhanHoi = async function(id){
  const elN = document.getElementById('bgsv-ph-noidung');
  const noidung = (elN && elN.value || '').trim();
  if (!noidung){ showToast('Nhập nội dung phản hồi', 'warn'); return; }
  const elD = document.getElementById('bgsv-ph-deadline');
  let deadline = null;
  if (elD && elD.value){ const d = new Date(elD.value); if (!isNaN(d.getTime())) deadline = d.toISOString(); }
  const btn = document.getElementById('bgsv-ph-btn'); if (btn){ btn.disabled=true; btn.textContent='Đang gửi...'; }
  try {
    const { data, error } = await supa.rpc('fn_su_vu_co_dong_phan_hoi', {
      p_id:id, p_ma_nv:SESSION.ma, p_ten_nv:SESSION.ten||SESSION.hoTen||'', p_noi_dung:noidung, p_deadline:deadline
    });
    if (error || (data&&data.ok===false)) throw new Error((data&&data.error)||(error||{}).message);
    showToast('✓ Đã gửi phản hồi', 'ok');
    bgSuVuCloseDetail(); bgRenderSuVu();
  } catch(e){ if (btn){ btn.disabled=false; btn.textContent='Gửi phản hồi'; } showToast('⚠ '+e.message, 'warn'); }
};

// Hoàn tất + HOÀN TÁC 10 GIÂY (hành động chỉ thực thi sau 10s)
window.bgSuVuDetailHoanTat = function(id){
  bgSuVuCloseDetail();
  bgUndoBar('Đã đánh dấu xử lý xong · chờ cửa hàng đóng sự vụ', async ()=>{
    try {
      const { data, error } = await supa.rpc('fn_su_vu_co_dong_xong', { p_id:id, p_ma_nv:SESSION.ma, p_ten_nv:SESSION.ten||SESSION.hoTen||'' });
      if (error || (data&&data.ok===false)) throw new Error((data&&data.error)||(error||{}).message);
      showToast('✓ Đã đánh dấu xử lý xong', 'ok');
    } catch(e){ showToast('⚠ '+e.message, 'warn'); }
    bgRenderSuVu();
  }, 10);
};

// ─── Thanh hoàn tác dùng chung (10 giây) ───
let _bgUndoTimer = null, _bgUndoCommit = null;
function bgUndoBar(msg, onCommit, seconds){
  seconds = seconds || 10;
  bgUndoClear();
  let bar = document.getElementById('bg-undo-bar');
  if (!bar){ bar = document.createElement('div'); bar.id='bg-undo-bar'; document.body.appendChild(bar); }
  bar.className = 'bgn-hoantac';
  _bgUndoCommit = onCommit;
  let left = seconds;
  const render = ()=>{
    bar.innerHTML = `<span>${escHtml(msg)}</span><button id="bg-undo-btn">Hoàn tác (${left})</button>`;
    const b = document.getElementById('bg-undo-btn'); if (b) b.onclick = bgUndoCancel;
  };
  render();
  _bgUndoTimer = setInterval(()=>{ left--; if (left<=0){ bgUndoFire(); } else render(); }, 1000);
}
function bgUndoClear(){ if(_bgUndoTimer){ clearInterval(_bgUndoTimer); _bgUndoTimer=null; } const b=document.getElementById('bg-undo-bar'); if(b) b.remove(); }
function bgUndoCancel(){ _bgUndoCommit=null; bgUndoClear(); showToast('Đã hoàn tác', 'ok'); }
async function bgUndoFire(){ const fn=_bgUndoCommit; _bgUndoCommit=null; bgUndoClear(); if(fn) await fn(); }

// Cơ động / người xử lý xác nhận đã xử lý xong
window.bgSuVuXacNhanXong = async function(id){
  if (!await bgHoi('Xác nhận bạn đã xử lý xong sự vụ này?\nCửa hàng sẽ kiểm tra rồi xác nhận hoàn tất.', 'Đã xử lý xong', 'Xác nhận')) return;
  if (window._svActing) return; window._svActing = true;
  try {
    const { data, error } = await supa.rpc('fn_su_vu_xac_nhan_xong', {
      p_id:id, p_ma_nv:SESSION.ma, p_ten_nv:SESSION.ten||SESSION.hoTen||''
    });
    if (error || (data&&data.ok===false)) throw new Error((data&&data.error)||(error||{}).message);
    showToast('✓ Đã báo xử lý xong · chờ cửa hàng xác nhận', 'ok');
    bgRenderSuVu();
  } catch(e){ showToast('⚠ '+e.message, 'warn'); }
  finally { window._svActing = false; }
};

// Nhân viên / cửa hàng xác nhận hoàn tất & đóng
window.bgSuVuDong = async function(id){
  const note = await _mucBGPrompt('Ghi chú khi đóng (tùy chọn):', '', 'Đóng sự vụ');
  if (note === null) return;
  if (window._svActing) return; window._svActing = true;
  try {
    // [v16.74] Vai trò đóng đúng theo loại tài khoản (khớp constraint su_vu)
    const _V = SESSION.vaiTro || '';
    const vaiTroDong = _V === 'CUA_HANG' ? 'TAI_KHOAN_CH'
                     : (_V==='ADMIN'||_V==='ADMINBH'||_V==='QLNS'||/^QLBH/.test(_V)) ? 'QUAN_LY'
                     : 'TRUONG_CA';
    const { data, error } = await supa.rpc('fn_su_vu_dong', {
      p_id:id, p_ma_nv:SESSION.ma, p_ten_nv:SESSION.ten||SESSION.hoTen||'',
      p_vai_tro_dong:vaiTroDong, p_ghi_chu:note||null
    });
    if (error || (data&&data.ok===false)) throw new Error((data&&data.error)||(error||{}).message);
    showToast('✓ Đã xác nhận hoàn tất & đóng sự vụ', 'ok');
    bgRenderSuVu();
  } catch(e){ showToast('⚠ '+e.message, 'warn'); }
  finally { window._svActing = false; }   // [fix-svdong] handler DUY NHẤT thiếu reset cờ → kẹt global, chặn im lặng mọi lần đóng sau
};

function bgFmtDateTimeShort(s){
  if (!s) return '';
  const d = new Date(s);
  return pad(d.getDate())+'/'+pad(d.getMonth()+1)+' ' + pad(d.getHours())+':'+pad(d.getMinutes());
}

// ═════════════════════════════════════════════════════════════════════════
//  TAB 3: TIMELINE — "bản tin" biên bản bàn giao
//  Filter chip: Tất cả / Có ảnh / Có sự vụ / Khẩn cấp
//  Card visual: thumbnail ảnh + tóm tắt (tiền, items VD, sự vụ)
//  Group theo ngày: Hôm nay / Hôm qua / DD/MM
// ═════════════════════════════════════════════════════════════════════════
//  [v13.26] TIMELINE NV — 2 mode Đơn/Ảnh + dropdown filter
// ═════════════════════════════════════════════════════════════════════════
let bgTimelineMode = 'don';       // 'don' | 'anh'
let bgTimelineCond = 'all';       // 'all' | 'binh_thuong' | 'co_su_vu' | 'KHAN_CAP'
let bgTimelineDay = 'all';        // 'all' | 'today' | '7d' | '30d'
let bgTimelineCache = null;

async function bgRenderTimeline(){
  const list = document.getElementById('bg-timeline-list');
  if (!bgTimelineCache) {
    list.innerHTML = '<div class="ns-empty">Đang tải...</div>';
    if (!bgCurrentCH){ list.innerHTML = '<div class="nsh-trong">Chưa xác định cửa hàng.</div>'; return; }
    try {
      // [v13.26] fn_bg_timeline_list — JOIN ban_giao_anh để có anh_urls
      const { data, error } = await supa.rpc('fn_bg_timeline_list', {
        p_ma_ch: bgCurrentCH.ma, p_limit: 1000000
      });
      if (error) throw error;
      bgTimelineCache = Array.isArray(data) ? data : [];
    } catch(e){
      list.innerHTML = nsLoiHtml(e.message, 'bgRenderTimeline()');
      return;
    }
  }
  bgRenderTimelineMode();
}

function bgRenderTimelineMode(){
  const list = document.getElementById('bg-timeline-list');
  const all = bgTimelineCache || [];

  // Apply filters
  let arr = all.slice();
  if (bgTimelineCond === 'binh_thuong') arr = arr.filter(b => (b.so_su_vu||0) === 0);
  else if (bgTimelineCond === 'co_su_vu') arr = arr.filter(b => (b.so_su_vu||0) > 0);
  else if (bgTimelineCond === 'KHAN_CAP') arr = arr.filter(b => (b.so_su_vu_khan||0) > 0);

  if (bgTimelineDay !== 'all') {
    const now = new Date(); now.setHours(0,0,0,0);
    let from;
    if (bgTimelineDay === 'today') from = nsNgayVN(now);
    else if (bgTimelineDay === '7d') {
      const d = new Date(now); d.setDate(d.getDate()-7);
      from = nsNgayVN(d);
    } else {
      const d = new Date(now); d.setDate(d.getDate()-30);
      from = nsNgayVN(d);
    }
    arr = arr.filter(b => b.ngay_ban_giao >= from);
  }

  const o = (v,cur,l) => `<option value="${v}"${cur===v?' selected':''}>${l}</option>`;
  const header = `<div class="nsq-cu bgn-cu">
      <div class="bgn-loc-o mo">
        <select class="nsh-o" aria-label="Thời gian" onchange="bgSetTimelineDay(this.value)">${o('all',bgTimelineDay,'Mọi thời gian')}${o('today',bgTimelineDay,'Hôm nay')}${o('7d',bgTimelineDay,'7 ngày qua')}${o('30d',bgTimelineDay,'30 ngày qua')}</select>
        <select class="nsh-o" aria-label="Tình trạng" onchange="bgSetTimelineCond(this.value)">${o('all',bgTimelineCond,'Mọi tình trạng')}${o('binh_thuong',bgTimelineCond,'Bình thường')}${o('co_su_vu',bgTimelineCond,'Có sự vụ')}${o('KHAN_CAP',bgTimelineCond,'Khẩn cấp')}</select>
      </div>
      <span class="nsq-dem"><b>${arr.length}</b> biên bản</span>
      <div class="nsh-doan day bgn-doan" role="group" aria-label="Cách xem"><button class="${bgTimelineMode==='don'?'on':''}" onclick="bgSetTimelineMode('don')">Biên bản</button><button class="${bgTimelineMode==='anh'?'on':''}" onclick="bgSetTimelineMode('anh')">Ảnh</button></div>
    </div>`;
  list.innerHTML = header + (bgTimelineMode === 'anh' ? bgRenderTimelineAnh(arr) : bgRenderTimelineDon(arr));
}

function bgRenderTimelineDon(arr) {
  if (arr.length === 0) return '<div class="nsq-ds"><div class="nsh-trong">Không có biên bản phù hợp.</div></div>';
  const byDay = {};
  arr.forEach(b => { (byDay[b.ngay_ban_giao] = byDay[b.ngay_ban_giao] || []).push(b); });
  return `<div class="nsq-ds bgn-bbb mot"><div class="nsq-dau"><span>Giờ</span><span>Người giao</span><span class="phai">Tổng tiền</span><span class="giua">Không đạt</span><span class="giua">Sự vụ</span><span class="giua">Ảnh</span></div>`
    + Object.keys(byDay).sort((a,b)=>b.localeCompare(a)).map(d => `<div class="nsq-nhom">${bgFmtDayVN(d)}<span>${byDay[d].length} biên bản</span></div>${byDay[d].map(b => bgBbDongHtml(b, { chon:null })).join('')}`).join('') + '</div>';
}

function bgRenderTimelineAnh(arr) {
  const items = [];
  arr.forEach(b => {
    if (!b.anh_urls) return;
    b.anh_urls.forEach(url => items.push({
      url, ban_giao_id: b.id, ngay: b.ngay_ban_giao,
      time: b.gio_ban_giao, by: b.nguoi_ban_giao_ten,
      khan: (b.so_su_vu_khan||0) > 0
    }));
  });
  if (items.length === 0) return '<div class="nsq-ds"><div class="nsh-trong">Không có ảnh phù hợp.</div></div>';
  const byDay = {};
  items.forEach(it => {
    if (!byDay[it.ngay]) byDay[it.ngay] = [];
    byDay[it.ngay].push(it);
  });
  const days = Object.keys(byDay).sort((a,b)=>b.localeCompare(a));
  return days.map(d => `
    <div class="bg-tl-daysep">${bgFmtDayVN(d)} · ${byDay[d].length} ảnh</div>
    <div class="bg-tl-anh-grid">
      ${byDay[d].map(it => `
        <div class="bg-tl-anh-cell${it.khan?' khan':''}" onclick="bgViewImage('${it.url}')">
          <img src="${it.url}" loading="lazy">
          <div class="bg-tl-anh-meta">${(it.time||'').slice(0,5)} · ${escHtml(it.by||'?')}</div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

window.bgSetTimelineMode = function(m){ bgTimelineMode = m; bgRenderTimelineMode(); };
window.bgSetTimelineCond = function(c){ bgTimelineCond = c; bgRenderTimelineMode(); };
window.bgSetTimelineDay = function(d){ bgTimelineDay = d; bgRenderTimelineMode(); };

window.bgViewImage = function(url){ nsXemAnh([url], 0); };

window.bgOpenBanGiaoDetail = async function(id){
  // Modal full-screen với loading
  const m = document.createElement('div');
  m.className = 'nsh-nen bgql-modal-bg bgdetail-bg';
  m.onclick = e => { if (e.target === m) m.remove(); };
  m.innerHTML = `<div class="nsh-hop ngan">
    <div class="nsh-hop-dau">
      <h3>Chi tiết biên bản</h3>
      <button class="nsh-icon" aria-label="Đóng" onclick="this.closest('.bgql-modal-bg').remove()">${BG_IC.x}</button>
    </div>
    <div class="nsh-hop-than" id="bgdetail-body"><div class="ns-empty">Đang tải...</div></div>
  </div>`;
  document.body.appendChild(m);
  try {
    // [v13.38] Load detail + trạng thái xác nhận song song
    const [detailRes, xnRes] = await Promise.all([
      supa.rpc('fn_ban_giao_detail', { p_id: id }),
      supa.rpc('fn_bg_xac_nhan_status', { p_ids: [id] }).then(r=>r).catch(()=>({data:null}))
    ]);
    const { data, error } = detailRes;
    if (error) throw error;
    if (!data || data.ok === false) throw new Error((data&&data.error)||'Lỗi');
    const xn = (xnRes.data && xnRes.data[0]) || null;
    document.getElementById('bgdetail-body').innerHTML = bgXacNhanHtml(id, xn) + bgDetailRenderHtml(data) + bgXoaBtnHtml(id, (data.su_vu||[]).length);
  } catch(e){
    document.getElementById('bgdetail-body').innerHTML = nsLoiHtml(e.message||'', "this.closest('.bgdetail-bg').remove();bgOpenBanGiaoDetail('"+id+"')");
  }
};

// [v13.38] Section xác nhận biên bản — badge + nút cho QL
function bgXacNhanHtml(id, xn){
  const isQL = SESSION && ['ADMIN','QLNS','QLBH'].some(r => (SESSION.vaiTro||'').startsWith(r));
  const daXN = xn && xn.trang_thai === 'DA_XAC_NHAN';
  if (daXN) {
    const t = xn.thoi_gian_xac_nhan ? new Date(xn.thoi_gian_xac_nhan) : null;
    const tStr = t ? pad(t.getHours())+':'+pad(t.getMinutes())+' '+pad(t.getDate())+'/'+pad(t.getMonth()+1) : '';
    return `<div class="bgd-xn bgd-xn-ok nsh-bao dat">
      Đã xác nhận bởi <b>${escHtml(xn.nguoi_xac_nhan_ten||'QL')}</b>${tStr?' · '+tStr:''}
    </div>`;
  }
  if (isQL) {
    return `<div class="bgd-xn bgd-xn-pending nsh-bao cho">
      <span>Biên bản chưa được xác nhận</span>
      <button class="nsh-nut nho" onclick="bgXacNhanBienBan('${id}', this)">Xác nhận đã kiểm tra</button>
    </div>`;
  }
  return `<div class="bgd-xn bgd-xn-pending nsh-bao cho"><span>Chờ quản lý xác nhận</span></div>`;
}

window.bgXacNhanBienBan = async function(id, btn){
  if (btn) { btn.disabled = true; btn.textContent = 'Đang xác nhận...'; }
  try {
    const { data, error } = await supa.rpc('fn_bg_xac_nhan', {
      p_id: id, p_ma_nv: SESSION.ma, p_ten: SESSION.ten || SESSION.hoTen || ''
    });
    if (error || (data && data.ok === false)) throw new Error((data&&data.error)||(error||{}).message);
    showToast('✓ Đã xác nhận biên bản · NV sẽ nhận thông báo', 'ok');
    try { const b = (typeof bgqlTimelineCache !== 'undefined' && bgqlTimelineCache || []).find(x => x.id === id); if (b) { b._xn = true; b._xn_ten = SESSION.ten||SESSION.hoTen||''; bgqlRenderTimeline(); } } catch(_){}   // dòng ngoài danh sách đổi theo
    // Update section tại chỗ
    const sec = document.querySelector('.bgd-xn');
    if (sec) {
      sec.className = 'bgd-xn bgd-xn-ok nsh-bao dat';
      const now = new Date();
      sec.innerHTML = `Đã xác nhận bởi <b>${escHtml(SESSION.ten||SESSION.hoTen||'')}</b> · ${pad(now.getHours())}:${pad(now.getMinutes())} ${pad(now.getDate())}/${pad(now.getMonth()+1)}`;
    }
  } catch(e){
    if (btn) { btn.disabled = false; btn.textContent = 'Xác nhận đã kiểm tra'; }
    showToast('⚠ ' + e.message, 'warn');
  }
};

// [v18.183] Nút XÓA biên bản — CHỈ ADMIN. Xóa sạch: ảnh (DB+storage), tài sản, hàng hóa,
//   xác nhận (cascade) + sự vụ kèm (cascade audit/người xem). Xác nhận 2 bước, không khôi phục.
function bgXoaBtnHtml(id, soSV){
  const isAdmin = (typeof SESSION !== 'undefined') && SESSION && String(SESSION.vaiTro||'').toUpperCase() === 'ADMIN';
  if (!isAdmin) return '';
  return '<div class="bgn-muc">'
    + '<button class="nsh-nut nguy-phu full" onclick="bgXoaBienBan(\''+id+'\','+(soSV||0)+',this)">Xóa biên bản này</button>'
    + '<div class="bgn-chu-nho">Chỉ ADMIN · Xóa sẽ gỡ toàn bộ: ảnh, mục tài sản, hàng hóa, xác nhận'
    + (soSV>0 ? (' và <b>'+soSV+' sự vụ kèm</b>') : '')
    + ' — KHÔNG khôi phục được.</div>'
    + '</div>';
}

window.bgXoaBienBan = async function(id, soSV, btn){
  let msg = 'Xóa vĩnh viễn biên bản này?\n\nSẽ xóa luôn:\n• Ảnh biên bản\n• Mục tài sản + hàng hóa\n• Xác nhận';
  if (soSV > 0) msg += '\n• ' + soSV + ' sự vụ kèm (và lịch sử xử lý)';
  msg += '\n\nKHÔNG thể khôi phục.';
  if (!await bgHoi(msg, 'Xóa biên bản', 'Xóa', true)) return;
  if (!await bgHoi('Chắc chắn xóa? Bấm Xóa lần nữa để xác nhận.', 'Xóa biên bản', 'Xóa', true)) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Đang xóa...'; }
  try {
    const { data, error } = await supa.rpc('fn_ban_giao_xoa', { p_id: id, p_ma_admin: SESSION.ma });
    if (error || !data || data.ok === false) throw new Error((data&&data.error) || (error&&error.message) || 'Lỗi xóa');
    // Xóa file ảnh trong storage (DB rows đã cascade)
    try {
      const paths = Array.isArray(data.anh_paths) ? data.anh_paths : [];
      if (paths.length) await supa.storage.from('bien-ban-ban-giao').remove(paths);
    } catch(_){}
    showToast('✓ Đã xóa biên bản' + (data.so_su_vu_da_xoa>0 ? (' + '+data.so_su_vu_da_xoa+' sự vụ') : ''), 'ok');
    const bg = document.querySelector('.bgdetail-bg'); if (bg) bg.remove();
    // Gỡ khỏi Timeline (Quản lý) ngay, không cần tải lại
    try {
      if (typeof bgqlTimelineCache !== 'undefined' && Array.isArray(bgqlTimelineCache)){
        bgqlTimelineCache = bgqlTimelineCache.filter(b => b.id !== id);
        if (typeof bgqlRenderTimeline === 'function') bgqlRenderTimeline();
      }
    } catch(_){}
  } catch(e){
    if (btn) { btn.disabled = false; btn.textContent = 'Xóa biên bản này'; }
    showToast('⚠ ' + (e.message || 'Lỗi xóa'), 'warn');
  }
};

function bgDetailRenderHtml(d){
  const h = d.header || {};
  const dt = new Date(h.created_at);
  const dateStr = pad(dt.getDate())+'/'+pad(dt.getMonth()+1)+'/'+dt.getFullYear()
    +' · '+pad(dt.getHours())+':'+pad(dt.getMinutes());
  const fmt = n => (n||0).toLocaleString('vi-VN');
  
  // Tiền section
  const tienHtml = `<div class="bgd-section">
    <div class="bgd-section-l">Tiền mặt</div>
    <div class="bgd-tien-row"><span>Tiền mặt két & kho</span><b>${fmt(h.tien_mat_ket)} đ</b></div>
    ${h.tien_mat_ket_ghi_chu?`<div class="bgd-note">${escHtml(h.tien_mat_ket_ghi_chu)}</div>`:''}
    <div class="bgd-tien-row"><span>Tiền bán hàng trong ca</span><b>${fmt(h.tien_ban_hang)} đ</b></div>
    ${h.tien_ban_hang_ghi_chu?`<div class="bgd-note">${escHtml(h.tien_ban_hang_ghi_chu)}</div>`:''}
    <div class="bgd-tien-row"><span>Tiền chi trong ca</span><b>${fmt(h.tien_chi)} đ</b></div>
    ${h.tien_chi_ghi_chu?`<div class="bgd-note">${escHtml(h.tien_chi_ghi_chu)}</div>`:''}
    <div class="bgd-tien-tong"><span>Tổng bàn giao</span><b>${fmt(h.tien_tong)} đ</b></div>
  </div>`;

  // Items không đạt
  const itemsKD = Array.isArray(d.items_kd) ? d.items_kd : [];
  const KV_LABEL = { 1: 'Mặt tiền, hạ tầng', 2: 'Quầy thu ngân & IT', 4: 'Kho, sinh hoạt, công cụ' };
  const itemsHtml = itemsKD.length === 0 
    ? `<div class="bgd-section">
        <div class="bgd-section-l">Tài sản · ${d.so_item_dat||0} mục bình thường, ${d.so_item_kd||0} có vấn đề</div>
        <div class="bgd-allok">Tất cả ${d.so_item_dat||0} tài sản đều bình thường</div>
       </div>`
    : `<div class="bgd-section">
        <div class="bgd-section-l">Tài sản có vấn đề · ${itemsKD.length}/${(d.so_item_dat||0)+(d.so_item_kd||0)}</div>
        ${itemsKD.map(it => `<div class="bgd-kd-row">
          <div class="bgd-kd-name">${escHtml(it.ten_hang_muc||'')}<small> · ${escHtml(KV_LABEL[it.khu_vuc]||('KV'+it.khu_vuc))}</small></div>
          ${it.ghi_chu?`<div class="bgd-kd-note">${escHtml(it.ghi_chu)}</div>`:''}
        </div>`).join('')}
       </div>`;

  // Hàng hóa
  const hang = Array.isArray(d.hang) ? d.hang : [];
  let hangHtml = '';
  if (hang.length > 0) {
    const KV_L = { SANH:'Trưng bày', KHO:'Kho', NIEM_PHONG:'Niêm phong' };
    const byKV = {};
    hang.forEach(r => { if (!byKV[r.khu_vuc]) byKV[r.khu_vuc] = []; byKV[r.khu_vuc].push(r); });
    hangHtml = `<div class="bgd-section">
      <div class="bgd-section-l">Hàng hóa & tồn kho</div>
      ${Object.keys(byKV).map(kv => `
        <div class="bgd-hang-kv">${KV_L[kv]||kv}</div>
        ${byKV[kv].map(r => `<div class="bgd-tien-row">
          <span>${escHtml(r.nhom_hang||'')}</span>
          <b>${r.so_luong_thuc_te ?? '-'}</b>
        </div>${r.ghi_chu?`<div class="bgd-note">${escHtml(r.ghi_chu)}</div>`:''}`).join('')}
      `).join('')}
    </div>`;
  }

  // Ảnh
  const anhArr = Array.isArray(d.anh) ? d.anh : [];
  const anhHtml = anhArr.length === 0 ? '' : `<div class="bgd-section">
    <div class="bgd-section-l">Ảnh biên bản giấy · ${anhArr.length}</div>
    <div class="bgn-anh">
      ${anhArr.map(url => `<button type="button" onclick="bgViewImage('${url}')" aria-label="Xem ảnh"><img src="${url}" loading="lazy" alt=""></button>`).join('')}
    </div>
  </div>`;

  // Sự vụ
  const sv = Array.isArray(d.su_vu) ? d.su_vu : [];
  const svHtml = sv.length === 0 ? '' : `<div class="bgd-section">
    <div class="bgd-section-l">Sự vụ phát sinh · ${sv.length}</div>
    ${sv.map(s => {
      const stLbl = BG_TEN_TT[s.trang_thai]||s.trang_thai;
      let dl = '';
      if (s.deadline_xu_ly) {
        const ddt = new Date(s.deadline_xu_ly);
        const past = ddt < new Date() && !['HOAN_TAT','HUY'].includes(s.trang_thai);
        dl = `<div class="bgn-sv-phu">Hạn xử lý: ${pad(ddt.getDate())}/${pad(ddt.getMonth()+1)} ${pad(ddt.getHours())}:${pad(ddt.getMinutes())}${past?' · <b class="bgn-do">quá hạn</b>':''}</div>`;
      }
      return `<div class="bgd-sv">
        <div class="bgn-sv-dau">${bgNhanMucDo(s.muc_do)}<span class="bgn-day"></span>${bgNhanTrangThai(s.trang_thai, stLbl)}</div>
        <div class="bgn-sv-ten">${escHtml(s.tieu_de||'')}</div>
        ${s.mo_ta?`<div class="bgn-sv-mo">${escHtml(s.mo_ta)}</div>`:''}
        ${s.phan_hoi_xu_ly?`<div class="bgn-sv-dap"><b>Phản hồi:</b> ${escHtml(s.phan_hoi_xu_ly)}</div>`:''}${dl}
      </div>`;
    }).join('')}
  </div>`;

  return `
    <div class="bgd-head">
      <div class="bgd-h-ch">${escHtml(h.ten_ch_snapshot||h.ma_ch||'?')}</div>
      <div class="bgd-h-by">${escHtml(h.nguoi_ban_giao_ten||'?')} · ${escHtml(h.nguoi_ban_giao_chuc_vu||'')}</div>
      <div class="bgd-h-time">${dateStr}</div>
    </div>
    ${tienHtml}
    ${itemsHtml}
    ${hangHtml}
    ${anhHtml}
    ${svHtml}
    ${h.ghi_chu_chung?`<div class="bgd-section"><div class="bgd-section-l">Ghi chú</div><div class="bgn-sv-mo">${escHtml(h.ghi_chu_chung)}</div></div>`:''}
  `;
}

function bgFmtDayVN(d){
  if (!d) return '';
  const dt = new Date(String(d).slice(0,10) + 'T00:00:00');   // giờ máy, không phải giờ quốc tế → "Hôm nay" mới khớp
  const today = new Date(); today.setHours(0,0,0,0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
  if (dt.getTime() === today.getTime()) return 'Hôm nay · ' + pad(dt.getDate()) + '/' + pad(dt.getMonth()+1);
  if (dt.getTime() === yesterday.getTime()) return 'Hôm qua · ' + pad(dt.getDate()) + '/' + pad(dt.getMonth()+1);
  return pad(dt.getDate()) + '/' + pad(dt.getMonth()+1) + '/' + dt.getFullYear();
}

// ─── Utility ──────────────────────────────────────────────────────────
// (pad, escHtml, showToast là global từ core/02-system.js)


// ═════════════════════════════════════════════════════════════════════════
//  [v13.35] CONFIRM SCREEN — tổng hợp CÓ/KHÔNG trước khi gửi
// ═════════════════════════════════════════════════════════════════════════
window.bgOpenConfirmSubmit = function(){
  // Tổng hợp items theo trạng thái
  const groupsTS = bgGroups.filter(g => g.type === 'taisan');
  const allItems = [];
  groupsTS.forEach(g => g.items.forEach(it => allItems.push({ g, it })));
  
  const itemsDat = [];     // DAT
  const itemsKhongCo = []; // KHONG_CO
  const itemsVD = [];      // VAN_DE
  const itemsChua = [];    // chưa chọn
  
  allItems.forEach(({g, it}) => {
    const st = bgState[it.id];
    if (!st || !st.status) { itemsChua.push({ g, it }); return; }
    if (st.status === 'BT') itemsDat.push({ g, it });
    else if (st.status === 'KO') itemsKhongCo.push({ g, it });
    else if (st.status === 'VD') itemsVD.push({ g, it, mota: st.mo_ta });
  });
  
  const groupItems = items => {
    const byKV = {};
    items.forEach(({ g, it, mota }) => {
      const kv = it.khu_vuc || g.khu_vuc || '?';   // [v19] nhóm không mang khu_vuc → trước đây hiện "Khu vực NaN"
      if (!byKV[kv]) byKV[kv] = [];
      byKV[kv].push({ ten: it.ten, mota });
    });
    return byKV;
  };
  const datByKV = groupItems(itemsDat);
  const khongByKV = groupItems(itemsKhongCo);
  const vdByKV = groupItems(itemsVD);
  
  const kvLabel = kv => kv === 1 ? 'Khu vực 1 - Mặt tiền' 
    : kv === 2 ? 'Khu vực 2 - Quầy thu ngân' 
    : kv === 4 ? 'Khu vực 4 - Kho/Sinh hoạt' 
    : ((bgGroups.find(g => g.key === 'ts_kv'+kv)||{}).ten || `Khu vực ${kv}`);
  
  const renderKVList = (byKV, showMota) => {
    if (Object.keys(byKV).length === 0) return '<div class="bg-cf-empty">Không có hạng mục nào</div>';
    return Object.keys(byKV).sort().map(kv => `
      <div class="bg-cf-kv">
        <div class="bg-cf-kv-l">${escHtml(kvLabel(parseInt(kv,10)))}</div>
        <div class="bg-cf-items">
          ${byKV[kv].map(it => `<div class="bg-cf-item">
            <span>${escHtml(it.ten)}</span>
            ${showMota && it.mota?`<small>${escHtml(it.mota)}</small>`:''}
          </div>`).join('')}
        </div>
      </div>`).join('');
  };
  
  // Build modal
  const m = document.createElement('div');
  m.className = 'nsh-nen bgql-modal-bg';
  m.onclick = e => { if (e.target === m) m.remove(); };
  m.innerHTML = `
    <div class="nsh-hop">
      <div class="nsh-hop-dau">
        <h3>Xác nhận trước khi gửi</h3>
        <button class="nsh-icon" aria-label="Đóng" onclick="this.closest('.bgql-modal-bg').remove()">${BG_IC.x}</button>
      </div>
      <div class="nsh-hop-than">
        <div class="bg-cf-summary">
          <div class="bg-cf-stat dat">
            <div class="bg-cf-stat-v">${itemsDat.length}</div>
            <div class="bg-cf-stat-l">Bình thường</div>
          </div>
          <div class="bg-cf-stat khong">
            <div class="bg-cf-stat-v">${itemsKhongCo.length}</div>
            <div class="bg-cf-stat-l">Không có</div>
          </div>
          <div class="bg-cf-stat vd">
            <div class="bg-cf-stat-v">${itemsVD.length}</div>
            <div class="bg-cf-stat-l">Có vấn đề</div>
          </div>
          ${itemsChua.length>0?`<div class="bg-cf-stat chua">
            <div class="bg-cf-stat-v">${itemsChua.length}</div>
            <div class="bg-cf-stat-l">Chưa chọn</div>
          </div>`:''}
        </div>
        
        ${itemsChua.length > 0 ? `<div class="nsh-bao cho">
          Còn ${itemsChua.length} hạng mục chưa chọn trạng thái. Vẫn có thể gửi (mặc định "Không có").
        </div>` : ''}
        
        ${itemsVD.length > 0 ? `<div class="bg-cf-sec">
          <div class="bg-cf-sec-l bg-cf-sec-vd">Hạng mục có vấn đề · ${itemsVD.length}</div>
          ${renderKVList(vdByKV, true)}
        </div>` : ''}
        
        ${itemsKhongCo.length > 0 ? `<div class="bg-cf-sec">
          <div class="bg-cf-sec-l bg-cf-sec-khong">Hạng mục cửa hàng không có · ${itemsKhongCo.length}</div>
          ${renderKVList(khongByKV, false)}
        </div>` : ''}
        
        ${itemsDat.length > 0 ? `<div class="bg-cf-sec">
          <div class="bg-cf-sec-l bg-cf-sec-dat">Hạng mục đạt · ${itemsDat.length}</div>
          ${renderKVList(datByKV, false)}
        </div>` : ''}
        
        <div class="bgn-chu-nho">
          Sau khi xác nhận, hệ thống sẽ tạo biên bản + ${itemsVD.length} sự vụ (nếu có) và thông báo cho quản lý.
        </div>
        
      </div>
      <div class="nsh-hop-chan">
        <button class="nsh-nut phu" onclick="this.closest('.bgql-modal-bg').remove()">Xem lại</button>
        <button class="nsh-nut" onclick="this.closest('.bgql-modal-bg').remove(); bgSubmit()">Đồng ý gửi</button>
      </div>
    </div>
  `;
  document.body.appendChild(m);
};
