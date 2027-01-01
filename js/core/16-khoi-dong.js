/* ============================================================
   16-khoi-dong.js — [v19] MỞ APP MỘT LẦN, KHÔNG GIẬT
   Trước: màn đăng nhập vẽ trước → vào app → nhảy trang → menu dựng lại 3 lần → tự nạp lại tới 2 lần.
   Nay: <head> luôn gắn 'dang-mo' (màn chờ), thêm 'co-phien' nếu đã có phiên → màn đăng nhập không bao giờ vẽ ra;
        màn chờ #ns-cho che tới khi trang đầu, quyền và cài đặt đã sẵn sàng, rồi tan đi MỘT lần.
   ============================================================ */
(function () {
  var H = document.documentElement, dang = false;
  var quyenXong = new Promise(function (r) { window._nsQuyenXong = r; });
  function doi(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  window.nsMoManCho = function () { var c = document.getElementById('ns-cho'); if (c) c.classList.remove('tan'); H.classList.add('dang-mo'); };
  window.nsDongManCho = function () {
    if (dang) return; dang = true;
    H.classList.add('co-phien');
    // trang đầu mở sau ~120ms; chờ thêm quyền + cài đặt, tối đa 1,6 giây rồi vẫn mở (mạng yếu không bị kẹt)
    Promise.race([Promise.all([doi(260), quyenXong, window._settingsReady || doi(0)]), doi(1600)]).then(function () {
      requestAnimationFrame(function () {
        var c = document.getElementById('ns-cho'); if (c) c.classList.add('tan');
        setTimeout(function () { H.classList.remove('dang-mo'); if (c) c.classList.remove('tan'); dang = false; }, 230);
      });
    });
  };
  // Về màn đăng nhập trong cùng trang (không nạp lại)
  window.nsVeDangNhap = function (loi) {
    H.classList.remove('co-phien');
    ['main-app', 'main-header'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = 'none'; });
    if (typeof ns18TearDownShell === 'function') { try { ns18TearDownShell(); } catch (e) {} }
    var l = document.getElementById('login-screen'); if (l) l.style.display = 'flex';
    if (loi) { var er = document.getElementById('login-err'); if (er) { er.textContent = loi; er.classList.add('login-info'); er.style.display = 'block'; } }
    // màn chờ tan vào màn đăng nhập (cùng nền navy) — không chớp giao diện chưa kịp nạp
    var c = document.getElementById('ns-cho');
    if (c && H.classList.contains('dang-mo')) { c.classList.add('tan'); setTimeout(function () { if (!dang) { H.classList.remove('dang-mo'); c.classList.remove('tan'); } }, 230); }
  };
  // Hỏi bản mới NGAY Ở MÀN ĐĂNG NHẬP (chưa gõ gì) → không phải nạp lại sau khi vừa vào app
  window.nsKiemBanTruocDangNhap = function () {
    if (typeof supa === 'undefined' || !supa) return;
    supa.rpc('fn_get_all_settings').then(function (r) {
      if (!r || r.error || !r.data) return;
      window.APP_SETTINGS = r.data;
      if (typeof SESSION === 'undefined' || !SESSION) { try { window.nsKiemBanMoi(); } catch (e) {} }
    }, function () {});
  };
  // lưới an toàn: lỗi bất ngờ lúc mở app → không để màn chờ che mãi
  setTimeout(function () { if (!dang) H.classList.remove('dang-mo'); }, 12000);
})();
