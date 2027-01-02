

// ─── QLNS xem lịch ca — accordion phân tầng [SỬA HOÀN TOÀN v8] ──
let lcqlTuan='', lcqlData=null, lcqlMode='kv';
// Trạng thái mở accordion
let _accOpenKV='', _accOpenCH='';

function doiTuanLCQL(delta){
  const d=new Date(_thuHai(lcqlTuan)+'T00:00:00');
  d.setDate(d.getDate()+delta*7);
  lcqlTuan=_tuanISO(d);
  taiLichCaQL();
}

// Tìm kiếm thông minh [FIX v9]
function onLCQLSearch(){
  _accOpenKV=''; _accOpenCH='';
  renderLCQL();
}

let _lcqlAllData = [], _lcqlWeekDays = [];
async function taiLichCaQL(){
  if(typeof _chanXemNS==='function' && _chanXemNS()) return;   // [v18.29] ADMIN/QLNS + CH (xem, lọc client theo cửa hàng); roster read-only không có nút
  if(!lcqlTuan)lcqlTuan=_tuanISO(new Date());
  document.getElementById('lcql-tuan-lbl').textContent=_tuanLabel(lcqlTuan);
  const _ds=document.getElementById('lcql-list');
  if(_ds.querySelector('.gcx-nhom')) _ds.classList.add('gcx-dang-tai');   // [v19] giữ danh sách cũ (mờ) tới khi có dữ liệu mới → không nháy
  else _ds.innerHTML='<div class="nsh-trong">Đang tải...</div>';
  const tuanClean = lcqlTuan.replace('W','');
  const parts = tuanClean.split('-');
  const year = parseInt(parts[0]); const week = parseInt(parts[1]);
  const jan4 = new Date(year, 0, 4);
  const ms = jan4.getTime() + ((1 - (jan4.getDay() || 7)) + (week - 1) * 7) * 86400000;
  const thuHai = new Date(ms);
  const chuNhat = new Date(thuHai.getTime() + 6*86400000);
  // [v9.45] Build yyyy-mm-dd theo local (không dùng toISOString vì lệch timezone)
  const _fmt = d => d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate());
  const tuStr = _fmt(thuHai);
  const denStr = _fmt(chuNhat);
  // [v18.123] 7 ngày của tuần (T2→CN) để view "Theo ngày" hiện ĐỦ tuần, kể cả ngày trống
  _lcqlWeekDays = [];
  for(let _i=0;_i<7;_i++){ _lcqlWeekDays.push(_fmt(new Date(thuHai.getTime()+_i*86400000))); }
  // [FIX #1] CỬA HÀNG: lọc lịch ca THEO CỬA HÀNG NGAY TRÊN SERVER.
  //   Trước đây kéo TOÀN CHUỖI 220 CH rồi lọc client → vượt trần 1000 dòng của Supabase (Max rows)
  //   → dữ liệu bị CẮT NGẦM → roster thiếu ngày NV đăng ký. Scope server đưa kết quả xuống dưới trần.
  const _isCH = (typeof _laCuaHang==='function' && _laCuaHang() && SESSION.cuaHangMa);
  const _maCH = _isCH ? SESSION.cuaHangMa : null;
  let _homeNVList = [];
  if (_isCH) {
    // Lấy TRỌN NV thuộc CH mình (nhỏ, không dính trần) — để scope + đảm bảo có trong nvMap
    const hvRes = await supa.from('nhan_vien').select('ma_nv, ho_ten, ma_ch_mac_dinh, khu_vuc').eq('ma_ch_mac_dinh', _maCH);
    _homeNVList = hvRes.data || [];
  }
  // [v18.123] Tải lịch/đơn THEO TỪNG NGÀY rồi gộp — mỗi ngày < 1000 dòng, tránh trần 1000
  //   của Supabase (view toàn chuỗi 1 tuần >1000 dòng → bị cắt ngầm → thiếu CH/NV đã đăng ký).
  const _orFilter = _isCH
    ? `ma_ch.eq.${_maCH},ma_nv.in.(${_homeNVList.length ? _homeNVList.map(x => '"'+x.ma_nv+'"').join(',') : '"__none__"'})`
    : null;
  const _fetchAllByDay = (table, dateCol) => Promise.all(
    (_lcqlWeekDays.length ? _lcqlWeekDays : [tuStr]).map(day => {
      let q = supa.from(table).select('*').eq(dateCol, day);
      if (_orFilter) q = q.or(_orFilter);
      return q.then(r => r.data || []);
    })
  ).then(arrs => ({ data: [].concat.apply([], arrs) }));
  Promise.all([
    _fetchAllByDay('lich_ca', 'ngay'),
    _fetchAllByDay('don_nghi', 'ngay_nghi'),
    supa.from('nhan_vien').select('ma_nv, ho_ten, ma_ch_mac_dinh, khu_vuc'),
    supa.from('cua_hang').select('ma_ch, ten_ch, khu_vuc')
  ]).then(([lcRes, dnRes, nvRes, chRes]) => {
    const nvMap = {}; (nvRes.data||[]).forEach(nv => { nvMap[nv.ma_nv] = nv; });
    // [FIX #1] NV nhà LUÔN có trong map (query nhan_vien toàn chuỗi có thể bị cắt 1000 dòng)
    _homeNVList.forEach(nv => { nvMap[nv.ma_nv] = nv; });
    const chMap = {}; (chRes.data||[]).forEach(ch => { chMap[ch.ma_ch] = ch; });
    _lcqlAllData = [];
    (lcRes.data||[]).forEach(r => {
      const nv = nvMap[r.ma_nv] || {};
      const effectiveMaCH = r.ma_ch || nv.ma_ch_mac_dinh || '—';
      const ch = chMap[effectiveMaCH] || chMap[r.ma_ch] || {};
      _lcqlAllData.push({
        maNV: r.ma_nv, tenNV: r.ten_nv_snapshot || nv.ho_ten || r.ma_nv,
        maCH: effectiveMaCH,
        tenCH: ch.ten_ch || r.ten_ch_snapshot || effectiveMaCH,
        khuVuc: ch.khu_vuc || nv.khu_vuc || '(Chưa phân khu)',
        ngay: r.ngay, loai: r.loai || r.ca_lam,
        gio: r.gio_bat_dau ? (r.gio_bat_dau+'').substring(0,5)+'-'+(r.gio_ket_thuc+'').substring(0,5) : '',
        trangThai: r.trang_thai || 'DA_GUI', ghiChu: r.ghi_chu_nv || ''
      });
    });
    // [v9.45] Build set "đã có Nghỉ phép trong lich_ca" để skip don_nghi trùng
    const _nghiPhepKey = new Set();
    (lcRes.data||[]).forEach(r => {
      if ((r.loai || r.ca_lam) === 'Nghỉ phép') {
        _nghiPhepKey.add(r.ma_nv + '|' + r.ngay);
      }
    });
    (dnRes.data||[]).forEach(dn => {
      // Skip nếu đã có row Nghỉ phép cùng NV + ngày trong lich_ca
      if (_nghiPhepKey.has(dn.ma_nv + '|' + dn.ngay_nghi)) return;
      const nv = nvMap[dn.ma_nv] || {};
      const effectiveMaCH = dn.ma_ch || nv.ma_ch_mac_dinh || '—';
      const ch = chMap[effectiveMaCH] || chMap[dn.ma_ch] || {};
      _lcqlAllData.push({
        maNV: dn.ma_nv, tenNV: nv.ho_ten || dn.ma_nv,
        maCH: effectiveMaCH,
        tenCH: ch.ten_ch || effectiveMaCH,
        khuVuc: ch.khu_vuc || nv.khu_vuc || '(Chưa phân khu)',
        ngay: dn.ngay_nghi, loai: 'Nghỉ phép', gio: '',
        trangThai: dn.trang_thai || 'CHO_DUYET', ghiChu: dn.ly_do || ''
      });
    });
    // [v18.32] CỬA HÀNG: xem lịch ca NV THUỘC cửa hàng mình (nhan_vien.ma_ch_mac_dinh)
    // + NV nơi khác đến làm ca TẠI cửa hàng mình. (Trước lọc theo NƠI làm ca (lich_ca.ma_ch)
    // → mất ngày NV nhà đi hỗ trợ CH khác, roster thiếu ngày — Aroma báo Hình 2.)
    if (typeof _laCuaHang==='function' && _laCuaHang() && SESSION.cuaHangMa) {
      _lcqlAllData = _lcqlAllData.filter(d =>
        (nvMap[d.maNV]||{}).ma_ch_mac_dinh === SESSION.cuaHangMa || d.maCH === SESSION.cuaHangMa
      );
      // [v18.139] Ẩn NV có phân quyền khỏi cửa hàng
      if (typeof _locPhanQuyenCH === 'function') _lcqlAllData = _locPhanQuyenCH(_lcqlAllData, d => d.maNV || d.ma_nv);
    }
    renderLCQL();
    const kvs = new Set(_lcqlAllData.map(d=>d.khuVuc));
    const chs = new Set(_lcqlAllData.map(d=>d.maCH));
    const nvs = new Set(_lcqlAllData.map(d=>d.maNV));
    _lcqlUpdateStats(kvs.size, chs.size, nvs.size);
  }).catch(()=>{
    _ds.classList.remove('gcx-dang-tai'); _ds.innerHTML='<div class="nsh-trong">Lỗi kết nối.</div>';
  });
  const now=new Date();
  document.getElementById('lcql-updated').textContent='Cập nhật lúc '+pad(now.getHours())+':'+pad(now.getMinutes());
}
function _lcqlUpdateStats(kvC, chC, nvC){
  document.getElementById('lcql-ms1').textContent = kvC;
  document.getElementById('lcql-ms1-lbl').textContent = 'Khu vực';
  document.getElementById('lcql-ms2').textContent = chC;
  document.getElementById('lcql-ms2-lbl').textContent = 'Cửa hàng';
  document.getElementById('lcql-ms3').textContent = nvC;
  document.getElementById('lcql-ms3-lbl').textContent = 'Nhân viên';
  document.getElementById('lcql-ms4').textContent = _lcqlAllData.length;
  document.getElementById('lcql-ms4-lbl').textContent = 'Tổng lịch';
}
function setLCQLMode(mode){
  lcqlMode=mode;
  document.querySelectorAll('.lcql-mode-tab').forEach(b=>b.classList.remove('active'));
  document.getElementById('lcqlm-'+mode).classList.add('active');
  renderLCQL();
}
function renderLCQL(){
  const data = _lcqlAllData;
  const list = document.getElementById('lcql-list');
  list.classList.remove('gcx-dang-tai');
  if(!data.length){ list.innerHTML='<div class="nsh-trong"><svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>Chưa có lịch ca / đơn nghỉ.</div>'; return; }
  const q = ((document.getElementById('lcql-search')||{}).value||'').toLowerCase();
  const filtered = q ? data.filter(d => (d.tenNV||'').nsCo(q)||(d.maNV||'').nsCo(q)||(d.tenCH||'').nsCo(q)||(d.maCH||'').nsCo(q)||(d.khuVuc||'').nsCo(q)) : data;
  const dow=['CN','T2','T3','T4','T5','T6','T7'];
  const _dl=d=>{const dt=new Date(d.ngay);return dow[dt.getDay()]+' '+d.ngay.substring(8)+'/'+d.ngay.substring(5,7);};
  const _tt=d=>{
    const t=d.trangThai;
    if (t==='DA_DUYET') return '<span class="nsh-nhan-tt dat">Đã duyệt</span>';
    if (t==='TU_CHOI')  return '<span class="nsh-nhan-tt loi">Từ chối</span>';
    if (t==='CHO_DUYET')return '<span class="nsh-nhan-tt cho">Chờ duyệt</span>';
    if (t==='DA_GUI')   return '<span class="nsh-nhan-tt mo">Đã gửi</span>';
    return '<span class="nsh-nhan-tt mo">—</span>';
  };
  // [v19] Khuôn mở gập + dòng ngày dùng chung cho cả 3 chế độ (Khu vực / Cửa hàng / Nhân sự)
  const _mui='<svg class="nsh-mui" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const _nhom=(cap,truoc,ten,ma,phu,so,than)=>`<div class="gcx-nhom ${cap}"><div class="gcx-dau" onclick="this.parentElement.classList.toggle('open')">${truoc||''}<div class="nsh-dong-chu"><b>${ten}${ma?` <small>${ma}</small>`:''}</b>${phu?`<span>${phu}</span>`:''}</div><span class="gcx-so">${so}</span>${_mui}</div><div class="gcx-than">${than}</div></div>`;
  const _dr=d=>{
    const nghi = d.loai === 'Nghỉ phép';
    const tenCH = nghi ? '' : (d.tenCH || d.maCH || '');
    return `<div class="gcx-dong"><b>${_dl(d)}</b><span class="noi">${escHtml(d.loai||'')}${tenCH?' · '+escHtml(tenCH):''}</span><span class="gio">${nghi?'':d.gio}</span>${_tt(d)}</div>`;
  };
  const _ngayNV=days=>days.sort((a,b)=>a.ngay.localeCompare(b.ngay)).map(_dr).join('');
  // [v10.85 YC#2] Sort KV theo thứ tự: Hà Nội, Bắc Trung Bộ, Trung Tây Nguyên, HCM, Đông Nam Bộ, Tây Nam Bộ, còn lại
  const _kvSortLich = (a, b) => {
    const ORDER = ['hà nội', 'bắc trung', 'trung tây nguyên', 'hồ chí minh', 'đông nam', 'tây nam'];
    const _idx = (kv) => {
      const k = (kv || '').toLowerCase().replace(/^khu vực\s+/i, '');
      for (let i = 0; i < ORDER.length; i++) if (k.includes(ORDER[i])) return i;
      // Khác/chưa phân khu cuối cùng
      if (k.includes('chưa phân') || !k) return 99;
      return 50;
    };
    const ia = _idx(a), ib = _idx(b);
    if (ia !== ib) return ia - ib;
    return (a || '').localeCompare(b || '', 'vi');
  };
  let html='';
  if(lcqlMode==='kv'){
    const g={};filtered.forEach(d=>{if(!g[d.khuVuc])g[d.khuVuc]={};if(!g[d.khuVuc][d.maCH])g[d.khuVuc][d.maCH]={ten:d.tenCH,nvs:{}};if(!g[d.khuVuc][d.maCH].nvs[d.maNV])g[d.khuVuc][d.maCH].nvs[d.maNV]={ten:d.tenNV,days:[]};g[d.khuVuc][d.maCH].nvs[d.maNV].days.push(d);});
    Object.keys(g).sort(_kvSortLich).forEach(kv=>{
      const cks=Object.keys(g[kv]).sort();
      const totalNV = new Set();
      cks.forEach(ck => Object.keys(g[kv][ck].nvs).forEach(nk => totalNV.add(nk)));
      html+=_nhom('kv','',escHtml(kv),'','',`${cks.length} CH · ${totalNV.size} NV`,cks.map(ck=>{
        const ci=g[kv][ck];
        const nks=Object.keys(ci.nvs).sort();
        return _nhom('ch','',escHtml(ci.ten),escHtml(ck),'',`${nks.length} NV`,nks.map(nk=>{
          const ni=ci.nvs[nk];
          return _nhom('nv',_renderAvatar(nk, ni.ten, 32),escHtml(ni.ten),escHtml(nk),'',`${ni.days.length} ngày`,_ngayNV(ni.days));
        }).join(''));
      }).join(''));
    });
  } else if(lcqlMode==='ch'){
    const g={};filtered.forEach(d=>{if(!g[d.maCH])g[d.maCH]={ten:d.tenCH,kv:d.khuVuc,nvs:{},allDays:[]};if(!g[d.maCH].nvs[d.maNV])g[d.maCH].nvs[d.maNV]={ten:d.tenNV,days:[]};g[d.maCH].nvs[d.maNV].days.push(d);g[d.maCH].allDays.push(d);});
    Object.keys(g).sort().forEach(ck=>{const ci=g[ck];const nks=Object.keys(ci.nvs).sort();
      const chBodyId = 'ch-body-' + ck.replace(/[^A-Za-z0-9]/g,'');
      let nvHtml = '';
      nks.forEach(nk=>{const ni=ci.nvs[nk];const _soNgay = new Set(ni.days.map(x=>x.ngay)).size;
        nvHtml += _nhom('nv',_renderAvatar(nk, ni.ten, 32),escHtml(ni.ten),escHtml(nk),'',`${_soNgay} ngày`,_ngayNV(ni.days));
      });
      const ngayMap = {};
      ci.allDays.forEach(d=>{ if(!ngayMap[d.ngay]) ngayMap[d.ngay]=[]; ngayMap[d.ngay].push(d); });
      let dayHtml = '';
      const _dayList = (_lcqlWeekDays && _lcqlWeekDays.length) ? _lcqlWeekDays : Object.keys(ngayMap).sort();
      _dayList.forEach(ng=>{
        const items = ngayMap[ng] || [];
        const uniqueNV = new Set(items.map(x=>x.maNV)).size;
        const dt = new Date(ng); const dowLbl = dow[dt.getDay()];
        dayHtml += _nhom('nv','',`${dowLbl} ${ng.substring(8)}/${ng.substring(5,7)}`,'','',`${uniqueNV} NV · ${items.length} slot`,items.sort((a,b)=>(a.tenNV||'').localeCompare(b.tenNV||'','vi')).map(d=>
          `<div class="gcx-dong nguoi">${_renderAvatar(d.maNV, d.tenNV, 28)}<div class="nsh-dong-chu"><b>${escHtml(d.tenNV)} <small>${escHtml(d.maNV)}</small></b><span>${escHtml(d.loai||'')}${(d.loai !== 'Nghỉ phép' && d.gio)?' · '+d.gio:''}</span></div>${_tt(d)}</div>`
        ).join('') || '<div class="gcx-dong">—</div>');
      });
      html+=_nhom('kv','',escHtml(ci.ten),escHtml(ck),escHtml(ci.kv||''),`${nks.length} NV`,`
        <div class="nsh-doan gcx-xem">
          <button onclick="lcqlCHViewSwitch('${chBodyId}','nv',this)" class="lcql-ch-view on">Theo NV</button>
          <button onclick="lcqlCHViewSwitch('${chBodyId}','day',this)" class="lcql-ch-view">Theo ngày</button>
        </div>
        <div id="${chBodyId}-nv" class="lcql-ch-pane">${nvHtml}</div>
        <div id="${chBodyId}-day" class="lcql-ch-pane" style="display:none">${dayHtml}</div>`);
    });
  } else {
    // [v10.85 YC#4] Mode NV: avatar lớn 40, body xanh nhạt
    const g={};filtered.forEach(d=>{if(!g[d.maNV])g[d.maNV]={ten:d.tenNV,ch:d.tenCH,maCH:d.maCH,kv:d.khuVuc,days:[]};g[d.maNV].days.push(d);});
    Object.keys(g).sort((a,b)=>(g[a].ten||'').localeCompare(g[b].ten||'','vi')).forEach(nk=>{
      const ni=g[nk];const _soNgay = new Set(ni.days.map(x=>x.ngay)).size;
      html+=_nhom('kv',_renderAvatar(nk, ni.ten, 40),escHtml(ni.ten),escHtml(nk),escHtml(ni.ch||''),`${_soNgay} ngày`,_ngayNV(ni.days));
    });
  }
  list.innerHTML = html ? `<div class="gcx-khung-ds">${html}</div>` : '<div class="nsh-trong">Không tìm thấy.</div>';
  try { if (window._avatarLoadedAll) _patchAvatars(); } catch(e){}
}

