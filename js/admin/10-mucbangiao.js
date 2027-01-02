// ═══════════════════════════════════════════════════════════════════════════
//  CẤU HÌNH MỤC BÀN GIAO (admin/QLNS) — editor trực quan GIỐNG biên bản bàn giao
//  Mỗi nhóm một bảng gọn: kéo-thả đổi chỗ · bật ô số lượng · sửa · xóa · thêm mục ngay cuối bảng.
//  Nhóm gốc không xóa được; mục đã dùng trong biên bản cũ khi xóa chỉ bị ẩn.
//  Mục lưu ở danh_muc_tai_san_chuan (la_tuy_chinh), nhóm ở bg_nhom_taisan.
//  RPC: fn_bg_cauhinh / fn_bg_muc_them / fn_bg_muc_xoa / fn_bg_nhom_them / fn_bg_nhom_xoa.
// ═══════════════════════════════════════════════════════════════════════════
let _mucBGCfg = { nhom: [], muc: [] };

// [v19] Mục kiểm tra là MỘT TAB của trang Bàn giao (Quản lý) — thôi dựng lớp phủ riêng
function mucBGOpen() {
  window._bgqlMoTab = 'muc';
  goToPage('bangiao-ql');
}

async function mucBGLoad() {
  const body = document.getElementById('mucbg-body'); if (!body) return;
  try {
    const { data, error } = await supa.rpc('fn_bg_cauhinh');
    if (error) throw error;
    _mucBGCfg = { nhom: (data && data.nhom) || [], muc: (data && data.muc) || [] };
    mucBGRender();
  } catch (e) {
    body.innerHTML = nsLoiHtml('Lỗi tải cấu hình: ' + (e.message || ''), 'mucBGLoad()');
  }
}

let _mucBGTim = '';
function mucBGRender() {
  const body = document.getElementById('mucbg-body'); if (!body) return;
  const nhom = _mucBGCfg.nhom.slice(), muc = _mucBGCfg.muc || [];
  const nut = (ten, ham, ic, lop, khoa) => `<button type="button" class="nsq-nut hinh${lop||''}" onclick="${ham}"${khoa?' disabled':''} aria-label="${ten}" title="${ten}">${ic}</button>`;

  const nhomHtml = nhom.map((nh, gi) => {
    const items = muc.filter(m => m.khu_vuc === nh.khu_vuc), laGoc = !nh.la_tuy_chinh;
    return `<section class="nsq-ds bgn-mk">
      <div class="nsq-nhom"><b>${escHtml(nh.ten)}</b><small>${items.length} mục${laGoc ? '' : ' · nhóm tự thêm'}</small><span class="nsq-viec">
        ${nut('Đưa nhóm lên', `mucBGNhomMove(${nh.khu_vuc},-1)`, BG_IC.len, '', gi === 0)}${nut('Đưa nhóm xuống', `mucBGNhomMove(${nh.khu_vuc},1)`, BG_IC.haxuong, '', gi === nhom.length - 1)}${nut('Đổi tên nhóm', `mucBGSuaNhom(${nh.khu_vuc})`, BG_IC.but)}${laGoc ? '' : nut('Xóa nhóm', `mucBGXoaNhom(${nh.khu_vuc})`, BG_IC.thung, ' do')}</span></div>
      <div class="mucbg-list" data-kv="${nh.khu_vuc}">${items.length ? items.map(m => `<div class="mucbg-item" data-stt="${m.stt}" data-kv="${nh.khu_vuc}">
        <span class="mucbg-handle" title="Kéo để đổi chỗ">${BG_IC.keo}</span>
        <div class="bgn-mk-ten">${escHtml(m.ten)}${m.don_vi ? ' <small>('+escHtml(m.don_vi)+')</small>' : ''}${m.la_tuy_chinh ? ' <small class="moi">tự thêm</small>' : ''}</div>
        <button type="button" class="bgn-mk-sl${m.can_so_luong ? ' on' : ''}" role="switch" aria-checked="${!!m.can_so_luong}" onclick="mucBGToggleSL(${m.stt}, ${m.can_so_luong ? 'false' : 'true'})" title="Bật: biên bản hỏi số lượng thay vì tình trạng"><i></i><span>Số lượng</span></button>
        ${nut('Sửa tên', `mucBGSuaMuc(${m.stt})`, BG_IC.but)}${nut('Xóa', `mucBGXoaMuc(${m.stt})`, BG_IC.thung, ' do')}
      </div>`).join('') : '<div class="bgn-mk-trong">Chưa có mục nào. Kéo mục khác vào đây hoặc thêm bên dưới</div>'}</div>
      <div class="bgn-them"><input id="mucbg-add-${nh.khu_vuc}" class="nsh-o" type="text" placeholder="Thêm mục vào nhóm này…" aria-label="Thêm mục vào ${escHtml(nh.ten)}" autocomplete="off" onkeydown="if(event.key==='Enter')mucBGThemMuc(${nh.khu_vuc})"><button class="nsq-nut" onclick="mucBGThemMuc(${nh.khu_vuc})">Thêm</button></div>
    </section>`;
  }).join('');

  body.innerHTML = `<div class="nsq-cu bgn-cu bgn-mk-cu">
      <input type="search" class="nsh-o tim" aria-label="Tìm mục kiểm tra" placeholder="Tìm mục kiểm tra…" value="${escHtml(_mucBGTim)}" oninput="mucBGLoc(this.value)">
      <span class="nsq-dem"><b>${muc.length}</b> mục · <b>${nhom.length}</b> nhóm</span>
      <div class="bgn-them day"><input id="mucbg-nhom-ten" class="nsh-o" type="text" placeholder="Tên nhóm mới (vd: PCCC)" aria-label="Tên nhóm mới" autocomplete="off" onkeydown="if(event.key==='Enter')mucBGThemNhom()"><button class="nsh-nut nho" onclick="mucBGThemNhom()">Tạo nhóm</button></div>
    </div>
    <p class="bgn-mk-ghi">Kéo tay cầm ở đầu dòng để đổi thứ tự hoặc chuyển nhóm. Mục báo "Có sự cố" khi bàn giao sẽ tự tạo sự vụ. Mục đã dùng trong biên bản cũ khi xóa chỉ bị ẩn, lịch sử giữ nguyên.</p>
    <div class="bgn-mk-luoi">${nhomHtml}</div>`;
  body.onpointerdown = _mucbgPointerDown;   // [18/07] kéo-thả di chuyển mục (pointer-events → chạy iPhone)
  if (_mucBGTim) mucBGLoc(_mucBGTim);
}
// Lọc tại chỗ theo tên mục
function mucBGLoc(v) {
  _mucBGTim = v; const q = (v || '').trim();
  document.querySelectorAll('#mucbg-body .mucbg-item').forEach(d => { d.hidden = !!q && !d.querySelector('.bgn-mk-ten').textContent.nsCo(q); });
  document.querySelectorAll('#mucbg-body .bgn-mk').forEach(g => { g.hidden = !!q && !g.querySelector('.mucbg-item:not([hidden])'); });
}

