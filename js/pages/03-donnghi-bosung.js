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
  if(el.querySelector('.dyc-bang')) el.classList.add('dyc-cho-tai');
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
function _dycNhanTT(tt){
  const c=(tt==='Đã duyệt'||tt==='DA_DUYET')?'dat':(tt==='Từ chối'||tt==='TU_CHOI')?'loi':(tt==='DA_HUY')?'mo':'cho';
  const t={DA_DUYET:'Đã duyệt',TU_CHOI:'Từ chối',CHO_DUYET:'Chờ duyệt',DA_HUY:'Đã hủy'}[tt]||tt;
  return '<span class="nsh-nhan-tt '+c+'">'+_dycEsc(t)+'</span>';
}

// ═══════════════════════════════════════════════════════════
// [v19.5] BẢNG YÊU CẦU — một khuôn cho: Duyệt đề nghị NV (yc) · Đơn nghỉ phép (acc) · Đơn nghỉ của tôi trong Lịch ca (toi)
//   Máy tính = bảng nhóm theo ngày (.nsq-ds), điện thoại = dòng gọn, CÙNG một HTML (css/ns/duyet.css).
//   Một dòng o = {k, loaiDong:'nghi'|'gt', ma, ten, ch, kv, ngay, gui, tt, cho, …}. Bấm dòng → ngăn chi tiết.
// ═══════════════════════════════════════════════════════════
const _DYC_B={
  yc:  {noi:'yc-content',     loat:'yc-loat',     chon:new Set(), ds:[], hien:200},
  acc: {noi:'accdnp-list',    loat:'accdnp-loat', chon:new Set(), ds:[], hien:200},
  toi: {noi:'lcnv-nghi-list', chon:new Set(), ds:[], hien:200}
};
function _dycQuyen(){ return typeof _canQuanLyNS==='function' && _canQuanLyNS(); }
function _dycTim(b,k){ return _DYC_B[b].ds.find(o=>o.k===k); }
function _dycKV(s){ return String(s||'').replace(/^Khu vực\s+/i,''); }
// "13/12 21:06" — quá nửa năm mới kèm năm
function _dycLucGon(t){ const c=_dycLuc(t); return c && Math.abs(Date.now()-new Date(t))<180*864e5 ? c.slice(0,5)+c.slice(10) : c; }
// Còn bao nhiêu ngày tới ngày nghỉ → [chữ, lớp]
function _dycCon(ngay){
  const m=String(ngay||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return null;
  const n=Math.round((new Date(+m[1],+m[2]-1,+m[3])-new Date(new Date().setHours(0,0,0,0)))/864e5);
  return [n===0?'Hôm nay':n===1?'Ngày mai':n===-1?'Hôm qua':n>0?'Còn '+n+' ngày':(-n)+' ngày trước', n];
}
// Đơn nghỉ / yêu cầu đổi lịch → một dòng
function _dycTuNghi(d){
  let ly=String(d.lyDo||''), anh=d.anhUrl||'';
  const i=ly.indexOf(' | ');   // đơn cũ ghép "lý do | link ảnh"
  if(i>=0 && /^(https?:|data:)/.test(ly.slice(i+3).trim())){ anh=anh||ly.slice(i+3).trim(); ly=ly.slice(0,i).trim(); }
  const gap=/^\[KHẨN\]/.test(ly); ly=ly.replace(/^\[KHẨN\]\s*/,'');
  const ln=String(d.loaiNghi||'Nghỉ phép');
  return {k:String(d.id||d.maNV+'_'+d.ngay), coId:!!d.id, loaiDong:'nghi', doiLich:!!d.doiLich, ma:d.maNV, ten:d.tenNV||d.maNV, ch:d.tenCH||d.maCH||'', kv:_dycKV(d.khuVuc), ngay:d.ngay,
    loai:d.doiLich?'Đổi lịch':'Nghỉ phép', chiTiet:d.doiLich?((/^\d/.test(d.caMoi||'')?'Đổi ca ':'Đổi sang ')+(d.caMoi||'ca mới')):(/^nghỉ/i.test(ln)?ln:'Nghỉ '+ln.toLowerCase()),
    lyDo:ly, gap:gap, anh:anh, gui:d.createdAt, tt:d.trangThai, nguoi:d.nguoiDuyet||'', ghiChu:d.ghiChuQLNS||'',
    cho:(d.trangThai==='CHO_DUYET'||d.trangThai==='Chờ duyệt') && _dycQuyen()};
}

// ── các ô của một dòng ──
const _DYC_O={
  nv:o=>'<div class="nsq-nguoi dyc-nv">'+_renderAvatar(o.ma,o.ten,32)+'<div class="nsq-ten"><b>'+_dycEsc(o.ten)+'</b><span>'+_dycEsc(o.ma)+(o.ch?'<i class="dyc-dt"> · '+_dycEsc(o.ch)+'</i>':'')+'</span></div></div>',
  ch:o=>'<div class="dyc-ch"><span>'+_dycEsc(o.ch||'–')+'</span>'+(o.kv?'<small>'+_dycEsc(o.kv)+'</small>':'')+'</div>',
  ngay:o=>'<div class="dyc-ngay"><b>'+_dycNgay(o.ngay)+'</b><small'+(o.doiLich?' class="doi"':'')+'>'+_dycEsc(o.chiTiet)+'</small></div>',
  ly:o=>'<div class="dyc-ly"><p>'+(o.gap?'<em class="dyc-gap">Gấp</em>':'')+(_dycEsc(o.lyDo)||'<i>Không ghi lý do</i>')+'</p>'+
    (o.anh?'<button type="button" class="nsq-nut hinh" data-viec="anh" title="Xem ảnh đính kèm" aria-label="Xem ảnh đính kèm">'+DYC_IC.anh+'</button>':'')+'</div>',
  cb:o=>'<div class="dyc-cb"><b>'+_dycEsc(o.loai)+(o.gio?'<i> · '+_dycEsc(o.gio)+'</i>':'')+'</b><p>'+_dycEsc((o.dongND[0]||['',''])[1])+'</p></div>',
  gt:o=>'<div class="dyc-ly dyc-gt"><p>'+(o.lyDo?_dycEsc(o.lyDo):'<i>Chưa có giải trình</i>')+'</p></div>',
  gui:o=>'<div class="dyc-gui nsq-phu">'+(_dycLucGon(o.gui)||'–')+'</div>',
  tt:(o,c)=>'<div class="dyc-tt">'+(o.loaiDong==='gt'&&!/^(DA_DUYET|TU_CHOI)$/.test(o.tt)
      ?'<span class="nsh-nhan-tt '+(o.lyDo?'cho':'loi')+'">'+(o.lyDo?'Đã giải trình':'Chưa giải trình')+'</span>':_dycNhanTT(o.tt))+
    '<small>'+(o.cho||!o.nguoi?(c.gui||!o.gui?'':'Gửi '+_dycLucGon(o.gui)):_dycEsc(o.nguoi))+'</small></div>',
  ql:o=>'<div class="dyc-ql nsq-phu">'+_dycEsc(o.ghiChu)+'</div>',
  chon:o=>o.cho?'<label class="dyc-chon"><input type="checkbox" onchange="dycChon(this)" aria-label="Chọn '+_dycEsc(o.ten)+'"></label>':'<span class="dyc-chon"></span>',
  viec:o=>'<div class="nsq-viec">'+
    (o.xoa?'<button type="button" class="nsq-nut hinh" data-viec="xoa" title="Xóa đơn (đơn sai hoặc NV không nghỉ nữa)" aria-label="Xóa đơn">'+DYC_IC.rac+'</button>':'')+
    (o.cho&&o.sua?'<button type="button" class="nsq-nut hinh" data-viec="sua" title="Sửa giờ, cửa hàng rồi duyệt" aria-label="Sửa">'+DYC_IC.but+'</button>':'')+
    (o.cho?'<button type="button" class="nsq-nut do" data-viec="no" title="Từ chối" aria-label="Từ chối">'+DYC_IC.x+'<span>Từ chối</span></button>'+
      '<button type="button" class="nsq-nut chinh" data-viec="ok">'+DYC_IC.tick+'<span>Duyệt</span></button>':'')+'</div>'
};
const _DYC_COT={ chon:['18px',''], nv:['minmax(0,1.25fr)','Nhân viên'], ch:['minmax(0,1fr)','Cửa hàng'], ngay:['124px','Ngày nghỉ / ca'], ly:['minmax(0,1.5fr)','Lý do'],
  cb:['minmax(0,1.1fr)','Cảnh báo'], gt:['minmax(0,1.25fr)','Nhân viên giải trình'], gui:['92px','Gửi lúc'], tt:['124px','Trạng thái'], ql:['minmax(0,1fr)','Phản hồi của quản lý'], viec:['calc(var(--viec) - var(--hep,0px))',''] };
const _DYC_GIUA={gui:1,tt:1};

// Vẽ bảng. kieu: 'nghi' | 'gt' | 'toi'. Chỉ những dòng ĐÃ VẼ mới nằm trong B.ds → chọn nhiều / duyệt hết không bao giờ dính đơn chưa thấy.
function _dycBang(b, tatCa, kieu, goi){
  const B=_DYC_B[b], noi=document.getElementById(B.noi), ds=tatCa.slice(0,B.hien), con=tatCa.length-ds.length;
  B.ds=ds; B.goi=goi||'đơn';
  B.chon.forEach(k=>{ if(!ds.some(o=>o.k===k&&o.cho)) B.chon.delete(k); });
  const coCho=ds.some(o=>o.cho), coViec=coCho||ds.some(o=>o.xoa), coPhu=ds.some(o=>o.xoa||(o.cho&&o.sua));
  const cot=kieu==='toi' ? ['ngay','ly','ch','gui','tt'].concat(ds.some(o=>o.ghiChu)?['ql']:[])
    : [].concat(coCho?['chon']:[],['nv','ch'],kieu==='gt'?['cb','gt']:['ngay','ly'],coViec?[]:['gui'],['tt'],coViec?['viec']:[]);
  const c={gui:cot.includes('gui')};
  const dong=o=>'<div class="nsq-dong dyc-dong'+(o.cho?' cho':'')+'" data-b="'+b+'" data-k="'+_dycEsc(o.k)+'" tabindex="0" onclick="dycBam(event,this)" onkeydown="if(event.key===\'Enter\'&&event.target===this)dycBam(event,this)">'+cot.map(x=>_DYC_O[x](o,c)).join('')+'</div>';
  let than='';
  if(kieu==='toi') than=ds.map(dong).join('');
  else for(let i=0;i<ds.length;){
    const ngay=ds[i].ngay; let j=i; while(j<ds.length && ds[j].ngay===ngay) j++;
    const nhom=ds.slice(i,j), cho=nhom.some(o=>o.cho), x=_dycCon(ngay);
    than+='<div class="dyc-nhom"><div class="nsq-nhom">'+(coCho?'<label class="dyc-chon">'+(cho?'<input type="checkbox" onchange="dycChon(this)" aria-label="Chọn cả ngày '+_dycNgay(ngay)+'">':'')+'</label>':'')+
      '<b>'+_dycNgay(ngay,true)+'</b>'+(x?'<em class="'+(kieu==='nghi'&&cho&&x[1]<=1?(x[1]<0?'loi':'cho'):'')+'">'+x[0]+'</em>':'')+'<span>'+nhom.length+'<i> '+B.goi+'</i></span></div>'+nhom.map(dong).join('')+'</div>';
    i=j;
  }
  _dycVe(noi,'<div class="nsq-ds dyc-bang '+kieu+(coCho?' lam':'')+'" style="--viec:'+(coCho?(coPhu?216:178):40)+'px;--cot:'+cot.map(x=>_DYC_COT[x][0]).join(' ')+'">'+
    '<div class="nsq-dau">'+cot.map(x=>x==='chon'?'<label class="dyc-chon"><input type="checkbox" onchange="dycChon(this)" aria-label="Chọn tất cả đang hiện"></label>':'<span class="'+(_DYC_GIUA[x]?'giua':'')+'">'+_DYC_COT[x][1]+'</span>').join('')+'</div>'+than+
    (con>0?'<div class="nsq-chan"><span>Đang hiện '+ds.length+' / '+tatCa.length+' '+B.goi+'</span><button type="button" class="nsq-nut" onclick="dycThem(\''+b+'\')">Xem thêm</button></div>':'')+'</div>');
  _dycVeChon(b);
}
// Lỗi / trống: bỏ mọi dòng, lựa chọn và nút hàng loạt (không để nút "Duyệt tất cả" trên một bảng đã mất)
function _dycHet(b, html){ const B=_DYC_B[b]; B.ds=[]; B.chon.clear(); const noi=document.getElementById(B.noi); _dycVe(noi,html); _dycVeChon(b); }
function dycThem(b){ _DYC_B[b].hien+=200; if(b==='yc') _renderYC(); else if(b==='acc') _renderACCDnp(); else renderDonNghiCuaToi(); }

// ── chọn nhiều ──
function dycChon(i){
  const d=i.closest('.dyc-dong'), b=i.closest('.dyc-bang').querySelector('.dyc-dong').dataset.b, B=_DYC_B[b];
  const pham=d?[d]:Array.from((i.closest('.dyc-nhom')||i.closest('.dyc-bang')).querySelectorAll('.dyc-dong.cho'));
  pham.forEach(x=>{ if(i.checked) B.chon.add(x.dataset.k); else B.chon.delete(x.dataset.k); });
  _dycVeChon(b);
}
function dycBoChon(b){ _DYC_B[b].chon.clear(); _dycVeChon(b); }
function _dycVeChon(b){
  const B=_DYC_B[b], noi=document.getElementById(B.noi), thanh=document.getElementById(B.loat), n=B.chon.size;
  const o3=(i,ds)=>{ if(!i) return; const c=ds.filter(x=>B.chon.has(x.dataset.k)).length; i.checked=c>0&&c===ds.length; i.indeterminate=c>0&&c<ds.length; };
  const ds=Array.from(noi.querySelectorAll('.dyc-dong.cho'));
  ds.forEach(x=>{ const on=B.chon.has(x.dataset.k), i=x.querySelector('.dyc-chon input'); x.classList.toggle('on',on); if(i) i.checked=on; });
  noi.querySelectorAll('.dyc-nhom').forEach(g=>o3(g.querySelector('.nsq-nhom input'),ds.filter(x=>g.contains(x))));
  o3(noi.querySelector('.nsq-dau input'),ds);
  if(!thanh) return;
  thanh.hidden=!n;
  if(n) thanh.innerHTML='<span>Đã chọn <b>'+n+'</b><i> '+B.goi+'</i></span><button type="button" class="nsq-nut bo" onclick="dycBoChon(\''+b+'\')">Bỏ <i>chọn</i></button>'+
    '<button type="button" class="nsq-nut do" onclick="dycLoat(\''+b+'\',\'no\')">'+DYC_IC.x+'Từ chối</button><button type="button" class="nsq-nut chinh" onclick="dycLoat(\''+b+'\',\'ok\')">'+DYC_IC.tick+'Duyệt '+n+'</button>';
}
function dycLoat(b,viec){ const B=_DYC_B[b]; return _dycNhieu(b, B.ds.filter(o=>B.chon.has(o.k)), viec, 'đã chọn'); }

// ── bấm dòng / nút trong dòng ──
function dycBam(e,el){
  const b=el.dataset.b, o=_dycTim(b,el.dataset.k); if(!o || el.classList.contains('dyc-xong')) return;
  const v=e.target.closest('[data-viec]');
  if(v) return _dycLam(b,o,v.dataset.viec);
  if(e.target.closest('.dyc-chon')) return;
  if(String(window.getSelection?getSelection():'').trim()) return;   // đang bôi chữ để chép
  dycMoCT(b,o.k);
}
function _dycLam(b,o,viec){
  if(viec==='anh') return nsMoAnh(o.anh);
  if(viec==='xoa') return xoaDonNghi(o.k);
  if(viec==='sua') return moModalSuaCB({cbId:o.cbId,maNV:o.ma,maCh:o.maCh,cuaHang:o.ch,gio:o.gio,ngay:o.ngay,noiDung:o.noiDung});
  return _dycMot(b,o,viec==='ok');
}

// ── DUYỆT / TỪ CHỐI ──
const _dycUuid=s=>/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(s||''));
// Mỗi loại đi ĐÚNG hàm máy chủ của nó: giải trình cảnh báo · đổi lịch (bảng lịch ca) · đơn nghỉ
async function _dycGui(o, ok, lyDo){
  const { data:r, error:e } = await (o.loaiDong==='gt'
    ? supa.rpc('fn_duyet_canh_bao',{ p_ma_nv:o.ma, p_ngay:o.ngay, p_quyet_dinh:ok?'Duyệt':'Không duyệt', p_ma_nguoi_duyet:SESSION.ma, p_cb_id:_dycUuid(o.cbId)?o.cbId:null, p_loai_cb:null, p_gio:null })
    : o.doiLich
    ? supa.rpc('fn_lich_ca_duyet_dong',{ p_ma:SESSION.ma, p_id:o.k, p_trang_thai:ok?'DA_DUYET':'TU_CHOI', p_ghi_chu:lyDo||null })
    : supa.rpc('fn_duyet_don_nghi',{ p_id:o.coId?o.k:null, p_quyet_dinh:ok?'Đã duyệt':'Từ chối', p_ma_nguoi_duyet:SESSION.ma, p_ghi_chu:lyDo||null }));
  if(e || !r || !r.success) throw new Error((r&&r.error)||(e&&e.message)||'Máy chủ không nhận');
}
function _dycChanQuyen(){ if(_dycQuyen()) return false; showToast('Chỉ QLNS hoặc Admin mới được duyệt','warn'); return true; }
function _dycTaiLai(b){ if(b==='yc') taiDuyetYC(); else if(b==='acc') taiDonNghiACC(); }
async function _dycMot(b,o,ok){
  if(_dycChanQuyen()) return;
  let lyDo='';
  if(!ok && o.loaiDong!=='gt'){ lyDo=await dycHoiLyDo(o.doiLich?'Lý do từ chối yêu cầu này?':'Lý do từ chối đơn này?'); if(!lyDo) return; }
  if(!_dycTim(b,o.k)) return;   // bấm đúp / đã xử lý ở chỗ khác
  const ds=_DYC_B[b].ds, i=ds.indexOf(o), ke=ds[i+1]||ds[i-1];
  _dycBoDong(b,o.k);
  if(_dycCT && _dycCT.k===o.k){ if(ke && b==='yc') dycMoCT(b,ke.k); else dycDongCT(); }   // đang xem chi tiết → sang đơn kế tiếp
  try{
    await _dycGui(o,ok,lyDo);
    showToast((ok?'✓ Đã duyệt · ':'✓ Đã từ chối · ')+o.ten,'ok');
    _silentUpdateAccBadges();
    if(b==='acc') taiDonNghiACC();
  }catch(e){ showToast('Chưa '+(ok?'duyệt':'từ chối')+' được đơn của '+o.ten+': '+(e.message||'mất kết nối'),'warn'); _dycTaiLai(b); }   // [v19.5] hỏng thì đơn phải hiện lại
}
// Gỡ một dòng khỏi màn + mọi số đếm
function _dycBoDong(b,k){
  const B=_DYC_B[b], el=Array.from(document.getElementById(B.noi).querySelectorAll('.dyc-dong')).find(x=>x.dataset.k===k);
  B.ds=B.ds.filter(o=>o.k!==k); B.chon.delete(k);
  if(b==='yc' && _ycData){ _ycData.donNghi=_ycData.donNghi.filter(o=>o.k!==k); _ycData.giaiTrinh=_ycData.giaiTrinh.filter(o=>o.k!==k); _ycSo(); }
  if(!el) return;
  const nhom=el.closest('.dyc-nhom'); el.classList.add('dyc-xong'); el.classList.remove('cho');
  const conLai=nhom?nhom.querySelectorAll('.dyc-dong:not(.dyc-xong)').length:1, dem=nhom&&nhom.querySelector('.nsq-nhom > span');
  if(dem) dem.innerHTML=conLai+'<i> '+B.goi+'</i>';
  _dycVeChon(b);
  setTimeout(()=>{ el.remove(); if(nhom && !nhom.querySelector('.dyc-dong')) nhom.remove(); if(!B.ds.length && b==='yc') _renderYC(); },200);
}
// Duyệt/từ chối nhiều đơn: items LUÔN là đúng những đơn đang thấy trên màn
async function _dycNhieu(b, items, viec, noi){
  if(_dycChanQuyen()) return;
  items=items.filter(o=>o.cho);
  const n=items.length, ok=viec==='ok', verb=ok?'Duyệt':'Từ chối', goi=_DYC_B[b].goi;
  if(!n){ showToast('Không có mục để duyệt.','err'); return; }
  const gt=items[0].loaiDong==='gt', chuaGT=gt?items.filter(o=>!o.lyDo).length:0;
  const dongY=await appConfirm(verb+' '+n+' '+goi+' '+noi+'?'+(chuaGT&&ok?'\nTrong đó '+chuaGT+' cảnh báo nhân viên CHƯA giải trình.':'')+(noi!=='đã chọn'?'\nCác '+goi+' khác giữ nguyên.':''),
    { title:verb+' hàng loạt', okLabel:verb+' '+n, danger:!ok });
  if(!dongY) return;
  let lyDo='';
  if(!ok && !gt){ lyDo=await dycHoiLyDo('Lý do từ chối chung (áp dụng cho '+n+' '+goi+')','Từ chối '+n); if(!lyDo) return; }
  dycDongCT();
  const ks=new Set(items.map(o=>o.k)), noiVe=document.getElementById(_DYC_B[b].noi);
  noiVe.querySelectorAll('.dyc-dong').forEach(x=>x.classList.toggle('dyc-dang',ks.has(x.dataset.k)));
  // đơn nghỉ / cảnh báo có mã → một lượt fn_duyet_batch; ĐỔI LỊCH nằm ở bảng lịch ca và dòng thiếu mã → từng dòng bằng đúng hàm của nó
  const lo=items.filter(o=>gt?o.cbId:(!o.doiLich&&o.coId)), le=items.filter(o=>!lo.includes(o));
  let xong=0, loi='';
  for(const o of le){ try{ await _dycGui(o,ok,lyDo); xong++; }catch(e){ loi=e.message; } }
  if(lo.length){
    try{
      const { data:r, error:e } = await supa.rpc('fn_duyet_batch',{ p_loai:gt?'GIAI_TRINH':'DON_NGHI', p_quyet_dinh:gt?(ok?'Duyệt':'Không duyệt'):(ok?'Đã duyệt':'Từ chối'),
        p_ma_nguoi_duyet:SESSION.ma, p_ids:lo.map(o=>gt?o.cbId:o.k), p_ghi_chu_qlns:lyDo||null });
      if(e || !r || !r.success) loi=(r&&r.error)||(e&&e.message)||'Lỗi máy chủ'; else xong+=Number(r.count)||0;
    }catch(e){ loi='Lỗi kết nối'; }
  }
  showToast((xong===n?'✓ ':'')+'Đã '+verb.toLowerCase()+' '+xong+'/'+n+' '+goi+(loi?' · '+loi:''), xong===n?'ok':'warn');
  _DYC_B[b].chon.clear(); _silentUpdateAccBadges(); _dycTaiLai(b);
}

