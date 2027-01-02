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
function lhdTuanLabel(tuan){ if(!tuan) return ''; const m=String(tuan).match(/W(\d+)/); return 'Tuần '+(m?parseInt(m[1]):tuan); }
function lhdFmtDT(t){ if(!t) return ''; const d=new Date(t); const p=n=>String(n).padStart(2,'0'); return `${p(d.getDate())}/${p(d.getMonth()+1)} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function lhdDurMin(bd,kt){ if(!bd||!kt) return 0; const a=bd.split(':').map(Number),b=kt.split(':').map(Number); let d=(b[0]*60+b[1])-(a[0]*60+a[1]); if(d<0)d+=1440; return d; }

// ════════════════════════════════════════════════════════════════
//  CỬA HÀNG
// ════════════════════════════════════════════════════════════════
let lhdSelMonday=null, lhdTuan='', lhdEdit={}, lhdData=null, lhdSub='dangky', lhdQuickBd='08:00', lhdQuickKt='22:00';
function _lhdLoi(m,thu){ return nsLoiHtml(m,thu); }
function _lhdDangTai(cont){ if(cont.querySelector('.lhd-bang,.lcx')) cont.classList.add('gcx-dang-tai'); else cont.innerHTML='<div class="nsh-trong">Đang tải...</div>'; }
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
window.lhdSetSub=function(s){ if(s===lhdSub) return; lhdSub=s; lhdLuot++; const c=document.getElementById('lhd-content'); if(c) c.innerHTML=''; taiLichHD(); };
let lhdLuot=0;

async function taiLichHD(){
  lhdRenderSubtabs();
  const cont=document.getElementById('lhd-content'); if(!cont) return;
  if(lhdSub==='lichsu') return taiLichHDLichSu();
  const maCH=SESSION&&SESSION.cuaHangMa;
  if(!maCH){ _lhdDat(cont,'<div class="nsh-trong">Tài khoản này không gắn với cửa hàng nào.</div>'); return; }
  _lhdDangTai(cont);
  lhdTuan=lhdISOWeek(lhdSelMonday); const luot=++lhdLuot;
  try{
    const {data,error}=await supa.rpc('fn_get_lich_hd_ch',{p_ma_ch:maCH,p_tuan:lhdTuan});
    if(luot!==lhdLuot) return;
    if(error) throw error;
    lhdData=data||{};
    const days=lhd7Days(lhdSelMonday);
    const saved=Array.isArray(lhdData.lich)?lhdData.lich:null;
    lhdEdit={};
    days.forEach(dd=>{ const f=saved?saved.find(x=>x.ngay===dd.ngay):null;
      lhdEdit[dd.ngay]=f?{gio_bd:(f.gio_bd||''),gio_kt:(f.gio_kt||'')}:{gio_bd:'08:00',gio_kt:'22:00'}; });
    renderLichHD();
  }catch(e){ if(luot===lhdLuot) _lhdDat(cont,_lhdLoi(e.message,'taiLichHD()')); }
}

function setLHDTime(ngay,field,val){ if(!lhdEdit[ngay])lhdEdit[ngay]={}; lhdEdit[ngay][field]=val; lhdUpdateSummary(); }

function lhdApplyAll(){
  if(!lhdQuickBd||!lhdQuickKt){ showToast('Chọn giờ bắt đầu và kết thúc.','warn'); return; }
  lhd7Days(lhdSelMonday).forEach(dd=>{ lhdEdit[dd.ngay]={gio_bd:lhdQuickBd,gio_kt:lhdQuickKt}; });
  renderLichHD(); nsToast('Đã đặt giờ cho cả tuần. Bấm gửi để lưu.','ok');
}

function lhdUpdateSummary(){
  const days=lhd7Days(lhdSelMonday); let mins=0,filled=0;
  days.forEach((dd,i)=>{ const e=lhdEdit[dd.ngay]||{}, m=lhdDurMin(e.gio_bd,e.gio_kt), o=document.getElementById('lhd-h'+i); if(m>0){mins+=m;filled++;} if(o) o.textContent=m>0?nsGioPhut(m):'–'; });
  _lcxSo('lhd-total',[{ten:'Ngày mở cửa',so:filled+'/7'},{ten:'Tổng giờ',so:mins?nsGioPhut(mins):'–'},{ten:'TB/ngày',so:filled?nsGioPhut(mins/filled):'–'}]);
}

function renderLichHD(){
  const cont=document.getElementById('lhd-content'); if(!cont) return;
  const days=lhd7Days(lhdSelMonday);
  const submitted=lhdData&&lhdData.submitted_at;
  const cur=lhdMondayOf(new Date()); const next=lhdAddDays(cur,7);
  _lhdDat(cont,`
    <div class="nsq-cu lcx-cu">
      <div class="lcx-tuan-cho" id="lhd-tuan"></div>
      <div class="lcx-han">${submitted?`<span class="nsh-nhan-tt dat">Đã gửi ${lhdFmtDT(lhdData.submitted_at)}</span>`:'<span class="nsh-nhan-tt cho">Chưa gửi</span><span class="nsh-muc-phu">Hạn: trước Chủ nhật</span>'}</div>
      <div class="lhd-nhanh">
        <span>Đặt cả tuần</span>
        <input type="time" class="nsh-o" aria-label="Giờ bắt đầu cả tuần" value="${lhdQuickBd}" onchange="lhdQuickBd=this.value">
        <i>–</i>
        <input type="time" class="nsh-o" aria-label="Giờ kết thúc cả tuần" value="${lhdQuickKt}" onchange="lhdQuickKt=this.value">
        <button class="nsh-nut phu" onclick="lhdApplyAll()">Áp dụng</button>
      </div>
    </div>
    <div class="lhd-bang">
      <div class="lhd-ngay dau"><b>Ngày</b><span>Mở cửa</span><span>Đóng cửa</span><span>Số giờ</span></div>
      ${days.map((dd,i)=>lhdDayRow(dd,i)).join('')}
    </div>
    <div class="lhd-duoi"><div class="nsq-so-dai lcx-so ba" id="lhd-total"></div>
    <div class="lhd-gui"><span class="nsh-muc-phu">Gửi lịch tuần kế tiếp trước Chủ nhật. Trong tuần vẫn sửa được khi cần.</span>
      <button id="lhd-submit" class="nsh-nut full" onclick="guiLichHD()">${submitted?'Cập nhật lịch tuần':'Gửi lịch tuần'}</button></div></div>`);
  _lcxTuan('lhd-tuan',lhdTuan,{doi:'lhdDoiTuan',lui:lhdSelMonday>cur,toi:lhdSelMonday<next});
  lhdUpdateSummary();
}

function lhdDayRow(dd,i){
  const e=lhdEdit[dd.ngay]||{}, p=n=>String(n).padStart(2,'0');
  return `<div class="lhd-ngay${dd.ngay===nsHomNayVN()?' nay':''}">
    <b>${dd.dow}<small>${p(dd.ngayNum)}/${p(dd.thang)}</small></b>
    <label><span>Mở cửa</span><input type="time" class="nsh-o" aria-label="${dd.dow} mở cửa" value="${e.gio_bd||''}" onchange="setLHDTime('${dd.ngay}','gio_bd',this.value)"></label>
    <label><span>Đóng cửa</span><input type="time" class="nsh-o" aria-label="${dd.dow} đóng cửa" value="${e.gio_kt||''}" onchange="setLHDTime('${dd.ngay}','gio_kt',this.value)"></label>
    <div class="gio"><span>Số giờ</span><em id="lhd-h${i}"></em></div>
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
    if(error||!data||!data.success){ showToast((data&&data.error)||(error&&error.message)||'Lỗi gửi lịch.','err'); if(btn){btn.disabled=false;btn.textContent=lhdData&&lhdData.submitted_at?'Cập nhật lịch tuần':'Gửi lịch tuần';} return; }
    nsToast('Đã gửi lịch hoạt động','ok');
    taiLichHD();
  }catch(e){ showToast('Lỗi kết nối.','err'); if(btn){btn.disabled=false;btn.textContent=lhdData&&lhdData.submitted_at?'Cập nhật lịch tuần':'Gửi lịch tuần';} }
}

