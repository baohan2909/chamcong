// ═══════════════════════════════════════════════════════════
// [v19] MẢNH GIAO DIỆN DÙNG CHUNG: Đơn nghỉ · Duyệt yêu cầu · Bổ sung ca (css/ns/duyet.css)
// ═══════════════════════════════════════════════════════════
function _dycSvg(p){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'; }
const DYC_IC = {
  x:    _dycSvg('<path d="M18 6L6 18M6 6l12 12"/>'),
  tick: _dycSvg('<path d="M20 6L9 17l-5-5"/>'),
  anh:  _dycSvg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>'),
  lich: _dycSvg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  but:  _dycSvg('<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>'),
  rac:  _dycSvg('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>'),
  canh: _dycSvg('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'),
  cam:  _dycSvg('<circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/>'),
  don:  _dycSvg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  tai:  _dycSvg('<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>')
};
function _dycEsc(s){ return escHtmlSafe(s); }
function _dycTrong(cau, phu){ return '<div class="nsh-trong">'+DYC_IC.don+'<b>'+cau+'</b>'+(phu||'')+'</div>'; }
// Đang tải: giữ nội dung cũ (mờ nhẹ) tới khi có mới — chỉ hiện chữ "đang tải" khi chưa có gì
function _dycDangTai(el, cau){
  if(el.querySelector('.dyc-ds')) el.classList.add('dyc-cho-tai');
  else el.innerHTML='<div class="nsh-trong">'+cau+'</div>';
}
function _dycVe(el, html){ el.classList.remove('dyc-cho-tai'); el.innerHTML=html; }
function _dycNgay(s, dai){
  const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return _dycEsc(s||'');
  const d=new Date(+m[1], +m[2]-1, +m[3]);
  const thu=(dai?['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7']:['CN','T2','T3','T4','T5','T6','T7'])[d.getDay()];
  return thu+', '+m[3]+'/'+m[2]+'/'+m[1];
}
function _dycLuc(t){
  if(!t) return ''; const d=new Date(t); if(isNaN(d)) return '';
  return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+' '+pad(d.getHours())+':'+pad(d.getMinutes());
}
function _dycDauNgay(ngay, n, lop){ return '<div class="dyc-ngay '+(lop||'')+'">'+DYC_IC.lich+'<span>'+_dycNgay(ngay,true)+'</span><i class="yc-day-count">'+n+'</i></div>'; }
function _dycNhanTT(tt){
  const c=(tt==='Đã duyệt'||tt==='DA_DUYET')?'dat':(tt==='Từ chối'||tt==='TU_CHOI')?'loi':(tt==='DA_HUY')?'mo':'cho';
  const t={DA_DUYET:'Đã duyệt',TU_CHOI:'Từ chối',CHO_DUYET:'Chờ duyệt',DA_HUY:'Đã hủy'}[tt]||tt;
  return '<span class="dnp-badge nsh-nhan-tt '+c+'">'+_dycEsc(t)+'</span>';
}
// Một ngày = tiêu đề ngày + các thẻ; ngày ít đơn nằm cạnh nhau trên máy tính (khỏi trống nửa màn)
function _dycNhom(ngay, ds, motThe, lop){ return '<div class="dyc-nhom n'+Math.min(ds.length,3)+'">'+_dycDauNgay(ngay, ds.length, lop)+ds.map(motThe).join('')+'</div>'; }
// Một khuôn thẻ cho mọi yêu cầu: người → lý do → thời gian → nút. hang = [[nhãn, html, lớp?], …]
function _dycThe(o){
  const hang=(o.hang||[]).filter(r=>r&&r[1]).map(r=>'<div class="dyc-hang '+(r[2]||'')+'"><span>'+r[0]+'</span><div>'+r[1]+'</div></div>').join('');
  return '<div class="dnp-item nsh-the dyc-the" '+(o.thuoc||'')+'>'+
    '<div class="dyc-nguoi">'+(o.avatar||'')+
      '<div class="nsh-dong-chu"><b>'+o.ten+'</b>'+(o.phu?'<span>'+o.phu+'</span>':'')+'</div>'+(o.nhan||'')+'</div>'+
    hang+
    (o.anh?'<button type="button" class="dyc-xem-anh" onclick="nsMoAnh(\''+_dycEsc(String(o.anh).replace(/[\\']/g,c=>c==="'"?'%27':'%5C'))+'\')">'+DYC_IC.anh+(o.anhChu||'Xem ảnh đính kèm')+'</button>':'')+
    (o.nut?'<div class="ns-duyet-wrap dyc-nut'+(o.nutLe?' le':'')+'">'+o.nut+'</div>':'')+
  '</div>';
}
// Thẻ vừa duyệt: mờ đi rồi gỡ; đánh dấu dnp-removed để số đếm theo ngày đúng ngay
function _dycGoThe(el){
  if(!el) return;
  el.classList.add('dnp-removed');
  setTimeout(()=>{ try{ el.remove(); }catch(e){} },260);
}
// Hộp hỏi lý do (thay prompt của trình duyệt) → chuỗi, hoặc null khi hủy.
function dycHoiLyDo(tieu, nutChu){
  return new Promise(xong=>{
    const nen=document.createElement('div'); nen.className='nsh-nen dyc-hoi';
    nen.innerHTML='<div class="nsh-hop" role="dialog" aria-modal="true">'+
      '<div class="nsh-hop-dau"><h3>'+_dycEsc(tieu)+'</h3><button type="button" class="nsh-icon" data-dong aria-label="Đóng">'+DYC_IC.x+'</button></div>'+
      '<div class="nsh-hop-than"><textarea class="nsh-o" rows="4" aria-label="'+_dycEsc(tieu)+'" placeholder="Nhập lý do..."></textarea></div>'+
      '<div class="nsh-hop-chan"><button type="button" class="nsh-nut phu" data-dong>Hủy</button><button type="button" class="nsh-nut nguy" data-ok disabled>'+_dycEsc(nutChu||'Từ chối')+'</button></div></div>';
    const o=nen.querySelector('textarea'), ok=nen.querySelector('[data-ok]');
    const dong=v=>{ document.removeEventListener('keydown',phim); nen.remove(); xong(v); };
    const phim=e=>{ if(e.key==='Escape') dong(null); };
    o.addEventListener('input',()=>{ ok.disabled=!o.value.trim(); });
    ok.addEventListener('click',()=>dong(o.value.trim()));
    nen.addEventListener('click',e=>{ if(e.target===nen||e.target.closest('[data-dong]')) dong(null); });
    document.addEventListener('keydown',phim);
    document.body.appendChild(nen); o.focus();
  });
}
window.dycHoiLyDo=dycHoiLyDo;

// ═══════════════════════════════════════════════════════════
// TAB ĐƠN NGHỈ PHÉP CỦA NV [FIX v9 #5]
// ═══════════════════════════════════════════════════════════
let _lcnvSubTab='lich'; // 'lich' | 'nghi'
let _donCuaToi=null;
let _dnAnhB64=null; // base64 ảnh đơn đang soạn

function setLCNVSubTab(tab){
  _lcnvSubTab=tab;
  document.getElementById('lcnvsub-lich').classList.toggle('active',tab==='lich');
  document.getElementById('lcnvsub-nghi').classList.toggle('active',tab==='nghi');
  document.getElementById('lcnv-sub-lich').style.display=tab==='lich'?'':'none';
  document.getElementById('lcnv-sub-nghi').style.display=tab==='nghi'?'':'none';
  if(tab==='nghi')taiDonNghiCuaToi();
}

function taiDonNghiCuaToi(){
  if(!SESSION)return;
  const listEl=document.getElementById('lcnv-nghi-list');
  if(!listEl)return;
  _dycDangTai(listEl,'Đang tải đơn...');
  // [v12-P3] Supabase RPC
  supa.rpc('fn_get_don_nghi_cua_toi', { p_ma_nv: SESSION.ma })
  .then(({ data: arr, error }) => {
    if(error || !Array.isArray(arr)){_dycVe(listEl,nsLoiHtml('Lỗi tải.'));return;}
    
    // [v9.45 BUG-FIX] Group by ngày → tạo cấu trúc theoDon mà renderDonNghiCuaToi cần
    // Adapt sang format cũ: { ngay, loai, ghiChuNV (lyDo|anhUrl), trangThai, ghiChuQLNS, tenCH, maCH }
    const danhSachFlat = arr.map(d => ({
      ngay: d.ngayNghi,
      loai: 'Nghỉ phép',
      ghiChuNV: (d.lyDo||'') + (d.anhUrl ? ' | ' + d.anhUrl : ''),
      trangThai: d.trangThai,
      ghiChuQLNS: d.ghiChuQLNS || '',
      tenCH: d.tenCH || '',
      maCH: d.maCH || '',
      id: d.id
    }));
    
    // Group theo ngày
    const groupMap = {};
    danhSachFlat.forEach(don => {
      const k = don.ngay;
      if (!groupMap[k]) groupMap[k] = { ngay: k, danhSach: [], soDon: 0 };
      groupMap[k].danhSach.push(don);
      groupMap[k].soDon++;
    });
    // Sort theo ngày giảm dần (mới nhất lên đầu)
    const theoDon = Object.values(groupMap).sort((a,b) => b.ngay.localeCompare(a.ngay));
    
    _donCuaToi = {
      tongChoDuyet: arr.filter(d => d.trangThai === 'Chờ duyệt').length,
      danhSach: danhSachFlat,
      theoDon: theoDon
    };
    
    console.log('[Đơn nghỉ NV] Loaded:', arr.length, 'đơn |', theoDon.length, 'ngày');
    renderDonNghiCuaToi();
  }).catch((e)=>{
    console.error('[Đơn nghỉ NV] Lỗi:', e);
    _dycVe(listEl,_dycTrong('Lỗi kết nối.'));
  });
}

// [v10 Yc #2] Bộ lọc thời gian cho đơn nghỉ phép của NV
let _lcnvRange='tatca'; // [v10 FIX #6] default 'Tất cả' để không bỏ sót đơn cũ/tương lai
function _getLCNVRange(){
  if(_lcnvRange==='thangnay')  return _thangNay();
  if(_lcnvRange==='thangtruoc')return _thangTruoc();
  if(_lcnvRange==='tatca')     return ['1970-01-01','2999-12-31'];
  if(_lcnvRange==='tuy'){
    const tu=document.getElementById('lcnv-tu')?.value;
    const den=document.getElementById('lcnv-den')?.value;
    const def=_thangNay();
    return [tu||def[0], den||def[1]];
  }
  return _thangNay();
}
function setLCNVRange(r){
  _lcnvRange=r;
  document.querySelectorAll('.ns-time-tab[data-lcnvrange]').forEach(b=>{
    b.classList.toggle('active',b.dataset.lcnvrange===r);
  });
  document.getElementById('lcnv-daterange').style.display=r==='tuy'?'flex':'none';
  if(r==='tuy'){
    const def=_thangNay();
    if(!document.getElementById('lcnv-tu').value) document.getElementById('lcnv-tu').value=def[0];
    if(!document.getElementById('lcnv-den').value) document.getElementById('lcnv-den').value=def[1];
  }
  renderDonNghiCuaToi();
}

function renderDonNghiCuaToi(){
  const listEl=document.getElementById('lcnv-nghi-list');
  if(!_donCuaToi||!listEl)return;
  // Cập nhật badge tab
  const cho=_donCuaToi.tongChoDuyet||0;
  const badge=document.getElementById('lcnv-donnghi-badge');
  if(badge){badge.textContent=cho>0?String(cho):'';badge.style.display=cho>0?'flex':'none';}
  // [v10] Lọc theo phạm vi thời gian
  const [tu,den]=_getLCNVRange();
  const theoDonAll=_donCuaToi.theoDon||[];
  const theoDon=theoDonAll.filter(g=>g.ngay>=tu&&g.ngay<=den);
  if(!theoDon.length){
    _dycVe(listEl,_dycTrong('Không có đơn nào trong phạm vi.','Chọn "Tất cả" để xem mọi đơn đã gửi.'));
    return;
  }
  _dycVe(listEl,'<div class="dyc-ds">'+theoDon.map(group=>_dycNhom(group.ngay, group.danhSach, don=>{
    // Parse lý do và link ảnh
    const ghiChu=don.ghiChuNV||'';
    const pipeIdx=ghiChu.indexOf(' | ');
    let lyDoTxt=ghiChu, linkAnh='';
    if(pipeIdx>=0){ lyDoTxt=ghiChu.substring(0,pipeIdx).trim(); linkAnh=ghiChu.substring(pipeIdx+3).trim(); }
    return _dycThe({
      ten:_dycEsc(don.tenCH||don.maCH||'Đơn xin nghỉ'), nhan:_dycNhanTT(don.trangThai),
      hang:[['Lý do',_dycEsc(lyDoTxt)],['Ngày nghỉ',_dycNgay(don.ngay)],['QLNS',_dycEsc(don.ghiChuQLNS)]],
      anh:linkAnh, anhChu:'Xem ảnh đơn đã gửi'
    });
  })).join('')+'</div>');
}

// ── Modal tạo đơn nghỉ phép mới ──
function moFormTaoDonNghi(){
  // Reset
  _dnAnhB64=null;
  const today=new Date();
  document.getElementById('dn-ngay').value=today.getFullYear()+'-'+pad(today.getMonth()+1)+'-'+pad(today.getDate());
  document.getElementById('dn-lydo').value='';
  document.getElementById('dn-anh-ico').innerHTML=DYC_IC.anh;
  document.getElementById('dn-anh-txt').textContent='Chụp / chọn ảnh đơn';
  document.getElementById('dn-anh-sub').textContent='Bắt buộc để QLNS đối soát';
  document.getElementById('dn-anh-btn').classList.remove('done');
  document.getElementById('dn-anh-file').value='';
  document.getElementById('don-nghi-modal').classList.add('show');
}
function dongFormDonNghi(){
  document.getElementById('don-nghi-modal').classList.remove('show');
}

function xuLyAnhDonNghi(input){
  if(!input.files||!input.files[0])return;
  const file=input.files[0];
  const reader=new FileReader();
  reader.onload=e=>{
    const img=new Image();
    img.onload=()=>{
      const MAX=900;
      const scale=Math.min(1,MAX/Math.max(img.width,img.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(img.width*scale);
      canvas.height=Math.round(img.height*scale);
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      _dnAnhB64=canvas.toDataURL('image/jpeg',0.78);
      document.getElementById('dn-anh-ico').innerHTML=DYC_IC.tick;
      document.getElementById('dn-anh-txt').textContent='Đã đính kèm đơn';
      document.getElementById('dn-anh-sub').textContent='Bấm để chụp lại';
      document.getElementById('dn-anh-btn').classList.add('done');
    };
    img.src=e.target.result;
  };
  reader.readAsDataURL(file);
}

function guiDonNghiMoi(){
  const ngay=document.getElementById('dn-ngay').value;
  const lyDo=document.getElementById('dn-lydo').value.trim();
  if(!ngay){showToast('Chọn ngày xin nghỉ.','err');return;}
  if(!lyDo){showToast('Nhập lý do nghỉ.','err');return;}
  // [v10.85] Setting bắt buộc ảnh + tối thiểu trước N ngày
  const batBuocAnh = _getSetting('np.bat_buoc_anh', true);
  if((batBuocAnh === true || batBuocAnh === 'true') && !_dnAnhB64){
    showToast('Đơn nghỉ phép bắt buộc có ảnh đính kèm.','err');return;
  }
  const minTruoc = Number(_getSetting('np.toi_thieu_truoc_ngay', 0));
  if(minTruoc > 0){
    const now = new Date(); now.setHours(0,0,0,0);
    const ngayXin = new Date(ngay + 'T00:00:00');
    const diff = Math.floor((ngayXin - now) / (1000*60*60*24));
    if(diff < minTruoc){
      showToast('Phải xin nghỉ trước tối thiểu ' + minTruoc + ' ngày (hiện cách ' + diff + ' ngày).','err');return;
    }
  }
  const btn=document.getElementById('dn-btn-send');
  btn.disabled=true;btn.innerHTML='<span class="spinner"></span>Đang gửi...';

  // [v12-P3] Upload ảnh lên Storage trước, rồi gọi RPC
  (async () => {
    let anhUrl = '', anhPath = '';
    if (_dnAnhB64) {
      try {
        const b64 = String(_dnAnhB64).replace(/^data:image\/\w+;base64,/, '');
        const byteChars = atob(b64);
        const bytes = new Uint8Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
        const blob = new Blob([bytes], { type: 'image/jpeg' });
        anhPath = ngay + '/' + SESSION.ma + '_' + Date.now() + '.jpg';
        const { error: upErr } = await supa.storage.from('don-nghi-anh').upload(anhPath, blob, { contentType: 'image/jpeg' });
        if (upErr) { showToast('Upload ảnh lỗi: ' + upErr.message, 'err'); btn.disabled=false; btn.textContent='Gửi đơn'; return; }
        const { data: urlData } = supa.storage.from('don-nghi-anh').getPublicUrl(anhPath);
        anhUrl = urlData ? urlData.publicUrl : '';
      } catch(e) {
        showToast('Upload ảnh lỗi.', 'err'); btn.disabled=false; btn.textContent='Gửi đơn'; return;
      }
    }
    const { data: res, error } = await supa.rpc('fn_gui_don_nghi_phep', {
      p_ma_nv: SESSION.ma,
      p_ten_nv: SESSION.ten,
      p_ngay_nghi: ngay,
      p_ly_do: lyDo,
      p_loai_nghi: 'Có lương',
      p_anh_url: anhUrl,
      p_anh_path: anhPath
    });
    btn.disabled=false;btn.textContent='Gửi đơn';
    if(error || !res || !res.success){
      showToast((res && res.error) || (error && error.message) || 'Lỗi gửi đơn.','err');
      return;
    }
    showToast('✓ Đã gửi đơn nghỉ phép','ok');
    dongFormDonNghi();
    taiDonNghiCuaToi();
  })().catch(()=>{btn.disabled=false;btn.textContent='Gửi đơn';showToast('Lỗi kết nối.','err');});
}

// ═══════════════════════════════════════════════════════════
// DASHBOARD QLNS [FIX v9 #12, v10 Yc #6: feedback rõ ràng]
// ═══════════════════════════════════════════════════════════
let _dashRange='homnay';
let _dashDebounce=null;
let _dashLoading=false;

function setDashRange(range){
  _dashRange=range;
  document.querySelectorAll('.dash-time-tab').forEach(b=>b.classList.toggle('active',b.dataset.range===range));
  document.getElementById('dash-date-range').style.display=range==='tuy'?'flex':'none';
  // [v10 Yc #6] Khi chọn "Tuỳ chọn" → set default cho input và load luôn
  if(range==='tuy'){
    const now=new Date();
    const y=now.getFullYear(),m=pad(now.getMonth()+1),d=pad(now.getDate());
    const homNay=`${y}-${m}-${d}`;
    const dauThang=`${y}-${m}-01`;
    const tuEl=document.getElementById('dash-tu');
    const denEl=document.getElementById('dash-den');
    if(!tuEl.value)  tuEl.value=dauThang;
    if(!denEl.value) denEl.value=homNay;
    taiDashboard();
  } else {
    taiDashboard();
  }
}
function taiDashboardDebounce(){
  clearTimeout(_dashDebounce);
  _dashDebounce=setTimeout(taiDashboard,400);
}
function _getDashDateRange(){
  const now=new Date();
  const y=now.getFullYear(),m=pad(now.getMonth()+1),d=pad(now.getDate());
  const homNay=`${y}-${m}-${d}`;
  if(_dashRange==='homnay')return [homNay,homNay];
  if(_dashRange==='homqua'){
    const hq=new Date(now.getTime()-86400000);
    const s=hq.getFullYear()+'-'+pad(hq.getMonth()+1)+'-'+pad(hq.getDate());
    return [s,s];
  }
  if(_dashRange==='7ngay'){
    const tu=new Date(now.getTime()-6*86400000);
    return [tu.getFullYear()+'-'+pad(tu.getMonth()+1)+'-'+pad(tu.getDate()),homNay];
  }
  if(_dashRange==='tuannay'){
    const dow=now.getDay()||7; // CN=0→7
    const thuHai=new Date(now.getTime()-(dow-1)*86400000);
    return [thuHai.getFullYear()+'-'+pad(thuHai.getMonth()+1)+'-'+pad(thuHai.getDate()),homNay];
  }
  if(_dashRange==='thangnay')return [`${y}-${m}-01`,homNay];
  if(_dashRange==='tuy'){
    const t=document.getElementById('dash-tu').value;
    const de=document.getElementById('dash-den').value;
    return [t||homNay,de||homNay];
  }
  return [homNay,homNay];
}

function taiDashboard(){
  if(_dashLoading)return;
  _dashLoading=true;
  const [tu,den]=_getDashDateRange();
  const q=document.getElementById('dash-search')?.value?.trim()||'';
  const _ch=(typeof _laCuaHang==='function'&&_laCuaHang())?(SESSION.cuaHangMa||null):null;
  ['dash-k-tong','dash-k-dilam','dash-k-nghi','dash-k-khong','dash-k-cb','dash-k-cbcho','dash-k-dncho']
    .forEach(id=>{const el=document.getElementById(id);if(el)el.textContent='…';});
  ['dash-alerts','dash-diem','dash-tc'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML='<div class="dash-alert-empty">Đang tải...</div>';});
  const _den = den || _fmtNgayLocal(new Date());
  const thang = String(_den).slice(0,7);
  const today = _fmtNgayLocal(new Date());
  // [v18.33] 3 RPC: dashboard (KPI + cảnh báo phân loại) + điểm phong độ + độ phủ trưởng ca — đều scope p_ma_ch cho CH
  Promise.all([
    supa.rpc('fn_get_dashboard', { p_tu_ngay: tu, p_den_ngay: den, p_q: q || null, p_ma_ch: _ch }),
    Promise.resolve(supa.rpc('fn_diem_tat_ca', { p_thang: thang, p_ma_ch: _ch })).catch(()=>({data:null})),
    Promise.resolve(supa.rpc('fn_truong_ca_toan_chuoi', { p_ngay: today, p_ma_ch: _ch })).catch(()=>({data:null}))
  ]).then(([dRes,diemRes,tcRes])=>{
    _dashLoading=false;
    if(dRes.error || !dRes.data){ showToast('Dashboard: ' + (dRes.error?dRes.error.message:'dữ liệu rỗng'),'err'); return; }
    const tq = dRes.data.tongQuan || {};
    const _set=(id,v)=>{const el=document.getElementById(id); if(el) el.textContent=v;};
    _set('dash-k-tong', tq.tongNV||0);
    _set('dash-k-dilam', tq.tongChamCong||0);
    _set('dash-k-nghi', tq.tongDonNghi||0);
    _set('dash-k-khong', Math.max(0,(tq.tongNV||0)-(tq.tongChamCong||0)-(tq.tongDonNghi||0)));
    _set('dash-k-cb', tq.tongCanhBao||0);
    _set('dash-k-cbcho', tq.cbChuaXuLy||0);
    _set('dash-k-dncho', tq.dnChoDuyet||0);
    // [v18.250] TB/ngày cho số TỔNG theo kỳ (Đi làm, Nghỉ phép, Cảnh báo). Tổng NS, Không HĐ, Chưa xử lý, Đơn chờ duyệt là số tức thời → không chia.
    if (typeof nsDatTb === 'function') {
      const _sn = nsSoNgayKy(tu, den);
      nsDatTb(document.getElementById('dash-k-dilam'), tq.tongChamCong||0, _sn);
      nsDatTb(document.getElementById('dash-k-nghi'), tq.tongDonNghi||0, _sn);
      nsDatTb(document.getElementById('dash-k-cb'), tq.tongCanhBao||0, _sn);
    }
    // [v18.140] Ẩn NV có phân quyền khỏi tài khoản cửa hàng (chỉ lọc khi _laCuaHang; admin giữ nguyên)
    const _loc = (arr)=> (typeof _locPhanQuyenCH==='function') ? _locPhanQuyenCH(arr, x=>x.maNV||x.ma_nv||x.ma) : arr;
    _renderCanhBaoLoai(dRes.data.canhBaoLoai||{}, _loc(dRes.data.topNVCB||[]));
    _renderDiemDash(_loc((diemRes.data&&diemRes.data.danh_sach)||[]));
    _renderTCDash((tcRes.data&&tcRes.data.cua_hang)||[]);
  }).catch(err=>{
    _dashLoading=false;
    showToast('Lỗi tải dashboard: '+((err&&err.message)?err.message:'network'),'err');
  });
}

// [v18.33] fmt ngày local yyyy-mm-dd (tránh lệch timezone)
function _fmtNgayLocal(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function _dashEsc(s){ return String(s==null?'':s).replace(/[<>&]/g, c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c])); }

// [v18.33] Cảnh báo PHÂN LOẠI (theo loai_canh_bao) + top NV cảnh báo
const _DASH_CB_LBL = {CO_LICH_KHONG_TT:'Có lịch, không chấm công', KHONG_HOAT_DONG:'Không hoạt động', THIEU_RA:'Thiếu ra ca', THIEU_VAO:'Thiếu vào ca', QUEN_RA:'Quên ra ca', DI_TRE:'Đi trễ', VE_SOM:'Về sớm', KHAC:'Khác'};
function _renderCanhBaoLoai(loaiObj, topNV){
  const box=document.getElementById('dash-alerts'); if(!box) return;
  const keys=Object.keys(loaiObj||{}).filter(k=>loaiObj[k]).sort((a,b)=>(loaiObj[b]||0)-(loaiObj[a]||0));
  let html='';
  if(keys.length){
    html+='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:10px">';
    html+=keys.map(k=>'<div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:10px;padding:9px 11px"><div style="font-size:20px;font-weight:800;color:#C2410C;font-variant-numeric:tabular-nums">'+loaiObj[k]+'</div><div style="font-size:11px;color:#9A3412;line-height:1.25">'+_dashEsc(_DASH_CB_LBL[k]||k)+'</div></div>').join('');
    html+='</div>';
  }
  if((topNV||[]).length){
    html+='<div style="font-size:11.5px;font-weight:600;color:var(--text-m);margin:6px 0 4px">Nhân viên nhiều cảnh báo nhất</div>';
    html+=topNV.slice(0,5).map(x=>'<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 2px;border-bottom:1px solid #F1EFE8"><span style="font-size:13px">'+_dashEsc(x.tenNV)+' <span style="color:var(--text-m);font-size:11px">'+_dashEsc(x.maNV)+'</span></span><span style="font-weight:800;color:#DC2626">'+x.soCB+'</span></div>').join('');
  }
  box.innerHTML = html || '<div class="dash-alert-empty">Không có cảnh báo</div>';
}

// [v18.33] Điểm phong độ: điểm TB + số NV bị trừ + top thấp nhất
function _renderDiemDash(list){
  const box=document.getElementById('dash-diem'); if(!box) return;
  if(!list || !list.length){ box.innerHTML='<div class="dash-alert-empty">Chưa có dữ liệu điểm</div>'; return; }
  const arr=list.slice().sort((a,b)=>(a.diem||0)-(b.diem||0));
  const avg=(arr.reduce((s,x)=>s+(x.diem||0),0)/arr.length).toFixed(1);
  const duoi=arr.filter(x=>(x.diem||0)<10);
  let html='<div style="display:flex;gap:10px;margin-bottom:10px"><div style="flex:1;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px;padding:9px 11px"><div style="font-size:20px;font-weight:800;color:#15803D">'+avg+'</div><div style="font-size:11px;color:#166534">Điểm trung bình</div></div><div style="flex:1;background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:9px 11px"><div style="font-size:20px;font-weight:800;color:#DC2626">'+duoi.length+'</div><div style="font-size:11px;color:#991B1B">NV bị trừ điểm</div></div></div>';
  if(duoi.length){
    html+='<div style="font-size:11.5px;font-weight:600;color:var(--text-m);margin:4px 0 4px">Điểm thấp nhất</div>';
    html+=duoi.slice(0,5).map(x=>'<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 2px;border-bottom:1px solid #F1EFE8"><span style="font-size:13px">'+_dashEsc(x.ho_ten||x.ma_nv)+'</span><span style="font-weight:800;color:'+((x.diem||0)>=7?'#D97706':'#DC2626')+'">'+(x.diem||0)+'/10</span></div>').join('');
  } else html+='<div class="dash-alert-empty" style="padding:8px 0">Tất cả NV đạt điểm tối đa</div>';
  box.innerHTML=html;
}

// [v18.33] Độ phủ trưởng ca hôm nay
function _renderTCDash(list){
  const box=document.getElementById('dash-tc'); if(!box) return;
  if(!list || !list.length){ box.innerHTML='<div class="dash-alert-empty">Chưa có dữ liệu trưởng ca hôm nay</div>'; return; }
  const co=list.filter(c=>(c.so_tc||0)>0).length;
  const thieu=list.filter(c=>(c.so_tc||0)===0);
  let html='<div style="display:flex;gap:10px;margin-bottom:10px"><div style="flex:1;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px;padding:9px 11px"><div style="font-size:20px;font-weight:800;color:#15803D">'+co+'/'+list.length+'</div><div style="font-size:11px;color:#166534">CH có trưởng ca</div></div><div style="flex:1;background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:9px 11px"><div style="font-size:20px;font-weight:800;color:#DC2626">'+thieu.length+'</div><div style="font-size:11px;color:#991B1B">CH thiếu trưởng ca</div></div></div>';
  if(thieu.length){
    html+='<div style="font-size:11.5px;font-weight:600;color:var(--text-m);margin:4px 0 4px">Cửa hàng thiếu trưởng ca</div>';
    html+=thieu.slice(0,10).map(c=>'<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 2px;border-bottom:1px solid #F1EFE8"><span style="font-size:13px">'+_dashEsc(c.ten_ch||c.ma_ch)+'</span><span style="font-size:11px;color:var(--text-m)">'+(c.so_dang_ca||0)+' đang trong ca</span></div>').join('');
  }
  box.innerHTML=html;
}

function _renderDonut(k){
  const total=k.tongNS||1;
  const parts=[
    {label:'Đi làm',   val:k.diLam,         color:'#1D9E75'},
    {label:'Nghỉ phép',val:k.nghiPhep,      color:'#C2185B'},
    {label:'Không HĐ', val:k.khongHoatDong, color:'#A32D2D'},
  ];
  const cx=80,cy=80,r=55,sw=22;
  let offset=0;
  const segs=parts.map(p=>{
    const frac=p.val/total;
    const len=2*Math.PI*r*frac;
    const gap=2*Math.PI*r-len;
    const s=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.color}" stroke-width="${sw}" stroke-dasharray="${len} ${gap}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})"/>`;
    offset+=len;
    return s;
  }).join('');
  document.getElementById('dash-donut').innerHTML=
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f1efe8" stroke-width="${sw}"/>${segs}
     <text x="${cx}" y="${cy-4}" text-anchor="middle" font-size="22" font-weight="700" fill="#1a1a18">${k.tongNS}</text>
     <text x="${cx}" y="${cy+14}" text-anchor="middle" font-size="10" fill="#6b6b67">Tổng</text>`;
  document.getElementById('dash-donut-legend').innerHTML=parts.map(p=>{
    const pct=total>0?((p.val/total)*100).toFixed(0):0;
    return `<div class="dash-legend-item"><span class="dash-legend-dot" style="background:${p.color}"></span><span class="dash-legend-text">${p.label}</span><span class="dash-legend-val">${p.val} (${pct}%)</span></div>`;
  }).join('');
}

function _renderBarChart(theoKV){
  if(!theoKV||!theoKV.length){
    document.getElementById('dash-bar').innerHTML='<text x="170" y="70" text-anchor="middle" fill="#9b9a96" font-size="12">Không có dữ liệu</text>';
    return;
  }
  // Chuyển giờ về phút
  const _p=s=>{const m=String(s||'').match(/(\d+)g\s*(\d+)p/);return m?parseInt(m[1])*60+parseInt(m[2]):0;};
  const data=theoKV.slice(0,5).map(k=>({
    name:k.khuVuc.length>10?k.khuVuc.substring(0,9)+'…':k.khuVuc,
    dk:_p(k.gioDK), tt:_p(k.gioTT),
  }));
  const maxV=Math.max(...data.flatMap(d=>[d.dk,d.tt]),60);
  const w=340,h=140,pl=8,pr=8,pt=10,pb=28;
  const barW=(w-pl-pr)/data.length;
  const bars=data.map((d,i)=>{
    const x=pl+i*barW;
    const hDK=Math.round((d.dk/maxV)*(h-pt-pb));
    const hTT=Math.round((d.tt/maxV)*(h-pt-pb));
    const bw=(barW-8)/2;
    return `
      <rect x="${x+2}" y="${h-pb-hDK}" width="${bw}" height="${hDK}" fill="#185FA5" rx="2"/>
      <rect x="${x+4+bw}" y="${h-pb-hTT}" width="${bw}" height="${hTT}" fill="#1D9E75" rx="2"/>
      <text x="${x+barW/2}" y="${h-10}" text-anchor="middle" font-size="9" fill="#6b6b67">${d.name}</text>`;
  }).join('');
  document.getElementById('dash-bar').innerHTML=`
    <g>${bars}</g>
    <g font-size="9" fill="#6b6b67">
      <rect x="8" y="2" width="8" height="8" fill="#185FA5" rx="1"/><text x="19" y="10">Đăng ký</text>
      <rect x="70" y="2" width="8" height="8" fill="#1D9E75" rx="1"/><text x="81" y="10">Thực tế</text>
    </g>`;
}

function _renderTrendChart(trend){
  if(!trend||!trend.length){
    document.getElementById('dash-trend').innerHTML='<text x="170" y="80" text-anchor="middle" fill="#9b9a96" font-size="12">Không có dữ liệu</text>';
    return;
  }
  const w=340,h=160,pl=28,pr=8,pt=12,pb=26;
  const maxDK=Math.max(...trend.map(t=>t.phutDK),60);
  const maxTT=Math.max(...trend.map(t=>t.phutTT),60);
  const maxV=Math.max(maxDK,maxTT);
  const sx=i=>pl+(i/(trend.length-1))*(w-pl-pr);
  const sy=v=>h-pb-(v/maxV)*(h-pt-pb);
  const lineDK=trend.map((t,i)=>`${i===0?'M':'L'}${sx(i)},${sy(t.phutDK)}`).join(' ');
  const lineTT=trend.map((t,i)=>`${i===0?'M':'L'}${sx(i)},${sy(t.phutTT)}`).join(' ');
  const dots=trend.map((t,i)=>`<circle cx="${sx(i)}" cy="${sy(t.phutTT)}" r="3" fill="#1D9E75"/><circle cx="${sx(i)}" cy="${sy(t.phutDK)}" r="2.5" fill="#185FA5"/>`).join('');
  const labels=trend.map((t,i)=>{
    const d=new Date(t.ngay+'T00:00:00');
    return `<text x="${sx(i)}" y="${h-10}" text-anchor="middle" font-size="8" fill="#6b6b67">${pad(d.getDate())}/${pad(d.getMonth()+1)}</text>`;
  }).join('');
  document.getElementById('dash-trend').innerHTML=`
    <line x1="${pl}" y1="${h-pb}" x2="${w-pr}" y2="${h-pb}" stroke="#e5e3dc"/>
    <path d="${lineDK}" stroke="#185FA5" stroke-width="2" fill="none" opacity=".6" stroke-dasharray="4 3"/>
    <path d="${lineTT}" stroke="#1D9E75" stroke-width="2.5" fill="none"/>
    ${dots}
    ${labels}
    <g font-size="9" fill="#6b6b67">
      <line x1="8" y1="5" x2="20" y2="5" stroke="#185FA5" stroke-width="2" stroke-dasharray="3 2"/><text x="24" y="8">Đăng ký</text>
      <line x1="70" y1="5" x2="82" y2="5" stroke="#1D9E75" stroke-width="2.5"/><text x="86" y="8">Thực tế</text>
    </g>`;
}

function _renderRankKV(kv){
  const el=document.getElementById('dash-rank-kv');
  if(!kv||!kv.length){el.innerHTML='<div class="dash-alert-empty">Không có dữ liệu</div>';return;}
  el.innerHTML=kv.slice(0,5).map((k,i)=>`
    <div class="dash-rank-item">
      <div class="dash-rank-idx">${i+1}</div>
      <div class="dash-rank-info">
        <div class="dash-rank-name">${k.khuVuc}</div>
        <div class="dash-rank-sub">${k.diLam}/${k.tongNV} NV đi làm · ${k.tyLeDiLam} · ${k.gioTT}</div>
      </div>
      <div class="dash-rank-val">${k.chenhGio}</div>
    </div>`).join('');
}

function _renderRankCH(ch){
  const el=document.getElementById('dash-rank-ch');
  if(!ch||!ch.length){el.innerHTML='<div class="dash-alert-empty">Không có dữ liệu</div>';return;}
  el.innerHTML=ch.slice(0,10).map((c,i)=>`
    <div class="dash-rank-item">
      <div class="dash-rank-idx">${i+1}</div>
      <div class="dash-rank-info">
        <div class="dash-rank-name">${c.tenCH}</div>
        <div class="dash-rank-sub">${c.khuVuc} · ${c.diLam}/${c.tongNV} NV · ${c.gioTT}</div>
      </div>
      <div class="dash-rank-val" style="color:${c.khongHD>0?'var(--red)':'var(--green)'}">${c.tyLeDiLam}</div>
    </div>`).join('');
}

function _renderDashAlerts(alerts){
  const el=document.getElementById('dash-alerts');
  if(!alerts||!alerts.length){el.innerHTML='<div class="dash-alert-empty">Không có cảnh báo nào</div>';return;}
  const iconMap={
    CO_LICH_KHONG_TT:{cls:'warn',ico:'⏰'},
    KHONG_HOAT_DONG: {cls:'err', ico:'⚠'},
    DON_CHO_DUYET:   {cls:'info',ico:'📋'},
    CH_THIEU_NHAN_SU:{cls:'err', ico:'🏪'},
  };
  el.innerHTML=alerts.slice(0,15).map(a=>{
    const info=iconMap[a.loai]||{cls:'info',ico:'ℹ'};
    return `<div class="dash-alert-item">
      <div class="dash-alert-ico ${info.cls}">${info.ico}</div>
      <div class="dash-alert-txt">${a.noiDung}</div>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════
// [v10 Yc #4] PAGE ĐƠN NGHỈ PHÉP từ menu Tài khoản
// Cho NV: xem đơn của mình
// Cho QLNS: xem/duyệt đơn tất cả (có bộ lọc + search)
// ═══════════════════════════════════════════════════════════
let _accDnpRange='tatca'; // [v10 FIX #6] default 'Tất cả'
let _accDnpData=null, _accDnpLuot=0;

// [v16.2] Nhận diện vị trí di động (Đội SALE + Cơ Động) — dùng cho form bổ sung ca
function _bscLaDiDong(tenCH, maCH){
  if (typeof _laViTriDiDong === 'function') return _laViTriDiDong(tenCH || '', maCH || '');
  const t = (tenCH || '').trim().toLowerCase();
  const m = (maCH || '').trim().toUpperCase();
  return m === 'CODONG'
    || t.startsWith('đội sale') || t.startsWith('doi sale')
    || t.startsWith('cơ động')  || t.startsWith('co dong');
}

// [v7.0] MODAL: Xin bổ sung ca
async function moModalBoSungCa(){
  const m = document.getElementById('bsc-modal');
  if (!m) return;
  // Reset
  document.getElementById('bsc-gio').value = '';
  document.getElementById('bsc-loai').value = '';
  document.getElementById('bsc-lydo').value = '';
  document.getElementById('bsc-err').style.display = 'none';
  // [v10.85] Reset field CH thực + hidden ô
  const wrap = document.getElementById('bsc-chthuc-wrap');
  if (wrap) wrap.style.display = 'none';
  const chThucInp = document.getElementById('bsc-chthuc-inp');
  if (chThucInp) chThucInp.value = '';
  const chThucH = document.getElementById('bsc-chthuc');
  if (chThucH) chThucH.value = '';
  // [fix] reset CH đã chọn (tránh dính cửa hàng của lần mở trước → gửi nhầm CH)
  const _bscChH = document.getElementById('bsc-ch'); if (_bscChH) _bscChH.value = '';
  const _bscChI = document.getElementById('bsc-ch-inp'); if (_bscChI) _bscChI.value = '';
  const _bscChHint0 = document.getElementById('bsc-ch-hint'); if (_bscChHint0) _bscChHint0.textContent = '';

  // [v17.67] Mặc định hôm nay; cho chọn bất kỳ ngày trong tháng (min đầu tháng, max hôm nay)
  bscSetupNgay();

  // [v10.85] Load CH list vào window cache để dùng cho custom dropdown
  const inpCH = document.getElementById('bsc-ch-inp');
  if (!window._bscChList || !window._bscChList.length) {
    try {
      const { data } = await supa.from('cua_hang')
        .select('ma_ch, ten_ch, khu_vuc')
        .eq('trang_thai', 'ĐANG HOẠT ĐỘNG')
        .order('khu_vuc').order('ten_ch');
      if (data) {
        window._bscChList = data;
        window._bscChSet = new Set();
        window._bscChMap = {};
        data.forEach(ch => {
          window._bscChSet.add(ch.ma_ch);
          window._bscChMap[ch.ma_ch] = ch.ten_ch;
        });
      }
    } catch (e) {}
  }

  // Set default CH = CH mặc định của NV (hiển thị tên đẹp)
  const hiddenCH = document.getElementById('bsc-ch');
  if (inpCH && SESSION.cuaHangMa && !hiddenCH.value) {
    hiddenCH.value = SESSION.cuaHangMa;
    const ten = window._bscChMap ? window._bscChMap[SESSION.cuaHangMa] : '';
    inpCH.value = ten ? `${ten} (${SESSION.cuaHangMa})` : SESSION.cuaHangMa;
    const hint = document.getElementById('bsc-ch-hint');
    if (hint && ten) hint.textContent = '✓ ' + ten;
  }

  m.style.display = 'flex';
  // [v18.69] reset + tải trạng thái kiểm soát (Lần N · Điểm · tường trình gate)
  const _tt=document.getElementById('bsc-tt'); if(_tt)_tt.value='';
  const _ttw=document.getElementById('bsc-tt-wrap'); if(_ttw)_ttw.style.display='none';
  // [v18.83] reset ảnh biên bản
  _bscBBAnhs=[]; const _bbw=document.getElementById('bsc-bb-wrap'); if(_bbw)_bbw.style.display='none';
  const _bbg=document.getElementById('bsc-bb-grid'); if(_bbg)_bbg.innerHTML='';
  const _bbt=document.getElementById('bsc-bb-ten'); if(_bbt)_bbt.textContent='';
  const _st0=document.getElementById('bsc-status'); if(_st0)_st0.innerHTML='';
  _bscLoadTrangThai();
}

// [v18.93] BẮT BUỘC biên bản giấy (có ảnh) đi kèm ĐÚNG LÚC bắt buộc tường trình
//   (bổ sung lần ≥ ngưỡng, mặc định 3) — không còn phụ thuộc điểm.
function _bscCanBienBan(d){
  if(!d || !d.ok || d.co_dong) return false;
  // [v18.190] Luật OR: điểm ≤ ngưỡng tường trình (mặc định 6) HOẶC lần kế ≥ ngưỡng lần (mặc định 3).
  //   (Trước chỉ xét lần → NV điểm thấp bổ sung lần 1-2 lọt không cần biên bản.)
  const ng = d.nguong || {};
  return (d.diem != null && d.diem <= (ng.diem_tt != null ? ng.diem_tt : 6))
      || ((d.lan_ke || 0) >= (ng.lan_tt != null ? ng.lan_tt : 3));
}
// [v18.83] Ảnh biên bản đính kèm ở modal bổ sung ca
let _bscBBAnhs = [];   // [{blob, dataUrl}]
async function bscBBChonAnh(inp){
  const files = Array.prototype.slice.call(inp.files||[]); if(!files.length) return;
  const ten=document.getElementById('bsc-bb-ten'); if(ten)ten.textContent='Đang xử lý ảnh…';
  for(const f of files){
    try{ let out={blob:f,dataUrl:null}; if(typeof muanonCompressAnh==='function') out=await muanonCompressAnh(f); _bscBBAnhs.push({blob:out.blob||f,dataUrl:out.dataUrl}); }catch(e){}
  }
  inp.value=''; _bscBBRender();
}
function bscBBXoaAnh(i){ _bscBBAnhs.splice(i,1); _bscBBRender(); }
function _bscBBRender(){
  const g=document.getElementById('bsc-bb-grid'); if(!g) return;
  g.innerHTML=_bscBBAnhs.map(function(a,i){
    return '<div class="dyc-anh"><img src="'+(a.dataUrl||'')+'" alt="Ảnh biên bản '+(i+1)+'"><button type="button" aria-label="Xóa ảnh" onclick="bscBBXoaAnh('+i+')">'+DYC_IC.x+'</button></div>';
  }).join('');
  const ten=document.getElementById('bsc-bb-ten'); if(ten)ten.textContent=_bscBBAnhs.length?('✓ '+_bscBBAnhs.length+' ảnh'):'';
}
async function _bscBBUpload(blob){
  try{
    const path='bb/'+(SESSION.ma||'KHAC')+'_'+Date.now()+'_'+Math.floor(Math.random()*1e4)+'.jpg';
    const { error } = await supa.storage.from('bs-bien-ban').upload(path, blob, { contentType:'image/jpeg' });
    if(error) return null;
    const { data } = supa.storage.from('bs-bien-ban').getPublicUrl(path);
    return data?data.publicUrl:null;
  }catch(e){ return null; }
}
window.bscBBChonAnh=bscBBChonAnh; window.bscBBXoaAnh=bscBBXoaAnh;

// [v18.69] Tải trạng thái kiểm soát bổ sung của NV (số lần, điểm, cần tường trình, chặn)
window._bscTT = null;
async function _bscLoadTrangThai(){
  const st=document.getElementById('bsc-status'); if(st)st.innerHTML='<div class="nsh-muc-phu dyc-mo">Đang tải trạng thái…</div>';
  window._bscTT=null;
  try{
    // [v18.142] Truyền NGÀY CA đang chọn → cổng tính số lần bổ sung theo ĐÚNG tháng của ngày ca
    //   (bịt kẽ hở gửi bổ sung trễ sang tháng mới cho ca tháng cũ → cổng tháng mới đếm 0 lần).
    //   Không có ngày (null) → giữ nguyên hành vi cũ (tháng hiện tại).
    const _ng=((document.getElementById('bsc-ngay')||{}).value)||null;
    const { data } = await supa.rpc('fn_bs_trang_thai_nv',{ p_ma_nv: SESSION.ma, p_ngay_ca: _ng });
    window._bscTT=data||{};
    _bscRenderTrangThai(data||{});
  }catch(e){ if(st)st.innerHTML=''; }
}
function _bscRenderTrangThai(d){
  const st=document.getElementById('bsc-status'), ttWrap=document.getElementById('bsc-tt-wrap'), btn=document.getElementById('bsc-btn-gui');
  if(!st) return;
  if(!d || !d.ok || d.co_dong){ st.innerHTML=''; if(ttWrap)ttWrap.style.display='none'; if(btn){btn.disabled=false;btn.textContent='Gửi yêu cầu';} return; }
  const lan=d.lan_ke||1, diem=(d.diem!=null)?d.diem:'—';
  const ng=d.nguong||{};
  const dLop=(d.diem!=null&&d.diem<=(ng.diem_kl||5))?'loi':(d.diem!=null&&d.diem<=(ng.diem_tt||6))?'cho':'dat';
  let h='<div class="dyc-hai-so"><div><b>Lần '+lan+'</b><span>bổ sung tháng này</span></div>'+
    '<div class="'+dLop+'"><b>'+diem+'<small>/10</small></b><span>điểm phong độ</span></div></div>';
  if(d.chan_bo_sung){
    h+='<div class="nsh-bao loi">'+DYC_IC.cam+'<span><b>Hết lượt bổ sung tháng này (lần '+lan+').</b> Liên hệ QLNS để xử lý — không thể tự gửi thêm.</span></div>';
    if(ttWrap)ttWrap.style.display='none';
    if(btn){btn.disabled=true;btn.textContent='Đã hết lượt';}
    st.innerHTML=h; return;
  }
  if(btn){btn.disabled=false;btn.textContent='Gửi yêu cầu';}
  if(_bscCanBienBan(d)){   // [v18.190] hiện ô tường trình theo luật OR (điểm ≤6 HOẶC lần ≥3), không chỉ lần
    const why=(lan>=(ng.lan_tt||3))?('bổ sung lần '+lan):('điểm còn '+d.diem);
    h+='<div class="nsh-bao cho">'+DYC_IC.canh+'<span><b>Bắt buộc tường trình</b> — '+why+'.</span></div>';
    if(ttWrap)ttWrap.style.display='';
    const w=document.getElementById('bsc-tt-why'); if(w)w.textContent='· '+why;
  } else if(ttWrap){ ttWrap.style.display='none'; }
  // [v18.93] bổ sung lần ≥ ngưỡng → BẮT BUỘC biên bản giấy (có ảnh) kèm tường trình
  const bbWrap=document.getElementById('bsc-bb-wrap');
  if(_bscCanBienBan(d)){
    if(bbWrap)bbWrap.style.display='';
    const bw=document.getElementById('bsc-bb-why'); if(bw)bw.textContent='· bổ sung lần '+lan;
    h+='<div class="nsh-bao loi">'+DYC_IC.canh+'<span><b>Phải nộp BIÊN BẢN GIẤY (chụp ảnh) kèm giải trình</b> — bổ sung lần '+lan+'.</span></div>';
  } else if(bbWrap){ bbWrap.style.display='none'; }
  if(d.ky_luat) h+='<div class="nsh-bao loi">'+DYC_IC.canh+'<span>Điểm ≤'+(ng.diem_kl||5)+' — thuộc diện xử lý kỷ luật.</span></div>';
  st.innerHTML=h;
}

// [v10.85] Bổ sung ca — custom dropdown (search-on-type) cho CH + Đội SALE
function bscOnCHInput(){
  const inp = document.getElementById('bsc-ch-inp');
  const hid = document.getElementById('bsc-ch');
  if (!inp.value.trim()) { hid.value = ''; }
  const hint = document.getElementById('bsc-ch-hint');
  if (hint) hint.textContent = '';
  bscShowCHSug();
}
function bscShowCHSug(){
  const inp = document.getElementById('bsc-ch-inp');
  const sug = document.getElementById('bsc-ch-sug');
  if (!inp || !sug) return;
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
    const isDoi = _bscLaDiDong(ch.ten_ch || '', ch.ma_ch || '');
    return `<div class="dyc-goi-mot" onmousedown="event.preventDefault();bscPickCH('${ch.ma_ch}', \`${(ch.ten_ch||'').replace(/`/g,"'")}\`)">
        <b>${(ch.ten_ch || '').replace(/</g,'&lt;')}${isDoi ? '<em>Di động</em>' : ''}</b>
        <span>${ch.ma_ch}${ch.khu_vuc ? ' · ' + ch.khu_vuc.replace(/</g,'&lt;') : ''}</span>
      </div>`;
  }).join('');
  sug.style.display = 'block';
}
function bscHideCHSug(){
  setTimeout(() => { const s = document.getElementById('bsc-ch-sug'); if (s) s.style.display = 'none'; }, 200);
}
function bscPickCH(ma, ten){
  document.getElementById('bsc-ch-inp').value = ten + ' (' + ma + ')';
  document.getElementById('bsc-ch').value = ma;
  document.getElementById('bsc-ch-sug').style.display = 'none';
  const hint = document.getElementById('bsc-ch-hint');
  if (hint) hint.textContent = '✓ ' + ten;
  // [v16.2] Nếu chọn vị trí di động (Đội SALE hoặc Cơ Động) → hiện field CH thực
  const isDoi = _bscLaDiDong(ten, ma);
  const wrap = document.getElementById('bsc-chthuc-wrap');
  if (wrap) {
    wrap.style.display = isDoi ? '' : 'none';
    if (!isDoi) {
      document.getElementById('bsc-chthuc-inp').value = '';
      document.getElementById('bsc-chthuc').value = '';
    }
  }
}

