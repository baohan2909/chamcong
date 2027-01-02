// ════════════════════════════════════════════════════════════
// PHÂN HỆ LỊCH CA v8 — JavaScript
// Thay đổi:
//   + LC_NGHI_PHEP thay LC_VANG ('Nghỉ phép' thay 'Vắng')
//   + Màu hồng cho Nghỉ phép
//   + Tab Lịch riêng ở bottom nav
//   + Xếp lịch: autocomplete cửa hàng + form xin nghỉ
//   + QLNS: accordion 3 cấp KV→CH→NV
//   + Tab con Đơn nghỉ phép trong Nhân sự
//   + Badge 2 chiều
// ════════════════════════════════════════════════════════════

// ─── Hằng số [SỬA v8] ───────────────────────────────────────
const LC_NGHI_PHEP = 'Nghỉ phép'; // thay 'Vắng'
const LC_DI_LAM    = 'Đi làm';

// ─── Helpers tuần ISO ───────────────────────────────────────
function _tuanISO(d){
  const date=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  date.setUTCDate(date.getUTCDate()+4-(date.getUTCDay()||7));
  const y1=new Date(Date.UTC(date.getUTCFullYear(),0,1));
  const w=Math.ceil((((date-y1)/86400000)+1)/7);
  return date.getUTCFullYear()+'-W'+String(w).padStart(2,'0');
}
function _thuHai(tuan){
  const [y,w]=tuan.split('-W').map(Number);
  const jan4=new Date(y,0,4);
  const ms=jan4.getTime()+((1-(jan4.getDay()||7))+(w-1)*7)*86400000;
  const d=new Date(ms);
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
const DOW=['CN','T2','T3','T4','T5','T6','T7'];
function _ngayTuan(tuan){
  const th=new Date(_thuHai(tuan)+'T00:00:00');
  return Array.from({length:7},(_,i)=>{
    const d=new Date(th.getTime()+i*86400000);
    return {
      ngay:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),
      dow:DOW[d.getDay()], ngayNum:d.getDate(), thang:d.getMonth()+1,
    };
  });
}

// ─── State NV ───────────────────────────────────────────────
// lcEdit: { ngay: { type:'work'|'nghi', maCH, tenCH, gioBD, gioKT, lyDoNghi, anhNghiB64, trangThai } }
let _lcLuot=0;
let lcTuan='', lcData=null, lcEdit={}, lcDaysChanged=new Set();
let lcXinDoi={};   // ngày → ca đang xin đổi (chờ QLNS duyệt)
// Máy chủ trả mã (DA_DUYET…) hoặc chữ (Đã duyệt…) → về một kiểu chữ
function _lcTT(t){ return {DA_DUYET:'Đã duyệt',TU_CHOI:'Từ chối',CHO_DUYET:'Chờ duyệt',CHO_DUYET_THAY_THE:'Đã gửi',DA_GUI:'Đã gửi'}[t]||t||''; }
function _markLCChanged(ngay){
  if(!ngay) return;
  const today = nsHomNayVN();
  if (ngay > today) lcDaysChanged.add(ngay);
}

function moLichCa(){
  // [v17.24] Tài khoản cửa hàng → Lịch hoạt động cửa hàng (Mở/Đóng), không phải lịch ca NV
  if(SESSION&&SESSION.vaiTro==='CUA_HANG'){ if(typeof moLichHD==='function'){ moLichHD(); return; } }
  const isQL=SESSION&&(SESSION.vaiTro==='QLNS'||SESSION.vaiTro==='ADMIN');
  if(isQL){ goToPage('lichca-ql'); return; }
  lcTuan=_lcTuanGoc();
  goToPage('lichca');
}

function _lcTuanGoc(){ const now=new Date(), dow=now.getDay(); return (dow===6||dow===0)?_tuanISO(new Date(now.getTime()+7*86400000)):_tuanISO(now); }   // T7/CN mở tuần kế
// [v19.5] Đổi tuần khi còn ngày sửa chưa gửi → hỏi trước, không mất thầm
async function _lcDoiTuan(tuan){
  if(tuan===lcTuan) return;
  if(lcDaysChanged.size && !(await appConfirm('Lịch vừa sửa chưa gửi sẽ mất khi sang tuần khác.',{title:'Chưa gửi lịch',okLabel:'Sang tuần khác',cancelLabel:'Ở lại'}))) { _lcxTuan('lc-tuan',lcTuan,_LC_TUAN()); return; }
  lcTuan=tuan; taiLichCa();
}
const _LC_TUAN=()=>({doi:'doiTuanLC', chon:'chonTuanLC', goc:_lcTuanGoc()});
function chonTuanLC(v){ _lcDoiTuan(v?_lcxTuTuan(v):_lcTuanGoc()); }
function doiTuanLC(delta){
  const d=new Date(_thuHai(lcTuan)+'T12:00:00');
  d.setDate(d.getDate()+delta*7);
  _lcDoiTuan(_tuanISO(d));
}

function taiLichCa(){
  if(!SESSION)return;
  // [v18.236] Mở thẳng màn Lịch ca (không qua initLichCa) → lcTuan rỗng → "Tuần undefined (NaN…)"
  // + máy chủ báo lỗi 22P02. Chưa có tuần thì lấy tuần mặc định như initLichCa.
  if(!lcTuan) lcTuan=_lcTuanGoc();
  _taiGoiYCH(); // [v10.85] Preload gợi ý CH
  _lcxTuan('lc-tuan',lcTuan,_LC_TUAN());
  const _luot=++_lcLuot;
  const _wk=document.getElementById('lc-week');
  if(_wk.querySelector('.lc-day-card')) _wk.classList.add('gcx-dang-tai');   // [v19] giữ lịch cũ (mờ, khoá bấm) tới khi có lịch mới → không nháy
  else _wk.innerHTML='<div class="nsh-trong">Đang tải...</div>';
  const _xong=()=>_wk.classList.remove('gcx-dang-tai');
  // [v12-P3] Supabase RPC, adapt response sang format cũ
  supa.rpc('fn_get_lich_ca', { p_ma_nv: SESSION.ma, p_tuan: lcTuan })
  .then(({ data: res, error }) => {
    if(_luot!==_lcLuot) return;   // đã sang tuần khác
    _xong();
    if(error || !res){document.getElementById('lc-week').innerHTML=nsLoiHtml('Lỗi tải.');return;}
    // [v9.45] Backend mới: trả lich (mảng phẳng), conHan, trangThaiTuan, guiKhan, thuHai, chuNhat
    // Backward compat: nếu có res.lichCa cũ thì dùng, nếu không thì dùng res.lich
    const slots = res.lich || res.lichCa || [];
    // Group theo ngày
    const map = {};
    slots.forEach(s => {
      if(!map[s.ngay]) map[s.ngay] = [];
      map[s.ngay].push({
        loai: s.loai, maCH: s.maCH, tenCH: s.tenCH,
        gioBatDau: s.gioBatDau, gioKetThuc: s.gioKetThuc,
        trangThai: s.trangThai,
        ghiChuNV: s.ghiChuNV, ghiChuQLNS: s.ghiChuQLNS
      });
    });
    // Tạo array 7 ngày
    const arr = [];
    const ngayDau = new Date(res.thuHai || res.ngayDau);
    for(let i=0; i<7; i++){
      const d = new Date(ngayDau); d.setDate(d.getDate()+i);
      const ngayStr = d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
      arr.push({
        ngay: ngayStr,
        daDangKy: !!map[ngayStr],
        slots: map[ngayStr] || []
      });
    }
    // [v9.45] conHan + trangThaiTuan + guiKhan từ backend
    const conHan = res.conHan != null ? res.conHan : (function(){
      const today = new Date(); today.setHours(0,0,0,0);
      const cn = new Date(res.chuNhat || res.ngayCuoi);
      return today <= cn;
    })();
    lcData = {
      lichCa: arr,
      lich: slots,   // [v19] mảng phẳng — banner + hộp Xin đổi lịch đọc từ đây (trước thiếu → luôn "Chưa có ca", không thấy "Đang chờ duyệt")
      conHan: conHan,
      trangThaiTuan: res.trangThaiTuan || null,
      guiKhan: !!res.guiKhan,
      ngayDau: res.thuHai || res.ngayDau,
      ngayCuoi: res.chuNhat || res.ngayCuoi,
      tuan: res.tuan || lcTuan
    };
    lcEdit={}; lcXinDoi={};
    lcDaysChanged = new Set();  // [v10.85] reset track changes mỗi khi load tuần mới
    arr.forEach(ng=>{
      // [v19.5] chỉ ca còn hiệu lực mới vào ô sửa; ca ĐANG XIN ĐỔI hiện riêng (trước: ca cũ + ca xin đổi + ca bị từ chối trộn chung, đều ghi "Đã gửi")
      const doi=s=>String(s.ghiChuNV||'').indexOf('[XIN ĐỔI LỊCH]')>=0, con=ng.slots.filter(s=>s.trangThai!=='DA_HUY');
      let hl=con.filter(s=>_lcTT(s.trangThai)!=='Từ chối' && !(doi(s)&&_lcTT(s.trangThai)==='Chờ duyệt'));
      const xin=con.filter(s=>doi(s)&&_lcTT(s.trangThai)==='Chờ duyệt'), tc=con.filter(s=>_lcTT(s.trangThai)==='Từ chối');
      if(!hl.length && tc.length && !xin.length) hl=tc;
      if(xin.length) lcXinDoi[ng.ngay]=xin;
      if(!hl.length) return;
      const nghi=hl.find(s=>s.loai===LC_NGHI_PHEP);
      if(nghi){
        lcEdit[ng.ngay]={
          type:'nghi',slots:[],
          trangThai:_lcTT(nghi.trangThai)||'Chờ duyệt',
          ghiChuNV:nghi.ghiChuNV||'',
          ghiChuQLNS:nghi.ghiChuQLNS||'',
        };
      } else {
        lcEdit[ng.ngay]={
          type:'work',
          slots:hl.map(s=>({
            maCH:s.maCH||'', tenCH:s.tenCH||'',
            gioBD:String(s.gioBatDau||'08:00').slice(0,5), gioKT:String(s.gioKetThuc||'17:00').slice(0,5),
          })),
          trangThai:hl.some(s=>_lcTT(s.trangThai)==='Chờ duyệt')?'Chờ duyệt':hl.every(s=>_lcTT(s.trangThai)==='Từ chối')?'Từ chối':'Đã gửi',
          ghiChuQLNS:(hl.find(s=>s.ghiChuQLNS)||{}).ghiChuQLNS||'',
        };
      }
    });
    renderLichCa(lcData);
  })
  .catch(()=>{_xong();document.getElementById('lc-week').innerHTML=nsLoiHtml('Lỗi tải.');});
}

// ─── Render lịch NV [FIX v9 #4 + #5] ─────────────────────────
// - Trạng thái lịch "Đi làm" chỉ hiện "Đã gửi" (không duyệt)
// - Nghỉ phép chỉ còn Đi làm / Nghỉ — không form lý do/ảnh trong lịch (chuyển qua tab Đơn nghỉ phép)
// - Hỗ trợ nhiều ca/ngày bằng nút "+"
// - Autocomplete cửa hàng tràn ra ngoài khung, ~3 gợi ý
// - UX mượt: re-render từng ngày thay vì cả tuần khi thao tác
function renderLichCa(data){
  const conHan=data.conHan;
  const tt = data.trangThaiTuan || '';
  const guiKhan = !!data.guiKhan;
  const hanEl=document.getElementById('lc-han-badge');
  const metaEl=document.getElementById('lc-meta-txt');
  // [v9.45] Show/hide banner XIN ĐỔI LỊCH — cho cả tuần hiện tại và tuần sau (đã gửi)
  // [v10.85] Ẩn banner nếu setting 'lc.cho_phep_tuan_hien_tai' bật (vì NV gửi trực tiếp được)
  const xdlBanner = document.getElementById('lc-xdl-banner');
  const _choPhepHT = _getSetting('lc.cho_phep_tuan_hien_tai', false);
  if(xdlBanner) {
    let showBanner = false;
    if (tt === 'HIEN_TAI') {
      showBanner = !_choPhepHT; // ẩn nếu cho phép gửi trực tiếp tuần hiện tại
    } else if (tt === 'TUAN_SAU' || tt === 'TUAN_XA') {
      // Check có ca nào đã DA_GUI hoặc DA_DUYET không
      const hasChot = (data.lich || []).some(l => 
        l.trangThai === 'DA_GUI' || l.trangThai === 'DA_DUYET' || l.trangThai === 'CHO_DUYET_THAY_THE'
      );
      showBanner = hasChot;
    }
    xdlBanner.style.display = showBanner ? '' : 'none';
    
    // Check đề nghị đang chờ duyệt
    if (showBanner) {
      const pendingChanges = (data.lich || []).filter(l => 
        l.trangThai === 'CHO_DUYET' && 
        l.ghiChuNV && l.ghiChuNV.indexOf('[XIN ĐỔI LỊCH]') >= 0
      );
      const pendingInfo = document.getElementById('lc-xdl-pending-info');
      const cancelBtn = document.getElementById('lc-xdl-cancel-btn');
      if (pendingChanges.length > 0) {
        pendingInfo.textContent = `Đang chờ duyệt: ${new Set(pendingChanges.map(l=>l.ngay)).size} ngày`;
        pendingInfo.style.display = '';
        cancelBtn.style.display = '';
      } else {
        pendingInfo.style.display = 'none';
        cancelBtn.style.display = 'none';
      }
    }
  }
  // [v9.45] Banner theo loại tuần
  if(tt === 'DA_QUA'){
    hanEl.textContent='Tuần đã qua'; hanEl.className='nsh-nhan-tt mo';
    metaEl.textContent='Không thể gửi/sửa lịch tuần này';
  } else if(tt === 'HIEN_TAI'){
    if (_choPhepHT) {
      hanEl.textContent='Đang mở'; hanEl.className='nsh-nhan-tt dat';
      metaEl.textContent='Được phép gửi/sửa lịch trực tiếp';
    } else {
      hanEl.textContent='Lịch đã chốt'; hanEl.className='nsh-nhan-tt mo';
      metaEl.textContent='Chỉ gửi được đơn nghỉ đột xuất; đổi ca thì gửi yêu cầu đổi lịch';
    }
  } else if(tt === 'TUAN_SAU' && guiKhan){
    hanEl.textContent='Quá hạn — Gửi khẩn'; hanEl.className='nsh-nhan-tt cho';
    metaEl.textContent='Quá hạn T7 — bắt buộc ghi lý do gấp, QLNS sẽ duyệt riêng';
  } else if(tt === 'TUAN_SAU'){
    hanEl.textContent='Còn trong hạn gửi'; hanEl.className='nsh-nhan-tt dat';
    metaEl.textContent='Hạn cuối: Thứ 7 tuần này';
  } else if(tt === 'TUAN_XA'){
    hanEl.textContent='Lên kế hoạch trước'; hanEl.className='nsh-nhan-tt dat';
    metaEl.textContent='Tuần xa — gửi tự do';
  } else if(conHan){
    hanEl.textContent='Còn trong hạn gửi'; hanEl.className='nsh-nhan-tt dat';
    metaEl.textContent='Hạn thứ 7 tuần này';
  } else {
    hanEl.textContent='Đã qua hạn'; hanEl.className='nsh-nhan-tt cho';
    metaEl.textContent='Không thể sửa lịch';
  }

  const ngayTuan=_ngayTuan(lcTuan);

  document.getElementById('lc-week').innerHTML=ngayTuan.map(ngInfo=>_renderLCDayCard(ngInfo)).join('');
  _lcCapNhat();
}
// [v19.5] số liệu tuần + nút gửi — gọi lại mỗi khi sửa một ngày
function _lcCapNhat(){
  let ph=0, lam=0, nghi=0, chua=0;
  _ngayTuan(lcTuan).forEach(({ngay})=>{ const e=lcEdit[ngay];
    if(e&&e.type==='nghi') nghi++;
    else if(e&&e.type==='work'){ lam++; (e.slots||[]).forEach(s=>ph+=_lcxPhut(s.gioBD,s.gioKT)); }
    else chua++; });
  _lcxSo('lc-so',[{ten:'Ngày làm',so:lam},{ten:'Tổng giờ',so:ph?nsGioPhut(ph):'–',phu:lam?'TB/ngày '+nsGioPhut(ph/lam):''},{ten:'Nghỉ phép',so:nghi},{ten:'Còn trống',so:chua,mau:chua?'cho':''}]);
  _updateLCSendBtn(lcData&&lcData.conHan, lcDaysChanged.size);
}