// [v9.45] Switch view "Theo NV" / "Theo ngày" trong mode CH
function lcqlCHViewSwitch(chBodyId, view, btn){
  document.getElementById(chBodyId+'-nv').style.display = (view==='nv') ? '' : 'none';
  document.getElementById(chBodyId+'-day').style.display = (view==='day') ? '' : 'none';
  btn.parentElement.querySelectorAll('.lcql-ch-view').forEach(b=>b.classList.toggle('on', b===btn));
}

// Modal chi tiết lịch NV [SỬA v8: hiện Nghỉ phép màu hồng, giờ BD-KT, nhiều slot/ngày]
let _lcMaNV='', _lcTuanModal='';

// ─── TAB CON NHÂN SỰ / ĐƠN NGHỈ PHÉP [MỚI v8] ──────────────
let _nsSubTab='nhansu'; // 'nhansu' | 'donnghi'
let _dnpData=null;

// [v19] PHẦN NHÌN trang Nhân sự — không đụng dữ liệu
const _NSD_IC={
  lich:'<path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 2v4M16 2v4"/>', dongHo:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  but:'<path d="M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"/>', chon:'<path d="M20 6L9 17l-5-5"/>', x:'<path d="M18 6L6 18M6 6l12 12"/>', lui:'<path d="M3 12a9 9 0 1 0 3-6.700L3 8M3 3v5h5"/>',
  rac:'<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>', nguoi:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  anh:'<path d="M21.400 11l-9.200 9.200a6 6 0 0 1-8.500-8.500l9.200-9.200a4 4 0 0 1 5.700 5.700l-9.200 9.200a2 2 0 0 1-2.900-2.900l8.500-8.400"/>', xuong:'<path d="M6 9l6 6 6-6"/>'
};
function _nsdIc(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+_NSD_IC[k]+'</svg>'; }
function _nsdTrong(chu,ic){ return '<div class="nsh-trong">'+_nsdIc(ic||'lich')+chu+'</div>'; }
// Đang tải: lần đầu hiện khung chờ; các lần sau GIỮ nội dung cũ, chỉ mờ đi → không nhấp nháy, không nhảy trang
function _nsdTai(el,chu){ if(el.dataset.co==='1') el.classList.add('nsd-dang-tai'); else el.innerHTML='<div class="nsh-trong">'+(chu||'Đang tải...')+'</div>'; }
function _nsdXong(el){ el.classList.remove('nsd-dang-tai'); el.dataset.co='1'; }
function nsdMoLoc(nut){ const mo=nut.closest('.nsd-loc').classList.toggle('mo'); nut.setAttribute('aria-expanded',mo?'true':'false'); }
// Số ô lọc đang dùng trong phần thu gọn — để không quên là đang lọc
function _nsdDemLoc(id){
  const the=document.getElementById(id); if(!the) return;
  let n=0; the.querySelectorAll(window.innerWidth<900?'.nsd-them,.nsd-them .nsh-o,.nsd-hang2 .nsh-o':'.nsd-hang2 .nsh-o').forEach(o=>{ if(o.value && o.id!=='lsd-sort') n++; });
  const i=the.querySelector('.nsd-nut-loc i'); if(i){ i.textContent=n; i.hidden=!n; }
}
// [v19.5] Trạng thái xác nhận của một lần chấm: mã máy → [chữ, màu]. KHÔNG bao giờ hiện mã máy (KHONG_HOP_LE…) ra màn.
function nsXacNhan(x){
  const u=String(x==null?'':x).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/Đ/g,'D').replace(/[\s-]+/g,'_');
  return {HOP_LE:['Hợp lệ','dat'],HOPLE:['Hợp lệ','dat'],OK:['Hợp lệ','dat'],DUYET:['Đã duyệt','dat'],DA_DUYET:['Đã duyệt','dat'],KHONG_HOP_LE:['Không hợp lệ','loi'],TU_CHOI:['Từ chối','loi'],KHONG_DUYET:['Từ chối','loi'],
    CHO_DUYET:['Chờ duyệt','cho'],CHO_XAC_NHAN:['Chờ duyệt','cho'],CHUA_GIAI_TRINH:['Chờ duyệt','cho'],DA_GIAI_TRINH:['Chờ duyệt','cho'],'':['Chưa xác nhận','mo']}[u]||[_nsHoa(String(x).replace(/_/g,' ')),'mo'];
}
// [v19.5] Ô giờ trên máy tính: gõ 24 giờ (07:58), không phụ thuộc ngôn ngữ trình duyệt (trước: hiện 07:58 AM). Điện thoại giữ bộ cuộn giờ của máy.
function nsdGio24(goc){
  if(!window.matchMedia||!matchMedia('(min-width:900px) and (pointer:fine)').matches) return;
  goc.querySelectorAll('input[type=time]').forEach(o=>{
    o.type='text'; o.inputMode='numeric'; o.maxLength=5; o.placeholder='07:30'; o.autocomplete='off';
    const sua=()=>{ const d=o.value.replace(/\D/g,''), m=/^\s*(\d{1,2})\D+(\d{1,2})\s*$/.exec(o.value); let g,p;
      if(m){ g=+m[1]; p=+m[2]; } else if(d.length>2){ g=+d.slice(0,-2); p=+d.slice(-2); } else { g=d===''?NaN:+d; p=0; }
      o.value=g<24&&p<60?pad(g)+':'+pad(p):(o._giuGio||''); o._giuGio=o.value; };
    o._giuGio=o.value; o.addEventListener('blur',sua); o.addEventListener('keydown',e=>{ if(e.key==='Enter') sua(); }); o.addEventListener('focus',()=>o.select());
  });
}
// Ngày của một nhóm: "Thứ bảy, 02/01/2027"
function _nsdThu(ngay){ const d=new Date(String(ngay||'')+'T00:00:00'); return isNaN(d)?(ngay||''):['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'][d.getDay()]+', '+_nsNgayVN(ngay); }
function nsdDanhDauO(nut){ document.querySelectorAll('#nsd-o-loc > button').forEach(b=>b.classList.toggle('on',b===nut)); }
// Hàng tab/chip dài hơn màn: mờ mép còn nội dung để biết là cuộn được
function _nsdMep(el){ const d=el.scrollWidth-el.clientWidth;
  // lần đầu hiện: kéo mục đang chọn vào giữa tầm nhìn
  if(!el._nsGiua&&el.clientWidth){ const a=el.querySelector(':scope > :is(.on,.active)'); if(a){ el._nsGiua=1; const x=a.offsetLeft-el.offsetLeft; if(d>4&&(x<el.scrollLeft||x+a.offsetWidth>el.scrollLeft+el.clientWidth-44)) el.scrollLeft=x-(el.clientWidth-a.offsetWidth)/2; } }
  el.classList.toggle('con-trai',d>4&&el.scrollLeft>4); el.classList.toggle('con-phai',d>4&&el.scrollLeft<d-4); }
const _NSD_DAI='.nsd-cuon,.nsh-tabs,.nsh-chips';
function _nsdQuetMep(){ document.querySelectorAll('.page.active :is('+_NSD_DAI+'),.nsh-nen :is('+_NSD_DAI+')').forEach(_nsdMep); }
document.addEventListener('scroll',e=>{ const t=e.target; if(t&&t.classList&&t.matches(_NSD_DAI)) _nsdMep(t); },true);
function _nsdGiua(nut){ const h=nut.parentElement, a=nut.getBoundingClientRect(), b=h.getBoundingClientRect(); h.scrollBy({left:a.left-b.left-(b.width-a.width)/2,behavior:'smooth'}); }
document.addEventListener('click',e=>{ const n=e.target&&e.target.closest&&e.target.closest('.nsd-cuon > button'); if(n) _nsdGiua(n); });
window.addEventListener('resize',_nsdQuetMep);
// dải do JS vẽ lại ở các trang khác: quét gọn một lần sau mỗi đợt thay đổi
if(window.MutationObserver){ let hen=0; new MutationObserver(()=>{ if(!hen) hen=setTimeout(()=>{ hen=0; _nsdQuetMep(); },150); }).observe(document.body,{childList:true,subtree:true}); }
document.addEventListener('click',()=>setTimeout(_nsdQuetMep,220));
if(window.ResizeObserver) document.querySelectorAll('.nsd-cuon').forEach(el=>new ResizeObserver(()=>_nsdMep(el)).observe(el));
if(window.MutationObserver) document.querySelectorAll('.nsd-cuon').forEach(el=>new MutationObserver(()=>_nsdMep(el)).observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['style']}));

function setNSSubTab(tab){
  _nsSubTab=tab;
  document.getElementById('nssub-nhansu').classList.toggle('active',tab==='nhansu');
  document.getElementById('nssub-donnghi').classList.toggle('active',tab==='donnghi');
  const elLS = document.getElementById('nssub-lichsu');
  if (elLS) elLS.classList.toggle('active',tab==='lichsu');
  const elLSCC = document.getElementById('nssub-lichsucc');
  if (elLSCC) elLSCC.classList.toggle('active',tab==='lichsucc');
  // [v10.86] Tab Chuyển đổi mã
  const elCDM = document.getElementById('nssub-chuyenma');
  if (elCDM) elCDM.classList.toggle('active',tab==='chuyenma');
  document.getElementById('ns-sub-nhansu').style.display=tab==='nhansu'?'':'none';
  document.getElementById('ns-sub-donnghi').style.display=tab==='donnghi'?'':'none';
  const elLSPanel = document.getElementById('ns-sub-lichsu');
  if (elLSPanel) elLSPanel.style.display=tab==='lichsu'?'':'none';
  const elLSCCPanel = document.getElementById('ns-sub-lichsucc');
  if (elLSCCPanel) elLSCCPanel.style.display=tab==='lichsucc'?'':'none';
  // [v10.86] Panel Chuyển đổi mã
  const elCDMPanel = document.getElementById('ns-sub-chuyenma');
  if (elCDMPanel) elCDMPanel.style.display=tab==='chuyenma'?'':'none';
  if(window.nsQuetThanhPhan) nsQuetThanhPhan(document.getElementById('ns-sub-'+tab));   // ô ngày hiện DD/MM/YYYY ngay
  const _tabOn=document.getElementById('nssub-'+tab);   // [v19] đưa tab đang chọn vào giữa hàng tab
  if(_tabOn) _nsdGiua(_tabOn);
  document.querySelectorAll('#ns-sub-'+tab+' .nsd-cuon > .active').forEach(_nsdGiua);
  if(tab==='donnghi')taiDonNghiPhep();
  if(tab==='lichsu') taiLichSuDuyet();
  if(tab==='lichsucc') taiLichSuCC();
  if(tab==='chuyenma') cdmInit(); // [v10.86]
}

// ═══ [v10.85] LỊCH SỬ CHẤM CÔNG (ADMIN TỔNG KIỂM) ═══
let _lscDeb;
let _lscReqSeq = 0;   // [v18.106] số thứ tự lần tải — CHỈ lần tải mới nhất được ghi kết quả (chống race ghi đè)
function _debLichSuCC(){
  clearTimeout(_lscDeb);
  _lscDeb = setTimeout(taiLichSuCC, 400);
}

// [v10.85] Helper detect trạng thái xác nhận bất kể enum thật là gì
function _ccIsHopLe(xn) {
  if (!xn) return false;
  const u = xn.toString().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return u === 'HOP_LE' || u === 'HOPLE' || u === 'OK' || u === 'DUYET' || u === 'DA_DUYET';   // [v19.5] quản lý đã duyệt = hợp lệ (trước: đếm nhầm vào Không hợp lệ)
}
// [v10.85] "Không hợp lệ" = MỌI thứ không phải Hợp lệ (null, enum khác đều gom vào)
// Đảm bảo Tổng = Hợp lệ + Không hợp lệ (không thiếu dòng nào)
function _ccIsKhongHopLe(xn) {
  return !_ccIsHopLe(xn);
}
// [v17.6] Nhận diện dòng do HỆ THỐNG tự sinh: ghi chú "Tự động..." hoặc nguon auto đã biết.
//         (Trước chỉ tính nguon==='AUTO_CLOSE' → sót ca chuyển TC / tự đóng có nguon khác → đếm ra 0.)
function _ccIsAuto(r) {
  if (!r) return false;
  return /^\s*Tự động/i.test(r.ghi_chu || '')
      || r.nguon === 'AUTO_CLOSE'
      || r.nguon === 'AUTO_CHUYEN_TC';
}

const _LSC_MAX = 50000, _LSC_TRANG = 1000;
let _lsc = null;   // [v19.5] {khoa, all, tu, den} — kết quả tải gần nhất; đổi trạng thái / bấm ô số chỉ lọc lại tại máy
async function taiLichSuCC(){
  const el = document.getElementById('lscc-list');
  if (!el) return;
  const _mySeq = ++_lscReqSeq;   // [v18.106] đánh dấu lần tải này; lần tải sau sẽ tăng _lscReqSeq
  _nsdTai(el); _nsdDemLoc('lscc-loc');

  if (!_lsdNVList && typeof _lsdLoadNVList === 'function') {
    await _lsdLoadNVList().catch(()=>{});
  }
  if (_mySeq !== _lscReqSeq) return;   // [v18.106] đã có lần tải mới hơn → bỏ, không ghi đè

  let tu = document.getElementById('lscc-tu').value;
  let den = document.getElementById('lscc-den').value;
  const loai = document.getElementById('lscc-loai').value;
  const sach = s => s.trim().replace(/[,()%*\\]/g, ' ').trim();   // ký tự đặc biệt làm hỏng câu lọc của máy chủ
  const nv = sach(document.getElementById('lscc-nv').value);
  const ch = sach(document.getElementById('lscc-ch').value);

  if (!tu && !den) {
    const today = new Date();
    const w = new Date(today); w.setDate(w.getDate() - 6);
    tu = _toDateStr(w); den = _toDateStr(today);
    document.getElementById('lscc-tu').value = tu;
    document.getElementById('lscc-den').value = den;
  }

  try {
    // [v10.85] Tải theo trang 1000 dòng. [v19.5] Sau trang đầu tải 3 trang một lượt; xếp thêm theo id để không trùng/sót dòng giữa hai trang.
    const tai = async (from) => {
      let q = supa.from('cham_cong').select('id, ma_nv, ten_nv_snapshot, ma_ch, ten_ch_snapshot, loai, thoi_gian, ngay, xac_nhan, trang_thai_o, ghi_chu, device_info, nguon');
      if (tu) q = q.gte('ngay', tu);
      if (den) q = q.lte('ngay', den);
      if (loai) q = q.eq('loai', loai); // loai_cham_cong enum vẫn dùng được
      // [v10.85] Bỏ filter xac_nhan/nguon server-side để tránh lỗi enum casting → filter client-side
      if (nv) q = q.or(`ma_nv.ilike.%${nv}%,ten_nv_snapshot.ilike.%${nv}%`);
      if (ch) q = q.or(`ma_ch.ilike.%${ch}%,ten_ch_snapshot.ilike.%${ch}%`);
      const { data, error } = await q.order('ngay', { ascending:false }).order('thoi_gian', { ascending:false }).order('id').range(from, from + _LSC_TRANG - 1);
      if (error) throw error;
      return data || [];
    };
    let all = await tai(0), het = all.length < _LSC_TRANG;
    while (!het && all.length < _LSC_MAX) {
      if (_mySeq !== _lscReqSeq) return;   // [v18.106] bị thay bởi lần tải mới → dừng sớm, khỏi tốn query
      const from = all.length, ds = await Promise.all([0, 1, 2].map(i => tai(from + i * _LSC_TRANG)));
      for (const d of ds) { all.push(...d); if (d.length < _LSC_TRANG) { het = true; break; } }
    }
    if (_mySeq !== _lscReqSeq) return;   // [v18.106] CHỐT: chỉ lần tải mới nhất mới được ghi kết quả (số liệu + danh sách)
    _lsc = { all, tu, den, du: het };
    _nsdXong(el); _lscVe();
  } catch (e) {
    if (_mySeq !== _lscReqSeq) return;   // [v18.106] lỗi của lần tải cũ → không ghi đè kết quả mới
    _nsdXong(el); _nsVeDS(el, nsLoiHtml(e.message, 'taiLichSuCC()'));
  }
}