// [v10.85] Autocomplete CH thực cho modal bổ sung ca NV
function bscOnCHThucInput() {
  const inp = document.getElementById('bsc-chthuc-inp');
  if (!inp.value.trim()) document.getElementById('bsc-chthuc').value = '';
  bscShowCHThucSug();
}
function bscShowCHThucSug() {
  const inp = document.getElementById('bsc-chthuc-inp');
  const sug = document.getElementById('bsc-chthuc-sug');
  const list = (window._bscChList || []).filter(ch => !_bscLaDiDong(ch.ten_ch || '', ch.ma_ch || ''));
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
    `<div class="dyc-goi-mot" onmousedown="event.preventDefault();bscPickCHThuc('${ch.ma_ch}', \`${(ch.ten_ch||'').replace(/`/g,"'")}\`)">
      <b>${(ch.ten_ch || '').replace(/</g,'&lt;')}</b>
      <span>${ch.ma_ch}${ch.khu_vuc ? ' · ' + ch.khu_vuc.replace(/</g,'&lt;') : ''}</span>
    </div>`
  ).join('');
  sug.style.display = 'block';
}
function bscHideCHThucSug() {
  setTimeout(() => { const s = document.getElementById('bsc-chthuc-sug'); if (s) s.style.display = 'none'; }, 200);
}
function bscPickCHThuc(ma, ten){
  document.getElementById('bsc-chthuc-inp').value = ten + ' (' + ma + ')';
  document.getElementById('bsc-chthuc').value = ma;
  document.getElementById('bsc-chthuc-sug').style.display = 'none';
}