// ── NGĂN CHI TIẾT (máy tính: bên phải · điện thoại: trượt từ dưới) ──
let _dycCT=null;
function dycMoCT(b,k){
  if(!_dycTim(b,k)) return;
  let nen=document.getElementById('dyc-ct');
  if(!nen){
    nen=document.createElement('div'); nen.id='dyc-ct'; nen.className='nsh-nen';
    nen.innerHTML='<div class="nsh-hop ngan" role="dialog" aria-modal="true" aria-label="Chi tiết yêu cầu"></div>';
    nen.addEventListener('click',_dycCTBam); nen.firstChild.tabIndex=-1; document.body.appendChild(nen); nen.firstChild.focus({preventScroll:true}); document.addEventListener('keydown',_dycCTPhim);
  }
  _dycCT={b:b,k:k}; _dycCTVe(nen.firstChild);
}
function dycDongCT(){
  const nen=document.getElementById('dyc-ct'); if(nen) nen.remove();
  document.removeEventListener('keydown',_dycCTPhim); _dycCT=null;
  document.querySelectorAll('.dyc-dong.xem').forEach(x=>x.classList.remove('xem'));
}
function dycCTSang(buoc){
  const ds=_DYC_B[_dycCT.b].ds, o=ds[ds.findIndex(x=>x.k===_dycCT.k)+buoc]; if(o) dycMoCT(_dycCT.b,o.k);
}
function _dycCTPhim(e){
  if(document.querySelector('.dyc-hoi,.ns-xa') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if(e.key==='Escape') dycDongCT(); else if(e.key==='ArrowDown'||e.key==='ArrowRight'){ e.preventDefault(); dycCTSang(1); } else if(e.key==='ArrowUp'||e.key==='ArrowLeft'){ e.preventDefault(); dycCTSang(-1); }
}
function _dycCTBam(e){
  if(e.target===e.currentTarget || e.target.closest('[data-dong]')) return dycDongCT();
  const s=e.target.closest('[data-sang]'), v=e.target.closest('[data-viec]'), kh=e.target.closest('[data-sang-k]'), {b,k}=_dycCT, o=_dycTim(b,k);
  if(s) return dycCTSang(+s.dataset.sang);
  if(kh) return dycMoCT(b,kh.dataset.sangK);
  if(!v || !o) return;
  if(v.dataset.viec==='cung') return _dycNhieu(b,_DYC_B[b].ds.filter(x=>x.ma===o.ma),'ok','của '+o.ten);
  if(v.dataset.viec==='xoa') dycDongCT();
  _dycLam(b,o,v.dataset.viec);
}
// Link Google Drive thời cũ → ảnh xem trực tiếp
function _dycAnhNho(u){ const m=/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/.exec(u); return m?'https://drive.google.com/thumbnail?id='+m[1]+'&sz=w900':u; }
function _dycCTVe(hop){
  const B=_DYC_B[_dycCT.b], i=B.ds.findIndex(o=>o.k===_dycCT.k), o=B.ds[i], gt=o.loaiDong==='gt', con=_dycCon(o.ngay);
  const hang=(nhan,chu,lop)=>chu?'<div class="dyc-hang '+(lop||'')+'"><span>'+nhan+'</span><div>'+chu+'</div></div>':'';
  const nut=(viec,lop,ic,chu)=>'<button type="button" class="nsh-nut '+lop+'" data-viec="'+viec+'">'+ic+chu+'</button>';
  const cung=_dycCT.b==='toi'?[]:B.ds.filter(x=>x.ma===o.ma&&x.k!==o.k);
  hop.innerHTML='<div class="nsh-hop-dau"><h3>'+(gt?'Giải trình cảnh báo':o.doiLich?'Yêu cầu đổi lịch':'Đơn nghỉ phép')+'</h3><div class="dyc-ct-sang"><span>'+(i+1)+' / '+B.ds.length+'</span>'+
      '<button type="button" class="nsh-icon" data-sang="-1" aria-label="Đơn trước"'+(i?'':' disabled')+'>'+nsIc('len')+'</button><button type="button" class="nsh-icon" data-sang="1" aria-label="Đơn sau"'+(i<B.ds.length-1?'':' disabled')+'>'+nsIc('xuong')+'</button>'+
      '<button type="button" class="nsh-icon" data-dong aria-label="Đóng">'+DYC_IC.x+'</button></div></div>'+
    '<div class="nsh-hop-than"><div class="dyc-ct-nguoi">'+_renderAvatar(o.ma,o.ten,48)+'<div><b>'+_dycEsc(o.ten)+'</b><span>'+[o.ma,o.ch,o.kv].filter(Boolean).map(_dycEsc).join(' · ')+'</span></div>'+
      (gt&&o.cho?_DYC_O.tt(o,{gui:1}).replace('<small></small>',''):_dycNhanTT(o.tt))+'</div>'+
      (gt
        ? hang('Cảnh báo','<b>'+_dycEsc(o.loai)+'</b>')+hang('Thời gian',[_dycEsc(o.gio),_dycNgay(o.ngay,true)].filter(Boolean).join(' · '))+o.dongND.map(d=>hang(_dycEsc(d[0]||'Nội dung'),_dycEsc(d[1]))).join('')+
          hang('Giải trình',_dycEsc(o.lyDo).replace(/\n/g,'<br>'),'to')+(!o.lyDo&&o.cho?'<div class="nsh-bao cho">'+DYC_IC.canh+'<span>Nhân viên chưa giải trình. Nên chờ giải trình rồi mới duyệt.</span></div>':'')
        : hang(o.doiLich?'Ngày đổi':'Ngày nghỉ','<b>'+_dycNgay(o.ngay,true)+'</b>'+(con&&o.cho?' <em class="dyc-con '+(con[1]<0?'loi':con[1]<2?'cho':'')+'">'+con[0]+'</em>':''))+
          hang('Loại',_dycEsc(o.chiTiet))+hang('Lý do',(o.gap?'<em class="dyc-gap">Gấp</em>':'')+_dycEsc(o.lyDo).replace(/\n/g,'<br>'),'to'))+
      hang(gt?'Giải trình lúc':'Gửi lúc',_dycLuc(o.gui))+(o.cho?'':hang('Người duyệt',_dycEsc(o.nguoi)))+hang('Ghi chú quản lý',_dycEsc(o.ghiChu))+
      (o.anh?'<button type="button" class="dyc-ct-anh" data-viec="anh" aria-label="Phóng to ảnh đính kèm"><img src="'+_dycEsc(_dycAnhNho(o.anh))+'" alt="Ảnh đính kèm" onerror="this.parentNode.classList.add(\'hong\')"><span>'+DYC_IC.anh+'Xem ảnh đính kèm</span></button>':'')+
      (cung.length?'<div class="dyc-ct-cung"><div><b>'+cung.length+' '+B.goi+' khác của người này</b>'+(o.cho&&cung.some(x=>x.cho)?'<button type="button" class="nsq-nut" data-viec="cung">'+DYC_IC.tick+'Duyệt cả '+(cung.filter(x=>x.cho).length+1)+'</button>':'')+'</div>'+
        cung.slice(0,12).map(x=>'<button type="button" data-sang-k="'+_dycEsc(x.k)+'"><b>'+_dycNgay(x.ngay)+'</b><span>'+_dycEsc(gt?x.loai+(x.gio?' · '+x.gio:''):x.chiTiet)+'</span>'+(x.cho?'':_dycNhanTT(x.tt))+nsIc('toi')+'</button>').join('')+'</div>':'')+
    '</div>'+
    (o.cho||o.xoa?'<div class="nsh-hop-chan">'+(o.xoa?nut('xoa','phu dyc-xoa',DYC_IC.rac,'Xóa'):'')+(o.cho?(o.sua?nut('sua','phu',DYC_IC.but,'Sửa'):'')+nut('no','nguy-phu',DYC_IC.x,'Từ chối')+nut('ok','',DYC_IC.tick,'Duyệt'):'')+'</div>':'');
  hop.querySelector('.nsh-hop-than').scrollTop=0;
  document.querySelectorAll('.dyc-dong').forEach(x=>{ const la=x.dataset.b===_dycCT.b&&x.dataset.k===o.k; x.classList.toggle('xem',la); if(la) x.scrollIntoView({block:'nearest'}); });
}
// Nạp ô lọc (khu vực / loại) theo dữ liệu đang có, giữ lựa chọn cũ nếu còn
function _dycNapLoc(id, ds, lay, tatCa){
  const s=document.getElementById(id); if(!s) return; const cu=s.value, m={};
  ds.forEach(o=>{ const v=lay(o); if(v) m[v]=(m[v]||0)+1; });
  const ten=Object.keys(m).sort((a,b)=>a.localeCompare(b,'vi'));
  s.innerHTML='<option value="">'+tatCa+'</option>'+ten.map(t=>'<option value="'+_dycEsc(t)+'">'+_dycEsc(t)+' ('+m[t]+')</option>').join('');
  s.value=m[cu]?cu:''; s.hidden=ten.length<2;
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
      loai: d.loaiNghi || 'Nghỉ phép',
      ghiChuNV: (d.lyDo||'') + (d.anhUrl ? ' | ' + d.anhUrl : ''),
      trangThai: d.trangThai,
      ghiChuQLNS: d.ghiChuQLNS || '',
      tenCH: d.tenCH || '',
      maCH: d.maCH || '',
      createdAt: d.createdAt,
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
  const ds=[]; theoDon.forEach(g=>g.danhSach.forEach(d=>ds.push(_dycTuNghi({id:d.id, maNV:SESSION.ma, tenNV:SESSION.ten, tenCH:d.tenCH||d.maCH, ngay:d.ngay, loaiNghi:d.loai, lyDo:d.ghiChuNV, trangThai:d.trangThai, ghiChuQLNS:d.ghiChuQLNS, createdAt:d.createdAt}))));
  ds.forEach(o=>{ o.cho=false; });   // đơn của chính mình: chỉ xem
  _dycBang('toi',ds,'toi');
}

// ═══════════════════════════════════════════════════════════
// TỔNG QUAN NHÂN SỰ [v19.5]: dải số · việc cần xử lý · biểu đồ · bảng nhân viên · xếp hạng khu vực
//   3 nguồn: fn_get_dashboard (theo khoảng ngày) · fn_diem_tat_ca (theo THÁNG) · fn_truong_ca_toan_chuoi (HÔM NAY).
//   Nguồn nào về trước vẽ trước. Đổi khoảng ngày không hỏi lại điểm tháng + trưởng ca nếu vừa tải dưới 1 phút.
//   nvDangLam · nguoiNgay · cbChoDuyet · theoNgay: trường mới của fn_get_dashboard, máy chủ chưa có thì màn tự dùng số cũ / ẩn biểu đồ ngày.
// ═══════════════════════════════════════════════════════════
let _dashRange='homnay', _dashLuot=0, _dashNvCheDo='cb', _dashHenTim=null;
let _dash={};        // {ai, ky:{tu,den,sn}, tq, diem:{thang,ds,loai}, tc:[…]} — null = chưa có, false = lỗi
let _dashNho={};     // khoá → {luc, hua}
let _dashKvXep=['tb',-1];

function setDashRange(range){
  _dashRange=range;
  document.querySelectorAll('.dash-time-tab').forEach(b=>b.classList.toggle('active',b.dataset.range===range));
  document.getElementById('dash-date-range').style.display=range==='tuy'?'flex':'none';
  if(range==='tuy'){   // ô trống → mặc định từ đầu tháng tới hôm nay
    const homNay=_fmtNgayLocal(new Date()), tuEl=document.getElementById('dash-tu'), denEl=document.getElementById('dash-den');
    if(!tuEl.value)  tuEl.value=homNay.slice(0,8)+'01';
    if(!denEl.value) denEl.value=homNay;
  }
  taiDashboard();
}
function _getDashDateRange(){
  const now=new Date(), homNay=_fmtNgayLocal(now), lui=n=>_fmtNgayLocal(new Date(now.getFullYear(),now.getMonth(),now.getDate()-n));
  if(_dashRange==='homqua')return [lui(1),lui(1)];
  if(_dashRange==='7ngay')return [lui(6),homNay];
  if(_dashRange==='tuannay')return [lui((now.getDay()||7)-1),homNay];   // thứ Hai → hôm nay
  if(_dashRange==='thangnay')return [homNay.slice(0,8)+'01',homNay];
  if(_dashRange==='tuy'){
    const a=document.getElementById('dash-tu').value||homNay, b=document.getElementById('dash-den').value||homNay;
    return a<=b?[a,b]:[b,a];
  }
  return [homNay,homNay];
}

function taiDashboard(moi){
  const luot=++_dashLuot, cu=()=>luot!==_dashLuot, trang=document.getElementById('page-dashboard'); if(!trang) return;
  const [tu,den]=_getDashDateRange(), homNay=_fmtNgayLocal(new Date()), thang=den.slice(0,7);
  const laCH=typeof _laCuaHang==='function'&&_laCuaHang(), ch=laCH?(SESSION.cuaHangMa||null):null;
  if(_dash.ai!==SESSION.ma){ _dash={ai:SESSION.ma,tq:null,diem:null,tc:null}; _dashNho={}; }   // đổi tài khoản → bỏ số của người trước
  _dash.ky={tu,den,sn:nsSoNgayKy(tu,den)};
  trang.classList.add('nsd-tai-lai');
  const nho=(khoa,ham,ts)=>{
    const c=_dashNho[khoa]; if(!moi && c && Date.now()-c.luc<60e3) return c.hua;
    const hua=Promise.resolve(supa.rpc(ham,ts)).then(r=>{ if(r.error||!r.data) throw new Error((r.error&&r.error.message)||'dữ liệu rỗng'); return r.data; });
    _dashNho[khoa]={luc:Date.now(),hua}; hua.catch(()=>{ delete _dashNho[khoa]; });
    return hua;
  };
  // tài khoản cửa hàng không thấy nhân viên có phân quyền
  const loc=async ds=>{ if(!laCH||typeof _locPhanQuyenCH!=='function') return ds;
    try{ if(typeof _loadMaPhanQuyenSet==='function') await _loadMaPhanQuyenSet(); }catch(e){} return _locPhanQuyenCH(ds,x=>x.maNV||x.ma_nv||x.ma); };
  const ba=[
    nho('tq|'+tu+den,'fn_get_dashboard',{p_tu_ngay:tu,p_den_ngay:den,p_q:null,p_ma_ch:ch}).then(async d=>{
      const top=await loc(d.topNVCB||[]); if(cu()) return;
      _dash.tq=Object.assign({ky:_dash.ky,top,loai:d.canhBaoLoai||{},ngay:d.theoNgay||[]},d.tongQuan||{});
      const t=_dash.tq;
      if(tu===homNay && den===homNay && SESSION.vaiTro!=='ADMIN' && typeof nsNhoTong==='function') nsNhoTong([['Chấm công hôm nay',t.tongChamCong||0,'tongquan'],['Cảnh báo chưa xử lý',(t.cbChoDuyet!=null?t.cbChoDuyet:t.cbChuaXuLy)||0,'tongquan',1],['Đơn nghỉ chờ duyệt',t.dnChoDuyet||0,'duyetyc',1]]);   // dải số ở Trang chủ
    }).catch(e=>{ if(cu()) return; if(!_dash.tq) _dash.tq=false; showToast('Tổng quan: '+e.message,'err'); }),
    nho('diem|'+thang,'fn_diem_tat_ca',{p_thang:thang,p_ma_ch:ch}).then(async d=>{
      if(d.success===false) throw new Error(d.error||''); const ds=await loc(d.danh_sach||[]); if(cu()) return; _dash.diem={thang,ds,loai:d.thong_ke_loai||{}};
    }).catch(()=>{ if(!cu()) _dash.diem=false; }),
    nho('tc|'+homNay,'fn_truong_ca_toan_chuoi',{p_ngay:homNay,p_ma_ch:ch}).then(d=>{ if(!cu()) _dash.tc=d.cua_hang||[]; }).catch(()=>{ if(!cu()) _dash.tc=false; })
  ];
  _dashVe();
  ba.forEach(h=>h.then(()=>{ if(!cu()) _dashVe(); }));
  Promise.all(ba).then(()=>{ if(!cu()) trang.classList.remove('nsd-tai-lai'); });
}
function _fmtNgayLocal(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }

// ── tiện ích vẽ ──
const _DASH_CB_LBL = {CO_LICH_KHONG_TT:'Có lịch, không chấm công', KHONG_HOAT_DONG:'Không hoạt động', THIEU_RA:'Thiếu ra ca', THIEU_VAO:'Thiếu vào ca', QUEN_RA:'Quên ra ca', DI_TRE:'Đi trễ', VE_SOM:'Về sớm', KHAC:'Khác',
  'SAI CA':'Sai ca','SAI VỊ TRÍ':'Sai vị trí','SAI CỬA HÀNG':'Sai cửa hàng','THIẾU CA':'Thiếu ca','BỔ SUNG CA':'Bổ sung ca'};
const _dashE=s=>escHtmlSafe(s);
const _dashS=n=>Number(n||0).toLocaleString('vi-VN');
const _dashT=(t,n)=>n?nsTbNgay(t,n):'–';
const _dashNgay=s=>s.slice(8,10)+'/'+s.slice(5,7);
const _dashThang=t=>'Tháng '+t.slice(5,7)+'/'+t.slice(0,4);
const _dashKv=k=>String(k||'').replace(/^Khu vực /,'')||'Chưa gán khu vực';
const _dashMau=d=>d>=10?'dat':d>=7?'cho':'loi';
const _dashLoaiLoi=k=>typeof _diemLoai==='function'?_diemLoai(k):k;
const _dashCho=(n,cao)=>'<div class="nsd-cho">'+('<div class="nsh-cho" style="height:'+(cao||20)+'px"></div>').repeat(n)+'</div>';
const _dashTrong=chu=>'<div class="nsh-trong">'+chu+'</div>';
function _dashDat(id,html){ const e=document.getElementById(id); if(e && e._cu!==html){ e.innerHTML=html; e._cu=html; } }   // giống y hệt thì không vẽ lại
function _dashGoi(viec,x){ return ' onclick="dashDi(\''+viec+'\''+(x==null?'':',\''+_dashE(String(x).replace(/[\\']/g,'\\$&'))+'\'')+')"'; }
// Màn đích có mở được với tài khoản này không (không mở được thì dòng chỉ để xem)
function _dashDuoc(v){
  if(v==='hoso'||v==='ks') return typeof _bskCoQuyen==='function' && _bskCoQuyen();
  if(v==='diem'||v==='khu'||v==='loi') return typeof _pdCoQuyen==='function' && _pdCoQuyen('diem.xem');
  if(v==='tc') return typeof _pdCoQuyen==='function' && _pdCoQuyen('nhansu.giamsat');
  return typeof _canXemNS==='function' && _canXemNS();
}

// ── đi tới đúng màn, đã lọc sẵn ──
function dashDi(viec,x){
  const k=_dash.ky||{}, dat=(id,v)=>{ const e=document.getElementById(id); if(e) e.value=v; };
  const thang=(_dash.diem&&_dash.diem.thang)||String(k.den||'').slice(0,7);
  if(viec==='hoso'){ bskMoHoSo(x,thang); return; }
  if(viec==='ks'){ _bskThang=thang; _bskFilter='all'; goToPage('bs-kiemsoat'); return; }
  if(viec==='nhansu'){ goToPage('nhansu'); setNSSubTab('nhansu'); return; }
  if(viec==='donnghi'||viec==='canhbao'){   // Duyệt yêu cầu: đơn nghỉ mọi ngày / giải trình cảnh báo đúng khoảng ngày đang xem
    dat('yc-filter-tt',''); dat('yc-filter-q','');
    goToPage('duyetyc'); setYCTab(viec==='donnghi'?'donnghi':'giaitrinh');
    if(viec==='canhbao'){ dat('yc-tu',k.tu); dat('yc-den',k.den); setYCRange('tuy'); } else if(_ycRange!=='tatca') setYCRange('tatca');
    return;
  }
  if(viec==='lichsu'||viec==='loai'){       // Lịch sử duyệt: cảnh báo của một người / một loại trong khoảng ngày
    ['lsd-trangthai','lsd-loaicb','lsd-chucvu','lsd-q','lsd-nv-ma','lsd-nv-inp','lsd-ch-ma','lsd-ch-inp','lsd-nd-ma','lsd-nd-inp'].forEach(id=>dat(id,''));
    dat('lsd-tu',k.tu); dat('lsd-den',k.den);
    if(viec==='loai') dat('lsd-loaicb',x); else { const n=(_dash.tq.top||[]).find(t=>t.maNV===x); dat('lsd-nv-ma',x); dat('lsd-nv-inp',(n&&n.tenNV)||x); }
    goToPage('nhansu'); setNSSubTab('lichsu'); return;
  }
  if(viec==='tc'){                           // Giám sát trưởng ca: 'chua' | 'trung' | mã cửa hàng. Tab vừa mở còn đang tải → đặt bộ lọc ngay, tải xong là vẽ đúng
    pdMoTab('gs'); if(x==='chua'||x==='trung') _tcGsQuick=x; else if(x) _tcGsTim=x; return;
  }
  pdMoTab('diem');                           // Điểm hệ thống: theo nhân viên / khu vực / loại lỗi
  if(viec==='diem'){ _diemHub.tim=x||''; dat('diem-tim',x||''); } else if(viec==='khu') _diemHub.khu=x; else if(viec==='loi') _diemHub.loai=x;
  if(thang && thang!==_diemHub.thang){ _diemHub.thang=thang; diemHubLoad(); }
}

// ── vẽ từng ô ──
function _dashVe(){
  const k=_dash.ky, t=_dash.tq;
  document.getElementById('dash-ky').innerHTML=k.tu===k.den?'Ngày <b>'+_dashNgay(k.tu)+'</b>':'<b>'+_dashNgay(k.tu)+' – '+_dashNgay(k.den)+'</b> · '+k.sn+' ngày';
  document.getElementById('dash-luoi').classList.toggle('co-ngay',!!(t&&t.ngay&&t.ngay.length));
  _dashVeSo(); _dashVeViec(); _dashVeNgay(); _dashVeLoai(); _dashVeNv(); _dashVeKv(); _dashVeTc(); _dashVeDiem();
}
function _dashVeSo(){
  const t=_dash.tq, d=_dash.diem, c=_dash.tc, sn=t?t.ky.sn:0, cho='<div class="nsh-cho" style="height:26px;width:64px"></div>';
  const o=(ten,so,phu,di)=>{ const nut=di&&_dashDuoc(di); return '<'+(nut?'button type="button"'+_dashGoi(di):'div')+'><span>'+ten+'</span>'+(so==null?cho:'<b>'+so+'</b>')+'<small>'+(phu||'&nbsp;')+'</small></'+(nut?'button':'div')+'>'; };
  const so=(x,v)=>x===null?null:x===false?'–':v(), tb=v=>t?'TB/ngày '+_dashT(v,sn):'';
  const nv=t&&t.nvDangLam!=null?t.nvDangLam:d?d.ds.length:(d===false?false:null), coNguoi=t&&t.nguoiNgay!=null;
  _dashDat('dash-so',
    o('Nhân viên đang làm',so(nv,()=>_dashS(nv)),t?_dashS(t.tongCH)+' điểm bán':'','nhansu')+
    o('Đang trong ca',so(c,()=>_dashS(c.reduce((s,x)=>s+(x.so_dang_ca||0),0))),c?_dashS(c.length)+' cửa hàng đang mở':'','nhansu')+
    o(coNguoi?(sn>1?'Lượt người đi làm':'Người đi làm'):'Lượt chấm công',so(t,()=>_dashS(coNguoi?t.nguoiNgay:t.tongChamCong)),tb(coNguoi?t.nguoiNgay:t&&t.tongChamCong))+
    o('Đơn nghỉ phép',so(t,()=>_dashS(t.tongDonNghi)),tb(t&&t.tongDonNghi))+
    o('Cảnh báo',so(t,()=>_dashS(t.tongCanhBao)),tb(t&&t.tongCanhBao),'loai')+
    o('Điểm trung bình',so(d,()=>_dashD(_dashTbDiem(d.ds),1)),d?_dashThang(d.thang):'','diem'));
}
const _dashD=(n,le)=>n==null?'–':n.toLocaleString('vi-VN',{minimumFractionDigits:le,maximumFractionDigits:le});
const _dashTbDiem=ds=>ds.length?ds.reduce((s,x)=>s+(x.diem||0),0)/ds.length:null;
function _dashVeViec(){
  const t=_dash.tq, d=_dash.diem, c=_dash.tc, k=_dash.ky, ky=k.tu===k.den?'Ngày '+_dashNgay(k.tu):_dashNgay(k.tu)+' – '+_dashNgay(k.den);
  if(t===null && !d && !c){ _dashDat('dash-viec',_dashCho(5,34)); return; }
  const coDuyet=t&&t.cbChoDuyet!=null, dem=(x,f)=>x?f(x):null, v=(ic,ten,mo,so,di,x)=>({ic,ten,mo,so,di,x});
  const ds=[
    v('lich','Đơn nghỉ chờ duyệt','Mọi ngày',dem(t,t=>t.dnChoDuyet||0),'donnghi'),
    v('canh',coDuyet?'Cảnh báo chờ duyệt':'Cảnh báo chưa giải trình',ky,dem(t,t=>(coDuyet?t.cbChoDuyet:t.cbChuaXuLy)||0),'canhbao'),
    v('cuaHang','Cửa hàng chưa có trưởng ca','Hôm nay',dem(c,c=>c.filter(s=>!s.so_tc).length),'tc','chua'),
    v('nguoi2','Cửa hàng có từ 2 trưởng ca','Hôm nay',dem(c,c=>c.filter(s=>s.so_tc>1).length),'tc','trung'),
    v('bang','Nhân viên dưới 7 điểm',d?_dashThang(d.thang):'',dem(d,d=>d.ds.filter(n=>n.diem<=6).length),'ks'),
    v('gio','Nhân viên thiếu lịch ca',d?_dashThang(d.thang):'',dem(d,d=>d.ds.filter(n=>(n.cac_loai||[]).includes('THIEU_LICH')).length),'loi','THIEU_LICH')
  ].filter(x=>x.di!=='ks'||_dashDuoc('ks'));
  _dashDat('dash-viec',ds.map(x=>{ const nut=x.so&&_dashDuoc(x.di);
    return '<'+(nut?'button type="button"'+_dashGoi(x.di,x.x):'div')+' class="nsd-viec'+(x.so?'':' xong')+'"><i>'+nsIc(x.ic)+'</i><span><b>'+x.ten+'</b><small>'+(x.so===0?'Không còn việc':x.mo)+'</small></span><strong>'+(x.so==null?'–':_dashS(x.so))+'</strong>'+(nut?nsIc('toi','mui'):'<em></em>')+'</'+(nut?'button':'div')+'>'; }).join(''));
}
// Cột theo ngày: ngày trong kỳ đậm, ngày ngoài kỳ nhạt (luôn có ít nhất 7 ngày để so); vạch ngang = TB/ngày của kỳ
function _dashVeNgay(){
  const t=_dash.tq; if(!t||!t.ngay.length) return;
  const trong=x=>x.ngay>=t.ky.tu&&x.ngay<=t.ky.den, ky=t.ngay.filter(trong), dau=t.ngay[0].ngay, cuoi=t.ngay[t.ngay.length-1].ngay;
  document.getElementById('dash-ngay-mo').textContent=_dashNgay(dau)+' – '+_dashNgay(cuoi);
  const bd=(ten,k)=>{ const max=Math.max(1,...t.ngay.map(x=>x[k]||0)), tong=ky.reduce((s,x)=>s+(x[k]||0),0), tb=ky.length?tong/ky.length:0;
    return '<div class="nsd-bd"><div class="nsd-bd-dau"><span>'+ten+'</span><b>'+_dashT(tong,ky.length)+'</b><small>TB/ngày</small></div>'+
      '<div class="nsd-bd-cot" role="img" aria-label="'+ten+' theo ngày, trung bình '+_dashT(tong,ky.length)+' một ngày">'+(tb?'<u style="bottom:'+(tb/max*100).toFixed(1)+'%"></u>':'')+
      t.ngay.map(x=>'<i'+(trong(x)?'':' class="ngoai"')+' data-n="'+_dashNgay(x.ngay)+': '+_dashS(x[k])+'"><s style="height:'+Math.max(1.5,(x[k]||0)/max*100).toFixed(1)+'%"></s></i>').join('')+'</div>'+
      '<div class="nsd-bd-truc"><span>'+_dashNgay(dau)+'</span><span>'+_dashNgay(cuoi)+'</span></div></div>'; };
  _dashDat('dash-ngay','<div class="nsd-bds">'+bd('Người đi làm','nguoi')+bd('Cảnh báo','canhBao')+bd('Nghỉ phép','nghi')+'</div>');
}
function _dashVeLoai(){
  const t=_dash.tq; if(!t){ _dashDat('dash-alerts',t===false?nsLoiHtml('','taiDashboard(true)'):_dashCho(5,26)); return; }
  const ks=Object.keys(t.loai).filter(k=>t.loai[k]).sort((a,b)=>t.loai[b]-t.loai[a]), tong=ks.reduce((s,k)=>s+t.loai[k],0), sel=document.getElementById('lsd-loaicb');
  document.getElementById('dash-cb-mo').textContent=tong?'Tổng '+_dashS(tong)+' · TB/ngày '+_dashT(tong,t.ky.sn):'';
  if(!ks.length){ _dashDat('dash-alerts',_dashTrong('Không có cảnh báo')); return; }
  const coLoai=k=>!!(sel&&[...sel.options].some(o=>o.value===k))&&_dashDuoc('loai');
  _dashDat('dash-alerts',ks.map(k=>{ const n=t.loai[k], nut=coLoai(k);
    return '<'+(nut?'button type="button"'+_dashGoi('loai',k):'div')+' class="nsd-thanh"><span>'+_dashE(_DASH_CB_LBL[k]||k)+'</span><b>'+_dashS(n)+'</b><small>'+Math.round(n/tong*100)+'%</small><i><u style="width:'+Math.max(2,n/t.loai[ks[0]]*100).toFixed(1)+'%"></u></i></'+(nut?'button':'div')+'>'; }).join(''));
}
function dashNvChe(che){ _dashNvCheDo=che; document.querySelectorAll('.o-nv .nsh-doan button').forEach(b=>b.classList.toggle('on',b.dataset.che===che)); const o=document.getElementById('dash-search'); if(o) o.value=''; _dashVeNv(); }
function dashTimNv(){ clearTimeout(_dashHenTim); _dashHenTim=setTimeout(_dashVeNv,160); }
function _dashVeNv(){
  const t=_dash.tq, d=_dash.diem, q=((document.getElementById('dash-search')||{}).value||'').trim(), che=q?'diem':_dashNvCheDo;
  document.querySelector('.o-nv .nsh-doan').classList.toggle('tat',!!q);
  const nguon=che==='cb'?t:d;
  if(!nguon){ _dashDat('dash-nv',nguon===false?nsLoiHtml('','taiDashboard(true)'):_dashCho(8,30)); return; }
  const theo=new Map((d?d.ds:[]).map(x=>[x.ma_nv,x])), cb=new Map((t&&t.top||[]).map(x=>[x.maNV,x.soCB]));
  let ds, het=0;
  if(che==='cb') ds=t.top.map(x=>Object.assign({},theo.get(x.maNV),{ma_nv:x.maNV,ho_ten:x.tenNV,cb:x.soCB}));
  else {
    ds=d.ds.filter(x=>q?[x.ho_ten,x.ma_nv,x.ten_ch,x.khu_vuc].some(s=>String(s||'').nsCo(q)):x.diem<10).sort((a,b)=>a.diem-b.diem||(b.so_loi||0)-(a.so_loi||0));
    het=ds.length; ds=ds.slice(0,10);
  }
  if(!ds.length){ _dashDat('dash-nv',_dashTrong(q?'Không có nhân viên khớp “'+_dashE(q)+'”':che==='cb'?'Không có cảnh báo':'Chưa nhân viên nào bị trừ điểm')); return; }
  const dich=che==='cb'?'lichsu':_dashDuoc('hoso')?'hoso':'diem', nut=_dashDuoc(dich);
  const diem=x=>x.diem==null?'–':'<b class="nsd-diem '+_dashMau(x.diem)+'">'+x.diem+'</b>';
  _dashDat('dash-nv','<div class="nsq-dau"><span class="giua">#</span><span>Nhân viên</span><span>Cửa hàng</span>'+(che==='cb'?'<span class="giua">Cảnh báo</span><span class="giua">TB/ngày</span>':'<span>Loại lỗi</span><span class="giua">Số lỗi</span>')+'<span class="giua">Điểm</span></div>'+
    ds.map((x,i)=>'<'+(nut?'button type="button"'+_dashGoi(dich,x.ma_nv):'div')+' class="nsq-dong nsd-hang '+che+'"><span class="giua nsd-stt">'+(i+1)+'</span>'+
      '<span class="nsq-ten"><b>'+_dashE(x.ho_ten||x.ma_nv)+'</b><span>'+_dashE(x.ma_nv)+'</span></span>'+
      '<span class="nsd-ch">'+_dashE(x.ten_ch||'–')+(x.khu_vuc?'<small>'+_dashE(_dashKv(x.khu_vuc))+'</small>':'')+'</span>'+
      (che==='cb'?'<span class="giua nsd-chinh"><b>'+_dashS(x.cb)+'</b><small>cảnh báo</small></span><span class="giua nsq-so nsd-pc">'+_dashT(x.cb,t.ky.sn)+'</span>'
        :'<span class="nsd-loi">'+(_dashE((x.cac_loai||[]).map(_dashLoaiLoi).join(', '))||'–')+'</span><span class="giua nsq-so nsd-pc">'+(x.so_loi||0)+'</span>')+
      '<span class="giua nsd-cot-diem">'+diem(x)+'<small>điểm</small></span></'+(nut?'button':'div')+'>').join('')+
    '<div class="nsq-chan">'+(che==='cb'?'10 nhân viên nhiều cảnh báo nhất trong kỳ':'Hiện '+ds.length+' / '+_dashS(het)+' nhân viên'+(q?'':' bị trừ điểm')+' · '+_dashThang(d.thang).toLowerCase())+
      (_dashDuoc('diem')?'<button type="button" class="nsq-nut"'+_dashGoi('diem')+'>Xem tất cả</button>':'')+'</div>');
}
function dashXepKv(k){ _dashKvXep=[k,_dashKvXep[0]===k?-_dashKvXep[1]:(k==='ten'?1:-1)]; _dashVeKv(); }
function _dashVeKv(){
  const d=_dash.diem, c=_dash.tc||[], hop=document.querySelector('#page-dashboard .o-kv');
  if(!d){ _dashDat('dash-kv',d===false?nsLoiHtml('','taiDashboard(true)'):_dashCho(6,26)); hop.hidden=false; return; }
  const m=new Map(), lay=k=>{ if(!m.has(k)) m.set(k,{k,ten:_dashKv(k),n:0,tong:0,tru:0,co:0,ch:0}); return m.get(k); };
  d.ds.forEach(x=>{ const o=lay(x.khu_vuc||''); o.n++; o.tong+=x.diem||0; if(x.diem<10) o.tru++; });
  c.forEach(x=>{ if(m.has(x.khu_vuc||'')){ const o=lay(x.khu_vuc||''); o.ch++; if(x.so_tc) o.co++; } });
  const ds=[...m.values()]; hop.hidden=ds.length<2;   // tài khoản cửa hàng chỉ có một khu vực → không xếp hạng
  if(ds.length<2){ _dashDat('dash-kv',''); return; }
  ds.forEach(o=>{ o.tb=o.tong/o.n; o.ptTru=o.tru/o.n; o.ptTc=o.ch?o.co/o.ch:-1; });
  const [xk,xd]=_dashKvXep; ds.sort((a,b)=>(a.k===''?1:0)-(b.k===''?1:0)||(xk==='ten'?a.ten.localeCompare(b.ten,'vi')*xd:(a[xk]-b[xk])*xd)||b.n-a.n);
  document.getElementById('dash-kv-mo').textContent=_dashThang(d.thang);
  const dau=(k,ten,lop)=>'<button type="button" class="'+(lop||'')+(xk===k?' on':'')+'" title="Bấm để sắp xếp" onclick="dashXepKv(\''+k+'\')">'+ten+(xk===k?nsIc(xd>0?'len':'xuong'):'')+'</button>';
  const hang=(o,i,nut)=>'<'+(nut?'button type="button"'+_dashGoi('khu',o.k):'div')+' class="nsq-dong nsd-hang'+(i===''?' tong':'')+'"><span class="giua nsd-stt">'+i+'</span><span class="nsd-kv-ten">'+_dashE(o.ten)+'</span><span class="giua nsq-so">'+_dashS(o.n)+'</span><span class="giua nsq-so nsd-dam">'+_dashD(o.tb,2)+'</span><span class="giua nsq-so">'+_dashS(o.tru)+'<small> '+Math.round(o.ptTru*100)+'%</small></span><span class="giua nsq-so">'+(o.ch?o.co+'/'+o.ch:'–')+'</span></'+(nut?'button':'div')+'>';
  const T=ds.reduce((a,o)=>{ ['n','tong','tru','co','ch'].forEach(x=>a[x]+=o[x]); return a; },{ten:'Tổng',n:0,tong:0,tru:0,co:0,ch:0}); T.tb=T.tong/T.n; T.ptTru=T.tru/T.n;
  const nut=_dashDuoc('khu');
  _dashDat('dash-kv','<div class="nsq-dau"><span class="giua">#</span>'+dau('ten','Khu vực')+dau('n','Người','giua')+dau('tb','Điểm TB','giua')+dau('ptTru','Bị trừ','giua')+dau('ptTc','Trưởng ca','giua')+'</div>'+
    ds.map((o,i)=>hang(o,i+1,nut&&o.k)).join('')+hang(T,'',false));
}
function _dashVeTc(){
  const c=_dash.tc; if(!c){ _dashDat('dash-tc',c===false?nsLoiHtml('','taiDashboard(true)'):_dashCho(4,24)); return; }
  const mo=document.getElementById('dash-tc-mo'), thieu=c.filter(s=>!s.so_tc), co=c.length-thieu.length, nut=_dashDuoc('tc'); mo.textContent='';
  if(!c.length){ _dashDat('dash-tc',_dashTrong('Chưa có cửa hàng nào mở ca')); return; }
  mo.textContent=co+'/'+c.length+' cửa hàng đã có';
  if(c.length===1){   // tài khoản cửa hàng: nói thẳng ai đang là trưởng ca
    const tc=(c[0].ds_tc||[]).filter((x,i,a)=>a.findIndex(y=>y.ten===x.ten)===i);
    _dashDat('dash-tc',tc.length?tc.map(x=>'<div class="nsd-mot"><span><b>'+_dashE(x.ten)+'</b><small>Vào ca '+_dashE(x.gio_vao||'--')+'</small></span><span class="nsh-nhan-tt dat">Trưởng ca</span></div>').join(''):_dashTrong('Chưa có trưởng ca · '+(c[0].so_dang_ca||0)+' người đang trong ca')); return;
  }
  const hien=thieu.slice().sort((a,b)=>(b.so_dang_ca||0)-(a.so_dang_ca||0)).slice(0,8);
  _dashDat('dash-tc','<div class="nsd-tien" role="img" aria-label="'+co+' trên '+c.length+' cửa hàng có trưởng ca"><u style="width:'+(co/c.length*100).toFixed(1)+'%"></u></div>'+
    (hien.length?'<div class="nsd-tc-dau"><span>Chưa có trưởng ca ('+thieu.length+')</span><span>Người trong ca</span></div><div class="nsd-tc-luoi">'+hien.map(s=>'<'+(nut?'button type="button"'+_dashGoi('tc',s.ma_ch):'div')+' class="nsd-tc"><span>'+_dashE(s.ten_ch||s.ma_ch)+'</span><b>'+(s.so_dang_ca||0)+'</b></'+(nut?'button':'div')+'>').join('')+'</div>'+
      (nut&&thieu.length>hien.length?'<button type="button" class="nsq-nut nsd-het"'+_dashGoi('tc','chua')+'>Xem đủ '+thieu.length+' cửa hàng</button>':'')
    :_dashTrong('Cửa hàng nào cũng có trưởng ca')));
}
function _dashVeDiem(){
  const d=_dash.diem; if(!d){ _dashDat('dash-diem',d===false?nsLoiHtml('','taiDashboard(true)'):_dashCho(4,34)); return; }
  document.getElementById('dash-diem-mo').textContent=_dashThang(d.thang);
  if(!d.ds.length){ _dashDat('dash-diem',_dashTrong('Chưa có dữ liệu điểm')); return; }
  const tru=d.ds.filter(x=>x.diem<10).length, nhom=[[9,9],[8,8],[7,7],[6,6],[5,5],[0,4]].map(g=>({ten:g[0]===g[1]?String(g[0]):'0–4',loi:g[1]<=6,n:d.ds.filter(x=>x.diem>=g[0]&&x.diem<=g[1]).length})), max=Math.max(1,...nhom.map(g=>g.n));
  const sn=nsSoNgayThang(d.thang), ks=Object.keys(d.loai).filter(k=>d.loai[k]).sort((a,b)=>d.loai[b]-d.loai[a]), nut=_dashDuoc('loi');
  _dashDat('dash-diem','<div class="nsd-doi3"><div><b>'+_dashD(_dashTbDiem(d.ds),1)+'</b><span>Điểm trung bình</span></div><div><b>'+_dashS(d.ds.length-tru)+'</b><span>Đủ 10 điểm</span></div><div><b>'+_dashS(tru)+'</b><span>Bị trừ điểm</span></div></div>'+
    (tru?'<div class="nsd-hist" role="img" aria-label="Số nhân viên theo mức điểm">'+nhom.map(g=>'<div'+(g.loi?' class="loi"':'')+'><b>'+g.n+'</b><i style="height:'+Math.max(2,g.n/max*64).toFixed(0)+'px"></i><span>'+g.ten+'</span></div>').join('')+'</div><div class="nsd-chu-thich"><span>Mức điểm</span><span class="loi">Từ 6 trở xuống: cần kiểm soát</span></div>':'')+
    (ks.length?'<div class="nsd-loai">'+ks.map(k=>'<'+(nut?'button type="button"'+_dashGoi('loi',k):'span')+' title="TB/ngày '+_dashT(d.loai[k],sn)+'"><b>'+_dashS(d.loai[k])+'</b>'+_dashE(_dashLoaiLoi(k))+'</'+(nut?'button':'span')+'>').join('')+'</div>':''));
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
    h+='<div class="nsh-bao loi">'+DYC_IC.canh+'<span><b>Phải nộp biên bản giấy (chụp ảnh) kèm giải trình</b> — bổ sung lần '+lan+'.</span></div>';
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
    if (!_bscBBAnhs.length) { errEl.textContent = 'Điểm ≤6 hoặc bổ sung lần ≥3 — bắt buộc đính kèm ảnh biên bản giấy.'; errEl.style.display='block'; return; }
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
  document.getElementById('accdnp-daterange').style.display=r==='tuy'?'flex':'none';
  if(r==='tuy'){
    const def=_thangNay();
    if(!document.getElementById('accdnp-tu').value) document.getElementById('accdnp-tu').value=def[0];
    if(!document.getElementById('accdnp-den').value) document.getElementById('accdnp-den').value=def[1];
  }
  taiDonNghiACC();
}
// [v19.5] gõ tìm: chờ ngừng gõ rồi mới hỏi máy chủ (trước: mỗi phím một lượt)
let _accDnpHen=0;
function timDonNghiACC(){ clearTimeout(_accDnpHen); _accDnpHen=setTimeout(taiDonNghiACC,300); }

function taiDonNghiACC(){
  const isQL=SESSION&&(SESSION.vaiTro==='QLNS'||SESSION.vaiTro==='ADMIN');
  // [v13.03] QLBH cũng có quyền xem list (kiểu QLNS)
  const _role = String((SESSION && SESSION.vaiTro) || '').toUpperCase();
  const isQLBH = _role.startsWith('QLBH');
  const isCH = _role === 'CUA_HANG';
  const showListView = isQL || isQLBH || isCH;
  if(showListView){ document.getElementById('accdnp-ten').textContent='Đơn nghỉ phép'; document.getElementById('accdnp-mo').textContent=isCH?'Xem đơn nghỉ tại cửa hàng':'Tra cứu mọi đơn nghỉ của nhân viên'; }   // [v19] cùng chữ với mục trong menu
  ['accdnp-f-tt','accdnp-f-search'].forEach(id=>{ document.getElementById(id).hidden=!showListView; });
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
      if(error || !res){_dycHet('acc',nsLoiHtml('Lỗi tải.'));return;}
      // Adapt: Apps Script trả {tongChoDuyet, theoDon: [{ngay, donList:[]}], theoNV: [...]}
      // RPC mới trả {tongChoDuyet, danhSach: [...]} → group theo ngày
      let ds = res.danhSach || [];
      // [v18.139] Ẩn đơn của NV có phân quyền khỏi tài khoản cửa hàng
      if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function') ds = _locPhanQuyenCH(ds, d => d.maNV || d.ma_nv);
      const xoa=_dycQuyen();   // [v18.213] QL/Admin: xóa được đơn ở MỌI trạng thái (đơn sai / NV không nghỉ nữa)
      _accDnpData={ kieu:'nghi', ds:ds.map(d=>Object.assign(_dycTuNghi({id:d.id, maNV:d.maNV, tenNV:d.tenNV, maCH:d.maCH, tenCH:d.cuaHang, khuVuc:d.khuVuc, ngay:d.ngayNghi,
        loaiNghi:d.loaiNghi, lyDo:d.lyDo, anhUrl:d.anhUrl, trangThai:d.trangThai, ghiChuQLNS:d.ghiChuQLNS, nguoiDuyet:d.nguoiDuyet, createdAt:d.createdAt}),{xoa:xoa&&!!d.id}))
        .sort((x,y)=>String(y.ngay||'').localeCompare(String(x.ngay||''))) };
      _renderACCDnp();
    }).catch((e)=>{if(luot===_accDnpLuot) _dycVe(listEl,_dycTrong(_dycEsc((e&&e.message)||'Lỗi kết nối')));});
  } else {
    // [v12-P3] NV xem
    supa.rpc('fn_get_don_nghi_cua_toi', { p_ma_nv: SESSION.ma })
    .then(({ data: arr, error }) => {
      if(luot!==_accDnpLuot) return;
      if(error || !Array.isArray(arr)){_dycVe(listEl,nsLoiHtml('Lỗi tải.'));return;}
      _accDnpData={ kieu:'toi', ds:arr.filter(d=>d.ngayNghi>=tu&&d.ngayNghi<=den).map(d=>{
        const o=_dycTuNghi({id:d.id, maNV:SESSION.ma, tenNV:SESSION.ten, tenCH:d.tenCH||d.maCH, ngay:d.ngayNghi, loaiNghi:d.loaiNghi, lyDo:d.lyDo, anhUrl:d.anhUrl,
          trangThai:d.trangThai, ghiChuQLNS:d.ghiChuQLNS, createdAt:d.createdAt});
        o.cho=false; return o; }).sort((x,y)=>String(y.ngay||'').localeCompare(String(x.ngay||''))) };
      _renderACCDnp();
    }).catch((e)=>{if(luot===_accDnpLuot) _dycVe(listEl,_dycTrong(_dycEsc((e&&e.message)||'Lỗi NV')));});
  }
}

function _renderACCDnp(){
  const dem=document.getElementById('accdnp-dem'), tatCa=_accDnpData.ds, toi=_accDnpData.kieu==='toi';
  _dycNapLoc('accdnp-f-kv', toi?[]:tatCa, o=>o.kv, 'Mọi khu vực');
  const kv=document.getElementById('accdnp-f-kv').value, ds=kv?tatCa.filter(o=>o.kv===kv):tatCa;
  const cho=ds.filter(o=>o.tt==='Chờ duyệt'||o.tt==='CHO_DUYET').length;
  dem.innerHTML=ds.length?'<b>'+ds.length+'</b> đơn'+(cho?' · <b>'+cho+'</b> chờ duyệt':''):'';
  if(!ds.length){ _dycHet('acc',_dycTrong(toi?'Không có đơn nào trong phạm vi.':'Không có đơn nào.',_accDnpRange==='tatca'?'':'Chọn "Mọi ngày" để xem mọi đơn.')); return; }
  _dycBang('acc',ds,toi?'toi':'nghi');
}

// ═══════════════════════════════════════════════════════════
// [v10 Yc #5] PAGE DUYỆT YÊU CẦU (QLNS/ADMIN)
// ═══════════════════════════════════════════════════════════
let _ycRange='tatca', _ycTab='donnghi', _ycData=null, _ycSort='moi', _ycLuot=0;
// _ycData = {donNghi:[dòng], giaiTrinh:[dòng]} — dòng đã chuẩn hóa (_dycTuNghi / _dycTuGT)
function setYCSort(){
  _ycSort=_ycSort==='cu'?'moi':'cu';
  document.querySelector('#yc-sap span').textContent=_ycSort==='cu'?'Cũ nhất trước':'Mới nhất trước';
  _renderYC();
}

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
  document.getElementById('yc-daterange').style.display=r==='tuy'?'flex':'none';
  if(r==='tuy'){
    const def=_thangNay();
    if(!document.getElementById('yc-tu').value) document.getElementById('yc-tu').value=def[0];
    if(!document.getElementById('yc-den').value) document.getElementById('yc-den').value=def[1];
  }
  taiDuyetYC();
}
function setYCTab(tab){
  _ycTab=tab; _DYC_B.yc.chon.clear();
  document.getElementById('yctab-donnghi').classList.toggle('active',tab==='donnghi');
  document.getElementById('yctab-giaitrinh').classList.toggle('active',tab==='giaitrinh');
  _renderYC();
}
function filterYCLocal(){ _renderYC(); }
function _ycO(id){ return ((document.getElementById(id)||{}).value||'').trim(); }
// [v19] Đúng các yêu cầu ĐANG HIỆN trên màn (tab + ô tìm + khu vực + loại) — vẽ bảng, đếm nút và duyệt hàng loạt đều dùng chung
function _ycDangHien(){
  if(!_ycData) return [];
  const q=_ycO('yc-filter-q').toLowerCase(), kv=_ycO('yc-filter-kv'), loai=_ycO('yc-filter-loai');
  return (_ycTab==='donnghi'?_ycData.donNghi:_ycData.giaiTrinh).filter(o=>(!kv||o.kv===kv)&&(!loai||o.loai===loai)&&
    (!q||[o.ten,o.ma,o.ch,o.kv].some(x=>String(x||'').nsCo(q))));
}
function _ycChuLoc(){ return [_ycO('yc-filter-q')&&'"'+_ycO('yc-filter-q')+'"',_ycO('yc-filter-kv'),_ycO('yc-filter-loai')].filter(Boolean).join(' · '); }
// Mọi con số của trang: nhãn hai tab, số kết quả, nút duyệt tất cả
function _ycSo(){
  const nDN=_ycData.donNghi.length, nGT=_ycData.giaiTrinh.length, n=_ycDangHien().length, tong=_ycTab==='donnghi'?nDN:nGT, goi=_ycTab==='donnghi'?'đơn':'cảnh báo';
  [['yc-dn-badge',nDN],['yc-gt-badge',nGT],['acc-duyetyc-badge',nDN+nGT]].forEach(([id,so])=>{ const e=document.getElementById(id); if(e){ e.textContent=so||''; e.style.display=so?'flex':'none'; } });
  document.getElementById('yc-dem').innerHTML='<b>'+n+'</b>'+(n<tong?' / '+tong:'')+' '+goi;
  document.getElementById('yc-bulk-count').textContent=n;
  document.getElementById('yc-bulk-bar').style.display=(n && !_ycO('yc-filter-tt') && _dycQuyen())?'flex':'none';   // chỉ khi đang lọc "Chờ duyệt"; cửa hàng chỉ xem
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
    if(error || !res){ _ycHong(nsLoiHtml('Lỗi tải.')); return; }
    
    const kvCH={}; (res.donNghi||[]).concat(res.giaiTrinh||[]).forEach(d=>{ if(d.cuaHang&&d.khuVuc) kvCH[d.cuaHang]=d.khuVuc; });   // bảng lịch ca không có khu vực → mượn theo tên cửa hàng
    const doiLich=(doiLichArr||[]).map(lc=>_dycTuNghi({ id:lc.id, doiLich:true, maNV:lc.ma_nv, tenNV:lc.ten_nv_snapshot, maCH:lc.ma_ch, tenCH:lc.ten_ch_snapshot,
      khuVuc:kvCH[lc.ten_ch_snapshot], ngay:lc.ngay, lyDo:String(lc.ghi_chu_nv||'').replace('[XIN ĐỔI LỊCH]','').trim(),
      caMoi:lc.loai==='Nghỉ phép'?'nghỉ phép':String(lc.ca_lam||'Đi làm').replace(/^Đi làm$/,'đi làm').replace(/^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/,'$1–$2'),
      trangThai:lc.trang_thai||'CHO_DUYET', ghiChuQLNS:lc.ghi_chu_qlns, createdAt:lc.created_at }));
    const donNghi=(res.donNghi||[]).map(d=>_dycTuNghi({ id:d.id, maNV:d.maNV, tenNV:d.tenNV, maCH:d.maCH, tenCH:d.cuaHang, khuVuc:d.khuVuc, ngay:d.ngayNghi, loaiNghi:d.loaiNghi,
      lyDo:d.lyDo, anhUrl:d.anhUrl, trangThai:d.trangThai||'CHO_DUYET', nguoiDuyet:d.nguoiDuyet, ghiChuQLNS:d.ghiChuQLNS, createdAt:d.createdAt }));
    _ycData={ donNghi:doiLich.concat(donNghi), giaiTrinh:(res.giaiTrinh||[]).map(_dycTuGT) };
    // [v18.140] Ẩn NV có phân quyền khỏi tài khoản CỬA HÀNG (Duyệt yêu cầu: đơn nghỉ + giải trình)
    if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function'){
      _ycData.donNghi   = _locPhanQuyenCH(_ycData.donNghi,   x => x.ma);
      _ycData.giaiTrinh = _locPhanQuyenCH(_ycData.giaiTrinh, x => x.ma);
    }
    _DYC_B.yc.hien=ttFilter?200:1/0;   // chờ duyệt: luôn hiện đủ (nút "Duyệt tất cả" đếm đúng cái đang thấy); xem lại đơn cũ: 200 dòng một lượt
    _renderYC();
  }).catch(()=>{ if(luot===_ycLuot) _ycHong(_dycTrong('Lỗi kết nối.')); });
}
function _ycHong(html){ _ycData=null; document.getElementById('yc-bulk-bar').style.display='none'; document.getElementById('yc-dem').textContent=''; _dycHet('yc',html); }

