// ════════════════════════════════════════════════════════════════════════
//  [v18.252] CHIA SẺ BÁN HÀNG — màn QUẢN LÝ (page-chiase-ql) · quyền chiase.quanly
//  1. Lấy cửa hàng đặc biệt (Edge chia-se · viec 'lay_ds' → app Hàng hóa, 30 ngày tới ngày số liệu)
//     → chọn / bỏ chọn / thêm tay → fn_cs_admin_tao (tạo đợt + thông báo trong app cho người làm ca ngày đó)
//  2. Theo dõi ngày số liệu (fn_cs_admin_ds): ai đã xem, ai đã gửi; mở bản đã gửi: báo cáo AI + chữ nguyên văn
//     + nghe ghi âm (Edge 'nghe', URL ký tạm) + đẩy lại sang Hàng hóa (fn_cs_admin_day); gỡ cửa hàng (fn_cs_admin_bat)
//  3. Bộ câu hỏi theo nhóm (fn_cs_admin_bo_cau / fn_cs_admin_bo_cau_luu)
//  Hợp đồng dữ liệu: HOP_DONG_CHIA_SE.md. Màn nhân viên: js/pages/16-chiase.js (window.CS)
// ════════════════════════════════════════════════════════════════════════
(function(){
'use strict';

const NHOM = {
  cao_db:   { ten:'Doanh thu đột biến',     mau:'cao',  mo:'5 cửa hàng bán từ 7 triệu trở lên, tăng nhiều nhất so với trung bình của chính mình' },
  gio_cong: { ten:'Hiệu quả giờ công cao', mau:'gio',  mo:'5 cửa hàng có doanh thu mỗi giờ công hôm qua cao nhất' },
  thap_db:  { ten:'Hôm qua bán chưa tốt',   mau:'thap', mo:'Doanh thu trong cửa hàng dưới 2 triệu, đội sale không quá 15 triệu' },
  cao:      { ten:'Cao',                   mau:'cao2', mo:'' },
  thap:     { ten:'Thấp',                  mau:'thap2',mo:'' },
  them:     { ten:'Chọn thêm',             mau:'them', mo:'' },
  tu_do:    { ten:'Góp ý tự do',           mau:'them', mo:'' }
};
const COT = ['cao_db', 'gio_cong', 'thap_db'];
const KV = [
  ['Hồ Chí Minh', 'TP.HCM'], ['Đông Nam Bộ', 'Đông Nam Bộ'], ['Tây Nam Bộ', 'Tây Nam Bộ'],
  ['Trung Tây Nguyên', 'Trung Tây Nguyên'], ['Miền Bắc', 'Miền Bắc']
];
const KHOA_CAU = ['thu_hq', 'dt_hq', 'don_hq', 'tb7', 'tb30', 'dt_gio7', 'so_tb4', 'ten_ch'];

const S = {
  ngay: '', kv: 'Hồ Chí Minh', tab: 'td', tabTay: false,
  lay: { tai: false, loi: '', ngay: '', kv: '', ds: [], tatCa: [], chon: new Set(), them: [] },
  td:  { tai: false, loi: '', ds: [], ngayCo: [], daTai: false, loc: 'tat', chua: false },
  bo:  { mo: true, tai: false, loi: '', ds: [], dang: '' , nhap: {} },
  dangGui: false, tuLay: false,
  bao: { khoi: '', chu: '', t: 0 },   // dòng báo kết quả trên thẻ (v18 không hiện toast thành công)
  am: {}            // tep → url (cache trong phiên)
};

// ─── tiện ích ───────────────────────────────────────────────────────────
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jsq = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
function homNayVN(lui){
  const d = new Date(Date.now() + 7 * 3600e3 - (lui || 0) * 86400e3);
  return d.toISOString().slice(0, 10);
}
function ddmm(iso){ if (!iso) return ''; const p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1]; }
function ddmmyyyy(iso){ if (!iso) return ''; const p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
function gioPhut(ts){
  if (!ts) return ''; const d = new Date(ts); if (isNaN(d)) return '';
  const p = n => String(n).padStart(2, '0');
  const homNay = homNayVN(0), ngay = new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
  return p(d.getHours()) + ':' + p(d.getMinutes()) + (ngay !== homNay ? ' ' + ddmm(ngay) : '');
}
function so1(v){ return (Math.round(v * 10) / 10).toLocaleString('vi-VN', { maximumFractionDigits: 1 }); }
function tien(v){
  v = Number(v) || 0;
  if (Math.abs(v) >= 1e9) return so1(v / 1e9) + ' tỷ đ';
  if (Math.abs(v) >= 1e6) return so1(v / 1e6) + ' triệu đ';
  if (Math.abs(v) >= 1e3) return Math.round(v / 1e3).toLocaleString('vi-VN') + ' nghìn đ';
  return v ? Math.round(v).toLocaleString('vi-VN') + ' đ' : '0 đ';
}
function tenNhom(k){ return (NHOM[k] || NHOM.them).ten; }
function mauNhom(k){ return (NHOM[k] || NHOM.them).mau; }
function chipNhom(k, ten){ return '<span class="csq-nhom m-' + mauNhom(k) + '"><i></i>' + esc(ten || tenNhom(k)) + '</span>'; }
const IC = {
  tai:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 4v5h-5"/></svg>',
  sao:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  cong:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  gui:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>',
  tim:   '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  ok:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  nghe:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5v13l11-6.5z"/></svg>',
  xem:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  go:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  day:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h12M12 6l6 6-6 6"/><path d="M20 4v16"/></svg>',
  mo:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  bo:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ai:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
  ho:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/><path d="M9 21h6"/></svg>',
  cau:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  luu:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>',
  nguoi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  in:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8V3h10v5M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/></svg>',
  len:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>'
};

const MUI = '<svg class="nsh-mui" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
function loiText(e){ return (e && (e.message || e.loi)) || String(e || 'Lỗi không rõ.'); }
function loiHtml(chiTiet, thuLaiJs){
  if (typeof nsLoiHtml === 'function') return nsLoiHtml(chiTiet, thuLaiJs);
  return '<div class="csq-trong"><div class="csq-loi">' + esc(chiTiet) + '</div><button type="button" class="ns-nut-phu nsh-nut phu" onclick="' + thuLaiJs + '">Thử lại</button></div>';
}
function bao(msg, loai){ if (typeof showToast === 'function') showToast(msg, loai || 'ok'); }
// báo kết quả ngay trên thẻ (tự ẩn sau 8 giây)
function baoThe(khoi, chu){
  S.bao = { khoi: khoi, chu: chu, t: Date.now() };
  clearTimeout(baoThe._h);
  baoThe._h = setTimeout(() => { const el = document.querySelector('#csq-root .csq-ok'); if (el) el.classList.add('an'); setTimeout(() => { if (Date.now() - S.bao.t >= 8000) { S.bao = { khoi: '', chu: '', t: 0 }; const e2 = document.querySelector('#csq-root .csq-ok'); if (e2) e2.remove(); } }, 400); }, 8000);
}
function dongBao(khoi){
  if (S.bao.khoi !== khoi || !S.bao.chu || Date.now() - S.bao.t > 8400) return '';
  return '<div class="csq-ok" role="status"><span class="csq-ok-ic">' + IC.ok + '</span><span>' + esc(S.bao.chu) + '</span></div>';
}

async function rpc(fn, args){
  const r = await supa.rpc(fn, args);
  if (r.error) throw new Error(r.error.message || 'Lỗi máy chủ.');
  const d = r.data;
  if (d && typeof d === 'object' && !Array.isArray(d) && d.ok === false) throw new Error(d.loi || 'Máy chủ từ chối yêu cầu.');
  return d;
}
const EDGE_CHUA = 'Máy chủ phần Chia sẻ bán hàng chưa sẵn sàng. Anh chị thử lại sau ít phút.';
async function edge(body){
  let r;
  try {
    const h = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY };
    if (SESSION && SESSION.phien) h['x-phien'] = SESSION.phien;
    r = await fetch(SUPABASE_URL + '/functions/v1/chia-se', { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ ma: SESSION.ma }, body)) });
  } catch(e){ throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch(e){}
  if (r.status === 404 || (r.status >= 500 && !j)) throw new Error(EDGE_CHUA);
  if (!j) throw new Error(EDGE_CHUA);
  if (!r.ok || j.ok === false) throw new Error(j.loi || j.error || j.message || ('Máy chủ báo lỗi ' + r.status + '.'));
  return j;
}

