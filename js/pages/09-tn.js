// ═══════════════════════════════════════════════════════════════════════════
//  PHÂN HỆ TN  (bảng thu nhập cá nhân — nhạy cảm, verify mật khẩu server-side)
//  Tên hiển thị chỉ "TN". Không branding Nón Sơn. Style theo hệ v18.
// ═══════════════════════════════════════════════════════════════════════════
const TN = { pw:null, ma:null, kyList:[], ky:null, phieu:null,
             adKy:null, adData:null, adThreadId:null,
             syncUrl:(localStorage.getItem('tn_sync_url')||'https://script.google.com/macros/s/AKfycbzfADOEO_MzIMyWyzYyVgMHuLgYdX0Ks1Jh1QXY0dZxL_Edn1LxhKfFpaFnR4xikBW0Cg/exec'),
             syncSecret:'' };  // [v18.35] secret CHỈ giữ trong phiên (memory), KHÔNG lưu localStorage — Aroma: không lưu key trên máy

function _tnLaCH(){ return typeof _laCuaHang==='function' && _laCuaHang(); }
function _tnEsc(s){ return String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }
function _tnNum(v){ if(v==null||v==='') return 0; const n=(typeof v==='number')?v:parseFloat(String(v).replace(/[^\d.-]/g,'')); return isNaN(n)?0:n; }
function _tnMoney(v){ const n=Math.round(_tnNum(v)); return n.toLocaleString('vi-VN'); }
function _tnHasVal(v){ if(v==null||v==='') return false; if(typeof v==='number') return v!==0; const s=String(v).trim(); if(!s||s==='0') return false; return _tnNum(v)!==0 || /[a-zA-Z]/.test(s); }
function _tnGio(v){ const n=_tnNum(v); return n? n.toLocaleString('vi-VN',{maximumFractionDigits:1})+' giờ' : ''; }
function _tnMaskStk(v){ const s=String(v||'').replace(/\s/g,''); return s.length>4 ? '•••• '+s.slice(-4) : s; }