const _LSC_LOAI = { VAO_CA:'Vào ca', RA_GIUA_CA:'Ra giữa ca', VAO_GIUA_CA:'Vào giữa ca', RA_CA:'Ra ca' };
const _lscGio = r => r.thoi_gian ? nsGioNhapVN(r.thoi_gian).slice(11, 16) : '--:--';
// Tên đội SALE / cơ động theo CHÍNH log này (per-log, KHÔNG gom theo NV-ngày) — [v18.138] dùng chung _nhanDoiSaleLog
const _lscTenCH = r => _fmtChPerLog(r.ten_ch_snapshot, _nhanDoiSaleLog(r));
// Vẽ số liệu + bảng từ dữ liệu đã tải (không gọi máy chủ)
function _lscVe(){
  const el = document.getElementById('lscc-list'); if (!el || !_lsc) return;
  // [v17.66] Ẩn dòng auto CHUYỂN TRƯỞNG CA khỏi lịch sử app (chỉ giữ trên Google Sheet)
  const all = _lsc.all.filter(r => r.nguon !== 'AUTO_CHUYEN_TC');
  const xn = document.getElementById('lscc-xn').value; // '' | 'HL' | 'KHL'
  let list = xn === 'HL' ? all.filter(r => _ccIsHopLe(r.xac_nhan)) : xn === 'KHL' ? all.filter(r => _ccIsKhongHopLe(r.xac_nhan)) : all;
  if (window._lscNguonFilter === 'AUTO') list = list.filter(_ccIsAuto);
  else if (window._lscNguonFilter) list = list.filter(r => r.nguon === window._lscNguonFilter);

  // Số liệu đếm trên `all` (đủ dữ liệu theo ngày), kèm TB/ngày. Dữ liệu bị cắt ở MAX dòng → không chia.
  const sn = (_lsc.tu && _lsc.den && _lsc.du) ? nsSoNgayKy(_lsc.tu, _lsc.den) : 0;
  const hl = all.filter(r => _ccIsHopLe(r.xac_nhan)).length;
  [['tong', all.length], ['hl', hl], ['khl', all.length - hl], ['auto', all.filter(_ccIsAuto).length]].forEach(([k, n]) => {
    const e = document.getElementById('lscc-stat-' + k); e.textContent = n.toLocaleString('vi-VN') + (k === 'tong' && !_lsc.du ? '+' : ''); nsDatTb(e, sn > 0 ? n : null, sn);
  });
  _lscUpdateActiveCard(); _nsdDemLoc('lscc-loc');
  window._doiSaleMap = _buildDoiSaleMap(all);   // [v10.85] map đội sale cho các màn dùng chung

  if (!list.length) { _nsVeDS(el, _nsdTrong(all.length ? 'Không có dòng nào khớp bộ lọc' : 'Không có lần chấm công nào trong khoảng ngày này', 'dongHo')); return; }

  // [v13.99] Gộp theo NV + ngày: mỗi người mỗi ngày một dòng, mỗi loại chấm một cột giờ
  const nhom = [], map = {}, soNgay = {};
  list.forEach(r => {
    const k = (r.ma_nv || '?') + '|' + (r.ngay || '?');
    if (!map[k]) { map[k] = { k, maNV: r.ma_nv || '', ten: r.ten_nv_snapshot || r.ma_nv || '', ngay: r.ngay || '', items: [] }; nhom.push(map[k]); soNgay[r.ngay || ''] = (soNgay[r.ngay || ''] || 0) + 1; }
    map[k].items.push(r);
  });
  const isQL = SESSION && (SESSION.vaiTro === 'QLNS' || SESSION.vaiTro === 'ADMIN'), homNay = nsHomNayVN();
  const avatar = {}; (_lsdNVList || []).forEach(n => { if (n.avatar) avatar[n.ma_nv] = n.avatar; });
  const dau = '<div class="nsq-dau"><span>Nhân viên</span><span>Cửa hàng</span>' + ['Vào ca', 'Ra giữa', 'Vào giữa', 'Ra ca'].map(t => '<span class="giua">' + t + '</span>').join('') + '<span class="giua">Trạng thái</span><span></span></div>'
    + (_lsc.du ? '' : '<div class="nsq-nhom nsd-canh">Chỉ hiện ' + _LSC_MAX.toLocaleString('vi-VN') + ' lần chấm mới nhất. Thu hẹp khoảng ngày để xem đủ.</div>');
  nsVeLo(el, nhom, (g, i, truoc) => {
    const ngayMoi = !truoc || truoc.ngay !== g.ngay ? `<div class="nsq-nhom">${_nsdThu(g.ngay)}<span>${soNgay[g.ngay].toLocaleString('vi-VN')} người</span></div>` : '';
    const sai = g.items.filter(r => !_ccIsHopLe(r.xac_nhan)).length, gid = 'lscg_' + g.k.replace(/[^a-zA-Z0-9]/g, '_');
    const chs = [...new Set(g.items.map(_lscTenCH).filter(Boolean))];
    const o = Object.keys(_LSC_LOAI).map(l => `<div class="nsd-o-gio giua" data-l="${_LSC_LOAI[l].replace('giữa ca', 'giữa')}">${g.items.filter(r => r.loai === l).reverse().map(r => `<b class="${_ccIsHopLe(r.xac_nhan) ? '' : 'loi'}" title="${escHtml(nsXacNhan(r.xac_nhan)[0])}">${_lscGio(r)}</b>${_ccIsAuto(r) ? '<small>tự đóng</small>' : ''}`).join('') || '<i>–</i>'}</div>`).join('');
    const than = () => g.items.slice().reverse().map((r, j, ds) => _lscMuc(r, j === ds.length - 1 && g.ngay === homNay)).join('');
    return ngayMoi + _nsdHang(gid, than, `<div class="nsq-nguoi">${_renderAvatar(g.maNV, g.ten, 34, avatar[g.maNV])}<div class="nsq-ten"><b>${escHtml(g.ten)}</b><span>${escHtml(g.maNV)}</span></div></div>
      <div class="nsd-c-ch">${chs.join('<br>') || '–'}</div>${o}
      <div class="nsd-c-tt giua"><span class="nsh-nhan-tt ${sai ? 'loi' : 'dat'}">${sai ? sai + ' không hợp lệ' : 'Hợp lệ'}</span></div>`,
      isQL ? `<button type="button" class="nsq-nut hinh" title="Sửa lịch ngày này" aria-label="Sửa lịch ngày này" onclick="event.stopPropagation();adm2OpenSuaLog('${escHtml(g.maNV)}','${g.ngay}','')">${_nsdIc('but')}</button>` : '');
  }, { dau, khoa: [_lsc.tu, _lsc.den, xn, window._lscNguonFilter || ''].join('|'), dv: 'dòng' });
}
// Một lần chấm trong phần mở rộng. conLam = lần chấm mới nhất của HÔM NAY (#1/#2) → hiện thêm "Đang làm việc"
function _lscMuc(r, conLam){
  const x = nsXacNhan(r.xac_nhan), tt = !conLam ? '' : r.trang_thai_o === 'DANG_LAM_VIEC' ? '<span class="nsh-nhan-tt">Đang làm việc</span>' : r.trang_thai_o === 'RA_GIUA_CA' ? '<span class="nsh-nhan-tt cho">Ra giữa ca</span>' : '';
  return `<div class="nsd-muc"><div class="nsd-muc-ten"><b>${_lscGio(r)}</b> ${escHtml(_LSC_LOAI[r.loai] || _nsHoa(String(r.loai || '').replace(/_/g, ' ')))}${_ccIsAuto(r) ? '<i class="nsn-nho">Tự động</i>' : ''}</div><div class="nsd-muc-nd">${_lscTenCH(r)}${r.ghi_chu ? '<p>' + escHtml(r.ghi_chu) + '</p>' : ''}</div><div class="nsd-muc-tt"><span class="nsh-nhan-tt ${x[1]}">${escHtml(x[0])}</span>${tt}</div></div>`;
}
// Sửa xong lịch của một người một ngày → chỉ tải lại đúng người + ngày đó rồi thay vào bảng (không tải lại cả khoảng)
async function _lscCapNhat(maNV, ngay){
  if (!_lsc || !maNV || !ngay) { taiLichSuCC(); return; }
  const lan = _lscReqSeq;
  try {
    const { data, error } = await supa.from('cham_cong').select('id, ma_nv, ten_nv_snapshot, ma_ch, ten_ch_snapshot, loai, thoi_gian, ngay, xac_nhan, trang_thai_o, ghi_chu, device_info, nguon').eq('ma_nv', maNV).eq('ngay', ngay);
    if (error) throw error;
    if (lan !== _lscReqSeq || !_lsc) return;
    const loai = document.getElementById('lscc-loai').value;
    const trong = (!_lsc.tu || ngay >= _lsc.tu) && (!_lsc.den || ngay <= _lsc.den);
    _lsc.all = _lsc.all.filter(r => !(r.ma_nv === maNV && r.ngay === ngay)).concat(trong ? (data || []).filter(r => !loai || r.loai === loai) : [])
      .sort((a, b) => String(b.ngay).localeCompare(String(a.ngay)) || String(b.thoi_gian).localeCompare(String(a.thoi_gian)));
    _lscVe();
  } catch (e) { taiLichSuCC(); }
}

// ─── [v19.5] DÒNG MỞ RỘNG ĐƯỢC của hai bảng lịch sử: phần chi tiết chỉ dựng khi bấm mở ───
const _nsdThan = {}, _nsdMoSan = new Set();
function _nsdHang(gid, than, cot, nut){
  _nsdThan[gid] = than; const mo = _nsdMoSan.has(gid);
  return `<div class="nsq-dong nsd-hang${mo ? ' mo' : ''}" id="${gid}_wrap" role="button" tabindex="0" aria-expanded="${mo}" onclick="_lsdToggleGroup('${gid}')" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();_lsdToggleGroup('${gid}')}">${cot}
      <div class="nsq-viec">${nut || ''}<svg class="nsh-mui nsd-mui" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${_NSD_IC.xuong}</svg></div></div>${mo ? `<div class="nsd-than" id="${gid}_body">${than()}</div>` : ''}`;
}

function lscResetFilter(){
  const today = new Date();
  const w = new Date(today); w.setDate(w.getDate() - 6);
  document.getElementById('lscc-tu').value = _toDateStr(w);
  document.getElementById('lscc-den').value = _toDateStr(today);
  document.getElementById('lscc-loai').value = '';
  document.getElementById('lscc-xn').value = '';
  document.getElementById('lscc-nv').value = '';
  document.getElementById('lscc-ch').value = '';
  window._lscNguonFilter = '';
  _lscUpdateActiveCard();
  taiLichSuCC();
}

// [v10.85] Click stat card → filter
function lscFilterByXN(xn) {
  document.getElementById('lscc-xn').value = xn;
  window._lscNguonFilter = '';
  _lscLocLai();
}
function lscFilterByNguon(nguon) {
  document.getElementById('lscc-xn').value = '';
  window._lscNguonFilter = nguon;
  _lscLocLai();
}
// [v19.5] Đã có dữ liệu thì lọc tại máy, không tải lại cả khoảng ngày
function _lscLocLai(){ if (_lsc && !document.getElementById('lscc-list').classList.contains('nsd-dang-tai')) _lscVe(); else taiLichSuCC(); }
function _lscUpdateActiveCard() {
  const xn = document.getElementById('lscc-xn').value;
  const nguon = window._lscNguonFilter || '';
  const map = {
    'tong': (!xn && !nguon),
    'hl': (xn === 'HL'),
    'khl': (xn === 'KHL'),
    'auto': (nguon === 'AUTO')
  };
  Object.keys(map).forEach(k => {
    const card = document.getElementById('lscc-card-' + k);
    if (card) card.classList.toggle('on', map[k]);
  });
}

// [v19.5] Đóng hộp Sửa lịch sau khi có thay đổi → làm mới đúng màn đang đứng (trước: danh sách phía sau vẫn số cũ)
function nsdSauSuaLich(maNV, ngay){
  if (currentPage !== 'nhansu') return;
  if (_nsSubTab === 'lichsu') taiLichSuDuyet();
  else if (_nsSubTab === 'lichsucc') _lscCapNhat(maNV, ngay);
  else if (_nsSubTab === 'nhansu') { taiNhanSu(true); _nsNganTai(); }
}
function lscThemCa(){
  // [v10.85.1] Mở modal có autocomplete (không dùng prompt)
  openAdminThemLog({ maNV: '', ngay: _toDateStr(new Date()), mode: 'add_full' });
}

// ═══ [v10.85.1] MODAL ADMIN THÊM LOG — autocomplete NV + CH ═══
let _atlState = { mode: 'add_log', onSuccess: null };

async function openAdminThemLog(opts) {
  _atlState = { mode: opts.mode || 'add_log', onSuccess: opts.onSuccess || null };

  // Load NV + CH cache nếu chưa có
  if (!window._adminNVList || !window._adminNVList.length) {
    try {
      const { data } = await supa.from('nhan_vien')
        .select('ma_nv, ho_ten, ma_ch_mac_dinh, ghi_chu, trang_thai')
        .eq('trang_thai', 'ACTIVE').order('ma_nv');
      // [v18.104] Ẩn mã đã chuyển (CTV→NS) — data đã dồn hết sang mã mới
      // [v18.130] + trang_thai → mã ACTIVE (đang dùng) KHÔNG bị ẩn oan dù ghi_chu còn dấu 'đã chuyển' cũ
      window._adminNVList = (data || []).filter(r => !_maDaChuyen(r.ghi_chu, r.trang_thai));
    } catch (e) { window._adminNVList = []; }
  }
  if (!window._bscChList || !window._bscChList.length) {
    try {
      const { data } = await supa.from('cua_hang')
        .select('ma_ch, ten_ch, khu_vuc').eq('trang_thai', 'ĐANG HOẠT ĐỘNG').order('ten_ch');
      if (data) {
        window._bscChList = data;
        window._bscChMap = {};
        data.forEach(ch => { window._bscChMap[ch.ma_ch] = ch.ten_ch; });
      }
    } catch (e) {}
  }

  // Set context label
  const ctxEl = document.getElementById('atl-context');
  if (opts.mode === 'add_log') {
    ctxEl.textContent = 'Thêm lần chấm còn thiếu cho đúng nhân viên và ngày đang sửa.';
  } else {
    ctxEl.textContent = 'Thêm một lần chấm công thủ công cho nhân viên.';
  }

  // Set NV
  const nvInp = document.getElementById('atl-nv-inp');
  const nvHid = document.getElementById('atl-nv');
  if (opts.maNV) {
    nvHid.value = opts.maNV;
    const nv = window._adminNVList.find(n => n.ma_nv === opts.maNV);
    nvInp.value = nv ? `${nv.ho_ten} (${opts.maNV})` : opts.maNV;
    nvInp.disabled = (opts.mode === 'add_log'); // Không cho đổi NV trong mod sửa lịch
  } else {
    nvHid.value = ''; nvInp.value = ''; nvInp.disabled = false;
  }

  // Set ngày
  const ngayInp = document.getElementById('atl-ngay');
  ngayInp.value = opts.ngay || _toDateStr(new Date());
  ngayInp.disabled = (opts.mode === 'add_log');

  // Reset các field khác
  document.getElementById('atl-gio').value = '08:00';
  document.getElementById('atl-loai').value = 'VAO_CA';
  document.getElementById('atl-ch-inp').value = '';
  document.getElementById('atl-ch').value = '';
  document.getElementById('atl-lydo').value = opts.mode === 'add_log' ? 'Bổ sung log thiếu' : 'Thêm ca thủ công';
  document.getElementById('atl-err').style.display = 'none';

  document.getElementById('atl-chthuc-wrap').style.display = 'none';   // [v19.5] lần mở trước chọn Đội SALE thì ô "đang hỗ trợ" còn sót lại
  document.getElementById('atl-chthuc-inp').value = ''; document.getElementById('atl-chthuc').value = '';
  const _hop = document.getElementById('admin-themlog-modal');
  _hop.style.display = 'flex'; nsdGio24(_hop);
  if (window.nsQuetThanhPhan) nsQuetThanhPhan(_hop);   // ô ngày hiện DD/MM/YYYY ngay khi mở
}

function dongAdminThemLog() {
  document.getElementById('admin-themlog-modal').style.display = 'none';
}

// NV autocomplete
function atlOnNVInput() {
  const inp = document.getElementById('atl-nv-inp');
  if (!inp.value.trim()) document.getElementById('atl-nv').value = '';
  atlShowNVSug();
}
function atlShowNVSug() {
  const inp = document.getElementById('atl-nv-inp');
  const sug = document.getElementById('atl-nv-sug');
  const list = window._adminNVList || [];
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 12);
  else matched = list.filter(n =>
    (n.ma_nv || '').nsCo(q) ||
    (n.ho_ten || '').nsCo(q)
  ).slice(0, 15);
  if (!matched.length) { sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(n =>
    `<div onmousedown="event.preventDefault();atlPickNV('${n.ma_nv}', \`${(n.ho_ten||'').replace(/`/g,"'")}\`)" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${(n.ho_ten || '').replace(/</g,'&lt;')}</div>
      <div class="nsd-gy-phu">${n.ma_nv}${n.ma_ch_mac_dinh ? ' · ' + n.ma_ch_mac_dinh : ''}</div>
    </div>`
  ).join('');
  sug.style.display = 'block';
}
function atlHideNVSug() { setTimeout(()=>{ const s=document.getElementById('atl-nv-sug'); if (s) s.style.display='none'; }, 200); }
function atlPickNV(ma, ten) {
  document.getElementById('atl-nv-inp').value = ten + ' (' + ma + ')';
  document.getElementById('atl-nv').value = ma;
  document.getElementById('atl-nv-sug').style.display = 'none';
}

