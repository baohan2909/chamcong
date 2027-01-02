// ════════════════════════════════════════════════════════════════════
// [v17.31] TRƯỞNG CA — thẻ chức danh + hero ca thật + hiển thị XUYÊN SUỐT theo ca
//  • NV: tự nhận diện CA ĐANG MỞ (fn_truong_ca_cho_nv) → thẻ TC + hero hiện theo ca,
//        KHÔNG cần chọn cửa hàng. Chưa vào ca thì xem trước theo cửa hàng đang chọn.
//  • Tài khoản cửa hàng: dùng cửa hàng của mình (SESSION.cuaHangMa) → thẻ TC trên trang bán hàng.
//  • Chính người là TC → có nút Chuyển + chip BẠN.
// ════════════════════════════════════════════════════════════════════
let _tcState = { tc:null, dangCa:[], maCh:'', tenCh:'', trongCa:false, gioVao:null, tcGiay:0, nvGiay:0, moLoai:null, moTu:null };
let _tcPollTimer = null;
let _tcTickTimer = null;
const TC_FLAG_SVG='<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>';

const _tcSvg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';

function tcToday(){ return nsHomNayVN(); }
function tcLaToi(){ return !!(_tcState.tc && SESSION && _tcState.tc.ma_nv===SESSION.ma); }
function tcStoreTen(){ if(_tcState.tenCh) return _tcState.tenCh; const el=document.getElementById('input-ch-display'); return el?(el.value||''):''; }

function _tcSet(maCh, data, trongCa, tenCh){
  _tcState.maCh = maCh||'';
  _tcState.tc = (data&&data.tc)?data.tc:null;
  _tcState.dangCa = (data&&Array.isArray(data.dang_ca))?data.dang_ca:[];
  _tcState.trongCa = !!trongCa;
  _tcState.tenCh = tenCh||'';
  _tcState.gioVao = (data&&data.gio_vao)||null;
  _tcState.tcGiay = (data&&Number(data.tc_giay))||0;
  _tcState.nvGiay = (data&&Number(data.nv_giay))||0;
  _tcState.moLoai = (data&&data.mo_loai)||null;
  _tcState.moTu = (data&&data.mo_tu)||null;
}

async function tcRefreshBanner(){
  tcStartPoll();
  if(!SESSION){ _tcSet('', null, false); tcRenderBanner(); tcRenderToggleState(); tcUpdateHero(); return; }
  try{
    if(SESSION.vaiTro==='CUA_HANG'){
      const maCh=SESSION.cuaHangMa||'';
      if(maCh){ const {data}=await supa.rpc('fn_truong_ca_trang_thai',{p_ma_ch:maCh,p_ngay:tcToday()}); _tcSet(maCh, data, false, SESSION.cuaHangTen||''); }
      else { _tcSet('', null, false); }
    } else {
      // NV: ưu tiên CA ĐANG MỞ (hiển thị xuyên suốt, không cần chọn cửa hàng)
      const { data:r } = await supa.rpc('fn_truong_ca_cho_nv',{p_ma_nv:SESSION.ma,p_ngay:tcToday()});
      if(r && r.trong_ca){ _tcSet(r.ma_ch, r, true, r.ten_ch); }
      else {
        // Chưa vào ca → xem trước theo cửa hàng đang chọn (nếu có)
        const el=document.getElementById('sel-cuahang'); const maCh=el?(el.value||''):'';
        if(maCh){ const {data}=await supa.rpc('fn_truong_ca_trang_thai',{p_ma_ch:maCh,p_ngay:tcToday()}); _tcSet(maCh, data, false); }
        else { _tcSet('', null, false); }
      }
    }
  }catch(e){ /* giữ trạng thái cũ */ }
  tcRenderBanner(); tcRenderToggleState(); tcUpdateHero();
}

// ── Hero "CA HÔM NAY" — đồng hồ Tổng / Trưởng ca / Nhân viên (HH:MM:SS, live) ──
function _fmtHMS(sec){ sec=Math.max(0,Math.floor(sec)); const p=n=>String(n).padStart(2,'0'); return p(Math.floor(sec/3600))+':'+p(Math.floor((sec%3600)/60))+':'+p(sec%60); }