function dongModalBoSungCa(){
  document.getElementById('bsc-modal').style.display = 'none';
}

// [v18.230] LUÔN cho bổ sung THÁNG NÀY + THÁNG LIỀN TRƯỚC (bỏ luật mốc-10 cũ: trước đây
//   chỉ 9 ngày đầu tháng mới cho về tháng trước). Min = đầu THÁNG TRƯỚC, max = hôm nay.
//   (Điểm + lượt bổ sung vẫn trừ vào tháng của ca — fn_bs_trang_thai_nv theo p_ngay_ca.)
function _bscMinBoSung(){
  const d = new Date();
  let y = d.getFullYear(), m = d.getMonth() - 1;   // m: 0-based, luôn lùi 1 tháng
  if (m < 0){ m = 11; y -= 1; }
  return y + '-' + pad(m+1) + '-01';
}

// [v17.67] Thiết lập ô chọn ngày bổ sung: mặc định hôm nay, min = _bscMinBoSung(), max = hôm nay
function bscSetupNgay(){
  const el = document.getElementById('bsc-ngay');
  if (!el) return;
  const d = new Date();
  const y = d.getFullYear(), mo = pad(d.getMonth()+1), da = pad(d.getDate());
  const today = y + '-' + mo + '-' + da;
  el.value = today;
  el.min = _bscMinBoSung();
  el.max = today;
  // [v18.142] Đổi ngày ca → tải lại trạng thái kiểm soát theo đúng tháng của ngày ca
  el.onchange = function(){ _bscLoadTrangThai(); };
}

