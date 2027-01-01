// ═══════════════════════════════════════════════════════════
// [v10.85] QLNS SỬA CẢNH BÁO BỔ SUNG CA (CH/ca/giờ/ngày)
// ═══════════════════════════════════════════════════════════
let _suaCBData = null;

async function moModalSuaCB(d){
  _suaCBData = d;
  const modal = document.getElementById('sua-cb-modal');
  document.getElementById('scb-err').style.display = 'none';
  // Set giá trị hiện tại
  document.getElementById('scb-ngay').value = d.ngay || '';
  document.getElementById('scb-gio').value = (d.gio || '').length === 5 ? d.gio : '';
  // Đoán loại ca từ nội dung CB
  const noiDung = (d.noiDung || '').toUpperCase();
  let loai = 'RA_CA';
  if (noiDung.includes('VAO_CA') || noiDung.includes('VÀO CA')) loai = 'VAO_CA';
  else if (noiDung.includes('RA_GIUA') || noiDung.includes('RA GIỮA')) loai = 'RA_GIUA_CA';
  else if (noiDung.includes('VAO_GIUA') || noiDung.includes('VÀO GIỮA')) loai = 'VAO_GIUA_CA';
  document.getElementById('scb-loai').value = loai;
  // Load CH list (dùng chung logic với bsc-ch)
  const selCH = document.getElementById('scb-ch');
  if (selCH.options.length <= 1) {
    try {
      const { data } = await supa.from('cua_hang')
        .select('ma_ch, ten_ch, khu_vuc')
        .eq('trang_thai', 'ĐANG HOẠT ĐỘNG')
        .order('khu_vuc').order('ten_ch');
      if (data) {
        let lastKV = '';
        data.forEach(ch => {
          if (ch.khu_vuc !== lastKV) {
            const og = document.createElement('optgroup');
            og.label = ch.khu_vuc || 'Khác';
            selCH.appendChild(og);
            lastKV = ch.khu_vuc;
          }
          const opt = document.createElement('option');
          opt.value = ch.ma_ch;
          opt.textContent = ch.ma_ch + ' · ' + ch.ten_ch;
          selCH.lastElementChild.appendChild(opt);
        });
      }
    } catch (e) {}
  }
  selCH.value = d.maCh || '';
  modal.style.display = 'flex';
}

function dongModalSuaCB(){
  document.getElementById('sua-cb-modal').style.display = 'none';
  _suaCBData = null;
}

async function luuSuaCB(){
  if (!_suaCBData) return;
  const ngay = document.getElementById('scb-ngay').value;
  const gio = document.getElementById('scb-gio').value;
  const loai = document.getElementById('scb-loai').value;
  const maCh = document.getElementById('scb-ch').value;
  const err = document.getElementById('scb-err');
  if (!ngay || !gio || !maCh) {
    err.textContent = 'Vui lòng nhập đủ ngày, giờ và cửa hàng.';
    err.style.display = 'block';
    return;
  }
  const btn = document.getElementById('scb-btn-luu');
  btn.disabled = true; btn.textContent = 'Đang lưu...';
  try {
    // 1) Sửa cảnh báo + cham_cong
    const { data: r1, error: e1 } = await supa.rpc('fn_qlns_sua_canh_bao_bo_sung', {
      p_cb_id: _suaCBData.cbId,
      p_ma_ch: maCh,
      p_loai: loai,
      p_gio: gio,
      p_ngay: ngay,
      p_nguoi: SESSION.ma
    });
    if (e1 || !r1 || !r1.success) {
      err.textContent = '⚠ ' + ((r1 && r1.error) || (e1 && e1.message) || 'Lỗi server');
      err.style.display = 'block';
      btn.disabled = false; btn.textContent = 'Lưu & duyệt';
      return;
    }
    // 2) Duyệt luôn
    const cbId = _suaCBData.cbId;
    const maNV = _suaCBData.maNV || '';
    await supa.rpc('fn_duyet_canh_bao', {
      p_ma_nv: maNV, p_ngay: ngay, p_quyet_dinh: 'Duyệt',
      p_ma_nguoi_duyet: SESSION.ma,
      p_cb_id: cbId, p_loai_cb: null, p_gio: null
    });
    dongModalSuaCB();
    showToast('✓ Đã sửa & duyệt', 'ok');
    // Remove item khỏi UI
    if (_ycData) {
      _ycData.giaiTrinh = (_ycData.giaiTrinh||[]).filter(x => x.cbId !== cbId);
      _updateYCDayCounts();
      const rGT=(_ycData.giaiTrinh||[]).length, rDN=(_ycData.donNghi||[]).length;
      const gtB=document.getElementById('yc-gt-badge');
      if(gtB){gtB.textContent=rGT>0?String(rGT):'';gtB.style.display=rGT>0?'flex':'none';}
      const aB=document.getElementById('acc-duyetyc-badge');
      if(aB){const t=rGT+rDN;aB.textContent=t>0?String(t):'';aB.style.display=t>0?'flex':'none';}
    }
    const itemEl = document.querySelector(`[data-gtitem="${cbId}"]`);
    if (itemEl) { itemEl.style.opacity='0'; setTimeout(()=>{try{itemEl.remove();}catch(e){}},260); }
    _silentUpdateAccBadges();
  } catch(ex) {
    err.textContent = '⚠ ' + ex.message;
    err.style.display = 'block';
    btn.disabled = false; btn.textContent = 'Lưu & duyệt';
  }
}
let _notifList = [];
let _notifLastSince = 0;
let _notifPollTimer = null;
let _notifPanelOpen = false;