// Giải trình cảnh báo → một dòng. noiDung: "· Lỗi: …\n· Lịch sử: …" → [[nhãn, chữ], …]
function _dycTuGT(g,i){
  return { k:String(g.cbId||g.maNV+'_'+g.ngay+'_'+i), cbId:g.cbId||'', loaiDong:'gt', ma:g.maNV, ten:g.tenNV||g.maNV, ch:g.cuaHang||'', maCh:g.maCh||'', kv:_dycKV(g.khuVuc), ngay:g.ngay, gio:g.gio||'',
    loai:_nsHoa(g.loaiCB), noiDung:g.noiDung||'', dongND:String(g.noiDung||'').split('\n').map(d=>d.replace(/^[·•\s]+/,'').trim()).filter(Boolean)
      .map(d=>{ const m=d.match(/^([^:\d]{2,24}):\s*(.+)$/); return m?[m[1],m[2]]:['',d]; }),
    lyDo:g.giaiTrinh||'', gui:g.thoiGianGiaiTrinh, tt:g.trangThai||'DA_GIAI_TRINH', nguoi:g.nguoiDuyet||'', sua:g.loaiCB==='BỔ SUNG CA',
    cho:(!g.trangThai||g.trangThai==='DA_GIAI_TRINH'||g.trangThai==='CHUA_GIAI_TRINH') && _dycQuyen() };
}