// [v19] Khuôn ô nhập 1 ca — dùng chung cho Lịch ca tuần và hộp Xin đổi lịch (p = tiền tố hàm/id)
const _GCX_X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const _GCX_CONG='<svg viewBox="0 0 24 24" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
function _gcxKhuonCa(ngay,idx,s,soCa,k){
  const mau=(bd,kt,chu)=>`<button type="button" class="gcx-mau" onclick="${k.preset}('${ngay}',${idx},'${bd}','${kt}')">${chu}</button>`;
  const v=k.coBuoi;
  return `<div class="gcx-ca${k.lop||''}" data-ngay="${ngay}" data-idx="${idx}">
    <div class="gcx-ca-dau"><b>Ca ${idx+1}</b>${soCa>1?`<button type="button" class="nsh-icon" onclick="${k.xoa}('${ngay}',${idx})" aria-label="Xoá ca này" title="Xoá ca này">${_GCX_X}</button>`:''}</div>
    <div class="gcx-o-ch">
      <input type="text" class="nsh-o" id="${k.id}-ch-inp-${ngay}-${idx}" placeholder="Nhập tên cửa hàng..." autocomplete="off"
        value="${(s.tenCH||'').replace(/"/g,'&quot;')}" oninput="${k.go}('${ngay}',${idx})" onfocus="${k.hien}('${ngay}',${idx})" onblur="${k.an}('${ngay}',${idx})">
      <div class="gcx-sug" id="${k.id}-ch-sug-${ngay}-${idx}" style="display:none"></div>
    </div>
    <div class="gcx-gio">
      <input type="time" class="nsh-o" aria-label="Giờ bắt đầu" id="${k.id}-time-bd-${ngay}-${idx}" value="${s.gioBD||'08:00'}" onchange="${k.gio}('${ngay}',${idx},'bd',this.value)">
      <span>đến</span>
      <input type="time" class="nsh-o" aria-label="Giờ kết thúc" id="${k.id}-time-kt-${ngay}-${idx}" value="${s.gioKT||'17:00'}" onchange="${k.gio}('${ngay}',${idx},'kt',this.value)">
    </div>
    <div class="gcx-mau-nhan">Ca:</div>
    <div class="gcx-mau-luoi">${mau('07:30','15:30',(v?'Sáng ':'')+'7:30-15:30')}${mau('08:00','14:00',(v?'Sáng ':'')+'8:00-14:00')}${mau('13:30','21:30',(v?'Chiều ':'')+'13:30-21:30')}${mau('14:00','22:00',(v?'Chiều ':'')+'14:00-22:00')}</div>
    <div class="gcx-mau-nhan">Full:</div>
    <div class="gcx-mau-luoi ba">${mau('07:30','21:30','7:30-21:30')}${mau('07:30','22:00','7:30-22:00')}${mau('08:00','21:00','8:00-21:00')}</div>
  </div>`;
}
const _GCX_LC={id:'lc',lop:' lc-slot',preset:'applyPresetCa',xoa:'xoaCa',go:'onLCCHInput',hien:'showLCCHSuggest',an:'hideLCCHSuggest',gio:'setLCGio',coBuoi:true};
const _GCX_XDL={id:'xdl',preset:'xdlPreset',xoa:'xdlXoaCa',go:'xdlOnCHInput',hien:'xdlShowCHSuggest',an:'xdlHideCHSuggest',gio:'xdlSetGio',coBuoi:false};

// Render 1 card ngày [FIX v9 #4] — tách ra để có thể re-render từng ngày (UX mượt)
function _renderLCDayCard({ngay,dow,ngayNum}){
  const today=nsHomNayVN();
  const e=lcEdit[ngay];
  const isToday=ngay===today;
  // [v10.85] Khóa ngày ≤ hôm nay (đã qua hoặc đang trong ngày — server không cho sửa)
  const isLocked = ngay <= today;
  const type=e?e.type:'';
  const daSua=lcDaysChanged.has(ngay), xin=lcXinDoi[ngay]||[];
  // [v19.5] viên ca: giờ + cửa hàng; trạng thái nói đúng sự thật (sửa mà chưa gửi → "Chưa gửi")
  let vien='', nhan='', ph=0;
  if(type==='work') vien=(e.slots||[]).map(s=>{ const p=_lcxPhut(s.gioBD,s.gioKT); ph+=p; return `<span class="lcx-v ${_lcxBuoi(s.gioBD,p)}">${_lcxKhungGio(s.gioBD,s.gioKT)}<small>${escHtml(s.tenCH||'Chưa chọn cửa hàng')}</small></span>`; }).join('');
  else if(type==='nghi') vien='<span class="lcx-v nghi">Nghỉ phép</span>';
  else if(!xin.length) vien=isLocked?'<i>Không đăng ký</i>':'<span class="lcx-v moi">Đăng ký ca</span>';
  vien+=xin.map(s=>`<span class="lcx-v cho">${s.loai===LC_NGHI_PHEP?'Nghỉ phép':_lcxKhungGio(s.gioBatDau,s.gioKetThuc)}<small>Xin đổi, chờ duyệt</small></span>`).join('');
  const N=(c,t)=>`<span class="nsh-nhan-tt ${c}">${t}</span>`, tts=e?e.trangThai:'';
  if(daSua && type) nhan=N('cho','Chưa gửi');
  else if(type) nhan=tts==='Chờ duyệt'?N('cho','Chờ duyệt'):tts==='Từ chối'?N('loi','Không duyệt'):tts==='Đã duyệt'?N('dat','Đã duyệt'):N('dat','Đã gửi');

  // Editor
  let editor='';
  if(type==='work'){
    const slots=(e&&e.slots)||[{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}];
    editor=slots.map((s,idx)=>_gcxKhuonCa(ngay,idx,s,slots.length,_GCX_LC)).join('');
    editor+=`<div class="lc-ca-nut"><button type="button" class="nsh-nut phu nho" onclick="themCa('${ngay}')">${_GCX_CONG}Thêm ca / cửa hàng khác</button><button type="button" class="nsh-nut phu nho" onclick="lcChepCa('${ngay}')">Chép cho các ngày chưa đăng ký</button></div>`;
  } else if(type==='nghi'){
    // [v10 Yc #2] Form inline: Lý do + Ảnh đính kèm (bắt buộc khi gửi mới)
    const ghiChuCu = e.ghiChuNV||'';
    const pipeCu   = ghiChuCu.indexOf(' | ');
    const lyDoCu   = pipeCu>=0 ? ghiChuCu.substring(0,pipeCu).trim() : ghiChuCu.trim();
    const linkAnhCu= pipeCu>=0 ? ghiChuCu.substring(pipeCu+3).trim() : '';
    const lyDoHT   = (e.lyDoMoi!==undefined) ? e.lyDoMoi : lyDoCu;
    const anhMoi   = !!e.anhB64Moi;
    const ttDuyet  = e.trangThai || 'Chờ duyệt';
    const isLocked = ttDuyet==='Đã duyệt' && !anhMoi; // đã duyệt, chưa đính kèm ảnh mới → hiển thị read-only nhẹ

    editor=`<div class="gcx-nghi">
      <div class="nsh-truong">
        <label for="lcnghi-lydo-${ngay}">Lý do nghỉ phép ${isLocked?'<span class="gcx-xanh">· đã duyệt</span>':'<em class="gcx-sao">*</em>'}</label>
        <textarea class="nsh-o" id="lcnghi-lydo-${ngay}" rows="2" placeholder="VD: Khám bệnh, việc gia đình..."
          oninput="setLCNghiLyDo('${ngay}',this.value)">${lyDoHT.replace(/</g,'&lt;')}</textarea>
      </div>
      <div class="nsh-truong">
        <div class="nsh-nhan">Ảnh đơn đính kèm ${isLocked?'<span class="gcx-xanh">· đã có</span>':'<em class="gcx-sao">*</em>'}</div>
        <label class="gcx-anh${anhMoi?' xong':''}" for="lcnghi-anh-${ngay}">
          <input type="file" id="lcnghi-anh-${ngay}" accept="image/*" style="display:none" onchange="xuLyAnhNghiLich('${ngay}',this)">
          <svg viewBox="0 0 24 24" aria-hidden="true">${anhMoi?'<path d="M5 12l5 5L20 7"/>':'<path d="M4 7h3l2-3h6l2 3h3a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z"/><circle cx="12" cy="13" r="4"/>'}</svg>
          <span>${anhMoi?'Đã đính kèm ảnh mới':(linkAnhCu?'Đổi ảnh đơn':'Chụp / chọn ảnh đơn')}</span>
        </label>
        ${(!anhMoi && linkAnhCu) ? `<button type="button" class="nsh-nut phu nho" onclick="nsMoAnh('${linkAnhCu}')">Xem ảnh đơn đã gửi trước đây</button>` : ''}
      </div>
      ${!isLocked ? `
      <label class="gcx-tich">
        <input type="checkbox" id="lc-multi-${ngay}" onchange="toggleApplyMultiDays('${ngay}')">
        <span>Áp dụng đơn này cho nhiều ngày liên tiếp</span>
      </label>
      <div class="gcx-dai" id="lc-multi-range-${ngay}" style="display:none">
        <div class="gcx-dai-o">
          <div class="nsh-truong"><label for="lc-multi-from-${ngay}">Từ</label><input type="date" class="nsh-o" id="lc-multi-from-${ngay}" value="${ngay}" min="${ngay}" onchange="renderMultiPreview('${ngay}')"></div>
          <div class="nsh-truong"><label for="lc-multi-to-${ngay}">Đến</label><input type="date" class="nsh-o" id="lc-multi-to-${ngay}" value="${ngay}" min="${ngay}" onchange="renderMultiPreview('${ngay}')"></div>
        </div>
        <button type="button" class="nsh-nut phu full" onclick="applyMultiDays('${ngay}')">Áp dụng cho dải ngày</button>
      </div>` : ''}
      <div class="gcx-ghi-chu">${isLocked
          ? 'Đơn đã được duyệt. Chỉ đính kèm ảnh mới nếu muốn thay đổi đơn.'
          : 'Cả Lý do và Ảnh đều bắt buộc. Khi bấm "Gửi lịch tuần" đơn sẽ được gửi.'}</div>
      ${e.ghiChuQLNS?`<div class="nsh-bao">QLNS: ${e.ghiChuQLNS}</div>`:''}
    </div>`;
  }

  return `<div class="lc-day-card${isToday?' lc-today':''}${isLocked?' lc-locked':''}" id="lc-day-${ngay}">
    <div class="lc-day-head" ${isLocked?'':`role="button" tabindex="0" onclick="toggleLCEditor('${ngay}')" onkeydown="if(event.key==='Enter'){event.preventDefault();toggleLCEditor('${ngay}')}"`}>
      <div class="lc-day-dot"><span class="lc-day-dow">${dow}</span><span class="lc-day-num">${ngayNum}</span>${ph?`<small>${nsGioPhut(ph)}</small>`:''}</div>
      <div class="lc-day-info">${vien}</div>
      <div class="lc-day-cuoi">${nhan}${isLocked?'':'<svg class="nsh-mui" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'}</div>
    </div>
    <div class="lc-day-editor" id="lced-${ngay}">
      <div class="lc-ngay-dau"><div class="lc-ngay-ten">${_LCX_THU[(new Date(ngay+'T12:00:00').getDay()+6)%7]}, ${ngay.slice(8)}/${ngay.slice(5,7)}</div>
      <div class="nsh-doan lc-loai"><button type="button" class="${type==='work'?'on':''}" onclick="setLCDayType('${ngay}','work')">Đi làm</button><button type="button" class="${type==='nghi'?'on':''}" onclick="setLCDayType('${ngay}','nghi')">Nghỉ phép</button></div></div>
      ${!type?'<div class="gcx-ghi-chu">Chọn Đi làm để nhập ca, hoặc Nghỉ phép để gửi đơn.</div>':''}
      ${editor}
    </div>
  </div>`;
}

// Re-render CHỈ 1 ngày (UX mượt — không nháy cả tuần) [FIX v9 #4]
function _rerenderLCDay(ngay){
  const ngayTuan=_ngayTuan(lcTuan);
  const info=ngayTuan.find(n=>n.ngay===ngay);
  if(!info)return;
  const oldEl=document.getElementById('lc-day-'+ngay);
  if(!oldEl)return;
  const wasOpen=document.getElementById('lced-'+ngay)?.classList.contains('open');
  const tmp=document.createElement('div');
  tmp.innerHTML=_renderLCDayCard(info);
  const newEl=tmp.firstChild;
  oldEl.replaceWith(newEl);
  if(wasOpen)newEl.querySelector('.lc-day-editor')?.classList.add('open');
  _lcCapNhat();
}

