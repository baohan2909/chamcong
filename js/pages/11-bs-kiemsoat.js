// ═══════════════════════════════════════════════════════════════════════════
//  KIỂM SOÁT BỔ SUNG — Pha 2: CỔNG BIÊN BẢN ở chấm công (điểm ≤6)
//  Hook: selType('Vào ca','vao') (02-system.js) → _bscGateVaoCa.
//  Luật (Aroma): điểm ≤6 chưa nộp biên bản → chặn 30s cảnh báo → cho chấm 1 LẦN
//  ân hạn duy nhất (báo NV rõ) → lần sau chưa nộp biên bản thì CHẶN HẲN.
// ═══════════════════════════════════════════════════════════════════════════

let _bscPending = null;      // {loai, btnId} đang chờ qua cổng
let _bscCountIv = null;

// Bọc .ns18 để token màu + font 'Be Vietnam Pro' resolve (root nằm ngoài .page nên
// không tự thừa kế được — thiếu class này chữ rơi về font hệ thống).
function _bscGateRoot(){
  let r = document.getElementById('bsg-root');
  if (!r){ r = document.createElement('div'); r.id = 'bsg-root'; r.className = 'ns18'; document.body.appendChild(r); }
  return r;
}
function _bscEsc(s){ return String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }

// Cổng khi NV bấm "Vào ca"
// [v19.5] Hỏi SẴN trạng thái biên bản khi mở màn Chấm công (giữ 5 phút) → bấm "Vào ca" là chọn được ngay như 3 nút kia,
//   không phải đợi máy chủ. Chưa có sẵn thì nút vẫn sáng liền, vòng xoay nhỏ cho biết đang kiểm tra; luật cổng giữ nguyên.
let _bscSan = null;   // {ma, luc, hua}
window.bscHoiSan = function(){
  try {
    if (!SESSION || !SESSION.ma || typeof supa === 'undefined' || !supa) return null;
    if (_bscSan && _bscSan.ma === SESSION.ma && Date.now() - _bscSan.luc < 5*60e3) return _bscSan.hua;
    const s = _bscSan = { ma: SESSION.ma, luc: Date.now(), kq: null };
    s.hua = _bscHoi().then(function(d){ s.kq = d; if (d == null && _bscSan === s) _bscSan = null; return d; });
    return s.hua;
  } catch(e){ return null; }
};
function _bscCanChan(d){ return !(!d || !d.ok || d.co_dong || !d.can_bien_ban || d.da_nop_bien_ban); }
async function _bscGateVaoCa(loai, btnId){
  // có sẵn kết quả "không vướng gì" → qua ngay
  if (_bscSan && _bscSan.ma === SESSION.ma && _bscSan.kq && Date.now() - _bscSan.luc < 5*60e3 && !_bscCanChan(_bscSan.kq)){
    window._bscGateOK = true; selType(loai, btnId); return;
  }
  const nut = document.getElementById('btn-vao'), luot = window._bscLuot = (window._bscLuot||0) + 1;
  document.querySelectorAll('#page-chamcong .type-btn').forEach(function(b){ b.classList.remove('sel'); });
  state.loai = null; state.btnId = null; if (typeof updateSubmitBtn === 'function') updateSubmitBtn();
  if (nut) nut.classList.add('sel','dang-hoi');
  const san = (_bscSan && _bscSan.kq && _bscCanChan(_bscSan.kq)) ? null : window.bscHoiSan();   // đang vướng biên bản → luôn hỏi lại mới nhất
  const d = san ? await san : await _bscHoi();
  if (nut) nut.classList.remove('dang-hoi');
  if (luot !== window._bscLuot || (state.btnId && state.btnId !== 'vao')) return;   // trong lúc đợi đã chọn nút khác
  if (!_bscCanChan(d)){ window._bscGateOK = true; try{ selType(loai, btnId); }catch(e){} return; }
  if (nut) nut.classList.remove('sel');
  _bscSan = null;
  _bscPending = { loai: loai, btnId: btnId };
  if (d.grace_used) _bscShowBlock(d);      // đã dùng ân hạn, chưa nộp → chặn hẳn
  else _bscShowGrace(d);                     // ân hạn 30s
}
async function _bscHoi(){
  let d = null;
  // [v18.203] THỬ 2 LẦN × 5s (trước: 1 lần × 4s). Cache làm server nhanh, nhưng MẠNG điện thoại NV
  //   yếu hay vượt 4s → d=null → fail-OPEN → lọt cổng (NS00405 chấm được dù nợ biên bản, grace_used=false).
  //   Thử lại 1 lần + nới 5s → mạng yếu vẫn kịp nhận trạng thái; thật sự rớt mạng mới fail-open.
  for (let _try = 0; _try < 2 && (d == null); _try++){
    try {
      const r = await Promise.race([
        supa.rpc('fn_bs_trang_thai_nv', { p_ma_nv: SESSION.ma }),
        new Promise(function(res){ setTimeout(function(){ res({ data: null }); }, 5000); })
      ]);
      d = r && r.data;
    } catch(e){}
  }
  return d;   // null = lỗi/rớt mạng → cổng cho qua (không cản chấm công)
}