function tcTickTimes(){
  const elT=document.getElementById('cc-hero-tong'); if(!elT) return;
  const open=_tcState.moTu ? Math.max(0,(Date.now()-new Date(_tcState.moTu).getTime())/1000) : 0;
  let tc=_tcState.tcGiay||0, nv=_tcState.nvGiay||0;
  if(_tcState.moLoai==='tc') tc+=open; else if(_tcState.moLoai==='nv') nv+=open;
  elT.textContent=_fmtHMS(tc+nv);
  const et=document.getElementById('cc-hero-tc-t'); if(et) et.textContent=_fmtHMS(tc);
  const en=document.getElementById('cc-hero-nv-t'); if(en) en.textContent=_fmtHMS(nv);
}

function tcStartTick(){
  if(_tcTickTimer) return;
  _tcTickTimer=setInterval(()=>{ if(document.visibilityState==='visible') tcTickTimes(); }, 1000);
}

function tcUpdateHero(){
  const st=document.getElementById('cc-hero-status-txt'); if(!st) return; // không ở trang chấm công
  const loc=document.getElementById('cc-hero-loc-text');
  const ts=document.getElementById('cc-hero-time-start'), te=document.getElementById('cc-hero-time-end');
  const row=document.querySelector('.cc-hero-progress-row');
  const the=document.querySelector('#page-chamcong .cc-hero');
  const pad=n=>String(n).padStart(2,'0');
  // [v19] CHỈ HIỂN THỊ: lần chấm mới nhất hôm nay (nhật ký) → phân biệt đang nghỉ giữa ca / đã ra ca
  const ds=(typeof logs!=='undefined' && Array.isArray(logs))?logs:[];
  const cuoi=ds[0]||null, hm=t=>String(t||'').substring(0,5)||'--:--';
  const lanVao=ds.find(l=>l.loai==='Vào ca');
  const dangNghi=!!(cuoi && cuoi.loai==='Ra giữa ca');
  const daRa=!!(!_tcState.trongCa && cuoi && cuoi.loai==='Ra ca');
  const _tt=dangNghi?'nghi':daRa?'het':_tcState.trongCa?'dang':'chua', theCa=document.querySelector('#page-chamcong .ccx-ca');
  if(the) the.setAttribute('data-tt', _tt);
  if(theCa) theCa.setAttribute('data-tt', _tt);   // [v19.3] thẻ giờ ca dưới khối tên trang
  if(_tcState.trongCa && _tcState.gioVao){
    const v=new Date(_tcState.gioVao);
    st.textContent=dangNghi?'Đang nghỉ giữa ca':'Đang trong ca';
    if(loc) loc.textContent=_tcState.tenCh || _tcState.maCh || '--';
    if(ts) ts.textContent=pad(v.getHours())+':'+pad(v.getMinutes());
    if(te) te.textContent=dangNghi?'đang nghỉ':'đang làm';
    if(row){
      row.style.display='';
      if(!document.getElementById('cc-hero-tong')) row.innerHTML='<span>Tổng <b id="cc-hero-tong">00:00:00</b></span>'
        +'<span>Trưởng ca <b id="cc-hero-tc-t">00:00:00</b></span>'
        +'<span>Nhân viên <b id="cc-hero-nv-t">00:00:00</b></span>';
    }
    tcTickTimes(); tcStartTick();
  } else {
    const disp=document.getElementById('input-ch-display'); const tenCh=disp?disp.value:'';
    st.textContent=dangNghi?'Đang nghỉ giữa ca':daRa?'Đã ra ca':'Chưa vào ca';
    if(loc) loc.textContent=tenCh||((dangNghi||daRa)&&cuoi.tenCH)||'Chưa chọn cửa hàng';
    if(ts) ts.textContent=(dangNghi||daRa)?hm(lanVao&&lanVao.time):'--:--';
    if(te) te.textContent=dangNghi?'đang nghỉ':daRa?hm(cuoi.time):'--:--';
    if(row){ row.style.display='none'; row.innerHTML=''; }
  }
}

