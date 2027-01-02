/* ============================================================
   20-giocong.js — [v19.5] GIỜ CÔNG KIỂU MỚI (thay khối cũ trong 02-system.js)
   1. Lịch giờ công của MỘT người (dùng chung cho "Của tôi" và ngăn chi tiết của quản lý):
      số chính → lịch tháng dạng ô → thẻ ngày đang chọn → danh sách ngày.
   2. Của tôi  : taiGioCong(), doiThang().
   3. Quản lý  : taiGioCongQL(), doiThangQL() — khu vực (thẻ chọn ngang) → cửa hàng + nhân viên, hoặc Bảng ngày.
   Máy chủ: fn_get_tong_hop_thang_all (mỗi dòng = 1 người × 1 ngày × 1 cửa hàng), fn_get_gio_cong_thang (từng cặp vào/ra). Không thêm lời gọi mới.
   Mọi số giờ hiện bằng nsGio / nsGioPhut: số thập phân, dấu phẩy, không chữ.
   Giao diện: css/ns/giocong.css — .gcn-* (một người), .gcm-* (quản lý).
   ============================================================ */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => escHtml(s);
  const so = n => Number(n || 0).toLocaleString('vi-VN');
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const THU_DAI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const IC = {
    trai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    phai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    len: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
    xuong: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    lich: '<svg viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    canh: '<svg viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16.2v.01"/></svg>'
  };
  const ngayO = iso => new Date(iso + 'T00:00:00');
  const ngayNgan = iso => iso.slice(8) + '/' + iso.slice(5, 7);
  const tenThang = t => 'Tháng ' + Number(t.slice(5)) + '/' + t.slice(0, 4);
  const soNgayThang = t => new Date(+t.slice(0, 4), +t.slice(5), 0).getDate();
  const congThang = (t, d) => { const x = new Date(+t.slice(0, 4), +t.slice(5) - 1 + d, 1); return x.getFullYear() + '-' + pad(x.getMonth() + 1); };
  const congNgay = (iso, d) => { const x = ngayO(iso); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  // 4 bậc đậm nhạt của MỘT màu theo số giờ trong ngày
  const bac = gio => gio < 5 ? 'b1' : gio < 7 ? 'b2' : gio < 9 ? 'b3' : 'b4';
  const trong = (chu, phu) => '<div class="nsh-trong">' + IC.lich + '<b>' + chu + '</b>' + (phu || '') + '</div>';

  /* ═════════════════ 1. LỊCH GIỜ CÔNG CỦA MỘT NGƯỜI ═════════════════ */
  const LY_DO = { KHAC_CH: 'Vào và ra khác cửa hàng', CO_CANH_BAO: 'Có cảnh báo', THIEU_RA: 'Thiếu ra ca', THIEU_VAO: 'Thiếu vào ca' };

  // Trạng thái một cặp vào/ra → {k: ok|dat|cho|loi|mo|dang, chu, lyDo, tuChoi}
  function nhanCap(p) {
    if (p.lyDo === 'THIEU_RA' && p.ngay === nsHomNayVN()) return { k: 'dang', chu: 'Đang trong ca' };
    const lyDo = p.lyDo ? (p.lyDo === 'CO_CANH_BAO' && p.cbLoai ? _nsHoa(p.cbLoai) : (LY_DO[p.lyDo] || p.lyDo)) : (p.cbLoai ? _nsHoa(p.cbLoai) : '');
    if (p.hopLe && !p.lyDo) return p.cbLoai ? { k: 'dat', chu: 'Đã duyệt', lyDo } : { k: 'ok', chu: 'Hợp lệ' };
    const cb = p.cb_trang_thai, bs = p.bs_trang_thai;
    if (cb === 'DA_DUYET') return p.hopLe ? { k: 'dat', chu: 'Đã duyệt', lyDo } : { k: 'mo', chu: 'Đã duyệt, không cộng giờ', lyDo };
    if (cb === 'TU_CHOI') return { k: 'loi', chu: 'Bị từ chối', lyDo, tuChoi: p.cb_ly_do_tu_choi || '' };
    if (cb === 'DA_GIAI_TRINH') return { k: 'cho', chu: 'Chờ duyệt', lyDo };
    if (cb === 'CHUA_GIAI_TRINH') return { k: 'loi', chu: 'Chưa giải trình', lyDo };
    if (p.lyDo === 'THIEU_VAO' || p.lyDo === 'THIEU_RA') {
      if (bs === 'DA_DUYET') return { k: 'dat', chu: 'Đã duyệt bổ sung', lyDo };
      if (bs === 'TU_CHOI') return { k: 'loi', chu: 'Bổ sung bị từ chối', lyDo, tuChoi: p.bs_ly_do_tu_choi || '', bs: 1 };
      if (bs === 'CHO_DUYET' || bs === 'DA_GIAI_TRINH') return { k: 'cho', chu: 'Chờ duyệt bổ sung', lyDo };
      return { k: 'loi', chu: 'Chưa xin bổ sung', lyDo, bs: 1 };
    }
    return p.hopLe ? { k: 'ok', chu: 'Hợp lệ', lyDo } : { k: 'loi', chu: 'Chưa hợp lệ', lyDo };
  }
  // Nhãn đội SALE / cơ động theo TỪNG lượt chấm (ngày|giờ|V-R) → ca thường cùng ngày không bị lây nhãn
  function mapDoi(cc) {
    const m = {};
    (cc || []).forEach(r => {
      const t = typeof _nhanDoiSaleLog === 'function' ? _nhanDoiSaleLog(r) : null;
      if (!t || !r.thoi_gian) return;
      const gio = new Date(r.thoi_gian).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
      m[(r.ngay || '') + '|' + gio + '|' + (/^VAO/i.test(r.loai || '') ? 'V' : /^RA/i.test(r.loai || '') ? 'R' : '')] = t;
    });
    return m;
  }
  function tenCH(p, doi) {
    const v = doi[p.ngay + '|' + (p.gioVao || '') + '|V'] || null, r = doi[p.ngay + '|' + (p.gioRa || '') + '|R'] || null, cap = v || r;
    const f = (ten, t) => typeof _fmtChPerLog === 'function' ? _fmtChPerLog(ten, t) : esc(ten);
    if (p.tenCHVao && p.tenCHRa && p.maCHVao !== p.maCHRa)   // mốc 00:00 là chỗ cắt ca qua đêm → thừa nhãn đội của nửa kia
      return f(p.tenCHVao, v || (p.gioVao === '00:00' ? cap : null)) + ' → ' + f(p.tenCHRa, r || (p.gioRa === '00:00' ? cap : null));
    const ten = p.tenCHVao || p.tenCHRa || '';
    return ten ? f(ten, cap) : esc(p.maCHVao || p.maCHRa || '');
  }
  function docDuLieu(d, cc) {
    const doi = mapDoi(cc), ngay = {};
    (d.cacCap || []).forEach(p => {
      const n = ngay[p.ngay] || (ngay[p.ngay] = { iso: p.ngay, cap: [], gio: 0, treo: 0, k: 'ok' });
      const t = nhanCap(p), g = p.gioCong == null ? null : Number(p.gioCong);
      n.cap.push({ p, t, g, ch: tenCH(p, doi) });
      if (p.hopLe) n.gio += g || 0; else if (t.k !== 'dang') n.treo += g || 0;
    });
    const dem = {}; let loi = 0, cho = 0, treo = 0, chinh = '';
    Object.values(ngay).forEach(n => {
      const co = k => n.cap.some(c => c.t.k === k);
      n.cap.forEach(c => { if (c.ch) dem[c.ch] = (dem[c.ch] || 0) + 1; });
      n.k = co('loi') ? 'loi' : co('cho') ? 'cho' : co('dang') ? 'dang' : (co('mo') && !n.gio) ? 'mo' : 'ok';
      if (n.k === 'loi') loi++; if (n.k === 'cho') cho++; treo += n.treo;
    });
    Object.keys(dem).forEach(k => { if (!chinh || dem[k] > dem[chinh]) chinh = k; });
    return { tong: Number(d.tongGio) || 0, cong: Number(d.soNgay) || 0, ngay, loi, cho, treo, chinh };
  }
  // Cùng hai lời gọi như bản cũ: giờ công đã tính + lượt chấm gốc (lấy nhãn đội SALE)
  function goiMotNguoi(ma, thang) {
    const cuoi = thang + '-' + pad(soNgayThang(thang));
    return Promise.all([
      supa.rpc('fn_get_gio_cong_thang', { p_ma_nv: ma, p_thang: thang }),
      supa.from('cham_cong').select('ma_nv, ngay, thoi_gian, ten_ch_snapshot, ghi_chu, device_info, ma_ch, ma_ch_dieu_chinh, loai').eq('ma_nv', ma).gte('ngay', thang + '-01').lte('ngay', cuoi)
    ]).then(([gc, cc]) => {
      let d = gc.data;
      if (gc.error || !d) throw gc.error || new Error('trống');
      if (typeof d === 'string') d = JSON.parse(d);
      return docDuLieu(d, cc.data || []);
    });
  }

  const gioVaoRa = c => (c.p.gioVao || 'chưa có') + ' – ' + (c.p.gioRa || (c.t.k === 'dang' ? 'nay' : 'chưa có'));
  const phutCua = s => { const m = /^(\d+):(\d+)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
  // Thanh ca trong ngày: 6h → 24h (có ca sớm hơn thì từ 0h)
  function thanhCa(n, vach) {
    const dau = n.cap.some(c => { const a = phutCua(c.p.gioVao); return a != null && a < 360; }) ? 0 : 360, dai = 1440 - dau;
    const doan = n.cap.map(c => {
      let a = phutCua(c.p.gioVao), b = phutCua(c.p.gioRa), ho = false;
      if (c.t.k === 'dang' && b == null) { const h = new Date(Date.now() + 7 * 3600e3); b = Math.max(a, h.getUTCHours() * 60 + h.getUTCMinutes()); }
      if (a == null && b == null) return '';
      if (a == null) { a = b - 30; ho = true; } if (b == null) { b = a + 30; ho = true; }
      if (b <= a) b = 1440;
      return '<i class="' + c.t.k + (ho ? ' ho' : '') + '" style="left:' + ((a - dau) / dai * 100).toFixed(1) + '%;width:' + Math.max(1.5, (b - a) / dai * 100).toFixed(1) + '%"></i>';
    }).join('');
    const moc = vach ? '<span>' + (dau ? [6, 9, 12, 15, 18, 21, 24] : [0, 4, 8, 12, 16, 20, 24]).map(h => '<em>' + h + '</em>').join('') + '</span>' : '';
    return '<div class="gcn-thanh' + (vach ? ' vach' : '') + '" aria-hidden="true"><div>' + doan + '</div>' + moc + '</div>';
  }

  function veSo(o, thang, denThangNay) {
    const tb = o.cong ? o.tong / o.cong : null, nut = (d, nhan, tat) => '<button type="button" class="nsh-icon" data-thang="' + d + '" aria-label="' + nhan + '"' + (tat ? ' disabled' : '') + '>' + (d < 0 ? IC.trai : IC.phai) + '</button>';
    return '<div class="gcn-thang">' + nut(-1, 'Tháng trước') + '<b>' + tenThang(thang) + '</b>' + nut(1, 'Tháng sau', denThangNay) + '</div>' +
      '<div class="gcn-so"><div class="chinh"><span>Tổng giờ</span><b>' + nsGio(o.tong) + '</b></div>' +
      '<div><span>Ngày công</span><b>' + so(o.cong) + '</b></div><div><span>TB / ngày công</span><b>' + nsGio(tb) + '</b></div></div>' +
      (o.loi || o.cho ? '<div class="gcn-treo">' +
        (o.loi ? '<button type="button" class="loi" data-toi="loi">' + IC.canh + '<b>' + o.loi + '</b><span>ngày</span> chưa hợp lệ' + IC.phai + '</button>' : '') +
        (o.cho ? '<button type="button" class="cho" data-toi="cho">' + IC.canh + '<b>' + o.cho + '</b><span>ngày</span> chờ duyệt' + IC.phai + '</button>' : '') + '</div>' : '');
  }
  function veLich(o, thang, chon) {
    const hn = nsHomNayVN(), lech = (ngayO(thang + '-01').getDay() + 6) % 7, sn = soNgayThang(thang);
    let h = THU.slice(1).concat('CN').map((t, i) => '<span class="thu' + (i > 4 ? ' cuoi' : '') + '">' + t + '</span>').join('') + '<span class="thu tuan">Tuần</span>', tuan = 0;
    for (let k = 0; k < lech; k++) h += '<span class="o-trong"></span>';
    for (let d = 1; d <= sn; d++) {
      const iso = thang + '-' + pad(d), n = o.ngay[iso], t = ngayO(iso).getDay(), sau = iso > hn;
      const lop = ['o'], lon = n ? (n.gio > 0 ? nsGio(n.gio) : n.k === 'loi' ? 'Lỗi' : n.k === 'cho' ? 'Chờ' : n.k === 'dang' ? 'Đang' : '0') : '';
      if (n) { lop.push(n.k); if (n.gio > 0) lop.push(bac(n.gio)); else lop.push('khong'); tuan += n.gio; } else lop.push(sau ? 'sau' : 'nghi');
      if (iso === hn) lop.push('nay'); if (iso === chon) lop.push('chon');
      const ta = n ? (n.cap.length === 1 ? (n.cap[0].p.gioVao || '…') + '–' + (n.cap[0].p.gioRa || '…') : n.cap.length + ' lượt') : '';
      h += sau ? '<span class="' + lop.join(' ') + '"><i>' + d + '</i></span>' :
        '<button type="button" class="' + lop.join(' ') + '" data-ngay="' + iso + '" aria-label="' + THU_DAI[t] + ' ' + ngayNgan(iso) + (lon ? ': ' + lon : ': không chấm công') + '"><i>' + d + '</i><b>' + lon + '</b><small>' + ta + '</small></button>';
      if (t === 0 || d === sn) {
        if (d === sn && t !== 0) for (let k = t; k < 7; k++) h += '<span class="o-trong"></span>';
        h += '<span class="tuan">' + (tuan > 0 ? nsGio(tuan) : '') + '</span>'; tuan = 0;
      }
    }
    return '<div class="gcn-lich">' + h + '</div>' + chuGiai();
  }
  const chuGiai = () => '<div class="gcn-giai"><span>Ít giờ<i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i>Nhiều</span><span><i class="cho"></i>Chờ duyệt</span><span><i class="loi"></i>Chưa hợp lệ</span></div>';

  // Thẻ ngày đang chọn. q = {sua: được sửa lịch chấm công, xin: được xin bổ sung ca}
  function veThe(o, iso, q) {
    if (!iso) return '<div class="nsh-trong gon">Chọn một ngày trên lịch để xem giờ vào, giờ ra.</div>';
    const n = o.ngay[iso], dau = '<div class="gcn-the-dau"><div><b>' + THU_DAI[ngayO(iso).getDay()] + ', ' + ngayNgan(iso) + '</b><span>' + (n ? (n.cap.length > 1 ? n.cap.length + ' lượt vào ra' : '1 lượt vào ra') : 'Không có chấm công') + '</span></div>' + (n && !(n.k === 'dang' && !n.gio) ? '<strong>' + nsGio(n.gio) + '</strong>' : '') + '</div>';
    const nutSua = q.sua ? '<button type="button" class="nsh-nut nho phu" data-sua="' + iso + '">' + nsIc('but') + 'Sửa lịch chấm công</button>' : '';
    const nutXin = (loai, ch) => q.xin && iso >= (typeof _bscMinBoSung === 'function' ? _bscMinBoSung() : '') ? '<button type="button" class="nsh-nut nho" data-xin="' + iso + '" data-loai="' + loai + '" data-ch="' + esc(ch || '') + '">' + nsIc('cong') + 'Xin bổ sung ca</button>' : '';
    if (!n) return dau + (nutSua || q.xin ? '<div class="gcn-nut">' + nutSua + nutXin('', '') + '</div>' : '');
    const dong = n.cap.map(c => '<div class="gcn-cap"><div><b>' + gioVaoRa(c) + '</b><span>' + (c.ch || '–') + '</span></div>' + (c.p.hopLe || c.g > 0 ? '<strong' + (c.p.hopLe ? '' : ' class="mo"') + '>' + nsGio(c.g) + '</strong>' : '<strong class="trong">–</strong>') +
      (c.t.k === 'ok' ? '' : '<p><span class="nsh-nhan-tt ' + (c.t.k === 'dang' ? '' : c.t.k) + '">' + c.t.chu + '</span>' + (c.t.lyDo ? '<span>' + esc(c.t.lyDo) + '</span>' : '') + '</p>') +
      (c.t.tuChoi ? '<p class="ly">Lý do: ' + esc(c.t.tuChoi) + '</p>' : '') + '</div>').join('');
    const thieu = n.cap.find(c => c.t.bs);
    const nut = nutSua + (thieu ? nutXin(thieu.p.lyDo === 'THIEU_VAO' ? 'VAO_CA' : 'RA_CA', thieu.p.maCHVao || thieu.p.maCHRa) : '');
    return dau + thanhCa(n, true) + dong + (n.treo > 0 ? '<div class="gcn-ghi">Chưa tính vào tổng: <b>' + nsGio(n.treo) + '</b></div>' : '') + (nut ? '<div class="gcn-nut">' + nut + '</div>' : '');
  }
  function veDs(o, chon) {
    const ds = Object.values(o.ngay).sort((a, b) => a.iso < b.iso ? 1 : -1);
    if (!ds.length) return '';
    return '<div class="gcn-ds-dau"><b>Theo ngày</b><span>' + ds.length + ' ngày' + (o.chinh ? ' · ' + o.chinh : '') + '</span></div>' + ds.map(n => {
      const x = n.cap.find(c => c.t.k === n.k) || n.cap[0];
      const noi = Array.from(new Set(n.cap.map(c => c.ch))).filter(c => c && c !== o.chinh).join(', ');
      return '<button type="button" class="gcn-dong' + (n.iso === chon ? ' on' : '') + '" data-ngay="' + n.iso + '"><span class="ng"><b>' + n.iso.slice(8) + '</b>' + THU[ngayO(n.iso).getDay()] + '</span>' +
        '<span class="gi"><b>' + n.cap.map(gioVaoRa).join(' · ') + '</b>' + thanhCa(n) + (noi ? '<small>' + noi + '</small>' : '') + '</span>' +
        '<span class="tt">' + (n.k === 'ok' ? '' : '<em class="nsh-nhan-tt ' + (n.k === 'dang' ? '' : n.k) + '">' + x.t.chu + '</em>') + '</span>' +
        '<strong>' + (n.gio > 0 || n.k !== 'dang' ? nsGio(n.gio) : '–') + '</strong></button>';
    }).join('');
  }

  // Một khung người: giữ dữ liệu + vẽ lại từng phần. cho = {goc, ma, q, thang, doiThang(t)}
  function KhungNguoi(goc, q, doiThang) {
    const K = { goc, ma: '', thang: '', o: null, chon: '', lan: 0 };
    goc.innerHTML = '<section class="trai"><div class="nsh-the gcn-tong"></div><div class="nsh-the gcn-khung-lich"></div></section><section class="phai"><div class="nsh-the gcn-the"></div><div class="gcn-ds"></div></section>';
    const e = s => goc.querySelector(s);
    K.ve = function () {
      const nay = K.thang >= nsHomNayVN().slice(0, 7);
      e('.gcn-tong').innerHTML = veSo(K.o, K.thang, nay);
      e('.gcn-khung-lich').innerHTML = veLich(K.o, K.thang, K.chon);
      const co = Object.keys(K.o.ngay).length;
      e('.gcn-the').innerHTML = co || K.chon ? veThe(K.o, K.chon, q) : trong('Chưa có giờ công', tenThang(K.thang) + ' chưa có lượt chấm công nào.');
      const d = e('.gcn-ds'); d.innerHTML = veDs(K.o, K.chon); d.style.display = co ? '' : 'none';
    };
    K.chonNgay = function (iso, cuon) {
      K.chon = iso;
      goc.querySelectorAll('.gcn-lich .o.chon,.gcn-dong.on').forEach(x => x.classList.remove('chon', 'on'));
      const o = goc.querySelector('.gcn-lich .o[data-ngay="' + iso + '"]'), d = goc.querySelector('.gcn-dong[data-ngay="' + iso + '"]');
      if (o) o.classList.add('chon'); if (d) d.classList.add('on');
      const t = e('.gcn-the'); t.innerHTML = veThe(K.o, iso, q);
      if (cuon) { const r = t.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 90) t.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    };
    K.tai = function (ma, thang, giu) {
      const moi = ma !== K.ma || !K.o, lan = ++K.lan; K.ma = ma;
      if (moi) { K.o = null; e('.gcn-tong').innerHTML = '<div class="nsh-cho" style="height:112px"></div>'; e('.gcn-khung-lich').innerHTML = '<div class="nsh-cho" style="height:300px"></div>'; e('.gcn-the').innerHTML = '<div class="nsh-cho" style="height:64px"></div>'; e('.gcn-ds').style.display = 'none'; }
      else goc.classList.add('cho-tai');
      return goiMotNguoi(ma, thang).then(o => {
        if (lan !== K.lan) return;
        if (!giu || K.thang !== thang) {   // chọn sẵn: hôm nay nếu có, không thì ngày gần nhất có chấm công
          const ds = Object.keys(o.ngay).sort(), hn = nsHomNayVN(); K.chon = o.ngay[hn] ? hn : (ds[ds.length - 1] || '');
        }
        K.o = o; K.thang = thang; K.ve();
      }).catch(() => {
        if (lan !== K.lan) return;
        K.o = null; K.thang = thang; goc.querySelectorAll('.gcn-the,.gcn-ds,.gcn-khung-lich').forEach(x => { x.innerHTML = ''; x.style.display = 'none'; });
        e('.gcn-tong').innerHTML = '<div class="gcn-thang"><button type="button" class="nsh-icon" data-thang="-1" aria-label="Tháng trước">' + IC.trai + '</button><b>' + tenThang(thang) + '</b><button type="button" class="nsh-icon" data-thang="1" aria-label="Tháng sau">' + IC.phai + '</button></div>' + nsLoiHtml('', q.thuLai);
      }).then(() => { if (lan === K.lan) { goc.classList.remove('cho-tai'); if (K.o) goc.querySelectorAll('.gcn-the,.gcn-khung-lich').forEach(x => x.style.removeProperty('display')); } });
    };
    goc.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.thang) { const t = congThang(K.thang, +b.dataset.thang); if (t <= nsHomNayVN().slice(0, 7)) doiThang(t); return; }
      if (b.dataset.ngay) return K.chonNgay(b.dataset.ngay, true);
      if (b.dataset.toi) { const ds = Object.values(K.o.ngay).filter(n => n.k === b.dataset.toi).map(n => n.iso).sort(), i = ds.indexOf(K.chon); return K.chonNgay(ds[(i + 1) % ds.length], true); }   // bấm tiếp → ngày kế
      if (b.dataset.sua) return moSua(K, b.dataset.sua);
      if (b.dataset.xin) return moXin(b.dataset);
    });
    return K;
  }
  // Nhân viên: mở hộp Xin bổ sung ca sẵn có, điền trước ngày + loại + cửa hàng
  async function moXin(d) {
    if (typeof moModalBoSungCa !== 'function') return;
    await moModalBoSungCa();
    const n = $('bsc-ngay'); if (n && d.xin >= n.min) { n.value = d.xin; n.dispatchEvent(new Event('change', { bubbles: true })); }
    if (d.loai && $('bsc-loai')) { $('bsc-loai').value = d.loai; $('bsc-loai').dispatchEvent(new Event('change', { bubbles: true })); }
    const ten = d.ch && window._bscChMap && window._bscChMap[d.ch];
    if (ten && $('bsc-ch')) { $('bsc-ch').value = d.ch; $('bsc-ch-inp').value = ten + ' (' + d.ch + ')'; }
  }
  // Quản lý: mở hộp Sửa lịch chấm công sẵn có; đóng hộp thì tải lại người đang xem
  function moSua(K, iso) {
    if (typeof adm2OpenSuaLog !== 'function') return;
    const goc = window.adm2CloseSuaLog;
    if (goc && !goc._gcn) {
      const moi = function () { const r = goc.apply(this, arguments); const f = moi._xong; moi._xong = null; if (f) f(); return r; };
      moi._gcn = true; window.adm2CloseSuaLog = moi;
    }
    window.adm2CloseSuaLog._xong = () => { if (K.ma && !(typeof _suaLogState !== 'undefined' && _suaLogState.daSuaGio === false)) { K.tai(K.ma, K.thang, true); Q.cu = true; } };
    adm2OpenSuaLog(K.ma, iso, '');
  }

  /* ═════════════════ 2. CỦA TÔI ═════════════════ */
  let toi = null;
  // quyền nạp sau khi mở app → hỏi lúc vẽ, không hỏi một lần rồi nhớ
  const duocXin = () => typeof moModalBoSungCa === 'function' && (['NV', 'CTV'].includes(SESSION.vaiTro) || /^QLBH/.test(SESSION.vaiTro || '')) && (typeof coQuyen !== 'function' || coQuyen('donnghi.tao'));
  window.taiGioCong = function () {
    if (!SESSION) return;
    const goc = $('gcn-toi'); if (!goc) return;
    if (!toi) {
      toi = KhungNguoi(goc, { get xin() { return duocXin(); }, thuLai: 'taiGioCong()' }, t => { gcThang = t; taiGioCong(); });
    }
    return toi.tai(SESSION.ma, gcThang, toi.ma === SESSION.ma);
  };
  window.doiThang = function (d) { const t = congThang(gcThang, d); if (t > nsHomNayVN().slice(0, 7)) return; gcThang = t; taiGioCong(); };

  /* ═════════════════ 3. QUẢN LÝ ═════════════════ */
  const KV_THU_TU = ['Hà Nội', 'Bắc Trung Bộ', 'Trung Tây Nguyên', 'Hồ Chí Minh', 'Đông Nam Bộ', 'Tây Nam Bộ'];
  const LO = 60;   // số dòng vẽ mỗi lượt
  // cd: thang|khoang · xem: ch (chỉ điện thoại)|nv|bang · kv, ch: đang chọn · loi: chỉ người có ngày chưa hợp lệ
  const Q = { cd: 'thang', xem: 'nv', kv: '', ch: '', loi: false, sx: { nv: ['ph', -1], ch: ['ph', -1] }, hien: LO, ds: [], lan: 0, khoa: '', cu: false };
  const laCH = () => !!(SESSION && SESSION.vaiTro === 'CUA_HANG');
  const mayTinh = () => window.matchMedia('(min-width:900px)').matches;

  function kvNgan(kv) {
    if (!kv) return 'Khác';
    const k = nsBoDau(kv).replace(/^khu vuc\s+/, '');
    if (/ho chi minh|^hcm$/.test(k)) return 'Hồ Chí Minh';
    if (/ha noi|^hn$/.test(k)) return 'Hà Nội';
    if (k.includes('bac trung')) return 'Bắc Trung Bộ';
    if (k.includes('trung tay nguyen')) return 'Trung Tây Nguyên';
    if (k.includes('dong nam')) return 'Đông Nam Bộ';
    if (k.includes('tay nam')) return 'Tây Nam Bộ';
    return kv.replace(/^khu vực\s+/i, '');
  }
  const phutChu = s => { const g = /(\d+)g/.exec(s || ''), p = /(\d+)p/.exec(s || ''); return (g ? +g[1] : 0) * 60 + (p ? +p[1] : 0); };

  // Danh mục cửa hàng + nhân viên (để biết khu vực), giữ 10 phút
  let dm = null, dmLuc = 0;
  function danhMuc() {
    if (dm && Date.now() - dmLuc < 6e5) return Promise.resolve(dm);
    return Promise.all([supa.from('cua_hang').select('ma_ch, ten_ch, khu_vuc'), supa.from('nhan_vien').select('ma_nv, ma_ch_mac_dinh, khu_vuc').eq('trang_thai', 'ACTIVE')]).then(([c, n]) => {
      const r = { ch: {}, ten: {}, nv: {} };
      (c.data || []).forEach(x => { r.ch[x.ma_ch] = x.khu_vuc || ''; if (x.ten_ch) r.ten[x.ten_ch.toLowerCase()] = x.khu_vuc || ''; });
      (n.data || []).forEach(x => { r.nv[x.ma_nv] = x.khu_vuc || r.ch[x.ma_ch_mac_dinh] || ''; });
      if ((c.data || []).length) { dm = r; dmLuc = Date.now(); }
      return r;
    });
  }
  // Chuẩn hóa: {nv, ten, ch (mã), tch, kv, ng, ph (phút được tính), tt: 1 hợp lệ | 0 chưa hợp lệ | 2 hôm nay đang trong ca}
  function chuan(rows, m) {
    const hn = nsHomNayVN(), ra = [];
    rows.forEach(r => {
      const nv = r.maNV || r.ma_nv || '', ch = r.maCH || r.ma_ch || '', tch = r.cuaHang || r.cua_hang || ch || 'Chưa rõ cửa hàng', tt0 = r.trangThai;
      const ok = tt0 === 'ĐỦ CA' || tt0 === 'HOÀN THÀNH' || tt0 === 'DUYET_KHONG_CONG';
      ra.push({ nv, ten: r.tenNV || nv, ch: ch || tch, tch, kv: kvNgan(r.khuVuc || r.khu_vuc || m.ch[ch] || m.ten[tch.toLowerCase()] || m.nv[nv] || ''), ng: r.ngay,
        ph: ok ? (r.tongPhut != null ? Number(r.tongPhut) || 0 : phutChu(r.tongGioCong)) : 0, tt: ok ? 1 : (tt0 === 'THIẾU RA CA' && r.ngay === hn ? 2 : 0), ly: ok ? '' : _nsHoa(tt0 || '') });
    });
    return ra;
  }

  const ky = () => Q.cd === 'thang' ? { tu: gcThangQL + '-01', den: gcThangQL + '-' + pad(soNgayThang(gcThangQL)) } : { tu: $('gcql-tu').value, den: $('gcql-den').value };
  const soNgayKy = () => { const k = ky(); return nsSoNgayKy(k.tu, k.den); };

  function dungKhung() {
    const g = $('gcm-ql'); if (!g || g.firstChild) return g;
    g.innerHTML =
      '<div class="nsq-cu gcm-cu"><div class="nsh-doan" role="group" aria-label="Cách xem thời gian"><button type="button" data-cd="thang" class="on">Tháng</button><button type="button" data-cd="khoang">Khoảng ngày</button></div>' +
      '<div class="gcm-thang"><button type="button" class="nsh-icon" data-tt="-1" aria-label="Tháng trước">' + IC.trai + '</button><b></b><button type="button" class="nsh-icon" data-tt="1" aria-label="Tháng sau">' + IC.phai + '</button></div>' +
      '<div class="gcm-khoang" hidden><input type="date" class="nsh-o" id="gcql-tu" aria-label="Từ ngày"><span>đến</span><input type="date" class="nsh-o" id="gcql-den" aria-label="Đến ngày"></div>' +
      '<div class="gcm-nhanh" hidden><button type="button" class="nsq-nut" data-nhanh="7">7 ngày</button><button type="button" class="nsq-nut" data-nhanh="30">30 ngày</button></div>' +
      '<input type="search" class="nsh-o tim" id="gcql-search" placeholder="Tìm tên, mã nhân viên, cửa hàng" autocomplete="off" aria-label="Tìm nhân viên hoặc cửa hàng"></div>' +
      '<div class="gcm-kv-dai" id="gcm-kv" role="group" aria-label="Khu vực"></div>' +
      '<div class="nsq-so-dai gcm-so" id="gcm-so"></div>' +
      '<div class="gcm-dau"><div class="gcm-vt" id="gcm-vt"></div><div class="nsh-doan gcm-xem" role="group" aria-label="Cách xem"><button type="button" data-xem="ch">Cửa hàng</button><button type="button" data-xem="nv">Nhân viên</button><button type="button" data-xem="bang">Bảng ngày</button></div></div>' +
      '<div class="gcm-than" id="gcm-than" data-xem="nv"><div class="gcm-ch" id="gcm-ch"></div><div class="nsq-ds gcm-nv" id="gcm-nv"></div><div class="gcm-bang" id="gcm-bang"></div></div>';
    if (laCH()) g.classList.add('mot');
    if (!mayTinh() && !laCH()) Q.xem = 'ch';
    let hen = 0;
    $('gcql-search').addEventListener('input', () => { clearTimeout(hen); hen = setTimeout(() => { Q.hien = LO; if ($('gcql-search').value.trim() && Q.xem === 'ch') datXem('nv'); ve(); }, 120); });
    ['gcql-tu', 'gcql-den'].forEach(id => $(id).addEventListener('change', () => { const a = $('gcql-tu'), b = $('gcql-den'); if (!a.value || !b.value) return; if (a.value > b.value) { if (id === 'gcql-tu') b.value = a.value; else a.value = b.value; } tai(); }));
    g.addEventListener('click', bam);
    g.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.nsq-dong[data-nv]')) { e.preventDefault(); e.target.click(); } });
    meo($('gcm-bang'));
    return g;
  }
  function datXem(x) { Q.xem = x; const t = $('gcm-than'); if (t) t.dataset.xem = x; }
  function bam(e) {
    const b = e.target.closest('[data-cd],[data-tt],[data-nhanh],[data-kv],[data-ch],[data-nv],[data-sx],[data-xem],[data-them],[data-loi],[data-bo]'); if (!b || b.disabled || b.id === 'gcm-than') return;
    const d = b.dataset;
    if (d.cd) return datCD(d.cd);
    if (d.tt) return doiThangQL(+d.tt);
    if (d.nhanh) { const hn = nsHomNayVN(); $('gcql-den').value = hn; $('gcql-tu').value = congNgay(hn, 1 - d.nhanh); return tai(); }
    if (d.kv != null) { Q.kv = d.kv; Q.ch = ''; Q.hien = LO; if (!mayTinh() && Q.xem === 'nv') datXem('ch'); ve(); return ghiMoc(); }
    if (d.bo != null) { Q.ch = ''; Q.hien = LO; if (!mayTinh() && Q.xem === 'nv') datXem('ch'); ve(); return ghiMoc(); }
    if (d.ch != null) {
      Q.ch = Q.ch === d.ch && mayTinh() ? '' : d.ch; Q.hien = LO; if (Q.xem === 'ch' && !mayTinh()) datXem('nv');
      ve(true); if (!mayTinh()) cuonLen(); return ghiMoc();
    }
    if (d.xem) { if (d.xem === 'ch') Q.ch = ''; datXem(d.xem); Q.hien = LO; ve(); return ghiMoc(); }
    if (d.loi != null) { Q.loi = !Q.loi; Q.sx.nv = [Q.loi ? 'loi' : 'ph', -1]; Q.hien = LO; if (Q.xem === 'ch') datXem('nv'); ve(); return; }
    if (d.sx) { const s = Q.sx.nv; if (s[0] === d.sx) s[1] = -s[1]; else Q.sx.nv = [d.sx, d.sx === 'ten' ? 1 : -1]; Q.hien = LO; return ve(); }
    if (d.them != null) { Q.hien += LO * 2; return ve(); }
    if (d.nv) moNguoi(d.nv);
  }
  function cuonLen() { const t = document.querySelector('#gcm-ql .gcm-dau'); if (t) window.scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + scrollY - 84), behavior: 'auto' }); }
  // Nút lùi của máy: cửa hàng đang mở → về danh sách cửa hàng
  function ghiMoc() { if (typeof nsGhiTrang === 'function') nsGhiTrang(); }
  window.nsTabTrang = window.nsTabTrang || {};
  window.nsTabTrang['giocong-ql'] = {
    lay: () => mayTinh() ? '' : [Q.xem, Q.kv, Q.ch].join('|'),
    chon: t => { if (!t || mayTinh() || !$('gcm-than')) return; const x = t.split('|'); datXem(x[0] || 'ch'); Q.kv = x[1] || ''; Q.ch = x[2] || ''; Q.hien = LO; if (Q.ds.length) ve(); }
  };

  function datCD(cd) {
    Q.cd = cd; const g = $('gcm-ql'), thang = cd === 'thang';
    g.querySelectorAll('[data-cd]').forEach(b => b.classList.toggle('on', b.dataset.cd === cd));
    g.querySelector('.gcm-thang').hidden = !thang; g.querySelector('.gcm-khoang').hidden = thang; g.querySelector('.gcm-nhanh').hidden = thang;
    if (!thang && !$('gcql-tu').value) { const hn = nsHomNayVN(); $('gcql-tu').value = hn.slice(0, 8) + '01'; $('gcql-den').value = hn; }
    if (!thang && typeof nsQuetThanhPhan === 'function') nsQuetThanhPhan(g);   // ô ngày kiểu dd/mm/yyyy
    tai();
  }
  window.doiThangQL = function (d) { const t = congThang(gcThangQL, d); if (t > nsHomNayVN().slice(0, 7)) return; gcThangQL = t; tai(); };

  window.taiGioCongQL = function () {
    if (!SESSION || !dungKhung()) return;
    const pg = $('page-giocong-ql'), x = $('gcm-xuat');
    if (laCH()) { const s = pg.querySelector('.cc-hero-page-sub'); if (s) s.textContent = 'Nhân viên chấm công tại cửa hàng của bạn'; }
    if (x) x.hidden = laCH();
    return tai();
  };
  function tai() {
    const k = ky(); if (!k.tu || !k.den) return;
    const g = $('gcm-ql'), nay = nsHomNayVN().slice(0, 7);
    g.querySelector('.gcm-thang b').textContent = tenThang(gcThangQL);
    g.querySelector('[data-tt="1"]').disabled = gcThangQL >= nay;
    const khoa = k.tu + '|' + k.den, lan = ++Q.lan;
    if (Q.khoa) g.classList.add('cho-tai'); else veCho();
    const thang = []; for (let t = k.tu.slice(0, 7); t <= k.den.slice(0, 7); t = congThang(t, 1)) thang.push(t);
    return Promise.all([danhMuc()].concat(thang.map(t => supa.rpc('fn_get_tong_hop_thang_all', { p_thang: t }).then(r => { if (r.error || !r.data) throw r.error || new Error('trống'); return r.data; })))).then(kq => {
      if (lan !== Q.lan) return;
      let rows = [].concat.apply([], kq.slice(1)).filter(r => r.ngay >= k.tu && r.ngay <= k.den);
      if (laCH() && SESSION.cuaHangMa) rows = _locPhanQuyenCH(rows.filter(r => (r.maCH || r.ma_ch || '') === SESSION.cuaHangMa));   // cửa hàng chỉ thấy người chấm công TẠI cửa hàng mình
      gcDataQL = rows; Q.ds = chuan(rows, kq[0]); Q.khoa = khoa; Q.cu = false; Q.hien = LO;
      g.classList.remove('hong'); tkKhuVuc(); ve();
    }).catch(() => {
      if (lan !== Q.lan) return;
      Q.khoa = ''; Q.ds = []; g.classList.add('hong');
      $('gcm-than').innerHTML = nsLoiHtml('', 'taiGioCongQL()'); ['gcm-kv', 'gcm-so', 'gcm-vt'].forEach(i => { $(i).innerHTML = ''; });
    }).then(() => { if (lan === Q.lan) g.classList.remove('cho-tai'); });
  }
  function veCho() {
    khoiThan();
    $('gcm-kv').innerHTML = laCH() ? '' : Array(7).fill('<div class="nsh-cho gcm-kv"></div>').join('');
    $('gcm-so').innerHTML = Array(5).fill('<div><span>&nbsp;</span><b class="nsh-cho" style="width:72px"></b></div>').join('');
    $('gcm-ch').innerHTML = $('gcm-bang').innerHTML = '';
    $('gcm-nv').innerHTML = Array(8).fill('<div class="nsq-dong cho"><div class="nsh-cho" style="height:18px;grid-column:1/-1"></div></div>').join('');
  }
  function khoiThan() {   // sau khi báo lỗi, dựng lại 3 khung
    const t = $('gcm-than'); if ($('gcm-nv')) return;
    t.innerHTML = '<div class="gcm-ch" id="gcm-ch"></div><div class="nsq-ds gcm-nv" id="gcm-nv"></div><div class="gcm-bang" id="gcm-bang"></div>'; meo($('gcm-bang'));
  }

  // ── thống kê ──
  function tkKhuVuc() {
    const m = {}; let tong = 0; const ch = new Set(), nv = new Set();
    Q.ds.forEach(r => {
      if (r.tt !== 1) return;
      const k = m[r.kv] || (m[r.kv] = { ten: r.kv, ph: 0, ch: new Set(), nv: new Set() });
      k.ph += r.ph; k.ch.add(r.ch); k.nv.add(r.nv); tong += r.ph; ch.add(r.ch); nv.add(r.nv);
    });
    const co = Object.keys(m), ds = KV_THU_TU.filter(k => m[k]).concat(co.filter(k => !KV_THU_TU.includes(k) && k !== 'Khác').sort((a, b) => a.localeCompare(b, 'vi')), m['Khác'] ? ['Khác'] : []);
    Q.tkKv = [{ ten: '', ph: tong, ch, nv }].concat(ds.map(k => m[k]));
    if (Q.kv && !m[Q.kv]) { Q.kv = ''; Q.ch = ''; }
  }
  function gom(ds) {
    const nv = new Map(), ch = new Map(), ngLam = new Map(); let ph = 0, cong = 0, loi = 0;
    ds.forEach(r => {
      let n = nv.get(r.nv); if (!n) nv.set(r.nv, n = { nv: r.nv, ten: r.ten, ph: 0, cong: 0, loi: 0, dang: false, noi: new Map(), ng: {} });
      let c = ch.get(r.ch); if (!c) ch.set(r.ch, c = { ch: r.ch, ten: r.tch, ph: 0, nv: new Set(), loi: 0 });
      let o = n.ng[r.ng]; if (!o) o = n.ng[r.ng] = { ph: 0, ok: false, loi: false, dang: false, ly: '', noi: [] };
      o.noi.push(r.tch); n.noi.set(r.tch, (n.noi.get(r.tch) || 0) + 1 + r.ph);
      if (r.tt === 1) { n.ph += r.ph; c.ph += r.ph; ph += r.ph; o.ph += r.ph; c.nv.add(r.nv); if (!o.ok) { o.ok = true; n.cong++; cong++; ngLam.set(r.ng, (ngLam.get(r.ng) || 0) + 1); } }
      else if (r.tt === 2) { o.dang = n.dang = true; }
      else { c.loi++; o.ly = r.ly; if (!o.loi) { o.loi = true; n.loi++; loi++; } }
    });
    nv.forEach(n => { n.tb = n.cong ? n.ph / n.cong : 0; const x = Array.from(n.noi).sort((a, b) => b[1] - a[1]); n.chTen = x[0] ? x[0][0] : ''; n.chThem = x.length - 1; });
    let nguoi = 0; nv.forEach(n => { if (n.cong) nguoi++; });
    return { nv, ch, ph, cong, loi, nguoi, ngLam };
  }

  // ── vẽ ──
  function ve(giuCuon) {
    khoiThan();
    const q = $('gcql-search').value.trim(), g = $('gcm-ql'), than = $('gcm-than');
    if (mayTinh() && Q.xem === 'ch') Q.xem = 'nv'; than.dataset.xem = Q.xem;
    let pv = Q.kv ? Q.ds.filter(r => r.kv === Q.kv) : Q.ds;
    if (q) { const s = nsBoDau(q), nho = {}, hop = t => t in nho ? nho[t] : (nho[t] = nsBoDau(t).includes(s)); pv = pv.filter(r => hop(r.nv) || hop(r.ten) || hop(r.tch) || hop(r.kv)); }
    const A = gom(pv); if (Q.ch && !A.ch.has(Q.ch)) Q.ch = '';
    const B = Q.ch ? gom(pv.filter(r => r.ch === Q.ch)) : A;
    if (!B.loi) Q.loi = false;
    g.classList.toggle('mo-ch', !!Q.ch);
    veKv(); veSoDai(B, A); veViTri(A, B, q);
    const s = Q.sx.nv, ds = Array.from(B.nv.values()).filter(n => Q.loi ? n.loi : n.cong);
    ds.sort((a, b) => (s[0] === 'ten' ? a.ten.localeCompare(b.ten, 'vi') * s[1] : (a[s[0]] - b[s[0]]) * s[1]) || a.ten.localeCompare(b.ten, 'vi'));
    Q.nguoi = ds;
    const coGi = Q.ds.length, rong = !ds.length ? trong(q ? 'Không tìm thấy' : 'Chưa có giờ công', q ? 'Thử tên, mã nhân viên hoặc cửa hàng khác.' : (coGi ? 'Chưa có ngày công hợp lệ trong phạm vi đang chọn.' : 'Kỳ này chưa có dữ liệu chấm công.')) : '';
    if (!laCH()) veCuaHang(A, giuCuon);
    if (Q.xem === 'bang') { $('gcm-nv').innerHTML = ''; veBang(ds, B, rong); } else { $('gcm-bang').innerHTML = ''; veNhanVien(ds, rong); }
  }
  function veKv() {
    const o = $('gcm-kv'); if (laCH()) return;
    const max = Math.max.apply(null, Q.tkKv.slice(1).map(k => k.ph).concat(1)), sn = soNgayKy(), cuon = o.scrollLeft;
    o.innerHTML = Q.tkKv.map((k, i) => '<button type="button" class="gcm-kv' + (k.ten === Q.kv ? ' on' : '') + '" data-kv="' + esc(k.ten) + '" aria-pressed="' + (k.ten === Q.kv) + '"><span>' + esc(k.ten || 'Tất cả') + '</span><b>' + nsGioPhut(k.ph) + '</b><small>' + so(k.ch.size) + ' CH · ' + so(k.nv.size) + ' NV</small><small class="tb">TB/ngày ' + nsTbNgay(k.ph / 60, sn) + '</small><i style="--t:' + (i ? k.ph / max * 100 : 100).toFixed(1) + '%"></i></button>').join('');
    o.scrollLeft = cuon;
    const on = o.querySelector('.on'); if (on && !mayTinh()) { const a = on.offsetLeft - o.offsetLeft; if (a < o.scrollLeft || a + on.offsetWidth > o.scrollLeft + o.clientWidth) o.scrollLeft = a - 16; }
  }
  function veSoDai(B) {
    const sn = soNgayKy(), tb = t => '<small>TB/ngày <strong>' + nsTbNgay(t, sn) + '</strong></small>';
    $('gcm-so').innerHTML = '<div class="tong"><span>Tổng giờ</span><b>' + nsGioPhut(B.ph) + '</b>' + tb(B.ph / 60) + '</div><div><span>Ngày công</span><b>' + so(B.cong) + '</b>' + tb(B.cong) + '</div>' +
      '<div><span>TB / ngày công</span><b>' + (B.cong ? nsGioPhut(B.ph / B.cong) : '–') + '</b><small>mỗi người</small></div><div class="ns"><span>Nhân sự</span><b>' + so(B.nguoi) + '</b><small>' + (B.nguoi ? 'TB ' + nsGioPhut(B.ph / B.nguoi) + ' mỗi người' : '&nbsp;') + '</small></div>' +
      '<button type="button" class="hl' + (B.loi ? ' co' : '') + (Q.loi ? ' on' : '') + '" data-loi aria-pressed="' + Q.loi + '"' + (B.loi ? '' : ' disabled') + '><span>Ngày chưa hợp lệ</span><b>' + so(B.loi) + '</b><small>' + (B.loi ? (Q.loi ? 'Bỏ lọc' : 'Bấm để xem') : 'Không có') + '</small></button>';
  }
  function veViTri(A, B, q) {
    const g = $('gcm-ql'), tch = Q.ch ? A.ch.get(Q.ch).ten : '', kv = Q.kv || 'Tất cả khu vực';
    $('gcm-vt').innerHTML = (Q.ch ? '<button type="button" class="nsh-icon lui" data-bo aria-label="Về danh sách cửa hàng">' + IC.trai + '</button>' : '') +
      '<div><b>' + esc(laCH() ? (SESSION.cuaHangTen || SESSION.ten || 'Cửa hàng') : tch || kv) + '</b><span>' + (laCH() ? '' : Q.ch ? esc(kvCua(Q.ch)) + ' · ' : so(A.ch.size) + ' cửa hàng · ') + (Q.loi ? so(Array.from(B.nv.values()).filter(n => n.loi).length) + ' nhân viên có ngày chưa hợp lệ' : so(B.nguoi) + ' nhân viên') + (q ? ' khớp “' + esc(q) + '”' : '') + '</span></div>' +
      (Q.ch ? '<button type="button" class="nsq-nut bo" data-bo>' + IC.x + 'Bỏ chọn cửa hàng</button>' : '');
    g.querySelectorAll('.gcm-xem [data-xem]').forEach(b => b.classList.toggle('on', b.dataset.xem === Q.xem));
  }
  const kvCua = ch => (Q.ds.find(r => r.ch === ch) || {}).kv || '';
  function veCuaHang(A, giuCuon) {
    const o = $('gcm-ch'), cu = o.querySelector('.cuon'), cuon = cu ? cu.scrollTop : 0, sn = soNgayKy();
    const ds = Array.from(A.ch.values()).filter(c => c.ph || c.loi).sort((a, b) => b.ph - a.ph || a.ten.localeCompare(b.ten, 'vi')), max = ds[0] ? ds[0].ph || 1 : 1;
    o.innerHTML = '<div class="gcm-ch-dau"><b>Cửa hàng</b><span>Tổng giờ</span></div><div class="cuon">' + (ds.length ? ds.map(c =>
      '<button type="button" class="gcm-ch-dong' + (c.ch === Q.ch ? ' on' : '') + '" data-ch="' + esc(c.ch) + '" aria-pressed="' + (c.ch === Q.ch) + '"><span class="ten">' + esc(c.ten) + '</span><b>' + nsGioPhut(c.ph) + '</b><small>' + so(c.nv.size) + ' NV · TB/ngày ' + nsTbNgay(c.ph / 60, sn) + (c.loi ? ' · <em>' + c.loi + ' chưa hợp lệ</em>' : '') + '</small><i style="--t:' + (c.ph / max * 100).toFixed(1) + '%"></i></button>').join('') : trong('Không có cửa hàng nào')) + '</div>';
    if (giuCuon || Q.ch) o.querySelector('.cuon').scrollTop = cuon;
  }
  const dauSx = (k, ten, lop) => '<button type="button" data-sx="' + k + '" class="' + lop + (Q.sx.nv[0] === k ? ' on' : '') + '" aria-label="Sắp xếp theo ' + ten.toLowerCase() + '">' + ten + (Q.sx.nv[0] === k ? (Q.sx.nv[1] < 0 ? IC.xuong : IC.len) : '') + '</button>';
  const themNut = (con, lop) => con > 0 ? '<div class="nsq-chan ' + (lop || '') + '"><span>Còn ' + so(con) + ' nhân viên</span><button type="button" class="nsq-nut" data-them>Xem thêm</button></div>' : '';
  function veNhanVien(ds, rong) {
    const o = $('gcm-nv'); if (rong) { o.innerHTML = rong; return; }
    const max = Math.max.apply(null, ds.map(n => n.ph).concat(1));
    o.innerHTML = '<div class="nsq-dau">' + dauSx('ten', 'Nhân viên', '') + dauSx('cong', 'Ngày công', 'giua') + dauSx('ph', 'Tổng giờ', 'gio') + dauSx('tb', 'TB / ngày công', 'giua') + dauSx('loi', 'Chưa hợp lệ', 'giua') + '<span></span></div>' + ds.slice(0, Q.hien).map(n =>
      '<div class="nsq-dong" data-nv="' + esc(n.nv) + '" tabindex="0" role="button"><div class="nsq-nguoi">' + _renderAvatar(n.nv, n.ten, 34) + '<div class="nsq-ten"><b>' + esc(n.ten) + '</b><span>' + esc(n.nv) + (Q.ch || laCH() ? '' : ' · ' + esc(n.chTen) + (n.chThem ? ' +' + n.chThem : '')) + '</span></div></div>' +
      '<div class="so"><span class="cong" data-n="ngày công">' + so(n.cong) + '</span><span class="tb" data-n="TB">' + (n.cong ? nsGioPhut(n.tb) : '–') + '</span><span class="loi' + (n.loi ? ' co' : '') + '" data-n="chưa hợp lệ">' + (n.loi || '–') + '</span></div>' +
      '<div class="gio"><b>' + nsGioPhut(n.ph) + '</b><i style="--t:' + (n.ph / max * 100).toFixed(1) + '%"></i></div><span class="mui">' + IC.phai + '</span></div>').join('') + themNut(ds.length - Q.hien);
    canh(o);
  }
  // ── Bảng ngày: hàng = nhân viên, cột = ngày ──
  function veBang(ds, B, rong) {
    const o = $('gcm-bang'); if (rong) { o.innerHTML = '<div class="nsq-ds">' + rong + '</div>'; return; }
    const k = ky(), hn = nsHomNayVN(), ngay = []; for (let d = k.tu; d <= k.den && (Q.cd === 'thang' || d <= hn || d === k.tu); d = congNgay(d, 1)) ngay.push(d);
    const nhieuThang = k.tu.slice(0, 7) !== k.den.slice(0, 7), cu = o.querySelector('.cuon'), cuon = cu ? cu.scrollLeft : null;
    const lopN = ngay.map(d => { const t = ngayO(d).getDay(); return (t === 0 ? ' cn' : '') + (d === hn ? ' nay' : '') + (d > hn ? ' sau' : ''); });
    const dau = '<div class="hang dau">' + dauSx('ten', 'Nhân viên', 'ten') + ngay.map((d, i) => '<span class="n' + lopN[i] + '"><small>' + THU[ngayO(d).getDay()] + '</small>' + (nhieuThang && d.slice(8) === '01' ? Number(d.slice(8)) + '/' + Number(d.slice(5, 7)) : Number(d.slice(8))) + '</span>').join('') + dauSx('cong', 'Công', 'c1') + dauSx('ph', 'Giờ', 'c2') + '</div>' +
      '<div class="hang nguoi"><span class="ten">Số người làm</span>' + ngay.map((d, i) => '<span class="n' + lopN[i] + '">' + (B.ngLam.get(d) ? so(B.ngLam.get(d)) : '') + '</span>').join('') + '<span class="c1">' + so(B.cong) + '</span><span class="c2">' + nsGioPhut(B.ph, 0) + '</span></div>';
    const hang = ds.slice(0, Q.hien).map((n, v) => '<div class="hang" data-nv="' + esc(n.nv) + '" data-v="' + v + '"><span class="ten"><b>' + esc(n.ten) + '</b><small>' + esc(Q.ch || laCH() ? n.nv : n.chTen) + '</small></span>' + ngay.map((d, i) => {
      const x = n.ng[d]; if (!x) return '<span class="n' + lopN[i] + '"></span>';
      const g = x.ph / 60; return '<span class="n o ' + (g > 0 ? bac(g) : x.ok ? 'khong' : '') + (x.loi ? ' loi' : '') + (x.dang && !g ? ' dang' : '') + lopN[i] + '">' + (g > 0 ? nsGio(g) : x.ok ? '0' : x.loi ? '!' : '') + '</span>';
    }).join('') + '<span class="c1">' + n.cong + '</span><span class="c2">' + nsGioPhut(n.ph) + '</span></div>').join('');
    const dauApp = $('main-header');
    o.style.setProperty('--gcm-dinh', (!mayTinh() && dauApp ? dauApp.offsetHeight : 0) + 'px');   // điện thoại: hàng ngày dính ngay dưới đầu app
    o.style.setProperty('--sn', ngay.length);
    o.innerHTML = '<div class="nsq-ds"><div class="ghim"><div class="trong">' + dau + '</div></div><div class="cuon"><div class="trong">' + hang + '</div></div>' + themNut(ds.length - Q.hien) + '<div class="gcm-giai"><span>Ít giờ<i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i>Nhiều giờ</span><span><i class="loi">!</i>Chưa hợp lệ</span><span><i class="dang"></i>Đang trong ca</span><span>Bấm một người để xem chi tiết từng ngày</span></div></div>';
    o._ngay = ngay;
    const a = o.querySelector('.ghim'), b = o.querySelector('.cuon'); let ai = null;
    const noi = (x, y) => x.addEventListener('scroll', () => { if (ai && ai !== x) return; ai = x; y.scrollLeft = x.scrollLeft; clearTimeout(x._h); x._h = setTimeout(() => { ai = null; }, 80); }, { passive: true });
    noi(a, b); noi(b, a);
    // mở lần đầu: cuộn tới ngày gần nhất
    const moc = ngay.filter(d => d <= hn).length, c = b.querySelector('.hang .n'); b.scrollLeft = a.scrollLeft = cuon != null ? cuon : (c ? Math.max(0, moc * c.offsetWidth - (b.clientWidth - (mayTinh() ? 300 : 130))) : 0);
    canh(o);
  }
  function canh(o) {   // cuộn gần tới đáy thì tự vẽ tiếp
    const n = o.querySelector('[data-them]'); if (!n || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); if (n.isConnected) n.click(); } }, { rootMargin: '300px' }); io.observe(n);
  }
  // chữ nổi khi rê chuột vào một ô của Bảng ngày
  function meo(o) {
    if (!o || !window.matchMedia('(hover:hover)').matches) return;
    let t = null;
    o.addEventListener('mouseover', e => {
      const c = e.target.closest('.n.o'), h = c && c.closest('[data-v]'); if (!h) { if (t) t.hidden = true; return; }
      const n = Q.nguoi[+h.dataset.v], d = o._ngay[[].indexOf.call(h.children, c) - 1], x = n && n.ng[d]; if (!x) return;
      if (!t) { t = document.createElement('div'); t.className = 'gcm-meo'; document.body.appendChild(t); }
      t.innerHTML = '<b>' + esc(n.ten) + '</b><span>' + THU_DAI[ngayO(d).getDay()] + ', ' + ngayNgan(d) + '</span><span>' + esc(Array.from(new Set(x.noi)).join(', ')) + '</span>' + (x.ph ? '<strong>' + nsGioPhut(x.ph) + '</strong>' : '') + (x.loi ? '<em>' + esc(x.ly || 'Chưa hợp lệ') + '</em>' : x.dang ? '<span>Đang trong ca</span>' : '');
      t.hidden = false; const r = c.getBoundingClientRect(), w = t.offsetWidth, cao = t.offsetHeight;
      t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; t.style.top = (r.top - cao - 8 > 8 ? r.top - cao - 8 : r.bottom + 8) + 'px';
    });
    o.addEventListener('mouseleave', () => { if (t) t.hidden = true; });
    window.addEventListener('scroll', () => { if (t) t.hidden = true; }, { passive: true, capture: true });
  }

  /* ── Ngăn chi tiết một người ── */
  let ngan = null;
  // cùng điều kiện với nút "Sửa lịch" ở Nhân sự; chức danh đã cấu hình quyền riêng thì theo đúng quyền 'giocong.sua_lich'
  const duocSua = () => !!SESSION && (SESSION.vaiTro === 'ADMIN' || SESSION.vaiTro === 'QLNS') && (!(window.SESSION_DACAUHINH === true || window.SESSION_CORIENG === true) || coQuyen('giocong.sua_lich'));
  function moNguoi(ma) {
    const n = (Q.nguoi || []).find(x => x.nv === ma), ng = n ? Object.keys(n.ng).sort() : [];
    const thang = (ng[ng.length - 1] || ky().den).slice(0, 7); Q.dang = ma;
    _openGioCongChiTiet(ma, n ? n.ten : ma, thang + '-01', n);
  }
  window._openGioCongChiTiet = function (ma, ten, ngay, n) {
    let m = $('gcql-detail-modal');
    if (!m) {
      m = document.createElement('div'); m.id = 'gcql-detail-modal'; m.className = 'nsh-nen gcn-nen'; m.style.display = 'none';
      m.innerHTML = '<div class="nsh-hop ngan gcn-ngan" role="dialog" aria-modal="true" aria-labelledby="gcql-detail-title"><div class="nsh-hop-dau"><div class="nsq-nguoi"><span id="gcql-detail-anh"></span><div class="nsq-ten"><h3 id="gcql-detail-title"></h3><span id="gcql-detail-sub"></span></div></div>' +
        '<div class="gcn-chuyen"><button type="button" class="nsh-icon" data-ke="-1" aria-label="Nhân viên trước">' + IC.len + '</button><button type="button" class="nsh-icon" data-ke="1" aria-label="Nhân viên sau">' + IC.xuong + '</button><button type="button" class="nsh-icon" aria-label="Đóng">' + IC.x + '</button></div></div>' +
        '<div class="nsh-hop-than"><div class="gcn-khung mot"></div></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', e => {
        const b = e.target.closest('.gcn-chuyen button');
        if (e.target === m || (b && !b.dataset.ke)) return _closeGioCongChiTiet();
        if (b) { const ds = Q.nguoi || [], i = ds.findIndex(x => x.nv === Q.dang), k = ds[i + +b.dataset.ke]; if (k) { moNguoi(k.nv); m.querySelector('.nsh-hop-than').scrollTop = 0; } }
      });
      document.addEventListener('keydown', e => { const s = $('adm2-sua-log-modal'); if (e.key === 'Escape' && m.style.display !== 'none' && !(s && s.style.display !== 'none')) _closeGioCongChiTiet(); });
    }
    if (!ngan) {
      ngan = KhungNguoi(m.querySelector('.gcn-khung'), { get sua() { return duocSua(); }, thuLai: '_gcnThuLai()' }, t => ngan.tai(ngan.ma, t));
    }
    const ds = Q.nguoi || [], i = ds.findIndex(x => x.nv === ma); Q.dang = ma;
    m.querySelector('[data-ke="-1"]').disabled = i <= 0; m.querySelector('[data-ke="1"]').disabled = i < 0 || i >= ds.length - 1;
    $('gcql-detail-anh').innerHTML = _renderAvatar(ma, ten, 40); $('gcql-detail-title').textContent = ten;
    $('gcql-detail-sub').textContent = ma + (n && n.chTen ? ' · ' + n.chTen + (n.chThem > 0 ? ' +' + n.chThem : '') : '');
    m.style.display = 'flex';
    return ngan.tai(ma, ngay.slice(0, 7));
  };
  window._gcnThuLai = () => { if (ngan) { ngan.o = null; ngan.tai(ngan.ma, ngan.thang); } };
  window._closeGioCongChiTiet = function () { const m = $('gcql-detail-modal'); if (m) m.style.display = 'none'; if (Q.cu) tai(); };   // vừa sửa lịch chấm công → tải lại bảng

  /* ── Xuất Excel: đúng những người đang lọc, kèm từng ngày ── */
  window.gcXuatExcel = async function (b) {
    if (laCH() || !(Q.nguoi || []).length || typeof _xlsxDownload !== 'function') { nsToast('Chưa có dữ liệu để xuất', 'warn'); return; }
    const k = ky(), hn = nsHomNayVN(), ngay = []; for (let d = k.tu; d <= k.den && d <= hn; d = congNgay(d, 1)) ngay.push(d);
    const g = p => Math.round(p / 6) / 10, kv = {}; Q.ds.forEach(r => { kv[r.tch] = r.kv; });
    const rows = [['Mã NV', 'Họ tên', 'Khu vực', 'Cửa hàng', 'Ngày công', 'Tổng giờ', 'TB giờ / ngày công', 'Ngày chưa hợp lệ'].concat(ngay.map(ngayNgan))].concat(Q.nguoi.map(n => [n.nv, n.ten, kv[n.chTen] || '', n.chTen, n.cong, g(n.ph), n.cong ? g(n.tb) : '', n.loi || ''].concat(ngay.map(d => n.ng[d] && n.ng[d].ok ? g(n.ng[d].ph) : ''))));
    if (b) b.disabled = true;
    try { await _xlsxDownload('GioCong_' + (Q.cd === 'thang' ? gcThangQL : k.tu + '_' + k.den) + (Q.kv ? '_' + nsBoDau(Q.kv).replace(/\s+/g, '') : '') + '.xlsx', 'Giờ công', rows); } catch (e) { nsToast('Không xuất được Excel. Kiểm tra mạng rồi thử lại.', 'err'); }
    if (b) b.disabled = false;
  };
  // xoay máy / đổi cỡ cửa sổ qua mốc 900 → vẽ lại đúng kiểu
  const mq = window.matchMedia('(min-width:900px)'), doi = () => { if (Q.khoa && $('gcm-nv')) ve(); };
  if (mq.addEventListener) mq.addEventListener('change', doi); else if (mq.addListener) mq.addListener(doi);
})();
