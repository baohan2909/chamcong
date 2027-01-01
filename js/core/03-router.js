// ════════════════════════════════════════════════════════════════════════
// [v19.5] CẬP NHẬT BẢN MỚI — MỘT ĐƯỜNG DUY NHẤT
//   Trước: có 3 cơ chế chồng nhau; bảng "Có bản mới" hiện SAU khi tệp chạy nền đã tự kích hoạt → bấm Cập nhật là
//   gửi lệnh vào chỗ trống, đơ mãi; và bảng vẫn hiện dù trang đã là bản mới.
//   Nay: luôn so BẢN ĐANG CHẠY (APP_SETTINGS_DEFAULTS['sys.cache_version']) với bản mới nhất biết được
//   (cài đặt trên máy chủ, hoặc tệp chạy nền sw.js). Chỉ khi MỚI HƠN THẬT mới làm gì:
//     • vừa mở app / vừa quay lại app, không dở việc → nạp bản mới ngay sau màn chờ navy
//     • app đang ẩn → nạp ngầm
//     • đang làm dở (gõ chữ, hộp đang mở, quét mặt, trò chuyện) → hiện thẻ nhỏ "Có bản mới", bấm là nạp lại NGAY
//   Cùng một bản tự nạp tối đa 2 lần trong 10 phút; nạp rồi mà vẫn bản cũ (mạng chưa kịp) thì thôi, không hiện lại liên tục.
// ════════════════════════════════════════════════════════════════════════
var _NS_MO_LUC = Date.now();   // lúc trang vừa tải
(function () {
  // bỏ tham số ?cn=… khỏi thanh địa chỉ sau khi đã nạp lại
  try {
    var u = new URL(location.href);
    if (u.searchParams.has('cn')) { u.searchParams.delete('cn'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  } catch (e) {}
  function soBan(v) { var m = String(v || '').match(/(\d+)\.(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; }
  function moiHon(a, b) { return !!(a && b && (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]))); }
  function dangChay() { return String((window.APP_SETTINGS_DEFAULTS || {})['sys.cache_version'] || ''); }
  function the() { return document.getElementById('pwa-update-banner'); }
  function giauThe() { var b = the(); if (b) b.classList.remove('show'); }

  // ── đang dở việc? ──
  var goLuc = 0, moLai = Date.now(), dangNap = false, banCho = null, dong = {};
  document.addEventListener('input', function (e) { if (e.isTrusted && !(e.target && e.target.type === 'search')) goLuc = Date.now(); }, true);
  function dangDo() {
    try {
      if (window._nsBusy) return true;
      if (document.querySelector('.ns-face-modal')) return true;
      if (document.getElementById('cs-tc')) return true;                                   // đang trò chuyện Chia sẻ bán hàng
      if (Date.now() - goLuc < 10 * 60e3) return true;                                     // vừa gõ trong 10 phút qua
      var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
      if (Array.prototype.some.call(document.querySelectorAll('.nsh-nen,.modal-overlay.show,.app-confirm-overlay.show'), function (x) { return x.getClientRects().length; })) return true;
      if (typeof state !== 'undefined' && state && state.loai && !state.submitted) return true;   // đang chấm công dở
    } catch (e) {}
    return false;
  }
  function soLan(v) { try { var o = JSON.parse(localStorage.getItem('_ns_cn') || '{}'); return o.v === v && Date.now() - o.luc < 10 * 60e3 ? o.n : 0; } catch (e) { return 0; } }
  function ghiLan(v) { try { localStorage.setItem('_ns_cn', JSON.stringify({ v: v, n: soLan(v) + 1, luc: Date.now() })); } catch (e) {} }

  // ── nạp bản mới: xoá bộ nhớ đệm app (giữ dữ liệu khuôn mặt) rồi mở lại; không bao giờ treo ──
  function nap(v) {
    if (dangNap) return; dangNap = true; ghiLan(v); giauThe();
    if (document.visibilityState !== 'hidden' && typeof nsMoManCho === 'function') nsMoManCho();
    var di = false;
    function mo() { if (di) return; di = true; try { location.replace(location.pathname + '?cn=' + encodeURIComponent(v) + location.hash); } catch (e) { location.reload(); } }
    var viec = [];
    try { if (window.caches) viec.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (x) { return x.indexOf('nonson-cache-') === 0; }).map(function (x) { return caches.delete(x); })); })); } catch (e) {}
    Promise.all(viec).then(mo, mo);
    setTimeout(mo, 1200);
    setTimeout(function () { location.reload(); }, 6000);   // lưới cuối: trình duyệt bỏ qua lệnh trên
  }

  function coBan(v) {
    if (dangNap) return true;
    if (!moiHon(soBan(v), soBan(dangChay()))) { banCho = null; giauThe(); return false; }
    banCho = v;
    var conLuot = soLan(v) < 2;
    if (document.visibilityState === 'hidden') { if (conLuot && !dangDo()) nap(v); return true; }
    var vuaMo = Date.now() - _NS_MO_LUC < 12000 || Date.now() - moLai < 6000;
    if (conLuot && vuaMo && !dangDo()) { nap(v); return true; }
    if (conLuot && !dong[v]) { var b = the(); if (b) b.classList.add('show'); }
    return true;
  }
  window.nsKiemBanMoi = function () { return coBan((window.APP_SETTINGS || {})['sys.cache_version']); };
  window.pwaApplyUpdate = function () { nap(banCho || (window.APP_SETTINGS || {})['sys.cache_version'] || dangChay()); };
  window.pwaDongCapNhat = function () { if (banCho) dong[banCho] = 1; giauThe(); };

  function hoiMayChu() {
    if (typeof supa === 'undefined' || !supa) return Promise.resolve(null);
    return supa.rpc('fn_get_all_settings').then(function (r) {
      var v = r && !r.error && r.data && r.data['sys.cache_version'];
      if (v) { window.APP_SETTINGS = window.APP_SETTINGS || {}; window.APP_SETTINGS['sys.cache_version'] = v; coBan(v); }
      return v || null;
    }, function () { return null; });
  }
  var lanHoi = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (banCho && soLan(banCho) < 2 && !dangDo()) nap(banCho); return; }
    moLai = Date.now();
    if (Date.now() - lanHoi >= 90000) { lanHoi = Date.now(); hoiMayChu(); }
  });

  // ── tệp chạy nền (sw.js): chỉ dùng để giữ tệp trong máy + báo "có bản khác", không tự ý nạp lại trang ──
  if ('serviceWorker' in navigator) {
    var dangKy = null, coTruoc = !!navigator.serviceWorker.controller;
    var kiem = function () { if (dangKy) dangKy.update().catch(function () {}); };
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (reg) {
        dangKy = reg; setInterval(kiem, 30 * 60 * 1000);
        window.addEventListener('online', kiem);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) kiem(); });
      }).catch(function (err) { console.warn('[PWA] SW register failed:', err); });
      navigator.serviceWorker.addEventListener && navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!coTruoc) { coTruoc = true; return; }   // lần cài đầu tiên
        var c = navigator.serviceWorker.controller; if (!c) return;
        var k = new MessageChannel();
        k.port1.onmessage = function (e) { coBan(e.data && e.data.version); };
        c.postMessage({ action: 'getVersion' }, [k.port2]);
      });
    });
  }

  // Nút "Kiểm tra cập nhật" (Tài khoản, chân thanh bên): hỏi thẳng máy chủ, có bản mới thì nạp luôn
  window.nsKiemTraTay = function () {
    return hoiMayChu().then(function (v) {
      if (v === null) { if (typeof nsToast === 'function') nsToast('Chưa kiểm tra được, xem lại mạng rồi thử lại.', 'error'); return false; }
      if (moiHon(soBan(v), soBan(dangChay()))) { nap(v); return true; }
      if (typeof nsToast === 'function') nsToast('Bạn đang dùng bản mới nhất (' + dangChay() + ').', 'success');
      return false;
    });
  };
  window.pwaManualCheckUpdate = function () {
    var b = document.getElementById('btn-check-update'), t = b && b.textContent;
    if (b) { b.disabled = true; b.textContent = 'Đang kiểm tra…'; }
    return window.nsKiemTraTay().then(function (co) { if (b && !co) { b.disabled = false; b.textContent = t; } });
  };
  window.nsReloadIfPending = function () {};   // tệp quét mặt còn gọi
})();