// CH autocomplete
function atlOnCHInput() {
  const inp = document.getElementById('atl-ch-inp');
  if (!inp.value.trim()) document.getElementById('atl-ch').value = '';
  atlShowCHSug();
}
function atlShowCHSug() {
  const inp = document.getElementById('atl-ch-inp');
  const sug = document.getElementById('atl-ch-sug');
  const list = window._bscChList || [];
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 12);
  else matched = list.filter(ch =>
    (ch.ma_ch || '').nsCo(q) ||
    (ch.ten_ch || '').nsCo(q) ||
    (ch.khu_vuc || '').nsCo(q)
  ).slice(0, 15);
  if (!matched.length) { sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(ch => {
    const isDoi = (typeof _laViTriDiDong === 'function') ? _laViTriDiDong(ch.ten_ch || '', ch.ma_ch || '') : /đội\s*sale/i.test(ch.ten_ch || '');  // [v18.14] nhận cả Cơ Động (CODONG)
    const tagHtml = isDoi ? `<i class="nsd-the-nho">Di động</i>` : '';
    return `<div onmousedown="event.preventDefault();atlPickCH('${ch.ma_ch}', \`${(ch.ten_ch||'').replace(/`/g,"'")}\`)" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${(ch.ten_ch || '').replace(/</g,'&lt;')}${tagHtml}</div>
      <div class="nsd-gy-phu">${ch.ma_ch}${ch.khu_vuc ? ' · ' + ch.khu_vuc.replace(/</g,'&lt;') : ''}</div>
    </div>`;
  }).join('');
  sug.style.display = 'block';
}
function atlHideCHSug() { setTimeout(()=>{ const s=document.getElementById('atl-ch-sug'); if (s) s.style.display='none'; }, 200); }
function atlPickCH(ma, ten) {
  document.getElementById('atl-ch-inp').value = ten + ' (' + ma + ')';
  document.getElementById('atl-ch').value = ma;
  document.getElementById('atl-ch-sug').style.display = 'none';
  // [v10.85] Nếu chọn Đội SALE → hiện field CH thực
  // [v18.14] nhận cả Cơ Động (CODONG) — trước đây chọn Cơ Động KHÔNG hiện ô CH thực (Aroma báo)
  const isDoi = (typeof _laViTriDiDong === 'function') ? _laViTriDiDong(ten, ma) : /đội\s*sale/i.test(ten);
  const wrap = document.getElementById('atl-chthuc-wrap');
  if (wrap) {
    wrap.style.display = isDoi ? '' : 'none';
    if (!isDoi) {
      document.getElementById('atl-chthuc-inp').value = '';
      document.getElementById('atl-chthuc').value = '';
    }
  }
}

// [v10.85] Autocomplete CH thực (loại bỏ các đội sale khỏi gợi ý)
function atlOnCHThucInput() {
  const inp = document.getElementById('atl-chthuc-inp');
  if (!inp.value.trim()) document.getElementById('atl-chthuc').value = '';
  atlShowCHThucSug();
}
function atlShowCHThucSug() {
  const inp = document.getElementById('atl-chthuc-inp');
  const sug = document.getElementById('atl-chthuc-sug');
  const list = (window._bscChList || []).filter(ch => !((typeof _laViTriDiDong === 'function') ? _laViTriDiDong(ch.ten_ch || '', ch.ma_ch || '') : /đội\s*sale/i.test(ch.ten_ch || '')));  // [v18.14] CODONG không lọt vào gợi ý "CH thực tế"
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 12);
  else matched = list.filter(ch =>
    (ch.ma_ch || '').nsCo(q) ||
    (ch.ten_ch || '').nsCo(q) ||
    (ch.khu_vuc || '').nsCo(q)
  ).slice(0, 15);
  if (!matched.length) { sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(ch =>
    `<div onmousedown="event.preventDefault();atlPickCHThuc('${ch.ma_ch}', \`${(ch.ten_ch||'').replace(/`/g,"'")}\`)" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${(ch.ten_ch || '').replace(/</g,'&lt;')}</div>
      <div class="nsd-gy-phu">${ch.ma_ch}${ch.khu_vuc ? ' · ' + ch.khu_vuc.replace(/</g,'&lt;') : ''}</div>
    </div>`
  ).join('');
  sug.style.display = 'block';
}
function atlHideCHThucSug() { setTimeout(()=>{ const s=document.getElementById('atl-chthuc-sug'); if (s) s.style.display='none'; }, 200); }
function atlPickCHThuc(ma, ten) {
  document.getElementById('atl-chthuc-inp').value = ten + ' (' + ma + ')';
  document.getElementById('atl-chthuc').value = ma;
  document.getElementById('atl-chthuc-sug').style.display = 'none';
}

async function atlConfirm() {
  const errEl = document.getElementById('atl-err');
  errEl.style.display = 'none';
  const maNV = document.getElementById('atl-nv').value.trim();
  const ngay = document.getElementById('atl-ngay').value;
  const gio = document.getElementById('atl-gio').value;
  const loai = document.getElementById('atl-loai').value;
  const maCH = document.getElementById('atl-ch').value.trim();
  const tenCHChon = document.getElementById('atl-ch-inp').value;
  const lyDo = document.getElementById('atl-lydo').value.trim() || 'Thêm log thủ công';

  if (!maNV) { errEl.textContent = 'Chưa chọn nhân viên'; errEl.style.display='block'; return; }
  if (!ngay) { errEl.textContent = 'Chưa chọn ngày'; errEl.style.display='block'; return; }
  if (!gio) { errEl.textContent = 'Chưa chọn giờ'; errEl.style.display='block'; return; }
  if (!maCH) { errEl.textContent = 'Chưa chọn cửa hàng / đội SALE'; errEl.style.display='block'; return; }

  // [v10.85] Nếu chọn Đội SALE → bắt buộc nhập CH thực
  // [v18.14] nhận cả Cơ Động — log ghi vào CH THỰC + lý do "[Cơ Động] hỗ trợ <CH>"
  const isDoi = (typeof _laViTriDiDong === 'function') ? _laViTriDiDong(tenCHChon, maCH) : /đội\s*sale/i.test(tenCHChon);
  let maChFinal = maCH;
  let lyDoFinal = lyDo;
  if (isDoi) {
    const maChThuc = document.getElementById('atl-chthuc').value.trim();
    const tenChThuc = document.getElementById('atl-chthuc-inp').value;
    if (!maChThuc) {
      errEl.textContent = 'Đã chọn Đội SALE — vui lòng chọn cửa hàng NV đang hỗ trợ.';
      errEl.style.display = 'block'; return;
    }
    maChFinal = maChThuc;
    // Tách tên đội từ "Đội SALE 01 (CTV0138)" → "Đội SALE 01"
    const tenDoi = tenCHChon.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const tenChThucClean = tenChThuc.replace(/\s*\([^)]*\)\s*$/, '').trim();
    lyDoFinal = `[${tenDoi}] hỗ trợ ${tenChThucClean} · ` + lyDo;
  }

  const thoiGian = ngay + 'T' + gio + ':00+07:00';
  try {
    const d = await adm2Rpc('fn_admin_them_cham_cong', {
      p_admin: SESSION.ma, p_ma_nv: maNV,
      p_ma_ch: maChFinal, p_thoi_gian: thoiGian,
      p_loai: loai, p_ly_do: lyDoFinal
    });
    if (d && d.success === false) { errEl.textContent = d.error || 'Lỗi'; errEl.style.display='block'; return; }
    adm2Toast('✓ Đã thêm log chấm công', 'success');
    dongAdminThemLog();
    if (_atlState.onSuccess) _atlState.onSuccess();
    if (_nsSubTab === 'lichsucc' && currentPage === 'nhansu') _lscCapNhat(maNV, ngay);
    else if (_nsNgan && _nsNgan.ma === maNV) _nsNganTai();
  } catch (e) {
    errEl.textContent = e.message || 'Lỗi';
    errEl.style.display = 'block';
  }
}

// [v8.1] LỊCH SỬ DUYỆT
let _lsdDeb;
function _debLichSuDuyet(){
  clearTimeout(_lsdDeb);
  _lsdDeb = setTimeout(taiLichSuDuyet, 400);
}

// [v10.85 YC#4] Click card stats để filter theo trạng thái
function lsdFilterByStatus(status, giuLoai){
  const sel = document.getElementById('lsd-trangthai'), selLoai = document.getElementById('lsd-loaicb');
  if (sel) sel.value = status;
  const loaiCu = selLoai ? selLoai.value : '';
  if (selLoai && !giuLoai) selLoai.value = '';   // bấm ô số: bỏ lọc loại
  // [v19.5] đã có đủ dữ liệu của bộ lọc này → lọc tại máy, các ô số giữ nguyên (trước: bấm một ô thì các ô khác về 0)
  if (_lsd && _lsd.du && loaiCu !== 'THIẾU CA') { _lsdVe(); return; }
  taiLichSuDuyet();
}

// [v10.85] Bấm ô "Bổ sung ca" → lọc theo loaiCB
function lsdFilterByLoai(loai){
  const sel = document.getElementById('lsd-loaicb'), loaiCu = sel ? sel.value : '';
  if (sel) sel.value = loai;
  // Reset trạng thái
  const selTT = document.getElementById('lsd-trangthai');
  if (selTT) selTT.value = '';
  if (_lsd && _lsd.du && loaiCu !== 'THIẾU CA') { _lsdVe(); return; }
  taiLichSuDuyet();
}

function _lsdUpdateActiveStat(currentStatus){
  // [v10.85] Cân nhắc cả filter loaiCB="BỔ SUNG CA"
  const selLoai = document.getElementById('lsd-loaicb');
  const isBoSung = selLoai && selLoai.value === 'BỔ SUNG CA';
  const ids = {
    '': 'lsd-stat-card-tong',
    'CHO_DUYET': 'lsd-stat-card-chodet',
    'DA_DUYET': 'lsd-stat-card-duyet',
    'TU_CHOI': 'lsd-stat-card-tuchoi'
  };
  Object.values(ids).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('on');
  });
  const bsEl = document.getElementById('lsd-stat-card-bosung');
  if (bsEl) bsEl.classList.remove('on');
  if (isBoSung) {
    if (bsEl) bsEl.classList.add('on');
  } else {
    const activeId = ids[currentStatus || ''];
    const activeEl = document.getElementById(activeId);
    if (activeEl) activeEl.classList.add('on');
  }
}

// [v13.98] Xổ/thu một dòng (gộp theo NV+ngày). [v19.5] chi tiết chỉ dựng khi mở
function _lsdToggleGroup(gid){
  const h = document.getElementById(gid + '_wrap'), b = document.getElementById(gid + '_body');
  if (!h) return;
  const mo = !b;
  if (b) { b.remove(); _nsdMoSan.delete(gid); }
  else if (_nsdThan[gid]) { _nsdMoSan.add(gid); h.insertAdjacentHTML('afterend', `<div class="nsd-than" id="${gid}_body">${_nsdThan[gid]()}</div>`); }
  h.classList.toggle('mo', mo); h.setAttribute('aria-expanded', mo ? 'true' : 'false');
}

// [v13.98] Duyệt cả nhóm (mọi cảnh báo chờ duyệt của 1 NV trong 1 ngày)
async function adm2DuyetNhom(maNV, ngay){
  const list = window._lsdCachedList || [];
  const isPend = (r) => (r.trangThai === 'CHO_DUYET' || r.trangThai === 'CHUA_GIAI_TRINH' || r.trangThai === 'DA_GIAI_TRINH');
  const pend = list.filter(r => (r.maNV || r.ma_nv) === maNV && r.ngay === ngay && isPend(r));
  if (!pend.length) { showToast('Nhóm không còn cảnh báo chờ duyệt.', 'err'); return; }
  // Còn lỗi SAI CA / THIẾU CA chưa sửa giờ → bắt sửa lịch trước
  const needFix = pend.filter(r => r.loaiCB === 'SAI CA' || r.loaiCB === 'THIẾU CA');
  if (needFix.length) {
    showToast('Còn ' + needFix.length + ' lỗi SAI/THIẾU CA cần sửa giờ trước. Mở sửa lịch…', 'err');
    if (typeof adm2OpenSuaLog === 'function') adm2OpenSuaLog(maNV, ngay, needFix[0].id);
    return;
  }
  const ten = pend[0].tenNV || maNV;
  const ngP = (ngay || '').split('-');
  const ngayFmt = ngP.length === 3 ? ngP[2] + '/' + ngP[1] + '/' + ngP[0] : ngay;
  const ok = await appConfirm(
    'Duyệt tất cả ' + pend.length + ' cảnh báo của ' + ten + ' ngày ' + ngayFmt + '?',
    { title: 'Duyệt nhóm', okLabel: 'Duyệt' }
  );
  if (!ok) return;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const ids = pend.map(r => r.id).filter(id => id && uuidRegex.test(String(id)));
  if (!ids.length) { showToast('Không có ID hợp lệ để duyệt.', 'err'); return; }
  supa.rpc('fn_duyet_batch', {
    p_loai: 'GIAI_TRINH', p_quyet_dinh: 'Duyệt',
    p_ma_nguoi_duyet: SESSION.ma, p_ids: ids, p_ghi_chu_qlns: null
  }).then(async ({ data: res, error }) => {
    if (!error && res && res.success) {
      const c = res.count || 0;
      try { await supa.rpc('fn_tong_hop_ngay', { p_ma_nv: maNV, p_ngay: ngay }); } catch (_) {}
      showToast('✓ Đã duyệt ' + c + '/' + ids.length + ' cảnh báo.', c < ids.length ? 'err' : 'ok');
      if (typeof taiLichSuDuyet === 'function') taiLichSuDuyet();
    } else {
      showToast((res && res.error) || (error && error.message) || 'Lỗi duyệt nhóm.', 'err');
    }
  }).catch(() => showToast('Lỗi kết nối khi duyệt nhóm.', 'err'));
}

// [#5 · 18/07] "Thiếu ca" = QUÊN RA CA (NV chưa bấm ra, hệ thống chưa ghi nhận ra ca).
//   Nguồn: gio_cong_ngay_ch có ly_do_khong_hop_le='THIEU_RA' — KHÁC canh_bao (không có gì để duyệt),
//   nên render danh sách riêng, chỉ đọc. RPC fn_get_thieu_ra_ca (SECURITY DEFINER + grant anon).
async function _lsdRenderThieuRaCa(tu, den, maNV, maCH, listEl, lan){
  try {
    // Thiếu ra ca chỉ tính tới hôm qua (hôm nay ca chưa kết thúc)
    const _hqua = nsNgayVN(Date.now() - 86400000);
    const denCap = den > _hqua ? _hqua : den;
    const { data, error } = await supa.rpc('fn_get_thieu_ra_ca', {
      p_tu_ngay: tu, p_den_ngay: denCap, p_ma_nv: maNV || null, p_ma_ch: maCH || null, p_limit: 5000
    });
    if (error) throw error;
    if (lan !== _lsdLan) return;
    const list = (Array.isArray(data) ? data : []).slice().sort((a, b) => String(b.ngay || '').localeCompare(String(a.ngay || '')));
    _lsd = null; window._lsdCachedList = list;
    // Chỉ ô Tất cả có nghĩa; quên ra ca không có duyệt / từ chối / chờ
    const _sn = nsSoNgayKy(tu, denCap), _dat = (id, v, tb) => { const e = document.getElementById(id); if (e) { e.textContent = v; nsDatTb(e, tb ? list.length : null, _sn); } };
    _dat('lsd-stat-tong', list.length.toLocaleString('vi-VN'), true);
    ['lsd-stat-duyet', 'lsd-stat-tuchoi', 'lsd-stat-chodet', 'lsd-stat-bosung'].forEach(id => _dat(id, '–'));
    _lsdUpdateActiveStat('');
    const badge = document.getElementById('lsd-badge'); if (badge) badge.style.display='none';
    if (!list.length) { _nsVeDS(listEl, _nsdTrong('Không có ca nào quên ra trong khoảng này', 'dongHo')); return; }
    const isAdmin = SESSION && (SESSION.vaiTro==='QLNS' || SESSION.vaiTro==='ADMIN'), soNgay = {};
    list.forEach(r => { soNgay[r.ngay || ''] = (soNgay[r.ngay || ''] || 0) + 1; });
    nsVeLo(listEl, list, (r, i, truoc) => `${!truoc || truoc.ngay !== r.ngay ? `<div class="nsq-nhom">${_nsdThu(r.ngay)}<span>${soNgay[r.ngay || '']} ca quên ra</span></div>` : ''}<div class="nsq-dong nsd-hang tinh">
        <div class="nsq-nguoi">${_renderAvatar(r.ma_nv, r.ten_nv || r.ma_nv, 34)}<div class="nsq-ten"><b>${escHtml(r.ten_nv || r.ma_nv || '')}</b><span>${escHtml([r.ten_nv ? r.ma_nv : '', r.ten_ch || r.ma_ch].filter(Boolean).join(' · '))}</span></div></div>
        <div class="nsd-c-gio nsq-so giua">${escHtml(String(r.gio_vao || '–').slice(0, 5))}</div>
        <div class="nsd-c-loai"><span class="nsd-c-chu">Quên ra ca</span></div><div class="nsd-c-nd nsq-phu trong">–</div>
        <div class="nsd-c-tt giua"><span class="nsh-nhan-tt loi">Thiếu ra ca</span></div>
        <div class="nsq-viec">${isAdmin ? `<button type="button" class="nsq-nut" onclick="adm2OpenSuaLog('${escHtml(r.ma_nv||'')}','${escHtml(r.ngay||'')}','')">${_nsdIc('but')}Thêm giờ ra</button>` : ''}</div>
      </div>`, { dau: _LSD_DAU.replace('Giờ chấm', 'Giờ vào'), khoa: 'thieu|' + tu + den, dv: 'ca' });
  } catch(e) {
    if (lan === _lsdLan) _nsVeDS(listEl, nsLoiHtml((e&&e.message)||'', 'taiLichSuDuyet()'));
  }
}