// [v19.5] Chép ca của ngày này sang các ngày còn mở mà chưa đăng ký (đỡ nhập lại 6 lần)
function lcChepCa(ngay){
  const e=lcEdit[ngay], co=e&&(e.slots||[]).filter(s=>s.maCH||s.tenCH);
  if(!co||!co.length){ nsToast('Chọn cửa hàng cho ca này trước khi chép.','warn'); return; }
  let n=0;
  _ngayTuan(lcTuan).forEach(d=>{
    if(d.ngay<=nsHomNayVN() || (lcEdit[d.ngay]&&lcEdit[d.ngay].type)) return;
    lcEdit[d.ngay]={type:'work',slots:co.map(s=>({...s})),trangThai:'Đã gửi'}; _markLCChanged(d.ngay); _rerenderLCDay(d.ngay); n++;
  });
  nsToast(n?`Đã chép cho ${n} ngày. Bấm Gửi lịch để gửi.`:'Các ngày còn lại đều đã đăng ký.', n?'ok':'info');
}

function toggleLCEditor(ngay){
  // [v10.85] Chặn mở editor cho ngày đã qua hoặc hôm nay
  const today=nsHomNayVN();
  if(ngay <= today) return;
  const el=document.getElementById('lced-'+ngay);
  if(!el)return;
  const mo=!el.classList.contains('open');
  document.querySelectorAll('#lc-week .lc-day-editor.open').forEach(x=>x.classList.remove('open'));   // mỗi lúc một ngày
  el.classList.toggle('open',mo);
}

function setLCDayType(ngay,type){
  // [v10.85] Chặn sửa cho ngày đã qua hoặc hôm nay
  const today=nsHomNayVN();
  if(ngay <= today) return;
  if(!lcEdit[ngay])lcEdit[ngay]={};
  _markLCChanged(ngay);
  const prev=lcEdit[ngay].type;
  lcEdit[ngay].type=type;
  if(type==='work'){
    if(!lcEdit[ngay].slots||!lcEdit[ngay].slots.length)
      lcEdit[ngay].slots=[{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}];
    lcEdit[ngay].trangThai='Đã gửi';
    // [v10] Xóa state nghỉ nếu đổi sang đi làm
    delete lcEdit[ngay].lyDoMoi;
    delete lcEdit[ngay].anhB64Moi;
  } else if(type==='nghi'){
    lcEdit[ngay].slots=[];
    if(!lcEdit[ngay].trangThai)lcEdit[ngay].trangThai='Chờ duyệt';
  }
  _rerenderLCDay(ngay);
  // Giữ editor mở
  setTimeout(()=>{const el=document.getElementById('lced-'+ngay);if(el)el.classList.add('open');},10);
}

// [v10 Yc #2] Nghỉ phép inline — lưu lý do vào state khi gõ
function setLCNghiLyDo(ngay, value){
  if(!lcEdit[ngay])lcEdit[ngay]={type:'nghi'};
  lcEdit[ngay].lyDoMoi=value;
  _markLCChanged(ngay);
  // Không rerender (tránh mất focus) — chỉ lưu vào state
}