// ═══ [v19] KHUÔN DÙNG CHUNG cho TN · Tạm ứng · Hoa hồng (chỉ dựng HTML, không có logic) ═══
// Ba phân hệ gọi cùng các hàm này nên màn nhân viên giống hệt nhau, màn quản lý giống hệt nhau.
const TC=(function(){
  const P={
    khoa:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    dat:'<path d="M20 6L9 17l-5-5"/>',
    phieu:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    loi:'<circle cx="12" cy="12" r="9"/><path d="M12 7.500v5M12 16.200v.1"/>',
    dongbo:'<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.510 9a9 9 0 0 1 14.850-3.360L23 10M1 14l4.640 4.360A9 9 0 0 0 20.490 15"/>',
    tep:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
    chinh:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    xoa:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
    lai:'<path d="M1 4v6h6"/><path d="M3.510 15a9 9 0 1 0 2.130-9.360L1 10"/>',
    dong:'<path d="M18 6L6 18M6 6l12 12"/>',
    mui:'<path d="M9 18l6-6-6-6"/>',
    chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'
  };
  const ic=(n,c)=>'<svg'+(c?' class="'+c+'"':'')+' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P[n]+'</svg>';
  const e=s=>_tnEsc(s);
  const nhan=(loai,t)=>'<span class="nsh-nhan-tt '+loai+'">'+t+'</span>';
  const o={ic:ic,nhan:nhan};
  // ── trạng thái trống / lỗi / đang tải ──
  o.trong=(t,s,h)=>'<div class="nsh-the"><div class="nsh-trong">'+ic(h||'phieu')+'<b>'+t+'</b>'+(s?e(s):'')+'</div></div>';
  o.loi=t=>o.trong(e(t),'','loi');
  o.dangTai=()=>'<div class="nsh-the"><div class="nsh-trong"><span class="tc-quay"></span>Đang tải...</div></div>';
  // Đổi kỳ: còn nội dung cũ thì giữ và làm mờ, chưa có mới hiện "Đang tải"
  o.cho=w=>{ if(!w) return; if(w.querySelector('.tc-phieu')) w.classList.add('tc-mo-di'); else w.innerHTML=o.dangTai(); };
  o.xong=w=>{ if(w) w.classList.remove('tc-mo-di'); };
  // ── cổng mật khẩu ──
  o.cong=c=>'<div class="nsh-the tc-cong"><div class="tc-cong-ic">'+ic('khoa')+'</div><h3>'+c.ten+'</h3><p>'+c.mo+'</p>'+
    '<div class="nsh-truong"><label for="'+c.id+'">Mật khẩu</label><input id="'+c.id+'" class="nsh-o" type="password" placeholder="Nhập mật khẩu" autocomplete="current-password" onkeydown="if(event.key===\'Enter\')'+c.fn+'()"></div>'+
    '<div id="'+c.err+'" class="tc-loi" role="alert"></div><button class="nsh-nut full tc-nut-mo" onclick="'+c.fn+'()">'+c.nut+'</button></div>';
  // ── màn nhân viên ──
  o.ky=(list,ky,fn)=>'<div class="nsh-chips" role="group" aria-label="Chọn kỳ">'+list.map(k=>'<button class="nsh-chip tn-ky-chip'+(k.ky===ky?' on':'')+'" data-ky="'+e(k.ky)+'" onclick="'+fn+'(\''+k.ky+'\')">'+e(k.ten||k.ky)+'</button>').join('')+'</div>';
  o.chonKy=(goc,ky)=>document.querySelectorAll('#'+goc+' .tn-ky-chip').forEach(c=>c.classList.toggle('on',c.getAttribute('data-ky')===ky));
  o.dau=(ten,phu,daXN)=>'<div class="tc-ph-dau"><div><div class="tc-ph-ten">'+ten+'</div>'+(phu?'<div class="tc-ph-phu">'+phu+'</div>':'')+'</div>'+
    (daXN==null?'':daXN?nhan('dat','Đã xác nhận'):nhan('','Đang mở'))+'</div>';
  o.tien=(l,so,phu)=>'<div class="tc-tien"><div class="tc-tien-chinh"><span>'+l+'</span><b>'+so+' <i>₫</i></b></div>'+
    (phu.length?'<div class="tc-tien-phu">'+phu.map(x=>'<div><span>'+x[0]+'</span><b>'+x[1]+'</b></div>').join('')+'</div>':'')+'</div>';
  o.ai=ds=>'<div class="tc-ai">'+ds.map(x=>'<div><span>'+e(x[0])+'</span><b>'+(e(x[1])||'—')+'</b></div>').join('')+'</div>';
  o.tren=(tien,ai)=>'<div class="tc-tren">'+tien+ai+'</div>';
  // Nhóm dòng của phiếu. c.mo = số nhóm mở sẵn · c.tongRieng = giữ nhóm chỉ có dòng tổng · c.cong = tính nhóm "sum"
  o.nhom=(d,groups,chuan,c)=>{
    const M=[];
    (groups||[]).filter(g=>!(g&&g.header)).forEach((g,gi)=>{
      if(g.hidden) return;
      const het=(g.rows||[]).map(chuan), co=!!(c.cong&&g.sum);
      const rows=het.filter(r=>_tnHasVal(d[r.key])||r.fmt==='num0'||r.showZero);
      if(!rows.length&&!(c.tongRieng&&(g.total||co))) return;
      const am=g.neg?'−':''; let tong='';
      if(g.total) tong=am+_tnMoney(d[g.total]);
      else if(co) tong=am+_tnMoney(het.reduce((s,r)=>s+(r.fmt==='money'&&!r.noSum?_tnNum(d[r.key]):0),0));
      const soTong=tong?'<b class="tc-nh-so'+(g.neg?' am':'')+'">'+tong+'</b>':'';
      if(!rows.length){ M.push([1,'<div class="tc-nh tong"><div class="tc-nh-dau"><span>'+e(g.name)+'</span>'+soTong+'</div></div>']); return; }
      const mo=gi<c.mo;
      M.push([mo?rows.length+1.3:1.3,'<div class="tc-nh'+(mo?' open':'')+'"><button class="tc-nh-dau" aria-expanded="'+mo+'" onclick="TC.gap(this)">'+ic('mui','tc-nh-mui')+'<span>'+e(g.name)+'</span>'+soTong+'</button><div class="tc-nh-than">'+
        rows.map(r=>{ const v=d[r.key], f=r.fmt;
          const t=f==='money'?am+_tnMoney(v):f==='gio'?_tnGio(v):f==='stk'?_tnMaskStk(v):f==='num0'?String(Math.round(_tnNum(v))):e(v);
          return '<div class="tc-dg"><span>'+e(r.label)+'</span><b class="'+(f==='txt'?'chu':'')+(g.neg&&f==='money'?' am':'')+'">'+t+'</b></div>'; }).join('')+'</div></div>']);
    });
    if(!M.length) return '';
    // Máy tính: chia 2 cột cân theo số dòng, mở/gập không làm nhóm nhảy cột
    const nua=M.reduce((s,m)=>s+m[0],0)/2; let n=0,A='',B='';
    M.forEach((m,i)=>{ if(M.length<3||i===0||n+m[0]/2<=nua) A+=m[1]; else B+=m[1]; n+=m[0]; });
    return '<div class="tc-nhoms'+(B?'':' mot')+'"><div>'+A+'</div>'+(B?'<div>'+B+'</div>':'')+'</div>';
  };
  o.gap=b=>{ const m=b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded',m); };
  o.luuY=(dau,dong)=>'<div class="tc-luuy"><b>'+dau+'</b><ul>'+dong.map(x=>'<li>'+x+'</li>').join('')+'</ul><div>Trân trọng!</div></div>';
  o.traoDoi=(list,gio)=>(!list||!list.length)?'':'<div class="tc-td"><div class="nsh-nhan">Trao đổi</div>'+list.map(m=>'<div class="tc-tin '+(m.nguoi==='NV'?'nv':'ad')+'">'+e(m.noiDung)+'<small>'+(m.nguoi==='NV'?'Bạn':'Quản trị')+' · '+e(gio(m.luc))+'</small></div>').join('')+'</div>';
  o.chan=c=>'<div class="tc-ph-chan">'+
    (c.luc?'<div class="nsh-bao dat">'+ic('dat')+'<span>Bạn đã xác nhận lúc '+e(c.luc)+'</span></div>':'')+
    '<div class="nsh-hang-nut"><button class="nsh-nut phu" onclick="'+c.bat+'">Gửi ý kiến</button>'+(c.luc?'':'<button class="nsh-nut" onclick="'+c.xn+'">Đã xem &amp; xác nhận</button>')+'</div>'+
    '<div id="'+c.id+'" class="tc-yk" style="display:none"><textarea id="'+c.id+'-inp" class="nsh-o" aria-label="Ý kiến" placeholder="'+c.goi+'"></textarea><button class="nsh-nut" onclick="'+c.gui+'">Gửi</button></div>'+c.td+'</div>';
  // ── hộp nổi ──
  o.hop=(id,dong)=>{ let ov=document.getElementById(id); if(!ov){ ov=document.createElement('div'); ov.id=id; ov.className='nsh-nen tc-ov'; ov.onclick=ev=>{ if(ev.target===ov) dong(); }; document.body.appendChild(ov); } return ov; };
  o.hopPhieu=(ten,fn,than)=>'<div class="nsh-hop" role="dialog" aria-modal="true"><div class="nsh-hop-dau"><h3>'+ten+'</h3><button class="nsh-icon" onclick="'+fn+'" aria-label="Đóng">'+ic('dong')+'</button></div><div class="nsh-hop-than"><div class="tc-phieu">'+than+'</div></div></div>';
  // ── màn quản lý ──
  o.thanhKy=(list,ky,fn,cfg)=>(!list.length&&!cfg)?'':'<div class="tc-thanh">'+
    (list.length?'<div class="nsh-truong"><label>Kỳ đang xem</label><select class="nsh-o" onchange="'+fn+'(this.value)">'+list.map(k=>'<option value="'+e(k.ky)+'"'+(k.ky===ky?' selected':'')+'>'+e(k.ten||k.ky)+'</option>').join('')+'</select></div>':'')+
    (cfg?'<button class="nsh-nut phu" onclick="'+cfg+'" title="Cấu hình cột dữ liệu & hiển thị phiếu">'+ic('chinh')+'Cấu hình</button>':'')+'</div>';
  // c: {p tiền tố id, ten, mo, thang, giua, dongBo, nhap, moSan}
  o.dongBo=c=>'<details class="nsh-the tc-db"'+(c.moSan?' open':'')+'><summary><span class="nsh-dong-ic">'+ic('dongbo')+'</span><span class="nsh-dong-chu"><b>'+c.ten+'</b></span>'+ic('mui','nsh-mui')+'</summary>'+
    '<div class="tc-db-than"><p class="nsh-muc-phu">'+c.mo+'</p><div class="tc-o">'+
      '<div class="nsh-truong full"><label for="'+c.p+'-sync-month">'+c.nhanThang+'</label><input id="'+c.p+'-sync-month" class="nsh-o" type="month" value="'+c.thang+'"></div>'+c.giua+'</div>'+
    '<label class="tc-tich"><input type="checkbox" id="'+c.p+'-sync-replace" checked><span><b>Thay dữ liệu cũ</b> — '+c.thay+'</span></label>'+
    '<div class="nsh-hang-nut"><label class="nsh-nut'+(c.dongBo?' phu':'')+'">'+ic('tep')+'Tải Excel/CSV<input type="file" accept=".xlsx,.xls,.csv" style="display:none" onchange="'+c.nhap+'(this)"></label>'+
      (c.dongBo?'<button class="nsh-nut" onclick="'+c.dongBo+'()">'+ic('dongbo')+'Đồng bộ ngay</button>':'')+'</div></div></details>';
  o.secret=id=>'<div class="nsh-truong full"><label for="'+id+'">Secret (không lưu)</label><input id="'+id+'" class="nsh-o" type="password" placeholder="Nhập secret" autocomplete="off"></div>';
  o.so=(n,l,chon,cho,fn)=>'<button type="button" class="nsh-so tc-so'+(chon?' on':'')+(cho?' cho':'')+'" aria-pressed="'+!!chon+'" onclick="'+fn+'"><span>'+l+'</span><b>'+n+'</b></button>';
  o.gat=(on,fn,ten)=>'<button type="button" class="tc-gat'+(on?' on':'')+'" role="switch" aria-checked="'+!!on+'" aria-label="'+e(ten)+'" '+(fn?'onclick="'+fn+'"':'disabled title="Đang mở tất cả"')+'></button>';
  o.o=(nhanO,inp,full,an)=>'<div class="nsh-truong'+(full?' full':'')+(an?' tc-an':'')+'"><label>'+nhanO+'</label>'+inp+'</div>';
  // c: {p, on, bat, st, dur, them}
  o.moPhieu=c=>'<div class="nsh-the"><div class="tc-mo"><div><b>Mở tất cả kỳ này</b>'+c.st+'</div>'+o.gat(c.on,c.bat,'Mở tất cả kỳ này')+'</div><div class="tc-o">'+
    o.o('Thời hạn mở','<select id="'+c.p+'-openall-dur" class="nsh-o" onchange="'+c.dur+'(this.value)"><option value="0">Vĩnh viễn</option><option value="24">Trong 24 giờ</option><option value="72">Trong 3 ngày</option><option value="168">Trong 7 ngày</option><option value="date">Đến ngày…</option></select>')+
    o.o('Tự ẩn lúc','<input id="'+c.p+'-openall-date" type="datetime-local" class="nsh-o">',true,true)+c.them+'</div></div>';
  o.anNgay=(id,v)=>{ const d=document.getElementById(id); if(d) d.parentElement.classList.toggle('tc-an',v!=='date'); };
  o.tinhTrang=(eff,den,id)=>!eff?nhan('mo','Đang ẩn với NV'):!den?nhan('dat','Đang mở · vĩnh viễn'):(den.getTime()-Date.now()<=0)?nhan('mo','Đã hết hạn (ẩn)')
    :'<span class="nsh-nhan-tt dat"'+(id?' id="'+id+'" data-den="'+den.toISOString()+'"':'')+'>Đang mở…</span>';
  o.loc=(p,q,ch,chSet,fn)=>'<div class="nsh-loc tc-loc"><input id="'+p+'-ad-search" type="search" class="nsh-o tim full" aria-label="Tìm nhân viên" placeholder="Tìm tên hoặc mã nhân viên…" value="'+e(q||'')+'" oninput="'+fn+'()">'+
    '<select id="'+p+'-ad-ch" class="nsh-o" aria-label="Lọc cửa hàng" onchange="'+fn+'()"><option value="">Tất cả cửa hàng ('+chSet.length+')</option>'+chSet.map(x=>'<option value="'+e(x)+'"'+(ch===x?' selected':'')+'>'+e(x)+'</option>').join('')+'</select></div>';
  o.bang=(dau,than)=>'<div class="nsh-bang-khung tc-bang-khung"><table class="nsh-bang tc-bang"><thead><tr>'+dau+'</tr></thead><tbody>'+than+'</tbody></table></div>';
  // c: {ten, ma, ch, tien, nhan, gat, mo}
  o.hang=c=>'<tr class="tc-h"><td class="trai"><button class="tc-ten" onclick="'+c.mo+'" title="Xem phiếu"><b>'+e(c.ten)+'</b><small>'+e(c.ma)+'</small></button></td><td class="tc-ch">'+e(c.ch||'—')+'</td><td class="tien">'+c.tien+'</td><td class="tc-tt">'+c.nhan+'</td><td class="tc-g">'+c.gat+'</td></tr>';
  o.hangYk=(p,id,ten,moi,fn)=>'<tr class="tc-h-yk"><td colspan="5" class="trai"><button class="tc-yk-mo" onclick="'+fn+'(\''+id+'\',this)">'+ic('chat')+'<span>Xem &amp; trả lời ý kiến của '+e(ten)+'</span>'+(moi?nhan('cho','mới'):'')+ic('mui','tc-nh-mui')+'</button><div class="tc-yk-than" id="'+p+'-thr-'+id+'" style="display:none"></div></td></tr>';
  o.traLoi=(id,fn)=>'<div class="tc-yk"><textarea class="nsh-o" id="'+id+'" aria-label="Trả lời nhân viên" placeholder="Trả lời nhân viên..."></textarea><button class="nsh-nut" onclick="'+fn+'">Gửi trả lời</button></div>';
  // Nhãn trạng thái một phiếu — một cách gọi cho cả ba phân hệ
  o.tt=p=>{
    if(p.coYkien) return p.chuaTraLoi?nhan('cho','Có ý kiến'):nhan('dat','Đã phản hồi');
    const s=p.trangThai; if(s==='AN') return nhan('mo','Chưa mở'); if(s==='MO') return nhan('mo','Đã mở'); if(s==='CO_YKIEN') return nhan('cho','Có ý kiến'); if(s==='HOAN_TAT') return nhan('dat','Hoàn tất');
    if(p.xacNhanLuc||s==='DA_XAC_NHAN') return nhan('dat','Đã xác nhận');
    if(p.xemLuc||s==='DA_XEM') return nhan('','Đã xem');
    return nhan('mo',s?e(s):'Chưa xem'); };
  o.xoa=(ky,f1,f2)=>'<div class="nsh-the tc-xoa"><div class="nsh-muc-ten">Vùng xóa dữ liệu · kỳ '+e(ky||'')+'</div><p class="nsh-muc-phu">Thao tác không hoàn tác được.</p>'+
    '<div class="tc-xoa-d"><div class="nsh-dong-chu"><b>Xóa phản hồi NV</b><span>Reset "đã xem/xác nhận" + xóa ý kiến</span></div><button class="nsh-nut nguy-phu" onclick="'+f1+'()">'+ic('lai')+'Xóa phản hồi</button></div>'+
    '<div class="tc-xoa-d"><div class="nsh-dong-chu"><b>Xóa toàn bộ dữ liệu kỳ</b><span>Xóa sạch phiếu để nạp lại từ đầu</span></div><button class="nsh-nut nguy" onclick="'+f2+'()">'+ic('xoa')+'Xóa dữ liệu</button></div></div>';
  return o;
})();
window.TC=TC;

// ─── Nhóm hiển thị phiếu (chỉ render dòng có giá trị) ───
// [v18.185] Layout phiếu lương MỚI theo mẫu in I–X (format 61 cột).
//   - sum:true → TỔNG nhóm = cộng các dòng 'money' (bỏ dòng có cờ noSum=phần tử thứ 5).
//     Dòng giờ/ngày (gio/num0) KHÔNG phải money → tự động không cộng.
//   - Nhóm có total:'<key>' → lấy tổng từ cột (IV* dùng cột, VII/VIII/IX dùng cột).
const TN_GROUPS = [
  { header:true, name:'Thông tin nhân viên', accent:'#1E5F63', rows:[
    ['ho_ten','Họ và tên','txt'], ['ngay_vao_lam','Ngày vào làm','txt'],
    ['ma_bh','Mã NV','txt'], ['ma_nv','MSNV2','txt'],
    ['tham_nien','Số năm thâm niên','txt'], ['so_nguoi_phu_thuoc','Số NPT','num0'] ] },
  { name:'Thu nhập thỏa thuận', accent:'#2E8B57', sum:true, rows:[
    ['luong_cb','Mức lương chính','money'], ['hieu_qua_cv','HQCV','money'],
    ['bhxh_tham_gia','Mức đóng BHXH','money',false,true] ] },   // BHXH: hiển thị nhưng KHÔNG cộng vào tổng
  { name:'Thu nhập thực tế', accent:'#2E8B57', sum:true, rows:[
    ['tong_gio_cong','Giờ công thực tế','gio'], ['gio_chuan','Công chính','gio'], ['thanh_tien','Thành tiền 1','money'],
    ['gio_15','Tăng ca ngày thường','gio'], ['tangca_15','Thành tiền 1.5','money'],
    ['gio_x2','Tăng ca ngày nghỉ hàng tuần','gio'], ['tangca_20','Thành tiền 2','money'],
    ['gio_x3','Tăng ca lễ','gio'], ['tangca_30','Thành tiền 3','money'],
    ['cong_nang_suat','Công năng suất','gio'], ['luong_nang_suat','Lương năng suất','money'],
    ['luong_hqcv','Lương HQCV','money'], ['pc_trach_nhiem','PC-TN (CĐ thực tế)','money'] ] },
  { name:'Ngày phép, chế độ', accent:'#4A5670', sum:true, rows:[
    ['tong_ngay_nghi','Tổng cộng (Số ngày không làm việc)','num0'], ['phep_su_dung','Phép năm, CĐ, Lễ, Tết','num0'],
    ['tien_luong_ngay_nghi','Tiền lương ngày nghỉ','money'], ['phep_con_lai','Phép tồn (cuối kỳ)','num0'],
    ['thanhtoan_phep_nam','Trả phép (nghỉ việc)','money'] ] },
  { name:'Hoa hồng', accent:'#CBA45A', sum:true, rows:[
    ['hh_xuat_sac','HH xuất sắc','money'], ['hh_dungca_ch','HH Đứng ca CH','money'], ['hh_dungca_db','HH đứng ca ĐB','money'],
    ['online_tiktok','HH Tiktok','money'], ['sale_hoahong','HH sale đội','money'], ['sale_tai_ch','HH sale','money'],
    ['hh_khac','HH khác','money'] ] },
  { name:'Các khoản khác', accent:'#CBA45A', sum:true, rows:[
    ['cong_tac_phi','Công tác phí','money'], ['ho_tro_khac','Thu nhập khác','money'], ['tong_com','Tổng cơm','money'],
    ['truy_linh','Truy lĩnh','money'], ['truy_thu','Truy thu','money'], ['tien_tham_nien','Thâm niên','money'] ] },
  { name:'Các khoản trừ', accent:'#C6373C', total:'tong_phai_tru', neg:true, rows:[
    ['tong_tam_ung','Tạm ứng','money'], ['bhxh_105','Tổng BHXH','money'], ['thue_tncn','Thuế TNCN','money'] ] },
  { name:'Tổng thu nhập', accent:'#1E5F63', total:'tong_thu_nhap', rows:[] },
  { name:'Thực lãnh', accent:'#2E8B57', total:'tong_thuc_lanh', rows:[] },
  { name:'Thông tin tài khoản', accent:'#CBA45A', rows:[
    ['tk_ten','Tên','txt'], ['tk_stk','Số tài khoản','stk'],
    ['tk_nganhang','Ngân hàng','txt'], ['tk_chinhanh','Chi nhánh','txt'], ['tk_gmail','Email','txt'] ] },
];
// [Cấu hình phiếu] Lộ nhóm hiển thị MẶC ĐỊNH để engine SLIPCFG đọc + cho admin tuỳ chỉnh giao diện phiếu.
try{ window.TN_GROUPS_DEFAULT = TN_GROUPS; }catch(e){}

// ═══ NHÂN VIÊN ═══════════════════════════════════════════════════════════
function tnInitPage(){
  if(_tnLaCH()){ if(typeof showToast==='function') showToast('Mục này không dành cho tài khoản cửa hàng','warn'); try{goToPage('banhang');}catch(e){} return; }
  TN.ma = (typeof SESSION!=='undefined'&&SESSION)?SESSION.ma:null;
  if(TN.pw){ tnAfterVerify(); } else { tnRenderGate(); }
}
function tnRenderGate(){
  const root=document.getElementById('tn-body'); if(!root) return;
  root.innerHTML=TC.cong({id:'tn-pw',err:'tn-gate-err',fn:'tnVerify',ten:'Xác thực để xem',mo:'Nhập lại mật khẩu đăng nhập để mở thông tin của bạn.',nut:'Mở thông tin'});
  setTimeout(()=>{const i=document.getElementById('tn-pw'); if(i)i.focus();},60);
}
function tnVerify(){
  const inp=document.getElementById('tn-pw'); const pw=inp?inp.value.trim():'';
  const err=document.getElementById('tn-gate-err');
  if(!pw){ if(err)err.textContent='Vui lòng nhập mật khẩu.'; return; }
  const btn=document.querySelector('#tn-body .tc-nut-mo'); if(btn){btn.disabled=true;btn.textContent='Đang xác thực...';}
  supa.rpc('fn_tn_my_kylist',{p_ma:TN.ma,p_password:pw}).then(({data,error})=>{
    if(btn){btn.disabled=false;btn.textContent='Mở thông tin';}
    if(error||!data||!data.success){ if(err)err.textContent=(data&&data.error)||'Xác thực thất bại.'; return; }
    TN.pw=pw; TN.kyList=data.danhSach||[]; tnAfterVerify();
  }).catch(()=>{ if(btn){btn.disabled=false;btn.textContent='Mở thông tin';} if(err)err.textContent='Lỗi kết nối.'; });
}
function tnAfterVerify(){
  if(!TN.kyList.length){
    supa.rpc('fn_tn_my_kylist',{p_ma:TN.ma,p_password:TN.pw}).then(({data})=>{ TN.kyList=(data&&data.danhSach)||[]; tnRenderShell(); });
  } else tnRenderShell();
}
function tnRenderShell(){
  const root=document.getElementById('tn-body'); if(!root) return;
  if(!TN.kyList.length){ root.innerHTML=TC.trong('Chưa có kỳ nào được mở cho bạn.','Khi có thông tin mới, mục này sẽ hiển thị.'); return; }
  if(!TN.ky || !TN.kyList.find(k=>k.ky===TN.ky)) TN.ky=TN.kyList[0].ky;
  root.innerHTML=TC.ky(TN.kyList,TN.ky,'tnLoadKy')+'<div id="tn-slip-wrap"></div>';
  tnLoadKy(TN.ky);
}
function tnLoadKy(ky){
  TN.ky=ky;
  TC.chonKy('tn-body',ky);
  const wrap=document.getElementById('tn-slip-wrap'); TC.cho(wrap);
  supa.rpc('fn_tn_my_phieu',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky}).then(({data,error})=>{
    if(TN.ky!==ky) return;   // đã bấm sang kỳ khác → bỏ kết quả về muộn
    TC.xong(wrap);
    if(error||!data||!data.success){ if(wrap)wrap.innerHTML=TC.loi((data&&data.error)||'Không tải được phiếu.'); return; }
    TN.phieu=data; tnRenderPhieu();
  }).catch(()=>{ if(TN.ky!==ky) return; TC.xong(wrap); if(wrap)wrap.innerHTML=TC.loi('Lỗi kết nối.'); });
}
// [refactor] Thân phiếu (head+who+hero+nhóm) — DÙNG CHUNG cho NV (tnRenderPhieu) và
// modal admin xem phiếu NV (tnAdminPhieuModal). Chỉ-đọc, không gồm nút hành động.
function _tnSlipCore(p, d, groupsOverride){
  const GROUPS = groupsOverride || tnGroups();
  const headerG = (GROUPS||[]).find(g=>g&&g.header);   // [v18.144] khối "Thông tin nhân viên" cấu hình được
  // [v18.144] từ nhóm header (admin chỉnh được); config cũ chưa có nhóm header → khối cố định như cũ.
  let ai='';
  if(!headerG) ai=TC.ai([['Họ và tên',d.ho_ten],['Mã nhân viên',(d.ma_nv||'')+(d.ma_ns?' · '+d.ma_ns:'')],
    ['Cửa hàng',(d.cua_hang||'')+(d.ma_ch?' · '+d.ma_ch:'')],['Chức vụ',d.chuc_vu],['Vào làm',_tnDate(d.ngay_vao_lam)],['Thâm niên',d.tham_nien]]);
  else if(!headerG.hidden) ai=TC.ai((headerG.rows||[]).map(_tnNormRow).map(r=>[r.label,_tnHeaderVal(d,r.key)]));
  const phu=[];
  if(_tnHasVal(d.thuc_nhan_ck)) phu.push(['Chuyển khoản',_tnMoney(d.thuc_nhan_ck)]);
  if(_tnHasVal(d.thuc_nhan_tm)) phu.push(['Nhận tại cửa hàng',_tnMoney(d.thuc_nhan_tm)]);
  return TC.dau('Phiếu kỳ '+_tnEsc(p.kyTen||p.ky), p.ngayChi?'Ngày chi lương: '+_tnDate(p.ngayChi):'', !!p.xacNhanLuc)+
    TC.tren(TC.tien('Thực lãnh kỳ này',_tnMoney(d.tong_thuc_lanh),phu),ai)+
    // [Cấu hình phiếu] ưu tiên cấu hình admin (SLIPCFG.resolveGroups), fallback TN_GROUPS.
    TC.nhom(d,GROUPS,_tnNormRow,{mo:3,tongRieng:true,cong:true});
}
// [Cấu hình phiếu] Chuẩn hóa 1 dòng: tuple [key,label,fmt(,showZero)] HOẶC object → object.
function _tnNormRow(r){ return Array.isArray(r) ? {key:r[0],label:r[1],fmt:r[2]||'txt',showZero:!!r[3],noSum:!!r[4]} : {key:r.key,label:(r.label!=null?r.label:r.key),fmt:r.fmt||'txt',showZero:!!r.showZero,noSum:!!r.noSum}; }
// [Cấu hình phiếu] Nhóm hiển thị đang hiệu lực (cấu hình admin nếu có, không thì mặc định).
function tnGroups(){ try{ if(window.SLIPCFG&&SLIPCFG.resolveGroups){ const g=SLIPCFG.resolveGroups('tn'); if(g&&g.length) return g; } }catch(e){} return TN_GROUPS; }
// [v18.144] Giá trị 1 field trong khối header (giữ cách ghép + định dạng ngày như khối cố định cũ).
function _tnHeaderVal(d,key){
  switch(key){
    case 'ho_ten': return d.ho_ten;
    // [v18.220] Gộp Mã BH · Mã NS trong 1 ô (giữ giao diện 1 cụm, khỏi thêm cột). ma_bh=cột "MÃ NV", ma_nv=cột "MSNV2".
    case 'ma_nv': {
      const bh = (d.ma_bh||'').toString().trim();              // mã BH
      const ns = (d.ma_nv || d.ma_ns || '').toString().trim(); // mã NS
      return (ns && bh && ns!==bh) ? (ns+' · '+bh) : (ns||bh); // [v18.221] Mã NS trước · Mã BH sau
    }
    case 'ma_ns': return d.ma_ns || d.ma_nv;
    case 'cua_hang': return (d.cua_hang||'')+(d.ma_ch?' · '+d.ma_ch:'');
    case 'chuc_vu': return d.chuc_vu;
    case 'ngay_vao_lam': return _tnDate(d.ngay_vao_lam);
    case 'tham_nien': return d.tham_nien;
    default: return d[key];
  }
}
function tnRenderPhieu(){
  const wrap=document.getElementById('tn-slip-wrap'); if(!wrap) return;
  const p=TN.phieu, d=p.duLieu||{};
  wrap.innerHTML='<div class="nsh-the tc-phieu">'+_tnSlipCore(p,d)+
    TC.chan({luc:p.xacNhanLuc?_tnDt(p.xacNhanLuc):'',xn:'tnConfirm()',bat:'tnToggleFb()',gui:'tnSendFb()',id:'tn-fb',
      goi:'Nếu có sai sót hoặc thắc mắc, nhập tại đây gửi quản trị...',td:tnThreadHtml(p.phanHoi)})+'</div>';
}
function _tnDt(t){ if(!t)return''; const d=new Date(t); return ('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
// [v18.121] Chuẩn hoá ngày: nhận cả serial Google Sheets/Excel (epoch 1899-12-30, vd 46217=14/07/2026) lẫn chuỗi ISO yyyy-mm-dd -> dd/mm/yyyy.
function _tnDate(s){ if(s==null||s==='')return''; const t=String(s).trim();
  if(/^\d+(\.\d+)?$/.test(t)){ const n=parseFloat(t); if(n>=20000&&n<80000){ const dt=new Date(Math.round((n-25569)*86400000)); if(!isNaN(dt.getTime())){ const z=x=>(x<10?'0':'')+x; return z(dt.getUTCDate())+'/'+z(dt.getUTCMonth()+1)+'/'+dt.getUTCFullYear(); } } return t; }
  const p=t.slice(0,10).split('-'); return p.length===3?(p[2]+'/'+p[1]+'/'+p[0]):t; }
function tnThreadHtml(list){ return TC.traoDoi(list,_tnDt); }
function tnTg(btn){ TC.gap(btn); }
function tnToggleFb(){ const f=document.getElementById('tn-fb'); if(f){ f.style.display=f.style.display==='none'?'block':'none'; if(f.style.display==='block'){const i=document.getElementById('tn-fb-inp'); if(i)i.focus();} } }
function tnConfirm(){
  if(!TN.phieu) return;
  supa.rpc('fn_tn_confirm',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:TN.phieu.id}).then(({data})=>{
    if(data&&data.success){ TN._acked=TN._acked||{}; if(TN.phieu)TN._acked[TN.phieu.id]=1; if(typeof showToast==='function')showToast('✓ Đã xác nhận','ok'); tnLoadKy(TN.ky); }
    else if(typeof showToast==='function') showToast((data&&data.error)||'Lỗi','warn');
  });
}
function tnSendFb(){
  const i=document.getElementById('tn-fb-inp'); const txt=i?i.value.trim():'';
  if(!txt){ if(typeof showToast==='function')showToast('Nhập nội dung','warn'); return; }
  supa.rpc('fn_tn_feedback',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:TN.phieu.id,p_noi_dung:txt}).then(({data})=>{
    if(data&&data.success){ TN._acked=TN._acked||{}; if(TN.phieu)TN._acked[TN.phieu.id]=1; if(typeof showToast==='function')showToast('✓ Đã gửi ý kiến','ok'); tnLoadKy(TN.ky); }
    else if(typeof showToast==='function') showToast((data&&data.error)||'Lỗi','warn');
  });
}
function tnLeavePage(){ /* giữ pw trong phiên; xóa khi logout (móc doLogout) */ }