async function guiBoSungCa(){
  const gio  = document.getElementById('bsc-gio').value;
  const loai = document.getElementById('bsc-loai').value;
  const maCH = document.getElementById('bsc-ch').value;
  const tenCHChon = document.getElementById('bsc-ch-inp').value;
  let lyDo = (document.getElementById('bsc-lydo').value || '').trim();
  const errEl = document.getElementById('bsc-err');
  errEl.style.display = 'none';

  if (!gio)  { errEl.textContent = 'Vui lòng nhập giờ chấm.'; errEl.style.display='block'; return; }
  if (!loai) { errEl.textContent = 'Vui lòng chọn loại ca.'; errEl.style.display='block'; return; }
  if (!maCH) { errEl.textContent = 'Vui lòng chọn cửa hàng.'; errEl.style.display='block'; return; }
  if (lyDo.length < 10) { errEl.textContent = 'Lý do tối thiểu 10 ký tự.'; errEl.style.display='block'; return; }

  // [v18.190] FAIL-CLOSED: trạng thái kiểm soát CHƯA tải (null) → tải lại 1 lần; vẫn không được → CHẶN.
  //   (Trước: window._bscTT||{} → rỗng = fail-OPEN → bổ sung lọt qua không cần biên bản khi mạng yếu/bấm nhanh.)
  if (!window._bscTT || window._bscTT.ok === false) { try { await _bscLoadTrangThai(); } catch(e){} }
  const _bsTT = window._bscTT;
  if (!_bsTT || _bsTT.ok === false) {
    errEl.textContent = 'Chưa kiểm tra được điều kiện bổ sung — kiểm tra mạng rồi thử lại.';
    errEl.style.display='block'; return;
  }
  let _ttNoiDung = '';
  if (_bsTT.chan_bo_sung) { errEl.textContent = 'Đã hết lượt bổ sung tháng này — vui lòng liên hệ QLNS.'; errEl.style.display='block'; return; }
  // [v18.190] Luật OR (điểm ≤6 HOẶC lần ≥3) → BẮT BUỘC tường trình + biên bản giấy. Thiếu → CHẶN hẳn.
  const _laBB = _bscCanBienBan(_bsTT);
  if (_laBB) {
    _ttNoiDung = ((document.getElementById('bsc-tt')||{}).value || '').trim();
    if (_ttNoiDung.length < 15) { errEl.textContent = 'Bắt buộc viết tường trình (tối thiểu 15 ký tự).'; errEl.style.display='block'; const _t=document.getElementById('bsc-tt'); if(_t)_t.focus(); return; }
    if (!_bscBBAnhs.length) { errEl.textContent = 'Điểm ≤6 hoặc bổ sung lần ≥3 — BẮT BUỘC đính kèm ảnh biên bản giấy.'; errEl.style.display='block'; return; }
  }

  // [v16.2] Nếu chọn vị trí di động (Đội SALE/Cơ Động) → bắt buộc nhập CH thực, lưu CH thực vào ma_ch
  let maChFinal = maCH;
  const isDoi = _bscLaDiDong(tenCHChon, maCH);
  const isCoDong = !!(isDoi && (typeof _laCoDong === 'function') && _laCoDong(tenCHChon, maCH));
  if (isDoi) {
    const maChThuc = document.getElementById('bsc-chthuc').value.trim();
    const tenChThuc = document.getElementById('bsc-chthuc-inp').value;
    if (!maChThuc) {
      errEl.textContent = 'Đã chọn vị trí di động — vui lòng chọn cửa hàng đang hỗ trợ.';
      errEl.style.display = 'block'; return;
    }
    maChFinal = maChThuc;
    const tenDoi = tenCHChon.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const tenChThucClean = tenChThuc.replace(/\s*\([^)]*\)\s*$/, '').trim();
    lyDo = `[${tenDoi}] hỗ trợ ${tenChThucClean} · ` + lyDo;
  }

  const btn = document.getElementById('bsc-btn-gui');
  btn.disabled = true; btn.textContent = 'Đang gửi...';
  try {
    const ngayBSC = document.getElementById('bsc-ngay').value;
    if (!ngayBSC){ errEl.textContent = 'Chọn ngày cần bổ sung.'; errEl.style.display='block'; btn.disabled=false; btn.textContent='Gửi yêu cầu'; return; }
    // [v18.77 #7] Cửa sổ ngày theo luật mốc-10 (trước ngày 10 = về tháng trước), không quá hôm nay
    const _n = new Date();
    const _minM = _bscMinBoSung();
    const _maxM = _n.getFullYear() + '-' + pad(_n.getMonth()+1) + '-' + pad(_n.getDate());
    if (ngayBSC < _minM || ngayBSC > _maxM){ errEl.textContent = 'Ngày bổ sung ngoài phạm vi cho phép (không quá hôm nay).'; errEl.style.display='block'; btn.disabled=false; btn.textContent='Gửi yêu cầu'; return; }
    // [v18.83] Tải ảnh biên bản TRƯỚC khi tạo bổ sung (bắt buộc khi điểm ≤6 + lần ≥3)
    let _bbUrls = null;
    if (_laBB) {
      _bbUrls = [];
      for (const a of _bscBBAnhs) { const u = await _bscBBUpload(a.blob); if (u) _bbUrls.push(u); }
      if (!_bbUrls.length) { errEl.textContent='Tải ảnh biên bản thất bại — thử lại.'; errEl.style.display='block'; btn.disabled=false; btn.textContent='Gửi yêu cầu'; return; }
    }
    // [v18.204] Gửi kèm tường trình + biên bản vào hàm tạo → SERVER tự kiểm (chặn nếu thiếu)
    //   + đính biên bản trong cùng lần tạo. App cache cũ gọi thiếu biên bản cũng bị server từ chối.
    const { data, error } = await supa.rpc('fn_nv_bo_sung_ca', {
      p_ma_nv: SESSION.ma,
      p_ngay: ngayBSC,
      p_gio: gio,
      p_loai: loai,
      p_ma_ch: maChFinal,
      p_ly_do: lyDo,
      p_nguon: isCoDong ? 'CO_DONG' : null,
      p_tuong_trinh: _ttNoiDung || null,
      p_bien_ban_urls: (_bbUrls && _bbUrls.length) ? _bbUrls : null
    });
    if (error) throw error;
    if (data && data.success === false) {
      errEl.textContent = data.error || 'Lỗi gửi yêu cầu';
      errEl.style.display = 'block';
    } else {
      // Biên bản/tường trình đã được server đính (fn_nv_bo_sung_ca) → KHÔNG gọi fn_bs_nop_bien_ban riêng.
      dongModalBoSungCa();
      showToast('✓ Đã gửi yêu cầu bổ sung' + (_laBB ? ' kèm biên bản giấy' : (_ttNoiDung ? ' kèm tường trình' : '')) + '. QLNS sẽ xem xét.', 'ok');
      taiLichSu();
    }
  } catch (e) {
    errEl.textContent = e.message || 'Lỗi kết nối';
    errEl.style.display = 'block';
  } finally {
    btn.disabled = false; btn.textContent = 'Gửi yêu cầu';
  }
}

