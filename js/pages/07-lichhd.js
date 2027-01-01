// ════════════════════════════════════════════════════════════════════
// [v17.25] LỊCH HOẠT ĐỘNG CỬA HÀNG — nhập GIỜ mở/đóng từng ngày
//  - Cửa hàng: đặt nhanh cả tuần + chỉnh giờ bắt đầu/kết thúc từng ngày + lịch sử
//  - Admin/BQL: lưới toàn hệ thống (CH × 7 ngày, hiển thị khung giờ) + bộ lọc
//  Mỗi ngày: {ngay, thu, gio_bd:'HH:MM', gio_kt:'HH:MM'}  (lich jsonb — không đổi bảng)
// ════════════════════════════════════════════════════════════════════

// ── Helpers tuần ISO + giờ ────────────────────────────────────────
function lhdMondayOf(d){ const x=new Date(d); const day=(x.getDay()+6)%7; x.setDate(x.getDate()-day); x.setHours(0,0,0,0); return x; }
function lhdAddDays(d,n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
function lhdFmtDate(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function lhd7Days(monday){ const nm=['T2','T3','T4','T5','T6','T7','CN']; const out=[]; for(let i=0;i<7;i++){ const d=lhdAddDays(monday,i); out.push({ngay:lhdFmtDate(d),thu:i+2,dow:nm[i],ngayNum:d.getDate(),thang:d.getMonth()+1}); } return out; }
function lhdISOWeek(monday){
  const d=new Date(Date.UTC(monday.getFullYear(),monday.getMonth(),monday.getDate()));
  d.setUTCDate(d.getUTCDate()+3);
  let ft=new Date(Date.UTC(d.getUTCFullYear(),0,4));
  ft.setUTCDate(ft.getUTCDate()-((ft.getUTCDay()+6)%7)+3);
  const w=1+Math.round((d-ft)/(7*86400000));
  return d.getUTCFullYear()+'-W'+String(w).padStart(2,'0');
}
function lhdRangeLabel(days){ const a=days[0],b=days[6]; const p=n=>String(n).padStart(2,'0'); return `${p(a.ngayNum)}/${p(a.thang)} – ${p(b.ngayNum)}/${p(b.thang)}`; }
function lhdTuanLabel(tuan){ if(!tuan) return ''; const m=String(tuan).match(/W(\d+)/); return 'Tuần '+(m?parseInt(m[1]):tuan); }
function lhdFmtDT(t){ if(!t) return ''; const d=new Date(t); const p=n=>String(n).padStart(2,'0'); return `${p(d.getDate())}/${p(d.getMonth()+1)} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function lhdRelLabel(monday){ const cur=lhdMondayOf(new Date()); const diff=Math.round((monday-cur)/(7*86400000)); return diff===0?'Tuần này':diff===1?'Tuần kế tiếp':lhdTuanLabel(lhdISOWeek(monday)); }
function lhdHrShort(t){ if(!t) return ''; const a=String(t).split(':'); const h=parseInt(a[0]||'0'); const m=a[1]||'00'; return (m&&m!=='00')?(h+':'+m):String(h); }
function lhdDurMin(bd,kt){ if(!bd||!kt) return 0; const a=bd.split(':').map(Number),b=kt.split(':').map(Number); let d=(b[0]*60+b[1])-(a[0]*60+a[1]); if(d<0)d+=1440; return d; }

// ════════════════════════════════════════════════════════════════
//  CỬA HÀNG
// ════════════════════════════════════════════════════════════════
let lhdSelMonday=null, lhdTuan='', lhdEdit={}, lhdData=null, lhdSub='dangky', lhdQuickBd='08:00', lhdQuickKt='22:00';
// [v19] khuôn dùng chung: nút lùi/tới tuần, trạng thái tải (giữ nội dung cũ, làm mờ → không nháy)
function _lhdNut(fn,dir,en){ return `<button class="nsh-icon" aria-label="Tuần ${dir<0?'trước':'sau'}" onclick="${fn}(${dir})"${en?'':' disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir<0?'M15 6l-6 6 6 6':'M9 6l6 6-6 6'}"/></svg></button>`; }
function _lhdLoi(m){ return `<div class="nsh-bao loi">Lỗi: ${escHtml(m)}</div>`; }
function _lhdDangTai(cont){ if(cont.querySelector('.gcx-tuan,.nsh-bang')) cont.classList.add('gcx-dang-tai'); else cont.innerHTML='<div class="nsh-trong">Đang tải...</div>'; }
function _lhdDat(cont,html){ cont.classList.remove('gcx-dang-tai'); cont.innerHTML=html; }

function moLichHD(){ goToPage('lichhd-ch'); lhdSub='dangky'; lhdSelMonday=lhdAddDays(lhdMondayOf(new Date()),7); taiLichHD(); }

function lhdDoiTuan(delta){
  const cur=lhdMondayOf(new Date()); const next=lhdAddDays(cur,7);
  let m=lhdAddDays(lhdSelMonday, delta*7);
  if(m<cur) m=cur; if(m>next) m=next;
  lhdSelMonday=m; taiLichHD();
}

function lhdRenderSubtabs(){
  const el=document.getElementById('lhd-subtabs'); if(!el) return;
  el.innerHTML=`<button class="nsh-tab${lhdSub==='dangky'?' on':''}" onclick="lhdSetSub('dangky')">Đăng ký lịch</button><button class="nsh-tab${lhdSub==='lichsu'?' on':''}" onclick="lhdSetSub('lichsu')">Lịch sử</button>`;
}
window.lhdSetSub=function(s){ lhdSub=s; taiLichHD(); };

async function taiLichHD(){
  lhdRenderSubtabs();
  const cont=document.getElementById('lhd-content'); if(!cont) return;
  if(lhdSub==='lichsu') return taiLichHDLichSu();
  const maCH=SESSION&&SESSION.cuaHangMa;
  if(!maCH){ _lhdDat(cont,'<div class="nsh-trong">Tài khoản này không gắn với cửa hàng nào.</div>'); return; }
  _lhdDangTai(cont);
  lhdTuan=lhdISOWeek(lhdSelMonday);
  try{
    const {data,error}=await supa.rpc('fn_get_lich_hd_ch',{p_ma_ch:maCH,p_tuan:lhdTuan});
    if(error) throw error;
    lhdData=data||{};
    const days=lhd7Days(lhdSelMonday);
    const saved=Array.isArray(lhdData.lich)?lhdData.lich:null;
    lhdEdit={};
    days.forEach(dd=>{ const f=saved?saved.find(x=>x.ngay===dd.ngay):null;
      lhdEdit[dd.ngay]=f?{gio_bd:(f.gio_bd||''),gio_kt:(f.gio_kt||'')}:{gio_bd:'08:00',gio_kt:'22:00'}; });
    renderLichHD();
  }catch(e){ _lhdDat(cont,_lhdLoi(e.message)); }
}

function setLHDTime(ngay,field,val){ if(!lhdEdit[ngay])lhdEdit[ngay]={}; lhdEdit[ngay][field]=val; lhdUpdateSummary(); }

function lhdApplyAll(){
  if(!lhdQuickBd||!lhdQuickKt){ showToast('Chọn giờ bắt đầu và kết thúc.','warn'); return; }
  lhd7Days(lhdSelMonday).forEach(dd=>{ lhdEdit[dd.ngay]={gio_bd:lhdQuickBd,gio_kt:lhdQuickKt}; });
  renderLichHD(); showToast('✓ Đã áp dụng cho cả tuần','ok');
}

function lhdUpdateSummary(){
  const el=document.getElementById('lhd-total'); if(!el) return;
  const days=lhd7Days(lhdSelMonday); let mins=0,filled=0;
  days.forEach(dd=>{ const e=lhdEdit[dd.ngay]||{}; const m=lhdDurMin(e.gio_bd,e.gio_kt); if(m>0){mins+=m;filled++;} });
  el.textContent=`${filled}/7 ngày có giờ · ${(mins/60).toFixed(mins%60?1:0)} giờ/tuần`;
}

function renderLichHD(){
  const cont=document.getElementById('lhd-content'); if(!cont) return;
  const days=lhd7Days(lhdSelMonday);
  const submitted=lhdData&&lhdData.submitted_at;
  const cur=lhdMondayOf(new Date()); const next=lhdAddDays(cur,7);
  const canPrev=lhdSelMonday>cur, canNext=lhdSelMonday<next;
  _lhdDat(cont,`
    <div class="gcx-nav">${_lhdNut('lhdDoiTuan',-1,canPrev)}<div><b>${lhdRangeLabel(days)}</b><span>${lhdRelLabel(lhdSelMonday)}</span></div>${_lhdNut('lhdDoiTuan',1,canNext)}</div>
    <div class="nsh-the gcx-nhanh">
      <div class="nsh-muc-ten">Đặt nhanh cho cả tuần</div>
      <div class="gcx-gio">
        <input type="time" class="nsh-o" aria-label="Giờ bắt đầu" value="${lhdQuickBd}" onchange="lhdQuickBd=this.value">
        <span>đến</span>
        <input type="time" class="nsh-o" aria-label="Giờ kết thúc" value="${lhdQuickKt}" onchange="lhdQuickKt=this.value">
      </div>
      <button class="nsh-nut phu" onclick="lhdApplyAll()">Áp dụng</button>
    </div>
    <div class="gcx-tuan">
      <div class="gcx-tuan-dau"><span>Ngày</span><span>Bắt đầu</span><span>Kết thúc</span></div>
      ${days.map(dd=>lhdDayRow(dd)).join('')}
    </div>
    <div class="gcx-tong"><b id="lhd-total"></b>${submitted?`<span class="nsh-nhan-tt dat">Đã gửi ${lhdFmtDT(lhdData.submitted_at)}</span>`:''}</div>
    <button id="lhd-submit" class="nsh-nut full" onclick="guiLichHD()">${submitted?'Cập nhật lịch tuần':'Gửi lịch tuần'}</button>
    <div class="gcx-ghi-chu giua">Hoàn tất đăng ký tuần kế tiếp trước Chủ Nhật · có thể chỉnh lại trong tuần khi cần</div>`);
  lhdUpdateSummary();
}

function lhdDayRow(dd){
  const e=lhdEdit[dd.ngay]||{}; const bd=e.gio_bd||'', kt=e.gio_kt||''; const p=n=>String(n).padStart(2,'0');
  return `<div class="gcx-tuan-ngay">
    <div class="gcx-ngay-o"><b>${dd.dow}</b><span>${p(dd.ngayNum)}/${p(dd.thang)}</span></div>
    <label><span>Bắt đầu</span><input type="time" class="nsh-o" aria-label="${dd.dow} bắt đầu" value="${bd}" onchange="setLHDTime('${dd.ngay}','gio_bd',this.value)"></label>
    <label><span>Kết thúc</span><input type="time" class="nsh-o" aria-label="${dd.dow} kết thúc" value="${kt}" onchange="setLHDTime('${dd.ngay}','gio_kt',this.value)"></label>
  </div>`;
}

async function guiLichHD(){
  const btn=document.getElementById('lhd-submit');
  const maCH=SESSION&&SESSION.cuaHangMa;
  if(!maCH){ showToast('Tài khoản không gắn cửa hàng.','err'); return; }
  const days=lhd7Days(lhdSelMonday);
  const lich=days.map(dd=>{ const e=lhdEdit[dd.ngay]||{}; return {ngay:dd.ngay,thu:dd.thu,gio_bd:(e.gio_bd||null),gio_kt:(e.gio_kt||null)}; });
  if(btn){ btn.disabled=true; btn.textContent='Đang gửi...'; }
  try{
    const {data,error}=await supa.rpc('fn_gui_lich_hd_ch',{
      p_ma_ch:maCH, p_ten_ch:(SESSION.cuaHangTen||''), p_khu_vuc:(window.SESSION_KV||null),
      p_tuan:lhdTuan, p_lich:lich, p_nguoi_gui_ma:SESSION.ma, p_nguoi_gui_ten:SESSION.ten
    });
    if(error||!data||!data.success){ showToast((data&&data.error)||(error&&error.message)||'Lỗi gửi lịch.','err'); if(btn){btn.disabled=false;btn.textContent='Gửi lịch tuần';} return; }
    showToast('✓ Đã gửi lịch hoạt động','ok');
    taiLichHD();
  }catch(e){ showToast('Lỗi kết nối.','err'); if(btn){btn.disabled=false;btn.textContent='Gửi lịch tuần';} }
}

async function taiLichHDLichSu(){
  const cont=document.getElementById('lhd-content'); if(!cont) return;
  const maCH=SESSION&&SESSION.cuaHangMa;
  if(!maCH){ _lhdDat(cont,'<div class="nsh-trong">Tài khoản không gắn cửa hàng.</div>'); return; }
  _lhdDangTai(cont);
  try{
    const {data,error}=await supa.rpc('fn_lich_hd_ch_lichsu',{p_ma_ch:maCH,p_limit:30});
    if(error) throw error;
    const arr=Array.isArray(data)?data:[];
    if(!arr.length){ _lhdDat(cont,'<div class="nsh-trong">Chưa có lịch sử đăng ký.</div>'); return; }
    _lhdDat(cont,arr.map(w=>lhdHistoryCard(w)).join(''));
  }catch(e){ _lhdDat(cont,_lhdLoi(e.message)); }
}

function lhdHistoryCard(w){
  const lich=Array.isArray(w.lich)?w.lich:[]; const nm=['T2','T3','T4','T5','T6','T7','CN'];
  return `<div class="nsh-the gcx-tuan-cu">
    <div class="nsh-dau-hang"><b>${lhdTuanLabel(w.tuan)} <small>(${escHtml(w.tuan||'')})</small></b><span class="nsh-muc-phu">${w.submitted_at?lhdFmtDT(w.submitted_at):''}</span></div>
    <div class="gcx-7o">${nm.map((n,i)=>{ const d=lich.find(x=>x.thu===i+2)||lich[i]; const bd=d&&d.gio_bd,kt=d&&d.gio_kt; const has=bd&&kt;
      return `<div class="${has?'co':''}"><span>${n}</span><b>${has?lhdHrShort(bd)+'-<wbr>'+lhdHrShort(kt):'–'}</b></div>`; }).join('')}</div>
  </div>`;
}

// ════════════════════════════════════════════════════════════════
//  ADMIN / BQL — lưới toàn hệ thống
// ════════════════════════════════════════════════════════════════
let lhdqlMonday=null, lhdqlTuan='', lhdqlKV='', lhdqlQ='', lhdqlData=[];

function moLichHDQL(){ goToPage('lichhd-ql'); lhdqlMonday=lhdAddDays(lhdMondayOf(new Date()),7); lhdqlKV=''; lhdqlQ=''; taiLichHDQL(); }
function lhdqlDoiTuan(delta){ lhdqlMonday=lhdAddDays(lhdqlMonday,delta*7); taiLichHDQL(); }
window.lhdqlSetKV=function(v){ lhdqlKV=v; renderLichHDQL(); };

async function taiLichHDQL(){
  const cont=document.getElementById('lhdql-content'); if(!cont) return;
  lhdqlTuan=lhdISOWeek(lhdqlMonday);
  if(cont.querySelector('.nsh-bang')) cont.classList.add('gcx-dang-tai'); else cont.innerHTML=lhdqlFilterBar()+'<div class="nsh-trong">Đang tải...</div>';
  try{
    const {data,error}=await supa.rpc('fn_lich_hd_ch_all',{p_tuan:lhdqlTuan,p_khu_vuc:null});
    if(error) throw error;
    lhdqlData=Array.isArray(data)?data:[];
    renderLichHDQL();
  }catch(e){ _lhdDat(cont,lhdqlFilterBar()+_lhdLoi(e.message)); }
}

function lhdqlFilterBar(){
  const days=lhd7Days(lhdqlMonday);
  const kvs=[...new Set(lhdqlData.map(r=>r.khu_vuc).filter(Boolean))].sort();
  return `<div class="gcx-nav">${_lhdNut('lhdqlDoiTuan',-1,true)}<div><b>${lhdRangeLabel(days)}</b><span>${lhdRelLabel(lhdqlMonday)}</span></div>${_lhdNut('lhdqlDoiTuan',1,true)}</div>
    <div class="nsh-loc">
      <input class="nsh-o tim full" value="${escHtml(lhdqlQ)}" oninput="lhdqlQ=this.value" onkeyup="if(event.key==='Enter')renderLichHDQL()" onchange="renderLichHDQL()" placeholder="Tìm cửa hàng...">
      <select class="nsh-o full gcx-kv" aria-label="Khu vực" onchange="lhdqlSetKV(this.value)">
        <option value="">Tất cả khu vực</option>
        ${kvs.map(k=>`<option value="${escHtml(k)}"${lhdqlKV===k?' selected':''}>${escHtml(k)}</option>`).join('')}
      </select>
    </div>`;
}

function renderLichHDQL(){
  const cont=document.getElementById('lhdql-content'); if(!cont) return;
  const days=lhd7Days(lhdqlMonday); const nm=['T2','T3','T4','T5','T6','T7','CN']; const p=n=>String(n).padStart(2,'0');
  let rows=lhdqlData;
  if(lhdqlKV) rows=rows.filter(r=>r.khu_vuc===lhdqlKV);
  if(lhdqlQ.trim()){ const q=lhdqlQ.trim().toLowerCase(); rows=rows.filter(r=>((r.ten_ch||'')+' '+(r.ma_ch||'')).nsCo(q)); }
  const daGui=rows.filter(r=>r.submitted_at).length, chuaGui=rows.length-daGui;
  const bang=rows.length?`<div class="nsh-bang-khung gcx-bang-tuan"><table class="nsh-bang"><thead><tr><th class="trai">Cửa hàng (${rows.length})</th>${days.map((dd,i)=>`<th>${nm[i]}<small>${p(dd.ngayNum)}/${p(dd.thang)}</small></th>`).join('')}</tr></thead><tbody>${rows.map(r=>lhdqlRow(r,days)).join('')}</tbody></table></div>`:'<div class="nsh-trong">Không có cửa hàng phù hợp.</div>';
  _lhdDat(cont,lhdqlFilterBar()+`<div class="nsh-hang gcx-dem"><span class="nsh-nhan-tt dat">Đã gửi: ${daGui}</span><span class="nsh-nhan-tt cho">Chưa gửi: ${chuaGui}</span></div>${bang}`);
}

function lhdqlRow(r,days){
  const lich=Array.isArray(r.lich)?r.lich:null; const sent=!!r.submitted_at;
  return `<tr${sent?'':' class="chua"'}><td class="trai"><b>${escHtml(r.ten_ch||r.ma_ch)}</b><small>${escHtml(r.khu_vuc||'')}${sent?'':' · chưa gửi'}</small></td>${days.map((dd,i)=>{
      const d=lich?(lich.find(x=>x.ngay===dd.ngay)||lich.find(x=>x.thu===i+2)||lich[i]):null;
      const bd=d&&d.gio_bd,kt=d&&d.gio_kt; const has=sent&&bd&&kt;
      return `<td>${has?`<span class="gcx-o-gio">${lhdHrShort(bd)}-${lhdHrShort(kt)}</span>`:'–'}</td>`;
    }).join('')}</tr>`;
}