// ═══ [2A] BUỘC XÁC NHẬN / GỬI Ý KIẾN KHI RỜI PHIẾU CHƯA XÁC NHẬN ═══════════
// Móc trong goToPage (02-system): rời trang 'tn' mà đang mở 1 phiếu CHƯA xác nhận
// → chặn điều hướng, bật modal 2 nút. Bấm ra ngoài = ở lại xem tiếp (không thoát lén).
function tnLeaveGuard(pendingPage){
  try{
    if(TN._leaveOk){ TN._leaveOk=false; return false; }        // vừa được cho phép đi qua
    if(_tnLaCH()) return false;                                  // tài khoản cửa hàng: không áp
    if(!TN.pw || !TN.phieu || !TN.phieu.id) return false;       // chưa mở phiếu nào
    // [sửa] LUÔN buộc chọn khi rời phiếu — chỉ tha nếu NV vừa xác nhận/gửi ý kiến TRONG PHIÊN NÀY.
    // (Không dựa vào xacNhanLuc trong DB vì có thể là trạng thái xác nhận cũ/tồn từ dữ liệu trước.)
    if(TN._acked && TN._acked[TN.phieu.id]) return false;
    TN._pendingPage = pendingPage || 'home';
    tnLeaveModal();
    return true;                                                // chặn điều hướng
  }catch(e){ return false; }                                    // lỗi bất ngờ → KHÔNG nhốt người dùng
}
function tnLeaveModal(){
  const ov=TC.hop('tn-leave-ov',()=>tnLeaveStay());
  const p=TN.phieu||{}, d=p.duLieu||{};
  ov.innerHTML=
    '<div class="nsh-hop" role="dialog" aria-modal="true" aria-labelledby="tn-leave-t">'+
      '<div class="nsh-hop-dau"><h3 id="tn-leave-t">Xác nhận trước khi thoát</h3><button class="nsh-icon" onclick="tnLeaveStay()" aria-label="Xem lại phiếu">'+TC.ic('dong')+'</button></div>'+
      '<div class="nsh-hop-than tc-roi"><p>Bạn vừa xem phiếu <b>'+_tnEsc(p.kyTen||p.ky||'')+'</b>'+
        (_tnHasVal(d.tong_thuc_lanh)?' — thực lãnh <b>'+_tnMoney(d.tong_thuc_lanh)+' ₫</b>':'')+'.'+
        '<br>Vui lòng xác nhận đã xem, hoặc gửi ý kiến nếu có sai sót.</p>'+
        '<div id="tn-leave-fb" style="display:none"><textarea id="tn-leave-fb-inp" class="nsh-o" aria-label="Ý kiến" placeholder="Nhập ý kiến/thắc mắc về phiếu này gửi quản trị..."></textarea><div id="tn-leave-fb-err" class="tc-loi" role="alert"></div></div>'+
        '<div class="nsh-muc-phu">Chạm ra ngoài để xem lại phiếu</div></div>'+
      '<div class="nsh-hop-chan"><button class="nsh-nut phu" id="tn-leave-fbbtn" onclick="tnLeaveFb(this)">Gửi ý kiến</button>'+
        '<button class="nsh-nut" onclick="tnLeaveConfirm(this)">Đã xem &amp; xác nhận</button></div>'+
    '</div>';
  ov.classList.add('show');
}
function _tnLeaveClose(){ const ov=document.getElementById('tn-leave-ov'); if(ov){ ov.classList.remove('show'); ov.innerHTML=''; } }
function tnLeaveStay(){ _tnLeaveClose(); TN._pendingPage=null; }
function tnLeaveGo(){ TN._leaveOk=true; _tnLeaveClose(); const pg=TN._pendingPage||'home'; TN._pendingPage=null; try{ goToPage(pg); }catch(e){} }
function tnLeaveConfirm(btn){
  if(!TN.phieu){ tnLeaveGo(); return; }
  if(btn){ btn.disabled=true; btn.textContent='Đang xác nhận...'; }
  supa.rpc('fn_tn_confirm',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:TN.phieu.id}).then(({data})=>{
    if(data&&data.success){
      TN._acked=TN._acked||{}; if(TN.phieu)TN._acked[TN.phieu.id]=1;   // đã xác nhận phiên này → thôi nhắc
      try{ TN.phieu.xacNhanLuc=new Date().toISOString(); }catch(e){}
      if(typeof showToast==='function')showToast('✓ Đã xác nhận phiếu','ok');
      tnLeaveGo();
    } else {
      if(btn){ btn.disabled=false; btn.textContent='Đã xem & xác nhận'; }
      if(typeof showToast==='function')showToast((data&&data.error)||'Không xác nhận được','warn');
    }
  }).catch(()=>{ if(btn){ btn.disabled=false; btn.textContent='Đã xem & xác nhận'; } if(typeof showToast==='function')showToast('Lỗi kết nối','warn'); });
}
function tnLeaveFb(btn){
  const box=document.getElementById('tn-leave-fb');
  if(box && box.style.display==='none'){        // lần bấm đầu: mở ô nhập, nút thành "Gửi"
    box.style.display='block';
    if(btn){ btn.textContent='Gửi'; }
    const i=document.getElementById('tn-leave-fb-inp'); if(i)i.focus();
    return;
  }
  const i=document.getElementById('tn-leave-fb-inp'); const txt=i?i.value.trim():'';
  const err=document.getElementById('tn-leave-fb-err');
  if(!txt){ if(err)err.textContent='Vui lòng nhập nội dung ý kiến.'; if(i)i.focus(); return; }
  if(btn){ btn.disabled=true; btn.textContent='Đang gửi...'; }
  supa.rpc('fn_tn_feedback',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:TN.phieu.id,p_noi_dung:txt}).then(({data})=>{
    if(data&&data.success){
      TN._acked=TN._acked||{}; TN._acked[TN.phieu.id]=1;   // đã gửi ý kiến phiên này → thôi nhắc
      if(typeof showToast==='function')showToast('✓ Đã gửi ý kiến đến quản trị','ok');
      tnLeaveGo();
    } else { if(btn){ btn.disabled=false; btn.textContent='Gửi'; } if(err)err.textContent=(data&&data.error)||'Gửi không thành công.'; }
  }).catch(()=>{ if(btn){ btn.disabled=false; btn.textContent='Gửi'; } if(err)err.textContent='Lỗi kết nối.'; });
}
try{ window.tnLeaveGuard=tnLeaveGuard; window.tnLeaveStay=tnLeaveStay; window.tnLeaveConfirm=tnLeaveConfirm; window.tnLeaveFb=tnLeaveFb; }catch(e){}

