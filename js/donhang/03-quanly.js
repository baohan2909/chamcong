/* ════════════════════════════════════════════════════════════════════════
 *  PHÂN HỆ ĐƠN HÀNG ONLINE — TRANG QUẢN LÝ  [v13.46]
 *  3 tab: Theo dõi (list đơn realtime) · Báo cáo (thống kê) · Cài đặt (công tắc).
 * ════════════════════════════════════════════════════════════════════════ */

let dhQLTab        = 'theodoi';
let dhQLPollTimer  = null;
let dhQLFilter     = '';

const DH_TT = {
  MOI_TAO:        { t:'Mới tạo',        c:'mo'   },
  DANG_DIEU_PHOI: { t:'Đang điều phối', c:''     },
  CHO_CH_NHAN:    { t:'Chờ CH nhận',    c:'cho'  },
  CH_DA_NHAN:     { t:'CH đã nhận',     c:''     },
  DANG_DONG_GOI:  { t:'Đang đóng gói',  c:''     },
  DA_BOOK_SHIP:   { t:'Đã book ship',   c:''     },
  DANG_GIAO:      { t:'Đang giao',      c:''     },
  HOAN_TAT:       { t:'Hoàn tất',       c:'dat'  },
  HUY:            { t:'Hủy',            c:'loi'  }
};
function _dhTTBadge(tt){
  const m = DH_TT[tt] || { t: tt, c:'mo' };
  return `<span class="nsh-nhan-tt ${m.c}">${m.t}</span>`;
}
// [v19] thanh tiến độ 6 bước của đơn
const DH_BUOC = [['CHO_CH_NHAN','Chờ nhận'],['CH_DA_NHAN','Đã nhận'],['DANG_DONG_GOI','Đóng gói'],['DA_BOOK_SHIP','Book ship'],['DANG_GIAO','Đang giao'],['HOAN_TAT','Hoàn tất']];
function _dhTienDo(tt){
  if (tt === 'HUY') return '';
  const i = DH_BUOC.findIndex(b => b[0] === tt);
  return '<div class="dh-buoc">' + DH_BUOC.map((b, k) => '<div class="' + (k < i || tt === 'HOAN_TAT' ? 'xong' : k === i ? 'dang' : '') + '">' + b[1] + '</div>').join('') + '</div>';
}
function _dhVND(x){ return Number(x||0).toLocaleString('vi-VN'); }

// ─── Init ───────────────────────────────────────────────────────────────
window.dhQLInit = function(){
  if (!_dhCanAccess()) {
    showToast && showToast('Phân hệ đang chạy thử — chỉ tài khoản NS00490', 'warn');
    goToPage('home'); return;
  }
  dhQLSwitchTab('theodoi');
};
window.dhQLLeave = function(){
  if (dhQLPollTimer) { clearInterval(dhQLPollTimer); dhQLPollTimer = null; }
  dhQLCloseDetail(); dhQRClose();   // [v19] hộp nằm ngoài trang → rời trang phải đóng
};

