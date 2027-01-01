// ═══════════════════════════════════════════════════════════════════════════
//  PHÂN HỆ HOA HỒNG  (hoa hồng cá nhân — nhạy cảm, verify mật khẩu)
//  Dùng lại class .tn-* + .tu-* + style v18 từ TU/TN.
//  Nguồn: sheet HOA HỒNG ONLINE (15 cột A→O). Khớp NV theo Mã NS (cột O).
// ═══════════════════════════════════════════════════════════════════════════
const HH = { pw:null, ma:null, kyList:[], ky:null, data:null, tab:'ONLINE',
             adKy:null, adData:null, adSearch:'', adCH:'', adTab:'ONLINE', adStatFilter:'' };

const HH_KEYS=['stt','ma_nv','ma_bh','ho_ten','chuc_vu','cua_hang','ma_ch','khu_vuc','ngay_vao_lam',
  'dt_chinh','dt_sale','hh_chinh','hh_sale','tong_hh','ghi_chu'];

function _hhEsc(s){ return String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }
function _hhNum(v){ if(v==null||v==='') return 0; const n=(typeof v==='number')?v:parseFloat(String(v).replace(/[^\d.-]/g,'')); return isNaN(n)?0:n; }
function _hhMoney(v){ return Math.round(_hhNum(v)).toLocaleString('vi-VN'); }
function _hhDate(s){ if(s==null||s==='')return''; const t=String(s).trim();
  if(/^\d+(\.\d+)?$/.test(t)){ const n=parseFloat(t); if(n>=20000&&n<80000){ const dt=new Date(Math.round((n-25569)*86400000)); if(!isNaN(dt.getTime())){ const z=x=>(x<10?'0':'')+x; return z(dt.getUTCDate())+'/'+z(dt.getUTCMonth()+1)+'/'+dt.getUTCFullYear(); } } return t; }
  const p=t.slice(0,10).split('-'); return p.length===3?(p[2]+'/'+p[1]+'/'+p[0]):t; }
function _hhLaCH(){ return typeof _laCuaHang==='function' && _laCuaHang(); }
function _hhCellStr(v){ if(v===undefined||v===null)return'';
  if(v instanceof Date){ const d2=new Date(Math.round(v.getTime()/86400000)*86400000), z=x=>(x<10?'0':'')+x;
    return z(d2.getUTCDate())+'/'+z(d2.getUTCMonth()+1)+'/'+d2.getUTCFullYear(); }
  return String(v); }

