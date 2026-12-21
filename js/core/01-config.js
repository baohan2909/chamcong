const SCRIPT_URL='https://script.google.com/macros/s/AKfycbxe1-r_QzRscqIRixNuZe3Rgw3Fq2mDRJo0_5BIyAA5dzyTk50SR-BHCARr80DknqJp/exec';
const GPS_RADIUS=100; // đồng bộ với Config.GPS_RADIUS_METER trong Script

// [v18.249] TÌM KIẾM KHÔNG DẤU dùng chung toàn app: "bien hoa" tìm ra "Biên Hòa", "dong nai" ra "Đồng Nai".
//   nsBoDau(s): chữ thường + bỏ dấu + đ→d.  "chuỗi".nsCo(q): chuỗi có chứa q (bỏ dấu cả hai bên).
function nsBoDau(s) {
  return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}
window.nsBoDau = nsBoDau;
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