let _lsd = null;      // [v19.5] {goc, du, tu, den, lan} — kết quả tải gần nhất (MỌI trạng thái, mọi loại); bấm ô số / đổi trạng thái chỉ lọc lại tại máy
let _lsdLan = 0;      // chỉ lượt tải mới nhất được ghi kết quả (gõ tìm nhanh không bị kết quả cũ đè)
const _LSD_MAX = 1000;
const _LSD_DAU = '<div class="nsq-dau"><span>Nhân viên</span><span class="giua">Giờ chấm</span><span>Cảnh báo</span><span>Người duyệt</span><span class="giua">Trạng thái</span><span></span></div>';
const _lsdCho = r => r.trangThai === 'CHO_DUYET' || r.trangThai === 'CHUA_GIAI_TRINH' || r.trangThai === 'DA_GIAI_TRINH';
const _lsdMa = r => r.maNV || r.ma_nv || r.maNv || '';
async function taiLichSuDuyet(){
  const listEl = document.getElementById('lsd-list');
  if (!listEl) return;
  const lan = ++_lsdLan;
  _nsdTai(listEl); _nsdDemLoc('lsd-loc');   // [v19] tải lại giữ danh sách cũ

  const today = nsHomNayVN();
  const ago30 = nsNgayVN(Date.now() - 30*86400000);
  const tu  = document.getElementById('lsd-tu').value || ago30;
  const den = document.getElementById('lsd-den').value || today;
  const tt  = document.getElementById('lsd-trangthai').value || null;
  const loai = document.getElementById('lsd-loaicb').value || null;
  const q   = (document.getElementById('lsd-q').value || '').trim();
  // [v10.85 YC#1] Filter NV / CH / Người duyệt
  const maNV0 = (document.getElementById('lsd-nv-ma') && document.getElementById('lsd-nv-ma').value) || null;
  const maCH0 = (document.getElementById('lsd-ch-ma') && document.getElementById('lsd-ch-ma').value) || null;
  const maND = (document.getElementById('lsd-nd-ma') && document.getElementById('lsd-nd-ma').value) || null;

  // [v13.03] Phân quyền theo role:
  //   - NV/CTV: ép maNV = SESSION.ma → chỉ thấy của mình
  //   - CUA_HANG: ép maCH = SESSION.cuaHangMa → chỉ thấy NV thuộc CH
  //   - QLBH/QLNS/ADMIN: giữ nguyên filter user nhập
  // [v13.08] FIX: dùng SESSION trực tiếp (top-level let), KHÔNG dùng window.SESSION
  let maNV = maNV0;
  let maCH = maCH0;
  try {
    const _role = String((SESSION && SESSION.vaiTro) || '').toUpperCase();
    const _isQL = _role === 'QLNS' || _role === 'ADMIN' || _role.startsWith('QLBH');
    if (!_isQL && SESSION) {
      if (_role === 'CUA_HANG') {
        maCH = SESSION.cuaHangMa || maCH;
      } else {
        // NV/CTV: ép theo mã NV của session
        maNV = SESSION.ma;
      }
    }
  } catch(e){}

  if (!document.getElementById('lsd-tu').value)  document.getElementById('lsd-tu').value = tu;
  if (!document.getElementById('lsd-den').value) document.getElementById('lsd-den').value = den;

  try {
    // [#5 · 18/07] "Thiếu ca" = quên ra ca — nguồn gio_cong_ngay_ch (THIEU_RA), render riêng, không qua canh_bao.
    if (loai === 'THIẾU CA') { await _lsdRenderThieuRaCa(tu, den, maNV, maCH, listEl, lan); return; }
    // [v10.85] Đảm bảo NV list đã load để biết đội sale
    if (!_lsdNVList) { await _lsdLoadNVList().catch(()=>{}); }
    // [v18.128] Gõ mã/tên NV nhưng CHƯA bấm chọn gợi ý → tự khớp để lọc (giống Lịch sử chấm công).
    //   Trước đây bắt buộc phải bấm 1 dòng gợi ý mới set mã ẩn; chỉ gõ rồi thôi → không lọc gì
    //   → hiện toàn bộ. Chỉ áp cho QL (maNV lúc này còn rỗng; NV/CTV đã bị ép = SESSION.ma).
    if (!maNV) {
      const _nvTyped = ((document.getElementById('lsd-nv-inp') || {}).value || '').trim();
      if (_nvTyped && _lsdNVList && _lsdNVList.length) {
        const _low = _nvTyped.toLowerCase();
        let _hit = _lsdNVList.find(n => (n.ma_nv || '').toLowerCase() === _low);
        if (!_hit) {
          const _cands = _lsdNVList.filter(n =>
            (n.ma_nv || '').nsCo(_low) || (n.ten_nv || '').nsCo(_low));
          if (_cands.length === 1) _hit = _cands[0];
        }
        if (_hit) maNV = _hit.ma_nv;
      }
    }
    // [v13.05] Truyền p_ma_ch để RPC filter server-side — robust hơn client-side
    const goi = (tt1, loai1) => supa.rpc('fn_get_lich_su_duyet', {
      p_tu_ngay: tu, p_den_ngay: den, p_ma_nv: maNV,
      p_nguoi_duyet: maND, p_loai_cb: loai1, p_trang_thai: tt1,
      p_q: q || null, p_limit: _LSD_MAX, p_ma_ch: maCH
    });
    // [v19.5] Tải MỌI trạng thái/loại một lần để các ô số luôn đủ; quá 1.000 dòng mới nhờ máy chủ lọc theo trạng thái/loại đang chọn
    let { data, error } = await goi(null, null);
    if (lan !== _lsdLan) return;
    let du = !!data && (data.list || []).length < _LSD_MAX;
    if (data && !du && (tt || loai)) { const r2 = await goi(tt, loai); if (lan !== _lsdLan) return; if (!r2.error && r2.data) data = r2.data; }
    if (error || !data) {
      _nsVeDS(listEl, nsLoiHtml('Lỗi tải: ' + ((error?.message || 'không có dữ liệu')), 'taiLichSuDuyet()'));
      return;
    }

    const tho = data.list || [];
    let list = tho.slice();
    // [v18.139] Ẩn NV có phân quyền khỏi tài khoản CỬA HÀNG (cửa hàng chỉ thấy NV thường)
    if (typeof _laCuaHang === 'function' && _laCuaHang()){
      try { if (typeof _loadMaPhanQuyenSet === 'function') await _loadMaPhanQuyenSet(); } catch(e){}
      if (typeof _locPhanQuyenCH === 'function') list = _locPhanQuyenCH(list, _lsdMa);
    }
    // [v10.85 YC#1] Filter CH client-side — thử nhiều variant field
    if (maCH) list = list.filter(r => (r.maCh || r.maCH || r.ma_ch || r.maCuaHang || '') === maCH);
    // [v10.85 YC#1+3] Filter Q (giải trình + tên) client-side
    if (q) list = list.filter(r => [r.giaiTrinh || r.giai_trinh, r.noiDung || r.noi_dung, r.tenNV || r.ten_nv || r.tenNv, _lsdMa(r), r.ghiChuDuyet || r.ghi_chu_duyet, r.tenCH || r.tenCh || r.ten_ch].some(x => (x || '').nsCo(q)));
    // [v18.226] Lọc theo CHỨC VỤ (NV/TC/CĐ/CTV) — nguồn nhan_vien.chuc_vu (cột G sheet)
    const _lsdChucVu = ((document.getElementById('lsd-chucvu') || {}).value || '').trim().toUpperCase();
    if (_lsdChucVu && _lsdNVList && _lsdNVList.length) {
      const _cvMap = {};
      _lsdNVList.forEach(n => { _cvMap[n.ma_nv] = (n.chuc_vu || '').trim().toUpperCase(); });
      list = list.filter(r => (_cvMap[_lsdMa(r)] || '') === _lsdChucVu);
    }
    // [v10.85 YC#1] Sort client-side: mới → cũ.
    // [v18.225] 2 kiểu: 'ngay' (mặc định, theo NGÀY CA + giờ chấm) |
    //   'phatsinh' (theo THỜI ĐIỂM PHÁT SINH lỗi = canh_bao.created_at — bổ sung ca
    //   xin cho ngày cũ sẽ nổi lên đầu theo lúc xin). Fallback 'ngay' nếu thiếu field.
    const xep = ((document.getElementById('lsd-sort') || {}).value) || 'ngay';
    const _moc = r => (xep === 'phatsinh' && r.thoiGianPhatSinh) || ((r.ngay || '') + 'T' + (r.gioCham || '00:00'));
    list.sort((a, b) => String(_moc(b)).localeCompare(String(_moc(a))) || String(b.id || '').localeCompare(String(a.id || '')));

    // [v10.85] Map đội sale từ cham_cong (vì RPC không trả device_info)
    window._doiSaleMap = await _loadDoiSaleMapForRecords(list);

    // [v18.76 C1] Đánh số "Bổ sung ca lần N" theo thứ tự trong tháng cho mỗi NV
    // [v18.81] Nguồn đánh số = dữ liệu ĐẦY ĐỦ mọi trạng thái → số Lần GIỮ NGUYÊN dù lọc trạng thái. Chỉ nạp thêm khi bản tải chưa đủ.
    let _lanSource = tho;
    if (maND || q || (!du && (tt || loai))) {
      try {
        const _r2 = await supa.rpc('fn_get_lich_su_duyet', {
          p_tu_ngay: tu, p_den_ngay: den, p_ma_nv: maNV,
          p_nguoi_duyet: null, p_loai_cb: 'BỔ SUNG CA', p_trang_thai: null,
          p_q: null, p_limit: 1000, p_ma_ch: maCH
        });
        if (_r2 && _r2.data && Array.isArray(_r2.data.list)) _lanSource = _r2.data.list;
      } catch(e){}
    }
    // [v18.97] Đánh số bổ sung theo THỜI ĐIỂM XIN (created_at log BO_SUNG_NV) — khớp Sửa lịch / Theo dõi phong độ / Kiểm soát bổ sung.
    const _bosungLan = {};
    try {
      const _bsCb = _lanSource.filter(r => r.loaiCB === 'BỔ SUNG CA' && _lsdMa(r) && r.ngay);
      const _mas = Array.from(new Set(_bsCb.map(_lsdMa)));
      const _ngays = _bsCb.map(r => String(r.ngay).slice(0,10)).sort();
      const _timeByKey = {};
      if (_mas.length && _ngays.length) {
        const { data: _logs } = await supa.from('cham_cong')
          .select('ma_nv, ngay, created_at')
          .in('ma_nv', _mas).eq('nguon', 'BO_SUNG_NV')
          .gte('ngay', _ngays[0]).lte('ngay', _ngays[_ngays.length-1]);
        (_logs||[]).forEach(r => {
          const k = r.ma_nv + '|' + String(r.ngay).slice(0,10), t = String(r.created_at||'');
          if (!(k in _timeByKey) || t < _timeByKey[k]) _timeByKey[k] = t;
        });
      }
      const _ord = (r) => { const t = _timeByKey[_lsdMa(r) + '|' + String(r.ngay||'').slice(0,10)]; return t ? Date.parse(t) : Infinity; };
      const grp = {};
      _bsCb.forEach(r => { const mk = _lsdMa(r) + '|' + String(r.ngay||'').slice(0,7); (grp[mk] = grp[mk] || []).push(r); });
      Object.keys(grp).forEach(mk => {
        grp[mk].sort((a,b) => (_ord(a)-_ord(b)) || String(a.ngay||'').localeCompare(String(b.ngay||'')) || String(a.id||'').localeCompare(String(b.id||'')));
        grp[mk].forEach((r,i) => { if (r.id!=null) _bosungLan[r.id] = i+1; });
      });
    } catch(e) {}
    if (lan !== _lsdLan) return;
    _lsd = { goc: list, du, tu, den, xep, lan: _bosungLan };
    _lsdVe();
  } catch(e) {
    if (lan === _lsdLan) _nsVeDS(listEl, nsLoiHtml(e.message, 'taiLichSuDuyet()'));
  } finally {
    if (lan === _lsdLan) {
      if (listEl.dataset.co !== '1' && _nsSubTab === 'lichsu') { const _t = document.getElementById('nssub-lichsu'); if (_t) _nsdGiua(_t); }   // số đếm vừa hiện làm tab dài ra
      _nsdXong(listEl);
    }
  }
}