// ═══ NHÂN VIÊN ═══════════════════════════════════════════════════════════
function hhInitPage(){
  if(_hhLaCH()){ if(typeof showToast==='function') showToast('Mục này không dành cho tài khoản cửa hàng','warn'); try{goToPage('banhang');}catch(e){} return; }
  HH.ma=(typeof SESSION!=='undefined'&&SESSION)?SESSION.ma:null;
  if(typeof TU!=='undefined' && TU && TU.pw){ HH.pw=TU.pw; }
  if(HH.pw){ hhAfterVerify(); } else { hhRenderGate(); }
}
function hhRenderGate(){
  const root=document.getElementById('hh-body'); if(!root) return;
  root.innerHTML=TC.cong({id:'hh-pw',err:'hh-gate-err',fn:'hhVerify',ten:'Xác thực để xem',mo:'Nhập lại mật khẩu đăng nhập để xem hoa hồng của bạn.',nut:'Mở xem'});
  setTimeout(()=>{const i=document.getElementById('hh-pw'); if(i)i.focus();},60);
}
function hhVerify(){
  const inp=document.getElementById('hh-pw'); const pw=inp?inp.value.trim():'';
  const err=document.getElementById('hh-gate-err');
  if(!pw){ if(err)err.textContent='Vui lòng nhập mật khẩu.'; return; }
  const btn=document.querySelector('#hh-body .tc-nut-mo'); if(btn){btn.disabled=true;btn.textContent='Đang xác thực...';}
  supa.rpc('fn_hh_my_kylist',{p_ma:HH.ma,p_password:pw}).then(({data,error})=>{
    if(btn){btn.disabled=false;btn.textContent='Mở xem';}
    if(error||!data||!data.success){ if(err)err.textContent=(data&&data.error)||'Xác thực thất bại.'; return; }
    HH.pw=pw; if(typeof TU!=='undefined'&&TU) TU.pw=pw;
    HH.kyList=data.danhSach||[]; hhAfterVerify();
  }).catch(()=>{ if(btn){btn.disabled=false;btn.textContent='Mở xem';} if(err)err.textContent='Lỗi kết nối.'; });
}
function hhAfterVerify(){
  if(!HH.kyList.length){
    supa.rpc('fn_hh_my_kylist',{p_ma:HH.ma,p_password:HH.pw}).then(({data})=>{ HH.kyList=(data&&data.danhSach)||[]; hhRenderShell(); });
  } else hhRenderShell();
}
function hhRenderShell(){
  const root=document.getElementById('hh-body'); if(!root) return;
  if(!HH.kyList.length){ root.innerHTML=TC.trong('Chưa có kỳ hoa hồng nào.','Khi có phiếu mới, mục này sẽ hiển thị.'); return; }
  if(!HH.ky || !HH.kyList.find(k=>k.ky===HH.ky)) HH.ky=HH.kyList[0].ky;
  root.innerHTML='<div class="nsh-tabs"><button class="nsh-tab hh-tab'+(HH.tab==='ONLINE'?' on':'')+'" data-loai="ONLINE" onclick="hhSwitchTab(\'ONLINE\')">Hoa hồng online</button>'+
    '<button class="nsh-tab hh-tab'+(HH.tab==='CUA_HANG'?' on':'')+'" data-loai="CUA_HANG" onclick="hhSwitchTab(\'CUA_HANG\')">Hoa hồng cửa hàng</button></div>'+
    TC.ky(HH.kyList,HH.ky,'hhLoadKy')+'<div id="hh-slip-wrap"></div>';
  hhLoadKy(HH.ky);
}
function hhSwitchTab(tab){
  HH.tab=tab;
  document.querySelectorAll('#hh-body .hh-tab').forEach(b=>b.classList.toggle('on', b.getAttribute('data-loai')===tab));
  hhRenderData();
}
function hhLoadKy(ky){
  HH.ky=ky;
  TC.chonKy('hh-body',ky);
  const wrap=document.getElementById('hh-slip-wrap'); TC.cho(wrap);
  supa.rpc('fn_hh_my_phieu',{p_ma:HH.ma,p_password:HH.pw,p_ky:ky}).then(({data,error})=>{
    if(HH.ky!==ky) return;   // đã bấm sang kỳ khác → bỏ kết quả về muộn
    TC.xong(wrap);
    if(error||!data||!data.success){ if(wrap)wrap.innerHTML=TC.loi((data&&data.error)||'Không tải được.'); return; }
    HH.data=data; hhRenderData();
  }).catch(()=>{ if(HH.ky!==ky) return; TC.xong(wrap); if(wrap)wrap.innerHTML=TC.loi('Lỗi kết nối.'); });
}
function _hhSlipHtml(d, ky, kyTen, tab, opts){
  opts=opts||{};
  const maNvLine=(d.ma_nv||'')+((d.ma_bh&&d.ma_bh!==d.ma_nv)?' · '+d.ma_bh:'');
  const dtC=_hhNum(d.dt_chinh), dtS=_hhNum(d.dt_sale);
  const hhC=_hhNum(d.hh_chinh), hhS=_hhNum(d.hh_sale);
  const tongHH=_hhNum(d.tong_hh) || (hhC+hhS);
  const R=[], phu=[];
  if(dtC||hhC){ R.push(['Hàng chính (10%)',dtC,hhC]); phu.push(['Hàng chính',_hhMoney(hhC)]); }
  if(dtS||hhS){ R.push(['Hàng sale (3%)',dtS,hhS]); phu.push(['Hàng sale',_hhMoney(hhS)]); }
  let h=TC.dau('Hoa hồng '+(tab==='ONLINE'?'online':'cửa hàng')+' '+_hhEsc(kyTen||ky),'',opts.showChip===false?null:!!opts.xacNhanLuc)+
    TC.tren(TC.tien('Tổng hoa hồng',_hhMoney(tongHH),phu),TC.ai([['Họ và tên',d.ho_ten],['Mã nhân viên',maNvLine],
      ['Cửa hàng',(d.cua_hang||'')+(d.ma_ch?' · '+d.ma_ch:'')],['Chức vụ',d.chuc_vu],['Ngày vào làm',_hhDate(d.ngay_vao_lam)],['Khu vực',d.khu_vuc]]));
  h+='<div class="tc-hh"><table class="nsh-bang"><thead><tr><th class="trai">Loại hàng</th><th class="tien">Doanh thu</th><th class="tien">Hoa hồng</th></tr></thead><tbody>'+
    R.map(r=>'<tr><td class="trai">'+r[0]+'</td><td class="tien">'+_hhMoney(r[1])+'</td><td class="tien">'+_hhMoney(r[2])+'</td></tr>').join('')+
    '<tr class="tong"><td class="trai">Tổng</td><td></td><td class="tien">'+_hhMoney(tongHH)+'</td></tr></tbody></table></div>';
  if(d.ghi_chu) h+='<div class="tc-luuy"><b>Ghi chú:</b> '+_hhEsc(d.ghi_chu)+'</div>';
  return h+_hhNoteHtml(opts.zalo, opts.hanHoi);
}
function _hhNoteHtml(zalo, hanHoi){
  if(!zalo && !hanHoi) return '';
  return TC.luuY('Lưu ý:',['Nếu có thắc mắc, Anh/Chị liên hệ qua Zalo Nhân sự: <b>'+_hhEsc(zalo||'')+'</b>'+(hanHoi?' (trước <b>'+_hhEsc(hanHoi)+'</b>)':'')]);
}
function hhRenderData(){
  const wrap=document.getElementById('hh-slip-wrap'); if(!wrap||!HH.data) return;
  const phieu=(HH.data.phieu||[]).find(p=>p.loai===HH.tab);
  if(!phieu){ wrap.innerHTML=TC.trong(HH.tab==='CUA_HANG'?'Chưa có dữ liệu hoa hồng cửa hàng.':'Chưa có dữ liệu hoa hồng online.'); return; }
  wrap.innerHTML='<div class="nsh-the tc-phieu">'+_hhSlipHtml(phieu.duLieu||{}, HH.data.ky, HH.data.kyTen, HH.tab,
      {zalo:HH.data.zalo, hanHoi:HH.data.hanHoi, xacNhanLuc:phieu.xacNhanLuc})+
    TC.chan({luc:phieu.xacNhanLuc?_hhDt(phieu.xacNhanLuc):'',xn:'hhConfirm('+phieu.id+')',bat:'hhToggleFb()',gui:'hhSendFb('+phieu.id+')',id:'hh-fb',
      goi:'Nếu có sai sót hoặc thắc mắc, nhập tại đây…',td:_hhThreadHtml(phieu.phanHoi)})+'</div>';
}
function _hhDt(s){ if(!s) return ''; const d=new Date(s); return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function _hhThreadHtml(list){ return TC.traoDoi(list,_hhDt); }
function hhToggleFb(){ const f=document.getElementById('hh-fb'); if(f){ f.style.display=f.style.display==='none'?'block':'none'; if(f.style.display==='block'){const i=document.getElementById('hh-fb-inp'); if(i)i.focus();} } }
function hhConfirm(phieuId){
  supa.rpc('fn_hh_confirm',{p_ma:HH.ma,p_password:HH.pw,p_phieu_id:phieuId}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast('Đã xác nhận','ok'); hhLoadKy(HH.ky); }
    else if(typeof showToast==='function') showToast((data&&data.error)||'Lỗi','warn');
  });
}
function hhSendFb(phieuId){
  const i=document.getElementById('hh-fb-inp'); const txt=i?i.value.trim():'';
  if(!txt){ if(typeof showToast==='function')showToast('Nhập nội dung','warn'); return; }
  supa.rpc('fn_hh_feedback',{p_ma:HH.ma,p_password:HH.pw,p_phieu_id:phieuId,p_noi_dung:txt}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast('Đã gửi ý kiến','ok'); hhLoadKy(HH.ky); }
    else if(typeof showToast==='function') showToast((data&&data.error)||'Lỗi','warn');
  });
}

