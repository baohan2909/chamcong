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
function _tnGio(v){ const n=_tnNum(v); return n? nsGio(n) : ''; }   // chỉ hiện số; chữ "giờ" nằm ở nhãn (TC.nhom)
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
          return '<div class="tc-dg"><span>'+e(r.label)+(f==='gio'&&!/giờ/i.test(r.label)?' (giờ)':'')+'</span><b class="'+(f==='txt'?'chu':'')+(g.neg&&f==='money'?' am':'')+'">'+t+'</b></div>'; }).join('')+'</div></div>']);
    });
    if(!M.length) return '';
    // Máy tính: chia 2 cột cân theo số dòng, mở/gập không làm nhóm nhảy cột
    const nua=M.reduce((s,m)=>s+m[0],0)/2; let n=0,A='',B='';
    M.forEach((m,i)=>{ if(M.length<3||i===0||n+m[0]/2<=nua) A+=m[1]; else B+=m[1]; n+=m[0]; });
    return '<div class="tc-nhoms'+(B?'':' mot')+'"><div>'+A+'</div>'+(B?'<div>'+B+'</div>':'')+'</div>';
  };
  o.gap=b=>{ const m=b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded',m); };
  o.luuY=(dau,dong)=>'<div class="tc-luuy"><b>'+dau+'</b><ul>'+dong.map(x=>'<li>'+x+'</li>').join('')+'</ul><div>Trân trọng!</div></div>';
  // ten: tên nhân viên → đang đứng ở phía quản trị (tin của mình nằm bên phải)
  o.traoDoi=(list,gio,ten)=>(!list||!list.length)?'':'<div class="tc-td">'+(ten?'':'<div class="nsh-nhan">Trao đổi</div>')+list.map(m=>'<div class="tc-tin '+((m.nguoi==='NV')===!ten?'nv':'ad')+'">'+e(m.noiDung)+'<small>'+(m.nguoi==='NV'?(ten?e(ten):'Bạn'):'Quản trị')+' · '+e(gio(m.luc))+'</small></div>').join('')+'</div>';
  // Phiếu + thẻ "Xác nhận & ý kiến" (máy tính: nằm bên phải phiếu, đi theo khi cuộn; điện thoại: ngay dưới phiếu)
  o.nv=(phieu,c)=>'<div class="tc-nv"><div class="nsh-the tc-phieu">'+phieu+'</div><div class="nsh-the tc-ben">'+
    '<div class="nsh-muc-ten">'+(c.luc?'Phiếu đã xác nhận':'Xác nhận phiếu')+'</div>'+
    (c.luc?'<div class="nsh-bao dat">'+ic('dat')+'<span>Bạn đã xác nhận lúc '+e(c.luc)+'</span></div>':'<p class="nsh-muc-phu">Xem kỹ các khoản rồi bấm xác nhận. Nếu có sai sót, gửi ý kiến để quản trị kiểm tra và trả lời tại đây.</p>')+
    '<div class="nsh-hang-nut"><button class="nsh-nut phu" onclick="'+c.bat+'">Gửi ý kiến</button>'+(c.luc?'':'<button class="nsh-nut" onclick="'+c.xn+'">Đã xem &amp; xác nhận</button>')+'</div>'+c.td+
    '<div id="'+c.id+'" class="tc-yk" style="display:none"><textarea id="'+c.id+'-inp" class="nsh-o" aria-label="Ý kiến" placeholder="'+c.goi+'"></textarea><button class="nsh-nut" onclick="'+c.gui+'">Gửi</button></div></div></div>';
  // ── hộp nổi ──
  o.hop=(id,dong)=>{ let ov=document.getElementById(id); if(!ov){ ov=document.createElement('div'); ov.id=id; ov.className='nsh-nen tc-ov'; ov.onclick=ev=>{ if(ev.target===ov) dong(); }; document.body.appendChild(ov); } return ov; };
  const gap2=(ten,phu)=>'<b>'+ten+'</b>'+(phu?'<small>'+phu+'</small>':'');
  o.gat=(on,ten,khoaLai)=>'<button type="button" class="tc-gat'+(on?' on':'')+'" role="switch" aria-checked="'+!!on+'" aria-label="'+e(ten)+'"'+(khoaLai?' disabled title="Đang mở cho cả kỳ"':'')+'></button>';
  o.o=(nhanO,inp,full)=>'<div class="nsh-truong'+(full?' full':'')+'"><label>'+nhanO+'</label>'+inp+'</div>';
  o.secret=id=>'<div class="nsh-truong"><label for="'+id+'">Secret (không lưu)</label><input id="'+id+'" class="nsh-o" type="password" placeholder="Nhập secret" autocomplete="off"></div>';
  // c: {p tiền tố id, mo, thang, nhanThang, giua, thay, dongBo, nhap}
  o.dongBo=c=>'<p class="nsh-muc-phu">'+c.mo+'</p><div class="tc-o"><div class="nsh-truong"><label for="'+c.p+'-sync-month">'+c.nhanThang+'</label><input id="'+c.p+'-sync-month" class="nsh-o" type="month" value="'+c.thang+'"></div>'+c.giua+'</div>'+
    '<label class="tc-tich"><input type="checkbox" id="'+c.p+'-sync-replace" checked><span><b>Thay dữ liệu cũ</b> — '+c.thay+'</span></label>'+
    '<div class="nsh-hang-nut"><label class="nsh-nut'+(c.dongBo?' phu':'')+'">'+ic('tep')+'Tải Excel/CSV<input type="file" accept=".xlsx,.xls,.csv" style="display:none" onchange="'+c.nhap+'(this)"></label>'+
      (c.dongBo?'<button class="nsh-nut" onclick="'+c.dongBo+'()">'+ic('dongbo')+'Đồng bộ ngay</button>':'')+'</div>';

  // ═══ [v19.5] MÀN QUẢN LÝ DÙNG CHUNG (TN · Tạm ứng · Hoa hồng) ═══
  // Mỗi phân hệ chỉ khai một bản mô tả bằng TC.qlKhai(M); thanh công cụ, dải số, bảng, ngăn phiếu và hộp "Thiết lập kỳ" đều dựng ở đây.
  // M: {p, S trạng thái (TN/TU/HH), ten, tien:[khoá,tên cột], cot:[{k,nhan,lay}] cột tiền phụ (chỉ hiện khi máy chủ có trả), loai:[[mã,tên]], theoNgay,
  //     sheet, trongMo, tai(ky), moHet(bật), moMot(dòng,bật)→hứa, phieu(dòng)→hứa{html,td,khongDoc}, traLoi(dòng,chữ)→hứa, gio, dongBo()→html, ttin()→html, luu, cauHinh, xoaPH, xoaDL}
  const QL={}, $=id=>document.getElementById(id), bao=(t,l)=>{ if(typeof showToast==='function') showToast(t,l); };
  const so=v=>_tnMoney(v), phanTram=(a,b)=>b?Math.round(a*100/b)+'%':'0%';
  const ds=M=>(M.S.adData&&M.S.adData.danhSach)||[];
  const dsLoai=M=>M.loai?ds(M).filter(r=>r.loai===M.S.adTab):ds(M);
  const khoa=r=>String(r.id!=null?r.id:r.maNV+'|'+(r.loai||''));
  const dongCua=(M,k)=>ds(M).find(r=>khoa(r)===String(k));
  const tenNV=r=>r.hoTen||r.maNV||'';
  const chuDau=t=>String(t||'').trim().split(/\s+/).slice(-2).map(x=>x.charAt(0)).join('').toUpperCase();
  const kyTen=M=>{ const k=((M.S.adData&&M.S.adData.kyList)||[]).find(x=>x.ky===M.S.adKy); return (k&&k.ten)||M.S.adKy||''; };
  const moKy=M=>{ const d=M.S.adData||{}, den=d.hienAllDen?new Date(d.hienAllDen):null; return {bat:!!d.hienAll&&(!den||den.getTime()>Date.now()),den:den,het:!!d.hienAll&&!!den&&den.getTime()<=Date.now()}; };
  const daXN=r=>!!(r.xacNhanLuc||r.trangThai==='DA_XAC_NHAN'||r.trangThai==='HOAN_TAT'), daXem=r=>!!(r.xemLuc||daXN(r)||r.trangThai==='DA_XEM');
  const LOC={xem:daXem,xn:daXN,chua:r=>!daXN(r),yk:r=>!!r.coYkien};
  const hang=(M,r)=>!(r.hien||moKy(M).bat)&&!daXem(r)?0:!daXem(r)?1:!daXN(r)?2:3;   // thứ bậc trạng thái: chưa mở → chưa xem → đã xem → đã xác nhận
  const nhanTT=(M,r)=>[nhan('mo','Chưa mở'),nhan('mo','Chưa xem'),nhan('','Đã xem'),nhan('dat','Đã xác nhận')][hang(M,r)];
  // Gọi máy chủ: trả dữ liệu, hoặc ném lỗi có câu đọc được
  o.goi=q=>Promise.resolve(q).then(kq=>{ const d=kq.data, er=kq.error;
    if(er||!d||!d.success){ const loi=new Error((d&&d.error)||'Máy chủ chưa phản hồi, thử lại sau.'); loi.thieu=!!(er&&/find the function|does not exist|schema cache/i.test(er.message||'')); throw loi; }
    return d; },()=>{ throw new Error('Lỗi kết nối.'); });
  o.qlKhai=M=>{ QL[M.p]=M; Object.assign(M.S,{adFilter:'',adSort:{col:'hoTen',dir:1},adSearch:'',adCH:'',adXem:null,adDs:[],adNhap:{}}); };

  // ── khung: một thanh công cụ + dải số + bảng ──
  o.qlKhung=p=>{
    const M=QL[p], S=M.S, root=$(p+'-ad-body'); if(!root) return;
    o.qlHopDong(); const kl=(S.adData&&S.adData.kyList)||[];
    if(!kl.length){ root.innerHTML='<div class="nsh-the"><div class="nsh-trong">'+ic('phieu')+'<b>Chưa có kỳ nào</b>'+M.trongMo+'<div class="tc-trong-nut"><button class="nsh-nut" onclick="TC.qlThietLap(\''+p+'\',\'dongbo\')">Nạp dữ liệu</button></div></div></div>'; return; }
    root.innerHTML='<div class="nsq-cu tc-cu"><select id="'+p+'-ad-ky" class="nsh-o tc-ky" aria-label="Kỳ đang xem" onchange="'+M.tai+'(this.value)">'+kl.map(k=>'<option value="'+e(k.ky)+'"'+(k.ky===S.adKy?' selected':'')+'>'+e(k.ten||k.ky)+'</option>').join('')+'</select>'+
      (M.loai?'<div class="nsh-doan tc-loai" role="group" aria-label="Loại phiếu">'+M.loai.map(l=>'<button type="button" data-loai="'+l[0]+'" onclick="TC.qlLoai(\''+p+'\',\''+l[0]+'\')">'+l[1]+' <i></i></button>').join('')+'</div>':'')+
      '<input id="'+p+'-ad-search" type="search" class="nsh-o tim" aria-label="Tìm nhân viên" placeholder="Tìm tên hoặc mã…" value="'+e(S.adSearch)+'" oninput="TC.qlGo(\''+p+'\')">'+
      '<select id="'+p+'-ad-ch" class="nsh-o tc-loc-ch" aria-label="Lọc cửa hàng" onchange="TC.qlLoc(\''+p+'\')"></select>'+
      '<select id="'+p+'-ad-xep" class="nsh-o tc-loc-xep" aria-label="Sắp xếp" onchange="TC.qlXepChon(\''+p+'\',this.value)"><option value="hoTen:1">Tên A → Z</option><option value="'+M.tien[0]+':-1">Tiền giảm dần</option><option value="'+M.tien[0]+':1">Tiền tăng dần</option><option value="ch:1">Theo cửa hàng</option><option value="tt:1">Chưa xem trước</option></select>'+
      '<div class="tc-phai day"><div class="tc-hien" id="'+p+'-ad-hien"></div>'+
        '<button class="nsh-nut phu tc-nut-db" onclick="TC.qlThietLap(\''+p+'\',\'dongbo\')" title="'+(M.sheet?'Đồng bộ dữ liệu':'Nạp tệp Excel/CSV')+'">'+ic(M.sheet?'dongbo':'tep')+'<span>'+(M.sheet?'Đồng bộ':'Nạp tệp')+'</span></button>'+
        '<button class="nsh-nut phu tc-nut-tl" onclick="TC.qlThietLap(\''+p+'\')" title="Thiết lập kỳ" aria-label="Thiết lập kỳ">'+ic('chinh')+'<span>Thiết lập kỳ</span></button></div></div>'+
      '<div id="'+p+'-ad-so" class="nsq-so-dai tc-so-dai"></div><div id="'+p+'-ad-tbl" class="tc-khung"></div>';
    $(p+'-ad-tbl').onclick=ev=>{ const d=ev.target.closest('.tc-d[data-k]'); if(!d) return; const g=ev.target.closest('.tc-g');
      if(g){ const n=ev.target.closest('.tc-gat'); if(n&&!n.disabled) o.qlGat(p,d.dataset.k); return; } o.qlMo(p,d.dataset.k,!!ev.target.closest('.tc-nut-yk')); };
    $(p+'-ad-hien').onclick=ev=>{ if(!ev.target.closest('.tc-gat')) return; moKy(M).bat?o.qlAn(p):o.qlHopMo(p); };
    theoTrang(p); o.qlVe(p);
  };
  // Vẽ lại mọi phần theo dữ liệu đang có (không đụng ô tìm đang gõ)
  o.qlVe=p=>{
    const M=QL[p], S=M.S; if(!$(p+'-ad-tbl')||!S.adData) return;
    const chMa=new Map(((typeof CH_LIST!=='undefined'&&CH_LIST)||[]).map(c=>[c.ma,c.ten]));
    ds(M).forEach(r=>{ r._ch=r.cuaHang||chMa.get(r.maCH)||(r.duLieu&&r.duLieu.cua_hang)||r.maCH||''; });
    const ky=$(p+'-ad-ky'); if(ky) ky.value=S.adKy;
    const chs=[...new Set(ds(M).map(r=>r._ch).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi')); if(S.adCH&&!chs.includes(S.adCH)) S.adCH='';
    $(p+'-ad-ch').innerHTML='<option value="">Mọi cửa hàng</option>'+chs.map(c=>'<option value="'+e(c)+'"'+(c===S.adCH?' selected':'')+'>'+e(c)+'</option>').join('');
    document.querySelectorAll('#'+p+'-ad-body .tc-loai button').forEach(b=>{ const on=b.dataset.loai===S.adTab; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); b.querySelector('i').textContent=ds(M).filter(r=>r.loai===b.dataset.loai).length; });
    o.qlHien(p); o.qlSo(p); o.qlBang(p); if(S.adXem!=null) nganDau(p);
  };
  o.qlDangTai=p=>{ ['so','tbl'].forEach(x=>{ const b=$(p+'-ad-'+x); if(b) b.classList.add('tc-mo-di'); }); };
  // Kết quả tải một kỳ. Lỗi → giữ nguyên kỳ cũ trên màn
  o.qlTaiXong=(p,cu,data,error)=>{
    const S=QL[p].S; ['so','tbl'].forEach(x=>{ const b=$(p+'-ad-'+x); if(b) b.classList.remove('tc-mo-di'); });
    if(error||!data||!data.success){ S.adKy=cu; const k=$(p+'-ad-ky'); if(k) k.value=cu; bao((data&&data.error)||'Không tải được kỳ này, thử lại.','warn'); return false; }
    S.adData=data; return true;
  };
  o.qlSo=p=>{
    const M=QL[p], S=M.S, b=$(p+'-ad-so'), L=dsLoai(M), n=L.length; if(!b) return;
    const dem=k=>L.filter(LOC[k]).length, tong=L.reduce((s,r)=>s+_tnNum(r[M.tien[0]]),0), cho=L.filter(r=>r.coYkien&&r.chuaTraLoi).length, ngay=M.theoNgay?soNgay(S.adKy):0;
    const o1=(k,ten,s,phu,lop)=>'<button type="button" class="'+(S.adFilter===k?'on ':'')+(lop||'')+'" aria-pressed="'+(S.adFilter===k)+'" onclick="TC.qlLocSo(\''+p+'\',\''+k+'\')"><span>'+ten+'</span><b>'+s+'</b><small>'+phu+'</small></button>';
    b.innerHTML='<div class="tc-tong-o"><span>'+M.tien[2]+'<i> · '+n+' phiếu</i></span><b>'+so(tong)+'</b><small>'+(n?(ngay?'TB '+so(tong/ngay)+' / ngày':'TB '+so(tong/n)+' / người'):'–')+'</small></div>'+
      o1('','Số phiếu',n,new Set(L.map(r=>r._ch).filter(Boolean)).size+' cửa hàng')+o1('xem','Đã xem',dem('xem'),phanTram(dem('xem'),n))+o1('xn','Đã xác nhận',dem('xn'),phanTram(dem('xn'),n))+
      o1('chua','Chưa xác nhận',dem('chua'),phanTram(dem('chua'),n))+o1('yk','Ý kiến',dem('yk'),cho?cho+' chờ trả lời':'không có việc chờ',cho?'cho':'');
  };
  const soNgay=o.soNgay=ky=>{ const m=/^(\d{4})-(\d\d)/.exec(ky||''); if(!m) return 0; const nay=nsHomNayVN(); return nay.slice(0,7)===m[0]?parseInt(nay.slice(8,10),10):new Date(+m[1],+m[2],0).getDate(); };   // kỳ đang chạy: tính tới hôm nay
  // ── mở / ẩn phiếu của cả kỳ ──
  o.qlHien=p=>{
    const M=QL[p], S=M.S, b=$(p+'-ad-hien'); if(!b) return; const k=moKy(M), rieng=ds(M).filter(r=>r.hien).length;
    b.innerHTML=o.gat(k.bat,'Mở phiếu cả kỳ')+'<div>'+(k.bat?'<b>Đang mở phiếu</b><small id="'+p+'-countdown">không giới hạn</small>':gap2(k.het?'Đã hết hạn mở':'Đang ẩn phiếu',rieng?rieng+' phiếu mở riêng':'nhân viên chưa xem được'))+'</div>';
    if(S.cdTimer){ clearInterval(S.cdTimer); S.cdTimer=null; }
    if(!k.bat||!k.den) return;
    const hai=x=>('0'+x).slice(-2), nhip=()=>{   // [v18.38] đếm ngược tới lúc tự ẩn
      const t=$(p+'-countdown'); if(!t||!trangMo(p)){ clearInterval(S.cdTimer); S.cdTimer=null; return; }
      const s=Math.floor((k.den.getTime()-Date.now())/1000);
      if(s<=0){ clearInterval(S.cdTimer); S.cdTimer=null; t.textContent='đang tự ẩn…'; setTimeout(()=>{ if(trangMo(p)&&S.pw) window[M.tai](S.adKy); },1500); return; }
      const ng=Math.floor(s/86400); t.textContent='còn '+(ng?ng+' ngày ':'')+hai(Math.floor(s%86400/3600))+':'+hai(Math.floor(s%3600/60))+':'+hai(s%60); };
    S.cdTimer=setInterval(nhip,1000); nhip();
  };
  o.qlAn=async p=>{ const M=QL[p]; if(await appConfirm('Nhân viên sẽ không xem được phiếu kỳ '+kyTen(M)+' cho tới khi mở lại.',{title:'Ẩn phiếu cả kỳ?',okLabel:'Ẩn phiếu'})) window[M.moHet](false); };
  const HAN=[['0','Không giới hạn'],['24','1 ngày'],['72','3 ngày'],['168','7 ngày'],['date','Chọn ngày giờ']];
  o.qlHopMo=p=>{
    const M=QL[p], n=ds(M).length;
    hopNho('<div class="nsh-hop-dau"><h3>Mở phiếu '+e(kyTen(M))+'</h3>'+nutDong('TC.qlHopDong()')+'</div><div class="nsh-hop-than"><p class="nsh-muc-phu">'+n+' phiếu sẽ hiện ngay cho nhân viên. Mỗi người chỉ xem được phiếu của mình.</p>'+
      '<div class="nsh-nhan">Tự ẩn sau</div><div class="tc-han" role="group">'+HAN.map((h,i)=>'<button type="button" class="nsh-chip'+(i?'':' on')+'" data-v="'+h[0]+'" onclick="TC.qlHan(\''+p+'\',this)">'+h[1]+'</button>').join('')+'</div><input type="hidden" id="'+p+'-openall-dur" value="0">'+
      '<div class="nsh-truong tc-han-ngay" hidden><label for="'+p+'-openall-date">Tự ẩn lúc</label><input id="'+p+'-openall-date" type="datetime-local" class="nsh-o"></div><div class="nsh-bao" id="tc-han-mo">'+ic('loi')+'<span>Phiếu mở tới khi quản trị tắt.</span></div></div>'+
      '<div class="nsh-hop-chan"><button class="nsh-nut phu" onclick="TC.qlHopDong()">Hủy</button><button class="nsh-nut" onclick="'+M.moHet+'(true)">Mở phiếu</button></div>');
  };
  o.qlHan=(p,b)=>{ const v=b.dataset.v, n=new Date(Date.now()+(+v||0)*3600000), h=x=>('0'+x).slice(-2); b.parentElement.querySelectorAll('.nsh-chip').forEach(x=>x.classList.toggle('on',x===b)); $(p+'-openall-dur').value=v;
    b.closest('.nsh-hop').querySelector('.tc-han-ngay').hidden=v!=='date'; $('tc-han-mo').hidden=v==='date';
    $('tc-han-mo').lastChild.textContent=v==='0'?'Phiếu mở tới khi quản trị tắt.':'Tự ẩn lúc '+h(n.getHours())+':'+h(n.getMinutes())+' ngày '+h(n.getDate())+'/'+h(n.getMonth()+1)+'/'+n.getFullYear()+'.'; };
  // Thời điểm tự ẩn đang chọn trong hộp: null = không giới hạn, undefined = chưa chọn ngày
  o.qlDen=p=>{ const v=($(p+'-openall-dur')||{}).value||'0'; if(v==='date'){ const d=($(p+'-openall-date')||{}).value; if(!d){ bao('Chọn ngày giờ tự ẩn','warn'); return undefined; } return new Date(d).toISOString(); } return v==='0'?null:new Date(Date.now()+parseInt(v,10)*3600000).toISOString(); };
  // ── lọc, tìm, sắp xếp ──
  let henGo=0; o.qlGo=p=>{ clearTimeout(henGo); henGo=setTimeout(()=>o.qlLoc(p),110); };
  o.qlLoc=p=>{ const S=QL[p].S; S.adSearch=($(p+'-ad-search')||{}).value||''; S.adCH=($(p+'-ad-ch')||{}).value||''; o.qlBang(p); };
  o.qlLocSo=(p,k)=>{ const S=QL[p].S; S.adFilter=S.adFilter===k?'':k; o.qlSo(p); o.qlBang(p); };
  o.qlBoLoc=p=>{ const S=QL[p].S; S.adFilter=S.adSearch=S.adCH=''; $(p+'-ad-search').value=''; $(p+'-ad-ch').value=''; o.qlSo(p); o.qlBang(p); };
  o.qlLoai=(p,l)=>{ const S=QL[p].S; if(S.adTab===l) return; S.adTab=l; o.qlDong(p); o.qlVe(p); };
  o.qlXep=(p,c,tien)=>{ const s=QL[p].S.adSort; if(s.col===c) s.dir=-s.dir; else { s.col=c; s.dir=tien?-1:1; } const x=$(p+'-ad-xep'); if(x) x.value=s.col+':'+s.dir; o.qlBang(p); };
  o.qlXepChon=(p,v)=>{ const t=v.split(':'); QL[p].S.adSort={col:t[0],dir:+t[1]}; o.qlBang(p); };
  const giaTri=(M,c,r)=>{ const t=(M.cot||[]).find(x=>x.k===c); return c===M.tien[0]?_tnNum(r[c]):t?_tnNum(t.lay(r)):c==='ch'?r._ch:c==='tt'?hang(M,r):c==='yk'?(r.coYkien?(r.chuaTraLoi?0:1):2):String(r[c]||''); };
  const locXep=(M,L)=>{ const S=M.S, q=(S.adSearch||'').trim(), s=S.adSort;
    let r=L.filter(x=>(!S.adFilter||LOC[S.adFilter](x))&&(!S.adCH||x._ch===S.adCH)&&(!q||(tenNV(x)+' '+(x.maNV||'')+' '+(x.maBH||'')).nsCo(q)));
    const ss=(a,b)=>typeof a==='number'?a-b:a.localeCompare(b,'vi');
    return r.sort((a,b)=>(S.adFilter==='yk'?(a.chuaTraLoi?0:1)-(b.chuaTraLoi?0:1):0)||ss(giaTri(M,s.col,a),giaTri(M,s.col,b))*s.dir||tenNV(a).localeCompare(tenNV(b),'vi')); };
  // ── bảng ──
  const rongSo=t=>Math.ceil([...t].reduce((s,c)=>s+(c==='.'?4.4:8.4),4));   // bề rộng cột tiền đủ cho số dài nhất + dòng tổng
  o.qlBang=p=>{
    const M=QL[p], S=M.S, box=$(p+'-ad-tbl'); if(!box||!S.adData) return;
    const goc=dsLoai(M), L=locXep(M,goc); S.adDs=L.map(khoa);
    if(!L.length){ box.innerHTML='<div class="nsh-the"><div class="nsh-trong">'+ic('phieu')+'<b>'+(goc.length?'Không có phiếu khớp bộ lọc':'Kỳ này chưa có phiếu')+'</b>'+(goc.length?'':M.trongMo)+'<div class="tc-trong-nut"><button class="nsh-nut phu" onclick="'+(goc.length?'TC.qlBoLoc(\''+p+'\')">Bỏ lọc':'TC.qlThietLap(\''+p+'\',\'dongbo\')">Nạp dữ liệu')+'</button></div></div></div>'; if(S.adXem!=null) nganDau(p); return; }
    const C=M._cot=(M.cot||[]).filter(c=>goc.some(r=>_tnNum(c.lay(r)))).concat([{k:M.tien[0],nhan:M.tien[1],lay:r=>r[M.tien[0]],chinh:1}]), it=M._it=C.length<3;
    const tong=C.map(c=>L.reduce((s,r)=>s+_tnNum(c.lay(r)),0));
    const wt=C.map((c,i)=>Math.max(Math.ceil(c.nhan.length*6.9)+6,rongSo(so(tong[i])))+'px').join(' '), duoi=it?'104px 84px 84px 92px 44px':'100px 84px 40px';
    const x=S.adSort, cot=(k,t,lop,tien)=>'<div class="'+lop+'" role="columnheader" aria-sort="'+(x.col===k?(x.dir>0?'ascending':'descending'):'none')+'"><button type="button" class="tc-xep'+(x.col===k?' on':'')+'" onclick="TC.qlXep(\''+p+'\',\''+k+'\','+(tien?1:0)+')">'+t+(x.col===k?nsIc(x.dir>0?'len':'xuong'):'')+'</button></div>';
    box.innerHTML='<div class="nsq-ds tc-ds'+(it?' it':'')+'" role="table" style="--cot-h:minmax(140px,1fr) '+(it?'minmax(96px,.6fr) ':'')+wt+' '+duoi+';--cot-r:minmax(176px,1.6fr) minmax(104px,1fr) '+wt+' '+duoi+'">'+
      '<div class="nsq-dau" role="row">'+cot('hoTen','Nhân viên','')+cot('ch','Cửa hàng','tc-ch')+C.map(c=>cot(c.k,c.nhan,'phai',1)).join('')+cot('tt','Trạng thái','giua')+(it?cot('xemLuc','Xem lúc','giua',1)+cot('xacNhanLuc','Xác nhận lúc','giua',1):'')+cot('yk','Ý kiến','giua')+'<div class="giua" role="columnheader">Hiện</div></div>'+
      L.map(r=>dongBang(M,r)).join('')+
      '<div class="nsq-dong tc-tong" role="row"><div class="tc-t1">'+gap2(L.length===goc.length?'Tổng '+L.length+' phiếu':'Tổng '+L.length+' / '+goc.length+' phiếu','Trung bình mỗi người')+'</div><div class="tc-ch"></div>'+C.map((c,i)=>'<div class="phai'+(c.chinh?' tc-chinh':' tc-phu-so')+'">'+gap2(so(tong[i]),so(tong[i]/L.length))+'</div>').join('')+'</div></div>';
    if(S.adXem!=null) nganDau(p);
  };
  const dongBang=(M,r)=>{ const k=khoa(r), g=t=>t?M.gio(t):'<i class="tc-mong">–</i>', luc=r.xacNhanLuc||r.xemLuc, bat=moKy(M).bat;
    return '<div class="nsq-dong tc-d'+(M.S.adXem===k?' on':'')+'" role="row" data-k="'+e(k)+'"><div class="nsq-nguoi" role="cell"><span class="nsq-chu" aria-hidden="true">'+e(chuDau(tenNV(r)))+'</span><button type="button" class="nsq-ten tc-ten" title="Xem phiếu"><b>'+e(tenNV(r))+'</b><span>'+e(r.maNV||r.maBH||'')+'<i> · '+e(r._ch||'—')+'</i></span></button></div><div class="tc-ch" role="cell">'+e(r._ch||'—')+'</div>'+
      M._cot.map(c=>{ const v=_tnNum(c.lay(r)); return '<div class="phai nsq-so '+(c.chinh?'tc-chinh':'tc-phu-so')+'" role="cell">'+(v?so(v):'<i class="tc-mong">–</i>')+'</div>'; }).join('')+
      '<div class="giua tc-tt" role="cell">'+nhanTT(M,r)+(M._it||!luc?'':'<small>'+M.gio(luc)+'</small>')+'</div>'+(M._it?'<div class="giua tc-luc" role="cell">'+g(r.xemLuc)+'</div><div class="giua tc-luc" role="cell">'+g(r.xacNhanLuc)+'</div>':'')+
      '<div class="giua tc-oyk" role="cell">'+(!r.coYkien?'<i class="tc-mong">–</i>':r.chuaTraLoi?'<button type="button" class="nsq-nut tc-nut-yk">Trả lời</button>':nhan('dat','Đã trả lời'))+'</div>'+
      '<div class="giua tc-g" role="cell">'+o.gat(r.hien||bat,'Hiện phiếu của '+tenNV(r),bat)+'</div></div>'; };
  const phanTuDong=(p,k)=>[].find.call(document.querySelectorAll('#'+p+'-ad-tbl .tc-d'),d=>d.dataset.k===String(k));
  const veDong=(p,k)=>{ const d=phanTuDong(p,k), r=dongCua(QL[p],k); if(d&&r) d.outerHTML=dongBang(QL[p],r); };
  // Bật/tắt một phiếu: đổi ngay trên màn, máy chủ từ chối thì trả lại
  o.qlGat=(p,k)=>{ const M=QL[p], r=dongCua(M,k); if(!r||r._dang) return; const v=!r.hien, ve=()=>{ veDong(p,k); o.qlHien(p); if(M.S.adXem===String(k)) nganDau(p); };
    r.hien=v; r._dang=1; ve(); M.moMot(r,v).then(()=>{ r._dang=0; },er=>{ r._dang=0; r.hien=!v; ve(); bao(er.message,'warn'); }); };

  // ── ngăn phiếu bên phải: xem phiếu + trao đổi, chuyển người không phải đóng ──
  const nutDong=fn=>'<button class="nsh-icon" onclick="'+fn+'" aria-label="Đóng">'+ic('dong')+'</button>';
  const ngan=p=>$(p+'-apv-ov'), trangMo=p=>{ const t=$('page-'+p+'-admin'); return !!t&&t.classList.contains('active'); };
  const theoTrang=p=>{ const t=$('page-'+p+'-admin'); if(!t||t._tcTheo) return; t._tcTheo=new MutationObserver(()=>{ if(!trangMo(p)){ o.qlDong(p); o.qlHopDong(); } }); t._tcTheo.observe(t,{attributes:true,attributeFilter:['class']}); };   // rời trang → đóng ngăn, không để lộ phiếu
  const nganDau=p=>{
    const M=QL[p], S=M.S, r=dongCua(M,S.adXem), d=$(p+'-apv-dau'); if(!d) return; if(!r){ o.qlDong(p); return; }
    const i=S.adDs.indexOf(S.adXem), n=S.adDs.length, bat=moKy(M).bat, nut=(b,h,t,het)=>'<button type="button" class="nsq-nut hinh" onclick="TC.qlKe(\''+p+'\','+b+')" title="'+t+'" aria-label="'+t+'"'+(het?' disabled':'')+'>'+nsIc(h)+'</button>';
    d.innerHTML='<div class="nsh-hop-dau"><div class="nsq-nguoi"><span class="nsq-chu" aria-hidden="true">'+e(chuDau(tenNV(r)))+'</span><div class="nsq-ten"><b>'+e(tenNV(r))+'</b><span>'+e([r.maNV,r.maBH&&r.maBH!==r.maNV?r.maBH:'',r._ch].filter(Boolean).join(' · '))+'</span></div></div>'+
      '<div class="tc-ke">'+nut(-1,'len','Người trước (phím ↑)',i<=0)+'<span>'+(i<0?'–':i+1)+' / '+n+'</span>'+nut(1,'xuong','Người tiếp theo (phím ↓)',i<0||i>=n-1)+'</div>'+nutDong('TC.qlDong(\''+p+'\')')+'</div>'+
      '<div class="tc-ngan-tt">'+nhanTT(M,r)+'<span>'+(r.xemLuc?'Xem '+M.gio(r.xemLuc):'')+(r.xacNhanLuc?(r.xemLuc?' · ':'')+'Xác nhận '+M.gio(r.xacNhanLuc):'')+'</span><label>Hiện phiếu '+o.gat(r.hien||bat,'Hiện phiếu của '+tenNV(r),bat)+'</label></div>';
    d.querySelector('.tc-gat').onclick=()=>o.qlGat(p,S.adXem);
  };
  const khungYk=(p,r,x)=>{ const S=QL[p].S; if(!r.coYkien&&!(x.td&&x.td.length)) return '';
    return '<section class="tc-yknv"><div class="tc-yknv-dau"><b>Ý kiến của nhân viên</b>'+(r.chuaTraLoi?nhan('cho','Chờ trả lời'):nhan('dat','Đã trả lời'))+'</div>'+
      (x.khongDoc?'<div class="nsh-bao cho">'+ic('loi')+'<span>'+x.khongDoc+'</span></div>':o.traoDoi(x.td,QL[p].gio,tenNV(r))+
      '<div class="tc-tl"><textarea class="nsh-o" id="'+p+'-apv-tl" rows="2" aria-label="Trả lời nhân viên" placeholder="Trả lời nhân viên…" oninput="TC.qlNhap(\''+p+'\',this.value)">'+e(S.adNhap[S.adXem]||'')+'</textarea><button class="nsh-nut" onclick="TC.qlTraLoi(\''+p+'\')">Gửi trả lời</button></div>')+'</section>'; };
  o.qlNhap=(p,v)=>{ const S=QL[p].S; S.adNhap[S.adXem]=v; };
  o.qlMo=(p,k,toiO)=>{
    const M=QL[p], S=M.S, r=dongCua(M,k); if(!r) return; k=String(k);
    const cu=S.adXem; S.adXem=k; [cu,k].forEach(x=>{ const d=x!=null&&phanTuDong(p,x); if(d) d.classList.toggle('on',x===k); });
    const ov=o.hop(p+'-apv-ov',()=>o.qlDong(p));
    if(!ov.classList.contains('show')){ ov.classList.add('tc-ngan','show'); ov.innerHTML='<div class="nsh-hop ngan" role="dialog" aria-label="Phiếu nhân viên"><div id="'+p+'-apv-dau"></div><div class="nsh-hop-than" id="'+p+'-apv-than"></div></div>'; }
    nganDau(p); const than=$(p+'-apv-than'); o.cho(than);
    M.phieu(r).then(x=>{ if(S.adXem!==k||!than.isConnected) return; o.xong(than); than.innerHTML=khungYk(p,r,x)+'<div class="tc-phieu">'+x.html+'</div>'; than.scrollTop=0; if(toiO){ const i=$(p+'-apv-tl'); if(i) i.focus(); } },
      er=>{ if(S.adXem!==k||!than.isConnected) return; o.xong(than); than.innerHTML='<div class="nsh-trong">'+ic('loi')+'<b>'+e(er.message)+'</b><div class="tc-trong-nut"><button class="nsh-nut phu" onclick="TC.qlMo(\''+p+'\',\''+e(k)+'\')">Thử lại</button></div></div>'; });
  };
  o.qlKe=(p,b)=>{ const S=QL[p].S, k=S.adDs[S.adDs.indexOf(S.adXem)+b]; if(k==null||S.adDs.indexOf(S.adXem)<0) return; o.qlMo(p,k); const d=phanTuDong(p,k); if(d) d.scrollIntoView({block:'nearest'}); };
  o.qlDong=p=>{ const S=QL[p].S, ov=ngan(p), d=S.adXem!=null&&phanTuDong(p,S.adXem); S.adXem=null; if(d) d.classList.remove('on'); if(ov){ ov.classList.remove('show'); ov.innerHTML=''; } };
  o.qlTraLoi=p=>{
    const M=QL[p], S=M.S, k=S.adXem, r=dongCua(M,k), i=$(p+'-apv-tl'), txt=i?i.value.trim():''; if(!r) return;
    if(!txt){ bao('Nhập nội dung trả lời','warn'); if(i) i.focus(); return; }
    const nut=i.nextElementSibling; nut.disabled=true; nut.textContent='Đang gửi…';
    M.traLoi(r,txt).then(()=>{ delete S.adNhap[k]; r.coYkien=true; r.chuaTraLoi=false; veDong(p,k); o.qlSo(p); if(S.adXem===k) o.qlMo(p,k); },er=>{ nut.disabled=false; nut.textContent='Gửi trả lời'; bao(er.message,'warn'); });
  };
  document.addEventListener('keydown',ev=>{
    const p=Object.keys(QL).find(x=>QL[x].S.adXem!=null); if(!p||ev.ctrlKey||ev.metaKey||ev.altKey) return;
    if(document.querySelector('.app-confirm.show,#tc-hop.show,#slipcfg-ov.show,.ns-sel-nen')) return;
    if(ev.key==='Escape'){ o.qlDong(p); return; }
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    const b=ev.key==='ArrowDown'?1:ev.key==='ArrowUp'?-1:0; if(b){ ev.preventDefault(); o.qlKe(p,b); } });

  // ── hộp nhỏ + "Thiết lập kỳ" (đồng bộ · thông tin trên phiếu · xóa) ──
  const hopNho=(h,lop)=>{ const ov=o.hop('tc-hop',()=>o.qlHopDong()); ov.innerHTML='<div class="nsh-hop tc-hop-nho'+(lop||'')+'" role="dialog" aria-modal="true">'+h+'</div>'; ov.classList.add('show'); };
  o.qlHopDong=()=>{ const ov=$('tc-hop'); if(ov){ ov.classList.remove('show'); ov.innerHTML=''; } };
  o.qlThietLap=(p,tab)=>{
    const M=QL[p], S=M.S, co=!!((S.adData&&S.adData.kyList)||[]).length, T=[['dongbo',M.sheet?'Đồng bộ':'Nạp dữ liệu']].concat(co?[['phieu','Thông tin trên phiếu'],['xoa','Xóa dữ liệu']]:[]); tab=tab||(co?'phieu':'dongbo');
    const phan=(k,h)=>'<section data-phan="'+k+'"'+(k===tab?'':' hidden')+'>'+h+'</section>';
    hopNho('<div class="nsh-hop-dau"><h3>Thiết lập kỳ'+(co?' · '+e(kyTen(M)):'')+'</h3>'+nutDong('TC.qlHopDong()')+'</div>'+
      (T.length>1?'<div class="tc-tl-tab"><div class="nsh-tabs" role="tablist">'+T.map(t=>'<button type="button" role="tab" class="nsh-tab'+(t[0]===tab?' on':'')+'" data-tab="'+t[0]+'" onclick="TC.qlTab(this)">'+t[1]+'</button>').join('')+'</div></div>':'')+
      '<div class="nsh-hop-than"><div id="tc-tl-tt" role="status"></div>'+phan('dongbo',M.dongBo()+(M.cauHinh?'<div class="tc-hang-viec"><div class="nsh-dong-chu"><b>Cột dữ liệu và cách hiện phiếu</b><span>Ánh xạ cột trong tệp, chọn khoản nào hiện trên phiếu nhân viên</span></div><button class="nsq-nut" onclick="TC.qlHopDong();SLIPCFG.open(\''+M.cauHinh+'\')">'+ic('chinh')+'Cấu hình</button></div>':''))+
      (co?phan('phieu','<p class="nsh-muc-phu">Các dòng này in trên phiếu của mọi nhân viên trong kỳ.</p><div class="tc-o">'+M.ttin()+'</div><div class="nsh-hang-nut"><button class="nsh-nut" onclick="'+M.luu+'()">Lưu thông tin</button></div>')+
        phan('xoa','<div class="nsh-bao loi">'+ic('loi')+'<span>Xóa rồi không lấy lại được. Chỉ áp dụng cho kỳ '+e(kyTen(M))+'.</span></div>'+
          '<div class="tc-hang-viec"><div class="nsh-dong-chu"><b>Xóa phản hồi</b><span>Đưa phiếu về "chưa xem", xóa hết ý kiến; số tiền giữ nguyên</span></div><button class="nsq-nut do" onclick="'+M.xoaPH+'()">'+ic('lai')+'Xóa phản hồi</button></div>'+
          '<div class="tc-hang-viec"><div class="nsh-dong-chu"><b>Xóa toàn bộ phiếu của kỳ</b><span>Dùng khi cần nạp lại từ đầu</span></div><button class="nsq-nut do" onclick="'+M.xoaDL+'()">'+ic('xoa')+'Xóa phiếu</button></div>'):'')+'</div>',' tc-tl-hop');
  };
  o.qlTab=b=>{ const h=b.closest('.nsh-hop'); h.querySelectorAll('.nsh-tab').forEach(x=>x.classList.toggle('on',x===b)); h.querySelectorAll('[data-phan]').forEach(x=>{ x.hidden=x.dataset.phan!==b.dataset.tab; }); o.qlBan(''); };
  // Dòng báo trong hộp: đang chạy / đã lưu. Rỗng = xong, mở lại nút
  o.qlBan=(t,xong)=>{ const d=$('tc-tl-tt'); if(!d) return; d.innerHTML=!t?'':'<div class="nsh-bao'+(xong?' dat':'')+'">'+(xong?ic('dat'):'<i class="tc-quay"></i>')+'<span>'+e(t)+'</span></div>'; d.closest('.nsh-hop').classList.toggle('tc-ban',!!t&&!xong); };
  o.qlHong=(t,l)=>{ o.qlBan(''); bao(t,l||'warn'); };
  return o;
})();
window.TC=TC;