async function taiLichHDLichSu(){
  const cont=document.getElementById('lhd-content'); if(!cont) return;
  const maCH=SESSION&&SESSION.cuaHangMa;
  if(!maCH){ _lhdDat(cont,'<div class="nsh-trong">Tài khoản không gắn cửa hàng.</div>'); return; }
  _lhdDangTai(cont); const luot=++lhdLuot;
  try{
    const {data,error}=await supa.rpc('fn_lich_hd_ch_lichsu',{p_ma_ch:maCH,p_limit:30});
    if(luot!==lhdLuot) return;
    if(error) throw error;
    const arr=Array.isArray(data)?data:[];
    if(!arr.length){ _lhdDat(cont,`<div class="nsh-ds"><div class="nsh-trong">${_LCX_IC.lich}<b>Chưa có lịch sử đăng ký</b>Lịch tuần đã gửi sẽ hiện ở đây.</div></div>`); return; }
    _lhdDat(cont,`<div class="lcx nsq-ds lich-su"><div class="nsq-dau"><div class="ten">Tuần</div>${['T2','T3','T4','T5','T6','T7','CN'].map(n=>`<div class="o">${n}</div>`).join('')}<div class="tg">Tổng giờ<small>TB/ngày</small></div></div>${arr.map(lhdHistoryRow).join('')}</div>`);
  }catch(e){ if(luot===lhdLuot) _lhdDat(cont,_lhdLoi(e.message,'taiLichHD()')); }
}

