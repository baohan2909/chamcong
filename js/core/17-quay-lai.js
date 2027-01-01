/* ============================================================
   17-quay-lai.js — [v19] NÚT LÙI của điện thoại / trình duyệt cho TOÀN app (một cơ chế duy nhất)
   Lùi: đóng hộp nổi đang mở → về tab trước → về trang trước → ở trang đầu thì để trình duyệt xử lý (thoát app).
   - goToPage (js/core/02-system.js) gọi nsGhiTrang() ở cuối. Lần đầu sau khi mở app chỉ ghi đè (replaceState).
     Tự chuyển trang mà không có cú bấm (bị chặn quyền → đẩy về trang khác) cũng ghi đè → không lùi vào vòng lặp.
   - Tab: mọi dải .nsh-tabs trong trang tự được nhớ. Trang tự quản tab khai báo nsTabTrang[trang] = { lay, chon } rồi gọi nsGhiTrang().
   - Hộp không được phép bỏ qua: gắn thuộc tính data-bat-buoc → lùi không đóng.
   - Ở trang đầu (không còn gì phía dưới) lúc mở hộp có thêm 1 mốc 'hop' để nút lùi đóng hộp thay vì thoát app; đóng hộp thì gỡ mốc.
   ============================================================ */
(function () {
  if (!window.history || !history.pushState) return;
  var vt = 0, chong = [], ma = null;            // vị trí đang đứng · ngăn xếp {p: trang, t: tab riêng, tabs: {dải: tên tab}} · chủ phiên
  var hop = false, henDon = 0;                  // đang đứng ở mốc hộp nổi
  var boQua = 0, henBo = 0, cho = false;        // số popstate do chính mình gây ra · có lần ghi trang phải đợi
  var coBam = false, tungBam = false, dangLui = false;
  window.nsTabTrang = window.nsTabTrang || {};

  function phien() { return (typeof SESSION !== 'undefined' && SESSION) ? SESSION : null; }
  function trang() { return typeof currentPage !== 'undefined' ? currentPage : ''; }
  function rieng(p) { return window.nsTabTrang[p] || null; }
  function tabRieng(p) { var r = rieng(p); try { return r ? r.lay() : undefined; } catch (e) { return undefined; } }
  function luu(thay) {
    var c = chong[vt];
    try { history[thay ? 'replaceState' : 'pushState']({ ns: 1, i: vt, p: c.p, t: c.t, ma: ma, hop: hop ? 1 : 0 }, ''); } catch (e) {}
  }
  function them(muc) {                          // sang mốc mới; đang ở mốc hộp thì dùng luôn mốc đó
    if (hop) { hop = false; chong[vt] = muc; luu(true); } else { vt++; chong[vt] = muc; luu(false); }
    chong.length = vt + 1; coBam = false;
  }
  function di(buoc) {                           // tự lùi/tiến, không xử lý như người bấm
    boQua++; clearTimeout(henBo);
    henBo = setTimeout(function () { boQua = 0; ghiNot(); }, 900);
    history.go(buoc);
  }
  function ghiNot() { if (cho) { cho = false; window.nsGhiTrang(); } }

  window.nsGhiTrang = function () {
    var s = phien(), p = trang(); if (!s || !p || dangLui) return;
    if (boQua) { cho = true; return; }
    var muc = { p: p, t: tabRieng(p), tabs: {} };
    if (ma !== s.ma) {                          // vừa mở app / vừa đổi người đăng nhập
      var st = history.state;
      ma = s.ma; hop = false; chong = []; vt = (st && st.ns) ? st.i : 0;
      chong[vt] = muc; coBam = false; luu(true); return;
    }
    var nay = chong[vt];
    if (nay && nay.p === p && nay.t === muc.t) return;
    if (!coBam && !hop) { chong[vt] = muc; luu(true); return; }
    them(muc);
  };

  /* ── Hộp nổi: phần tử position:fixed phủ kín màn hình, đang nằm trên cùng ── */
  function hopTren() {
    var w = window.innerWidth, h = window.innerHeight, dang = document.querySelector('.page.active');
    var d = [[w / 2, h / 2], [w / 2, h * .2], [w / 2, h * .8], [w / 2, 4], [w - 4, h / 2]];
    for (var k = 0; k < d.length; k++) {
      for (var el = document.elementFromPoint(d[k][0], d[k][1]); el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        if (getComputedStyle(el).position !== 'fixed') continue;
        var r = el.getBoundingClientRect();
        if (r.width < w - 2 || r.height < h - 2 || r.top > 1 || r.left > 1) continue;
        if (el.id === 'ns-cho' || el.id === 'login-screen' || (dang && el.contains(dang))) continue;
        return el;
      }
    }
    return null;
  }
  function nutDong(el) {
    var ds = [].filter.call(el.querySelectorAll('button,[role="button"],a'), function (b) { return b.offsetWidth && !b.disabled; });
    var chu = function (b) { return b.textContent.replace(/\s+/g, ' ').trim(); };
    return ds.filter(function (b) { return /^(đóng|thoát|quay lại)/i.test(b.getAttribute('aria-label') || ''); })[0] ||
      ds.filter(function (b) { return /^(đóng|quay lại|hủy|huỷ|để sau|×|✕)$/i.test(chu(b)); })[0] || null;
  }
  function dongHop(el) {
    if (el.id === '_busy' || el.closest('[data-bat-buoc]')) return;
    var xn = document.getElementById('app-confirm');
    if (xn && xn.classList.contains('show')) { appConfirmDo(false); return; }
    var n = nutDong(el);
    (n || el).click();                          // không có nút Đóng → bấm nền
    if (!n && hopTren() === el) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }
  function xet() {
    if (!phien() || boQua || !chong[vt]) return;
    var mo = !!hopTren();
    if (mo) {
      clearTimeout(henDon); henDon = 0;
      if (!hop && vt === 0 && tungBam) { vt = 1; hop = true; chong[1] = { p: trang(), t: chong[0].t, tabs: chong[0].tabs }; luu(false); }
    } else if (hop && !henDon) henDon = setTimeout(function () {
      henDon = 0;
      if (!hop || boQua || hopTren() || !(history.state && history.state.hop)) return;
      hop = false; vt = 0; di(-1);
    }, 250);
  }

  /* ── Tab trong trang ── */
  function cacDai() { var t = document.querySelector('.page.active'); return t ? t.querySelectorAll('.nsh-tabs:not(.ns-tabs-vai)') : []; }
  function tenTab(b) { return b.textContent.replace(/[\d\s]+/g, ' ').trim(); }
  function tabDang(d) { return d.querySelector('.nsh-tab.on,.nsh-tab.active,.nsh-tab[aria-selected="true"]'); }
  function ghiTab(b) {
    var d = b.closest('.nsh-tabs'), k = [].indexOf.call(cacDai(), d); if (k < 0 || rieng(trang())) return;
    var cu = tabDang(d), tenCu = cu && cu !== b ? tenTab(cu) : ''; if (!tenCu) return;
    var vt0 = vt, hop0 = hop, p0 = trang();
    setTimeout(function () {
      var d2 = cacDai()[k], nay = d2 && tabDang(d2), c = chong[vt];
      if (vt !== vt0 || hop !== hop0 || trang() !== p0 || boQua || !c || !nay || tenTab(nay) === tenCu) return;
      if (c.tabs[k] === undefined) c.tabs[k] = tenCu;
      var tabs = Object.assign({}, c.tabs); tabs[k] = tenTab(nay);
      them({ p: p0, t: c.t, tabs: tabs });
    }, 0);
  }
  function datTab(muc, lan) {                   // trả true nếu có đổi tab
    var ds = cacDai(), doi = false, thieu = false;
    Object.keys(muc.tabs || {}).forEach(function (k) {
      var d = ds[k], nay = d && tabDang(d), nut = d && [].filter.call(d.querySelectorAll('.nsh-tab'), function (b) { return tenTab(b) === muc.tabs[k] && b.style.display !== 'none'; })[0];
      if (!nut) { thieu = true; return; }
      if (nut !== nay) { var t = dangLui; dangLui = true; try { nut.click(); } finally { dangLui = t; } doi = true; }
    });
    if (thieu && lan < 3) { var v = vt, p = muc.p; setTimeout(function () { if (vt === v && trang() === p && !coBam) datTab(muc, lan + 1); }, 400); }
    return doi;
  }

  /* ── Người dùng bấm lùi / tiến ── */
  var MO_RIENG = { 'lichhd-ch': 'moLichHD', 'lichhd-ql': 'moLichHDQL', 'muanon': 'moPageMuanon', 'muanon-admin': 'moPageMuanonAdmin' };   // trang nạp dữ liệu ngoài goToPage
  window.addEventListener('popstate', function (e) {
    var st = e.state;
    if (boQua) { boQua--; if (!boQua) { clearTimeout(henBo); ghiNot(); } return; }
    if (!st || !st.ns || !phien() || ma === null) return;
    var d = st.i - vt; if (!d) return;
    if (st.ma !== ma) { if (d < 0) history.back(); return; }     // mốc của người đăng nhập trước → bỏ qua
    if (d < 0) {
      var h = hopTren();
      if (h) {
        dangLui = true; try { dongHop(h); } finally { dangLui = false; }
        if (trang() !== chong[vt].p) { hop = false; vt = st.i; chong[vt] = { p: trang(), t: tabRieng(trang()), tabs: {} }; luu(true); return; }
        if (hop && !hopTren()) { hop = false; vt = st.i; return; }
        di(-d); setTimeout(xet, 300); setTimeout(xet, 700); return;   // vẫn ở trang cũ → trả lại đúng mốc (hộp đóng có hiệu ứng: gỡ mốc ngay sau đó)
      }
      if (hop) { hop = false; vt = st.i; history.back(); return; }   // hộp vừa tự đóng, mốc chưa kịp gỡ
    }
    var cu = chong[vt] || { p: trang() }, daBiet = !!chong[st.i], muc = chong[st.i] || { p: st.p, t: st.t, tabs: {} }, doi = false, r = rieng(muc.p);
    dangLui = true;
    try {
      if (muc.p !== trang()) {
        doi = true;
        if (r && muc.t !== undefined) r.chon(muc.t, false);
        var mo = !daBiet && MO_RIENG[muc.p] && window[MO_RIENG[muc.p]];
        if (mo) mo(); else goToPage(muc.p);
      } else if (r && muc.t !== undefined && r.lay() !== muc.t) { doi = true; r.chon(muc.t, true); }
    } catch (x) { console.error('[lui]', x); } finally { dangLui = false; }
    if (cu.p === 'tn' && muc.p !== 'tn' && trang() === 'tn') { di(-d); return; }   // phiếu TN chưa xác nhận → ở lại
    vt = st.i; chong[vt] = muc; coBam = false;
    if (trang() !== muc.p) { chong[vt] = { p: trang(), t: tabRieng(trang()), tabs: {} }; luu(true); return; }   // trang tự đẩy sang trang khác
    if (datTab(muc, doi ? 0 : 3)) doi = true;
    if (!doi && d < 0) history.back();                          // mốc trùng, không có gì thay đổi → lùi tiếp
  });

  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return;
    coBam = tungBam = true;
    var b = e.target.closest && e.target.closest('.page.active .nsh-tabs:not(.ns-tabs-vai) .nsh-tab');
    if (b && !boQua) ghiTab(b);
    setTimeout(xet, 90); setTimeout(xet, 500);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.isTrusted) coBam = tungBam = true; }, true);
  setInterval(function () { if (!document.hidden && (hop || vt === 0)) xet(); }, 1000);
})();