// ─── Nhóm hiển thị phiếu (chỉ render dòng có giá trị) ───
// [v18.185] Layout phiếu lương MỚI theo mẫu in I–X (format 61 cột).
//   - sum:true → TỔNG nhóm = cộng các dòng 'money' (bỏ dòng có cờ noSum=phần tử thứ 5).
//     Dòng giờ/ngày (gio/num0) KHÔNG phải money → tự động không cộng.
//   - Nhóm có total:'<key>' → lấy tổng từ cột (IV* dùng cột, VII/VIII/IX dùng cột).
const TN_GROUPS = [
  { header:true, name:'Thông tin nhân viên', accent:'#12305A', rows:[
    ['ho_ten','Họ và tên','txt'], ['ngay_vao_lam','Ngày vào làm','txt'],
    ['ma_bh','Mã NV','txt'], ['ma_nv','MSNV2','txt'],
    ['tham_nien','Số năm thâm niên','txt'], ['so_nguoi_phu_thuoc','Số NPT','num0'] ] },
  { name:'Thu nhập thỏa thuận', accent:'#17784B', sum:true, rows:[
    ['luong_cb','Mức lương chính','money'], ['hieu_qua_cv','HQCV','money'],
    ['bhxh_tham_gia','Mức đóng BHXH','money',false,true] ] },   // BHXH: hiển thị nhưng KHÔNG cộng vào tổng
  { name:'Thu nhập thực tế', accent:'#17784B', sum:true, rows:[
    ['tong_gio_cong','Giờ công thực tế','gio'], ['gio_chuan','Công chính','gio'], ['thanh_tien','Thành tiền 1','money'],
    ['gio_15','Tăng ca ngày thường','gio'], ['tangca_15','Thành tiền 1.5','money'],
    ['gio_x2','Tăng ca ngày nghỉ hàng tuần','gio'], ['tangca_20','Thành tiền 2','money'],
    ['gio_x3','Tăng ca lễ','gio'], ['tangca_30','Thành tiền 3','money'],
    ['cong_nang_suat','Công năng suất','gio'], ['luong_nang_suat','Lương năng suất','money'],
    ['luong_hqcv','Lương HQCV','money'], ['pc_trach_nhiem','PC-TN (CĐ thực tế)','money'] ] },
  { name:'Ngày phép, chế độ', accent:'#465872', sum:true, rows:[
    ['tong_ngay_nghi','Tổng cộng (Số ngày không làm việc)','num0'], ['phep_su_dung','Phép năm, CĐ, Lễ, Tết','num0'],
    ['tien_luong_ngay_nghi','Tiền lương ngày nghỉ','money'], ['phep_con_lai','Phép tồn (cuối kỳ)','num0'],
    ['thanhtoan_phep_nam','Trả phép (nghỉ việc)','money'] ] },
  { name:'Hoa hồng', accent:'#2A629F', sum:true, rows:[
    ['hh_xuat_sac','HH xuất sắc','money'], ['hh_dungca_ch','HH Đứng ca CH','money'], ['hh_dungca_db','HH đứng ca ĐB','money'],
    ['online_tiktok','HH Tiktok','money'], ['sale_hoahong','HH sale đội','money'], ['sale_tai_ch','HH sale','money'],
    ['hh_khac','HH khác','money'] ] },
  { name:'Các khoản khác', accent:'#2A629F', sum:true, rows:[
    ['cong_tac_phi','Công tác phí','money'], ['ho_tro_khac','Thu nhập khác','money'], ['tong_com','Tổng cơm','money'],
    ['truy_linh','Truy lĩnh','money'], ['truy_thu','Truy thu','money'], ['tien_tham_nien','Thâm niên','money'] ] },
  { name:'Các khoản trừ', accent:'#BE2D37', total:'tong_phai_tru', neg:true, rows:[
    ['tong_tam_ung','Tạm ứng','money'], ['bhxh_105','Tổng BHXH','money'], ['thue_tncn','Thuế TNCN','money'] ] },
  { name:'Tổng thu nhập', accent:'#12305A', total:'tong_thu_nhap', rows:[] },
  { name:'Thực lãnh', accent:'#17784B', total:'tong_thuc_lanh', rows:[] },
  { name:'Thông tin tài khoản', accent:'#2A629F', rows:[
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
  wrap.innerHTML=TC.nv(_tnSlipCore(p,d),{luc:p.xacNhanLuc?_tnDt(p.xacNhanLuc):'',xn:'tnConfirm()',bat:'tnToggleFb()',gui:'tnSendFb()',id:'tn-fb',
      goi:'Nếu có sai sót hoặc thắc mắc, nhập tại đây gửi quản trị...',td:tnThreadHtml(p.phanHoi)});
}
function _tnDt(t){ if(!t)return''; const d=new Date(t); return ('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
// [v18.121] Chuẩn hoá ngày: nhận cả serial Google Sheets/Excel (epoch 1899-12-30, vd 46217=14/07/2026) lẫn chuỗi ISO yyyy-mm-dd -> dd/mm/yyyy.
function _tnDate(s){ if(s==null||s==='')return''; const t=String(s).trim();
  if(/^\d+(\.\d+)?$/.test(t)){ const n=parseFloat(t); if(n>=20000&&n<80000){ const dt=new Date(Math.round((n-25569)*86400000)); if(!isNaN(dt.getTime())){ const z=x=>(x<10?'0':'')+x; return z(dt.getUTCDate())+'/'+z(dt.getUTCMonth()+1)+'/'+dt.getUTCFullYear(); } } return t; }
  const p=t.slice(0,10).split('-'); return p.length===3?(p[2]+'/'+p[1]+'/'+p[0]):t; }
function tnThreadHtml(list){ return TC.traoDoi(list,_tnDt); }
function tnToggleFb(){ const f=document.getElementById('tn-fb'); if(f){ f.style.display=f.style.display==='none'?'block':'none'; if(f.style.display==='block'){const i=document.getElementById('tn-fb-inp'); if(i)i.focus();} } }
function tnConfirm(){
  if(!TN.phieu) return;
  supa.rpc('fn_tn_confirm',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:TN.phieu.id}).then(({data})=>{
    if(data&&data.success){ TN._acked=TN._acked||{}; if(TN.phieu)TN._acked[TN.phieu.id]=1; if(typeof showToast==='function')showToast('✓ Đã xác nhận','ok'); tnLoadKy(TN.ky); }
    else if(typeof showToast==='function') showToast((data&&data.error)||'Lỗi','warn');
  }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối, thử lại.','warn'); });
}
function tnSendFb(){
  const i=document.getElementById('tn-fb-inp'); const txt=i?i.value.trim():'';
  if(!txt){ if(typeof showToast==='function')showToast('Nhập nội dung','warn'); return; }
  supa.rpc('fn_tn_feedback',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:TN.phieu.id,p_noi_dung:txt}).then(({data})=>{
    if(data&&data.success){ TN._acked=TN._acked||{}; if(TN.phieu)TN._acked[TN.phieu.id]=1; if(typeof showToast==='function')showToast('✓ Đã gửi ý kiến','ok'); tnLoadKy(TN.ky); }
    else if(typeof showToast==='function') showToast((data&&data.error)||'Lỗi','warn');
  }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối, thử lại.','warn'); });
}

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
  }).catch(()=>{ if(err)err.textContent='Lỗi kết nối.'; });
}
function tnAdminShell(){ TC.qlKhung('tn'); if((TN.adData&&TN.adData.kyList||[]).length) tnAdminLoad(TN.adKy, true); }   // mở màn: tự nhảy sang kỳ có dữ liệu nếu kỳ mặc định trống
function _tnDongBoHtml(){
  // [v18.36] mặc định = THÁNG TRƯỚC (lương tháng N chốt đầu tháng N+1)
  const now=new Date(); const pm=new Date(now.getFullYear(), now.getMonth()-1, 1); const defM=pm.getFullYear()+'-'+String(pm.getMonth()+1).padStart(2,'0');
  return TC.dongBo({p:'tn',thang:defM,nhanThang:'Tháng đồng bộ / hiển thị',giua:TC.secret('tn-secret'),dongBo:'tnAdminSyncNow',nhap:'tnAdminImportData',
    mo:'Chọn tháng cần đồng bộ → kéo tất cả dòng sheet TN vào kỳ đó (đây cũng là tháng hiển thị cho NV). Secret chỉ giữ trong phiên.',
    thay:'xóa sạch phiếu của tháng này trước khi nạp (nạp mới bỏ cũ)'});
}
function _tnSyncKy(){ const m=(document.getElementById('tn-sync-month')||{}).value||nsHomNayVN().slice(0,7); return {ky:m, ten:'Tháng '+parseInt(m.slice(5))+', '+m.slice(0,4)}; }
function tnAdminSyncNow(){
  const sec=((document.getElementById('tn-secret')||{}).value||'').trim();
  if(!sec){ if(typeof showToast==='function')showToast('Nhập secret để đồng bộ','warn'); const i=document.getElementById('tn-secret'); if(i)i.focus(); return; }
  const k=_tnSyncKy();
  TC.qlBan('Đang lấy dữ liệu từ Sheet…');
  const url=TN.syncUrl+(TN.syncUrl.indexOf('?')>=0?'&':'?')+'secret='+encodeURIComponent(sec);
  fetch(url).then(r=>r.json()).then(res=>{
    if(!res||!res.success){ TC.qlHong('Sheet: '+((res&&res.error)||'lỗi — kiểm secret'),'err'); return; }
    tnAdminDoSync(k.ky,k.ten,res.rows||[]);
  }).catch(()=>{ TC.qlHong('Lỗi lấy Sheet (kiểm secret/CORS)','err'); });
}
// [Excel/CSV] Nhập DATA lương từ file .xlsx (ưu tiên) hoặc .csv — map theo cấu hình cột hiện hành.
function tnAdminImportData(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const k=_tnSyncKy(); const name=(f.name||'').toLowerCase();
  const go=(rows)=>{ inp.value=''; if(!rows.length){ TC.qlHong('Không có dòng dữ liệu hợp lệ (thiếu Mã NV?)'); return; } tnAdminDoSync(k.ky,k.ten,rows,f.name); };
  const fail=(m)=>{ inp.value=''; TC.qlHong(m,'err'); };
  if(name.endsWith('.csv')){
    const rd=new FileReader();
    rd.onload=()=>{ try{ go(tnParseCsv(rd.result)); }catch(e){ fail('Lỗi đọc CSV: '+e.message); } };
    rd.onerror=()=>fail('Lỗi đọc CSV'); rd.readAsText(f,'utf-8'); return;
  }
  if(name.endsWith('.xlsx')||name.endsWith('.xls')){
    TC.qlBan('Đang đọc Excel…');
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
    TC.qlHong('Không nhận được dòng nào từ Sheet/CSV — đã hủy để tránh mất dữ liệu. Kiểm tra secret / tab "TN" / CSV rồi thử lại.','err');
    return;
  }
  // [Request 2] "Thay dữ liệu cũ": xóa sạch phiếu kỳ này TRƯỚC khi nạp (chỉ khi CÓ dữ liệu mới)
  const replace = !!(document.getElementById('tn-sync-replace')||{}).checked;
  // [AN TOÀN — chống mất/sai bảng lương do cấu hình cột] "Thay dữ liệu cũ" = XÓA sạch kỳ rồi ghi (KHÔNG hoàn tác).
  // Từ khi cho phép ánh xạ lại cột (SLIPCFG), cấu hình sai có thể làm parse THIẾU dòng (vẫn >0) → guard 0-dòng ở trên không bắt.
  // → Bắt xác nhận trước khi xóa + cảnh báo khi số phiếu mới GIẢM MẠNH so với hiện có (dấu hiệu map sai cột Mã NV).
  if(replace){
    const cur=(TN.adData && TN.adKy===ky && Array.isArray(TN.adData.danhSach)) ? TN.adData.danhSach.length : null;
    let msg='Sẽ xóa toàn bộ dữ liệu lương kỳ '+ky+(cur!=null?(' ('+cur+' phiếu hiện có)'):'')+' rồi ghi '+rows.length+' phiếu mới.';
    if(cur!=null && rows.length < cur*0.6) msg+='\n\nSố phiếu mới ('+rows.length+') giảm mạnh so với hiện có ('+cur+'). Có thể do cấu hình cột sai (Mã NV rơi vào cột trống) — hãy kiểm tra lại "Cấu hình" trước khi tiếp tục.';
    // [an toàn] Dòng mẫu để admin soi nhanh có bị lệch cột giá trị không (vd Thực lãnh sai bất thường).
    const s0=rows[0]||{}; if(s0.ho_ten||s0.tong_thuc_lanh) msg+='\n\nVD dòng đầu'+(fname?(' ('+fname+')'):'')+': '+(s0.ho_ten||'(tên trống)')+(s0.ma_nv?(' · '+s0.ma_nv):'')+(s0.tong_thuc_lanh?(' · Thực lãnh '+_tnMoney(s0.tong_thuc_lanh)+'₫'):'');
    msg+='\n\nThao tác không hoàn tác được. Tiếp tục?';
    const ok=await appConfirm(msg,{title:'Thay dữ liệu cũ — xác nhận',okLabel:'Xóa & ghi mới',danger:true});
    if(!ok){ TC.qlBan(''); return; }
  }
  const _write=()=>{
    supa.rpc('fn_tn_sync',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky,p_ten:ten,p_rows:rows}).then(({data,error})=>{
      if(error||!data||!data.success){ TC.qlHong('Đồng bộ lỗi: '+((data&&data.error)||(error&&error.message)),'err'); return; }
      TN.adKy=ky; supa.rpc('fn_tn_admin_list',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky}).then(({data:d2})=>{ if(d2&&d2.success){TN.adData=d2; tnAdminShell();} else TC.qlHong('Đã nạp dữ liệu nhưng chưa tải lại được danh sách, bấm chọn lại kỳ.'); });
    }).catch(()=>TC.qlHong('Lỗi kết nối khi ghi dữ liệu.','err'));
  };
  TC.qlBan((replace?'Đang thay dữ liệu cũ + ghi ':'Đang ghi ')+rows.length+' phiếu…');
  if(replace){
    // [AN TOÀN] fn_tn_sync là UPSERT, KHÔNG tự xóa → chỉ ghi mới KHI xóa cũ THÀNH CÔNG.
    //   Clear lỗi mà vẫn ghi → NV vắng trong file mới còn giữ phiếu cũ (trộn dữ liệu, sai hợp đồng "thay").
    supa.rpc('fn_tn_admin_clear',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky,p_mode:'all'}).then(({data,error})=>{
      if(error || !data || !data.success){
        const nf = error && /find the function|does not exist|schema cache/i.test(error.message||'');
        TC.qlHong(nf ? 'Chưa có hàm xóa (chạy SQL tn_v6_xoa) — đã hủy ghi để tránh trộn dữ liệu' : ('Xóa dữ liệu cũ thất bại — đã hủy ghi mới để tránh trộn cũ/mới. '+((data&&data.error)||(error&&error.message)||'')),'err');
        return;
      }
      _write();
    }).catch(()=>{ TC.qlHong('Lỗi kết nối khi xóa dữ liệu cũ — đã hủy ghi mới (tránh trộn dữ liệu).','err'); });
  } else _write();
}
function tnAdminLoad(ky, allowAuto){
  const cu=TN.adKy; TN.adKy=ky; TC.qlDangTai('tn');
  supa.rpc('fn_tn_admin_list',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky}).then(({data,error})=>{
    if(TN.adKy!==ky || !TC.qlTaiXong('tn',cu,data,error)) return;
    // [auto] Mở console mà kỳ đang chọn TRỐNG nhưng còn kỳ khác → tự tìm kỳ CÓ dữ liệu (tránh tưởng "mất")
    if(allowAuto && (!data.danhSach||!data.danhSach.length) && (data.kyList||[]).length>1){
      tnAdminAutoFindKy((data.kyList||[]).filter(k=>k.ky!==ky).map(k=>k.ky)); return;
    }
    TC.qlVe('tn');
  }).catch(()=>TC.qlTaiXong('tn',cu,null,true));
}
function tnAdminAutoFindKy(kyArr){
  if(!kyArr.length){ TC.qlVe('tn'); return; }   // không kỳ nào có data → hiện kỳ hiện tại (trống)
  const k=kyArr[0];
  supa.rpc('fn_tn_admin_list',{p_ma:TN.ma,p_password:TN.pw,p_ky:k}).then(({data})=>{
    if(data&&data.success&&data.danhSach&&data.danhSach.length){
      TN.adKy=k; TN.adData=data;
      TC.qlVe('tn');
    } else tnAdminAutoFindKy(kyArr.slice(1));
  });
}
TC.qlKhai({p:'tn',S:TN,ten:'TN',sheet:true,tien:['thucLanh','Thực lãnh','Tổng thực lãnh'],tai:'tnAdminLoad',moHet:'tnAdOpenAll',gio:_tnDt,cauHinh:'tn',
  trongMo:'Đồng bộ từ Sheet hoặc tải tệp Excel/CSV để nạp phiếu.',
  // Cột phụ: đọc từ dữ liệu phiếu nếu fn_tn_admin_list có trả; không có thì bảng chỉ còn cột Thực lãnh
  cot:[['tongThuNhap','Thu nhập','tong_thu_nhap'],['tongPhaiTru','Khấu trừ','tong_phai_tru'],['thucNhanCk','Chuyển khoản','thuc_nhan_ck'],['thucNhanTm','Tiền mặt','thuc_nhan_tm']].map(c=>({k:c[0],nhan:c[1],lay:r=>r[c[0]]!=null?r[c[0]]:(r.duLieu||{})[c[2]]})),
  moMot:(r,v)=>TC.goi(supa.rpc('fn_tn_admin_toggle',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ma_nv:r.maNV,p_hien:v})),
  // [Request 1] Admin xem phiếu chi tiết như NV tự xem (chỉ đọc). Nhãn kỳ / ngày chi / xác nhận bổ sung từ danh sách nếu RPC chưa trả.
  phieu:r=>TC.goi(supa.rpc('fn_tn_admin_thread',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:r.id})).then(data=>{
    if(!data.duLieu) throw new Error('Phiếu này chưa có dữ liệu chi tiết.');
    const k=(TN.adData&&TN.adData.kyList||[]).find(x=>x.ky===TN.adKy);
    data.ky=data.ky||TN.adKy; data.kyTen=data.kyTen||(k?(k.ten||k.ky):TN.adKy); data.ngayChi=data.ngayChi||(TN.adData&&TN.adData.ngayChi)||null; data.xacNhanLuc=data.xacNhanLuc||r.xacNhanLuc||null;
    return {html:_tnSlipCore(data,data.duLieu),td:data.phanHoi}; }),
  traLoi:(r,txt)=>TC.goi(supa.rpc('fn_tn_admin_reply',{p_ma:TN.ma,p_password:TN.pw,p_phieu_id:r.id,p_noi_dung:txt})),
  dongBo:_tnDongBoHtml,luu:'tnAdSetNgayChi',xoaPH:'tnAdClearResponses',xoaDL:'tnAdClearData',
  ttin:()=>TC.o('Ngày chi lương','<input type="date" id="tn-ngaychi" class="nsh-o" value="'+_tnEsc((TN.adData.ngayChi||'').slice(0,10))+'">')});
