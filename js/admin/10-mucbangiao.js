// ═══════════════════════════════════════════════════════════════════════════
//  CẤU HÌNH MỤC BÀN GIAO (admin/QLNS) — editor trực quan GIỐNG biên bản bàn giao
//  Hiện các nhóm + mục như lúc bàn giao. Thêm mục trong nhóm · tạo nhóm mới · xóa
//  mục/nhóm TỰ THÊM. 45 mục lõi + 3 nhóm gốc KHÓA (không xóa được).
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

function mucBGRender() {
  const body = document.getElementById('mucbg-body'); if (!body) return;
  const nhom = _mucBGCfg.nhom.slice();
  const muc = _mucBGCfg.muc || [];

  const groupHtml = nhom.map((nh, gi) => {
    const items = muc.filter(m => m.khu_vuc === nh.khu_vuc);
    const laGoc = !nh.la_tuy_chinh;
    const rows = items.length ? items.map(m => {
      const custom = m.la_tuy_chinh;
      return `<div class="mucbg-item" data-stt="${m.stt}" data-kv="${nh.khu_vuc}">
        <span class="mucbg-handle" title="Kéo để di chuyển">${BG_IC.keo}</span>
        <div class="bgn-mk-ten">${escHtml(m.ten)}${m.don_vi ? ' <small>('+escHtml(m.don_vi)+')</small>' : ''}${!custom ? ' <small>gốc</small>' : ''}</div>
        <button class="bgn-mk-sl${m.can_so_luong ? ' on' : ''}" aria-pressed="${!!m.can_so_luong}" onclick="mucBGToggleSL(${m.stt}, ${m.can_so_luong ? 'false' : 'true'})" title="Bật/tắt ô nhập số lượng ở biên bản">SL</button>
        <button class="nsh-icon" onclick="mucBGSuaMuc(${m.stt})" aria-label="Sửa" title="Sửa">${BG_IC.but}</button>
        <button class="nsh-icon nguy" onclick="mucBGXoaMuc(${m.stt})" aria-label="Xóa" title="Xóa">${BG_IC.thung}</button>
      </div>`;
    }).join('') : '<div class="bgn-chu-nho">Chưa có mục nào trong nhóm này</div>';

    return `<div class="nsh-the bgn-mk">
      <div class="bgn-mk-dau">
        <h3>${escHtml(nh.ten)}${laGoc ? ' <small>Nhóm gốc</small>' : ''}</h3>
        <button class="nsh-icon" onclick="mucBGNhomMove(${nh.khu_vuc},-1)" ${gi === 0 ? 'disabled' : ''} aria-label="Đưa nhóm lên" title="Đưa nhóm lên">${BG_IC.len}</button>
        <button class="nsh-icon" onclick="mucBGNhomMove(${nh.khu_vuc},1)" ${gi === nhom.length - 1 ? 'disabled' : ''} aria-label="Đưa nhóm xuống" title="Đưa nhóm xuống">${BG_IC.haxuong}</button>
        <button class="nsh-icon" onclick="mucBGSuaNhom(${nh.khu_vuc})" aria-label="Đổi tên" title="Đổi tên">${BG_IC.but}</button>
        ${!laGoc ? `<button class="nsh-icon nguy" onclick="mucBGXoaNhom(${nh.khu_vuc})" aria-label="Xóa" title="Xóa">${BG_IC.thung}</button>` : ''}
      </div>
      <div class="mucbg-list" data-kv="${nh.khu_vuc}">${rows}</div>
      <div class="bgn-them">
        <input id="mucbg-add-${nh.khu_vuc}" class="nsh-o" type="text" placeholder="Thêm mục vào nhóm này..." autocomplete="off"
          onkeydown="if(event.key==='Enter')mucBGThemMuc(${nh.khu_vuc})">
        <button class="nsh-nut phu" onclick="mucBGThemMuc(${nh.khu_vuc})">Thêm</button>
      </div>
    </div>`;
  }).join('');

  const taoNhom = `<div class="nsh-the bgn-mk">
    <div class="bgn-mk-dau"><h3>Tạo nhóm mới</h3></div>
    <div class="bgn-them">
      <input id="mucbg-nhom-ten" class="nsh-o" type="text" placeholder="Tên nhóm (vd: PCCC)" autocomplete="off"
        onkeydown="if(event.key==='Enter')mucBGThemNhom()">
      <button class="nsh-nut" onclick="mucBGThemNhom()">Tạo</button>
    </div>
  </div>`;

  body.innerHTML = '<div class="nsh-bao"><span>Kéo tay cầm ở đầu dòng để đổi thứ tự hoặc chuyển mục sang nhóm khác. Mục "Có vấn đề" khi bàn giao sẽ tự tạo sự vụ. Chỉ nhóm/mục tự thêm mới xóa được.</span></div>'
    + '<div class="bgn-mk-luoi">' + groupHtml + taoNhom + '</div>';
  body.onpointerdown = _mucbgPointerDown;   // [18/07] kéo-thả di chuyển mục (pointer-events → chạy iPhone)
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
  const ok = await appConfirm('Nếu mục đã dùng trong biên bản cũ, hệ thống sẽ ẨN mục (giữ nguyên lịch sử). Biên bản cũ không ảnh hưởng.', { title: 'Xóa mục', okLabel: 'Xóa', danger: true });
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
  const ok = await appConfirm('Xóa nhóm này và MỌI mục tự thêm trong nhóm? Biên bản cũ không ảnh hưởng.', { title: 'Xóa nhóm', okLabel: 'Xóa nhóm', danger: true });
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