// ── Thẻ chức danh Trưởng ca (dùng ở Chấm công + Bán hàng) — khuôn .tc-the trong css/ns/chamcong.css ──
function tcCardHtml(coNutChuyen){
  const ten = escHtml((_tcState.tc && _tcState.tc.ten) || '');
  return `<div class="tc-the"><div class="tc-the-ic">${_tcSvg(TC_FLAG_SVG)}</div>
    <div class="tc-the-chu"><span>Trưởng ca · Phụ trách cửa hàng</span><b>${ten}${coNutChuyen?'<i>Bạn</i>':''}</b></div>
    ${coNutChuyen?'<button type="button" class="nsh-nut kinh nho" onclick="tcOpenTransfer()">Chuyển</button>':''}</div>`;
}

function tcRenderBanner(){
  const has = !!_tcState.tc;
  const elNV = document.getElementById('tc-banner');
  const elCH = document.getElementById('tc-banner-ch');
  if(elNV){
    if(has){ elNV.style.display='block'; elNV.innerHTML = tcCardHtml(tcLaToi()); }
    else { elNV.style.display='none'; elNV.innerHTML=''; }
  }
  if(elCH){
    const isCH = !!(SESSION && SESSION.vaiTro==='CUA_HANG');
    if(has && isCH){ elCH.style.display='block'; elCH.innerHTML = tcCardHtml(false); }
    else { elCH.style.display='none'; elCH.innerHTML=''; }
  }
}

function tcRenderToggleState(){
  const tg=document.getElementById('tc-toggle'); if(!tg) return;
  if(_tcState.tc){ tg.style.display='none'; const cb=document.getElementById('tc-checkbox'); if(cb) cb.checked=false; }
  else { tg.style.display=''; }
}

function _tcOnRelevantPage(){
  const cc=document.getElementById('page-chamcong'); const bh=document.getElementById('page-banhang');
  return (cc&&cc.classList.contains('active')) || (bh&&bh.classList.contains('active'));
}
function tcStartPoll(){
  if(_tcPollTimer) return;
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && SESSION && _tcOnRelevantPage()) tcRefreshBanner(); });
  _tcPollTimer=setInterval(()=>{
    if(document.visibilityState==='visible' && SESSION && _tcOnRelevantPage()) tcRefreshBanner();
  }, 60000);
}

// Gọi từ doSubmit — kiểm tra TC ĐÚNG thời điểm chấm → chỉ hỏi khi ca CHƯA có Trưởng ca
let _tcSubmitGuard=false;
async function tcCheckDialogBeforeSubmit(proceed){
  if(_tcSubmitGuard) return;
  _tcSubmitGuard=true;
  const cb=document.getElementById('tc-checkbox');
  const go=()=>{ _tcSubmitGuard=false; proceed(); setTimeout(tcRefreshBanner, 3500); };
  const loai=(typeof state!=='undefined' && state) ? state.loai : '';
  // [v17.38] RA CA: nếu mình đang là Trưởng ca → nhắc chuyển cho người khác trước khi ra ca
  if(loai==='Ra ca'){
    try{ await tcRefreshBanner(); }catch(e){}
    if(tcLaToi()){
      const others=(_tcState.dangCa||[]).filter(p=>p.ma_nv!==SESSION.ma);
      if(others.length){ tcAskRaCaTransfer(others, go, ()=>{ _tcSubmitGuard=false; }); return; }
    }
    go(); return;
  }
  if(loai!=='Vào ca'){ go(); return; }
  // [v17.37] VÀO CA: luôn kiểm tra lại Trưởng ca của cửa hàng ĐANG chấm — tránh tạo Trưởng ca thứ 2
  try{ await tcRefreshBanner(); }catch(e){}
  if(_tcState.tc){
    if(!tcLaToi()){
      if(cb) cb.checked=false;  // ép vai trò nhân viên dù nút có gạt
      if(typeof showToast==='function') showToast('Cửa hàng đã có Trưởng ca: '+((_tcState.tc&&_tcState.tc.ten)||'')+'. Bạn vào ca với vai trò nhân viên.','info');
    }
    go(); return;  // đã có TC → không hỏi dialog nữa
  }
  if(cb && cb.checked){ go(); return; }  // chưa có TC + người dùng tự gạt nút → làm Trưởng ca
  tcAskDialog(()=>{ if(cb) cb.checked=true; go(); }, ()=>{ if(cb) cb.checked=false; go(); });
}