function moDonNghiPhep(){
  if(!SESSION)return;
  goToPage('donnghi-acc');
}

function _getACCDNPRange(){
  if(_accDnpRange==='thangnay')  return _thangNay();
  if(_accDnpRange==='thangtruoc')return _thangTruoc();
  if(_accDnpRange==='30ngay')    return _30ngay();
  if(_accDnpRange==='tatca')     return ['1970-01-01','2999-12-31'];
  if(_accDnpRange==='tuy'){
    const tu=document.getElementById('accdnp-tu')?.value;
    const den=document.getElementById('accdnp-den')?.value;
    const def=_thangNay();
    return [tu||def[0], den||def[1]];
  }
  return _thangNay();
}
function setACCDNPRange(r){
  _accDnpRange=r;
  document.querySelectorAll('.ns-time-tab[data-accdnprange]').forEach(b=>{
    b.classList.toggle('active',b.dataset.accdnprange===r);
  });
  document.getElementById('accdnp-daterange').style.display=r==='tuy'?'flex':'none';
  if(r==='tuy'){
    const def=_thangNay();
    if(!document.getElementById('accdnp-tu').value) document.getElementById('accdnp-tu').value=def[0];
    if(!document.getElementById('accdnp-den').value) document.getElementById('accdnp-den').value=def[1];
  }
  taiDonNghiACC();
}

function taiDonNghiACC(){
  const isQL=SESSION&&(SESSION.vaiTro==='QLNS'||SESSION.vaiTro==='ADMIN');
  // [v13.03] QLBH cũng có quyền xem list (kiểu QLNS)
  const _role = String((SESSION && SESSION.vaiTro) || '').toUpperCase();
  const isQLBH = _role.startsWith('QLBH');
  const isCH = _role === 'CUA_HANG';
  const showListView = isQL || isQLBH || isCH;
  document.getElementById('accdnp-qlns-filter').style.display = showListView ? '' : 'none';
  const listEl=document.getElementById('accdnp-list');
  _dycDangTai(listEl,'Đang tải đơn...');
  const luot=++_accDnpLuot;   // [v19] gõ tìm liên tục: chỉ vẽ kết quả của lần gọi mới nhất
  const [tu,den]=_getACCDNPRange();
  if(showListView){
    // [v12-P3] Supabase RPC
    const tt=document.getElementById('accdnp-f-tt')?.value||'';
    const q=document.getElementById('accdnp-f-search')?.value?.trim()||'';
    // [v13.05] CH truyền p_ma_ch để RPC filter server-side (thay vì client-side)
    const maCH = isCH ? (SESSION.cuaHangMa || null) : null;
    supa.rpc('fn_get_don_nghi_list', {
      p_trang_thai: tt || null,
      p_tu_ngay: tu, p_den_ngay: den,
      p_q: q || null,
      p_ma_ch: maCH
    }).then(({ data: res, error }) => {
      if(luot!==_accDnpLuot) return;
      if(error || !res){_dycVe(listEl,nsLoiHtml('Lỗi tải.'));return;}
      // Adapt: Apps Script trả {tongChoDuyet, theoDon: [{ngay, donList:[]}], theoNV: [...]}
      // RPC mới trả {tongChoDuyet, danhSach: [...]} → group theo ngày
      let ds = res.danhSach || [];
      // [v18.139] Ẩn đơn của NV có phân quyền khỏi tài khoản cửa hàng
      if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function') ds = _locPhanQuyenCH(ds, d => d.maNV || d.ma_nv);
      const map = {};
      ds.forEach(d => {
        if(!map[d.ngayNghi]) map[d.ngayNghi] = [];
        map[d.ngayNghi].push({
          id: d.id,
          maNV: d.maNV,
          tenNV: d.tenNV,
          maCH: d.maCH || '', tenCH: d.cuaHang || '',
          khuVuc: d.khuVuc,
          ngay: d.ngayNghi,
          loaiNghi: d.loaiNghi,
          lyDo: d.lyDo,
          ghiChuNV: d.lyDo || '',
          anhUrl: d.anhUrl,
          trangThai: d.trangThai,
          ghiChuQLNS: d.ghiChuQLNS,
          nguoiDuyet: d.nguoiDuyet,
          createdAt: d.createdAt,
          tuan: ''
        });
      });
      const theoDon = Object.keys(map).sort().reverse().map(ngay => ({
        ngay,
        danhSach: map[ngay],
        soDon: map[ngay].length,
        soChoDuyet: map[ngay].filter(x => x.trangThai === 'Chờ duyệt').length
      }));
      _accDnpData = {
        tongChoDuyet: res.tongChoDuyet || 0,
        theoDon, theoNV: []
      };
      _renderACCDnpQL();
    }).catch((e)=>{if(luot===_accDnpLuot) _dycVe(listEl,_dycTrong(_dycEsc((e&&e.message)||'Lỗi kết nối')));});
  } else {
    // [v12-P3] NV xem
    supa.rpc('fn_get_don_nghi_cua_toi', { p_ma_nv: SESSION.ma })
    .then(({ data: arr, error }) => {
      if(luot!==_accDnpLuot) return;
      if(error || !Array.isArray(arr)){_dycVe(listEl,nsLoiHtml('Lỗi tải.'));return;}
      const theoDon = arr.map(d => ({
        ngay: d.ngayNghi,
        soDon: 1,
        soChoDuyet: d.trangThai === 'Chờ duyệt' ? 1 : 0,
        danhSach: [{
          id: d.id, maNV: SESSION.ma, tenNV: SESSION.ten,
          ngay: d.ngayNghi, loaiNghi: d.loaiNghi, lyDo: d.lyDo,
          anhUrl: d.anhUrl, trangThai: d.trangThai,
          ghiChuQLNS: d.ghiChuQLNS, createdAt: d.createdAt
        }]
      }));
      _accDnpData = {
        tongChoDuyet: arr.filter(d => d.trangThai === 'Chờ duyệt').length,
        theoDon: theoDon, theoNV: []
      };
      _renderACCDnpNV(tu,den);
    }).catch((e)=>{if(luot===_accDnpLuot) _dycVe(listEl,_dycTrong(_dycEsc((e&&e.message)||'Lỗi NV')));});
  }
}

