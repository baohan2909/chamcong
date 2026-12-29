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
function _hhWho(l,v){ return '<div><span>'+_hhEsc(l)+'</span><b>'+(_hhEsc(v)||'—')+'</b></div>'; }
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
  root.innerHTML='<div class="tn-gate">'+
    '<div class="tn-gate-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>'+
    '<div class="tn-gate-t">Xác thực để xem</div>'+
    '<div class="tn-gate-s">Nhập lại mật khẩu đăng nhập để xem hoa hồng của bạn.</div>'+
    '<input id="hh-pw" class="tn-inp" type="password" placeholder="Mật khẩu" autocomplete="current-password" onkeydown="if(event.key===\'Enter\')hhVerify()">'+
    '<div id="hh-gate-err" class="tn-err"></div>'+
    '<button class="tn-btn-ok" onclick="hhVerify()">Mở xem</button></div>';
  setTimeout(()=>{const i=document.getElementById('hh-pw'); if(i)i.focus();},60);
}
function hhVerify(){
  const inp=document.getElementById('hh-pw'); const pw=inp?inp.value.trim():'';
  const err=document.getElementById('hh-gate-err');
  if(!pw){ if(err)err.textContent='Vui lòng nhập mật khẩu.'; return; }
  const btn=document.querySelector('#hh-body .tn-gate .tn-btn-ok'); if(btn){btn.disabled=true;btn.textContent='Đang xác thực...';}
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
  if(!HH.kyList.length){
    root.innerHTML='<div class="tn-empty"><div class="tn-empty-ic">📭</div><div>Chưa có kỳ hoa hồng nào.</div><div class="tn-empty-s">Khi có phiếu mới, mục này sẽ hiển thị.</div></div>';
    return;
  }
  if(!HH.ky || !HH.kyList.find(k=>k.ky===HH.ky)) HH.ky=HH.kyList[0].ky;
  const kySel=HH.kyList.map(k=>'<option value="'+k.ky+'"'+(k.ky===HH.ky?' selected':'')+'>'+_hhEsc(k.ten||k.ky)+'</option>').join('');
  root.innerHTML='<div class="tn-ky-bar"><select class="tn-sel" onchange="hhLoadKy(this.value)" style="font-weight:600">'+kySel+'</select></div>'+
    '<div class="hh-tabs"><button class="hh-tab'+(HH.tab==='ONLINE'?' on':'')+'" onclick="hhSwitchTab(\'ONLINE\')">Hoa hồng online</button>'+
    '<button class="hh-tab'+(HH.tab==='CUA_HANG'?' on':'')+'" onclick="hhSwitchTab(\'CUA_HANG\')">Hoa hồng cửa hàng</button></div>'+
    '<div id="hh-slip-wrap"><div class="tn-loading">Đang tải...</div></div>';
  hhLoadKy(HH.ky);
}
function hhSwitchTab(tab){
  HH.tab=tab;
  document.querySelectorAll('#hh-body .hh-tab').forEach(b=>b.classList.toggle('on', b.textContent.indexOf(tab==='ONLINE'?'online':'cửa hàng')>=0));
  hhRenderData();
}
function hhLoadKy(ky){
  HH.ky=ky;
  const wrap=document.getElementById('hh-slip-wrap'); if(wrap)wrap.innerHTML='<div class="tn-loading">Đang tải...</div>';
  supa.rpc('fn_hh_my_phieu',{p_ma:HH.ma,p_password:HH.pw,p_ky:ky}).then(({data,error})=>{
    if(error||!data||!data.success){ if(wrap)wrap.innerHTML='<div class="tn-empty">'+_hhEsc((data&&data.error)||'Không tải được.')+'</div>'; return; }
    HH.data=data; hhRenderData();
  }).catch(()=>{ if(wrap)wrap.innerHTML='<div class="tn-empty">Lỗi kết nối.</div>'; });
}
function _hhSlipHtml(d, ky, kyTen, tab, opts){
  opts=opts||{};
  const maNvLine=(d.ma_nv||'')+((d.ma_bh&&d.ma_bh!==d.ma_nv)?' · '+d.ma_bh:'');
  let h='<div class="tn-slip">';
  const daXN=!!opts.xacNhanLuc;
  h+='<div class="tn-slip-head"><div><div class="tn-kicker">HOA HỒNG · Kỳ '+_hhEsc((ky||'').replace('-','/'))+'</div>'+
     '<div class="tn-slip-title">Hoa hồng '+(tab==='ONLINE'?'online':'cửa hàng')+' '+_hhEsc(kyTen||ky)+'</div></div>'+
     (opts.showChip!==false?'<span class="tn-chip '+(daXN?'ok':'live')+'"><span class="tn-dot"></span>'+(daXN?'Đã xác nhận':'Đang mở')+'</span>':'')+'</div>';
  h+='<div class="tn-who">'+
     _hhWho('Họ và tên', d.ho_ten)+
     _hhWho('Mã nhân viên', maNvLine)+
     _hhWho('Cửa hàng', (d.cua_hang||'')+(d.ma_ch?' · '+d.ma_ch:''))+
     _hhWho('Chức vụ', d.chuc_vu)+
     _hhWho('Ngày vào làm', _hhDate(d.ngay_vao_lam))+
     _hhWho('Khu vực', d.khu_vuc)+
     '</div>';
  h+='<div class="hh-tbl-wrap"><table class="hh-tbl"><thead><tr><th>Loại hàng</th><th class="r">Doanh thu</th><th class="r">Hoa hồng</th></tr></thead><tbody>';
  const dtC=_hhNum(d.dt_chinh), dtS=_hhNum(d.dt_sale);
  const hhC=_hhNum(d.hh_chinh), hhS=_hhNum(d.hh_sale);
  const tongHH=_hhNum(d.tong_hh) || (hhC+hhS);
  if(dtC||hhC) h+='<tr><td>Hàng chính (10%)</td><td class="r">'+_hhMoney(dtC)+'</td><td class="r">'+_hhMoney(hhC)+'</td></tr>';
  if(dtS||hhS) h+='<tr><td>Hàng sale (3%)</td><td class="r">'+_hhMoney(dtS)+'</td><td class="r">'+_hhMoney(hhS)+'</td></tr>';
  h+='<tr class="hh-total"><td><b>Tổng</b></td><td></td><td class="r"><b>'+_hhMoney(tongHH)+'</b></td></tr>';
  h+='</tbody></table></div>';
  if(d.ghi_chu){ h+='<div class="hh-note"><span>Ghi chú:</span> '+_hhEsc(d.ghi_chu)+'</div>'; }
  h+=_hhNoteHtml(opts.zalo, opts.hanHoi);
  h+='</div>';
  return h;
}
function _hhNoteHtml(zalo, hanHoi){
  if(!zalo && !hanHoi) return '';
  let h='<div class="tu-note" style="margin:14px 18px 8px"><div class="hd">Lưu ý:</div><ul>';
  h+='<li>Nếu có thắc mắc, Anh/Chị liên hệ qua Zalo Nhân sự: <span class="zalo">'+_hhEsc(zalo||'')+'</span>'+(hanHoi?' (trước <b>'+_hhEsc(hanHoi)+'</b>)':'')+'</li>';
  h+='</ul><div class="thanks">Trân trọng!</div></div>';
  return h;
}
function hhRenderData(){
  const wrap=document.getElementById('hh-slip-wrap'); if(!wrap||!HH.data) return;
  const phieuArr=HH.data.phieu||[];
  const phieu=phieuArr.find(p=>p.loai===HH.tab);
  if(!phieu){
    wrap.innerHTML='<div class="tn-empty" style="margin-top:16px">'+
      (HH.tab==='CUA_HANG'?'Chưa có dữ liệu hoa hồng cửa hàng.':'Chưa có dữ liệu hoa hồng online.')+'</div>';
    return;
  }
  const daXN=!!phieu.xacNhanLuc;
  let h=_hhSlipHtml(phieu.duLieu||{}, HH.data.ky, HH.data.kyTen, HH.tab,
    {zalo:HH.data.zalo, hanHoi:HH.data.hanHoi, xacNhanLuc:phieu.xacNhanLuc});
  h+='<div class="tn-slip-foot">';
  if(!daXN){
    h+='<div class="tn-actions"><button class="tn-btn-ok wide" onclick="hhConfirm('+phieu.id+')">Đã xem &amp; xác nhận</button>'+
       '<button class="tn-btn-ghost" onclick="hhToggleFb()">Gửi ý kiến</button></div>';
  } else {
    h+='<div class="tn-confirmed">✓ Bạn đã xác nhận lúc '+_hhEsc(_hhDt(phieu.xacNhanLuc))+'</div>'+
       '<button class="tn-btn-ghost" onclick="hhToggleFb()" style="margin-top:8px">Gửi ý kiến</button>';
  }
  h+='<div id="hh-fb" class="tn-fb" style="display:none"><textarea id="hh-fb-inp" class="tn-ta" placeholder="Nếu có sai sót hoặc thắc mắc, nhập tại đây…"></textarea><button class="tn-btn-teal" onclick="hhSendFb('+phieu.id+')">Gửi</button></div>';
  h+=_hhThreadHtml(phieu.phanHoi)+'</div>';
  wrap.innerHTML=h;
}
function _hhDt(s){ if(!s) return ''; const d=new Date(s); return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function _hhThreadHtml(list){
  if(!list||!list.length) return '';
  let h='<div class="tn-thread"><div class="tn-thread-l">Trao đổi</div>';
  list.forEach(m=>{ h+='<div class="tn-msg '+(m.nguoi==='NV'?'nv':'ad')+'">'+_hhEsc(m.noiDung)+'<small>'+(m.nguoi==='NV'?'Bạn':'Quản trị')+' · '+_hhEsc(_hhDt(m.luc))+'</small></div>'; });
  return h+'</div>';
}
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
  if(HH.pw) hhAdminShell(); else hhAdminGate();
}
function hhAdminGate(){
  const root=document.getElementById('hh-ad-body'); if(!root) return;
  root.innerHTML='<div class="tn-gate"><div class="tn-gate-t">Xác thực quản trị</div>'+
    '<div class="tn-gate-s">Nhập lại mật khẩu để vào quản lý Hoa hồng.</div>'+
    '<input id="hh-ad-pw" class="tn-inp" type="password" placeholder="Mật khẩu" onkeydown="if(event.key===\'Enter\')hhAdminVerify()">'+
    '<div id="hh-ad-err" class="tn-err"></div><button class="tn-btn-ok" onclick="hhAdminVerify()">Vào quản lý</button></div>';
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
  root.innerHTML=_hhAdSyncCard()+'<div id="hh-ad-main"></div>';
  if(HH.adData && (HH.adData.kyList||[]).length) hhAdminRenderMain();
  else document.getElementById('hh-ad-main').innerHTML='<div class="tn-empty" style="margin-top:14px">Chưa có kỳ nào. Tải CSV để nạp dữ liệu.</div>';
}
function _hhAdSyncCard(){
  const kySel=(HH.adData&&HH.adData.kyList||[]).map(k=>'<option value="'+k.ky+'"'+(k.ky===HH.adKy?' selected':'')+'>'+_hhEsc(k.ten||k.ky)+'</option>').join('');
  const now=new Date(); const defM=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  return '<div class="tn-card"><div class="tn-ad-top"><div><div class="tn-ad-title">Đồng bộ hoa hồng</div>'+
    '<div class="tn-ad-sub">Chọn <b>tháng</b> + <b>loại</b> → tải file Excel/CSV chứa dữ liệu hoa hồng (15 cột A→O, cột O = Mã NS).</div></div>'+
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end">'+
      (kySel?'<select class="tn-sel" title="Xem kỳ đã có" onchange="hhAdminLoad(this.value)">'+kySel+'</select>':'')+
    '</div></div>'+
    '<div class="tn-sync-row">'+
      '<div class="tn-fld"><label>Tháng</label><input id="hh-sync-month" class="tn-inp sm" type="month" value="'+defM+'"></div>'+
      '<div class="tn-fld"><label>Loại</label><select id="hh-sync-loai" class="tn-sel sm"><option value="ONLINE">Hoa hồng online</option><option value="CUA_HANG">Hoa hồng cửa hàng</option></select></div>'+
      '<label class="tn-btn-ghost tn-file">Tải Excel/CSV<input type="file" accept=".xlsx,.xls,.csv" style="display:none" onchange="hhAdminImport(this)"></label>'+
    '</div>'+
    '<label class="tn-sync-replace"><input type="checkbox" id="hh-sync-replace" checked> <b>Thay dữ liệu cũ</b> — xóa sạch phiếu loại này tháng này trước khi nạp</label>'+
    '</div>';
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
  function _hhStat(n,l,key,w){return '<div class="tn-stat'+(w?' warn':'')+(sf===key?' active':'')+'" onclick="hhAdStatFilter(\''+key+'\')"><div class="n">'+n+'</div><div class="l">'+l+'</div></div>';}
  let h='<div class="tn-stats">'+
    _hhStat(list.length,'Phiếu','all')+_hhStat(c.xem,'Đã xem','xem')+_hhStat(c.xn,'Đã xác nhận','xn')+_hhStat(c.yk,'Ý kiến chờ','yk',c.yk>0)+'</div>';
  h+='<div class="tn-card"><div class="tn-openall">'+
     '<label class="tn-tgl-lbl">Mở tất cả kỳ này <button class="tn-tgl'+(hienAllEff?' on':'')+'" onclick="hhAdOpenAll('+(!hienAllEff)+')"></button></label>'+
     '<select id="hh-openall-dur" class="tn-sel sm" onchange="hhAdDurChange(this.value)" title="Thời hạn mở"><option value="0">Vĩnh viễn</option><option value="24">Trong 24 giờ</option><option value="72">Trong 3 ngày</option><option value="168">Trong 7 ngày</option><option value="date">Đến ngày…</option></select>'+
     '<input id="hh-openall-date" type="datetime-local" class="tn-inp sm" style="display:none">'+
     _hhOpenAllStatus(hienAllEff,den)+
     '<label class="tn-tgl-lbl">Hạn hồi <input type="text" id="hh-han" class="tn-inp sm" style="min-width:150px" placeholder="12h ngày 29.12.2026" value="'+_hhEsc(HH.adData.hanHoi||'')+'" onchange="hhAdSaveConfig()"></label>'+
     '<label class="tn-tgl-lbl">Zalo <input type="text" id="hh-zalo" class="tn-inp sm" style="min-width:120px" value="'+_hhEsc(HH.adData.zalo||'')+'" placeholder="0902753345" onchange="hhAdSaveConfig()"></label>'+
     '</div></div>';
  h+='<div class="hh-tabs" style="margin:12px 0"><button class="hh-tab'+(HH.adTab==='ONLINE'?' on':'')+'" onclick="hhAdSwitchTab(\'ONLINE\')">Online ('+online.length+')</button>'+
     '<button class="hh-tab'+(HH.adTab==='CUA_HANG'?' on':'')+'" onclick="hhAdSwitchTab(\'CUA_HANG\')">Cửa hàng ('+cuahang.length+')</button></div>';
  const chSet=[...new Set(list.map(p=>p.cuaHang||'').filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));
  h+='<div class="tn-ad-tools"><div class="tn-ad-search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>'+
     '<input id="hh-ad-search" type="search" placeholder="Tìm tên hoặc mã nhân viên…" value="'+_hhEsc(HH.adSearch||'')+'" oninput="hhAdFilter()"></div>'+
     '<select id="hh-ad-ch" class="tn-sel sm" onchange="hhAdFilter()"><option value="">Tất cả cửa hàng ('+chSet.length+')</option>'+
       chSet.map(ch=>'<option value="'+_hhEsc(ch)+'"'+(HH.adCH===ch?' selected':'')+'>'+_hhEsc(ch)+'</option>').join('')+'</select></div>';
  h+='<div id="hh-ad-tbl"></div>';
  h+='<div class="tn-card tn-danger"><div class="tn-danger-t">Vùng xóa dữ liệu · kỳ '+_hhEsc(HH.adKy||'')+'</div><div class="tn-danger-row">'+
     '<button class="tn-btn-danger" onclick="hhAdClearResponses()">↺ Xóa phản hồi NV<small>Reset "đã xem/xác nhận" + xóa ý kiến</small></button>'+
     '<button class="tn-btn-danger solid" onclick="hhAdClearData()">Xóa toàn bộ dữ liệu kỳ<small>Xóa sạch phiếu để nạp lại</small></button>'+
     '</div><div class="tn-danger-note">Thao tác không hoàn tác được.</div></div>';
  root.innerHTML=h;
  hhAdRenderTable();
}
function hhAdDurChange(v){ const d=document.getElementById('hh-openall-date'); if(d)d.style.display=(v==='date')?'':'none'; }
function _hhOpenAllStatus(eff,den){
  if(!eff) return '<span class="tn-openall-st">Đang ẩn với NV</span>';
  if(!den) return '<span class="tn-openall-st">Đang mở · vĩnh viễn</span>';
  if(den.getTime()-Date.now()<=0) return '<span class="tn-openall-st">Đã hết hạn (ẩn)</span>';
  const pad=n=>('0'+n).slice(-2);
  const ms=den.getTime()-Date.now(), h=Math.floor(ms/3600000), m=Math.floor((ms%3600000)/60000);
  return '<span class="tn-openall-st">Đang mở · còn '+h+'h'+pad(m)+'</span>';
}
function hhAdSwitchTab(tab){
  HH.adTab=tab;
  document.querySelectorAll('#hh-ad-main .hh-tab').forEach(b=>b.classList.toggle('on', b.textContent.indexOf(tab==='ONLINE'?'Online':'Cửa hàng')>=0));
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
  let h='<table class="tn-tbl"><thead><tr><th>Nhân viên</th><th>Cửa hàng</th><th class="r">Tổng HH</th><th>Trạng thái</th><th>Hiện</th></tr></thead><tbody>';
  list.forEach(p=>{
    const st=p.xacNhanLuc?'<span class="tn-pill p-ok">Đã xác nhận</span>':p.xemLuc?'<span class="tn-pill p-xem">Đã xem</span>':'<span style="color:var(--tn-ink3);font-size:12px">Chưa xem</span>';
    h+='<tr class="hh-row-click" onclick="hhAdViewSlip(\''+_hhEsc(p.maNV)+'\')"><td><b>'+_hhEsc(p.hoTen||p.maNV)+'</b><br><small>'+_hhEsc(p.maBH||p.maNV)+'</small></td>'+
       '<td>'+_hhEsc(p.cuaHang||'—')+'</td><td class="r">'+_hhMoney(p.tongHH)+'</td>'+
       '<td>'+st+'</td>'+
       '<td><button class="tn-tgl sm'+((p.hien||hienAllEff)?' on':'')+'" '+(hienAllEff?'disabled':'onclick="event.stopPropagation();hhAdToggleOne(\''+p.maNV+'\')"')+'></button></td></tr>';
  });
  h+='</tbody></table>'+(list.length?'':'<div class="tn-empty" style="margin-top:8px">Chưa có phiếu.</div>');
  box.innerHTML=h;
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
  let h='<div class="hh-modal-overlay" onclick="if(event.target===this)this.remove()"><div class="hh-modal">';
  h+='<div class="hh-modal-close" onclick="this.closest(\'.hh-modal-overlay\').remove()">&times;</div>';
  h+=_hhSlipHtml(d, HH.adKy, kyTen, HH.adTab, {zalo:HH.adData.zalo, hanHoi:HH.adData.hanHoi});
  h+='</div></div>';
  document.body.insertAdjacentHTML('beforeend', h);
}
function hhAdSaveConfig(){
  const zalo=((document.getElementById('hh-zalo')||{}).value||'').trim()||null;
  const han=((document.getElementById('hh-han')||{}).value||'').trim()||null;
  supa.rpc('fn_hh_admin_config',{p_ma:HH.ma,p_password:HH.pw,p_ky:HH.adKy,p_zalo:zalo,p_han_hoi:han}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast('Đã lưu','ok'); if(HH.adData){HH.adData.zalo=zalo;HH.adData.hanHoi=han;} }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}

function hhAdClearResponses(){
  if(!confirm('Xóa phản hồi NV kỳ '+HH.adKy+'?\nReset "đã xem/xác nhận" + xóa ý kiến.\nKhông hoàn tác được.')) return;
  supa.rpc('fn_hh_admin_clear_responses',{p_ma:HH.ma,p_password:HH.pw,p_ky:HH.adKy}).then(({data})=>{
    if(data&&data.success){ if(typeof showToast==='function')showToast('Đã xóa phản hồi','ok'); hhAdminLoad(HH.adKy); }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}
function hhAdClearData(){
  if(!confirm('XÓA TOÀN BỘ dữ liệu kỳ '+HH.adKy+'?\nXóa sạch phiếu để nạp lại.\nKhông hoàn tác được.')) return;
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
window.hhAdViewSlip=hhAdViewSlip; window.hhAdSaveConfig=hhAdSaveConfig;
window.hhAdClearResponses=hhAdClearResponses; window.hhAdClearData=hhAdClearData;
window.hhConfirm=hhConfirm; window.hhSendFb=hhSendFb; window.hhToggleFb=hhToggleFb;
window.hhAdDurChange=hhAdDurChange; window.hhAdStatFilter=hhAdStatFilter;
