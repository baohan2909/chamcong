/* ============================================================
   13-chu-de.js — CHỦ ĐỀ GIAO DIỆN (v18.281): Mặc định · Tết Đinh Mùi (thay hẳn bộ Giáng sinh)
   - Cá nhân chọn (localStorage 'ns_chu_de_tet'); chưa chọn → theo HỆ THỐNG. Khóa cũ 'ns_chu_de' (Noel) bỏ hẳn
     → mọi người đều bắt đầu ở giao diện Tết.
   - Hệ thống: app_settings 'ui.chu_de', chỉ ADMIN đổi (màn Giao diện). Giá trị Noel cũ còn sót → coi là 'tet_tu_dong'.
   - Bật = <html class="cd-tet cd-k-KIỂU"> (đồ họa + biến màu --td-* ở css/33-tet-v18.css, sinh bởi tools/tet_css.py) + hoa rơi (canvas).
   - Hoa rơi tắt được riêng (localStorage 'ns_hoa_roi' = '0'); tự tắt khi máy bật "giảm chuyển động".
   Lớp cd-tet được gắn SỚM bằng đoạn script nhỏ trong <head> → không nháy giao diện cũ.
   ============================================================ */
(function () {
  var K_CA_NHAN = 'ns_chu_de_tet', K_HOA = 'ns_hoa_roi';

  function _ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function _lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  // Mặc định + 5 kiểu Tết (lớp html: cd-tet + cd-k-<kiểu>). mau = màu cánh hoa rơi
  var KIEU = [
    { id: 'tet_tu_dong',  k: 'tu_dong', tuDong: true, ten: 'Ngày – đêm', mo: 'Ngày Mai vàng, tối Giao thừa', meta: '' },
    { id: 'tet_mai',      k: 'mai',      ten: 'Mai vàng',   mo: 'Đỏ son, mai vàng, nút vàng',     meta: '#5C0710', mau: ['#FFD54A', '#F7B51E', '#FFE68A'] },
    { id: 'tet_giaothua', k: 'giaothua', ten: 'Giao thừa',  mo: 'Trời đêm, pháo hoa, lồng đèn',   meta: '#040B1C', mau: ['#FFD54A', '#F4919F', '#FFE9A8'] },
    { id: 'tet_dao',      k: 'dao',      ten: 'Đào hồng',   mo: 'Hoa đào hồng, nút xanh ngọc',    meta: '#6E1233', mau: ['#F58FA8', '#FBB9C8', '#E86A88'] },
    { id: 'tet_chung',    k: 'chung',    ten: 'Bánh chưng', mo: 'Xanh lá dong, nút đỏ',           meta: '#082A17', mau: ['#FFD54A', '#F7B51E', '#A9CF6B'] },
    { id: 'tet_son',      k: 'son',      ten: 'Sơn mài',    mo: 'Đen sơn mài, chữ ánh kim',       meta: '#070403', mau: ['#E1B84F', '#F8E2A0', '#C9A24C'] },
    { id: 'mac_dinh',     k: '',         ten: 'Mặc định',   mo: 'Xanh Nón Sơn, gọn và sáng',      meta: '' }
  ];
  var GIO_NGAY = 6, GIO_TOI = 18;
  function _kieu(id) { for (var i = 0; i < KIEU.length; i++) if (KIEU[i].id === id) return KIEU[i]; return null; }
  // Lựa chọn → kiểu thực vẽ (Ngày – đêm đổi theo giờ máy)
  function _giai(id) {
    var x = _kieu(id) || _kieu('mac_dinh');
    if (!x.tuDong) return x;
    var h = new Date().getHours();
    return _kieu((h >= GIO_NGAY && h < GIO_TOI) ? 'tet_mai' : 'tet_giaothua');
  }
  function cdHeThong() {
    var v = null;
    try { if (window.APP_SETTINGS && window.APP_SETTINGS['ui.chu_de'] !== undefined) v = window.APP_SETTINGS['ui.chu_de']; } catch (e) {}
    if (v == null) { try { v = (JSON.parse(_ls('_app_settings') || '{}') || {})['ui.chu_de']; } catch (e) {} }
    return _kieu(v) ? v : 'tet_tu_dong';   // máy mới / chưa tải cấu hình / giá trị Noel cũ → Tết
  }
  function cdCaNhan() { var v = _ls(K_CA_NHAN); return _kieu(v) ? v : null; }
  function cdHienTai() { return cdCaNhan() || cdHeThong(); }
  function cdHoaBat() { return _ls(K_HOA) !== '0'; }
  function _giamChuyenDong() { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  // Còn bao nhiêu ngày tới mùng 1 Tết Đinh Mùi (06/02/2027); âm = đã qua
  var TET = new Date(2027, 1, 6);
  function _conNgay() { var d = new Date(); return Math.round((TET - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000); }
  // Lời chào trang chủ theo mùa (chỉ khi đang ở chủ đề Tết)
  window.cdLoiChao = function () {
    if (cdHienTai() === 'mac_dinh') return '';
    var c = _conNgay();
    if (c <= 0) return c >= -14 ? 'Chúc mừng năm mới' : '';
    return c <= 21 ? 'Mừng xuân Đinh Mùi' : 'Chúc mừng năm mới';
  };
  function _veDem() {
    var el = document.getElementById('hub-tet'); if (!el) return;
    var c = _conNgay(), t = c > 1 ? 'Còn ' + c + ' ngày nữa là Tết' : c === 1 ? 'Hôm nay là giao thừa' : c > -3 ? 'Mùng ' + (1 - c) + ' Tết Đinh Mùi' : '';
    el.textContent = t; el.classList.toggle('co', !!t);
  }

  window.cdApDung = function () {
    var kq = _giai(cdHienTai()), tet = !!kq.k, cl = document.documentElement.classList;
    _kDangVe = kq.k;
    cl.toggle('cd-tet', tet);
    KIEU.forEach(function (x) { if (x.k && !x.tuDong) cl.toggle('cd-k-' + x.k, x.k === kq.k); });
    if (tet && cdHoaBat() && !_giamChuyenDong()) HoaRoi.bat(kq.mau); else HoaRoi.tat();
    _veDem();
    try { var mt = document.querySelector('meta[name="theme-color"]'); if (mt) { if (!mt.hasAttribute('data-goc')) mt.setAttribute('data-goc', mt.getAttribute('content') || ''); mt.setAttribute('content', tet ? kq.meta : mt.getAttribute('data-goc')); } } catch (e) {}
    try { if (typeof currentPage !== 'undefined' && currentPage === 'home' && typeof hubRenderHeader === 'function') hubRenderHeader(); } catch (e) {}
    cdVeThe();
  };

  // Ngày – đêm: mỗi phút xem đã qua mốc 06:00 / 18:00 chưa → đổi kiểu ngay khi app đang mở
  var _kDangVe = null;
  setInterval(function () { try { if (_giai(cdHienTai()).k !== _kDangVe) cdApDung(); } catch (e) {} }, 60000);
  document.addEventListener('visibilitychange', function () { try { if (!document.hidden && _giai(cdHienTai()).k !== _kDangVe) cdApDung(); } catch (e) {} });

  window.cdChon = function (v) {
    var kq = _kieu(v);
    _lsSet(K_CA_NHAN, kq ? v : null);
    cdApDung();
    if (typeof showToast === 'function') showToast(!kq ? 'Đã chuyển về theo chủ đề hệ thống' : (kq.k ? 'Giao diện Tết · ' + kq.ten : 'Đã về giao diện mặc định'), 'ok');
  };
  window.cdDoiHoa = function () {
    _lsSet(K_HOA, cdHoaBat() ? '0' : '1');
    cdApDung();
  };
  window.cdDatHeThong = async function (v) {
    if (typeof SESSION === 'undefined' || !SESSION || SESSION.vaiTro !== 'ADMIN') return;
    if (!_kieu(v) || v === cdHeThong()) return;
    try {
      var r = await supa.rpc('fn_admin_set_setting', { p_admin: SESSION.ma, p_key: 'ui.chu_de', p_value: v });
      if (r.error || !r.data || !r.data.success) throw new Error((r.data && r.data.error) || (r.error && r.error.message) || 'Lỗi');
      window.APP_SETTINGS = window.APP_SETTINGS || {};
      window.APP_SETTINGS['ui.chu_de'] = v;
      try { var c = JSON.parse(_ls('_app_settings') || '{}') || {}; c['ui.chu_de'] = v; _lsSet('_app_settings', JSON.stringify(c)); } catch (e) {}
      cdApDung();
      if (typeof showToast === 'function') showToast('Toàn hệ thống: ' + (_kieu(v).k ? 'Tết · ' : '') + _kieu(v).ten, 'ok');
    } catch (e) {
      if (typeof showToast === 'function') showToast('Không lưu được: ' + e.message, 'err');
    }
  };

  // ── Thẻ chọn chủ đề trong màn Giao diện (#cd-root) ──
  var IC_TICK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  function CHA_ten() { try { var t = (SESSION.ten || '').trim().split(/\s+/).slice(-1)[0] || ''; return t.replace(/[<>&"']/g, ''); } catch (e) { return ''; } }
  function _cacThe(ht) {
    return KIEU.map(function (x) {
      return '<button type="button" class="cd-o k-' + (x.k || 'mac_dinh') + (ht === x.id ? ' on' : '') + '" aria-pressed="' + (ht === x.id) + '" onclick="cdChon(\'' + x.id + '\')"><span class="cd-tick">' + IC_TICK + '</span>'
        + '<div class="cd-xem"><div class="h"></div><div class="b"></div><div class="c"></div></div>'
        + '<div class="cd-ten">' + x.ten + '</div><div class="cd-mo">' + x.mo + '</div></button>';
    }).join('');
  }

  // ── BẢNG MỜI CHỌN GIAO DIỆN (v18.282): tự hiện 1 lần cho MỌI tài khoản (kể cả cửa hàng) trên mỗi máy ──
  function _khoaMoi() { return (typeof SESSION !== 'undefined' && SESSION && SESSION.ma) ? 'ns_tet_moi_' + SESSION.ma : null; }
  function _veMoi() {
    var el = document.querySelector('#cd-moi .cd-the'); if (!el) return;
    el.innerHTML = _cacThe(cdHienTai());
  }
  window.cdMoiMo = function () {
    if (document.getElementById('cd-moi')) return;
    var d = document.createElement('div'); d.id = 'cd-moi';
    d.innerHTML = '<div class="cd-moi-hop" role="dialog" aria-modal="true" aria-label="Chọn giao diện Tết">'
      + '<div class="cd-moi-dau"><div><div class="t">Chọn giao diện Tết</div><div class="s">Bấm vào kiểu thích, app đổi ngay</div></div>'
      + '<button type="button" class="x" aria-label="Đóng" onclick="cdMoiDong()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>'
      + '<div class="cd-moi-than"><div class="cd-the"></div></div>'
      + '<div class="cd-moi-chan"><button type="button" class="ok" onclick="cdMoiDong()">Dùng kiểu này</button><div class="s">Đổi lại lúc nào cũng được: Trang chủ, mục Giao diện</div></div></div>';
    d.addEventListener('click', function (e) { if (e.target === d) cdMoiDong(); });
    document.body.appendChild(d); _veMoi();
  };
  window.cdMoiDong = function () {
    var k = _khoaMoi(); if (k) _lsSet(k, '1');
    var d = document.getElementById('cd-moi'); if (d) d.remove();
  };
  // Chỉ hiện khi đã đăng nhập, đang ở trang chính và KHÔNG có hộp nào khác đang mở (điểm giữa màn hình thuộc về trang)
  setInterval(function () {
    try {
      var k = _khoaMoi(); if (!k || document.hidden || _ls(k) || document.getElementById('cd-moi')) return;
      if (['home', 'chamcong', 'banhang'].indexOf(currentPage) < 0) return;
      var ln = document.getElementById('login-screen'); if (ln && getComputedStyle(ln).display !== 'none') return;
      var e = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      if (!e || !e.closest('.page')) return;
      var g = document.activeElement; if (g && /^(INPUT|TEXTAREA|SELECT)$/.test(g.tagName)) return;
      cdMoiMo();
    } catch (e) {}
  }, 2500);

  function cdVeThe() {
    _veMoi();
    var root = document.getElementById('cd-root');
    if (!root) return;
    var ht = cdHienTai(), cn = cdCaNhan(), he = cdHeThong();
    var laAdmin = (typeof SESSION !== 'undefined' && SESSION && SESSION.vaiTro === 'ADMIN');
    var tenHe = (_kieu(he) || _kieu('mac_dinh')).ten;
    var h = '';
    h += '<div class="gd-title">Chủ đề giao diện</div>';
    h += '<div class="gd-subtitle">' + (cn ? 'Bạn đang tự chọn chủ đề trên máy này.' : 'Đang theo chủ đề hệ thống: ' + tenHe + '.') + '</div>';
    h += '<div class="cd-the">' + _cacThe(ht);
    h += '</div>';
    if (cn) h += '<div style="margin:6px 2px 0"><button type="button" class="cd-link" onclick="cdChon(null)">Dùng theo chủ đề hệ thống</button></div>';
    if (ht !== 'mac_dinh') {
      h += '<div class="cd-hang"><div><div class="t">Hoa rơi</div><div class="s">Cánh hoa rơi nhẹ trên màn hình</div></div>'
        + '<button type="button" class="cd-sw' + (cdHoaBat() ? ' on' : '') + '" aria-label="Hoa rơi" onclick="cdDoiHoa()"></button></div>';
    }
    var laCH = (typeof SESSION !== 'undefined' && SESSION && SESSION.vaiTro === 'CUA_HANG');
    if (!laCH && typeof SESSION !== 'undefined' && SESSION) {
      var dx = dxLay();
      h += '<div class="cd-hang"><div><div class="t">Xưng hô trong lời chào</div><div class="s">Ví dụ: "Chào buổi sáng, ' + (dx || 'Anh/Chị') + ' ' + CHA_ten() + '"</div></div>'
        + '<div class="cd-seg" style="flex:none;width:150px"><button type="button" class="' + (dx === 'Anh' ? 'on' : '') + '" onclick="dxDat(\'Anh\')">Anh</button>'
        + '<button type="button" class="' + (dx === 'Chị' ? 'on' : '') + '" onclick="dxDat(\'Chị\')">Chị</button></div></div>';
    }
    if (laAdmin) {
      h += '<div class="cd-hang" style="display:block"><div class="t">Chủ đề cho toàn hệ thống</div>'
        + '<div class="s" style="margin-bottom:8px">Áp dụng cho mọi người chưa tự chọn chủ đề</div><div class="cd-chips">';
      KIEU.forEach(function (x) { h += '<button type="button" class="' + (he === x.id ? 'on' : '') + '" onclick="cdDatHeThong(\'' + x.id + '\')">' + x.ten + '</button>'; });
      h += '</div></div>';
    }
    root.innerHTML = h;
  }
  window.cdVeThe = cdVeThe;

  // ── CÁCH XƯNG HÔ trong lời chào (v18.239): cột danh_xung ('Anh'|'Chị') ở nhan_vien / quan_ly ──
  // dxLay(): 'Anh' | 'Chị' | '' (đang hỏi máy chủ) | null (máy chủ chưa có → hiện ô chọn).
  var _dxDaHoi = false;
  function _dxKhoa() { return (typeof SESSION !== 'undefined' && SESSION && SESSION.ma) ? 'ns_dx_' + SESSION.ma : null; }
  window.dxLay = function () {
    var k = _dxKhoa(); if (!k) return '';
    var v = _ls(k);
    if (v === 'Anh' || v === 'Chị') return v;
    if (!_dxDaHoi && typeof supa !== 'undefined') {
      _dxDaHoi = true;
      supa.rpc('fn_danh_xung', { p_ma: SESSION.ma }).then(function (r) {
        var d = r && r.data; if (!d || !d.success) return;
        _lsSet(k, d.danh_xung || '?');
        try { if (typeof hubRenderHeader === 'function') hubRenderHeader(); } catch (e) {}
        cdVeThe();
      });
      return '';
    }
    return v === '?' ? null : '';
  };
  window.dxDat = async function (v) {
    if (v !== 'Anh' && v !== 'Chị') return;
    var k = _dxKhoa(); if (!k) return;
    var cu = _ls(k); _lsSet(k, v);
    try { if (typeof hubRenderHeader === 'function') hubRenderHeader(); } catch (e) {}
    cdVeThe();
    try {
      var r = await supa.rpc('fn_danh_xung', { p_ma: SESSION.ma, p_dat: v });
      if (r.error || !r.data || !r.data.success) throw new Error((r.data && r.data.error) || (r.error && r.error.message) || 'Lỗi');
      if (typeof showToast === 'function') showToast('Lời chào sẽ gọi bạn là ' + v, 'ok');
    } catch (e) {
      _lsSet(k, cu);
      try { if (typeof hubRenderHeader === 'function') hubRenderHeader(); } catch (e2) {}
      cdVeThe();
      if (typeof showToast === 'function') showToast('Không lưu được: ' + e.message, 'err');
    }
  };
  window.dxVeChon = function (hien) {
    var el = document.getElementById('hub-dx'); if (!el) return;
    if (!hien) { el.style.display = 'none'; el.innerHTML = ''; return; }
    el.innerHTML = '<span class="t">Lời chào gọi bạn là</span>'
      + '<button type="button" onclick="dxDat(\'Anh\')">Anh</button>'
      + '<button type="button" onclick="dxDat(\'Chị\')">Chị</button>';
    el.style.display = 'flex';
  };

  // ── HOA RƠI: canvas nhẹ, cánh hoa + bụi vàng, 3 lớp xa–gần, gió nhẹ, 45 khung/giây, dừng khi ẩn tab ──
  var HoaRoi = (function () {
    var cv = null, ctx = null, ds = [], raf = 0, chay = false, last = 0, w = 0, h = 0, dpr = 1, gio = 0, gioDich = 0, tGio = 0;
    var sprites = {};
    var mau = ['#FFD54A'];
    function sprBui(r, m) {          // bụi vàng li ti
      var k = 'b' + r + m; if (sprites[k]) return sprites[k];
      var s = Math.ceil(r * 2 + 4), c = document.createElement('canvas'); c.width = c.height = s * dpr;
      var x = c.getContext('2d'); x.scale(dpr, dpr); x.globalAlpha = .7; x.fillStyle = m;
      x.beginPath(); x.arc(s / 2, s / 2, r, 0, Math.PI * 2); x.fill();
      return (sprites[k] = { c: c, s: s });
    }
    function sprCanh(r, m) {         // một cánh hoa, đầu cánh khuyết nhẹ
      var k = 'c' + r + m; if (sprites[k]) return sprites[k];
      var s = Math.ceil(r * 2 + 6), c = document.createElement('canvas'); c.width = c.height = s * dpr;
      var x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(s / 2, s / 2);
      x.shadowColor = 'rgba(90,30,10,.28)'; x.shadowBlur = 2; x.fillStyle = m;
      x.beginPath(); x.moveTo(0, r);
      x.bezierCurveTo(-r * 1.05, r * .3, -r * .8, -r * .95, -r * .16, -r * .92);
      x.lineTo(0, -r * .7); x.lineTo(r * .16, -r * .92);
      x.bezierCurveTo(r * .8, -r * .95, r * 1.05, r * .3, 0, r); x.fill();
      x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = .7;
      x.beginPath(); x.moveTo(0, r * .7); x.lineTo(0, -r * .3); x.stroke();
      return (sprites[k] = { c: c, s: s });
    }
    function moi(o, dau) {
      var lop = Math.random(); // 0..1: xa → gần
      var near = lop > .86, far = lop < .45;
      o.r = far ? 1 : near ? 3 : 2;
      o.vy = (far ? 14 : near ? 38 : 26) * (0.75 + Math.random() * .5);    // px/giây
      o.amp = (far ? 6 : near ? 22 : 12) * (0.6 + Math.random() * .8);
      o.ph = Math.random() * Math.PI * 2; o.tf = 0.6 + Math.random() * 1.1;
      o.x = Math.random() * w; o.y = dau ? Math.random() * h : -10 - Math.random() * 40;
      o.tinh = !far;   // gần/vừa: cánh hoa · xa: bụi vàng
      o.rot = Math.random() * 6.28; o.vr = (Math.random() - .5) * 1.2;
      var m = mau[Math.floor(Math.random() * mau.length)];
      o.sp = o.tinh ? sprCanh(near ? 7 : 5, m) : sprBui(1.3, m); o.lat = Math.random() * 6.28;
      return o;
    }
    function coGian() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sprites = {};
      var n = Math.round(Math.min(46, Math.max(14, (w * h) / 22000)));
      ds = []; for (var i = 0; i < n; i++) ds.push(moi({}, true));
    }
    function lopTren() {   // màn đăng nhập (z 1000) đang mở → đưa hoa lên trên nó
      var ln = document.getElementById('login-screen');
      var mo = ln && ln.style.display !== 'none' && getComputedStyle(ln).display !== 'none';
      cv.style.zIndex = mo ? '1001' : '45';
    }
    function khung(t) {
      if (!chay) return;
      raf = requestAnimationFrame(khung);
      if (t - last < 22) return;           // ~45 khung/giây
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      tGio += dt; if (tGio > 6) { tGio = 0; gioDich = (Math.random() - .45) * 26; }
      gio += (gioDich - gio) * dt * .4;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < ds.length; i++) {
        var o = ds[i];
        o.ph += o.tf * dt; o.y += o.vy * dt; o.x += (gio * (o.r / 3) + Math.sin(o.ph) * o.amp * .9) * dt;
        if (o.y > h + 12 || o.x < -30 || o.x > w + 30) { moi(o, false); if (o.x < 0) o.x += w; }
        var sp = o.sp;
        if (o.tinh) { o.rot += o.vr * dt; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(.45 + .55 * Math.abs(Math.cos(o.lat += dt * 1.4)), 1); ctx.drawImage(sp.c, -sp.s / 2, -sp.s / 2, sp.s, sp.s); ctx.restore(); }
        else ctx.drawImage(sp.c, o.x - sp.s / 2, o.y - sp.s / 2, sp.s, sp.s);
      }
    }
    function anHien() { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (chay && !raf) { last = 0; raf = requestAnimationFrame(khung); } }
    var _tLogin = 0;
    return {
      bat: function (m) {
        var doi = m && m.join() !== mau.join(); if (m) mau = m;
        if (chay) { if (doi) coGian(); return; }
        if (!cv) {
          cv = document.createElement('canvas'); cv.id = 'cd-hoa'; cv.setAttribute('aria-hidden', 'true');
          document.body.appendChild(cv); ctx = cv.getContext('2d');
          window.addEventListener('resize', function () { if (chay) coGian(); });
          document.addEventListener('visibilitychange', anHien);
        }
        cv.style.display = ''; chay = true; coGian(); lopTren();
        _tLogin = setInterval(lopTren, 1500);
        last = 0; raf = requestAnimationFrame(khung);
      },
      tat: function () {
        chay = false; if (raf) cancelAnimationFrame(raf); raf = 0; clearInterval(_tLogin);
        if (cv) { ctx.clearRect(0, 0, w, h); cv.style.display = 'none'; }
      }
    };
  })();
  window.cdHoaRoi = HoaRoi;

  // Khởi động: DOM sẵn sàng → áp chủ đề (lớp đã gắn sớm ở <head>, giờ bật hoa rơi + vẽ thẻ chọn)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { cdApDung(); } catch (e) {} });
  else { try { cdApDung(); } catch (e) {} }
})();