// ═══════════════ KÉO-THẢ DI CHUYỂN MỤC (pointer-events, hợp iPhone) ═══════════════
let _mucBGDrag = null;

function _mucbgPointerDown(e) {
  const handle = e.target.closest && e.target.closest('.mucbg-handle');
  if (!handle) return;
  const row = handle.closest('[data-stt]');
  if (!row) return;
  e.preventDefault();
  const rect = row.getBoundingClientRect();
  const clone = row.cloneNode(true);
  clone.classList.add('bgn-mk-bay');
  clone.style.left = rect.left + 'px'; clone.style.top = rect.top + 'px'; clone.style.width = rect.width + 'px';
  document.body.appendChild(clone);
  row.classList.add('bgn-mk-dang');
  _mucBGDrag = {
    stt: Number(row.getAttribute('data-stt')),
    row: row, clone: clone, target: null,
    offX: e.clientX - rect.left, offY: e.clientY - rect.top
  };
  window.addEventListener('pointermove', _mucbgPointerMove, { passive: false });
  window.addEventListener('pointerup', _mucbgPointerUp);
  window.addEventListener('pointercancel', _mucbgPointerUp);
}

function _mucbgPointerMove(e) {
  const d = _mucBGDrag; if (!d) return;
  e.preventDefault();
  d.clone.style.left = (e.clientX - d.offX) + 'px';
  d.clone.style.top = (e.clientY - d.offY) + 'px';
  d.clone.style.display = 'none';
  const el = document.elementFromPoint(e.clientX, e.clientY);
  d.clone.style.display = '';
  _mucbgClearIndicator();
  const overItem = el && el.closest && el.closest('.mucbg-item[data-stt]');
  const overList = el && el.closest && el.closest('.mucbg-list');
  if (overItem && overItem !== d.row) {
    const r = overItem.getBoundingClientRect();
    const before = e.clientY < r.top + r.height / 2;
    const line = document.createElement('div');
    line.className = 'mucbg-drop-line';
    overItem.parentNode.insertBefore(line, before ? overItem : overItem.nextSibling);
    d.target = { kv: Number(overItem.getAttribute('data-kv')), refStt: Number(overItem.getAttribute('data-stt')), before: before };
  } else if (overList) {
    overList.setAttribute('data-hl', '1');
    d.target = { kv: Number(overList.getAttribute('data-kv')), refStt: null, before: false };
  } else {
    d.target = null;
  }
}