// Modal 30 giây ân hạn
function _bscShowGrace(d){
  const diem = (d.diem!=null)?d.diem:'—'; const owed = d.owed_tt||0;
  const root = _bscGateRoot();
  root.innerHTML =
    '<div class="bsg-ov nsh-nen"><div class="nsh-hop dyc-cong cho">'+
      '<div class="nsh-hop-than">'+
        '<div class="dyc-cong-ic">'+DYC_IC.canh+'</div>'+
        '<h3>Cảnh báo kiểm soát</h3>'+
        '<p>Điểm <b>'+diem+'/10</b> — bạn còn <b>'+owed+' lỗi</b> cần nộp <b>giải trình + biên bản giấy (có ảnh)</b>. Nộp cho từng lỗi ở mục Theo dõi phong độ.</p>'+
        '<div class="nsh-bao loi"><span>Lần này bạn được chấm công sau <b id="bsg-count">30</b> giây — <b>chỉ 1 lần duy nhất</b>. Nếu chưa nộp đủ biên bản, <b>lần chấm công sau sẽ bị chặn hoàn toàn</b>.</span></div>'+
      '</div>'+
      '<div class="nsh-hop-chan dyc-chan-doc">'+
        '<button type="button" class="nsh-nut" onclick="_bscToiTheoDoi()">Nộp giải trình + biên bản (theo từng lỗi)</button>'+
        '<button type="button" class="nsh-nut phu" id="bsg-proceed" disabled onclick="_bscQuaAnHan()">Chờ 30 giây…</button>'+
      '</div></div></div>';
  let n = 30;
  if (_bscCountIv) clearInterval(_bscCountIv);
  _bscCountIv = setInterval(function(){
    n--;
    const c = document.getElementById('bsg-count'); if (c) c.textContent = n;
    if (n <= 0){
      clearInterval(_bscCountIv); _bscCountIv = null;
      const b = document.getElementById('bsg-proceed');
      if (b){ b.disabled=false; b.textContent='Chấm công lần này (ân hạn)'; }
    }
  }, 1000);
}
// Modal chặn hẳn (đã dùng ân hạn)
function _bscShowBlock(d){
  const diem = (d.diem!=null)?d.diem:'—'; const owed = d.owed_tt||0;
  const root = _bscGateRoot();
  root.innerHTML =
    '<div class="bsg-ov nsh-nen"><div class="nsh-hop dyc-cong loi">'+
      '<div class="nsh-hop-than">'+
        '<div class="dyc-cong-ic">'+DYC_IC.cam+'</div>'+
        '<h3>Không thể chấm công</h3>'+
        '<p>Bạn đã dùng lần ân hạn nhưng còn <b>'+owed+' lỗi</b> chưa nộp giải trình + biên bản (điểm '+diem+'/10). Vui lòng nộp cho từng lỗi ở mục Theo dõi phong độ để tiếp tục chấm công — nếu không sẽ bị <b>xử lý kỷ luật</b>.</p>'+
      '</div>'+
      '<div class="nsh-hop-chan dyc-chan-doc">'+
        '<button type="button" class="nsh-nut" onclick="_bscToiTheoDoi()">Nộp giải trình + biên bản (theo từng lỗi)</button>'+
        '<button type="button" class="nsh-nut phu" onclick="_bscDongCong()">Đóng</button>'+
      '</div></div></div>';
}
function _bscDongCong(){ const r=document.getElementById('bsg-root'); if(r)r.innerHTML=''; if(_bscCountIv){clearInterval(_bscCountIv);_bscCountIv=null;} _bscPending=null; _bscbbEventKey=null; }
// [v18.93] Cổng chấm công → nộp giải trình + biên bản THEO TỪNG LỖI ở Theo dõi phong độ
//   (gắn đúng event_key, hiện dưới lỗi ở NV + admin, và vẫn tính vào cổng để hết chặn).
function _bscToiTheoDoi(){
  _bscDongCong();
  try {
    if (typeof goToPage === 'function') goToPage('theodoi');
    else if (typeof moTheoDoiPhongDo === 'function') moTheoDoiPhongDo();
  } catch(e){}
}
window._bscToiTheoDoi = _bscToiTheoDoi;

// Bấm "Chấm công lần này" sau 30s → đánh dấu grace + cho qua chấm công
async function _bscQuaAnHan(){
  try { await supa.rpc('fn_bs_dung_grace', { p_ma_nv: SESSION.ma }); } catch(e){}
  const p = _bscPending; _bscDongCong();
  if (typeof showToast==='function') showToast('Đã dùng lần ân hạn — nhớ nộp biên bản giấy, lần sau sẽ bị chặn.', 'warn');
  if (p){ window._bscGateOK = true; try{ selType(p.loai, p.btnId); }catch(e){} }
}

