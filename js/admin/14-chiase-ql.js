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
const KHOA_CHU = { ten_ch: 'Tên cửa hàng', thu_hq: 'Thứ, ngày', dt_hq: 'Doanh thu hôm qua', don_hq: 'Số đơn hôm qua', tb7: 'Trung bình 7 ngày', tb30: 'Trung bình 30 ngày', dt_gio7: 'Doanh thu mỗi giờ công', so_tb4: 'So với trung bình' };
const KHOA_CAU = Object.keys(KHOA_CHU);

const S = {
  ngay: '', kv: 'Hồ Chí Minh', thKv: 'Hồ Chí Minh', tab: 'td', tabTay: false,
  lay: { tai: false, loi: '', ngay: '', kv: '', ds: [], tatCa: [], chon: new Set(), them: [] },
  td:  { tai: false, loi: '', ds: [], ngayCo: [], daTai: false, kv: 'tat', loc: 'tat', tt: 'tat', q: '', sx: '', nguoc: false, thuTu: [] },
  ng:  null,        // ngăn bên phải đang mở: { loai: 'ch' | 'th' | 'bc', id, ma, tu }
  bo:  { tai: false, loi: '', ds: [], dang: '', nhap: {}, o: null },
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
// số trong bảng: đơn vị (triệu, nghìn) ghi một lần ở tên cột
function trieu(v){ return v == null || isNaN(v) ? '–' : so1(Number(v) / 1e6); }
function tbNgay(sl){ return sl.tb30 != null ? sl.tb30 : sl.r30 ? sl.r30 / 30 : null; }
function rong(){ return window.matchMedia('(min-width:900px)').matches; }
function kvGon(v){
  const t = String(v || '').replace(/^Khu vực\s+/i, '').trim();
  return !t ? '' : /^(TP\.?\s*)?(HCM|Hồ Chí Minh)$/i.test(t) ? 'TP.HCM' : t === 'Miền Đông' ? 'Đông Nam Bộ' : t;
}
function kvCh(d){ return kvGon(d.khu_vuc) || (d.nhom === 'tu_do' ? 'Góp ý tự do' : 'Chưa rõ khu vực'); }
function tenKv(k){ return (KV.find(x => x[0] === k) || [0, k])[1]; }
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
  lui:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  toi:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  tru:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 12h12"/></svg>',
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
const DAU = '<div class="nsh-dau"><div class="nsh-dau-ten">Chia sẻ bán hàng</div><div class="nsh-dau-mo">Chọn cửa hàng, gửi thông báo, đọc báo cáo</div></div>';
function csqInitPage(){
  const root = document.getElementById('csq-root'); if (!root) return;
  csqDong();
  if (typeof coQuyen === 'function' && !coQuyen('chiase.quanly')) {
    root.innerHTML = DAU + '<div class="nsh-ds nsh-trong">Bạn không có quyền xem mục này.</div>';
    return;
  }
  if (!S.ngay) S.ngay = homNayVN(1);
  root.innerHTML = DAU +
    '<div class="csq-hang">' +
      '<div class="nsh-tabs" role="tablist" id="csq-tabs">' + [['td', 'Theo dõi'], ['chon', 'Chọn cửa hàng'], ['bo', 'Bộ câu hỏi']].map(t =>
        '<button type="button" role="tab" class="nsh-tab" data-tab="' + t[0] + '" onclick="csqTab(\'' + t[0] + '\')">' + t[1] + '</button>').join('') + '</div>' +
      '<div class="csq-bar" id="csq-bar">' +
        '<div class="csq-ngay-co" id="csq-ngay-co"></div>' +
        '<label class="csq-o csq-o-ngay"><span>Ngày số liệu</span><input type="date" class="nsh-o" id="csq-ngay" value="' + esc(S.ngay) + '" max="' + esc(homNayVN(0)) + '" onchange="csqDoiNgay(this.value)"></label>' +
        '<label class="csq-o csq-o-kv"><span>Khu vực</span><select class="sel-btn nsh-o" id="csq-kv" onchange="csqDoiKv(this.value)">' +
          KV.map(k => '<option value="' + esc(k[0]) + '"' + (k[0] === S.kv ? ' selected' : '') + '>' + esc(k[1]) + '</option>').join('') +
        '</select></label>' +
        '<button type="button" class="nsh-icon csq-nut-lai" onclick="csqTaiLai()" title="Tải lại" aria-label="Tải lại">' + IC.tai + '</button>' +
        '<button type="button" class="ns-nut-chinh nsh-nut csq-nut-lay" id="csq-nut-lay" onclick="csqLay()">' + IC.sao + '<span>Lấy cửa hàng đặc biệt</span></button>' +
      '</div>' +
    '</div>' +
    '<div class="csq-wrap">' +
      '<div data-muc="td"><div class="csq-tren"><div id="csq-nut-bc"></div><div id="csq-td-so"></div></div><section id="csq-td"></section></div>' +
      '<section data-muc="chon" id="csq-chon"></section>' +
      '<section data-muc="bo" class="csq-bo" id="csq-bo"></section>' +
    '</div>';
  veChon(); veTd(); csqTab(S.tab, true);
  taiTd(true);
}
// [v19] ba màn con; lần đầu ngày hôm qua chưa có cửa hàng thì tự sang màn Chọn cửa hàng
window.csqTab = function(k, tuDong){
  if (S.tab !== k) csqDong();
  S.tab = k; if (!tuDong) S.tabTay = true;
  document.querySelectorAll('#csq-tabs .nsh-tab').forEach(b => { const on = b.dataset.tab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  document.querySelectorAll('#csq-root [data-muc]').forEach(m => { m.hidden = m.dataset.muc !== k; });
  const bar = document.getElementById('csq-bar'); if (bar) { bar.hidden = k === 'bo'; bar.dataset.tab = k; }
  if (k === 'bo') { if (!S.bo.ds.length && !S.bo.tai) csqTaiBo(); else veBo(); }
};
window.csqInitPage = csqInitPage;

window.csqDoiNgay = function(v){
  csqDong();
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
  if (v > homNayVN(0)) v = homNayVN(0);
  S.ngay = v; S.tuLay = false; S.td.ds = []; S.td.ngayCo = S.td.ngayCo || []; S.td.daTai = false;
  // danh sách đã lấy là của ngày khác → bỏ, tránh gửi nhầm ngày
  if (S.lay.ngay !== v && !S.lay.tai) { S.lay.ds = []; S.lay.tatCa = []; S.lay.them = []; S.lay.chon.clear(); S.lay.ngay = ''; S.lay.loi = ''; veChon(); }
  taiTd(true);
};
function boLay(){ S.lay.ds = []; S.lay.tatCa = []; S.lay.them = []; S.lay.chon.clear(); S.lay.ngay = ''; S.lay.kv = ''; S.lay.loi = ''; }
window.csqDoiKv = function(v){
  S.kv = v || 'Hồ Chí Minh';
  if (S.lay.kv !== S.kv && !S.lay.tai) { boLay(); veChon(); }
  if (S.thKv !== S.kv) { S.thKv = S.kv; taiTh(); }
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
    if (S.ngay !== ngay || S.kv !== kv) { S.ngay = ngay; S.kv = kv; S.thKv = kv; const i = document.getElementById('csq-ngay'); if (i) i.value = ngay; const k = document.getElementById('csq-kv'); if (k) k.value = kv; taiTd(false); }
    S.lay.them = giuThem.filter(x => !ds.some(y => y.ma === x.ma));
    S.lay.chon = new Set(ds.filter(x => !x.da_chon).map(x => x.ma).concat(S.lay.them.filter(x => !x.da_chon).map(x => x.ma)));
  } catch(e){ S.lay.loi = loiText(e); }
  S.lay.tai = false; if (nut) nut.disabled = false;
  veChon();
};

// một dòng ứng viên: máy tính là dòng bảng, điện thoại là thẻ (cùng HTML)
function dongCh(x){
  const sl = x.so_lieu || {}, on = S.lay.chon.has(x.ma), da = !!x.da_chon, m = jsq(x.ma), nv = Number(x.so_nv) || 0;
  const phu = [esc(x.ma)]; if (x.rieng) phu.push('có đội sale'); if (x._them && !COT.includes(x.nhom)) phu.push('nhóm ' + esc(x.nhom_ten || tenNhom(x.nhom)));
  return '<div class="nsq-dong csq-c' + (da ? ' da' : on ? ' on' : '') + '" data-ma="' + esc(x.ma) + '"' + (da ? '' : ' role="checkbox" aria-checked="' + on + '" tabindex="0" onclick="csqChon(\'' + m + '\')" onkeydown="if(event.key===\' \'||event.key===\'Enter\'){event.preventDefault();csqChon(\'' + m + '\')}"') + '>' +
    '<span class="csq-box" aria-hidden="true">' + IC.ok + '</span>' +
    '<div class="nsq-ten c-ten"><b>' + esc(x.ten || x.ma) + '</b><span>' + phu.join(' · ') + '</span></div>' +
    '<div class="phai nsq-so c-hq" data-nhan="Hôm qua">' + trieu(sl.dt_hq) + '</div>' +
    '<div class="phai nsq-so c-tb" data-nhan="TB/ngày">' + trieu(tbNgay(sl)) + '</div>' +
    '<div class="phai nsq-so c-don" data-nhan="Số đơn">' + (sl.don_hq != null ? esc(sl.don_hq) : '–') + '</div>' +
    '<div class="phai nsq-so c-gio" data-nhan="Mỗi giờ công">' + (sl.dt_gio7 ? Math.round(sl.dt_gio7 / 1e3).toLocaleString('vi-VN') : '–') + '</div>' +
    '<div class="giua nsq-so c-nv' + (nv ? '' : ' khong') + '" data-nhan="Người làm ca">' + nv + '</div>' +
    '<div class="giua c-tt">' + (da ? '<span class="nsh-nhan-tt dat">Đã gửi</span>'
      : x._them ? '<button type="button" class="nsq-nut hinh" title="Bỏ cửa hàng thêm" aria-label="Bỏ cửa hàng thêm" onclick="event.stopPropagation();csqBoThem(\'' + m + '\')">' + IC.bo + '</button>' : '') + '</div>' +
  '</div>';
}
function oNhom(k){                                   // trạng thái ô chọn cả nhóm: '' · 'on' · 'mot'
  const ds = (k === 'tat' ? S.lay.ds.concat(S.lay.them) : k === 'them' ? S.lay.them : S.lay.ds.filter(x => x.nhom === k)).filter(x => !x.da_chon), n = ds.filter(x => S.lay.chon.has(x.ma)).length;
  return { con: ds.length, n: n, lop: !n ? '' : n === ds.length ? 'on' : 'mot' };
}
function nutNhom(k, ten, dem){
  const o = oNhom(k);
  return '<button type="button" class="csq-gn-nut ' + o.lop + '" data-nhom="' + k + '"' + (o.con ? '' : ' disabled') + ' onclick="csqChonNhom(\'' + k + '\')"><span class="csq-box" aria-hidden="true">' + (o.lop === 'mot' ? IC.tru : IC.ok) + '</span><b>' + ten + '</b>' + (dem == null ? '' : '<i>' + dem + '</i>') + '</button>';
}
const CHO_BANG = '<div class="nsq-ds csq-cho-bang" role="status" aria-label="Đang tải">' + '<i class="nsh-cho"></i>'.repeat(9) + '</div>';

function veChon(){
  const el = document.getElementById('csq-chon'); if (!el) return;
  const L = S.lay, nut = document.getElementById('csq-nut-lay');
  if (nut) { nut.classList.toggle('phu', !!L.ngay); nut.lastChild.textContent = L.ngay ? 'Lấy lại danh sách' : 'Lấy cửa hàng đặc biệt'; }
  if (L.tai) { el.innerHTML = '<div class="csq-cho"><span class="csq-xoay"></span>Đang phân tích doanh thu 30 ngày của ' + esc(tenKv(S.kv)) + '…</div>' + CHO_BANG; return; }
  if (L.loi) { el.innerHTML = loiHtml(L.loi, 'csqLay()'); return; }
  if (!L.ngay) {
    el.innerHTML = '<div class="csq-trong"><div class="csq-trong-ic">' + IC.sao + '</div><b>Chưa lấy danh sách ngày ' + esc(ddmm(S.ngay)) + '</b>' +
      '<span>Bấm "Lấy cửa hàng đặc biệt" để lấy các cửa hàng Doanh thu đột biến, Hiệu quả giờ công cao và Hôm qua bán chưa tốt theo phân tích của app Hàng hóa.</span></div>';
    return;
  }
  const nhom = COT.map(k => {
    const ds = L.ds.filter(x => x.nhom === k);
    return '<div class="nsq-nhom csq-gn">' + nutNhom(k, esc(tenNhom(k)), ds.length) + '<span>' + esc(NHOM[k].mo) + '</span></div>' +
      (ds.length ? ds.map(dongCh).join('') : '<div class="csq-trong-dong">Không có cửa hàng nào</div>');
  }).join('') + (L.them.length ? '<div class="nsq-nhom csq-gn">' + nutNhom('them', 'Chọn thêm', L.them.length) + '<span>Cửa hàng anh chị tự thêm</span></div>' + L.them.map(dongCh).join('') : '');
  el.innerHTML = dongBao('chon') +
    '<div class="nsq-cu csq-cu-chon"><span class="nsq-dem"><b>' + L.ds.length + '</b> cửa hàng ' + esc(tenKv(L.kv)) + ' được đề xuất, số liệu 30 ngày tới ' + esc(ddmm(L.ngay)) + '</span>' +
      '<button type="button" class="ns-nut-phu nsh-nut phu day" onclick="csqMoThem()">' + IC.cong + '<span>Thêm cửa hàng</span></button></div>' +
    '<div class="nsq-doi csq-doi-chon"><div class="nsq-ds csq-bang-chon">' +
      '<div class="nsq-dau">' + nutNhom('tat', 'Cửa hàng') + '<span class="phai">Hôm qua<small>triệu</small></span><span class="phai">TB/ngày<small>triệu</small></span><span class="phai c-don">Số đơn</span><span class="phai c-gio">Mỗi giờ công<small>nghìn</small></span><span class="giua">Người làm ca</span><span class="giua">Tình trạng</span></div>' +
      nhom + '</div>' +
      '<aside class="nsh-the ct csq-gio" id="csq-gio"></aside></div>';
  veGio();
}
// cột đã chọn bên phải (điện thoại: chỉ còn nút gửi dính đáy)
function veGio(){
  const el = document.getElementById('csq-gio'); if (!el) return;
  const L = S.lay, ds = L.ds.concat(L.them).filter(x => L.chon.has(x.ma) && !x.da_chon), n = ds.length;
  const nv = ds.reduce((a, x) => a + (Number(x.so_nv) || 0), 0), khong = ds.filter(x => !Number(x.so_nv)).length;
  const cu = el.querySelector('.csq-gio-ds'), cuon = cu ? cu.scrollTop : 0;
  const nhom = COT.concat(['them']).map(k => [k, ds.filter(x => k === 'them' ? x._them : !x._them && x.nhom === k)]).filter(g => g[1].length);
  el.innerHTML = '<div class="csq-gio-dau"><b>' + (n ? 'Đã chọn ' + n + ' cửa hàng' : 'Chưa chọn cửa hàng nào') + '</b><span>' + (n ? 'Khoảng ' + nv + ' người làm ca ngày ' + esc(ddmm(L.ngay)) + ' nhận thông báo khi mở app' : 'Bấm vào dòng bên trái để chọn') + '</span></div>' +
    '<div class="csq-chan"><button type="button" class="ns-nut-chinh nsh-nut csq-nut-gui" id="csq-nut-gui" onclick="csqGui()"' + (n && !S.dangGui ? '' : ' disabled') + '>' + IC.gui +
      '<span>' + (S.dangGui ? 'Đang gửi…' : n ? 'Gửi thông báo cho ' + n + ' cửa hàng' : 'Gửi thông báo') + '</span></button></div>' +
    (khong ? '<p class="csq-gio-nhac">' + khong + ' cửa hàng không có người làm ca hôm đó, gửi cũng không ai nhận.</p>' : '') +
    (n ? '<div class="csq-gio-ds">' + nhom.map(g => '<h4>' + esc(tenNhom(g[0])) + '<i>' + g[1].length + '</i></h4>' + g[1].map(x =>
      '<div class="csq-gio-o"><span>' + esc(x.ten || x.ma) + '</span><small' + (Number(x.so_nv) ? '' : ' class="khong"') + '>' + (Number(x.so_nv) || 0) + ' người</small><button type="button" class="nsq-nut hinh" title="Bỏ chọn" aria-label="Bỏ chọn ' + esc(x.ten || x.ma) + '" onclick="csqChon(\'' + jsq(x.ma) + '\')">' + IC.bo + '</button></div>').join('')).join('') + '</div>' : '');
  const moi = el.querySelector('.csq-gio-ds'); if (moi) moi.scrollTop = cuon;
}
// bấm chọn: chỉ đổi dấu chọn + cột bên phải, không vẽ lại bảng
function capChon(){
  document.querySelectorAll('#csq-chon .csq-c:not(.da)').forEach(r => { const on = S.lay.chon.has(r.dataset.ma); r.classList.toggle('on', on); r.setAttribute('aria-checked', on ? 'true' : 'false'); });
  document.querySelectorAll('#csq-chon .csq-gn-nut').forEach(b => { const o = oNhom(b.dataset.nhom); b.classList.toggle('on', o.lop === 'on'); b.classList.toggle('mot', o.lop === 'mot'); b.firstChild.innerHTML = o.lop === 'mot' ? IC.tru : IC.ok; });
  veGio();
}

window.csqChon = function(ma){
  const x = S.lay.ds.concat(S.lay.them).find(y => y.ma === ma); if (!x || x.da_chon) return;
  if (S.lay.chon.has(ma)) S.lay.chon.delete(ma); else S.lay.chon.add(ma);
  capChon();
};
window.csqChonNhom = function(k, bat){
  if (bat == null) bat = oNhom(k).lop !== 'on';
  (k === 'tat' ? S.lay.ds.concat(S.lay.them) : k === 'them' ? S.lay.them : S.lay.ds.filter(x => x.nhom === k)).filter(x => !x.da_chon).forEach(x => { if (bat) S.lay.chon.add(x.ma); else S.lay.chon.delete(x.ma); });
  capChon();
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
    window.scrollTo(0, 0);   // dòng báo kết quả nằm đầu danh sách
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
function _escPhim(ev){
  if (document.getElementById('cs-tc') || document.querySelector('#app-confirm.show')) return;   // đang xem thử / đang hỏi lại
  if (ev.key === 'Escape') { csqDong(); return; }
  if (S.ng && S.ng.loai === 'ch' && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && !/^(INPUT|TEXTAREA|SELECT|AUDIO)$/.test(ev.target.nodeName)) csqKe(ev.key === 'ArrowLeft' ? -1 : 1);
}
function dauHop(ten, phu, nut, lui){
  return '<div class="nsh-hop-dau">' + (lui ? '<button type="button" class="nsh-icon csq-lui" title="Quay lại" aria-label="Quay lại" onclick="' + lui + '">' + IC.lui + '</button>' : '') +
    '<div class="csq-hop-ten"><h3>' + ten + '</h3><p>' + phu + '</p></div><div class="csq-hop-nut">' + (nut || '') + '<button type="button" class="nsh-icon" title="Đóng" aria-label="Đóng" onclick="csqDong()">' + IC.bo + '</button></div></div>';
}
// kieu 'xem' trên máy tính = ngăn bên phải không che nền: danh sách bên trái vẫn bấm, vẫn cuộn được.
// Ngăn này nằm trong trang (rời trang là tự ẩn); các hộp khác nằm ở <body>.
function moHop(html, cls, kieu){
  const xem = kieu === 'xem' && rong(), r = _modal(), cha = (xem && document.getElementById('page-chiase-ql')) || document.body;
  if (r.parentNode !== cha) { r.innerHTML = ''; cha.appendChild(r); }
  const lop = 'nsh-hop csq-modal ' + (cls || ''), cu = r.querySelector('.csq-modal');
  if (cu && cu.className === lop) { cu.querySelectorAll('audio').forEach(a => { try { a.pause(); } catch(e){} }); cu.innerHTML = html; }   // đổi ruột, không trượt lại từ đầu
  else r.innerHTML = '<div class="nsh-nen csq-ov' + (xem ? ' xem' : '') + '"' + (xem ? '' : ' onclick="if(event.target===this)csqDong()"') + '><div class="' + lop + '" role="dialog">' + html + '</div></div>';
  document.addEventListener('keydown', _escPhim);
  datHut();
  if (typeof nsXetKhoaCuon === 'function') setTimeout(nsXetKhoaCuon, 30);
}
window.csqDong = function(){
  const r = document.getElementById('csq-modal-root'); if (r) { r.querySelectorAll('audio').forEach(a => { try { a.pause(); } catch(e){} }); r.innerHTML = ''; }
  S.ng = null; danhDong(); datHut();
  document.removeEventListener('keydown', _escPhim);
  if (typeof nsXetKhoaCuon === 'function') setTimeout(nsXetKhoaCuon, 30);
};
// bảng thu lại vừa phần còn trống bên trái ngăn (bớt cột), hàng giữ nguyên chiều cao nên không nhảy chỗ
function datHut(){
  const b = document.getElementById('csq-td-bang'); if (!b) return;
  const h = document.querySelector('#csq-modal-root .csq-ov.xem > .csq-modal');
  b.classList.toggle('hep', !!h);
  b.style.marginRight = h ? Math.max(0, Math.round(b.parentNode.getBoundingClientRect().right - document.documentElement.clientWidth + h.offsetWidth + 16)) + 'px' : '';
}
window.addEventListener('resize', () => { if (document.getElementById('csq-td-bang')) datHut(); });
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
function kvTh(){ return S.thKv === 'Hồ Chí Minh' ? 'TP.HCM' : S.thKv === 'Đông Nam Bộ' ? 'Miền Đông' : S.thKv; }
function nhanTh(th, kv, ngay){
  if (kv !== S.thKv || ngay !== S.ngay) return;
  S.td.th = (th && th.bc) || null; S.td.thTt = (th && th.tt) || null; S.td.thLoi = !!(th && th.loi); S.td.thTai = false;
}
async function taiTd(lanDau){
  S.td.tai = true; S.td.loi = ''; veTd();
  const ngay = S.ngay, kv = S.thKv;
  try {
    const [d, th] = await Promise.all([
      rpc('fn_cs_admin_ds', { p_ma: SESSION.ma, p_ngay: ngay }),
      rpc('fn_cs_tong_hop', { p_ma: SESSION.ma, p_ngay: ngay, p_kv: kvTh() }).catch(() => ({ loi: true }))
    ]);
    if (ngay !== S.ngay) return;
    nhanTh(th, kv, ngay);
    S.td.ds = (d && Array.isArray(d.ds)) ? d.ds : [];
    S.td.ngayCo = (d && Array.isArray(d.ngay_co)) ? d.ngay_co : [];
    S.td.daTai = true;
  } catch(e){ if (ngay !== S.ngay) return; S.td.loi = loiText(e); }
  S.td.tai = false; veTd();
  // ngày hôm qua chưa có cửa hàng nào → tự lấy danh sách một lần cho nhanh
  if (lanDau && !S.td.loi && !S.td.ds.length && !S.lay.ngay && !S.tuLay && S.ngay === homNayVN(1)) { S.tuLay = true; if (!S.tabTay) csqTab('chon', true); csqLay(); }
}
// chỉ tải lại báo cáo tổng hợp khi đổi khu vực
async function taiTh(){
  clearTimeout(_thHen);
  const ngay = S.ngay, kv = S.thKv;
  S.td.th = null; S.td.thTt = null; S.td.thLoi = false; S.td.thTai = true; veNutBc();
  if (S.ng && S.ng.loai === 'th') veNgan();
  const th = await rpc('fn_cs_tong_hop', { p_ma: SESSION.ma, p_ngay: ngay, p_kv: kvTh() }).catch(() => ({ loi: true }));
  if (ngay !== S.ngay || kv !== S.thKv) return;
  nhanTh(th, kv, ngay); veNutBc();
  if (S.ng && S.ng.loai === 'th') veNgan();
}
window.csqKvTh = function(k){ if (k === S.thKv) return; S.thKv = k; taiTh(); };
const TT = {
  chua:    ['Chưa xem', 'mo'],
  da_hieu: ['Đã xem', 'cho'],
  nhap:    ['Đang làm', ''],
  da_gui:  ['Đã gửi', 'dat']
};
const daGui = d => (d.nguoi || []).filter(p => p.trang_thai === 'da_gui');
function ttCh(d){
  const n = (d.nguoi || []).length, g = daGui(d).length;
  return d.bat === false ? ['go', 'Đã gỡ', 'mo'] : !n ? ['khong', 'Không có ca', 'mo'] : g === n ? ['du', 'Gửi đủ', 'dat'] : g ? ['mot', 'Một phần', ''] : ['chua', 'Chưa gửi', 'cho'];
}
function locTd(chiKv){                                // chiKv: chỉ lọc khu vực + nhóm (cho dải số)
  const T = S.td, q = T.q.trim();
  return T.ds.filter(d => (T.kv === 'tat' || kvCh(d) === T.kv) && (T.loc === 'tat' || d.nhom === T.loc) && (chiKv || ((T.tt === 'tat' || ttCh(d)[0] === T.tt) &&
    (!q || (t => typeof t.nsCo === 'function' ? t.nsCo(q) : t.toLowerCase().includes(q.toLowerCase()))([d.ten_ch, d.ma_ch].concat((d.nguoi || []).map(p => p.ten + ' ' + p.ma_nv)).join(' '))))));
}
function veNgayCo(){
  const el = document.getElementById('csq-ngay-co'); if (!el) return;
  const ds = S.td.ngayCo.filter(x => x !== S.ngay).slice(0, 5);
  el.innerHTML = ds.length ? '<span>Ngày khác</span>' + ds.map(x => '<button type="button" class="nsq-nut" onclick="csqChonNgay(\'' + esc(x) + '\')">' + esc(ddmm(x)) + '</button>').join('') : '';
}
function veSoTd(){
  const el = document.getElementById('csq-td-so'); if (!el) return;
  const T = S.td;
  if (!T.daTai || !T.ds.length) { el.innerHTML = ''; return; }
  const ds = locTd(true), dem = k => ds.filter(d => ttCh(d)[0] === k).length, go = dem('go'), kh = dem('khong');
  const ng = ds.flatMap(d => d.bat === false ? [] : d.nguoi || []), gui = ng.filter(p => p.trang_thai === 'da_gui').length, xem = ng.filter(p => p.trang_thai !== 'chua').length, tl = ng.length ? Math.round(gui * 100 / ng.length) : 0;
  const o = (k, ten, n, phu) => '<button type="button" class="o-' + k + (T.tt === k ? ' on' : '') + '" aria-pressed="' + (T.tt === k) + '" onclick="csqLocTt(\'' + k + '\')"><span>' + ten + '</span><b>' + n + '</b>' + (phu ? '<small>' + phu + '</small>' : '') + '</button>';
  el.innerHTML = '<div class="nsq-so-dai csq-sos">' +
    o('tat', 'Cửa hàng', ds.length, [kh ? kh + ' không có ca' : '', go ? go + ' đã gỡ' : ''].filter(Boolean).join(' · ') || 'ngày ' + esc(ddmm(S.ngay))) +
    o('du', 'Gửi đủ', dem('du'), 'mọi người đã gửi') + o('mot', 'Một phần', dem('mot'), 'còn người chưa gửi') + o('chua', 'Chưa gửi', dem('chua'), 'chưa có bản nào') +
    '<div class="o-ng"><span>Nhân viên đã gửi</span><b>' + gui + '<i>/' + ng.length + '</i></b><small>' + tl + '% · ' + xem + ' đã xem</small></div></div>';
}
const COT_TD = [['ten', 'Cửa hàng', ''], ['nhom', 'Nhóm', 'c-nhom'], ['hq', 'Hôm qua<small>triệu</small>', 'phai c-hq'], ['tb', 'TB/ngày<small>triệu</small>', 'phai c-tb'], ['gui', 'Đã gửi', 'giua c-gui'], ['luc', 'Lúc gửi', 'giua c-luc'], ['tt', 'Tình trạng', 'giua c-tt'], ['', 'Việc', 'giua c-viec']];
const lucCh = d => daGui(d).map(p => p.gui_luc || '').sort().pop() || '';
const GT_SX = { ten: d => String(d.ten_ch || d.ma_ch), nhom: d => tenNhom(d.nhom), hq: d => Number((d.so_lieu || {}).dt_hq) || 0, tb: d => Number(tbNgay(d.so_lieu || {})) || 0,
  gui: d => (d.nguoi || []).length ? daGui(d).length / d.nguoi.length : -1, luc: lucCh, tt: d => ['chua', 'mot', 'du', 'khong', 'go'].indexOf(ttCh(d)[0]) };
window.csqSapXep = function(k){
  const T = S.td, dao = ['hq', 'tb', 'gui', 'luc'].includes(k);           // số: bấm lần đầu từ lớn tới nhỏ
  if (T.sx !== k) { T.sx = k; T.nguoc = dao; } else if (T.nguoc === dao) T.nguoc = !dao; else { T.sx = ''; T.nguoc = false; }
  veBangTd();
};

function veTd(){
  const el = document.getElementById('csq-td'); if (!el) return;
  const T = S.td;
  veNgayCo(); veSoTd(); veNutBc();
  if (T.tai && !T.daTai) { el.innerHTML = CHO_BANG; return; }
  if (T.loi && !T.daTai) { el.innerHTML = loiHtml(T.loi, 'csqTaiTd()'); return; }
  if (!T.ds.length) {
    el.innerHTML = '<div class="csq-trong"><div class="csq-trong-ic">' + IC.cau + '</div><b>Chưa có cửa hàng nào cho ngày ' + esc(ddmm(S.ngay)) + '</b><span>Chọn cửa hàng rồi gửi thông báo, người làm ca ngày đó sẽ nhận khi mở app.</span><button type="button" class="nsh-nut" onclick="csqTab(\'chon\')">' + IC.sao + '<span>Chọn cửa hàng</span></button></div>';
    return;
  }
  const kv = [...new Set(T.ds.map(kvCh))].sort((a, b) => viTriKv(a) - viTriKv(b)), nh = Object.keys(NHOM).filter(k => T.ds.some(d => d.nhom === k));
  if (T.kv !== 'tat' && !kv.includes(T.kv)) T.kv = 'tat';
  if (T.loc !== 'tat' && !nh.includes(T.loc)) T.loc = 'tat';
  const chon = (gt, ten, on) => '<option value="' + esc(gt) + '"' + (on ? ' selected' : '') + '>' + esc(ten) + '</option>';
  const dangGo = document.activeElement && document.activeElement.id === 'csq-td-q';
  el.innerHTML = dongBao('td') + (T.loi ? '<div class="nsh-bao loi">Chưa cập nhật được: ' + esc(T.loi) + '</div>' : '') +
    '<div class="nsq-cu csq-cu">' +
      '<input type="search" class="nsh-o tim" id="csq-td-q" placeholder="Tìm cửa hàng, nhân viên" autocomplete="off" value="' + esc(T.q) + '" oninput="csqTimTd(this.value)">' +
      '<select class="nsh-o" aria-label="Khu vực" onchange="csqLocKv(this.value)">' + chon('tat', 'Tất cả khu vực', T.kv === 'tat') + kv.map(k => chon(k, k, T.kv === k)).join('') + '</select>' +
      '<select class="nsh-o" aria-label="Nhóm" onchange="csqLocTd(this.value)">' + chon('tat', 'Tất cả nhóm', T.loc === 'tat') + nh.map(k => chon(k, tenNhom(k), T.loc === k)).join('') + '</select>' +
      '<span class="nsq-dem" id="csq-td-dem"></span>' +
      '<button type="button" class="nsh-nut day csq-doc-nut" id="csq-doc-nut" onclick="csqDocBc()"></button>' +
    '</div><div id="csq-td-bang"></div>';
  veBangTd(); veNutBc(); datHut();
  if (dangGo) { const q = document.getElementById('csq-td-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
function viTriKv(k){ const i = KV.findIndex(x => x[1] === k); return i < 0 ? 99 : i; }
function veBangTd(){
  const el = document.getElementById('csq-td-bang'); if (!el) return;
  const T = S.td, ds = locTd(), dem = document.getElementById('csq-td-dem');
  if (dem) dem.innerHTML = '<b>' + ds.length + '</b> cửa hàng';
  if (!ds.length) { T.thuTu = []; el.innerHTML = '<div class="nsq-ds nsh-trong csq-khong">' + IC.tim + 'Không có cửa hàng phù hợp bộ lọc<br><button type="button" class="nsq-nut" onclick="csqBoLoc()">Bỏ lọc</button></div>'; return; }
  const g = GT_SX[T.sx];
  if (g) ds.sort((a, b) => { const x = g(a), y = g(b); return (typeof x === 'string' ? x.localeCompare(y, 'vi') : x - y) * (T.nguoc ? -1 : 1); });
  const nhom = {}; ds.forEach(d => { const k = kvCh(d); (nhom[k] = nhom[k] || []).push(d); });
  const ten = Object.keys(nhom).sort((a, b) => viTriKv(a) - viTriKv(b));
  T.thuTu = ten.flatMap(k => nhom[k].map(d => Number(d.id)));
  el.innerHTML = '<div class="nsq-ds csq-bang"><div class="nsq-dau">' + COT_TD.map(c => '<span class="' + c[2] + '">' + (c[0] ? '<button type="button" class="csq-sx' + (T.sx === c[0] ? ' on' + (T.nguoc ? ' nguoc' : '') : '') + '" onclick="csqSapXep(\'' + c[0] + '\')">' + c[1] + IC.len + '</button>' : c[1]) + '</span>').join('') + '</div>' +
    ten.map(k => { const a = nhom[k], ng = a.flatMap(d => d.nguoi || []); return '<div class="nsq-nhom">' + esc(k) + '<span>' + a.length + ' cửa hàng · ' + ng.filter(p => p.trang_thai === 'da_gui').length + '/' + ng.length + ' người đã gửi</span></div>' + a.map(dongTd).join(''); }).join('') + '</div>';
  danhDong();
}
// một cửa hàng = một dòng bảng (máy tính) / một thẻ gọn (điện thoại)
function dongTd(d){
  const sl = d.so_lieu || {}, id = Number(d.id) || 0, n = (d.nguoi || []).length, g = daGui(d).length, tt = ttCh(d), luc = lucCh(d);
  return '<div class="nsq-dong csq-r' + (d.bat === false ? ' tat' : '') + '" data-id="' + id + '" role="button" tabindex="0" onclick="csqMoCh(' + id + ')" onkeydown="if(event.target===this&&event.key===\'Enter\')csqMoCh(' + id + ')">' +
    '<div class="nsq-ten c-ten"><b>' + esc(d.ten_ch || d.ma_ch) + '</b><span>' + esc(d.ma_ch) + '</span></div>' +
    '<div class="c-nhom">' + chipNhom(d.nhom) + '</div>' +
    '<div class="phai nsq-so c-hq" data-nhan="Hôm qua">' + trieu(sl.dt_hq) + '</div>' +
    '<div class="phai nsq-so c-tb" data-nhan="TB/ngày">' + trieu(tbNgay(sl)) + '</div>' +
    '<div class="giua c-gui">' + (n ? '<span><b>' + g + '</b>/' + n + '</span><i class="csq-tl"><span style="width:' + Math.round(g * 100 / n) + '%"></span></i>' : '–') + '</div>' +
    '<div class="giua c-luc">' + (luc ? esc(gioPhut(luc)) : '–') + '</div>' +
    '<div class="giua c-tt"><span class="nsh-nhan-tt ' + tt[2] + '">' + tt[1] + '</span></div>' +
    '<div class="nsq-viec c-viec"><button type="button" class="nsq-nut hinh" title="Xem thử như nhân viên" aria-label="Xem thử" onclick="event.stopPropagation();csqXemThu(' + id + ')">' + IC.xem + '</button>' +
      (d.bat === false ? '<button type="button" class="nsq-nut hinh" title="Bật lại cửa hàng" aria-label="Bật lại" onclick="event.stopPropagation();csqBat(' + id + ',true)">' + IC.tai + '</button>'
        : '<button type="button" class="nsq-nut hinh do" title="Gỡ cửa hàng" aria-label="Gỡ cửa hàng" onclick="event.stopPropagation();csqBat(' + id + ',false)">' + IC.go + '</button>') + '</div>' +
  '</div>';
}
function danhDong(){
  const id = S.ng && S.ng.loai === 'ch' ? S.ng.id : 0;
  document.querySelectorAll('#csq-td-bang .csq-r').forEach(r => r.classList.toggle('on', Number(r.dataset.id) === id));
}
window.csqTaiTd = function(){ taiTd(false); };
window.csqTimTd = function(v){ S.td.q = v || ''; veBangTd(); };
window.csqLocTd = function(k){ S.td.loc = k || 'tat'; veSoTd(); veBangTd(); };
window.csqLocTt = function(k){ S.td.tt = S.td.tt === k ? 'tat' : k; veSoTd(); veBangTd(); };
window.csqLocChua = function(b){ S.td.tt = b ? 'chua' : 'tat'; veSoTd(); veBangTd(); };
window.csqLocKv = function(k){
  S.td.kv = k || 'tat'; veSoTd(); veBangTd(); veNutBc();
  const x = KV.find(y => y[1] === k); if (x && x[0] !== S.thKv) { S.thKv = x[0]; taiTh(); }   // báo cáo tổng hợp đi theo khu vực đang xem
};
window.csqBoLoc = function(){ Object.assign(S.td, { kv: 'tat', loc: 'tat', tt: 'tat', q: '' }); veTd(); };
window.csqChonNgay = function(v){ const i = document.getElementById('csq-ngay'); if (i) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } csqDoiNgay(v); };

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
    d.bat = !!bat; if (S.ng && S.ng.loai === 'ch' && S.ng.id === Number(id)) veNgan();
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
function dsBc(){                                     // theo khu vực đang lọc ở bảng
  const a = [];
  S.td.ds.forEach(d => { if (S.td.kv === 'tat' || kvCh(d) === S.td.kv) daGui(d).forEach(p => { if (p.goi && p.goi.bao_cao) a.push({ d, p, bc: p.goi.bao_cao }); }); });
  return a.sort((x, y) => String(x.d.ten_ch).localeCompare(String(y.d.ten_ch), 'vi') || String(x.p.gui_luc).localeCompare(String(y.p.gui_luc)));
}
function veNutBc(){
  const el = document.getElementById('csq-nut-bc'); if (!el) return;
  const T = S.td, n = dsBc().length, th = T.th, nut = document.getElementById('csq-doc-nut');
  if (nut) { nut.hidden = !n; nut.innerHTML = IC.cau + '<span>Đọc ' + n + ' báo cáo</span>'; }
  if (!th && !(T.daTai && T.ds.length)) { el.innerHTML = ''; return; }   // chưa có gì để đọc
  const dong = (ten, mo, js, ic, duoi, lop) => '<button type="button" class="nsh-dong csq-doc-bc ' + (lop || '') + '"' + (js ? ' onclick="' + js + '"' : ' disabled') + '><span class="nsh-dong-ic">' + ic + '</span><span class="nsh-dong-chu"><b>' + ten + '</b><span>' + mo + '</span></span>' + (duoi || '') + (js ? MUI : '') + '</button>';
  const tenTh = 'Báo cáo tổng hợp ' + esc(tenKv(S.thKv));
  const nutTh = T.thLoi ? dong(tenTh, 'Chưa tải được, bấm để thử lại', 'csqTaiTd()', IC.tai)
    : th ? dong(tenTh, (th.tom_tat ? esc(th.tom_tat) : 'Ngày ' + esc(ddmm(th.ngay))) + (th.ngay !== S.ngay ? ' (ngày ' + esc(ddmm(th.ngay)) + ')' : ''), 'csqDocTh()', IC.ai, thDangLam() ? '<span class="csq-xoay nho"></span>' : '')
    : T.daTai && !T.thTai ? dong(tenTh, 'Chưa có, AI tự viết khi có từ 3 người gửi', 'csqDocTh()', IC.ai) : dong(tenTh, 'Đang tải…', '', IC.ai);
  el.innerHTML = '<div class="nsh-ds csq-bcs">' + nutTh + dong('Báo cáo từng nhân viên',
    T.tai && !T.daTai ? 'Đang tải…' : n ? n + ' nhân viên đã gửi · ngày ' + esc(ddmm(S.ngay)) : 'Chưa có báo cáo nào ngày ' + esc(ddmm(S.ngay)), n ? 'csqDocBc()' : '', IC.cau, n ? '<span class="nsh-nhan-tt dat">' + n + '</span>' : '', 'chi-dt') + '</div>';
  if ((n || th) && !T.tai && window._csqMoBc) { window._csqMoBc = false; setTimeout(th ? window.csqDocTh : window.csqDocBc, 60); }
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
    (nut ? '<button type="button" class="ns-nut-phu nsh-nut phu nho csq-nut-nho" onclick="csqXemNguoi(' + Number(d.id) + ',\'' + jsq(p.ma_nv) + '\',\'bc\')">' + IC.nghe + '<span>Nghe ghi âm và xem lời gốc</span></button>' : '') + '</article>';
}
let _bcCuon = 0;
window.csqDocBc = function(lai){
  const a = dsBc(); if (!a.length) return;
  S.ng = { loai: 'bc' };
  moHop(dauHop('Báo cáo từng nhân viên', a.length + ' nhân viên đã gửi' + (S.td.kv !== 'tat' ? ' · ' + esc(S.td.kv) : '') + ' · ngày ' + esc(ddmm(S.ngay))) +
    '<div class="nsh-hop-than csq-xem csq-doc">' + a.map(x => bcHtml1(x, true)).join('') + '</div><div class="nsh-hop-chan"><button type="button" class="ns-nut-chinh nsh-nut csq-in" onclick="csqInBc()">' + IC.in + '<span>In hoặc lưu PDF</span></button></div>', 'ngan csq-modal-doc');
  if (lai === true) { const t = document.querySelector('#csq-modal-root .csq-doc'); if (t) t.scrollTop = _bcCuon; }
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
window.csqDocTh = function(){ S.ng = { loai: 'th' }; veNgan(); };
function veTh(){
  const T = S.td, th = T.th, n = dsBc().length;
  const kv = '<div class="nsh-chips csq-th-kv">' + KV.map(k => '<button type="button" class="nsh-chip' + (k[0] === S.thKv ? ' on' : '') + '" onclick="csqKvTh(\'' + esc(k[0]) + '\')">' + esc(k[1]) + '</button>').join('') + '</div>';
  const than = T.thTai ? '<div class="csq-cho"><span class="csq-xoay"></span>Đang tải báo cáo…</div>'
    : T.thLoi ? loiHtml('Chưa tải được báo cáo tổng hợp.', 'csqTaiTh()')
    : !th ? '<div class="csq-trong"><div class="csq-trong-ic">' + IC.ai + '</div><b>' + esc(tenKv(S.thKv)) + ' chưa có báo cáo ngày ' + esc(ddmm(S.ngay)) + '</b><span>AI tự viết khi khu vực có từ 3 người gửi.</span></div>'
    : '<div class="csq-th-nut"><button type="button" class="ns-nut-phu nsh-nut phu" id="csq-th-cn" onclick="csqCapNhatTh()"' + (thDangLam() ? ' disabled' : '') + '>' + thNhanNut() + '</button>' +
      (n && th.ngay === S.ngay ? '<button type="button" class="ns-nut-phu nsh-nut phu" onclick="csqDocBc()">Xem ' + n + ' báo cáo từng nhân viên</button>' : '') + '</div><p class="csq-th-ghi" id="csq-th-ghi">' + thGhi() + '</p>' +
      '<article class="csq-th">' + mdHtml(th.noi_dung) + '</article>';
  moHop(dauHop('Báo cáo tổng hợp', th ? esc(tenKv(S.thKv)) + ' · ngày ' + esc(ddmmyyyy(th.ngay)) + ' · cập nhật ' + esc(gioPhut(th.sua_luc)) : esc(tenKv(S.thKv)) + ' · ngày ' + esc(ddmmyyyy(S.ngay))) +
    '<div class="nsh-hop-than csq-xem csq-doc">' + kv + than + '</div>' + (th ? '<div class="nsh-hop-chan"><button type="button" class="ns-nut-chinh nsh-nut" onclick="csqInTh()">' + IC.in + '<span>In hoặc lưu PDF</span></button></div>' : ''), 'ngan csq-modal-doc csq-modal-th');
}
window.csqTaiTh = taiTh;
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
  inTrang('Bao cao chia se ban hang ' + S.ngay, '<h1>Báo cáo chia sẻ bán hàng ngày ' + esc(ddmmyyyy(S.ngay)) + '</h1><p>' + a.length + ' nhân viên đã gửi' + (S.td.kv !== 'tat' ? ' (' + esc(S.td.kv) + ')' : '') + '. Nội dung do trợ lý AI biên tập từ lời nhân viên.</p>' + a.map(x => bcHtml1(x, false)).join(''));
};
function inTrang(ten, than){
  const cu = document.getElementById('csq-khung-in'); if (cu) cu.remove();
  const f = document.createElement('iframe'); f.id = 'csq-khung-in'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  document.body.appendChild(f);
  const w = f.contentWindow, t = w.document;
  t.open(); t.write('<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>' + esc(ten) + '</title><style>@page{size:A4;margin:14mm}body{font:12pt/1.45 Arial,sans-serif;color:#111;margin:0}h1{font-size:17pt;margin:0 0 2mm}h3{font-size:14pt;margin:0}p{margin:1mm 0}.csq-b1{border-top:1.5pt solid #12305A;padding:4mm 0 5mm}header{break-inside:avoid;break-after:avoid}.mo{font-weight:bold;margin:2mm 0}dl{margin:2mm 0}dt{font-weight:bold;color:#12305A;break-after:avoid}dd{margin:0 0 2mm;break-inside:avoid}.ht,.dg{break-inside:avoid;border:1pt solid #999;padding:2mm 3mm;margin:2mm 0}ul{margin:1mm 0 0;padding-left:6mm}.th h3{color:#12305A;margin:5mm 0 2mm;break-after:avoid}.th table{width:100%;border-collapse:collapse;margin:2mm 0 3mm;font-size:11pt}.th th,.th td{border:.75pt solid #888;padding:1.5mm 2mm;text-align:left;vertical-align:top}.th th{background:#F1F6FC}.th tr,.th li{break-inside:avoid}.th p{margin:2mm 0}.th ol,.th ul{padding-left:7mm;margin:2mm 0}.th li{margin-bottom:1.5mm}</style></head><body>' + than + '</body></html>'); t.close();
  setTimeout(() => { try { w.focus(); w.print(); } catch(e){ bao('Máy này chưa in được, anh mở bằng máy tính giúp.', 'err'); } }, 300);
}

// ─── ngăn xem một cửa hàng: số liệu · từng người · bài chia sẻ của người đang chọn ───
window.csqMoCh = function(id){
  const d = S.td.ds.find(x => Number(x.id) === Number(id)); if (!d) return;
  if (S.ng && S.ng.loai === 'ch' && S.ng.id === Number(id) && rong()) { csqDong(); return; }   // bấm lại dòng đang mở = đóng
  const ng = d.nguoi || [], p = ng.find(x => x.trang_thai === 'da_gui') || ng.find(x => x.goi);
  S.ng = { loai: 'ch', id: Number(id), ma: p ? p.ma_nv : '' }; veNgan();
};
window.csqXemNguoi = function(id, ma, tu){
  const d = S.td.ds.find(x => Number(x.id) === Number(id)); if (!d || !(d.nguoi || []).some(x => x.ma_nv === ma)) return;
  if (tu === 'bc') { const t = document.querySelector('#csq-modal-root .csq-doc'); _bcCuon = t ? t.scrollTop : 0; }
  const cung = S.ng && S.ng.loai === 'ch' && S.ng.id === Number(id);
  S.ng = { loai: 'ch', id: Number(id), ma: ma, tu: tu || (cung ? S.ng.tu : '') }; veNgan(cung);
};
window.csqKe = function(b){                             // cửa hàng trước / sau theo đúng thứ tự đang thấy trong bảng
  const t = S.td.thuTu, i = S.ng ? t.indexOf(S.ng.id) : -1, k = t[i + b]; if (i < 0 || !k) return;
  csqMoCh(k); const r = document.querySelector('#csq-td-bang .csq-r[data-id="' + k + '"]'); if (r && rong()) r.scrollIntoView({ block: 'nearest' });
};
function veNgan(giuCuon){
  const N = S.ng; if (!N) return;
  if (N.loai === 'th') return veTh();
  const d = S.td.ds.find(x => Number(x.id) === N.id); if (!d) return csqDong();
  const cu = document.querySelector('#csq-modal-root .csq-xem'), cuon = giuCuon && cu ? cu.scrollTop : 0;
  const sl = d.so_lieu || {}, ng = d.nguoi || [], p = ng.find(x => x.ma_nv === N.ma), t = S.td.thuTu, i = t.indexOf(N.id), tt = ttCh(d);
  const o = (ten, gt, phu) => '<div><span>' + ten + '</span><b>' + gt + '</b>' + (phu ? '<small>' + phu + '</small>' : '') + '</div>';
  const so = sl.dt_hq != null || tbNgay(sl) != null ? '<div class="nsq-so-dai csq-ct-so">' + o('Hôm qua, triệu', trieu(sl.dt_hq), sl.don_hq != null ? esc(sl.don_hq) + ' đơn' : '') + o('TB/ngày, triệu', trieu(tbNgay(sl)), '30 ngày') +
    (sl.dt_gio7 ? o('Mỗi giờ công, nghìn', Math.round(sl.dt_gio7 / 1e3).toLocaleString('vi-VN'), '7 ngày') : '') + '</div>' : '';
  const nguoi = ng.length ? '<div class="csq-ct-ng">' + ng.map(x => {
    const q = TT[x.trang_thai] || TT.chua, coMo = !!(x.goi || x.trang_thai === 'da_gui'), chu = String(x.ten || x.ma_nv || '?').trim().split(/\s+/).pop();
    return '<button type="button" class="csq-ng' + (x.ma_nv === N.ma ? ' on' : '') + '"' + (coMo ? ' onclick="csqXemNguoi(' + N.id + ',\'' + jsq(x.ma_nv) + '\')"' : ' disabled') + '><span class="csq-av">' + esc(chu.charAt(0).toUpperCase()) + '</span>' +
      '<span class="csq-ng-tt"><b>' + esc(x.ten || x.ma_nv) + '</b><small>' + esc(x.ma_nv) + (x.trang_thai === 'da_gui' && x.gui_luc ? ' · gửi ' + esc(gioPhut(x.gui_luc)) : '') + '</small></span><span class="nsh-nhan-tt ' + q[1] + '">' + q[0] + '</span></button>';
  }).join('') + '</div>' : '<div class="csq-trong nho">Không có ai chấm công tại cửa hàng ngày ' + esc(ddmm(d.ngay)) + '.</div>';
  const nut = (b, ten, ic) => '<button type="button" class="nsh-icon csq-ke" title="' + ten + '" aria-label="' + ten + '"' + (i >= 0 && t[i + b] ? '' : ' disabled') + ' onclick="csqKe(' + b + ')">' + ic + '</button>';
  moHop(
    dauHop(esc(d.ten_ch || d.ma_ch), esc(d.ma_ch + ' · ' + kvCh(d) + ' · ngày ' + ddmm(d.ngay)), N.tu === 'bc' ? '' : nut(-1, 'Cửa hàng trước', IC.lui) + nut(1, 'Cửa hàng sau', IC.toi), N.tu === 'bc' ? 'csqDocBc(true)' : '') +
    '<div class="nsh-hop-than csq-xem"><div class="csq-ct-nhan">' + chipNhom(d.nhom) + '<span class="nsh-nhan-tt ' + tt[2] + '">' + tt[1] + '</span></div>' + so + nguoi + (p ? baiHtml(d, p) : ng.length ? '<div class="csq-trong nho">Chưa ai gửi bài chia sẻ.</div>' : '') + '</div>' +
    '<div class="nsh-hop-chan csq-ct-chan">' + (d.bat === false ? '<button type="button" class="nsh-nut phu" onclick="csqBat(' + N.id + ',true)">' + IC.tai + '<span>Bật lại cửa hàng</span></button>' : '<button type="button" class="nsh-nut nguy-phu" onclick="csqBat(' + N.id + ',false)">' + IC.go + '<span>Gỡ cửa hàng</span></button>') +
      '<button type="button" class="nsh-nut phu" onclick="csqXemThu(' + N.id + ')">' + IC.xem + '<span>Xem thử câu hỏi</span></button></div>', 'ngan csq-modal-ch', 'xem');
  danhDong();
  const moi = document.querySelector('#csq-modal-root .csq-xem'); if (moi) moi.scrollTop = cuon;
}
function baiHtml(d, p){
  const g = p.goi || {}, bc = g.bao_cao || null;
  const cau = Array.isArray(g.cau) && g.cau.length ? g.cau : (d.cau || []).map(q => ({ i: q.i, q: q.q, chu: '', am: [] }));
  const coAm = cau.some(c => Array.isArray(c.am) && c.am.length);
  const day = p.tra_loi_id && p.trang_thai === 'da_gui' ? '<button type="button" class="nsq-nut" id="csq-nut-day" title="Gửi lại bản này sang app Hàng hóa" onclick="csqDayLai(' + Number(p.tra_loi_id) + ')">' + IC.day + '<span>Đẩy lại Hàng hóa</span></button>' : '';
  let bcHtml = '';
  if (bc && (bc.tieu_de || bc.mo_dau || (bc.y && bc.y.length))) {
    const y = Array.isArray(bc.y) ? bc.y : [], ht = Array.isArray(bc.can_ho_tro) ? bc.can_ho_tro.filter(Boolean) : [];
    bcHtml = '<div class="csq-bc">' +
      '<div class="csq-bc-nhan">' + IC.ai + '<span>' + esc(p.ten || p.ma_nv) + (bc.nguon === 'LUAT' ? ' · tổng hợp tự động' : ' · AI biên tập') + '</span>' + day + '</div>' +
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
    bcHtml = '<div class="csq-trong nho">Bản này chưa có báo cáo tổng hợp, xem chữ nguyên văn bên dưới.' + day + '</div>';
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
  return '<section class="csq-ct-bai">' + bcHtml + '<div class="csq-phan-t">Câu trả lời nguyên văn' + (coAm ? '<span>có ghi âm</span>' : '') + '</div>' + cauHtml + '</section>';
}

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
    if (b) { b.innerHTML = IC.ok + '<span>Đã đẩy lại</span>'; b.classList.add('xong'); }
  } catch(e){ bao(loiText(e), 'err'); if (b) b.disabled = false; }
};

// ═══ 3. BỘ CÂU HỎI ═════════════════════════════════════════════════════
// Hai khung: danh sách nhóm | soạn. Điện thoại: danh sách → bấm vào thì sang khung soạn, có nút quay lại.
function veBo(){
  const el = document.getElementById('csq-bo'); if (!el) return;
  const B = S.bo;
  if (B.tai) { el.innerHTML = CHO_BANG; return; }
  if (B.loi) { el.innerHTML = loiHtml(B.loi, 'csqTaiBo()'); return; }
  if (!B.ds.length) { el.innerHTML = '<div class="csq-trong"><div class="csq-trong-ic">' + IC.cau + '</div><b>Chưa có bộ câu hỏi nào</b></div>'; return; }
  if (!B.dang && rong()) B.dang = B.ds[0].nhom;
  const b = B.ds.find(x => x.nhom === B.dang);
  el.innerHTML = dongBao('bo') + '<div class="csq-hai' + (b ? ' mo-soan' : '') + '"><div class="nsq-ds csq-hai-ds">' + B.ds.map(x =>
      '<button type="button" class="csq-bd' + (x.nhom === B.dang ? ' on' : '') + '" onclick="csqMoNhom(\'' + jsq(x.nhom) + '\')"><span><b>' + esc(x.ten || tenNhom(x.nhom)) + '</b><small>' + esc(x.mo_ta || NHOM[x.nhom] && NHOM[x.nhom].mo || '') + '</small></span>' +
        '<span class="csq-bd-so">' + (x.cau || []).length + ' câu<i data-chua="' + esc(x.nhom) + '"' + (daSua(x.nhom) ? '' : ' hidden') + '>Chưa lưu</i></span></button>').join('') +
    '</div><div class="nsh-the csq-soan">' + (b ? veSuaNhom(b) : '') + '</div></div>';
}
const banNhap = N => JSON.stringify([N.mo_dau, N.cau]);
function daSua(k){ const N = S.bo.nhap[k]; return !!N && banNhap(N) !== N.goc; }
function danhSua(k){ const c = daSua(k); document.querySelectorAll('#csq-bo [data-chua="' + k + '"]').forEach(x => { x.hidden = !c; }); }
function veSuaNhom(b){
  let N = S.bo.nhap[b.nhom];
  if (!N) {
    N = S.bo.nhap[b.nhom] = {
      mo_dau: { q: (b.mo_dau && b.mo_dau.q) || '', q0: (b.mo_dau && b.mo_dau.q0) || '', them: Array.isArray(b.mo_dau && b.mo_dau.them) ? b.mo_dau.them.slice() : [] },
      cau: (b.cau || []).map(c => ({ q: c.q || '', q0: c.q0 || '', goi_y: c.goi_y || '' }))
    };
    N.goc = banNhap(N);
  }
  const k = jsq(b.nhom), sua = daSua(b.nhom);
  const o = (nhan, gt, oninput, rows, ph) => '<label class="csq-sua-o"><span>' + nhan + '</span><textarea class="nsh-o" rows="' + rows + '" placeholder="' + esc(ph || '') + '" oninput="' + oninput + '">' + esc(gt) + '</textarea></label>';
  return '<div class="csq-soan-dau"><button type="button" class="nsh-icon csq-soan-lui" title="Danh sách nhóm" aria-label="Danh sách nhóm" onclick="csqMoNhom(\'\')">' + IC.lui + '</button>' +
      '<div><b>' + esc(b.ten || tenNhom(b.nhom)) + '</b><small>' + esc(b.mo_ta || NHOM[b.nhom] && NHOM[b.nhom].mo || '') + '</small></div><span class="nsh-nhan-tt cho" data-chua="' + esc(b.nhom) + '"' + (sua ? '' : ' hidden') + '>Chưa lưu</span></div>' +
    '<div class="csq-chen"><span>Chèn số liệu</span>' + KHOA_CAU.map(x => '<button type="button" class="nsq-nut" title="{' + x + '}" onmousedown="event.preventDefault()" onclick="csqChen(\'' + x + '\')">' + KHOA_CHU[x] + '</button>').join('') + '</div>' +
    '<div class="csq-sua-khoi"><div class="csq-sua-t">Lời mở đầu</div>' +
      o('Nội dung, nhóm bán tốt nên khen và động viên', N.mo_dau.q, 'csqNhap(\'' + k + '\',\'md\',-1,\'q\',this.value)', 2, 'Ví dụ: Chúc mừng cả nhà {ten_ch}! …') +
      '<div class="csq-sua-2">' +
      o('Khi thiếu số liệu', N.mo_dau.q0, 'csqNhap(\'' + k + '\',\'md\',-1,\'q0\',this.value)', 2, 'Không bắt buộc') +
      o('Câu ghép thêm khi đủ số liệu, mỗi dòng một câu', N.mo_dau.them.join('\n'), 'csqNhap(\'' + k + '\',\'md\',-1,\'them\',this.value)', 2, 'Ví dụ: Doanh thu hôm qua {so_tb4}.') +
      '</div>' +
    '</div>' +
    N.cau.map((c, i) => '<div class="csq-sua-khoi"><div class="csq-sua-t"><span class="csq-cau-so">' + (i + 1) + '</span>Câu hỏi ' + (i + 1) +
        '<span class="csq-sua-nut">' +
          '<button type="button" class="nsq-nut hinh" title="Đưa lên" aria-label="Đưa lên"' + (i > 0 ? '' : ' disabled') + ' onclick="csqDoiCho(\'' + k + '\',' + i + ',-1)">' + IC.len + '</button>' +
          '<button type="button" class="nsq-nut hinh" title="Đưa xuống" aria-label="Đưa xuống"' + (i < N.cau.length - 1 ? '' : ' disabled') + ' onclick="csqDoiCho(\'' + k + '\',' + i + ',1)">' + IC.mo + '</button>' +
          '<button type="button" class="nsq-nut hinh do" title="Xóa câu" aria-label="Xóa câu"' + (N.cau.length > 1 ? '' : ' disabled') + ' onclick="csqXoaCau(\'' + k + '\',' + i + ')">' + IC.go + '</button>' +
        '</span></div>' +
      o('Câu hỏi', c.q, 'csqNhap(\'' + k + '\',\'cau\',' + i + ',\'q\',this.value)', 1, 'Câu hỏi ngắn, dễ trả lời bằng giọng nói') +
      '<div class="csq-sua-2">' +
      o('Khi thiếu số liệu', c.q0, 'csqNhap(\'' + k + '\',\'cau\',' + i + ',\'q0\',this.value)', 1, 'Không bắt buộc') +
      o('Gợi ý trả lời', c.goi_y, 'csqNhap(\'' + k + '\',\'cau\',' + i + ',\'goi_y\',this.value)', 1, 'Ví dụ: …') +
      '</div>' +
    '</div>').join('') +
    '<div class="csq-sua-chan">' +
      (N.cau.length < 8 ? '<button type="button" class="nsh-nut phu" onclick="csqThemCau(\'' + k + '\')">' + IC.cong + '<span>Thêm câu</span></button>' : '<span class="csq-sua-max">Tối đa 8 câu</span>') +
      '<span class="csq-gian"></span>' +
      '<button type="button" class="nsh-nut phu" onclick="csqHuySua(\'' + k + '\')">Hủy sửa</button>' +
      '<button type="button" class="nsh-nut" id="csq-luu-' + esc(b.nhom) + '" onclick="csqLuuBo(\'' + k + '\')">' + IC.luu + '<span>Lưu bộ câu hỏi</span></button>' +
    '</div>';
}
// chèn {khóa} vào đúng chỗ con trỏ của ô đang gõ
document.addEventListener('focusin', e => { if (e.target.nodeName === 'TEXTAREA' && e.target.closest('#csq-bo')) S.bo.o = e.target; });
window.csqChen = function(x){
  const o = S.bo.o; if (!o || !o.isConnected) { if (typeof nsToast === 'function') nsToast('Bấm vào ô cần chèn trước, rồi bấm số liệu.', 'info'); return; }
  o.focus(); o.setRangeText('{' + x + '}', o.selectionStart, o.selectionEnd, 'end'); o.dispatchEvent(new Event('input', { bubbles: true }));
};
window.csqTaiBo = async function(){
  S.bo.tai = true; S.bo.loi = ''; veBo();
  try { const d = await rpc('fn_cs_admin_bo_cau', { p_ma: SESSION.ma }); S.bo.ds = Array.isArray(d) ? d : (d && Array.isArray(d.ds) ? d.ds : []); }
  catch(e){ S.bo.loi = loiText(e); }
  S.bo.tai = false; veBo();
};
window.csqMoNhom = function(k){ S.bo.dang = k; S.bo.o = null; veBo(); if (!rong()) window.scrollTo(0, 0); };
window.csqNhap = function(k, loai, i, truong, v){
  const N = S.bo.nhap[k]; if (!N) return;
  if (loai === 'md') { if (truong === 'them') N.mo_dau.them = String(v || '').split('\n').map(x => x.trim()).filter(Boolean); else N.mo_dau[truong] = v; }
  else if (N.cau[i]) N.cau[i][truong] = v;
  danhSua(k);
};
window.csqThemCau = function(k){
  const N = S.bo.nhap[k]; if (!N || N.cau.length >= 8) return; N.cau.push({ q: '', q0: '', goi_y: '' }); veBo();
  const o = document.querySelectorAll('#csq-bo .csq-sua-khoi'), t = o.length && o[o.length - 1].querySelector('textarea'); if (t) t.focus();
};
window.csqXoaCau = function(k, i){ const N = S.bo.nhap[k]; if (!N || N.cau.length <= 1) return; N.cau.splice(i, 1); veBo(); };
window.csqDoiCho = function(k, i, d){ const N = S.bo.nhap[k]; if (!N) return; const j = i + d; if (j < 0 || j >= N.cau.length) return; const t = N.cau[i]; N.cau[i] = N.cau[j]; N.cau[j] = t; veBo(); };
window.csqHuySua = function(k){ delete S.bo.nhap[k]; if (!rong()) S.bo.dang = ''; veBo(); };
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
    delete S.bo.nhap[k]; if (!rong()) S.bo.dang = '';
    baoThe('bo', 'Đã lưu bộ câu hỏi ' + tenNhom(k) + '. Áp dụng cho các cửa hàng gửi thông báo từ bây giờ.');
    veBo();
  } catch(e){ bao(loiText(e), 'err'); if (b) b.disabled = false; }
};

})();
