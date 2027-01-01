/* ════════════════════════════════════════════════════════════════════════════
   [v18.249] THÀNH PHẦN DÙNG CHUNG (theo bản rà soát 21/12/2026 — Đợt 3)
   1. Ô chọn có tìm      : mọi <select> từ 10 lựa chọn trở lên tự có ô tìm (không dấu).
   2. Ô ngày tiếng Việt  : mọi <input type="date"> hiện "dd/mm/yyyy" trên mọi máy.
   3. Bộ xem ảnh chung   : nsXemAnh(dsAnh, viTri) — vuốt qua lại, chụm 2 ngón phóng to, tải ảnh gốc.
   4. Báo lỗi 3 mức      : nhẹ = thông báo nhỏ (showToast) · tại chỗ = nsLoiHtml() có nút Thử lại
                           · chặn thao tác = nsHopLoi() (cửa sổ nổi).
   Không đổi logic nghiệp vụ: ô chọn/ô ngày GỐC vẫn nằm nguyên trong trang, giá trị + sự kiện
   change/input vẫn bắn như cũ → mọi onchange cũ chạy y nguyên.
   Bỏ qua 1 ô: thêm thuộc tính data-ns-thuong.
   ════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var IC_X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';
  var IC_TIM = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
  var IC_CHON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
  var IC_LOI = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>';
  var IC_TRAI = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
  var IC_PHAI = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  var IC_TAI = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';

  function boDau(s) { return (typeof window.nsBoDau === 'function') ? window.nsBoDau(s) : String(s || '').toLowerCase(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function laMayTinh() { try { return window.matchMedia('(min-width: 900px) and (pointer: fine)').matches; } catch (e) { return false; } }
  function hien(el) { if (!el || !el.isConnected) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function ban(el, ten) { try { el.dispatchEvent(new Event(ten, { bubbles: true })); } catch (e) {} }

  /* ═════════════════ 1. Ô CHỌN CÓ TÌM ═════════════════ */
  var NGUONG = 10;
  var dsSel = new Set();            // các <select> đang được gắn ô tìm
  var selMo = null;                 // ô đang mở

  function selDuDieuKien(sel) {
    return sel && sel.tagName === 'SELECT' && !sel.multiple && !(sel.size > 1) &&
      !sel.hasAttribute('data-ns-thuong') && sel.options.length >= NGUONG;
  }
  function selCapNhat(sel) {
    if (!sel || sel.tagName !== 'SELECT') return;
    var co = selDuDieuKien(sel);
    if (co && !dsSel.has(sel)) {
      dsSel.add(sel);
      sel.classList.add('ns-sel-tim');
      if (sel.parentElement) sel.parentElement.classList.add('ns-sel-cha');
      if (!sel._nsPhim) {
        sel._nsPhim = true;
        sel.addEventListener('keydown', function (e) {
          if (!dsSel.has(sel)) return;
          if (e.key === 'Enter' || e.key === ' ' || (e.key === 'ArrowDown' && e.altKey)) { e.preventDefault(); moSel(sel); }
        });
      }
    } else if (!co && dsSel.has(sel)) {
      dsSel.delete(sel);
      sel.classList.remove('ns-sel-tim');
    }
  }
  // Bấm trúng vùng của ô chọn (ô có pointer-events:none nên sự kiện rơi xuống phần tử cha)
  document.addEventListener('click', function (e) {
    if (selMo || !dsSel.size) return;
    var x = e.clientX, y = e.clientY;
    var trung = null;
    dsSel.forEach(function (sel) {
      if (trung || !sel.isConnected) { if (!sel.isConnected) dsSel.delete(sel); return; }
      if (sel.disabled) return;
      // [v19] có hộp nổi đang che ô chọn → cú bấm không dành cho nó
      if (!(e.target.contains(sel) || (sel.parentElement && sel.parentElement.contains(e.target)))) return;
      var r = sel.getBoundingClientRect();
      if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) trung = sel;
    });
    if (trung) { e.preventDefault(); e.stopPropagation(); moSel(trung); }
  }, true);

  function moSel(sel) {
    if (sel.disabled) return;
    dongSel();
    selMo = sel;
    var pc = laMayTinh();
    var nen = document.createElement('div');
    nen.className = 'ns-sel-nen' + (pc ? ' pc' : '');
    var tieuDe = '';
    try {
      var lb = sel.id ? document.querySelector('label[for="' + sel.id + '"]') : null;
      tieuDe = (lb && lb.textContent.trim()) || sel.getAttribute('aria-label') || sel.getAttribute('title') || '';
    } catch (e) {}
    nen.innerHTML =
      '<div class="ns-sel-hop" role="dialog" aria-modal="true">' +
        (pc ? '' : '<div class="ns-sel-dau"><span>' + esc(tieuDe || 'Chọn') + '</span><button type="button" class="ns-sel-x" aria-label="Đóng">' + IC_X + '</button></div>') +
        '<label class="ns-sel-o-tim">' + IC_TIM + '<input type="search" placeholder="Tìm (gõ không dấu được)" autocomplete="off" enterkeyhint="search"></label>' +
        '<div class="ns-sel-ds" role="listbox"></div>' +
      '</div>';
    document.body.appendChild(nen);
    var hop = nen.querySelector('.ns-sel-hop'), oTim = nen.querySelector('input'), ds = nen.querySelector('.ns-sel-ds');
    if (pc) {
      var r = sel.getBoundingClientRect();
      var rong = Math.max(r.width, 300);
      var trai = Math.min(r.left, window.innerWidth - rong - 12);
      var duoi = window.innerHeight - r.bottom;
      hop.style.width = rong + 'px';
      hop.style.left = Math.max(12, trai) + 'px';
      if (duoi < 320 && r.top > duoi) { hop.style.bottom = (window.innerHeight - r.top + 4) + 'px'; hop.style.maxHeight = Math.min(420, r.top - 16) + 'px'; }
      else { hop.style.top = (r.bottom + 4) + 'px'; hop.style.maxHeight = Math.min(420, duoi - 16) + 'px'; }
    }
    var hang = [];   // {el, chu}
    var nhom = null;
    Array.prototype.forEach.call(sel.options, function (op, i) {
      var g = op.parentElement && op.parentElement.tagName === 'OPTGROUP' ? op.parentElement : null;
      if (g !== nhom) {
        nhom = g;
        if (g) { var h = document.createElement('div'); h.className = 'ns-sel-nhom'; h.textContent = g.label || ''; ds.appendChild(h); hang.push({ el: h, nhom: true, g: g }); }
      }
      if (op.hidden) return;
      var d = document.createElement('div');
      d.className = 'ns-sel-mot' + (i === sel.selectedIndex ? ' on' : '') + (op.disabled ? ' tat' : '');
      d.setAttribute('role', 'option');
      d.innerHTML = '<span>' + esc(op.textContent) + '</span>' + (i === sel.selectedIndex ? IC_CHON : '');
      if (!op.disabled) d.addEventListener('click', function () { chonSel(i); });
      ds.appendChild(d);
      hang.push({ el: d, chu: boDau(op.textContent + ' ' + op.value), g: g });
    });
    function loc() {
      var q = boDau(oTim.value).trim();
      var con = {};
      hang.forEach(function (h) { if (!h.nhom) { var ok = !q || h.chu.indexOf(q) !== -1; h.el.style.display = ok ? '' : 'none'; if (ok && h.g) con[h.g.label] = true; } });
      hang.forEach(function (h) { if (h.nhom) h.el.style.display = (!q || con[h.g.label]) ? '' : 'none'; });
      var coHang = hang.some(function (h) { return !h.nhom && h.el.style.display !== 'none'; });
      var trong = ds.querySelector('.ns-sel-trong');
      if (!coHang && !trong) { trong = document.createElement('div'); trong.className = 'ns-sel-trong'; trong.textContent = 'Không có kết quả phù hợp'; ds.appendChild(trong); }
      if (trong) trong.style.display = coHang ? 'none' : '';
    }
    oTim.addEventListener('input', loc);
    oTim.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { dongSel(); sel.focus && sel.focus(); }
      if (e.key === 'Enter') {
        e.preventDefault();
        var dau = hang.find(function (h) { return !h.nhom && h.el.style.display !== 'none' && !h.el.classList.contains('tat'); });
        if (dau) dau.el.click();
      }
    });
    nen.addEventListener('click', function (e) { if (e.target === nen) dongSel(); });
    var x = nen.querySelector('.ns-sel-x'); if (x) x.addEventListener('click', dongSel);
    requestAnimationFrame(function () {
      nen.classList.add('mo');
      var on = ds.querySelector('.ns-sel-mot.on'); if (on) on.scrollIntoView({ block: 'center' });
      if (pc) oTim.focus();
    });
    function chonSel(i) {
      var doi = sel.selectedIndex !== i;
      sel.selectedIndex = i;
      dongSel();
      if (doi) { ban(sel, 'input'); ban(sel, 'change'); }
    }
  }
  function dongSel() {
    var n = document.querySelector('.ns-sel-nen');
    if (n) n.remove();
    selMo = null;
  }
  window.addEventListener('resize', function () { if (selMo && laMayTinh()) dongSel(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && selMo) dongSel(); });

  /* ═════════════════ 2. Ô NGÀY TIẾNG VIỆT ═════════════════ */
  var moTaNgay = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function dinhDangNgay(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : '';
  }
  function ngayVe(inp) {
    var o = inp._nsHien; if (!o) return;
    var v = moTaNgay.get.call(inp);
    var t = dinhDangNgay(v);
    o.textContent = t || 'dd/mm/yyyy';
    o.classList.toggle('trong', !t);
    o.classList.toggle('tat', !!inp.disabled);
  }
  function ngayGan(inp) {
    if (inp._nsNgay || inp.type !== 'date' || inp.hasAttribute('data-ns-thuong') || !inp.parentNode) return;
    if (!hien(inp)) return;                 // đang ẩn → gắn khi hiện (lần quét sau)
    inp._nsNgay = true;
    var csSong = getComputedStyle(inp);
    // Chụp lại kiểu chữ/khoảng đệm TRƯỚC khi đổi (getComputedStyle là đối tượng sống)
    var cs = {};
    ['display', 'position', 'font', 'color', 'paddingLeft', 'borderLeftWidth', 'paddingRight', 'borderRightWidth', 'boxSizing', 'textAlign',
     'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'gridColumn', 'gridRow', 'gridArea', 'alignSelf', 'justifySelf', 'order',
     'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'top', 'left', 'right', 'bottom', 'zIndex'].forEach(function (k) { cs[k] = csSong[k]; });
    var r0 = inp.getBoundingClientRect();
    var cha = inp.parentNode;
    // Thẻ riêng (không phải span) để luật CSS cũ kiểu `.hang > span {…}` không bám vào khung bọc
    var w = document.createElement('ns-ngay');
    w.className = 'ns-ngay';
    // Bọc giữ nguyên chỗ đứng của ô trong bố cục cũ
    w.style.display = (cs.display === 'block' || cs.display === 'flex') ? 'block' : 'inline-block';
    ['flex', 'flexGrow', 'flexShrink', 'flexBasis', 'gridColumn', 'gridRow', 'gridArea', 'alignSelf', 'justifySelf', 'order',
     'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'position', 'top', 'left', 'right', 'bottom', 'zIndex'].forEach(function (k) {
      if (k === 'position' && cs.position === 'static') return;
      try { w.style[k] = cs[k]; } catch (e) {}
    });
    // flex-basis 0 + border-box: ô gốc không co dưới đệm+viền của nó → khung bọc phải giữ đúng mức sàn đó
    if (/^0(px|%)?$/.test(String(cs.flexBasis)) && cs.boxSizing === 'border-box') {
      w.style.flexBasis = (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)) + 'px';
    }
    var chaRong = cha.getBoundingClientRect ? cha.getBoundingClientRect().width : 0;
    var csCha = cha.nodeType === 1 ? getComputedStyle(cha) : null;
    var trongCha = chaRong - (csCha ? (parseFloat(csCha.paddingLeft) + parseFloat(csCha.paddingRight) + parseFloat(csCha.borderLeftWidth) + parseFloat(csCha.borderRightWidth)) : 0);
    var rongDay = Math.abs(r0.width - trongCha) < 1.5 && cs.display !== 'inline-block' && cs.display !== 'inline';
    if (rongDay) w.style.width = '100%';
    else if (inp.style.width) w.style.width = inp.style.width;
    else if (w.style.flexGrow === '0' || w.style.flexGrow === '') w.style.width = r0.width + 'px';
    if (cs.position !== 'static') { inp.style.position = 'static'; }
    cha.insertBefore(w, inp);
    w.appendChild(inp);
    inp.style.margin = '0';
    inp.style.width = '100%';
    inp.classList.add('ns-ngay-o');
    var o = document.createElement('ns-ngay-chu');
    o.className = 'ns-ngay-hien';
    o.setAttribute('aria-hidden', 'true');
    o.style.font = cs.font;
    o.style.color = cs.color;
    o.style.paddingLeft = (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)) + 'px';
    o.style.textAlign = (cs.textAlign === 'center') ? 'center' : 'left';
    if (cs.textAlign === 'center') o.style.paddingRight = o.style.paddingLeft;
    w.appendChild(o);
    inp._nsHien = o;
    // Kiểm lại: bố cục lệch thì gỡ ngay (an toàn tuyệt đối cho màn cũ)
    var r1 = inp.getBoundingClientRect();
    if (Math.abs(r1.width - r0.width) > 2 || Math.abs(r1.height - r0.height) > 2 || Math.abs(r1.left - r0.left) > 2 || Math.abs(r1.top - r0.top) > 2) {
      cha.insertBefore(inp, w); w.remove();
      inp.classList.remove('ns-ngay-o'); inp.style.margin = ''; inp.style.width = ''; inp.style.position = '';
      inp._nsHien = null; inp._nsNgay = 'bo'; inp._nsLech = [r0.left, r0.top, r0.width, r0.height, r1.left, r1.top, r1.width, r1.height].map(Math.round);
      return;
    }
    try {
      Object.defineProperty(inp, 'value', {
        configurable: true,
        get: function () { return moTaNgay.get.call(inp); },
        set: function (v) { moTaNgay.set.call(inp, v); ngayVe(inp); }
      });
      var mtDate = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'valueAsDate');
      if (mtDate) Object.defineProperty(inp, 'valueAsDate', {
        configurable: true,
        get: function () { return mtDate.get.call(inp); },
        set: function (v) { mtDate.set.call(inp, v); ngayVe(inp); }
      });
    } catch (e) {}
    inp.addEventListener('input', function () { ngayVe(inp); });
    inp.addEventListener('change', function () { ngayVe(inp); });
    // Máy tính: bấm chỗ nào trên ô cũng mở lịch (không phải nhắm đúng biểu tượng lịch nhỏ)
    inp.addEventListener('click', function () { try { if (laMayTinh() && inp.showPicker) inp.showPicker(); } catch (e) {} });
    ngayVe(inp);
  }

  /* ═════════════════ QUÉT TRANG (lúc tải + mỗi khi trang vẽ lại) ═════════════════ */
  var hangDoi = new Set(), henQuet = 0;
  function quetMot(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.tagName === 'SELECT') selCapNhat(root);
    else if (root.tagName === 'INPUT' && root.type === 'date') ngayGan(root);
    if (root.querySelectorAll) {
      var s = root.querySelectorAll('select'); for (var i = 0; i < s.length; i++) selCapNhat(s[i]);
      var d = root.querySelectorAll('input[type="date"]'); for (var j = 0; j < d.length; j++) ngayGan(d[j]);
    }
  }
  function xuLyHangDoi() {
    henQuet = 0;
    if (typeof henXetKhoa === 'function') henXetKhoa(40);
    var ds = Array.from(hangDoi); hangDoi.clear();
    ds.forEach(quetMot);
  }
  function datQuet(el) {
    hangDoi.add(el);
    if (!henQuet) henQuet = requestAnimationFrame(xuLyHangDoi);
  }
  var mo = new MutationObserver(function (recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.type === 'childList') {
        var t = r.target;
        if (t.tagName === 'SELECT' || t.tagName === 'OPTGROUP') { datQuet(t.tagName === 'SELECT' ? t : t.parentElement); continue; }
        for (var k = 0; k < r.addedNodes.length; k++) { var n = r.addedNodes[k]; if (n.nodeType === 1 && !(n.classList && (n.classList.contains('ns-sel-nen') || n.classList.contains('ns-ngay-hien') || n.classList.contains('ns-ngay')))) datQuet(n); }
      }
    }
  });
  function batDau() {
    quetMot(document.body);
    mo.observe(document.body, { childList: true, subtree: true });
    // ô ngày nằm trong màn đang ẩn chỉ gắn được khi hiện → quét lại khi chuyển màn
    document.addEventListener('click', function () {
      [40, 400].forEach(function (ms) { setTimeout(function () { datQuet(document.body); }, ms); });
    }, true);
  }
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', batDau); else batDau();
  window.nsQuetThanhPhan = function (el) { quetMot(el || document.body); };
  // Màn mở bằng goToPage mà không có cú bấm (tự chuyển, mở từ thông báo…) → vẫn quét lại ô ngày/ô chọn
  function bocGoToPage() {
    if (typeof window.goToPage !== 'function' || window.goToPage._nsBoc) return;
    var goc = window.goToPage;
    var moi = function () { var r = goc.apply(this, arguments); try { if (window._veLoiTat) window._veLoiTat(); } catch (e) {} [60, 450].forEach(function (ms) { setTimeout(function () { datQuet(document.body); }, ms); }); return r; };
    moi._nsBoc = true;
    window.goToPage = moi;
  }
  bocGoToPage();
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', bocGoToPage);

  /* ═════════════════ 5. EMOJI → ICON NÉT 2px (toàn app, tự động) ═════════════════
     Mọi emoji còn sót trong chữ hiển thị được thay bằng icon nét cùng bộ (stroke 2px, cỡ 1em, theo màu chữ).
     Không đụng ô nhập, ô chọn, mã nguồn chữ trong dữ liệu — chỉ thay lúc hiển thị. */
  var P = {
    canh: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    dung: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
    sai: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    cam: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    ghim: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    mat: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    anMat: '<path d="M3 3l18 18M10.6 5.1A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.8M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    kep: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    gio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    den: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/>',
    cuaHang: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9h18M9 20v-6h6v6"/>',
    vui: '<path d="M12 3l1.9 4.6L19 8.2l-3.8 3.3 1.1 5-4.3-2.7-4.3 2.7 1.1-5L5 8.2l5.1-.6z"/>',
    hop: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    khoa: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    caiDat: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    bang: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/>',
    lich: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    chuong: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    thu: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>',
    tim: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    tuyet: '<path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1 19.1 4.9"/>',
    non: '<path d="M4 15a8 8 0 0 1 16 0"/><path d="M2 15h20v2H2z"/>',
    manHinh: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    nguoi2: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2A5 5 0 0 1 21.5 19"/>',
    thuMuc: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    may: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    nguoi: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    rac: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    chon: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    but: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    toi: '<path d="m9 6 6 6-6 6"/>', lui: '<path d="m15 6-6 6 6 6"/>', len: '<path d="m6 15 6-6 6 6"/>', xuong: '<path d="m6 9 6 6 6-6"/>',
    qua: '<path d="M5 12h14M13 6l6 6-6 6"/>', ve: '<path d="M19 12H5M11 6l-6 6 6 6"/>', tang: '<path d="M12 19V5M6 11l6-6 6 6"/>', giam: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    sapXep: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>', doiCho: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
    taiLai: '<path d="M20 11a8 8 0 1 0-.6 4"/><path d="M20 4v7h-7"/>', hoanTac: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    tin: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>', phat: '<path d="M7 4.5v15l12-7.5z"/>', cong: '<path d="M12 5v14M5 12h14"/>',
    noiTiep: '<path d="M6 5v6a4 4 0 0 0 4 4h9M15 11l4 4-4 4"/>', baCham: '<path d="M12 5h.01M12 12h.01M12 19h.01"/>', cham: '<circle cx="12" cy="12" r="5" fill="currentColor"/>', tai: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'
  };
  // [v19] Một cửa lấy biểu tượng nét 2px: nsIc('chon') → chuỗi <svg>. Cỡ theo chữ (1,15em), màu theo chữ.
  window.nsIc = function (ten, lop) {
    return P[ten] ? '<svg class="ns-ic' + (lop ? ' ' + lop : '') + '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + P[ten] + '</svg>' : '';
  };
  var EMO = {
    '⚠': ['canh', 'var(--cho)'], '✅': ['dung', 'var(--dat)'], '❌': ['sai', 'var(--loi)'], '⛔': ['cam', 'var(--loi)'],
    '📍': ['ghim'], '👁': ['mat'], '🙈': ['anMat'], '📎': ['kep'], '⏳': ['gio'], '⏱': ['gio'], '⏰': ['gio'],
    '💡': ['den'], '🏪': ['cuaHang'], '🎉': ['vui'], '📦': ['hop'], '🔒': ['khoa'], '🔧': ['caiDat'], '⚙': ['caiDat'],
    '📋': ['bang'], '📅': ['lich'], '🔔': ['chuong'], '📭': ['thu'], '🔍': ['tim'], '❄': ['tuyet'], '🧢': ['non'], '🖥': ['manHinh'],
    '🚻': ['nguoi2'], '📁': ['thuMuc'], '📷': ['may'], '👤': ['nguoi'], '🗑': ['rac'],
    '✓': ['chon'], '✔': ['chon'], '✗': ['x'], '✕': ['x'], '✖': ['x'], '✎': ['but'], '✏': ['but'],
    '▸': ['toi'], '›': ['toi'], '‹': ['lui'], '▲': ['len'], '▼': ['xuong'], '▾': ['xuong'], '↕': ['sapXep'], '⇄': ['doiCho'],
    '↻': ['taiLai'], '🔄': ['taiLai'], '↩': ['hoanTac'], 'ℹ': ['tin'], '▶': ['phat'], '⋮': ['baCham'],
    '→': ['qua'], '←': ['ve'], '↑': ['tang'], '↓': ['giam'], '↳': ['noiTiep'], '⏎': ['noiTiep']
  };
  var RE_EMO = new RegExp('(' + Object.keys(EMO).join('|') + ')\uFE0F?', 'g');
  var BO_QUA = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, SELECT: 1, OPTION: 1, TITLE: 1, NOSCRIPT: 1, INPUT: 1 };
  function emoSvg(ch) {
    var m = EMO[ch]; if (!m) return null;
    var sp = document.createElement('span');
    sp.className = 'ns-emo';
    if (m[1]) sp.style.color = m[1];
    sp.setAttribute('aria-hidden', 'true');
    sp.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + P[m[0]] + '</svg>';
    return sp;
  }
  function emoNut(t) {
    var cha = t.parentNode;
    if (!cha || cha.nodeType !== 1 || BO_QUA[cha.nodeName] || cha.namespaceURI === 'http://www.w3.org/2000/svg' || cha.isContentEditable || cha.closest('[data-ns-giu-emoji]')) return;
    var v = t.nodeValue;
    RE_EMO.lastIndex = 0;
    if (!RE_EMO.test(v)) return;
    RE_EMO.lastIndex = 0;
    var frag = document.createDocumentFragment(), cuoi = 0, m;
    while ((m = RE_EMO.exec(v))) {
      if (m.index > cuoi) frag.appendChild(document.createTextNode(v.slice(cuoi, m.index)));
      frag.appendChild(emoSvg(m[1]));
      cuoi = m.index + m[0].length;
    }
    if (cuoi < v.length) frag.appendChild(document.createTextNode(v.slice(cuoi)));
    cha.replaceChild(frag, t);
  }
  function emoQuet(n) {
    if (!n) return;
    if (n.nodeType === 3) { emoNut(n); return; }
    if (n.nodeType !== 1 || BO_QUA[n.nodeName]) return;
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null), ds = [], t;
    while ((t = w.nextNode())) { if (RE_EMO.test(t.nodeValue)) ds.push(t); RE_EMO.lastIndex = 0; }
    ds.forEach(emoNut);
  }
  var moEmo = new MutationObserver(function (recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.type === 'characterData') emoNut(r.target);
      else for (var k = 0; k < r.addedNodes.length; k++) emoQuet(r.addedNodes[k]);
    }
  });
  function batDauEmo() { emoQuet(document.body); moEmo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', batDauEmo); else batDauEmo();

  /* ═════════════════ 6. CHẶN CUỘN NỀN KHI MỞ CỬA SỔ NỔI ═════════════════
     Bản rà soát 21/12: "Khi mở popup thì chặn scroll ở nền". Nhận biết chung cho MỌI cửa sổ (kể cả cửa sổ dựng bằng mã):
     phần tử position:fixed phủ kín màn hình nằm ở giữa màn → khóa cuộn trang nền; đóng cửa sổ → mở lại. */
  function coLopPhu() {
    var w = window.innerWidth, h = window.innerHeight;
    var diem = [[w / 2, h / 2], [w / 2, h * 0.2], [w / 2, h * 0.8]];
    for (var k = 0; k < diem.length; k++) {
      var el = document.elementFromPoint(diem[k][0], diem[k][1]);
      while (el && el !== document.body && el !== document.documentElement) {
        var cs = getComputedStyle(el);
        if (cs.position === 'fixed') {
          var r = el.getBoundingClientRect();
          if (r.width >= w - 2 && r.height >= h - 2 && r.top <= 1 && r.left <= 1) return true;
        }
        el = el.parentElement;
      }
    }
    return false;
  }
  var henKhoa = 0, nhipKhoa = 0;
  function xetKhoa() {
    henKhoa = 0;
    var khoa = coLopPhu();
    document.documentElement.classList.toggle('ns-khoa-cuon', khoa);
    if (khoa && !nhipKhoa) nhipKhoa = setInterval(function () { if (!coLopPhu()) { document.documentElement.classList.remove('ns-khoa-cuon'); clearInterval(nhipKhoa); nhipKhoa = 0; } }, 600);
    if (!khoa && nhipKhoa) { clearInterval(nhipKhoa); nhipKhoa = 0; }
  }
  function henXetKhoa(ms) { clearTimeout(henKhoa); henKhoa = setTimeout(xetKhoa, ms || 30); }
  window.nsXetKhoaCuon = xetKhoa;
  document.addEventListener('click', function () { henXetKhoa(60); setTimeout(xetKhoa, 450); }, true);
  document.addEventListener('touchstart', function () { if (!document.documentElement.classList.contains('ns-khoa-cuon')) xetKhoa(); }, { passive: true, capture: true });
  document.addEventListener('wheel', function () { if (!document.documentElement.classList.contains('ns-khoa-cuon')) xetKhoa(); }, { passive: true, capture: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') henXetKhoa(80); }, true);

  /* ═════════════════ 3. BỘ XEM ẢNH CHUNG ═════════════════ */
  // nsXemAnh(['url1','url2'] | [{src, goc, ten}], viTri)
  // Link Google Drive (ảnh cũ thời Apps Script) → link ảnh xem trực tiếp; link gốc vẫn dùng cho nút tải
  function anhTrucTiep(u) {
    var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/.exec(String(u || ''));
    return m ? ('https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w2000') : u;
  }
  function xemAnh(ds, viTri) {
    if (!ds) return;
    if (!Array.isArray(ds)) ds = [ds];
    ds = ds.map(function (a) { return typeof a === 'string' ? { src: a } : a; }).filter(function (a) { return a && a.src; })
           .map(function (a) { var src = anhTrucTiep(a.src); return { src: src, goc: a.goc || a.src, ten: a.ten }; });
    if (!ds.length) return;
    var i = Math.max(0, Math.min(ds.length - 1, viTri | 0));
    var cu = document.querySelector('.ns-xa'); if (cu) cu.remove();
    var n = document.createElement('div');
    n.className = 'ns-xa';
    n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true');
    n.innerHTML =
      '<div class="ns-xa-dau"><span class="ns-xa-dem"></span><span class="ns-xa-ten"></span>' +
        '<a class="ns-xa-nut ns-xa-tai" target="_blank" rel="noopener" download aria-label="Tải ảnh gốc">' + IC_TAI + '</a>' +
        '<button type="button" class="ns-xa-nut ns-xa-x" aria-label="Đóng">' + IC_X + '</button></div>' +
      '<div class="ns-xa-khung"><img class="ns-xa-anh" alt="" draggable="false">' +
        '<div class="ns-xa-hong"><span>Không xem trước được ảnh này.</span><a class="ns-nut-chinh" target="_blank" rel="noopener">Mở ảnh gốc</a></div></div>' +
      '<button type="button" class="ns-xa-chuyen trai" aria-label="Ảnh trước">' + IC_TRAI + '</button>' +
      '<button type="button" class="ns-xa-chuyen phai" aria-label="Ảnh sau">' + IC_PHAI + '</button>';
    document.body.appendChild(n);
    var img = n.querySelector('.ns-xa-anh'), khung = n.querySelector('.ns-xa-khung');
    var tl = 1, dx = 0, dy = 0;
    function apDung(muot) { img.style.transition = muot ? 'transform .2s ease' : 'none'; img.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + tl + ')'; }
    function ve() {
      var a = ds[i];
      tl = 1; dx = 0; dy = 0; apDung(false);
      n.classList.remove('hong');
      n.querySelector('.ns-xa-hong a').href = a.goc || a.src;
      img.onerror = function () { n.classList.add('hong'); };
      img.src = a.src;
      n.querySelector('.ns-xa-dem').textContent = ds.length > 1 ? (i + 1) + ' / ' + ds.length : '';
      n.querySelector('.ns-xa-ten').textContent = a.ten || '';
      var tai = n.querySelector('.ns-xa-tai'); tai.href = a.goc || a.src;
      n.querySelector('.ns-xa-chuyen.trai').style.display = (ds.length > 1 && i > 0) ? '' : 'none';
      n.querySelector('.ns-xa-chuyen.phai').style.display = (ds.length > 1 && i < ds.length - 1) ? '' : 'none';
    }
    function sang(b) { var j = i + b; if (j < 0 || j >= ds.length) return; i = j; ve(); }
    function dong() { n.remove(); document.removeEventListener('keydown', phim); }
    function phim(e) { if (e.key === 'Escape') dong(); else if (e.key === 'ArrowLeft') sang(-1); else if (e.key === 'ArrowRight') sang(1); }
    document.addEventListener('keydown', phim);
    n.querySelector('.ns-xa-x').addEventListener('click', dong);
    n.querySelector('.ns-xa-chuyen.trai').addEventListener('click', function () { sang(-1); });
    n.querySelector('.ns-xa-chuyen.phai').addEventListener('click', function () { sang(1); });
    khung.addEventListener('click', function (e) { if (e.target === khung && tl === 1) dong(); });
    // Chạm: vuốt ngang đổi ảnh · chụm 2 ngón phóng to · kéo khi đang phóng · chạm đúp phóng/thu
    var bd = null, kc0 = 0, tl0 = 1, lanCham = 0;
    function kc(t) { var a = t[0], b = t[1]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    khung.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) { kc0 = kc(e.touches); tl0 = tl; bd = null; }
      else if (e.touches.length === 1) {
        var t = e.touches[0]; bd = { x: t.clientX, y: t.clientY, dx: dx, dy: dy, t: Date.now() };
        var bay = Date.now();
        if (bay - lanCham < 300) { tl = tl > 1 ? 1 : 2.5; if (tl === 1) { dx = 0; dy = 0; } apDung(true); lanCham = 0; bd = null; e.preventDefault(); return; }
        lanCham = bay;
      }
    }, { passive: false });
    khung.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && kc0) { e.preventDefault(); tl = Math.max(1, Math.min(5, tl0 * kc(e.touches) / kc0)); if (tl === 1) { dx = 0; dy = 0; } apDung(false); }
      else if (e.touches.length === 1 && bd) {
        e.preventDefault();
        var t = e.touches[0];
        if (tl > 1) { dx = bd.dx + (t.clientX - bd.x); dy = bd.dy + (t.clientY - bd.y); apDung(false); }
        else { dx = t.clientX - bd.x; apDung(false); }
      }
    }, { passive: false });
    khung.addEventListener('touchend', function (e) {
      if (e.touches.length) return;
      kc0 = 0;
      if (bd && tl === 1) {
        var keo = dx;
        dx = 0; apDung(true);
        if (Math.abs(keo) > 60) sang(keo < 0 ? 1 : -1);
      }
      bd = null;
    });
    // Máy tính: lăn chuột để phóng to
    khung.addEventListener('wheel', function (e) { e.preventDefault(); tl = Math.max(1, Math.min(5, tl * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); if (tl === 1) { dx = 0; dy = 0; } apDung(false); }, { passive: false });
    ve();
    requestAnimationFrame(function () { n.classList.add('mo'); });
  }
  window.nsXemAnh = xemAnh;
  window.nsMoAnh = function (url) { xemAnh([url], 0); };

  /* ═════════════════ 4. BÁO LỖI 3 MỨC ═════════════════ */
  // Mức 1 — lỗi thoáng qua: showToast(msg,'warn') (đã có sẵn).
  // Mức 2 — màn/khối không tải được: khung lỗi tại chỗ + nút Thử lại.
  window.nsLoiHtml = function (chiTiet, thuLaiJs) {
    var ct = String(chiTiet || '').replace(/^(Lỗi tải|Không tải được)[^:.]*[:.]?\s*/i, '').trim();
    var bam = thuLaiJs || 'nsThuLaiTrang()';
    return '<div class="ns-loi-tc" role="alert">' + IC_LOI +
      '<div class="ns-loi-tc-chu"><b>Không tải được dữ liệu</b>' + (ct ? '<span>' + esc(ct) + '</span>' : '<span>Kiểm tra mạng rồi bấm Thử lại.</span>') + '</div>' +
      '<button type="button" class="ns-loi-tc-nut" onclick="' + esc(bam) + '">Thử lại</button></div>';
  };
  window.nsThuLaiTrang = function () {
    try { if (typeof goToPage === 'function' && typeof currentPage !== 'undefined' && currentPage) { goToPage(currentPage); return; } } catch (e) {}
    location.reload();
  };
  // [v19] HỘP HỎI CHỮ (thay prompt của trình duyệt). Trả Promise: chuỗi đã gõ, hoặc null khi bấm Hủy/nền/Esc — đúng như prompt().
  // nsHoiChu({tieuDe, moTa, macDinh, nut, nutHuy, goiY, batBuoc, nhieuDong, nguy})
  window.nsHoiChu = function (o) {
    o = o || {};
    return new Promise(function (xong) {
      var n = document.createElement('div');
      n.className = 'nsh-nen ns-hoi-chu';
      var nhan = esc(o.tieuDe || 'Nhập nội dung');
      n.innerHTML = '<div class="nsh-hop" role="dialog" aria-modal="true" aria-label="' + nhan + '">' +
        '<div class="nsh-hop-dau"><h3>' + nhan + '</h3><button type="button" class="nsh-icon" data-dong aria-label="Đóng">' + IC_X + '</button></div>' +
        '<div class="nsh-hop-than">' + (o.moTa ? '<p class="ns-hoi-mo">' + esc(o.moTa) + '</p>' : '') +
          (o.nhieuDong ? '<textarea class="nsh-o" rows="4"></textarea>' : '<input class="nsh-o" type="text" autocomplete="off" enterkeyhint="done">') + '</div>' +
        '<div class="nsh-hop-chan"><button type="button" class="nsh-nut phu" data-dong>' + esc(o.nutHuy || 'Hủy') + '</button>' +
          '<button type="button" class="nsh-nut' + (o.nguy ? ' nguy' : '') + '" data-ok>' + esc(o.nut || 'Lưu') + '</button></div></div>';
      var inp = n.querySelector('.nsh-o'), ok = n.querySelector('[data-ok]');
      inp.setAttribute('aria-label', o.tieuDe || 'Nhập nội dung');
      inp.placeholder = o.goiY || '';
      inp.value = o.macDinh == null ? '' : String(o.macDinh);
      function xet() { ok.disabled = !!o.batBuoc && !inp.value.trim(); }
      function dong(v) { document.removeEventListener('keydown', phim, true); n.remove(); henXetKhoa(30); xong(v); }
      function phim(e) {
        if (e.key === 'Escape') { e.stopPropagation(); dong(null); }
        else if (e.key === 'Enter' && !o.nhieuDong && !e.isComposing && e.target === inp && !ok.disabled) { e.preventDefault(); dong(inp.value); }
      }
      inp.addEventListener('input', xet); xet();
      ok.addEventListener('click', function () { dong(inp.value); });
      n.addEventListener('click', function (e) { if (e.target === n || e.target.closest('[data-dong]')) dong(null); });
      document.addEventListener('keydown', phim, true);
      document.body.appendChild(n);
      inp.focus(); if (!o.nhieuDong) inp.select();
    });
  };
  // Mức 3 — lỗi chặn thao tác: cửa sổ nổi (điện thoại trượt từ dưới lên, máy tính giữa màn hình)
  window.nsHopLoi = function (tieuDe, noiDung, tuyChon) {
    tuyChon = tuyChon || {};
    var cu = document.querySelector('.ns-hop-loi-nen'); if (cu) cu.remove();
    var n = document.createElement('div');
    n.className = 'ns-hop-loi-nen';
    n.innerHTML = '<div class="ns-hop-loi" role="alertdialog" aria-modal="true">' +
      '<div class="ns-hop-loi-ic">' + IC_LOI + '</div>' +
      '<div class="ns-hop-loi-tieu">' + esc(tieuDe || 'Chưa thực hiện được') + '</div>' +
      '<div class="ns-hop-loi-noi">' + esc(noiDung || '') + '</div>' +
      '<div class="ns-hop-loi-nut">' +
        (tuyChon.thuLai ? '<button type="button" class="ns-nut-phu" data-k="dong">Đóng</button><button type="button" class="ns-nut-chinh" data-k="thu">' + esc(tuyChon.chuThuLai || 'Thử lại') + '</button>'
                        : '<button type="button" class="ns-nut-chinh" data-k="dong">Đã hiểu</button>') +
      '</div></div>';
    document.body.appendChild(n);
    function dong() { n.remove(); }
    n.addEventListener('click', function (e) {
      var k = e.target.closest && e.target.closest('[data-k]');
      if (e.target === n || (k && k.getAttribute('data-k') === 'dong')) { dong(); if (tuyChon.khiDong) try { tuyChon.khiDong(); } catch (x) {} }
      else if (k && k.getAttribute('data-k') === 'thu') { dong(); try { tuyChon.thuLai(); } catch (x) {} }
    });
    requestAnimationFrame(function () { n.classList.add('mo'); });
  };
})();
