// ═══════════════════════════════════════════════════════════════════════════
//  THEO DÕI PHONG ĐỘ (app nhân viên) — CHỈ XEM lỗi của chính NV + cách quản lý
//  đã xử lý từng lỗi (Nhắc nhở / Nhắc nhở + biên bản / Xử lý kỷ luật) + phản hồi.
//  Chọn tháng (từ 2026-08 → tháng hiện tại). RPC: fn_diem_theo_doi_nv.
// ═══════════════════════════════════════════════════════════════════════════
let _tddThang = null;
const _TDD_MIN = '2026-08';

function _tddEsc(s){ return String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }
function _tddThangMax(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function _tddAddMonth(ym, delta){
  let y=parseInt(ym.slice(0,4),10), m=parseInt(ym.slice(5,7),10)-1+delta;
  y+=Math.floor(m/12); m=((m%12)+12)%12;
  return y+'-'+String(m+1).padStart(2,'0');
}
function _tddThangLabel(ym){ const p=ym.split('-'); return 'Tháng '+p[1]+'/'+p[0]; }

// mã → nhãn loại lỗi
const _TDD_LOAI = { QUEN_RA:'Quên ra ca', QUEN_VAO:'Quên vào ca', THIEU_LICH:'Thiếu lịch ca',
  THIEU_ANH:'Thiếu ảnh nón', THIEU_BANGIAO:'Thiếu bàn giao', BO_SUNG:'Bổ sung ca' };
// mã hình thức → [nhãn, lớp màu]
const _TDD_HF = { NHAC_NHO:['Nhắc nhở',''], NHAC_NHO_BB:['Nhắc nhở + biên bản','cho'], KY_LUAT:['Xử lý kỷ luật','loi'] };

function _tddJs(s){ return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"); }
// [v18.88/93] Giải trình + biên bản gắn ĐÚNG 1 lỗi. ĐÃ nộp → luôn hiện (kể cả lỗi Nhắc nhở);
//   chưa nộp → chỉ hiện nút với lỗi "Chờ" (bắt buộc).
function _tddGiaiTrinh(e){
  const gt = e.giai_trinh || [];
  const stMap = { DA_NOP:['Chờ QLNS duyệt','cho'], DA_DUYET:['Đã duyệt','dat'], MIEN:['Đã miễn','mo'] };
  const mo = "bsBienBanMo('"+_tddJs(e.event_key)+"')";
  if(gt.length){
    return '<div class="pd-gt"><div class="nsh-nhan">Giải trình / biên bản đã nộp</div>'+
      gt.map(function(b){
        const anhs=(b.anh_urls&&b.anh_urls.length)?b.anh_urls:[];
        const st=stMap[b.trang_thai]||[b.trang_thai||'','mo'];
        return '<div class="pd-gt-muc">'+
          '<div class="pd-hai-dau"><span class="nsh-nhan-tt '+st[1]+'">'+_tddEsc(st[0])+'</span><small>'+_tddEsc(b.khi||'')+'</small></div>'+
          (b.noi_dung?'<p>'+_tddEsc(b.noi_dung)+'</p>':'')+
          (anhs.length?'<div class="pd-anh">'+anhs.map(function(u){return '<a href="'+_tddEsc(u)+'" target="_blank" rel="noopener"><img src="'+_tddEsc(u)+'" alt="Ảnh biên bản" loading="lazy"></a>';}).join('')+'</div>':'')+
          (b.ghi_chu_ql?'<p><b>QLNS:</b> '+_tddEsc(b.ghi_chu_ql)+'</p>':'')+
        '</div>';
      }).join('')+
      // [v18.124] Đã nộp rồi VẪN cho gửi THÊM ảnh/biên bản vào đúng lỗi này (RPC insert thêm dòng, không ghi đè)
      '<button type="button" class="nsh-nut phu nho full" onclick="'+mo+'">Gửi thêm ảnh / biên bản</button></div>';
  }
  // chưa nộp: chỉ hiện nút với lỗi BẮT BUỘC (Chờ); lỗi Nhắc nhở chưa nộp → không hiện gì
  if(!e.can_giai_trinh) return '';
  return '<div class="pd-gt"><div class="nsh-bao loi"><div><b>Cần nộp giải trình + biên bản giấy (có ảnh)</b> cho lỗi này.</div></div>'+
    '<button type="button" class="nsh-nut full" onclick="'+mo+'">Nộp giải trình + biên bản</button></div>';
}

// ═══════════════════════════════════════════════════════════════════════════
//  [v19] KHUNG TRANG (pd*): băng đầu + tab theo quyền + nút lùi.
//  Tab: toi (tdd*) · diem (diemHub*, js/admin/09) · gs (tcGs*, js/pages/08).
// ═══════════════════════════════════════════════════════════════════════════
const _pdSvg = (d, c) => '<svg class="'+(c||'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const PD_IC = {
  x: _pdSvg('<path d="M18 6L6 18M6 6l12 12"/>'), truoc: _pdSvg('<path d="M15 18l-6-6 6-6"/>'), sau: _pdSvg('<path d="M9 18l6-6-6-6"/>'),
  mui: _pdSvg('<path d="M9 18l6-6-6-6"/>','nsh-mui'), tai: _pdSvg('<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>'),
  thung: _pdSvg('<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/>'),
  lichSu: _pdSvg('<path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l2.5 2.500"/>')
};
// vòng điểm x/10; lop = dat|cho|loi|''
function pdVong(diem, lop, to){
  const p = diem==null ? 0 : Math.max(0, Math.min(100, Number(diem)*10));
  return '<span class="pd-vong '+(lop||'')+(to?' to':'')+'" role="img" aria-label="Điểm '+(diem==null?'chưa có':diem+'/10')+'"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/>'+
    (p?'<circle class="d" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="'+p+' 100"/>':'')+'</svg><b>'+(diem==null?'—':_tddEsc(diem))+'</b>'+(to?'<small>/10</small>':'')+'</span>';
}
function pdThangHtml(nhan, ham, truoc, sau){
  return '<div class="pd-thang"><button type="button" class="nsh-icon" aria-label="Tháng trước" '+(truoc?'onclick="'+ham+'(-1)"':'disabled')+'>'+PD_IC.truoc+'</button><b>'+nhan+'</b>'+
    '<button type="button" class="nsh-icon" aria-label="Tháng sau" '+(sau?'onclick="'+ham+'(1)"':'disabled')+'>'+PD_IC.sau+'</button></div>';
}
function pdTrong(chu){ return '<div class="nsh-trong">'+_pdSvg('<circle cx="12" cy="12" r="9"/><path d="M8 12.500l2.500 2.500 5.500-5.500"/>')+chu+'</div>'; }
// giữ nội dung cũ (mờ đi) tới khi có mới; chưa có gì thì hiện khung chờ
function pdDangTai(el){ if(el.childElementCount && !el.querySelector('.ns-loi-tc')) el.classList.add('pd-cho'); else el.innerHTML='<div class="pd-doi">Đang tải...</div>'; }
function pdXongTai(el, html){ el.classList.remove('pd-cho'); if(html!=null) el.innerHTML=html; else if(el.querySelector(':scope > .pd-doi, :scope > .ns-loi-tc')) el.innerHTML=''; }

const PD_TAB = {
  toi:  { ten:'Của tôi', tieu:'Theo dõi phong độ', mo:'Điểm & xử lý lỗi của bạn', menu:'theodoi', khoi:'tdd-root', nap:function(){ tddLoad(); }, tai:function(){ tddLoad(); } },
  diem: { ten:'Toàn hệ thống', tieu:'Điểm hệ thống', mo:'Toàn bộ nhân viên · trừ điểm theo lỗi', menu:'diem', khoi:'pd-diem', quyen:'diem.xem', nap:function(){ diemHubKhoiTao(); }, tai:function(){ diemHubLoad(); } },
  gs:   { ten:'Giám sát trưởng ca', tieu:'Trưởng ca toàn chuỗi', mo:'Hôm nay', menu:'giamsat', khoi:'pd-gs', quyen:'nhansu.giamsat', nap:function(){ tcGsKhoiTao(); }, tai:function(){ tcGsReload(); } }
};
const _pd = { tab:null, cho:null, nap:{}, ai:null, truoc:'home', dangMo:false, luot:0 };

// dùng đúng luật hiện mục của menu (vai trò + phân quyền), không tự đặt luật riêng
function _pdCoQuyen(quyen){
  let it=null;
  try{ Object.keys(HUB_GROUPS).forEach(function(k){ (HUB_GROUPS[k].items||[]).forEach(function(x){ if(!it && x.quyen===quyen) it=x; }); }); return !!it && !!_hubItemVisible(it); }catch(e){ return false; }
}
function _pdDsTab(){
  const ds=[];
  if(SESSION.vaiTro!=='CUA_HANG') ds.push('toi');   // điểm của chính mình: trang này xưa nay mở được cho mọi tài khoản cá nhân
  if(_pdCoQuyen('diem.xem')) ds.push('diem');
  if(_pdCoQuyen('nhansu.giamsat')) ds.push('gs');
  return ds.length?ds:['toi'];
}
function pdMoTab(tab){ _pd.cho=tab; goToPage('theodoi'); }
function _pdGhiLichSu(thay){ try{ history[thay?'replaceState':'pushState']({ nsPd:_pd.tab, l:_pd.luot }, ''); }catch(e){} }

function _pdVe(ds){
  const T=PD_TAB[_pd.tab];
  document.getElementById('pd-dau').innerHTML='<div class="nsh-dau"><div class="pd-dau-hang"><div><h2 class="nsh-dau-ten">'+T.tieu+'</h2><p class="nsh-dau-mo" id="pd-dau-mo">'+T.mo+'</p></div>'+
    '<button type="button" class="nsh-nut kinh nho pd-tai" aria-label="Tải lại" onclick="pdTaiLai()">'+PD_IC.tai+'<span>Tải lại</span></button></div></div>';
  document.getElementById('pd-tabs').innerHTML = ds.length>1 ? '<div class="nsh-tabs" role="tablist">'+ds.map(function(k){
    return '<button type="button" role="tab" aria-selected="'+(k===_pd.tab)+'" class="nsh-tab'+(k===_pd.tab?' on':'')+'" onclick="pdChonTab(\''+k+'\')">'+PD_TAB[k].ten+'</button>'; }).join('')+'</div>' : '';
  Object.keys(PD_TAB).forEach(function(k){ document.getElementById(PD_TAB[k].khoi).hidden = (k!==_pd.tab); });
}
function pdMoTa(tab, chu){ PD_TAB[tab].mo=chu; if(_pd.tab===tab){ const e=document.getElementById('pd-dau-mo'); if(e) e.textContent=chu; } }
function pdTaiLai(){ PD_TAB[_pd.tab].tai(); }
function pdChonTab(tab, khongGhi){
  const ds=_pdDsTab(); if(ds.indexOf(tab)<0) tab=ds[0];
  if(tab===_pd.tab && _pd.nap[tab]) return;
  _pd.tab=tab; _pdVe(ds); window.scrollTo(0,0);
  if(!khongGhi) _pdGhiLichSu();
  if(typeof ns18SyncSidebar==='function') ns18SyncSidebar(PD_TAB[tab].menu);
  if(!_pd.nap[tab]){ _pd.nap[tab]=true; PD_TAB[tab].nap(); }
}

function tddInitPage(){
  const root=document.getElementById('tdd-root'); if(!root || !SESSION) return;
  if(!_tddThang) _tddThang=_tddThangMax();
  if(_tddThang<_TDD_MIN) _tddThang=_TDD_MIN;
  if(_pd.ai!==SESSION.ma){   // đổi tài khoản → bỏ sạch số liệu của người trước
    _pd.ai=SESSION.ma; _diemHub.list=[]; _diemHub.tk={}; _tcGsData=null; _pd.tab=null;
    ['tdd-root','diem-hub-controls','diem-hub-body','tcgs-controls','tcgs-body'].forEach(function(id){ document.getElementById(id).innerHTML=''; });
  }
  const ds=_pdDsTab(), moiVao=!_pd.dangMo;
  const tab=(_pd.cho && ds.indexOf(_pd.cho)>=0) ? _pd.cho : ds[0];
  const doiTab=tab!==_pd.tab;
  _pd.cho=null; _pd.tab=tab; _pd.nap={}; _pd.dangMo=true;
  if(moiVao) _pd.luot++;
  _pdVe(ds);
  if(moiVao || doiTab) _pdGhiLichSu();
  _pd.nap[tab]=true; PD_TAB[tab].nap();
  // goToPage tô sáng mục "Theo dõi phong độ" ngay sau hàm này → tô lại đúng mục của tab
  setTimeout(function(){ if(currentPage==='theodoi' && typeof ns18SyncSidebar==='function') ns18SyncSidebar(PD_TAB[_pd.tab].menu); },0);
}
// Nhớ trang đang đứng trước khi vào đây (mọi điều hướng đều bắt đầu từ một lần bấm)
['click','keydown'].forEach(function(t){ document.addEventListener(t, function(){ if(typeof currentPage!=='undefined' && currentPage && currentPage!=='theodoi'){ _pd.truoc=currentPage; _pd.dangMo=false; } }, true); });
// Nút Quay lại / vuốt lùi: đóng hộp đang mở → về tab trước → về trang trước
window.addEventListener('popstate', function(e){
  if(typeof currentPage==='undefined' || currentPage!=='theodoi') return;
  const hop=document.getElementById('diem-bulk-ov')||document.getElementById('diem-history-ov');
  if(hop){ hop.remove(); _pdGhiLichSu(); return; }
  const st=e.state;
  if(st && st.nsPd && st.l===_pd.luot){ pdChonTab(st.nsPd, true); return; }
  _pd.dangMo=false; goToPage(_pd.truoc||'home');
});
// Bấm ra ngoài → đóng gợi ý tìm
document.addEventListener('click', function(e){ document.querySelectorAll('#page-theodoi .pd-goi-y').forEach(function(d){ if(!d.parentElement.contains(e.target)) d.style.display='none'; }); });

function tddDoiThang(delta){
  const moi=_tddAddMonth(_tddThang, delta);
  if(moi<_TDD_MIN || moi>_tddThangMax()) return;
  _tddThang=moi; tddLoad();
}
window.tddInitPage=tddInitPage; window.tddDoiThang=tddDoiThang; window.moTheoDoiPhongDo=function(){ goToPage('theodoi'); };

let _tddLuot=0;
async function tddLoad(){
  const root=document.getElementById('tdd-root'); if(!root) return;
  const luot=++_tddLuot; pdDangTai(root);
  try{
    const { data } = await supa.rpc('fn_diem_theo_doi_nv', { p_ma_nv: SESSION.ma, p_thang: _tddThang });
    if(luot!==_tddLuot) return;
    if(!data || !data.ok){ pdXongTai(root, _tddThangNav()+nsLoiHtml('Không tải được dữ liệu.','tddLoad()')); return; }
    pdXongTai(root); _tddRender(data);
  }catch(e){ if(luot===_tddLuot) pdXongTai(root, _tddThangNav()+nsLoiHtml((e&&e.message)||'','tddLoad()')); }
}
function _tddThangNav(){ return pdThangHtml(_tddThangLabel(_tddThang), 'tddDoiThang', _tddAddMonth(_tddThang,-1)>=_TDD_MIN, _tddAddMonth(_tddThang,1)<=_tddThangMax()); }

function _tddRender(d){
  const root=document.getElementById('tdd-root'); if(!root) return;
  const sk=(d.su_kien||[]).filter(e=>!e.da_mien);
  const daXL=sk.filter(e=>e.hinh_thuc).length;
  const mau=d.diem==null?'':d.diem<=5?'loi':d.diem<=6?'cho':'dat';
  const so=(v,t)=>'<div><b>'+v+'</b><span>'+t+'</span></div>';

  let h='<div class="pd-toi"><aside>'+_tddThangNav()+
    '<div class="nsh-the pd-tom">'+pdVong(d.diem, mau, true)+
      '<div class="pd-tom-chu"><h3 class="nsh-muc-ten">'+_tddEsc(d.ten_nv||d.ma_nv)+'</h3><div class="nsh-muc-phu">'+_tddEsc(d.ma_nv||'')+'</div></div>'+
      '<div class="pd-tom-so">'+so(d.so_lan_bs||0,'Bổ sung công')+so(sk.length,'Số lỗi')+so(daXL+'/'+sk.length,'Đã xử lý')+'</div>'+
    '</div></aside><section>';

  if(!sk.length){
    h+='<div class="nsh-ds">'+pdTrong('<b>Tháng này bạn chưa bị trừ điểm nào</b>Giữ vững nhé!')+'</div>';
  } else {
    h+='<div class="nsh-bao"><div><div>Quản lý đã xử lý <b>'+daXL+'/'+sk.length+'</b> lỗi. Bạn được thông báo mỗi khi quản lý xử lý một lỗi.</div>'+
       '<div class="pd-bao-2">Nhân viên phải giải trình riêng cho từng trường hợp vi phạm bị trừ điểm. Nếu đã có tường trình nhưng tiếp tục vi phạm, nhân viên phải gửi biên bản mới để giải trình cho lỗi phát sinh.</div></div></div>';
    h+='<div class="nsh-muc pd-muc"><h3>Các lỗi trong tháng ('+sk.length+')</h3></div>';
    sk.forEach(e=>{
      const hf=e.hinh_thuc?_TDD_HF[e.hinh_thuc]:null;
      h+='<article class="nsh-the pd-loi">'+
        '<div class="pd-hai-dau"><b>'+_tddEsc(_TDD_LOAI[e.loai]||e.loai)+((e.loai==='BO_SUNG'&&e.bs_lan)?(' · Lần '+e.bs_lan):'')+'</b>'+
          '<span class="nsh-nhan-tt '+(hf?hf[1]:'mo')+'">'+(hf?hf[0]:'Chờ quản lý xử lý')+'</span></div>'+
        '<div class="nsh-muc-phu">'+[e.ngay,e.mo_ta,hf?(e.mac_dinh?'Mặc định':'Quản lý đã xử lý'):''].filter(Boolean).map(_tddEsc).join(' · ')+'</div>'+
        (e.phan_hoi?'<p class="pd-phan-hoi"><b>Phản hồi:</b> '+_tddEsc(e.phan_hoi)+'</p>':'')+
        _tddGiaiTrinh(e)+
      '</article>';
    });
    // chốt cuối
    const c=d.chot;
    if(c && c.hinh_thuc){
      const cf=_TDD_HF[c.hinh_thuc]||['—','mo'];
      h+='<article class="nsh-the pd-loi pd-chot"><div class="pd-hai-dau"><b>Kết luận của quản lý</b><span class="nsh-nhan-tt '+cf[1]+'">'+cf[0]+'</span></div>'+
        (c.khi?'<div class="nsh-muc-phu">'+_tddEsc(c.khi)+'</div>':'')+
        (c.phan_hoi?'<p class="pd-phan-hoi">'+_tddEsc(c.phan_hoi)+'</p>':'')+'</article>';
    }
  }
  root.innerHTML=h+'</section></div>';
}