// [v19.5] Vẽ ô số + bảng Lịch sử duyệt từ dữ liệu đã tải (không gọi máy chủ)
function _lsdVe(){
  const el = document.getElementById('lsd-list'); if (!el || !_lsd) return;
  const tt = document.getElementById('lsd-trangthai').value, loai = document.getElementById('lsd-loaicb').value;
  _nsdDemLoc('lsd-loc'); _lsdUpdateActiveStat(tt);
  const laBS = r => r.loaiCB === 'BỔ SUNG CA', khopLoai = r => !loai || r.loaiCB === loai;
  const nen = loai && loai !== 'BỔ SUNG CA' ? _lsd.goc.filter(khopLoai) : _lsd.goc;
  const list = _lsd.goc.filter(r => khopLoai(r) && (!tt || (tt === 'CHO_DUYET' ? _lsdCho(r) : r.trangThai === tt)));
  window._lsdCachedList = list;   // để xuất Excel, duyệt nhóm
  // [v18.250] TB/ngày cho số TỔNG trong khoảng ngày. Chờ duyệt = tồn → không chia. Dữ liệu bị cắt → không chia.
  const sn = _lsd.du ? nsSoNgayKy(_lsd.tu, _lsd.den) : 0, soCho = nen.filter(_lsdCho).length;
  [['tong', nen.length, 1], ['duyet', nen.filter(r => r.trangThai === 'DA_DUYET').length, 1], ['tuchoi', nen.filter(r => r.trangThai === 'TU_CHOI').length, 1], ['chodet', soCho, 0], ['bosung', nen.filter(laBS).length, 1]].forEach(([k, n, tb]) => {
    const e = document.getElementById('lsd-stat-' + k); if (!e) return;
    e.textContent = n.toLocaleString('vi-VN') + (k === 'tong' && !_lsd.du ? '+' : ''); nsDatTb(e, tb && sn > 0 ? n : null, sn);
  });
  const badge = document.getElementById('lsd-badge');   // số chờ duyệt trên tab
  if (badge) { badge.textContent = soCho || ''; badge.style.display = soCho ? '' : 'none'; }
  if (!list.length) { _nsVeDS(el, _nsdTrong('Không có lịch sử duyệt phù hợp', 'dongHo')); return; }

  // [v13.98] GỘP cảnh báo theo NV + ngày. Giữ thứ tự list (mới → cũ).
  const nhom = [], map = {}, soNgay = {};
  list.forEach(r => {
    const k = (_lsdMa(r) || '?') + '|' + (r.ngay || '?');
    if (!map[k]) { map[k] = { k, maNV: _lsdMa(r), ten: r.tenNV || _lsdMa(r), ngay: r.ngay || '', ch: r.tenCH || '', items: [] }; nhom.push(map[k]); }
    map[k].items.push(r); soNgay[r.ngay || ''] = (soNgay[r.ngay || ''] || 0) + 1;
  });
  const isQL = SESSION && (SESSION.vaiTro === 'QLNS' || SESSION.vaiTro === 'ADMIN'), theoNgay = _lsd.xep !== 'phatsinh';
  const dau = _LSD_DAU + (_lsd.du ? '' : '<div class="nsq-nhom nsd-canh">Chỉ hiện ' + _LSD_MAX.toLocaleString('vi-VN') + ' cảnh báo mới nhất. Thu hẹp khoảng ngày để xem đủ.</div>');
  nsVeLo(el, nhom, (g, i, truoc) => {
    const n = g.items.length, cho = g.items.filter(_lsdCho), tuChoi = g.items.filter(r => r.trangThai === 'TU_CHOI').length, gid = 'lsdg_' + g.k.replace(/[^a-zA-Z0-9]/g, '_');
    const ngayMoi = theoNgay && (!truoc || truoc.ngay !== g.ngay) ? `<div class="nsq-nhom">${_nsdThu(g.ngay)}<span>${soNgay[g.ngay]} cảnh báo</span></div>` : '';
    const nhan = cho.length ? ['cho', (n > 1 ? cho.length + ' chờ duyệt' : 'Chờ duyệt')] : tuChoi === n ? ['loi', 'Từ chối'] : tuChoi ? ['mo', 'Đã xử lý'] : ['dat', 'Đã duyệt'];
    const dem = {}; g.items.forEach(r => { const l = r.loaiCB || '—'; dem[l] = (dem[l] || 0) + 1; });
    const nguoi = [...new Set(g.items.filter(r => r.nguoiDuyet && !_lsdCho(r)).map(r => r.nguoiDuyet))], luc = g.items.map(r => r.thoiGianDuyet).filter(Boolean).sort().pop();
    const gio = [...new Set(g.items.map(r => String(r.gioCham || '').slice(0, 5)).filter(Boolean))].sort();
    const nut = !isQL ? '' : `<button type="button" class="nsq-nut hinh" title="Sửa lịch" aria-label="Sửa lịch" onclick="event.stopPropagation();adm2OpenSuaLog('${escHtml(g.maNV)}','${g.ngay}','${escHtml((cho[0] || g.items[0]).id || '')}')">${_nsdIc('but')}</button>`
      + (cho.length === 1 ? `<button type="button" class="nsq-nut do" onclick="event.stopPropagation();adm2TuChoiCanhBao('${escHtml(cho[0].id)}')">Từ chối</button>` : '')
      + (cho.length ? `<button type="button" class="nsq-nut chinh" title="Duyệt ${cho.length > 1 ? 'cả ' + cho.length + ' cảnh báo' : 'cảnh báo này'}" onclick="event.stopPropagation();adm2DuyetNhom('${escHtml(g.maNV)}','${g.ngay}')">${cho.length > 1 ? 'Duyệt nhóm' : 'Duyệt'}</button>` : '');
    return ngayMoi + _nsdHang(gid, () => g.items.map(r => _lsdMuc(r, isQL)).join(''), `<div class="nsq-nguoi">${_renderAvatar(g.maNV, g.ten, 34)}<div class="nsq-ten"><b>${escHtml(g.ten)}</b><span>${escHtml([g.maNV, g.ch].filter(Boolean).join(' · '))}</span></div></div>
      <div class="nsd-c-gio nsq-so giua">${theoNgay ? '' : `<small>${_nsNgayVN(g.ngay)}</small>`}${gio.slice(0, 2).join('<br>') || '–'}${gio.length > 2 ? '<small>+' + (gio.length - 2) + ' lần</small>' : ''}</div>
      <div class="nsd-c-loai">${Object.keys(dem).map(l => `<span class="nsd-c-chu">${escHtml(_nsHoa(l))}${dem[l] > 1 ? ' ×' + dem[l] : ''}</span>`).join('')}</div>
      <div class="nsd-c-nd nsq-phu${nguoi.length ? '' : ' trong'}">${nguoi.length ? escHtml(nguoi.join(', ')) + (luc ? '<small class="nsd-luc">' + _lsdLuc(luc) + '</small>' : '') : '–'}</div>
      <div class="nsd-c-tt giua"><span class="nsh-nhan-tt ${nhan[0]}">${nhan[1]}</span></div>`, nut);
  }, { dau, khoa: [_lsd.tu, _lsd.den, _lsd.xep, tt, loai].join('|'), dv: 'dòng' });
}
function _lsdLuc(t){ const v = nsGioNhapVN(t); return v ? v.slice(8, 10) + '/' + v.slice(5, 7) + ' ' + v.slice(11, 16) : ''; }
// Một cảnh báo trong phần mở rộng
function _lsdMuc(r, isQL){
  const cho = _lsdCho(r), lan = r.loaiCB === 'BỔ SUNG CA' && _lsd && _lsd.lan[r.id], id = escHtml(r.id || '');
  const tt = r.trangThai === 'DA_DUYET' ? ['dat', 'Đã duyệt'] : r.trangThai === 'TU_CHOI' ? ['loi', 'Từ chối'] : ['cho', 'Chờ duyệt'];
  const p = (nhan, chu) => chu ? `<p>${nhan ? '<b>' + nhan + '</b> ' : ''}${escHtml(chu)}</p>` : '';
  return `<div class="nsd-muc"><div class="nsd-muc-ten"><b>${escHtml(_nsHoa(r.loaiCB || ''))}</b>${lan ? `<i class="nsn-nho">Lần ${lan}</i>` : ''}${r.loaiCB === 'SAI CA' || r.loaiCB === 'THIẾU CA' ? '<i class="nsn-nho cho">Cần sửa giờ</i>' : ''}<small>${[_nsNgayVN(r.ngay), escHtml(String(r.gioCham || '').slice(0, 5))].filter(Boolean).join(' · ')}</small><small>${_fmtChVoiDoiSale(_lsdMa(r), r.tenCH, r.ngay)}</small></div>
    <div class="nsd-muc-nd">${p('', r.noiDung)}${p('Giải trình:', r.giaiTrinh)}${p('Ghi chú duyệt:', r.ghiChuDuyet)}${r.nguoiDuyet ? `<small>${escHtml(r.nguoiDuyet)}${r.thoiGianDuyet ? ' · ' + _lsdLuc(r.thoiGianDuyet) : ''}</small>` : ''}</div>
    <div class="nsd-muc-tt"><span class="nsh-nhan-tt ${tt[0]}">${tt[1]}</span></div>
    ${isQL ? `<div class="nsq-viec"><button type="button" class="nsq-nut hinh" title="Sửa lịch" aria-label="Sửa lịch" onclick="adm2OpenSuaLog('${escHtml(_lsdMa(r))}','${r.ngay || ''}','${id}')">${_nsdIc('but')}</button>${cho ? `<button type="button" class="nsq-nut do" onclick="adm2TuChoiCanhBao('${id}')">Từ chối</button><button type="button" class="nsq-nut chinh" onclick="adm2DuyetCanhBao('${id}','${escHtml(r.loaiCB || '')}')">Duyệt</button>` : `<button type="button" class="nsq-nut" onclick="adm2RevertCanhBao('${id}')">${_nsdIc('lui')}Đặt lại</button>`}</div>` : ''}</div>`;
}

// [v10.85] Lookup đội sale của NV: trả về tên đội nếu NV mặc định thuộc đội sale, null nếu không
function _getDoiSaleNV(maNV) {
  if (!maNV || !_lsdNVList) return null;
  const nv = _lsdNVList.find(n => n.ma_nv === maNV);
  if (!nv || !nv.ma_ch) return null;
  if (typeof CH_LIST === 'undefined' || !CH_LIST) return null;
  const ch = CH_LIST.find(c => c.ma === nv.ma_ch);
  if (!ch || !ch.ten) return null;
  // Tên CH bắt đầu "Đội SALE" → là đội sale
  if (/^\s*đội\s*sale/i.test(ch.ten)) return ch.ten;
  return null;
}

// [v10.85] Format hiển thị CH với prefix đội sale
// [FIX 20/08] Ưu tiên map THEO MÃ CH TỪNG CA (window._doiSaleMapByCH) — chỉ ca CÓ chấm đội sale
//   mới gắn nhãn; ca làm CHÍNH cùng ngày ở CH khác KHÔNG bị lây. (Trước gom cả ngày → sai.)
//   Truyền maCH (mã CH thực của ca) để tra chính xác. Không có maCH → giữ hành vi cũ (day-level).
function _fmtChVoiDoiSale(maNV, tenCH, ngay, maCH) {
  if (!tenCH) return '';
  // Bản ghi này TẠI Đội SALE → tô nguyên tên
  if (/đội\s*sale/i.test(tenCH)) {
    return `<span class="nsd-doi">${escHtml(tenCH)}</span>`;
  }
  // [FIX] Có mã CH + map theo CH → chỉ ca CH này thực sự chấm đội sale mới gắn nhãn
  if (maCH && ngay && window._doiSaleMapByCH) {
    const doi = window._doiSaleMapByCH[maNV + ':' + ngay + ':' + maCH];
    if (doi) return `<span class="nsd-doi">${escHtml(doi)}</span> - ${escHtml(tenCH)}`;
    return escHtml(tenCH);   // ca này KHÔNG phải đội sale → tên thường (không lây cả ngày)
  }
  // (Call site cũ không truyền mã CH) — map cả ngày, rồi fallback NV cố định
  if (ngay && window._doiSaleMap) {
    const doi = window._doiSaleMap[maNV + ':' + ngay];
    if (doi) return `<span class="nsd-doi">${escHtml(doi)}</span> - ${escHtml(tenCH)}`;
  }
  const doi = _getDoiSaleNV(maNV);
  if (doi) return `<span class="nsd-doi">${escHtml(doi)}</span> - ${escHtml(tenCH)}`;
  return escHtml(tenCH);
}

// [v18.90] Nhận nhãn Đội SALE / Cơ Động theo CHÍNH 1 log (device_info/ghi_chu của log đó) —
//   KHÔNG gộp theo ngày+CH nên không "lây" nhãn sang ca thường cùng CH cùng ngày.
//   (Trích từ _logSaleTeamName trong Lịch sử duyệt — nguồn chuẩn.)
function _nhanDoiSaleLog(row){
  if (!row) return null;
  // [v18.145] ƯU TIÊN nhãn MỚI NHẤT trong ghi_chu TRƯỚC device_info. Lý do: admin sửa (đổi Đội SALE/Cơ Động)
  //   chỉ cập nhật ghi_chu, KHÔNG cập nhật device_info (ảnh gốc lúc NV chấm) → nếu đọc device_info trước sẽ
  //   hiện tên đội CŨ dù đã sửa. device_info chỉ dùng khi ghi_chu không có nhãn nào.
  // [v18.137] ghi_chu tích lũy nhiều lần sửa (append) → lấy nhãn CUỐI chuỗi (mới nhất), không phải đầu.
  const ghi = row.ghi_chu || '';
  const all = ghi.match(/\[(?:đội\s*sale|cơ\s*động|co\s*dong)[^\]]*\]/ig);
  if (all && all.length){
    const last = all[all.length - 1].match(/\[(.+)\]/);
    if (last) return last[1].trim();
  }
  const di = row.device_info || '';
  let m = di.match(/\[SALE_ORIGIN:[^|]+\|([^\]]+)\]/i) || di.match(/\[SALE_TARGET:[^|]+\|([^\]]+)\]/i);
  if (m) return m[1].trim();
  return null;
}
// [v18.90] Dựng nhãn CH per-log: Đội SALE trực tiếp → xanh; cơ động/sale hỗ trợ → "Đội X - CH"; thường → chỉ CH
function _fmtChPerLog(tenCH, teamName){
  if (!tenCH) return '';
  if (/đội\s*sale/i.test(tenCH)) return `<span class="nsd-doi">${escHtml(tenCH)}</span>`;
  if (teamName) return `<span class="nsd-doi">${escHtml(teamName)}</span> - ${escHtml(tenCH)}`;
  return escHtml(tenCH);
}
if (typeof window !== 'undefined') { window._nhanDoiSaleLog = _nhanDoiSaleLog; window._fmtChPerLog = _fmtChPerLog; }

// [v10.85] Build map đội sale từ list — gọi sau khi load data và lưu vào window._doiSaleMap
// Detect 3 nguồn:
//   1) ten_ch_snapshot match "Đội SALE XX" (chấm trực tiếp tại đội)
//   2) device_info match "[SALE_ORIGIN:ma|ten]" hoặc "[SALE_TARGET:ma|ten]" (data v9.57+, format CŨ)
//   3) ghi_chu match "[Đội SALE XX] hỗ trợ..." (data v10.78+, format MỚI)
function _buildDoiSaleMap(records) {
  const map = {};      // day-level (tương thích ngược): maNV:ngay -> nhãn
  const byCH = {};     // [FIX 20/08] per-ca: maNV:ngay:maCHthực -> nhãn (đúng từng ca)
  if (!Array.isArray(records)) { window._doiSaleMapByCH = byCH; return map; }
  // Nhận diện nhãn đội sale/cơ động của 1 bản ghi (3 nguồn)
  const _nhan = (r) => {
    const ten = r.ten_ch_snapshot || r.tenCH || '';
    if (/đội\s*sale/i.test(ten)) { const m = ten.match(/(đội\s*sale\s*\d+)/i); return m ? m[1].trim() : ten.trim(); }
    // [v18.145] ghi_chu (nhãn MỚI NHẤT) TRƯỚC device_info — admin sửa chỉ cập nhật ghi_chu, không đụng device_info.
    const ghi = r.ghi_chu || r.ghiChu || '';
    if (ghi) {
      // [v16.2] Bắt cả "[Cơ Động]" (không chỉ Đội SALE); [v18.145] lấy nhãn CUỐI (mới nhất) khi sửa nhiều lần.
      const all = ghi.match(/\[(?:đội\s*sale|cơ\s*động|co\s*dong)[^\]]*\]/ig);
      if (all && all.length){ const last = all[all.length-1].match(/\[(.+)\]/); if (last) return last[1].trim(); }
    }
    const di = r.device_info || r.deviceInfo || '';
    if (di) {
      const mNew = di.match(/\[SALE_ORIGIN:[^|]+\|([^\]]+)\]/i);
      const mOld = di.match(/\[SALE_TARGET:[^|]+\|([^\]]+)\]/i);
      if (mNew) return mNew[1].trim();
      if (mOld) return mOld[1].trim();
    }
    return null;
  };
  records.forEach(r => {
    if (!r) return;
    const maNV = r.ma_nv || r.maNV || '';
    const ngay = r.ngay || '';
    if (!maNV || !ngay) return;
    const nhan = _nhan(r);
    if (!nhan) return;
    const key = maNV + ':' + ngay;
    if (!map[key]) map[key] = nhan;                       // day-level: nhãn đầu tiên trong ngày
    // [FIX] per-ca: gắn vào MÃ CH THỰC (ưu tiên ma_ch_dieu_chinh) — đúng cửa hàng đã chấm đội sale
    const effCH = r.ma_ch_dieu_chinh || r.maCHDieuChinh || r.ma_ch || r.maCH || '';
    if (effCH) byCH[key + ':' + effCH] = nhan;
  });
  window._doiSaleMapByCH = byCH;
  return map;
}

// [v10.85] Query supplement cham_cong để build doiMap đầy đủ (có device_info)
// Dùng cho các page mà RPC trả về không có sẵn device_info (LSD, CB, log NV)
async function _loadDoiSaleMapForRecords(records) {
  if (!Array.isArray(records) || !records.length) return {};
  const uniqueNV = [...new Set(records.map(r => r.ma_nv || r.maNV).filter(Boolean))];
  const ngayList = records.map(r => r.ngay).filter(Boolean).sort();
  if (!uniqueNV.length || !ngayList.length) return _buildDoiSaleMap(records);
  const minNgay = ngayList[0];
  const maxNgay = ngayList[ngayList.length - 1];
  try {
    const { data } = await supa.from('cham_cong')
      .select('ma_nv, ngay, ten_ch_snapshot, ghi_chu, device_info, ma_ch, ma_ch_dieu_chinh')
      .in('ma_nv', uniqueNV)
      .gte('ngay', minNgay)
      .lte('ngay', maxNgay)
      .limit(5000);
    return _buildDoiSaleMap(data || []);   // [FIX 20/08] có ma_ch → build byCH cho tra đội sale THEO CA
  } catch (e) {
    return _buildDoiSaleMap(records);
  }
}

// ════════════════════════════════════════════════════════════════════════
// [v10.85 YC#1] AUTOCOMPLETE FILTERS cho tab Lịch sử duyệt
// ════════════════════════════════════════════════════════════════════════

// Cache danh sách NV để autocomplete (lazy load)
let _lsdNVList = null;
async function _lsdLoadNVList(){
  if (_lsdNVList) return _lsdNVList;
  try {
    // [v10.85] Thêm avatar_url để hiển thị ảnh đại diện trong các card
    // [v18.104] + ghi_chu để ẨN mã đã chuyển (CTV→NS): data đã dồn hết sang mã mới
    // [v18.127] PHÂN TRANG — nhan_vien > 1000 dòng bị Supabase cắt ngầm ở 1000 → NV cuối bảng
    //   chữ cái (vd "Triệu…") biến mất khỏi ô tìm Lịch sử duyệt. Lặp .range() để nạp HẾT.
    const rows = [];
    let _from = 0; const _PAGE = 1000;
    while (true) {
      const { data, error } = await supa.from('nhan_vien')
        .select('ma_nv, ho_ten, role, chuc_vu, ma_ch_mac_dinh, avatar_url, ghi_chu, trang_thai')
        .order('ho_ten', { ascending: true })
        .range(_from, _from + _PAGE - 1);
      if (error) { console.warn('[_lsdLoadNVList] Lỗi:', error?.message); if (!rows.length) return []; break; }
      if (!data || !data.length) break;
      rows.push(...data);
      if (data.length < _PAGE) break;
      _from += _PAGE;
      if (_from > 20000) break;   // chặn vòng vô hạn
    }
    // Normalize về { ma_nv, ten_nv, role, ma_ch, avatar } để code phía sau dùng nhất quán
    // [v18.130] + trang_thai → mã ACTIVE (đang dùng) KHÔNG bị ẩn oan khỏi ô tìm NV (vd NS01671)
    _lsdNVList = rows.filter(r => !_maDaChuyen(r.ghi_chu, r.trang_thai)).map(r => ({
      ma_nv: r.ma_nv,
      ten_nv: r.ho_ten || r.ma_nv,
      role: r.role || 'NV',
      chuc_vu: (r.chuc_vu || '').trim(),   // [v18.226] CHỨC VỤ (cột G sheet): NV/TC/CĐ/CTV
      ma_ch: r.ma_ch_mac_dinh || '',
      avatar: r.avatar_url || ''
    }));
    console.log('[_lsdLoadNVList] Loaded', _lsdNVList.length, 'NV');
    return _lsdNVList;
  } catch(e){
    console.warn('[_lsdLoadNVList] Exception:', e.message);
    return [];
  }
}

// [v10.85] Load danh sách quản lý từ bảng quan_ly riêng (sheet "DANH SÁCH QUẢN LÝ")
let _lsdQLList = null;
async function _lsdLoadQLList(){
  if (_lsdQLList) return _lsdQLList;
  try {
    const { data, error } = await supa.from('quan_ly')
      .select('ma_ql, ho_ten, role, trang_thai')
      .order('ho_ten', { ascending: true });
    if (error || !data) {
      console.warn('[_lsdLoadQLList] Lỗi:', error?.message);
      return [];
    }
    // Chỉ lấy quản lý đang ACTIVE (nếu có cột trang_thai)
    _lsdQLList = data.filter(r => !r.trang_thai || r.trang_thai === 'ACTIVE');
    console.log('[_lsdLoadQLList] Loaded', _lsdQLList.length, 'quản lý');
    return _lsdQLList;
  } catch(e){
    console.warn('[_lsdLoadQLList] Exception:', e.message);
    return [];
  }
}