// [Request 1] Xóa dữ liệu / phản hồi của kỳ hiện tại (cần SQL fn_tn_admin_clear)
function tnAdClearData(){ tnAdClear('all'); }
function tnAdClearResponses(){ tnAdClear('responses'); }
async function tnAdClear(mode){
  const ky=TN.adKy; if(!ky) return;
  const msg = mode==='all'
    ? 'Xóa toàn bộ dữ liệu lương kỳ '+ky+'?\nMọi phiếu và phản hồi của kỳ này sẽ bị xóa vĩnh viễn.'
    : 'Xóa phản hồi NV kỳ '+ky+'?\nReset trạng thái "đã xem / đã xác nhận" và xóa hết ý kiến. Nhân viên sẽ phải xác nhận lại.';
  const ok=await appConfirm(msg,{title: mode==='all'?'Xóa dữ liệu kỳ':'Xóa phản hồi', okLabel:'Xóa', danger:true});
  if(!ok) return;
  supa.rpc('fn_tn_admin_clear',{p_ma:TN.ma,p_password:TN.pw,p_ky:ky,p_mode:mode}).then(({data,error})=>{
    if(error && /find the function|does not exist|schema cache/i.test(error.message||'')){ if(typeof showToast==='function')showToast('Hãy chạy SQL tn_v6_xoa.sql trước','warn'); return; }
    if(data&&data.success){ TC.qlHopDong(); tnAdminLoad(ky); }
    else if(typeof showToast==='function')showToast((data&&data.error)||'Không xóa được','warn');
  }).catch(()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối','warn'); });
}
try{ window.tnAdClearData=tnAdClearData; window.tnAdClearResponses=tnAdClearResponses; }catch(e){}
// [v18.39] Đặt ngày chi lương cho kỳ → hiển thị trên phiếu NV
function tnAdSetNgayChi(){
  const v=(document.getElementById('tn-ngaychi')||{}).value||null; TC.qlBan('Đang lưu…');
  supa.rpc('fn_tn_admin_ngaychi',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ngay:v}).then(({data,error})=>{
    if(error && /find the function|does not exist|schema cache/i.test(error.message||'')){ TC.qlHong('Hãy chạy SQL tn_v3_ngaychi.sql trước'); return; }
    if(data&&data.success){ if(TN.adData)TN.adData.ngayChi=v; TC.qlBan(v?('Đã lưu ngày chi lương '+_tnDate(v)):'Đã xóa ngày chi lương',true); }
    else TC.qlHong((data&&data.error)||'Không lưu được');
  }).catch(()=>TC.qlHong('Lỗi kết nối'));
}
function tnAdOpenAll(on){
  const den=on?TC.qlDen('tn'):null; if(den===undefined) return;
  const done=(data)=>{ if(data&&data.success){ TC.qlHopDong(); tnAdminLoad(TN.adKy); } else if(typeof showToast==='function')showToast((data&&data.error)||'Lỗi','warn'); };
  const hong=()=>{ if(typeof showToast==='function')showToast('Lỗi kết nối','warn'); };
  supa.rpc('fn_tn_admin_toggle',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ma_nv:null,p_hien:on,p_hien_all_den:den}).then(({data,error})=>{
    if(error && /find the function|does not exist|schema cache|p_hien_all_den/i.test(error.message||'')){
      // RPC cũ chưa có tham số hạn (chưa chạy tn_v2_hengio.sql) → lùi về 5 tham số, không hẹn giờ
      if(den && typeof showToast==='function')showToast('Chưa bật được hẹn giờ — hãy chạy SQL tn_v2_hengio.sql','warn');
      supa.rpc('fn_tn_admin_toggle',{p_ma:TN.ma,p_password:TN.pw,p_ky:TN.adKy,p_ma_nv:null,p_hien:on}).then(({data:d2})=>done(d2)).catch(hong);
    } else done(data);
  }).catch(hong);
}

try{ window.tnInitPage=tnInitPage; window.tnAdminInitPage=tnAdminInitPage; }catch(e){}