function startNotifPolling() {
  if (!SESSION) return;
  // Tải lần đầu ngay
  loadNotifications(true);
  // Poll mỗi 30 giây
  if (_notifPollTimer) clearInterval(_notifPollTimer);
  _notifPollTimer = setInterval(() => {
    if (!SESSION) return;
    // [v11.7 perf] Skip poll khi tab không visible - tiết kiệm tài nguyên & API quota
    if (document.hidden) return;
    loadNotifications(false);
  }, 30000);
}

function stopNotifPolling() {
  if (_notifPollTimer) clearInterval(_notifPollTimer);
  _notifPollTimer = null;
  _notifList = [];
  _notifLastSince = 0;
}

async function loadNotifications(reset) {
  if (!SESSION) return;
  try {
    const sinceParam = (reset || !_notifLastSince) ? null : new Date(_notifLastSince).toISOString();
    // [v12-P3] Supabase RPC
    const { data: arr, error } = await supa.rpc('fn_get_thong_bao', {
      p_ma_nv: SESSION.ma,
      p_since: sinceParam
    });
    if (error) throw error;
    // Adapt format: createdAt → ngayTao (timestamp ms), daDoc → daXem
    const newList = (arr || []).map(t => ({
      id: t.id, loai: t.loai, tieuDe: t.tieuDe, noiDung: t.noiDung,
      link: t.link, daXem: t.daDoc,
      ngayTao: t.createdAt ? new Date(t.createdAt).getTime() : 0
    }));
    if (reset) {
      _notifList = newList;
    } else if (newList.length) {
      const existIds = new Set(_notifList.map(n => n.id));
      const fresh = newList.filter(n => !existIds.has(n.id));
      if (fresh.length) {
        _notifList = [...fresh, ..._notifList].slice(0, 100);
        // Chỉ vibrate nếu có items MỚI CHƯA ĐỌC (không phải load lần đầu)
        const freshUnread = fresh.filter(n => !n.daXem);
        if(freshUnread.length) {
          try { if (navigator.vibrate) navigator.vibrate([30, 50, 30]); } catch(e){}
        }
      }
    }
    if (_notifList.length > 0) {
      _notifLastSince = Math.max(..._notifList.map(n => n.ngayTao || 0));
    }
    renderNotifBadge();
    if (_notifPanelOpen) renderNotifList();
  } catch(e) {
    console.warn('[Notif] load lỗi:', e);
  }
}

