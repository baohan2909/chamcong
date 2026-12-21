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
  const bar=document.querySelector('.cc-hero-progress-bar');
  const pad=n=>String(n).padStart(2,'0');
  if(_tcState.trongCa && _tcState.gioVao){
    const v=new Date(_tcState.gioVao);
    st.textContent='Đang trong ca';
    if(loc) loc.textContent=_tcState.tenCh || _tcState.maCh || '--';
    if(ts) ts.textContent=pad(v.getHours())+':'+pad(v.getMinutes());
    if(te) te.textContent='đang làm';
    if(row && !document.getElementById('cc-hero-tong')){
      row.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;width:100%;font-size:11px">'
        +'<span style="opacity:.82">Tổng <b id="cc-hero-tong" style="font-size:13px;font-weight:800;font-variant-numeric:tabular-nums">00:00:00</b></span>'
        +'<span style="opacity:.82">Trưởng ca <b id="cc-hero-tc-t" style="font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;color:#FFD9A8">00:00:00</b></span>'
        +'<span style="opacity:.82">Nhân viên <b id="cc-hero-nv-t" style="font-size:13px;font-weight:800;font-variant-numeric:tabular-nums">00:00:00</b></span>'
        +'</div>';
    }
    if(bar) bar.style.display='none';
    tcTickTimes(); tcStartTick();
  } else {
    st.textContent='Chưa vào ca';
    const disp=document.getElementById('input-ch-display'); const tenCh=disp?disp.value:'';
    if(loc) loc.textContent=tenCh||'Chưa chọn cửa hàng';
    if(ts) ts.textContent='--:--'; if(te) te.textContent='--:--';
    if(row) row.innerHTML='<span>Đã làm <b>--</b></span><span>Còn <b class="cc-hero-progress-hl">--</b></span>';
    if(bar){ bar.style.display=''; const f=document.getElementById('cc-hero-progress-fill'); if(f) f.style.width='0%'; }
  }
}