// NV input handlers
function lsdOnNVInput(){
  const inp = document.getElementById('lsd-nv-inp');
  const hid = document.getElementById('lsd-nv-ma');
  // [v18.128] Gõ tay → bỏ mã đã chọn trước đó, để lọc tự khớp theo chữ đang gõ (không cần bấm chọn gợi ý)
  hid.value = '';
  lsdShowNVSuggest();
  // [v18.128] Gõ là tự lọc (debounce 400ms) — giống Lịch sử chấm công, không bắt buộc bấm chọn dòng gợi ý
  _debLichSuDuyet();
}
async function lsdShowNVSuggest(){
  const inp = document.getElementById('lsd-nv-inp');
  const sug = document.getElementById('lsd-nv-sug');
  if (!inp || !sug) return;
  const list = await _lsdLoadNVList();
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q){
    matched = list.slice(0, 8);
  } else {
    matched = list.filter(nv =>
      (nv.ma_nv || '').nsCo(q) || (nv.ten_nv || '').nsCo(q)
    ).slice(0, 10);
  }
  if (!matched.length){ sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(nv =>
    `<div onmousedown="event.preventDefault();lsdPickNV('${nv.ma_nv}','${(nv.ten_nv||'').replace(/'/g,"\\'")}')" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${nv.ten_nv || ''}</div>
      <div class="nsd-gy-phu">${nv.ma_nv || ''}${nv.role && nv.role!=='NV' ? ' · '+nv.role : ''}</div>
    </div>`
  ).join('');
  sug.style.display = 'block';
}
function lsdHideNVSuggest(){
  setTimeout(()=>{const s=document.getElementById('lsd-nv-sug'); if(s) s.style.display='none';}, 200);
}
function lsdPickNV(ma, ten){
  document.getElementById('lsd-nv-inp').value = ten + ' (' + ma + ')';
  document.getElementById('lsd-nv-ma').value = ma;
  document.getElementById('lsd-nv-sug').style.display = 'none';
  taiLichSuDuyet();
}

// CH input handlers — dùng CH_LIST có sẵn
function lsdOnCHInput(){
  const inp = document.getElementById('lsd-ch-inp');
  const hid = document.getElementById('lsd-ch-ma');
  if (!inp.value.trim()){ hid.value = ''; taiLichSuDuyet(); }
  lsdShowCHSuggest();
}
function lsdShowCHSuggest(){
  const inp = document.getElementById('lsd-ch-inp');
  const sug = document.getElementById('lsd-ch-sug');
  if (!inp || !sug) return;
  const list = (typeof CH_LIST !== 'undefined' && CH_LIST) ? CH_LIST : [];
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 8);
  else matched = list.filter(ch =>
    (ch.ma || '').nsCo(q) || (ch.ten || '').nsCo(q)
  ).slice(0, 10);
  if (!matched.length){ sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(ch =>
    `<div onmousedown="event.preventDefault();lsdPickCH('${ch.ma}','${(ch.ten||'').replace(/'/g,"\\'")}')" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${ch.ten || ''}</div>
      <div class="nsd-gy-phu">${ch.ma || ''}</div>
    </div>`
  ).join('');
  sug.style.display = 'block';
}
function lsdHideCHSuggest(){
  setTimeout(()=>{const s=document.getElementById('lsd-ch-sug'); if(s) s.style.display='none';}, 200);
}
function lsdPickCH(ma, ten){
  document.getElementById('lsd-ch-inp').value = ten + ' (' + ma + ')';
  document.getElementById('lsd-ch-ma').value = ma;
  document.getElementById('lsd-ch-sug').style.display = 'none';
  taiLichSuDuyet();
}