function renderNotifBadge() {
  const badge = document.getElementById('header-bell-badge');
  const badgeNew = document.getElementById('cc-header-bell-badge');
  const unreadCount = _notifList.filter(n => !n.daXem).length;
  const txt = unreadCount > 99 ? '99+' : String(unreadCount);
  if (badge) {
    if (unreadCount > 0) { badge.textContent = txt; badge.style.display = 'flex'; }
    else badge.style.display = 'none';
  }
  if (badgeNew) {
    if (unreadCount > 0) { badgeNew.textContent = txt; badgeNew.style.display = 'flex'; }
    else badgeNew.style.display = 'none';
  }
  const hub = document.getElementById('hub-bell-dot');   // [v19] chuông ở Trang chủ cũng có số chưa xem
  if (hub) { hub.textContent = unreadCount > 0 ? txt : ''; hub.style.display = unreadCount > 0 ? 'flex' : 'none'; }
  if (typeof nsVeNhanh === 'function') nsVeNhanh();   // [v19] dải số ở Trang chủ
}

function toggleNotifPanel() {
  if (_notifPanelOpen) {
    closeNotifPanel();
  } else {
    openNotifPanel();
  }
}

function openNotifPanel() {
  _notifPanelOpen = true;
  document.getElementById('notif-panel').classList.add('show');
  document.getElementById('notif-panel-bd').classList.add('show');
  if (_notifList.length) renderNotifList();   // [v19] hiện ngay danh sách đã có, tải xong thì cập nhật
  // Load latest from DB (reset=true) then render
  loadNotifications(true).then(() => {
    renderNotifList();
  }).catch(() => { renderNotifList(); });
}

function closeNotifPanel() {
  _notifPanelOpen = false;
  document.getElementById('notif-panel').classList.remove('show');
  document.getElementById('notif-panel-bd').classList.remove('show');
}

// [v9.45] Drag-to-dismiss: kéo từ trên panel xuống để đóng (iOS style)
(function() {
  let _startY = 0;
  let _currentY = 0;
  let _isDragging = false;
  let _panel = null;
  
  function _attachDrag() {
    _panel = document.getElementById('notif-panel');
    if (!_panel) return;
    
    // Touch start ở vùng trên cùng (drag handle area + header — top 60px)
    _panel.addEventListener('touchstart', (e) => {
      const rect = _panel.getBoundingClientRect();
      const touchY = e.touches[0].clientY;
      // Chỉ active drag khi user touch ở vùng top 60px (handle + header area)
      if (touchY - rect.top > 60) return;
      _startY = touchY;
      _currentY = touchY;
      _isDragging = true;
      _panel.style.transition = 'none';
    }, { passive: true });
    
    _panel.addEventListener('touchmove', (e) => {
      if (!_isDragging) return;
      _currentY = e.touches[0].clientY;
      const delta = Math.max(0, _currentY - _startY);
      _panel.style.transform = `translateY(${delta}px)`;
    }, { passive: true });
    
    _panel.addEventListener('touchend', () => {
      if (!_isDragging) return;
      _isDragging = false;
      _panel.style.transition = '';
      const delta = _currentY - _startY;
      // Nếu kéo > 100px hoặc > 25% chiều cao panel → đóng
      if (delta > 100 || delta > _panel.offsetHeight * 0.25) {
        closeNotifPanel();
        // Reset transform sau khi animation đóng xong
        setTimeout(() => { _panel.style.transform = ''; }, 350);
      } else {
        _panel.style.transform = '';
      }
    });
  }
  
  // Đợi DOM ready
  if (document.readyState !== 'complete') {
    document.addEventListener('DOMContentLoaded', _attachDrag);
  } else {
    _attachDrag();
  }
})();

