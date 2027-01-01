// ════════════════════════════════════════════════════════════════════════
//  [v18.252] CHIA SẺ BÁN HÀNG — phía NHÂN VIÊN
//  Nhân viên làm ca hôm qua tại cửa hàng được ban quản lý chọn → trò chuyện với trợ lý AI:
//  câu hỏi hiện bên trên, bấm micro trả lời bên dưới. Máy VỪA ghi âm (bản lưu) VỪA chuyển giọng
//  nói thành chữ (Web Speech vi-VN). Câu cuối → trợ lý AI soạn bản báo cáo cho nhân viên xem → Gửi.
//  - Nhận chữ: chuyển nguyên logic đã kiểm chứng trên iPhone của app Hàng hóa (src/lib/sttGiong.js):
//      iPhone KHÔNG gọi stop()/abort() (lỗi WebKit 321436 làm "điếc" các phiên sau), dùng lại phiên còn sống,
//      mở phiên mới (sau lần đầu) thì đọc 1 câu mồi trước, 8 giây không ra chữ → gợi ý micro trên bàn phím.
//  - Ghi âm: MediaRecorder (iPhone chỉ ghi audio/mp4), getUserMedia gọi NGAY trong lúc bấm; mỗi lượt nói 1 tệp,
//      tải lên ngay qua Edge "chia-se" (kho riêng tư); mất mạng → hàng đợi IndexedDB tự gửi lại.
//  - Nháp chữ: localStorage theo đợt + fn_cs_luu sau mỗi câu.
//  Hàm toàn cục: csKhoiDong() · csSauChamCong(loai) · csInitPage() · CS.moTroChuyen(dot, {xemThu})
//  Hợp đồng dữ liệu: RPC fn_cs_* + Edge chia-se (viec tai | ai).
// ════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var CS = window.CS = window.CS || {};

  // ── Câu chữ đã chốt ───────────────────────────────────────────────────
  var LOI_TRAN_AN = 'Mình nói chuyện vui vẻ, thoải mái thôi, em không cần hồi hộp gì cả. Cứ kể tự nhiên như đang tâm sự, nói thật là được, không cần chọn câu chữ, kể càng nhiều càng tốt nha. Trợ lý AI sẽ giúp em biên tập lại thành bản báo cáo gọn gàng, chỉn chu trước khi gửi.';
  // [v18.259] câu trả lời cụt (dưới 8 chữ) → nhắc kể thêm 1 lần, xoay vòng 3 lời; không gợi ý lý do
  var LOI_NHAC_KE = [
    'Em kể thêm chút nữa nha, kể càng cụ thể thì ban quản lý càng dễ hỗ trợ cửa hàng mình nè.',
    'Hay quá! Em kể rõ hơn chút nữa nha, chuyện đó diễn ra thế nào?',
    'Em nói thêm một chút nha, ví dụ lúc nào, khách nào, chuyện gì.'
  ];
  var NGUONG_KE = 8;
  function demChu(t) { t = String(t || '').trim(); return t ? t.split(/\s+/).length : 0; }
  var NHOM_TOT = { cao_db: 1, gio_cong: 1, cao: 1 };
  // nhãn hiển thị cho NHÂN VIÊN: [v19] mọi nhóm dùng CHUNG một nhãn → không lộ cửa hàng thuộc nhóm nào
  var NHAN = {
    cao_db: { chu: 'Cửa hàng đặc biệt', lop: 'teal' },
    gio_cong: { chu: 'Cửa hàng đặc biệt', lop: 'teal' },
    cao: { chu: 'Cửa hàng đặc biệt', lop: 'teal' },
    thap_db: { chu: 'Cửa hàng đặc biệt', lop: 'teal' },
    thap: { chu: 'Cửa hàng đặc biệt', lop: 'teal' },
    them: { chu: 'Cửa hàng đặc biệt', lop: 'teal' },
    tu_do: { chu: 'Góp ý tự do', lop: 'teal' }   // [v18.263] bộ câu hỏi chuẩn, ai cũng gửi được
  };
  var YEU = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  var GIAM = false; try { GIAM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  // ── Tiện ích ──────────────────────────────────────────────────────────
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ddmm(d) { var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] : ''; }
  function gioPhut(ts) { if (!ts) return ''; var d = new Date(ts); if (isNaN(d)) return ''; var p = function (n) { return String(n).padStart(2, '0'); }; return p(d.getHours()) + ':' + p(d.getMinutes()); }
  function ngayGio(ts) { if (!ts) return ''; var d = new Date(ts); if (isNaN(d)) return ''; var p = function (n) { return String(n).padStart(2, '0'); }; return p(d.getHours()) + ':' + p(d.getMinutes()) + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1); }
  function dongHo(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function maMoi() { var a = ''; try { var b = new Uint8Array(8); crypto.getRandomValues(b); b.forEach(function (x) { a += x.toString(16).padStart(2, '0'); }); } catch (e) { a = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); } return a.slice(0, 16); }
  function maToi() { return (typeof SESSION !== 'undefined' && SESSION && SESSION.ma) ? String(SESSION.ma).toUpperCase() : ''; }
  function phien() { return (typeof SESSION !== 'undefined' && SESSION && SESSION.phien) ? SESSION.phien : ''; }
  function laCuaHang() { return (typeof SESSION !== 'undefined' && SESSION && String(SESSION.vaiTro || '').toUpperCase() === 'CUA_HANG'); }
  function nhan(nhom) { return NHAN[nhom] || NHAN.them; }
  function laTot(nhom) { return !!NHOM_TOT[nhom]; }
  function loiChu(e) { var m = (e && (e.message || e.loi || e.error_description)) || String(e || ''); return m.replace(/^Error:\s*/, '').slice(0, 220) || 'Lỗi không rõ'; }
  function laIOS() { return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function xetKhoa() { try { if (typeof window.nsXetKhoaCuon === 'function') { window.nsXetKhoaCuon(); setTimeout(window.nsXetKhoaCuon, 260); } } catch (e) {} }
  function loiToast(m) { try { if (typeof showToast === 'function') showToast(m, 'err'); } catch (e) {} }
  function loiChao() {
    if (laCuaHang()) return 'Chào cả nhà';
    var dx = ''; try { dx = (typeof dxLay === 'function' ? dxLay() : '') || ''; } catch (e) {}
    var ten = String((SESSION && SESSION.ten) || '').trim().split(/\s+/).pop() || '';
    return ten ? ('Chào em ' + ten) : 'Chào em';
  }
  var fnUrl = function () { return SUPABASE_URL + '/functions/v1/chia-se'; };
  // chẩn đoán micro trên máy thật: gửi máy chủ ghi nhật ký (không chặn, không ảnh hưởng)
  var _nkDem = 0;
  function nhatKy(buoc, o) {
    try {
      if (++_nkDem > 60) return;
      var d = { buoc: buoc, luc: new Date().toISOString(), ios: laIOS(), pwa: !!(window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)), ua: navigator.userAgent.slice(0, 160) };
      for (var k in (o || {})) d[k] = o[k];
      fetch(fnUrl(), { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify({ viec: 'nhat_ky', ma: maToi() || 'KHACH', du_lieu: d }) }).catch(function () {});
    } catch (e) {}
  }
  function dauGui(json) {
    var h = { apikey: SUPABASE_KEY };
    if (json) h['Content-Type'] = 'application/json';
    var t = phien(); if (t) h['x-phien'] = t;
    return h;
  }

  async function rpc(fn, args) {
    var r = await supa.rpc(fn, args);
    if (r.error) throw new Error(r.error.message || 'Lỗi máy chủ');
    var d = r.data;
    if (d && d.ok === false) throw new Error(d.loi || 'Máy chủ từ chối');
    return d;
  }

  // ── Biểu tượng nét ────────────────────────────────────────────────────
  var IC = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>',
    dung: '<svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor"/></svg>',
    dong: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    phai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    phim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7 14h10"/></svg>',
    lai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    sua: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    sao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L2.9 9.4l6.3-.9z"/></svg>',
    ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
    gui: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>',
    tich: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    loa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
    may: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 1 0-1-8.9A6 6 0 1 0 6 16"/><path d="M12 13v8M9 18l3 3 3-3"/></svg>',
    cua: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8"/></svg>',
    lich: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
    hotro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>',
    trai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
  };

  // ════════════════════════════════════════════════════════════════════
  //  NHẬN GIỌNG NÓI (Web Speech vi-VN) — chuyển từ app Hàng hóa src/lib/sttGiong.js
  // ════════════════════════════════════════════════════════════════════
  function chuan(x) { return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function ghep(a, b) {
    a = String(a || '').trim(); b = String(b || '').trim();
    if (!a) return b; if (!b) return a;
    var A = chuan(a), B = chuan(b);
    if (B.indexOf(A) === 0) return b;
    if (B.length >= 6 && A.slice(-B.length) === B) return a;
    return a + ' ' + b;
  }
  function ghepDs(ds) { return ds.reduce(function (s, t) { return ghep(s, t); }, ''); }
  function sauMoc(all, moc) {
    all = String(all || '').trim(); moc = String(moc || '').trim();
    if (!moc) return all;
    if (all.indexOf(moc) === 0) return all.slice(moc.length).trim();
    var a = all.split(/\s+/), b = moc.split(/\s+/), k = 0;
    while (k < a.length && k < b.length && chuan(a[k]) === chuan(b[k])) k++;
    return a.slice(k).join(' ');
  }
  var LOI_DUNG = {
    'not-allowed': 'Chưa cho phép dùng micro, em bật quyền micro cho trang này rồi bấm lại',
    'service-not-allowed': 'Máy chưa bật Đọc chính tả (Cài đặt › Cài đặt chung › Bàn phím › Bật Đọc chính tả), hoặc dùng nút micro trên bàn phím',
    'audio-capture': 'Không mở được micro, có ứng dụng khác đang dùng micro?',
    'language-not-supported': 'Máy chưa hỗ trợ nhận giọng nói tiếng Việt'
  };
  var IM_TOI_DA = 30000, NOI_TOI_DA = 15 * 60000, CHO_CHU = 8000;
  function docMoi(cb) {
    var S = window.speechSynthesis;
    if (!S || typeof window.SpeechSynthesisUtterance === 'undefined') { cb(); return; }
    var xong = false; var di = function () { if (xong) return; xong = true; setTimeout(cb, 400); };
    try {
      var u = new window.SpeechSynthesisUtterance('Mình đang nghe nhé');
      u.lang = 'vi-VN'; u.rate = 1.05; u.volume = 0.7; u.onend = di; u.onerror = di;
      S.cancel(); S.speak(u); setTimeout(di, 2800);
    } catch (e) { di(); }
  }

  // Một bộ nhận giọng dùng chung cả ứng dụng (iPhone cần nhớ phiên còn sống giữa các lượt / các lần mở)
  var G = (function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var laAndroid = /Android/i.test(navigator.userAgent);
    var ios = laIOS();
    var cb = {};
    var ss = null, song = null, daMo = false;
    var g = { co: !!SR, ios: ios, nghe: false };
    function setNghe(v) { g.nghe = v; try { cb.onNghe && cb.onNghe(v); } catch (e) {} }
    function setCanh(v) { try { cb.onCanh && cb.onCanh(v); } catch (e) {} }
    function datNhap(t, d) { try { cb.datNhap && cb.datNhap(t, d); } catch (e) {} }
    function bao(m) { try { cb.bao && cb.bao(m); } catch (e) {} }
    function viet(s) { var moi = ghep(s.chot, ghep(s.fin, s.tam)); datNhap(s.goc ? (moi ? s.goc + ' ' + moi : s.goc) : moi, s.dich); }
    function ket(s, thongBao) {
      if (s.xong) return; s.xong = true;
      clearTimeout(s.tIm); clearTimeout(s.tDung); clearTimeout(s.tMax); clearTimeout(s.tCho);
      if (!s.ios) { try { s.r && s.r.abort(); } catch (e) {} }   // iPhone: tuyệt đối không cắt phiên
      if (ss === s) { ss = null; setNghe(false); setCanh(null); }
      if (thongBao) bao(thongBao);
    }
    function henIm(s) { clearTimeout(s.tIm); s.tIm = setTimeout(function () { if (ss === s) dung(); }, IM_TOI_DA); }
    function henCho(s, ly) { clearTimeout(s.tCho); s.tCho = setTimeout(function () { if (ss === s && !s.coChu) setCanh(ly || 'khong_chu'); }, CHO_CHU); }
    // Android / máy tính
    function khoi(s) {
      var r;
      try { r = new SR(); } catch (e) { ket(s, 'Không mở được nhận giọng nói trên máy này'); return; }
      s.r = r; s.fin = ''; s.tam = ''; s.batDauCon = Date.now();
      r.lang = 'vi-VN'; r.interimResults = true; r.continuous = !laAndroid; r.maxAlternatives = 1;
      r.onresult = function (ev) {
        if (ss !== s || s.r !== r) return;
        var f = [], t = [];
        for (var i = 0; i < ev.results.length; i++) { var x = ev.results[i]; (x.isFinal ? f : t).push((x[0] && x[0].transcript) || ''); }
        s.fin = ghepDs(f); s.tam = ghepDs(t);
        if (s.fin || s.tam) { s.coChu = true; clearTimeout(s.tCho); setCanh(null); }
        viet(s); henIm(s);
      };
      r.onerror = function (ev) {
        if (ss !== s || s.r !== r) return;
        var e = (ev && ev.error) || '';
        if (LOI_DUNG[e]) { s.giu = false; s.loiDung = LOI_DUNG[e]; }
        if (e === 'network') s.loiMang = (s.loiMang || 0) + 1;
      };
      r.onend = function () {
        if (ss !== s || s.r !== r) return;
        s.chot = ghep(s.chot, ghep(s.fin, s.tam)); s.fin = ''; s.tam = '';
        viet(s);
        s.chetNhanh = Date.now() - s.batDauCon < 1200 ? (s.chetNhanh || 0) + 1 : 0;
        if (s.giu && s.chetNhanh < 4 && (s.loiMang || 0) < 4 && s.lan < 300) {
          s.lan++; setTimeout(function () { if (ss === s && s.giu) khoi(s); }, 120);
        } else {
          ket(s, s.loiDung || (s.chetNhanh >= 4 ? 'Micro ngắt liên tục, em bấm lại hoặc dùng micro trên bàn phím'
            : (s.loiMang || 0) >= 4 ? 'Mạng yếu nên nhận giọng nói dừng, chữ đã nói vẫn được giữ' : null));
        }
      };
      try { r.start(); } catch (e) {
        setTimeout(function () { if (ss === s && s.r === r) { try { r.start(); } catch (e2) { ket(s, 'Micro đang bận, em bấm lại giúp nhé'); } } }, 350);
      }
      henCho(s);
    }
    // iPhone
    function ganIOS(s, p) {
      s.ph = p; s.moc = p.toanBo; s.tam = '';
      if (!p.coKq && Date.now() - p.batDau >= CHO_CHU) setCanh('ket'); else henCho(s);
    }
    function moIOS(s, doc) {
      var mo = function () {
        if (ss !== s || !s.giu) return;
        var r;
        try { r = new SR(); } catch (e) { ket(s, 'Không mở được nhận giọng nói trên máy này'); return; }
        var p = { r: r, toanBo: '', coKq: false, batDau: Date.now(), song: true };
        song = p; daMo = true;
        r.lang = 'vi-VN'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
        r.onresult = function (ev) {
          var ds = [];
          for (var i = 0; i < ev.results.length; i++) ds.push((ev.results[i][0] && ev.results[i][0].transcript) || '');
          p.toanBo = ghepDs(ds); p.coKq = true;
          var t = ss;
          if (!t || t.ph !== p || !t.giu) return;
          t.tam = sauMoc(p.toanBo, t.moc);
          if (t.tam) { t.coChu = true; clearTimeout(t.tCho); setCanh(null); }
          viet(t); henIm(t);
        };
        r.onerror = function (ev) {
          var e = (ev && ev.error) || ''; var t = ss;
          if (t && t.ph === p && LOI_DUNG[e]) { t.giu = false; t.loiDung = LOI_DUNG[e]; }
        };
        r.onend = function () {
          p.song = false; if (song === p) song = null;
          var t = ss;
          if (!t || t.ph !== p) return;
          t.chot = ghep(t.chot, t.tam); t.tam = ''; t.ph = null;
          viet(t);
          if (t.loiDung) { ket(t, t.loiDung); return; }
          t.chetNhanh = Date.now() - p.batDau < 1500 ? (t.chetNhanh || 0) + 1 : 0;
          if (t.giu && t.chetNhanh < 3 && t.lan < 60) { t.lan++; moIOS(t, true); }
          else ket(t, t.chetNhanh >= 3 ? 'Micro ngắt liên tục, em dùng micro trên bàn phím giúp nhé' : null);
        };
        s.ph = p; s.moc = ''; s.tam = '';
        henCho(s);
        try { r.start(); } catch (e) { ket(s, 'Micro đang bận, em chờ chút rồi bấm lại, hoặc dùng micro trên bàn phím'); }
      };
      if (doc) docMoi(mo); else mo();
    }
    function batDau() {
      if (!SR) { bao('Trình duyệt này chưa hỗ trợ nhập giọng nói, em dùng Safari hoặc Chrome bản mới, hoặc micro trên bàn phím'); return; }
      // [v18.262] mỗi phiên nhớ ĐÍCH (câu hỏi) của nó → chữ chốt muộn vẫn vào đúng câu dù đã sang câu kế
      var dich = null; try { dich = cb.layDich ? cb.layDich() : null; } catch (e) {}
      var goc = ''; try { goc = String((cb.layNhap && cb.layNhap(dich)) || '').trim(); } catch (e) {}
      var s = { goc: goc, chot: '', fin: '', tam: '', giu: true, lan: 0, ios: ios, dich: dich };
      ss = s; setNghe(true); setCanh(null);
      henIm(s);
      s.tMax = setTimeout(function () { if (ss === s) dung(); }, NOI_TOI_DA);
      if (!ios) { khoi(s); return; }
      var p = song;
      if (p && p.song) ganIOS(s, p); else moIOS(s, daMo);
    }
    function dung() {
      var s = ss; if (!s) return;
      s.giu = false;
      if (s.ios) { s.chot = ghep(s.chot, ghep(s.fin, s.tam)); s.fin = ''; s.tam = ''; s.ph = null; viet(s); ket(s); return; }
      try { s.r && s.r.stop(); } catch (e) {}
      clearTimeout(s.tDung);
      s.tDung = setTimeout(function () { if (ss !== s) return; s.chot = ghep(s.chot, ghep(s.fin, s.tam)); s.fin = ''; s.tam = ''; viet(s); ket(s); }, 1500);
    }
    function huy() { var s = ss; if (s) { s.giu = false; s.ph = null; ket(s); } }
    g.gan = function (c) { cb = c || {}; };
    // [v18.262] MIC XUYÊN SUỐT: chốt phiên câu hiện tại (giữ chữ đã nghe, kể cả chữ tạm) rồi mở phiên mới cho câu kế.
    //   iPhone: không cắt phiên đang sống — phiên mới bám vào phiên cũ từ mốc hiện tại. boCu = bỏ chữ phiên cũ (Nói lại).
    g.chuyen = function (boCu) {
      var s = ss;
      if (s) {
        s.giu = false;
        if (!boCu) { s.chot = ghep(s.chot, ghep(s.fin, s.tam)); s.fin = ''; s.tam = ''; viet(s); }
        s.ph = null;
        ket(s);
      }
      batDau();
    };
    g.bam = function () { if (ss) dung(); else batDau(); };
    g.dung = dung; g.huy = huy;
    g.dang = function () { return !!ss; };
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && ss) dung(); });
    return g;
  })();
  CS._giong = G;

  // ════════════════════════════════════════════════════════════════════
  //  GHI ÂM (MediaRecorder) + ĐO ÂM LƯỢNG — chuyển từ app Hàng hóa ch/ghiAm.js
  // ════════════════════════════════════════════════════════════════════
  var MIME = ['audio/mp4', 'audio/mp4;codecs=mp4a.40.2', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  function coGhiAm() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && typeof window.MediaRecorder !== 'undefined'; }
  function chonMime() { for (var i = 0; i < MIME.length; i++) { try { if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(MIME[i])) return MIME[i]; } catch (e) {} } return ''; }
  // [v18.262] MỘT LUỒNG MICRO (getUserMedia) giữ suốt cuộc trò chuyện; MỖI CÂU một MediaRecorder riêng (tải lên từng câu như cũ)
  var GA = { st: null, luong: null };
  function gaDonDep(s) {
    try { s.stream && s.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    try { s.ctx && s.ctx.close(); } catch (e) {}
  }
  function gaLuongSong(l) { try { return !!(l && l.stream && l.stream.getAudioTracks().some(function (t) { return t.readyState === 'live'; })); } catch (e) { return false; } }
  GA.moLuong = async function () {
    if (gaLuongSong(GA.luong)) return GA.luong;
    GA.dongLuong();
    var AC = window.AudioContext || window.webkitAudioContext, ctx = null;
    try { ctx = AC ? new AC() : null; if (ctx && ctx.resume) ctx.resume(); } catch (e) { ctx = null; }
    var stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { try { ctx && ctx.close(); } catch (e2) {} throw e; }
    var an = null;
    if (ctx) { try { var src = ctx.createMediaStreamSource(stream); an = ctx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.6; src.connect(an); } catch (e) { an = null; } }
    GA.luong = { stream: stream, ctx: ctx, an: an };
    return GA.luong;
  };
  GA.dongLuong = function () { var l = GA.luong; GA.luong = null; if (l) gaDonDep(l); };
  function gaTaoRec(l) {
    var mime = chonMime(), rec;
    try { rec = new MediaRecorder(l.stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined); }
    catch (e) { rec = new MediaRecorder(l.stream); }
    var s = { rec: rec, chunks: [], t0: Date.now(), mime: rec.mimeType || mime || 'audio/mp4' };
    rec.ondataavailable = function (e) { if (e.data && e.data.size) s.chunks.push(e.data); };
    rec.start(1000);
    return s;
  }
  function gaDungRec(s) {
    return new Promise(function (ok) {
      if (!s) { ok(null); return; }
      var xong = false;
      var ket = function () {
        if (xong) return; xong = true;
        var giay = Math.max(1, Math.round((Date.now() - s.t0) / 1000));
        if (!s.chunks.length) { ok(null); return; }
        var loai = s.chunks[0].type || s.mime;
        ok({ blob: new Blob(s.chunks, { type: loai }), mime: loai, giay: giay });
      };
      if (s.rec.state === 'inactive') { ket(); return; }
      s.rec.onstop = ket;
      try { s.rec.stop(); } catch (e) { ket(); }
      setTimeout(ket, 3000);
    });
  }
  // true nếu đã bắt đầu ghi; ném lỗi nếu bị từ chối quyền micro
  GA.batDau = async function () {
    if (GA.st) return true;
    if (!coGhiAm()) return false;
    var l = await GA.moLuong();
    GA.st = gaTaoRec(l);
    return true;
  };
  // chuyển câu: dừng bản ghi câu cũ + NGAY LẬP TỨC ghi câu mới trên cùng luồng (đồng bộ, trong cùng lần chạm)
  GA.chuyen = function () {
    var cu = GA.st, moi = null;
    if (gaLuongSong(GA.luong)) { try { moi = gaTaoRec(GA.luong); } catch (e) { moi = null; } }
    GA.st = moi;
    return { cu: gaDungRec(cu), coMoi: !!moi };
  };
  GA.dang = function () { return !!GA.st; };
  GA.an = function () { return GA.luong ? GA.luong.an : null; };
  GA.dung = function () { var s = GA.st; GA.st = null; return gaDungRec(s); };
  CS._ghiAm = GA;

  // ════════════════════════════════════════════════════════════════════
  //  HÀNG ĐỢI TẢI GHI ÂM (IndexedDB) — mất mạng vẫn giữ, tự gửi lại
  // ════════════════════════════════════════════════════════════════════
  var HD = { db: null, chay: false, nhip: 0, trang: {} };   // trang[dot+'_'+i] = {cho, xong, loi}
  HD.mo = function () {
    if (HD.db) return Promise.resolve(HD.db);
    return new Promise(function (ok, ko) {
      try {
        var r = indexedDB.open('cs_ghi_am_v1', 1);
        r.onupgradeneeded = function () { try { r.result.createObjectStore('cho', { keyPath: 'k' }); } catch (e) {} };
        r.onsuccess = function () { HD.db = r.result; ok(HD.db); };
        r.onerror = function () { ko(r.error); };
      } catch (e) { ko(e); }
    });
  };
  HD.lam = function (che, fn) {
    return HD.mo().then(function (db) {
      return new Promise(function (ok, ko) {
        var tx = db.transaction('cho', che), st = tx.objectStore('cho'), kq;
        try { kq = fn(st); } catch (e) { ko(e); return; }
        tx.oncomplete = function () { ok(kq && 'result' in kq ? kq.result : undefined); };
        tx.onerror = function () { ko(tx.error); };
      });
    });
  };
  HD.them = function (x) { return HD.lam('readwrite', function (st) { return st.put(x); }); };
  HD.xoa = function (k) { return HD.lam('readwrite', function (st) { return st.delete(k); }); };
  HD.tat = function () { return HD.lam('readonly', function (st) { return st.getAll(); }).then(function (a) { return a || []; }).catch(function () { return []; }); };
  HD.danhDau = function (x, loai) {
    var k = x.dot + '_' + x.i, t = HD.trang[k] || (HD.trang[k] = { cho: 0, xong: 0, loi: 0 });
    if (loai === 'them') t.cho++;
    if (loai === 'xong') { t.cho = Math.max(0, t.cho - 1); t.xong++; }
    if (loai === 'bo') { t.cho = Math.max(0, t.cho - 1); t.loi++; }
    try { CS._capNhatAm && CS._capNhatAm(x.dot, x.i); } catch (e) {}
  };
  async function taiMot(x) {
    var u = fnUrl() + '?viec=tai&dot=' + encodeURIComponent(x.dot) + '&i=' + encodeURIComponent(x.i) + '&ma=' + encodeURIComponent(x.ma) +
      '&giay=' + encodeURIComponent(x.giay || 0) + '&k=' + encodeURIComponent(x.k);
    var h = { apikey: SUPABASE_KEY, 'Content-Type': x.mime || 'audio/mp4' };
    if (x.phien) h['x-phien'] = x.phien;
    var r = await fetch(u, { method: 'POST', headers: h, body: x.blob });
    var j = null; try { j = await r.json(); } catch (e) {}
    if (r.ok && j && j.ok) return { ok: true };
    return { ok: false, vinh_vien: r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429, loi: (j && j.loi) || ('Mã lỗi ' + r.status) };
  }
  HD.day = async function () {
    if (HD.chay) return; HD.chay = true;
    try {
      var ds = await HD.tat();
      for (var n = 0; n < ds.length; n++) {
        var x = ds[n];
        if (navigator.onLine === false) break;
        var kq;
        try { kq = await taiMot(x); } catch (e) { kq = { ok: false, vinh_vien: false, loi: loiChu(e) }; }
        if (kq.ok) { await HD.xoa(x.k).catch(function () {}); HD.danhDau(x, 'xong'); continue; }
        if (kq.vinh_vien) {
          x.lan = (x.lan || 0) + 1;
          if (x.lan >= 3) { await HD.xoa(x.k).catch(function () {}); HD.danhDau(x, 'bo'); console.warn('[Chia sẻ] bỏ tệp ghi âm:', kq.loi); }
          else await HD.them(x).catch(function () {});
          continue;
        }
        break;   // mạng / máy chủ tạm lỗi → thử lại sau
      }
    } finally { HD.chay = false; }
    var con = await HD.tat();
    if (con.length && !HD.nhip) HD.nhip = setInterval(function () { if (!document.hidden) HD.day(); }, 15000);
    if (!con.length && HD.nhip) { clearInterval(HD.nhip); HD.nhip = 0; }
    return con.length;
  };
  window.addEventListener('online', function () { HD.day(); });
  CS._hangDoi = HD;

  // ════════════════════════════════════════════════════════════════════
  //  DỮ LIỆU ĐỢT CỦA TÔI
  // ════════════════════════════════════════════════════════════════════
  CS.ds = null; CS.lucTai = 0;
  CS.taiDs = async function () {
    if (!maToi() || typeof supa === 'undefined' || !supa) return [];
    var d = await rpc('fn_cs_cua_toi', { p_ma: maToi() });
    CS.ds = (d && Array.isArray(d.ds)) ? d.ds : [];
    CS.chu = maToi();   // [v18.263] danh sách của ai — đổi tài khoản thì không dùng lại
    CS.homNay = d && d.hom_nay;
    CS.lucTai = Date.now();
    veHuyHieu();
    return CS.ds;
  };
  function chuaGui() { return (CS.ds || []).filter(function (d) { return d.trang_thai !== 'da_gui'; }); }
  function veHuyHieu() {
    var c = document.getElementById('hub-card-chiase');
    if (!c) { try { if (typeof window.ns18SyncChiaSe === 'function') window.ns18SyncChiaSe(chuaGui().length); } catch (e) {} return; }
    var n = chuaGui().length, b = c.querySelector('.cs-dem');
    try { if (typeof window.ns18SyncChiaSe === 'function') window.ns18SyncChiaSe(n); } catch (e) {}   // [v18.256] chấm đếm thanh dưới
    if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('span'); b.className = 'cs-dem'; c.appendChild(b); }
    b.textContent = String(n);
  }
  function batTinhNang() { try { return typeof _getSetting !== 'function' || _getSetting('chiase.bat', true) !== false; } catch (e) { return true; } }

  // ── Hộp thông báo / nhắc ──────────────────────────────────────────────
  function dongHop() {
    var h = document.getElementById('cs-hop');
    if (!h) return;
    h.classList.remove('hien');
    setTimeout(function () { try { h.remove(); } catch (e) {} xetKhoa(); }, 200);
  }
  function hienHop(dot, kieu) {
    dongHop();
    var tot = laTot(dot.nhom), nhac = kieu === 'nhac';
    var them = chuaGui().length - 1;
    var noi = esc(dot.ten_ch) + ' là cửa hàng đặc biệt của ngày ' + esc(ddmm(dot.ngay)) + '. Em vào mục Chia sẻ bán hàng kể nhanh tình hình bán hàng hôm qua cho ban quản lý nhé. Em cứ nói chuyện bình thường, vui vẻ thoải mái, hệ thống tự ghi nhận và làm báo cáo hoàn chỉnh, không cần trau chuốt câu chữ.';
    var el = document.createElement('div');
    el.id = 'cs-hop';
    el.className = 'cs-hop' + (YEU ? ' cs-yeu' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML =
      '<div class="cs-hop-the">' +
        '<div class="cs-hop-dinh"><div class="cs-hop-vong"><span>' + IC.mic + '</span></div>' +
          '<div class="cs-hop-nhan">' + (nhac ? 'Nhắc nhẹ sau khi vào ca' : 'Chia sẻ bán hàng') + '</div>' +
          '<div class="cs-hop-td">' + (nhac ? 'Em dành 2 phút chia sẻ giúp nhé' : 'Cửa hàng đặc biệt ngày ' + esc(ddmm(dot.ngay))) + '</div>' +
        '</div>' +
        '<div class="cs-hop-ch"><span class="cs-hop-ch-ic">' + IC.cua + '</span><b>' + esc(dot.ten_ch) + '</b></div>' +
        (tot && dot.mo_dau ? '<div class="cs-hop-khen"><span>' + IC.sao + '</span><p>' + esc(dot.mo_dau) + '</p></div>' : '') +
        '<p class="cs-hop-noi">' + noi + '</p>' +
        (them > 0 ? '<p class="cs-hop-phu">Còn ' + them + ' cửa hàng khác đang chờ em chia sẻ.</p>' : '') +
        '<div class="cs-hop-nut">' +
          '<button type="button" class="nsh-nut full" data-cs="ngay">' + IC.mic + '<span>Chia sẻ ngay</span></button>' +
          '<button type="button" class="nsh-nut phu full" data-cs="hieu">' + (nhac ? 'Để sau' : 'Đã hiểu') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('hien'); xetKhoa(); });
    var ghi = function () {
      return rpc('fn_cs_xac_nhan', { p_ma: maToi(), p_dot_id: dot.id, p_loai: nhac ? 'nhac' : 'hieu' })
        .then(function () { if (nhac) dot.nhac_luc = new Date().toISOString(); else dot.hieu_luc = dot.hieu_luc || new Date().toISOString(); })
        .catch(function (e) { console.warn('[Chia sẻ] xác nhận:', e); });
    };
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cs]');
      if (!b) return;
      var v = b.getAttribute('data-cs');
      if (v === 'hieu') { ghi(); dongHop(); return; }
      if (v === 'ngay') {
        ghi();
        if (nhac && !dot.hieu_luc) rpc('fn_cs_xac_nhan', { p_ma: maToi(), p_dot_id: dot.id, p_loai: 'hieu' }).catch(function () {});
        dongHop();
        window._csMoDot = dot.id;
        try { goToPage('chiase'); } catch (e) { CS.moTroChuyen(dot); }
      }
    });
  }

  // ── LINK MỞ THẲNG (gửi kèm Zalo): https://chamcong.nonson.vn/?mo=chiase  (thêm &dot=<id> để mở đúng cửa hàng) ──
  //   đọc ngay lúc tải trang (trước cả đăng nhập) → nhớ vào sessionStorage → xoá tham số khỏi thanh địa chỉ
  //   → khởi động xong (hoặc đăng nhập xong) thì vào thẳng trang Chia sẻ; chỉ có 1 lượt chưa gửi thì mở luôn lượt đó
  var MO_THANG = 'cs_mo_thang';
  (function docLinkMoThang() {
    try {
      var q = new URLSearchParams(location.search || '');
      if (String(q.get('mo') || '').toLowerCase() !== 'chiase') return;
      var o = { dot: Number(q.get('dot') || 0) || 0, luc: Date.now() };
      window._csMoThangNho = o;   // dự phòng khi máy chặn sessionStorage
      try { sessionStorage.setItem(MO_THANG, JSON.stringify(o)); } catch (e) {}
      q.delete('mo'); q.delete('dot');
      var con = q.toString();
      history.replaceState(history.state, '', location.pathname + (con ? '?' + con : '') + location.hash);
    } catch (e) {}
  })();
  function layMoThang(xoa) {
    var o = null;
    try { var s = sessionStorage.getItem(MO_THANG); if (s) o = JSON.parse(s); } catch (e) {}
    if (!o && window._csMoThangNho) o = window._csMoThangNho;
    if (o && o.luc && Date.now() - o.luc > 30 * 60000) o = null;   // mở link quá 30 phút chưa đăng nhập thì thôi
    if (xoa) { try { sessionStorage.removeItem(MO_THANG); } catch (e) {} window._csMoThangNho = null; }
    return o;
  }
  window.csCoMoThang = function () { return !!layMoThang(false); };
  function duocVaoChiaSe() {
    if (!batTinhNang()) return false;
    try { if (typeof HUB_GROUPS === 'object' && HUB_GROUPS.chiase && typeof _hubItemVisible === 'function') return HUB_GROUPS.chiase.items.some(_hubItemVisible); } catch (e) {}
    return true;
  }

  // gọi sau khi vào app (khoiDongApp + 2,6 giây; mở bằng link thì + 0,9 giây)
  window.csKhoiDong = async function () {
    try {
      if (!maToi() || laCuaHang()) return;   // [v18.262] tài khoản cửa hàng dùng chung không có lượt chia sẻ
      var mt = layMoThang(true);
      if (mt && duocVaoChiaSe()) {
        HD.day().catch(function () {});
        if (mt.dot) window._csMoDot = mt.dot; else window._csMoMotCai = true;
        nhatKy('mo_link', { dot: mt.dot || 0 });
        goToPage('chiase');
        return;
      }
      if (!batTinhNang()) return;
      HD.day().catch(function () {});
      var ds = await CS.taiDs();
      var d = ds.filter(function (x) { return x.trang_thai !== 'da_gui' && !x.hieu_luc; })[0];
      if (!d) return;
      var k = 'cs_hop_' + d.id;
      try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
      if (document.getElementById('cs-tc')) return;   // đang trò chuyện rồi
      hienHop(d, 'hieu');
    } catch (e) { console.warn('[Chia sẻ] khởi động:', e); }
  };
  // quay lại app sau ≥ 5 phút → xem có đợt mới không
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !maToi() || !CS.lucTai) return;
    if (Date.now() - CS.lucTai < 5 * 60000) return;
    window.csKhoiDong();
  });

  // gọi sau khi chấm công thành công
  window.csSauChamCong = async function (loai) {
    try {
      if (loai !== 'Vào ca' || !batTinhNang() || !maToi() || laCuaHang()) return;
      var ds = await CS.taiDs();
      var d = ds.filter(function (x) { return x.trang_thai !== 'da_gui' && !x.nhac_luc; })[0];
      if (!d || document.getElementById('cs-tc')) return;
      hienHop(d, 'nhac');
    } catch (e) { console.warn('[Chia sẻ] nhắc sau chấm công:', e); }
  };

  // ════════════════════════════════════════════════════════════════════
  //  TRANG DANH SÁCH
  // ════════════════════════════════════════════════════════════════════
  function root() { return document.getElementById('cs-root'); }
  function laQuanLy() { try { return typeof _hubItemVisible === 'function' && _hubItemVisible({ roles: [], quyen: 'chiase.quanly' }); } catch (e) { return false; } }
  // [v18.263] GÓP Ý TỰ DO (thay Nói thử): bộ câu hỏi chuẩn cho mọi nhân viên — lưu + gửi thật như lượt cửa hàng
  CS.moTuDo = async function () {
    if (CS._dangMoTuDo) return;
    CS._dangMoTuDo = true;
    try {
      var d = await rpc('fn_cs_tu_do', { p_ma: maToi() });
      if (!d || !d.dot) throw new Error((d && d.loi) || 'Chưa mở được, em bấm lại giúp nhé');
      CS.moTroChuyen(d.dot);
    } catch (e) { loiToast(loiChu(e)); }
    CS._dangMoTuDo = false;
  };
  // thẻ lượt chia sẻ
  function theLon(o) {
    return '<article class="nsh-the bam cs-the-lon' + (o.xong ? ' xong' : '') + '"' + (o.id ? ' data-dot="' + o.id + '"' : ' data-tudo="1"') + '>' +
      '<div class="cs-the-dau"><span class="cs-the-ic">' + (o.xong ? IC.tich : IC.mic) + '</span>' +
        '<div class="cs-the-ten"><h3>' + esc(o.td) + '</h3>' + (o.ch ? '<p>' + IC.cua + '<span>' + esc(o.ch) + '</span></p>' : '') + '</div></div>' +
      (o.khen ? '<div class="nsh-bao">' + IC.sao + '<span>' + esc(o.khen) + '</span></div>' : '') +
      '<p class="cs-the-noi">' + esc(o.noi) + '</p>' + (o.phu || '') +
      '<button type="button" class="nsh-nut full' + (o.xong ? ' phu' : '') + '">' + (o.xong ? '' : IC.mic) + '<span>' + esc(o.nut) + '</span></button>' +
    '</article>';
  }
  function dongQl(thuoc, ic, ten, mo) {
    return '<button type="button" class="nsh-dong" ' + thuoc + '><span class="nsh-dong-ic">' + ic + '</span><span class="nsh-dong-chu"><b>' + ten + '</b>' + (mo ? '<span>' + mo + '</span>' : '') + '</span>' + MUI + '</button>';
  }
  var MUI = '<svg class="nsh-mui" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  // [v18.262] QUẢN LÝ TRẢ LỜI THỬ BỘ CÂU THẬT: mở lượt đang mở mới nhất ở chế độ xem thử — câu hỏi thật + AI thật,
  //   KHÔNG lưu nháp (luuMay/henLuu bỏ qua xemThu), KHÔNG tải ghi âm (luuGhi bỏ qua xemThu), KHÔNG gửi (gui bỏ qua xemThu).
  CS.traLoiThuThat = async function () {
    try {
      var hq = new Date(Date.now() + 7 * 3600000 - 86400000).toISOString().slice(0, 10);
      var d = await rpc('fn_cs_admin_ds', { p_ma: maToi(), p_ngay: hq });
      var ds = (d && Array.isArray(d.ds)) ? d.ds : [];
      var mo = function (a) { return (a || []).filter(function (z) { return z.bat !== false && Array.isArray(z.cau) && z.cau.length; }); };
      if (!mo(ds).length && d && Array.isArray(d.ngay_co) && d.ngay_co.length) {
        var nc = String(d.ngay_co[0]);
        if (nc && nc !== hq) { var d2 = await rpc('fn_cs_admin_ds', { p_ma: maToi(), p_ngay: nc }); ds = (d2 && Array.isArray(d2.ds)) ? d2.ds : []; }
      }
      var x = mo(ds)[0];
      if (!x) { loiToast('Chưa có lượt chia sẻ nào đang mở để trả lời thử'); return; }
      CS.moTroChuyen({
        id: x.id, ngay: x.ngay, han: x.han || null, ma_ch: x.ma_ch, ten_ch: x.ten_ch, nhom: x.nhom, nhom_ten: x.nhom_ten || '',
        so_lieu: x.so_lieu || {}, cau: x.cau, mo_dau: x.mo_dau || '', trang_thai: 'chua', tra_loi: null, so_am: 0, hieu_luc: null, nhac_luc: null
      }, { xemThu: true });
    } catch (e) { loiToast('Chưa mở được lượt trả lời thử: ' + loiChu(e)); }
  };
  function veTrang(trangThai, loi) {
    var r = root(); if (!r) return;
    var ds = CS.ds || [];
    var ql = laQuanLy();
    var html = '<div class="nsh-dau"><div class="nsh-dau-ten">Chia sẻ bán hàng</div><div class="nsh-dau-mo">Kể nhanh tình hình bán hàng</div></div>' +
      '<div class="cs-trang' + (ql ? ' co-ql' : '') + '">' +
      (ql ? '<div class="nsh-ds cs-ql">' + dongQl('data-ql="1"', IC.cua, 'Quản lý chia sẻ', 'Lấy cửa hàng đặc biệt · gửi thông báo · xem báo cáo') +
        dongQl('data-docbc="1"', IC.ai, 'Đọc báo cáo tổng hợp', '') + dongQl('data-thu-that="1"', IC.mic, 'Trả lời thử như nhân viên', '') + '</div>' : '') +
      '<div class="cs-ds">';
    if (trangThai === 'tai') {
      html += '<div class="nsh-the cs-the-cho" role="status" aria-label="Đang tải"><i></i><i></i><i></i><i></i></div>';
    } else if (loi) {
      html += (typeof nsLoiHtml === 'function') ? nsLoiHtml(loi, 'csInitPage()') : '<div class="nsh-trong">' + esc(loi) + '</div>';
    } else if (!ds.length) {
      html += theLon({ nhan: 'Chia sẻ bán hàng', td: 'Em muốn kể gì cho ban quản lý nè?',
        noi: 'Chuyện bán hàng, khách hàng, hàng hóa hay góp ý xây dựng, em cứ kể thoải mái như nói chuyện bình thường. Hệ thống tự ghi nhận và làm thành báo cáo hoàn chỉnh, không cần trau chuốt câu chữ.',
        nut: 'Chia sẻ ngay' });
    } else {
      html += ds.map(function (d) {
        var tt = d.trang_thai, soCau = (d.cau || []).length;
        var daTl = (d.tra_loi && Array.isArray(d.tra_loi.cau)) ? d.tra_loi.cau.filter(function (c) { return String(c.chu || '').trim().length > 1; }).length : 0;
        var phu = tt === 'da_gui' ? 'Đã gửi lúc ' + gioPhut(d.tra_loi && d.tra_loi.gui_luc) : (tt === 'nhap' && daTl ? 'Đang kể dở ' + daTl + '/' + soCau + ' câu' : soCau + ' câu · khoảng 2 phút') + ' · hạn hết ngày ' + ddmm(d.han);
        return theLon({ id: d.id, nhan: 'Chia sẻ bán hàng', td: tt === 'da_gui' ? 'Cảm ơn em, ban quản lý đã nhận' : 'Cửa hàng đặc biệt ngày ' + ddmm(d.ngay),
          ch: d.ten_ch, khen: laTot(d.nhom) && tt !== 'da_gui' ? d.mo_dau : '',
          noi: tt === 'da_gui' ? 'Em có thể mở lại để xem bản báo cáo đã gửi.' : 'Em cứ nói chuyện bình thường, vui vẻ thoải mái, hệ thống tự ghi nhận và làm báo cáo hoàn chỉnh, không cần trau chuốt câu chữ.',
          phu: '<p class="cs-the-phu">' + IC.lich + '<span>' + esc(phu) + '</span></p>', xong: tt === 'da_gui', nut: tt === 'da_gui' ? 'Xem lại' : tt === 'nhap' && daTl ? 'Kể tiếp' : 'Chia sẻ ngay' });
      }).join('') +
      '<button type="button" class="nsh-nut phu cs-thu-nho" data-tudo="1">' + IC.mic + '<span>Góp ý thêm chuyện khác</span></button>';
    }
    html += '</div></div>';
    r.innerHTML = html;
  }
  window.csInitPage = async function () {
    var r = root(); if (!r) return;
    if (!r._csGan) {
      r._csGan = true;
      r.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-thu-that]')) { CS.traLoiThuThat(); return; }
        if (ev.target.closest('[data-tudo]')) { CS.moTuDo(); return; }
        if (ev.target.closest('[data-docbc]')) { window._csqMoBc = true; goToPage('chiase-ql'); return; }
        if (ev.target.closest('[data-ql]')) { goToPage('chiase-ql'); return; }
        var b = ev.target.closest('[data-mo]') || ev.target.closest('.cs-the-lon[data-dot]');
        if (!b) return;
        var id = Number(b.getAttribute('data-mo') || b.getAttribute('data-dot'));
        var d = (CS.ds || []).filter(function (x) { return x.id === id; })[0];
        if (d) CS.moTroChuyen(d);
      });
    }
    if (CS.ds && CS.chu !== maToi()) CS.ds = null;
    var coSan = !!CS.ds;
    veTrang(coSan ? '' : 'tai');
    try {
      await CS.taiDs();
      veTrang('');
      var mo = Number(window._csMoDot || 0);
      window._csMoDot = 0;
      var motCai = !!window._csMoMotCai; window._csMoMotCai = false;
      if (!mo && motCai) { var cho = (CS.ds || []).filter(function (x) { return x.trang_thai !== 'da_gui'; }); if (cho.length === 1) mo = cho[0].id; }
      if (mo) { var d = (CS.ds || []).filter(function (x) { return x.id === mo; })[0]; if (d) CS.moTroChuyen(d); }
    } catch (e) {
      veTrang('', loiChu(e));
    }
  };

  // ════════════════════════════════════════════════════════════════════
  //  MÀN TRÒ CHUYỆN
  // ════════════════════════════════════════════════════════════════════
  var T = null;   // trạng thái cuộc trò chuyện đang mở
  var LS_NHAP = function (id) { return 'cs_nhap3_' + id + '_' + maToi(); };
  // [v18.265] đánh dấu nháp đã lên máy chủ: máy chủ xoá bản đó rồi thì nháp trên máy cũng bỏ theo
  function daLenMayChu(dot, ma, cau) {
    try { localStorage.setItem('cs_len_' + dot.id + '_' + ma, '1'); } catch (e) {}
    if (!dot.tra_loi) dot.tra_loi = { cau: cau, sua_luc: new Date(0).toISOString() };
  }
  var LS_CHI_CHU = 'cs_chi_chu';

  function docNhap(dot) {
    var tl = {}, svLuc = 0;
    if (dot.tra_loi && Array.isArray(dot.tra_loi.cau)) {
      dot.tra_loi.cau.forEach(function (c) { tl[c.i] = { chu: String(c.chu || ''), giay: Number(c.giay) || 0 }; });
      svLuc = new Date(dot.tra_loi.sua_luc || dot.tra_loi.gui_luc || 0).getTime() || 0;
    }
    try {
      var kLen = 'cs_len_' + dot.id + '_' + maToi();
      if (!dot.tra_loi && localStorage.getItem(kLen)) { localStorage.removeItem(kLen); localStorage.removeItem(LS_NHAP(dot.id)); }
      var l = JSON.parse(localStorage.getItem(LS_NHAP(dot.id)) || 'null');
      if (l && l.cau && (l.luc || 0) > svLuc) {
        Object.keys(l.cau).forEach(function (k) {
          var c = l.cau[k], y = { chu: String(c.chu || ''), giay: Number(c.giay) || 0 };
          if (c.am != null || c.goChu != null) { y.am = String(c.am || ''); y.goChu = String(c.goChu || ''); }
          tl[k] = y;
        });
        return { tl: tl, idx: Number(l.idx) || 0 };
      }
    } catch (e) {}
    return { tl: tl, idx: -1 };
  }
  function luuMay() {
    if (!T || T.xemThu) return;
    try { localStorage.setItem(LS_NHAP(T.dot.id), JSON.stringify({ cau: T.tl, idx: T.idx, luc: Date.now() })); } catch (e) {}
  }
  function goiCau() {
    var a = [];
    (T.dot.cau || []).forEach(function (q) { var x = T.tl[q.i]; if (x && (String(x.chu || '').trim() || x.giay)) a.push({ i: q.i, chu: String(x.chu || '').trim(), giay: Math.round(x.giay || 0) }); });
    return a;
  }
  function henLuu(ms) {
    if (!T || T.xemThu) return;
    clearTimeout(T.tLuu);
    var t = T;
    t.tLuu = setTimeout(function () {
      if (!t.dot || t.daGui) return;
      if (T !== t) return;   // đã đóng: lúc đóng đã lưu rồi
      var ma = maToi(), cau = goiCau();
      rpc('fn_cs_luu', { p_ma: ma, p_dot_id: t.dot.id, p_cau: cau, p_thiet_bi: String(navigator.userAgent || '').slice(0, 200) })
        .then(function (d) { if (d && d.ok) daLenMayChu(t.dot, ma, cau); })
        .catch(function (e) { console.warn('[Chia sẻ] lưu nháp:', e); });
    }, ms || 600);
  }

  function cauHien() { return T && (T.dot.cau || [])[T.idx]; }
  function soCau() { return (T && T.dot.cau || []).length; }
  function tlCua(i) {
    var x = T.tl[i] || (T.tl[i] = { chu: '', giay: 0 });
    if (x.am == null && x.goChu == null) { x.am = String(x.chu || ''); x.goChu = ''; }
    return x;
  }
  // [v18.262] chu = chữ nhận dạng giọng nói (am, KHÔNG hiện cho nhân viên) + chữ nhân viên tự gõ (goChu, được hiện)
  function datChu(x) { x.chu = [String(x.am || '').trim(), String(x.goChu || '').trim()].filter(Boolean).join(' '); }

  // [v19] bàn phím mở: khung thu về đúng vùng nhìn thấy → ô gõ và nút Xong không bị bàn phím che (iPhone không tự thu)
  function canhBanPhim(el) {
    var vv = window.visualViewport; if (!vv) return;
    var truoc = false;
    var canh = function () {
      var mo = vv.scale < 1.05 && window.innerHeight - vv.height > 110;
      if (mo) { el.style.setProperty('--cs-cao', Math.round(vv.height) + 'px'); el.style.setProperty('--cs-dinh', Math.round(vv.offsetTop) + 'px'); }
      else { el.style.removeProperty('--cs-cao'); el.style.removeProperty('--cs-dinh'); }
      el.classList.toggle('co-ban-phim', mo);
      if (mo !== truoc) { truoc = mo; cuonCuoi(true); }
    };
    vv.addEventListener('resize', canh); vv.addEventListener('scroll', canh);
    el._thoiCanh = function () { vv.removeEventListener('resize', canh); vv.removeEventListener('scroll', canh); };
    canh();
  }

  // ── Khung ─────────────────────────────────────────────────────────────
  CS.moTroChuyen = function (dot, opts) {
    opts = opts || {};
    if (!dot || !Array.isArray(dot.cau) || !dot.cau.length) { loiToast('Đợt chia sẻ chưa có câu hỏi'); return; }
    CS.dongTroChuyen(true);
    var nh = docNhap(dot);
    T = { dot: dot, xemThu: !!opts.xemThu, tl: opts.xemThu ? {} : nh.tl, idx: 0, xa: 0, noi: null, go: false, bc: null, bcKhoa: '', daGui: dot.trang_thai === 'da_gui', tLuu: 0, raf: 0, tDh: 0 };
    var nhNhom = nhan(dot.nhom);
    var el = document.createElement('div');
    el.id = 'cs-tc';
    el.className = 'cs-tc' + (YEU ? ' cs-yeu' : '') + (GIAM ? ' cs-giam' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Chia sẻ bán hàng');
    el.innerHTML =
      '<div class="cs-tc-khung">' +
        '<header class="cs-tc-dau">' +
          '<button type="button" class="cs-tc-dong" data-v="dong" aria-label="Đóng">' + IC.dong + '</button>' +
          '<div class="cs-tc-ten"><b>' + esc(dot.ten_ch) + '</b><span><i class="cs-cham cs-cham-' + nhNhom.lop + '"></i>' + (dot.id < 0 ? 'Không gửi đi đâu, chỉ để làm quen' : esc(nhNhom.chu) + (dot.tu_do ? '' : ' · ngày ' + esc(ddmm(dot.ngay))) + (T.xemThu ? ' · Xem thử' : '')) + '</span></div>' +
          '<div class="cs-tc-so" id="cs-tc-so"></div>' +
        '</header>' +
        '<div class="cs-tc-tien" id="cs-tc-tien"></div>' +
        '<div class="cs-tc-than" id="cs-tc-than" aria-live="polite"></div>' +
        '<footer class="cs-tc-day" id="cs-tc-day"></footer>' +
      '</div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('hien'); xetKhoa(); });
    canhBanPhim(el);
    el.addEventListener('click', bamTrongKhung);
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !(ev.target && ev.target.id === 'cs-go')) xinDong(); });
    G.gan({
      // T.dich = câu đang đọc chính tả; giữ cả sau khi dừng để chữ Android chốt muộn (~1,5 giây) vẫn vào đúng câu
      layDich: function () { return T ? T.dich : null; },
      layNhap: function (d) { return T && d != null ? tlCua(d).am : ''; },
      // [v18.262] KHÔNG vẽ chữ thô lên màn — chỉ giữ bên trong để lưu, chấm ngưỡng kể thêm và gửi AI
      datNhap: function (t, d) { if (!T || d == null) return; var x = tlCua(d); x.am = t; datChu(x); },
      bao: function (m) {
        if (!T) return;
        nhatKy('bao', { m: m, am: GA.dang(), mo: !!T.moMic });
        // [v18.262] máy từ chối TỰ nghe câu kế → lùi về cách cũ: chờ em chạm nút tròn (không kẹt, không ép gõ phím)
        if (T.noi && T.noi.tuDong && !T.dangChuyen && Date.now() - T.noi.t0 < 4000) { luiVeCham('sr'); return; }
        moGoPhim('sr_loi');
        // nhận chữ lỗi: ghi âm vẫn chạy thì nói rõ, KHÔNG dừng lượt nói
        if (T.noi && (GA.dang() || T.moMic)) { T.srLoi = m; datNhac('Ghi âm đang chạy. Máy chưa chuyển được giọng nói thành chữ, em cứ nói, xong bấm nút tròn rồi đọc lại ý chính bằng micro trên bàn phím.'); return; }
        datNhac(m, true);
      },
      onNghe: function (v) {
        if (!T) return;
        nhatKy('nghe', { v: v, am: GA.dang(), mo: !!T.moMic });
        if (T.dangChuyen) return;   // [v18.262] đang chuyển câu: phiên cũ đóng có chủ đích
        if (!v && T.noi && !GA.dang() && !T.moMic) dungNoi(false);   // không có ghi âm, nhận chữ dừng → kết thúc lượt
      },
      onCanh: function (ly) { if (T && T.noi && ly) moGoPhim('khong_ra_chu'); if (T && T.noi && ly) datNhac('Micro chưa nhận được chữ. Em có thể bấm "Gõ phím" rồi dùng nút micro trên bàn phím để đọc chính tả.', true); }
    });
    T.chiChu = false; try { localStorage.removeItem(LS_CHI_CHU); } catch (e) {}
    // [v18.261] chủ yếu là NÓI: nút Gõ phím chỉ hiện khi nói bị lỗi (giữ tới hết cuộc trò chuyện)
    T.choGo = false; T.loiNhan = {};
    // [v18.264] CHỐT TỪNG CÂU: chốt xong thì micro TẮT hẳn, câu sau bấm lại mới ghi (iPhone giữ micro xuyên suốt bị mất tiếng từ câu 4)
    T.khongTuNghe = true;
    if (!G.co) moGoPhim('khong_ho_tro');
    CS._capNhatAm = function (dotId, i) { if (T && T.dot.id === dotId) veMetaAm(i); };

    // dựng lịch sử
    var than = document.getElementById('cs-tc-than');
    than.innerHTML = '';
    themTroLy('<p class="cs-chao">' + esc(loiChao()) + '! Mình là trợ lý AI của Nón Sơn.</p><p>' + esc(LOI_TRAN_AN) + '</p>', 'cs-tl-tran-an', true);
    if (dot.mo_dau) themTroLy('<div class="cs-khen">' + (laTot(dot.nhom) ? '<span class="cs-khen-ic">' + IC.sao + '</span>' : '') + '<p>' + esc(dot.mo_dau) + '</p></div>', laTot(dot.nhom) ? 'cs-tl-khen tot' : 'cs-tl-khen', true);

    if (T.daGui && !T.xemThu) {
      // XEM LẠI bản đã gửi
      (dot.cau || []).forEach(function (q, k) { themCau(k, true); if (T.tl[q.i] && String(T.tl[q.i].chu || '').trim()) themTraLoi(k); });
      T.idx = soCau(); T.xa = soCau();
      veTien();
      var bc = dot.tra_loi && dot.tra_loi.bao_cao;
      if (bc) { T.bc = bc; themBaoCao(bc, true); }
      veDay('da_gui');
      cuonCuoi(true);
      return;
    }
    // tiếp tục chỗ đang làm
    var batDauTu = 0;
    if (nh.idx >= 0 && !T.xemThu) batDauTu = Math.min(nh.idx, soCau() - 1);
    else { var k0 = (dot.cau || []).findIndex(function (q) { return !(T.tl[q.i] && String(T.tl[q.i].chu || '').trim()); }); batDauTu = k0 < 0 ? soCau() - 1 : k0; }
    for (var k = 0; k < batDauTu; k++) { themCau(k, true); themTraLoi(k); themSau(k, true); }
    T.xa = batDauTu;
    denCau(batDauTu, true);
  };

  CS.dongTroChuyen = function (imLang) {
    var el = document.getElementById('cs-tc');
    if (T) {
      var t0 = T, noi0 = T.noi;
      try {
        if (noi0) {   // đóng giữa lượt nói: vẫn giữ chữ + bản ghi âm
          G.huy();
          var x0 = t0.tl[noi0.i] || (t0.tl[noi0.i] = { chu: '', giay: 0 });
          x0.giay = (x0.giay || 0) + Math.max(1, Math.round((Date.now() - noi0.t0) / 1000));
          GA.dung().then(function (kq) { luuGhi(t0, kq, noi0.i); GA.dongLuong(); });
        }
      } catch (e) {}
      if (!noi0) GA.dongLuong();
      clearTimeout(T.tLuu);
      if (!T.xemThu && !T.daGui) {
        luuMay();
        rpc('fn_cs_luu', { p_ma: maToi(), p_dot_id: T.dot.id, p_cau: goiCau(), p_thiet_bi: String(navigator.userAgent || '').slice(0, 200) }).catch(function () {});
      }
      dungSong();
      clearInterval(T.tDh);
    }
    T = null;
    CS._capNhatAm = null;
    if (el && el._thoiCanh) el._thoiCanh();
    if (el) { el.classList.remove('hien'); setTimeout(function () { try { el.remove(); } catch (e) {} xetKhoa(); }, imLang ? 0 : 220); }
    if (!imLang && currentPageLaChiaSe()) { try { veTrang(''); CS.taiDs().then(function () { veTrang(''); }).catch(function () {}); } catch (e) {} }
  };
  function currentPageLaChiaSe() { try { return typeof currentPage !== 'undefined' && currentPage === 'chiase'; } catch (e) { return false; } }

  // ── Tin nhắn ──────────────────────────────────────────────────────────
  function themTroLy(html, lop, ngay) {
    var than = document.getElementById('cs-tc-than'); if (!than) return null;
    var w = document.createElement('div');
    w.className = 'cs-tn cs-tn-ai ' + (lop || '');
    w.innerHTML = '<div class="cs-av">' + IC.ai + '</div><div class="cs-bb">' + html + '</div>';
    than.appendChild(w);
    if (!ngay && !GIAM) { w.classList.add('vao'); }
    return w;
  }
  // câu có "sau" (vd câu hỏi doanh thu hôm qua): trả lời xong mới hiện số thật hệ thống ghi nhận
  function themSau(k, ngay) {
    var q = T && T.dot.cau[k]; if (!q || !q.sau) return;
    T.daSau = T.daSau || {};
    if (T.daSau[q.i]) return;
    var x = T.tl[q.i]; if (!x || !(String(x.chu || '').trim() || x.giay)) return;
    T.daSau[q.i] = true;
    themTroLy('<p class="cs-sau">' + IC.lich + '<span>' + esc(q.sau) + '</span></p>', 'cs-tl-sau', ngay);
  }
  function themCau(k, ngay) {
    var q = T.dot.cau[k]; if (!q) return null;
    var id = 'cs-q-' + k;
    if (document.getElementById(id)) return document.getElementById(id);
    var w = themTroLy('<div class="cs-q-so">Câu ' + (k + 1) + '/' + soCau() + '</div><p class="cs-q">' + esc(q.q) + '</p>' + (q.goi_y ? '<p class="cs-goiy">' + esc(q.goi_y) + '</p>' : ''), 'cs-tl-cau', ngay);
    if (w) w.id = id;
    if (!ngay && w && !GIAM) {
      // hiệu ứng "đang gõ" ngắn rồi hiện câu
      var bb = w.querySelector('.cs-bb'); var noiDung = bb.innerHTML;
      bb.innerHTML = '<span class="cs-go"><i></i><i></i><i></i></span>';
      setTimeout(function () { if (!bb.isConnected) return; bb.innerHTML = noiDung; bb.classList.add('hien-chu'); cuonCuoi(); }, 420);
    }
    return w;
  }
  function themTraLoi(k) {
    var q = T.dot.cau[k]; if (!q) return null;
    var id = 'cs-a-' + k, w = document.getElementById(id);
    if (!w) {
      w = document.createElement('div');
      w.id = id; w.className = 'cs-tn cs-tn-ban';
      w.innerHTML = '<div class="cs-bb"><p class="cs-a"></p><div class="cs-a-meta"></div></div>';
      var than = document.getElementById('cs-tc-than');
      // đặt ngay sau câu hỏi tương ứng
      var qe = document.getElementById('cs-q-' + k);
      if (qe && qe.nextSibling) than.insertBefore(w, qe.nextSibling); else than.appendChild(w);
    }
    veTraLoi(k);
    return w;
  }
  // [v18.262] KHÔNG HIỆN CHỮ THÔ: câu đã nói hiện như TIN NHẮN THOẠI (micro + sóng tĩnh + thời lượng + "Đã ghi nhận");
  //   chỉ chữ nhân viên TỰ GÕ (chế độ dự phòng khi micro lỗi) mới hiện ra.
  function songTinh(seed) {
    var h = '', n = 18, v = (Number(seed) || 1) * 7919;
    for (var j = 0; j < n; j++) { v = (v * 9301 + 49297) % 233280; var c = 28 + Math.round((v / 233280) * 72); if (j < 2 || j > n - 3) c = Math.min(c, 40); h += '<i style="height:' + c + '%"></i>'; }
    return h;
  }
  function chipThoai(i, giay) {
    return '<span class="cs-thoai"><span class="cs-thoai-ic">' + IC.mic + '</span><span class="cs-thoai-song" aria-hidden="true">' + songTinh(i) + '</span>' +
      (giay > 0 ? '<b>' + dongHo(giay) + '</b>' : '') + '</span>';
  }
  function veTraLoi(k) {
    var w = document.getElementById('cs-a-' + k); if (!w || !T) return;
    var q = T.dot.cau[k], x = T.tl[q.i] || { chu: '', giay: 0 };
    var chu = String(x.chu || '').trim(), go = String(x.goChu || '').trim(), am = String(x.am != null ? x.am : x.chu || '').trim();
    var dangNoi = T.noi && T.noi.i === q.i;
    var co = !!chu || (x.giay || 0) > 0;
    var p = w.querySelector('.cs-a');
    if (dangNoi) {
      p.innerHTML = '<span class="cs-nghe-song" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="cs-nghe-chu">Đang nghe…</span>';
    } else if (go) {
      p.innerHTML = ((am || (x.giay || 0) > 0) ? '<span class="cs-a-dong">' + chipThoai(q.i, x.giay || 0) + '<span class="cs-thoai-ok">' + IC.tich + 'Đã ghi nhận</span></span>' : '') +
        '<span class="cs-a-go">' + esc(go) + '</span>';
    } else if (co) {
      p.innerHTML = '<span class="cs-a-dong">' + chipThoai(q.i, x.giay || 0) + '<span class="cs-thoai-ok">' + IC.tich + 'Đã ghi nhận</span></span>';
    } else {
      p.textContent = k === T.idx ? '' : 'Đã bỏ qua câu này';
    }
    w.classList.toggle('an', !co && !dangNoi && k === T.idx);
    w.classList.toggle('trong', !co && !dangNoi);
    w.classList.toggle('dang-noi', !!dangNoi);
    w.classList.toggle('thoai', !dangNoi && co && !go);
    veMetaAm(q.i);
  }
  function veMetaAm(i) {
    if (!T) return;
    var k = (T.dot.cau || []).findIndex(function (q) { return q.i === i; });
    var w = document.getElementById('cs-a-' + k); if (!w) return;
    var m = w.querySelector('.cs-a-meta'); if (!m) return;
    var x = T.tl[i] || {}, st = HD.trang[T.dot.id + '_' + i] || { cho: 0, xong: 0 };
    var dangNoi = T.noi && T.noi.i === i;
    var bits = [];
    if (!dangNoi && (x.giay || 0) > 0 && (st.cho || st.xong) && !T.xemThu) bits.push('<span>' + (st.cho ? (navigator.onLine === false ? 'Âm thanh chờ mạng' : 'Đang gửi âm thanh') : 'Đã lưu âm thanh') + '</span>');
    var coSua = !T.noi && !T.daGui && !T.xemThu && k < T.xa && k !== T.idx;   // [v18.262] đang nghe thì không sửa câu khác
    if (coSua) bits.push('<button type="button" class="cs-a-sua" data-v="sua" data-k="' + k + '">' + IC.sua + 'Sửa</button>');
    m.innerHTML = bits.join('');
  }
  function cuonCuoi(ngay) {
    var than = document.getElementById('cs-tc-than'); if (!than) return;
    var di = function () { try { than.scrollTo({ top: than.scrollHeight, behavior: (ngay || GIAM || YEU) ? 'auto' : 'smooth' }); } catch (e) { than.scrollTop = than.scrollHeight; } };
    requestAnimationFrame(di);
  }
  function datNhac(m, coGo) {
    var n = document.getElementById('cs-nhac');
    if (!n) return;
    if (!m) { n.hidden = true; n.innerHTML = ''; return; }
    n.hidden = false;
    n.innerHTML = '<span>' + esc(m) + '</span>' + (coGo && T && T.choGo ? '<button type="button" data-v="go">Gõ phím</button>' : '');
  }

  // ── Tiến độ ───────────────────────────────────────────────────────────
  function veTien() {
    var n = soCau(), tien = document.getElementById('cs-tc-tien'), so = document.getElementById('cs-tc-so');
    if (!tien) return;
    var h = '';
    for (var k = 0; k < n; k++) {
      var q = T.dot.cau[k], co = T.tl[q.i] && String(T.tl[q.i].chu || '').trim();
      var lop = k === T.idx ? 'dang' : (co ? 'xong' : (k < T.xa ? 'bo' : ''));
      h += '<i class="' + lop + '"></i>';
    }
    tien.innerHTML = h;
    if (so) so.innerHTML = T.idx >= n ? '<span class="cs-so-xong">' + IC.tich + '</span>' : '<b>' + (T.idx + 1) + '</b><span>/' + n + '</span>';
  }

  // ── Đi tới câu ────────────────────────────────────────────────────────
  function denCau(k, ngay) {
    if (!T) return;
    T.idx = k; T.go = false; T.choKe = null;
    if (k > T.xa) T.xa = k;
    themCau(k, ngay);
    themTraLoi(k);
    veTien();
    veDay('cau');
    for (var j = 0; j < soCau(); j++) veMetaAm(T.dot.cau[j].i);
    cuonCuoi(ngay);
    luuMay();
  }

  // ── Đáy màn: các nút ──────────────────────────────────────────────────
  function veDay(che) {
    var day = document.getElementById('cs-tc-day'); if (!day || !T) return;
    T.che = che;
    if (che === 'da_gui') {
      day.innerHTML = '<div class="cs-day-hang">' +
        '<button type="button" class="cs-nut cs-nut-phu" data-v="dong">Đóng</button>' +
        '<button type="button" class="cs-nut cs-nut-chinh" data-v="sua_lai">' + IC.sua + '<span>Chỉnh sửa và gửi lại</span></button></div>';
      return;
    }
    if (che === 'bao_cao') {
      day.innerHTML = '<div class="cs-day-hang">' +
        '<button type="button" class="cs-nut cs-nut-phu" data-v="sua_lai">' + IC.sua + '<span>Sửa lại</span></button>' +
        (T.xemThu ? '<button type="button" class="cs-nut cs-nut-chinh" data-v="dong">' + IC.tich + '<span>Xong</span></button></div>'
                  : '<button type="button" class="cs-nut cs-nut-chinh" data-v="gui">' + IC.gui + '<span>Gửi ban quản lý</span></button></div>');
      return;
    }
    if (che === 'dang_gui') { day.innerHTML = '<div class="cs-day-soan"><span class="cs-soan-vong"></span>Đang gửi ban quản lý, em chờ chút nhé</div>'; return; }
    if (che === 'soan') { day.innerHTML = '<div class="cs-day-soan"><span class="cs-soan-vong"></span>Trợ lý AI đang soạn báo cáo</div>'; return; }
    if (che === 'xong') { day.innerHTML = ''; return; }
    var q = cauHien(); if (!q) return;
    var x = tlCua(q.i), coChu = String(x.chu || '').trim().length > 0, cuoi = T.idx >= soCau() - 1;
    if (T.go) {
      day.innerHTML =
        '<div class="cs-nhac" id="cs-nhac" hidden></div>' +
        '<div class="cs-go-o"><textarea id="cs-go" rows="3" maxlength="2000" placeholder="Gõ câu trả lời, hoặc bấm micro trên bàn phím để đọc">' + esc(x.goChu || '') + '</textarea></div>' +
        '<div class="cs-day-hang">' +
          '<button type="button" class="cs-nut cs-nut-phu" data-v="mic_lai">' + IC.mic + '<span>Nói</span></button>' +
          '<button type="button" class="cs-nut cs-nut-chinh" data-v="go_xong"><span>Xong</span>' + IC.tich + '</button></div>';
      setTimeout(function () { var t = document.getElementById('cs-go'); if (t) { try { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } catch (e) {} } }, 60);
      return;
    }
    var noi = !!T.noi, choKe = !noi && T.choKe === q.i;
    day.innerHTML =
      '<div class="cs-nhac" id="cs-nhac" hidden></div>' +
      '<div class="cs-tt-mic' + (noi ? ' ghi' : (T.dangChot || T.vuaChot === T.idx ? ' chot' : '')) + '" role="status"><i></i>' +
        (noi ? 'Đang ghi âm câu ' + (T.idx + 1) + ' <b class="cs-dh" id="cs-dh">' + dongHo((Date.now() - T.noi.t0) / 1000) + '</b>'
             : T.dangChot ? 'Đang lưu câu ' + (T.idx + 1) + '…'
             : T.vuaChot && T.vuaChot === T.idx ? 'Đã chốt câu ' + T.vuaChot + ' · micro đang tắt' : 'Micro đang tắt') + '</div>' +
      '<div class="cs-mic-vung">' +
        (T.choGo ? '<button type="button" class="cs-nut-nho" data-v="go"' + (noi ? ' disabled' : '') + '>' + IC.phim + '<span>Gõ phím</span></button>'
                 : '<span class="cs-nut-nho cs-giu-cho" aria-hidden="true"></span>') +
        '<div class="cs-mic-o' + (noi ? ' dang' : '') + '">' +
          '<canvas class="cs-song" id="cs-song" width="176" height="176" aria-hidden="true"></canvas>' +
          '<button type="button" class="cs-mic' + (noi ? ' dang' : (choKe ? ' moi' : '')) + '" data-v="mic" aria-label="' + (noi ? 'Xong câu này' : 'Bấm để nói') + '">' + (noi ? IC.dung : IC.mic) + '</button>' +
        '</div>' +
        '<button type="button" class="cs-nut-nho" data-v="noi_lai"' + (!noi && !coChu ? ' disabled' : '') + '>' + IC.lai + '<span>Nói lại</span></button>' +
      '</div>' +
      '<div class="cs-mic-chu" id="cs-mic-chu">' + (noi
        ? (T.choKe === q.i ? 'Em kể thêm nha, micro vẫn đang ghi' : 'Em cứ kể, nói xong thì bấm chốt câu')
        : (choKe ? 'Bấm nút tròn để kể thêm nha' : (coChu ? 'Bấm nút tròn để nói thêm' : 'Bấm nút tròn để trả lời câu ' + (T.idx + 1)))) + '</div>' +
      (noi ? '<div class="cs-day-hang cs-day-nghe"><button type="button" class="cs-nut cs-nut-chot" data-v="mic">' + IC.tich + '<span>' + (cuoi ? 'Chốt câu cuối' : 'Chốt câu ' + (T.idx + 1)) + '</span></button><button type="button" class="cs-nut cs-nut-phu cs-nut-vua" data-v="tiep"><span>' + (cuoi ? 'Bỏ qua' : 'Bỏ qua') + '</span>' + IC.phai + '</button></div>' :
      '<div class="cs-day-hang">' +
        (T.idx > 0 ? '<button type="button" class="cs-nut cs-nut-phu cs-nut-vua" data-v="truoc">' + IC.trai + '<span>Câu trước</span></button>' : '') +
        (choKe ? '<button type="button" class="cs-nut cs-nut-phu cs-bo-ke" data-v="tiep"><span>' + (cuoi ? 'Xem báo cáo' : 'Sang câu tiếp') + '</span>' + (cuoi ? IC.ai : IC.phai) + '</button>'
               : '<button type="button" class="cs-nut ' + (coChu || cuoi ? 'cs-nut-chinh' : 'cs-nut-phu') + '" data-v="tiep"><span>' + (cuoi ? 'Xem báo cáo' : (coChu ? 'Câu tiếp' : 'Bỏ qua câu này')) + '</span>' + (cuoi ? IC.ai : IC.phai) + '</button>') +
      '</div>');
    if (noi) { if (T.raf) { cancelAnimationFrame(T.raf); T.raf = 0; } batSong(); }   // [v18.262] vẽ lại sóng trên khung mới
  }

  function bamTrongKhung(ev) {
    var b = ev.target.closest('[data-v]'); if (!b || b.disabled || !T) return;
    var v = b.getAttribute('data-v');
    if (v === 'dong') { xinDong(); return; }
    if (v === 'mic') { bamMic(); return; }
    if (v === 'noi_lai') {
      if (T.noi) { noiLaiDangNghe(); return; }
      var q = cauHien(); if (q) { var xq = tlCua(q.i); xq.am = ''; xq.goChu = ''; xq.giay = 0; datChu(xq); veTraLoi(T.idx); }
      bamMic(); return;
    }
    if (v === 'go') { if (T.noi) return; T.go = true; datNhac(''); veDay('cau'); return; }
    if (v === 'go_xong' || v === 'mic_lai') {
      var t = document.getElementById('cs-go'), q2 = cauHien();
      if (t && q2) { var x2 = tlCua(q2.i); x2.goChu = t.value.trim(); datChu(x2); veTraLoi(T.idx); luuMay(); henLuu(400); }
      T.go = false; veDay('cau'); veTien();
      if (v === 'mic_lai') bamMic();
      return;
    }
    if (v === 'tiep') { if (T.noi) { xongCau(true); return; } diTiep(); return; }
    if (v === 'truoc') { if (T.idx > 0) denCau(T.idx - 1); return; }
    if (v === 'sua') { if (T.noi) return; var k = Number(b.getAttribute('data-k')); if (k >= 0) { var cu = T.idx; var bcCu = document.getElementById('cs-bc'); if (bcCu) bcCu.remove(); if (cu >= soCau()) cu = soCau(); denCau(k); var qe = document.getElementById('cs-q-' + k); if (qe) try { qe.scrollIntoView({ block: 'center', behavior: YEU ? 'auto' : 'smooth' }); } catch (e) {} T._quay = cu; } return; }
    if (v === 'sua_lai') { suaLai(); return; }
    if (v === 'gui') { gui(); return; }
    if (v === 've') { CS.dongTroChuyen(); return; }
  }

  async function xinDong() {
    if (!T) return;
    if (T.noi) await dungNoi(false);
    CS.dongTroChuyen();
  }

  function diTiep() {
    if (!T || T.noi) return;
    luuMay(); henLuu(300);
    var n = soCau();
    // đang sửa một câu cũ → quay về câu xa nhất chưa trả lời
    var k = T.idx + 1;
    if (T._quay != null) { k = Math.max(T._quay, T.idx + 1); T._quay = null; }
    while (k < T.xa && k < n && T.tl[T.dot.cau[k].i] && String(T.tl[T.dot.cau[k].i].chu || '').trim()) k++;
    themSau(T.idx);
    if (k >= n) { soanBaoCao(); return; }
    denCau(k);
  }

  // ── Micro ─────────────────────────────────────────────────────────────
  async function bamMic() {
    if (!T || T.moMic || T.dangChot) return;
    if (T.noi) { await xongCau(false); return; }
    var q = cauHien(); if (!q) return;
    T.noi = { i: q.i, t0: Date.now() }; T.choKe = null;
    T.dich = q.i; T.srLoi = null;
    datNhac('');
    // ghi âm và nhận chữ cùng mở NGAY trong lúc bấm (iPhone chỉ cho phép trong cử chỉ bấm)
    var coAm = false, loiAm = null;
    T.moMic = coGhiAm();
    var hua = T.moMic ? GA.batDau().then(function (ok) { coAm = ok; }).catch(function (e) { loiAm = e; }) : Promise.resolve();
    var batSR = Date.now();
    if (G.co) G.bam();
    veDay('cau'); veTraLoi(T.idx); cuonCuoi();
    clearInterval(T.tDh);
    T.tDh = setInterval(function () { var dh = document.getElementById('cs-dh'); if (dh && T && T.noi) dh.textContent = dongHo((Date.now() - T.noi.t0) / 1000); }, 250);
    await hua;
    if (T) T.moMic = false;
    nhatKy('mo', { am: coAm, loiAm: loiAm ? String(loiAm.name || '') + ': ' + String(loiAm.message || '') : '', sr: G.co, srSong: G.dang(), srLoi: T && T.srLoi });
    if (!T || !T.noi) { if (GA.dang()) GA.dung(); return; }
    // nhận chữ bị từ chối ngay lúc hộp xin quyền micro đang mở → thử lại một lần sau khi micro đã mở
    if (G.co && !G.dang() && coAm && Date.now() - batSR < 6000) { T.srLoi = null; G.bam(); }
    if (!coAm && !G.dang()) {
      // không ghi âm được, không nhận chữ được → mở ô gõ (micro trên bàn phím luôn dùng được)
      T.noi = null; clearInterval(T.tDh);
      moGoPhim('mic_loi');
      T.go = true; veDay('cau'); veTraLoi(T.idx);
      var tuChoi = loiAm && /NotAllowed|Permission|denied/i.test(String(loiAm.name) + ' ' + String(loiAm.message));
      datNhac(tuChoi ? 'Máy chưa cho phép dùng micro. Em bấm micro trên bàn phím để đọc câu trả lời, hoặc bật quyền micro rồi thử lại.'
                     : 'Máy này chưa mở được micro trong ứng dụng. Em bấm micro trên bàn phím để đọc câu trả lời.');
      return;
    }
    if (!coAm && loiAm) { moGoPhim('tu_choi_ghi_am'); veDay('cau'); datNhac('Máy chưa cho phép ghi âm, câu trả lời vẫn được chuyển thành chữ.'); }
    batSong();
  }

  async function dungNoi(tuDi) {
    if (!T || !T.noi) return;
    var v = T.noi, t = T;
    T.noi = null; clearInterval(T.tDh);
    if (G.dang()) G.dung();
    dungSong();
    veDay('cau');
    var kq = await GA.dung();
    GA.dongLuong();   // [v18.262] dừng hẳn → nhả micro
    var s = Math.max(1, Math.round((Date.now() - v.t0) / 1000));
    var x = t.tl[v.i] || (t.tl[v.i] = { chu: '', giay: 0 });
    x.giay = (x.giay || 0) + s;
    if (T === t) { var k = (t.dot.cau || []).findIndex(function (q) { return q.i === v.i; }); veTraLoi(k); veTien(); veDay('cau'); for (var jm = 0; jm < soCau(); jm++) veMetaAm(t.dot.cau[jm].i); }
    if (!t.xemThu) { try { localStorage.setItem(LS_NHAP(t.dot.id), JSON.stringify({ cau: t.tl, idx: t.idx, luc: Date.now() })); } catch (e) {} }
    // chờ chữ chốt (Android chốt sau ~1,5 giây) rồi lưu nháp lên máy chủ
    setTimeout(function () { if (T === t) { luuMay(); henLuu(10); } }, 1800);
    luuGhi(t, kq, v.i);
    nhatKy('dung', { giay: s, coAm: !!(kq && kq.blob), kb: kq && kq.blob ? Math.round(kq.blob.size / 1024) : 0, chu: String(x.chu || '').length, srLoi: t.srLoi || '' });
    if (T !== t || !tuDi) return;
    var coChu = String(x.chu || '').trim().length > 0, coGhi = !!(kq && kq.blob && kq.blob.size > 800);
    if (!coChu && coGhi) {
      // có ghi âm mà chưa có chữ → mở ô gõ để đọc lại ý chính bằng micro bàn phím (ghi âm đã lưu)
      moGoPhim('khong_ra_chu');
      t.go = true; veDay('cau');
      datNhac('Đã lưu ghi âm. Máy chưa ra chữ, em bấm micro trên bàn phím đọc lại ý chính rồi bấm Xong.');
      return;
    }
    if (!coChu) {
      // [v18.261] không nghe rõ 2 lần liên tiếp ở cùng câu → mở gõ phím
      t.loiNhan = t.loiNhan || {}; t.loiNhan[v.i] = (t.loiNhan[v.i] || 0) + 1;
      if (t.loiNhan[v.i] >= 2) { moGoPhim('khong_nghe_ro_2_lan'); t.go = true; veDay('cau'); datNhac('Mình vẫn chưa nghe rõ, em gõ giúp câu trả lời nha, hoặc bấm micro trên bàn phím để đọc.'); return; }
      datNhac('Mình chưa nghe rõ, em bấm nút tròn nói lại giúp nhé.'); return;
    }
    if (t.loiNhan) t.loiNhan[v.i] = 0;
    // [v18.259] trả lời cụt (dưới 8 chữ) → CHƯA sang câu: nhắc kể thêm 1 lần (miễn câu có "sau" = câu doanh thu)
    var qn = (t.dot.cau || [])[k];
    t.daNhac = t.daNhac || {};
    if (qn && !qn.sau && !t.daNhac[qn.i] && demChu(x.chu) < NGUONG_KE) {
      t.daNhac[qn.i] = true;
      setTimeout(function () { if (T === t && !t.noi && !t.go && t.idx === k) nhacKeThem(k); }, 500);
      return;
    }
    // một nút: nói xong là tự sang câu tiếp
    setTimeout(function () { if (T === t && !t.noi && !t.go && t.idx === k) diTiep(); }, 650);
  }
  // ── [v18.262] MIC XUYÊN SUỐT — mỗi câu MỘT CHẠM ───────────────────────
  function viTri(i) { return (T.dot.cau || []).findIndex(function (q) { return q.i === i; }); }
  function cauTiepSau(k) {
    var n = soCau(), kk = k + 1;
    if (T._quay != null) kk = Math.max(T._quay, k + 1);
    while (kk < T.xa && kk < n && T.tl[T.dot.cau[kk].i] && String(T.tl[T.dot.cau[kk].i].chu || '').trim()) kk++;
    return kk;
  }
  // chạm nút tròn lúc đang nghe = "Xong câu này": chốt câu hiện tại + ngay trong lần chạm đó nghe câu kế
  async function xongCau(boQua) {
    var t = T; if (!t || !t.noi) return;
    var v = t.noi, k = viTri(v.i), q = t.dot.cau[k], x = tlCua(v.i);
    var coChu = !!String(x.chu || '').trim();
    if (!boQua) {
      if (!coChu) { await dungNoi(true); return; }   // chưa ra chữ → các đường dự phòng (ô gõ / nghe lại)
      t.daNhac = t.daNhac || {};
      if (q && !q.sau && !t.daNhac[q.i] && demChu(x.chu) < NGUONG_KE) { t.daNhac[q.i] = true; nhacKeThem(k); return; }   // VẪN đang nghe, nối tiếp câu này
    }
    if (t.loiNhan) t.loiNhan[v.i] = 0;
    var kTiep = cauTiepSau(k);
    if (kTiep >= soCau() || t.khongTuNghe) {
      // câu cuối → dừng mic, soạn báo cáo; chế độ chạm (máy không cho tự nghe) → câu kế chờ chạm
      t.dangChot = true;
      try { await dungNoi(false); } finally { t.dangChot = false; }
      if (!boQua) { t.vuaChot = k + 1; try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} }
      if (T === t) diTiep();
      return;
    }
    chuyenCau(k, kTiep);
  }
  function chuyenCau(k, kTiep) {
    var t = T, v = t.noi, x = tlCua(v.i), qTiep = t.dot.cau[kTiep];
    var s = Math.max(1, Math.round((Date.now() - v.t0) / 1000));
    x.giay = (x.giay || 0) + s;
    if (t._quay != null) t._quay = null;
    var coGhiTruoc = GA.dang();
    var r = coGhiTruoc ? GA.chuyen() : { cu: Promise.resolve(null), coMoi: false };
    r.cu.then(function (kq) { luuGhi(t, kq, v.i); });
    if (coGhiTruoc && !r.coMoi) {
      // máy không cho tự ghi câu kế → lùi về cách cũ: câu kế hiện ra, chờ em chạm nút tròn
      t.khongTuNghe = true;
      t.noi = null; clearInterval(t.tDh);
      if (G.dang()) G.dung();   // chốt chữ câu cũ (phiên nhớ đích riêng)
      GA.dongLuong(); dungSong();
      themSau(k); denCau(kTiep); veTraLoi(k);
      luuMay(); henLuu(1800);
      datNhac('Em bấm nút tròn để trả lời câu này nha.');
      nhatKy('lui_ve_cham', { ly: 'ghi_am', tu: v.i });
      return;
    }
    t.dich = qTiep.i;
    t.noi = { i: qTiep.i, t0: Date.now(), tuDong: true };
    t.dangChuyen = true;
    try { if (G.co) G.chuyen(); } catch (e) {} finally { t.dangChuyen = false; }
    themSau(k);
    denCau(kTiep);
    veTraLoi(k);
    luuMay(); henLuu(1800);
    nhatKy('chuyen', { tu: v.i, den: qTiep.i, giay: s, am: r.coMoi, sr: G.dang() });
  }
  // máy từ chối TỰ bắt đầu nghe câu kế → dừng lượt nghe tự động, chờ chạm (từ đó về sau luôn chờ chạm)
  function luiVeCham(ly) {
    var t = T; if (!t || !t.noi) return;
    t.khongTuNghe = true;
    t.noi = null; clearInterval(t.tDh);
    t.dangChuyen = true; try { if (G.dang()) G.huy(); } catch (e) {} t.dangChuyen = false;
    GA.dung().then(function () { GA.dongLuong(); });   // bản ghi câu mới vừa bắt đầu (chưa có gì) → bỏ
    dungSong(); veDay('cau'); veTraLoi(t.idx);
    datNhac('Em bấm nút tròn để trả lời câu này nha.');
    nhatKy('lui_ve_cham', { ly: ly });
  }
  // "Nói lại" lúc đang nghe: bỏ phần đã nói của câu này, nghe lại từ đầu (mic vẫn bật)
  function noiLaiDangNghe() {
    var t = T, v = t && t.noi; if (!v) return;
    var x = tlCua(v.i); x.am = ''; x.goChu = ''; x.giay = 0; datChu(x);
    if (GA.dang()) { var r = GA.chuyen(); if (!r.coMoi) { dungNoi(false); return; } }
    t.noi = { i: v.i, t0: Date.now(), tuDong: v.tuDong };
    t.dangChuyen = true; try { if (G.co) G.chuyen(true); } catch (e) {} finally { t.dangChuyen = false; }
    datNhac(''); veTraLoi(t.idx); veDay('cau');
    nhatKy('noi_lai', { i: v.i });
  }
  function moGoPhim(ly) {
    if (!T || T.choGo) return;
    T.choGo = true;
    nhatKy('mo_go', { ly: ly });
    if (T.che === 'cau' && !T.go && !T.noi) veDay('cau');
  }
  function nhacKeThem(k) {
    if (!T) return;
    var q = T.dot.cau[k]; if (!q) return;
    T.lanNhac = (T.lanNhac || 0);
    var loi = LOI_NHAC_KE[T.lanNhac % LOI_NHAC_KE.length]; T.lanNhac++;
    var w = themTroLy('<p class="cs-nhac-ke">' + IC.mic + '<span>' + esc(loi) + '</span></p>', 'cs-tl-nhac');
    if (w) w.id = 'cs-nk-' + k;
    T.choKe = q.i;
    veDay('cau');
    cuonCuoi();
    nhatKy('nhac_ke', { i: q.i, chu: demChu((T.tl[q.i] || {}).chu) });
  }
  function luuGhi(t, kq, i) {
    if (!t || t.xemThu || !kq || !kq.blob || kq.blob.size <= 800) return;
    if (i == null) i = t.noi ? t.noi.i : (cauHienCua(t) || {}).i;
    if (i == null) return;
    var x = { k: maMoi(), dot: t.dot.id, i: i, ma: maToi(), phien: phien(), blob: kq.blob, mime: kq.mime, giay: kq.giay, luc: Date.now(), lan: 0 };
    HD.them(x).then(function () { HD.danhDau(x, 'them'); return HD.day(); }).catch(function (e) {
      // không có IndexedDB (chế độ riêng tư cũ): gửi thẳng
      HD.danhDau(x, 'them');
      taiMot(x).then(function (r) { HD.danhDau(x, r.ok ? 'xong' : 'bo'); }).catch(function () { HD.danhDau(x, 'bo'); });
    });
  }
  function cauHienCua(t) { return (t.dot.cau || [])[t.idx]; }

  // ── Sóng âm (canvas nhỏ quanh nút micro, ~30 hình/giây) ───────────────
  function batSong() {
    if (!T || T.raf) return;
    var cv = document.getElementById('cs-song'); if (!cv) return;
    var an = GA.an();
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = 88, H = 88;
    cv.width = W * 2 * dpr; cv.height = H * 2 * dpr; cv.style.width = W * 2 + 'px'; cv.style.height = H * 2 + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var buf = an ? new Uint8Array(an.frequencyBinCount) : null, truoc = 0, N = 44, muot = new Float32Array(N), t0 = performance.now();
    var ve = function (now) {
      if (!T || !T.noi) { T && (T.raf = 0); return; }
      T.raf = requestAnimationFrame(ve);
      if (now - truoc < 33) return; truoc = now;
      var cx = W, cy = H, r0 = 54;
      ctx.clearRect(0, 0, W * 2, H * 2);
      if (buf) an.getByteFrequencyData(buf);
      for (var k = 0; k < N; k++) {
        var v;
        if (buf) { var j = 2 + Math.floor((k < N / 2 ? k : N - k) * (buf.length * 0.42) / (N / 2)); v = buf[Math.min(buf.length - 1, j)] / 255; }
        else v = 0.25 + 0.2 * Math.sin((now - t0) / 260 + k * 0.7);
        muot[k] = muot[k] * 0.55 + v * 0.45;
        var dai = 3 + muot[k] * 22, a = (k / N) * Math.PI * 2 - Math.PI / 2;
        var x1 = cx + Math.cos(a) * r0, y1 = cy + Math.sin(a) * r0, x2 = cx + Math.cos(a) * (r0 + dai), y2 = cy + Math.sin(a) * (r0 + dai);
        ctx.strokeStyle = 'rgba(' + (muot[k] > 0.55 ? '29,74,128' : '59,125,196') + ',' + (0.35 + muot[k] * 0.65).toFixed(2) + ')';
        ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    };
    T.raf = requestAnimationFrame(ve);
  }
  function dungSong() {
    if (T && T.raf) { cancelAnimationFrame(T.raf); T.raf = 0; }
    var cv = document.getElementById('cs-song'); if (cv) { var c = cv.getContext('2d'); if (c) c.clearRect(0, 0, cv.width, cv.height); }
  }

  // ── Báo cáo ───────────────────────────────────────────────────────────
  function khoaTl() { return JSON.stringify(goiCau().map(function (c) { return [c.i, c.chu]; })); }
  function baoCaoLuat() {
    var d = T.dot, y = [], hotro = [];
    (d.cau || []).forEach(function (q) {
      var chu = String((T.tl[q.i] || {}).chu || '').trim(); if (!chu) return;
      var cd = String(q.q || '').replace(/^.*?\.\s+(?=[A-ZÀ-Ỹ])/u, '').replace(/\?.*$/, '').trim();
      if (cd.length > 70) cd = cd.slice(0, 68).replace(/\s+\S*$/, '') + '…';
      chu = chu.charAt(0).toUpperCase() + chu.slice(1);
      if (!/[.!?…]$/.test(chu)) chu += '.';
      if (/hỗ trợ/i.test(q.q)) hotro.push(chu); else y.push({ chu_de: cd, noi_dung: chu });
    });
    return {
      tieu_de: 'Chia sẻ bán hàng ngày ' + ddmm(d.ngay) + ' · ' + d.ten_ch,
      mo_dau: d.mo_dau || '', y: y, can_ho_tro: hotro,
      loi_cam_on: laTot(d.nhom) ? 'Cảm ơn em đã chia sẻ. Ban quản lý ghi nhận kết quả rất tốt của cửa hàng, cả nhà tiếp tục giữ phong độ nhé.' : 'Cảm ơn em đã chia sẻ. Ban quản lý sẽ xem và hỗ trợ cửa hàng sớm nhất.',
      nguon: 'LUAT'
    };
  }
  async function goiAI() {
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var hen = setTimeout(function () { try { ac && ac.abort(); } catch (e) {} }, 45000);
    try {
      var r = await fetch(fnUrl(), {
        method: 'POST', headers: dauGui(true), signal: ac ? ac.signal : undefined,
        body: JSON.stringify({ viec: 'ai', ma: maToi(), dot_id: T.dot.id, xem_thu: !!T.xemThu, cau: (T.dot.cau || []).map(function (q) { return { i: q.i, q: q.q, chu: String((T.tl[q.i] || {}).chu || '').trim() }; }) })
      });
      var j = await r.json().catch(function () { return null; });
      if (r.ok && j && j.ok && j.bao_cao) return j.bao_cao;
      throw new Error((j && j.loi) || ('Mã lỗi ' + r.status));
    } finally { clearTimeout(hen); }
  }
  async function soanBaoCao() {
    if (!T) return;
    var t = T;
    var coGi = goiCau().some(function (c) { return c.chu.length > 1 || c.giay > 0; });
    if (!coGi) { datNhac('Em chưa trả lời câu nào. Bấm nút tròn để nói giúp mình nhé.'); return; }
    T.idx = soCau(); veTien();
    var k = khoaTl();
    // [v18.271] lượt thật: kể xong là GỬI NGAY, không chờ AI; máy chủ (chia-se-soan) soạn báo cáo ngầm
    if (!T.xemThu && t.dot.id > 0) {
      t.bc = baoCaoLuat(); t.bcKhoa = k;
      var cg = themTroLy('<p>Cảm ơn em! Mình đang gửi những gì em vừa kể cho ban quản lý.</p>', 'cs-tl-soan');
      veDay('dang_gui'); cuonCuoi();
      var xong = await gui();
      if (T !== t || xong) return;
      try { cg && cg.remove(); } catch (e) {}
      themBaoCao(t.bc); veDay('bao_cao'); cuonCuoi();
      return;
    }
    var cho = themTroLy('<p>Cảm ơn em! Trợ lý đang soạn bản báo cáo từ những gì em vừa kể, em chờ vài giây nhé.</p><div class="cs-soan"><i></i><i></i><i></i><i></i></div>', 'cs-tl-soan');
    veDay('soan'); cuonCuoi();
    var bc = null;
    if (t.bc && t.bcKhoa === k) bc = t.bc;
    else {
      if (t.dot.id > 0) {
        for (var lan = 0; lan < 2 && !bc; lan++) {   // [v18.262] AI lỗi → tự gọi lại 1 lần
          try { bc = await goiAI(); bc.nguon = bc.nguon || 'AI'; }
          catch (e) { console.warn('[Chia sẻ] AI soạn báo cáo (lần ' + (lan + 1) + '):', e); bc = null; if (lan === 0 && T === t) await new Promise(function (ok) { setTimeout(ok, 1500); }); }
          if (bc && (!Array.isArray(bc.y) || !bc.y.length) && !bc.mo_dau) bc = null;
          if (T !== t) return;
        }
      }
      if (T !== t) return;
      if (!bc || (!Array.isArray(bc.y) || !bc.y.length) && !bc.mo_dau) bc = baoCaoLuat();
    }
    if (T !== t) return;
    try { cho && cho.remove(); } catch (e) {}
    t.bc = bc; t.bcKhoa = k;
    themBaoCao(bc);
    veDay('bao_cao');
    cuonCuoi();
  }
  // [v18.262] AI không soạn được → nhân viên chỉ thấy "Đã ghi nhận đầy đủ N câu" (câu hỏi + chip thoại, KHÔNG chữ thô);
  //   bản tổng hợp theo luật (đủ chữ) vẫn lưu cho quản lý.
  function theGhiNhan(bc, daGui) {
    var ds = (T.dot.cau || []).filter(function (q) { var x = T.tl[q.i]; return x && (String(x.chu || '').trim() || (x.giay || 0) > 0); });
    return '<div class="cs-bc cs-bc-ghi">' +
      '<div class="cs-bc-nhan">' + IC.tich + '<span>Đã ghi nhận</span>' +
        (daGui && T.dot.tra_loi && T.dot.tra_loi.gui_luc ? '<em>Đã gửi ' + esc(ngayGio(T.dot.tra_loi.gui_luc)) + '</em>' : '') + '</div>' +
      '<h3>Đã ghi nhận đầy đủ ' + ds.length + ' câu trả lời của em</h3>' +
      (daGui ? '' : '<p class="cs-bc-mo">' + (T.xemThu ? 'Ở lượt thật, trợ lý AI sẽ biên tập những gì em kể thành bản báo cáo gọn gàng.' : 'Mạng đang yếu nên chưa gửi được. Em bấm Gửi ban quản lý giúp nha, những gì em kể vẫn còn đủ.') + '</p>') +
      '<ol class="cs-bc-ds">' + ds.map(function (q) {
        var x = T.tl[q.i], go = String(x.goChu || '').trim();
        return '<li><p>' + esc(q.q) + '</p>' + (go ? '<span class="cs-bc-go">' + IC.phim + 'Đã gõ câu trả lời</span>' : chipThoai(q.i, x.giay || 0)) + '</li>';
      }).join('') + '</ol>' +
      (bc.loi_cam_on ? '<div class="cs-bc-cam' + (laTot(T.dot.nhom) ? ' tot' : '') + '">' + (laTot(T.dot.nhom) ? IC.sao : IC.tich) + '<p>' + esc(bc.loi_cam_on) + '</p></div>' : '') +
    '</div>';
  }
  function themBaoCao(bc, daGui) {
    var cu = document.getElementById('cs-bc'); if (cu) cu.remove();
    var than = document.getElementById('cs-tc-than'); if (!than) return;
    var w = document.createElement('div');
    w.id = 'cs-bc'; w.className = 'cs-bc-o' + (GIAM ? '' : ' vao');
    if (bc.nguon === 'LUAT') { w.innerHTML = theGhiNhan(bc, daGui); than.appendChild(w); return; }
    var y = Array.isArray(bc.y) ? bc.y : [], ht = Array.isArray(bc.can_ho_tro) ? bc.can_ho_tro : [];
    w.innerHTML =
      '<div class="cs-bc">' +
        '<div class="cs-bc-nhan">' + IC.ai + '<span>Bản báo cáo do trợ lý AI biên tập</span>' +
          (daGui && T.dot.tra_loi && T.dot.tra_loi.gui_luc ? '<em>Đã gửi ' + esc(ngayGio(T.dot.tra_loi.gui_luc)) + '</em>' : '') + '</div>' +
        '<h3>' + esc(bc.tieu_de || ('Chia sẻ bán hàng · ' + T.dot.ten_ch)) + '</h3>' +
        (bc.mo_dau ? '<p class="cs-bc-mo">' + esc(bc.mo_dau) + '</p>' : '') +
        (y.length ? '<ol class="cs-bc-y">' + y.map(function (x) { return '<li><b>' + esc(x.chu_de || '') + '</b><p>' + esc(x.noi_dung || '') + '</p></li>'; }).join('') + '</ol>' : '') +
        (ht.length ? '<div class="cs-bc-ht"><div class="cs-bc-ht-td">' + IC.hotro + 'Cửa hàng cần hỗ trợ</div><ul>' + ht.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
        (bc.loi_cam_on ? '<div class="cs-bc-cam' + (laTot(T.dot.nhom) ? ' tot' : '') + '">' + (laTot(T.dot.nhom) ? IC.sao : IC.tich) + '<p>' + esc(bc.loi_cam_on) + '</p></div>' : '') +
      '</div>';
    than.appendChild(w);
  }
  function suaLai() {
    if (!T) return;
    T.daGui = false;
    var bc = document.getElementById('cs-bc'); if (bc) bc.remove();
    T._quay = null;
    T.xa = soCau();
    denCau(0);
    var qe = document.getElementById('cs-q-0'); if (qe) try { qe.scrollIntoView({ block: 'start', behavior: YEU ? 'auto' : 'smooth' }); } catch (e) {}
  }
  async function gui() {
    if (!T || T.xemThu || T.dangGui) return false;
    var t = T;
    t.dangGui = true;
    var nut = document.querySelector('#cs-tc-day [data-v="gui"]');
    if (nut) { nut.disabled = true; nut.querySelector('span').textContent = 'Đang gửi'; }
    try {
      // đẩy hết ghi âm còn chờ (để máy chủ thấy câu trả lời chỉ có ghi âm)
      try { await Promise.race([HD.day(), new Promise(function (ok) { setTimeout(ok, 8000); })]); } catch (e) {}
      var d = await rpc('fn_cs_gui', { p_ma: maToi(), p_dot_id: t.dot.id, p_cau: goiCau(), p_bao_cao: t.bc });
      try { localStorage.removeItem(LS_NHAP(t.dot.id)); } catch (e) {}
      if (T !== t) return true;
      t.daGui = true;
      t.dot.trang_thai = 'da_gui';
      t.dot.tra_loi = { cau: goiCau(), bao_cao: t.bc, gui_luc: (d && d.gui_luc) || new Date().toISOString() };
      var x = (CS.ds || []).filter(function (z) { return z.id === t.dot.id; })[0];
      if (x) { x.trang_thai = 'da_gui'; x.tra_loi = t.dot.tra_loi; }
      veHuyHieu();
      manCamOn();
      return true;
    } catch (e) {
      t.dangGui = false;
      if (nut) { nut.disabled = false; nut.querySelector('span').textContent = 'Gửi ban quản lý'; }
      if (typeof nsHopLoi === 'function') nsHopLoi('Chưa gửi được', loiChu(e) + '. Câu trả lời vẫn được giữ trên máy, em bấm Gửi lại giúp nhé.', { thuLai: function () { gui(); } });
      else loiToast('Chưa gửi được: ' + loiChu(e));
      return false;
    }
  }
  function manCamOn() {
    if (!T) return;
    var tot = laTot(T.dot.nhom);
    var than = document.getElementById('cs-tc-than');
    var w = document.createElement('div');
    w.className = 'cs-xong' + (GIAM ? '' : ' vao');
    w.innerHTML =
      '<div class="cs-xong-vong"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="nen" cx="60" cy="60" r="52"/><circle class="chay" cx="60" cy="60" r="52"/></svg><span>' + IC.tich + '</span></div>' +
      '<h3>Đã gửi ban quản lý</h3>' +
      '<p>' + (tot ? 'Cảm ơn cả nhà ' + esc(T.dot.ten_ch) + '! Kết quả của cửa hàng rất đáng tự hào, ban quản lý ghi nhận công sức của các em.' : 'Cảm ơn em đã dành thời gian chia sẻ. Ban quản lý sẽ xem và hỗ trợ cửa hàng sớm nhất.') + '</p>' +
      '<p>Trợ lý AI sẽ tự soạn thành báo cáo, em không cần làm gì thêm.</p>' +
      '<button type="button" class="cs-nut cs-nut-chinh" data-v="ve"><span>Hoàn tất</span>' + IC.tich + '</button>';
    than.innerHTML = '';
    than.appendChild(w);
    document.getElementById('cs-tc-tien').innerHTML = '';
    var so = document.getElementById('cs-tc-so'); if (so) so.innerHTML = '';
    veDay('xong');
    than.scrollTop = 0;
  }
})();
