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
    'page-banhang', 'page-dashboard', 'page-chuongtrinh',
    'page-donhang', 'page-donhang-nhan', 'page-donhang-ql',
    'page-muanon', 'page-muanon-admin',
    'page-home', 'page-admin', 'page-giaodien', 'page-nvai',
    'page-tn', 'page-tn-admin', 'page-tu', 'page-tu-admin', 'page-hh', 'page-hh-admin', 'page-bs-kiemsoat', 'page-theodoi', 'page-huongdan', 'page-hinhanh', 'page-hinhanh-ql', 'page-chiase', 'page-chiase-ql'];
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

  // ═══ [v19] DANH MỤC MENU — một nguồn cho thanh bên, ngăn Thêm, thanh dưới, Trang chủ ═══
  //   Mỗi chủ đề MỘT mục. `man` = các màn của chủ đề, xếp QUẢN LÝ trước, CỦA TÔI sau: tra theo label trong HUB_GROUPS
  //   (giữ nguyên quyền + hàm mở ở đó). Bấm mục → mở màn ĐẦU TIÊN người đó có quyền; thấy ≥2 màn thì đầu trang có dải tab.
  function _s(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function _q(ma) { return typeof coQuyen === 'function' ? coQuyen(ma) : (SESSION && SESSION.vaiTro === 'ADMIN'); }
  function _den(p) { return function () { goToPage(p); }; }
  var NS_MENU = [
    { k: 'chamcong', ten: 'Chấm công', ic: _s('<circle cx="12" cy="13" r="8"/><path d="M9 13.2l2.1 2.1L15.2 11M12 2v3M9.5 2h5"/>'), muc: [
      { k: 'chamcong', ten: 'Chấm công', mo: 'Vào ca, ra ca', ic: _s('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'), man: [{ nhan: 'Chấm công', page: 'chamcong' }] },
      { k: 'giocong', ten: 'Giờ công', mo: 'Bảng công theo ngày', ic: _s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'), man: [{ nhan: 'Giờ công cửa hàng', tab: 'Quản lý', page: 'giocong-ql' }, { nhan: 'Giờ công', tab: 'Của tôi', page: 'giocong', rieng: _den('giocong') }] },
      { k: 'lichca', ten: 'Lịch ca', mo: 'Ca làm trong tuần', ic: _s('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'), man: [{ nhan: 'Lịch ca hệ thống', tab: 'Quản lý', page: 'lichca-ql' }, { nhan: 'Lịch ca của tôi', tab: 'Của tôi', page: 'lichca', rieng: _den('lichca') }] },
      { k: 'bosung', ten: 'Bổ sung ca', mo: 'Đề nghị thêm ca', ic: _s('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'), man: [{ nhan: 'Bổ sung ca' }] },
      { k: 'khuonmat', ten: 'Khuôn mặt', mo: 'Đăng ký nhận diện khuôn mặt', ic: _s('<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8.5 14.5s1.3 1.5 3.5 1.5 3.5-1.5 3.5-1.5M9 9.5h.01M15 9.5h.01"/>'), man: [{ nhan: 'Khuôn mặt (AI)', tab: 'Quản lý' }, { nhan: 'Đăng ký khuôn mặt', tab: 'Của tôi' }] },
      { k: 'huongdan', ten: 'Hướng dẫn', mo: 'Xử lý sự cố chấm công', ic: _s('<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>'), man: [{ nhan: 'Hướng dẫn & xử lý sự cố chấm công', page: 'huongdan' }] }
    ] },
    { k: 'nhansu', ten: 'Nhân sự', ic: _s('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c2.1.7 3.5 2.5 3.5 5.1"/>'), muc: [
      { k: 'tongquan', ten: 'Tổng quan', mo: 'Chấm công, giờ công, cảnh báo', ic: _s('<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>'), man: [{ nhan: 'Tổng quan nhân sự', page: 'dashboard' }] },
      { k: 'nhansu', ten: 'Nhân sự', mo: 'Quản lý nhân viên', ic: _s('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c2.1.7 3.5 2.5 3.5 5.1"/>'), man: [{ nhan: 'Nhân sự', page: 'nhansu' }] },
      { k: 'duyetyc', ten: 'Duyệt yêu cầu', mo: 'Nghỉ phép, đổi ca', ic: _s('<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.5"/>'), man: [{ nhan: 'Duyệt yêu cầu', page: 'duyetyc' }] },
      { k: 'donnghi', ten: 'Đơn nghỉ phép', mo: 'Xem đơn nghỉ', ic: _s('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 15.5h6"/>'), man: [{ nhan: 'Đơn nghỉ phép', page: 'donnghi-acc' }] },
      { k: 'kiemsoat', ten: 'Kiểm soát bổ sung', mo: 'Tường trình, biên bản, kỷ luật', ic: _s('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 13l2 2 4-4"/>'), man: [{ nhan: 'Kiểm soát bổ sung', page: 'bs-kiemsoat' }] },
      { k: 'truongca', ten: 'Trưởng ca', mo: 'Trưởng ca toàn chuỗi', ic: _s('<path d="M5 22V3M5 4s1.5-1 4-1 4 2 6.5 2S19 4 19 4v10s-1 1-3.5 1S11.5 13 9 13s-4 1-4 1"/>'), man: [{ nhan: 'Giám sát Trưởng ca', page: 'giamsat' }] },
      { k: 'phongdo', ten: 'Phong độ', mo: 'Điểm phong độ', ic: _s('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>'), man: [{ nhan: 'Điểm hệ thống', page: 'theodoi' }, { nhan: 'Theo dõi phong độ', page: 'theodoi' }] }
    ] },
    { k: 'banhang', ten: 'Bán hàng', ic: _s('<path d="M6 8V7a6 6 0 0 1 12 0v1M4 8h16l-1.2 11.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/>'), muc: [
      { k: 'banhang', ten: 'Phiên bán hàng', mo: 'Mở, đóng phiên bán', ngan: 'Bán hàng', ic: _s('<circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M1.5 2.5H5l2.6 12.2a2 2 0 0 0 2 1.6h8a2 2 0 0 0 2-1.6L21.5 7H6"/>'), man: [{ nhan: 'Phiên bán hàng', page: 'banhang' }] },
      { k: 'donhang', ten: 'Đơn hàng Online', mo: 'Điều phối, giao hàng, hoa hồng', moi: 1, ic: _s('<path d="M1.5 4h14v12h-14zM15.5 8h4l3 3.5V16h-7"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/>'), man: [{ page: 'donhang', them: ['donhang-nhan', 'donhang-ql'], hien: function () { var c = typeof _getSetting === 'function' ? _getSetting('donhang.che_do', 'demo') : 'demo'; return c === 'live' || SESSION.ma === 'NS00490'; }, act: function () { hubOpenDonhang(); } }] },
      { k: 'chiase', ten: 'Chia sẻ bán hàng', mo: 'Kể nhanh tình hình bán hàng', ngan: 'Chia sẻ', ic: _s('<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'), man: [{ nhan: 'Quản lý chia sẻ', tab: 'Quản lý', page: 'chiase-ql' }, { nhan: 'Chia sẻ bán hàng', tab: 'Của tôi', page: 'chiase' }] },
      { k: 'chuongtrinh', ten: 'Chương trình KM', mo: 'Khuyến mãi, thưởng nóng', ic: _s('<path d="M20 12v9H4v-9M2.5 7.5h19V12h-19zM12 21V7.5M12 7.5H8a2.5 2.5 0 1 1 2.3-3.5zM12 7.5h4a2.5 2.5 0 1 0-2.3-3.5z"/>'), man: [{ page: 'chuongtrinh', hien: function () { return _q('chuongtrinh.xem'); } }] }
    ] },
    { k: 'cuahang', ten: 'Cửa hàng', ic: _s('<path d="M4 10.5V20h16v-9.5M3 9l1.5-5h15L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>'), muc: [
      { k: 'bangiao', ten: 'Bàn giao', mo: 'Bàn giao ca, sự vụ, đối soát', ic: _s('<path d="M21 8.2v7.6a2 2 0 0 1-1 1.7l-7 4a2 2 0 0 1-2 0l-7-4a2 2 0 0 1-1-1.7V8.2a2 2 0 0 1 1-1.7l7-4a2 2 0 0 1 2 0l7 4a2 2 0 0 1 1 1.7zM3.3 7.3L12 12.3l8.7-5M12 22V12.3"/>'), man: [{ nhan: 'Bàn giao (Quản lý)', tab: 'Quản lý', page: 'bangiao-ql' }, { nhan: 'Bàn giao ca', tab: 'Bàn giao ca', page: 'bangiao' }, { nhan: 'Mục kiểm tra bàn giao', tab: 'Mục kiểm tra', trong: 'bangiao-ql' }] },
      { k: 'muanon', ten: 'Mẫu nón', mo: 'Ảnh nón sưu tầm hàng tuần', ic: _s('<path d="M4 16v-2.5a8 8 0 0 1 16 0V16M2 16h20v3H2zM12 5.5V3.5M9 6.2V12M15 6.2V12"/>'), man: [{ nhan: 'Mẫu nón sưu tầm', tab: 'Quản lý', page: 'muanon-admin' }, { nhan: 'Gửi ảnh nón', tab: 'Gửi ảnh nón', page: 'muanon' }] },
      { k: 'hinhanh', ten: 'Hình ảnh cửa hàng', mo: 'Chụp, lưu và in ảnh', ngan: 'Gửi ảnh', ic: _s('<path d="M22 18.5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2h3.5l2-3h5l2 3H20a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="3.8"/>'), man: [{ nhan: 'Hình ảnh cửa hàng', tab: 'Quản lý', page: 'hinhanh-ql' }, { nhan: 'Gửi ảnh cửa hàng', tab: 'Gửi ảnh', page: 'hinhanh' }] },
      { k: 'lichhd', ten: 'Lịch hoạt động', mo: 'Mở, đóng cửa hàng', ic: _s('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 15.5l2 2 4-4"/>'), man: [{ nhan: 'Lịch hoạt động CH', page: 'lichhd-ql' }] },
      { k: 'bando', ten: 'Bản đồ cửa hàng', mo: 'Chỉ đường đến cửa hàng', ngan: 'Bản đồ', ic: _s('<path d="M20 10c0 6.5-8 12-8 12s-8-5.5-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="2.8"/>'), man: [{ nhan: 'Bản đồ cửa hàng', page: 'bandochidung' }] }
    ] },
    { k: 'thunhap', ten: 'Thu nhập', ic: _s('<path d="M19 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v3M3 6v12a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-3M17 12h5v4h-5a2 2 0 0 1 0-4z"/>'), muc: [
      { k: 'tn', ten: 'TN', mo: 'Thông tin cá nhân của bạn', ic: _s('<path d="M14 2.5H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-11zM14 2.5v6h6M8 13h8M8 17h5"/>'), man: [{ nhan: 'Quản lý TN', tab: 'Quản lý', page: 'tn-admin' }, { nhan: 'TN', tab: 'Của tôi', page: 'tn' }] },
      { k: 'tu', ten: 'Tạm ứng', mo: 'Phiếu tạm ứng', ic: _s('<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>'), man: [{ nhan: 'Quản lý Tạm ứng', tab: 'Quản lý', page: 'tu-admin' }, { nhan: 'Tạm ứng', tab: 'Của tôi', page: 'tu' }] },
      { k: 'hh', ten: 'Hoa hồng', mo: 'Phiếu hoa hồng', ic: _s('<path d="M18.5 5.5l-13 13"/><circle cx="7" cy="7" r="2.8"/><circle cx="17" cy="17" r="2.8"/>'), man: [{ nhan: 'Quản lý Hoa hồng', tab: 'Quản lý', page: 'hh-admin' }, { nhan: 'Hoa hồng', tab: 'Của tôi', page: 'hh' }] }
    ] },
    { k: 'hethong', ten: 'Hệ thống', ic: _s('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.7"/><circle cx="8" cy="17" r="2.7"/>'), muc: [
      { k: 'nvai', ten: 'Nhân viên AI', mo: 'Trợ lý hỏi đáp toàn hệ thống', moi: 1, ic: _s('<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM8.5 10h.01M12 10h.01M15.5 10h.01"/>'), man: [{ page: 'nvai', hien: function () { return _q('nvai.dung'); } }] },
      { k: 'taikhoan', ten: 'Tài khoản', mo: 'Thông tin, mật khẩu, cập nhật', ic: _s('<circle cx="12" cy="8" r="3.7"/><path d="M4.5 20.5c0-3.8 3.3-6 7.5-6s7.5 2.2 7.5 6"/>'), man: [{ page: 'taikhoan', hien: function () { return true; } }] },
      // [v18.155] qua coQuyen('admin.truycap') để phân quyền Riêng ẩn được
      { k: 'admin', ten: 'Quản trị', mo: 'Phân quyền, cấu hình', ic: _s('<path d="M12 2.5l8 3.2V12c0 5-3.6 8.3-8 9.5C7.6 20.3 4 17 4 12V5.7z"/><path d="M9 12l2.2 2.2L15.2 10"/>'), man: [{ page: 'admin', hien: function () { return _q('admin.truycap'); } }] }
    ] }
  ];
  // mục của HUB_GROUPS theo label (sổ đăng ký quyền + hàm mở)
  function _hubMuc(nhan) {
    var r = null;
    if (typeof HUB_GROUPS !== 'object' || !HUB_GROUPS) return r;
    Object.keys(HUB_GROUPS).some(function (g) { return ((HUB_GROUPS[g] || {}).items || []).some(function (x) { if (x.label === nhan) { r = x; return true; } return false; }); });
    return r;
  }
  // các màn của một chủ đề mà người này được vào
  function _manThay(m) {
    return m.man.filter(function (x) {
      try { if (x.hien) return !!x.hien(); var h = _hubMuc(x.nhan); return !!h && _hubItemVisible(h); } catch (e) { return false; }
    });
  }
  function _moMan(m, x, nhieu) {
    if (x.act) return x.act();
    if (x.rieng && nhieu) return x.rieng();   // thấy cả 2 màn → vào đúng màn "của tôi", không bị hàm cũ đẩy sang màn quản lý
    var h = _hubMuc(x.nhan); return h ? h.act() : goToPage(x.page);
  }
  // nhóm + mục người đang đăng nhập thấy (bỏ nhóm rỗng)
  function _nhomThay() {
    var daDung = {}, ra = [];
    NS_MENU.forEach(function (g) {
      var muc = [];
      g.muc.forEach(function (m) {
        m.man.forEach(function (x) { if (x.nhan) daDung[x.nhan] = 1; });
        var t = _manThay(m); if (!t.length) return;
        var pages = []; t.forEach(function (x) { if (x.page) pages.push(x.page); if (x.them) pages = pages.concat(x.them); });
        muc.push({ k: m.k, label: m.ten, desc: m.mo, ngan: m.ngan, moi: m.moi, ic: m.ic, page: pages[0] || null, pages: pages, act: function () { return _moMan(m, t[0], t.length > 1); } });
      });
      ra.push({ k: g.k, ten: g.ten, ic: g.ic, muc: muc });
    });
    // chức năng có trong HUB_GROUPS mà chưa xếp vào menu → không để mất, gom vào nhóm Bán hàng
    if (typeof HUB_GROUPS === 'object' && HUB_GROUPS) Object.keys(HUB_GROUPS).forEach(function (gk) {
      ((HUB_GROUPS[gk] || {}).items || []).forEach(function (h) {
        var ok = false; try { ok = !daDung[h.label] && _hubItemVisible(h); } catch (e) {}
        if (!ok) return;
        var p = String(h.act).match(/goToPage\(['"]([^'"]+)['"]\)/);
        ra[2].muc.push({ k: 'x-' + h.label, label: h.label, desc: h.desc, ic: h.ic, page: p ? p[1] : null, pages: p ? [p[1]] : [], act: h.act });
      });
    });
    return ra.filter(function (g) { return g.muc.length; });
  }
  window.nsMenuNhom = function (k) { return _nhomThay().filter(function (g) { return g.k === k; })[0] || null; };

  // ── CÔNG TẮC VAI (Quản lý / Của tôi): nsTabsVai(page) gọi cuối goToPage. Chỉ hiện khi người này thấy ≥2 màn của cùng chủ đề.
  //    Nằm TRONG băng đầu trang (.ns-vai, css/50) → dưới băng chỉ còn một dải tab màn con.
  //    Phong độ (theodoi) có dải tab riêng đủ các màn → không gắn công tắc.
  var _ngheTab = null;
  function _daiTab(m, t, dang, kinh) {
    var d = document.createElement('div');
    d.className = kinh ? 'ns-vai ns-tabs-vai' : 'nsh-tabs ns-tabs-vai'; d.setAttribute('role', 'tablist'); d.setAttribute('aria-label', m.ten);
    t.forEach(function (x, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = (kinh ? '' : 'nsh-tab') + (i === dang ? ' on' : ''); b.textContent = x.tab;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === dang ? 'true' : 'false');
      b.addEventListener('click', function () { if (i !== dang) _moMan(m, x, true); });
      d.appendChild(b);
    });
    return d;
  }
  window.nsTabsVai = function (page) {
    var trang = document.getElementById('page-' + page); if (!trang) return;
    // [v19.3] điện thoại: công tắc nằm ở #ns-vai-cho, NGOÀI khối xanh, đứng yên khi đổi trang; máy tính: trong băng của trang
    var cho = document.getElementById('ns-vai-cho'), dt = !!(cho && window.nsLaDienThoai && window.nsLaDienThoai());
    function dua(d) { if (!cho) return; if (d && dt) cho.replaceChildren(d); else cho.textContent = ''; }
    var san = trang.querySelector('.ns-vai:not(.ns-tabs-vai)');   // Đơn hàng Online: công tắc viết sẵn trong HTML
    // [v19.6] Tạo đơn / Quản lý chỉ hiện với người có quyền điều phối; còn một mục thì bỏ cả công tắc
    if (san && /^donhang/.test(page)) {
      var ql = _q('donhang.quanly'), con = 0;
      san.querySelectorAll('button').forEach(function (b) { var an = !ql && b.textContent.trim() !== 'Đơn về CH'; b.hidden = an; b.style.display = an ? 'none' : ''; if (!an) con++; });
      san.style.display = con > 1 ? '' : 'none'; if (con < 2) san = null;
    }
    dua(san ? san.cloneNode(true) : null);
    if (_ngheTab) { _ngheTab.disconnect(); _ngheTab = null; }
    var cu = trang.querySelector('.ns-tabs-vai'); if (cu) cu.remove();
    if (page === 'theodoi' || !document.body.classList.contains('ns18-shell')) return;
    var m = null;
    NS_MENU.some(function (g) { return g.muc.some(function (x) { if (x.man.length > 1 && x.man.some(function (y) { return y.page === page; })) { m = x; return true; } return false; }); });
    if (!m) return;
    var t = _manThay(m);
    t = t.filter(function (x) { return !x.trong || !t.some(function (y) { return y.page === x.trong; }); });   // màn đã có tab riêng bên trong màn kia
    if (t.length < 2) return;
    var dang = -1;
    t.forEach(function (x, i) { if (x.page === page) dang = i; });
    if (dang === -1) return;
    // Trang dựng băng bằng JS (có khi dựng lại sau khi tải xong) → theo dõi để gắn lại, chạy trước khi trình duyệt vẽ nên không nháy.
    var dai = _daiTab(m, t, dang, true);
    if (dt) { dua(dai); return; }
    function dat() { var b = trang.querySelector('.nsh-dau,.cc-hero-page'); if (b && dai.parentNode !== b) b.appendChild(dai); }
    dat();
    if (typeof MutationObserver !== 'undefined') { _ngheTab = new MutationObserver(dat); _ngheTab.observe(trang, { childList: true, subtree: true }); }
  };
  // Khuôn mặt: màn quản lý là hộp nổi → gắn dải tab ngay dưới tiêu đề hộp.
  function _bocHamMo() {
    if (window._nsDaBoc) return; window._nsDaBoc = true;
    var f0 = window.nsFaceOpenAdmin;
    if (typeof f0 === 'function') window.nsFaceOpenAdmin = function () {
      return Promise.resolve(f0.apply(this, arguments)).then(function (r) {
        var dau = document.querySelector('#ns-face-admin-modal .ns-fa-header'); if (!dau) return r;
        var m = NS_MENU[0].muc.filter(function (x) { return x.k === 'khuonmat'; })[0], t = _manThay(m);
        if (t.length < 2) return r;
        var dai = _daiTab(m, t, 0);
        dai.addEventListener('click', function (e) { if (e.target.textContent === t[1].tab && typeof nsFaceCloseAdmin === 'function') nsFaceCloseAdmin(); }, true);
        dau.parentNode.insertBefore(dai, dau.nextSibling);
        return r;
      });
    };
  }

  function ns18BuildItems() {
    var out = [{ k: 'home', label: 'Trang chủ', ic: _ic.home, page: 'home', pages: ['home'], act: function () { goToPage('home'); } }];
    _nhomThay().forEach(function (g) { out.push({ sec: g.ten, g: g.k }); out = out.concat(g.muc); });
    return out;
  }

  // ── TRANG CHỦ: mỗi nhóm một thẻ. Máy tính: thẻ liệt kê sẵn các mục, bấm là vào. Điện thoại: bấm thẻ → hộp các mục
  //    (nhóm chỉ có 1 mục thì thẻ mở thẳng mục đó).
  // dòng phụ của thẻ = các mục người đó THẬT SỰ có (không ghi mục họ không dùng được)
  function _moNhom(g) {
    return g.muc.slice(0, 3).map(function (m, i) { var t = m.ngan || m.label; t = i && t !== t.toUpperCase() ? t.charAt(0).toLowerCase() + t.slice(1) : t; return i && i === Math.min(g.muc.length, 3) - 1 ? t.replace(/ /g, '\u00a0') : t; }).join(', ');   // mục cuối dùng dấu cách cứng → không rớt lẻ một chữ xuống dòng
  }
  window.nsVeTrangChu = function () {
    var o = document.getElementById('hub-luoi'); if (!o || typeof SESSION === 'undefined' || !SESSION) return;
    var ng = document.getElementById('hub-ngay');
    if (ng) { var d = new Date(); ng.textContent = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
    var ds = _nhomThay();
    var ky = JSON.stringify([SESSION.ma, ds.map(function (g) { return [g.k, g.muc.map(function (m) { return m.label; })]; })]);
    if (o.getAttribute('data-ky') !== ky) {
      o.setAttribute('data-ky', ky);
      o.innerHTML = ds.map(function (g, i) {
        var x = g.muc.length === 1 ? g.muc[0] : { label: g.ten, desc: _moNhom(g), ic: g.ic };
        return '<section class="hub-nhom"><button type="button" class="hub-nhom-dau" data-g="' + i + '">' +
          '<span class="hub-nhom-ic">' + x.ic + '</span><span class="hub-nhom-chu"><b>' + _esc(x.label) + '</b><small>' + _esc(x.desc) + '</small></span>' +
          (g.muc.some(function (m) { return m.k === 'chiase'; }) ? '<i class="bi-dem" data-dem="chiase" hidden></i>' : '') + '</button></section>';
      }).join('');
    }
    o.onclick = function (e) {
      var b = e.target.closest('button'), g = b && ds[+b.getAttribute('data-g')]; if (!g) return;
      if (g.muc.length === 1) g.muc[0].act(); else hubOpenGroup(g.k);
    };
    window.ns18SyncChiaSe();
    window.nsVeNhanh(); setTimeout(window.nsVeNhanh, 1500);   // nhật ký/điểm về sau khi trang đã hiện
    _napBang(false);
  };

  // ══ [v19.5] BẢNG VIỆC HÔM NAY — Trang chủ trên MÁY TÍNH (điện thoại giữ lưới thẻ phân hệ) ══
  //   Dải số → Việc cần xử lý (bấm là tới đúng màn) + tình hình hôm nay | Thông báo mới + Hay dùng.
  //   Số lấy từ cái app ĐÃ có (nhật ký chấm công, điểm, thông báo, phiên bán) và hai lời gọi có sẵn của trang Tổng quan / Quản trị,
  //   mỗi lời gọi nhiều nhất 10 phút một lần, chỉ khi đang mở Trang chủ trên máy tính. Ai không có mục nào thì không thấy phần đó.
  var NGHI = 600000, _dangNap = {}, _moLuc = Date.now();
  function _khoaTong() { return 'ns_tong_' + SESSION.ma; }
  function _ngayNay() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function _docTong() { try { var o = JSON.parse(localStorage.getItem(_khoaTong()) || 'null'); return o && o.ngay === _ngayNay() ? o : {}; } catch (e) { return {}; } }
  function _ghiTong(k, v) { var o = _docTong(); o.ngay = _ngayNay(); o[k] = v; o['luc_' + k] = Date.now(); try { localStorage.setItem(_khoaTong(), JSON.stringify(o)); } catch (e) {} window.nsVeNhanh(); }
  window.nsNhoTong = function () { var o = _docTong(); if (!o.tq) return; delete o.luc_tq; try { localStorage.setItem(_khoaTong(), JSON.stringify(o)); } catch (e) {} };   // trang Tổng quan vừa tải số mới → lần sau về Trang chủ lấy lại
  window.nsNhoTongAdmin = function (d) { _ghiTong('ad', { cb: d.cb_chua_duyet, dn: d.don_nghi_cho_duyet, mo: d.phien_dang_mo, ph: d.phien_hom_nay, mua: d.phien_da_mua_hom_nay, cc: d.cc_hom_nay }); };
  function _may() { return window.innerWidth >= 900; }
  function _mucThay() { var m = {}; _nhomThay().forEach(function (g) { g.muc.forEach(function (x) { m[x.k] = x; }); }); return m; }
  function _goi(k, ten, ts, nhan) {
    var c = _docTong(); if (_dangNap[k] || Date.now() - (c['luc_' + k] || 0) < NGHI || typeof supa === 'undefined' || !supa) return;
    _dangNap[k] = 1; var xong = function () { _dangNap[k] = 0; window.nsVeNhanh(); };
    supa.rpc(ten, ts).then(function (r) { _dangNap[k] = 0; if (r && !r.error && r.data) nhan(r.data); else xong(); }, xong);
  }
  function _napBang(ep) {
    if (!_may() || typeof currentPage === 'undefined' || currentPage !== 'home') return;
    if (ep) { var o = _docTong(); delete o.luc_ad; delete o.luc_tq; try { localStorage.setItem(_khoaTong(), JSON.stringify(o)); } catch (e) {} }
    var m = _mucThay(), ch = SESSION.vaiTro === 'CUA_HANG';
    if (m.admin) _goi('ad', 'fn_admin_dashboard', { p_admin: SESSION.ma }, function (d) { if (d.success && d.data) window.nsNhoTongAdmin(d.data); });
    if (m.tongquan) _goi('tq', 'fn_get_dashboard', { p_tu_ngay: _ngayNay(), p_den_ngay: _ngayNay(), p_q: null, p_ma_ch: ch ? (SESSION.cuaHangMa || SESSION.ma) : null }, function (d) {
      var t = d.tongQuan || {}, top = d.topNVCB || []; if (typeof _locPhanQuyenCH === 'function') top = _locPhanQuyenCH(top, function (x) { return x.maNV; });
      _ghiTong('tq', { nv: t.tongNV, cc: t.tongChamCong, nghi: t.tongDonNghi, cb: t.tongCanhBao, cho: t.cbChuaXuLy, dn: t.dnChoDuyet, loai: d.canhBaoLoai || {}, top: top.slice(0, 5) });
    });
  }
  window.nsBangMoi = function () { if (typeof loadNotifications === 'function') loadNotifications(true); _napBang(true); window.nsVeNhanh(); };

  function _so(v) { return v == null || isNaN(v) ? '–' : Number(v).toLocaleString('vi-VN'); }
  function _moDuyet(tab) { return function () { goToPage('duyetyc'); if (typeof setYCTab === 'function') setTimeout(function () { setYCTab(tab); }, 50); }; }
  function _moAdmin(tab, man) { return function () { if (typeof adm2MoTrang === 'function') adm2MoTrang(tab, man); else goToPage('admin'); }; }
  // gom mọi số của người này: dải số + việc cần xử lý
  function _gomBang(m) {
    var v = SESSION.vaiTro, o = _docTong(), a = (m.admin && o.ad) || {}, t = (m.tongquan && o.tq) || {}, so = [], viec = [], co = function (x) { return x != null; };
    var laAd = v === 'ADMIN' && m.admin, nv = m.chamcong && (v === 'NV' || v === 'CTV'), ch = v === 'CUA_HANG' && typeof BH !== 'undefined' && BH;
    var cb = co(a.cb) ? a.cb : t.cho, dn = co(a.dn) ? a.dn : t.dn;
    if (nv && typeof logs !== 'undefined') {
      var ra = logs.filter(function (l) { return l.loai === 'Ra ca'; })[0], vao = logs.filter(function (l) { return l.loai === 'Vào ca'; }).pop(), cuoi = logs[0];
      so.push({ t: 'Vào ca', v: vao ? vao.time : '–', s: vao ? vao.tenCH : 'Chưa vào ca', f: m.chamcong.act });
      so.push({ t: 'Ra ca', v: ra ? ra.time : '–', s: ra ? 'Đã xong ca' : cuoi ? 'Đang trong ca' : '', f: m.chamcong.act });
      var d = document.getElementById('diem-so'), the = document.getElementById('diem-card');
      if (m.phongdo && d && the && the.style.display !== 'none' && /^[\d.,]+$/.test(d.textContent.trim())) so.push({ t: 'Phong độ tháng này', v: d.textContent.trim(), s: 'trên 10 điểm', f: m.phongdo.act });
      if (!cuoi) viec.push({ ic: 'gio', t: 'Chưa vào ca hôm nay', s: 'Chấm Vào ca khi tới cửa hàng', n: 'Chấm công', f: m.chamcong.act, chinh: 1 });
      else if (cuoi.loai !== 'Ra ca') viec.push({ ic: 'gio', t: cuoi.loai === 'Ra giữa ca' ? 'Đang nghỉ giữa ca từ ' + cuoi.time : 'Đang trong ca từ ' + (vao || cuoi).time, s: cuoi.loai === 'Ra giữa ca' ? 'Nhớ chấm Vào giữa ca khi quay lại' : 'Nhớ chấm Ra ca trước khi về', n: 'Chấm công', f: m.chamcong.act, chinh: 1 });
      var loi = logs.filter(function (l) { return (l.canhBaoList || []).length; }).length;
      if (loi) viec.push({ ic: 'canh', t: 'Lượt chấm công có cảnh báo', s: 'Xem và giải trình với quản lý', so: loi, n: 'Xem', f: m.chamcong.act });
    }
    if (ch && m.banhang) {
      var b = BH.statsToday || {}, tg = (b.bought || 0) + (b.notBought || 0), mo = (BH.sessions || []).length;
      so.push({ t: 'Phiên đang bán', v: _so(mo), s: 'chưa đóng', f: m.banhang.act, cho: 0 }, { t: 'Đã mua hôm nay', v: _so(b.bought || 0), s: tg ? Math.round(b.bought / tg * 100) + '% số phiên' : 'chưa có phiên', f: m.banhang.act }, { t: 'Không mua', v: _so(b.notBought || 0), s: 'trên ' + _so(tg) + ' phiên', f: m.banhang.act });
      if (mo) viec.push({ ic: 'cuaHang', t: 'Phiên bán đang mở', s: 'Đóng phiên khi khách đã về', so: mo, n: 'Mở', f: m.banhang.act });
    }
    if (m.tongquan) {
      so.push({ t: 'Chấm công hôm nay', v: _so(co(a.cc) ? a.cc : t.cc), s: co(t.nv) ? _so(t.nv) + ' nhân sự' : 'lượt', f: m.tongquan.act });
      so.push({ t: 'Nghỉ phép hôm nay', v: _so(t.nghi), s: 'nhân viên', f: (m.donnghi || m.tongquan).act });
      so.push({ t: 'Cảnh báo hôm nay', v: _so(t.cb), s: co(t.cho) ? _so(t.cho) + ' chưa xử lý' : '', f: m.tongquan.act });
    }
    if (co(a.ph) && m.banhang) so.push({ t: 'Phiên bán hôm nay', v: _so(a.ph), s: a.ph ? _so(a.mua) + ' đã mua · ' + Math.round(a.mua / a.ph * 100) + '%' : '', f: m.banhang.act });
    if (m.duyetyc) {
      var fcb = laAd ? _moAdmin('canhbao') : _moDuyet('giaitrinh'), fdn = laAd ? _moAdmin('nghiphep') : _moDuyet('donnghi');
      if (!ch) { so.push({ t: 'Cảnh báo chờ duyệt', v: _so(cb), s: 'chấm công', f: fcb, cho: cb > 0 }); }
      so.push({ t: 'Đơn nghỉ chờ duyệt', v: _so(dn), s: 'nghỉ phép', f: fdn, cho: dn > 0 });
      if (cb > 0) viec.push({ ic: 'canh', t: 'Cảnh báo chấm công chờ duyệt', s: laAd ? 'Sai ca, sai vị trí, bổ sung ca' : 'Giải trình của nhân viên', so: cb, n: 'Duyệt', f: fcb, chinh: 1 });
      if (dn > 0) viec.push({ ic: 'lich', t: 'Đơn nghỉ phép chờ duyệt', s: 'Duyệt sớm để cửa hàng xếp người thay', so: dn, n: 'Duyệt', f: fdn, chinh: 1 });
    }
    if (a.mo > 0) viec.push({ ic: 'cuaHang', t: 'Phiên bán hàng chưa đóng', s: 'Cửa hàng có thể quên bấm đóng', so: a.mo, n: 'Xem', f: laAd ? _moAdmin('phienbh', 'mo') : m.banhang ? m.banhang.act : _moAdmin('tongquan') });
    if (m.chiase && window._csChuaGui > 0) viec.push({ ic: 'bang', t: 'Chia sẻ bán hàng chưa gửi', s: 'Kể nhanh tình hình bán hàng của ca', so: window._csChuaGui, n: 'Gửi', f: m.chiase.act });
    if (SESSION.laDatMacDinh) viec.push({ ic: 'khoa', t: 'Mật khẩu còn mặc định', s: 'Đổi mật khẩu để giữ tài khoản an toàn', n: 'Đổi', f: function () { openPwModal(); } });
    var nap = _dangNap.ad || _dangNap.tq, thieu = (m.tongquan && !o.tq) || (m.admin && !o.ad);
    if (!nap) so = so.filter(function (x) { return x.v !== '–' || nv; });   // không lấy được số thì bỏ ô, không bày dãy gạch
    return { so: so.slice(0, 6), viec: viec, t: t, nap: nap, thieu: thieu };
  }
  // ─ tình hình hôm nay: quản lý xem cảnh báo theo loại; cửa hàng xem phiên gần nhất; nhân viên xem lượt chấm công
  function _khoiHomNay(m, t) {
    var v = SESSION.vaiTro, L = { 'SAI CA': 'Sai ca', 'SAI VỊ TRÍ': 'Sai vị trí', 'SAI CỬA HÀNG': 'Sai cửa hàng', 'THIẾU CA': 'Thiếu ca', 'BỔ SUNG CA': 'Bổ sung ca' };
    if (v === 'CUA_HANG' && m.banhang && typeof BH !== 'undefined' && BH) {
      var ph = (BH.historyToday || []).slice(0, 6); if (!ph.length) return '';
      return _the('Phiên bán gần nhất', 'banhang', 'Xem hết', '<div class="hb-ds">' + ph.map(function (p) { return '<div class="hb-d"><time>' + _esc(p.gioBD) + '</time><span><b>' + _esc(p.tenNV || 'Chưa chọn nhân viên') + '</b><small>' + _esc(p.trangThai === 'Đã mua' ? (p.spDaMua || []).slice(0, 2).join(', ') : p.lyDo || '') + '</small></span><em class="nsh-nhan-tt ' + (p.trangThai === 'Đã mua' ? 'dat' : p.trangThai === 'Tự đóng' ? 'cho' : 'mo') + '">' + _esc(p.trangThai === 'Chưa mua' ? 'Không mua' : p.trangThai) + '</em></div>'; }).join('') + '</div>');
    }
    if (m.tongquan && t.loai) {
      var k = Object.keys(t.loai).filter(function (x) { return t.loai[x]; }).sort(function (a, b) { return t.loai[b] - t.loai[a]; }).slice(0, 5), max = k.length ? t.loai[k[0]] : 1;
      if (!k.length) return '';
      return _the('Cảnh báo chấm công hôm nay', 'tongquan', 'Chi tiết', '<div class="hb-hai"><div class="hb-thanh">' + k.map(function (x) { return '<div><span>' + _esc(L[x] || x) + '</span><b>' + _so(t.loai[x]) + '</b><i><u style="width:' + Math.max(3, Math.round(t.loai[x] / max * 100)) + '%"></u></i></div>'; }).join('') + '</div>' +
        ((t.top || []).length ? '<div class="hb-top"><h4>Nhiều cảnh báo nhất</h4>' + t.top.map(function (x) { return '<div><span>' + _esc(x.tenNV) + ' <small>' + _esc(x.maNV) + '</small></span><b>' + _so(x.soCB) + '</b></div>'; }).join('') + '</div>' : '') + '</div>');
    }
    if (m.chamcong && typeof logs !== 'undefined' && logs.length) return _the('Chấm công hôm nay', 'chamcong', 'Mở Chấm công', '<div class="hb-ds">' + logs.slice(0, 6).map(function (l) { return '<div class="hb-d"><time>' + _esc(l.time) + '</time><span><b>' + _esc(l.loai) + '</b><small>' + _esc(l.tenCH) + '</small></span><em class="nsh-nhan-tt ' + (l.ok && !(l.canhBaoList || []).length ? 'dat' : 'cho') + '">' + (l.ok && !(l.canhBaoList || []).length ? 'Hợp lệ' : 'Có cảnh báo') + '</em></div>'; }).join('') + '</div>');
    return '';
  }
  function _the(ten, k, nut, than) { return '<section class="hb-the"><header><h3>' + ten + '</h3>' + (nut ? '<button type="button" class="nsq-nut" data-k="' + k + '">' + nut + '</button>' : '') + '</header>' + than + '</section>'; }

  // ─ Hay dùng: 8 mục người này mở nhiều nhất trên máy này (chưa có thì theo vai)
  function _khoaHay() { return 'ns_hay_' + SESSION.ma; }
  function _docHay() { try { return JSON.parse(localStorage.getItem(_khoaHay()) || '{}') || {}; } catch (e) { return {}; } }
  function _ghiHay(page) {
    if (!page || page === 'home' || page === 'taikhoan' || typeof SESSION === 'undefined' || !SESSION) return;
    var k = ''; NS_MENU.some(function (g) { return g.muc.some(function (m) { if (m.man.some(function (x) { return x.page === page || (x.them || []).indexOf(page) !== -1; })) { k = m.k; return true; } return false; }); });
    if (!k) return; var o = _docHay(); o[k] = (o[k] || 0) + 1;
    if (o[k] > 200) Object.keys(o).forEach(function (x) { o[x] = Math.ceil(o[x] / 2); });   // giảm dần để thói quen mới lên được
    try { localStorage.setItem(_khoaHay(), JSON.stringify(o)); } catch (e) {}
  }
  function _hayDung(m) {
    var o = _docHay(), md = SESSION.vaiTro === 'CUA_HANG' ? ['banhang', 'nhansu', 'giocong', 'hinhanh', 'bangiao', 'lichca', 'donnghi', 'duyetyc'] : SESSION.vaiTro === 'NV' || SESSION.vaiTro === 'CTV' ? ['chamcong', 'giocong', 'lichca', 'bosung', 'hinhanh', 'bangiao', 'phongdo', 'huongdan'] : ['duyetyc', 'giocong', 'nhansu', 'lichca', 'banhang', 'bangiao', 'tongquan', 'admin'];
    return Object.keys(m).filter(function (k) { return k !== 'taikhoan'; }).sort(function (a, b) { var x = (o[b] || 0) - (o[a] || 0); if (x) return x; var i = md.indexOf(a), j = md.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }).slice(0, 8);
  }

  // vẽ lại bảng (gọi mỗi khi có số mới: thông báo, điểm, nhật ký…) — chữ không đổi thì không đụng vào trang
  window.nsVeNhanh = function () {
    var o = document.getElementById('hub-bang'); if (!o || !_may() || typeof SESSION === 'undefined' || !SESSION) return;
    var m = _mucThay(), g = _gomBang(m), f = [], nut = function (fn) { f.push(fn); return f.length - 1; }, ic = window.nsIc || function () { return ''; };
    var tb = typeof _notifList !== 'undefined' ? _notifList : [], chua = tb.filter(function (n) { return !n.daXem; }).length;
    if (g.so.length > 1 && g.so.length < 6) g.so.push({ t: 'Thông báo chưa đọc', v: _so(chua), s: tb.length ? 'trên ' + _so(tb.length) + ' thông báo' : '', f: function () { toggleNotifPanel(); } });
    var h = (g.so.length ? '<div class="nsq-so-dai hb-so">' + g.so.map(function (x) { return '<button type="button" data-f="' + nut(x.f) + '"' + (x.cho ? ' class="cho"' : '') + '><span>' + _esc(x.t) + '</span><b>' + _esc(x.v) + '</b><small>' + (_esc(x.s) || '&nbsp;') + '</small></button>'; }).join('') + '</div>' : '') +
      '<div class="hb-cot"><div>' +
      _the('Việc cần xử lý', '', '', g.viec.length ? '<div class="hb-viec">' + g.viec.map(function (x) { return '<div class="hb-v"><span class="nsh-dong-ic">' + ic(x.ic) + '</span><span class="hb-chu"><b>' + _esc(x.t) + '</b><small>' + _esc(x.s) + '</small></span>' + (x.so != null ? '<strong>' + _so(x.so) + '</strong>' : '') + '<button type="button" class="nsq-nut' + (x.chinh ? ' chinh' : '') + '" data-f="' + nut(x.f) + '">' + x.n + '</button></div>'; }).join('') + '</div>'
        : g.nap ? '<div class="nsh-trong">' + ic('gio') + '<b>Đang lấy số mới</b></div>'
        : g.thieu ? '<div class="nsh-trong">' + ic('canh') + '<b>Chưa lấy được số mới</b><button type="button" class="nsq-nut" data-f="' + nut(window.nsBangMoi) + '">Thử lại</button></div>'
        : '<div class="nsh-trong">' + ic('dung') + '<b>Không còn việc chờ xử lý</b></div>') +
      _khoiHomNay(m, g.t) + '</div><div>' +
      _the('Thông báo mới', '*', tb.length ? 'Xem hết' : '', tb.length ? '<div class="hb-ds">' + tb.slice(0, 5).map(function (n) { return '<button type="button" class="hb-d' + (n.daXem ? '' : ' moi') + '" data-tb="' + _esc(n.id) + '"><span><b>' + _esc(n.tieuDe) + '</b><small>' + _esc(n.noiDung) + '</small></span><time>' + _esc(typeof _notifTimeAgo === 'function' ? _notifTimeAgo(n.ngayTao) : '') + '</time></button>'; }).join('') + '</div>' : '<div class="nsh-trong">' + (Date.now() - _moLuc < 9000 ? 'Đang lấy thông báo' : 'Chưa có thông báo') + '</div>') +
      _the('Hay dùng', '', '', '<div class="hb-hay">' + _hayDung(m).map(function (k) { return '<button type="button" data-k="' + k + '">' + m[k].ic + '<span>' + _esc(m[k].label) + '</span></button>'; }).join('') + '</div>') +
      '</div></div>';
    o._f = f;
    if (o._html === h) return; o._html = h; o.innerHTML = h;
    if (!o._nghe) { o._nghe = 1; o.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var k = b.getAttribute('data-k'), i = b.getAttribute('data-f'), id = b.getAttribute('data-tb');
      if (i !== null && o._f[+i]) { e.stopPropagation(); o._f[+i](); }
      else if (id !== null) { var n = _notifList.filter(function (x) { return String(x.id) === id; })[0]; if (n) onNotifClick(n.id, n.link || ''); }
      else if (k === '*') { e.stopPropagation(); toggleNotifPanel(); }
      else if (k) { var mm = _mucThay(); if (mm[k]) mm[k].act(); }
    }); }
  };
  if (window.matchMedia) { var _mqTc = window.matchMedia('(min-width:900px)'), _fTc = function () { if (typeof currentPage !== 'undefined' && currentPage === 'home') window.nsVeTrangChu(); }; if (_mqTc.addEventListener) _mqTc.addEventListener('change', _fTc); else if (_mqTc.addListener) _mqTc.addListener(_fTc); }

  // ══ [v19.5] THANH BÊN: ô tìm chức năng · nhóm gập/mở (nhớ) · thu còn biểu tượng (nhớ) ══
  function _nho(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  function _gap() { try { return JSON.parse(_nho('ns_ben_gap') || '[]') || []; } catch (e) { return []; } }
  // chữ hay gõ nhưng không nằm trong tên mục
  var TU_KHOA = { chamcong: 'vào ca ra ca điểm danh', giocong: 'bảng công tổng giờ lương giờ', lichca: 'xếp ca đổi ca tuần', bosung: 'quên chấm', khuonmat: 'face ảnh mặt', tongquan: 'báo cáo thống kê dashboard', nhansu: 'nhân viên chuyển mã', duyetyc: 'giải trình đơn nghỉ cảnh báo', kiemsoat: 'biên bản tường trình kỷ luật', phongdo: 'điểm', banhang: 'khách mua xếp hạng', donhang: 'online giao hàng ship', chiase: 'ghi âm giọng nói', chuongtrinh: 'khuyến mãi thưởng', bangiao: 'sự vụ đối soát kiểm tra', muanon: 'ảnh sưu tầm', lichhd: 'mở cửa đóng cửa', bando: 'chỉ đường địa chỉ', tn: 'thu nhập lương', tu: 'ứng lương', hh: 'hoa hồng online', nvai: 'trợ lý hỏi đáp ai', taikhoan: 'mật khẩu ảnh đại diện cập nhật đăng xuất', admin: 'quyền cài đặt hệ thống' };
  // màn nằm sâu bên trong, chỉ hiện khi gõ tìm
  function _manSau(m) {
    var ad = m.admin && typeof adm2CanTab === 'function' ? [['Tài khoản người dùng', 'taikhoan', '', 'mật khẩu vai trò khóa'], ['Duyệt cảnh báo', 'canhbao', '', 'chấm công'], ['Ca tự động đóng', 'chamcong', 'dong', 'quên ra ca'], ['Phân quyền', 'phanquyen', '', 'quyền chức danh nhóm'], ['Cài đặt hệ thống', 'caidat', '', 'gps bán kính bảo trì'], ['Nhật ký quản trị', 'caidat', 'nhat_ky', 'audit lịch sử thao tác'], ['Tải Excel', 'caidat', 'hanh_dong', 'xuất chấm công bán hàng đồng bộ']].filter(function (x) { return adm2CanTab(x[1]); }).map(function (x) { return { label: x[0], tu: x[3], cha: 'Quản trị', ic: m.admin.ic, act: _moAdmin(x[1], x[2]) }; }) : [];
    if (m.nhansu && typeof setNSSubTab === 'function') [['Lịch sử duyệt', 'lichsu'], ['Lịch sử chấm công', 'lichsucc'], ['Chuyển đổi mã', 'chuyenma']].forEach(function (x) { ad.push({ label: x[0], tu: '', cha: 'Nhân sự', ic: m.nhansu.ic, act: function () { goToPage('nhansu'); setTimeout(function () { var b = document.getElementById('nssub-' + x[1]); if (b && b.style.display !== 'none') setNSSubTab(x[1]); }, 60); } }); });
    if (m.duyetyc) ad.push({ label: 'Duyệt giải trình', tu: 'cảnh báo', cha: 'Duyệt yêu cầu', ic: m.duyetyc.ic, act: _moDuyet('giaitrinh') }, { label: 'Duyệt đơn nghỉ', tu: 'nghỉ phép', cha: 'Duyệt yêu cầu', ic: m.duyetyc.ic, act: _moDuyet('donnghi') });
    return ad;
  }
  function _benHTML(items, sau) {
    var gap = _gap(), h = '', mo = false, nut = function (it, i, lop) { return '<button type="button" class="side-item' + (lop || '') + '" data-idx="' + i + '"' + (it.page ? ' data-page="' + _esc(it.pages.join(' ')) + '"' : '') + ' title="' + _esc(it.label) + '">' + (it.ic || '') + '<span>' + _esc(it.label) + (it.cha ? '<small>' + _esc(it.cha) + '</small>' : '') + '</span></button>'; };
    items.forEach(function (it, i) {
      if (it.label !== undefined) { h += nut(it, i); return; }
      var dong = gap.indexOf(it.g) !== -1;
      h += (mo ? '</div>' : '') + '<div class="ben-nhom' + (dong ? ' gap' : '') + '" data-g="' + _esc(it.g || '') + '"><button type="button" class="nav-sec" aria-expanded="' + !dong + '"><span>' + _esc(it.sec) + '</span>' + _s('<path d="M6 9l6 6 6-6"/>') + '</button>'; mo = true;
    });
    return h + (mo ? '</div>' : '') + '<div class="ben-sau">' + sau.map(function (it, i) { return nut(it, items.length + i, ' sau'); }).join('') + '</div><div class="ben-khong">Không có chức năng khớp</div>';
  }
  function _wireBen(side, ds) {
    var nav = side.querySelector('.side-scroll'), o = side.querySelector('.ben-tim input');
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('.nav-sec'); if (!b) return;
      var n = b.parentNode, dong = n.classList.toggle('gap'), g = n.getAttribute('data-g'), l = _gap().filter(function (x) { return x !== g; });
      b.setAttribute('aria-expanded', String(!dong)); if (dong) l.push(g); _nho('ns_ben_gap', JSON.stringify(l));
    });
    function loc() {
      var q = o.value.trim(), dau = null, n = 0; nav.classList.toggle('tim', !!q);
      nav.querySelectorAll('.side-item').forEach(function (b) {
        var it = ds[+b.getAttribute('data-idx')], ok = !q || (it.label + ' ' + (it.desc || '') + ' ' + (it.tu || TU_KHOA[it.k] || '')).nsCo(q);
        b.hidden = !ok; b.classList.remove('dau'); if (q && ok) { n++; if (!dau || (it.label.nsCo(q) && !ds[+dau.getAttribute('data-idx')].label.nsCo(q))) dau = b; }
      });
      nav.querySelectorAll('.ben-nhom,.ben-sau').forEach(function (g) { g.classList.toggle('rong', !!q && !g.querySelector('.side-item:not([hidden])')); });
      nav.classList.toggle('khong', !!q && !n); if (dau) { dau.classList.add('dau'); dau.scrollIntoView({ block: 'nearest' }); }
    }
    function bo() { o.value = ''; loc(); o.blur(); }
    o.addEventListener('input', loc);
    o.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); bo(); return; }
      var ds2 = [].filter.call(nav.querySelectorAll('.side-item'), function (b) { return !b.hidden && b.getClientRects().length; }), i = ds2.findIndex(function (b) { return b.classList.contains('dau'); });
      if (e.key === 'Enter' && o.value.trim() && ds2[i]) { e.preventDefault(); ds2[i].click(); }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && ds2.length) { e.preventDefault(); if (i >= 0) ds2[i].classList.remove('dau'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + ds2.length) % ds2.length; ds2[i].classList.add('dau'); ds2[i].scrollIntoView({ block: 'nearest' }); }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('.side-item') && o.value) bo(); });
    side.querySelector('.ben-tim').addEventListener('click', function () { if (document.body.classList.contains('ben-gon')) _gonBen(false); o.focus(); });
    side.querySelector('.ben-thu').addEventListener('click', function () { _gonBen(!document.body.classList.contains('ben-gon')); });
    side.querySelector('.lg').addEventListener('click', function () { if (window.ns18CloseOverlays) window.ns18CloseOverlays(); goToPage('home'); });
  }
  function _gonBen(gon, khongNho) {
    document.body.classList.toggle('ben-gon', gon); if (!khongNho) _nho('ns_ben_gon', gon ? '1' : null);
    var b = document.querySelector('#' + SIDEBAR_ID + ' .ben-thu'); if (b) { var t = gon ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'; b.title = t; b.setAttribute('aria-label', t); }
    window.ns18SyncSidebar(typeof currentPage !== 'undefined' ? currentPage : '');
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}   // biểu đồ, bảng ghim tính lại bề ngang
  }
  // Ctrl K (hoặc phím /) → tới ô tìm chức năng
  document.addEventListener('keydown', function (e) {
    var o = document.querySelector('#' + SIDEBAR_ID + ' .ben-tim input'); if (!o || !_may() || !document.body.classList.contains('ns18-shell')) return;
    var go = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || (e.target || {}).isContentEditable;
    if (((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'k') || (e.key === '/' && !go && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); if (document.body.classList.contains('ben-gon')) _gonBen(false); o.focus(); o.select(); }
  });
  function _whoBenHTML() {
    return '<div class="who"><div class="who-hang"><button type="button" class="who-ten" title="Tài khoản"><b>' + _esc(SESSION.ten || SESSION.ma || '--') + '</b><small>' + _esc((SESSION.ma || '') + ' · ' + _roleLabel(SESSION.vaiTro)) + '</small></button>' +
      '<button type="button" class="side-btn sb-dl" title="Tải ứng dụng" aria-label="Tải ứng dụng">' + _ic.dl + '</button><button type="button" class="side-btn sb-out" title="Đăng xuất" aria-label="Đăng xuất">' + _ic.logout + '</button></div>' +
      '<button type="button" class="side-ver">Phiên bản ' + _esc(_phienBan()) + ' · Bấm để kiểm tra</button></div>';
  }

  function _menuHTML(items) {
    var h = '';
    items.forEach(function (it, i) {
      if (it.label === undefined && it.sec !== undefined) { h += '<div class="nav-sec">' + _esc(it.sec) + '</div>'; return; }
      h += '<button type="button" class="side-item" data-idx="' + i + '"' + (it.page ? ' data-page="' + _esc(it.pages.join(' ')) + '"' : '') +
        '>' + (it.ic || '') + '<span>' + _esc(it.label) + '</span></button>';
    });
    return h;
  }
  // [v18.262] số phiên bản lấy từ APP_SETTINGS_DEFAULTS['sys.cache_version'] (nâng mỗi lần phát hành) — không gõ cứng
  function _phienBan() { try { return String((window.APP_SETTINGS_DEFAULTS || {})['sys.cache_version'] || ''); } catch (e) { return ''; } }
  function _whoHTML() {
    var nm = SESSION.ten || SESSION.ma || '--';
    return '<div class="who"><b>' + _esc(nm) + '</b><small>' + _esc((SESSION.ma || '') + ' · ' + _roleLabel(SESSION.vaiTro)) + '</small>' +
      '<div class="who-nut"><button type="button" class="side-btn sb-dl">Tải ứng dụng</button>' +
      '<button type="button" class="side-btn sb-out">Đăng xuất</button></div>' +
      '<button type="button" class="side-ver">Phiên bản ' + _esc(_phienBan()) + ' · Bấm để kiểm tra</button></div>';
  }
  // bấm số phiên bản → hỏi máy chủ; có bản mới thì nạp luôn, không thì báo đang dùng bản mới nhất (nsKiemTraTay, 03-router.js)
  window.ns18KiemPhienBan = function (btn) {
    var goc = 'Phiên bản ' + _phienBan() + ' · Bấm để kiểm tra';
    if (btn) { btn.disabled = true; btn.textContent = 'Đang kiểm tra bản mới…'; }
    window.nsKiemTraTay().then(function (co) { if (btn && !co) { btn.disabled = false; btn.textContent = goc; } });
  };

  // bấm một mục: trang thật thì goToPage đã tô sáng; mục mở màn phủ (Trưởng ca) tô theo trang giả; mục mở hộp thì giữ nguyên
  function _bamMuc(it) {
    if (!it || typeof it.act !== 'function') return;
    try { it.act(); } catch (e) { console.error('[menu]', e); }
    if (it.page && !document.getElementById('page-' + it.page)) ns18SyncSidebar(it.page);
  }
  // gắn click cho danh sách .side-item + nút dl/out trong 1 container
  function _wireMenu(container, items, closeAfter) {
    container.querySelectorAll('.side-item').forEach(function (btn) {
      var idx = +btn.getAttribute('data-idx');
      btn.addEventListener('click', function () {
        var it = items[idx];
        if (window.ns18CloseOverlays) window.ns18CloseOverlays();   // [v18.09] điều hướng = đóng overlay-hub (như rời trang)
        if (closeAfter) ns18CloseDrawer();
        _bamMuc(it);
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
    var _mtc = document.getElementById('meta-theme-color'); if (_mtc) _mtc.setAttribute('content', '#F4F7FB'); // đầu app nền sáng [v19.5]
    _bocHamMo();
    var items = ns18BuildItems();
    // [v19] Menu không đổi thì KHÔNG dựng lại (trước đây dựng 3 lần lúc mở app → nháy)
    var _ky = JSON.stringify([SESSION.ma, SESSION.ten, SESSION.vaiTro, _phienBan(), items.map(function (x) { return [x.sec, x.label, x.pages]; })]);
    if (window._nsShellKy === _ky && document.getElementById(SIDEBAR_ID)) return;
    window._nsShellKy = _ky;

    /* ---- Sidebar (laptop) ---- */
    var side = document.getElementById(SIDEBAR_ID);
    if (!side) { side = document.createElement('aside'); side.id = SIDEBAR_ID; side.className = 'ns18'; document.body.appendChild(side); }
    var _cuon = side.querySelector('.side-scroll'), _vt = _cuon ? _cuon.scrollTop : 0;   // dựng lại khi có quyền → giữ chỗ đang cuộn
    var _mThay = {}; items.forEach(function (it) { if (it.k) _mThay[it.k] = it; });
    var _dsBen = items.concat(_manSau(_mThay));
    side.innerHTML = '<div class="brand"><button type="button" class="lg" title="Trang chủ" aria-label="Trang chủ">NS</button><div class="brand-chu"><b>Chấm công</b><small>Nón Sơn</small></div>' +
      '<button type="button" class="ns18-bell" id="ns18-bell" title="Thông báo" aria-label="Thông báo"><svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg><span class="ns18-bell-badge" id="ns18-bell-badge" style="display:none">0</span></button></div>' +
      '<div class="ben-dau"><div class="ben-tim" title="Tìm chức năng (Ctrl K)">' + _s('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>') + '<input type="search" placeholder="Tìm chức năng" aria-label="Tìm chức năng" autocomplete="off" spellcheck="false"></div>' +
      '<button type="button" class="ben-thu" title="Thu gọn thanh bên" aria-label="Thu gọn thanh bên">' + _s('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16M16 9.5L13.500 12l2.500 2.500"/>') + '</button></div>' +
      '<div class="side-scroll ns18-nav">' + _benHTML(items, _dsBen.slice(items.length)) + '</div>' + _whoBenHTML();
    _wireMenu(side, _dsBen, false); _wireBen(side, _dsBen);
    side.querySelector('.who-ten').addEventListener('click', function () { goToPage('taikhoan'); });
    if (_nho('ns_ben_gon') === '1') _gonBen(true, true);
    side.querySelector('.side-scroll').scrollTop = _vt;
    // Chuông sidebar → mở panel thông báo + đồng bộ badge từ chuông header cũ
    var bell = side.querySelector('#ns18-bell');
    if (bell) bell.addEventListener('click', function () { if (typeof toggleNotifPanel === 'function') toggleNotifPanel(); });
    ns18SyncBell();

    /* ---- Drawer (điện thoại — menu đầy đủ) ---- */
    var bg = document.getElementById(DRBG_ID);
    if (!bg) { bg = document.createElement('div'); bg.id = DRBG_ID; document.body.appendChild(bg); bg.addEventListener('click', ns18CloseDrawer); }
    var dr = document.getElementById(DRAWER_ID);
    if (!dr) { dr = document.createElement('div'); dr.id = DRAWER_ID; dr.className = 'ns18'; document.body.appendChild(dr); }
    dr.innerHTML = '<div class="ngan-dau"><b>Tất cả chức năng</b><button type="button" class="nsh-icon" aria-label="Đóng">' + _s('<path d="M18 6L6 18M6 6l12 12"/>') + '</button></div><div class="ns18-nav' + (items.filter(function (it) { return it.label !== undefined; }).length <= 17 ? ' gon' : '') + '">' + _menuHTML(items) + '</div>' + _whoHTML();
    _wireMenu(dr, items, true);
    dr.querySelector('.ngan-dau .nsh-icon').addEventListener('click', ns18CloseDrawer);

    /* ---- Bottom-nav (điện thoại — 4 mục chính + Thêm) ---- */
    var bn = document.getElementById(BNAV_ID);
    if (!bn) { bn = document.createElement('nav'); bn.id = BNAV_ID; bn.className = 'ns18'; document.body.appendChild(bn); }
    // [v19] 4 mục chính chọn theo thứ tự ưu tiên của vai (giữ bộ mục đang dùng của NV, cửa hàng, Admin).
    //   [v18.234] Aroma: "Gửi ảnh cửa hàng" nằm trên thanh dưới, Hướng dẫn ở ngăn Thêm.
    var _uuTien = SESSION.vaiTro === 'CUA_HANG' ? ['hinhanh', 'nhansu', 'giocong'] : ['chamcong', 'giocong', 'hinhanh'];
    _uuTien = ['home'].concat(_uuTien, ['nhansu', 'banhang', 'lichca', 'bangiao', 'duyetyc', 'tongquan', 'tn', 'huongdan', 'taikhoan']);
    var primary = [];
    _uuTien.forEach(function (k) { items.forEach(function (it, i) { if (it.k === k && primary.length < 4 && primary.indexOf(i) === -1) primary.push(i); }); });
    // [v18.256] Aroma 26/12: thêm mục thứ 6 "Chia sẻ" (trước "Thêm") — cùng điều kiện thẻ Hub "Chia sẻ bán hàng"
    //   (công tắc chiase.bat + quyền chiase.gui, lọc sẵn trong items) và chỉ cho NV/CTV.
    //   [v18.262] Aroma 12:51: dùng tài khoản CÁ NHÂN của nhân viên — tài khoản cửa hàng dùng chung (CUA_HANG) không có mục này.
    //   Người không đủ điều kiện vẫn 5 mục như cũ. Có số đếm khi còn lượt chưa gửi (ns18SyncChiaSe).
    var _iCs = -1;
    items.forEach(function (it, i) { if (it.k === 'chiase' && _iCs === -1) _iCs = i; });
    var _vtCs = String((SESSION && SESSION.vaiTro) || '').toUpperCase();
    if (_iCs !== -1 && ['NV', 'CTV'].indexOf(_vtCs) !== -1 && primary.indexOf(_iCs) === -1) primary.push(_iCs);
    var bh = '';
    primary.forEach(function (idx) {
      var it = items[idx];
      bh += '<button type="button" class="bi" data-idx="' + idx + '" data-page="' + _esc(it.pages.join(' ')) + '">' +
        (it.ic || '') + '<span>' + _esc(it.ngan || it.label) + '</span>' +
        (it.k === 'chiase' ? '<i class="bi-dem" data-dem="chiase" hidden></i>' : '') + '</button>';
    });
    bh += '<button type="button" class="bi" data-menu="1">' + _ic.menu + '<span>Thêm</span></button>';
    bn.innerHTML = bh;
    bn.classList.toggle('bn6', primary.length >= 5);
    bn.querySelectorAll('.bi').forEach(function (btn) {
      if (btn.getAttribute('data-menu')) { btn.addEventListener('click', ns18OpenDrawer); return; }
      var idx = +btn.getAttribute('data-idx');
      btn.addEventListener('click', function () {
        var it = items[idx];
        if (window.ns18CloseOverlays) window.ns18CloseOverlays();   // [v18.09] điều hướng = đóng overlay-hub
        _bamMuc(it);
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
    document.querySelectorAll('.bi-dem[data-dem="chiase"]').forEach(function (b) {
      if (n > 0) { b.textContent = n > 9 ? '9+' : String(n); b.hidden = false; } else { b.textContent = ''; b.hidden = true; }
    });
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
    if (page && page !== _trangGhi) { _trangGhi = page; _ghiHay(page); }
    ['#' + SIDEBAR_ID + ' .side-item', '#' + DRAWER_ID + ' .side-item', '#' + BNAV_ID + ' .bi'].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (b) {
        b.classList.toggle('on', !!page && (' ' + (b.getAttribute('data-page') || '') + ' ').indexOf(' ' + page + ' ') !== -1);
      });
    });
    var bn = document.getElementById(BNAV_ID), them = bn && bn.querySelector('[data-menu]');   // trang không có mục riêng ở thanh dưới → sáng "Thêm"
    if (them) them.classList.toggle('on', !!page && !bn.querySelector('.bi.on:not([data-menu])'));
    var ht = document.querySelector('#' + SIDEBAR_ID + ' .side-item.on'), cu = ht && ht.closest('.side-scroll');   // mục đang mở luôn nằm trong vùng thấy
    if (cu && cu.clientHeight) {
      var t = ht.getBoundingClientRect().top - cu.getBoundingClientRect().top + cu.scrollTop;
      if (t < cu.scrollTop + 30 || t + ht.offsetHeight > cu.scrollTop + cu.clientHeight - 30) cu.scrollTop = t - cu.clientHeight / 2;
    }
  };

  var _trangGhi = '';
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
    window._nsShellKy = null;
    document.body.classList.remove('ns18-shell', 'ben-gon'); _trangGhi = '';
    var _vc = document.getElementById('ns-vai-cho'); if (_vc) _vc.textContent = '';
    var _mtc = document.getElementById('meta-theme-color'); if (_mtc) _mtc.setAttribute('content', '#F4F7FB');
    
    [SIDEBAR_ID, BNAV_ID, DRAWER_ID, DRBG_ID].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
  };
})();