function _renderACCDnpNV(tu,den){
  const listEl=document.getElementById('accdnp-list');
  const theoDonAll=_accDnpData.theoDon||[];
  const theoDon=theoDonAll.filter(g=>g.ngay>=tu&&g.ngay<=den);
  if(!theoDon.length){
    _dycVe(listEl,_dycTrong('Không có đơn nào trong phạm vi.','Chọn "Tất cả" để xem mọi đơn.'));
    return;
  }
  _dycVe(listEl,'<div class="dyc-ds">'+theoDon.map(group=>_dycNhom(group.ngay, group.danhSach, don=>_dycThe({
    ten:_dycEsc(don.tenCH||don.maCH||'Đơn xin nghỉ'), nhan:_dycNhanTT(don.trangThai),
    hang:[['Lý do',_dycEsc(don.lyDo)],['Ngày nghỉ',_dycNgay(don.ngay)],['Gửi đơn',_dycLuc(don.createdAt)],['QLNS',_dycEsc(don.ghiChuQLNS)]],
    anh:don.anhUrl
  }))).join('')+'</div>');
}

// [v18.100] HTML "Gửi đơn: ngày giờ" (thời điểm NV tạo/gửi đơn lên hệ thống)
function _dnpNgayGui(createdAt){
  if(!createdAt) return '';
  try{ const _d=new Date(createdAt); if(isNaN(_d)) return '';
    return '<div style="font-size:11px;color:var(--text-m);margin-top:4px">Gửi đơn: '+pad(_d.getDate())+'/'+pad(_d.getMonth()+1)+'/'+_d.getFullYear()+' '+pad(_d.getHours())+':'+pad(_d.getMinutes())+'</div>';
  }catch(e){ return ''; }
}
function _renderACCDnpQL(){
  // Dùng lại logic renderDonNghiPhep nhưng đổi container
  const listEl=document.getElementById('accdnp-list');
  const theoDon=_accDnpData.theoDon||[];
  if(!theoDon.length){_dycVe(listEl,_dycTrong('Không có đơn nào.'));return;}
  // [v18.213] QL/Admin: Duyệt/Từ chối khi Chờ duyệt + nút XÓA (đơn sai / NV không nghỉ nữa) ở MỌI trạng thái.
  const _canQLx = (typeof _canQuanLyNS==='function' && _canQuanLyNS());
  _dycVe(listEl,'<div class="dyc-ds">'+theoDon.map(group=>_dycNhom(group.ngay, group.danhSach, don=>{
    const choDuyet = don.trangThai==='Chờ duyệt' && _canQLx;
    const _xoaB = _canQLx ? `<button type="button" class="nsh-nut phu" onclick="xoaDonNghi('${don.id}')" title="Xóa đơn (đơn sai hoặc NV không nghỉ nữa) — không hoàn tác">${DYC_IC.rac}Xóa</button>` : '';
    const _duyetB = choDuyet
      ? `<button type="button" class="nsh-nut nguy-phu" onclick="duyetDonNghiById('${don.id}','Từ chối')">${DYC_IC.x}Từ chối</button>
         <button type="button" class="nsh-nut" onclick="duyetDonNghiById('${don.id}','Đã duyệt')">${DYC_IC.tick}Duyệt</button>` : '';
    return _dycThe({
      avatar:_renderAvatar(don.maNV, don.tenNV, 40), ten:_dycEsc(don.tenNV),
      phu:[don.maNV, don.tenCH||don.maCH, don.khuVuc].filter(Boolean).map(_dycEsc).join(' · '), nhan:_dycNhanTT(don.trangThai),
      hang:[['Lý do',_dycEsc(don.lyDo)],['Ngày nghỉ',_dycNgay(don.ngay)],['Gửi đơn',_dycLuc(don.createdAt)],
            ['Người duyệt',don.trangThai!=='Chờ duyệt'?_dycEsc(don.nguoiDuyet):''],['QLNS',_dycEsc(don.ghiChuQLNS)]],
      anh:don.anhUrl, nut:_xoaB+_duyetB, nutLe:!choDuyet
    });
  })).join('')+'</div>');
}

// [v12-FIX] Duyệt đơn nghỉ bằng UUID trực tiếp
async function duyetDonNghiById(dnId, qd){
  if(typeof _canQuanLyNS==='function' && !_canQuanLyNS()){ if(typeof showToast==='function') showToast('Chỉ QLNS hoặc Admin mới được duyệt','warn'); return; }
  let ghiChu = '';
  if(qd==='Từ chối'){
    ghiChu=await dycHoiLyDo('Lý do từ chối đơn này?');
    if(!ghiChu)return;
  }
  // Fade out UI
  const itemEl=document.querySelector(`[data-dnitem="${dnId}"]`);
  _dycGoThe(itemEl);
  // Update local data
  if(_ycData){
    _ycData.donNghi=(_ycData.donNghi||[]).filter(d=>d.id!==dnId);
    const cnt=document.getElementById('yc-bulk-count');
    if(cnt)cnt.textContent=(_ycData.donNghi||[]).length;
    if(!(_ycData.donNghi||[]).length){
      const bar=document.getElementById('yc-bulk-bar');
      if(bar)bar.style.display='none';
    }
    _updateYCDayCounts();
    // [v12-FIX] Update badge ngay lập tức
    const remainDN = (_ycData.donNghi||[]).length;
    const remainGT = (_ycData.giaiTrinh||[]).length;
    const dnBadge=document.getElementById('yc-dn-badge');
    if(dnBadge){dnBadge.textContent=remainDN>0?String(remainDN):'';dnBadge.style.display=remainDN>0?'flex':'none';}
    const accBadge=document.getElementById('acc-duyetyc-badge');
    if(accBadge){const t=remainDN+remainGT;accBadge.textContent=t>0?String(t):'';accBadge.style.display=t>0?'flex':'none';}
  }
  showToast(qd==='Đã duyệt'?'✓ Đã duyệt':'✗ Đã từ chối','ok');
  supa.rpc('fn_duyet_don_nghi',{
    p_id:dnId, p_quyet_dinh:qd,
    p_ma_nguoi_duyet:SESSION.ma,
    p_ghi_chu:ghiChu||null
  }).then(({data:res,error})=>{
    if(error||!res||!res.success) showToast('⚠ '+ ((res&&res.error)||(error&&error.message)||'Lỗi'),'warn');
    else { _silentUpdateAccBadges(); if(currentPage==='donnghi-acc') taiDonNghiACC(); }   // [v19] trang Đơn nghỉ: đổi trạng thái ngay sau khi duyệt
  }).catch(()=>showToast('Mất kết nối','warn'));
}

// [v9.45] Duyệt đề nghị XIN ĐỔI LỊCH (cập nhật lich_ca, trigger trg_after_duyet_lich_ca tự xử lý ca cũ)
async function duyetDoiLichById(lcId, qd) {
  if(typeof _canQuanLyNS==='function' && !_canQuanLyNS()){ if(typeof showToast==='function') showToast('Chỉ QLNS hoặc Admin mới được duyệt','warn'); return; }
  let ghiChu = '';
  if (qd === 'Từ chối') {
    ghiChu = await dycHoiLyDo('Lý do từ chối yêu cầu này?');
    if (!ghiChu) return;
  }
  
  // Fade out
  const itemEl = document.querySelector(`[data-dnitem="${lcId}"]`);
  _dycGoThe(itemEl);
  // Update local
  if (_ycData) {
    _ycData.donNghi = (_ycData.donNghi || []).filter(d => d.id !== lcId);
    const cnt = document.getElementById('yc-bulk-count');
    if (cnt) cnt.textContent = (_ycData.donNghi || []).length;
    if (!(_ycData.donNghi || []).length) {
      const bar = document.getElementById('yc-bulk-bar');
      if (bar) bar.style.display = 'none';
    }
    _updateYCDayCounts();
    const remainDN = (_ycData.donNghi || []).length;
    const remainGT = (_ycData.giaiTrinh || []).length;
    const dnBadge = document.getElementById('yc-dn-badge');
    if (dnBadge) { dnBadge.textContent = remainDN > 0 ? String(remainDN) : ''; dnBadge.style.display = remainDN > 0 ? 'flex' : 'none'; }
    const accBadge = document.getElementById('acc-duyetyc-badge');
    if (accBadge) { const t = remainDN + remainGT; accBadge.textContent = t > 0 ? String(t) : ''; accBadge.style.display = t > 0 ? 'flex' : 'none'; }
  }
  
  showToast(qd === 'Đã duyệt' ? '✓ Đã duyệt yêu cầu đổi lịch' : '✗ Đã từ chối', 'ok');
  
  // Update lich_ca trực tiếp — trigger trg_after_duyet_lich_ca sẽ tự xử lý ca cũ
  try {
    const newStatus = qd === 'Đã duyệt' ? 'DA_DUYET' : 'TU_CHOI';
    // [v18.248] Qua hàm máy chủ (bảng lich_ca đã khóa ghi trực tiếp) — trigger trg_after_duyet_lich_ca vẫn chạy
    const { data: _r, error: _e } = await supa.rpc('fn_lich_ca_duyet_dong', {
      p_ma: SESSION.ma, p_id: lcId, p_trang_thai: newStatus, p_ghi_chu: ghiChu || null });
    const error = _e || ((!_r || !_r.success) ? { message: (_r && _r.error) || 'Không cập nhật được' } : null);
    
    if (error) {
      console.error('[Duyệt XDL] Lỗi:', error);
      showToast('Lỗi cập nhật: ' + error.message, 'warn');
      return;
    }
    _silentUpdateAccBadges();
  } catch (e) {
    console.error('[Duyệt XDL] Catch:', e);
    showToast('Mất kết nối', 'warn');
  }
}

// Hàm duyệt đơn — dùng chung cho cả QLNS page Nhân sự và page Duyệt YC
// [v11.6 Item 1] Fire-and-forget: fade out NGAY, server xử lý ngầm
async function duyetDonNghi(maNV,ngay,tuan,qd,ghiChuQLNS,fromACC){
  if(qd==='Từ chối' && !ghiChuQLNS){
    ghiChuQLNS=await dycHoiLyDo('Lý do từ chối đơn này?');
    if(!ghiChuQLNS)return;
  }
  const itemEl=document.querySelector(`[data-dnitem="${maNV}_${ngay}"]`);

  // [v11.6 Item 1] Fade out / update NGAY trước khi gửi
  if(itemEl){
    if(currentPage==='duyetyc' || currentPage==='nhansu'){
      // Fade out + remove
      itemEl.style.transition='opacity .25s, max-height .25s, margin .25s';
      itemEl.style.opacity='0';
      itemEl.style.maxHeight='0';
      itemEl.style.margin='0';
      setTimeout(() => { try { itemEl.remove(); } catch(e){} }, 260);
      // Update _ycData state NGAY
      if(_ycData){
        _ycData.donNghi = (_ycData.donNghi||[]).filter(d => !(d.maNV===maNV && d.ngay===ngay));
        const bulkCnt = document.getElementById('yc-bulk-count');
        if(bulkCnt) bulkCnt.textContent = (_ycData.donNghi||[]).length;
        if(!(_ycData.donNghi||[]).length){
          const bulkBar = document.getElementById('yc-bulk-bar');
          if(bulkBar) bulkBar.style.display='none';
        }
        _updateYCDayCounts();
      }
    } else if(currentPage==='donnghi-acc'){
      // Update trạng thái tại chỗ
      const badge=itemEl.querySelector('.dnp-badge');
      if(badge){
        badge.classList.remove('dnpb-cho');
        badge.classList.add(qd==='Đã duyệt' ? 'dnpb-ok' : 'dnpb-no');
        badge.textContent = qd==='Đã duyệt' ? '✓ Đã duyệt' : '✗ Từ chối';
      }
      const dwrap = itemEl.querySelector('.ns-duyet-wrap');
      if(dwrap) dwrap.style.display='none';
    }
  }
  showToast((qd==='Đã duyệt'?'✓ Đã duyệt':'✗ Đã từ chối'), 'ok');

  // [v12-P3] Supabase RPC
  (async () => {
    const { data: dn, error: e1 } = await supa.from('don_nghi')
      .select('id').eq('ma_nv', maNV).eq('ngay_nghi', ngay)
      .limit(1).maybeSingle();
    if (e1 || !dn) { showToast('Không tìm thấy đơn để duyệt', 'warn'); return; }
    const { data: res, error } = await supa.rpc('fn_duyet_don_nghi', {
      p_id: dn.id,
      p_quyet_dinh: qd,
      p_ma_nguoi_duyet: SESSION.ma,
      p_ghi_chu: ghiChuQLNS || null
    });
    if(error || !res || !res.success){
      showToast('⚠ ' + ((res && res.error) || (error && error.message) || 'Server lỗi'), 'warn');
    } else {
      _silentUpdateAccBadges();
    }
  })().catch(()=>{
    showToast('Mất kết nối - đang đồng bộ', 'warn');
  });
}

// [v11.4 NS-01 + NS-03a] Cập nhật count trong day-header sau khi remove item
function _updateYCDayCounts(){
  document.querySelectorAll('.yc-day-header').forEach(h => {
    // Đếm dnp-item liền sau header (đến header tiếp theo)
    let count = 0;
    let next = h.nextElementSibling;
    while(next && !next.classList.contains('yc-day-header')){
      if(next.classList.contains('dnp-item') && !next.classList.contains('dnp-removed')) count++;
      next = next.nextElementSibling;
    }
    const badge = h.querySelector('.yc-day-count');
    if(badge) badge.textContent = count;
    // Nếu day không còn item nào → ẩn header
    if(count === 0) h.style.display='none';
  });
  // [v19] Duyệt hết → hiện câu "không có…" thay vì màn trống
  if(currentPage==='duyetyc' && _ycData && !((_ycTab==='donnghi'?_ycData.donNghi:_ycData.giaiTrinh)||[]).length) setTimeout(()=>_renderYC(),280);
}