// ─── Nộp tường trình / biên bản (text + NHIỀU ảnh) ───
//   loai='TUONG_TRINH': ảnh tùy chọn.  loai='BIEN_BAN': BẮT BUỘC ≥1 ảnh giấy (C2).
//   Chọn được nhiều ảnh một lúc (C3).
let _bscbbAnhs = [];          // [{blob, dataUrl}]
let _bscbbLoai = 'TUONG_TRINH';
let _bscbbEventKey = null;    // [v18.88] nộp giải trình gắn ĐÚNG 1 lỗi (Theo dõi phong độ); NULL = biên bản tháng
function bsBienBanMo(eventKey){ bscbbMo('BIEN_BAN', eventKey); }   // entry point cho biên bản giấy
function bscbbMo(loai, eventKey){
  _bscbbAnhs = [];
  _bscbbEventKey = eventKey || null;
  _bscbbLoai = (loai==='BIEN_BAN') ? 'BIEN_BAN' : 'TUONG_TRINH';
  const laBB = _bscbbLoai==='BIEN_BAN';
  const tieu = laBB ? 'Nộp biên bản giấy' : 'Nộp tường trình';
  const moTa = laBB
    ? 'QLNS yêu cầu bạn nộp <b>biên bản giấy</b>. <b>Bắt buộc</b> chụp ảnh biên bản (có thể chọn nhiều ảnh).'
    : 'Mỗi điểm trừ (lỗi) cần 1 tường trình. Giải trình lỗi + cam kết cải thiện; có thể đính kèm ảnh (nhiều ảnh).';
  const nut = laBB ? 'Nộp biên bản' : 'Nộp tường trình';
  const root = _bscGateRoot();
  root.innerHTML =
    '<div class="bsg-ov nsh-nen"><div class="nsh-hop">'+
      '<div class="nsh-hop-dau"><h3>'+tieu+'</h3><button type="button" class="nsh-icon" aria-label="Đóng" onclick="_bscDongCong()">'+DYC_IC.x+'</button></div>'+
      '<div class="nsh-hop-than">'+
        '<div class="nsh-muc-phu dyc-mo">'+moTa+'</div>'+
        '<div class="nsh-truong"><textarea id="bsbb-nd" class="nsh-o" rows="4" aria-label="'+tieu+'" placeholder="'+(laBB?'Nội dung biên bản / cam kết…':'Nội dung giải trình lỗi / cam kết cải thiện…')+'"></textarea></div>'+
        '<label class="dyc-chon-anh">'+DYC_IC.anh+'<span>'+(laBB?'Chọn ảnh biên bản (bắt buộc)':'Chọn ảnh')+'</span><input type="file" accept="image/*" multiple style="display:none" onchange="bscbbChonAnh(this)"></label>'+
        '<span id="bsbb-anh-ten" class="dyc-chu-dat"></span>'+
        '<div id="bsbb-anh-grid" class="dyc-anh-luoi"></div>'+
      '</div>'+
      '<div id="bsbb-err" class="dyc-loi-chan" style="display:none"></div>'+
      '<div class="nsh-hop-chan">'+
        '<button type="button" class="nsh-nut phu" onclick="_bscDongCong()">Hủy</button>'+
        '<button type="button" class="nsh-nut" id="bsbb-gui" onclick="bscbbGui()">'+nut+'</button>'+
      '</div></div></div>';
  setTimeout(function(){ const t=document.getElementById('bsbb-nd'); if(t)t.focus(); }, 80);
}
function _bscbbRenderAnhs(){
  const g = document.getElementById('bsbb-anh-grid'); if (!g) return;
  g.innerHTML = _bscbbAnhs.map(function(a,i){
    return '<div class="dyc-anh"><img src="'+(a.dataUrl||'')+'" alt="Ảnh '+(i+1)+'"><button type="button" aria-label="Xóa ảnh" onclick="bscbbXoaAnh('+i+')">'+DYC_IC.x+'</button></div>';
  }).join('');
  const ten = document.getElementById('bsbb-anh-ten');
  if (ten) ten.textContent = _bscbbAnhs.length ? ('✓ '+_bscbbAnhs.length+' ảnh') : '';
}
function bscbbXoaAnh(i){ _bscbbAnhs.splice(i,1); _bscbbRenderAnhs(); }
async function bscbbChonAnh(inp){
  const files = Array.prototype.slice.call(inp.files||[]); if (!files.length) return;
  const ten = document.getElementById('bsbb-anh-ten'); if (ten) ten.textContent = 'Đang xử lý ảnh…';
  for (const f of files){
    try {
      let out = { blob: f, dataUrl: null };
      if (typeof muanonCompressAnh === 'function') out = await muanonCompressAnh(f);
      _bscbbAnhs.push({ blob: out.blob || f, dataUrl: out.dataUrl });
    } catch(e){ /* bỏ ảnh lỗi */ }
  }
  inp.value = '';
  _bscbbRenderAnhs();
}
async function _bscUploadAnh(blob){
  try {
    const path = 'bb/' + (SESSION.ma||'KHAC') + '_' + Date.now() + '_' + Math.floor(Math.random()*1e4) + '.jpg';
    const { error } = await supa.storage.from('bs-bien-ban').upload(path, blob, { contentType:'image/jpeg' });
    if (error) return null;
    const { data } = supa.storage.from('bs-bien-ban').getPublicUrl(path);
    return data ? data.publicUrl : null;
  } catch(e){ return null; }
}
async function bscbbGui(){
  const nd = ((document.getElementById('bsbb-nd')||{}).value || '').trim();
  const err = document.getElementById('bsbb-err');
  const show = (m)=>{ if(err){ err.textContent=m; err.style.display='block'; } };
  const laBB = _bscbbLoai==='BIEN_BAN';
  if (nd.length < 15){ show('Nội dung tối thiểu 15 ký tự.'); return; }
  if (laBB && !_bscbbAnhs.length){ show('Biên bản bắt buộc phải có ảnh biên bản giấy.'); return; }
  const btn = document.getElementById('bsbb-gui'); if (btn){ btn.disabled=true; btn.textContent='Đang nộp…'; }
  try {
    const urls = [];
    for (const a of _bscbbAnhs){ const u = await _bscUploadAnh(a.blob); if (u) urls.push(u); }
    if (laBB && !urls.length){ show('Tải ảnh thất bại — thử lại.'); if(btn){btn.disabled=false;btn.textContent='Nộp biên bản';} return; }
    const { data, error } = await supa.rpc('fn_bs_nop_bien_ban', {
      p_ma_nv: SESSION.ma, p_loai: _bscbbLoai, p_noi_dung: nd, p_anh_urls: urls, p_event_key: _bscbbEventKey });
    if (error) throw error;
    if (data && data.ok === false){ show(data.error || 'Lỗi nộp'); if(btn){btn.disabled=false;btn.textContent=laBB?'Nộp biên bản':'Nộp tường trình';} return; }
    const _evk = _bscbbEventKey;       // [v18.88] nhớ trước khi đóng để refresh đúng trang
    _bscDongCong();
    if (typeof showToast==='function') showToast(laBB?'✓ Đã nộp biên bản. QLNS sẽ xem xét.':'✓ Đã nộp tường trình. Bạn có thể chấm công. QLNS sẽ xem xét.', 'ok');
    if (_evk && typeof tddLoad==='function'){ try{ tddLoad(); }catch(e){} }   // [v18.88] refresh Theo dõi phong độ sau khi nộp giải trình cho 1 lỗi
  } catch(e){
    show((e && e.message) || 'Lỗi kết nối'); if(btn){btn.disabled=false;btn.textContent=laBB?'Nộp biên bản':'Nộp tường trình';}
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  Pha 3: TRANG "KIỂM SOÁT BỔ SUNG & KỶ LUẬT" (ADMIN + QLNS) — v18.76 dựng lại
//  Danh sách = MỌI NV điểm ≤6 (trừ ≥4) HOẶC bổ sung ≥ lần 3. Bảng ngoài đúng
//  spec: Cửa hàng | Nhân viên | Điểm | Bổ sung công | Hình thức xử lý | Trạng thái.
//  Chi tiết: mỗi LỖI 1 dòng → QLNS chọn hình thức xử lý + phản hồi; cuối cùng
//  CHỐT 1 hình thức áp ra bảng ngoài.
// ═══════════════════════════════════════════════════════════════════════════
let _bskThang = null, _bskFilter = 'all', _bskData = null, _bskBusy = false;
let _bskCurD = null, _bskFinalPick = null;
let _bskSortKey = null, _bskSortDir = 1;   // [v18.125] sắp xếp bảng: 1 = A→Z / nhỏ→lớn, -1 = Z→A / lớn→nhỏ
// mã → nhãn hình thức xử lý (+ class màu)
var BSK_HF = { NHAC_NHO:['Nhắc nhở','nn'], NHAC_NHO_BB:['Nhắc nhở bằng biên bản','bb'], KY_LUAT:['Xử lý kỷ luật','kl'] };
var BSK_HF_LIST = [['NHAC_NHO','Nhắc nhở'],['NHAC_NHO_BB','Nhắc nhở + biên bản'],['KY_LUAT','Xử lý kỷ luật']];
function _bskCoQuyen(){ if(!SESSION||!SESSION.ma) return false; var r=String(SESSION.vaiTro||'').toUpperCase(); return r==='ADMIN'||r==='QLNS'||SESSION.ma==='NS00490'; }
function _bskThangDefault(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }

function bskInitPage(){
  var root=document.getElementById('bsk-root'); if(!root) return;
  if(!_bskCoQuyen()){ root.innerHTML='<div class="nsh-the nsh-trong">Chức năng dành cho Quản trị &amp; QLNS.</div>'; return; }
  if(!_bskThang) _bskThang=_bskThangDefault();
  root.innerHTML=
    '<div class="nsh-loc bsk-loc">'+
      '<input type="month" class="nsh-o" id="bsk-thang" aria-label="Tháng" value="'+_bskThang+'" onchange="bskDoiThang(this.value)">'+
      '<button type="button" class="nsh-nut phu" onclick="bskReload()">'+DYC_IC.tai+'Làm mới</button>'+
      '<select class="nsh-o full bsk-chi-dt" id="bsk-sap" aria-label="Sắp xếp" onchange="bskSapDT(this.value)"><option value="">Thứ tự mặc định</option><option value="diem:1">Điểm nhỏ → lớn</option><option value="diem:-1">Điểm lớn → nhỏ</option><option value="so_lan_bs:-1">Bổ sung công nhiều → ít</option><option value="ten_ch:1">Cửa hàng A → Z</option><option value="ten_nv:1">Nhân viên A → Z</option></select>'+
    '</div>'+
    '<div id="bsk-tq" class="nsh-so-luoi bsk-so"></div>'+
    '<div id="bsk-filter" class="nsh-chips"></div>'+
    '<div id="bsk-list"></div>';
  bskReload();
}
function bskDoiThang(v){ _bskThang=v||_bskThangDefault(); bskReload(); }
async function bskReload(){
  if(_bskBusy) return; _bskBusy=true;
  var list=document.getElementById('bsk-list'); if(list){ if(list.querySelector('.nsh-ds')) list.classList.add('dyc-cho-tai'); else list.innerHTML='<div class="nsh-the nsh-trong">Đang tải…</div>'; }
  try{
    var r=await supa.rpc('fn_bs_ks_list',{p_ma_admin:SESSION.ma,p_thang:_bskThang,p_trang_thai:null});
    var d=r.data||{};
    if(list)list.classList.remove('dyc-cho-tai');
    if(d.ok===false){ if(list)list.innerHTML='<div class="nsh-the nsh-trong">'+_bscEsc(d.error||'Không có quyền')+'</div>'; _bskBusy=false; return; }
    _bskData=d; _bskRenderTQ(d.tong_quan||{}); _bskRenderFilter(); _bskRenderList();
  }catch(e){ if(list){ list.classList.remove('dyc-cho-tai'); list.innerHTML='<div class="nsh-the nsh-trong">Lỗi tải: '+_bscEsc((e&&e.message)||'')+'</div>'; } }
  _bskBusy=false;
}
function _bskTile(n,l,c){ return '<div class="nsh-so '+c+'"><span>'+l+'</span><b>'+n+'</b></div>'; }
function _bskRenderTQ(t){ var el=document.getElementById('bsk-tq'); if(!el)return;
  el.innerHTML=_bskTile(t.so_nv||0,'NV có lỗi','')
    +_bskTile(t.cho_xu_ly||0,'Chờ xử lý','cho')
    +_bskTile(t.da_xu_ly||0,'Đã xử lý','dat')
    +_bskTile((t.nhac_nho||0)+(t.nhac_nho_bb||0),'Nhắc nhở','')
    +_bskTile(t.ky_luat||0,'Kỷ luật','loi'); }
function _bskRenderFilter(){ var el=document.getElementById('bsk-filter'); if(!el)return;
  var chips=[['all','Tất cả'],['CHO_XU_LY','Chờ xử lý'],['DA_XU_LY','Đã xử lý']];
  el.innerHTML=chips.map(function(c){
    return '<button type="button" class="nsh-chip '+(_bskFilter===c[0]?'on':'')+'" onclick="bskLoc(\''+c[0]+'\')">'+c[1]+'</button>';
  }).join(''); }
function bskLoc(f){ _bskFilter=f; _bskRenderFilter(); _bskRenderList(); }
function _bskChip(tt){ var m={CHO_XU_LY:['cho','Chờ xử lý'],DA_XU_LY:['dat','Đã xử lý'],KY_LUAT:['loi','Kỷ luật'],DA_DUYET:['dat','Đã duyệt'],DA_NOP:['cho','Chờ xử lý'],MIEN:['mo','Miễn']}[tt]||['mo',tt];
  return '<span class="nsh-nhan-tt '+m[0]+'">'+_bscEsc(m[1])+'</span>'; }
// Màu điểm theo ngưỡng luật: ≤5 đỏ · 6 vàng · ≥7 xanh
function _bskDiemLop(v){ return (v!=null&&v<=5)?'loi':(v!=null&&v<=6)?'cho':'dat'; }
function _bskHFLabel(hf){ return hf&&BSK_HF[hf] ? '<span class="bsk-hf-chu '+BSK_HF[hf][1]+'">'+BSK_HF[hf][0]+'</span>' : '<span class="bsk-hf-chu">—</span>'; }
// [v19] Điện thoại xem dạng danh sách → chọn cách sắp xếp bằng ô chọn
function bskSapDT(v){ var p=String(v||'').split(':'); _bskSortKey=p[0]||null; _bskSortDir=Number(p[1])||1; _bskRenderList(); }
// [v18.125] Bấm tiêu đề cột → sắp xếp; bấm lại cột đó → đảo chiều A→Z / Z→A
function bskSort(key){
  if(!key) return;
  if(_bskSortKey===key){ _bskSortDir=-_bskSortDir; } else { _bskSortKey=key; _bskSortDir=1; }
  _bskRenderList();
}
function _bskRenderList(){
  var el=document.getElementById('bsk-list'); if(!el||!_bskData)return;
  var ds=(_bskData.ds||[]).filter(function(x){ return _bskFilter==='all' || x.trang_thai===_bskFilter; });
  if(!ds.length){ el.innerHTML='<div class="nsh-the nsh-trong">'+DYC_IC.don+'Không có nhân viên '+(_bskFilter==='all'?'':'khớp lọc')+' trong tháng.</div>'; return; }
  // [v18.125] sắp xếp theo cột đang chọn (số: Điểm/Bổ sung công so numeric; còn lại so chuỗi tiếng Việt)
  if(_bskSortKey){
    var k=_bskSortKey, dir=_bskSortDir, numK={diem:1,so_lan_bs:1};
    ds=ds.slice().sort(function(a,b){
      var va=a[k], vb=b[k];
      if(numK[k]){ va=(va==null?-Infinity:Number(va)); vb=(vb==null?-Infinity:Number(vb)); return (va-vb)*dir; }
      return String(va==null?'':va).localeCompare(String(vb==null?'':vb),'vi',{numeric:true,sensitivity:'base'})*dir;
    });
  }
  var rows=ds.map(function(x){
    return '<tr onclick="bskOpenNV(\''+_bscEsc(x.ma_nv)+'\')">'+
      '<td class="trai">'+_bscEsc(x.ten_ch||'—')+'</td>'+
      '<td class="trai"><b>'+_bscEsc(x.ten_nv||x.ma_nv)+'</b><small>'+_bscEsc(x.ma_nv)+'</small></td>'+
      '<td><b class="bsk-diem '+_bskDiemLop(x.diem)+'">'+(x.diem!=null?x.diem:'—')+'</b></td>'+
      '<td>'+(x.so_lan_bs||0)+'</td>'+
      '<td>'+_bskHFLabel(x.hinh_thuc)+'</td>'+
      '<td>'+_bskChip(x.trang_thai)+'</td></tr>';
  }).join('');
  var dong=ds.map(function(x){
    return '<button type="button" class="nsh-dong" onclick="bskOpenNV(\''+_bscEsc(x.ma_nv)+'\')">'+
      '<span class="bsk-o-diem '+_bskDiemLop(x.diem)+'"><b>'+(x.diem!=null?x.diem:'—')+'</b><small>điểm</small></span>'+
      '<span class="nsh-dong-chu"><b>'+_bscEsc(x.ten_nv||x.ma_nv)+'</b><span>'+_bscEsc(x.ma_nv)+' · '+_bscEsc(x.ten_ch||'—')+'</span>'+
      '<span>Bổ sung công '+(x.so_lan_bs||0)+(x.hinh_thuc&&BSK_HF[x.hinh_thuc]?' · '+BSK_HF[x.hinh_thuc][0]:'')+'</span></span>'+
      _bskChip(x.trang_thai)+'</button>';
  }).join('');
  var heads=[['Cửa hàng','trai','ten_ch'],['Nhân viên','trai','ten_nv'],['Điểm','','diem'],['Bổ sung công','','so_lan_bs'],['Hình thức xử lý','','hinh_thuc'],['Trạng thái','','trang_thai']];
  el.innerHTML='<div class="nsh-ds bsk-chi-dt">'+dong+'</div><div class="nsh-bang-khung bsk-chi-pc"><table class="nsh-bang bsk-bang">'+
    '<thead><tr>'+heads.map(function(h){
      var ar=(_bskSortKey===h[2])?nsIc(_bskSortDir>0?'len':'xuong'):'';
      return '<th class="'+h[1]+'" onclick="bskSort(\''+h[2]+'\')" title="Bấm để sắp xếp">'+h[0]+ar+'</th>';
    }).join('')+'</tr></thead>'+
    '<tbody>'+rows+'</tbody></table></div>';
}
// ─── Chi tiết NV (PORTAL ra body, xem note v18.73/74) ───
function _bskModalRoot(){
  var r=document.getElementById('bsk-modal-root');
  if(!r){ r=document.createElement('div'); r.id='bsk-modal-root'; r.className='ns18'; document.body.appendChild(r); }
  return r;
}
function _bskKeyEsc(e){ if(e.key==='Escape') bskCloseNV(); }
function _bskDauHop(ten,phu){ return '<div class="nsh-hop-dau"><div><h3>'+ten+'</h3>'+(phu?'<div class="nsh-muc-phu">'+phu+'</div>':'')+'</div><button type="button" class="nsh-icon" aria-label="Đóng" onclick="bskCloseNV()">'+DYC_IC.x+'</button></div>'; }
let _bskMoLuot=0;   // [v19] đóng hộp / mở người khác khi đang tải → bỏ kết quả cũ
async function bskOpenNV(maNV){
  var luot=++_bskMoLuot;
  var ov=_bskModalRoot();
  ov.innerHTML='<div class="nsh-nen" onclick="if(event.target===this)bskCloseNV()"><div class="nsh-hop rong bsk-hop">'+_bskDauHop(_bscEsc(maNV),'')+'<div class="nsh-hop-than"><div class="nsh-trong">Đang tải hồ sơ…</div></div></div></div>';
  document.addEventListener('keydown',_bskKeyEsc);
  try{
    var r=await supa.rpc('fn_bs_ks_detail',{p_ma_admin:SESSION.ma,p_ma_nv:maNV,p_thang:_bskThang});
    if(luot!==_bskMoLuot) return;
    // [v18.124] RPC lỗi/timeout → supabase trả {data:null,error} (KHÔNG ném exception). Phải bắt r.error;
    //   nếu bỏ qua sẽ render rỗng "—/0 lỗi/Không còn lỗi" gây HIỂU NHẦM NV sạch lỗi → dễ chốt xử lý nhầm.
    if(r.error || !r.data){ _bskRenderLoi(maNV, (r.error&&r.error.message)||''); return; }
    var d=r.data||{};
    if(d.ok===false){ bskCloseNV(); if(typeof showToast==='function')showToast(d.error||'Lỗi','warn'); return; }
    _bskCurD=d; _bskFinalPick=(d.chot&&d.chot.hinh_thuc)||null; d._finalNote=(d.chot&&d.chot.phan_hoi)||'';
    _bskRenderDetail();
  }catch(e){ if(luot===_bskMoLuot) _bskRenderLoi(maNV, (e&&e.message)||''); }
}
// [v18.124] Màn lỗi tải hồ sơ (thay vì vẽ modal rỗng) — có nút Thử lại
function _bskRenderLoi(maNV, msg){
  var ov=document.getElementById('bsk-modal-root'); if(!ov) return;
  var to=/57014|timeout|canceling statement|quá tải/i.test(msg||'');
  ov.innerHTML='<div class="nsh-nen" onclick="if(event.target===this)bskCloseNV()"><div class="nsh-hop">'+_bskDauHop('Không tải được hồ sơ lỗi','')+
    '<div class="nsh-hop-than"><div class="nsh-trong">'+DYC_IC.canh+(to?'Máy chủ quá tải (hết thời gian chờ). Đây không phải nhân viên sạch lỗi — vui lòng bấm Thử lại.':'Có lỗi khi tải hồ sơ. Vui lòng thử lại.')+'</div></div>'+
    '<div class="nsh-hop-chan"><button type="button" class="nsh-nut" onclick="bskOpenNV(\''+_bscEsc(maNV)+'\')">Thử lại</button></div></div></div>';
}
function bskCloseNV(){
  _bskMoLuot++;
  var ov=document.getElementById('bsk-modal-root'); if(ov)ov.innerHTML='';
  document.removeEventListener('keydown',_bskKeyEsc);
  _bskCurD=null; _bskFinalPick=null;
}
// Đọc các ô phản hồi (lỗi + chốt) vào _bskCurD trước khi render lại (khỏi mất chữ đang gõ)
function _bskSyncNotes(){
  if(!_bskCurD) return;
  document.querySelectorAll('#bsk-modal-root .bsk-ev-note').forEach(function(inp){
    var k=inp.getAttribute('data-key');
    (_bskCurD.su_kien||[]).forEach(function(e){ if(e.event_key===k) e.phan_hoi=inp.value; });
  });
  var fn=document.getElementById('bsk-final-note'); if(fn) _bskCurD._finalNote=fn.value;
}
// [v18.87] Mặc định 'Nhắc nhở' theo LẦN: bổ sung ca lần 1-2 → NN; lỗi khác → NN. Cờ per-lỗi 'mac_dinh_nn' từ RPC.
function _bskEvPills(e){
  var dnn = (!e.hinh_thuc && !e.da_mien && !!e.mac_dinh_nn);
  var lbl = (e.loai==='BO_SUNG') ? ('Mặc định: Nhắc nhở (bổ sung ca lần '+(e.bs_lan||'')+')') : 'Mặc định: Nhắc nhở';
  return '<div class="bsk-chon">'+BSK_HF_LIST.map(function(hf){
    var on=((e.hinh_thuc===hf[0]) || (dnn && hf[0]==='NHAC_NHO'))?(' on '+BSK_HF[hf[0]][1]):'';
    return '<button type="button" class="bsk-vien'+on+'" onclick="bskSetEvent(\''+_bscEsc(e.event_key)+'\',\''+hf[0]+'\')">'+hf[1]+'</button>';
  }).join('')+'</div>'+(dnn?'<div class="nsh-muc-phu">'+lbl+'</div>':'');
}
// [v18.88] Giải trình/biên bản gắn ĐÚNG 1 lỗi (admin xem, chỉ đọc). Chỉ hiện ở lỗi cần giải trình.
function _bskEvGiaiTrinh(e){
  var gt = e.giai_trinh || [];
  // [v18.93] ĐÃ nộp → luôn hiện (kể cả lỗi Nhắc nhở); chưa nộp → chỉ hiện "chưa nộp" với lỗi Chờ
  if(!gt.length && !e.can_giai_trinh) return '';
  var head = '<div class="nsh-nhan bsk-gt-nhan">Giải trình / biên bản NV'+(gt.length?'':' — <span class="dyc-sao">chưa nộp</span>')+'</div>';
  var body = gt.map(function(b){
    var anhs=(b.anh_urls&&b.anh_urls.length)?b.anh_urls:(b.anh_url?[b.anh_url]:[]);
    return '<div class="bsk-bb"><div class="bsk-bb-dau"><b>'+'Biên bản'+'</b><span>'+_bscEsc(b.khi||'')+'</span></div>'+
      '<div class="bsk-bb-chu">'+_bscEsc(b.noi_dung||'')+'</div>'+
      (anhs.length?'<div class="dyc-anh-luoi">'+anhs.map(function(u){return '<a class="dyc-anh" href="'+_bscEsc(u)+'" target="_blank" rel="noopener"><img src="'+_bscEsc(u)+'" alt="Ảnh"></a>';}).join('')+'</div>':'')+
      '</div>';
  }).join('');
  return head + body;
}
function _bskFinalPills(){
  return '<div class="bsk-chon">'+BSK_HF_LIST.map(function(hf){
    var on=(_bskFinalPick===hf[0])?(' on '+BSK_HF[hf[0]][1]):'';
    return '<button type="button" class="bsk-vien'+on+'" onclick="bskChotPick(\''+hf[0]+'\')">'+hf[1]+'</button>';
  }).join('')+'</div>';
}
function _bskRenderDetail(){
  var ov=document.getElementById('bsk-modal-root'); var d=_bskCurD; if(!ov||!d)return;
  var thanCu=ov.querySelector('.nsh-hop-than'), cuon=thanCu?thanCu.scrollTop:0;   // [v19] chọn hình thức → vẽ lại nhưng giữ chỗ đang xem
  var LOAI={TUONG_TRINH:'Tường trình',BIEN_BAN:'Biên bản',KY_LUAT:'Kỷ luật'};
  var LOAI_SK={QUEN_RA:'Quên ra ca',QUEN_VAO:'Quên vào ca',THIEU_LICH:'Thiếu lịch ca',THIEU_ANH:'Thiếu ảnh nón',THIEU_BANGIAO:'Thiếu bàn giao',BO_SUNG:'Bổ sung ca'};
  var h='<div class="nsh-nen" onclick="if(event.target===this)bskCloseNV()"><div class="nsh-hop rong bsk-hop">'+
    _bskDauHop(_bscEsc(d.ten_nv||d.ma_nv), _bscEsc(d.ma_nv)+' · Tháng '+_bscEsc(String(d.thang||'').split('-').reverse().join('/')))+
    '<div class="nsh-hop-than">'+
      '<div class="dyc-hai-so">'+
        '<div class="'+_bskDiemLop(d.diem)+'"><b>'+(d.diem!=null?d.diem:'—')+'<small>/10</small></b><span>Điểm</span></div>'+
        '<div><b>'+(d.so_lan_bs||0)+'</b><span>Bổ sung công</span></div>'+
        '<div><b>'+(d.so_loi||0)+'</b><span>Số lỗi</span></div>'+
      '</div>';
  // ── mỗi lỗi 1 dòng + hình thức xử lý + phản hồi ──
  var sk=d.su_kien||[];
  var conLoi=sk.filter(function(e){return !e.da_mien;});
  h+='<div class="bsk-sec"><div class="nsh-muc-ten">Sự kiện trừ điểm — xử lý từng lỗi ('+conLoi.length+')</div>';
  if(!conLoi.length){ h+='<div class="nsh-muc-phu">Không còn lỗi cần xử lý.</div>'; }
  sk.forEach(function(e){
    if(e.da_mien){
      h+='<div class="bsk-ev mien"><div class="bsk-ev-dau"><b>'+_bscEsc(LOAI_SK[e.loai]||e.loai)+'</b>'+
        '<span>'+_bscEsc(e.ngay||'')+'</span><span class="nsh-nhan-tt mo">đã miễn</span></div>'+
        '<div class="bsk-ev-mo">'+_bscEsc(e.mo_ta||'')+'</div></div>';
      return;
    }
    h+='<div class="bsk-ev"><div class="bsk-ev-dau"><b>'+_bscEsc(LOAI_SK[e.loai]||e.loai)+((e.loai==='BO_SUNG'&&e.bs_lan)?(' · Lần '+e.bs_lan):'')+'</b>'+
      '<span>'+_bscEsc(e.ngay||'')+'</span></div>'+
      '<div class="bsk-ev-mo">'+_bscEsc(e.mo_ta||'')+'</div>'+
      _bskEvPills(e)+
      _bskEvGiaiTrinh(e)+
      '<input class="nsh-o bsk-ev-note" data-key="'+_bscEsc(e.event_key)+'" placeholder="Phản hồi cho nhân viên (nếu có)…" value="'+_bscEsc(e.phan_hoi||'')+'" onchange="bskEventNote(\''+_bscEsc(e.event_key)+'\',this)">'+
      '</div>';
  });
  h+='</div>';
  // ── hình thức xử lý CUỐI (áp ra bảng ngoài) ──
  h+='<div class="bsk-sec"><div class="nsh-muc-ten">Hình thức xử lý cuối cùng</div>'+
    '<div class="nsh-muc-phu">Chọn 1 hình thức áp cho nhân viên này (hiện ở bảng ngoài + gửi thông báo cho NV).</div>'+
    _bskFinalPills()+
    '<textarea id="bsk-final-note" class="nsh-o" rows="2" placeholder="Ghi chú/phản hồi chung cho nhân viên…">'+_bscEsc(d._finalNote||'')+'</textarea>'+
    (d.chot&&d.chot.khi?'<div class="nsh-muc-phu bsk-da-chot">Đã chốt: '+_bskHFLabel(d.chot.hinh_thuc)+' · '+_bscEsc(d.chot.nguoi_xu_ly||'')+' · '+_bscEsc(d.chot.khi)+'</div>':'')+
  '</div>';
  // ── tường trình / biên bản NV đã nộp ──
  var bb=d.bien_ban||[];
  h+='<div class="bsk-sec"><div class="nsh-muc-ten">Tường trình · Biên bản NV đã nộp ('+bb.length+')</div>';
  if(!bb.length){ h+='<div class="nsh-muc-phu">Chưa nộp tường trình/biên bản nào.</div>'; }
  bb.forEach(function(b){
    var anhs=(b.anh_urls&&b.anh_urls.length)?b.anh_urls:(b.anh_url?[b.anh_url]:[]);
    h+='<div class="bsk-bb"><div class="bsk-bb-dau"><b>'+_bscEsc(LOAI[b.loai]||b.loai)+'</b><span>'+_bscEsc(b.khi||'')+'</span></div>'+
      '<div class="bsk-bb-chu">'+_bscEsc(b.noi_dung||'')+'</div>'+
      (anhs.length?'<div class="dyc-anh-luoi">'+anhs.map(function(u){return '<a class="dyc-anh" href="'+_bscEsc(u)+'" target="_blank" rel="noopener"><img src="'+_bscEsc(u)+'" alt="Ảnh"></a>';}).join('')+'</div>':'')+
      '</div>';
  });
  h+='</div></div>'+
    '<div class="nsh-hop-chan">'+
      (d.chot&&d.chot.hinh_thuc?'<button type="button" class="nsh-nut phu" onclick="bskBoChot()">Bỏ chốt</button>':'')+
      '<button type="button" class="nsh-nut" onclick="bskChot()">'+DYC_IC.tick+'Chốt xử lý</button>'+
    '</div></div></div>';
  ov.innerHTML=h;
  var than=ov.querySelector('.nsh-hop-than'); if(than) than.scrollTop=cuon;
}
// QLNS chọn hình thức xử lý cho 1 lỗi (bấm lại = bỏ chọn)
async function bskSetEvent(eventKey, code){
  if(!_bskCurD) return; _bskSyncNotes();
  var ev=(_bskCurD.su_kien||[]).find(function(e){return e.event_key===eventKey;}); if(!ev) return;
  var moi=(ev.hinh_thuc===code)?'':code;   // bấm lại hình thức đang chọn → bỏ
  ev.hinh_thuc=moi||null;
  _bskRenderDetail();
  try{
    await supa.rpc('fn_bs_ks_xl_event',{p_ma_admin:SESSION.ma,p_ma_nv:_bskCurD.ma_nv,p_thang:_bskCurD.thang,p_event_key:eventKey,p_hinh_thuc:moi,p_phan_hoi:ev.phan_hoi||null});
  }catch(e){ if(typeof showToast==='function')showToast('Lỗi lưu','warn'); }
}
// Lưu phản hồi 1 lỗi (khi rời ô) — chỉ lưu nếu lỗi đã có hình thức
async function bskEventNote(eventKey, inp){
  if(!_bskCurD) return;
  var ev=(_bskCurD.su_kien||[]).find(function(e){return e.event_key===eventKey;}); if(!ev) return;
  ev.phan_hoi=inp.value;
  if(!ev.hinh_thuc) return;   // chưa chọn hình thức → chưa lưu (sẽ lưu khi chọn)
  try{
    await supa.rpc('fn_bs_ks_xl_event',{p_ma_admin:SESSION.ma,p_ma_nv:_bskCurD.ma_nv,p_thang:_bskCurD.thang,p_event_key:eventKey,p_hinh_thuc:ev.hinh_thuc,p_phan_hoi:ev.phan_hoi||null});
  }catch(e){}
}
function bskChotPick(code){ _bskSyncNotes(); _bskFinalPick=(_bskFinalPick===code)?null:code; _bskRenderDetail(); }
async function bskChot(){
  if(!_bskCurD) return; _bskSyncNotes();
  if(!_bskFinalPick){ if(typeof showToast==='function')showToast('Chọn hình thức xử lý trước','warn'); return; }
  try{
    var r=await supa.rpc('fn_bs_ks_chot',{p_ma_admin:SESSION.ma,p_ma_nv:_bskCurD.ma_nv,p_thang:_bskCurD.thang,p_hinh_thuc:_bskFinalPick,p_phan_hoi:_bskCurD._finalNote||null});
    if(r.data&&r.data.ok){ if(typeof showToast==='function')showToast('✓ Đã chốt xử lý — đã gửi thông báo NV','ok'); bskCloseNV(); bskReload(); }
    else if(typeof showToast==='function')showToast((r.data&&r.data.error)||'Lỗi','warn');
  }catch(e){ if(typeof showToast==='function')showToast('Lỗi kết nối','warn'); }
}
async function bskBoChot(){
  if(!_bskCurD) return;
  try{
    var r=await supa.rpc('fn_bs_ks_chot',{p_ma_admin:SESSION.ma,p_ma_nv:_bskCurD.ma_nv,p_thang:_bskCurD.thang,p_hinh_thuc:'',p_phan_hoi:null});
    if(r.data&&r.data.ok){ if(typeof showToast==='function')showToast('Đã bỏ chốt','ok'); bskCloseNV(); bskReload(); }
  }catch(e){ if(typeof showToast==='function')showToast('Lỗi kết nối','warn'); }
}

/* Globals */
window.bskInitPage=bskInitPage; window.bskReload=bskReload; window.bskDoiThang=bskDoiThang;
window.bskLoc=bskLoc; window.bskOpenNV=bskOpenNV; window.bskCloseNV=bskCloseNV;
window.bskSapDT=bskSapDT; window.bskSort=bskSort;   // [v18.125] sắp xếp bảng khi bấm tiêu đề
window.bskSetEvent=bskSetEvent; window.bskEventNote=bskEventNote;
window.bskChotPick=bskChotPick; window.bskChot=bskChot; window.bskBoChot=bskBoChot;
window._bscGateVaoCa = _bscGateVaoCa;
window._bscQuaAnHan = _bscQuaAnHan;
window._bscDongCong = _bscDongCong;
window.bscbbMo = bscbbMo;
window.bsBienBanMo = bsBienBanMo;
window.bscbbChonAnh = bscbbChonAnh;
window.bscbbXoaAnh = bscbbXoaAnh;
window.bscbbGui = bscbbGui;