function renderNotifList() {
  const container = document.getElementById('notif-list');
  if (!container) return;
  if (!_notifList.length) {
    container.innerHTML = '<div class="nsh-trong"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>Chưa có thông báo nào.</div>';
    return;
  }
  container.innerHTML = _notifList.map(n => {
    const ic = _notifIcon(n.loai);
    const timeTxt = _notifTimeAgo(n.ngayTao);
    return `<div class="notif-item ${n.daXem ? '' : 'unread'}" data-id="${n.id}" data-link="${n.link || ''}" onclick="onNotifClick('${n.id}','${n.link || ''}')">
      <div class="nsh-dong-ic notif-item-icon ${ic.tt}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic.p}</svg></div>
      <div class="notif-item-content">
        <div class="notif-item-title">${_escTBHtml(n.tieuDe)}</div>
        <div class="notif-item-body">${_escTBHtml(n.noiDung)}</div>
        <div class="notif-item-time">${timeTxt}</div>
      </div>
      ${!n.daXem ? '<div class="notif-item-unread-dot"></div>' : ''}
    </div>`;
  }).join('');
}

function _escTBHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function _notifIcon(loai) {
  const P = {
    dat:'<circle cx="12" cy="12" r="10"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
    loi:'<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
    cho:'<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    lich:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    lui:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    viet:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    viec:'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    bao:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
    chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    chuong:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'
  };
  const map = { DON_DUYET:'dat', DON_TUCHOI:'loi', DON_NGHI_MOI:'lich', DON_HOAN_TAC:'lui', CB_DUYET:'dat', CB_TUCHOI:'loi', CB_MOI:'cho', CB_HOAN_TAC:'lui',
    GT_MOI:'viet', DN_MOI:'lich', DN_DUYET:'dat', DN_TUCHOI:'loi', LC_MOI:'lich', LICH_MOI:'lich', SV_ASSIGN:'viec', SV_ESCALATE:'cho',
    BG_XAC_NHAN:'dat', AI_DIGEST:'bao', TN_TRALOI:'chat', INFO:'chuong' };
  const k = map[loai] || 'chuong';
  return { p: P[k], tt: (k === 'dat' || k === 'loi' || k === 'cho') ? k : '' };
}

function _notifTimeAgo(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Vừa xong';
  if (min < 60) return min + ' phút trước';
  const h = Math.floor(min / 60);
  if (h < 24) return h + ' giờ trước';
  const d = Math.floor(h / 24);
  if (d < 7) return d + ' ngày trước';
  // Format ngày/tháng
  const date = new Date(ts);
  return pad(date.getDate()) + '/' + pad(date.getMonth() + 1);
}

// [v11.5 TB-04] Click thông báo → mark đã xem + deep link đến trang
async function onNotifClick(id, link) {
  const notif = _notifList.find(n => n.id === id);
  if (notif && !notif.daXem) {
    notif.daXem = true;
    renderNotifBadge();
    renderNotifList();
    try { await supa.rpc('fn_danh_dau_da_xem_tb', { p_ids: [id] }); } catch(e){}
  }
  // [v13.39] AI_DIGEST: nội dung dài → mở modal đọc toàn văn, không deep-link
  if (notif && notif.loai === 'AI_DIGEST') {
    closeNotifPanel();
    setTimeout(() => _showDigestModal(notif), 200);
    return;
  }
  closeNotifPanel();
  // [v18.252] Chia sẻ bán hàng: link 'chiase:<id đợt>' → mở trang và thẳng cuộc trò chuyện của đợt đó
  if (link && String(link).indexOf('chiase:') === 0) {
    const dotId = Number(String(link).slice(7)) || 0;
    setTimeout(() => {
      try { window._csMoDot = dotId; } catch(e){}
      goToPage('chiase');
    }, 100);
    return;
  }
  if (link) {
    setTimeout(() => {
      const linkMap = {
        'duyetyc': 'duyetyc',
        'nhansu': 'nhansu',
        'donnghi-cuatoi': 'donnghi-acc',
        'lichca': 'lichca',
        'dashboard': 'dashboard',
        'giocong': 'giocong',
      };
      const page = linkMap[link] || link;
      goToPage(page);
      // [v12-FIX] Chuyển đúng sub-tab dựa vào loại thông báo
      if(page === 'duyetyc' && notif){
        const loai = notif.loai || '';
        if(loai.startsWith('GT_') || loai.startsWith('CB_')){
          setTimeout(()=>setYCTab('giaitrinh'), 300);
        } else if(loai.startsWith('DN_') || loai === 'DON_NGHI_MOI'){
          setTimeout(()=>setYCTab('donnghi'), 300);
        }
      }
    }, 100);
  }
}