// ═══════════════════════════════════════════════════════════
// [v10 Yc #5] PAGE DUYỆT YÊU CẦU (QLNS/ADMIN)
// ═══════════════════════════════════════════════════════════
let _ycRange='tatca', _ycTab='donnghi', _ycData=null, _ycSort='moi', _ycLuot=0;
// [req4b] Sort theo ngày cho Duyệt yêu cầu (giữ nguyên search hiện tại khi đổi)
function setYCSort(v){ _ycSort=v||'moi'; if(typeof filterYCLocal==='function') filterYCLocal(); }

function _getYCRange(){
  if(_ycRange==='thangnay')  return _thangNay();
  if(_ycRange==='thangtruoc')return _thangTruoc();
  if(_ycRange==='30ngay')    return _30ngay();
  if(_ycRange==='tatca')     return ['1970-01-01','2999-12-31'];
  if(_ycRange==='tuy'){
    const tu=document.getElementById('yc-tu')?.value;
    const den=document.getElementById('yc-den')?.value;
    const def=_thangNay();
    return [tu||def[0], den||def[1]];
  }
  return ['1970-01-01','2999-12-31'];
}
function setYCRange(r){
  _ycRange=r;
  document.querySelectorAll('.ns-time-tab[data-ycrange]').forEach(b=>{
    b.classList.toggle('active',b.dataset.ycrange===r);
  });
  document.getElementById('yc-daterange').style.display=r==='tuy'?'flex':'none';
  if(r==='tuy'){
    const def=_thangNay();
    if(!document.getElementById('yc-tu').value) document.getElementById('yc-tu').value=def[0];
    if(!document.getElementById('yc-den').value) document.getElementById('yc-den').value=def[1];
  }
  taiDuyetYC();
}
function setYCTab(tab){
  _ycTab=tab;
  document.getElementById('yctab-donnghi').classList.toggle('active',tab==='donnghi');
  document.getElementById('yctab-giaitrinh').classList.toggle('active',tab==='giaitrinh');
  _renderYC();
}
// [v12-FIX] Filter local theo tên NV
function filterYCLocal(){
  const q = (document.getElementById('yc-filter-q')||{}).value || '';
  _renderYC(q.trim().toLowerCase());
}

// [v9.45] Fetch các đề nghị XIN ĐỔI LỊCH (lich_ca CHO_DUYET có tag [XIN ĐỔI LỊCH])
async function _fetchYeuCauDoiLich(tu, den, ttFilter) {
  try {
    // Map filter trạng thái sang enum lich_ca
    let ttArr = ['CHO_DUYET'];  // default chỉ chờ duyệt
    if (ttFilter === 'DA_DUYET') ttArr = ['DA_DUYET'];
    else if (ttFilter === 'TU_CHOI') ttArr = ['TU_CHOI'];
    else if (ttFilter === 'TAT_CA') ttArr = ['CHO_DUYET','DA_DUYET','TU_CHOI','DA_HUY'];
    
    let query = supa
      .from('lich_ca')
      .select('*')
      .like('ghi_chu_nv', '%[XIN ĐỔI LỊCH]%')
      .in('trang_thai', ttArr)
      .order('ngay', { ascending: false });
    
    if (tu) query = query.gte('ngay', tu);
    if (den) query = query.lte('ngay', den);
    if (typeof _laCuaHang==='function' && _laCuaHang() && SESSION.cuaHangMa) query = query.eq('ma_ch', SESSION.cuaHangMa);  // [v18.29] CH chỉ xem đổi lịch tại cửa hàng mình

    const { data, error } = await query;
    if (error) {
      console.warn('[XDL fetch] Lỗi:', error);
      return [];
    }
    return data || [];
  } catch (e) {
    console.warn('[XDL fetch] Catch:', e);
    return [];
  }
}

function taiDuyetYC(){
  if(typeof _chanXemNS==='function' && _chanXemNS()) return;   // [v18.29] ADMIN/QLNS + CH (xem, lọc p_ma_ch); nút duyệt vẫn gate _canQuanLyNS
  const content=document.getElementById('yc-content');
  _dycDangTai(content,'Đang tải...');
  const luot=++_ycLuot;
  const [tu,den]=_getYCRange();
  const ttFilter = (document.getElementById('yc-filter-tt')||{}).value || null;
  // [v12-FIX] Truyền filter trạng thái
  // [v9.45] Parallel: fetch yêu cầu + fetch đề nghị XIN ĐỔI LỊCH
  Promise.all([
    supa.rpc('fn_get_duyet_yeu_cau', { p_tu_ngay: tu, p_den_ngay: den, p_trang_thai: ttFilter || null, p_ma_ch: (typeof _laCuaHang==='function'&&_laCuaHang())?(SESSION.cuaHangMa||null):null }),
    _fetchYeuCauDoiLich(tu, den, ttFilter)
  ])
  .then(([ycRes, doiLichArr]) => {
    const { data: res, error } = ycRes;
    if(luot!==_ycLuot) return;
    if(error || !res){_dycVe(content,nsLoiHtml('Lỗi tải.'));return;}
    
    // [v9.45] Convert lich_ca XIN ĐỔI LỊCH thành format giống donNghi để inject vào UI
    const doiLichItems = (doiLichArr || []).map(lc => {
      // Parse lý do (loại bỏ prefix [XIN ĐỔI LỊCH])
      let lyDoTxt = lc.ghi_chu_nv || '';
      lyDoTxt = lyDoTxt.replace('[XIN ĐỔI LỊCH]', '').trim();
      
      // Mô tả ca cũ → ca mới
      const caCu = lc._ca_cu || '';
      const caMoi = lc.loai === 'Nghỉ phép' 
        ? 'Nghỉ phép' 
        : (lc.ca_lam || 'Đi làm') + (lc.ten_ch_snapshot ? ' · ' + lc.ten_ch_snapshot : '');
      
      return {
        id: lc.id, 
        maNV: lc.ma_nv, 
        tenNV: lc.ten_nv_snapshot || lc.ma_nv,
        cuaHang: lc.ten_ch_snapshot || '',
        khuVuc: lc._khu_vuc || '',
        ngay: lc.ngay, 
        loaiNghi: 'Yêu cầu đổi lịch',  // Phân biệt với đơn nghỉ thường
        lyDo: lyDoTxt,
        anhUrl: '',
        trangThai: lc.trang_thai || 'CHO_DUYET',
        nguoiDuyet: '',
        ghiChuQLNS: lc.ghi_chu_qlns || '',
        ghiChuNV: lyDoTxt,
        maCH: lc.ma_ch || '',
        tenCH: lc.ten_ch_snapshot || '',
        createdAt: lc.created_at,
        tuan: lc.tuan_nam || '',
        _isXinDoiLich: true,  // Flag để render badge cam
        _caCu: caCu,
        _caMoi: caMoi,
        _loaiCaMoi: lc.loai,
        _caLamMoi: lc.ca_lam
      };
    });
    
    // Adapt
    _ycData = {
      donNghi: [
        // Đề nghị XIN ĐỔI LỊCH lên đầu (cam, ưu tiên)
        ...doiLichItems,
        // Đơn nghỉ phép thường
        ...(res.donNghi || []).map(d => ({
          id: d.id, maNV: d.maNV, tenNV: d.tenNV, cuaHang: d.cuaHang,
          khuVuc: d.khuVuc || '',
          ngay: d.ngayNghi, loaiNghi: d.loaiNghi, lyDo: d.lyDo, anhUrl: d.anhUrl,
          trangThai: d.trangThai || 'CHO_DUYET',
          nguoiDuyet: d.nguoiDuyet || '',
          ghiChuQLNS: d.ghiChuQLNS || '',
          ghiChuNV: d.lyDo || '',
          maCH: '', tenCH: d.cuaHang || '',
          createdAt: d.createdAt, tuan: '',
          _isXinDoiLich: false
        }))
      ],
      giaiTrinh: (res.giaiTrinh || []).map(g => ({
        cbId: g.cbId, maNV: g.maNV, tenNV: g.tenNV, cuaHang: g.cuaHang,
        maCh: g.maCh || '', chamCongId: g.chamCongId || '',
        khuVuc: g.khuVuc || '',
        ngay: g.ngay, gio: g.gio, loaiCB: g.loaiCB,
        noiDung: g.noiDung, giaiTrinh: g.giaiTrinh,
        trangThai: g.trangThai || 'DA_GIAI_TRINH',
        nguoiDuyet: g.nguoiDuyet || '',
        thoiGianGiaiTrinh: g.thoiGianGiaiTrinh
      })),
      soDonNghi: doiLichItems.length + (res.donNghi || []).length,
      soGiaiTrinh: (res.giaiTrinh || []).length
    };
    // [v18.140] Ẩn NV có phân quyền khỏi tài khoản CỬA HÀNG (Duyệt yêu cầu: đơn nghỉ + giải trình)
    if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function'){
      _ycData.donNghi   = _locPhanQuyenCH(_ycData.donNghi,   x => x.maNV || x.ma_nv);
      _ycData.giaiTrinh = _locPhanQuyenCH(_ycData.giaiTrinh, x => x.maNV || x.ma_nv);
      _ycData.soDonNghi = _ycData.donNghi.length;
      _ycData.soGiaiTrinh = _ycData.giaiTrinh.length;
    }
    const sDN=_ycData.soDonNghi||0;
    const sGT=_ycData.soGiaiTrinh||0;
    const dnBadge=document.getElementById('yc-dn-badge');
    const gtBadge=document.getElementById('yc-gt-badge');
    if(dnBadge){dnBadge.textContent=sDN>0?String(sDN):'';dnBadge.style.display=sDN>0?'flex':'none';}
    if(gtBadge){gtBadge.textContent=sGT>0?String(sGT):'';gtBadge.style.display=sGT>0?'flex':'none';}
    const accBadge=document.getElementById('acc-duyetyc-badge');
    if(accBadge){
      const tot=sDN+sGT;
      accBadge.textContent=tot>0?String(tot):'';
      accBadge.style.display=tot>0?'flex':'none';
    }
    _renderYC();
  }).catch(()=>{ if(luot===_ycLuot) _dycVe(content,_dycTrong('Lỗi kết nối.')); });
}

