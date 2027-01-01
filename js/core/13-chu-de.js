/* ============================================================
   13-chu-de.js — [v19] CÁCH XƯNG HÔ TRONG LỜI CHÀO
   Bộ giao diện Tết đã gỡ khỏi app (một giao diện navy duy nhất, css/50-he-thong.css).
   Tệp cũ css/33-tet-v18.css, assets/tet, tools/tet_*.py còn trong kho, KHÔNG nạp; cần thì bật lại sau.
   ============================================================ */
(function () {
  'use strict';
  function _ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function _lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  ['ns_chu_de', 'ns_chu_de_tet', 'ns_tuyet', 'ns_hoa_roi'].forEach(function (k) { _lsSet(k, null); });
  // Ô chọn xưng hô ở trang Tài khoản: <div id="tk-xung-ho"></div>
  window.dxVeTaiKhoan = function () {
    var el = document.getElementById('tk-xung-ho'); if (!el) return;
    if (typeof SESSION === 'undefined' || !SESSION || SESSION.vaiTro === 'CUA_HANG') { el.innerHTML = ''; return; }
    var dx = dxLay();
    el.innerHTML = '<div class="nsh-dong"><span class="nsh-dong-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span><div class="nsh-dong-chu"><b>Xưng hô trong lời chào</b><span>Cách ứng dụng gọi bạn ở Trang chủ</span></div>'
      + '<div class="nsh-doan">' + ['Anh', 'Chị'].map(function (v) { return '<button type="button" class="' + (dx === v ? 'on' : '') + '" onclick="dxDat(\'' + v + '\')">' + v + '</button>'; }).join('') + '</div></div>';
  };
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
        if (window.dxVeTaiKhoan) dxVeTaiKhoan();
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
    if (window.dxVeTaiKhoan) dxVeTaiKhoan();
    try {
      var r = await supa.rpc('fn_danh_xung', { p_ma: SESSION.ma, p_dat: v });
      if (r.error || !r.data || !r.data.success) throw new Error((r.data && r.data.error) || (r.error && r.error.message) || 'Lỗi');
      if (typeof showToast === 'function') showToast('Lời chào sẽ gọi bạn là ' + v, 'ok');
    } catch (e) {
      _lsSet(k, cu);
      try { if (typeof hubRenderHeader === 'function') hubRenderHeader(); } catch (e2) {}
      if (window.dxVeTaiKhoan) dxVeTaiKhoan();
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

})();
