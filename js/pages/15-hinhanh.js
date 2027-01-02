// ════════════════════════════════════════════════════════════════════════
//  [v18.232] HÌNH ẢNH CỬA HÀNG — phần DÙNG CHUNG (CHA.*) + trang GỬI ẢNH
//  Luồng gửi: GPS → máy chủ xác định cửa hàng (fn_cha_xac_dinh) → chụp HOẶC chọn ảnh có sẵn
//  (ảnh GỐC đủ độ phân giải, không nén lại) → GPS lần 2 phải ra CÙNG cửa hàng → ảnh có GPS
//  trong máy phải gần cửa hàng → tải 3 tệp (gốc / bản in / ảnh nhỏ) → fn_cha_gui: máy chủ
//  xác minh LẠI vị trí, GPS trong ảnh, ảnh ngang, tệp đã có trong kho.
//  [v18.233] Cho đính kèm ảnh có sẵn (bỏ luật "vừa chụp"); cửa hàng trong cha.mien_vi_tri gửi từ xa được.
//  [v18.235] TÀI KHOẢN CỬA HÀNG gửi không giới hạn khoảng cách (cha.ch_khong_gioi_han); tài khoản cá nhân vẫn 100 m.
//  Mở rộng sau: thêm loại ảnh = đổi CHA.LOAI / truyền p_loai (bảng ch_anh có cột loai + meta).
//  Màn quản lý + in: js/admin/13-hinhanh-ql.js
// ════════════════════════════════════════════════════════════════════════
const CHA = window.CHA = {
  BUCKET: 'ch-hinh-anh',
  LOAI: 'TONG_QUAN',
  IN_CANH: 3200,     // cạnh dài bản in ≈ 390 dpi trên bề ngang A4
  NHO_CANH: 720,     // ảnh nhỏ hiển thị lưới
  MIN_CANH: 1600,    // khớp fn_cha_gui
  TUOI_ANH_MS: 10 * 60 * 1000,  // [v18.233] chỉ để GHI NHẬN "chụp trực tiếp" (ảnh có sẵn vẫn được gửi)
  LECH_ANH_M: 100               // ảnh có GPS: cho lệch tối đa bán kính + 100 m (khớp fn_cha_gui)
};
CHA.cachM = function(a1, o1, a2, o2){
  const R = 6371000, r = x => x * Math.PI / 180;
  const h = Math.sin(r(a2 - a1) / 2) ** 2 + Math.cos(r(a1)) * Math.cos(r(a2)) * Math.sin(r(o2 - o1) / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
};

CHA.esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); };
CHA.url = function(path, taiVe){
  if (!path) return '';
  try { return supa.storage.from(CHA.BUCKET).getPublicUrl(path, taiVe ? { download: true } : undefined).data.publicUrl; }
  catch(e){ return ''; }
};
CHA.ngayGio = function(ts){
  if (!ts) return '';
  const d = new Date(ts); if (isNaN(d)) return '';
  const p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
};
// "Hôm nay 14:05" · "Hôm qua 09:12" · "3 ngày trước" · "12/11/2026"
CHA.tuongDoi = function(ts){
  if (!ts) return '';
  const d = new Date(ts); if (isNaN(d)) return '';
  const p = n => String(n).padStart(2, '0');
  const now = new Date();
  const d0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const n0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const ngay = Math.round((n0 - d0) / 86400000);
  if (ngay <= 0) return 'Hôm nay ' + p(d.getHours()) + ':' + p(d.getMinutes());
  if (ngay === 1) return 'Hôm qua ' + p(d.getHours()) + ':' + p(d.getMinutes());
  if (ngay < 30) return ngay + ' ngày trước';
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
};
CHA.soNgay = function(ts){ return ts ? Math.floor((Date.now() - new Date(ts).getTime()) / 86400000) : null; };
CHA.vaiTro = function(v){ return ({ CUA_HANG:'Tài khoản cửa hàng', NHAN_VIEN:'Nhân viên', QUAN_LY:'Quản lý' })[v] || v || ''; };
CHA.mb = function(b){ return b ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : ''; };
CHA.thietBi = function(ua){
  ua = String(ua || '');
  let m = ua.match(/iPhone OS (\d+)_(\d+)/); if (m) return 'iPhone · iOS ' + m[1] + '.' + m[2];
  m = ua.match(/iPad.*OS (\d+)_(\d+)/); if (m) return 'iPad · iPadOS ' + m[1] + '.' + m[2];
  m = ua.match(/Android ([\d.]+); ([^;)]+)/); if (m) return m[2].trim() + ' · Android ' + m[1];
  if (/Windows/.test(ua)) return 'Máy tính Windows';
  if (/Macintosh/.test(ua)) return 'Máy Mac';
  return ua ? ua.slice(0, 40) : '';
};
CHA.ic = {
  pin:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  cam:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  xoay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="2"/><line x1="18" y1="11" x2="18" y2="14"/></svg>',
  lai:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
  ok:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  anh:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
  gui:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>',
  in:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  tai:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 11l5 5 5-5M4 21h16"/></svg>',
  an:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
  loi:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.500v5.500M12 16.500h.01"/></svg>',
  tim:  '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>'
};

