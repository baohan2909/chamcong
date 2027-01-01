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

function tcToday(){ return new Date().toISOString().substring(0,10); }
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
  if(the) the.setAttribute('data-tt', dangNghi?'nghi':daRa?'het':_tcState.trongCa?'dang':'chua');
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
const TC_MUI='<svg class="nsh-mui" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
const TC_CO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+TC_FLAG_SVG+'</svg>';
const TC_DONG='<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';
function tcCardHtml(coNutChuyen){
  const ten = escHtml((_tcState.tc && _tcState.tc.ten) || '');
  return `<div class="tc-the"><span class="nsh-dong-ic">${TC_CO}</span>
    <span class="nsh-dong-chu"><span>Trưởng ca · Phụ trách cửa hàng</span><b>${ten}${coNutChuyen?'<i class="nsh-nhan-tt">Bạn</i>':''}</b></span>
    ${coNutChuyen?'<button type="button" class="nsh-nut phu nho" onclick="tcOpenTransfer()">Chuyển</button>':''}</div>`;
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

// Khung hộp nổi chung của Trưởng ca
function _tcHop(tieuDe, dong, than, chan){
  tcCloseModal();
  const root=document.createElement('div'); root.id='tc-modal-root'; root.className='nsh-nen tc-hop';
  root.innerHTML=`<div class="nsh-hop" role="dialog" aria-modal="true">
    <div class="nsh-hop-dau"><h3>${tieuDe}</h3>${dong?`<button type="button" class="nsh-icon" aria-label="Đóng" onclick="${dong}()">${TC_DONG}</button>`:''}</div>
    <div class="nsh-hop-than">${than}</div>${chan?`<div class="nsh-hop-chan">${chan}</div>`:''}</div>`;
  if(dong) root.onclick=e=>{ if(e.target===root) window[dong](); };
  document.body.appendChild(root);
}

function tcAskDialog(onYes, onNo){
  _tcHop('Bạn có phải Trưởng ca hiện tại không?', '', '<p>Ca này chưa có Trưởng ca. Chọn "Là Trưởng ca" nếu bạn chịu trách nhiệm chính trong ca.</p>',
    '<button type="button" id="tc-ask-no" class="nsh-nut phu">Không</button><button type="button" id="tc-ask-yes" class="nsh-nut">Là Trưởng ca</button>');
  document.getElementById('tc-ask-yes').onclick=()=>{ tcCloseModal(); onYes&&onYes(); };
  document.getElementById('tc-ask-no').onclick=()=>{ tcCloseModal(); onNo&&onNo(); };
}

function tcOpenTransfer(){
  const others=(_tcState.dangCa||[]).filter(p=>p.ma_nv!==SESSION.ma);
  const list=others.length
    ? '<div class="nsh-ds">'+others.map(p=>`<button class="nsh-dong bam" onclick="tcDoTransfer('${escHtml(p.ma_nv)}',this.getAttribute('data-ten'))" data-ten="${escHtml(p.ten||p.ma_nv)}">
        <span class="nsh-dong-ic">${escHtml((p.ten||'?').trim().charAt(0)||'?')}</span>
        <span class="nsh-dong-chu"><b>${escHtml(p.ten||p.ma_nv)}</b><span>${escHtml(p.ma_nv)} · đang trong ca</span></span>
        ${TC_MUI}
      </button>`).join('')+'</div>'
    : '<div class="nsh-trong">Chưa có nhân viên nào khác đang trong ca tại cửa hàng này để nhận Trưởng ca.</div>';
  _tcHop('Chuyển Trưởng ca', 'tcCloseModal', '<p>Chọn người nhận (phải đang trong ca tại cửa hàng). Người nhận thành Trưởng ca ngay, hệ thống tự chốt giờ.</p>'+list);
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
  const list=others.map(p=>`<button class="nsh-dong bam" onclick="tcRaCaPick('${escHtml(p.ma_nv)}',this.getAttribute('data-ten'))" data-ten="${escHtml(p.ten||p.ma_nv)}">
        <span class="nsh-dong-ic">${escHtml((p.ten||'?').trim().charAt(0)||'?')}</span>
        <span class="nsh-dong-chu"><b>${escHtml(p.ten||p.ma_nv)}</b><span>${escHtml(p.ma_nv)} · đang trong ca</span></span>
        ${TC_MUI}
      </button>`).join('');
  _tcHop('Bạn đang là Trưởng ca', 'tcRaCaCancel', `<p>Chọn cách ra ca. Nếu cửa hàng còn người làm, hãy <b>chuyển quyền Trưởng ca</b> cho người ở lại.</p>
    <div class="ccx-nhan">Chuyển cho người đang trong ca</div><div class="nsh-ds">${list}</div>
    <div class="ccx-nhan">Hoặc</div>
    <div class="nsh-ds"><button type="button" class="nsh-dong bam" onclick="tcRaCaSkip()"><span class="nsh-dong-ic">${ccIcThaoTac('Ra ca')}</span>
      <span class="nsh-dong-chu"><b>Ra ca — không chuyển Trưởng ca</b><span>Chỉ kết thúc ca của bạn, không bàn giao cho ai</span></span>${TC_MUI}</button></div>`);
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
let _tcGsData=null, _tcGsKhu='all', _tcGsCh=null, _tcGsQuick='all', _tcGsSearchTimer;
function tcOpenGiamSat(){
  let ov=document.getElementById('tcgs-overlay');
  if(!ov){ ov=document.createElement('div'); ov.id='tcgs-overlay'; document.body.appendChild(ov); }
  ov.className='ccx-gs';
  ov.innerHTML=`
    <div class="nsh-dau nsh-dau-hang">
      <div><div class="nsh-dau-ten">Trưởng ca toàn chuỗi</div><div class="nsh-dau-mo" id="tcgs-sub">Hôm nay</div></div>
      <div class="nsh-hang"><button type="button" class="nsh-nut kinh nho" onclick="tcGsReload()">Tải lại</button>
      <button type="button" class="nsh-icon kinh" aria-label="Đóng" onclick="document.getElementById('tcgs-overlay').remove()">${TC_DONG}</button></div>
    </div>
    <div id="tcgs-controls"></div>
    <div id="tcgs-body"><div class="nsh-trong">Đang tải...</div></div>`;
  _tcGsKhu='all'; _tcGsCh=null; _tcGsQuick='all'; tcGsReload();
}
async function tcGsReload(){
  const body=document.getElementById('tcgs-body'); if(!body) return;
  if(!_tcGsData) body.innerHTML='<div class="nsh-trong">Đang tải...</div>';
  try{
    const { data, error } = await supa.rpc('fn_truong_ca_toan_chuoi',{p_ngay:tcToday(), p_ma_ch:(typeof _laCuaHang==='function'&&_laCuaHang())?(SESSION.cuaHangMa||null):null});  // [v18.29] CH chỉ xem cửa hàng mình
    if(error||!data){ body.innerHTML=nsLoiHtml('Lỗi tải dữ liệu.'); return; }
    _tcGsData=data;
    // [v18.140] Ẩn trưởng ca có phân quyền khỏi tài khoản cửa hàng (nếu ds_tc có mã NV)
    if (typeof _laCuaHang === 'function' && _laCuaHang() && typeof _locPhanQuyenCH === 'function' && _tcGsData && Array.isArray(_tcGsData.cua_hang)){
      try { if (typeof _loadMaPhanQuyenSet === 'function') await _loadMaPhanQuyenSet(); } catch(e){}
      _tcGsData.cua_hang.forEach(s => {
        if (Array.isArray(s.ds_tc)) {
          const _n0 = s.ds_tc.length;
          s.ds_tc = _locPhanQuyenCH(s.ds_tc, t => t.ma_nv || t.maNV);
          if (typeof s.so_tc === 'number') s.so_tc = Math.max(0, s.so_tc - (_n0 - s.ds_tc.length));
        }
      });
    }
    tcGsRender();
  }catch(e){ body.innerHTML=nsLoiHtml('Lỗi kết nối.'); }
}
function tcGsRender(){
  const ctr=document.getElementById('tcgs-controls');
  const body=document.getElementById('tcgs-body');
  if(!body||!_tcGsData) return;
  const all=Array.isArray(_tcGsData.cua_hang)?_tcGsData.cua_hang:[];
  const sub=document.getElementById('tcgs-sub'); if(sub) sub.textContent=all.length+' cửa hàng đang mở';
  let scope=all;
  if(_tcGsKhu!=='all') scope=scope.filter(s=>s.khu_vuc===_tcGsKhu);
  if(_tcGsCh) scope=scope.filter(s=>s.ma_ch===_tcGsCh);
  const cntCo=scope.filter(s=>(s.so_tc||0)>=1).length;
  const cntChua=scope.filter(s=>(s.so_tc||0)===0).length;
  const cntLoi=scope.filter(s=>(s.so_tc||0)>=2).length;
  const hasSearch=!!_tcGsCh;
  const card=(q,label,val,mau)=>`<button type="button" class="nsh-so bam ${val?mau:''}${_tcGsQuick===q?' on':''}" onclick="tcGsQuick('${q}')"><span>${label}</span><b>${val}</b></button>`;
  if(ctr) ctr.innerHTML=`
    <div class="ccx-gs-tim">
      <input type="text" class="nsh-o tim" value="${escHtml(tcGsSearchLabel())}" oninput="tcGsSearchInput(this.value)" onfocus="tcGsSearchInput(this.value)" placeholder="Tìm khu vực / cửa hàng" autocomplete="off">
      <div id="tcgs-search-dd" style="display:none"></div>
      ${hasSearch?`<button type="button" class="nsh-icon" aria-label="Bỏ tìm" onclick="tcGsSearchClear()">${TC_DONG}</button>`:''}
    </div>
    <div class="nsh-so-luoi">
      ${card('all','Tất cả',scope.length,'')}
      ${card('co','Có TC',cntCo,'dat')}
      ${card('chua','Chưa có TC',cntChua,'cho')}
      ${card('loi','Lỗi 2+ TC',cntLoi,'loi')}
    </div>`;
  let list=scope;
  if(_tcGsQuick==='co') list=list.filter(s=>(s.so_tc||0)>=1);
  else if(_tcGsQuick==='chua') list=list.filter(s=>(s.so_tc||0)===0);
  else if(_tcGsQuick==='loi') list=list.filter(s=>(s.so_tc||0)>=2);
  if(!list.length){ body.innerHTML='<div class="nsh-trong">Không có cửa hàng phù hợp.</div>'; return; }
  body.innerHTML='<div class="nsh-ds">'+list.map(s=>{
    const n=s.so_tc||0;
    const badge=`<span class="nsh-nhan-tt ${n>=2?'loi':n===1?'dat':'cho'}">${n?n+' TC':'Chưa có TC'}</span>`;
    const tcLines=(Array.isArray(s.ds_tc)?s.ds_tc:[]).map(t=>`<span class="ccx-gs-tc">${TC_CO}<b>${escHtml(t.ten||'')}</b> · vào ${escHtml(t.gio_vao||'--')}</span>`).join('');
    return `<div class="nsh-dong"><span class="nsh-dong-chu"><b>${escHtml(s.ten_ch||s.ma_ch)}</b>
      <span>${escHtml(s.ma_ch)}${s.khu_vuc&&s.khu_vuc!=='—'?' · '+escHtml(s.khu_vuc):''} · ${s.so_dang_ca||0} người trong ca</span>${tcLines}</span>${badge}</div>`;
  }).join('')+'</div>';
}
function tcGsSearchLabel(){
  if(_tcGsCh){ const s=((_tcGsData&&_tcGsData.cua_hang)||[]).find(x=>x.ma_ch===_tcGsCh); return s?('CH: '+(s.ten_ch||s.ma_ch)):_tcGsCh; }
  if(_tcGsKhu!=='all') return 'Khu vực: '+_tcGsKhu;
  return '';
}
window.tcGsSearchInput=function(kw){
  clearTimeout(_tcGsSearchTimer);
  const dd=document.getElementById('tcgs-search-dd'); if(!dd) return;
  if(!kw||kw.length<1){ dd.style.display='none'; return; }
  _tcGsSearchTimer=setTimeout(()=>{
    const all=(_tcGsData&&_tcGsData.cua_hang)||[];
    const low=kw.toLowerCase();
    const kvs=[...new Set(all.map(s=>s.khu_vuc).filter(k=>k&&k!=='—'&&k.nsCo(low)))].slice(0,3);
    const chMap=new Map();
    all.forEach(s=>{ if(s.ma_ch&&!chMap.has(s.ma_ch)){ const t=s.ten_ch||s.ma_ch; if(t.nsCo(low)||String(s.ma_ch).nsCo(low)) chMap.set(s.ma_ch,t); }});
    const chs=[...chMap.entries()].slice(0,6);
    const lbl=t=>`<div class="ccx-nhan">${t}</div>`;
    const it=(act,html)=>`<div class="ccx-gs-muc" onclick="${act}">${html}</div>`;
    let html='';
    if(kvs.length) html+=lbl('Khu vực')+kvs.map(k=>it(`tcGsPickKhu('${escHtml(k)}')`,escHtml(k))).join('');
    if(chs.length) html+=lbl('Cửa hàng')+chs.map(([m,t])=>it(`tcGsPickCh('${escHtml(String(m))}')`,`<b>${escHtml(t)}</b> <small>${escHtml(String(m))}</small>`)).join('');
    if(!html) html='<div class="nsh-trong">Không tìm thấy</div>';
    dd.innerHTML=html; dd.style.display='';
  },160);
};
window.tcGsPickKhu=function(k){ _tcGsKhu=k; _tcGsCh=null; tcGsRender(); };
window.tcGsPickCh=function(m){ _tcGsCh=m; _tcGsKhu='all'; tcGsRender(); };
window.tcGsSearchClear=function(){ _tcGsCh=null; _tcGsKhu='all'; tcGsRender(); };
window.tcGsQuick=function(q){ _tcGsQuick=(_tcGsQuick===q&&q!=='all')?'all':(q||'all'); tcGsRender(); };
