/* ============================================================
   13-chu-de.js — CHỦ ĐỀ GIAO DIỆN (v18.237): Mặc định · Giáng sinh
   - Cá nhân chọn (localStorage 'ns_chu_de' = 'noel' | 'mac_dinh'); chưa chọn → theo HỆ THỐNG.
   - Hệ thống: app_settings 'ui.chu_de' ('noel' | 'mac_dinh'), chỉ ADMIN đổi (màn Giao diện).
   - Bật = <html class="cd-noel"> (toàn bộ đồ họa ở css/33-noel-v18.css) + tuyết rơi (canvas).
   - Tuyết rơi tắt được riêng (localStorage 'ns_tuyet' = '0'); tự tắt khi máy bật "giảm chuyển động".
   Lớp cd-noel được gắn SỚM bằng đoạn script nhỏ trong <head> → không nháy giao diện cũ.
   ============================================================ */
(function () {
  var K_CA_NHAN = 'ns_chu_de', K_TUYET = 'ns_tuyet';

  function _ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function _lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  // 6 lựa chọn: mặc định + 5 kiểu Giáng sinh (lớp html: cd-noel + cd-k-<kiểu>)
  var KIEU = [
    { id: 'mac_dinh',   k: '',      ten: 'Mặc định',   mo: 'Xanh Nón Sơn, gọn và sáng', meta: '' },
    // [v18.238] Tự động theo giờ: ngày (06:00–17:59) Đỏ nhung · tối (18:00–05:59) Đêm tuyết. Mặc định hệ thống.
    { id: 'noel_tu_dong', k: 'tu_dong', tuDong: true, ten: 'Ngày – đêm', mo: 'Ngày Đỏ nhung, tối Đêm tuyết', meta: '' },
    { id: 'noel',       k: 'rung',  ten: 'Rừng thông', mo: 'Thông xanh, đèn màu, nút đỏ', meta: '#0A2A1F' },
    { id: 'noel_dem',   k: 'dem',   ten: 'Đêm tuyết',  mo: 'Xanh đêm, đèn trắng băng',    meta: '#060F22' },
    { id: 'noel_nhung', k: 'nhung', ten: 'Đỏ nhung',   mo: 'Đỏ rượu, đèn vàng ấm',        meta: '#2E040C' },
    { id: 'noel_bacau', k: 'bacau', ten: 'Bắc Âu',     mo: 'Hoa văn len đỏ trắng',        meta: '#8E0E22' },
    { id: 'noel_kim',   k: 'kim',   ten: 'Vàng kim',   mo: 'Nền thông đậm, chữ ánh kim',  meta: '#050A07' }
  ];
  var GIO_NGAY = 6, GIO_TOI = 18;
  function _kieu(id) { for (var i = 0; i < KIEU.length; i++) if (KIEU[i].id === id) return KIEU[i]; return null; }
  // Lựa chọn → kiểu thực vẽ (Ngày – đêm đổi theo giờ máy)
  function _giai(id) {
    var x = _kieu(id) || KIEU[0];
    if (!x.tuDong) return x;
    var h = new Date().getHours();
    return _kieu((h >= GIO_NGAY && h < GIO_TOI) ? 'noel_nhung' : 'noel_dem');
  }
  function cdHeThong() {
    var v = null;
    try { if (window.APP_SETTINGS && window.APP_SETTINGS['ui.chu_de'] !== undefined) v = window.APP_SETTINGS['ui.chu_de']; } catch (e) {}
    if (v == null) { try { v = (JSON.parse(_ls('_app_settings') || '{}') || {})['ui.chu_de']; } catch (e) {} }
    return _kieu(v) ? v : 'mac_dinh';
  }
  function cdCaNhan() { var v = _ls(K_CA_NHAN); return _kieu(v) ? v : null; }
  function cdHienTai() { return cdCaNhan() || cdHeThong(); }
  function cdTuyetBat() { return _ls(K_TUYET) !== '0'; }
  function _giamChuyenDong() { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  // Lời chào trang chủ theo mùa (chỉ khi đang ở chủ đề Giáng sinh)
  window.cdLoiChao = function () {
    if (cdHienTai() === 'mac_dinh') return '';
    var d = new Date(), m = d.getMonth() + 1, n = d.getDate();
    if (m === 12 && n <= 26) return 'Giáng sinh an lành';
    if ((m === 12 && n > 26) || (m === 1 && n <= 15)) return 'Chúc mừng năm mới';
    return '';
  };

  window.cdApDung = function () {
    var kq = _giai(cdHienTai()), noel = !!kq.k, cl = document.documentElement.classList;
    _kDangVe = kq.k;
    cl.toggle('cd-noel', noel);
    KIEU.forEach(function (x) { if (x.k && !x.tuDong) cl.toggle('cd-k-' + x.k, x.k === kq.k); });
    if (noel && cdTuyetBat() && !_giamChuyenDong()) Tuyet.bat(); else Tuyet.tat();
    try { var mt = document.querySelector('meta[name="theme-color"]'); if (mt) { if (!mt.hasAttribute('data-goc')) mt.setAttribute('data-goc', mt.getAttribute('content') || ''); mt.setAttribute('content', noel ? kq.meta : mt.getAttribute('data-goc')); } } catch (e) {}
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
    if (typeof showToast === 'function') showToast(!kq ? 'Đã chuyển về theo chủ đề hệ thống' : (kq.k ? 'Giao diện Giáng sinh · ' + kq.ten : 'Đã về giao diện mặc định'), 'ok');
  };
  window.cdDoiTuyet = function () {
    _lsSet(K_TUYET, cdTuyetBat() ? '0' : '1');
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
      if (typeof showToast === 'function') showToast('Toàn hệ thống: ' + (_kieu(v).k ? 'Giáng sinh · ' : '') + _kieu(v).ten, 'ok');
    } catch (e) {
      if (typeof showToast === 'function') showToast('Không lưu được: ' + e.message, 'err');
    }
  };

  // ── Thẻ chọn chủ đề trong màn Giao diện (#cd-root) ──
  var IC_TICK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  function CHA_ten() { try { var t = (SESSION.ten || '').trim().split(/\s+/).slice(-1)[0] || ''; return t.replace(/[<>&"']/g, ''); } catch (e) { return ''; } }
  function cdVeThe() {
    var root = document.getElementById('cd-root');
    if (!root) return;
    var ht = cdHienTai(), cn = cdCaNhan(), he = cdHeThong();
    var laAdmin = (typeof SESSION !== 'undefined' && SESSION && SESSION.vaiTro === 'ADMIN');
    var tenHe = (_kieu(he) || KIEU[0]).ten;
    var h = '';
    h += '<div class="gd-title">Chủ đề giao diện</div>';
    h += '<div class="gd-subtitle">' + (cn ? 'Bạn đang tự chọn chủ đề trên máy này.' : 'Đang theo chủ đề hệ thống: ' + tenHe + '.') + '</div>';
    h += '<div class="cd-the">';
    KIEU.forEach(function (x) {
      h += '<button type="button" class="cd-o k-' + (x.k || 'mac_dinh') + (ht === x.id ? ' on' : '') + '" onclick="cdChon(\'' + x.id + '\')"><span class="cd-tick">' + IC_TICK + '</span>'
        + '<div class="cd-xem"><div class="h"></div><div class="b"></div><div class="c"></div></div>'
        + '<div class="cd-ten">' + x.ten + '</div><div class="cd-mo">' + x.mo + '</div></button>';
    });
    h += '</div>';
    if (cn) h += '<div style="margin:6px 2px 0"><button type="button" class="cd-link" onclick="cdChon(null)">Dùng theo chủ đề hệ thống</button></div>';
    if (ht !== 'mac_dinh') {
      h += '<div class="cd-hang"><div><div class="t">Tuyết rơi</div><div class="s">Hiệu ứng tuyết rơi trên màn hình</div></div>'
        + '<button type="button" class="cd-sw' + (cdTuyetBat() ? ' on' : '') + '" aria-label="Tuyết rơi" onclick="cdDoiTuyet()"></button></div>';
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

  // ── TUYẾT RƠI: canvas nhẹ, 3 lớp xa–gần, gió nhẹ, 45 khung/giây, dừng khi ẩn tab ──
  var Tuyet = (function () {
    var cv = null, ctx = null, ds = [], raf = 0, chay = false, last = 0, w = 0, h = 0, dpr = 1, gio = 0, gioDich = 0, tGio = 0;
    var sprites = {};
    function sprTron(r, a) {
      var k = 't' + r + '_' + a; if (sprites[k]) return sprites[k];
      var s = Math.ceil(r * 2 + 4), c = document.createElement('canvas'); c.width = c.height = s * dpr;
      var x = c.getContext('2d'); x.scale(dpr, dpr);
      var g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, r + 1.5);
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.55, 'rgba(255,255,255,' + (a * .75) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(s / 2, s / 2, r + 1.5, 0, Math.PI * 2); x.fill();
      return (sprites[k] = { c: c, s: s });
    }
    function sprTinhThe(r) {
      var k = 'x' + r; if (sprites[k]) return sprites[k];
      var s = Math.ceil(r * 2 + 6), c = document.createElement('canvas'); c.width = c.height = s * dpr;
      var x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(s / 2, s / 2);
      x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.2; x.lineCap = 'round';
      x.shadowColor = 'rgba(120,160,190,.55)'; x.shadowBlur = 2;
      for (var i = 0; i < 6; i++) {
        x.save(); x.rotate(i * Math.PI / 3);
        x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r);
        x.moveTo(0, -r * .55); x.lineTo(r * .24, -r * .76); x.moveTo(0, -r * .55); x.lineTo(-r * .24, -r * .76);
        x.stroke(); x.restore();
      }
      return (sprites[k] = { c: c, s: s });
    }
    function moi(o, dau) {
      var lop = Math.random(); // 0..1: xa → gần
      var near = lop > .86, far = lop < .45;
      o.r = far ? 0.9 + Math.random() * 1.1 : near ? 2.6 + Math.random() * 1.8 : 1.6 + Math.random() * 1.2;
      o.vy = (far ? 18 : near ? 52 : 32) * (0.75 + Math.random() * .5);    // px/giây
      o.amp = (far ? 6 : near ? 22 : 12) * (0.6 + Math.random() * .8);
      o.ph = Math.random() * Math.PI * 2; o.tf = 0.6 + Math.random() * 1.1;
      o.x = Math.random() * w; o.y = dau ? Math.random() * h : -10 - Math.random() * 40;
      o.tinh = near && Math.random() < .55;
      o.rot = Math.random() * 6.28; o.vr = (Math.random() - .5) * 1.2;
      o.sp = o.tinh ? sprTinhThe(Math.round(o.r * 2.4)) : sprTron(Math.round(o.r * 10) / 10, far ? .55 : near ? .95 : .8);
      return o;
    }
    function coGian() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sprites = {};
      var n = Math.round(Math.min(120, Math.max(28, (w * h) / 9000)));
      ds = []; for (var i = 0; i < n; i++) ds.push(moi({}, true));
    }
    function lopTren() {   // màn đăng nhập (z 1000) đang mở → đưa tuyết lên trên nó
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
        if (o.tinh) { o.rot += o.vr * dt; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.drawImage(sp.c, -sp.s / 2, -sp.s / 2, sp.s, sp.s); ctx.restore(); }
        else ctx.drawImage(sp.c, o.x - sp.s / 2, o.y - sp.s / 2, sp.s, sp.s);
      }
    }
    function anHien() { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (chay && !raf) { last = 0; raf = requestAnimationFrame(khung); } }
    var _tLogin = 0;
    return {
      bat: function () {
        if (chay) return;
        if (!cv) {
          cv = document.createElement('canvas'); cv.id = 'cd-tuyet'; cv.setAttribute('aria-hidden', 'true');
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
  window.cdTuyet = Tuyet;

  // Khởi động: DOM sẵn sàng → áp chủ đề (lớp đã gắn sớm ở <head>, giờ bật tuyết + vẽ thẻ chọn)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { cdApDung(); } catch (e) {} });
  else { try { cdApDung(); } catch (e) {} }
})();
