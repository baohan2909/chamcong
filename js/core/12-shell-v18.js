/* ============================================================
   12-shell-v18.js — SHELL ĐIỀU HƯỚNG (ĐẠI TU v18)
   Dựng điều hướng từ HUB_GROUPS (lọc theo _hubItemVisible), bọc .ns18.
   - Laptop (>=900px): sidebar cố định trái.
   - Điện thoại (<900px): bottom-nav v18 (4 mục chính + "Thêm" mở drawer đầy đủ).
   Ẩn bottom-nav CŨ khi shell bật. KHÔNG sửa cấu trúc HTML — tạo bằng JS.
   Móc: ns18InitShell() sau login · ns18SyncSidebar(page) cuối goToPage ·
        ns18TearDownShell() trong doLogout.
   ============================================================ */
(function () {
  var SIDEBAR_ID = 'ns18-sidebar', BNAV_ID = 'ns18-bnav', DRAWER_ID = 'ns18-drawer', DRBG_ID = 'ns18-drawer-bg';

  // [v18] GIAI DOAN THU NGHIEM: giao dien v18 CHI bat cho NS00490 (admin toi thuong)
  // → 539 nguoi con lai giu giao dien cu. Duyet xong → mo cho tat ca (sua ns18Enabled).
  // NS18_PAGES: danh sach trang DA reskin v18 (them dan khi convert tung phan he).
  var NS18_PAGES = ['page-chamcong', 'page-taikhoan',
    'page-giocong', 'page-giocong-ql', 'page-bandochidung',
    'page-lichca', 'page-lichca-ql', 'page-lichhd-ch', 'page-lichhd-ql',
    'page-nhansu', 'page-donnghi-acc', 'page-duyetyc',
    'page-bangiao', 'page-bangiao-ql',
    'page-banhang', 'page-dashboard', 'page-chuongtrinh', 'page-checklist', 'page-checklist-ql',
    'page-donhang', 'page-donhang-nhan', 'page-donhang-ql',
    'page-muanon', 'page-muanon-admin',
    'page-home', 'page-admin', 'page-giaodien', 'page-nvai',
    'page-tn', 'page-tn-admin', 'page-tu', 'page-tu-admin', 'page-hh', 'page-hh-admin', 'page-livestream', 'page-ls-control', 'page-ls-feedback', 'page-bs-kiemsoat', 'page-theodoi', 'page-huongdan', 'page-hinhanh', 'page-hinhanh-ql', 'page-chiase', 'page-chiase-ql'];
  function ns18Enabled() {
    if (typeof SESSION === 'undefined' || !SESSION) return false;
    // [v18.25] MỞ v18 CHO TẤT CẢ (~540 người) — Aroma chốt 08/08 "đổi giao diện toàn hệ thống".
    // KILL-SWITCH ROLLBACK (backup tức thì, KHÔNG cần build lại): đặt app_settings
    //   ui.v18_off = true  → tắt v18 cho TẤT CẢ (kể cả NS00490), mọi người về UI CŨ khi tải lại.
    // Legacy UI vẫn nằm nguyên trong app nên rollback tức thì. Mặc định (không set) → v18 BẬT.
    // Backup code: git tag backup-v18.24-gated (chỉ NS00490) để khôi phục bản gated nếu cần.
    try { if (typeof _getSetting === 'function' && _getSetting('ui.v18_off', false) === true) return false; } catch (e) {}
    return true;
  }

  var _ic = {
    home:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
    acc:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>',
    admin:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    dl:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 11l5 5 5-5M4 21h16"/></svg>',
    menu:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>'
  };

  function _esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function _roleLabel(r) {
    var m = { NV: 'Nhân viên', CTV: 'Cộng tác viên', CUA_HANG: 'Cửa hàng', QLNS: 'QL Nhân sự', QLBH: 'QL Bán hàng', ADMIN: 'Quản trị' };
    return m[r] || r || '';
  }
  function _labelPage(l) {
    var map = { 'Giờ công': 'giocong', 'Lịch ca của tôi': 'lichca', 'Lịch ca hệ thống': 'lichca-ql', 'Lịch hoạt động CH': 'lichhd-ql' };
    return map[l] || null;
  }
  // nhãn ngắn cho bottom-nav
  function _shortLabel(l) {
    var m = { 'Bản đồ cửa hàng': 'Bản đồ', 'Bản đồ chấm công': 'Bản đồ', 'Lịch ca của tôi': 'Lịch ca', 'Đăng ký khuôn mặt': 'Khuôn mặt',
      'Bàn giao ca': 'Bàn giao', 'Bàn giao (Quản lý)': 'Bàn giao', 'Phiên bán hàng': 'Bán hàng',
      'Dashboard bán hàng': 'Dashboard', 'Giám sát Trưởng ca': 'Trưởng ca', 'Điểm hệ thống': 'Điểm',
      'Lịch ca hệ thống': 'Lịch ca', 'Lịch hoạt động CH': 'Hoạt động', 'Mục kiểm tra bàn giao': 'Mục BG',
      'Mẫu nón sưu tầm': 'Mẫu nón', 'Khuôn mặt (AI)': 'Khuôn mặt', 'Duyệt yêu cầu': 'Duyệt',
      'Gửi ảnh cửa hàng': 'Gửi ảnh', 'Hình ảnh cửa hàng': 'Ảnh CH', 'Chia sẻ bán hàng': 'Chia sẻ' };
    return m[l] || l;
  }

  function ns18BuildItems() {
    var out = [];
    out.push({ label: 'Trang chủ', ic: _ic.home, page: 'home', act: function () { goToPage('home'); } });
    if (typeof HUB_GROUPS === 'object' && HUB_GROUPS) {
      Object.keys(HUB_GROUPS).forEach(function (gk) {
        var g = HUB_GROUPS[gk];
        if (!g || !Array.isArray(g.items)) return;
        var vis = g.items.filter(function (it) { try { return _hubItemVisible(it); } catch (e) { return false; } });
        if (!vis.length) return;
        out.push({ sec: g.title });
        vis.forEach(function (it) {
          var actStr = String(it.act);
          var m = actStr.match(/goToPage\(['"]([^'"]+)['"]\)/);
          var page = m ? m[1] : _labelPage(it.label);
          // [v18.09] Các mục mở overlay-hub (Giám sát TC / Điểm hệ thống) → gán pseudo-page
          // để sidebar highlight như trang thật + để ns18SyncSidebar nhận diện.
          if (!page) {
            if (actStr.indexOf('tcOpenGiamSat') >= 0) page = 'giamsat';
            else if (actStr.indexOf('diemHubOpen') >= 0) page = 'diem';
          }
          out.push({ label: it.label, ic: it.ic, page: page, act: it.act });
        });
      });
    }
    out.push({ sec: 'Hệ thống' });
    out.push({ label: 'Tài khoản', ic: _ic.acc, page: 'taikhoan', act: function () { goToPage('taikhoan'); } });
    out.push({ label: 'Giao diện', page: 'giaodien', ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 14.5L20 4l1 1M7 14a3.5 3.5 0 0 0-3.500 3.500c0 1.500-1 2.500-1.500 2.500 1 1 2.700 1.500 4.500 1.500a3.800 3.800 0 0 0 4-4A3.500 3.500 0 0 0 7 14z"/></svg>', act: function () { goToPage('giaodien'); } });   // [v18.282] mọi tài khoản
    // [v18.155] Quản trị: qua coQuyen('admin.truycap') để phân quyền Riêng ẩn được (trước check vai trò ADMIN thô)
    var _canAdmin = (typeof coQuyen === 'function')
      ? coQuyen('admin.truycap')
      : (typeof SESSION !== 'undefined' && SESSION && SESSION.vaiTro === 'ADMIN');
    if (_canAdmin) {
      out.push({ label: 'Quản trị hệ thống', ic: _ic.admin, page: 'admin', act: function () { goToPage('admin'); } });
    }
    return out;
  }

  function _menuHTML(items) {
    var h = '';
    items.forEach(function (it, i) {
      if (it.label === undefined && it.sec !== undefined) { h += '<div class="nav-sec">' + _esc(it.sec) + '</div>'; return; }
      h += '<button type="button" class="side-item" data-idx="' + i + '"' + (it.page ? ' data-page="' + _esc(it.page) + '"' : '') +
        '>' + (it.ic || '') + '<span>' + _esc(it.label) + '</span></button>';
    });
    return h;
  }
  // [v18.262] số phiên bản lấy từ APP_SETTINGS_DEFAULTS['sys.cache_version'] (nâng mỗi lần phát hành) — không gõ cứng
  function _phienBan() { try { return String((window.APP_SETTINGS_DEFAULTS || {})['sys.cache_version'] || ''); } catch (e) { return ''; } }
  function _whoHTML() {
    var nm = SESSION.ten || SESSION.ma || '--';
    return '<div class="who"><b>' + _esc(nm) + '</b><small>' + _esc((SESSION.ma || '') + ' · ' + _roleLabel(SESSION.vaiTro)) + '</small>' +
      '<button type="button" class="side-btn sb-dl">' + _ic.dl + 'Tải ứng dụng</button>' +
      '<button type="button" class="side-btn sb-out">' + _ic.logout + 'Đăng xuất</button>' +
      '<button type="button" class="side-ver">Phiên bản ' + _esc(_phienBan()) + ' · Bấm để kiểm tra</button></div>';
  }
  // bấm số phiên bản → hỏi máy chủ bản mới nhất; có bản mới thì tự nạp (nsKiemBanMoi), không thì báo đang dùng bản mới nhất
  window.ns18KiemPhienBan = function (btn) {
    var ver = _phienBan();
    var goc = 'Phiên bản ' + ver + ' · Bấm để kiểm tra';
    var xong = function (m) { if (!btn) return; btn.textContent = m; setTimeout(function () { btn.disabled = false; btn.textContent = goc; }, 2800); };
    if (btn) { btn.disabled = true; btn.textContent = 'Đang kiểm tra bản mới…'; }
    try { if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {}); } catch (e) {}
    if (typeof supa === 'undefined' || !supa) { xong('Chưa kiểm tra được, em thử lại sau'); return; }
    supa.rpc('fn_get_all_settings').then(function (r) {
      var sv = r && r.data && r.data['sys.cache_version'];
      if (sv) {
        window.APP_SETTINGS = window.APP_SETTINGS || {}; window.APP_SETTINGS['sys.cache_version'] = sv;
        try { sessionStorage.removeItem('_ns_cn_' + sv); } catch (e) {}
        if (typeof window.nsKiemBanMoi === 'function' && window.nsKiemBanMoi(true)) { if (btn) btn.textContent = 'Đang cập nhật ' + sv + '…'; return; }
      }
      xong('Đang dùng bản mới nhất ' + ver);
    }, function () { xong('Chưa kiểm tra được, em thử lại sau'); });
  };

  // gắn click cho danh sách .side-item + nút dl/out trong 1 container
  function _wireMenu(container, items, closeAfter) {
    container.querySelectorAll('.side-item').forEach(function (btn) {
      var idx = +btn.getAttribute('data-idx');
      btn.addEventListener('click', function () {
        var it = items[idx];
        if (window.ns18CloseOverlays) window.ns18CloseOverlays();   // [v18.09] điều hướng = đóng overlay-hub (như rời trang)
        if (closeAfter) ns18CloseDrawer();
        if (it && typeof it.act === 'function') { try { it.act(); } catch (e) {} }
        ns18SyncSidebar(it ? it.page : null);
      });
    });
    var dl = container.querySelector('.sb-dl');
    if (dl) dl.addEventListener('click', function () { if (typeof window.pwaInstall === 'function') window.pwaInstall(); });
    var out = container.querySelector('.sb-out');
    if (out) out.addEventListener('click', function () { if (typeof doLogout === 'function') doLogout(); });
    var ver = container.querySelector('.side-ver');
    if (ver) ver.addEventListener('click', function () { window.ns18KiemPhienBan(ver); });
  }

  window.ns18InitShell = function () {
    if (typeof SESSION === 'undefined' || !SESSION) return;
    if (!ns18Enabled()) return;                 // chỉ NS00490 (giai đoạn thử)
    NS18_PAGES.forEach(function (id) { var p = document.getElementById(id); if (p) p.classList.add('ns18'); });
    var _mtc = document.getElementById('meta-theme-color'); if (_mtc) _mtc.setAttribute('content', '#17635B'); // thanh trên cùng → teal v18
    var items = ns18BuildItems();

    /* ---- Sidebar (laptop) ---- */
    var side = document.getElementById(SIDEBAR_ID);
    if (!side) { side = document.createElement('aside'); side.id = SIDEBAR_ID; side.className = 'ns18'; document.body.appendChild(side); }
    side.innerHTML = '<div class="brand"><div class="lg">NS</div><div style="flex:1;min-width:0"><b>CHẤM CÔNG</b><small>Nón Sơn</small></div>' +
      '<button type="button" class="ns18-bell" id="ns18-bell" title="Thông báo"><svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg><span class="ns18-bell-badge" id="ns18-bell-badge" style="display:none">0</span></button></div>' +
      '<div class="side-scroll ns18-nav">' + _menuHTML(items) + '</div>' +
      '<div class="spacer"></div>' + _whoHTML();
    _wireMenu(side, items, false);
    // Chuông sidebar → mở panel thông báo + đồng bộ badge từ chuông header cũ
    var bell = side.querySelector('#ns18-bell');
    if (bell) bell.addEventListener('click', function () { if (typeof toggleNotifPanel === 'function') toggleNotifPanel(); });
    ns18SyncBell();

    /* ---- Drawer (điện thoại — menu đầy đủ) ---- */
    var bg = document.getElementById(DRBG_ID);
    if (!bg) { bg = document.createElement('div'); bg.id = DRBG_ID; document.body.appendChild(bg); bg.addEventListener('click', ns18CloseDrawer); }
    var dr = document.getElementById(DRAWER_ID);
    if (!dr) { dr = document.createElement('div'); dr.id = DRAWER_ID; dr.className = 'ns18'; document.body.appendChild(dr); }
    dr.innerHTML = '<div class="grip"></div><div class="ns18-nav">' + _menuHTML(items) + '</div>' + _whoHTML();
    _wireMenu(dr, items, true);

    /* ---- Bottom-nav (điện thoại — 4 mục chính + Thêm) ---- */
    var bn = document.getElementById(BNAV_ID);
    if (!bn) { bn = document.createElement('nav'); bn.id = BNAV_ID; bn.className = 'ns18'; document.body.appendChild(bn); }
    var primary = [];
    items.forEach(function (it, i) { if (it.label !== undefined && it.page && primary.length < 4) primary.push(i); });
    // [v18.234] Aroma: "Gửi ảnh cửa hàng" THAY CHỖ "Hướng dẫn & xử lý sự cố" trên thanh dưới (giữ đúng vị trí).
    //   Hướng dẫn vẫn nằm trong menu "Thêm" + sidebar. Chỉ đổi khi người dùng có quyền gửi ảnh.
    var _iHd = -1, _iGa = -1;
    items.forEach(function (it, i) { if (it.page === 'huongdan') _iHd = i; if (it.page === 'hinhanh') _iGa = i; });
    var _pHd = primary.indexOf(_iHd);
    if (_pHd !== -1 && _iGa !== -1 && primary.indexOf(_iGa) === -1) primary[_pHd] = _iGa;
    // [v18.256] Aroma 26/12: thêm mục thứ 6 "Chia sẻ" (trước "Thêm") — cùng điều kiện thẻ Hub "Chia sẻ bán hàng"
    //   (công tắc chiase.bat + quyền chiase.gui, lọc sẵn trong items) và chỉ cho NV/CTV.
    //   [v18.262] Aroma 12:51: dùng tài khoản CÁ NHÂN của nhân viên — tài khoản cửa hàng dùng chung (CUA_HANG) không có mục này.
    //   Người không đủ điều kiện vẫn 5 mục như cũ. Có số đếm khi còn lượt chưa gửi (ns18SyncChiaSe).
    var _iCs = -1;
    items.forEach(function (it, i) { if (it.page === 'chiase' && _iCs === -1) _iCs = i; });
    var _vtCs = String((SESSION && SESSION.vaiTro) || '').toUpperCase();
    if (_iCs !== -1 && ['NV', 'CTV'].indexOf(_vtCs) !== -1 && primary.indexOf(_iCs) === -1) primary.push(_iCs);
    var bh = '';
    primary.forEach(function (idx) {
      var it = items[idx];
      bh += '<button type="button" class="bi" data-idx="' + idx + '" data-page="' + _esc(it.page) + '">' +
        (it.ic || '') + '<span>' + _esc(_shortLabel(it.label)) + '</span>' +
        (it.page === 'chiase' ? '<i class="bi-dem" hidden></i>' : '') + '</button>';
    });
    bh += '<button type="button" class="bi" data-menu="1">' + _ic.menu + '<span>Thêm</span></button>';
    bh += '<span class="bn-ver" aria-hidden="true">' + _esc(_phienBan()) + '</span>';   // [v18.262] số phiên bản dưới thanh
    bn.innerHTML = bh;
    bn.classList.toggle('bn6', primary.length >= 5);
    bn.querySelectorAll('.bi').forEach(function (btn) {
      if (btn.getAttribute('data-menu')) { btn.addEventListener('click', ns18OpenDrawer); return; }
      var idx = +btn.getAttribute('data-idx');
      btn.addEventListener('click', function () {
        var it = items[idx];
        if (window.ns18CloseOverlays) window.ns18CloseOverlays();   // [v18.09] điều hướng = đóng overlay-hub
        if (it && typeof it.act === 'function') { try { it.act(); } catch (e) {} }
        ns18SyncSidebar(it ? it.page : null);
      });
    });

    document.body.classList.add('ns18-shell');
    ns18SyncSidebar(typeof currentPage !== 'undefined' ? currentPage : 'chamcong');
    window.ns18SyncChiaSe();
  };

  // [v18.256] số lượt Chia sẻ bán hàng chưa gửi → chấm đếm trên mục "Chia sẻ" của thanh dưới
  //   16-chiase.js gọi mỗi lần tải danh sách / gửi xong; shell dựng lại thì lấy số đã nhớ.
  window.ns18SyncChiaSe = function (n) {
    if (typeof n === 'number') window._csChuaGui = n; else n = window._csChuaGui || 0;
    var b = document.querySelector('#' + BNAV_ID + ' .bi[data-page="chiase"] .bi-dem');
    if (!b) return;
    if (n > 0) { b.textContent = n > 9 ? '9+' : String(n); b.hidden = false; } else { b.textContent = ''; b.hidden = true; }
  };

  window.ns18OpenDrawer = function () {
    var dr = document.getElementById(DRAWER_ID), bg = document.getElementById(DRBG_ID);
    if (bg) bg.classList.add('open');
    if (dr) dr.classList.add('open');
  };
  window.ns18CloseDrawer = function () {
    var dr = document.getElementById(DRAWER_ID), bg = document.getElementById(DRBG_ID);
    if (bg) bg.classList.remove('open');
    if (dr) dr.classList.remove('open');
  };

  // [v18.20] SKELETON LOADING (chỉ v18): mọi loader chữ "Đang tải..." (hàng chục chỗ
  // innerHTML rải khắp app) được swap thành khối shimmer qua 1 MutationObserver duy nhất.
  // Gated runtime: chỉ hành động khi body.ns18-shell bật → 539 người legacy giữ chữ cũ.
  window.ns18SkeletonHTML = function () {
    var card = '<div class="sk-card"><div class="sk-bar w70"></div><div class="sk-bar"></div><div class="sk-bar w45"></div></div>';
    return '<div class="ns18-skel">' + card + card + card + '</div>';
  };
  if (typeof MutationObserver !== 'undefined') {
    try {
      new MutationObserver(function (muts) {
        if (!document.body.classList.contains('ns18-shell')) return;
        for (var i = 0; i < muts.length; i++) {
          var ns = muts[i].addedNodes;
          for (var j = 0; j < ns.length; j++) {
            var n = ns[j];
            if (n.nodeType !== 1 || n.childElementCount > 2) continue;   // loader = div gọn
            var t = (n.textContent || '').trim();
            if (t.length < 40 && t.indexOf('Đang tải') >= 0) {
              try { n.innerHTML = window.ns18SkeletonHTML(); } catch (e) {}
            }
          }
        }
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  }

  // [v18.09] Đóng các overlay-hub body-level (Điểm HT / Giám sát TC / Sự vụ khu vực + con)
  // khi điều hướng qua sidebar/bottom-nav → chúng hành xử như TRANG trong shell, không
  // treo phủ lên trang mới. CHỈ NS00490 (chỉ shell mới gọi). appConfirm/busy KHÔNG đụng.
  window.ns18CloseOverlays = function () {
    ['diem-hub-ov', 'diem-bulk-ov', 'diem-history-ov', 'tcgs-overlay', 'svcd-overlay', 'bgsv-detail']
      .forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
  };

  window.ns18SyncSidebar = function (page) {
    ['#' + SIDEBAR_ID + ' .side-item', '#' + DRAWER_ID + ' .side-item', '#' + BNAV_ID + ' .bi'].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (b) {
        b.classList.toggle('on', !!page && b.getAttribute('data-page') === page);
      });
    });
  };

  // Đồng bộ badge chuông sidebar từ badge chuông header cũ (theo dõi live)
  var _bellObs = null;
  window.ns18SyncBell = function () {
    var src = document.getElementById('cc-header-bell-badge');
    var dst = document.getElementById('ns18-bell-badge');
    if (!dst) return;
    var t = src ? (src.textContent || '').trim() : '';
    if (src && src.style.display !== 'none' && t && t !== '0') {
      dst.textContent = t; dst.style.display = 'flex';
    } else { dst.style.display = 'none'; }
    if (!_bellObs && src && typeof MutationObserver !== 'undefined') {
      _bellObs = new MutationObserver(function () { window.ns18SyncBell(); });
      _bellObs.observe(src, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    }
  };

  window.ns18TearDownShell = function () {
    document.body.classList.remove('ns18-shell');
    var _mtc = document.getElementById('meta-theme-color'); if (_mtc) _mtc.setAttribute('content', '#0F6E56'); // trả màu cũ khi đăng xuất
    NS18_PAGES.forEach(function (id) { var p = document.getElementById(id); if (p) p.classList.remove('ns18'); });
    [SIDEBAR_ID, BNAV_ID, DRAWER_ID, DRBG_ID].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
  };
})();