window.dhQLSwitchTab = function(tab){
  dhQLTab = tab;
  if (dhQLPollTimer) { clearInterval(dhQLPollTimer); dhQLPollTimer = null; }
  document.querySelectorAll('.dh-ql-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.tab === tab));
  const body = document.getElementById('dh-ql-body');
  if (tab === 'theodoi') {
    dhQLRenderTheoDoiShell();
    dhQLLoadDon();
    dhQLPollTimer = setInterval(dhQLLoadDon, 5000);
  } else if (tab === 'baocao') {
    dhQLLoadThongKe();
  } else if (tab === 'caidat') {
    dhQLLoadSettings();
  }
};

// ─── TAB THEO DÕI ───────────────────────────────────────────────────────
function dhQLRenderTheoDoiShell(){
  const filters = [
    ['',              'Tất cả'],
    ['CHO_CH_NHAN',   'Chờ CH'],
    ['CH_DA_NHAN',    'CH nhận'],
    ['DANG_GIAO',     'Đang giao'],
    ['HOAN_TAT',      'Hoàn tất']
  ];
  document.getElementById('dh-ql-body').innerHTML = `
    <div class="dh-ql-chips nsh-chips">
      ${filters.map(f => `<button class="dh-ql-chip nsh-chip ${dhQLFilter===f[0]?'active':''}" onclick="dhQLSetFilter('${f[0]}')">${f[1]}</button>`).join('')}
    </div>
    <div id="dh-ql-don-list"><div class="dh-ql-loading nsh-ds nsh-trong">Đang tải...</div></div>`;
}
window.dhQLSetFilter = function(f){
  dhQLFilter = f;
  document.querySelectorAll('.dh-ql-chip').forEach(c =>
    c.classList.toggle('active', c.getAttribute('onclick').includes("'"+f+"'")));
  dhQLLoadDon();
};
async function dhQLLoadDon(){
  try {
    const { data, error } = await supa.rpc('dh_fn_list_don', { p_trang_thai: dhQLFilter || null, p_limit: 60 });
    if (error) throw error;
    const list = Array.isArray(data) ? data : [];
    const box = document.getElementById('dh-ql-don-list');
    if (!box) return;
    if (!list.length) { _dhVeNeuDoi(box, '<div class="nsh-ds nsh-trong">Chưa có đơn nào.</div>'); return; }
    _dhVeNeuDoi(box, '<div class="nsh-luoi">' + list.map(d => `
      <div class="dh-don nsh-the bam" onclick='dhQLDetail(${d.id})'>
        <div class="dh-don-dau">
          <span class="dh-don-ma">${escHtml(d.ma_don||'')}</span>
          ${_dhTTBadge(d.trang_thai)}
        </div>
        <div class="dh-don-sp">${escHtml(d.sp_ten||'')}${d.sp_size?(' · '+escHtml(d.sp_size)):''} · SL ${d.so_luong||1}</div>
        <div class="dh-don-chan">
          <span>${escHtml(d.ch_nhan_ten || 'chưa có CH')}</span>
          <b class="dh-don-gt">${_dhVND(d.gia_tri)}đ</b>
        </div>
      </div>`).join('') + '</div>');
  } catch(e){
    const box = document.getElementById('dh-ql-don-list');
    if (box) box._html = null, box.innerHTML = nsLoiHtml('Lỗi tải: ' + (e.message||''));
  }
}

window.dhQLDetail = async function(donId){
  try {
    const { data, error } = await supa.rpc('dh_fn_don_chi_tiet', { p_don_id: donId });
    if (error) throw error;
    if (!data || !data.ok) return;
    const d = data.don, dp = data.dieu_phoi || [];
    const hh = data.hoa_hong, tt = data.thanh_toan;
    window._dhQLCurDon = d;
    const ov = document.getElementById('dh-ql-detail');
    document.getElementById('dh-ql-detail-body').innerHTML = `
      <div class="dh-don-dau"><span class="dh-don-ma">${escHtml(d.ma_don||'')}</span>${_dhTTBadge(d.trang_thai)}</div>
      ${_dhTienDo(d.trang_thai)}
      <div class="dh-det-sec nsh-muc-ten">Khách hàng</div>
      <div class="dh-det-row"><span>Tên</span><b>${escHtml(d.khach_ten||'--')}</b></div>
      <div class="dh-det-row"><span>SĐT</span><b>${escHtml(d.khach_sdt||'--')}</b></div>
      <div class="dh-det-row"><span>Địa chỉ</span><b>${escHtml(d.dia_chi_full||'--')}</b></div>
      <div class="dh-det-sec nsh-muc-ten">Sản phẩm</div>
      <div class="dh-det-row"><span>Mặt hàng</span><b>${escHtml(d.sp_ten||'--')}${d.sp_size?(' · '+escHtml(d.sp_size)):''}</b></div>
      <div class="dh-det-row"><span>Số lượng</span><b>${d.so_luong||1}</b></div>
      <div class="dh-det-row"><span>Giá trị</span><b>${_dhVND(d.gia_tri)}đ</b></div>
      <div class="dh-det-row"><span>Thanh toán</span><b>${d.phuong_thuc_tt==='CK_TRUOC'?'CK trước':'COD'}${d.tt_trang_thai==='DA_TT'?' · đã TT':''}</b></div>
      <div class="dh-det-sec nsh-muc-ten">Hai bên (hoa hồng)</div>
      <div class="dh-det-row"><span>Người tư vấn</span><b>${escHtml(d.tu_van_ten||d.tu_van_ma||'--')}</b></div>
      <div class="dh-det-row"><span>Cửa hàng bán</span><b>${escHtml(d.ch_nhan_ten||'chưa có')}</b></div>
      <div class="dh-det-row"><span>Số đơn POS</span><b>${escHtml(d.so_don_pos||'chưa khớp')}</b></div>
      <div class="dh-det-sec nsh-muc-ten">Điều phối (${dp.length} cửa hàng)</div>
      ${dp.map(x => `
        <div class="dh-det-dp">
          <div class="nsh-dong-chu"><b>${escHtml(x.ten_ch||x.ma_ch)}</b>
          <span>${[x.khoang_cach_km!=null?Number(x.khoang_cach_km).toFixed(1).replace('.',',')+' km':'', x.trang_thai==='TU_CHOI'?escHtml(x.ly_do_tu_choi||''):''].filter(Boolean).join(' · ')}</span></div>
          <span class="nsh-nhan-tt ${({NHAN:'dat',TU_CHOI:'loi',HET_GIO:'mo'})[x.trang_thai]||'cho'}">${
            x.trang_thai==='NHAN'?'đã nhận':x.trang_thai==='TU_CHOI'?'từ chối':x.trang_thai==='HET_GIO'?'hết giờ':'đang chờ'
          }</span>
        </div>`).join('') || '<div class="dh-det-empty">Chưa điều phối</div>'}
      ${hh ? `
        <div class="dh-det-sec nsh-muc-ten">Hoa hồng đã chia</div>
        <div class="dh-det-hh">
          <div class="dh-det-row"><span>${escHtml(hh.tu_van_ten||'Tư vấn')} · ${hh.pct_tu_van}%</span><b>${_dhVND(hh.tien_tu_van)}đ</b></div>
          <div class="dh-det-row"><span>${escHtml(hh.ch_ten||'Cửa hàng')} · ${hh.pct_ban}%</span><b>${_dhVND(hh.tien_ban)}đ</b></div>
        </div>` : ''}`;
    document.getElementById('dh-ql-detail-chan').innerHTML = (function(){
        let h = '';
        if (d.phuong_thuc_tt === 'CK_TRUOC') {
          if (d.tt_trang_thai === 'DA_TT') h += '<div class="dh-det-paid nsh-bao dat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Đã thanh toán chuyển khoản</div>';
          else h += '<button class="nsh-nut phu" onclick="dhQLShowQR('+d.id+')">Hiện QR thanh toán</button>';
        }
        const nx = {CH_DA_NHAN:['DANG_DONG_GOI','Đã đóng gói'],DANG_DONG_GOI:['DA_BOOK_SHIP','Đã book ship'],DA_BOOK_SHIP:['DANG_GIAO','Đang giao'],DANG_GIAO:['HOAN_TAT','Hoàn tất đơn']}[d.trang_thai];
        if (nx) {
          h += '<button class="nsh-nut" onclick="dhQLChuyenTT('+d.id+',\''+nx[0]+'\')">'+nx[1]+'</button>';
        }
        return h;
      })();
    ov.style.display = 'flex';
  } catch(e){
    showToast && showToast('Lỗi: '+(e.message||e), 'error');
  }
};
window.dhQLCloseDetail = function(){
  const ov = document.getElementById('dh-ql-detail');
  if (ov) ov.style.display = 'none';
};

// ─── TAB BÁO CÁO ────────────────────────────────────────────────────────
function _dhBcTop(ten, ds, trong){
  return '<div class="nsh-the"><h3 class="nsh-muc-ten">' + ten + '</h3>' + (ds.length
    ? ds.map(x => '<div class="dh-det-row"><span>' + escHtml(x[0]||'--') + '</span><b>' + x[1] + '</b></div>').join('')
    : '<div class="dh-det-empty">' + trong + '</div>') + '</div>';
}
async function dhQLLoadThongKe(){
  document.getElementById('dh-ql-body').innerHTML = '<div class="dh-ql-loading nsh-ds nsh-trong">Đang tính thống kê...</div>';
  try {
    const { data, error } = await supa.rpc('dh_fn_thong_ke');
    if (error) throw error;
    const s = data || {};
    const tyLeNhan = s.so_gui ? Math.round((s.so_nhan/s.so_gui)*100) : 0;
    const tyLeTuChoi = s.so_gui ? Math.round((s.so_tu_choi/s.so_gui)*100) : 0;
    document.getElementById('dh-ql-body').innerHTML = `
      <div class="nsh-so-luoi">
        <div class="nsh-so"><span>Tổng đơn</span><b>${s.tong_don||0}</b></div>
        <div class="nsh-so cho"><span>Đang xử lý</span><b>${s.dang_xu_ly||0}</b></div>
        <div class="nsh-so dat"><span>Hoàn tất</span><b>${s.hoan_tat||0}</b></div>
        <div class="nsh-so loi"><span>Hủy</span><b>${s.huy||0}</b></div>
        <div class="nsh-so dat"><span>Tỷ lệ nhận đơn</span><b>${tyLeNhan}%</b></div>
        <div class="nsh-so loi"><span>Tỷ lệ từ chối</span><b>${tyLeTuChoi}%</b></div>
        <div class="nsh-so dh-bc-tien"><span>Tổng giá trị đơn hoàn tất</span><b>${_dhVND(s.tong_gia_tri)}đ</b></div>
      </div>
      <div class="nsh-luoi dh-bc-top">
        ${_dhBcTop('Top cửa hàng nhận nhiều đơn', (s.top_ch||[]).map(c => [c.ten, c.so_don + ' đơn']), 'Chưa có dữ liệu')}
        ${_dhBcTop('Top người tư vấn', (s.top_tu_van||[]).map(c => [c.ten, c.so_don + ' đơn']), 'Chưa có dữ liệu')}
        ${_dhBcTop('Lý do từ chối', (s.ly_do_tu_choi||[]).map(c => [c.ly_do, c.c + ' lần']), 'Chưa có từ chối nào')}
      </div>`;
  } catch(e){
    document.getElementById('dh-ql-body').innerHTML = nsLoiHtml('Lỗi: ' + (e.message||''));
  }
}

// ─── TAB CÀI ĐẶT (công tắc + tham số) ───────────────────────────────────
async function dhQLLoadSettings(){
  document.getElementById('dh-ql-body').innerHTML = '<div class="dh-ql-loading nsh-ds nsh-trong">Đang tải cấu hình...</div>';
  let s = {};
  try {
    const { data } = await supa.rpc('dh_fn_get_settings');
    s = data || {};
  } catch(e){}
  const g = (k, d) => (s[k] !== undefined && s[k] !== null) ? s[k] : d;
  const cheDo = g('donhang.che_do','demo');
  const ahaEnv = g('donhang.ahamove_env','sandbox');

  document.getElementById('dh-ql-body').innerHTML = `
    <div class="dh-cd-warn nsh-bao cho">Đổi sang LIVE là bật phân hệ cho nhân viên + cửa hàng dùng thật. Hãy chắc chắn đã test xong.</div>

    <section class="nsh-the"><h3 class="nsh-muc-ten">Công tắc chính</h3><div class="dh-cd-ds">
    <div class="dh-cd-toggle">
      <div class="nsh-dong-chu"><b>Chế độ phân hệ</b><span>demo = chỉ ADMIN · live = mọi người</span></div>
      <div class="dh-seg nsh-doan">
        <button class="dh-seg-btn ${cheDo==='demo'?'active':''}" onclick="dhQLSetSeg('che_do','demo',this)">Demo</button>
        <button class="dh-seg-btn dh-seg-live ${cheDo==='live'?'active':''}" onclick="dhQLSetSeg('che_do','live',this)">LIVE</button>
      </div>
    </div>
    <div class="dh-cd-toggle">
      <div class="nsh-dong-chu"><b>Môi trường Ahamove</b><span>sandbox = test · production = giao thật</span></div>
      <div class="dh-seg nsh-doan">
        <button class="dh-seg-btn ${ahaEnv==='sandbox'?'active':''}" onclick="dhQLSetSeg('ahamove_env','sandbox',this)">Sandbox</button>
        <button class="dh-seg-btn dh-seg-live ${ahaEnv==='production'?'active':''}" onclick="dhQLSetSeg('ahamove_env','production',this)">Thật</button>
      </div>
    </div>
    </div></section>
    <section class="nsh-the"><h3 class="nsh-muc-ten">Tham số điều phối</h3><div class="dh-luoi2">
    <div class="nsh-truong"><label>Bán kính đợt sóng (+km)</label><input class="dh-cd-inp nsh-o" id="cd-ban_kinh_km" type="number" step="0.5" value="${g('donhang.ban_kinh_km',2)}"></div>
    <div class="nsh-truong"><label>Thời gian CH nhận (giây)</label><input class="dh-cd-inp nsh-o" id="cd-timeout_giay" type="number" value="${g('donhang.timeout_giay',180)}"></div>
    <div class="nsh-truong"><label>Cảnh báo chưa lên POS (phút)</label><input class="dh-cd-inp nsh-o" id="cd-canhbao_phut" type="number" value="${g('donhang.canhbao_phut',30)}"></div>
    </div></section>
    <section class="nsh-the"><h3 class="nsh-muc-ten">Hoa hồng (%)</h3><div class="dh-luoi2">
      <div class="nsh-truong"><label>Người tư vấn</label><input class="dh-cd-inp nsh-o" id="cd-pct_tu_van" type="number" value="${g('donhang.pct_tu_van',50)}"></div>
      <div class="nsh-truong"><label>Cửa hàng bán</label><input class="dh-cd-inp nsh-o" id="cd-pct_ban" type="number" value="${g('donhang.pct_ban',50)}"></div>
    </div></section>
    <section class="nsh-the"><h3 class="nsh-muc-ten">Tài khoản nhận tiền (VietQR)</h3><div class="dh-luoi2">
    <div class="nsh-truong"><label>Mã ngân hàng (vd VCB, MB, TCB)</label><input class="dh-cd-inp nsh-o" id="cd-tt_ngan_hang" value="${escHtml(g('donhang.tt_ngan_hang',''))}"></div>
    <div class="nsh-truong"><label>Số tài khoản</label><input class="dh-cd-inp nsh-o" id="cd-tt_so_tk" value="${escHtml(g('donhang.tt_so_tk',''))}"></div>
    <div class="nsh-truong"><label>Tên chủ tài khoản</label><input class="dh-cd-inp nsh-o" id="cd-tt_ten_tk" value="${escHtml(g('donhang.tt_ten_tk',''))}"></div>
    <div class="nsh-truong"><label>Tiền tố nội dung CK</label><input class="dh-cd-inp nsh-o" id="cd-tt_tien_to" value="${escHtml(g('donhang.tt_tien_to','NS'))}"></div>
    </div></section>
    <section class="nsh-the"><h3 class="nsh-muc-ten">Tài khoản SePay (tự xác nhận tiền vào)</h3><div class="dh-luoi2">
    <div class="nsh-truong"><label>Ngân hàng kết nối SePay (vd TPBank)</label><input class="dh-cd-inp nsh-o" id="cd-sepay_ngan_hang" value="${escHtml(g('donhang.sepay_ngan_hang',''))}"></div>
    <div class="nsh-truong"><label>Số tài khoản kết nối SePay</label><input class="dh-cd-inp nsh-o" id="cd-sepay_so_tk" value="${escHtml(g('donhang.sepay_so_tk',''))}"></div>
    <div class="nsh-truong"><label>Tên chủ tài khoản</label><input class="dh-cd-inp nsh-o" id="cd-sepay_ten_tk" value="${escHtml(g('donhang.sepay_ten_tk',''))}"></div>
    </div></section>
    <div class="nsh-hang-nut"><button class="dh-cd-save nsh-nut" onclick="dhQLSaveSettings()">Lưu cấu hình</button></div>`;
}

// Toggle segment → lưu ngay
window.dhQLSetSeg = async function(key, val, el){
  const grp = el.parentElement;
  grp.querySelectorAll('.dh-seg-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  try {
    await supa.rpc('dh_fn_update_setting', { p_key: 'donhang.'+key, p_value: val });
    // cập nhật cache runtime để các màn khác thấy ngay
    if (window.APP_SETTINGS) window.APP_SETTINGS['donhang.'+key] = val;
    showToast && showToast('Đã lưu: '+key+' = '+val, 'success');
  } catch(e){ showToast && showToast('Lỗi lưu: '+(e.message||e), 'error'); }
};

window.dhQLSaveSettings = async function(){
  const num = id => { const el = document.getElementById('cd-'+id); return el ? parseFloat(el.value)||0 : null; };
  const str = id => { const el = document.getElementById('cd-'+id); return el ? el.value.trim() : null; };
  const items = [
    ['donhang.ban_kinh_km',  num('ban_kinh_km')],
    ['donhang.timeout_giay', num('timeout_giay')],
    ['donhang.canhbao_phut', num('canhbao_phut')],
    ['donhang.pct_tu_van',   num('pct_tu_van')],
    ['donhang.pct_ban',      num('pct_ban')],
    ['donhang.tt_ngan_hang', str('tt_ngan_hang')],
    ['donhang.tt_so_tk',     str('tt_so_tk')],
    ['donhang.tt_ten_tk',    str('tt_ten_tk')],
    ['donhang.tt_tien_to',   str('tt_tien_to')],
    ['donhang.sepay_ngan_hang', str('sepay_ngan_hang')],
    ['donhang.sepay_so_tk',     str('sepay_so_tk')],
    ['donhang.sepay_ten_tk',    str('sepay_ten_tk')]
  ];
  const btn = event && event.target;
  if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu...'; }
  try {
    for (const [k,v] of items) {
      await supa.rpc('dh_fn_update_setting', { p_key: k, p_value: v });
      if (window.APP_SETTINGS) window.APP_SETTINGS[k] = v;
    }
    showToast && showToast('Đã lưu toàn bộ cấu hình', 'success');
  } catch(e){ showToast && showToast('Lỗi: '+(e.message||e), 'error'); }
  finally { if (btn) { btn.disabled = false; btn.textContent = 'Lưu cấu hình'; } }
};

// ─── Chuyển trạng thái đơn (đóng gói → ship → giao → hoàn tất) ──────────
window.dhQLChuyenTT = async function(donId, tt){
  try {
    let res;
    if (tt === 'HOAN_TAT') res = await supa.rpc('dh_fn_hoan_tat', { p_don_id: donId });
    else res = await supa.rpc('dh_fn_trang_thai', { p_don_id: donId, p_trang_thai: tt });
    if (res.error) throw res.error;
    showToast && showToast(tt==='HOAN_TAT' ? 'Đơn hoàn tất · đã chia hoa hồng' : 'Đã cập nhật trạng thái', 'success');
    dhQLDetail(donId);
    dhQLLoadDon();
  } catch(e){ showToast && showToast('Lỗi: '+(e.message||e), 'error'); }
};

// ─── QR thanh toán VietQR (động, miễn phí qua img.vietqr.io) ────────────
window.dhQLShowQR = async function(donId){
  try {
    const { data, error } = await supa.rpc('dh_fn_tao_thanh_toan', { p_don_id: donId });
    if (error) throw error;
    if (!data || !data.ok) { showToast && showToast((data&&data.error)||'Lỗi tạo thanh toán', 'warn'); return; }

    const bank = _getSetting('donhang.tt_ngan_hang', '');
    const acc  = _getSetting('donhang.tt_so_tk', '');
    const name = _getSetting('donhang.tt_ten_tk', '');
    if (!bank || !acc) { showToast && showToast('Chưa cấu hình ngân hàng nhận tiền — vào tab Cài đặt', 'warn'); return; }

    const amt  = Math.round(Number(data.so_tien) || 0);
    const ndck = data.noi_dung_ck;
    const qrUrl = 'https://img.vietqr.io/image/' + encodeURIComponent(bank) + '-' + encodeURIComponent(acc)
                + '-compact2.png?amount=' + amt + '&addInfo=' + encodeURIComponent(ndck)
                + '&accountName=' + encodeURIComponent(name);

    document.getElementById('dh-qr-img').src = qrUrl;
    document.getElementById('dh-qr-amt').textContent = _dhVND(amt) + 'đ';
    document.getElementById('dh-qr-ndck').textContent = ndck;
    document.getElementById('dh-qr-bank').textContent = String(bank).toUpperCase() + ' · ' + acc;
    document.getElementById('dh-qr-name').textContent = name || '--';
    window._dhQRDonId = donId;
    document.getElementById('dh-qr-overlay').style.display = 'flex';
  } catch(e){ showToast && showToast('Lỗi: '+(e.message||e), 'error'); }
};
window.dhQRClose = function(){ const o = document.getElementById('dh-qr-overlay'); if (o) o.style.display = 'none'; };

// Xác nhận đã nhận tiền (thủ công — webhook SePay thay thế khi go-live)
window.dhQLXacNhanTT = async function(){
  const donId = window._dhQRDonId;
  if (!donId) return;
  const btn = event && event.target;
  if (btn) { btn.disabled = true; btn.textContent = 'Đang xác nhận...'; }
  try {
    const { error } = await supa.rpc('dh_fn_xac_nhan_tt', { p_don_id: donId });
    if (error) throw error;
    showToast && showToast('Đã xác nhận thanh toán', 'success');
    dhQRClose();
    dhQLDetail(donId);
    dhQLLoadDon();
  } catch(e){ showToast && showToast('Lỗi: '+(e.message||e), 'error'); }
  finally { if (btn) { btn.disabled = false; btn.textContent = 'Xác nhận đã nhận tiền'; } }
};