function tcCloseModal(){ const m=document.getElementById('tc-modal-root'); if(m) m.remove(); }

function _tcHopHtml(tieu, than, chan, dong){
  return `<div class="nsh-hop" role="dialog" aria-label="${tieu}"><div class="nsh-hop-dau"><h3>${tieu}</h3>${dong?`<button type="button" class="nsh-icon" aria-label="Đóng" onclick="${dong}()">${PD_IC.x}</button>`:''}</div><div class="nsh-hop-than">${than}</div>${chan?`<div class="nsh-hop-chan">${chan}</div>`:''}</div>`;
}
function _tcDsNguoi(ds, ham){
  return '<div class="nsh-ds">'+ds.map(p=>`<button type="button" class="nsh-dong" onclick="${ham}('${escHtml(p.ma_nv)}',this.getAttribute('data-ten'))" data-ten="${escHtml(p.ten||p.ma_nv)}"><span class="nsh-dong-ic">${escHtml((p.ten||'?').trim().charAt(0)||'?')}</span><span class="nsh-dong-chu"><b>${escHtml(p.ten||p.ma_nv)}</b><span>${escHtml(p.ma_nv)} · đang trong ca</span></span>${PD_IC.mui}</button>`).join('')+'</div>';
}

function tcAskDialog(onYes, onNo){
  tcCloseModal();
  const root=document.createElement('div'); root.id='tc-modal-root';
  root.className='nsh-nen'; root.style.zIndex=99999;
  root.innerHTML=_tcHopHtml('Bạn có phải Trưởng ca hiện tại không?',
    '<p class="nsh-muc-phu">Ca này chưa có Trưởng ca. Chọn "Là Trưởng ca" nếu bạn chịu trách nhiệm chính trong ca.</p>',
    '<button type="button" class="nsh-nut phu" id="tc-ask-no">Không</button><button type="button" class="nsh-nut" id="tc-ask-yes">Là Trưởng ca</button>');
  document.body.appendChild(root);
  document.getElementById('tc-ask-yes').onclick=()=>{ tcCloseModal(); onYes&&onYes(); };
  document.getElementById('tc-ask-no').onclick=()=>{ tcCloseModal(); onNo&&onNo(); };
}

function tcOpenTransfer(){
  const others=(_tcState.dangCa||[]).filter(p=>p.ma_nv!==SESSION.ma);
  const root=document.createElement('div'); root.id='tc-modal-root';
  root.className='nsh-nen'; root.style.zIndex=99999;
  root.onclick=e=>{ if(e.target===root) tcCloseModal(); };
  root.innerHTML=_tcHopHtml('Chuyển Trưởng ca',
    '<p class="nsh-muc-phu">Chọn người nhận (phải đang trong ca tại cửa hàng). Người nhận thành Trưởng ca ngay, hệ thống tự chốt giờ.</p>'+
    (others.length ? _tcDsNguoi(others,'tcDoTransfer') : '<div class="nsh-trong">Chưa có nhân viên nào khác đang trong ca tại cửa hàng này để nhận Trưởng ca.</div>'), '', 'tcCloseModal');
  document.body.appendChild(root);
}