// Người duyệt input handlers — filter chỉ QLNS/ADMIN
function lsdOnNDInput(){
  const inp = document.getElementById('lsd-nd-inp');
  const hid = document.getElementById('lsd-nd-ma');
  if (!inp.value.trim()){ hid.value = ''; taiLichSuDuyet(); }
  lsdShowNDSuggest();
}
async function lsdShowNDSuggest(){
  const inp = document.getElementById('lsd-nd-inp');
  const sug = document.getElementById('lsd-nd-sug');
  if (!inp || !sug) return;
  // [v10.85] Người duyệt từ bảng quan_ly (không phải nhan_vien)
  const list = await _lsdLoadQLList();
  const q = inp.value.trim().toLowerCase();
  let matched;
  if (!q) matched = list.slice(0, 8);
  else matched = list.filter(ql =>
    (ql.ma_ql || '').nsCo(q) || (ql.ho_ten || '').nsCo(q)
  ).slice(0, 10);
  if (!matched.length){ sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(ql =>
    `<div onmousedown="event.preventDefault();lsdPickND('${ql.ma_ql}','${(ql.ho_ten||'').replace(/'/g,"\\'")}')" class="nsd-gy-dong">
      <div class="nsd-gy-ten">${ql.ho_ten || ''}</div>
      <div class="nsd-gy-phu">${ql.ma_ql || ''} · ${ql.role || ''}</div>
    </div>`
  ).join('');
  sug.style.display = 'block';
}
function lsdHideNDSuggest(){
  setTimeout(()=>{const s=document.getElementById('lsd-nd-sug'); if(s) s.style.display='none';}, 200);
}
function lsdPickND(ma, ten){
  document.getElementById('lsd-nd-inp').value = ten + ' (' + ma + ')';
  document.getElementById('lsd-nd-ma').value = ma;
  document.getElementById('lsd-nd-sug').style.display = 'none';
  taiLichSuDuyet();
}

function lsdResetFilters(){
  const today = nsHomNayVN();
  const ago30 = nsNgayVN(Date.now() - 30*86400000);
  document.getElementById('lsd-tu').value = ago30;
  document.getElementById('lsd-den').value = today;
  document.getElementById('lsd-trangthai').value = '';
  document.getElementById('lsd-loaicb').value = '';
  document.getElementById('lsd-q').value = '';
  document.getElementById('lsd-nv-inp').value = '';
  document.getElementById('lsd-nv-ma').value = '';
  document.getElementById('lsd-ch-inp').value = '';
  document.getElementById('lsd-ch-ma').value = '';
  document.getElementById('lsd-nd-inp').value = '';
  document.getElementById('lsd-nd-ma').value = '';
  // [v18.226] reset ô Chức vụ (ô Sắp xếp giữ nguyên lựa chọn)
  const _cvEl = document.getElementById('lsd-chucvu'); if (_cvEl) _cvEl.value = '';
  taiLichSuDuyet();
}

// Xuất CSV (mở Excel được, không cần thư viện)
function lsdExportExcel(){
  const list = window._lsdCachedList || [];
  if (!list.length){
    showToast('Không có dữ liệu để xuất.', 'err');
    return;
  }
  const headers = ['Ngày','Giờ chấm','Mã NV','Tên NV','CH chấm','Tên CH','Loại CB','Trạng thái','Giải trình','Người duyệt','Thời gian duyệt'];   // [v19.5] ngày DD/MM/YYYY, trạng thái bằng chữ
  const _tt = t => ({ DA_DUYET:'Đã duyệt', TU_CHOI:'Từ chối', CHO_DUYET:'Chờ duyệt', CHUA_GIAI_TRINH:'Chờ duyệt', DA_GIAI_TRINH:'Chờ duyệt' })[t] || (t ? _nsHoa(String(t).replace(/_/g, ' ')) : 'Thiếu ra ca');
  const rows = list.map(r => [
    _nsNgayVN(r.ngay),
    String(r.gioCham || r.gio_vao || '').slice(0, 5),
    r.maNV || r.ma_nv || r.maNv || '',            // [v19] đúng tên trường máy chủ trả (trước: 4 cột bị trống)
    r.tenNV || r.ten_nv || r.tenNv || '',
    r.maCH || r.ma_ch || r.maCh || '',
    r.tenCH || r.ten_ch || r.tenCh || '',
    _nsHoa(r.loaiCB || r.loaiCb || r.loai || (r.ma_nv ? 'THIẾU CA' : '')),   // danh sách quên ra ca không kèm loại
    _tt(r.trangThai),
    (r.giaiTrinh || '').replace(/\n/g,' '),
    r.nguoiDuyet || r.maNguoiDuyet || r.tenNguoiDuyet || '',
    r.thoiGianDuyet ? _nsNgayVN(nsNgayVN(r.thoiGianDuyet)) + ' ' + nsGioNhapVN(r.thoiGianDuyet).slice(11, 16) : ''
  ]);
  const csv = [headers, ...rows].map(row =>
    row.map(cell => '"' + String(cell).replace(/"/g,'""') + '"').join(',')
  ).join('\n');
  // UTF-8 BOM để Excel mở tiếng Việt không bị lỗi
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lich-su-duyet-' + nsHomNayVN() + '.csv';
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{document.body.removeChild(a); URL.revokeObjectURL(url);}, 100);
  showToast('✓ Đã xuất ' + list.length + ' dòng.', 'ok');
}

let _dnpHen;
function _debDonNghiPhep(){ clearTimeout(_dnpHen); _dnpHen = setTimeout(taiDonNghiPhep, 350); }   // [v19.5] gõ xong mới tìm (trước: gọi máy chủ theo từng chữ)
// Nạp danh sách đơn nghỉ phép
function taiDonNghiPhep(keepScroll){
  const listEl=document.getElementById('dnp-list');
  if(!listEl)return;
  // [fix request 3] giữ vị trí cuộn khi reload sau khi duyệt → KHÔNG nhảy lên đầu
  const _sy = keepScroll ? window.scrollY : null;
  if(listEl.dataset.co==='1') listEl.classList.add('nsd-dang-tai');   // [v19] tải lại giữ danh sách cũ
  else listEl.innerHTML='<div class="nsh-ds"><div class="nsh-trong">Đang tải đơn...</div></div>';
  const tt=document.getElementById('dnp-f-tt')?.value||'';
  const q=document.getElementById('dnp-f-search')?.value?.trim()||'';
  const [dnpTu,dnpDen]=_getDNPRange();
  // [v12-P3] Supabase RPC
  // [v13.10] CH chỉ thấy đơn của NV thuộc CH mình — filter server-side
  const _maCHFilter = (SESSION && SESSION.vaiTro === 'CUA_HANG') ? (SESSION.cuaHangMa || null) : null;
  supa.rpc('fn_get_don_nghi_list', {
    p_trang_thai: tt || null,
    p_tu_ngay: dnpTu, p_den_ngay: dnpDen,
    p_q: q || null,
    p_ma_ch: _maCHFilter
  }).then(({ data: res, error }) => {
    _nsdXong(listEl);
    if(error || !res){listEl.innerHTML=nsLoiHtml('Lỗi tải.','taiDonNghiPhep()');return;}
    // Adapt RPC → Apps Script format
    let ds = res.danhSach || [];
    // [v18.139] Ẩn đơn của NV có phân quyền khỏi tài khoản cửa hàng
    if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function') ds = _locPhanQuyenCH(ds, d => d.maNV || d.ma_nv);
    const map = {};
    ds.forEach(d => {
      if(!map[d.ngayNghi]) map[d.ngayNghi] = [];
      map[d.ngayNghi].push({
        id: d.id, maNV: d.maNV, tenNV: d.tenNV,
        maCH: d.maCH || '', tenCH: d.cuaHang || '', khuVuc: d.khuVuc,
        ngay: d.ngayNghi, loaiNghi: d.loaiNghi, lyDo: d.lyDo,
        anhUrl: d.anhUrl, trangThai: d.trangThai,
        ghiChuQLNS: d.ghiChuQLNS, nguoiDuyet: d.nguoiDuyet,
        createdAt: d.createdAt
      });
    });
    const theoDon = Object.keys(map).sort().reverse().map(ngay => ({
      ngay,
      danhSach: map[ngay],
      soDon: map[ngay].length,
      soChoDuyet: map[ngay].filter(x => x.trangThai === 'Chờ duyệt').length
    }));
    _dnpData = { tongChoDuyet: res.tongChoDuyet || 0, theoDon, theoNV: [], dsDon: ds };
    const cho=_dnpData.tongChoDuyet||0;
    const badge=document.getElementById('dnp-badge');
    if(badge){badge.textContent=cho>0?String(cho):'';badge.style.display=cho>0?'flex':'none';}
    const bnr=document.getElementById('ns-donnghi-banner');
    const bnrCnt=document.getElementById('ns-donnghi-count');
    if(bnr&&bnrCnt){
      if(cho>0){bnrCnt.textContent=cho;bnr.style.display='flex';}
      else bnr.style.display='none';
    }
    const tongCanXuLy=(nsCBList?nsCBList.length:0)+cho;
    _capNhatBadgeNS(tongCanXuLy);
    renderDonNghiPhep();
    if(_sy!=null){ requestAnimationFrame(()=>{ try{window.scrollTo(0,_sy);}catch(e){} }); }
  }).catch((e)=>{_nsdXong(listEl);listEl.innerHTML=nsLoiHtml(e.message||e,'taiDonNghiPhep()');});
}

// [req4a] Hướng sắp xếp danh sách đơn nghỉ theo NGÀY (mới/cũ). Đổi chỉ vẽ lại (không tải lại → không nhảy đầu).
let _dnpSort='moi';
function dnpSetSort(v){ _dnpSort=v||'moi'; if(_dnpData) renderDonNghiPhep(); }
function renderDonNghiPhep(){
  const listEl=document.getElementById('dnp-list');
  if(!_dnpData||!listEl)return;
  // [v10.85 YC#5] Gộp đơn nghỉ liên tục của cùng NV
  const dsDon = _dnpData.dsDon || [];
  if(!dsDon.length){
    listEl.innerHTML='<div class="nsh-ds">'+_nsdTrong('Không có đơn nào.')+'</div>';
    const _bb=document.getElementById('dnp-bulk-bar'); if(_bb) _bb.style.display='none';
    return;
  }
  // Sort theo maNV + ngayNghi
  const sorted = [...dsDon].sort((a,b)=>{
    if(a.maNV !== b.maNV) return a.maNV.localeCompare(b.maNV);
    return (a.ngayNghi||a.ngay||'').localeCompare(b.ngayNghi||b.ngay||'');
  });
  // Build groups: cùng maNV + ngày liên tục + cùng trạng thái + cùng lý do
  const groups = [];
  const _dateDiff = (a, b) => {
    const dA = new Date(a + 'T00:00:00');
    const dB = new Date(b + 'T00:00:00');
    return Math.round((dB - dA) / 86400000);
  };
  for (const d of sorted){
    const ngay = d.ngayNghi || d.ngay;
    const last = groups[groups.length - 1];
    if (last
        && last.maNV === d.maNV
        && last.trangThai === d.trangThai
        && (last.lyDo || '') === (d.lyDo || '')
        && _dateDiff(last.ngayKetThuc, ngay) === 1){
      // Gộp vào group hiện tại
      last.ngayKetThuc = ngay;
      last.soNgay += 1;
      last.danhSach.push(d);
    } else {
      groups.push({
        maNV: d.maNV,
        tenNV: d.tenNV,
        cuaHang: d.cuaHang || '',
        khuVuc: d.khuVuc || '',
        trangThai: d.trangThai,
        lyDo: d.lyDo || '',
        anhUrl: d.anhUrl || '',
        ghiChuQLNS: d.ghiChuQLNS || '',
        nguoiDuyet: d.nguoiDuyet || '',
        createdAt: d.createdAt || '',
        ngayBatDau: ngay,
        ngayKetThuc: ngay,
        soNgay: 1,
        danhSach: [d]
      });
    }
  }
  // Sort groups: ngày bắt đầu mới nhất lên trước
  groups.sort((a,b) => (b.ngayBatDau||'').localeCompare(a.ngayBatDau||''));
  const dow2=['CN','T2','T3','T4','T5','T6','T7'];
  const fmtNgay2 = (s) => {
    const d = new Date(s + 'T00:00:00');
    return dow2[d.getDay()] + ' ' + pad(d.getDate()) + '/' + pad(d.getMonth()+1);
  };
  // [v10.85 YC#4] Nhóm theo ngày bắt đầu để có header lớn
  const byDay = {};
  groups.forEach(g => {
    if (!byDay[g.ngayBatDau]) byDay[g.ngayBatDau] = [];
    byDay[g.ngayBatDau].push(g);
  });
  const dayKeys = (typeof _dnpSort!=='undefined' && _dnpSort==='cu')
    ? Object.keys(byDay).sort()            // [req4a] cũ nhất trước
    : Object.keys(byDay).sort().reverse(); // mặc định: mới nhất trước
  listEl.innerHTML = dayKeys.map(ngay => {
    const d = new Date(ngay + 'T00:00:00');
    const ngayHeader = dow2[d.getDay()] + ', ' + pad(d.getDate()) + '/' + pad(d.getMonth()+1) + '/' + d.getFullYear();
    const groupsInDay = byDay[ngay];
    const soDon = groupsInDay.length;
    const soCho = groupsInDay.filter(g => g.trangThai === 'Chờ duyệt').length;
    const itemsHtml = groupsInDay.map(g => {
      const badgeCls = g.trangThai==='Đã duyệt'?'dat':g.trangThai==='Từ chối'?'loi':'cho';
      const lyDoTxt = g.lyDo || '';
      const linkAnh = g.anhUrl || '';
      // [v18.100] Ngày NV tạo/gửi đơn lên hệ thống
      let guiLuc = '';
      if (g.createdAt) { const _d=new Date(g.createdAt); if(!isNaN(_d)) guiLuc = 'Gửi đơn: '+pad(_d.getDate())+'/'+pad(_d.getMonth()+1)+'/'+_d.getFullYear()+' '+pad(_d.getHours())+':'+pad(_d.getMinutes()); }
      const timeLabel = g.soNgay === 1
        ? fmtNgay2(g.ngayBatDau)
        : `${fmtNgay2(g.ngayBatDau)} → ${fmtNgay2(g.ngayKetThuc)} <i class="nsd-the-nho">${g.soNgay} ngày</i>`;
      const ids = g.danhSach.map(x => x.id).filter(Boolean);
      // [v18.213] Nút XÓA đơn (đơn sai / NV không nghỉ nữa) — ADMIN/QLNS, mọi trạng thái; cửa hàng không thấy.
      const _laCH_ = (typeof _laCuaHang==='function'&&_laCuaHang());
      const _canQL_ = !_laCH_ && (typeof _canQuanLyNS!=='function' || _canQuanLyNS());
      const _duyetBtns = (g.trangThai === 'Chờ duyệt' && !_laCH_) ?
          `<button type="button" class="nsh-nut nho nguy-phu" onclick="duyetGopDonNghi('${ids.join(',')}','Từ chối')">${_nsdIc('x')}Từ chối</button><button type="button" class="nsh-nut nho " onclick="duyetGopDonNghi('${ids.join(',')}','Đã duyệt')">${_nsdIc('chon')}Duyệt${g.soNgay>1?' cả '+g.soNgay+' ngày':''}</button>` : '';
      const _xoaBtn = _canQL_ ?
          `<button type="button" class="nsh-nut nho phu nsd-xoa" onclick="xoaDonNghi('${ids.join(',')}')" title="Xóa đơn (đơn sai hoặc NV không nghỉ nữa) — không hoàn tác">${_nsdIc('rac')}Xóa</button>` : '';
      const nguoiDuyetInfo = (g.trangThai!=='Chờ duyệt' && g.nguoiDuyet) ? 'Người duyệt: '+g.nguoiDuyet : '';
      return `<div class="dnp-item nsd-don">
        <div class="nsd-don-nguoi">
          ${_renderAvatar(g.maNV, g.tenNV, 40)}
          <div class="nsd-nhom-chu">
            <div class="nsd-nhom-ten">${g.tenNV} <span>${g.maNV}</span></div>
            <div class="nsd-don-ngay">${timeLabel}</div>
            <div class="nsd-nhom-phu">${g.cuaHang || g.khuVuc || ''}</div>
          </div>
        </div>
        <span class="nsh-nhan-tt ${badgeCls}">${g.trangThai}</span>
        <div class="nsd-don-ly">
          ${lyDoTxt?`<div class="nsd-muc-nd"><b>Lý do:</b> ${lyDoTxt}</div>`:''}
          ${g.ghiChuQLNS?`<div class="nsd-muc-nd"><b>Ghi chú QLNS:</b> ${g.ghiChuQLNS}</div>`:''}
          <div class="nsd-nhom-phu">${[guiLuc,nguoiDuyetInfo].filter(Boolean).join(' · ')}</div>
        </div>
        <div class="nsd-nhom-nut trong">${linkAnh?`<button type="button" class="nsh-nut nho phu" onclick="nsMoAnh('${linkAnh}')">${_nsdIc('anh')}Xem ảnh</button>`:''}${_xoaBtn}${_duyetBtns}</div>
      </div>`;
    }).join('');
    return `<div class="nsh-muc nsd-ngay"><h3>${ngayHeader}</h3><span class="nsh-muc-phu">${soDon} đơn${soCho>0?' · <b>'+soCho+' chờ</b>':''}</span></div>
    <div class="nsh-ds">${itemsHtml}</div>`;
  }).join('');
  // [v10.8] Toggle bulk bar theo số đơn Chờ duyệt
  const soCho = (_dnpData.dsDon||[]).filter(d=>d.trangThai==='Chờ duyệt').length;
  const bulkBar  = document.getElementById('dnp-bulk-bar');
  const bulkCnt  = document.getElementById('dnp-bulk-count');
  if(bulkBar) bulkBar.style.display = (soCho>0 && !(typeof _laCuaHang==='function'&&_laCuaHang())) ? 'flex' : 'none';  // [v18.28] ẩn thanh duyệt hàng loạt với CH
  if(bulkCnt) bulkCnt.textContent = soCho;
}

// [v10.8] Duyệt tất cả cảnh báo giải trình đang hiển thị trong page Nhân sự
// Chỉ duyệt các CB ĐÃ GIẢI TRÌNH (eligible) — backend chấp nhận dạng CB_DUYET/CB_KHONG_DUYET
async function duyetTatCaCBNS(action, chon){   // [v19.5] chon: mảng cbRowIdx đang đánh dấu (không có → mọi cảnh báo đã giải trình đang hiện)
  // Lọc CB đã giải trình trong danh sách đang hiển thị (áp filter NS hiện tại)
  const q = (nsSearchQ||'').toLowerCase().trim();
  const kv = nsKhuVucFilter;
  const daGT = nsCBList.filter(cb=>{
    if(!cb.giaiTrinh) return false;
    if(chon) return chon.includes(String(cb.cbRowIdx));
    if(kv){
      const nv = nsData.find(n=>n.ma===cb.maNV);
      if(!nv || nv.khuVuc!==kv) return false;
    }
    if(q){
      const nv = nsData.find(n=>n.ma===cb.maNV) || {cuaHang:'',khuVuc:''};
      if(nsSuggestType==='kv') { if(!nv.khuVuc.nsCo(q)) return false; }
      else if(nsSuggestType==='ch') { if(!nv.cuaHang.nsCo(q)) return false; }
      else {
        if(!cb.maNV.nsCo(q) && !cb.tenNV.nsCo(q) &&
           !nv.cuaHang.nsCo(q) && !nv.khuVuc.nsCo(q)) return false;
      }
    }
    return true;
  });
  if(!daGT.length){showToast('Không có cảnh báo đã giải trình để duyệt.','err');return;}
  const qd = action==='ok' ? 'Duyệt' : 'Không duyệt';
  const verb = action==='ok' ? 'duyệt' : 'từ chối';
  // [v11.4 NS-03b] Thay confirm() native bằng appConfirm app-style
  const ok = await appConfirm(
    chon ? `${verb==='duyệt'?'Duyệt':'Từ chối'} ${daGT.length} cảnh báo đang chọn?` : `${verb==='duyệt'?'Duyệt':'Từ chối'} tất cả ${daGT.length} cảnh báo đã giải trình đang hiện?`,
    { title: `${qd} hàng loạt`, okLabel: qd, danger: action!=='ok' }
  );
  if(!ok) return;
  // Mờ các row đang xử lý
  daGT.forEach(cb=>{
    const row=document.getElementById('cb-row-'+cb.cbRowIdx);
    if(row) row.classList.add('duyet-processing');
  });
  // [v9.45 BUG-FIX] Chỉ gửi UUID hợp lệ. Field id thật: cb.id (mới) HOẶC cb.cbRowIdx (legacy nếu là UUID)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const cbIds = daGT
    .map(cb => cb.id || cb.cbRowIdx)
    .filter(id => id && uuidRegex.test(String(id)));
  
  console.log('[Duyệt batch CB] eligible:', daGT.length, 'valid UUID:', cbIds.length, 'samples:', cbIds.slice(0,3));
  
  // Cảnh báo nếu có items không có UUID hợp lệ
  if (cbIds.length < daGT.length) {
    const missing = daGT.length - cbIds.length;
    console.warn(`[Duyệt batch CB] ${missing} cảnh báo không có UUID hợp lệ — sẽ không được duyệt`);
  }
  
  if (cbIds.length === 0) {
    showToast('Không có ID hợp lệ để duyệt. Vui lòng tải lại trang.', 'err');
    daGT.forEach(cb=>{
      const row=document.getElementById('cb-row-'+cb.cbRowIdx);
      if(row) row.classList.remove('duyet-processing');
    });
    return;
  }
  
  // [v12-P3] Supabase RPC
  supa.rpc('fn_duyet_batch', {
    p_loai: 'GIAI_TRINH',
    p_quyet_dinh: qd,
    p_ma_nguoi_duyet: SESSION.ma,
    p_ids: cbIds,
    p_ghi_chu_qlns: null
  }).then(({ data: res, error }) => {
    if(!error && res && res.success){
      // [v9.45 BUG-FIX] Kiểm tra count thực tế — cảnh báo nếu mismatch
      const actualCount = res.count || 0;
      const expectedCount = cbIds.length;
      let msg = `✓ Đã ${verb} ${actualCount}/${expectedCount} cảnh báo.`;
      let toastType = 'ok';
      if (actualCount < expectedCount) {
        msg += ` (${expectedCount - actualCount} không thể xử lý)`;
        toastType = 'err';
      }
      showToast(msg, toastType);
      _nsChon.clear(); _nsLoatVe();
      if(typeof taiNhanSu==='function') taiNhanSu(true); // force refresh
      _silentUpdateAccBadges();
    } else {
      daGT.forEach(cb=>{
        const row=document.getElementById('cb-row-'+cb.cbRowIdx);
        if(row) row.classList.remove('duyet-processing');
      });
      console.error('[Duyệt batch CB] lỗi:', error, res);
      showToast((res&&res.error)||(error&&error.message)||'Lỗi batch.','err');
    }
  }).catch((err)=>{
    daGT.forEach(cb=>{
      const row=document.getElementById('cb-row-'+cb.cbRowIdx);
      if(row) row.classList.remove('duyet-processing');
    });
    console.error('[Duyệt batch CB] catch:', err);
    showToast('Lỗi kết nối.','err');
  });
}

// [v10.8] Duyệt tất cả đơn nghỉ phép trong sub-tab Nhân sự
async function duyetTatCaDonNghiNS(action){
  if(!_dnpData)return;
  const items = (_dnpData.dsDon||[]).filter(d=>d.trangThai==='Chờ duyệt');
  if(!items.length){showToast('Không có đơn chờ duyệt.','err');return;}
  const qd = action==='ok' ? 'Đã duyệt' : 'Từ chối';
  const verb = action==='ok' ? 'duyệt' : 'từ chối';
  // [v11.4 NS-03b]
  const ok = await appConfirm(
    `${verb==='duyệt'?'Duyệt':'Từ chối'} tất cả ${items.length} đơn nghỉ phép đang chờ?`,
    { title: `${action==='ok'?'Duyệt':'Từ chối'} hàng loạt`, okLabel: action==='ok'?'Duyệt':'Từ chối', danger: action!=='ok' }
  );
  if(!ok) return;
  let ghiChuQLNS='';
  if(action==='no'){
    ghiChuQLNS=await dycHoiLyDo('Lý do từ chối chung (áp dụng cho tất cả)','Từ chối');
    if(!ghiChuQLNS)return;
  }
  document.querySelectorAll('#dnp-list .dnp-item').forEach(el=>el.classList.add('duyet-processing'));
  const bulkBar=document.getElementById('dnp-bulk-bar');
  if(bulkBar) bulkBar.style.opacity='.5';
  // [v9.45 BUG-FIX] Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const ids = items.map(it => it.id).filter(id => id && uuidRegex.test(String(id)));
  
  console.log('[Duyệt batch DN] expected:', items.length, 'valid UUID:', ids.length);
  
  if (!ids.length) {
    if(bulkBar) bulkBar.style.opacity='1';
    document.querySelectorAll('#dnp-list .dnp-item').forEach(el=>el.classList.remove('duyet-processing'));
    showToast('Không tìm thấy đơn hợp lệ để duyệt. Vui lòng tải lại trang.','err');
    return;
  }
  (async () => {
    const { data: res, error } = await supa.rpc('fn_duyet_batch', {
      p_loai: 'DON_NGHI',
      p_quyet_dinh: qd,
      p_ma_nguoi_duyet: SESSION.ma,
      p_ids: ids,
      p_ghi_chu_qlns: ghiChuQLNS || null
    });
    if(bulkBar) bulkBar.style.opacity='1';
    if(!error && res && res.success){
      // [v9.45 BUG-FIX] Check count thực vs expected
      const actualCount = res.count || 0;
      let msg = `✓ Đã ${verb} ${actualCount}/${ids.length} đơn.`;
      let toastType = 'ok';
      if (actualCount < ids.length) {
        msg += ` (${ids.length - actualCount} không thể xử lý)`;
        toastType = 'err';
      }
      showToast(msg, toastType);
      taiDonNghiPhep(true);   // [fix request 3] giữ vị trí cuộn
      _silentUpdateAccBadges();
    } else {
      document.querySelectorAll('#dnp-list .dnp-item').forEach(el=>el.classList.remove('duyet-processing'));
      const errMsg = (res&&(res.error||res.errors))||(error&&error.message)||'Lỗi batch.';
      showToast(String(errMsg).substring(0,200),'err');
      console.error('[duyet batch DN] err:', { res, error });
    }
  })().catch((e)=>{
    console.error('[duyet batch DN] catch', e);
    if(bulkBar) bulkBar.style.opacity='1';
    document.querySelectorAll('#dnp-list .dnp-item').forEach(el=>el.classList.remove('duyet-processing'));
    showToast('Lỗi kết nối: ' + (e.message||''),'err');
  });
}

// QLNS duyệt đơn nghỉ phép — [v11.6 Item 1] Fire-and-forget
// [v10.85 YC#5] Duyệt nhiều đơn cùng lúc (gộp)
async function duyetGopDonNghi(idsStr, quyetDinh){
  if(typeof _canQuanLyNS==='function' && !_canQuanLyNS()){ if(typeof showToast==='function') showToast('Chỉ QLNS hoặc Admin mới được duyệt','warn'); return; }
  const ids = String(idsStr || '').split(',').filter(Boolean);
  if (!ids.length){ showToast('Không có đơn để duyệt', 'err'); return; }
  let ghiChuQLNS = '';
  if (quyetDinh === 'Từ chối'){
    ghiChuQLNS = await dycHoiLyDo('Lý do từ chối cả ' + ids.length + ' ngày nghỉ?','Từ chối') || '';
    if (!ghiChuQLNS) return;
  }
  showToast('Đang duyệt ' + ids.length + ' đơn...', 'ok');
  let okCnt = 0, errCnt = 0;
  for (const id of ids){
    try {
      const { data: res, error } = await supa.rpc('fn_duyet_don_nghi', {
        p_id: id,
        p_quyet_dinh: quyetDinh,
        p_ma_nguoi_duyet: SESSION.ma,
        p_ghi_chu: ghiChuQLNS || null
      });
      if (error || !res || !res.success) errCnt++;
      else okCnt++;
    } catch(e){ errCnt++; }
  }
  if (errCnt === 0){
    showToast('✓ Đã ' + (quyetDinh === 'Đã duyệt' ? 'duyệt' : 'từ chối') + ' ' + okCnt + ' đơn', 'ok');
  } else {
    showToast('⚠ ' + okCnt + ' OK, ' + errCnt + ' lỗi', 'warn');
  }
  _silentUpdateAccBadges();
  taiDonNghiPhep(true);   // [fix request 3] giữ vị trí cuộn
}

// [v18.213] XÓA đơn nghỉ phép (đơn sai / NV không nghỉ nữa) — ADMIN/QLNS. Xóa cả slot "Nghỉ phép" ở lịch ca (server).
async function xoaDonNghi(idsStr){
  if(typeof _canQuanLyNS==='function' && !_canQuanLyNS()){ if(typeof showToast==='function') showToast('Chỉ QLNS hoặc Admin mới được xóa','warn'); return; }
  const ids = String(idsStr || '').split(',').filter(Boolean);
  if (!ids.length){ showToast('Không có đơn để xóa', 'err'); return; }
  const msg = 'Xóa ' + ids.length + ' ngày nghỉ này khỏi hệ thống?\nDùng khi đơn bị sai hoặc NV không nghỉ nữa. Thao tác không hoàn tác được.';
  const ok = await appConfirm(msg, { title:'Xóa đơn nghỉ', okLabel:'Xóa', danger:true });
  if (!ok) return;
  showToast('Đang xóa ' + ids.length + ' đơn...', 'ok');
  let okCnt = 0, errCnt = 0, lastErr = '';
  for (const id of ids){
    try {
      const { data: res, error } = await supa.rpc('fn_xoa_don_nghi', {
        p_id: id, p_ma_nguoi: SESSION.ma, p_ly_do: null
      });
      if (error || !res || !res.success){ errCnt++; lastErr = (res&&res.error)||(error&&error.message)||''; }
      else okCnt++;
    } catch(e){ errCnt++; lastErr = e.message; }
  }
  if (errCnt === 0) showToast('✓ Đã xóa ' + okCnt + ' đơn', 'ok');
  else showToast('⚠ ' + okCnt + ' OK, ' + errCnt + ' lỗi' + (lastErr?(': '+lastErr):''), 'warn');
  _silentUpdateAccBadges();
  // [v18.213] Tải lại ĐÚNG trang đang mở: Nhân sự (dnp-list) hoặc trang "Đơn nghỉ phép" sidebar (accdnp-list)
  try {
    if (document.getElementById('accdnp-list') && typeof taiDonNghiACC === 'function') taiDonNghiACC();
    else if (typeof taiDonNghiPhep === 'function') taiDonNghiPhep(true);
  } catch(e){}
}
if (typeof window !== 'undefined') window.xoaDonNghi = xoaDonNghi;

// Build filter khu vực cho đơn nghỉ phép — không còn dùng dropdown, giữ để tương thích
function _buildDNPKVFilter(){ /* deprecated v9 — đã thay bằng ô search */ }