function _renderYC(){
  if(!_ycData) return;
  const don=_ycTab==='donnghi', goc=don?_ycData.donNghi:_ycData.giaiTrinh;
  _dycNapLoc('yc-filter-kv',goc,o=>o.kv,'Mọi khu vực'); _dycNapLoc('yc-filter-loai',goc,o=>o.loai,'Mọi loại');
  _ycSo();
  // theo ngày (mới/cũ trước) → đã giải trình lên trên → tên
  const chieu=_ycSort==='cu'?1:-1, ds=_ycDangHien().sort((a,b)=>String(a.ngay||'').localeCompare(String(b.ngay||''))*chieu || (don?0:!!b.lyDo-!!a.lyDo) || a.ten.localeCompare(b.ten,'vi'));
  if(!ds.length){
    _dycHet('yc', goc.length?_dycTrong('Không có yêu cầu nào khớp bộ lọc.'):_dycTrong(_ycO('yc-filter-tt')?'Không có yêu cầu nào.':don?'Không có đơn nghỉ chờ duyệt.':'Không có giải trình chờ duyệt.'));
    return;
  }
  _dycBang('yc',ds,don?'nghi':'gt',don?'đơn':'cảnh báo');
}

// [v10.85 Yc #1] Duyệt hàng loạt. [v19] CHỈ các yêu cầu đang hiện (đúng số trên nút)
function duyetTatCa(action){
  const loc=_ycChuLoc();
  return _dycNhieu('yc', _ycDangHien(), action==='ok'?'ok':'no', 'đang hiện'+(loc?' (đang lọc: '+loc+')':''));
}