async function tcDoTransfer(denMaNv, denTen){
  tcCloseModal();  // đóng bảng chọn TRƯỚC khi hỏi xác nhận (tránh 2 modal chồng nhau)
  const ok=await appConfirm('Chuyển Trưởng ca cho '+denTen+'?\nBạn sẽ trở lại vai trò nhân viên thường, hệ thống tự chốt giờ.', { title:'Chuyển Trưởng ca', okLabel:'Chuyển' });
  if(!ok) return;
  try{
    const { data, error } = await supa.rpc('fn_chuyen_truong_ca', {
      p_tu_ma_nv:SESSION.ma, p_tu_ten:SESSION.ten,
      p_den_ma_nv:denMaNv, p_den_ten:denTen,
      p_ma_ch:_tcState.maCh, p_ten_ch:tcStoreTen()
    });
    if(error||!data||!data.success){ showToast((data&&data.error)||(error&&error.message)||'Lỗi chuyển Trưởng ca','err'); return; }
    showToast('✓ Đã chuyển Trưởng ca cho '+denTen,'ok');
    tcRefreshBanner();
  }catch(e){ showToast('Lỗi kết nối','err'); }
}

// ════════════════════════════════════════════════════════════════════
// [v17.38] RA CA khi đang là Trưởng ca → nhắc chuyển cho người đang trong ca
// ════════════════════════════════════════════════════════════════════
let _tcRaCtx=null;
function tcAskRaCaTransfer(others, go, cancel){
  _tcRaCtx={go,cancel};
  tcCloseModal();
  const root=document.createElement('div'); root.id='tc-modal-root';
  root.className='nsh-nen'; root.style.zIndex=99999;
  root.onclick=e=>{ if(e.target===root) tcRaCaCancel(); };
  root.innerHTML=_tcHopHtml('Bạn đang là Trưởng ca',
    '<p class="nsh-muc-phu">Chọn cách ra ca. Nếu cửa hàng còn người làm, hãy <b>chuyển quyền Trưởng ca</b> cho người ở lại.</p>'+
    '<div class="nsh-nhan pd-nhan">Chuyển cho người đang trong ca</div>'+_tcDsNguoi(others,'tcRaCaPick')+
    '<div class="nsh-nhan pd-nhan">Hoặc</div><div class="nsh-ds"><button type="button" class="nsh-dong" onclick="tcRaCaSkip()"><span class="nsh-dong-ic">'+_tcSvg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>')+'</span><span class="nsh-dong-chu"><b>Ra ca — không chuyển Trưởng ca</b><span>Chỉ kết thúc ca của bạn, không bàn giao cho ai</span></span>'+PD_IC.mui+'</button></div>',
    '', 'tcRaCaCancel');
  document.body.appendChild(root);
}
async function tcRaCaPick(denMaNv, denTen){
  const ctx=_tcRaCtx; tcCloseModal();
  try{
    const { data, error } = await supa.rpc('fn_chuyen_truong_ca', {
      p_tu_ma_nv:SESSION.ma, p_tu_ten:SESSION.ten,
      p_den_ma_nv:denMaNv, p_den_ten:denTen,
      p_ma_ch:_tcState.maCh, p_ten_ch:tcStoreTen()
    });
    if(error||!data||!data.success){ showToast((data&&data.error)||(error&&error.message)||'Lỗi chuyển Trưởng ca','err'); if(ctx)ctx.cancel(); return; }
    showToast('✓ Đã chuyển Trưởng ca cho '+denTen+', đang ra ca...','ok');
  }catch(e){ showToast('Lỗi kết nối','err'); if(ctx)ctx.cancel(); return; }
  if(ctx) ctx.go();   // tiếp tục ghi Ra ca cho mình
}
function tcRaCaSkip(){ const ctx=_tcRaCtx; tcCloseModal(); if(ctx) ctx.go(); }
function tcRaCaCancel(){ const ctx=_tcRaCtx; tcCloseModal(); if(ctx) ctx.cancel(); }

