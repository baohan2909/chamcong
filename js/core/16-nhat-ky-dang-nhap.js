/* [v18.281] NHẬT KÝ ĐĂNG NHẬP THEO VỊ TRÍ — chỉ tài khoản chủ hệ thống NS00490
 *  - Mở app + mỗi phút: fn_phien_nhip → mã phiên bị thu hồi thì về màn đăng nhập ngay.
 *  - Mỗi lần mở app gửi vị trí GPS 1 lần (được phép thì mới có); không có GPS thì máy chủ vẫn ghi khu vực theo mạng.
 *  - Tài khoản → "Lịch sử đăng nhập": fn_lich_su_dang_nhap. */
(function () {
  var MA = 'NS00490', daGps = '', dangDa = false;
  function laChu() { return typeof SESSION !== 'undefined' && SESSION && SESSION.ma === MA; }
  function daRa() {
    if (dangDa) return; dangDa = true;
    try { localStorage.removeItem('session_cc'); localStorage.removeItem('session_login_ts'); sessionStorage.removeItem('session_cc'); } catch (e) {}
    try { showToast('Tài khoản đã được đăng xuất khỏi mọi nơi. Vui lòng đăng nhập lại.', 'warn'); } catch (e) {}
    setTimeout(function () { location.reload(); }, 1500);
  }
  function goi(vt) {
    if (!laChu() || dangDa) return;
    var phien = SESSION.phien;
    supa.rpc('fn_phien_nhip', { p_ma: MA, p_lat: vt ? vt.latitude : null, p_lng: vt ? vt.longitude : null, p_sai_so: vt ? vt.accuracy : null })
      .then(function (r) {
        // chỉ đăng xuất khi máy chủ trả lời RÕ RÀNG và vẫn đúng phiên vừa hỏi; lỗi mạng thì giữ nguyên
        if (r && !r.error && r.data && r.data.hop_le === false && laChu() && SESSION.phien === phien) daRa();
      }, function () {});
  }
  window.nkNhip = function () {
    if (!laChu()) return;
    goi(null);
    var khoa = SESSION.phien || '-';
    if (daGps === khoa || !navigator.geolocation) return;
    daGps = khoa;
    navigator.geolocation.getCurrentPosition(function (p) { goi(p.coords); }, function () {}, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  };
  setInterval(function () { if (!document.hidden) goi(null); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) goi(null); });

  // ─── Màn lịch sử ───
  var LOAI = { DANG_NHAP: ['Đăng nhập', 'ok'], DOI_MANG: ['Đang dùng ở mạng khác', 'ok'], NHAP_LAI_MK: ['Nhập lại mật khẩu trong app', 'ok'],
               SAI_MAT_KHAU: ['Sai mật khẩu', 'loi'], BI_DANG_XUAT: ['Máy cũ đã bị đăng xuất', 'cu'] };
  function gio(s) {
    var d = new Date(s), p = function (n) { return String(n).padStart(2, '0'); };
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ' · ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function may(ua) {
    if (!ua) return 'Không rõ thiết bị';
    var m = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Điện thoại Android' : /Windows/.test(ua) ? 'Máy tính Windows' : /Mac OS X/.test(ua) ? 'Máy Mac' : 'Thiết bị khác';
    var t = /Edg/.test(ua) ? 'Edge' : /coc_coc/i.test(ua) ? 'Cốc Cốc' : /Zalo/i.test(ua) ? 'Zalo' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '';
    return m + (t ? ' · ' + t : '');
  }
  function noi(s) { return ({ 'Ho Chi Minh City': 'TP. Hồ Chí Minh', 'Hanoi': 'Hà Nội', 'Vietnam': 'Việt Nam' })[s] || s; }
  function dong(x) {
    var l = LOAI[x.loai] || [x.loai, 'cu'];
    var kv = [x.thanh_pho, x.vung !== x.thanh_pho ? x.vung : '', x.nuoc].filter(Boolean).map(noi).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ');
    return '<div class="nk-dong"><div class="nk-hang"><b>' + escHtml(gio(x.luc)) + '</b><span class="nk-nhan ' + l[1] + '">' + escHtml(l[0]) + '</span></div>' +
      (x.noi_gps ? '<a class="nk-gps" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + Number(x.vi_do) + ',' + Number(x.kinh_do) + '">' + escHtml(x.noi_gps) +
        (x.sai_so ? ' (sai số ' + Math.round(x.sai_so) + ' m)' : '') + '</a>' : '') +
      '<div class="nk-phu">Khu vực theo mạng: ' + escHtml(kv || (x.ip ? 'đang dò' : 'không còn dữ liệu')) + (x.nha_mang ? ' · ' + escHtml(x.nha_mang) : '') + '</div>' +
      '<div class="nk-phu">' + escHtml(may(x.thiet_bi)) + (x.ip ? ' · IP ' + escHtml(x.ip) : '') + '</div>' +
      (x.may_nay && x.con_mo ? '<div class="nk-mo">Máy anh đang dùng</div>' : x.con_mo ? '<div class="nk-mo">Còn đăng nhập · dùng gần nhất ' + escHtml(gio(x.lan_cuoi)) + '</div>' : '') + '</div>';
  }
  window.nkDong = function () { var n = document.getElementById('nk-nen'); if (n) n.remove(); };
  window.nkMo = function () {
    if (!laChu()) return;
    nkDong();
    var n = document.createElement('div');
    n.id = 'nk-nen';
    n.innerHTML = '<div class="nk-hop" role="dialog" aria-modal="true" aria-label="Lịch sử đăng nhập"><div class="nk-dau"><b>Lịch sử đăng nhập</b>' +
      '<button type="button" class="ns-nut-phu" onclick="nkDong()">Đóng</button></div><div class="nk-ds" id="nk-ds"><div class="nk-trong">Đang tải…</div></div></div>';
    n.addEventListener('click', function (e) { if (e.target === n) nkDong(); });
    document.body.appendChild(n);
    supa.rpc('fn_lich_su_dang_nhap', { p_ma: MA }).then(function (r) {
      var o = document.getElementById('nk-ds'); if (!o) return;
      if (r.error || !r.data || !r.data.success) { o.innerHTML = nsLoiHtml((r.data && r.data.error) || (r.error && r.error.message), 'nkMo()'); return; }
      o.innerHTML = r.data.ds.length ? r.data.ds.map(dong).join('') : '<div class="nk-trong">Chưa có lần đăng nhập nào.</div>';
    }, function () { var o = document.getElementById('nk-ds'); if (o) o.innerHTML = nsLoiHtml('', 'nkMo()'); });
  };
})();