// ════════════════════════════════════════════════════════════════════════
// PWA Install Prompt (Android Chrome / Edge)
// ════════════════════════════════════════════════════════════════════════
(function() {
  let _deferredPrompt = null;
  
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredPrompt = e;
    window._pwaCanInstall = true;
    if (typeof window.tkRefreshInstallCard === 'function') window.tkRefreshInstallCard();
    
    const dismissed = localStorage.getItem('pwa_install_dismissed');
    const dismissedDate = dismissed ? new Date(parseInt(dismissed)) : null;
    const daysSince = dismissedDate ? (Date.now() - dismissedDate) / (1000*60*60*24) : Infinity;
    
    if (daysSince < 7) return;
    
    setTimeout(() => {
      const b = document.getElementById('pwa-install-banner');
      if (b) b.classList.add('show');
    }, 3000);
  });
  
  window.pwaInstall = async function() {
    const b = document.getElementById('pwa-install-banner');
    if (b) b.classList.remove('show');
    if (!_deferredPrompt) return;
    
    _deferredPrompt.prompt();
    const { outcome } = await _deferredPrompt.userChoice;
    console.log('[PWA] Install outcome:', outcome);
    if (outcome === 'accepted') {
      localStorage.removeItem('pwa_install_dismissed');
    }
    _deferredPrompt = null;
    window._pwaCanInstall = false;
    if (typeof window.tkRefreshInstallCard === 'function') window.tkRefreshInstallCard();
  };
  
  window.pwaDismissInstall = function() {
    const b = document.getElementById('pwa-install-banner');
    if (b) b.classList.remove('show');
    localStorage.setItem('pwa_install_dismissed', Date.now().toString());
  };
  
  window.addEventListener('appinstalled', () => {
    console.log('[PWA] Installed');
    localStorage.removeItem('pwa_install_dismissed');
    window._pwaCanInstall = false;
    if (typeof window.tkRefreshInstallCard === 'function') window.tkRefreshInstallCard();
  });
})();