// ═══ ADMIN CONSOLE ═══════════════════════════════════════════════════════
function tnAdminInitPage(){
  // [v18.163] cho admin một phần có quyền tn.quanly (ngoài ADMIN đầy đủ) — vẫn còn lớp mật khẩu + RPC kiểm quyền
  var _tnQL = (typeof coQuyen==='function') ? coQuyen('tn.quanly') : (typeof SESSION!=='undefined'&&SESSION&&SESSION.vaiTro==='ADMIN');
  if(!_tnQL){ try{goToPage('home');}catch(e){} return; }
  TN.ma=SESSION.ma;
  if(TN.pw) tnAdminShell(); else tnAdminGate();
}
function tnAdminGate(){
  const root=document.getElementById('tn-ad-body'); if(!root) return;
  root.innerHTML=TC.cong({id:'tn-ad-pw',err:'tn-ad-err',fn:'tnAdminVerify',ten:'Xác thực quản trị',mo:'Nhập lại mật khẩu để vào quản lý TN.',nut:'Vào quản lý'});
  setTimeout(()=>{const i=document.getElementById('tn-ad-pw'); if(i)i.focus();},60);
}
function tnAdminVerify(){
  let pw=(document.getElementById('tn-ad-pw')||{}).value; pw=(pw||'').trim();
  const err=document.getElementById('tn-ad-err');
  if(!pw){ if(err)err.textContent='Nhập mật khẩu.'; return; }
  supa.rpc('fn_tn_admin_list',{p_ma:TN.ma,p_password:pw,p_ky:null}).then(({data,error})=>{
    if(error||!data||!data.success){ if(err)err.textContent=(data&&data.error)||'Thất bại.'; return; }
    TN.pw=pw; TN.adData=data; TN.adKy=(data.kyList&&data.kyList[0])?data.kyList[0].ky:null; tnAdminShell();
  });
}
function tnAdminShell(){
  const root=document.getElementById('tn-ad-body'); if(!root) return;
  const co=!!(TN.adData && (TN.adData.kyList||[]).length);
  root.innerHTML=TC.thanhKy((TN.adData&&TN.adData.kyList)||[],TN.adKy,'tnAdminLoad',window.SLIPCFG?"SLIPCFG.open('tn')":'')+tnAdminSyncCardHtml(!co)+
    '<div id="tn-ad-main">'+(co?TC.dangTai():TC.trong('Chưa có kỳ nào.','Cấu hình nguồn rồi bấm Đồng bộ.'))+'</div>';
  if(co) tnAdminLoad(TN.adKy, true);   // mở console: cho tự nhảy sang kỳ có dữ liệu nếu kỳ mặc định trống
}
function tnAdminSyncCardHtml(moSan){
  // [v18.36] mặc định = THÁNG TRƯỚC (lương tháng N chốt đầu tháng N+1)
  const now=new Date(); const pm=new Date(now.getFullYear(), now.getMonth()-1, 1); const defM=pm.getFullYear()+'-'+String(pm.getMonth()+1).padStart(2,'0');
  return TC.dongBo({p:'tn',moSan:moSan,ten:'Đồng bộ dữ liệu',thang:defM,nhanThang:'Tháng đồng bộ / hiển thị',giua:TC.secret('tn-secret'),dongBo:'tnAdminSyncNow',nhap:'tnAdminImportData',
    mo:'Chọn <b>tháng</b> cần đồng bộ → kéo TẤT CẢ dòng sheet TN vào kỳ đó (đây cũng là tháng hiển thị cho NV). Secret chỉ giữ trong phiên.',
    thay:'xóa sạch phiếu của tháng này trước khi nạp (nạp mới bỏ cũ)'});
}
function _tnSyncKy(){ const m=(document.getElementById('tn-sync-month')||{}).value||new Date().toISOString().slice(0,7); return {ky:m, ten:'Tháng '+parseInt(m.slice(5))+', '+m.slice(0,4)}; }
function tnAdminSyncNow(){
  const sec=((document.getElementById('tn-secret')||{}).value||'').trim();
  if(!sec){ if(typeof showToast==='function')showToast('Nhập secret để đồng bộ','warn'); const i=document.getElementById('tn-secret'); if(i)i.focus(); return; }
  const k=_tnSyncKy();
  if(typeof showToast==='function')showToast('Đang lấy dữ liệu từ Sheet...','ok');
  const url=TN.syncUrl+(TN.syncUrl.indexOf('?')>=0?'&':'?')+'secret='+encodeURIComponent(sec);
  fetch(url).then(r=>r.json()).then(res=>{
    if(!res||!res.success){ if(typeof showToast==='function')showToast('Sheet: '+((res&&res.error)||'lỗi — kiểm secret'),'err'); return; }
    tnAdminDoSync(k.ky,k.ten,res.rows||[]);
  }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi lấy Sheet (kiểm secret/CORS)','err'); });
}
// [Excel/CSV] Nhập DATA lương từ file .xlsx (ưu tiên) hoặc .csv — map theo cấu hình cột hiện hành.
function tnAdminImportData(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const k=_tnSyncKy(); const name=(f.name||'').toLowerCase();
  const go=(rows)=>{ inp.value=''; if(!rows.length){ if(typeof showToast==='function')showToast('Không có dòng dữ liệu hợp lệ (thiếu Mã NV?)','warn'); return; } tnAdminDoSync(k.ky,k.ten,rows,f.name); };
  const fail=(m)=>{ inp.value=''; if(typeof showToast==='function')showToast(m,'err'); };
  if(name.endsWith('.csv')){
    const rd=new FileReader();
    rd.onload=()=>{ try{ go(tnParseCsv(rd.result)); }catch(e){ fail('Lỗi đọc CSV: '+e.message); } };
    rd.onerror=()=>fail('Lỗi đọc CSV'); rd.readAsText(f,'utf-8'); return;
  }
  if(name.endsWith('.xlsx')||name.endsWith('.xls')){
    if(typeof showToast==='function')showToast('Đang đọc Excel…','ok');
    _tnLoadSheetJS().then(XLSX=>{
      const rd=new FileReader();
      rd.onload=()=>{ try{
        // cellDates:true → ô ngày thành Date (không phải số serial); raw:true → SỐ CHÍNH XÁC (STK dài không bị scientific);
        // blankrows:false → bỏ dòng trống (khỏi lệch khi có dòng trống trên tiêu đề). _tnCellStr/_tnRowsFromMatrix xử lý phần còn lại.
        const wb=XLSX.read(new Uint8Array(rd.result),{type:'array',cellDates:true});
        const ws=wb.Sheets[wb.SheetNames[0]];
        const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:false,defval:''});
        go(_tnRowsFromMatrix(aoa.slice(1)));
      }catch(e){ fail('Lỗi đọc Excel: '+e.message); } };
      rd.onerror=()=>fail('Lỗi đọc file'); rd.readAsArrayBuffer(f);
    }).catch(e=>fail(e.message||'Không tải được thư viện Excel'));
    return;
  }
  fail('Định dạng không hỗ trợ — chọn .xlsx hoặc .csv');
}
// Lazy-load SheetJS (giống các nơi xuất Excel khác trong app)
function _tnLoadSheetJS(){
  if(window.XLSX) return Promise.resolve(window.XLSX);
  if(window._xlsxLoading) return window._xlsxLoading;
  window._xlsxLoading=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload=()=>res(window.XLSX); s.onerror=()=>rej(new Error('Không tải được thư viện đọc Excel')); document.head.appendChild(s); });
  return window._xlsxLoading;
}
try{ window.tnAdminImportData=tnAdminImportData; }catch(e){}
// [v18.185] FORMAT MỚI 61 CỘT — map THEO VỊ TRÍ, đúng thứ tự cột file Excel.
//   QUAN TRỌNG: cột 2 "MÃ NV"=mã BH → ma_bh; cột 3 "MSNV2"=mã NS → ma_nv (KHÓA lấy phiếu,
//   phải khớp SESSION.ma=NS). Nếu đảo 2 cột này, NV sẽ KHÔNG mở được phiếu.
const TN_KEYS=[
  'stt','ma_bh','ma_nv','ho_ten','chuc_vu','cua_hang','ma_ch','khu_vuc',
  'luong_cb','hieu_qua_cv','bhxh_tham_gia',
  'tong_gio_cong','gio_chuan','thanh_tien','gio_15','tangca_15','gio_x2','tangca_20','gio_x3','tangca_30',
  'cong_nang_suat','luong_nang_suat','luong_hqcv','pc_trach_nhiem',
  'tong_ngay_nghi','phep_su_dung','tien_luong_ngay_nghi','phep_con_lai','thanhtoan_phep_nam',
  'cac_khoan_tinh_thue','hanh_kinh','con_nho',  // [v18.218] 3 cột MỚI chèn giữa (file 64 cột): Các khoản tính thuế · Hành kinh · Con nhỏ
  'hh_xuat_sac','hh_dungca_ch','hh_dungca_db','online_tiktok','sale_hoahong','sale_tai_ch','hh_khac',
  'cong_tac_phi','ho_tro_khac','tong_com','truy_linh','truy_thu',
  'ngay_vao_lam','tham_nien','tien_tham_nien',
  'tong_thu_nhap',
  'bhxh_8','bhyt_15','bhtn_1','bhxh_105',
  'so_nguoi_phu_thuoc','giam_tru_gia_canh','tn_chiu_thue','thue_tncn',
  'tong_tam_ung','tong_phai_tru','tong_thuc_lanh',
  'tk_ten','tk_stk','tk_nganhang','tk_chinhanh','tk_gmail'];
