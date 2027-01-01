// ════════════════════════════════════════════════════════════════════════
// PWA Service Worker registration + update flow
// ════════════════════════════════════════════════════════════════════════
var _NS_MO_LUC = Date.now();   // [v18.258] thời điểm trang vừa tải

// ════════════════════════════════════════════════════════════════════════
// [v18.258] CẬP NHẬT NHANH — so bản ĐANG CHẠY (APP_SETTINGS_DEFAULTS['sys.cache_version'], nâng mỗi lần
//   phát hành) với bản trên MÁY CHỦ (app_settings 'sys.cache_version', chỉ đặt SAU KHI web đã triển khai xong).
//   Máy chủ mới hơn → xoá bộ nhớ đệm app (giữ model khuôn mặt) + tải lại bằng địa chỉ có ?cn=<bản> để
//   vượt bộ nhớ đệm trình duyệt/CDN → mở app là lên bản mới trong vài giây.
//   An toàn: đang quét mặt / đang mở camera / đang trò chuyện Chia sẻ → HOÃN tới lúc app chuyển nền.
//   Chống lặp: mỗi bản thử tối đa 2 lần trong một phiên (web chưa kịp trả bản mới thì thôi, để cơ chế cũ lo).
//   Kiểm khi: nạp cài đặt lúc khởi động (_applySettingsToRuntime) + mỗi lần mở lại app (cách nhau ≥ 90 giây).
// ════════════════════════════════════════════════════════════════════════
(function () {
  // bỏ tham số ?cn=… khỏi thanh địa chỉ sau khi đã tải lại
  try {
    var u = new URL(location.href);
    if (u.searchParams.has('cn')) { u.searchParams.delete('cn'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  } catch (e) {}
  function soBan(v) { var m = String(v || '').match(/(\d+)\.(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; }
  function moiHon(a, b) { return !!(a && b && (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]))); }
  function dangBan() {
    try {
      if (window._nsBusy) return true;
      if (document.querySelector('.ns-face-modal')) return true;
      if (document.getElementById('cs-tc')) return true;      // đang trò chuyện Chia sẻ bán hàng
      var _lm = document.getElementById('ln-ma'), _lp = document.getElementById('ln-pw');   // [v19] đang gõ đăng nhập → không nạp lại
      if (typeof SESSION !== 'undefined' && !SESSION && ((_lm && _lm.value) || (_lp && _lp.value))) return true;
    } catch (e) {}
    return false;
  }
  function hienBao() {
    try {
      if (document.visibilityState === 'hidden') return;
      var t = document.createElement('div');
      t.id = '_ns-cap-nhat';
      t.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 90px);transform:translateX(-50%);z-index:99999;' +
        'background:linear-gradient(135deg,#0F172A,#134E4A);color:#fff;padding:11px 18px;border-radius:14px;font-size:13px;font-weight:600;' +
        'box-shadow:0 10px 30px rgba(15,23,42,.35),0 0 0 1px rgba(45,212,191,.35);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",system-ui,sans-serif;white-space:nowrap';
      t.textContent = 'Đang cập nhật bản mới…';
      document.body.appendChild(t);
    } catch (e) {}
  }
  var _dangCN = false;
  window.nsKiemBanMoi = function (boQuaBan) {
    try {
      var sv = (window.APP_SETTINGS || {})['sys.cache_version'];
      var cur = (window.APP_SETTINGS_DEFAULTS || {})['sys.cache_version'];
      if (!moiHon(soBan(sv), soBan(cur))) { window._nsBanMoiCho = null; return false; }
      var k = '_ns_cn_' + sv, n = 0;
      try { n = Number(sessionStorage.getItem(k)) || 0; } catch (e) {}
      if (n >= 2) return false;
      if (!boQuaBan && dangBan()) { window._nsBanMoiCho = sv; return false; }
      if (boQuaBan && dangBan() && document.visibilityState !== 'hidden') return false;
      if (_dangCN) return true;
      _dangCN = true;
      try { sessionStorage.setItem(k, String(n + 1)); } catch (e) {}
      if (typeof nsMoManCho === 'function' && Date.now() - _NS_MO_LUC < 15000) nsMoManCho(); else hienBao();
      var tai = function () {
        try { location.replace(location.pathname + '?cn=' + encodeURIComponent(sv) + location.hash); }
        catch (e) { location.reload(); }
      };
      var p = [];
      try { if (window.caches) p.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (x) { return x.indexOf('nonson-cache-') === 0; }).map(function (x) { return caches.delete(x); })); })); } catch (e) {}
      try { if (navigator.serviceWorker) p.push(navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); })); } catch (e) {}
      Promise.race([Promise.all(p).catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]).then(tai, tai);
      return true;
    } catch (e) { return false; }
  };
  // mỗi lần mở lại app (từ nền) → hỏi máy chủ bản mới nhất (nhẹ: chỉ đọc cài đặt, không vẽ lại giao diện)
  var _lanHoi = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || Date.now() - _lanHoi < 90000) return;
    _lanHoi = Date.now();
    try {
      if (typeof supa === 'undefined' || !supa) return;
      supa.rpc('fn_get_all_settings').then(function (r) {
        if (r && !r.error && r.data && r.data['sys.cache_version']) {
          window.APP_SETTINGS = window.APP_SETTINGS || {};
          window.APP_SETTINGS['sys.cache_version'] = r.data['sys.cache_version'];
          window.nsKiemBanMoi();
        }
      });
    } catch (e) {}
  });
})();