// ═══ ADMIN ═══════════════════════════════════════════════════════════════
function hhAdminInitPage(){
  var _hhQL = (typeof coQuyen==='function') ? coQuyen('hh.quanly')
            : (typeof SESSION!=='undefined'&&SESSION&&(String(SESSION.vaiTro||'').toUpperCase()==='ADMIN'||String(SESSION.vaiTro||'').toUpperCase()==='QLNS'));
  if(!_hhQL){ try{goToPage('home');}catch(e){} return; }
  HH.ma=SESSION.ma;
  if(typeof TU!=='undefined' && TU && TU.pw){ HH.pw=TU.pw; }
  if(!HH.pw){ hhAdminGate(); return; }
  if(HH.adData){ hhAdminShell(); return; }
  // [v19] Mật khẩu lấy từ phiên Tạm ứng nhưng chưa nạp danh sách → nạp, tránh báo nhầm "Chưa có kỳ nào"
  const root=document.getElementById('hh-ad-body'); if(root) root.innerHTML=TC.dangTai();
  supa.rpc('fn_hh_admin_list',{p_ma:HH.ma,p_password:HH.pw,p_ky:null}).then(({data,error})=>{
    if(error||!data||!data.success){ hhAdminGate(); return; }
    HH.adData=data; HH.adKy=data.ky||((data.kyList&&data.kyList[0])?data.kyList[0].ky:null); hhAdminShell();
  }).catch(()=>hhAdminGate());
}
function hhAdminGate(){
  const root=document.getElementById('hh-ad-body'); if(!root) return;
  root.innerHTML=TC.cong({id:'hh-ad-pw',err:'hh-ad-err',fn:'hhAdminVerify',ten:'Xác thực quản trị',mo:'Nhập lại mật khẩu để vào quản lý Hoa hồng.',nut:'Vào quản lý'});
  setTimeout(()=>{const i=document.getElementById('hh-ad-pw'); if(i)i.focus();},60);
}
function hhAdminVerify(){
  let pw=((document.getElementById('hh-ad-pw')||{}).value||'').trim();
  const err=document.getElementById('hh-ad-err');
  if(!pw){ if(err)err.textContent='Nhập mật khẩu.'; return; }
  supa.rpc('fn_hh_admin_list',{p_ma:HH.ma,p_password:pw,p_ky:null}).then(({data,error})=>{
    if(error||!data||!data.success){ if(err)err.textContent=(data&&data.error)||'Thất bại.'; return; }
    HH.pw=pw; if(typeof TU!=='undefined'&&TU) TU.pw=pw;
    HH.adData=data; HH.adKy=data.ky||((data.kyList&&data.kyList[0])?data.kyList[0].ky:null); hhAdminShell();
  });
}
function hhAdminShell(){
  const root=document.getElementById('hh-ad-body'); if(!root) return;
  const co=!!(HH.adData && (HH.adData.kyList||[]).length);
  root.innerHTML=TC.thanhKy((HH.adData&&HH.adData.kyList)||[],HH.adKy,'hhAdminLoad','')+_hhAdSyncCard(!co)+
    '<div id="hh-ad-main">'+(co?'':TC.trong('Chưa có kỳ nào.','Tải CSV để nạp dữ liệu.'))+'</div>';
  if(co) hhAdminRenderMain();
}
function _hhAdSyncCard(moSan){
  const now=new Date(); const defM=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  return TC.dongBo({p:'hh',moSan:moSan,ten:'Đồng bộ hoa hồng',thang:defM,nhanThang:'Tháng',nhap:'hhAdminImport',
    giua:TC.o('Loại','<select id="hh-sync-loai" class="nsh-o"><option value="ONLINE">Hoa hồng online</option><option value="CUA_HANG">Hoa hồng cửa hàng</option></select>',true),
    mo:'Chọn <b>tháng</b> + <b>loại</b> → tải file Excel/CSV chứa dữ liệu hoa hồng (15 cột A→O, cột O = Mã NS).',
    thay:'xóa sạch phiếu loại này tháng này trước khi nạp'});
}
function _hhSyncKy(){ const m=(document.getElementById('hh-sync-month')||{}).value||new Date().toISOString().slice(0,7); return {ky:m, ten:'Tháng '+parseInt(m.slice(5))+', '+m.slice(0,4)}; }
function hhAdminImport(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const k=_hhSyncKy(); const loai=(document.getElementById('hh-sync-loai')||{}).value||'ONLINE';
  const name=(f.name||'').toLowerCase();
  const go=(rows)=>{ inp.value=''; if(!rows.length){ if(typeof showToast==='function')showToast('Không có dòng hợp lệ','warn'); return; } hhAdminDoSync(k.ky,k.ten,loai,rows,f.name); };
  const fail=(m)=>{ inp.value=''; if(typeof showToast==='function')showToast(m,'err'); };
  if(name.endsWith('.csv')){
    const rd=new FileReader();
    rd.onload=()=>{ try{ go(_hhParseCsv(rd.result)); }catch(e){ fail('Lỗi đọc CSV: '+e.message); } };
    rd.onerror=()=>fail('Lỗi đọc CSV'); rd.readAsText(f,'utf-8'); return;
  }
  if(name.endsWith('.xlsx')||name.endsWith('.xls')){
    if(typeof showToast==='function')showToast('Đang đọc Excel…','ok');
    _hhLoadSheetJS().then(XLSX=>{
      const rd=new FileReader();
      rd.onload=()=>{ try{
        const wb=XLSX.read(new Uint8Array(rd.result),{type:'array',cellDates:true});
        const ws=wb.Sheets[wb.SheetNames[0]];
        const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:false,defval:''});
        go(_hhRowsFromMatrix(aoa.slice(1)));
      }catch(e){ fail('Lỗi đọc Excel: '+e.message); } };
      rd.onerror=()=>fail('Lỗi đọc file'); rd.readAsArrayBuffer(f);
    }).catch(e=>fail(e.message||'Không tải được thư viện Excel'));
    return;
  }
  fail('Định dạng không hỗ trợ — chọn .xlsx hoặc .csv');
}
function _hhLoadSheetJS(){
  if(window.XLSX) return Promise.resolve(window.XLSX);
  if(window._xlsxLoading) return window._xlsxLoading;
  window._xlsxLoading=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload=()=>res(window.XLSX); s.onerror=()=>rej(new Error('Không tải được thư viện đọc Excel')); document.head.appendChild(s); });
  return window._xlsxLoading;
}
function _hhRowsFromMatrix(rows2d){
  const out=[];
  for(let i=0;i<rows2d.length;i++){
    const cells=rows2d[i]||[]; const o={};
    for(let c=0;c<HH_KEYS.length;c++){ o[HH_KEYS[c]]=_hhCellStr(cells[c]); }
    const maNv=String(o.ma_nv||'').trim(), maBh=String(o.ma_bh||'').trim();
    if(!maNv && !maBh) continue;
    if(!/\d/.test(maNv) && !/\d/.test(maBh)) continue;
    out.push(o);
  }
  return out;
}
function _hhParseCsv(text){
  const lines=String(text).replace(/\r/g,'').split('\n').filter(l=>l.length);
  return _hhRowsFromMatrix(lines.slice(1).map(_hhCsvLine));
}
function _hhCsvLine(line){ const r=[]; let cur='',q=false; for(let i=0;i<line.length;i++){const ch=line[i]; if(q){ if(ch==='"'){ if(line[i+1]==='"'){cur+='"';i++;} else q=false; } else cur+=ch; } else { if(ch==='"')q=true; else if(ch===','){r.push(cur);cur='';} else cur+=ch; } } r.push(cur); return r; }