// [Cấu hình phiếu] Lộ bản MẶC ĐỊNH để engine SLIPCFG (13-slipcfg.js) đọc + cho phép admin ánh xạ lại cột.
try{ window.TN_KEYS_DEFAULT = TN_KEYS.slice(); }catch(e){}
// [Cấu hình phiếu] Danh sách khóa theo thứ tự cột: ưu tiên cấu hình admin (SLIPCFG), fallback TN_KEYS.
function _tnResolveKeys(){ const k=(window.SLIPCFG&&SLIPCFG.resolveKeys)?(SLIPCFG.resolveKeys('tn')||[]):null; return (k&&k.length)?k:TN_KEYS; }
// Chuyển 1 ô về chuỗi CHUẨN: Date→dd/mm/yyyy; number→chuỗi CHÍNH XÁC (không scientific — quan trọng cho STK dài); còn lại→String.
function _tnCellStr(v){
  if(v===undefined||v===null) return '';
  // [v18.131] Làm tròn về nửa đêm gần nhất rồi đọc theo UTC — thư viện đọc Excel hay lệch mili giây
  //   (24/10 → 23/10 23:59:59.999) khiến getDate() lùi 1 ngày. Giống hệt cách vá bên phiếu tạm ứng.
  if(v instanceof Date){ const d2=new Date(Math.round(v.getTime()/86400000)*86400000), z=x=>(x<10?'0':'')+x;
    return z(d2.getUTCDate())+'/'+z(d2.getUTCMonth()+1)+'/'+d2.getUTCFullYear(); }
  if(typeof v==='number'){ return Number.isFinite(v) ? (Number.isInteger(v)?String(v):String(v)) : ''; }
  return String(v);
}
// Dựng phiếu từ ma trận ô (ĐÃ bỏ dòng tiêu đề). Dùng chung CSV + Excel. Bỏ dòng không có mã NV / dòng tiêu đề rác.
function _tnRowsFromMatrix(rows2d){
  const K=_tnResolveKeys(); const out=[];
  for(let i=0;i<rows2d.length;i++){
    const cells=rows2d[i]||[]; const o={};
    for(let c=0;c<K.length;c++){ o[K[c]]=_tnCellStr(cells[c]); }
    const ma=String(o.ma_nv||'').trim();
    if(!ma) continue;               // vị trí cột ma_nv theo cấu hình, không cố định
    if(!/\d/.test(ma)) continue;    // mã NV thật LUÔN có chữ số → loại dòng tiêu đề "Mã NV"/tiêu đề phụ lọt qua
    out.push(o);
  }
  return out;
}
function tnParseCsv(text){
  const lines=String(text).replace(/\r/g,'').split('\n').filter(l=>l.length);
  return _tnRowsFromMatrix(lines.slice(1).map(tnCsvLine));
}
function tnCsvLine(line){ const r=[]; let cur='',q=false; for(let i=0;i<line.length;i++){const ch=line[i]; if(q){ if(ch==='"'){ if(line[i+1]==='"'){cur+='"';i++;} else q=false; } else cur+=ch; } else { if(ch==='"')q=true; else if(ch===','){r.push(cur);cur='';} else cur+=ch; } } r.push(cur); return r; }
async function tnAdminDoSync(ky,ten,rows,fname){
  // [AN TOÀN — chống mất dữ liệu] Nếu Sheet/CSV trả 0 dòng → HỦY, KHÔNG xóa gì.
  // (Trước đây: "Thay dữ liệu cũ" xóa trước rồi ghi — gặp 0 dòng là mất sạch. Nay chặn.)
  if(!rows || !rows.length){
    if(typeof showToast==='function')showToast('Không nhận được dòng nào từ Sheet/CSV — ĐÃ HỦY để tránh mất dữ liệu. Kiểm tra secret / tab "TN" / CSV rồi thử lại.','err');
    return;
  }
  // [Request 2] "Thay dữ liệu cũ": xóa sạch phiếu kỳ này TRƯỚC khi nạp (chỉ khi CÓ dữ liệu mới)
  const replace = !!(document.getElementById('tn-sync-replace')||{}).checked;
  // [AN TOÀN — chống mất/sai bảng lương do cấu hình cột] "Thay dữ liệu cũ" = XÓA sạch kỳ rồi ghi (KHÔNG hoàn tác).
  // Từ khi cho phép ánh xạ lại cột (SLIPCFG), cấu hình sai có thể làm parse THIẾU dòng (vẫn >0) → guard 0-dòng ở trên không bắt.
  // → Bắt xác nhận trước khi xóa + cảnh báo khi số phiếu mới GIẢM MẠNH so với hiện có (dấu hiệu map sai cột Mã NV).
  if(replace){
    const cur=(TN.adData && TN.adKy===ky && Array.isArray(TN.adData.danhSach)) ? TN.adData.danhSach.length : null;
    let msg='Sẽ XÓA toàn bộ dữ liệu lương kỳ '+ky+(cur!=null?(' ('+cur+' phiếu hiện có)'):'')+' rồi ghi '+rows.length+' phiếu mới.';
    if(cur!=null && rows.length < cur*0.6) msg+='\n\nSố phiếu mới ('+rows.length+') GIẢM MẠNH so với hiện có ('+cur+'). Có thể do cấu hình cột sai (Mã NV rơi vào cột trống) — hãy kiểm tra lại "Cấu hình" trước khi tiếp tục.';
    // [an toàn] Dòng mẫu để admin soi nhanh có bị lệch cột giá trị không (vd Thực lãnh sai bất thường).
    const s0=rows[0]||{}; if(s0.ho_ten||s0.tong_thuc_lanh) msg+='\n\nVD dòng đầu'+(fname?(' ('+fname+')'):'')+': '+(s0.ho_ten||'(tên trống)')+(s0.ma_nv?(' · '+s0.ma_nv):'')+(s0.tong_thuc_lanh?(' · Thực lãnh '+_tnMoney(s0.tong_thuc_lanh)+'₫'):'');
    msg+='\n\nThao tác KHÔNG hoàn tác. Tiếp tục?';
    let ok=false;
    if(typeof appConfirm==='function') ok=await appConfirm(msg,{title:'Thay dữ liệu cũ — xác nhận',okLabel:'Xóa & ghi mới',danger:true});
    else ok=confirm(msg);
    if(!ok){ if(typeof showToast==='function')showToast('Đã hủy — không thay đổi gì','ok'); return; }
  }
  const _write=()=>{
    supa.rpc('fn_tn_sync',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky,p_ten:ten,p_rows:rows}).then(({data,error})=>{
      if(error||!data||!data.success){ if(typeof showToast==='function')showToast('Đồng bộ lỗi: '+((data&&data.error)||(error&&error.message)),'err'); return; }
      if(typeof showToast==='function')showToast('✓ Đã đồng bộ '+data.so_phieu+' phiếu kỳ '+ky,'ok');
      TN.adKy=ky; supa.rpc('fn_tn_admin_list',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky}).then(({data:d2})=>{ if(d2&&d2.success){TN.adData=d2; tnAdminShell();} });
    });
  };
  if(typeof showToast==='function')showToast((replace?'Đang thay dữ liệu cũ + ghi ':'Đang ghi ')+rows.length+' phiếu...','ok');
  if(replace){
    // [AN TOÀN] fn_tn_sync là UPSERT, KHÔNG tự xóa → chỉ ghi mới KHI xóa cũ THÀNH CÔNG.
    //   Clear lỗi mà vẫn ghi → NV vắng trong file mới còn giữ phiếu cũ (trộn dữ liệu, sai hợp đồng "thay").
    supa.rpc('fn_tn_admin_clear',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky,p_mode:'all'}).then(({data,error})=>{
      if(error || !data || !data.success){
        const nf = error && /find the function|does not exist|schema cache/i.test(error.message||'');
        if(typeof showToast==='function')showToast(nf ? 'Chưa có hàm xóa (chạy SQL tn_v6_xoa) — ĐÃ HỦY ghi để tránh trộn dữ liệu' : ('Xóa dữ liệu cũ THẤT BẠI — ĐÃ HỦY ghi mới để tránh trộn cũ/mới. '+((data&&data.error)||(error&&error.message)||'')),'err');
        return;
      }
      _write();
    }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối khi xóa dữ liệu cũ — ĐÃ HỦY ghi mới (tránh trộn dữ liệu).','err'); });
  } else _write();
}
function tnAdminLoad(ky, allowAuto){
  TN.adKy=ky;
  supa.rpc('fn_tn_admin_list',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky}).then(({data,error})=>{
    if(error||!data||!data.success){ if(typeof showToast==='function')showToast('Lỗi tải','err'); return; }
    TN.adData=data;
    // [auto] Mở console mà kỳ đang chọn TRỐNG nhưng còn kỳ khác → tự tìm kỳ CÓ dữ liệu (tránh tưởng "mất")
    if(allowAuto && (!data.danhSach||!data.danhSach.length) && (data.kyList||[]).length>1){
      tnAdminAutoFindKy((data.kyList||[]).filter(k=>k.ky!==ky).map(k=>k.ky)); return;
    }
    tnAdminRenderMain();
  });
}
function tnAdminAutoFindKy(kyArr){
  if(!kyArr.length){ tnAdminRenderMain(); return; }   // không kỳ nào có data → hiện kỳ hiện tại (trống)
  const k=kyArr[0];
  supa.rpc('fn_tn_admin_list',{p_ma:TN.ma,p_password:TN.pw,p_ky:k}).then(({data})=>{
    if(data&&data.success&&data.danhSach&&data.danhSach.length){
      TN.adKy=k; TN.adData=data;
      if(typeof showToast==='function')showToast('Đã mở kỳ có dữ liệu: '+k,'ok');
      tnAdminShell();   // vẽ lại để dropdown + bảng đúng kỳ mới
    } else tnAdminAutoFindKy(kyArr.slice(1));
  });
}
function tnAdminRenderMain(){
  const root=document.getElementById('tn-ad-main'); if(!root) return;
  if(!TN.adFilter)TN.adFilter='all'; if(!TN.adSort)TN.adSort={col:'hoTen',dir:1};
  const list=TN.adData.danhSach||[];
  // [v18.167] c.yk = TẤT CẢ phiếu có ý kiến (đã/chưa phản hồi); c.ykCho = còn chờ QL trả lời (NV nhắn cuối)
  const c={xem:0,xn:0,yk:0,ykCho:0}; list.forEach(p=>{ if(p.xemLuc)c.xem++; if(p.xacNhanLuc)c.xn++; if(p.coYkien){c.yk++; if(p.chuaTraLoi)c.ykCho++;} });
  const den=TN.adData.hienAllDen? new Date(TN.adData.hienAllDen):null;
  const hienAllEff=!!TN.adData.hienAll && (!den || den.getTime()>Date.now());
  const chSet=[...new Set(list.map(p=>p.maCH).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));
  root.innerHTML='<div class="nsh-so-luoi">'+
      _tnStatF('all',list.length,'Phiếu')+_tnStatF('xem',c.xem,'Đã xem')+_tnStatF('xacnhan',c.xn,'Đã xác nhận')+_tnStatF('ykien',c.yk,'Ý kiến',c.ykCho>0)+'</div>'+
    TC.moPhieu({p:'tn',on:hienAllEff,bat:'tnAdOpenAll('+(!hienAllEff)+')',st:tnOpenAllStatus(hienAllEff,den),dur:'tnAdDurChange',
      them:TC.o('Ngày chi lương','<input type="date" id="tn-ngaychi" class="nsh-o" value="'+_tnEsc((TN.adData.ngayChi||'').slice(0,10))+'" onchange="tnAdSetNgayChi(this.value)">')})+
    TC.loc('tn',TN.adSearch,TN.adCH,chSet,'tnAdApplyFilter')+
    '<div id="tn-ad-tbl"></div>'+TC.xoa(TN.adKy,'tnAdClearResponses','tnAdClearData')+'<div id="tn-ad-thread"></div>';
  tnAdRenderTable();
  tnStartCountdown();
}
// [Request 1] Xóa dữ liệu / phản hồi của kỳ hiện tại (cần SQL fn_tn_admin_clear)
function tnAdClearData(){ tnAdClear('all'); }
function tnAdClearResponses(){ tnAdClear('responses'); }
async function tnAdClear(mode){
  const ky=TN.adKy; if(!ky) return;
  const msg = mode==='all'
    ? 'XÓA TOÀN BỘ dữ liệu lương kỳ '+ky+'?\nMọi phiếu và phản hồi của kỳ này sẽ bị xóa vĩnh viễn.'
    : 'Xóa phản hồi NV kỳ '+ky+'?\nReset trạng thái "đã xem / đã xác nhận" và xóa hết ý kiến. Nhân viên sẽ phải xác nhận lại.';
  let ok=false;
  if(typeof appConfirm==='function'){ ok=await appConfirm(msg,{title: mode==='all'?'Xóa dữ liệu kỳ':'Xóa phản hồi', okLabel:'Xóa', danger:true}); }
  else ok=confirm(msg);
  if(!ok) return;
  supa.rpc('fn_tn_admin_clear',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky,p_mode:mode}).then(({data,error})=>{
    if(error && /find the function|does not exist|schema cache/i.test(error.message||'')){ if(typeof showToast==='function')showToast('Hãy chạy SQL tn_v6_xoa.sql trước','warn'); return; }
    if(data&&data.success){ if(typeof showToast==='function')showToast(mode==='all'?('✓ Đã xóa '+(data.so_phieu||0)+' phiếu'):('✓ Đã reset '+(data.so_phieu||0)+' phiếu'),'ok'); tnAdminLoad(ky); }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Không xóa được','warn');
  }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối','warn'); });
}
try{ window.tnAdClearData=tnAdClearData; window.tnAdClearResponses=tnAdClearResponses; }catch(e){}
// [Request 4] Vẽ RIÊNG phần bảng (lọc/tìm/sort chỉ vẽ lại đây → không mất focus ô tìm, không restart đồng hồ)
function tnAdRenderTable(){
  const box=document.getElementById('tn-ad-tbl'); if(!box || !TN.adData) return;
  const list=TN.adData.danhSach||[];
  const den=TN.adData.hienAllDen? new Date(TN.adData.hienAllDen):null;
  const hienAllEff=!!TN.adData.hienAll && (!den || den.getTime()>Date.now());
  const rows=tnAdFilterSort(list);
  if(!rows.length){ box.innerHTML=TC.trong(list.length?'Không có phiếu khớp bộ lọc':'Kỳ này ('+_tnEsc(TN.adKy||'')+') chưa có phiếu.',list.length?'':'Nếu dữ liệu ở tháng khác → chọn lại ở ô "Kỳ đang xem".'); return; }
  box.innerHTML=TC.bang(tnTh('hoTen','Nhân viên','trai')+tnTh('maCH','Cửa hàng')+tnTh('thucLanh','Thực lãnh','tien')+tnTh('trangThai','Trạng thái')+'<th>Hiện</th>',
    rows.map(p=>TC.hang({ten:p.hoTen||p.maNV,ma:p.maNV,ch:p.maCH,tien:_tnMoney(p.thucLanh),nhan:tnPill(p),mo:"tnAdminViewPhieu('"+p.id+"')",
        gat:TC.gat(p.hien||hienAllEff,hienAllEff?'':"tnAdminToggleOne('"+p.maNV+"',"+(!p.hien)+")",'Hiện phiếu của '+(p.hoTen||p.maNV))})+
      (p.coYkien?TC.hangYk('tn',p.id,p.hoTen||p.maNV,p.chuaTraLoi,'tnAdminToggleThread'):'')).join(''));
}
function tnAdApplyFilter(){
  TN.adSearch=(document.getElementById('tn-ad-search')||{}).value||'';
  TN.adCH=(document.getElementById('tn-ad-ch')||{}).value||'';
  tnAdRenderTable();
}
// [v18.38] Đồng hồ đếm ngược tới lúc "Mở tất cả" tự tắt (nhảy giờ:phút:giây)
function tnStartCountdown(){
  if(TN.cdTimer){ clearInterval(TN.cdTimer); TN.cdTimer=null; }
  if(!document.getElementById('tn-countdown')) return;
  const pad=n=>('0'+n).slice(-2);
  const tick=()=>{
    const e=document.getElementById('tn-countdown');
    if(!e){ if(TN.cdTimer){clearInterval(TN.cdTimer);TN.cdTimer=null;} return; }
    let ms=new Date(e.getAttribute('data-den')).getTime()-Date.now();
    if(ms<=0){ e.innerHTML='Đã hết hạn — đang tự ẩn…'; clearInterval(TN.cdTimer); TN.cdTimer=null; setTimeout(()=>{try{tnAdminLoad(TN.adKy);}catch(x){}},1500); return; }
    const d=Math.floor(ms/86400000); ms-=d*86400000;
    const h=Math.floor(ms/3600000); ms-=h*3600000;
    const m=Math.floor(ms/60000); ms-=m*60000;
    const s=Math.floor(ms/1000);
    e.innerHTML='Đang mở · còn <b>'+(d>0?d+' ngày ':'')+pad(h)+':'+pad(m)+':'+pad(s)+'</b>';
  };
  tick(); TN.cdTimer=setInterval(tick,1000);
}
function _tnStatF(f,n,l,warn){ return TC.so(n,l,TN.adFilter===f,warn,"tnAdSetFilter('"+f+"')"); }
function tnAdSetFilter(f){ TN.adFilter=(TN.adFilter===f && f!=='all')?'all':f; tnAdminRenderMain(); }
function tnTh(col,label,cls){ const s=TN.adSort, on=s.col===col; return '<th class="'+(cls||'')+'" aria-sort="'+(on?(s.dir>0?'ascending':'descending'):'none')+'"><button class="tc-xep'+(on?' on':'')+'" onclick="tnAdSort(\''+col+'\')">'+_tnEsc(label)+(on?(s.dir>0?' ↑':' ↓'):'')+'</button></th>'; }
function tnAdSort(col){ const s=TN.adSort; if(s.col===col)s.dir=-s.dir; else {s.col=col;s.dir=1;} tnAdRenderTable(); }
function tnAdFilterSort(list){
  let r=list.slice(); const f=TN.adFilter;
  if(f==='xem')r=r.filter(p=>p.xemLuc); else if(f==='xacnhan')r=r.filter(p=>p.xacNhanLuc); else if(f==='ykien')r=r.filter(p=>p.coYkien);
  // [Request 4] tìm tên/mã + lọc cửa hàng
  const q=(TN.adSearch||'').trim().toLowerCase();
  if(q) r=r.filter(p=>(String(p.hoTen||'')+' '+String(p.maNV||'')).nsCo(q));
  if(TN.adCH) r=r.filter(p=>p.maCH===TN.adCH);
  const s=TN.adSort;
  r.sort((a,b)=>{ let va,vb; if(s.col==='thucLanh'){va=_tnNum(a.thucLanh);vb=_tnNum(b.thucLanh);} else {va=(a[s.col]||'').toString().toLowerCase();vb=(b[s.col]||'').toString().toLowerCase();} return (va<vb?-1:va>vb?1:0)*s.dir; });
  return r;
}
function tnOpenAllStatus(eff,den){ return TC.tinhTrang(eff,den,'tn-countdown'); }
function tnAdDurChange(v){ TC.anNgay('tn-openall-date',v); }
// [v18.39] Đặt ngày chi lương cho kỳ → hiển thị trên phiếu NV
function tnAdSetNgayChi(v){
  supa.rpc('fn_tn_admin_ngaychi',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ngay:v||null}).then(({data,error})=>{
    if(error && /find the function|does not exist|schema cache/i.test(error.message||'')){ if(typeof showToast==='function')showToast('Hãy chạy SQL tn_v3_ngaychi.sql trước','warn'); return; }
    if(data&&data.success){ if(typeof showToast==='function')showToast(v?('✓ Ngày chi lương: '+_tnDate(v)):'✓ Đã xóa ngày chi','ok'); if(TN.adData)TN.adData.ngayChi=v||null; }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}
function tnAdOpenAll(on){
  let den=null;
  if(on){
    const dur=((document.getElementById('tn-openall-dur')||{}).value)||'0';
    if(dur==='date'){ const dv=(document.getElementById('tn-openall-date')||{}).value; if(!dv){ if(typeof showToast==='function')showToast('Chọn ngày giờ tự tắt','warn'); return; } den=new Date(dv).toISOString(); }
    else if(dur!=='0'){ den=new Date(Date.now()+parseInt(dur)*3600000).toISOString(); }
  }
  const done=(data)=>{ if(data&&data.success){ if(typeof showToast==='function')showToast(on?'✓ Đã mở tất cả':'✓ Đã ẩn','ok'); tnAdminLoad(TN.adKy); } else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn'); };
  supa.rpc('fn_tn_admin_toggle',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ma_nv:null,p_hien:on,p_hien_all_den:den}).then(({data,error})=>{
    if(error && /find the function|does not exist|schema cache|p_hien_all_den/i.test(error.message||'')){
      // RPC cũ chưa có tham số hạn (chưa chạy tn_v2_hengio.sql) → lùi về 5 tham số, không hẹn giờ
      if(den && typeof showToast==='function')showToast('Chưa bật được hẹn giờ — hãy chạy SQL tn_v2_hengio.sql','warn');
      supa.rpc('fn_tn_admin_toggle',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ma_nv:null,p_hien:on}).then(({data:d2})=>done(d2));
    } else done(data);
  });
}
function tnPill(p){ return TC.tt(p); }   // [v18.167] NV nhắn cuối → "Có ý kiến"; QL nhắn cuối → "Đã phản hồi"
function tnAdminToggleAll(v){ supa.rpc('fn_tn_admin_toggle',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ma_nv:null,p_hien:v}).then(()=>tnAdminLoad(TN.adKy)); }
function tnAdminToggleOne(ma,v){ supa.rpc('fn_tn_admin_toggle',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ma_nv:ma,p_hien:v}).then(()=>tnAdminLoad(TN.adKy)); }
// [inline] Xổ thread ý kiến NGAY tại dòng đó; bấm lần nữa = thu lại (không nhảy xuống cuối)
function tnAdminToggleThread(id, btn){
  const box=document.getElementById('tn-thr-'+id); if(!box) return;
  if(box.style.display==='block'){ box.style.display='none'; box.innerHTML=''; if(btn)btn.classList.remove('on'); return; }
  if(btn)btn.classList.add('on');
  TN.adThreadId=id;
  box.style.display='block';
  box.innerHTML='<div class="nsh-muc-phu">Đang tải ý kiến...</div>';
  supa.rpc('fn_tn_admin_thread',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:id}).then(({data})=>{
    if(!data||!data.success){ box.innerHTML=nsLoiHtml('Không tải được ý kiến'); return; }
    box.innerHTML=tnThreadHtml(data.phanHoi)+
      TC.traLoi('tn-reply-'+id,"tnAdminReplyInline('"+id+"')");
  }).catch(()=>{ box.innerHTML=nsLoiHtml('Lỗi kết nối'); });
}
function tnAdminReplyInline(id){
  let t=((document.getElementById('tn-reply-'+id)||{}).value||'').trim();
  if(!t){ if(typeof showToast==='function')showToast('Nhập nội dung','warn'); return; }
  supa.rpc('fn_tn_admin_reply',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:id,p_noi_dung:t}).then(({data})=>{
    if(data&&data.success){
      if(typeof showToast==='function')showToast('✓ Đã gửi trả lời','ok');
      // nạp lại thread NGAY tại chỗ (hiện câu trả lời mới), không cuộn/không reload cả bảng
      const box=document.getElementById('tn-thr-'+id);
      if(box){ box.style.display='none'; tnAdminToggleThread(id, box.previousElementSibling); }
    } else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn');
  });
}
try{ window.tnAdminToggleThread=tnAdminToggleThread; window.tnAdminReplyInline=tnAdminReplyInline; }catch(e){}
// ═══ [Request 1] ADMIN BẤM 1 NV → XEM BẢNG LƯƠNG CHI TIẾT (chỉ-đọc, như NV tự xem) ═══
// Dùng lại fn_tn_admin_thread (đã xác thực ADMIN). SQL tn_v5_adminphieu.sql bổ sung
// cho RPC này trả THÊM duLieu/ky/kyTen/ngayChi/xacNhanLuc (tương thích ngược).
function tnAdminViewPhieu(phieuId){
  if(!phieuId) return;
  const row=(TN.adData&&TN.adData.danhSach||[]).find(x=>String(x.id)===String(phieuId));
  const hoTen=row?(row.hoTen||row.maNV):'';
  supa.rpc('fn_tn_admin_thread',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:phieuId}).then(({data,error})=>{
    if(error||!data||!data.success){ if(typeof showToast==='function')showToast((data&&data.error)||'Không tải được phiếu','warn'); return; }
    if(!data.duLieu){ if(typeof showToast==='function')showToast('Phiếu này chưa có dữ liệu chi tiết','warn'); return; }
    // fn_tn_admin_thread đã trả duLieu+hoTen+phanHoi; bổ sung nhãn kỳ/ngày chi/xác nhận từ state admin (KHÔNG cần SQL)
    const kyObj=(TN.adData&&TN.adData.kyList||[]).find(k=>k.ky===TN.adKy);
    data.ky = data.ky || TN.adKy;
    data.kyTen = data.kyTen || (kyObj?(kyObj.ten||kyObj.ky):TN.adKy);
    data.ngayChi = data.ngayChi || (TN.adData&&TN.adData.ngayChi) || null;
    data.xacNhanLuc = data.xacNhanLuc || (row?row.xacNhanLuc:null);
    tnAdminPhieuModal(data, hoTen||data.hoTen);
  }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối','warn'); });
}
function tnAdminPhieuModal(p, hoTen){
  const ov=TC.hop('tn-apv-ov',()=>tnAdminPhieuClose());
  const d=p.duLieu||{}, td=tnThreadHtml(p.phanHoi);
  ov.innerHTML=TC.hopPhieu('Bảng lương · '+_tnEsc(hoTen||d.ho_ten||''),'tnAdminPhieuClose()',_tnSlipCore(p,d)+(td?'<div class="tc-ph-chan">'+td+'</div>':''));
  ov.classList.add('show');
}
function tnAdminPhieuClose(){ const ov=document.getElementById('tn-apv-ov'); if(ov){ ov.classList.remove('show'); ov.innerHTML=''; } }
try{ window.tnAdminViewPhieu=tnAdminViewPhieu; window.tnAdminPhieuClose=tnAdminPhieuClose; }catch(e){}

try{ window.tnInitPage=tnInitPage; window.tnAdminInitPage=tnAdminInitPage; }catch(e){}