async function danhDauDaXemTatCa() {
  const ids = _notifList.filter(n => !n.daXem).map(n => n.id);
  if (!ids.length) {
    showToast('Tất cả thông báo đã được đánh dấu', 'ok');
    return;
  }
  _notifList.forEach(n => { n.daXem = true; });
  renderNotifBadge();
  renderNotifList();
  try {
    await supa.rpc('fn_danh_dau_da_xem_tb', { p_ids: ids });
  } catch(e){ console.warn('Mark read error:', e); }
  showToast('✓ Đã đánh dấu ' + ids.length + ' thông báo', 'ok');
}

// ═══════════════════════════════════════════════════════════
// [v10] SILENT BADGE UPDATE cho menu Tài khoản
// ═══════════════════════════════════════════════════════════
function _silentUpdateAccBadges(){
  if(!SESSION)return;
  if(!document.getElementById('acc-duyetyc-badge') && !document.getElementById('acc-dnp-badge')) return;   // [v19] hai số đếm này đã gỡ khỏi trang Tài khoản → khỏi hỏi máy chủ
  const isQL=SESSION.vaiTro==='QLNS'||SESSION.vaiTro==='ADMIN';
  if(isQL){
    // [v12-FIX] Badge = tổng chưa duyệt (không giới hạn tháng)
    supa.rpc('fn_get_duyet_yeu_cau', { p_tu_ngay: '2020-01-01', p_den_ngay: '2999-12-31', p_trang_thai: null })
    .then(({ data: res, error }) => {
      if(error || !res)return;
      const sDN = (res.donNghi || []).length;
      const sGT = (res.giaiTrinh || []).length;
      const tot = sDN + sGT;
      const b=document.getElementById('acc-duyetyc-badge');
      if(b){b.textContent=tot>0?String(tot):'';b.style.display=tot>0?'flex':'none';}
      const b2=document.getElementById('acc-dnp-badge');
      if(b2){b2.textContent=sDN>0?String(sDN):'';b2.style.display=sDN>0?'flex':'none';}
    }).catch(()=>{});
  } else {
    // [v12-P3] Supabase RPC - NV xem
    supa.rpc('fn_get_don_nghi_cua_toi', { p_ma_nv: SESSION.ma })
    .then(({ data: arr, error }) => {
      if(error || !Array.isArray(arr))return;
      const cho = arr.filter(d => d.trangThai === 'Chờ duyệt').length;
      const b=document.getElementById('acc-dnp-badge');
      if(b){b.textContent=cho>0?String(cho):'';b.style.display=cho>0?'flex':'none';}
    }).catch(()=>{});
  }
}

// ═══════════════════════════════════════════════════════════════════
// [v11] MODULE BÁN HÀNG
// ═══════════════════════════════════════════════════════════════════

// [v13.39] Modal đọc toàn văn AI Tổng hợp sáng
function _showDigestModal(notif){
  let modal = document.getElementById('ai-digest-modal');
  if (modal) modal.remove();
  modal = document.createElement('div');
  modal.id = 'ai-digest-modal';
  modal.className = 'ai-digest-modal-bg';
  // Giữ nguyên xuống dòng từ nội dung digest
  const safeBody = _escTBHtml(notif.noiDung).replace(/\n/g, '<br>');
  modal.innerHTML = `
    <div class="ai-digest-modal">
      <div class="ai-digest-head">
        <div class="ai-digest-ttl">${_escTBHtml(notif.tieuDe)}</div>
        <button type="button" class="ai-digest-x" aria-label="Đóng" onclick="document.getElementById('ai-digest-modal').remove()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="ai-digest-body">${safeBody}</div>
      <div class="ai-digest-foot">Bản phân tích tạo tự động bởi AI lúc 7h sáng</div>
    </div>`;
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}