(function() {
  if (!('serviceWorker' in navigator)) return;
  
  let _newWorker = null;
  let _swReg = null;
  
  // Helper: trigger check update
  function _checkForUpdate() {
    if (_swReg && _swReg.update) {
      _swReg.update().catch(()=>{});
    }
  }
  
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { scope: './' })
      .then(reg => {
        _swReg = reg;
        console.log('[PWA] SW registered');
        
        // Check update mỗi 30 phút (background) + có nút manual check ở tab Tài khoản
        setInterval(_checkForUpdate, 30 * 60 * 1000);
        
        // Check update khi tab quay lại visible (user mở lại app)
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) {
            console.log('[PWA] Tab visible — checking update');
            _checkForUpdate();
          }
        });
        
        // Check update khi mạng quay lại online
        window.addEventListener('online', () => {
          console.log('[PWA] Network online — checking update');
          _checkForUpdate();
        });
        
        // Check update khi focus vào window
        window.addEventListener('focus', _checkForUpdate);
        
        // Listen cho SW mới
        reg.addEventListener('updatefound', () => {
          _newWorker = reg.installing;
          if (!_newWorker) return;
          
          _newWorker.addEventListener('statechange', () => {
            // CHỈ hiện banner khi:
            // 1. SW state = installed
            // 2. CÓ controller cũ (= không phải lần install đầu tiên)
            if (_newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setTimeout(() => {
                const b = document.getElementById('pwa-update-banner');
                if (b) b.classList.add('show');
              }, 1500);
            }
          });
        });
      })
      .catch(err => console.warn('[PWA] SW register failed:', err));
    
    let refreshing = false;
    const _coChuTruoc = !!navigator.serviceWorker.controller;   // [v19] lần cài đầu tiên cũng bắn controllerchange → KHÔNG phải bản mới
    function _nsReloadNow() { if (refreshing) return; refreshing = true; window.location.reload(); }
    // [v18.177] TỰ CẬP NHẬT nhưng CHỌN THỜI ĐIỂM AN TOÀN để reload (NV không phải bấm banner,
    //   cũng KHÔNG bị văng giữa lúc chấm công / quét khuôn mặt). SW mới activate nền → chỉ ĐÁNH DẤU
    //   chờ; reload vào lúc: (1) app chuyển sang nền/ẩn (user không nhìn), (2) camera/quét mặt vừa đóng.
    function _nsReloadIfSafe() {
      if (!window._nsReloadPending || refreshing) return;
      if (window._nsBusy) return;                         // đang mở camera / quét mặt → chờ
      if (document.querySelector('.ns-face-modal')) return; // modal quét mặt đang mở → chờ
      _nsReloadNow();
    }
    window._nsReloadIfSafe = _nsReloadIfSafe;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing || !_coChuTruoc) return;
      // [v19] Trang đang chạy đã đúng bản của bộ nhớ đệm mới → không cần nạp lại (trước đây nạp thêm 1 lần → giật)
      const c = navigator.serviceWorker.controller, cur = String((window.APP_SETTINGS_DEFAULTS || {})['sys.cache_version'] || '').replace(/^v/, '');
      if (c && cur && !c._nsHoi) { const k = new MessageChannel(); let xong = false;
        k.port1.onmessage = (e) => { if (xong) return; xong = true; const v = String((e.data && e.data.version) || ''); if (v && v.replace(/^nonson-v/, '') !== cur) _nsDanhDauCho(); };
        setTimeout(() => { if (!xong) { xong = true; _nsDanhDauCho(); } }, 1500);
        c.postMessage({ action: 'getVersion' }, [k.port2]); return; }
      _nsDanhDauCho();
    });
    function _nsDanhDauCho() {
      window._nsReloadPending = true;                     // KHÔNG reload ngay — chờ thời điểm an toàn
      // [v18.258] CẬP NHẬT NHANH: vừa mở app (≤ 12 giây, chưa ai thao tác) → nạp bản mới NGAY, khỏi chờ chuyển nền
      if (Date.now() - _NS_MO_LUC < 12000 && typeof SESSION !== 'undefined' && SESSION) { if (typeof nsMoManCho === 'function') nsMoManCho(); _nsReloadIfSafe(); }
    }
    // (1) App chuyển sang nền (ẩn) = lúc lý tưởng: reload ngầm, mở lại đã là bản mới (không ai thấy gián đoạn).
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        _nsReloadIfSafe();
        if (window._nsBanMoiCho && typeof window.nsKiemBanMoi === 'function') window.nsKiemBanMoi(true);  // [v18.258]
      }
    });
    // (2) KHÔNG reload lúc camera/quét mặt vừa ĐÓNG — vì bản ghi chấm công CHƯA gửi xong (camera đóng
    //     TRƯỚC khi fn_ghi_cham_cong_v2 chạy). Reload "sau chấm công" đã do startCountdown() lo — nó CHỈ
    //     chạy KHI SERVER XÁC NHẬN ghi công thành công (giờ công đã vào tab Giờ công). Giữ hàm no-op để
    //     face engine gọi không lỗi. Trường hợp còn lại (giải trình, chỉ xem) → reload khi app chuyển nền.
    window.nsReloadIfPending = function () { /* no-op: chờ app chuyển nền, hoặc startCountdown sau khi ghi công */ };
  });
  
  window.pwaApplyUpdate = function() {
    const b = document.getElementById('pwa-update-banner');
    if (b) {
      b.querySelector('.pwa-title').textContent = 'Đang cập nhật...';
      b.querySelector('.pwa-sub').textContent = 'App sẽ tự khởi động lại';
      const btn = b.querySelector('.pwa-action');
      if (btn) btn.style.display = 'none';
    }
    if (_newWorker) {
      _newWorker.postMessage({ action: 'skipWaiting' });
    } else {
      window.location.reload();
    }
  };
  
  // [v9.45] Manual check update — gọi từ nút "Kiểm tra" ở tab Tài khoản
  window.pwaManualCheckUpdate = async function() {
    const btn = document.getElementById('btn-check-update');
    if (!btn) return;
    
    // UI: disable + đổi text
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.style.opacity = '0.6';
    btn.textContent = 'Đang kiểm tra...';
    
    if (!_swReg) {
      _showCheckToast('Không thể kiểm tra, vui lòng tải lại trang', 'error');
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.textContent = originalText;
      return;
    }
    
    try {
      // Snapshot SW hiện tại để compare sau update()
      const hadWaitingBefore = !!_swReg.waiting;
      const hadInstallingBefore = !!_swReg.installing;
      
      // Force check
      await _swReg.update();
      
      // Đợi browser process update event (1.5s đủ để statechange fire nếu có bản mới)
      await new Promise(r => setTimeout(r, 1500));
      
      // Check: có SW mới (installing/waiting/banner đã show) không?
      const banner = document.getElementById('pwa-update-banner');
      const bannerShown = banner && banner.classList.contains('show');
      const hasNewSW = !!(_swReg.waiting || _swReg.installing || bannerShown);
      
      if (hasNewSW) {
        _showCheckToast('Đã tìm thấy bản mới! Bấm "Cập nhật" trên banner', 'success');
        // Show banner nếu chưa
        if (banner && !bannerShown) banner.classList.add('show');
      } else {
        _showCheckToast('✓ Bạn đang dùng bản mới nhất', 'info');
      }
    } catch (err) {
      console.warn('[PWA] Manual check failed:', err);
      _showCheckToast('Không thể kiểm tra. Vui lòng thử lại sau', 'error');
    } finally {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.textContent = originalText;
    }
  };
  
  // Toast nhỏ feedback
  function _showCheckToast(msg, type) {
    // Reuse existing toast nếu có, hoặc tạo mới
    let t = document.getElementById('_pwa-check-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = '_pwa-check-toast';
      t.style.cssText = 'position:fixed;bottom:calc(env(safe-area-inset-bottom,0px) + 90px);left:50%;transform:translateX(-50%);background:#0F172A;color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:400;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,0.25);max-width:90vw;text-align:center;opacity:0;transition:opacity .25s;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",system-ui,sans-serif;';
      document.body.appendChild(t);
    }
    if (type === 'success') t.style.background = '#059669';
    else if (type === 'error') t.style.background = '#DC2626';
    else t.style.background = '#0F172A';
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.opacity = '0'; }, 3000);
  }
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
