/* ════════════════════════════════════════════════════════════════════════
   [v18.260] THÔNG BÁO ĐẨY về điện thoại (Web Push) — mọi thong_bao (đơn từ, lịch ca, Chia sẻ bán hàng…)
   hiện trên màn hình khoá, kể cả khi app đang đóng.
   Luồng: máy chủ day-thong-bao giữ cặp khoá VAPID (khoá công khai lấy qua viec 'khoa_cong')
     → app đăng ký pushManager → fn_push_luu lưu (mã NV, endpoint, khoá) → trigger push_thong_bao trên bảng
     thong_bao gọi máy chủ gửi đẩy → sw.js hiện thông báo → bấm vào mở đúng trang (Chia sẻ: ?mo=chiase&dot=…).
   iPhone: chỉ nhận được khi đã "Thêm vào MH chính" và mở app từ biểu tượng (iOS 16.4+), phải bấm nút để xin quyền.
   Giao diện: thẻ nhỏ phía trên thanh dưới (lần đầu) + công tắc trong trang Tài khoản. Xưng "em" với nhân viên.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var FN = SUPABASE_URL + '/functions/v1/day-thong-bao';
  var K_BO = 'tbd_bo_qua';        // lúc bấm "Để sau" (không nhắc lại trong 3 ngày; thẻ hướng dẫn iPhone: 7 ngày)
  var K_DB = 'tbd_dong_bo';       // { ma, luc } lần cuối gửi lại đăng ký lên máy chủ
  var _khoa = null, _reg = null, _ep = null;

  function ma() { try { return (SESSION && SESSION.ma) ? String(SESSION.ma) : ''; } catch (e) { return ''; } }
  function phien() { try { return (SESSION && SESSION.phien) || ''; } catch (e) { return ''; } }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function laIOS() { var u = navigator.userAgent || ''; return /iphone|ipad|ipod/i.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function daCai() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  // công tắc toàn hệ thống: app_settings 'push.bat' (bật sau khi chạy SQL CC_push_01) — tắt thì không hiện gì
  function batTinhNang() { try { return typeof _getSetting === 'function' && _getSetting('push.bat', false) === true; } catch (e) { return false; } }
  function hoTro() { return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window); }
  function tenThietBi() {
    var u = navigator.userAgent || '';
    var m = /iPhone|iPad|Android[^;)]*|Windows NT [\d.]+|Mac OS X [\d_]+/.exec(u);
    return ((m && m[0]) || 'Thiết bị') + (daCai() ? ' · app' : ' · trình duyệt');
  }
  function b64ToU8(s) {
    var t = String(s).replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/');
    var bin = atob(t + '==='.slice((t.length + 3) % 4)), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function cungKhoa(a, b) {
    if (!a || !b) return false;
    var x = new Uint8Array(a), y = b; if (x.length !== y.length) return false;
    for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }
  function choToiDa(p, ms) { return Promise.race([p, new Promise(function (_, n) { setTimeout(function () { n(new Error('het_gio')); }, ms); })]); }

  async function swSan() {
    if (_reg) return _reg;
    _reg = await choToiDa(navigator.serviceWorker.ready, 6000);
    return _reg;
  }
  async function layKhoa() {
    if (_khoa) return _khoa;
    var r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify({ viec: 'khoa_cong' }) });
    var j = await r.json().catch(function () { return {}; });
    if (!j || !j.ok || !j.khoa) throw new Error((j && j.loi) || 'Chưa lấy được khoá thông báo');
    _khoa = String(j.khoa);
    return _khoa;
  }
  async function dangKyHienTai() {
    if (!hoTro()) return null;
    try { var reg = await swSan(); var s = await reg.pushManager.getSubscription(); _ep = s ? s.endpoint : null; return s; } catch (e) { return null; }
  }
  // 'da_bat' | 'chua' | 'tu_choi' | 'can_cai' (iPhone chưa thêm vào MH chính) | 'khong_ho_tro'
  async function trangThai() {
    if (!hoTro()) return (laIOS() && !daCai()) ? 'can_cai' : 'khong_ho_tro';
    if (Notification.permission === 'denied') return 'tu_choi';
    var s = await dangKyHienTai();
    return (Notification.permission === 'granted' && s) ? 'da_bat' : 'chua';
  }
  async function luuMayChu(s) {
    var r = await supa.rpc('fn_push_luu', { p_ma: ma(), p_sub: s.toJSON(), p_thiet_bi: tenThietBi() });
    if (r.error) throw new Error(r.error.message || 'Lỗi máy chủ');
    if (r.data && r.data.ok === false) throw new Error(r.data.loi || 'Máy chủ từ chối');
    _ep = s.endpoint; window._tbDayBat = true;
    lsSet(K_DB, { ma: ma(), luc: Date.now() });
  }
  // gọi THẲNG từ thao tác bấm (iPhone bắt buộc): subscribe() là lệnh đầu tiên khi đã chuẩn bị sẵn khoá + service worker
  async function dangKyMoi(reg, khoa) {
    var cu = await reg.pushManager.getSubscription();
    if (cu && cu.options && cu.options.applicationServerKey && !cungKhoa(cu.options.applicationServerKey, b64ToU8(khoa))) { try { await cu.unsubscribe(); } catch (e) {} cu = null; }
    return cu || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(khoa) });
  }
  async function bat() {
    if (!hoTro()) throw new Error(laIOS() && !daCai() ? 'can_cai' : 'khong_ho_tro');
    var s;
    if (_reg && _khoa && Notification.permission !== 'denied') {
      s = await _reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(_khoa) }).catch(async function (e) {
        // khoá cũ khác khoá mới → huỷ rồi đăng ký lại
        if (Notification.permission === 'granted') return dangKyMoi(_reg, _khoa);
        throw e;
      });
    } else {
      var q = await Notification.requestPermission();
      if (q !== 'granted') throw new Error(q === 'denied' ? 'tu_choi' : 'chua');
      s = await dangKyMoi(await swSan(), await layKhoa());
    }
    if (Notification.permission !== 'granted') throw new Error('tu_choi');
    await luuMayChu(s);
    return true;
  }
  async function tat() {
    var s = await dangKyHienTai();
    var ep = s ? s.endpoint : _ep;
    if (s) { try { await s.unsubscribe(); } catch (e) {} }
    window._tbDayBat = false; _ep = null; lsSet(K_DB, null);
    if (ep) { var r = await supa.rpc('fn_push_huy', { p_ma: ma(), p_endpoint: ep }); if (r.error) throw new Error(r.error.message || 'Lỗi máy chủ'); }
  }
  function loiChu(e) {
    var m = String((e && e.message) || e || '');
    if (m === 'tu_choi' || /denied|NotAllowed/i.test(m)) return 'Em đã chặn thông báo. Vào Cài đặt của máy, cho phép thông báo cho app rồi bật lại nhé.';
    if (m === 'can_cai') return 'Em thêm app vào Màn hình chính, mở app từ biểu tượng ngoài màn hình rồi bật lại nhé.';
    if (m === 'khong_ho_tro') return 'Máy này chưa hỗ trợ thông báo đẩy.';
    if (m === 'chua') return 'Em chưa cho phép thông báo.';
    return 'Chưa bật được thông báo: ' + m.slice(0, 120);
  }
  function bao(chu, loai) { try { if (typeof showToast === 'function') showToast(chu, loai || 'ok'); } catch (e) {} }

  // ── biểu tượng ──────────────────────────────────────────────────────────
  var IC_CHUONG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  var IC_CAI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>';
  var IC_DONG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ── THẺ MỜI BẬT (phía trên thanh dưới) ─────────────────────────────────
  function coHopKhac() { return !!(document.getElementById('cs-hop') || document.getElementById('cs-tc') || document.querySelector('.modal-overlay.show, .ns-modal.show')); }
  function dongThe() {
    var el = document.getElementById('tbd-the'); if (!el) return;
    el.classList.remove('mo');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
  }
  function hienThe(loai) {
    if (document.getElementById('tbd-the')) return;
    var el = document.createElement('div');
    el.id = 'tbd-the';
    el.className = 'tbd-the';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    if (loai === 'can_cai') {
      el.innerHTML = '<div class="tbd-ic">' + IC_CAI + '</div>' +
        '<div class="tbd-noi"><div class="tbd-ten">Thêm app vào Màn hình chính để nhận thông báo</div>' +
        '<div class="tbd-mo">Mở bằng Safari, bấm nút Chia sẻ rồi chọn Thêm vào MH chính. Mở app từ biểu tượng đó là bật được.</div>' +
        '<div class="tbd-hang"><button type="button" class="tbd-nut tbd-nut-chinh" data-v="hieu">Đã hiểu</button></div></div>' +
        '<button type="button" class="tbd-x" data-v="sau" aria-label="Đóng">' + IC_DONG + '</button>';
    } else {
      el.innerHTML = '<div class="tbd-ic">' + IC_CHUONG + '</div>' +
        '<div class="tbd-noi"><div class="tbd-ten">Bật thông báo để không bỏ lỡ tin từ cửa hàng</div>' +
        '<div class="tbd-mo">Có tin mới, điện thoại sẽ báo ngay cho em, kể cả khi đang tắt app.</div>' +
        '<div class="tbd-hang"><button type="button" class="tbd-nut tbd-nut-chinh" data-v="bat">' + IC_CHUONG + '<span>Bật thông báo</span></button>' +
        '<button type="button" class="tbd-nut tbd-nut-phu" data-v="sau">Để sau</button></div></div>' +
        '<button type="button" class="tbd-x" data-v="sau" aria-label="Đóng">' + IC_DONG + '</button>';
    }
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-v]'); if (!b) return;
      var v = b.getAttribute('data-v');
      if (v === 'sau' || v === 'hieu') { lsSet(K_BO, { luc: Date.now(), loai: loai }); dongThe(); return; }
      if (v === 'bat') {
        b.disabled = true; b.querySelector('span').textContent = 'Đang bật…';
        bat().then(function () { dongThe(); bao('Đã bật thông báo trên máy này', 'ok'); veTaiKhoan(); })
          .catch(function (e) { b.disabled = false; b.querySelector('span').textContent = 'Bật thông báo'; bao(loiChu(e), 'warn'); if (/tu_choi|denied/i.test(String(e && e.message))) { lsSet(K_BO, { luc: Date.now(), loai: 'tu_choi' }); dongThe(); } });
      }
    });
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('mo'); }); });
  }
  function hienKhiRanh(loai, lan) {
    lan = lan || 0;
    if (!ma() || lan > 20) return;
    if (coHopKhac()) { setTimeout(function () { hienKhiRanh(loai, lan + 1); }, 3000); return; }
    hienThe(loai);
  }

  // ── KHỞI ĐỘNG (khoiDongApp + 4 giây) ──────────────────────────────────
  // [v18.262] Aroma 13:08: BỎ thông báo đẩy, chỉ dùng chuông trong app. push.bat tắt → không thẻ mời, không công tắc,
  //   không tự đăng ký; máy nào đã đăng ký trước đó thì LẶNG LẼ gỡ (không hiện gì).
  async function goLangLe() {
    try {
      if (!hoTro()) return;
      var reg = await navigator.serviceWorker.getRegistration(); if (!reg || !reg.pushManager) return;
      var s = await reg.pushManager.getSubscription(); if (!s) return;
      var ep = s.endpoint;
      try { await s.unsubscribe(); } catch (e) {}
      window._tbDayBat = false; _ep = null; lsSet(K_DB, null);
      try {
        var m = ma(), h = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, t = phien(); if (t) h['x-phien'] = t;
        if (m && ep) fetch(SUPABASE_URL + '/rest/v1/rpc/fn_push_huy', { method: 'POST', keepalive: true, headers: h, body: JSON.stringify({ p_ma: m, p_endpoint: ep }) }).catch(function () {});
      } catch (e) {}
    } catch (e) {}
  }
  window.tbdKhoiDong = async function () {
    try {
      if (!ma()) return;
      // chờ cài đặt máy chủ về (tránh đọc nhầm push.bat cũ trong bộ nhớ máy)
      try { if (window._settingsReady) await choToiDa(window._settingsReady, 8000); } catch (e) {}
      if (!batTinhNang()) { dongThe(); goLangLe(); return; }
      var tt = await trangThai();
      if (tt === 'da_bat') {
        window._tbDayBat = true;
        var db = lsGet(K_DB);
        // đổi người dùng trên cùng máy, hoặc đã 1 ngày → gửi lại đăng ký (máy chủ chuyển endpoint sang mã mới)
        if (!db || db.ma !== ma() || Date.now() - (db.luc || 0) > 86400000) {
          var s = await dangKyHienTai();
          try {
            var k = await layKhoa();
            if (s && s.options && s.options.applicationServerKey && !cungKhoa(s.options.applicationServerKey, b64ToU8(k))) s = await dangKyMoi(await swSan(), k);
          } catch (e) {}
          if (s) await luuMayChu(s).catch(function () {});
        }
        return;
      }
      if (tt === 'khong_ho_tro') return;
      var bo = lsGet(K_BO);
      if (tt === 'tu_choi') return;
      if (tt === 'chua' && Notification.permission === 'granted') {
        // đã cho phép từ trước → đăng ký lặng lẽ, không cần hỏi
        try { await luuMayChu(await dangKyMoi(await swSan(), await layKhoa())); return; } catch (e) { /* cần bấm → hiện thẻ */ }
      }
      var cho = tt === 'can_cai' ? 7 : 3;
      if (bo && bo.luc && Date.now() - bo.luc < cho * 86400000) return;
      if (tt === 'chua') { swSan().catch(function () {}); layKhoa().catch(function () {}); }   // chuẩn bị sẵn để bấm là đăng ký ngay
      hienKhiRanh(tt);
    } catch (e) { console.warn('[Thông báo đẩy] khởi động:', e); }
  };

  // ── TRANG TÀI KHOẢN: công tắc ──────────────────────────────────────────
  async function veTaiKhoan() {
    var wrap = document.getElementById('tk-push-wrap'), mo = document.getElementById('tk-push-mo'), nut = document.getElementById('tk-push-nut');
    if (!wrap || !mo || !nut) return;
    if (!batTinhNang()) { wrap.style.display = 'none'; goLangLe(); return; }
    wrap.style.display = '';
    var tt = await trangThai();
    var bat_ = tt === 'da_bat';
    nut.setAttribute('aria-checked', bat_ ? 'true' : 'false');
    nut.classList.toggle('bat', bat_);
    nut.disabled = (tt === 'khong_ho_tro' || tt === 'can_cai');
    mo.textContent = ({
      da_bat: 'Đang bật trên máy này',
      chua: 'Bật để điện thoại báo khi có tin mới',
      tu_choi: 'Em đã chặn thông báo. Vào Cài đặt của máy cho phép rồi bật lại',
      can_cai: 'Thêm app vào Màn hình chính, mở từ biểu tượng đó rồi bật',
      khong_ho_tro: 'Máy này chưa hỗ trợ thông báo đẩy'
    })[tt] || '';
    if (tt === 'chua') { swSan().catch(function () {}); layKhoa().catch(function () {}); }
  }
  window.tbdVeTaiKhoan = function () { veTaiKhoan().catch(function () {}); };
  window.tbdBamCongTac = function (nut) {
    if (!nut || nut.disabled || nut.classList.contains('dang')) return;
    nut.classList.add('dang');
    var dangBat = nut.getAttribute('aria-checked') === 'true';
    (dangBat ? tat() : bat())
      .then(function () { bao(dangBat ? 'Đã tắt thông báo trên máy này' : 'Đã bật thông báo trên máy này', 'ok'); dongThe(); })
      .catch(function (e) { bao(dangBat ? 'Chưa tắt được: ' + String((e && e.message) || e).slice(0, 120) : loiChu(e), 'warn'); })
      .then(function () { nut.classList.remove('dang'); veTaiKhoan(); });
  };
  window.tbdBat = bat;

  // ── ĐĂNG XUẤT: gỡ máy này khỏi người vừa đăng xuất (vẫn giữ quyền thông báo của trình duyệt) ──
  window.tbdKhiDangXuat = function () {
    try {
      var ep = _ep, m = ma(); if (!ep || !m) return;
      var h = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }; var t = phien(); if (t) h['x-phien'] = t;
      fetch(SUPABASE_URL + '/rest/v1/rpc/fn_push_huy', { method: 'POST', keepalive: true, headers: h, body: JSON.stringify({ p_ma: m, p_endpoint: ep }) }).catch(function () {});
      window._tbDayBat = false; lsSet(K_DB, null);
    } catch (e) {}
  };

  // ── BẤM THÔNG BÁO khi app đang mở: service worker nhắn 'mo_url' → mở đúng trang, không tải lại ──
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (ev) {
      var d = ev.data || {}; if (d.action !== 'mo_url' || !d.url) return;
      try {
        var u = new URL(d.url, location.href);
        if (String(u.searchParams.get('mo') || '').toLowerCase() === 'chiase') {
          var dot = Number(u.searchParams.get('dot') || 0) || 0;
          if (dot) window._csMoDot = dot; else window._csMoMotCai = true;
          if (typeof goToPage === 'function') goToPage('chiase');
        }
      } catch (e) {}
    });
  }
})();