function _renderYC(filterQ){
  const content=document.getElementById('yc-content');
  if(!_ycData){return;}
  if(filterQ===undefined) filterQ=((document.getElementById('yc-filter-q')||{}).value||'').trim().toLowerCase();   // [v19] tải lại/đổi tab vẫn giữ chữ đang tìm
  const bulkBar=document.getElementById('yc-bulk-bar');
  const bulkCnt=document.getElementById('yc-bulk-count');
  let ds = _ycTab==='donnghi' ? (_ycData.donNghi||[]) : (_ycData.giaiTrinh||[]);
  // [v12-FIX] Filter local theo tên/mã NV
  if(filterQ){
    ds = ds.filter(d => (d.tenNV||'').nsCo(filterQ) || (d.maNV||'').nsCo(filterQ));
  }
  const ttFilter = (document.getElementById('yc-filter-tt')||{}).value || '';
  // Hiện/ẩn nút duyệt tất cả: chỉ khi filter = chờ duyệt
  if(bulkBar){
    if(ds.length>0 && !ttFilter && !(typeof _laCuaHang==='function'&&_laCuaHang())){  // [v18.28] ẩn "Duyệt tất cả" với CH (chỉ xem)
      bulkBar.style.display='flex';
      if(bulkCnt)bulkCnt.textContent=ds.length;
    } else bulkBar.style.display='none';
  }

  // [v11.4 NS-01] Group theo ngày → sort theo ngày DESC, mỗi nhóm sort theo tên ASC
  const grouped = {};
  ds.forEach(d => {
    const k = d.ngay || '0000-00-00';
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push(d);
  });
  const ngayList = (_ycSort==='cu')
    ? Object.keys(grouped).sort()          // [req4b] cũ nhất trước
    : Object.keys(grouped).sort().reverse(); // mặc định: mới nhất trước
  ngayList.forEach(k => grouped[k].sort((a, b) => (a.tenNV || '').localeCompare(b.tenNV || '', 'vi')));

  const nut=(lop,lenh,chu)=>`<button type="button" class="nsh-nut ${lop}" onclick="${lenh}">${chu}</button>`;
  const quyen=(typeof _canQuanLyNS==='function' && _canQuanLyNS());
  const phu=(...a)=>a.filter(Boolean).map(_dycEsc).join(' · ');
  const ve=motThe=>_dycVe(content,'<div class="dyc-ds">'+ngayList.map(k=>_dycNhom(k,grouped[k],motThe,'yc-day-header')).join('')+'</div>');

  if(_ycTab==='donnghi'){
    if(!ds.length){_dycVe(content,_dycTrong('Không có đơn nghỉ chờ duyệt.'));return;}
    ve(d=>{
      const lyDo=d.ghiChuNV||'';
      let lyDoTxt=lyDo, linkAnh='';
      const pipeIdx=lyDo.indexOf(' | ');
      if(pipeIdx>=0){lyDoTxt=lyDo.substring(0,pipeIdx).trim();linkAnh=lyDo.substring(pipeIdx+3).trim();}
      const ham=d._isXinDoiLich?'duyetDoiLichById':'duyetDonNghiById';
      const cho=d.trangThai==='CHO_DUYET' && quyen;
      return _dycThe({
        thuoc:`data-dnitem="${_dycEsc(d.id||d.maNV+'_'+d.ngay)}"`,
        avatar:_renderAvatar(d.maNV, d.tenNV, 40), ten:_dycEsc(d.tenNV), phu:phu(d.maNV, d.tenCH||d.maCH, d.khuVuc), nhan:_dycNhanTT(d.trangThai),
        hang:[
          d._isXinDoiLich?['Yêu cầu','<b>Đổi lịch</b>'+(d._caMoi?' → '+_dycEsc(d._caMoi):'')]:null,
          ['Lý do',_dycEsc(lyDoTxt)],
          [d._isXinDoiLich?'Ngày đổi':'Ngày nghỉ',_dycNgay(d.ngay)],
          ['Gửi đơn',_dycLuc(d.createdAt)],
          ['Người duyệt',!cho&&d.nguoiDuyet?phu(d.nguoiDuyet,d.ghiChuQLNS):'']
        ],
        anh:linkAnh, anhChu:'Xem ảnh đơn đính kèm',
        nut:cho?nut('nguy-phu',`${ham}('${d.id}','Từ chối')`,DYC_IC.x+'Từ chối')+nut('',`${ham}('${d.id}','Đã duyệt')`,DYC_IC.tick+'Duyệt'):''
      });
    });
  } else {
    // Giải trình cảnh báo
    if(!ds.length){_dycVe(content,_dycTrong('Không có giải trình chờ duyệt.'));return;}
    // [v11.6 Item 4] Sort phụ: đã giải trình lên TRÊN, chưa giải trình xuống DƯỚI
    ngayList.forEach(k => {
      grouped[k].sort((a, b) => {
        const aDaGT = a.giaiTrinh ? 1 : 0;
        const bDaGT = b.giaiTrinh ? 1 : 0;
        if (aDaGT !== bDaGT) return bDaGT - aDaGT; // Đã GT (1) lên trước
        return (a.tenNV || '').localeCompare(b.tenNV || '', 'vi');
      });
    });
    ve(d=>{
      const cbId = d.cbId || d.cbRowIdx || '';
      const xong = d.trangThai==='DA_DUYET'||d.trangThai==='TU_CHOI';
      const cho = (d.trangThai==='DA_GIAI_TRINH'||d.trangThai==='CHUA_GIAI_TRINH') && quyen;
      const sua = _dycEsc(JSON.stringify({cbId:d.cbId,maCh:d.maCh,cuaHang:d.cuaHang,gio:d.gio,ngay:d.ngay,noiDung:d.noiDung}));
      const goi = qd=>`duyetGiaiTrinhYC('${d.maNV}','${d.ngay}','${qd}','${cbId}')`;
      return _dycThe({
        thuoc:`data-gtitem="${_dycEsc(cbId)}"`,
        avatar:_renderAvatar(d.maNV, d.tenNV, 40), ten:_dycEsc(d.tenNV), phu:phu(d.maNV, d.cuaHang, d.khuVuc),
        nhan:xong?_dycNhanTT(d.trangThai):`<span class="dnp-badge nsh-nhan-tt ${d.giaiTrinh?'cho':'loi'}">${d.giaiTrinh?'Đã giải trình':'Chưa giải trình'}</span>`,
        hang:[
          ['Cảnh báo','<b>'+_dycEsc(d.loaiCB)+'</b>'],
          ['Nội dung',_dycEsc(d.noiDung).replace(/\n/g,'<br>')],
          d.giaiTrinh?['Giải trình',_dycEsc(d.giaiTrinh)]:['Giải trình','NV chưa giải trình. Khuyến nghị: chờ NV giải trình trước khi duyệt','loi'],
          ['Thời gian',[_dycEsc(d.gio||''),_dycNgay(d.ngay)].filter(Boolean).join(' · ')],
          ['Người duyệt',cho?'':_dycEsc(d.nguoiDuyet)]
        ],
        nut:cho?nut('nguy-phu',goi('Không duyệt'),DYC_IC.x+'Không duyệt')+
          (d.loaiCB==='BỔ SUNG CA'?nut('phu',`moModalSuaCB(${sua})`,DYC_IC.but+'Sửa'):'')+
          nut('',goi('Duyệt'),DYC_IC.tick+'Duyệt'):''
      });
    });
  }
}

// [v10.85 Yc #1] Duyệt hàng loạt — confirm → batch API → toast kèm nút Hoàn tác 24h
async function duyetTatCa(action){
  if(!_ycData)return;
  const items = _ycTab==='donnghi' ? (_ycData.donNghi||[]) : (_ycData.giaiTrinh||[]);
  if(!items.length){showToast('Không có mục để duyệt.','err');return;}
  const loai = _ycTab==='donnghi' ? 'DON_NGHI' : 'GIAI_TRINH';
  let qd, verb;
  if(_ycTab==='donnghi'){
    qd = action==='ok' ? 'Đã duyệt' : 'Từ chối';
    verb = action==='ok' ? 'duyệt' : 'từ chối';
  } else {
    qd = action==='ok' ? 'Duyệt' : 'Không duyệt';
    verb = action==='ok' ? 'duyệt' : 'không duyệt';
  }
  // [v11.4 NS-03b/LC-03c] App-style confirm
  const ok = await appConfirm(
    `${verb} tất cả ${items.length} yêu cầu?\nBạn có thể Hoàn tác trong 24h.`,
    { title: `${qd} hàng loạt`, okLabel: qd, danger: action!=='ok' }
  );
  if(!ok) return;
  let ghiChuQLNS='';
  if(action==='no' && _ycTab==='donnghi'){
    ghiChuQLNS=await dycHoiLyDo('Lý do từ chối chung (áp dụng cho tất cả)','Từ chối tất cả');
    if(!ghiChuQLNS)return;
  }
  // Mờ toàn bộ list + bulk bar
  document.querySelectorAll('#yc-content .dnp-item').forEach(el=>el.classList.add('duyet-processing'));
  const bulkBar=document.getElementById('yc-bulk-bar');
  if(bulkBar)bulkBar.style.opacity='.5';
  // [v12-P3] Supabase RPC
  (async () => {
    let ids = [];
    if (loai === 'GIAI_TRINH') {
      ids = items.map(d => d.cbId).filter(Boolean);
    } else {
      ids = items.map(d => d.id).filter(Boolean);
    }

    if(!ids.length){
      // Fallback: duyệt từng item bằng RPC riêng
      let ok = 0;
      for(const it of items){
        try {
          if(loai === 'GIAI_TRINH'){
            const { data: r } = await supa.rpc('fn_duyet_canh_bao', {
              p_ma_nv: it.maNV, p_ngay: it.ngay, p_quyet_dinh: qd,
              p_ma_nguoi_duyet: SESSION.ma, p_cb_id: null, p_loai_cb: null, p_gio: null
            });
            if(r && r.success) ok++;
          } else {
            const { data: r } = await supa.rpc('fn_duyet_don_nghi', {
              p_id: it.id || null, p_quyet_dinh: qd,
              p_ma_nguoi_duyet: SESSION.ma, p_ghi_chu: ghiChuQLNS || null
            });
            if(r && r.success) ok++;
          }
        } catch(e){}
      }
      if(bulkBar)bulkBar.style.opacity='1';
      showToast(`✓ Đã ${verb} ${ok}/${items.length} yêu cầu.`, ok>0?'ok':'warn');
      taiDuyetYC();
      _silentUpdateAccBadges();
      return;
    }
    const { data: res, error } = await supa.rpc('fn_duyet_batch', {
      p_loai: loai,
      p_quyet_dinh: qd,
      p_ma_nguoi_duyet: SESSION.ma,
      p_ids: ids,
      p_ghi_chu_qlns: ghiChuQLNS || null
    });
    if(bulkBar)bulkBar.style.opacity='1';
    if(!error && res && res.success){
      const successMsg = `✓ Đã ${verb} ${res.count}/${items.length} yêu cầu.`;
      showToast(successMsg, 'ok');
      taiDuyetYC();
      _silentUpdateAccBadges();
    } else {
      document.querySelectorAll('#yc-content .dnp-item').forEach(el=>el.classList.remove('duyet-processing'));
      showToast((res&&res.error)||(error&&error.message)||'Lỗi batch.','err');
    }
  })().catch(()=>{
    if(bulkBar)bulkBar.style.opacity='1';
    document.querySelectorAll('#yc-content .dnp-item').forEach(el=>el.classList.remove('duyet-processing'));
    showToast('Lỗi kết nối.','err');
  });
}

// [v10.85 Yc #1 UNDO] Toast kèm nút Hoàn tác — lưu token vào localStorage 24h
const UNDO_LS_KEY='_undoTokens';
function _layUndoTokens(){
  try{
    const arr=JSON.parse(localStorage.getItem(UNDO_LS_KEY)||'[]');
    const now=Date.now();
    return arr.filter(t=>t.expiresAt>now);
  } catch(e){return [];}
}
function _luuUndoToken(token, expiresAt, label){
  const arr=_layUndoTokens();
  arr.push({token, expiresAt, label, createdAt:Date.now()});
  localStorage.setItem(UNDO_LS_KEY, JSON.stringify(arr));
}
function _xoaUndoToken(token){
  const arr=_layUndoTokens().filter(t=>t.token!==token);
  localStorage.setItem(UNDO_LS_KEY, JSON.stringify(arr));
}
function showToastVoiHoanTac(msg, token, expiresAt){
  if(!token){showToast(msg,'ok');return;}
  // Lưu token để có thể gọi lại từ menu
  _luuUndoToken(token, expiresAt, msg);
  // [v18.27] Aroma: tắt toast đáy màn hình (kể cả toast Hoàn tác khi duyệt) cho v18 —
  // chỉ để ở chuông. Token ĐÃ lưu (_luuUndoToken) nên vẫn hoàn tác được qua menu.
  try { if (document.body.classList.contains('ns18-shell')) return; } catch (e) {}
  let t=document.getElementById('_toast_undo');
  if(!t){
    t=document.createElement('div');t.id='_toast_undo';
    t.style.cssText='position:fixed;bottom:100px;left:50%;transform:translateX(-50%);padding:12px 18px;border-radius:12px;background:var(--green,#1D9E75);color:white;font-size:13px;font-weight:600;z-index:3001;max-width:340px;box-shadow:0 4px 16px rgba(0,0,0,.2);display:flex;align-items:center;gap:12px';
    document.body.appendChild(t);
  }
  t.innerHTML=`<span style="flex:1">${msg}</span><button style="background:rgba(255,255,255,.25);color:white;border:none;padding:6px 12px;border-radius:8px;font-weight:600;cursor:pointer;font-size:12px" onclick="hoanTacDuyet('${token}')">↩ Hoàn tác</button>`;
  t.style.display='flex';
  clearTimeout(t._h);t._h=setTimeout(()=>{t.style.display='none';},15000); // hiện 15s
}
async function hoanTacDuyet(token){
  // [v11.4 NS-03b] App-style confirm
  const ok = await appConfirm(
    'Các yêu cầu đã duyệt sẽ trở lại trạng thái chờ duyệt.',
    { title: 'Hoàn tác duyệt?', okLabel: 'Hoàn tác', danger: true }
  );
  if(!ok) return;
  // [v12-P3] Tạm thời chưa hỗ trợ undo
  showToast('Tính năng hoàn tác chưa được hỗ trợ trong phiên bản này.', 'warn');
  _xoaUndoToken(token);
  const t=document.getElementById('_toast_undo');if(t)t.style.display='none';
}

function duyetGiaiTrinhYC(maNV,ngay,quyetDinh,cbId){
  if(typeof _canQuanLyNS==='function' && !_canQuanLyNS()){ if(typeof showToast==='function') showToast('Chỉ QLNS hoặc Admin mới được duyệt','warn'); return; }
  // Remove item từ UI ngay
  const itemEl=document.querySelector(`[data-gtitem="${cbId}"]`);
  _dycGoThe(itemEl);
  // Update _ycData state
  if(_ycData){
    _ycData.giaiTrinh = (_ycData.giaiTrinh||[]).filter(d => d.cbId !== cbId);
    const bulkCnt = document.getElementById('yc-bulk-count');
    if(bulkCnt) bulkCnt.textContent = (_ycData.giaiTrinh||[]).length;
    if(!(_ycData.giaiTrinh||[]).length){
      const bulkBar = document.getElementById('yc-bulk-bar');
      if(bulkBar) bulkBar.style.display='none';
    }
    _updateYCDayCounts();
    // [v12-FIX] Badge update ngay
    const rGT=(_ycData.giaiTrinh||[]).length;
    const rDN=(_ycData.donNghi||[]).length;
    const gtB=document.getElementById('yc-gt-badge');
    if(gtB){gtB.textContent=rGT>0?String(rGT):'';gtB.style.display=rGT>0?'flex':'none';}
    const aB=document.getElementById('acc-duyetyc-badge');
    if(aB){const t=rGT+rDN;aB.textContent=t>0?String(t):'';aB.style.display=t>0?'flex':'none';}
  }
  showToast('✓ Đã cập nhật', 'ok');
  // Supabase RPC
  const isUuid = String(cbId).match(/^[0-9a-f]{8}-[0-9a-f]{4}-/);
  supa.rpc('fn_duyet_canh_bao', {
    p_ma_nv: maNV, p_ngay: ngay, p_quyet_dinh: quyetDinh,
    p_ma_nguoi_duyet: SESSION.ma,
    p_cb_id: isUuid ? cbId : null,
    p_loai_cb: null, p_gio: null
  }).then(({ data: res, error }) => {
    if(error || !res || !res.success){
      showToast('⚠ ' + ((res && res.error) || (error && error.message) || 'Lỗi server'), 'warn');
    } else {
      _silentUpdateAccBadges();
    }
  }).catch(()=>{
    showToast('Mất kết nối', 'warn');
  });
}