// Giờ một ngày của một tuần đã gửi: tìm theo ngày, rồi theo thứ, rồi theo vị trí
function _lhdNgay(lich,i,ngay){ return lich?((ngay&&lich.find(x=>x.ngay===ngay))||lich.find(x=>x.thu===i+2)||lich[i]||null):null; }
function _lhdVien(d){ return d&&d.gio_bd&&d.gio_kt?`<span class="lcx-v hd">${_lcxKhungGio(d.gio_bd,d.gio_kt)}</span>`:'<i>–</i>'; }
function _lhdTong(lich,ngay){ let ph=0,n=0; for(let i=0;i<7;i++){ const d=_lhdNgay(lich,i,ngay&&ngay[i]), m=d?lhdDurMin(d.gio_bd,d.gio_kt):0; if(m>0){ph+=m;n++;} } return {ph,n}; }
function lhdHistoryRow(w){
  const lich=Array.isArray(w.lich)?w.lich:[], t=_lhdTong(lich), co=/^\d{4}-W\d+$/.test(w.tuan||''), a=co?_ngayTuan(w.tuan):null;
  return `<div class="nsq-dong"><div class="ten"><span class="nsq-ten"><b>${lhdTuanLabel(w.tuan)}${a?` · ${_lcxDM(a[0])} – ${_lcxDM(a[6])}`:''}</b><span>${w.submitted_at?'Gửi '+lhdFmtDT(w.submitted_at):''}</span></span></div>${[0,1,2,3,4,5,6].map(i=>`<div class="o d${i}"><small>${['T2','T3','T4','T5','T6','T7','CN'][i]}</small>${_lhdVien(_lhdNgay(lich,i))}</div>`).join('')}${_lcxTong(t.ph,t.n)}</div>`;
}

// ════════════════════════════════════════════════════════════════
//  QUẢN LÝ — lưới toàn hệ thống [v19.5] (cùng khuôn .lcx với Phân lịch ca)
// ════════════════════════════════════════════════════════════════
let lhdqlMonday=null, lhdqlTuan='', lhdqlKV='', lhdqlQ='', lhdqlTT='', lhdqlData=[], lhdqlLuot=0, _lhdqlHen=0;

function moLichHDQL(){
  goToPage('lichhd-ql'); lhdqlMonday=lhdAddDays(lhdMondayOf(new Date()),7); lhdqlKV=''; lhdqlQ=''; lhdqlTT='';
  const q=document.getElementById('lhdql-q'); if(q) q.value=''; taiLichHDQL();
}
function lhdqlDoiTuan(delta){ lhdqlMonday=lhdAddDays(lhdqlMonday,delta*7); taiLichHDQL(); }
function lhdqlChonTuan(v){ lhdqlMonday=lhdMondayOf(v?new Date(v+'T12:00:00'):lhdAddDays(new Date(),7)); taiLichHDQL(); }
window.lhdqlSetKV=function(v){ lhdqlKV=v; renderLichHDQL(); };
function lhdqlTim(v){ lhdqlQ=v; clearTimeout(_lhdqlHen); _lhdqlHen=setTimeout(renderLichHDQL,140); }
function lhdqlLoc(v){ lhdqlTT=lhdqlTT===v?'':v; renderLichHDQL(); }