// [v10 Yc #2] Nghỉ phép inline — xử lý ảnh: resize → base64 → lưu vào state
function xuLyAnhNghiLich(ngay, input){
  if(!input||!input.files||!input.files[0])return;
  const file=input.files[0];
  const reader=new FileReader();
  reader.onload=ev=>{
    const img=new Image();
    img.onload=()=>{
      const MAX=900;
      const scale=Math.min(1,MAX/Math.max(img.width,img.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(img.width*scale);
      canvas.height=Math.round(img.height*scale);
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      if(!lcEdit[ngay])lcEdit[ngay]={type:'nghi'};
      lcEdit[ngay].anhB64Moi=canvas.toDataURL('image/jpeg',0.78);
      _markLCChanged(ngay);
      _rerenderLCDay(ngay);
      setTimeout(()=>{const el=document.getElementById('lced-'+ngay);if(el)el.classList.add('open');},10);
    };
    img.src=ev.target.result;
  };
  reader.readAsDataURL(file);
}

// Thêm ca / cửa hàng khác trong cùng 1 ngày [FIX v9 #4]
function themCa(ngay){
  if(!lcEdit[ngay])lcEdit[ngay]={type:'work',slots:[]};
  if(!lcEdit[ngay].slots)lcEdit[ngay].slots=[];
  // Mặc định ca mới: bắt đầu từ giờ kết thúc của ca cuối
  const last=lcEdit[ngay].slots[lcEdit[ngay].slots.length-1];
  const gioBD=last&&last.gioKT?last.gioKT:'13:00';
  lcEdit[ngay].slots.push({maCH:'',tenCH:'',gioBD,gioKT:'17:00'});
  _markLCChanged(ngay);
  _rerenderLCDay(ngay);
}

// Xoá 1 ca [FIX v9 #4]
function xoaCa(ngay,idx){
  if(!lcEdit[ngay]||!lcEdit[ngay].slots)return;
  lcEdit[ngay].slots.splice(idx,1);
  _markLCChanged(ngay);
  if(!lcEdit[ngay].slots.length){
    // Xoá hết ca → coi như chưa đăng ký
    delete lcEdit[ngay];
  }
  _rerenderLCDay(ngay);
}

// Autocomplete cửa hàng [FIX v9 #4] — tràn ra ngoài khung, ~3 gợi ý
// [v10.85 Đề xuất] Khi input trống: hiển thị top 5 CH từ getGoiYCuaHang (CH hay làm tuần trước)
let _goiYCH_cache = null;
function _taiGoiYCH(){
  if(_goiYCH_cache || !SESSION)return;
  // [v12-P3] Đơn giản: dùng CH mặc định + top CH gần đó trong CH_LIST
  // Nếu có ma_ch_mac_dinh trong SESSION thì ưu tiên đầu tiên
  const goiY = [];
  if(SESSION.cuaHangMa && SESSION.cuaHangTen){
    goiY.push({ maCH: SESSION.cuaHangMa, tenCH: SESSION.cuaHangTen, soLan: 5 });
  }
  // Thêm các CH cùng khu vực
  if(CH_LIST && CH_LIST.length && SESSION.khuVuc){
    CH_LIST.filter(ch => ch.khuVuc === SESSION.khuVuc && ch.ma !== SESSION.cuaHangMa)
      .slice(0, 4).forEach(ch => goiY.push({ maCH: ch.ma, tenCH: ch.ten, soLan: 1 }));
  }
  _goiYCH_cache = goiY;
}
function onLCCHInput(ngay,idx){
  const inp=document.getElementById(`lc-ch-inp-${ngay}-${idx}`);
  const sug=document.getElementById(`lc-ch-sug-${ngay}-${idx}`);
  if(!inp||!sug)return;
  const q=inp.value.trim().toLowerCase();
  // Cập nhật state tenCH ngay khi gõ
  if(lcEdit[ngay]&&lcEdit[ngay].slots&&lcEdit[ngay].slots[idx]){
    lcEdit[ngay].slots[idx].tenCH=inp.value;
    if(!CH_LIST.find(ch=>ch.ma===lcEdit[ngay].slots[idx].maCH&&ch.ten===inp.value))
      lcEdit[ngay].slots[idx].maCH='';
    _markLCChanged(ngay);
  }
  let matched;
  if(!q){
    // [v10.85] Input trống → hiện gợi ý thông minh từ CH hay làm
    if(!_goiYCH_cache){_taiGoiYCH();}
    const goiY = _goiYCH_cache || [];
    if(!goiY.length){sug.style.display='none';return;}
    matched = goiY.slice(0, 5).map(g => ({ ma:g.maCH, ten:g.tenCH, _goiY:true, soLan:g.soLan }));
  } else {
    matched = CH_LIST.filter(ch=>ch.ma.nsCo(q)||ch.ten.nsCo(q)).slice(0,3);
  }
  if(!matched.length){sug.style.display='none';return;}
  sug.innerHTML=matched.map(ch=>{
    const badge = ch._goiY ? `<i>${ch.soLan>1?'Cửa hàng của bạn':'Cùng khu vực'}</i>` : '';
    return `<div class="gcx-sug-dong" onmousedown="event.preventDefault();selectLCCH('${ngay}',${idx},'${esc(ch.ma)}','${esc(ch.ten)}')"><div><b>${ch.ten}</b><span>${ch.ma}</span></div>${badge}</div>`;
  }).join('');
  sug.style.display='block';
}
function showLCCHSuggest(ngay,idx){
  // Gọi khi focus vào input — show gợi ý ngay cả khi trống
  onLCCHInput(ngay, idx);
}
function hideLCCHSuggest(ngay,idx){
  setTimeout(()=>{const s=document.getElementById(`lc-ch-sug-${ngay}-${idx}`);if(s)s.style.display='none';_lcDauNgay(ngay);},180);
}
function selectLCCH(ngay,idx,ma,ten){
  if(!lcEdit[ngay])lcEdit[ngay]={type:'work',slots:[{}]};
  if(!lcEdit[ngay].slots[idx])lcEdit[ngay].slots[idx]={};
  lcEdit[ngay].slots[idx].maCH=ma;
  lcEdit[ngay].slots[idx].tenCH=ten;
  _markLCChanged(ngay);
  // Cập nhật DOM trực tiếp, không re-render cả ngày (UX mượt)
  const inp=document.getElementById(`lc-ch-inp-${ngay}-${idx}`);
  const sug=document.getElementById(`lc-ch-sug-${ngay}-${idx}`);
  if(inp)inp.value=ten;
  if(sug)sug.style.display='none';
  _lcDauNgay(ngay);
}

function setLCGio(ngay,idx,field,value){
  if(!lcEdit[ngay]||!lcEdit[ngay].slots||!lcEdit[ngay].slots[idx])return;
  if(field==='bd')lcEdit[ngay].slots[idx].gioBD=value;
  if(field==='kt')lcEdit[ngay].slots[idx].gioKT=value;
  _markLCChanged(ngay); _lcDauNgay(ngay);
}
// Chỉ vẽ lại phần đầu của ngày (giữ nguyên ô đang nhập)
function _lcDauNgay(ngay){
  const c=document.getElementById('lc-day-'+ngay), i=_ngayTuan(lcTuan).find(n=>n.ngay===ngay); if(!c||!i) return;
  const t=document.createElement('div'); t.innerHTML=_renderLCDayCard(i);
  c.querySelector('.lc-day-head').replaceWith(t.querySelector('.lc-day-head')); _lcCapNhat();
}

// [v11.6 Item 6] Apply preset ca - tự fill 2 input giờ
function applyPresetCa(ngay, idx, gioBD, gioKT){
  if(!lcEdit[ngay] || !lcEdit[ngay].slots || !lcEdit[ngay].slots[idx]) return;
  lcEdit[ngay].slots[idx].gioBD = gioBD;
  lcEdit[ngay].slots[idx].gioKT = gioKT;
  _markLCChanged(ngay);
  // Update visual NGAY 2 ô input
  const inpBD = document.getElementById(`lc-time-bd-${ngay}-${idx}`);
  const inpKT = document.getElementById(`lc-time-kt-${ngay}-${idx}`);
  if(inpBD) inpBD.value = gioBD;
  if(inpKT) inpKT.value = gioKT;
  _lcDauNgay(ngay);
  // Vibrate feedback
  if(navigator.vibrate) try{ navigator.vibrate(15); }catch(e){}
}

// [v11.6 Item 7] Toggle range picker
function toggleApplyMultiDays(ngay){
  const cb = document.getElementById('lc-multi-' + ngay);
  const rangeEl = document.getElementById('lc-multi-range-' + ngay);
  if(rangeEl) rangeEl.style.display = cb.checked ? 'block' : 'none';
}

// [v11.7 L2] Update preview khi đổi ngày (input date tự hiển thị DD/MM/YYYY trên mobile)
function renderMultiPreview(ngay){
  // No-op cho desktop, mobile input date hiển thị format mặc định của hệ điều hành
  // Function này chỉ giữ để onchange không lỗi
}

// [v11.6 Item 7] Apply đơn nghỉ cho dải ngày liên tiếp
function applyMultiDays(ngay){
  const fromEl = document.getElementById('lc-multi-from-' + ngay);
  const toEl = document.getElementById('lc-multi-to-' + ngay);
  if(!fromEl || !toEl) return;
  const tuNgay = fromEl.value;
  const denNgay = toEl.value;
  if(!tuNgay || !denNgay){
    showToast('Vui lòng chọn từ ngày và đến ngày', 'warn');
    return;
  }
  if(tuNgay > denNgay){
    showToast('Ngày kết thúc phải >= ngày bắt đầu', 'warn');
    return;
  }
  // Lấy lý do + ảnh của ngày hiện tại
  const e = lcEdit[ngay];
  if(!e || e.type !== 'nghi'){
    showToast('Ngày hiện tại chưa có đơn nghỉ', 'warn');
    return;
  }
  const lyDo = (e.lyDoMoi !== undefined) ? e.lyDoMoi : (e.ghiChuNV || '');
  const anhB64 = e.anhB64Moi;
  if(!lyDo || !lyDo.trim()){
    showToast('Vui lòng điền lý do nghỉ phép trước', 'warn');
    return;
  }
  // Apply cho từng ngày trong dải (chỉ ngày trong tuần hiện tại đang hiển thị)
  const ngayTuan = _ngayTuan(lcTuan);
  const ngayTrongTuan = ngayTuan.map(n => n.ngay);
  let applied = 0;
  ngayTrongTuan.forEach(d => {
    if(d < tuNgay || d > denNgay) return;
    if(d === ngay) return; // skip ngày gốc đã có
    if(!lcEdit[d]) lcEdit[d] = {};
    lcEdit[d].type = 'nghi';
    lcEdit[d].slots = [];
    lcEdit[d].lyDoMoi = lyDo;
    if(anhB64) lcEdit[d].anhB64Moi = anhB64;
    if(!lcEdit[d].trangThai) lcEdit[d].trangThai = 'Chờ duyệt';
    _markLCChanged(d);
    _rerenderLCDay(d);
    applied++;
  });
  // [fix] đếm ngày trong dải nằm NGOÀI tuần đang xem (bị bỏ — không áp được ở tuần này)
  let ngoaiTuan = 0;
  for (let x = new Date(tuNgay+'T00:00:00'), _end = new Date(denNgay+'T00:00:00'); x <= _end; x.setDate(x.getDate()+1)){
    const ds = x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
    if (ds !== ngay && ngayTrongTuan.indexOf(ds) < 0) ngoaiTuan++;
  }
  if(applied === 0 && ngoaiTuan === 0){
    showToast('Không có ngày nào trong dải hợp lệ trong tuần này', 'warn');
  } else {
    let _msg = `✓ Đã áp dụng đơn cho ${applied} ngày (trong tuần này)`;
    if (ngoaiTuan > 0) _msg += ` · còn ${ngoaiTuan} ngày ở tuần khác — mở đúng tuần để xin nốt`;
    showToast(_msg, ngoaiTuan > 0 ? 'warn' : 'ok');
    // Đóng range picker
    const cb = document.getElementById('lc-multi-' + ngay);
    if(cb) cb.checked = false;
    const rangeEl = document.getElementById('lc-multi-range-' + ngay);
    if(rangeEl) rangeEl.style.display = 'none';
  }
}

// [v19.5] Nút gửi tính theo NGÀY VỪA SỬA (đúng những gì sẽ gửi đi) — trước đếm cả ngày đã gửi từ trước
function _lcNgaySua(){ return [...lcDaysChanged].filter(k=>lcEdit[k]&&lcEdit[k].type); }
function _lcToanNghi(){ const a=_lcNgaySua(); return a.length>0 && a.every(k=>lcEdit[k].type==='nghi'); }
function _updateLCSendBtn(conHan){
  const btn=document.getElementById('lc-btn-send');
  if(!btn)return;
  const n=_lcNgaySua().length, toanNghi=_lcToanNghi(), txt=document.getElementById('lc-sua-txt'), ht=lcData&&lcData.trangThaiTuan==='HIEN_TAI';
  // [v10.85] Setting "cho phép gửi tuần hiện tại" → coi như còn hạn; không bật thì tuần hiện tại chỉ nhận đơn nghỉ
  const han=ht ? _getSetting('lc.cho_phep_tuan_hien_tai', false) : conHan;
  const duoc=n>0&&(han||toanNghi);
  btn.disabled=!duoc;
  btn.textContent=!n ? (Object.keys(lcEdit).length?'Chưa có thay đổi để gửi':'Chọn ít nhất 1 ngày để gửi') : !duoc ? 'Đã qua hạn gửi lịch đi làm' : toanNghi ? `Gửi ${n} đơn nghỉ phép` : `Gửi lịch ${n} ngày`;
  if(txt) txt.textContent=n?`Đã sửa ${n} ngày, chưa gửi`:'';
  const c=btn.closest('.lc-footer'); if(c) { c.classList.toggle('an',!n&&(!han||Object.keys(lcEdit).length>0)); c.classList.toggle('co',n>0); }   // đã gửi hết thì ẩn nút; có sửa thì thanh gửi dính đáy màn
}

// Gửi lịch ca [FIX v9 #4: gửi mảng phẳng, nhiều slot/ngày]
async function guiLichCa(){
  const btn=document.getElementById('lc-btn-send');
  if(!SESSION||!lcTuan||btn.disabled)return;

  // [v9.45] Chặn gửi tuần đã qua / tuần hiện tại
  // [v9.45] Ngoại lệ: tuần HIEN_TAI vẫn cho gửi NẾU toàn bộ là Nghỉ phép đột xuất
  // [v10.85] Hoặc setting 'lc.cho_phep_tuan_hien_tai' bật → cho gửi tự do tuần hiện tại
  if(lcData){
    // Kiểm tra có phải toàn nghỉ phép không
    const toanNghi = _lcToanNghi();   // [v19.5] chỉ xét ngày vừa sửa (đúng phần sẽ gửi) — trước xét cả ngày đi làm cũ nên tuần này không gửi được đơn nghỉ đột xuất

    if(lcData.trangThaiTuan === 'DA_QUA'){
      showToast('Không thể gửi lịch cho tuần đã qua.','err');
      return;
    }
    if(lcData.trangThaiTuan === 'HIEN_TAI'){
      // [v10.85] Reload settings từ DB trước check để chắc chắn không dính cache cũ
      try { await _loadAllSettings(); } catch(e){}
      const choPhepHT = _getSetting('lc.cho_phep_tuan_hien_tai', false);
      if (!choPhepHT && !toanNghi) {
        showToast('Tuần hiện tại chỉ cho phép gửi đơn nghỉ phép đột xuất. Để đổi ca, liên hệ QLNS.','err');
        return;
      }
      // OK: choPhepHT=true → cho gửi tự do; hoặc toàn nghỉ phép → cho gửi đột xuất
    }
  }
  
  // [v9.45] Nếu quá hạn T7 nhưng vẫn cho gửi tuần sau → hỏi lý do gấp
  let lyDoGap = '';
  if(lcData && lcData.guiKhan){
    lyDoGap = await nsHoiChu({ tieuDe:'Lý do gửi gấp', moTa:'Đã quá hạn Thứ 7. Vui lòng nhập lý do gấp để QLNS xem xét.', goiY:'VD: Nghỉ bệnh đột xuất, đổi ca khẩn cấp, gia đình có việc...', nut:'Gửi lịch', nhieuDong:true });
    if(!lyDoGap || !lyDoGap.trim()){
      showToast('Cần nhập lý do gấp để gửi lịch quá hạn.','err');
      return;
    }
    lyDoGap = lyDoGap.trim();
  }

  // Flatten: mỗi slot = 1 entry
  const lichCaArr=[];
  const loiValidate=[];
  // [v10.85] Bỏ qua các ngày <= hôm nay (đã qua + đang trong ngày)
  // [v10.85] Chỉ gửi ngày user thực sự đã sửa (lcDaysChanged) — KHÔNG đụng ngày khác
  const _todayStr = _toDateStr(new Date());
  Object.entries(lcEdit).forEach(([ngay,e])=>{
    if(!e||!e.type)return;
    if (ngay <= _todayStr) return;
    if (!lcDaysChanged.has(ngay)) return; // ngày không sửa → không gửi
    if(e.type==='nghi'){
      // [v10 Yc #2] Nghỉ phép — gửi kèm lyDo + anhBase64 để server upload ảnh
      const ghiChuCu = e.ghiChuNV||'';
      const pipeCu   = ghiChuCu.indexOf(' | ');
      const lyDoCu   = pipeCu>=0 ? ghiChuCu.substring(0,pipeCu).trim() : ghiChuCu.trim();
      const lyDoGui  = (e.lyDoMoi!==undefined) ? e.lyDoMoi.trim() : lyDoCu;
      const anhB64   = e.anhB64Moi || '';
      const ttCu     = e.trangThai || '';
      const daCoDonCu = !!ghiChuCu;

      // Validate:
      // - Nếu chưa có đơn cũ → bắt buộc cả lý do + ảnh
      // - Nếu đã có đơn cũ (đã duyệt hoặc chờ duyệt) và không đổi gì → cho phép giữ nguyên (server sẽ lấy snapshot)
      if(!daCoDonCu){
        if(!lyDoGui){ loiValidate.push(`${ngay}: thiếu lý do nghỉ phép.`); return; }
        if(!anhB64){ loiValidate.push(`${ngay}: đơn nghỉ phép bắt buộc có ảnh đính kèm.`); return; }
      }

      lichCaArr.push({
        ngay,
        loai:LC_NGHI_PHEP,
        maCH:'', tenCH:'',
        gioBatDau:'', gioKetThuc:'',
        lyDo:     lyDoGui,
        anhBase64:anhB64,  // base64 hoặc chuỗi rỗng (server sẽ giữ snapshot)
      });
    } else {
      // Đi làm — duyệt từng slot
      const slots=e.slots||[];
      if(!slots.some(s=>s.maCH||s.tenCH)){ loiValidate.push(`Ngày ${ngay.slice(8)}/${ngay.slice(5,7)}: chưa chọn cửa hàng.`); return; }   // [v19.5] trước bỏ qua thầm
      // [v11.4 LC-02] Validate trùng giờ giữa các ca trong cùng 1 ngày
      const validSlots = slots.filter(s => s.maCH || s.tenCH);
      if(validSlots.length >= 2){
        // Convert "HH:mm" → phút
        const toMin = g => {
          const p = String(g||'').split(':').map(Number);
          return p[0] * 60 + (p[1] || 0);
        };
        // Kiểm tra từng cặp slot có overlap không
        for(let i = 0; i < validSlots.length; i++){
          for(let j = i + 1; j < validSlots.length; j++){
            const s1 = validSlots[i], s2 = validSlots[j];
            const a1 = toMin(s1.gioBD), b1 = toMin(s1.gioKT);
            const a2 = toMin(s2.gioBD), b2 = toMin(s2.gioKT);
            // Overlap: max(start) < min(end)
            if(Math.max(a1, a2) < Math.min(b1, b2)){
              loiValidate.push(`Ngày ${ngay}: 2 ca trùng giờ — Ca ${i+1} (${s1.gioBD}-${s1.gioKT}) và Ca ${j+1} (${s2.gioBD}-${s2.gioKT}). Bạn không thể làm 2 nơi cùng lúc.`);
            }
          }
        }
      }
      slots.forEach(s=>{
        if(!s.maCH&&!s.tenCH)return; // bỏ slot trống
        lichCaArr.push({
          ngay,
          loai:LC_DI_LAM,
          maCH:s.maCH||'', tenCH:s.tenCH||'',
          gioBatDau:s.gioBD||'', gioKetThuc:s.gioKT||'',
          ghiChuNV:'',
        });
      });
    }
  });

  if(loiValidate.length){
    showToast(loiValidate.join('\n'),'err');
    return;
  }
  if(!lichCaArr.length){showToast('Chưa đăng ký ngày nào.','err');return;}
  btn.disabled=true;btn.innerHTML='<span class="spinner"></span>Đang gửi...';

  // [v12-P3] Upload ảnh nghỉ phép lên Storage trước (nếu có), rồi gọi RPC
  (async () => {
    for (const item of lichCaArr) {
      if (item.loai === LC_NGHI_PHEP && item.anhBase64) {
        try {
          const b64 = String(item.anhBase64).replace(/^data:image\/\w+;base64,/, '');
          const byteChars = atob(b64);
          const bytes = new Uint8Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
          const blob = new Blob([bytes], { type: 'image/jpeg' });
          const path = item.ngay + '/' + SESSION.ma + '_' + Date.now() + '.jpg';
          const { error: upErr } = await supa.storage.from('don-nghi-anh').upload(path, blob, { contentType: 'image/jpeg' });
          if (!upErr) {
            const { data: urlData } = supa.storage.from('don-nghi-anh').getPublicUrl(path);
            item.anhUrl = urlData ? urlData.publicUrl : '';
          }
        } catch(e) { console.warn('Upload ảnh nghỉ lỗi:', e); }
        delete item.anhBase64;
      }
    }
    const { data: res, error } = await supa.rpc('fn_gui_lich_ca', {
      p_ma_nv: SESSION.ma,
      p_ten_nv: SESSION.ten,
      p_tuan: lcTuan,
      p_lich_ca: lichCaArr,
      p_ly_do_gap: lyDoGap || null
    });
    if (error || !res || !res.success) {
      showToast((res && res.error) || (error && error.message) || 'Lỗi gửi lịch.','err');
      _lcCapNhat();
      return;
    }
    // [v9.45] Đếm distinct ngày từ FE để tránh fallback sai (so_ngay đúng, count = số slot)
    const distinctNgay = new Set(lichCaArr.map(x => x.ngay).filter(Boolean));
    const soNgay = res.so_ngay || distinctNgay.size;
    nsToast('Đã gửi lịch ' + soNgay + ' ngày','ok');
    lcDaysChanged = new Set(); taiLichCa();
  })().catch(()=>{showToast('Lỗi kết nối.','err');_lcCapNhat();});
}

// ═════════════════════════════════════════════════════════════
// [v9.45] MODAL ĐƠN NGHỈ PHÉP ĐỘT XUẤT (tuần hiện tại)
// ═════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════════
// [v9.45] XIN ĐỔI LỊCH — Modal multi-day cho phép NV đề nghị sửa lịch
// [v10.85] REWRITE — UI giống form Gửi lịch tuần (nhiều ca/ngày, autocomplete CH, preset giờ)
// State: _xdlEdit[ngay] = { enabled, type:'work'|'nghi', slots:[{maCH,tenCH,gioBD,gioKT}], lyDoMoi, anhB64Moi }
// ════════════════════════════════════════════════════════════════════════
let _xdlEdit = {};

function openXinDoiLichModal() {
  if (!SESSION) return;
  if (!lcData) {
    showToast('Lịch chưa tải xong.', 'err');
    return;
  }
  
  // Reset state
  _xdlEdit = {};
  document.getElementById('xdl-lydo').value = '';
  const _nutGui = document.getElementById('xdl-submit-btn');   // [v19] gửi xong mở lại không còn kẹt "Đang gửi..."
  if (_nutGui) { _nutGui.disabled = false; _nutGui.textContent = 'Gửi yêu cầu'; }
  
  // Set title theo tuần
  const titleEl = document.getElementById('xdl-tuan-label');
  if (titleEl) {
    if (lcData.trangThaiTuan === 'HIEN_TAI') {
      titleEl.textContent = 'Tuần hiện tại · QLNS sẽ duyệt';
    } else if (lcData.trangThaiTuan === 'TUAN_SAU') {
      titleEl.textContent = 'Tuần sau (đã chốt) · QLNS sẽ duyệt';
    } else {
      titleEl.textContent = 'Đổi ca · QLNS sẽ duyệt';
    }
  }
  
  // [v10.85 FIX] Dùng helper _ngayTuan có sẵn (lcData không có field thuHai)
  const today = new Date(); today.setHours(0,0,0,0);
  const todayStr = _toDateStr(today);
  const fullTuan = (typeof _ngayTuan === 'function' && lcTuan) ? _ngayTuan(lcTuan) : [];
  const ngayList = [];
  for (const it of fullTuan) {
    if (it.ngay < todayStr) continue;  // skip ngày đã qua
    ngayList.push({ ngay: it.ngay });
  }
  
  if (ngayList.length === 0) {
    showToast('Không còn ngày nào trong tuần để đổi.', 'err');
    return;
  }
  
  // Khởi tạo _xdlEdit với ca hiện tại làm baseline (disabled cho đến khi tích)
  ngayList.forEach(item => {
    // [v10.85] Lấy TẤT CẢ slots trong ngày (1 ngày có thể có nhiều ca)
    const cacCa = (lcData.lich || []).filter(l =>
      l.ngay === item.ngay &&
      (l.trangThai === 'DA_DUYET' || l.trangThai === 'DA_GUI' || l.trangThai === 'CHO_DUYET_THAY_THE')
    );
    let snapshot = { enabled: false, type: 'work', slots: [{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}] };
    if (cacCa.length){
      // Nếu bất kỳ slot nào là Nghỉ phép → snapshot type nghi
      const hasNghi = cacCa.some(c => c.loai === 'Nghỉ phép');
      if (hasNghi) {
        snapshot = { enabled: false, type: 'nghi', slots: [] };
      } else {
        snapshot = {
          enabled: false, type: 'work',
          slots: cacCa.map(c => ({
            maCH: c.maCH || c.maCh || c.ma_ch || '',
            tenCH: c.tenCH || c.tenCh || c.ten_ch_snapshot || '',
            gioBD: (c.gioBatDau || c.gio_bat_dau || '08:00').toString().slice(0,5),
            gioKT: (c.gioKetThuc || c.gio_ket_thuc || '17:00').toString().slice(0,5),
          }))
        };
        // Fallback nếu không có slot nào hợp lệ
        if (!snapshot.slots.length){
          snapshot.slots = [{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}];
        }
      }
    }
    _xdlEdit[item.ngay] = snapshot;
  });
  
  // Render danh sách
  _renderXDLDaysList(ngayList);
  document.getElementById('xdl-modal').style.display = 'flex';
}

function _toDateStr(d) {
  return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate());
}

function closeXinDoiLichModal() {
  document.getElementById('xdl-modal').style.display = 'none';
}

function _renderXDLDaysList(ngayList){
  const dowLbl = ['CN','T2','T3','T4','T5','T6','T7'];
  const html = ngayList.map(item => _renderXDLDayCard(item, dowLbl)).join('');
  document.getElementById('xdl-days-list').innerHTML = html;
}

function _renderXDLDayCard(item, dowLbl){
  const d = new Date(item.ngay + 'T00:00:00');
  const dowStr = (dowLbl || ['CN','T2','T3','T4','T5','T6','T7'])[d.getDay()];
  const dayStr = pad(d.getDate()) + '/' + pad(d.getMonth()+1);
  const e = _xdlEdit[item.ngay] || {};
  const enabled = !!e.enabled;
  const type = e.type || 'work';
  
  // Ca hiện tại (info-only) — gộp nhiều ca trong ngày
  const cacCaHt = (lcData?.lich || []).filter(l =>
    l.ngay === item.ngay &&
    (l.trangThai === 'DA_DUYET' || l.trangThai === 'DA_GUI' || l.trangThai === 'CHO_DUYET_THAY_THE')
  );
  let caCuStr = 'Chưa có ca';
  if (cacCaHt.length){
    if (cacCaHt.some(c => c.loai === 'Nghỉ phép')){
      caCuStr = 'Nghỉ phép';
    } else if (cacCaHt.length === 1){
      const c = cacCaHt[0];
      const tenCh = c.tenCH || c.tenCh || c.ten_ch_snapshot || '';
      const gbd = (c.gioBatDau || c.gio_bat_dau || '').toString().slice(0,5);
      const gkt = (c.gioKetThuc || c.gio_ket_thuc || '').toString().slice(0,5);
      caCuStr = (tenCh || 'Đi làm') + (gbd ? ' · ' + gbd + (gkt ? '–' + gkt : '') : '');
    } else {
      caCuStr = cacCaHt.length + ' ca · ' + cacCaHt.map(c => c.tenCH || c.tenCh || c.ten_ch_snapshot || '?').filter(Boolean).slice(0,2).join(', ') + (cacCaHt.length > 2 ? '...' : '');
    }
  }
  
  // Editor body — chỉ hiện khi enabled
  let editor = '';
  if (enabled){
    if (type === 'work'){
      const slots = e.slots || [{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}];
      editor = slots.map((s, idx) => _gcxKhuonCa(item.ngay, idx, s, slots.length, _GCX_XDL)).join('');
      editor += `<button type="button" class="nsh-nut phu full" onclick="xdlThemCa('${item.ngay}')">${_GCX_CONG}Thêm ca / cửa hàng khác</button>`;
    } else if (type === 'nghi'){
      editor = `<div class="nsh-bao cho">Bạn đang đề nghị đổi ngày này thành nghỉ phép. Lý do nhập ở cuối form.</div>`;
    }
  }
  
  // Header status badge
  let badgeHtml = '';
  if (enabled){
    if (type === 'work'){
      const cnt = (e.slots || []).filter(s => s.maCH || s.tenCH).length;
      badgeHtml = `<span class="nsh-nhan-tt">${cnt} ca</span>`;
    } else {
      badgeHtml = `<span class="nsh-nhan-tt cho">Nghỉ phép</span>`;
    }
  }
  
  return `
    <div class="gcx-ngay${enabled?' on':''}" id="xdl-day-${item.ngay}">
      <label class="gcx-ngay-dau">
        <input type="checkbox" ${enabled?'checked':''} onchange="xdlToggleDay('${item.ngay}', this.checked)">
        <span class="nsh-dong-chu"><b>${dowStr}, ${dayStr}</b><span>Hiện tại: ${caCuStr}</span></span>
        ${badgeHtml}
      </label>
      ${enabled?`<div class="gcx-ngay-than" id="xdl-day-detail-${item.ngay}">
        <div class="nsh-doan gcx-loai">
          <button type="button" class="${type==='work'?'on':''}" onclick="xdlSetType('${item.ngay}','work')">Đi làm</button>
          <button type="button" class="${type==='nghi'?'on':''}" onclick="xdlSetType('${item.ngay}','nghi')">Nghỉ phép</button>
        </div>
        ${editor}
      </div>`:''}
    </div>
  `;
}

function _rerenderXDLDay(ngay){
  const oldEl = document.getElementById('xdl-day-' + ngay);
  if (!oldEl) return;
  const d = new Date(ngay + 'T00:00:00');
  const tmp = document.createElement('div');
  tmp.innerHTML = _renderXDLDayCard({ ngay, dow: d.getDay() });
  const newEl = tmp.firstElementChild;
  oldEl.replaceWith(newEl);
}

function xdlToggleDay(ngay, checked){
  if (!_xdlEdit[ngay]) _xdlEdit[ngay] = { enabled: false, type: 'work', slots: [{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}] };
  _xdlEdit[ngay].enabled = !!checked;
  if (checked && !_xdlEdit[ngay].slots) _xdlEdit[ngay].slots = [{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}];
  _rerenderXDLDay(ngay);
}

function xdlSetType(ngay, type){
  if (!_xdlEdit[ngay]) _xdlEdit[ngay] = { enabled: true, type: 'work', slots: [] };
  _xdlEdit[ngay].type = type;
  if (type === 'work' && (!_xdlEdit[ngay].slots || !_xdlEdit[ngay].slots.length)){
    _xdlEdit[ngay].slots = [{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}];
  }
  _rerenderXDLDay(ngay);
}

function xdlThemCa(ngay){
  if (!_xdlEdit[ngay]) return;
  if (!_xdlEdit[ngay].slots) _xdlEdit[ngay].slots = [];
  const last = _xdlEdit[ngay].slots[_xdlEdit[ngay].slots.length - 1];
  const gioBD = last && last.gioKT ? last.gioKT : '13:00';
  _xdlEdit[ngay].slots.push({maCH:'',tenCH:'',gioBD,gioKT:'17:00'});
  _rerenderXDLDay(ngay);
}

function xdlXoaCa(ngay, idx){
  if (!_xdlEdit[ngay] || !_xdlEdit[ngay].slots) return;
  _xdlEdit[ngay].slots.splice(idx, 1);
  if (!_xdlEdit[ngay].slots.length) _xdlEdit[ngay].slots = [{maCH:'',tenCH:'',gioBD:'08:00',gioKT:'17:00'}];
  _rerenderXDLDay(ngay);
}

function xdlSetGio(ngay, idx, field, value){
  if (!_xdlEdit[ngay] || !_xdlEdit[ngay].slots || !_xdlEdit[ngay].slots[idx]) return;
  if (field === 'bd') _xdlEdit[ngay].slots[idx].gioBD = value;
  else _xdlEdit[ngay].slots[idx].gioKT = value;
}

function xdlPreset(ngay, idx, gioBD, gioKT){
  if (!_xdlEdit[ngay] || !_xdlEdit[ngay].slots || !_xdlEdit[ngay].slots[idx]) return;
  _xdlEdit[ngay].slots[idx].gioBD = gioBD;
  _xdlEdit[ngay].slots[idx].gioKT = gioKT;
  const bd = document.getElementById('xdl-time-bd-' + ngay + '-' + idx);
  const kt = document.getElementById('xdl-time-kt-' + ngay + '-' + idx);
  if (bd) bd.value = gioBD;
  if (kt) kt.value = gioKT;
}

function xdlOnCHInput(ngay, idx){
  const inp = document.getElementById('xdl-ch-inp-' + ngay + '-' + idx);
  if (!inp) return;
  const val = inp.value.trim();
  if (_xdlEdit[ngay] && _xdlEdit[ngay].slots && _xdlEdit[ngay].slots[idx]){
    _xdlEdit[ngay].slots[idx].tenCH = val;
    _xdlEdit[ngay].slots[idx].maCH = ''; // sẽ resolve khi pick suggest
  }
  xdlShowCHSuggest(ngay, idx);
}

function xdlShowCHSuggest(ngay, idx){
  const inp = document.getElementById('xdl-ch-inp-' + ngay + '-' + idx);
  const sug = document.getElementById('xdl-ch-sug-' + ngay + '-' + idx);
  if (!inp || !sug) return;
  const q = inp.value.trim().toLowerCase();
  // [v10.85] CH_LIST khai báo bằng `let` → KHÔNG tự gán vào window. Dùng trực tiếp.
  const list = (typeof CH_LIST !== 'undefined' && CH_LIST) ? CH_LIST : [];
  let matched;
  if (!q){
    // Trống → gợi ý 5 CH hay làm (dùng cache _goiYCH_cache nếu có)
    try { if (typeof _taiGoiYCH === 'function' && typeof _goiYCH_cache !== 'undefined' && !_goiYCH_cache) _taiGoiYCH(); } catch(_){}
    const goiY = (typeof _goiYCH_cache !== 'undefined' && _goiYCH_cache) ? _goiYCH_cache : [];
    if (goiY.length){
      matched = goiY.slice(0, 5).map(g => ({ ma: g.maCH, ten: g.tenCH, _goiY: true, soLan: g.soLan }));
    } else {
      matched = list.slice(0, 5);
    }
  } else {
    matched = list.filter(ch =>
      (ch.ma || '').nsCo(q) || (ch.ten || '').nsCo(q)
    ).slice(0, 6);
  }
  if (!matched.length){ sug.style.display = 'none'; return; }
  sug.innerHTML = matched.map(ch => {
    const badge = ch._goiY ? `<i>${ch.soLan>1?'Cửa hàng của bạn':'Cùng khu vực'}</i>` : '';
    return `<div class="gcx-sug-dong" onmousedown="event.preventDefault();xdlPickCH('${ngay}',${idx},'${(ch.ma||'').replace(/'/g,"\\'")}','${(ch.ten||'').replace(/'/g,"\\'")}')"><div><b>${ch.ten || ''}</b><span>${ch.ma || ''}</span></div>${badge}</div>`;
  }).join('');
  sug.style.display = 'block';
}

function xdlHideCHSuggest(ngay, idx){
  setTimeout(() => {
    const sug = document.getElementById('xdl-ch-sug-' + ngay + '-' + idx);
    if (sug) sug.style.display = 'none';
  }, 200);
}

function xdlPickCH(ngay, idx, maCH, tenCH){
  if (!_xdlEdit[ngay] || !_xdlEdit[ngay].slots || !_xdlEdit[ngay].slots[idx]) return;
  _xdlEdit[ngay].slots[idx].maCH = maCH;
  _xdlEdit[ngay].slots[idx].tenCH = tenCH;
  const inp = document.getElementById('xdl-ch-inp-' + ngay + '-' + idx);
  if (inp) inp.value = tenCH;
  const sug = document.getElementById('xdl-ch-sug-' + ngay + '-' + idx);
  if (sug) sug.style.display = 'none';
}

async function submitXinDoiLich() {
  if (!SESSION || !lcData) return;
  
  // Build danh sách ngày đã chọn
  const ngayKeys = Object.keys(_xdlEdit).filter(k => _xdlEdit[k] && _xdlEdit[k].enabled);
  if (ngayKeys.length === 0) {
    showToast('Chưa chọn ngày nào.', 'err');
    return;
  }
  
  // Validate từng ngày
  const thayDoi = [];
  const errors = [];
  for (const ngay of ngayKeys){
    const e = _xdlEdit[ngay];
    if (e.type === 'nghi'){
      thayDoi.push({
        ngay, loai: 'Nghỉ phép',
        ca_lam: 'Nghỉ phép', ma_ch: null, gio_bd: null, gio_kt: null,
      });
    } else {
      // Đi làm: validate slots
      const validSlots = (e.slots || []).filter(s => s.maCH || s.tenCH);
      if (!validSlots.length){
        errors.push(`Ngày ${ngay}: chưa nhập cửa hàng.`);
        continue;
      }
      // Validate trùng giờ giữa các ca trong cùng ngày
      if (validSlots.length >= 2){
        const toMin = g => { const p = String(g||'').split(':').map(Number); return p[0]*60 + (p[1]||0); };
        for (let i = 0; i < validSlots.length; i++){
          for (let j = i+1; j < validSlots.length; j++){
            const s1 = validSlots[i], s2 = validSlots[j];
            const a1 = toMin(s1.gioBD), b1 = toMin(s1.gioKT);
            const a2 = toMin(s2.gioBD), b2 = toMin(s2.gioKT);
            if (Math.max(a1, a2) < Math.min(b1, b2)){
              errors.push(`Ngày ${ngay}: 2 ca trùng giờ (${s1.gioBD}-${s1.gioKT} và ${s2.gioBD}-${s2.gioKT}).`);
            }
          }
        }
      }
      // Push từng slot
      validSlots.forEach(s => {
        // Nếu user gõ tên CH nhưng chưa pick suggest → resolve từ CH_LIST
        let maCH = s.maCH || '';
        let tenCH = s.tenCH || '';
        if (!maCH && tenCH && typeof CH_LIST !== 'undefined' && CH_LIST){
          const match = CH_LIST.find(ch => (ch.ten || '').toLowerCase() === tenCH.toLowerCase());
          if (match){ maCH = match.ma; tenCH = match.ten; }
        }
        thayDoi.push({
          ngay, loai: 'Đi làm',
          // [v10.85 FIX] ca_lam NOT NULL trong DB → dùng "HH:MM-HH:MM" hoặc "Đi làm"
          ca_lam: (s.gioBD && s.gioKT) ? (s.gioBD + '-' + s.gioKT) : 'Đi làm',
          ma_ch: maCH || null,
          gio_bd: s.gioBD || null,
          gio_kt: s.gioKT || null,
        });
      });
    }
  }
  
  if (errors.length){
    showToast(errors.join('\n'), 'err');
    return;
  }
  if (!thayDoi.length){
    showToast('Không có ca hợp lệ nào.', 'err');
    return;
  }
  
  const lyDo = document.getElementById('xdl-lydo').value.trim();
  if (!lyDo || lyDo.length < 5) {
    showToast('Lý do tối thiểu 5 ký tự.', 'err');
    return;
  }
  
  const btn = document.getElementById('xdl-submit-btn');
  btn.disabled = true;
  btn.textContent = 'Đang gửi...';
  
  try {
    const { data: res, error } = await supa.rpc('fn_xin_doi_lich', {
      p_ma_nv: SESSION.ma,
      // [v10.85 FIX BUG] SESSION dùng key 'ten' (xem fn_dang_nhap), không phải hoTen/tenNV
      p_ten_nv: SESSION.ten || SESSION.ma,
      p_tuan: lcData.tuanNam || lcData.tuan,
      p_thay_doi: thayDoi,
      p_ly_do: lyDo
    });
    
    if (error || !res || !res.success) {
      showToast((res && res.error) || (error && error.message) || 'Lỗi gửi.', 'err');
      btn.disabled = false;
      btn.textContent = 'Gửi yêu cầu';
      return;
    }
    
    // [v10.85 FIX BUG] RPC trả 'so_ngay_moi', không phải 'so_thay_doi'
    const soNgay = res.so_ngay_moi || ngayKeys.length;
    showToast('✓ Đã gửi yêu cầu đổi ' + soNgay + ' ngày. Chờ QLNS duyệt.', 'ok');
    closeXinDoiLichModal();
    if (typeof taiLichCa === 'function') taiLichCa();
  } catch (e) {
    console.error('[XDL] Lỗi:', e);
    showToast('Lỗi kết nối: ' + e.message, 'err');
    btn.disabled = false;
    btn.textContent = 'Gửi yêu cầu';
  }
}


async function huyDeNghiDoiLich() {
  if (!SESSION || !lcData) return;
  
  const ok = await appConfirm(
    'Hủy tất cả đề nghị đổi lịch tuần này đang chờ duyệt?',
    { title: 'Hủy đề nghị', okLabel: 'Hủy đề nghị', danger: true }
  );
  if (!ok) return;
  
  try {
    const { data: res, error } = await supa.rpc('fn_huy_de_nghi_doi_lich', {
      p_ma_nv: SESSION.ma,
      p_tuan: lcData.tuanNam || lcData.tuan
    });
    
    if (error || !res || !res.success) {
      showToast((res && res.error) || (error && error.message) || 'Lỗi hủy.', 'err');
      return;
    }
    
    showToast('✓ Đã hủy ' + res.so_huy + ' đề nghị.', 'ok');
    if (typeof taiLichCa === 'function') taiLichCa();
  } catch (e) {
    console.error('[XDL HUY] Lỗi:', e);
    showToast('Lỗi kết nối.', 'err');
  }
}

// ════════════════════════════════════════════════════════════════════════
// END XIN ĐỔI LỊCH
// ════════════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════════
// [v19.5] LƯỚI LỊCH TUẦN — khuôn chung cho Phân lịch ca, Lịch cửa hàng, Lịch của tôi
// Một HTML: máy tính là bảng lưới (cột đầu + 7 ngày + tổng), điện thoại hiện MỘT ngày theo dải 7 ngày (css/ns/lichca.css)
// ════════════════════════════════════════════════════════════════════════
const _LCX_IC = {
  lui:'<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  toi:'<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  lich:'<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  dong:'<svg viewBox="0 0 24 24" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
const _LCX_THU = ['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ nhật'];
function _lcxTenTuan(tuan){
  const d = Math.round((new Date(_thuHai(tuan)+'T12:00:00') - new Date(_thuHai(_tuanISO(new Date()))+'T12:00:00'))/6048e5);
  return d===0?'Tuần này':d===1?'Tuần sau':d===-1?'Tuần trước':'Tuần '+(+tuan.split('-W')[1]);
}
function _lcxDM(x){ return pad(x.ngayNum)+'/'+pad(x.thang); }
// Bộ chọn tuần: lùi · [khoảng ngày — bấm mở lịch chọn ngày] · tới · về tuần này
// o = {doi:'tên hàm(±1)', chon:'tên hàm(yyyy-mm-dd | "")', lui:false, toi:false, goc:tuần mặc định}
function _lcxTuan(el, tuan, o){
  el = typeof el==='string' ? document.getElementById(el) : el; if(!el) return;
  const a = _ngayTuan(tuan), goc = o.goc || _tuanISO(new Date());
  el.innerHTML = `<div class="lcx-tuan"><button type="button" class="nsh-icon" aria-label="Tuần trước" onclick="${o.doi}(-1)"${o.lui===false?' disabled':''}>${_LCX_IC.lui}</button>`+
    `<label class="lcx-tuan-o"${o.chon?' title="Chọn ngày để tới tuần đó"':''}><b>${_lcxDM(a[0])} – ${_lcxDM(a[6])}</b><span>${_lcxTenTuan(tuan)}</span>`+
    (o.chon?`<input type="date" data-ns-thuong aria-label="Tới tuần có ngày" value="${a[0].ngay}" onclick="try{this.showPicker()}catch(e){}" onchange="if(this.value)${o.chon}(this.value)">`:'')+`</label>`+
    `<button type="button" class="nsh-icon" aria-label="Tuần sau" onclick="${o.doi}(1)"${o.toi===false?' disabled':''}>${_LCX_IC.toi}</button></div>`+
    (o.chon && tuan!==goc ? `<button type="button" class="nsq-nut lcx-nay" onclick="${o.chon}('')">${_lcxTenTuan(goc)}</button>` : '');
}
function _lcxTuTuan(v){ return _tuanISO(v ? new Date(v+'T12:00:00') : new Date()); }
function _lcxPhut(bd, kt){
  const m = s => { const p = String(s||'').split(':').map(Number); return p.length>1 && !isNaN(p[0]) ? p[0]*60+(p[1]||0) : null; };
  const a = m(bd), b = m(kt); if(a==null||b==null) return 0;
  return b>=a ? b-a : b-a+1440;
}
// Màu ca: cả ngày (từ 10 tiếng) đậm nhất · sáng nhạt · chiều vừa
function _lcxBuoi(bd, ph){ return ph>=600 ? 'ca' : (parseInt(bd,10)||0) < 12 ? 'sang' : 'chieu'; }
function _lcxKhungGio(bd, kt){ return String(bd||'').slice(0,5)+'–'+String(kt||'').slice(0,5); }
// Ngày đang xem trên điện thoại: nhớ theo từng bảng + tuần; mặc định hôm nay
const _lcxNho = {};
function _lcxNgayMo(khoa, tuan){ const n=_lcxNho[khoa]; if(n && n.tuan===tuan) return n.i; const i=_ngayTuan(tuan).findIndex(x=>x.ngay===nsHomNayVN()); return i<0?0:i; }
function _lcxDai(khoa, tuan){
  const nay = nsHomNayVN(), mo = _lcxNgayMo(khoa, tuan);
  return `<div class="lcx-dai">${_ngayTuan(tuan).map((x,i)=>`<button type="button" class="${i===mo?'on':''}${x.ngay===nay?' nay':''}" aria-pressed="${i===mo}" aria-label="${_LCX_THU[i]} ${_lcxDM(x)}" onclick="_lcxDoiNgay(this,'${khoa}','${tuan}',${i})"><span>${x.dow}</span><b>${x.ngayNum}</b></button>`).join('')}</div>`;
}
function _lcxDoiNgay(nut, khoa, tuan, i){
  _lcxNho[khoa] = {tuan, i};
  const k = nut.closest('.lcx'); k.dataset.d = i;
  nut.parentElement.querySelectorAll('button').forEach((b,j)=>{ b.classList.toggle('on', j===i); b.setAttribute('aria-pressed', j===i); });
}
function _lcxDau(tuan, ten, phu, tong, tongPhu){
  const nay = nsHomNayVN();
  return `<div class="nsq-dau"><div class="ten">${ten}${phu?`<small>${phu}</small>`:''}</div>${_ngayTuan(tuan).map(x=>`<div class="o${x.ngay===nay?' nay':''}">${x.dow}<small>${_lcxDM(x)}</small></div>`).join('')}<div class="tg">${tong}<small>${tongPhu}</small></div></div>`;
}
function _lcxTong(ph, soNgay){ return `<div class="tg"><b>${ph?nsGioPhut(ph):'–'}</b><small>${ph&&soNgay?nsGioPhut(ph/soNgay):''}</small></div>`; }
function _lcxSo(el, ds, chon, ham){
  el = document.getElementById(el); if(!el) return;
  el.innerHTML = ds.map(x=>{ const ruot=`<span>${x.ten}</span><b class="${x.mau||''}">${x.so}${x.phu?`<small>${x.phu}</small>`:''}</b>`;
    return x.loc ? `<button type="button" class="${chon===x.loc?'on':''}" aria-pressed="${chon===x.loc}" onclick="${ham}('${x.loc}')">${ruot}</button>` : `<div>${ruot}</div>`; }).join('');
}
function _lcxKVGon(kv){ return String(kv||'').replace(/^Khu vực\s+/i,''); }
// Thứ tự khu vực cố định: Hà Nội → Bắc Trung Bộ → Trung Tây Nguyên → Hồ Chí Minh → Đông Nam Bộ → Tây Nam Bộ → còn lại
function _lcxSoKV(a, b){
  const T = ['hà nội','bắc trung','trung tây nguyên','hồ chí minh','đông nam','tây nam'];
  const v = k => { k = _lcxKVGon(k).toLowerCase(); if(!k || k.includes('chưa phân')) return 99; const i = T.findIndex(t=>k.includes(t)); return i<0?50:i; };
  return v(a)-v(b) || String(a||'').localeCompare(String(b||''),'vi');
}
function _lcxDoChon(id, ds, chu, nay){   // ds = [[giá trị, chữ]]
  const s = document.getElementById(id); if(!s) return '';
  s.innerHTML = `<option value="">${chu}</option>`+ds.map(x=>`<option value="${escHtml(x[0])}">${escHtml(x[1])}</option>`).join('');
  s.value = ds.some(x=>x[0]===nay) ? nay : '';
  return s.value;
}

// ════════════════════════════════════════════════════════════════════════
// PHÂN LỊCH CA (quản lý · cửa hàng chỉ xem nhân viên của mình)
// ════════════════════════════════════════════════════════════════════════
let lcqlTuan='', lcqlMode='kv';
let _lcqlAllData=[], _lcqlNguoi={}, _lcqlCH={}, _lcqlWeekDays=[], _lcqlLoc='', _lcqlLuot=0, _lcqlLuc='', _lcqlHen=0, _lcqlMo=null;

function doiTuanLCQL(delta){
  const d=new Date(_thuHai(lcqlTuan)+'T12:00:00'); d.setDate(d.getDate()+delta*7);
  lcqlTuan=_tuanISO(d); taiLichCaQL();
}
function chonTuanLCQL(v){ lcqlTuan=_lcxTuTuan(v); taiLichCaQL(); }
function onLCQLSearch(){ clearTimeout(_lcqlHen); _lcqlHen=setTimeout(renderLCQL,140); }
function _lcqlGT(id){ return (document.getElementById(id)||{}).value||''; }

async function taiLichCaQL(){
  if(typeof _chanXemNS==='function' && _chanXemNS()) return;   // [v18.29] ADMIN/QLNS + CH (xem, lọc theo cửa hàng)
  if(!lcqlTuan) lcqlTuan=_tuanISO(new Date());
  const luot=++_lcqlLuot, tuan=lcqlTuan;
  _lcxTuan('lcql-tuan', tuan, {doi:'doiTuanLCQL', chon:'chonTuanLCQL'});
  const _ds=document.getElementById('lcql-list');
  if(_ds.querySelector('.lcx')) _ds.classList.add('gcx-dang-tai');   // giữ bảng cũ (mờ) tới khi có dữ liệu mới → không nháy
  else _ds.innerHTML='<div class="nsh-trong">Đang tải...</div>';
  _lcqlWeekDays=_ngayTuan(tuan).map(x=>x.ngay);
  // CỬA HÀNG: lọc theo cửa hàng NGAY TRÊN SERVER (trần 1000 dòng/lần của Supabase)
  const _isCH=(typeof _laCuaHang==='function' && _laCuaHang() && SESSION.cuaHangMa), _maCH=_isCH?SESSION.cuaHangMa:null;
  document.getElementById('page-lichca-ql').classList.toggle('lcx-la-ch', !!_isCH);
  if(_isCH) lcqlMode='ch';
  const COT='ma_nv, ho_ten, ma_ch_mac_dinh, khu_vuc, trang_thai, role, chuc_danh_m';
  const lay=q=>q.then(r=>{ if(r.error) throw r.error; return r.data||[]; });
  try{
    const nha=_isCH ? await lay(supa.from('nhan_vien').select(COT).eq('ma_ch_mac_dinh',_maCH)) : [];
    const _or=_isCH ? `ma_ch.eq.${_maCH},ma_nv.in.(${nha.length?nha.map(x=>'"'+x.ma_nv+'"').join(','):'"__none__"'})` : null;
    // tải THEO TỪNG NGÀY rồi gộp: mỗi ngày < 1000 dòng, không bị cắt ngầm
    const theoNgay=(bang,cot)=>Promise.all(_lcqlWeekDays.map(ng=>{ let q=supa.from(bang).select('*').eq(cot,ng); if(_or) q=q.or(_or); return lay(q); })).then(a=>[].concat(...a));
    const [lc,dn,nv,ch]=await Promise.all([
      theoNgay('lich_ca','ngay'), theoNgay('don_nghi','ngay_nghi'),
      lay(supa.from('nhan_vien').select(COT).order('trang_thai',{ascending:true})),   // ACTIVE đứng đầu → người đang làm không rơi khỏi trần 1000 dòng
      lay(supa.from('cua_hang').select('ma_ch, ten_ch, khu_vuc'))
    ]);
    if(luot!==_lcqlLuot) return;   // đã bấm sang tuần khác
    _lcqlGhep(lc,dn,nv.concat(nha),ch,_maCH);
    const n=new Date(); _lcqlLuc=pad(n.getHours())+':'+pad(n.getMinutes());
    const cu=_lcqlGT('lcql-kv');
    _lcxDoChon('lcql-kv', [...new Set(Object.values(_lcqlCH).filter(c=>c.co).map(c=>c.kv))].sort(_lcxSoKV).map(k=>[k,k]), 'Tất cả khu vực', cu);
    _lcqlDoCH(_lcqlGT('lcql-ch'));
    renderLCQL();
    if(_lcqlMo) _lcqlVeHop();
  }catch(e){
    if(luot!==_lcqlLuot) return;
    console.warn('[Lịch ca QL]',e);
    _ds.classList.remove('gcx-dang-tai'); document.getElementById('lcql-so').innerHTML='';
    _ds.innerHTML=nsLoiHtml((e&&e.message)||'','taiLichCaQL()');
  }
}
// Gộp lịch ca + đơn nghỉ + nhân viên → mỗi người 7 ô ngày
function _lcqlGhep(lc,dn,nv,ch,maCH){
  const CH={}, NV={}, idx={}; _lcqlWeekDays.forEach((n,i)=>idx[n]=i);
  const ch1=(ma,ten,kv)=>CH[ma]||(CH[ma]={ma,ten:ten||ma,kv:kv||'(Chưa phân khu)'});
  ch.forEach(c=>ch1(c.ma_ch,c.ten_ch,c.khu_vuc));
  const nv1=(ma,ten)=>NV[ma]||(NV[ma]={ma,ten:ten||ma,nha:'',kv:'',o:[[],[],[],[],[],[],[]],co:false});
  nv.forEach(x=>{ const p=nv1(x.ma_nv,x.ho_ten); p.nha=x.ma_ch_mac_dinh||''; p.kv=x.khu_vuc||'';
    // người PHẢI đăng ký lịch: đang làm, vai nhân viên, không có chức danh phân quyền, có cửa hàng
    p.phai=(!x.trang_thai||x.trang_thai==='ACTIVE') && !!CH[p.nha] && !(typeof _coPhanQuyen==='function' && _coPhanQuyen(x.role,x.chuc_danh_m)); });
  const dnCho={}; dn.forEach(d=>{ if((d.trang_thai||'CHO_DUYET')==='CHO_DUYET') dnCho[d.ma_nv+'|'+d.ngay_nghi]=d; });
  const daNghi=new Set(); _lcqlAllData=[];
  const them=(p,i,x)=>{ x.maNV=p.ma; x.i=i; p.o[i].push(x); p.co=true; _lcqlAllData.push(x); };
  lc.forEach(r=>{
    const i=idx[r.ngay], tt=r.trang_thai||'DA_GUI'; if(i==null||tt==='DA_HUY') return;   // ca đã hủy không còn hiệu lực
    const p=nv1(r.ma_nv,r.ten_nv_snapshot), nghi=(r.loai||r.ca_lam)==='Nghỉ phép', gc=String(r.ghi_chu_nv||''), doi=gc.includes('[XIN ĐỔI LỊCH]');
    const m=r.ma_ch||p.nha||'—', c=ch1(m,r.ten_ch_snapshot,p.kv), bd=String(r.gio_bat_dau||'').slice(0,5), kt=String(r.gio_ket_thuc||'').slice(0,5);
    const d=nghi?dnCho[r.ma_nv+'|'+r.ngay]:null; if(nghi) daNghi.add(r.ma_nv+'|'+r.ngay);
    const pc=gc.indexOf(' | '); 
    them(p,i,{ch:m,tenCH:c.ten,kv:c.kv,nghi,bd,kt,ph:nghi?0:_lcxPhut(bd,kt),tt,doi,ghiChu:(pc>=0?gc.slice(0,pc):gc).replace('[XIN ĐỔI LỊCH]','').trim(),
      anh:(d&&d.anh_url)||(pc>=0?gc.slice(pc+3).trim():''),ql:r.ghi_chu_qlns||'', duyet: tt!=='CHO_DUYET'?null : d?['nghi',d.id] : doi?['lich',r.id] : null});
  });
  dn.forEach(d=>{
    const i=idx[d.ngay_nghi], tt=d.trang_thai||'CHO_DUYET'; if(i==null||tt==='DA_HUY'||daNghi.has(d.ma_nv+'|'+d.ngay_nghi)) return;
    const p=nv1(d.ma_nv,d.ten_nv_snapshot), m=d.ma_ch||p.nha||'—', c=ch1(m,'',p.kv);
    them(p,i,{ch:m,tenCH:c.ten,kv:c.kv,nghi:true,bd:'',kt:'',ph:0,tt,ghiChu:d.ly_do||'',anh:d.anh_url||'',ql:d.ghi_chu_qlns||'',duyet:tt==='CHO_DUYET'?['nghi',d.id]:null});
  });
  Object.values(NV).forEach(p=>p.o.forEach(o=>{
    o.sort((a,b)=>(a.bd||'').localeCompare(b.bd||''));
    // tính giờ: ca đã gửi/đã duyệt; ngày chỉ có ca chờ duyệt thì tính tạm ca đó; ca đang xin đổi không cộng hai lần
    const hl=o.filter(x=>!x.nghi&&/^(DA_GUI|DA_DUYET|CHO_DUYET_THAY_THE)$/.test(x.tt));
    (hl.length?hl:o.filter(x=>!x.nghi&&x.tt==='CHO_DUYET')).forEach(x=>x.tinh=true);
  }));
  if(maCH){   // cửa hàng: người của mình (kể cả ngày đi hỗ trợ nơi khác) + người nơi khác tới làm
    Object.keys(NV).forEach(k=>{ const p=NV[k]; if(p.nha!==maCH && !p.o.some(o=>o.some(x=>x.ch===maCH))) delete NV[k]; });
    if(typeof _locPhanQuyenCH==='function'){ const con=new Set(_locPhanQuyenCH(Object.values(NV),p=>p.ma).map(p=>p.ma)); Object.keys(NV).forEach(k=>{ if(!con.has(k)) delete NV[k]; }); }
  }
  _lcqlNguoi={}; Object.values(NV).forEach(p=>{ if(p.co||p.phai) _lcqlNguoi[p.ma]=p; });
  Object.values(_lcqlNguoi).forEach(p=>{ if(p.phai&&CH[p.nha]) CH[p.nha].co=true; p.o.forEach(o=>o.forEach(x=>{ if(CH[x.ch]) CH[x.ch].co=true; })); });
  if(maCH) Object.values(CH).forEach(c=>{ c.co=c.ma===maCH; });
  _lcqlAllData=_lcqlAllData.filter(x=>_lcqlNguoi[x.maNV]); _lcqlCH=CH;
  Object.values(CH).forEach(c=>{ c.ds=[]; }); _lcqlAllData.forEach(x=>{ if(CH[x.ch]) CH[x.ch].ds.push(x); });
}
function _lcqlDoCH(nay){
  const kv=_lcqlGT('lcql-kv');
  return _lcxDoChon('lcql-ch', Object.values(_lcqlCH).filter(c=>c.co&&(!kv||c.kv===kv)).sort((a,b)=>_lcxSoKV(a.kv,b.kv)||a.ten.localeCompare(b.ten,'vi')).map(c=>[c.ma,c.ten]), 'Tất cả cửa hàng', nay);
}
function lcqlChonKV(){ _lcqlDoCH(_lcqlGT('lcql-ch')); renderLCQL(); }
function lcqlChonCH(){ if(_lcqlGT('lcql-ch') && lcqlMode==='kv') lcqlMode='ch'; renderLCQL(); }
function lcqlLoc(v){ _lcqlLoc=_lcqlLoc===v?'':v; if(_lcqlLoc && lcqlMode==='kv') lcqlMode='ch'; renderLCQL(); }
function setLCQLMode(mode){
  lcqlMode=mode;
  if(mode==='kv'){ _lcqlLoc=''; const s=document.getElementById('lcql-ch'); if(s) s.value=''; }
  renderLCQL();
}
// Viên ca trong ô. noi = hiện tên cửa hàng khi làm ở nơi khác
function _lcqlVien(x, noi){
  const cho=x.tt==='CHO_DUYET'?' cho':x.tt==='TU_CHOI'?' loi':x.tt==='CHO_DUYET_THAY_THE'?' thay':'';
  if(x.nghi) return `<span class="lcx-v nghi${cho}">Nghỉ phép</span>`;
  return `<span class="lcx-v ${_lcxBuoi(x.bd,x.ph)}${cho}${noi?' khac':''}">${x.bd?_lcxKhungGio(x.bd,x.kt):'Đi làm'}${noi?`<small title="${escHtml(x.tenCH)}">${escHtml(x.tenCH)}</small>`:''}</span>`;
}
function _lcqlO(o){ const con=o.filter(x=>x.tt!=='TU_CHOI'); return con.length?con:o; }   // yêu cầu bị từ chối chỉ hiện khi ngày đó không còn gì khác

function renderLCQL(){
  const list=document.getElementById('lcql-list'); if(!list) return;
  list.classList.remove('gcx-dang-tai');
  document.querySelectorAll('.lcql-mode-tab').forEach(b=>b.classList.toggle('active', b.id==='lcqlm-'+lcqlMode));
  const chEl=document.getElementById('lcql-ch'); if(chEl) chEl.style.display=lcqlMode==='kv'?'none':'';
  const kv=_lcqlGT('lcql-kv'), ch=lcqlMode==='kv'?'':_lcqlGT('lcql-ch'), q=_lcqlGT('lcql-search').trim().toLowerCase();
  const CH=_lcqlCH, laCH=document.getElementById('page-lichca-ql').classList.contains('lcx-la-ch'), riengCH=laCH?SESSION.cuaHangMa:'';
  const trongCH=m=>{ const c=CH[m]; return !!c && (!riengCH||m===riengCH) && (!kv||c.kv===kv) && (!ch||m===ch); };
  const khopCH=m=>{ const c=CH[m]; return !!c && (c.ten.nsCo(q)||c.ma.nsCo(q)||c.kv.nsCo(q)); };
  const khopNV=p=>p.ten.nsCo(q)||p.ma.nsCo(q);
  const noiCua=p=>{ const s=new Set(p.phai||p.co?[p.nha]:[]); p.o.forEach(o=>o.forEach(x=>s.add(x.ch))); return [...s]; };
  // 1) người trong phạm vi khu vực / cửa hàng / ô tìm
  const ng=Object.values(_lcqlNguoi).filter(p=>{ const n=noiCua(p).filter(trongCH); return n.length && (!q||khopNV(p)||n.some(khopCH)); });
  // 2) số liệu tuần
  let ph=0, nghi=0, cho=0, chua=0, coLich=0; const ngayCo=new Set();
  ng.forEach(p=>{ let lam=false; p.o.forEach((o,i)=>o.forEach(x=>{ if(!trongCH(x.ch)) return; if(x.tinh){ ph+=x.ph; lam=true; ngayCo.add(i); } if(x.nghi&&x.tt!=='TU_CHOI') nghi++; if(x.tt==='CHO_DUYET') cho++; })); if(lam) coLich++; if(!p.co) chua++; });
  _lcxSo('lcql-so', [
    {ten:'Nhân viên có lịch', so:coLich.toLocaleString('vi-VN'), phu:'/ '+ng.length.toLocaleString('vi-VN')},
    {ten:'Tổng giờ', so:ph?nsGioPhut(ph):'–', phu:ngayCo.size?'TB/ngày '+nsGioPhut(ph/ngayCo.size):''},
    {ten:'Nghỉ phép', so:nghi, phu:'lượt ngày', loc:'nghi'},
    {ten:'Chờ duyệt', so:cho, phu:'yêu cầu', loc:'cho', mau:cho?'cho':''},
    {ten:'Chưa đăng ký', so:chua, phu:'nhân viên', loc:'chua', mau:chua?'loi':''}
  ], _lcqlLoc, 'lcqlLoc');
  const qua=p=>!_lcqlLoc || (_lcqlLoc==='chua' ? !p.co : p.o.some(o=>o.some(x=>trongCH(x.ch)&&(_lcqlLoc==='nghi'?x.nghi&&x.tt!=='TU_CHOI':x.tt==='CHO_DUYET'))));
  // 3) bảng
  const gop=ds=>{ const r=[0,1,2,3,4,5,6].map(()=>({ng:new Set(),ph:0,nghi:0,cho:0})); ds.forEach(x=>{ const a=r[x.i]; if(x.tinh){ a.ng.add(x.maNV); a.ph+=x.ph; } if(x.nghi&&x.tt!=='TU_CHOI') a.nghi++; if(x.tt==='CHO_DUYET') a.cho++; }); return r; };
  const tongHang=r=>_lcxTong(r.reduce((t,a)=>t+a.ph,0), r.filter(a=>a.ph).length);
  const oDem=r=>r.map((a,i)=>`<div class="o d${i}">${a.ng.size?`${a.ng.size} người`:'–'}</div>`).join('');
  let hang='', dsTong=[]; const hangMa=new Set();
  const hangNV=(p,maCH)=>{
    const trong=x=>maCH?x.ch===maCH:trongCH(x.ch); let t=0, n=0;
    const o=p.o.map((o,i)=>{ const c=o.filter(x=>x.tinh&&trong(x)); if(c.length){ n++; c.forEach(x=>t+=x.ph); }
      return `<button type="button" class="o d${i}" data-i="${i}">${_lcqlO(o).map(x=>_lcqlVien(x, !x.nghi&&x.ch!==(maCH||p.nha))).join('')||'<i>–</i>'}</button>`; }).join('');
    const nha=CH[p.nha], phu=[escHtml(p.ma)]; if(!maCH&&nha) phu.push(escHtml(nha.ten)); else if(maCH&&p.nha!==maCH&&nha) phu.push('từ '+escHtml(nha.ten));
    hangMa.add(p.ma);
    return `<div class="nsq-dong" data-nv="${escHtml(p.ma)}"><button type="button" class="ten" data-i="-1">${_renderAvatar(p.ma,p.ten,32)}<span class="nsq-ten"><b>${escHtml(p.ten)}</b><span>${phu.join(' · ')}${p.co?'':' · <em>Chưa đăng ký</em>'}</span></span></button>${o}${_lcxTong(t,n)}</div>`;
  };
  const chDs=Object.values(CH).filter(c=>c.co&&trongCH(c.ma)).sort((a,b)=>_lcxSoKV(a.kv,b.kv)||a.ten.localeCompare(b.ten,'vi'));
  const theoCH={}; ng.forEach(p=>noiCua(p).forEach(m=>{ (theoCH[m]=theoCH[m]||[]).push(p); }));
  const xepNV=(a,b)=>(b.co-a.co)||a.ten.localeCompare(b.ten,'vi');
  let dau='';
  if(lcqlMode==='kv'){
    dau=_lcxDau(lcqlTuan,'Cửa hàng','Số người · tổng giờ mỗi ngày','Tổng giờ','TB/ngày');
    const nhom={}; chDs.forEach(c=>{ if(!theoCH[c.ma]||(q&&!khopCH(c.ma)&&!theoCH[c.ma].some(khopNV))) return; (nhom[c.kv]=nhom[c.kv]||[]).push(c); });
    Object.keys(nhom).sort(_lcxSoKV).forEach(k=>{
      const dsK=[]; const than=nhom[k].map(c=>{
        const ds=c.ds, r=gop(ds), co=r.some(a=>a.ng.size); dsK.push(...ds); hangMa.add(c.ma);
        const nha=theoCH[c.ma].filter(p=>p.nha===c.ma), ch1=nha.filter(p=>!p.co).length;
        return `<div class="nsq-dong" data-ch="${escHtml(c.ma)}"><button type="button" class="ten" data-i="-1"><span class="nsq-ten"><b>${escHtml(c.ten)}</b><span>${escHtml(c.ma)} · ${nha.length} nhân viên${ch1?` · <em>${ch1} chưa đăng ký</em>`:''}</span></span></button>${r.map((a,i)=>`<button type="button" class="o d${i}" data-i="${i}">${a.ng.size?`<span class="lcx-k${a.cho?' cho':''}"><b>${a.ng.size} người</b><small>${nsGioPhut(a.ph)}${a.nghi?` · ${a.nghi} nghỉ`:''}</small></span>`:co?'<span class="lcx-k loi"><b>Trống</b><small>chưa có người</small></span>':'<i>–</i>'}</button>`).join('')}${tongHang(r)}</div>`;
      }).join('');
      const rk=gop(dsK); dsTong.push(...dsK);
      hang+=`<div class="nsq-nhom"><div class="ten">${escHtml(k)}<small>${nhom[k].length} cửa hàng</small></div>${oDem(rk)}${tongHang(rk)}</div>${than}`;
    });
  } else if(lcqlMode==='ch'){
    dau=_lcxDau(lcqlTuan,'Nhân viên','','Tổng giờ','TB/ngày');
    chDs.forEach(c=>{
      const ds=(theoCH[c.ma]||[]).filter(p=>(!q||khopNV(p)||khopCH(c.ma))&&(!_lcqlLoc||(_lcqlLoc==='chua'?!p.co&&p.nha===c.ma:qua(p)&&p.o.some(o=>o.some(x=>x.ch===c.ma)))));
      if(!ds.length) return;
      const coNg=new Set(ds.map(p=>p.ma)), dl=c.ds.filter(x=>coNg.has(x.maNV)), r=gop(dl); dsTong.push(...dl);
      hang+=(laCH||ch?'':`<div class="nsq-nhom"><div class="ten">${escHtml(c.ten)}<small>${escHtml(c.ma)}</small></div>${oDem(r)}${tongHang(r)}</div>`)+ds.sort(xepNV).map(p=>hangNV(p,c.ma)).join('');
    });
  } else {
    dau=_lcxDau(lcqlTuan,'Nhân viên','','Tổng giờ','TB/ngày');
    const ds=ng.filter(qua).sort(xepNV), coNg=new Set(ds.map(p=>p.ma)); dsTong=_lcqlAllData.filter(x=>coNg.has(x.maNV)&&trongCH(x.ch));
    hang=ds.map(p=>hangNV(p,'')).join('');
  }
  if(!hang){ list.innerHTML=`<div class="nsh-ds"><div class="nsh-trong">${_LCX_IC.lich}<b>${_lcqlLoc||q?'Không có ai khớp bộ lọc':'Tuần này chưa có lịch ca'}</b>${_lcqlLoc||q?'Bỏ bớt ô lọc hoặc đổi từ khóa.':'Chưa nhân viên nào gửi lịch hoặc đơn nghỉ.'}</div></div>`; return; }
  const rt=gop(dsTong), tt=rt.reduce((t,a)=>t+a.ph,0);
  list.innerHTML=`<div class="lcx nsq-ds${lcqlMode==='kv'?' theo-ch':''}" data-d="${_lcxNgayMo('ql',lcqlTuan)}" onclick="_lcqlBam(event)">${_lcxDai('ql',lcqlTuan)}${dau}${hang}
    <div class="lcx-tong"><div class="ten">Tổng theo ngày<small>${hangMa.size.toLocaleString('vi-VN')} ${lcqlMode==='kv'?'cửa hàng':'nhân viên'}</small></div>${rt.map((a,i)=>`<div class="o d${i}">${a.ng.size?`<b>${a.ng.size} người</b><small>${nsGioPhut(a.ph)}</small>`:'<b>–</b>'}</div>`).join('')}${_lcxTong(tt,rt.filter(a=>a.ph).length)}</div>
    <div class="nsq-chan lcx-giai">${lcqlMode==='kv'?'':'<span><i class="sang"></i>Ca sáng</span><span><i class="chieu"></i>Ca chiều</span><span><i class="ca"></i>Cả ngày</span><span><i class="nghi"></i>Nghỉ phép</span>'}<span><i class="cho"></i>Có yêu cầu chờ duyệt</span><span class="luc">Cập nhật ${_lcqlLuc}</span></div></div>`;
  try{ if(window._avatarLoadedAll) _patchAvatars(); }catch(e){}
}
function _lcqlBam(e){
  const b=e.target.closest('[data-i]'), h=b&&b.closest('.nsq-dong'); if(!h) return;
  const i=+b.dataset.i;
  if(h.dataset.nv) return lcqlMoHop({nv:h.dataset.nv, i:i<0?-1:i});
  if(i<0) return lcqlXemCH(h.dataset.ch);
  lcqlMoHop({ch:h.dataset.ch, i});
}
function lcqlXemCH(ma){ lcqlDongHop(); const s=document.getElementById('lcql-ch'); if(s) s.value=ma; lcqlMode='ch'; renderLCQL(); window.scrollTo(0,0); }

// ── Hộp nhỏ: một người cả tuần (duyệt / từ chối tại chỗ) hoặc một cửa hàng trong ngày ──
function lcqlMoHop(o){ _lcqlMo=o; _lcqlVeHop(); }
function lcqlDongHop(){ _lcqlMo=null; const h=document.getElementById('lcql-hop'); if(h) h.remove(); }
function _lcqlNhan(tt){ const t={DA_DUYET:['dat','Đã duyệt'],TU_CHOI:['loi','Từ chối'],CHO_DUYET:['cho','Chờ duyệt'],CHO_DUYET_THAY_THE:['cho','Đang xin đổi'],DA_GUI:['mo','Đã gửi']}[tt]||['mo',tt||'—']; return `<span class="nsh-nhan-tt ${t[0]}">${escHtml(t[1])}</span>`; }
function _lcqlVeHop(){
  const o=_lcqlMo; if(!o) return;
  const ngay=_ngayTuan(lcqlTuan), CH=_lcqlCH, duoc=typeof _canQuanLyNS==='function'&&_canQuanLyNS(); let ten='', phu='', than='', chan='';
  if(o.nv){
    const p=_lcqlNguoi[o.nv]; if(!p) return lcqlDongHop();
    let t=0,n=0; p.o.forEach(c=>{ const s=c.filter(x=>x.tinh).reduce((a,x)=>a+x.ph,0); if(s){ t+=s; n++; } });
    ten=escHtml(p.ten); phu=[p.ma,(CH[p.nha]||{}).ten].filter(Boolean).map(escHtml).join(' · ');
    than=`<div class="lcx-hop-so"><div><span>Ngày làm</span><b>${n}</b></div><div><span>Tổng giờ</span><b>${t?nsGioPhut(t):'–'}</b></div><div><span>TB/ngày</span><b>${n?nsGioPhut(t/n):'–'}</b></div></div>`+
      ngay.map((d,i)=>`<div class="lcx-hop-ngay${i===o.i?' on':''}"><div class="thu"><b>${d.dow}</b><span>${_lcxDM(d)}</span></div><div class="viec">${p.o[i].map(x=>`<div class="muc"><div class="dong">${_lcqlVien(x)}<span class="noi">${x.nghi?'':escHtml(x.tenCH)}</span>${_lcqlNhan(x.tt)}</div>${x.ghiChu?`<p>${x.doi?'Xin đổi: ':x.nghi?'Lý do: ':''}${escHtml(x.ghiChu)}</p>`:''}${x.ql?`<p>QLNS: ${escHtml(x.ql)}</p>`:''}${(x.anh||(x.duyet&&duoc))?`<div class="nsq-viec">${x.anh?`<button type="button" class="nsq-nut" data-anh="${escHtml(x.anh)}" onclick="nsMoAnh(this.dataset.anh)">Xem ảnh đơn</button>`:''}${x.duyet&&duoc?`<button type="button" class="nsq-nut do" onclick="lcqlDuyet(this,'${x.duyet[0]}','${escHtml(x.duyet[1])}','TU_CHOI')">Từ chối</button><button type="button" class="nsq-nut chinh" onclick="lcqlDuyet(this,'${x.duyet[0]}','${escHtml(x.duyet[1])}','DA_DUYET')">Duyệt</button>`:''}</div>`:''}</div>`).join('')||'<span class="chua">Chưa đăng ký</span>'}</div></div>`).join('');
  } else {
    const c=CH[o.ch], i=o.i, lam=[], nghi=[], khac=[], chua=[];
    Object.values(_lcqlNguoi).forEach(p=>{ const a=p.o[i], tai=a.filter(x=>x.ch===o.ch&&!x.nghi&&x.tt!=='TU_CHOI'), ng=a.filter(x=>x.nghi&&x.tt!=='TU_CHOI');
      if(tai.length) lam.push([p,tai]); if(p.nha!==o.ch) return;
      if(ng.length) nghi.push([p,ng]); else if(!tai.length){ const k=a.filter(x=>x.tt!=='TU_CHOI'); if(k.length) khac.push([p,k]); else if(p.phai||p.co) chua.push([p,[]]); } });
    lam.sort((a,b)=>(a[1][0].bd||'').localeCompare(b[1][0].bd||'')||a[0].ten.localeCompare(b[0].ten,'vi'));
    const t=lam.reduce((s,x)=>s+x[1].reduce((u,y)=>u+(y.tinh?y.ph:0),0),0);
    const dong=(x,noi)=>`<button type="button" class="lcx-hop-ng" onclick="lcqlMoHop({nv:'${escHtml(x[0].ma)}',i:${i}})">${_renderAvatar(x[0].ma,x[0].ten,32)}<span class="nsq-ten"><b>${escHtml(x[0].ten)}</b><span>${escHtml(x[0].ma)}</span></span><span class="vien">${x[1].map(y=>_lcqlVien(y,noi)).join('')}</span></button>`;
    const khoi=(nhan,ds,noi)=>ds.length?`<div class="lcx-hop-muc">${nhan}<span>${ds.length}</span></div>${ds.map(x=>dong(x,noi)).join('')}`:'';
    ten=escHtml(c?c.ten:o.ch); phu=`${_LCX_THU[i]}, ${_lcxDM(ngay[i])} · ${lam.length} người · Tổng giờ ${t?nsGioPhut(t):'0'}`;
    than=khoi('Đi làm',lam)+khoi('Nghỉ phép',nghi)+khoi('Làm ở cửa hàng khác',khac,true)+khoi('Chưa đăng ký ngày này',chua)||'<div class="nsh-trong">Chưa có ai trong ngày này.</div>';
    chan=`<div class="nsh-hop-chan"><button type="button" class="nsh-nut phu" onclick="lcqlXemCH('${escHtml(o.ch)}')">Xem cả tuần của cửa hàng</button></div>`;
  }
  let h=document.getElementById('lcql-hop');
  if(!h){ h=document.createElement('div'); h.id='lcql-hop'; h.className='nsh-nen'; h.addEventListener('click',e=>{ if(e.target===h) lcqlDongHop(); }); document.body.appendChild(h); }
  const cuon=(h.querySelector('.nsh-hop-than')||{}).scrollTop||0, moi=h.dataset.k!==JSON.stringify(o); h.dataset.k=JSON.stringify(o);
  h.innerHTML=`<div class="nsh-hop lcx-hop" role="dialog" aria-modal="true" aria-label="${ten}"${h.firstChild?' style="animation:none"':''}><div class="nsh-hop-dau"><div><h3>${ten}</h3><div class="nsh-muc-phu">${phu}</div></div><button type="button" class="nsh-icon" aria-label="Đóng" onclick="lcqlDongHop()">${_LCX_IC.dong}</button></div><div class="nsh-hop-than">${than}</div>${chan}</div>`;
  const tb=h.querySelector('.nsh-hop-than'); if(!moi) tb.scrollTop=cuon; else { const on=tb.querySelector('.on'); if(on) tb.scrollTop=Math.max(0,on.offsetTop-tb.offsetTop-90); }
  try{ if(window._avatarLoadedAll) _patchAvatars(); }catch(e){}
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&_lcqlMo&&!document.querySelector('.dyc-hoi')) lcqlDongHop(); });
// Duyệt tại chỗ — cùng hai hàm máy chủ với trang Duyệt yêu cầu
async function lcqlDuyet(nut, loai, id, qd){
  if(typeof _canQuanLyNS==='function' && !_canQuanLyNS()){ nsToast('Chỉ QLNS hoặc Admin mới được duyệt','warn'); return; }
  let gc=''; if(qd==='TU_CHOI'){ gc=await dycHoiLyDo('Lý do từ chối yêu cầu này?'); if(!gc) return; }
  const nhom=[...nut.parentElement.children]; nhom.forEach(b=>b.disabled=true);
  try{
    const {data:r,error}= loai==='nghi'
      ? await supa.rpc('fn_duyet_don_nghi',{p_id:id,p_quyet_dinh:qd==='DA_DUYET'?'Đã duyệt':'Từ chối',p_ma_nguoi_duyet:SESSION.ma,p_ghi_chu:gc||null})
      : await supa.rpc('fn_lich_ca_duyet_dong',{p_ma:SESSION.ma,p_id:id,p_trang_thai:qd,p_ghi_chu:gc||null});
    if(error||!r||!r.success) throw new Error((r&&r.error)||(error&&error.message)||'Không cập nhật được');
    nsToast(qd==='DA_DUYET'?'Đã duyệt':'Đã từ chối','ok');
    if(typeof _silentUpdateAccBadges==='function') _silentUpdateAccBadges();
    await taiLichCaQL();
  }catch(e){ nhom.forEach(b=>b.disabled=false); nsToast('Chưa duyệt được: '+(e&&e.message||'mất kết nối'),'err'); }
}
