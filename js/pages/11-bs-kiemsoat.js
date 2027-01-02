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
//  Pha 3: TRANG "KIỂM SOÁT BỔ SUNG & KỶ LUẬT" (ADMIN + QLNS) — [v19.5] bảng quản trị + ngăn hồ sơ bên phải
//  Danh sách = MỌI NV điểm ≤6 (trừ ≥4) HOẶC bổ sung ≥ lần 3.
//  Hồ sơ: mỗi LỖI 1 mục (giải trình + ảnh → hình thức xử lý → phản hồi); chân ngăn: CHỐT 1 hình thức áp ra bảng.
// ═══════════════════════════════════════════════════════════════════════════
let _bskThang = null, _bskFilter = 'all', _bskData = null, _bskLuot = 0;
let _bskQ = '', _bskKv = '', _bskHen = null, _bskDs = [];   // _bskDs: đúng thứ tự đang hiện → nút người trước / người sau
let _bskCurD = null, _bskFinalPick = null, _bskAnh = [];
let _bskSortKey = null, _bskSortDir = 1;   // [v18.125] null = việc cần xử lý trước · 1 = A→Z / nhỏ→lớn, -1 = ngược lại
// mã → nhãn hình thức xử lý (+ class màu)
var BSK_HF = { NHAC_NHO:['Nhắc nhở','nn'], NHAC_NHO_BB:['Nhắc nhở bằng biên bản','bb'], KY_LUAT:['Xử lý kỷ luật','kl'] };
var BSK_HF_LIST = [['NHAC_NHO','Nhắc nhở'],['NHAC_NHO_BB','Nhắc nhở + biên bản'],['KY_LUAT','Xử lý kỷ luật']];
var BSK_LOC = { CHO_XU_LY:'chờ xử lý', DA_XU_LY:'đã xử lý', NHAC_NHO:'nhắc nhở', NHAC_NHO_BB:'nhắc nhở bằng biên bản', KY_LUAT:'kỷ luật' };
function _bskCoQuyen(){ if(!SESSION||!SESSION.ma) return false; var r=String(SESSION.vaiTro||'').toUpperCase(); return r==='ADMIN'||r==='QLNS'||SESSION.ma==='NS00490'; }
function _bskThangDefault(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function _bskThangChu(t){ return 'Tháng '+String(t||'').split('-').reverse().join('/'); }
const _bskQuaTai=function(m){ return /57014|timeout|canceling statement|quá tải/i.test(m||''); };
function _bskBao(chu,loai){ if(typeof showToast==='function') showToast(chu,loai||'warn'); }

function bskInitPage(){
  var root=document.getElementById('bsk-root'); if(!root) return;
  if(!_bskCoQuyen()){ root.innerHTML='<div class="nsh-the nsh-trong">Chức năng dành cho Quản trị &amp; QLNS.</div>'; return; }
  if(!_bskThang) _bskThang=_bskThangDefault();
  _bskQ=''; _bskKv='';
  root.innerHTML=
    '<div class="nsq-cu bsk-cu">'+
      '<div class="bsk-thang"><button type="button" aria-label="Tháng trước" onclick="bskDoiThang(-1)">'+nsIc('lui')+'</button>'+
        '<label><span id="bsk-thang-chu"></span><input type="month" id="bsk-thang" aria-label="Chọn tháng" onclick="try{this.showPicker()}catch(e){}" onchange="bskDoiThang(this.value)"></label>'+
        '<button type="button" aria-label="Tháng sau" id="bsk-thang-sau" onclick="bskDoiThang(1)">'+nsIc('toi')+'</button></div>'+
      '<input type="search" class="nsh-o tim" id="bsk-tim" aria-label="Tìm nhân viên, cửa hàng" placeholder="Tên, cửa hàng" autocomplete="off" oninput="bskTim(this.value)">'+
      '<select class="nsh-o" id="bsk-kv" aria-label="Khu vực" onchange="bskLocKv(this.value)"><option value="">Tất cả khu vực</option></select>'+
      '<select class="nsh-o" id="bsk-sap" aria-label="Sắp xếp" onchange="bskSapDT(this.value)"><option value="">Cần xử lý trước</option><option value="diem:1">Điểm nhỏ → lớn</option><option value="so_loi:-1">Lỗi nhiều → ít</option><option value="so_lan_bs:-1">Bổ sung công nhiều → ít</option><option value="ten_ch:1">Cửa hàng A → Z</option><option value="ten_nv:1">Nhân viên A → Z</option></select>'+
      '<span class="nsq-dem day" id="bsk-dem"></span>'+
    '</div>'+
    '<div id="bsk-tq" class="nsq-so-dai bsk-dai"></div>'+
    '<div id="bsk-list"></div>';
  _bskVeThang(); bskReload();
}
function _bskVeThang(){
  var c=document.getElementById('bsk-thang-chu'), i=document.getElementById('bsk-thang'), s=document.getElementById('bsk-thang-sau');
  if(c) c.textContent=_bskThangChu(_bskThang); if(i) i.value=_bskThang; if(s) s.disabled=_bskThang>=_bskThangDefault();
}
// v: 'YYYY-MM' từ ô chọn tháng, hoặc -1 / 1 từ hai mũi tên
function bskDoiThang(v){
  if(v===1||v===-1){ var p=_bskThang.split('-').map(Number), d=new Date(p[0],p[1]-1+v,1); v=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
  v=v||_bskThangDefault(); if(v>_bskThangDefault()) v=_bskThangDefault();
  _bskThang=v; _bskVeThang(); bskReload();
}
async function bskReload(){
  var list=document.getElementById('bsk-list'); if(!list) return;
  var luot=++_bskLuot;   // [v19.5] đổi tháng khi đang tải → bỏ kết quả cũ (trước đây lần bấm sau bị bỏ qua, màn hiện sai tháng)
  if(list.querySelector('.nsq-ds')) list.classList.add('dyc-cho-tai');
  else { list.innerHTML='<div class="nsq-ds bsk-cho">'+'<div class="nsh-cho" style="height:30px"></div>'.repeat(8)+'</div>'; document.getElementById('bsk-tq').innerHTML='<div><span>Đang tải</span><b>…</b><small>&nbsp;</small></div>'; }
  var loi=function(chu){ list.classList.remove('dyc-cho-tai'); list.innerHTML=nsLoiHtml(_bskQuaTai(chu)?'Máy chủ quá tải, vui lòng bấm Thử lại.':chu,'bskReload()'); document.getElementById('bsk-tq').innerHTML=''; document.getElementById('bsk-dem').textContent=''; };
  try{
    var r=await supa.rpc('fn_bs_ks_list',{p_ma_admin:SESSION.ma,p_thang:_bskThang,p_trang_thai:null});
    if(luot!==_bskLuot||!document.getElementById('bsk-tq')) return;
    // [v19.5] máy chủ quá tải trả lỗi mà không ném → trước đây hiện "0 nhân viên có lỗi", dễ hiểu nhầm là tháng sạch lỗi
    if(r.error||!r.data){ _bskData=null; loi((r.error&&r.error.message)||''); return; }
    if(r.data.ok===false){ _bskData=null; loi(r.data.error||'Không có quyền'); return; }
    list.classList.remove('dyc-cho-tai');
    _bskData=r.data;
    var kv=document.getElementById('bsk-kv'), co=[...new Set((_bskData.ds||[]).map(function(x){return x.khu_vuc;}).filter(Boolean))].sort(function(a,b){return a.localeCompare(b,'vi');});
    if(co.indexOf(_bskKv)<0) _bskKv='';
    kv.innerHTML='<option value="">Tất cả khu vực</option>'+co.map(function(k){ return '<option value="'+_bscEsc(k)+'"'+(k===_bskKv?' selected':'')+'>'+_bscEsc(k.replace(/^Khu vực /,''))+'</option>'; }).join('');
    _bskRenderTQ(); _bskRenderList();
  }catch(e){ if(luot===_bskLuot) loi((e&&e.message)||''); }
}
// Dải số = bộ lọc: số đếm theo đúng khu vực + ô tìm đang chọn
function _bskTrongPhamVi(){
  return ((_bskData&&_bskData.ds)||[]).filter(function(x){ return (!_bskKv||x.khu_vuc===_bskKv)&&(!_bskQ||[x.ten_nv,x.ma_nv,x.ten_ch].some(function(s){ return String(s||'').nsCo(_bskQ); })); });
}
function _bskKhop(x,f){ return f==='all'||x.trang_thai===f||x.hinh_thuc===f; }
function _bskRenderTQ(){
  var el=document.getElementById('bsk-tq'); if(!el) return;
  var ds=_bskTrongPhamVi(), sn=nsSoNgayThang(_bskThang), loi=ds.reduce(function(s,x){return s+(x.so_loi||0);},0);
  var pt=function(n){ return ds.length?Math.round(n/ds.length*100)+'%':'&nbsp;'; };
  el.innerHTML=[['all','Nhân viên cần kiểm soát','',loi.toLocaleString('vi-VN')+' lỗi · TB/ngày '+nsTbNgay(loi,sn)],['CHO_XU_LY','Chờ xử lý','cho'],['DA_XU_LY','Đã xử lý','dat'],['NHAC_NHO','Nhắc nhở',''],['NHAC_NHO_BB','Nhắc nhở + biên bản',''],['KY_LUAT','Kỷ luật','loi']].map(function(o){
    var n=ds.filter(function(x){return _bskKhop(x,o[0]);}).length;
    return '<button type="button" class="'+(n?o[2]:'')+(_bskFilter===o[0]?' on':'')+'" aria-pressed="'+(_bskFilter===o[0])+'" onclick="bskLoc(\''+o[0]+'\')"><span>'+o[1]+'</span><b>'+n+'</b><small>'+(o[3]||pt(n))+'</small></button>';
  }).join('');
}
function bskLoc(f){ _bskFilter=(_bskFilter===f)?'all':f; _bskRenderTQ(); _bskRenderList(); }
function bskLocKv(v){ _bskKv=v; _bskRenderTQ(); _bskRenderList(); }
function bskTim(v){ clearTimeout(_bskHen); _bskHen=setTimeout(function(){ _bskQ=String(v||'').trim(); _bskRenderTQ(); _bskRenderList(); },160); }
function _bskChip(tt){ var m={CHO_XU_LY:['cho','Chờ xử lý'],DA_XU_LY:['dat','Đã xử lý']}[tt]||['mo',tt];
  return '<span class="nsh-nhan-tt '+m[0]+'">'+_bscEsc(m[1])+'</span>'; }
// Màu điểm theo ngưỡng luật: ≤5 đỏ · 6 vàng · ≥7 xanh
function _bskDiemLop(v){ return (v!=null&&v<=5)?'loi':(v!=null&&v<=6)?'cho':'dat'; }
function _bskHFLabel(hf){ return hf&&BSK_HF[hf] ? '<span class="bsk-hf-chu '+BSK_HF[hf][1]+'">'+BSK_HF[hf][0]+'</span>' : '<span class="bsk-hf-chu trong">Chưa chọn</span>'; }
// [v19] Ô chọn sắp xếp (điện thoại + máy tính) dùng chung với tiêu đề cột
function bskSapDT(v){ var p=String(v||'').split(':'); _bskSortKey=p[0]||null; _bskSortDir=Number(p[1])||1; _bskRenderList(); }
// [v18.125] Bấm tiêu đề cột → sắp xếp; bấm lại cột đó → đảo chiều
function bskSort(key){
  if(!key) return;
  if(_bskSortKey===key){ _bskSortDir=-_bskSortDir; } else { _bskSortKey=key; _bskSortDir=1; }
  var o=document.getElementById('bsk-sap'), v=_bskSortKey+':'+_bskSortDir; if(o) o.value=[].some.call(o.options,function(x){return x.value===v;})?v:'';
  _bskRenderList();
}
function _bskRenderList(){
  var el=document.getElementById('bsk-list'); if(!el||!_bskData)return;
  var pv=_bskTrongPhamVi(), ds=pv.filter(function(x){ return _bskKhop(x,_bskFilter); });
  var k=_bskSortKey, dir=_bskSortDir, so=function(v){ return v==null?-1:Number(v); };
  ds=ds.slice().sort(function(a,b){
    if(!k) return (a.trang_thai==='CHO_XU_LY'?0:1)-(b.trang_thai==='CHO_XU_LY'?0:1) || so(a.diem)-so(b.diem) || (b.so_loi||0)-(a.so_loi||0);
    if(k==='diem'||k==='so_lan_bs'||k==='so_loi') return (so(a[k])-so(b[k]))*dir;
    if(k==='ngay_cuoi') return String(a[k]||'').split('/').reverse().join('').localeCompare(String(b[k]||'').split('/').reverse().join(''))*dir;
    return String(a[k]==null?'':a[k]).localeCompare(String(b[k]==null?'':b[k]),'vi',{numeric:true,sensitivity:'base'})*dir;
  });
  _bskDs=ds;
  document.getElementById('bsk-dem').innerHTML='<b>'+ds.length+'</b> nhân viên';
  if(!ds.length){ el.innerHTML='<div class="nsh-the nsh-trong">'+DYC_IC.don+((_bskData.ds||[]).length?'Không có nhân viên '+(BSK_LOC[_bskFilter]||'')+' khớp bộ lọc.<br><button type="button" class="nsq-nut" onclick="bskBoLoc()">Bỏ lọc</button>':'Không có nhân viên cần kiểm soát trong '+_bskThangChu(_bskThang).toLowerCase()+'.')+'</div>'; return; }
  var cot=[['ten_nv','Nhân viên',''],['ten_ch','Cửa hàng',''],['diem','Điểm','giua'],['so_loi','Số lỗi','giua'],['so_lan_bs','Bổ sung công','giua'],['ngay_cuoi','Lỗi gần nhất','giua'],['hinh_thuc','Hình thức xử lý','giua'],['trang_thai','Trạng thái','giua']];
  el.innerHTML='<div class="nsq-ds bsk-ds"><div class="nsq-dau">'+cot.map(function(c){
      return '<button type="button" class="'+c[2]+(k===c[0]?' on':'')+'" title="Bấm để sắp xếp" onclick="bskSort(\''+c[0]+'\')">'+c[1]+(k===c[0]?nsIc(dir>0?'len':'xuong'):'')+'</button>'; }).join('')+'<span></span></div>'+
    ds.map(function(x){ var cho=x.trang_thai==='CHO_XU_LY';
      return '<div class="nsq-dong bsk-dong" data-ma="'+_bscEsc(x.ma_nv)+'" onclick="bskOpenNV(this.dataset.ma)">'+
        '<div class="nsq-ten"><b>'+_bscEsc(x.ten_nv||x.ma_nv)+'</b><span>'+_bscEsc(x.ma_nv)+'</span></div>'+
        '<div class="bsk-ch">'+_bscEsc(x.ten_ch||'—')+'<small>'+_bscEsc(String(x.khu_vuc||'').replace(/^Khu vực /,''))+'</small></div>'+
        '<div class="giua bsk-c-diem"><b class="bsk-diem '+_bskDiemLop(x.diem)+'">'+(x.diem!=null?x.diem:'—')+'</b><small>điểm</small></div>'+
        '<div class="giua nsq-so bsk-pc">'+(x.so_loi||0)+'</div><div class="giua nsq-so bsk-pc">'+(x.so_lan_bs||0)+'</div><div class="giua bsk-pc">'+_bscEsc(x.ngay_cuoi||'—')+'</div>'+
        '<div class="bsk-dt">'+_bscEsc(x.ma_nv)+' · '+(x.so_loi||0)+' lỗi · bổ sung công '+(x.so_lan_bs||0)+(x.hinh_thuc&&BSK_HF[x.hinh_thuc]?' · '+BSK_HF[x.hinh_thuc][0]:'')+'</div>'+
        '<div class="giua bsk-pc">'+_bskHFLabel(x.hinh_thuc)+'</div><div class="giua bsk-c-tt">'+_bskChip(x.trang_thai)+'</div>'+
        '<div class="nsq-viec bsk-pc"><button type="button" class="nsq-nut'+(cho?' chinh':'')+'">'+(cho?'Xử lý':'Xem')+'</button></div></div>';
    }).join('')+'</div>';
}
function bskBoLoc(){ _bskFilter='all'; _bskKv=''; _bskQ=''; document.getElementById('bsk-tim').value=''; document.getElementById('bsk-kv').value=''; _bskRenderTQ(); _bskRenderList(); }

// ─── Hồ sơ NV (PORTAL ra body, xem note v18.73/74): máy tính là ngăn bên phải, điện thoại trượt từ dưới ───
function _bskModalRoot(){
  var r=document.getElementById('bsk-modal-root');
  if(!r){ r=document.createElement('div'); r.id='bsk-modal-root'; r.className='ns18'; document.body.appendChild(r); }
  return r;
}
function _bskKeyEsc(e){ if(e.key==='Escape'&&!document.querySelector('.ns-xa')) bskCloseNV(); }   // đang xem ảnh thì Esc chỉ đóng ảnh
// Ngăn đã mở sẵn thì chỉ thay ruột, không chạy lại hiệu ứng trượt vào
function _bskNgan(ten,phu,than,chan,nut){
  var ov=_bskModalRoot(), yen=ov.firstChild?' yen':'';
  ov.innerHTML='<div class="nsh-nen bsk-nen'+yen+'" onclick="if(event.target===this)bskCloseNV()"><div class="nsh-hop ngan bsk-ngan'+yen+'" role="dialog" aria-modal="true">'+
    '<div class="nsh-hop-dau"><div class="bsk-ngan-ten"><h3>'+ten+'</h3>'+(phu?'<div class="nsh-muc-phu">'+phu+'</div>':'')+'</div>'+(nut||'')+'<button type="button" class="nsh-icon" aria-label="Đóng" onclick="bskCloseNV()">'+DYC_IC.x+'</button></div>'+
    '<div class="nsh-hop-than">'+than+'</div>'+(chan?'<div class="nsh-hop-chan">'+chan+'</div>':'')+'</div></div>';
  return ov;
}
// Người trước / người sau theo đúng thứ tự bảng đang hiện (mở từ màn Tổng quan thì không có)
function _bskNutKe(ma){
  var i=_bskDs.findIndex(function(x){return x.ma_nv===ma;}); if(i<0||_bskDs.length<2||!document.querySelector('#page-bs-kiemsoat.active')) return '';
  var n=function(j,ten,ic){ var x=_bskDs[j]; return '<button type="button" class="nsh-icon" aria-label="'+ten+'" title="'+(x?ten+': '+_bscEsc(x.ten_nv||x.ma_nv):ten)+'"'+(x?' onclick="bskOpenNV(\''+_bscEsc(x.ma_nv)+'\')"':' disabled')+'>'+nsIc(ic)+'</button>'; };
  return '<span class="bsk-ke">'+n(i-1,'Người trước','len')+'<small>'+(i+1)+'/'+_bskDs.length+'</small>'+n(i+1,'Người sau','xuong')+'</span>';
}
function _bskDanhDau(ma){ document.querySelectorAll('#bsk-list .bsk-dong').forEach(function(d){ var on=d.dataset.ma===ma; d.classList.toggle('on',on); if(on) d.scrollIntoView({block:'nearest'}); }); }
// Mở hồ sơ từ màn khác (Tổng quan nhân sự)
function bskMoHoSo(ma,thang){ if(thang) _bskThang=thang; bskOpenNV(ma); }
let _bskMoLuot=0;   // [v19] đóng hộp / mở người khác khi đang tải → bỏ kết quả cũ
async function bskOpenNV(maNV){
  var luot=++_bskMoLuot, x=_bskDs.find(function(n){return n.ma_nv===maNV;})||{};
  _bskCurD=null; _bskDanhDau(maNV);
  _bskNgan(_bscEsc(x.ten_nv||maNV),_bscEsc(maNV)+' · '+_bskThangChu(_bskThang),'<div class="bsk-cho">'+'<div class="nsh-cho" style="height:56px"></div>'.repeat(5)+'</div>','',_bskNutKe(maNV));
  document.addEventListener('keydown',_bskKeyEsc);
  try{
    var r=await supa.rpc('fn_bs_ks_detail',{p_ma_admin:SESSION.ma,p_ma_nv:maNV,p_thang:_bskThang});
    if(luot!==_bskMoLuot) return;
    // [v18.124] RPC lỗi/timeout → supabase trả {data:null,error} (KHÔNG ném exception). Phải bắt r.error;
    //   nếu bỏ qua sẽ render rỗng "—/0 lỗi/Không còn lỗi" gây HIỂU NHẦM NV sạch lỗi → dễ chốt xử lý nhầm.
    if(r.error || !r.data){ _bskRenderLoi(maNV, (r.error&&r.error.message)||''); return; }
    var d=r.data;
    if(d.ok===false){ bskCloseNV(); _bskBao(d.error||'Lỗi'); return; }
    _bskCurD=d; _bskFinalPick=(d.chot&&d.chot.hinh_thuc)||null; d._finalNote=(d.chot&&d.chot.phan_hoi)||''; d._ch=x.ten_ch||'';
    _bskRenderDetail();
  }catch(e){ if(luot===_bskMoLuot) _bskRenderLoi(maNV, (e&&e.message)||''); }
}
// [v18.124] Màn lỗi tải hồ sơ (thay vì vẽ modal rỗng) — có nút Thử lại
function _bskRenderLoi(maNV, msg){
  var to=_bskQuaTai(msg);
  _bskNgan('Không tải được hồ sơ lỗi',_bscEsc(maNV),'<div class="nsh-trong">'+DYC_IC.canh+(to?'Máy chủ quá tải (hết thời gian chờ). Đây không phải nhân viên sạch lỗi — vui lòng bấm Thử lại.':'Có lỗi khi tải hồ sơ. Vui lòng thử lại.')+'</div>',
    '<button type="button" class="nsh-nut" onclick="bskOpenNV(\''+_bscEsc(maNV)+'\')">Thử lại</button>');
}
function bskCloseNV(){
  _bskMoLuot++;
  var ov=document.getElementById('bsk-modal-root'); if(ov)ov.innerHTML='';
  document.removeEventListener('keydown',_bskKeyEsc);
  _bskDanhDau(null);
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
// 3 hình thức dạng đoạn chọn gọn: dang = mã đang chọn, ham(mã) = lời gọi khi bấm
function _bskChon(dang, ham){
  return '<div class="nsh-doan bsk-chon">'+BSK_HF_LIST.map(function(hf){ var on=dang===hf[0];
    return '<button type="button" class="'+(on?'on '+BSK_HF[hf[0]][1]:'')+'" aria-pressed="'+on+'" onclick="'+ham(hf[0])+'">'+hf[1]+'</button>'; }).join('')+'</div>';
}
// Ảnh biên bản: bấm là xem ngay trong app (vuốt / mũi tên qua ảnh kế)
function _bskAnhHtml(b){
  var anhs=(b.anh_urls&&b.anh_urls.length)?b.anh_urls:(b.anh_url?[b.anh_url]:[]); if(!anhs.length) return '';
  var i=_bskAnh.push(anhs)-1;
  return '<div class="bsk-anh">'+anhs.map(function(u,j){return '<button type="button" aria-label="Xem ảnh '+(j+1)+'" onclick="bskXemAnh('+i+','+j+')"><img src="'+_bscEsc(u)+'" alt="Ảnh biên bản '+(j+1)+'" loading="lazy"></button>';}).join('')+'</div>';
}
function bskXemAnh(i,j){ if(_bskAnh[i]) nsXemAnh(_bskAnh[i],j); }
function _bskBB(b,ten){ return '<div class="bsk-bb"><div class="bsk-bb-dau"><b>'+_bscEsc(ten)+'</b><span>'+_bscEsc(b.khi||'')+'</span></div><div class="bsk-bb-chu">'+_bscEsc(b.noi_dung||'')+'</div>'+_bskAnhHtml(b)+'</div>'; }
function _bskRenderDetail(){
  var ov=document.getElementById('bsk-modal-root'); var d=_bskCurD; if(!ov||!d)return;
  var thanCu=ov.querySelector('.nsh-hop-than'), cuon=(thanCu&&thanCu.querySelector('.bsk-tom'))?thanCu.scrollTop:0;   // [v19] chọn hình thức → vẽ lại nhưng giữ chỗ đang xem
  var LOAI={TUONG_TRINH:'Tường trình',BIEN_BAN:'Biên bản',KY_LUAT:'Kỷ luật'};
  var LOAI_SK={QUEN_RA:'Quên ra ca',QUEN_VAO:'Quên vào ca',THIEU_LICH:'Thiếu lịch ca',THIEU_ANH:'Thiếu ảnh nón',THIEU_BANGIAO:'Thiếu bàn giao',BO_SUNG:'Bổ sung ca'};
  _bskAnh=[];
  var sk=d.su_kien||[], conLoi=sk.filter(function(e){return !e.da_mien;});
  // [v18.87] lỗi chưa chọn mà máy chủ đặt mặc định → coi như Nhắc nhở (bổ sung ca lần 1-2, lỗi khác)
  var chon=function(e){ return e.hinh_thuc||(e.mac_dinh_nn?'NHAC_NHO':null); };
  var chua=conLoi.filter(function(e){return !chon(e);}).length, thieuGt=conLoi.filter(function(e){return e.can_giai_trinh&&!(e.giai_trinh||[]).length;}).length;
  var o=function(so,ten,lop){ return '<div class="'+(lop||'')+'"><b>'+so+'</b><span>'+ten+'</span></div>'; };
  var h='<div class="bsk-tom">'+o((d.diem!=null?d.diem:'—')+'<small>/10</small>','Điểm',_bskDiemLop(d.diem))+o(d.so_loi||0,'Số lỗi')+o(d.so_lan_bs||0,'Bổ sung công')+o(thieuGt,'Chưa giải trình',thieuGt?'cho':'')+'</div>';
  h+='<div class="bsk-muc"><h4>Xử lý từng lỗi</h4><span>'+(!conLoi.length?'Không còn lỗi cần xử lý':chua?'Còn '+chua+' / '+conLoi.length+' lỗi chưa chọn hình thức':'Đã chọn đủ '+conLoi.length+' lỗi')+'</span></div>';
  h+=sk.map(function(e){
    var ten=_bscEsc(LOAI_SK[e.loai]||e.loai)+((e.loai==='BO_SUNG'&&e.bs_lan)?(' · Lần '+e.bs_lan):''), key=_bscEsc(e.event_key), gt=e.giai_trinh||[];
    var dau='<div class="bsk-ev-dau"><b>'+ten+'</b>'+(e.da_mien?'<span class="nsh-nhan-tt mo">Đã miễn</span>':gt.length?'<span class="nsh-nhan-tt dat">Đã giải trình</span>':e.can_giai_trinh?'<span class="nsh-nhan-tt cho">Chưa giải trình</span>':'')+'<span>'+_bscEsc(e.ngay||'')+'</span></div><div class="bsk-ev-mo">'+_bscEsc(e.mo_ta||'')+'</div>';
    if(e.da_mien) return '<div class="bsk-ev mien">'+dau+'</div>';
    var moPh=!!(e.phan_hoi||e._mo);
    return '<div class="bsk-ev">'+dau+gt.map(function(b){return _bskBB(b,LOAI[b.loai]||'Giải trình');}).join('')+
      '<div class="bsk-ev-viec">'+_bskChon(chon(e),function(m){return 'bskSetEvent(\''+key+'\',\''+m+'\')';})+
        (!e.hinh_thuc&&e.mac_dinh_nn?'<small>Mặc định</small>':'')+
        (moPh?'':'<button type="button" class="nsq-nut" onclick="bskMoPhanHoi(\''+key+'\')">'+nsIc('but')+'Phản hồi</button>')+'</div>'+
      (moPh?'<input class="nsh-o bsk-ev-note" data-key="'+key+'" aria-label="Phản hồi cho nhân viên" placeholder="Phản hồi cho nhân viên" value="'+_bscEsc(e.phan_hoi||'')+'" onchange="bskEventNote(\''+key+'\',this)">':'')+
      '</div>';
  }).join('');
  // tường trình / biên bản KHÔNG gắn lỗi nào ở trên (đã gắn thì hiện ngay dưới lỗi, không lặp lại)
  var daHien={}; conLoi.forEach(function(e){ if((e.giai_trinh||[]).length) daHien[e.event_key]=1; });
  var bb=(d.bien_ban||[]).filter(function(b){return !daHien[b.event_key];});
  if(bb.length) h+='<div class="bsk-muc"><h4>Tường trình, biên bản khác đã nộp</h4><span>'+bb.length+'</span></div>'+bb.map(function(b){return _bskBB(b,LOAI[b.loai]||b.loai);}).join('');
  // chân ngăn: hình thức CUỐI (áp ra bảng ngoài) luôn nhìn thấy
  var chan='<div class="bsk-chot"><div class="bsk-chot-dau"><b>Hình thức xử lý cuối cùng</b>'+(d.chot&&d.chot.khi?'<span>Đã chốt '+_bscEsc(d.chot.khi)+' · '+_bscEsc(d.chot.nguoi_xu_ly||'')+'</span>':'<span>Nhân viên nhận thông báo khi chốt</span>')+'</div>'+
    _bskChon(_bskFinalPick,function(m){return 'bskChotPick(\''+m+'\')';})+
    '<div class="bsk-chot-hang"><textarea id="bsk-final-note" class="nsh-o" rows="1" aria-label="Phản hồi chung cho nhân viên" placeholder="Phản hồi chung cho nhân viên">'+_bscEsc(d._finalNote||'')+'</textarea>'+
      (d.chot&&d.chot.hinh_thuc?'<button type="button" class="nsh-nut phu" onclick="bskBoChot()">Bỏ chốt</button>':'')+
      '<button type="button" class="nsh-nut" id="bsk-nut-chot" onclick="bskChot()"'+(_bskFinalPick?'':' disabled')+'>Chốt xử lý</button></div></div>';
  _bskNgan(_bscEsc(d.ten_nv||d.ma_nv),_bscEsc(d.ma_nv)+(d._ch?' · '+_bscEsc(d._ch):'')+' · '+_bskThangChu(d.thang),h,chan,_bskNutKe(d.ma_nv));
  var than=ov.querySelector('.nsh-hop-than'); if(than) than.scrollTop=cuon;
}
function bskMoPhanHoi(key){
  if(!_bskCurD) return; _bskSyncNotes();
  (_bskCurD.su_kien||[]).forEach(function(e){ if(e.event_key===key) e._mo=true; }); _bskRenderDetail();
  document.querySelectorAll('#bsk-modal-root .bsk-ev-note').forEach(function(i){ if(i.getAttribute('data-key')===key) i.focus(); });
}
// Ghi 1 lỗi; true = máy chủ đã nhận. [v19.5] trước đây lỗi máy chủ (không ném ra) bị bỏ qua, màn vẫn báo đã chọn
async function _bskGhiEvent(ev, ma){
  var d=_bskCurD;
  try{ var r=await supa.rpc('fn_bs_ks_xl_event',{p_ma_admin:SESSION.ma,p_ma_nv:d.ma_nv,p_thang:d.thang,p_event_key:ev.event_key,p_hinh_thuc:ma,p_phan_hoi:ev.phan_hoi||null});
    return !r.error&&!(r.data&&r.data.ok===false); }catch(e){ return false; }
}
// QLNS chọn hình thức xử lý cho 1 lỗi (bấm lại = bỏ chọn)
async function bskSetEvent(eventKey, code){
  if(!_bskCurD) return; _bskSyncNotes();
  var d=_bskCurD, ev=(d.su_kien||[]).find(function(e){return e.event_key===eventKey;}); if(!ev) return;
  var cu=ev.hinh_thuc||null, moi=(cu===code)?'':code;   // bấm lại hình thức đang chọn → bỏ
  ev.hinh_thuc=moi||null;
  _bskRenderDetail();
  if(!(await _bskGhiEvent(ev,moi))){ if(ev.hinh_thuc===(moi||null)) ev.hinh_thuc=cu; if(_bskCurD===d){ _bskSyncNotes(); _bskRenderDetail(); } _bskBao('Chưa lưu được, vui lòng chọn lại'); }
}
// Lưu phản hồi 1 lỗi (khi rời ô) — chỉ lưu nếu lỗi đã có hình thức
async function bskEventNote(eventKey, inp){
  if(!_bskCurD) return;
  var ev=(_bskCurD.su_kien||[]).find(function(e){return e.event_key===eventKey;}); if(!ev) return;
  ev.phan_hoi=inp.value;
  if(!ev.hinh_thuc) return;   // chưa chọn hình thức → chưa lưu (sẽ lưu khi chọn)
  if(!(await _bskGhiEvent(ev,ev.hinh_thuc))) _bskBao('Chưa lưu được phản hồi, vui lòng nhập lại');
}
function bskChotPick(code){ _bskSyncNotes(); _bskFinalPick=(_bskFinalPick===code)?null:code; _bskRenderDetail(); }
// ma = '' → bỏ chốt
async function _bskGhiChot(ma, xong){
  var d=_bskCurD; if(!d||_bskChotBan) return; _bskChotBan=true;
  document.querySelectorAll('#bsk-modal-root .bsk-chot .nsh-nut').forEach(function(b){ b.disabled=true; });
  var loi='';
  try{
    var r=await supa.rpc('fn_bs_ks_chot',{p_ma_admin:SESSION.ma,p_ma_nv:d.ma_nv,p_thang:d.thang,p_hinh_thuc:ma,p_phan_hoi:ma?(d._finalNote||null):null});
    if(!(r.data&&r.data.ok)) loi=(r.data&&r.data.error)||(r.error&&r.error.message)||'Lỗi';
  }catch(e){ loi='Lỗi kết nối'; }
  _bskChotBan=false;
  if(loi){ _bskBao(loi); if(_bskCurD===d) _bskRenderDetail(); return; }
  _bskBao(xong,'ok'); if(_bskCurD===d) bskCloseNV();
  bskReload();
}
let _bskChotBan=false;
function bskChot(){ if(!_bskCurD) return; _bskSyncNotes(); if(!_bskFinalPick){ _bskBao('Chọn hình thức xử lý trước'); return; } return _bskGhiChot(_bskFinalPick,'Đã chốt xử lý, đã gửi thông báo cho nhân viên'); }
function bskBoChot(){ if(!_bskCurD) return; _bskSyncNotes(); return _bskGhiChot('','Đã bỏ chốt'); }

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