// ─── GPS: theo dõi tối đa maxMs, lấy điểm CHÍNH XÁC NHẤT (dừng sớm khi ≤ 25 m) ───
CHA.layGPS = function(maxMs){
  maxMs = maxMs || 9000;
  return new Promise((res, rej) => {
    if (!navigator.geolocation) { rej(new Error('Thiết bị không hỗ trợ định vị.')); return; }
    let best = null, xong = false, id = null, t = null;
    const fin = err => {
      if (xong) return; xong = true; clearTimeout(t);
      try { if (id != null) navigator.geolocation.clearWatch(id); } catch(e){}
      if (best) res(best); else rej(err || new Error('Không lấy được vị trí.'));
    };
    t = setTimeout(() => fin(), maxMs);
    try {
      id = navigator.geolocation.watchPosition(p => {
        const c = p.coords;
        const g = { lat: c.latitude, lng: c.longitude, acc: Math.round(c.accuracy), ts: Date.now() };
        if (!best || g.acc < best.acc) best = g;
        if (g.acc <= 25) fin();
      }, e => {
        const m = { 1:'Chưa cho phép truy cập vị trí. Bật quyền vị trí cho trình duyệt rồi thử lại.', 2:'Không lấy được vị trí.', 3:'Lấy vị trí quá lâu.' };
        fin(new Error(m[e.code] || 'Lỗi định vị.'));
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: maxMs });
    } catch(e){ fin(e); }
  });
};
CHA.xacDinh = async function(g){
  const r = await supa.rpc('fn_cha_xac_dinh', { p_ma: SESSION.ma, p_lat: g.lat, p_lng: g.lng, p_acc: g.acc });
  if (r.error) throw new Error(r.error.message || 'Lỗi máy chủ.');
  return r.data || { ok: false, loi: 'Không có phản hồi.' };
};

// ─── EXIF ảnh JPEG: ngày chụp (DateTimeOriginal) + GPS — không có → null ───
CHA.docExif = async function(file){
  const kq = { ngay: null, lat: null, lng: null };
  try {
    const buf = await file.slice(0, 131072).arrayBuffer();
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return kq;
    let o = 2;
    while (o + 4 < v.byteLength) {
      if (v.getUint8(o) !== 0xFF) return kq;
      const mk = v.getUint8(o + 1), len = v.getUint16(o + 2);
      if (mk === 0xE1 && v.getUint32(o + 4) === 0x45786966) {            // "Exif"
        const t = o + 10, le = v.getUint16(t) === 0x4949;
        const u16 = x => v.getUint16(x, le), u32 = x => v.getUint32(x, le);
        const docTag = (ifd, tag) => {
          if (ifd + 2 > v.byteLength) return null;
          const n = u16(ifd);
          for (let i = 0; i < n; i++) {
            const e = ifd + 2 + i * 12;
            if (e + 12 > v.byteLength) return null;
            if (u16(e) === tag) return e;
          }
          return null;
        };
        const ifd0 = t + u32(t + 4);
        let chuoi = null;
        const exPtr = docTag(ifd0, 0x8769);
        if (exPtr) {
          const e = docTag(t + u32(exPtr + 8), 0x9003);
          if (e) chuoi = t + u32(e + 8);
        }
        if (chuoi == null) { const e = docTag(ifd0, 0x0132); if (e) chuoi = t + u32(e + 8); }
        if (chuoi != null && chuoi + 19 <= v.byteLength) {
          let s = ''; for (let i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(chuoi + i));
          const m = s.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
          if (m) { const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]); if (!isNaN(d)) kq.ngay = d; }
        }
        // GPS IFD (0x8825): 1/3 = N|S, E|W · 2/4 = 3 số hữu tỉ (độ, phút, giây)
        const gpsPtr = docTag(ifd0, 0x8825);
        if (gpsPtr) {
          const g = t + u32(gpsPtr + 8);
          const ref = tag => { const e = docTag(g, tag); return e ? String.fromCharCode(v.getUint8(e + 8)) : ''; };
          const dms = tag => {
            const e = docTag(g, tag); if (!e) return null;
            const p = t + u32(e + 8); if (p + 24 > v.byteLength) return null;
            const q = i => { const n = u32(p + i * 8), d = u32(p + i * 8 + 4); return d ? n / d : 0; };
            return q(0) + q(1) / 60 + q(2) / 3600;
          };
          const la = dms(2), lo = dms(4);
          if (la != null && lo != null && (la || lo)) {
            kq.lat = ref(1) === 'S' ? -la : la;
            kq.lng = ref(3) === 'W' ? -lo : lo;
          }
        }
        return kq;
      }
      if (mk === 0xDA) return kq;
      o += 2 + len;
    }
  } catch(e){}
  return kq;
};