async function taiLichHDQL(){
  const bang=document.getElementById('lhdql-bang'); if(!bang) return;
  if(!lhdqlMonday) lhdqlMonday=lhdAddDays(lhdMondayOf(new Date()),7);
  lhdqlTuan=lhdISOWeek(lhdqlMonday); const luot=++lhdqlLuot;
  _lcxTuan('lhdql-tuan',lhdqlTuan,{doi:'lhdqlDoiTuan',chon:'lhdqlChonTuan',goc:lhdISOWeek(lhdAddDays(lhdMondayOf(new Date()),7))});
  if(bang.querySelector('.lcx')) bang.classList.add('gcx-dang-tai'); else bang.innerHTML='<div class="nsh-trong">Đang tải...</div>';
  try{
    const {data,error}=await supa.rpc('fn_lich_hd_ch_all',{p_tuan:lhdqlTuan,p_khu_vuc:null});
    if(luot!==lhdqlLuot) return;
    if(error) throw error;
    lhdqlData=Array.isArray(data)?data:[];
    lhdqlKV=_lcxDoChon('lhdql-kv',[...new Set(lhdqlData.map(r=>r.khu_vuc).filter(Boolean))].sort(_lcxSoKV).map(k=>[k,k]),'Tất cả khu vực',lhdqlKV);
    renderLichHDQL();
  }catch(e){ if(luot!==lhdqlLuot) return; bang.classList.remove('gcx-dang-tai'); document.getElementById('lhdql-so').innerHTML=''; bang.innerHTML=_lhdLoi(e.message,'taiLichHDQL()'); }
}