function _mucbgClearIndicator() {
  document.querySelectorAll('.mucbg-drop-line').forEach(x => x.remove());
  document.querySelectorAll('.mucbg-list[data-hl="1"]').forEach(x => { x.removeAttribute('data-hl'); });
}

async function _mucbgPointerUp() {
  window.removeEventListener('pointermove', _mucbgPointerMove);
  window.removeEventListener('pointerup', _mucbgPointerUp);
  window.removeEventListener('pointercancel', _mucbgPointerUp);
  const d = _mucBGDrag; _mucBGDrag = null;
  if (!d) return;
  if (d.clone) d.clone.remove();
  if (d.row) d.row.classList.remove('bgn-mk-dang');
  _mucbgClearIndicator();
  if (!d.target) return;
  const kv = d.target.kv;
  const cur = (_mucBGCfg.muc || []).filter(m => m.khu_vuc === kv && m.stt !== d.stt).map(m => m.stt);
  let idx = cur.length;
  if (d.target.refStt != null) {
    const p = cur.indexOf(d.target.refStt);
    if (p >= 0) idx = d.target.before ? p : p + 1;
  }
  cur.splice(idx, 0, d.stt);
  try {
    const { data, error } = await supa.rpc('fn_bg_muc_sapxep', { p_admin: SESSION.ma, p_khu_vuc: kv, p_stts: cur });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast('✓ Đã di chuyển', 'ok');
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
  mucBGLoad();
}

async function mucBGThemMuc(khuVuc) {
  const inp = document.getElementById('mucbg-add-' + khuVuc);
  const ten = (inp && inp.value || '').trim();
  if (!ten) { showToast('Nhập tên mục', 'warn'); return; }
  try {
    const { data, error } = await supa.rpc('fn_bg_muc_them', { p_admin: SESSION.ma, p_ten: ten, p_khu_vuc: khuVuc, p_don_vi: '' });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast('✓ Đã thêm mục', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

async function mucBGXoaMuc(stt) {
  const ok = await appConfirm('Nếu mục đã dùng trong biên bản cũ, hệ thống sẽ ẩn mục (giữ nguyên lịch sử). Biên bản cũ không ảnh hưởng.', { title: 'Xóa mục', okLabel: 'Xóa', danger: true });
  if (!ok) return;
  try {
    const { data, error } = await supa.rpc('fn_bg_muc_xoa', { p_admin: SESSION.ma, p_stt: stt });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast(data.mode === 'hidden' ? '✓ Đã ẩn mục (đã dùng trong biên bản)' : '✓ Đã xóa mục', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

// [18/07] Sửa (đổi tên) mục — cả mục gốc lẫn tự thêm (admin toàn quyền)
async function mucBGSuaMuc(stt) {
  const m = (_mucBGCfg.muc || []).find(x => x.stt === stt);
  const ten = await _mucBGPrompt('Sửa tên mục', (m && m.ten) || '');
  if (ten === null) return;
  const t = ten.trim();
  if (!t) { showToast('Tên trống', 'warn'); return; }
  try {
    const { data, error } = await supa.rpc('fn_bg_muc_sua', { p_admin: SESSION.ma, p_stt: stt, p_ten: t });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast('✓ Đã sửa tên', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

async function mucBGThemNhom() {
  const inp = document.getElementById('mucbg-nhom-ten');
  const ten = (inp && inp.value || '').trim();
  if (!ten) { showToast('Nhập tên nhóm', 'warn'); return; }
  try {
    const { data, error } = await supa.rpc('fn_bg_nhom_them', { p_admin: SESSION.ma, p_ten: ten });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast('✓ Đã tạo nhóm', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

async function mucBGXoaNhom(khuVuc) {
  const ok = await appConfirm('Xóa nhóm này và mọi mục tự thêm trong nhóm? Biên bản cũ không ảnh hưởng.', { title: 'Xóa nhóm', okLabel: 'Xóa nhóm', danger: true });
  if (!ok) return;
  try {
    const { data, error } = await supa.rpc('fn_bg_nhom_xoa', { p_admin: SESSION.ma, p_khu_vuc: khuVuc });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast('✓ Đã xóa nhóm', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

// [18/07] Dialog nhập styled — thay prompt() native (bảng đen iOS). Trả tên mới hoặc null nếu hủy.
function _mucBGPrompt(title, value, okLabel) {
  return new Promise(resolve => {
    const bd = document.createElement('div');
    bd.className = 'nsh-nen bgn-hoi';
    bd.innerHTML = `
      <div class="nsh-hop">
        <div class="nsh-hop-dau"><h3>${escHtml(title)}</h3></div>
        <div class="nsh-hop-than"><input id="_mucbg-prompt-inp" class="nsh-o" type="text" value="${escHtml(value || '')}" autocomplete="off" aria-label="${escHtml(title)}"></div>
        <div class="nsh-hop-chan">
          <button class="nsh-nut phu" id="_mucbg-prompt-cancel">${okLabel ? 'Đóng' : 'Hủy'}</button>
          <button class="nsh-nut" id="_mucbg-prompt-ok">${escHtml(okLabel || 'Lưu')}</button>
        </div>
      </div>`;
    document.body.appendChild(bd);
    const inp = bd.querySelector('#_mucbg-prompt-inp');
    const done = (val) => { bd.remove(); resolve(val); };
    bd.querySelector('#_mucbg-prompt-cancel').onclick = () => done(null);
    bd.querySelector('#_mucbg-prompt-ok').onclick = () => done(inp.value);
    bd.onclick = (e) => { if (e.target === bd) done(null); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value); });
    setTimeout(() => { try { inp.focus(); inp.select(); } catch (_) {} }, 60);
  });
}

// [18/07] Đổi tên nhóm (mọi nhóm, kể cả gốc)
async function mucBGSuaNhom(khuVuc) {
  const nh = (_mucBGCfg.nhom || []).find(x => x.khu_vuc === khuVuc);
  const ten = await _mucBGPrompt('Đổi tên nhóm', (nh && nh.ten) || '');
  if (ten === null) return;
  const t = ten.trim();
  if (!t) { showToast('Tên trống', 'warn'); return; }
  try {
    const { data, error } = await supa.rpc('fn_bg_nhom_sua', { p_admin: SESSION.ma, p_khu_vuc: khuVuc, p_ten: t });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast('✓ Đã đổi tên nhóm', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

// [18/07] Đổi thứ tự nhóm — số đầu nhóm trong biên bản tự chạy theo (biên bản render nhóm theo thu_tu)
async function mucBGNhomMove(khuVuc, dir) {
  const order = (_mucBGCfg.nhom || []).map(x => x.khu_vuc);
  const i = order.indexOf(khuVuc), j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return;
  order.splice(i, 1);
  order.splice(j, 0, khuVuc);
  try {
    const { data, error } = await supa.rpc('fn_bg_nhom_sapxep', { p_admin: SESSION.ma, p_khu_vucs: order });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast('✓ Đã đổi thứ tự nhóm', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

// [18/07] Bật/tắt cờ "cần số lượng" cho mục → biên bản hiện ô nhập số
async function mucBGToggleSL(stt, can) {
  try {
    const { data, error } = await supa.rpc('fn_bg_muc_soluong', { p_admin: SESSION.ma, p_stt: stt, p_can: can });
    if (error || !data || !data.ok) throw new Error((data && data.error) || (error && error.message) || 'Lỗi');
    showToast(can ? '✓ Bật ô số lượng' : '✓ Tắt ô số lượng', 'ok');
    mucBGLoad();
  } catch (e) { showToast('Lỗi: ' + (e.message || e), 'err'); }
}

window.mucBGOpen = mucBGOpen;
window.mucBGThemMuc = mucBGThemMuc;
window.mucBGXoaMuc = mucBGXoaMuc;
window.mucBGSuaMuc = mucBGSuaMuc;
window.mucBGThemNhom = mucBGThemNhom;
window.mucBGXoaNhom = mucBGXoaNhom;
window.mucBGSuaNhom = mucBGSuaNhom;
window.mucBGNhomMove = mucBGNhomMove;
window.mucBGToggleSL = mucBGToggleSL;
window.mucBGLoc = mucBGLoc;