// ─── Đọc ảnh + thu nhỏ (giữ hướng EXIF, chất lượng cao) ───
CHA.docAnh = function(blob){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => res({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Không đọc được ảnh.')); };
    img.src = url;
  });
};
CHA.thuNho = function(img, w, h, canh, q){
  const s = Math.min(1, canh / Math.max(w, h));
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * s); cv.height = Math.round(h * s);
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise((res, rej) => cv.toBlob(b => { cv.width = cv.height = 0; b ? res(b) : rej(new Error('Không xử lý được ảnh.')); }, 'image/jpeg', q));
};

// ─── Tải 1 tệp lên kho: giới hạn thời gian + thử lại + kiểm đã lên chưa (bài học v18.184/211/217) ───
CHA.daCo = async function(path){
  try {
    const i = path.lastIndexOf('/');
    const { data } = await supa.storage.from(CHA.BUCKET).list(path.slice(0, i), { search: path.slice(i + 1), limit: 10 });
    return !!(data && data.some(o => o && o.name === path.slice(i + 1)));
  } catch(e){ return false; }
};
CHA.taiLen = async function(path, blob, type){
  let loi = null;
  for (let t = 0; t < 4; t++) {
    if (t > 0) await new Promise(r => setTimeout(r, 900 * t));
    try {
      const ms = Math.max(45000, Math.round(blob.size / 40));   // ~40 KB/s mạng yếu nhất
      const r = await Promise.race([
        supa.storage.from(CHA.BUCKET).upload(path, blob, { contentType: type, upsert: true, cacheControl: '31536000' }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Mạng chậm, quá thời gian.')), ms))
      ]);
      if (!r.error) return true;
      loi = r.error;
    } catch(e){ loi = e; }
    if (await CHA.daCo(path)) return true;
  }
  throw new Error('Tải ảnh thất bại' + (loi && loi.message ? ': ' + loi.message : '.'));
};

// ─── IN ẢNH: A4 dọc, 2 ảnh ngang/trang, ảnh tràn hết bề ngang, tên CH góc dưới trái ───
//   items: [{ ten, url }]. In trong IFRAME ẨN (cách ly app — bài học v13.37 bàn giao).
CHA.inAnh = async function(items){
  items = (items || []).filter(x => x && x.url);
  if (!items.length) return;
  const cu = document.getElementById('cha-in-iframe'); if (cu) cu.remove();
  CHA._inDong();
  const ov = CHA._inTienDo(0, items.length);
  let huy = false, huyR = null;
  const pHuy = new Promise(r => { huyR = r; });
  ov.querySelector('.cha-in-huy').onclick = () => { huy = true; huyR(); };
  const e = CHA.esc;
  const trang = [];
  for (let i = 0; i < items.length; i += 2) trang.push(items.slice(i, i + 2));
  const css =
    '@page{size:A4 portrait;margin:0}' +
    '*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    'html,body{background:#fff}' +
    'body{font-family:"Be Vietnam Pro",-apple-system,"Segoe UI",Arial,sans-serif}' +
    '.pg{width:210mm;height:296mm;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;break-after:page;page-break-after:always}' +
    '.pg:last-child{break-after:auto;page-break-after:auto}' +
    '.o{position:relative;width:210mm;height:147mm;overflow:hidden;background:#fff}' +
    '.o img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block}' +
    '.n{position:absolute;left:8mm;bottom:8mm;max-width:150mm;background:rgba(10,27,58,.82);color:#fff;font-size:15pt;font-weight:800;line-height:1.2;padding:2.2mm 4.5mm;border-radius:2mm;letter-spacing:.01em}';
  const body = trang.map(p => '<div class="pg">' + p.map(x =>
    '<div class="o"><img src="' + e(x.url) + '" alt=""><div class="n">' + e(x.ten) + '</div></div>').join('') + '</div>').join('');
  const html = '<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Hình ảnh cửa hàng · Nón Sơn</title>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@800&display=swap">' +
    '<style>' + css + '</style></head><body>' + body + '</body></html>';
  const fr = document.createElement('iframe');
  fr.id = 'cha-in-iframe'; fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;z-index:-1';
  document.body.appendChild(fr);
  const d = fr.contentDocument || fr.contentWindow.document;
  d.open(); d.write(html); d.close();
  const imgs = Array.from(d.querySelectorAll('img'));
  let xong = 0, loi = 0;
  await Promise.race([pHuy, Promise.all(imgs.map(img => new Promise(r => {
    const fin = ok => { if (img._x) return; img._x = 1; xong++; if (!ok) loi++; if (!huy) CHA._inTienDo(xong, imgs.length); r(); };
    if (img.complete && img.naturalWidth > 0) { fin(true); return; }
    img.addEventListener('load', () => fin(true), { once: true });
    img.addEventListener('error', () => fin(false), { once: true });
    setTimeout(() => fin(img.naturalWidth > 0), 60000);
  })))]);
  if (!huy) { try { if (d.fonts && d.fonts.ready) await Promise.race([d.fonts.ready, new Promise(r => setTimeout(r, 3000))]); } catch(err){} }
  CHA._inDong();
  if (huy) { fr.remove(); return; }
  if (loi) showToast(loi + ' ảnh không tải được — các ảnh còn lại vẫn in.', 'warn');
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const don = () => { try { fr.remove(); } catch(err){} };
  try { fr.contentWindow.addEventListener('afterprint', () => setTimeout(don, 500)); } catch(err){}
  try { fr.contentWindow.focus(); fr.contentWindow.print(); }
  catch(err){ showToast('Không mở được hộp thoại in: ' + err.message, 'warn'); don(); }
};
CHA._inTienDo = function(n, tong){
  let r = document.getElementById('cha-in-root');
  if (!r) { r = document.createElement('div'); r.id = 'cha-in-root'; r.className = 'ns18'; document.body.appendChild(r); }
  if (!r.firstChild) {
    r.innerHTML = '<div class="cha-in-ov nsh-nen"><div class="cha-in-box nsh-hop"><div class="nsh-hop-than">' +
      '<div class="kt-info"><span class="kt-nhan">Đang chuẩn bị bản in</span><span class="kt-so"><b class="cha-in-n">0</b> / ' + tong + ' ảnh</span></div>' +
      '<div class="kt-bar"><div class="kt-fill cha-in-fill" style="width:0%"><div class="kt-song"></div><span class="kt-pct cha-in-pct">0%</span></div></div>' +
      '</div><div class="nsh-hop-chan"><button type="button" class="nsh-nut phu cha-in-huy">Hủy</button></div></div></div>';
  }
  const pct = tong ? Math.round(n / tong * 100) : 0;
  const b = r.querySelector('.cha-in-n'); if (b) b.textContent = n;
  const f = r.querySelector('.cha-in-fill'); if (f) f.style.width = pct + '%';
  const p = r.querySelector('.cha-in-pct'); if (p) p.textContent = pct + '%';
  return r;
};
CHA._inDong = function(){ const r = document.getElementById('cha-in-root'); if (r) r.remove(); };


// ════════════════════════════════════════════════════════════════════════
//  TRANG GỬI ẢNH (page-hinhanh) — tài khoản cửa hàng hoặc cá nhân
// ════════════════════════════════════════════════════════════════════════
//  st: vitri | loi_vt | san_sang | xu_ly | xem | dang_gui | loi_gui | xong
const _cha = { st: 'vitri', g: null, ch: null, loi: '', loiAnh: '', anh: null, tien: 0, ls: null, lsCh: null, wl: null };

function chaInitPage(){
  if (!document.getElementById('cha-root')) return;
  // Đang xem/gửi dở → giữ nguyên; còn lại xác định LẠI vị trí mỗi lần mở trang
  if (['xem','dang_gui','loi_gui','xu_ly'].indexOf(_cha.st) !== -1) { _chaVe(); return; }
  if (_laCuaHang()) _chaTaiLs(SESSION.cuaHangMa);
  chaXacDinh();
}
window.chaInitPage = chaInitPage;

async function chaXacDinh(){
  _cha.st = 'vitri'; _cha.loi = ''; _cha.loiAnh = ''; _chaVe();
  try {
    const g = await CHA.layGPS();
    const d = await CHA.xacDinh(g);
    if (!d.ok) { _cha.st = 'loi_vt'; _cha.ch = null; _cha.loi = d.loi || 'Không xác định được cửa hàng.'; _chaVe(); return; }
    _cha.g = g; _cha.ch = d; _cha.st = 'san_sang'; _chaVe();
    if (_cha.lsCh !== d.ma_ch) _chaTaiLs(d.ma_ch);
  } catch(e){ _cha.st = 'loi_vt'; _cha.loi = e.message || 'Lỗi định vị.'; _chaVe(); }
}
window.chaXacDinh = chaXacDinh;

function chaChup(){
  if (_cha.st !== 'san_sang' && _cha.st !== 'xong') return;
  const inp = document.getElementById('cha-file'); if (!inp) return;
  const veLai = _cha.st === 'xong';
  _chaBoAnh();
  _cha.st = 'san_sang'; _cha.loiAnh = '';
  if (veLai) _chaVe();
  try { window._nsBusy = true; } catch(e){}      // camera mở → app không tự tải lại giữa chừng (v18.228)
  inp.value = '';
  inp.click();
}
window.chaChup = chaChup;

// Hủy camera không chọn ảnh → nhả cờ bận
(function(){
  const nha = () => { if (_cha.st === 'san_sang') { try { window._nsBusy = false; } catch(e){} } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(nha, 2500); });
  const gan = () => { const inp = document.getElementById('cha-file'); if (inp) inp.addEventListener('cancel', nha); };
  if (document.getElementById('cha-file')) gan(); else document.addEventListener('DOMContentLoaded', gan);
})();

window.chaNhanAnh = function(inp){
  const f = inp && inp.files && inp.files[0];
  if (inp) inp.value = '';
  if (!f) { try { window._nsBusy = false; } catch(e){} return; }
  _chaXuLy(f);
};

async function _chaXuLy(file){
  const t0 = Date.now();
  try { window._nsBusy = true; } catch(e){}
  _cha.st = 'xu_ly'; _cha.loiAnh = ''; _chaVe();
  const ch0 = _cha.ch;
  // GPS lần 2 chạy song song với xử lý ảnh
  const pVt = CHA.layGPS(8000).then(g => CHA.xacDinh(g).then(d => ({ g, d }))).catch(e => ({ e }));
  let mo = null;
  try {
    if (file.type && !/^image\//.test(file.type)) throw new Error('Tệp không phải ảnh.');
    const lm = file.lastModified || t0;
    const ex = await CHA.docExif(file);
    const ngayAnh = ex.ngay ? ex.ngay.getTime() : lm;          // ưu tiên ngày chụp trong ảnh
    const vuaChup = Math.abs(t0 - ngayAnh) <= CHA.TUOI_ANH_MS;

    mo = await CHA.docAnh(file);
    const w = mo.img.naturalWidth, h = mo.img.naturalHeight;
    if (h > w) throw new Error('Ảnh phải là ảnh NGANG. Xoay ngang điện thoại khi chụp.');
    if (Math.max(w, h) < CHA.MIN_CANH) throw new Error('Ảnh độ phân giải thấp. Chọn ảnh khác.');
    const inBlob = await CHA.thuNho(mo.img, w, h, CHA.IN_CANH, 0.9);
    const nhoBlob = await CHA.thuNho(mo.img, w, h, CHA.NHO_CANH, 0.82);
    URL.revokeObjectURL(mo.url); mo.img.src = ''; mo = null;

    const vt = await pVt;
    if (vt.e) throw new Error(vt.e.message || 'Không lấy được vị trí lúc chụp.');
    if (!vt.d.ok) throw new Error(vt.d.loi || 'Vị trí lúc chụp không hợp lệ.');
    if (!ch0 || vt.d.ma_ch !== ch0.ma_ch) throw new Error('Vị trí hiện tại thuộc ' + (vt.d.ten_ch || 'cửa hàng khác') + '. Gửi tại đúng cửa hàng.');
    if (!vt.d.mien && ex.lat != null && vt.d.ch_lat != null) {
      const cach = CHA.cachM(ex.lat, ex.lng, vt.d.ch_lat, vt.d.ch_lng);
      if (cach > (vt.d.ban_kinh_m || 100) + CHA.LECH_ANH_M) throw new Error('Ảnh này chụp ở nơi khác (cách cửa hàng ' + cach + ' m). Chọn ảnh chụp tại cửa hàng.');
    }

    _cha.anh = { file, inBlob, nhoBlob, nhoUrl: URL.createObjectURL(nhoBlob), w, h,
                 chupLuc: ngayAnh, vuaChup, exLat: ex.lat, exLng: ex.lng, g: vt.g, base: null, daTai: {} };
    _cha.st = 'xem'; _chaVe();
  } catch(e){
    if (mo) { try { URL.revokeObjectURL(mo.url); } catch(_){} }
    _cha.st = 'san_sang'; _cha.loiAnh = e.message || 'Lỗi xử lý ảnh.';
    try { window._nsBusy = false; } catch(_){}
    _chaVe();
  }
}

window.chaGui = async function(){
  if (_cha.st !== 'xem' && _cha.st !== 'loi_gui') return;
  const a = _cha.anh, ch = _cha.ch;
  if (!a || !ch) return;
  _cha.st = 'dang_gui'; _cha.loi = ''; _cha.tien = 0; _chaVe();
  try { window._nsBusy = true; } catch(e){}
  try { if (navigator.wakeLock && !_cha.wl) _cha.wl = await navigator.wakeLock.request('screen'); } catch(e){}
  try {
    if (!a.base) {
      const d = new Date();
      a.base = ch.ma_ch + '/' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '/' +
               Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    }
    const mime = /^image\/(jpeg|png|webp|heic|heif)$/.test(a.file.type) ? a.file.type : 'image/jpeg';
    const duoi = ({ 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp', 'image/heic':'heic', 'image/heif':'heif' })[mime];
    const tep = [
      { path: a.base + '-nho.jpg', blob: a.nhoBlob, type: 'image/jpeg' },
      { path: a.base + '-in.jpg',  blob: a.inBlob,  type: 'image/jpeg' },
      { path: a.base + '-goc.' + duoi, blob: a.file, type: mime }
    ];
    const tong = tep.reduce((s, t) => s + t.blob.size, 0);
    let da = 0;
    for (const t of tep) {
      if (!a.daTai[t.path]) { await CHA.taiLen(t.path, t.blob, t.type); a.daTai[t.path] = 1; }
      da += t.blob.size; _cha.tien = Math.round(da / tong * 92); _chaVeTien();
    }
    const r = await supa.rpc('fn_cha_gui', {
      p_ma: SESSION.ma, p_ma_ch: ch.ma_ch, p_lat: a.g.lat, p_lng: a.g.lng, p_acc: a.g.acc,
      p_chup_luc: new Date(a.chupLuc).toISOString(),
      p_path_goc: tep[2].path, p_path_in: tep[1].path, p_path_nho: tep[0].path,
      p_mime: mime, p_rong: a.w, p_cao: a.h,
      p_thiet_bi: String(navigator.userAgent || '').slice(0, 300), p_loai: CHA.LOAI,
      p_meta: Object.assign({ vua_chup: !!a.vuaChup }, a.exLat != null ? { exif_lat: +a.exLat.toFixed(6), exif_lng: +a.exLng.toFixed(6) } : {})
    });
    if (r.error) throw new Error(r.error.message || 'Lỗi máy chủ.');
    const d = r.data || {};
    if (!d.ok) throw new Error(d.loi || 'Gửi không thành công.');
    _cha.tien = 100; _cha.st = 'xong'; a.guiLuc = d.gui_luc || new Date().toISOString();
    _chaTaiLs(ch.ma_ch);
  } catch(e){
    _cha.st = 'loi_gui'; _cha.loi = e.message || 'Gửi không thành công.';
  } finally {
    try { if (_cha.wl) { _cha.wl.release(); _cha.wl = null; } } catch(e){}
    if (_cha.st === 'xong') { try { window._nsBusy = false; if (typeof window.nsReloadIfPending === 'function') window.nsReloadIfPending(); } catch(e){} }
    _chaVe();
  }
};

window.chaChupLai = function(){
  _chaBoAnh();
  _cha.st = 'san_sang'; _cha.loi = ''; _cha.loiAnh = '';
  try { window._nsBusy = false; } catch(e){}
  _chaVe();
  chaChup();
};

function _chaBoAnh(){
  if (_cha.anh && _cha.anh.nhoUrl) { try { URL.revokeObjectURL(_cha.anh.nhoUrl); } catch(e){} }
  _cha.anh = null;
}

async function _chaTaiLs(maCh){
  if (!maCh) return;
  _cha.lsCh = maCh;
  try {
    const r = await supa.rpc('fn_cha_lich_su', { p_ma: SESSION.ma, p_ma_ch: maCh, p_loai: CHA.LOAI, p_gioi_han: 6 });
    if (_cha.lsCh !== maCh) return;
    _cha.ls = (r.data && r.data.ok && Array.isArray(r.data.ds)) ? r.data.ds : [];
  } catch(e){ _cha.ls = []; }
  _chaVeLs();
}

// ─── VẼ ───
function _chaVe(){
  const root = document.getElementById('cha-root'); if (!root) return;
  const e = CHA.esc, ic = CHA.ic, st = _cha.st, ch = _cha.ch, a = _cha.anh;

  // Thẻ vị trí
  let vt;
  if (st === 'vitri') {
    vt = '<div class="cha-vt cho"><span class="cha-vt-ic">' + ic.pin + '</span><div class="cha-vt-tt"><b>Đang xác định cửa hàng…</b></div><span class="cha-xoay-nho"></span></div>';
  } else if (st === 'loi_vt') {
    vt = '<div class="cha-vt loi"><span class="cha-vt-ic">' + ic.pin + '</span><div class="cha-vt-tt"><b>Chưa xác định được cửa hàng</b><small>' + e(_cha.loi) + '</small></div>' +
         '<button type="button" class="nsh-nut nho" onclick="chaXacDinh()">Thử lại</button></div>';
  } else {
    vt = '<div class="cha-vt ok"><span class="cha-vt-ic">' + ic.pin + '</span><div class="cha-vt-tt"><b>' + e(ch ? ch.ten_ch : '') + '</b>' +
         '<small>Cách ' + e(ch ? ch.khoang_cach_m : '') + ' m · GPS ±' + e(_cha.g ? _cha.g.acc : '') + ' m' + (ch && ch.xa ? ' · gửi từ xa' : '') + '</small></div>' +
         (st === 'san_sang' || st === 'xong' ? '<button type="button" class="cha-vt-lai nsh-icon" aria-label="Xác định lại" onclick="chaXacDinh()">' + ic.lai + '</button>' : '') + '</div>';
  }

  // Khung ảnh
  let khung, nut = '';
  if (st === 'vitri' || st === 'loi_vt') {
    khung = '<div class="cha-khung tat"><div class="cha-khung-ic">' + ic.cam + '</div><div class="cha-khung-t">Chụp hoặc chọn ảnh</div></div>';
  } else if (st === 'san_sang') {
    khung = '<button type="button" class="cha-khung mo" onclick="chaChup()"><div class="cha-khung-ic">' + ic.cam + '</div>' +
            '<div class="cha-khung-t">Chụp hoặc chọn ảnh</div><div class="cha-khung-s">' + ic.xoay + 'Ảnh ngang</div></button>';
  } else if (st === 'xu_ly') {
    khung = '<div class="cha-khung tat"><span class="cha-xoay"></span><div class="cha-khung-t">Đang kiểm tra ảnh…</div></div>';
  } else {
    khung = '<div class="cha-xem"><img src="' + e(a ? a.nhoUrl : '') + '" alt="">' +
            (st === 'xong' ? '<span class="cha-xem-ok">' + ic.ok + 'Đã gửi · ' + e(CHA.ngayGio(a && a.guiLuc).slice(11)) + '</span>' : '') + '</div>';
    if (st === 'xem') {
      nut = '<div class="cha-nut"><button type="button" class="nsh-nut phu" onclick="chaChupLai()">' + ic.lai + 'Chọn lại</button>' +
            '<button type="button" class="nsh-nut" onclick="chaGui()">' + ic.gui + 'Gửi ảnh</button></div>';
    } else if (st === 'dang_gui') {
      nut = '<div class="cha-tien"><div class="kt-info"><span class="kt-nhan">Đang gửi</span><span class="kt-so"><b class="cha-tien-so">' + _cha.tien + '%</b></span></div>' +
            '<div class="kt-bar"><div class="kt-fill cha-tien-fill" style="width:' + _cha.tien + '%"><div class="kt-song"></div></div></div></div>';
    } else if (st === 'loi_gui') {
      nut = '<div class="cha-loi nsh-bao loi">' + ic.loi + e(_cha.loi) + '</div>' +
            '<div class="cha-nut"><button type="button" class="nsh-nut phu" onclick="chaChupLai()">' + ic.lai + 'Chọn lại</button>' +
            '<button type="button" class="nsh-nut" onclick="chaGui()">' + ic.gui + 'Gửi lại</button></div>';
    } else if (st === 'xong') {
      nut = '<div class="cha-nut"><button type="button" class="nsh-nut" onclick="chaChup()">' + ic.cam + 'Gửi ảnh khác</button></div>';
    }
  }
  const loiAnh = _cha.loiAnh ? '<div class="cha-loi nsh-bao loi">' + ic.loi + e(_cha.loiAnh) + '</div>' : '';

  // [v19] khung vẽ 1 lần; đổi trạng thái chỉ vẽ cột gửi → ảnh đã gửi không nhấp nháy
  let gui = document.getElementById('cha-gui');
  if (!gui) {
    root.innerHTML =
      '<div class="cc-hero-page"><div class="cc-hero-page-title">Gửi ảnh cửa hàng</div><div class="cc-hero-page-sub">Chụp ảnh tại cửa hàng</div></div>' +
      '<div class="cha-wrap"><div class="cha-gui" id="cha-gui"></div><div class="cha-ls" id="cha-ls"></div></div>';
    gui = document.getElementById('cha-gui');
    _chaVeLs();
  }
  gui.innerHTML = vt + loiAnh + khung + nut;
}
function _chaVeTien(){
  const f = document.querySelector('#cha-root .cha-tien-fill'); if (f) f.style.width = _cha.tien + '%';
  const s = document.querySelector('#cha-root .cha-tien-so'); if (s) s.textContent = _cha.tien + '%';
}
window.chaXemLs = function(i){   // [v19.5] xem ngay trong app (trước mở ra trình duyệt ngoài)
  nsXemAnh((_cha.ls || []).map(x => ({ src: CHA.url(x.path_in), ten: CHA.ngayGio(x.gui_luc) + ' · ' + (x.nguoi_gui_ten || x.nguoi_gui_ma || '') })), i);
};
function _chaVeLs(){
  const box = document.getElementById('cha-ls'); if (!box) return;
  const ds = _cha.ls;
  if (!ds) { box.innerHTML = ''; return; }
  const e = CHA.esc, dau = '<h3 class="nsh-muc-ten">Ảnh đã gửi</h3>';
  if (!ds.length) { box.innerHTML = dau + '<div class="nsh-trong">' + CHA.ic.anh + 'Chưa có ảnh nào.</div>'; return; }
  box.innerHTML = dau + '<div class="cha-ls-luoi">' + ds.map((x, i) =>
    '<a class="cha-ls-o" href="' + e(CHA.url(x.path_in)) + '" target="_blank" rel="noopener" onclick="if(window.nsXemAnh){event.preventDefault();chaXemLs(' + i + ');}">' +
      '<img loading="lazy" src="' + e(CHA.url(x.path_nho)) + '" alt="">' +
      '<span><b>' + e(CHA.tuongDoi(x.gui_luc)) + '</b>' + e(x.nguoi_gui_ten || x.nguoi_gui_ma || '') + '</span></a>').join('') + '</div>';
}