// ════════════════════════════════════════════════════════════════════
// [v17.38] GIÁM SÁT TRƯỞNG CA TOÀN CHUỖI (QL/Admin)
// ════════════════════════════════════════════════════════════════════
//  [v19] là tab "Giám sát trưởng ca" trong trang Theo dõi phong độ (khung: pd* ở js/pages/12-theodoi.js)
//  [v19.5] BẢNG cửa hàng hôm nay, nhóm theo việc cần để ý: chưa có trưởng ca → trùng trưởng ca → đã có.
let _tcGsData=null, _tcGsKhu='all', _tcGsTim='', _tcGsQuick='all', _tcGsSap='ch', _tcGsChieu=1, _tcGsHen, _tcGsLuot=0, _tcGsLuc=0;
function tcOpenGiamSat(){ pdMoTab('gs'); }
function tcGsKhoiTao(){ _tcGsKhu='all'; _tcGsTim=''; _tcGsQuick='all'; _tcGsSap='ch'; _tcGsChieu=1; const c=document.getElementById('tcgs-controls'); if(c) c.innerHTML=''; tcGsReload(); }
async function tcGsReload(){
  const body=document.getElementById('tcgs-body'); if(!body) return;
  const luot=++_tcGsLuot; pdDangTai(body);
  try{
    const { data, error } = await supa.rpc('fn_truong_ca_toan_chuoi',{p_ngay:tcToday(), p_ma_ch:(typeof _laCuaHang==='function'&&_laCuaHang())?(SESSION.cuaHangMa||null):null});  // [v18.29] CH chỉ xem cửa hàng mình
    if(luot!==_tcGsLuot) return;
    if(error||!data){ pdXongTai(body, nsLoiHtml('Lỗi tải dữ liệu.','tcGsReload()')); return; }
    // [v18.140] Ẩn trưởng ca có phân quyền khỏi tài khoản cửa hàng (nếu ds_tc có mã NV)
    if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function' && Array.isArray(data.cua_hang)){
      try { if (typeof _loadMaPhanQuyenSet === 'function') await _loadMaPhanQuyenSet(); } catch(e){}
      data.cua_hang.forEach(s => {
        if (Array.isArray(s.ds_tc)) {
          const _n0 = s.ds_tc.length;
          s.ds_tc = _locPhanQuyenCH(s.ds_tc, t => t.ma_nv || t.maNV);
          if (typeof s.so_tc === 'number') s.so_tc = Math.max(0, s.so_tc - (_n0 - s.ds_tc.length));
        }
      });
    }
    if(luot!==_tcGsLuot) return;
    (data.cua_hang||[]).forEach(s=>{   // máy chủ có lúc trả trùng một người hai dòng
      const co=new Set(); s.ds_tc=(Array.isArray(s.ds_tc)?s.ds_tc:[]).filter(t=>{ const k=(t.ma_nv||t.ten||'')+'|'+(t.gio_vao||''); return co.has(k)?false:co.add(k); });
    });
    _tcGsData=data; _tcGsLuc=Date.now(); pdXongTai(body);
    tcGsRender();
  }catch(e){ if(luot===_tcGsLuot) pdXongTai(body, nsLoiHtml('Lỗi kết nối.','tcGsReload()')); }
}
const _TC_NHOM=[['chua','Chưa có trưởng ca','cho'],['trung','Trùng trưởng ca','loi'],['co','Đã có trưởng ca','dat']];
function _tcGsNhom(s){ const n=s.so_tc||0; return n>=2?'trung':n?'co':'chua'; }
function _tcGsPhut(t){   // số phút làm trưởng ca từ lúc vào tới lúc tải dữ liệu (giờ VN)
  const m=/^(\d{1,2}):(\d{2})/.exec(t&&t.gio_vao||''); if(!m) return null;
  const n=nsGioNhapVN(_tcGsLuc).slice(11,16).split(':'), p=(+n[0]*60+ +n[1])-(+m[1]*60+ +m[2]);
  return p<0?null:p;
}
function _tcGsVeLoc(all){   // dựng một lần, sau đó chỉ cập nhật ô khu vực → đang gõ tìm không mất con trỏ
  const ctr=document.getElementById('tcgs-controls'); if(!ctr) return;
  if(!document.getElementById('tcgs-tim')) ctr.innerHTML=`<div class="nsq-cu pd-cu pd-cu-gs">
    <input type="search" id="tcgs-tim" class="nsh-o tim" value="${escHtml(_tcGsTim)}" oninput="tcGsTim(this.value)" placeholder="${innerWidth<900?'Tìm cửa hàng':'Tìm cửa hàng, trưởng ca'}" aria-label="Tìm cửa hàng, trưởng ca" autocomplete="off">
    <select id="tcgs-kv" class="nsh-o" aria-label="Khu vực" onchange="tcGsPickKhu(this.value)"></select>
    <span class="nsq-dem" id="tcgs-dem"></span></div>`;
  const kvs=[...new Set(all.map(s=>s.khu_vuc).filter(k=>k&&k!=='—'))].sort((a,b)=>a.localeCompare(b,'vi')), kv=document.getElementById('tcgs-kv');
  kv.innerHTML='<option value="all">Mọi khu vực</option>'+kvs.map(k=>`<option value="${escHtml(k)}"${_tcGsKhu===k?' selected':''}>${escHtml(k.replace(/^Khu vực /,''))}</option>`).join('');
  kv.hidden=kvs.length<2;
}
function tcGsRender(){
  const body=document.getElementById('tcgs-body');
  if(!body||!_tcGsData) return;
  const all=Array.isArray(_tcGsData.cua_hang)?_tcGsData.cua_hang:[], q=_tcGsTim;
  pdMoTa('gs', 'Hôm nay '+all.length+' cửa hàng đang mở · lúc '+nsGioNhapVN(_tcGsLuc).slice(11,16));
  _tcGsVeLoc(all);
  const scope=all.filter(s=>(_tcGsKhu==='all'||s.khu_vuc===_tcGsKhu) && (!q||(s.ten_ch||'').nsCo(q)||String(s.ma_ch).nsCo(q)||(s.khu_vuc||'').nsCo(q)||s.ds_tc.some(t=>(t.ten||'').nsCo(q))));
  const dem=k=>scope.filter(s=>_tcGsNhom(s)===k).length, nguoi=scope.reduce((t,s)=>t+(s.so_dang_ca||0),0), n=scope.length;
  const pt=v=>n?Math.round(v*100/n)+'%':'';
  const nut=(k,t,v,lop,phu)=>`<button type="button" class="${_tcGsQuick===k?'on':''}" aria-pressed="${_tcGsQuick===k}" onclick="tcGsQuick('${k}')"><span>${t}</span><b class="${v?lop:''}">${v}</b><small>${phu}</small></button>`;
  const chua=dem('chua'), trung=dem('trung'), co=dem('co');
  const chu=(a,b)=>String(a||'').localeCompare(String(b||''),'vi',{numeric:true});
  const phut=s=>Math.max(-1,...s.ds_tc.map(t=>{ const p=_tcGsPhut(t); return p==null?-1:p; }));
  const sap=(a,b)=>((_tcGsSap==='kv'?chu(a.khu_vuc,b.khu_vuc):_tcGsSap==='gio'?phut(a)-phut(b):_tcGsSap==='tu'?phut(b)-phut(a):_tcGsSap==='nguoi'?(a.so_dang_ca||0)-(b.so_dang_ca||0):_tcGsSap==='tc'?chu((a.ds_tc[0]||{}).ten,(b.ds_tc[0]||{}).ten):0)*_tcGsChieu)||(chu(a.ten_ch,b.ten_ch)*(_tcGsSap==='ch'?_tcGsChieu:1));
  const dau=(k,t,lop)=>`<button type="button" class="pd-sap ${lop||''}${_tcGsSap===k?' on':''}" title="Bấm để sắp xếp" onclick="tcGsSapCot('${k}')">${t}${_tcGsSap===k?nsIc(_tcGsChieu>0?'len':'xuong'):''}</button>`;
  const dong=s=>{
    const k=_tcGsNhom(s), nh=_TC_NHOM.find(x=>x[0]===k), kv=s.khu_vuc&&s.khu_vuc!=='—'?escHtml(s.khu_vuc.replace(/^Khu vực /,'')):'–', ds=s.ds_tc;
    return `<div class="nsq-dong pd-gs ${k}"><div class="nsq-ten"><b>${escHtml(s.ten_ch||s.ma_ch)}</b><span>${escHtml(s.ma_ch)}<i class="pd-dt"> · ${kv} · ${s.so_dang_ca||0}&nbsp;người</i></span></div>
      <span class="pd-pc">${kv}</span>
      <div class="pd-tc">${ds.length?ds.map(t=>`<div><b>${escHtml(t.ten||'–')}</b><span><em>Từ</em>${escHtml(t.gio_vao||'–')}</span><span class="nsq-so"><em>Số giờ</em>${nsGioPhut(_tcGsPhut(t))}</span></div>`).join(''):`<div class="pd-pc"><span class="pd-khong">–</span><span class="pd-khong">–</span><span class="pd-khong">–</span></div>`}</div>
      <span class="giua nsq-so pd-pc">${s.so_dang_ca||0}</span>
      <span class="giua pd-o-tt"><span class="nsh-nhan-tt ${nh[2]}">${k==='trung'?(s.so_tc+' trưởng ca'):k==='co'?'Đã có':'Chưa có'}</span></span></div>`;
  };
  const nhom=_TC_NHOM.map(x=>[x,_tcGsQuick==='all'||_tcGsQuick===x[0]?scope.filter(s=>_tcGsNhom(s)===x[0]).sort(sap):[]]).filter(x=>x[1].length);
  const hien=nhom.reduce((t,x)=>t+x[1].length,0), e=document.getElementById('tcgs-dem');
  if(e) e.innerHTML='<b>'+hien+'</b>'+(hien===all.length?'':'/'+all.length)+' cửa hàng';
  body.innerHTML=`<div class="nsq-so-dai">${nut('all','<i class="pd-pc">Cửa hàng </i>đang mở',n,'','đang xem')}${nut('chua','Chưa có<i class="pd-pc"> trưởng ca</i>',chua,'pd-cho-so',pt(chua))}${nut('trung','Trùng<i class="pd-pc"> trưởng ca</i>',trung,'pd-loi','từ 2 người')}${nut('co','Đã có<i class="pd-pc"> trưởng ca</i>',co,'',pt(co))}<div><span>Người đang trong ca</span><b>${nsGio(nguoi)}</b><small>${n?nsGio(nguoi/n)+' / cửa hàng':''}</small></div></div>`+
    (!nhom.length?'<div class="nsq-ds">'+pdTrong('<b>Không có cửa hàng phù hợp</b>'+(all.length?'Thử bỏ bớt điều kiện lọc.':'Hôm nay chưa cửa hàng nào có người vào ca.'))+'</div>':
    `<div class="nsq-ds pd-bang-gs"><div class="nsq-dau">${dau('ch','Cửa hàng')}${dau('kv','Khu vực')}<div class="pd-tc"><div>${dau('tc','Trưởng ca')}${dau('tu','Từ lúc','giua')}${dau('gio','Số giờ','giua')}</div></div>${dau('nguoi','Trong ca','giua')}<span class="giua">Tình trạng</span></div>`+
    nhom.map(([x,ds])=>`<div class="nsq-nhom ${x[2]}">${x[1]}<span>${ds.length} cửa hàng</span></div>`+ds.map(dong).join('')).join('')+'</div>');
}
function tcGsTim(v){ clearTimeout(_tcGsHen); _tcGsHen=setTimeout(()=>{ _tcGsTim=String(v||'').trim(); tcGsRender(); },130); }
function tcGsPickKhu(k){ _tcGsKhu=k||'all'; tcGsRender(); }
function tcGsQuick(q){ _tcGsQuick=(_tcGsQuick===q)?'all':(q||'all'); tcGsRender(); }
function tcGsSapCot(k){ if(_tcGsSap===k) _tcGsChieu=-_tcGsChieu; else { _tcGsSap=k; _tcGsChieu=/^(ch|kv|tc|tu)$/.test(k)?1:-1; } tcGsRender(); }
Object.assign(window,{tcGsTim,tcGsPickKhu,tcGsQuick,tcGsSapCot});