async function hhAdminDoSync(ky,ten,loai,rows,fname){
  if(!rows||!rows.length){ if(typeof showToast==='function')showToast('Không nhận được dòng nào.','err'); return; }
  const replace=!!(document.getElementById('hh-sync-replace')||{}).checked;
  if(replace){
    let msg='Sẽ XÓA toàn bộ hoa hồng '+(loai==='ONLINE'?'online':'cửa hàng')+' kỳ '+ky+' rồi ghi '+rows.length+' phiếu mới.';
    const s0=rows[0]||{}; if(s0.ho_ten) msg+='\n\nVD dòng đầu'+(fname?(' ('+fname+')'):'')+': '+s0.ho_ten+(s0.tong_hh?(' · HH '+_hhMoney(s0.tong_hh)+'₫'):'');
    msg+='\n\nThao tác KHÔNG hoàn tác. Tiếp tục?';
    let ok=false;
    if(typeof appConfirm==='function') ok=await appConfirm(msg,{title:'Thay dữ liệu cũ',okLabel:'Xóa & ghi mới',danger:true});
    else ok=confirm(msg);
    if(!ok){ if(typeof showToast==='function')showToast('Đã hủy','ok'); return; }
  }
  const _write=()=>{
    supa.rpc('fn_hh_sync',{p_ma:HH.ma,p_password:HH.pw,p_ky:ky,p_ten:ten,p_loai:loai,p_rows:rows}).then(({data,error})=>{
      if(error||!data||!data.success){ if(typeof showToast==='function')showToast('Lỗi: '+((data&&data.error)||(error&&error.message)),'err'); return; }
      if(typeof showToast==='function')showToast('Đã nạp '+data.so_phieu+' phiếu hoa hồng '+(loai==='ONLINE'?'online':'cửa hàng')+' kỳ '+ky,'ok');
      HH.adKy=ky; supa.rpc('fn_hh_admin_list',{p_ma:HH.ma,p_password:HH.pw,p_ky:ky}).then(({data:d2})=>{ if(d2&&d2.success){HH.adData=d2; hhAdminShell();} });
    });
  };
  if(typeof showToast==='function')showToast('Đang ghi '+rows.length+' phiếu...','ok');
  if(replace){
    supa.rpc('fn_hh_admin_clear',{p_ma:HH.ma,p_password:HH.pw,p_ky:ky,p_loai:loai}).then(({data,error})=>{
      if(error||!data||!data.success){ if(typeof showToast==='function')showToast('Xóa thất bại — hủy ghi.','err'); return; }
      _write();
    }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối.','err'); });
  } else _write();
}
function hhAdminLoad(ky){
  HH.adKy=ky;
  supa.rpc('fn_hh_admin_list',{p_ma:HH.ma,p_password:HH.pw,p_ky:ky}).then(({data,error})=>{
    if(error||!data||!data.success){ if(typeof showToast==='function')showToast('Lỗi tải','err'); return; }
    HH.adData=data; hhAdminRenderMain();
  });
}
function hhAdminRenderMain(){
  const root=document.getElementById('hh-ad-main'); if(!root) return;
  const list=HH.adData.danhSach||[];
  const den=HH.adData.hienAllDen?new Date(HH.adData.hienAllDen):null;
  const hienAllEff=!!HH.adData.hienAll && (!den||den.getTime()>Date.now());
  const online=list.filter(p=>p.loai==='ONLINE'), cuahang=list.filter(p=>p.loai==='CUA_HANG');
  const c={xem:0,xn:0,yk:0}; list.forEach(p=>{ if(p.xemLuc)c.xem++; if(p.xacNhanLuc)c.xn++; if(p.coYkien&&p.chuaTraLoi)c.yk++; });
  const sf=HH.adStatFilter||'';
  const so=(n,l,key,w)=>TC.so(n,l,sf===key,w,"hhAdStatFilter('"+key+"')");
  const chSet=[...new Set(list.map(p=>p.cuaHang||'').filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));
  root.innerHTML='<div class="nsh-so-luoi">'+so(list.length,'Phiếu','')+so(c.xem,'Đã xem','xem')+so(c.xn,'Đã xác nhận','xn')+so(c.yk,'Ý kiến chờ','yk',c.yk>0)+'</div>'+
    TC.moPhieu({p:'hh',on:hienAllEff,bat:'hhAdOpenAll('+(!hienAllEff)+')',st:_hhOpenAllStatus(hienAllEff,den),dur:'hhAdDurChange',
      them:TC.o('Zalo','<input type="text" id="hh-zalo" class="nsh-o" value="'+_hhEsc(HH.adData.zalo||'')+'" placeholder="0902753345" onchange="hhAdSaveConfig()">')+
        TC.o('Hạn hỏi','<input type="text" id="hh-han" class="nsh-o" placeholder="12h ngày 29.12.2026" value="'+_hhEsc(HH.adData.hanHoi||'')+'" onchange="hhAdSaveConfig()">',true)})+
    '<div class="nsh-tabs"><button class="nsh-tab hh-tab'+(HH.adTab==='ONLINE'?' on':'')+'" data-loai="ONLINE" onclick="hhAdSwitchTab(\'ONLINE\')">Online <i>'+online.length+'</i></button>'+
    '<button class="nsh-tab hh-tab'+(HH.adTab==='CUA_HANG'?' on':'')+'" data-loai="CUA_HANG" onclick="hhAdSwitchTab(\'CUA_HANG\')">Cửa hàng <i>'+cuahang.length+'</i></button></div>'+
    TC.loc('hh',HH.adSearch,HH.adCH,chSet,'hhAdFilter')+
    '<div id="hh-ad-tbl"></div>'+TC.xoa(HH.adKy,'hhAdClearResponses','hhAdClearData');
  hhAdRenderTable();
}
function hhAdDurChange(v){ TC.anNgay('hh-openall-date',v); }
function _hhOpenAllStatus(eff,den){
  if(!eff||!den||den.getTime()-Date.now()<=0) return TC.tinhTrang(eff,den);
  const ms=den.getTime()-Date.now(), h=Math.floor(ms/3600000), m=Math.floor((ms%3600000)/60000);
  return TC.nhan('dat','Đang mở · còn '+h+'h'+('0'+m).slice(-2));
}
function hhAdSwitchTab(tab){
  HH.adTab=tab;
  document.querySelectorAll('#hh-ad-main .hh-tab').forEach(b=>b.classList.toggle('on', b.getAttribute('data-loai')===tab));
  hhAdRenderTable();
}
function hhAdFilter(){ HH.adSearch=((document.getElementById('hh-ad-search')||{}).value||'').trim(); HH.adCH=((document.getElementById('hh-ad-ch')||{}).value||''); hhAdRenderTable(); }
function hhAdStatFilter(key){ HH.adStatFilter=(HH.adStatFilter===key?'':key); hhAdminRenderMain(); }
function hhAdRenderTable(){
  const box=document.getElementById('hh-ad-tbl'); if(!box||!HH.adData) return;
  let list=(HH.adData.danhSach||[]).filter(p=>p.loai===HH.adTab);
  const q=(HH.adSearch||'').toLowerCase();
  if(q) list=list.filter(p=>String(p.hoTen||'').toLowerCase().indexOf(q)>=0 || String(p.maNV||'').toLowerCase().indexOf(q)>=0 || String(p.maBH||'').toLowerCase().indexOf(q)>=0);
  if(HH.adCH) list=list.filter(p=>String(p.cuaHang||'')===HH.adCH);
  const sf=HH.adStatFilter||'';
  if(sf==='xem') list=list.filter(p=>p.xemLuc);
  else if(sf==='xn') list=list.filter(p=>p.xacNhanLuc);
  else if(sf==='yk') list=list.filter(p=>p.coYkien&&p.chuaTraLoi);
  const hienAllEff=!!HH.adData.hienAll && (!HH.adData.hienAllDen || new Date(HH.adData.hienAllDen).getTime()>Date.now());
  if(!list.length){ box.innerHTML=TC.trong((HH.adData.danhSach||[]).some(p=>p.loai===HH.adTab)?'Không có phiếu khớp bộ lọc':'Chưa có phiếu.'); return; }
  box.innerHTML=TC.bang('<th class="trai">Nhân viên</th><th>Cửa hàng</th><th class="tien">Tổng HH</th><th>Trạng thái</th><th>Hiện</th>',
    list.map(p=>TC.hang({ten:p.hoTen||p.maNV,ma:p.maBH||p.maNV,ch:p.cuaHang,tien:_hhMoney(p.tongHH),nhan:TC.tt(p),mo:"hhAdViewSlip('"+_hhEsc(p.maNV)+"')",
      gat:TC.gat(p.hien||hienAllEff,hienAllEff?'':"hhAdToggleOne('"+p.maNV+"')",'Hiện phiếu của '+(p.hoTen||p.maNV))})).join(''));
}
function hhAdOpenAll(v){
  let den=null;
  if(v){
    const dur=((document.getElementById('hh-openall-dur')||{}).value)||'0';
    if(dur==='date'){ const dv=(document.getElementById('hh-openall-date')||{}).value; if(!dv){ if(typeof showToast==='function')showToast('Chọn ngày giờ tự tắt','warn'); return; } den=new Date(dv).toISOString(); }
    else if(dur!=='0'){ den=new Date(Date.now()+parseInt(dur)*3600000).toISOString(); }
  }
  supa.rpc('fn_hh_admin_toggle',{p_ma:HH.ma,p_password:HH.pw,p_ky:HH.adKy,p_all:!!v,p_den:den}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast(v?'Đã mở tất cả':'Đã ẩn tất cả','ok'); hhAdminLoad(HH.adKy); }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}
function hhAdToggleOne(maNV){
  supa.rpc('fn_hh_admin_toggle',{p_ma:HH.ma,p_password:HH.pw,p_ky:HH.adKy,p_ma_nv:maNV}).then(({data})=>{
    if(data&&data.success) hhAdminLoad(HH.adKy);
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}

function hhAdViewSlip(maNV){
  const list=HH.adData&&HH.adData.danhSach||[];
  const p=list.find(r=>r.maNV===maNV && r.loai===HH.adTab);
  if(!p){ if(typeof showToast==='function')showToast('Không tìm thấy phiếu.','warn'); return; }
  const d=p.duLieu||{};
  if(!d.ho_ten && !d.ma_nv){ if(typeof showToast==='function')showToast('Chưa có dữ liệu chi tiết — chị chạy SQL cập nhật rồi tải lại.','warn'); return; }
  const kyTen=HH.adData&&HH.adData.kyList?((HH.adData.kyList.find(k=>k.ky===HH.adKy)||{}).ten||HH.adKy):HH.adKy;
  const ov=TC.hop('hh-apv-ov',()=>hhAdCloseSlip());
  ov.innerHTML=TC.hopPhieu('Phiếu hoa hồng · '+_hhEsc(p.hoTen||p.maNV),'hhAdCloseSlip()',_hhSlipHtml(d, HH.adKy, kyTen, HH.adTab, {zalo:HH.adData.zalo, hanHoi:HH.adData.hanHoi, xacNhanLuc:p.xacNhanLuc}));
  ov.classList.add('show');
}
function hhAdCloseSlip(){ const ov=document.getElementById('hh-apv-ov'); if(ov){ ov.classList.remove('show'); ov.innerHTML=''; } }
function hhAdSaveConfig(){
  const zalo=((document.getElementById('hh-zalo')||{}).value||'').trim()||null;
  const han=((document.getElementById('hh-han')||{}).value||'').trim()||null;
  supa.rpc('fn_hh_admin_config',{p_ma:HH.ma,p_password:HH.pw,p_ky:HH.adKy,p_zalo:zalo,p_han_hoi:han}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast('Đã lưu','ok'); if(HH.adData){HH.adData.zalo=zalo;HH.adData.hanHoi=han;} }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}

async function _hhHoi(msg,ten){ return typeof appConfirm==='function' ? await appConfirm(msg,{title:ten,okLabel:'Xóa',danger:true}) : confirm(msg); }
async function hhAdClearResponses(){
  if(!await _hhHoi('Xóa phản hồi NV kỳ '+HH.adKy+'?\nReset "đã xem/xác nhận" + xóa ý kiến.\nKhông hoàn tác được.','Xóa phản hồi')) return;
  supa.rpc('fn_hh_admin_clear_responses',{p_ma:HH.ma,p_password:HH.pw,p_ky:HH.adKy}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast('Đã xóa phản hồi','ok'); hhAdminLoad(HH.adKy); }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}
async function hhAdClearData(){
  if(!await _hhHoi('XÓA TOÀN BỘ dữ liệu kỳ '+HH.adKy+'?\nXóa sạch phiếu để nạp lại.\nKhông hoàn tác được.','Xóa dữ liệu kỳ')) return;
  supa.rpc('fn_hh_admin_clear',{p_ma:HH.ma,p_password:HH.pw,p_ky:HH.adKy}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast('Đã xóa '+((data.so_phieu)||0)+' phiếu','ok'); hhAdminLoad(HH.adKy); }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}

/* Globals */
window.hhInitPage=hhInitPage; window.hhVerify=hhVerify; window.hhLoadKy=hhLoadKy;
window.hhSwitchTab=hhSwitchTab;
window.hhAdminInitPage=hhAdminInitPage; window.hhAdminVerify=hhAdminVerify;
window.hhAdminImport=hhAdminImport; window.hhAdminLoad=hhAdminLoad;
window.hhAdSwitchTab=hhAdSwitchTab; window.hhAdFilter=hhAdFilter;
window.hhAdOpenAll=hhAdOpenAll; window.hhAdToggleOne=hhAdToggleOne;
window.hhAdViewSlip=hhAdViewSlip; window.hhAdCloseSlip=hhAdCloseSlip; window.hhAdSaveConfig=hhAdSaveConfig;
window.hhAdClearResponses=hhAdClearResponses; window.hhAdClearData=hhAdClearData;
window.hhConfirm=hhConfirm; window.hhSendFb=hhSendFb; window.hhToggleFb=hhToggleFb;
window.hhAdDurChange=hhAdDurChange; window.hhAdStatFilter=hhAdStatFilter;
