/* ============================================================
   18-bang-trang.js — [v19.3] MỘT KHỐI TÊN TRANG DUY NHẤT CHO CẢ APP (điện thoại)
   Trước: mỗi trang tự mang một băng xanh riêng → đổi trang là vẽ lại, cao thấp khác nhau, hở lằn trắng dưới đầu app.
   Nay:  #ns-khoi đứng yên ngay dưới #main-header, cao cố định; đổi trang CHỈ đổi chữ.
         Chữ + nút vẫn khai ở băng của từng trang (.nsh-dau / .cc-hero-page, ẩn trên điện thoại) — tệp này chép sang.
         Công tắc Quản lý / Của tôi nằm ở #ns-vai-cho, NGOÀI khối xanh (nsTabsVai trong 12-shell-v18.js).
   Máy tính: dùng băng của từng trang như cũ.
   ============================================================ */
(function () {
  'use strict';
  var mq = window.matchMedia('(max-width:899px)');
  window.nsLaDienThoai = function () { return mq.matches; };
  // Trang dựng băng bằng JS sau khi tải: có chữ sẵn để khối không trống
  var TEN = {
    hinhanh: ['Gửi ảnh cửa hàng', 'Chụp ảnh tại cửa hàng'], 'hinhanh-ql': ['Hình ảnh cửa hàng', 'Xem · in ảnh toàn hệ thống'],
    chiase: ['Chia sẻ bán hàng', 'Kể nhanh tình hình bán hàng'], 'chiase-ql': ['Chia sẻ bán hàng', 'Chọn cửa hàng · thông báo · báo cáo'],
    theodoi: ['Theo dõi phong độ', 'Điểm & xử lý lỗi'], huongdan: ['Hướng dẫn', 'Cách chấm công và xử lý sự cố']
  };
  var khoi, oTen, oMo, oNut, trang = null, nghe = null, kyNut = null;
  function dung() {
    khoi = document.getElementById('ns-khoi'); if (!khoi) return false;
    oTen = khoi.querySelector('.ten'); oMo = khoi.querySelector('.mo'); oNut = khoi.querySelector('.nut');
    return true;
  }
  function gon(e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function bangCua(pg) {
    if (pg.id === 'page-home') return pg.querySelector('.hub-head');
    var chRieng = pg.classList.contains('nsb-la-ch') && pg.querySelector('#bh-view-ch .nsh-dau'); if (chRieng) return chRieng;   // Bán hàng của cửa hàng
    var ds = pg.querySelectorAll('.nsh-dau,.cc-hero-page');
    if (ds.length < 2) return ds[0] || null;
    for (var i = 0; i < ds.length; i++) if (ds[i].parentElement === pg || ds[i].parentElement.getClientRects().length) return ds[i];   // trang có 2 màn (bán hàng: cửa hàng / quản lý)
    return ds[0];
  }
  // Tên dài thì thu chữ vừa một hàng, khối không bao giờ cao lên
  function vua() {
    oTen.style.removeProperty('font-size');
    for (var c = 19; c >= 15 && oTen.scrollWidth > oTen.clientWidth; c--) oTen.style.setProperty('font-size', c + 'px', 'important');
    oMo.style.removeProperty('font-size');
    for (c = 12; c >= 11 && oMo.scrollWidth > oMo.clientWidth; c--) oMo.style.setProperty('font-size', c + 'px', 'important');
  }
  function nut(b) {
    var ds = b ? Array.prototype.slice.call(b.querySelectorAll('.nsh-nut,.nsh-icon,.nsh-dau-the,.cc-hero-status')) : [];
    ds = ds.filter(function (x) { return !x.hidden && x.style.display !== 'none' && !x.closest('.ns-vai'); });
    var tt = b && b.getAttribute('data-tt') || '';
    var ky = tt + ds.map(function (x) { return x.outerHTML; }).join('|');
    if (ky === kyNut) return false;
    kyNut = ky; oNut.textContent = '';
    ds.forEach(function (x) {
      if (x.classList.contains('cc-hero-status') || x.classList.contains('nsh-dau-the')) {
        var s = document.createElement('span'); s.className = 'the' + (x.classList.contains('cc-hero-status') ? ' ' + (tt || 'chua') : ''); s.textContent = gon(x); if (s.textContent) oNut.appendChild(s); return;
      }
      var n = document.createElement('button'); n.type = 'button'; n.className = 'bam';
      n.setAttribute('aria-label', x.getAttribute('aria-label') || x.title || gon(x)); n.disabled = !!x.disabled;
      var g = x.querySelector('svg'); if (g) n.appendChild(g.cloneNode(true)); else n.textContent = gon(x);
      n.addEventListener('click', function () { x.click(); });
      oNut.appendChild(n);
    });
    return true;
  }
  function chep() {
    if (!trang || !mq.matches) return;
    var b = bangCua(trang), m = TEN[trang.id.slice(5)] || [], doi = false;
    var t = gon(b && b.querySelector('.nsh-dau-ten,.cc-hero-page-title,.cc-hero-label,.hub-head-title')) || m[0] || '';
    var d = gon(b && b.querySelector('.nsh-dau-mo,.cc-hero-page-sub,.ccx-ten > span,.hub-ngay')) || m[1] || '';
    var n0 = gon(document.getElementById('cc-header-name')); if (n0 && d.indexOf(n0 + ' · ') === 0) d = d.slice(n0.length + 3);   // tên đã có ở đầu app
    if (nut(b)) doi = true;
    if (oTen.textContent !== t) { oTen.textContent = t; doi = true; }
    if (oMo.textContent !== d) { oMo.textContent = d; doi = true; }
    if (doi) vua();
  }
  // gọi trong goToPage, cùng nhịp với việc bật trang mới → không có khung hình nào lệch
  window.nsBangTrang = function (page) {
    if (!khoi && !dung()) return;
    trang = document.getElementById('page-' + page); if (!trang) return;
    chep();
    if (nghe) nghe.disconnect();
    if (typeof MutationObserver !== 'undefined') {
      nghe = nghe || new MutationObserver(chep);
      nghe.observe(trang, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'data-tt', 'data-bang'] });
    }
  };
  window.nsBangCao = function () { var e = document.getElementById('ns-khoi'); return e && mq.matches ? e.offsetHeight : 0; };
  function doiCo() { if (typeof currentPage === 'undefined' || !currentPage || typeof SESSION === 'undefined' || !SESSION) return; if (trang) { chep(); if (mq.matches && oTen) vua(); } }
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { doiCo(); if (typeof nsTabsVai === 'function' && typeof currentPage !== 'undefined' && trang) nsTabsVai(currentPage); });
  window.addEventListener('orientationchange', function () { setTimeout(doiCo, 250); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(doiCo);
})();
