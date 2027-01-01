const SCRIPT_URL='https://script.google.com/macros/s/AKfycbxe1-r_QzRscqIRixNuZe3Rgw3Fq2mDRJo0_5BIyAA5dzyTk50SR-BHCARr80DknqJp/exec';
const GPS_RADIUS=100; // đồng bộ với Config.GPS_RADIUS_METER trong Script

// [v18.249] TÌM KIẾM KHÔNG DẤU dùng chung toàn app: "bien hoa" tìm ra "Biên Hòa", "dong nai" ra "Đồng Nai".
//   nsBoDau(s): chữ thường + bỏ dấu + đ→d.  "chuỗi".nsCo(q): chuỗi có chứa q (bỏ dấu cả hai bên).
function nsBoDau(s) {
  return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}
window.nsBoDau = nsBoDau;

// [v18.250] TRUNG BÌNH / NGÀY cho thẻ số liệu (anh xem số trung bình ngày là chính).
//   nsSoNgayKy('YYYY-MM-DD','YYYY-MM-DD'): số ngày của kỳ, kỳ đang chạy thì chỉ tính đến HÔM NAY (giờ VN).
//   nsDatTb(elSo, tong, soNgay): thêm/cập nhật dòng "TB/ngày x,y" trong thẻ chứa elSo (1 chữ số lẻ, dấu phẩy).
//   nsNgayVN(luc): ngày theo giờ VN 'YYYY-MM-DD' của một thời điểm (Date | mili-giây | chuỗi ISO); nsGioNhapVN(luc): giá trị ô datetime-local.
//   KHÔNG dùng new Date().toISOString().slice(0,10) để lấy "hôm nay": từ 0h–7h sáng ra ngày HÔM TRƯỚC.
function _nsIsoVN(luc) { const t = luc == null || luc === '' ? NaN : new Date(luc).getTime(); return isNaN(t) ? '' : new Date(t + 7 * 3600e3).toISOString(); }
function nsNgayVN(luc) { return _nsIsoVN(luc).slice(0, 10); }
function nsGioNhapVN(luc) { return _nsIsoVN(luc).slice(0, 16); }
function nsHomNayVN() { return nsNgayVN(Date.now()); }
window.nsNgayVN = nsNgayVN; window.nsGioNhapVN = nsGioNhapVN; window.nsHomNayVN = nsHomNayVN;
function nsSoNgayKy(tu, den) {
  if (!tu) return 0;
  const hn = nsHomNayVN();
  const d2 = (!den || den > hn) ? hn : den;
  if (d2 < tu) return 0;
  return Math.round((Date.parse(d2 + 'T00:00:00Z') - Date.parse(tu + 'T00:00:00Z')) / 86400000) + 1;
}
function nsSoNgayThang(thang) {   // 'YYYY-MM' → số ngày đã qua của tháng (tháng cũ = đủ tháng)
  if (!/^\d{4}-\d{2}$/.test(thang || '')) return 0;
  const [y, m] = thang.split('-').map(Number);
  const cuoi = thang + '-' + String(new Date(y, m, 0).getDate()).padStart(2, '0');
  return nsSoNgayKy(thang + '-01', cuoi);
}
function nsTbNgay(tong, soNgay) {
  const t = Number(tong);
  if (!(soNgay > 0) || !isFinite(t)) return '--';
  return (Math.round(t / soNgay * 10) / 10).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
}
function nsDatTb(elSo, tong, soNgay, theCha) {
  try {
    if (!elSo) return;
    const the = theCha || elSo.parentElement; if (!the) return;
    let t = the.querySelector(':scope > .ns-tb');
    if (!t) { t = document.createElement('div'); t.className = 'ns-tb'; the.appendChild(t); }
    if (tong == null) { t.remove(); return; }
    t.innerHTML = 'TB/ngày <b>' + nsTbNgay(tong, soNgay) + '</b>';
    t.title = soNgay > 0 ? ('Chia cho ' + soNgay + ' ngày') : '';
  } catch (e) {}
}
window.nsSoNgayKy = nsSoNgayKy; window.nsSoNgayThang = nsSoNgayThang; window.nsTbNgay = nsTbNgay; window.nsDatTb = nsDatTb;
if (!String.prototype.nsCo) {
  Object.defineProperty(String.prototype, 'nsCo', {
    value: function (q) { return nsBoDau(this).includes(nsBoDau(q).trim()); },
    writable: true, configurable: true, enumerable: false
  });
}

// ════════════════════════════════════════════════════════════════
// [v12-P1] SUPABASE CLIENT — Module BÁN HÀNG dùng Supabase trực tiếp
// Các module khác (chấm công, lịch ca, đơn nghỉ) tạm giữ Apps Script
// ════════════════════════════════════════════════════════════════
const SUPABASE_URL = 'https://yeyiduztwdcyguivomxq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_oGLSWiJxVYUIBtFkZAOQRQ_BgCT9r6N';
let supa = null;
// [v18.248] Mã phiên đăng nhập: mọi lệnh gửi máy chủ kèm header x-phien để máy chủ biết CHẮC ai đang gọi
//   (trước đây chỉ gửi mã NV trong tham số → ai cũng giả được mã người khác, kể cả ADMIN).
function ccTaoClient(tok) {
  try {
    supa = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 5 } },
      global: { headers: tok ? { 'x-phien': tok } : {} },
    });
  } catch(e) {
    console.error('[Supabase] Init lỗi:', e);
  }
}
window.ccDatPhien = function (tok) { ccTaoClient(tok || null); };
(function () {
  let tok = null;
  try { const s = JSON.parse(localStorage.getItem('session_cc') || 'null'); tok = (s && s.phien) || null; } catch(e) {}
  ccTaoClient(tok);
  console.log('[Supabase] Client ready');
})();