// ── Thẻ chức danh Trưởng ca (gradient + 2 bong bóng tròn như header) ──
function tcCardHtml(coNutChuyen){
  const ten = escHtml((_tcState.tc && _tcState.tc.ten) || '');
  const chipBan = coNutChuyen ? '<span style="display:inline-block;font-size:9.5px;font-weight:800;letter-spacing:.04em;color:#fff;background:rgba(255,255,255,.26);padding:2px 7px;border-radius:7px;margin-left:9px;vertical-align:2px">BẠN</span>' : '';
  const nut = coNutChuyen ? '<button onclick="tcOpenTransfer()" style="flex:none;border:none;border-radius:12px;padding:10px 15px;font-size:13px;font-weight:800;color:#C2410C;background:#fff;cursor:pointer;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.16)">Chuyển</button>' : '';
  return `<div style="position:relative;overflow:hidden;background:linear-gradient(135deg,#F97316,#C2410C);border-radius:18px;padding:16px 18px;box-shadow:0 8px 24px rgba(194,65,12,.30)">
    <div style="position:absolute;right:-26px;top:-26px;width:124px;height:124px;border-radius:50%;background:rgba(255,255,255,.13)"></div>
    <div style="position:absolute;right:36px;top:24px;width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,.10)"></div>
    <div style="position:relative;z-index:1;display:flex;align-items:center;gap:13px">
      <div style="flex:none;width:48px;height:48px;border-radius:14px;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center">
        <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px">${TC_FLAG_SVG}</svg>
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:10px;font-weight:800;letter-spacing:.13em;color:rgba(255,255,255,.85);text-transform:uppercase">Trưởng ca · Phụ trách cửa hàng</div>
        <div style="font-size:18px;font-weight:800;color:#fff;margin-top:3px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ten}${chipBan}</div>
      </div>
      ${nut}
    </div>
  </div>`;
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

function tcAskDialog(onYes, onNo){
  tcCloseModal();
  const root=document.createElement('div'); root.id='tc-modal-root';
  root.className='ns-hop-phu'; root.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center';
  root.innerHTML=`<div style="background:#fff;width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:22px 20px 26px">
    <div style="width:46px;height:46px;border-radius:13px;background:linear-gradient(135deg,#F97316,#C2410C);display:flex;align-items:center;justify-content:center;margin-bottom:14px">
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:25px;height:25px">${TC_FLAG_SVG}</svg>
    </div>
    <div style="font-size:18px;font-weight:800;color:#0F2E45">Bạn có phải Trưởng ca hiện tại không?</div>
    <div style="font-size:13px;color:#64748B;margin-top:6px;line-height:1.5">Ca này chưa có Trưởng ca. Chọn "Là Trưởng ca" nếu bạn chịu trách nhiệm chính trong ca.</div>
    <div style="display:flex;gap:10px;margin-top:20px">
      <button id="tc-ask-no" style="flex:1;padding:14px;border:1.5px solid #E2E8F0;border-radius:13px;background:#fff;color:#64748B;font-size:15px;font-weight:600;cursor:pointer">Không</button>
      <button id="tc-ask-yes" style="flex:1;padding:14px;border:none;border-radius:13px;background:linear-gradient(135deg,#F97316,#C2410C);color:#fff;font-size:15px;font-weight:800;cursor:pointer">Là Trưởng ca</button>
    </div>
  </div>`;
  document.body.appendChild(root);
  document.getElementById('tc-ask-yes').onclick=()=>{ tcCloseModal(); onYes&&onYes(); };
  document.getElementById('tc-ask-no').onclick=()=>{ tcCloseModal(); onNo&&onNo(); };
}

function tcOpenTransfer(){
  tcCloseModal();
  const others=(_tcState.dangCa||[]).filter(p=>p.ma_nv!==SESSION.ma);
  const root=document.createElement('div'); root.id='tc-modal-root';
  root.className='ns-hop-phu'; root.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center';
  const list=others.length
    ? others.map(p=>`<button onclick="tcDoTransfer('${escHtml(p.ma_nv)}',this.getAttribute('data-ten'))" data-ten="${escHtml(p.ten||p.ma_nv)}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 12px;border:1px solid #E6EBF0;border-radius:13px;background:#fff;cursor:pointer;margin-bottom:8px">
        <div style="flex:none;width:36px;height:36px;border-radius:10px;background:#FFF7ED;color:#C2410C;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px">${escHtml((p.ten||'?').trim().charAt(0)||'?')}</div>
        <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:600;color:#0F2E45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(p.ten||p.ma_nv)}</div><div style="font-size:11px;color:#94A3B8">${escHtml(p.ma_nv)} · đang trong ca</div></div>
        <svg viewBox="0 0 24 24" fill="none" stroke="#C2410C" stroke-width="2" style="width:18px;height:18px;flex:none"><polyline points="9 18 15 12 9 6"/></svg>
      </button>`).join('')
    : '<div style="text-align:center;color:#94A3B8;font-size:13px;padding:24px 8px;line-height:1.5">Chưa có nhân viên nào khác đang trong ca tại cửa hàng này để nhận Trưởng ca.</div>';
  root.innerHTML=`<div style="background:#fff;width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:20px 18px 24px;max-height:80vh;overflow-y:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
      <div style="font-size:18px;font-weight:800;color:#0F2E45">Chuyển Trưởng ca</div>
      <button class="ns-hop-x" aria-label="Đóng" onclick="tcCloseModal()" style="border:none;background:#F1F5F9;width:32px;height:32px;border-radius:10px;font-size:18px;color:#64748B;cursor:pointer">×</button>
    </div>
    <div style="font-size:12.5px;color:#64748B;margin-bottom:16px;line-height:1.5">Chọn người nhận (phải đang trong ca tại cửa hàng). Người nhận thành Trưởng ca ngay, hệ thống tự chốt giờ.</div>
    ${list}</div>`;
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
  root.className='ns-hop-phu'; root.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center';
  const list=others.map(p=>`<button onclick="tcRaCaPick('${escHtml(p.ma_nv)}',this.getAttribute('data-ten'))" data-ten="${escHtml(p.ten||p.ma_nv)}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 12px;border:1px solid #E6EBF0;border-radius:13px;background:#fff;cursor:pointer;margin-bottom:8px">
      <div style="flex:none;width:36px;height:36px;border-radius:10px;background:#FFF7ED;color:#C2410C;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px">${escHtml((p.ten||'?').trim().charAt(0)||'?')}</div>
      <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:600;color:#0F2E45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(p.ten||p.ma_nv)}</div><div style="font-size:11px;color:#94A3B8">${escHtml(p.ma_nv)} · đang trong ca</div></div>
      <svg viewBox="0 0 24 24" fill="none" stroke="#C2410C" stroke-width="2" style="width:18px;height:18px;flex:none"><polyline points="9 18 15 12 9 6"/></svg>
    </button>`).join('');
  root.innerHTML=`<div style="background:#fff;width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:20px 18px 24px;max-height:80vh;overflow-y:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
      <div style="font-size:18px;font-weight:800;color:#0F2E45">Bạn đang là Trưởng ca</div>
      <button class="ns-hop-x" aria-label="Đóng" onclick="tcRaCaCancel()" style="border:none;background:#F1F5F9;width:32px;height:32px;border-radius:10px;font-size:18px;color:#64748B;cursor:pointer">×</button>
    </div>
    <div style="font-size:12.5px;color:#64748B;margin-bottom:14px;line-height:1.5">Chọn cách ra ca. Nếu cửa hàng còn người làm, hãy <b style="color:#C2410C">chuyển quyền Trưởng ca</b> cho người ở lại.</div>
    <div style="font-size:10.5px;font-weight:800;color:#94A3B8;letter-spacing:.6px;margin-bottom:8px">CHUYỂN CHO NGƯỜI ĐANG TRONG CA</div>
    ${list}
    <div style="display:flex;align-items:center;gap:10px;margin:12px 0">
      <div style="flex:1;height:1px;background:#E6EBF0"></div><div style="font-size:11px;color:#94A3B8;font-weight:600">HOẶC</div><div style="flex:1;height:1px;background:#E6EBF0"></div>
    </div>
    <button onclick="tcRaCaSkip()" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 12px;border:1.5px solid #CBD5E1;border-radius:13px;background:#F8FAFC;cursor:pointer">
      <div style="flex:none;width:36px;height:36px;border-radius:10px;background:#EEF2F7;color:#475569;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:19px;height:19px"><path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><path d="M9 21v-6h6v6"/></svg></div>
      <div style="flex:1"><div style="font-size:14px;font-weight:600;color:#0F2E45">Ra ca — không chuyển Trưởng ca</div><div style="font-size:11px;color:#94A3B8">Chỉ kết thúc ca của bạn, không bàn giao cho ai</div></div>
    </button>
  </div>`;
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
let _tcGsData=null, _tcGsKhu='all', _tcGsCh=null, _tcGsQuick='all', _tcGsSearchTimer;
function tcOpenGiamSat(){
  let ov=document.getElementById('tcgs-overlay');
  if(!ov){ ov=document.createElement('div'); ov.id='tcgs-overlay'; document.body.appendChild(ov); }
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:#f4f3ef;display:flex;flex-direction:column';
  ov.innerHTML=`
    <div style="flex:none;padding:12px 14px 2px">
      <div style="position:relative;overflow:hidden;border-radius:22px;background:var(--cc-hero-gradient);color:#fff;padding:14px 18px;box-shadow:var(--cc-hero-shadow)">
        <div style="position:absolute;right:-20px;top:-20px;width:150px;height:150px;border-radius:50%;background:var(--cc-bubble-color)"></div>
        <div style="position:absolute;right:55px;top:55px;width:80px;height:80px;border-radius:50%;background:var(--cc-bubble-color-sm)"></div>
        <div style="position:relative;display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
          <div style="min-width:0">
            <div style="font-size:10px;font-weight:600;letter-spacing:.6px;opacity:.9">GIÁM SÁT</div>
            <div style="font-size:20px;font-weight:600;margin-top:1px">Trưởng ca toàn chuỗi</div>
            <div id="tcgs-sub" style="font-size:11.5px;opacity:.85;margin-top:2px">Hôm nay</div>
          </div>
          <div style="display:flex;gap:8px;flex:none">
            <button onclick="tcGsReload()" style="background:rgba(255,255,255,.22);border:none;color:#fff;height:32px;padding:0 12px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer">Tải lại</button>
            <button onclick="document.getElementById('tcgs-overlay').remove()" style="background:rgba(255,255,255,.22);border:none;color:#fff;width:32px;height:32px;border-radius:8px;font-size:16px;cursor:pointer">✕</button>
          </div>
        </div>
      </div>
    </div>
    <div id="tcgs-controls" style="flex:none;padding:6px 14px 10px"></div>
    <div id="tcgs-body" style="flex:1;overflow-y:auto;padding:0 14px 14px;-webkit-overflow-scrolling:touch">
      <div style="text-align:center;color:#64748B;padding:30px">Đang tải...</div>
    </div>`;
  _tcGsKhu='all'; _tcGsCh=null; _tcGsQuick='all'; tcGsReload();
}
async function tcGsReload(){
  const body=document.getElementById('tcgs-body'); if(!body) return;
  body.innerHTML='<div style="text-align:center;color:#64748B;padding:30px">Đang tải...</div>';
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
  }catch(e){ body.innerHTML='<div style="text-align:center;color:#DC2626;padding:30px">Lỗi kết nối.</div>'; }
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
  const card=(q,label,val,color)=>{ const on=_tcGsQuick===q; return `<div onclick="tcGsQuick('${q}')" style="flex:1;background:${on?color+'14':'#fff'};border:1.5px solid ${on?color:'#EDF1F5'};border-radius:12px;padding:9px 6px;text-align:center;cursor:pointer"><div style="font-size:19px;font-weight:800;color:${color}">${val}</div><div style="font-size:10px;color:#64748B;margin-top:2px">${label}</div></div>`; };
  if(ctr) ctr.innerHTML=`
    <div style="position:relative;margin-bottom:9px">
      <input type="text" value="${escHtml(tcGsSearchLabel())}" oninput="tcGsSearchInput(this.value)" onfocus="tcGsSearchInput(this.value)" placeholder="Tìm khu vực / cửa hàng" autocomplete="off" style="width:100%;box-sizing:border-box;padding:9px 30px 9px 11px;border:1px solid #E2E8F0;border-radius:10px;font-size:13px;color:#0F2E45;background:#F8FAFC">
      <div id="tcgs-search-dd" style="display:none;position:absolute;top:calc(100% + 4px);left:0;right:0;background:#fff;border:1px solid #E2E8F0;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.18);max-height:240px;overflow-y:auto;z-index:20;padding:4px"></div>
      ${hasSearch?`<button onclick="tcGsSearchClear()" style="position:absolute;top:50%;right:6px;transform:translateY(-50%);border:none;background:#E2E8F0;color:#475569;width:20px;height:20px;border-radius:50%;font-size:12px;line-height:1;cursor:pointer">✕</button>`:''}
    </div>
    <div style="display:flex;gap:7px">
      ${card('all','Tất cả',scope.length,'#0F2E45')}
      ${card('co','Có TC',cntCo,'#059669')}
      ${card('chua','Chưa có TC',cntChua,'#D97706')}
      ${card('loi','Lỗi 2+ TC',cntLoi,'#DC2626')}
    </div>`;
  let list=scope;
  if(_tcGsQuick==='co') list=list.filter(s=>(s.so_tc||0)>=1);
  else if(_tcGsQuick==='chua') list=list.filter(s=>(s.so_tc||0)===0);
  else if(_tcGsQuick==='loi') list=list.filter(s=>(s.so_tc||0)>=2);
  if(!list.length){ body.innerHTML='<div style="text-align:center;color:#94A3B8;padding:30px">Không có cửa hàng phù hợp.</div>'; return; }
  body.innerHTML=list.map(s=>{
    const n=s.so_tc||0;
    const badge = n>=2 ? `<span style="background:#FEE2E2;color:#DC2626;font-weight:800;font-size:12px;padding:4px 10px;border-radius:9px;white-space:nowrap">${n} TC ⚠</span>`
      : n===1 ? `<span style="background:#D1FAE5;color:#059669;font-weight:800;font-size:12px;padding:4px 10px;border-radius:9px;white-space:nowrap">1 TC</span>`
      : `<span style="background:#F1F5F9;color:#94A3B8;font-weight:600;font-size:12px;padding:4px 10px;border-radius:9px;white-space:nowrap">Chưa có TC</span>`;
    const tcLines=(Array.isArray(s.ds_tc)&&s.ds_tc.length)
      ? '<div style="margin-top:9px;padding-top:9px;border-top:1px solid #F1F5F9;display:flex;flex-direction:column;gap:5px">'+s.ds_tc.map(t=>`<div style="display:flex;align-items:center;gap:7px;font-size:12.5px;color:#334155"><svg viewBox="0 0 24 24" fill="none" stroke="#0F6E56" stroke-width="2" style="width:14px;height:14px;flex:none">${TC_FLAG_SVG}</svg><b style="font-weight:600">${escHtml(t.ten||'')}</b><span style="color:#94A3B8">· vào ${escHtml(t.gio_vao||'--')}</span></div>`).join('')+'</div>'
      : '';
    const border = n>=2 ? 'border:1.5px solid #FCA5A5' : n===0 ? 'border:1px solid #FDE68A' : 'border:1px solid #E6EBF0';
    return `<div style="background:#fff;border-radius:14px;padding:13px 14px;margin-bottom:9px;${border}">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
        <div style="flex:1;min-width:0">
          <div style="font-size:14.5px;font-weight:600;color:#0F2E45">${escHtml(s.ten_ch||s.ma_ch)}</div>
          <div style="font-size:11.5px;color:#94A3B8;margin-top:2px">${escHtml(s.ma_ch)}${s.khu_vuc&&s.khu_vuc!=='—'?' · '+escHtml(s.khu_vuc):''} · ${s.so_dang_ca||0} người trong ca</div>
        </div>
        ${badge}
      </div>
      ${tcLines}
    </div>`;
  }).join('');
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
    const lbl=t=>`<div style="font-size:10.5px;font-weight:600;color:#94A3B8;padding:6px 8px 3px">${t}</div>`;
    const it=(act,html)=>`<div onclick="${act}" style="padding:8px 9px;border-radius:8px;cursor:pointer;font-size:13px;color:#0F6E56" onmouseover="this.style.background='#E1F5EE'" onmouseout="this.style.background='transparent'">${html}</div>`;
    let html='';
    if(kvs.length) html+=lbl('Khu vực')+kvs.map(k=>it(`tcGsPickKhu('${escHtml(k)}')`,escHtml(k))).join('');
    if(chs.length) html+=lbl('Cửa hàng')+chs.map(([m,t])=>it(`tcGsPickCh('${escHtml(String(m))}')`,`<b>${escHtml(t)}</b> <small style="color:#94A3B8">${escHtml(String(m))}</small>`)).join('');
    if(!html) html='<div style="padding:10px;color:#94A3B8;font-size:12.5px">Không tìm thấy</div>';
    dd.innerHTML=html; dd.style.display='';
  },160);
};
window.tcGsPickKhu=function(k){ _tcGsKhu=k; _tcGsCh=null; tcGsRender(); };
window.tcGsPickCh=function(m){ _tcGsCh=m; _tcGsKhu='all'; tcGsRender(); };
window.tcGsSearchClear=function(){ _tcGsCh=null; _tcGsKhu='all'; tcGsRender(); };
window.tcGsQuick=function(q){ _tcGsQuick=(_tcGsQuick===q&&q!=='all')?'all':(q||'all'); tcGsRender(); };