function renderLichHDQL(){
  const bang=document.getElementById('lhdql-bang'); if(!bang) return;
  bang.classList.remove('gcx-dang-tai');
  const ngay=_ngayTuan(lhdqlTuan).map(x=>x.ngay), q=lhdqlQ.trim().toLowerCase();
  const pv=lhdqlData.filter(r=>(!lhdqlKV||r.khu_vuc===lhdqlKV)&&(!q||((r.ten_ch||'')+' '+(r.ma_ch||'')).nsCo(q)));
  const tong=pv.map(r=>r.submitted_at?_lhdTong(r.lich,ngay):{ph:0,n:0}), ph=tong.reduce((t,x)=>t+x.ph,0), nm=tong.reduce((t,x)=>t+x.n,0), daGui=pv.filter(r=>r.submitted_at).length;
  _lcxSo('lhdql-so',[
    {ten:'Đã gửi',so:daGui,phu:'/ '+pv.length+' cửa hàng',loc:'da'},
    {ten:'Chưa gửi',so:pv.length-daGui,phu:'cửa hàng',loc:'chua',mau:pv.length-daGui?'loi':''},
    {ten:'Tổng giờ',so:ph?nsGioPhut(ph):'–',phu:'mở cửa cả tuần'},
    {ten:'TB/ngày',so:nm?nsGioPhut(ph/nm):'–',phu:'mỗi cửa hàng'}
  ],lhdqlTT,'lhdqlLoc');
  const rows=pv.filter(r=>!lhdqlTT||(lhdqlTT==='da')===!!r.submitted_at);
  if(!rows.length){ bang.innerHTML=`<div class="nsh-ds"><div class="nsh-trong">${_LCX_IC.lich}<b>Không có cửa hàng phù hợp</b>Đổi khu vực, trạng thái hoặc từ khóa tìm.</div></div>`; return; }
  const nhom={}; rows.forEach(r=>{ const k=r.khu_vuc||'(Chưa phân khu)'; (nhom[k]=nhom[k]||[]).push(r); });
  const dem=(ds,i)=>ds.filter(r=>{ const d=r.submitted_at&&_lhdNgay(r.lich,i,ngay[i]); return d&&d.gio_bd&&d.gio_kt; }).length;
  const gop=ds=>ds.reduce((t,r)=>{ const x=r.submitted_at?_lhdTong(r.lich,ngay):{ph:0,n:0}; return {ph:t.ph+x.ph,n:t.n+x.n}; },{ph:0,n:0});
  const tongO=ds=>{ const t=gop(ds); return _lcxTong(t.ph,t.n); };
  const I=[0,1,2,3,4,5,6];
  bang.innerHTML=`<div class="lcx nsq-ds hd" data-d="${_lcxNgayMo('hd',lhdqlTuan)}" onclick="_lhdqlBam(event)">${_lcxDai('hd',lhdqlTuan)}${_lcxDau(lhdqlTuan,'Cửa hàng','','Tổng giờ','TB/ngày')}${
    Object.keys(nhom).sort(_lcxSoKV).map(k=>{ const ds=nhom[k].sort((a,b)=>String(a.ten_ch||a.ma_ch).localeCompare(String(b.ten_ch||b.ma_ch),'vi')), g=ds.filter(r=>r.submitted_at).length;
      return `<div class="nsq-nhom"><div class="ten">${escHtml(k)}<small>${g}/${ds.length} đã gửi</small></div>${I.map(i=>`<div class="o d${i}">${(x=>x?x+' mở cửa':'–')(dem(ds,i))}</div>`).join('')}${tongO(ds)}</div>`+ds.map(r=>{ const t=r.submitted_at?_lhdTong(r.lich,ngay):{ph:0,n:0};
        return `<div class="nsq-dong${r.submitted_at?'':' chua'}" data-ch="${escHtml(r.ma_ch)}"><button type="button" class="ten"><span class="nsq-ten"><b>${escHtml(r.ten_ch||r.ma_ch)}</b><span>${escHtml(r.ma_ch)}${r.submitted_at?'':' · <em>Chưa gửi</em>'}</span></span></button>${I.map(i=>`<div class="o d${i}">${r.submitted_at?_lhdVien(_lhdNgay(r.lich,i,ngay[i])):'<i>–</i>'}</div>`).join('')}${_lcxTong(t.ph,t.n)}</div>`; }).join(''); }).join('')}
    <div class="lcx-tong"><div class="ten">Mở cửa theo ngày<small>${rows.length} cửa hàng</small></div>${I.map(i=>`<div class="o d${i}">${(x=>x?`<b>${x}</b><small>cửa hàng</small>`:'<b>–</b>')(dem(rows,i))}</div>`).join('')}${tongO(rows)}</div></div>`;
}
// Bấm một cửa hàng → hộp nhỏ giờ mở cửa cả tuần
function _lhdqlBam(e){
  const h=e.target.closest('.nsq-dong[data-ch]'), r=h&&lhdqlData.find(x=>x.ma_ch===h.dataset.ch); if(!r) return;
  const a=_ngayTuan(lhdqlTuan), ngay=a.map(x=>x.ngay), t=r.submitted_at?_lhdTong(r.lich,ngay):{ph:0,n:0};
  lhdqlDong();
  const n=document.createElement('div'); n.id='lhdql-hop'; n.className='nsh-nen'; n.addEventListener('click',ev=>{ if(ev.target===n) lhdqlDong(); });
  n.innerHTML=`<div class="nsh-hop lcx-hop" role="dialog" aria-modal="true" aria-label="${escHtml(r.ten_ch||r.ma_ch)}"><div class="nsh-hop-dau"><div><h3>${escHtml(r.ten_ch||r.ma_ch)}</h3><div class="nsh-muc-phu">${[r.ma_ch,r.khu_vuc].filter(Boolean).map(escHtml).join(' · ')}</div></div><button type="button" class="nsh-icon" aria-label="Đóng" onclick="lhdqlDong()">${_LCX_IC.dong}</button></div><div class="nsh-hop-than">
    <div class="lcx-hop-so"><div><span>Ngày mở cửa</span><b>${t.n}/7</b></div><div><span>Tổng giờ</span><b>${t.ph?nsGioPhut(t.ph):'–'}</b></div><div><span>TB/ngày</span><b>${t.n?nsGioPhut(t.ph/t.n):'–'}</b></div></div>
    ${r.submitted_at?a.map((d,i)=>{ const x=_lhdNgay(r.lich,i,d.ngay), m=x?lhdDurMin(x.gio_bd,x.gio_kt):0; return `<div class="lcx-hop-ngay"><div class="thu"><b>${d.dow}</b><span>${_lcxDM(d)}</span></div><div class="viec"><div class="dong">${m?_lhdVien(x):'<span class="chua">Không có giờ mở cửa</span>'}<span class="noi"></span>${m?`<b class="nsq-so">${nsGioPhut(m)}</b>`:''}</div></div></div>`; }).join(''):`<div class="nsh-trong">${_LCX_IC.lich}<b>Cửa hàng chưa gửi lịch tuần này</b></div>`}
    ${r.submitted_at?`<p class="nsh-muc-phu lcx-hop-gui">Gửi lúc ${lhdFmtDT(r.submitted_at)}</p>`:''}</div></div>`;
  document.body.appendChild(n);
}
function lhdqlDong(){ const h=document.getElementById('lhdql-hop'); if(h) h.remove(); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape') lhdqlDong(); });