// ─── khung trang (vẽ một lần) ───────────────────────────────────────────
function csqInitPage(){
  const root = document.getElementById('csq-root'); if (!root) return;
  if (typeof coQuyen === 'function' && !coQuyen('chiase.quanly')) {
    root.innerHTML = '<div class="nsh-dau"><div class="nsh-dau-ten">Chia sẻ bán hàng</div><div class="nsh-dau-mo">Lấy cửa hàng đặc biệt · gửi thông báo · xem báo cáo</div></div><div class="nsh-ds nsh-trong">Bạn không có quyền xem mục này.</div>';
    return;
  }
  if (!S.ngay) S.ngay = homNayVN(1);
  root.innerHTML =
    '<div class="nsh-dau"><div class="nsh-dau-ten">Chia sẻ bán hàng</div><div class="nsh-dau-mo">Lấy cửa hàng đặc biệt · gửi thông báo · xem báo cáo</div></div>' +
    '<div class="nsh-tabs" role="tablist" id="csq-tabs">' + [['td', 'Theo dõi'], ['chon', 'Chọn cửa hàng'], ['bo', 'Bộ câu hỏi']].map(t =>
      '<button type="button" role="tab" class="nsh-tab" data-tab="' + t[0] + '" onclick="csqTab(\'' + t[0] + '\')">' + t[1] + '</button>').join('') + '</div>' +
    '<div class="csq-wrap">' +
      '<div class="csq-bar" id="csq-bar">' +
        '<label class="csq-o"><span>Ngày số liệu</span><input type="date" class="nsh-o" id="csq-ngay" value="' + esc(S.ngay) + '" max="' + esc(homNayVN(0)) + '" onchange="csqDoiNgay(this.value)"></label>' +
        '<label class="csq-o"><span>Khu vực</span><select class="sel-btn nsh-o" id="csq-kv" onchange="csqDoiKv(this.value)">' +
          KV.map(k => '<option value="' + esc(k[0]) + '"' + (k[0] === S.kv ? ' selected' : '') + '>' + esc(k[1]) + '</option>').join('') +
        '</select></label>' +
        '<div class="csq-bar-nut">' +
          '<button type="button" class="ns-nut-phu nsh-nut phu csq-nut-lai" onclick="csqTaiLai()" title="Tải lại">' + IC.tai + '<span>Tải lại</span></button>' +
          '<button type="button" class="ns-nut-chinh nsh-nut csq-nut-lay" id="csq-nut-lay" onclick="csqTab(\'chon\');csqLay()">' + IC.sao + '<span>Lấy cửa hàng đặc biệt</span></button>' +
        '</div>' +
      '</div>' +
      '<div data-muc="td"><div id="csq-nut-bc"></div><section id="csq-td"></section></div>' +
      '<section data-muc="chon" id="csq-chon"></section>' +
      '<section data-muc="bo" class="csq-bo" id="csq-bo"></section>' +
    '</div>';
  veChon(); veTd(); csqTab(S.tab, true);
  taiTd(true);
}
// [v19] ba màn con; lần đầu ngày hôm qua chưa có cửa hàng thì tự sang màn Chọn cửa hàng
window.csqTab = function(k, tuDong){
  S.tab = k; if (!tuDong) S.tabTay = true;
  document.querySelectorAll('#csq-tabs .nsh-tab').forEach(b => { const on = b.dataset.tab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  document.querySelectorAll('#csq-root [data-muc]').forEach(m => { m.hidden = m.dataset.muc !== k; });
  const bar = document.getElementById('csq-bar'); if (bar) bar.hidden = k === 'bo';
  if (k === 'bo') { if (!S.bo.ds.length && !S.bo.tai) csqTaiBo(); else veBo(); }
};
window.csqInitPage = csqInitPage;

window.csqDoiNgay = function(v){
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
  if (v > homNayVN(0)) v = homNayVN(0);
  S.ngay = v; S.tuLay = false; S.td.ds = []; S.td.ngayCo = S.td.ngayCo || []; S.td.daTai = false;
  // danh sách đã lấy là của ngày khác → bỏ, tránh gửi nhầm ngày
  if (S.lay.ngay !== v && !S.lay.tai) { S.lay.ds = []; S.lay.tatCa = []; S.lay.them = []; S.lay.chon.clear(); S.lay.ngay = ''; S.lay.loi = ''; veChon(); }
  taiTd(true);
};
window.csqDoiKv = function(v){
  S.kv = v || 'Hồ Chí Minh';
  if (S.lay.kv !== S.kv && !S.lay.tai) { S.lay.ds = []; S.lay.tatCa = []; S.lay.them = []; S.lay.chon.clear(); S.lay.ngay = ''; S.lay.kv = ''; S.lay.loi = ''; veChon(); }
  clearTimeout(_thHen); S.td.th = null; S.td.thTt = null; taiTd(false);
};
window.csqTaiLai = function(){ taiTd(false); if (S.lay.ngay) csqLay(); };

// ═══ 1. CHỌN CỬA HÀNG ══════════════════════════════════════════════════
window.csqLay = async function(){
  if (S.lay.tai) return;
  S.lay.tai = true; S.lay.loi = ''; veChon();
  const nut = document.getElementById('csq-nut-lay'); if (nut) nut.disabled = true;
  try {
    const ngay = S.ngay, kv = S.kv;
    const d = await edge({ viec: 'lay_ds', ngay: ngay, kv: kv });
    const ds = Array.isArray(d.ds) ? d.ds : [], tc = Array.isArray(d.tat_ca) ? d.tat_ca : [];
    const giuThem = (S.lay.ngay === ngay && S.lay.kv === kv) ? S.lay.them : [];
    S.lay.ds = ds; S.lay.tatCa = tc; S.lay.ngay = ngay; S.lay.kv = kv;
    if (S.ngay !== ngay || S.kv !== kv) { S.ngay = ngay; S.kv = kv; const i = document.getElementById('csq-ngay'); if (i) i.value = ngay; const k = document.getElementById('csq-kv'); if (k) k.value = kv; taiTd(false); }
    S.lay.them = giuThem.filter(x => !ds.some(y => y.ma === x.ma));
    S.lay.chon = new Set(ds.filter(x => !x.da_chon).map(x => x.ma).concat(S.lay.them.filter(x => !x.da_chon).map(x => x.ma)));
  } catch(e){ S.lay.loi = loiText(e); }
  S.lay.tai = false; if (nut) nut.disabled = false;
  veChon();
};

function dongCh(x){
  const sl = x.so_lieu || {}, on = S.lay.chon.has(x.ma), da = !!x.da_chon, m = jsq(x.ma);
  const ten = x.ten || x.ma;
  const so = [];
  so.push('<span><em>Hôm qua</em>' + esc(tien(sl.dt_hq)) + (sl.don_hq != null ? ' · ' + esc(sl.don_hq) + ' đơn' : '') + '</span>');
  so.push('<span><em>TB/ngày</em>' + esc(tien(sl.tb30 != null ? sl.tb30 : (sl.r30 || 0) / 30)) + '</span>');
  if (x.nhom === 'gio_cong' || (sl.dt_gio7 && x.nhom !== 'thap_db' && x.nhom !== 'cao_db')) so.push('<span><em>Mỗi giờ công</em>' + esc(tien(sl.dt_gio7)) + '</span>');
  so.push('<span class="csq-ch-nv' + (x.so_nv ? '' : ' khong') + '">' + IC.nguoi + (x.so_nv || 0) + ' người làm ca</span>');
  const tag = [];
  if (x.rieng) tag.push('<span class="csq-tag vang">Có đội sale</span>');
  if (da) tag.push('<span class="csq-tag xanh">' + IC.ok + 'Đã gửi thông báo</span>');
  if (x._them && !COT.includes(x.nhom)) tag.push(chipNhom(x.nhom, x.nhom_ten));
  return '<div class="csq-ch' + (on ? ' on' : '') + (da ? ' da' : '') + '" data-ma="' + esc(x.ma) + '"' + (da ? '' : ' onclick="csqChon(\'' + m + '\')"') + '>' +
    '<span class="csq-box" aria-hidden="true">' + (da ? IC.ok : on ? IC.ok : '') + '</span>' +
    '<div class="csq-ch-tt"><div class="csq-ch-ten"><b>' + esc(ten) + '</b><small>' + esc(x.ma) + '</small></div>' +
      '<div class="csq-ch-so">' + so.join('') + '</div>' +
      (tag.length ? '<div class="csq-ch-tag">' + tag.join('') + '</div>' : '') + '</div>' +
    (x._them && !da ? '<button type="button" class="csq-x" aria-label="Bỏ cửa hàng thêm" onclick="event.stopPropagation();csqBoThem(\'' + m + '\')">' + IC.bo + '</button>' : '') +
  '</div>';
}

function veChon(){
  const el = document.getElementById('csq-chon'); if (!el) return;
  const L = S.lay;
  const dau = (nho) => '<div class="csq-the-dau"><div class="csq-the-tt"><div><b>Chọn cửa hàng</b><small>' + nho + '</small></div></div>' +
    (L.ngay ? '<button type="button" class="ns-nut-phu nsh-nut phu nho csq-nut-nho" onclick="csqMoThem()">' + IC.cong + '<span>Thêm cửa hàng</span></button>' : '') + '</div>';
  if (L.tai) { el.innerHTML = dau('Đang lấy danh sách từ app Hàng hóa…') + '<div class="csq-cho"><span class="csq-xoay"></span>Đang phân tích doanh thu 30 ngày của ' + esc(S.kv) + '…</div>'; return; }
  if (L.loi) { el.innerHTML = dau('Không lấy được danh sách') + loiHtml(L.loi, 'csqLay()'); return; }
  if (!L.ngay) {
    el.innerHTML = dau('Ngày số liệu ' + esc(ddmmyyyy(S.ngay)) + ' · ' + esc((KV.find(k => k[0] === S.kv) || [0, S.kv])[1])) +
      '<div class="csq-trong"><div class="csq-trong-ic">' + IC.sao + '</div><b>Chưa lấy danh sách</b>' +
      '<span>Bấm "Lấy cửa hàng đặc biệt" để lấy các cửa hàng Doanh thu đột biến, Hiệu quả giờ công cao và Hôm qua bán chưa tốt theo phân tích của app Hàng hóa.</span></div>';
    return;
  }
  const dem = k => L.ds.filter(x => x.nhom === k);
  const tongChon = L.chon.size;
  const cot = COT.map(k => {
    const ds = dem(k), chonDuoc = ds.filter(x => !x.da_chon), soChon = chonDuoc.filter(x => L.chon.has(x.ma)).length;
    const hetChon = chonDuoc.length > 0 && soChon === chonDuoc.length;
    return '<div class="csq-cot m-' + mauNhom(k) + '">' +
      '<div class="csq-cot-dau"><div class="csq-cot-ten"><i></i><b>' + esc(tenNhom(k)) + '</b><span class="csq-dem">' + ds.length + '</span></div>' +
        (chonDuoc.length ? '<button type="button" class="csq-chon-het" onclick="csqChonNhom(\'' + k + '\',' + (hetChon ? 'false' : 'true') + ')">' + (hetChon ? 'Bỏ chọn' : 'Chọn hết') + '</button>' : '') + '</div>' +
      '<div class="csq-cot-mo">' + esc(NHOM[k].mo) + '</div>' +
      (ds.length ? '<div class="csq-ds">' + ds.map(dongCh).join('') + '</div>' : '<div class="csq-cot-trong">Không có cửa hàng nào</div>') +
    '</div>';
  }).join('');
  const them = L.them.length ? '<div class="csq-cot csq-cot-them m-them"><div class="csq-cot-dau"><div class="csq-cot-ten"><i></i><b>Chọn thêm</b><span class="csq-dem">' + L.them.length + '</span></div></div>' +
      '<div class="csq-ds">' + L.them.map(dongCh).join('') + '</div></div>' : '';
  el.innerHTML = dau('Ngày số liệu ' + esc(ddmmyyyy(L.ngay)) + ' · ' + esc((KV.find(k => k[0] === L.kv) || [0, L.kv])[1]) + ' · doanh thu 30 ngày tới ngày số liệu') +
    dongBao('chon') + '<div class="csq-cots">' + cot + '</div>' + them +
    '<div class="csq-chan">' +
      '<div class="csq-chan-tt">' + (tongChon ? 'Đã chọn <b>' + tongChon + '</b> cửa hàng. Người làm ca tại cửa hàng ngày ' + esc(ddmm(L.ngay)) + ' sẽ nhận thông báo khi mở app.' : 'Chưa chọn cửa hàng nào.') + '</div>' +
      '<button type="button" class="ns-nut-chinh nsh-nut csq-nut-gui" id="csq-nut-gui" onclick="csqGui()"' + (tongChon && !S.dangGui ? '' : ' disabled') + '>' + IC.gui +
        '<span>' + (S.dangGui ? 'Đang gửi…' : 'Gửi thông báo cho ' + tongChon + ' cửa hàng') + '</span></button>' +
    '</div>';
}

window.csqChon = function(ma){
  const x = S.lay.ds.concat(S.lay.them).find(y => y.ma === ma); if (!x || x.da_chon) return;
  if (S.lay.chon.has(ma)) S.lay.chon.delete(ma); else S.lay.chon.add(ma);
  veChon();
};
window.csqChonNhom = function(k, bat){
  S.lay.ds.filter(x => x.nhom === k && !x.da_chon).forEach(x => { if (bat) S.lay.chon.add(x.ma); else S.lay.chon.delete(x.ma); });
  veChon();
};
window.csqBoThem = function(ma){
  S.lay.them = S.lay.them.filter(x => x.ma !== ma); S.lay.chon.delete(ma); veChon();
};

window.csqGui = async function(){
  if (S.dangGui) return;
  const tat = S.lay.ds.concat(S.lay.them);
  const ds = tat.filter(x => S.lay.chon.has(x.ma) && !x.da_chon);
  if (!ds.length) return;
  const n = ds.length, nv = ds.reduce((a, x) => a + (Number(x.so_nv) || 0), 0);
  const ok = await appConfirm('Gửi thông báo Chia sẻ bán hàng cho ' + n + ' cửa hàng (khoảng ' + nv + ' người làm ca ngày ' + ddmm(S.lay.ngay) + ')?',
    { title: 'Gửi thông báo', okLabel: 'Gửi thông báo' });
  if (!ok) return;
  S.dangGui = true; veChon();
  try {
    const d = await rpc('fn_cs_admin_tao', { p_ma: SESSION.ma, p_ngay: S.lay.ngay,
      p_ds: ds.map(x => ({ ma_ch: x.ma, nhom: x.nhom || 'them', so_lieu: x.so_lieu || {} })) });
    ds.forEach(x => { x.da_chon = true; S.lay.chon.delete(x.ma); });
    baoThe('chon', 'Đã gửi thông báo cho ' + ((d && d.so_cua_hang) || n) + ' cửa hàng · ' + ((d && d.so_thong_bao) || 0) + ' người nhận thông báo trong app.');
    if (S.ngay !== S.lay.ngay) { S.ngay = S.lay.ngay; const i = document.getElementById('csq-ngay'); if (i) i.value = S.ngay; }
    taiTd(false);
  } catch(e){
    if (typeof nsHopLoi === 'function') nsHopLoi('Chưa gửi được thông báo', loiText(e), { thuLai: () => csqGui() });
    else bao(loiText(e), 'err');
  }
  S.dangGui = false; veChon();
};

// thêm tay cửa hàng
function _modal(){
  let r = document.getElementById('csq-modal-root');
  if (!r) { r = document.createElement('div'); r.id = 'csq-modal-root'; r.className = 'ns18'; document.body.appendChild(r); }
  return r;
}
function _escPhim(ev){ if (ev.key === 'Escape') csqDong(); }
function dauHop(ten, phu){
  return '<div class="nsh-hop-dau"><div class="csq-hop-ten"><h3>' + ten + '</h3><p>' + phu + '</p></div><button type="button" class="nsh-icon" aria-label="Đóng" onclick="csqDong()">' + IC.bo + '</button></div>';
}
function moHop(html, cls){
  _modal().innerHTML = '<div class="nsh-nen csq-ov" onclick="if(event.target===this)csqDong()"><div class="nsh-hop csq-modal ' + (cls || '') + '">' + html + '</div></div>';
  document.addEventListener('keydown', _escPhim);
  if (typeof nsXetKhoaCuon === 'function') setTimeout(nsXetKhoaCuon, 30);
}
window.csqDong = function(){
  const r = document.getElementById('csq-modal-root'); if (r) { r.querySelectorAll('audio').forEach(a => { try { a.pause(); } catch(e){} }); r.innerHTML = ''; }
  document.removeEventListener('keydown', _escPhim);
  if (typeof nsXetKhoaCuon === 'function') setTimeout(nsXetKhoaCuon, 30);
};
const _them = { q: '' };
window.csqMoThem = function(){
  if (!S.lay.ngay) return;
  _them.q = '';
  moHop(
    dauHop('Thêm cửa hàng', esc((KV.find(k => k[0] === S.lay.kv) || [0, S.lay.kv])[1]) + ' · ngày số liệu ' + esc(ddmm(S.lay.ngay))) +
    '<div class="nsh-hop-than csq-them">' +
      '<div><input type="search" class="nsh-o tim" id="csq-them-q" placeholder="Tìm tên hoặc mã cửa hàng" oninput="csqTimThem(this.value)" autocomplete="off"></div>' +
      '<div id="csq-them-ds" class="csq-them-ds"></div>' +
    '</div>', 'csq-modal-them');
  veThem();
  setTimeout(() => { const i = document.getElementById('csq-them-q'); if (i && window.innerWidth > 700) i.focus(); }, 60);
};
window.csqTimThem = function(v){ _them.q = v || ''; veThem(); };
function veThem(){
  const el = document.getElementById('csq-them-ds'); if (!el) return;
  const co = new Set(S.lay.ds.concat(S.lay.them).map(x => x.ma));
  const q = _them.q.trim();
  let ds = S.lay.tatCa.filter(x => !co.has(x.ma));
  if (q) ds = ds.filter(x => { const t = (x.ten || '') + ' ' + (x.ma || ''); return typeof t.nsCo === 'function' ? t.nsCo(q) : t.toLowerCase().includes(q.toLowerCase()); });
  if (!ds.length) { el.innerHTML = '<div class="csq-trong nho">' + (S.lay.tatCa.length ? 'Không có cửa hàng phù hợp.' : 'Chưa có danh sách cửa hàng của khu vực.') + '</div>'; return; }
  el.innerHTML = ds.slice(0, 80).map(x => {
    const sl = x.so_lieu || {};
    return '<button type="button" class="csq-them-o" onclick="csqThem(\'' + jsq(x.ma) + '\')">' +
      '<div class="csq-them-tt"><b>' + esc(x.ten || x.ma) + '</b><small>' + esc(x.ma) + ' · TB/ngày ' + esc(tien(sl.tb30 != null ? sl.tb30 : (sl.r30 || 0) / 30)) + ' · hôm qua ' + esc(tien(sl.dt_hq)) + '</small></div>' +
      chipNhom(x.nhom, x.nhom_ten) + (x.da_chon ? '<span class="csq-tag xanh">Đã gửi</span>' : '') +
      '<span class="csq-them-cong">' + IC.cong + '</span></button>';
  }).join('') + (ds.length > 80 ? '<div class="csq-trong nho">Còn ' + (ds.length - 80) + ' cửa hàng, gõ để tìm.</div>' : '');
}
window.csqThem = function(ma){
  const x = S.lay.tatCa.find(y => y.ma === ma); if (!x) return;
  const y = Object.assign({}, x, { _them: true, nhom: x.nhom || 'them' });
  S.lay.them.push(y); if (!y.da_chon) S.lay.chon.add(y.ma);
  baoThe('chon', 'Đã thêm ' + (x.ten || x.ma) + ' vào nhóm Chọn thêm.');
  csqDong(); veChon();
};

// ═══ 2. THEO DÕI ═══════════════════════════════════════════════════════
// [v18.279] báo cáo tổng hợp tách theo khu vực đang chọn
function kvTh(){ return S.kv === 'Hồ Chí Minh' ? 'TP.HCM' : S.kv === 'Đông Nam Bộ' ? 'Miền Đông' : S.kv; }
async function taiTd(lanDau){
  S.td.tai = true; S.td.loi = ''; veTd();
  const ngay = S.ngay, kv = S.kv;
  try {
    const [d, th] = await Promise.all([
      rpc('fn_cs_admin_ds', { p_ma: SESSION.ma, p_ngay: ngay }),
      rpc('fn_cs_tong_hop', { p_ma: SESSION.ma, p_ngay: ngay, p_kv: kvTh() }).catch(() => ({ loi: true }))
    ]);
    if (ngay !== S.ngay || kv !== S.kv) return;
    S.td.th = (th && th.bc) || null; S.td.thTt = (th && th.tt) || null; S.td.thLoi = !!(th && th.loi);
    S.td.ds = (d && Array.isArray(d.ds)) ? d.ds : [];
    S.td.ngayCo = (d && Array.isArray(d.ngay_co)) ? d.ngay_co : [];
    S.td.daTai = true;
  } catch(e){ if (ngay !== S.ngay || kv !== S.kv) return; S.td.loi = loiText(e); }
  S.td.tai = false; veTd();
  // ngày hôm qua chưa có cửa hàng nào → tự lấy danh sách một lần cho nhanh
  if (lanDau && !S.td.loi && !S.td.ds.length && !S.lay.ngay && !S.tuLay && S.ngay === homNayVN(1)) { S.tuLay = true; if (!S.tabTay) csqTab('chon', true); csqLay(); }
}
const TT = {
  chua:    ['Chưa xem', 'xam'],
  da_hieu: ['Đã xem', 'vang'],
  nhap:    ['Đang làm', 'lam'],
  da_gui:  ['Đã gửi', 'xanh']
};
function veTd(){
  const el = document.getElementById('csq-td'); if (!el) return;
  veNutBc();
  const T = S.td;
  const ngayCo = T.ngayCo.filter(x => x !== S.ngay).slice(0, 6);
  const dau = '<div class="csq-the-dau"><div class="csq-the-tt"><div><b>Theo dõi chia sẻ</b><small>Ngày số liệu ' + esc(ddmmyyyy(S.ngay)) + '</small></div></div>' +
    (ngayCo.length ? '<div class="csq-ngay-co"><span>Ngày khác</span>' + ngayCo.map(x => '<button type="button" onclick="csqChonNgay(\'' + esc(x) + '\')">' + esc(ddmm(x)) + '</button>').join('') + '</div>' : '') + '</div>';
  if (T.tai && !T.daTai) { el.innerHTML = dau + '<div class="csq-cho"><span class="csq-xoay"></span>Đang tải…</div>'; return; }
  if (T.loi) { el.innerHTML = dau + loiHtml(T.loi, 'csqTaiTd()'); return; }
  const ds = T.ds;
  if (!ds.length) {
    el.innerHTML = dau + '<div class="csq-trong"><div class="csq-trong-ic">' + IC.cau + '</div><b>Chưa có cửa hàng nào cho ngày ' + esc(ddmm(S.ngay)) + '</b><span>Chọn cửa hàng rồi bấm "Gửi thông báo".</span><button type="button" class="nsh-nut phu nho" onclick="csqTab(\'chon\')">' + IC.sao + '<span>Chọn cửa hàng</span></button></div>';
    return;
  }
  let nguoi = 0, hieu = 0, gui = 0;
  ds.forEach(d => (d.nguoi || []).forEach(p => { nguoi++; if (p.trang_thai !== 'chua') hieu++; if (p.trang_thai === 'da_gui') gui++; }));
  const tyLe = nguoi ? Math.round(gui * 100 / nguoi) : 0;
  const chGui = ds.filter(d => (d.nguoi || []).some(p => p.trang_thai === 'da_gui')).length;
  const soO = (n, t, s) => '<div class="nsh-so csq-so"><span>' + t + '</span><b>' + n + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</div>';
  const tong = '<div class="nsh-so-luoi csq-sos">' +
    soO(ds.length, 'Cửa hàng', chGui + ' cửa hàng đã có bản gửi') +
    soO(nguoi, 'Người làm ca', 'ngày ' + ddmm(S.ngay)) +
    soO(hieu, 'Đã xem', nguoi ? Math.round(hieu * 100 / nguoi) + '% người làm ca' : '') +
    soO(gui, 'Đã gửi', '') +
    '<div class="nsh-so csq-so csq-so-tl"><span>Tỷ lệ gửi</span><b>' + tyLe + '%</b><div class="csq-tl"><span style="width:' + tyLe + '%"></span></div></div>' +
  '</div>';
  const coNhom = ['tat'].concat(['cao_db', 'gio_cong', 'thap_db', 'cao', 'thap', 'them', 'tu_do'].filter(k => ds.some(d => d.nhom === k)));
  if (!coNhom.includes(T.loc)) T.loc = 'tat';
  const loc = '<div class="csq-loc">' +
    '<div class="nsh-chips csq-seg">' + coNhom.map(k => {
      const n = k === 'tat' ? ds.length : ds.filter(d => d.nhom === k).length;
      return '<button type="button" class="nsh-chip' + (T.loc === k ? ' on' : '') + '" onclick="csqLocTd(\'' + k + '\')">' + esc(k === 'tat' ? 'Tất cả' : (k === 'gio_cong' ? 'Giờ công cao' : tenNhom(k))) + '<i>' + n + '</i></button>';
    }).join('') + '</div>' +
    '<label class="csq-chk"><input type="checkbox"' + (T.chua ? ' checked' : '') + ' onchange="csqLocChua(this.checked)"><span class="csq-box">' + IC.ok + '</span><span>Chỉ cửa hàng chưa có bản gửi</span></label>' +
  '</div>';
  const hien = ds.filter(d => (T.loc === 'tat' || d.nhom === T.loc) && (!T.chua || !(d.nguoi || []).some(p => p.trang_thai === 'da_gui')));
  const the = hien.length ? hien.map(veDot).join('') : '<div class="csq-trong nho">Không có cửa hàng phù hợp bộ lọc.</div>';
  el.innerHTML = dau + dongBao('td') + tong + loc + '<div class="csq-dots">' + the + '</div>' + (T.tai ? '<div class="csq-dang-lai"><span class="csq-xoay nho"></span>Đang cập nhật…</div>' : '');
}
window.csqTaiTd = function(){ taiTd(false); };
window.csqLocTd = function(k){ S.td.loc = k || 'tat'; veTd(); };
window.csqLocChua = function(b){ S.td.chua = !!b; veTd(); };
window.csqChonNgay = function(v){ const i = document.getElementById('csq-ngay'); if (i) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } csqDoiNgay(v); };

function veDot(d){
  const ng = d.nguoi || [], gui = ng.filter(p => p.trang_thai === 'da_gui').length, pt = ng.length ? Math.round(gui * 100 / ng.length) : 0;
  const sl = d.so_lieu || {}, id = Number(d.id) || 0;
  const nguoiHtml = ng.length ? ng.map(p => {
    const tt = TT[p.trang_thai] || TT.chua, coMo = !!(p.goi || p.trang_thai === 'da_gui');
    const tu = (p.ten || p.ma_nv || '').trim().split(/\s+/), chu = tu[tu.length - 1] || '?';
    const ngan = tu.length > 2 ? tu.slice(-2).join(' ') : tu.join(' ');
    return '<button type="button" class="csq-ng tt-' + esc(p.trang_thai || 'chua') + (coMo ? ' mo' : '') + '" title="' + esc((p.ten || '') + ' · ' + p.ma_nv) + '"' + (coMo ? ' onclick="csqXemNguoi(' + id + ',\'' + jsq(p.ma_nv) + '\')"' : ' disabled') + '>' +
      '<span class="csq-av">' + esc(chu.charAt(0).toUpperCase()) + '</span>' +
      '<span class="csq-ng-tt"><b>' + esc(ngan) + '</b><span class="csq-tt t-' + tt[1] + '"><i></i>' + esc(tt[0]) + (p.trang_thai === 'da_gui' && p.gui_luc ? ' ' + esc(gioPhut(p.gui_luc)) : '') + '</span></span>' +
      (coMo ? '<span class="csq-ng-mo">' + IC.mo + '</span>' : '') + '</button>';
  }).join('') : '<div class="csq-trong nho">Không có ai chấm công tại cửa hàng ngày ' + esc(ddmm(d.ngay)) + '.</div>';
  return '<article class="nsh-the csq-dot' + (d.bat === false ? ' tat' : '') + '">' +
    '<div class="csq-dot-dau">' +
      '<div class="csq-dot-tt"><div class="csq-dot-ten"><b>' + esc(d.ten_ch || d.ma_ch) + '</b>' + chipNhom(d.nhom, d.nhom_ten) + (d.bat === false ? '<span class="csq-tag mo">Đã gỡ</span>' : '') + '</div>' +
        '<small>' + esc(d.ma_ch) + ' · hôm qua ' + esc(tien(sl.dt_hq)) + ' · TB/ngày ' + esc(tien(sl.tb30 != null ? sl.tb30 : (sl.r30 || 0) / 30)) +
        (d.nhom === 'gio_cong' && sl.dt_gio7 ? ' · mỗi giờ công ' + esc(tien(sl.dt_gio7)) : '') + '</small></div>' +
      '<div class="csq-dot-tien"><div class="csq-dot-so"><b>' + gui + '</b>/' + ng.length + '<span>đã gửi</span></div><div class="csq-tl"><span style="width:' + pt + '%"></span></div></div>' +
    '</div>' +
    '<div class="csq-ngs">' + nguoiHtml + '</div>' +
    '<div class="csq-dot-nut">' +
      '<button type="button" class="ns-nut-phu nsh-nut phu nho csq-nut-nho" onclick="csqXemThu(' + id + ')">' + IC.xem + '<span>Xem thử</span></button>' +
      (d.bat === false
        ? '<button type="button" class="ns-nut-phu nsh-nut phu nho csq-nut-nho" onclick="csqBat(' + id + ',true)">' + IC.tai + '<span>Bật lại</span></button>'
        : '<button type="button" class="ns-nut-phu nsh-nut phu nho csq-nut-nho csq-nut-go" onclick="csqBat(' + id + ',false)">' + IC.go + '<span>Gỡ cửa hàng</span></button>') +
    '</div>' +
  '</article>';
}

window.csqBat = async function(id, bat){
  const d = S.td.ds.find(x => Number(x.id) === Number(id)); if (!d) return;
  if (!bat) {
    const ok = await appConfirm('Gỡ ' + (d.ten_ch || d.ma_ch) + ' khỏi danh sách ngày ' + ddmm(d.ngay) + '? Nhân viên sẽ không thấy mục chia sẻ của cửa hàng này nữa; bản đã gửi vẫn được giữ.',
      { title: 'Gỡ cửa hàng', okLabel: 'Gỡ cửa hàng', danger: true });
    if (!ok) return;
  }
  try {
    await rpc('fn_cs_admin_bat', { p_ma: SESSION.ma, p_dot_id: id, p_bat: !!bat });
    baoThe('td', (bat ? 'Đã bật lại ' : 'Đã gỡ ') + (d.ten_ch || d.ma_ch) + '.');
    const x = S.lay.ds.concat(S.lay.them).find(y => y.ma === d.ma_ch && S.lay.ngay === d.ngay);
    if (x) { x.da_chon = !!bat; veChon(); }
    taiTd(false);
  } catch(e){ bao(loiText(e), 'err'); }
};

window.csqXemThu = function(id){
  const d = S.td.ds.find(x => Number(x.id) === Number(id)); if (!d) return;
  if (!(window.CS && typeof CS.moTroChuyen === 'function')) { bao('Màn trò chuyện chưa sẵn sàng, anh chị tải lại trang giúp.', 'err'); return; }
  CS.moTroChuyen({
    id: d.id, ngay: d.ngay, han: d.han || null, ma_ch: d.ma_ch, ten_ch: d.ten_ch, nhom: d.nhom, nhom_ten: d.nhom_ten || tenNhom(d.nhom),
    so_lieu: d.so_lieu || {}, cau: d.cau || [], mo_dau: d.mo_dau || '', trang_thai: 'chua', tra_loi: null, so_am: 0, hieu_luc: null, nhac_luc: null
  }, { xemThu: true });
};

// ═══ [v18.266] ĐỌC GỘP BÁO CÁO AI — một nút, đọc liền tất cả, in được ═══
function dsBc(){
  const a = [];
  S.td.ds.forEach(d => (d.nguoi || []).forEach(p => { if (p.trang_thai === 'da_gui' && p.goi && p.goi.bao_cao) a.push({ d, p, bc: p.goi.bao_cao }); }));
  return a.sort((x, y) => String(x.d.ten_ch).localeCompare(String(y.d.ten_ch), 'vi') || String(x.p.gui_luc).localeCompare(String(y.p.gui_luc)));
}
function veNutBc(){
  const el = document.getElementById('csq-nut-bc'); if (!el) return;
  const n = dsBc().length;
  const th = S.td.th;
  const dong = (ten, mo, js, ic, duoi) => '<button type="button" class="nsh-dong csq-doc-bc"' + (js ? ' onclick="' + js + '"' : ' disabled') + '><span class="nsh-dong-ic">' + ic + '</span><span class="nsh-dong-chu"><b>' + ten + '</b><span>' + mo + '</span></span>' + (duoi || '') + (js ? MUI : '') + '</button>';
  const nutTh = th ? dong('Báo cáo tổng hợp', esc(th.khu_vuc) + ' ngày ' + esc(ddmm(th.ngay)) + (th.tom_tat ? ' · ' + esc(th.tom_tat) : ''), 'csqDocTh()', IC.ai, thDangLam() ? '<span class="csq-xoay nho"></span>' : '')
    : (S.td.daTai && !S.td.tai && !S.td.thLoi) ? dong('Báo cáo tổng hợp', esc(kvTh()) + ' chưa có, AI tự viết khi có từ 3 người gửi', '', IC.ai)
    : S.td.thLoi ? dong('Báo cáo tổng hợp', 'Chưa tải được, bấm để thử lại', 'csqTaiTd()', IC.tai) : '';
  el.innerHTML = '<div class="nsh-ds csq-bcs">' + nutTh + dong('Báo cáo từng nhân viên',
    S.td.tai && !S.td.daTai ? 'Đang tải…' : n ? n + ' nhân viên đã gửi · ngày ' + esc(ddmm(S.ngay)) : 'Chưa có báo cáo nào ngày ' + esc(ddmm(S.ngay)), n ? 'csqDocBc()' : '', IC.cau, n ? '<span class="nsh-nhan-tt dat">' + n + '</span>' : '') + '</div>';
  if ((n || th) && !S.td.tai && window._csqMoBc) { window._csqMoBc = false; setTimeout(th ? window.csqDocTh : window.csqDocBc, 60); }
}
function bcHtml1(x, nut){
  const d = x.d, p = x.p, bc = x.bc, sl = d.so_lieu || {}, dg = bc.danh_gia || {}, ht = (bc.can_ho_tro || []).filter(Boolean);
  const co = sl.dt_hq != null;
  return '<article class="csq-b1"><header><h3>' + esc(d.ten_ch || d.ma_ch) + '</h3><p>' + esc(p.ten || p.ma_nv) + ' · ' + esc(p.ma_nv) + ' · gửi lúc ' + esc(gioPhut(p.gui_luc)) + '</p>' +
      (co ? '<p class="so">Doanh thu ngày ' + esc(ddmm(d.ngay)) + ': <b>' + esc(tien(sl.dt_hq)) + '</b> · ' + (Number(sl.don_hq) || 0) + ' đơn · trung bình 30 ngày <b>' + esc(tien(sl.tb30 != null ? sl.tb30 : (sl.r30 || 0) / 30)) + '/ngày</b></p>' : '') + '</header>' +
    (bc.mo_dau ? '<p class="mo">' + esc(bc.mo_dau) + '</p>' : '') +
    '<dl>' + (bc.y || []).map(i => '<dt>' + esc(i.chu_de || '') + '</dt><dd>' + esc(i.noi_dung || '') + '</dd>').join('') + '</dl>' +
    (ht.length ? '<div class="ht"><b>Cần hỗ trợ</b><ul>' + ht.map(h => '<li>' + esc(h) + '</li>').join('') + '</ul></div>' : '') +
    (dg.nam_so_lieu ? '<p class="dg"><b>Nắm số liệu: ' + esc(dg.nam_so_lieu) + '.</b> ' + esc(dg.nhan_xet || '') + '</p>' : '') +
    (nut ? '<button type="button" class="ns-nut-phu nsh-nut phu nho csq-nut-nho" onclick="csqXemNguoi(' + Number(d.id) + ',\'' + jsq(p.ma_nv) + '\')">' + IC.nghe + '<span>Nghe ghi âm và xem lời gốc</span></button>' : '') + '</article>';
}
window.csqDocBc = function(){
  const a = dsBc(); if (!a.length) return;
  moHop(dauHop('Báo cáo AI từ cửa hàng', a.length + ' nhân viên · ngày ' + esc(ddmm(S.ngay))) +
    '<div class="nsh-hop-than csq-xem csq-doc">' + a.map(x => bcHtml1(x, true)).join('') + '</div><div class="nsh-hop-chan"><button type="button" class="ns-nut-chinh nsh-nut csq-in" onclick="csqInBc()">' + IC.in + '<span>In hoặc lưu PDF</span></button></div>', 'csq-modal-xem');
};
// Chữ có dấu (## tiêu đề, | bảng |, - ý, 1. ý, **đậm**) → HTML; mọi chữ đều qua esc()
function mdHtml(md){
  const dam = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const o = l => l.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim());
  return String(md || '').split(/\n\s*\n/).map(k => {
    const d = k.trim().split('\n').filter(Boolean); if (!d.length) return '';
    if (/^## /.test(d[0])) return '<h3>' + dam(d[0].slice(3)) + '</h3>';
    if (d[0][0] === '|') {
      const dau = o(d[0]);
      return '<div class="csq-th-bang' + (dau.length > 2 ? ' rong' : '') + '"><table><thead><tr>' + dau.map(x => '<th>' + dam(x) + '</th>').join('') + '</tr></thead><tbody>' +
        d.slice(2).map(l => '<tr>' + o(l).map(x => '<td' + (/^[+-]\d+%$/.test(x) ? ' class="' + (x[0] === '+' ? 'tang' : 'giam') + '"' : /^[+-]?\d/.test(x) && x.length < 22 ? ' class="so"' : '') + '>' + dam(x) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    }
    if (/^- /.test(d[0])) return '<ul>' + d.map(l => '<li>' + dam(l.slice(2)) + '</li>').join('') + '</ul>';
    if (/^\d+\. /.test(d[0])) return '<ol>' + d.map(l => '<li>' + dam(l.replace(/^\d+\. /, '')) + '</li>').join('') + '</ol>';
    return '<p>' + dam(d.join(' ')) + '</p>';
  }).join('');
}
// [v18.267] báo cáo tổng hợp có phân tích (bảng cs_tong_hop · RPC fn_cs_tong_hop)
window.csqDocTh = function(){
  const th = S.td.th; if (!th) return; const n = dsBc().length;
  moHop(dauHop('Báo cáo tổng hợp', esc(th.khu_vuc) + ' · ngày ' + esc(ddmmyyyy(th.ngay)) + ' · cập nhật ' + esc(gioPhut(th.sua_luc))) +
    '<div class="nsh-hop-than csq-xem csq-doc"><div class="csq-th-nut">' +
      '<button type="button" class="ns-nut-phu nsh-nut phu" id="csq-th-cn" onclick="csqCapNhatTh()"' + (thDangLam() ? ' disabled' : '') + '>' + thNhanNut() + '</button>' +
      (n && th.ngay === S.ngay ? '<button type="button" class="ns-nut-phu nsh-nut phu" onclick="csqDocBc()">Xem ' + n + ' báo cáo từng nhân viên</button>' : '') + '</div><p class="csq-th-ghi" id="csq-th-ghi">' + thGhi() + '</p>' +
      '<article class="csq-th">' + mdHtml(th.noi_dung) + '</article></div><div class="nsh-hop-chan"><button type="button" class="ns-nut-chinh nsh-nut" onclick="csqInTh()">' + IC.in + '<span>In hoặc lưu PDF</span></button></div>', 'csq-modal-xem csq-modal-th');
};
// [v18.268] AI tự cập nhật: lịch 10 phút ở máy chủ; nút này để cập nhật ngay
function thDangLam(){ return !!(S.td.thTt && S.td.thTt.trang_thai === 'dang_lam'); }
function thNhanNut(){ return thDangLam() ? 'AI đang viết, khoảng 1 phút…' : 'Cập nhật ngay bằng AI'; }
function thGhi(){
  const th = S.td.th || {}, moi = Number(th.moi) || 0;
  return (moi ? 'Có ' + moi + ' bản gửi mới chưa gộp vào báo cáo. ' : 'Đã gộp hết các bản nhân viên đã gửi. ') + 'AI tự cập nhật khoảng 10 phút một lần khi có người gửi thêm.';
}
let _thHen = 0;
async function thTheoDoi(ngay, cu, lan){
  clearTimeout(_thHen); const kv = kvTh();
  let d = null; try { d = await rpc('fn_cs_tong_hop', { p_ma: SESSION.ma, p_ngay: ngay, p_kv: kv }); } catch(e){}
  if (kv !== kvTh()) return;
  if (S.ngay !== ngay && (S.td.th || {}).ngay !== ngay) return;
  if (d) { S.td.th = d.bc || S.td.th; S.td.thTt = d.tt || null; }
  if (thDangLam() && lan < 60) { _thHen = setTimeout(() => thTheoDoi(ngay, cu, lan + 1), 5000); return; }
  veNutBc();
  const mo = document.querySelector('#csq-modal-root .csq-modal-th'); if (!mo) return;
  if (S.td.th && S.td.th.sua_luc !== cu) csqDocTh();
  else { const b = document.getElementById('csq-th-cn'), g = document.getElementById('csq-th-ghi'); if (b) { b.disabled = false; b.textContent = thNhanNut(); } if (g) g.textContent = 'AI chưa cập nhật được, bản cũ vẫn giữ nguyên. Anh chị bấm lại sau ít phút.'; }
}
window.csqCapNhatTh = async function(){
  const th = S.td.th; if (!th || thDangLam()) return;
  S.td.thTt = { trang_thai: 'dang_lam' };
  const b = document.getElementById('csq-th-cn'), g = document.getElementById('csq-th-ghi'); if (b) { b.disabled = true; b.textContent = thNhanNut(); }
  try {
    const h = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }; if (SESSION && SESSION.phien) h['x-phien'] = SESSION.phien;
    const q = await fetch(SUPABASE_URL + '/functions/v1/chia-se-tong', { method: 'POST', headers: h, body: JSON.stringify({ viec: 'tong_hop', ma: SESSION.ma, ngay: th.ngay, kv: th.khu_vuc }) });
    const j = await q.json().catch(() => ({})); if (!q.ok || !j.ok) throw new Error(j.loi || 'Máy chủ báo lỗi ' + q.status + '.');
    veNutBc(); _thHen = setTimeout(() => thTheoDoi(th.ngay, th.sua_luc, 0), 5000);
  } catch(e){ S.td.thTt = null; if (b) { b.disabled = false; b.textContent = thNhanNut(); } if (g) g.textContent = 'Chưa cập nhật được: ' + loiText(e); veNutBc(); }
};
window.csqInTh = function(){
  const th = S.td.th; if (!th) return;
  inTrang('Bao cao tong hop ' + th.ngay, '<h1>' + esc(th.tieu_de) + '</h1><div class="th">' + mdHtml(th.noi_dung) + '</div>');
};
window.csqInBc = function(){
  const a = dsBc(); if (!a.length) return;
  inTrang('Bao cao chia se ban hang ' + S.ngay, '<h1>Báo cáo chia sẻ bán hàng ngày ' + esc(ddmmyyyy(S.ngay)) + '</h1><p>' + a.length + ' nhân viên đã gửi. Nội dung do trợ lý AI biên tập từ lời nhân viên.</p>' + a.map(x => bcHtml1(x, false)).join(''));
};
function inTrang(ten, than){
  const cu = document.getElementById('csq-khung-in'); if (cu) cu.remove();
  const f = document.createElement('iframe'); f.id = 'csq-khung-in'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  document.body.appendChild(f);
  const w = f.contentWindow, t = w.document;
  t.open(); t.write('<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>' + esc(ten) + '</title><style>@page{size:A4;margin:14mm}body{font:12pt/1.45 Arial,sans-serif;color:#111;margin:0}h1{font-size:17pt;margin:0 0 2mm}h3{font-size:14pt;margin:0}p{margin:1mm 0}.csq-b1{border-top:1.5pt solid #12305A;padding:4mm 0 5mm}header{break-inside:avoid;break-after:avoid}.mo{font-weight:bold;margin:2mm 0}dl{margin:2mm 0}dt{font-weight:bold;color:#12305A;break-after:avoid}dd{margin:0 0 2mm;break-inside:avoid}.ht,.dg{break-inside:avoid;border:1pt solid #999;padding:2mm 3mm;margin:2mm 0}ul{margin:1mm 0 0;padding-left:6mm}.th h3{color:#12305A;margin:5mm 0 2mm;break-after:avoid}.th table{width:100%;border-collapse:collapse;margin:2mm 0 3mm;font-size:11pt}.th th,.th td{border:.75pt solid #888;padding:1.5mm 2mm;text-align:left;vertical-align:top}.th th{background:#F1F6FC}.th tr,.th li{break-inside:avoid}.th p{margin:2mm 0}.th ol,.th ul{padding-left:7mm;margin:2mm 0}.th li{margin-bottom:1.5mm}</style></head><body>' + than + '</body></html>'); t.close();
  setTimeout(() => { try { w.focus(); w.print(); } catch(e){ bao('Máy này chưa in được, anh mở bằng máy tính giúp.', 'err'); } }, 300);
}

// ─── hộp xem bản đã gửi ───
const _xem = { id: 0, ma: '' };
window.csqXemNguoi = function(id, ma){
  const d = S.td.ds.find(x => Number(x.id) === Number(id)); if (!d) return;
  const p = (d.nguoi || []).find(x => x.ma_nv === ma); if (!p) return;
  _xem.id = id; _xem.ma = ma;
  const g = p.goi || {}, bc = g.bao_cao || null, tt = TT[p.trang_thai] || TT.chua;
  const cau = Array.isArray(g.cau) && g.cau.length ? g.cau : (d.cau || []).map(q => ({ i: q.i, q: q.q, chu: '', am: [] }));
  const coAm = cau.some(c => Array.isArray(c.am) && c.am.length);
  let bcHtml = '';
  if (bc && (bc.tieu_de || bc.mo_dau || (bc.y && bc.y.length))) {
    const y = Array.isArray(bc.y) ? bc.y : [], ht = Array.isArray(bc.can_ho_tro) ? bc.can_ho_tro.filter(Boolean) : [];
    bcHtml = '<div class="csq-bc">' +
      '<div class="csq-bc-nhan">' + IC.ai + '<span>' + (bc.nguon === 'LUAT' ? 'Bản tổng hợp tự động' : 'Báo cáo do trợ lý AI biên tập') + '</span></div>' +
      (bc.tieu_de ? '<h3>' + esc(bc.tieu_de) + '</h3>' : '') +
      (bc.mo_dau ? '<p class="csq-bc-mo">' + esc(bc.mo_dau) + '</p>' : '') +
      (y.length ? '<ul class="csq-bc-y">' + y.map(it => typeof it === 'string'
          ? '<li><span>' + esc(it) + '</span></li>'
          : '<li>' + (it.chu_de ? '<b>' + esc(it.chu_de) + '</b>' : '') + '<span>' + esc(it.noi_dung || '') + '</span></li>').join('') + '</ul>' : '') +
      (ht.length ? '<div class="csq-bc-ht"><div class="csq-bc-ht-t">' + IC.ho + '<span>Cửa hàng cần hỗ trợ</span></div><ul>' + ht.map(x => '<li>' + esc(typeof x === 'string' ? x : (x.noi_dung || x.chu_de || '')) + '</li>').join('') + '</ul></div>' : '') +
      (bc.loi_cam_on ? '<p class="csq-bc-cam">' + esc(bc.loi_cam_on) + '</p>' : '') +
      (bc.danh_gia && (bc.danh_gia.nam_so_lieu || bc.danh_gia.nhan_xet) ? '<div class="csq-bc-dg"><b>Đánh giá nắm số liệu (chỉ quản lý xem):</b> <span class="csq-dg-' + (/rõ/i.test(bc.danh_gia.nam_so_lieu || '') ? 'tot' : /gần/i.test(bc.danh_gia.nam_so_lieu || '') ? 'vua' : 'kem') + '">' + esc(bc.danh_gia.nam_so_lieu || '') + '</span>' + (bc.danh_gia.nhan_xet ? '<div>' + esc(bc.danh_gia.nhan_xet) + '</div>' : '') + '</div>' : '') +
    '</div>';
  } else if (p.trang_thai === 'da_gui') {
    bcHtml = '<div class="csq-trong nho">Bản này chưa có báo cáo tổng hợp, xem chữ nguyên văn bên dưới.</div>';
  } else {
    bcHtml = '<div class="csq-trong nho">Nhân viên đang trả lời, chưa bấm gửi.</div>';
  }
  const cauHtml = cau.map((c, k) => {
    const am = Array.isArray(c.am) ? c.am : [];
    return '<div class="csq-cau">' +
      '<div class="csq-cau-q"><span class="csq-cau-so">' + (c.i || k + 1) + '</span><span>' + esc(c.q || '') + '</span></div>' +
      '<div class="csq-cau-a' + (c.chu ? '' : ' trong') + '">' + (c.chu ? esc(c.chu) : 'Không có chữ') + (c.giay ? '<small>' + esc(c.giay) + ' giây</small>' : '') + '</div>' +
      (am.length ? '<div class="csq-am" id="csq-am-' + k + '">' + am.map((t, j) =>
        '<button type="button" class="csq-nghe" data-tep="' + esc(t) + '" onclick="csqNghe(this)">' + IC.nghe + '<span>Nghe' + (am.length > 1 ? ' đoạn ' + (j + 1) : ' ghi âm') + '</span></button>').join('') + '</div>' : '') +
    '</div>';
  }).join('');
  moHop(
    dauHop(esc(p.ten || p.ma_nv), esc((d.ten_ch || d.ma_ch) + ' · ' + tenNhom(d.nhom) + ' · ngày ' + ddmm(d.ngay)) +
      ' · ' + esc(tt[0]) + (p.gui_luc ? ' ' + esc(gioPhut(p.gui_luc)) : '')) +
    '<div class="nsh-hop-than csq-xem">' + bcHtml +
      '<div class="csq-phan-t">Câu trả lời nguyên văn' + (coAm ? '<span>có ghi âm</span>' : '') + '</div>' + cauHtml + '</div>' +
      '<div class="nsh-hop-chan csq-xem-nut">' +
        (p.tra_loi_id && p.trang_thai === 'da_gui' ? '<button type="button" class="ns-nut-phu nsh-nut phu" id="csq-nut-day" onclick="csqDayLai(' + Number(p.tra_loi_id) + ')">' + IC.day + '<span>Đẩy lại sang Hàng hóa</span></button>' : '') +
        '<button type="button" class="ns-nut-chinh nsh-nut" onclick="csqDong()">Đóng</button>' +
      '</div>', 'csq-modal-xem');
};

window.csqNghe = async function(btn){
  const tep = btn && btn.getAttribute('data-tep'); if (!tep) return;
  const wrap = btn.parentNode;
  let au = wrap.querySelector('audio[data-tep="' + CSS.escape(tep) + '"]');
  if (au) { try { au.play(); } catch(e){} return; }
  btn.disabled = true; const span = btn.querySelector('span'), cu = span ? span.textContent : '';
  if (span) span.textContent = 'Đang mở…';
  try {
    let url = S.am[tep];
    if (!url) {
      // lấy URL cho mọi tệp trong hộp một lần
      const tat = Array.from(document.querySelectorAll('#csq-modal-root .csq-nghe')).map(b => b.getAttribute('data-tep')).filter(t => t && !S.am[t]);
      const d = await edge({ viec: 'nghe', tep: tat.length ? tat : [tep] });
      (d.ds || []).forEach(x => { if (x && x.tep && x.url) S.am[x.tep] = x.url; });
      url = S.am[tep];
    }
    if (!url) throw new Error('Không mở được tệp ghi âm.');
    au = document.createElement('audio');
    au.controls = true; au.preload = 'auto'; au.src = url; au.setAttribute('data-tep', tep); au.className = 'csq-audio';
    btn.style.display = 'none';
    btn.insertAdjacentElement('afterend', au);
    const p = au.play(); if (p && p.catch) p.catch(() => {});
  } catch(e){
    bao(loiText(e), 'err');
    btn.disabled = false; if (span) span.textContent = cu;
  }
};
window.csqDayLai = async function(id){
  const b = document.getElementById('csq-nut-day'); if (b) b.disabled = true;
  try {
    await rpc('fn_cs_admin_day', { p_ma: SESSION.ma, p_tra_loi_id: id });
    if (b) { b.innerHTML = IC.ok + '<span>Đã đẩy lại sang Hàng hóa</span>'; b.classList.add('xong'); }
  } catch(e){ bao(loiText(e), 'err'); if (b) b.disabled = false; }
};

// ═══ 3. BỘ CÂU HỎI ═════════════════════════════════════════════════════
function veBo(){
  const el = document.getElementById('csq-bo'); if (!el) return;
  const B = S.bo;
  const dau = '<div class="csq-the-dau csq-bo-dau"><div class="csq-the-tt"><div><b>Bộ câu hỏi</b><small>Lời mở đầu và câu hỏi theo từng nhóm cửa hàng</small></div></div></div>';
  if (!B.mo) { el.innerHTML = dau; return; }
  if (B.tai) { el.innerHTML = dau + '<div class="csq-cho"><span class="csq-xoay"></span>Đang tải…</div>'; return; }
  if (B.loi) { el.innerHTML = dau + loiHtml(B.loi, 'csqTaiBo()'); return; }
  const ghi = '<div class="csq-khoa">Có thể chèn số liệu: ' + KHOA_CAU.map(k => '<code>{' + k + '}</code>').join(' ') +
    '<span>Câu dự phòng dùng khi thiếu số liệu. Lời mở đầu: với nhóm bán tốt nên khen và động viên.</span></div>';
  const nhom = B.ds.map(b => {
    const mo = B.dang === b.nhom;
    const n = (b.cau || []).length;
    return '<div class="csq-bn' + (mo ? ' mo' : '') + '">' +
      '<button type="button" class="csq-bn-dau" onclick="csqMoNhom(\'' + jsq(b.nhom) + '\')">' + chipNhom(b.nhom, b.ten) +
        '<span class="csq-bn-mo">' + esc(b.mo_ta || '') + '</span><span class="csq-bn-n">' + n + ' câu</span><span class="csq-bo-mui' + (mo ? ' on' : '') + '">' + IC.mo + '</span></button>' +
      (mo ? veSuaNhom(b) : '<div class="csq-bn-xem">' + (b.mo_dau && b.mo_dau.q ? '<p class="csq-bn-md">' + esc(b.mo_dau.q) + '</p>' : '') +
        '<ol>' + (b.cau || []).map(c => '<li>' + esc(c.q || '') + '</li>').join('') + '</ol></div>') +
    '</div>';
  }).join('');
  el.innerHTML = dau + '<div class="csq-bo-th">' + dongBao('bo') + ghi + nhom + '</div>';
}
function veSuaNhom(b){
  const N = S.bo.nhap[b.nhom] || (S.bo.nhap[b.nhom] = {
    mo_dau: { q: (b.mo_dau && b.mo_dau.q) || '', q0: (b.mo_dau && b.mo_dau.q0) || '', them: Array.isArray(b.mo_dau && b.mo_dau.them) ? b.mo_dau.them.slice() : [] },
    cau: (b.cau || []).map(c => ({ q: c.q || '', q0: c.q0 || '', goi_y: c.goi_y || '' }))
  });
  const k = jsq(b.nhom);
  const o = (nhan, gt, oninput, rows, ph) => '<label class="csq-sua-o"><span>' + nhan + '</span><textarea rows="' + (rows || 2) + '" placeholder="' + esc(ph || '') + '" oninput="' + oninput + '">' + esc(gt) + '</textarea></label>';
  return '<div class="csq-sua">' +
    '<div class="csq-sua-khoi csq-sua-md"><div class="csq-sua-t">Lời mở đầu</div>' +
      o('Nội dung', N.mo_dau.q, 'csqNhap(\'' + k + '\',\'md\',-1,\'q\',this.value)', 3, 'Ví dụ: Chúc mừng cả nhà {ten_ch}! …') +
      '<div class="csq-sua-2">' +
      o('Khi thiếu số liệu', N.mo_dau.q0, 'csqNhap(\'' + k + '\',\'md\',-1,\'q0\',this.value)', 2, 'Không bắt buộc') +
      o('Câu ghép thêm khi đủ số liệu (mỗi dòng một câu)', N.mo_dau.them.join('\n'), 'csqNhap(\'' + k + '\',\'md\',-1,\'them\',this.value)', 2, 'Ví dụ: Doanh thu hôm qua {so_tb4}.') +
      '</div>' +
    '</div>' +
    N.cau.map((c, i) => '<div class="csq-sua-khoi"><div class="csq-sua-t"><span class="csq-cau-so">' + (i + 1) + '</span>Câu hỏi ' + (i + 1) +
        '<span class="csq-sua-nut">' +
          (i > 0 ? '<button type="button" title="Đưa lên" aria-label="Đưa lên" onclick="csqDoiCho(\'' + k + '\',' + i + ',-1)">' + IC.len + '</button>' : '') +
          (N.cau.length > 1 ? '<button type="button" class="xoa" title="Xóa câu" aria-label="Xóa câu" onclick="csqXoaCau(\'' + k + '\',' + i + ')">' + IC.go + '</button>' : '') +
        '</span></div>' +
      o('Câu hỏi', c.q, 'csqNhap(\'' + k + '\',\'cau\',' + i + ',\'q\',this.value)', 2, 'Câu hỏi ngắn, dễ trả lời bằng giọng nói') +
      '<div class="csq-sua-2">' +
      o('Khi thiếu số liệu', c.q0, 'csqNhap(\'' + k + '\',\'cau\',' + i + ',\'q0\',this.value)', 2, 'Không bắt buộc') +
      o('Gợi ý trả lời', c.goi_y, 'csqNhap(\'' + k + '\',\'cau\',' + i + ',\'goi_y\',this.value)', 2, 'Ví dụ: …') +
      '</div>' +
    '</div>').join('') +
    '<div class="csq-sua-chan">' +
      (N.cau.length < 8 ? '<button type="button" class="ns-nut-phu nsh-nut phu nho csq-nut-nho" onclick="csqThemCau(\'' + k + '\')">' + IC.cong + '<span>Thêm câu</span></button>' : '<span class="csq-sua-max">Tối đa 8 câu</span>') +
      '<span class="csq-gian"></span>' +
      '<button type="button" class="ns-nut-phu nsh-nut phu" onclick="csqHuySua(\'' + k + '\')">Hủy</button>' +
      '<button type="button" class="ns-nut-chinh nsh-nut" id="csq-luu-' + esc(b.nhom) + '" onclick="csqLuuBo(\'' + k + '\')">' + IC.luu + '<span>Lưu bộ câu hỏi</span></button>' +
    '</div>' +
  '</div>';
}
window.csqMoBo = function(){ S.bo.mo = !S.bo.mo; if (S.bo.mo && !S.bo.ds.length) csqTaiBo(); else veBo(); };
window.csqTaiBo = async function(){
  S.bo.tai = true; S.bo.loi = ''; veBo();
  try { const d = await rpc('fn_cs_admin_bo_cau', { p_ma: SESSION.ma }); S.bo.ds = Array.isArray(d) ? d : (d && Array.isArray(d.ds) ? d.ds : []); }
  catch(e){ S.bo.loi = loiText(e); }
  S.bo.tai = false; veBo();
};
window.csqMoNhom = function(k){ S.bo.dang = (S.bo.dang === k ? '' : k); veBo(); };
window.csqNhap = function(k, loai, i, truong, v){
  const N = S.bo.nhap[k]; if (!N) return;
  if (loai === 'md') { if (truong === 'them') N.mo_dau.them = String(v || '').split('\n').map(x => x.trim()).filter(Boolean); else N.mo_dau[truong] = v; }
  else if (N.cau[i]) N.cau[i][truong] = v;
};
window.csqThemCau = function(k){ const N = S.bo.nhap[k]; if (!N || N.cau.length >= 8) return; N.cau.push({ q: '', q0: '', goi_y: '' }); veBo(); };
window.csqXoaCau = function(k, i){ const N = S.bo.nhap[k]; if (!N || N.cau.length <= 1) return; N.cau.splice(i, 1); veBo(); };
window.csqDoiCho = function(k, i, d){ const N = S.bo.nhap[k]; if (!N) return; const j = i + d; if (j < 0 || j >= N.cau.length) return; const t = N.cau[i]; N.cau[i] = N.cau[j]; N.cau[j] = t; veBo(); };
window.csqHuySua = function(k){ delete S.bo.nhap[k]; S.bo.dang = ''; veBo(); };
window.csqLuuBo = async function(k){
  const N = S.bo.nhap[k]; if (!N) return;
  const cau = N.cau.map(c => ({ q: String(c.q || '').trim(), q0: String(c.q0 || '').trim(), goi_y: String(c.goi_y || '').trim() }))
    .filter(c => c.q).map(c => { const o = { q: c.q }; if (c.q0) o.q0 = c.q0; if (c.goi_y) o.goi_y = c.goi_y; return o; });
  if (!cau.length) { bao('Bộ câu hỏi cần ít nhất 1 câu.', 'err'); return; }
  if (cau.length > 8) { bao('Bộ câu hỏi tối đa 8 câu.', 'err'); return; }
  const sai = cau.map(c => (c.q + ' ' + (c.q0 || '')).match(/\{([a-z0-9_]+)\}/g) || []).flat().map(x => x.slice(1, -1)).filter(x => !KHOA_CAU.includes(x));
  if (sai.length) { bao('Khóa số liệu không có: {' + sai[0] + '}', 'err'); return; }
  const md = { q: String(N.mo_dau.q || '').trim() };
  if (String(N.mo_dau.q0 || '').trim()) md.q0 = String(N.mo_dau.q0).trim();
  if (N.mo_dau.them && N.mo_dau.them.length) md.them = N.mo_dau.them;
  const b = document.getElementById('csq-luu-' + k); if (b) b.disabled = true;
  try {
    await rpc('fn_cs_admin_bo_cau_luu', { p_ma: SESSION.ma, p_nhom: k, p_cau: cau, p_mo_dau: md.q ? md : null });
    const x = S.bo.ds.find(y => y.nhom === k); if (x) { x.cau = cau; if (md.q) x.mo_dau = md; }
    delete S.bo.nhap[k]; S.bo.dang = '';
    baoThe('bo', 'Đã lưu bộ câu hỏi ' + tenNhom(k) + '. Áp dụng cho các cửa hàng gửi thông báo từ bây giờ.');
    veBo();
  } catch(e){ bao(loiText(e), 'err'); if (b) b.disabled = false; }
};

})();
