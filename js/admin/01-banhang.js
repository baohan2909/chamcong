

// ═══════════════════════════════════════════════════════════════════
// [v11.2] MODULE BÁN HÀNG — JavaScript v11.2
// Thay đổi so v11.1:
//  + BH-01: Click thẻ stat → filter (Đang bán/Đã mua/Chưa mua/Tất cả)
//  + BH-02: Timer hiển thị centiseconds (MM:SS.cc)
//  + BH-03a: SP dùng MA_CU làm primary identifier
//  + BH-03b: SP nhiều dòng (\n) trong cùng 1 ô sheet
//  + BH-03c: Bỏ trường Số khách
//  + BH-03d: Tổng giá trị tự tính
//  + BH-04: Cache SP trong localStorage 24h, indexed search nhanh
//  + BH-05b: STT theo CH/ngày
//  + BH-07: 5 thẻ stat (thêm "Tất cả")
//  + BH-08: Đổi "+ SP" → "+ Sản phẩm", bỏ chip "Số khách"
//  + BH-09a: Bỏ lý do "Chỉ xem tham khảo"
//  + BH-09b: Đổi "Chất lượng/Chức năng" → "Công dụng chưa đáp ứng"
//  + BH-09c: Ghi chú bắt buộc khi Chưa mua
//  + BH-10 (a-f): Form Đã mua mới với mã NV + qty +/-
// ═══════════════════════════════════════════════════════════════════

// ─── STATE ─────────────────────────────────────────────────────
const BH = {
  sessions: [],
  counterToday: 0,
  statsToday: { bought: 0, notBought: 0 },
  soundOn: true,
  currentModal: null,
  currentSessionId: null,
  // [v11.2 BH-04] SP cache + index
  spCache: null,           // {maCu: {ten, sku, giaNY, giaSale, ...}}
  spList: [],              // Array of SP objects (full)
  spVersion: '0',
  spIndex: null,           // Pre-built search index
  // [v11.2 BH-10d] tempItems = [{maCu, qty}] thay tempSku
  tempProducts: [],        // SP quan tâm: array of maCu (chuỗi)
  tempItems: [],           // SP đã mua: array of {maCu, qty}
  tempReason: null,
  tempBoughtNV: null,      // [v11.2 BH-10a] {ma, ten} NV trực phiên (Đã mua)
  tempNotBoughtNV: null,   // [v11.7 BH-3] {ma, ten} NV trực phiên (Chưa mua)
  tempSessionNV: null,     // [v11.7 BH-3] {ma, ten} NV chọn từ đầu phiên (modal NV)
  currentSessionNVId: null,// [v11.7 BH-3] idPhien đang mở modal chọn NV
  // [v11.2 BH-01] Filter
  filterStatus: 'all',     // 'all' | 'selling' | 'bought' | 'notbought'
  // Timers
  clockInterval: null,
  timerInterval: null,
  // QLBH state (giữ nguyên v11)
  qlTab: 'live',
  qlFilterKV: '',
  qlFilterQ: '',
  qlFilterMaCH: '',
  qlFilterTuNgay: '',
  qlFilterDenNgay: '',
  qlReloadTimer: null,
  // [v11.7 BH-7c/d] Filter status + sort
  qlStatusFilter: 'all',
  qlSort: 'time_desc',
  qlLastLive: [],       // phiên đang mở
  qlLastFinished: [],   // phiên đã xong theo kỳ của tab Lịch sử
  qlFinNay: [],         // phiên đã xong HÔM NAY (dải số liệu của tab LIVE)
  qlAutoRefresh: null,
};

// Backward-compat alias (code cũ tham chiếu BH_SP_CACHE)
const BH_SP_CACHE = {};

// ─── HELPERS ───────────────────────────────────────────────────
function bhPad(n) { return n < 10 ? '0' + n : '' + n; }

// [v11.2 BH-02] Timer với centiseconds
function bhFormatTimeCs(ms) {
  if (ms < 0) ms = 0;
  const totalSec = Math.floor(ms / 1000);
  const cs = Math.floor((ms % 1000) / 10); // centiseconds
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return h + ':' + bhPad(m % 60) + ':' + bhPad(s);  // bỏ cs cho ca dài
  }
  return bhPad(m) + ':' + bhPad(s) + '.' + bhPad(cs);
}
function bhFormatTimeShort(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return bhPad(m) + ':' + bhPad(s);
}

function bhFormatMoney(n) {
  return String(n || '').replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function bhEscHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function bhVibrate(ms) { if (navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} }
// [v11.7 BH-1] Tiếng ting trong, dài, giống iPhone tin nhắn
// Dùng 2 oscillator (frequency + harmonic) với envelope ADSR mượt
function bhPlayBeep(freq, dur) {
  if (!BH.soundOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    // Oscillator 1: tone chính (sine)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    // Oscillator 2: harmonic 4th cao hơn (cho âm thanh trong, sắc)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 1.498, now); // perfect 5th = 1.5x
    // Gain với envelope mượt
    const gain = ctx.createGain();
    const peakVol = 0.18;
    const decay = Math.max(dur, 600) / 1000; // tối thiểu 600ms decay
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakVol, now + 0.012); // attack 12ms
    gain.gain.exponentialRampToValueAtTime(peakVol * 0.4, now + 0.08); // initial decay
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay); // long tail
    // Lowpass filter để bớt chói
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(6000, now);
    filter.Q.setValueAtTime(1.2, now);
    // Connect
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decay + 0.05);
    osc2.stop(now + decay + 0.05);
    setTimeout(() => ctx.close(), (decay + 0.1) * 1000);
  } catch(e){}
}

// [v11.2 BH-04] Get tên SP từ mã cũ (lookup nhanh từ cache)
function bhTenSP(maCu) {
  if (!maCu) return '';
  if (BH.spCache && BH.spCache[maCu]) return BH.spCache[maCu].ten;
  if (BH_SP_CACHE[maCu]) return BH_SP_CACHE[maCu].ten;
  return maCu; // fallback
}

// [v11.2 BH-04] Get giá SP (giaSale > 0 ? giaSale : giaNY)
function bhGiaSP(maCu) {
  if (!maCu) return 0;
  const sp = (BH.spCache && BH.spCache[maCu]) || BH_SP_CACHE[maCu];
  if (!sp) return 0;
  return (sp.giaSale > 0) ? sp.giaSale : (sp.giaNY || 0);
}

// [v19] Khuôn trống/đang tải + nhãn nhân viên đã chọn (một nguồn, không style viết thẳng)
function bhTrong(text) { return '<div class="nsh-trong">' + bhEscHtml(text) + '</div>'; }
const BH_IC_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
function bhNvDaChon(ten) { return '<span class="nsb-dachon">' + BH_IC_OK + '<span>' + bhEscHtml(ten) + '</span></span>'; }
const BH_NV_CHUA = '<span class="nsb-chua">Chưa chọn nhân viên</span>';

function bhShowToast(text, type, undoFn) {
  text = String(text == null ? '' : text).replace(/^[✓⚠]\s*/, '');   // đã có biểu tượng SVG
  const wrap = document.getElementById('bh-toast-wrap');
  if (!wrap) return;
  const t = document.createElement('div');
  t.className = 'nsb-toast' + (type ? ' ' + type : '');
  const icon = type === 'success'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  t.innerHTML = icon + '<span>' + bhEscHtml(text) + '</span>';
  if (undoFn) {
    const u = document.createElement('span');
    u.className = 'undo'; u.textContent = 'Hoàn tác';
    u.onclick = () => { undoFn(); t.classList.add('out'); setTimeout(() => t.remove(), 250); };
    t.appendChild(u);
  }
  wrap.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250); }, undoFn ? 8000 : 2500);
}

// ═══════════════════════════════════════════════════════════════════
// [v11.2 BH-04] SP CACHE + INDEXED SEARCH
// ═══════════════════════════════════════════════════════════════════

const BH_SP_LS_KEY = 'bh_sp_full_v1';
const BH_SP_LS_VER = 'bh_sp_ver_v1';

// Load SP từ localStorage (nếu có) → kiểm version với server → fetch nếu cần
async function bhLoadSpData() {
  // 1) Load từ localStorage
  try {
    const cached = localStorage.getItem(BH_SP_LS_KEY);
    const ver = localStorage.getItem(BH_SP_LS_VER);
    if (cached && ver) {
      const list = JSON.parse(cached);
      if (Array.isArray(list) && list.length) {
        BH.spList = list;
        BH.spVersion = ver;
        bhBuildSpCacheAndIndex(list);
      }
    }
  } catch(e){}

  // 2) [v12-P1] Kiểm tra version (updated_at lớn nhất) qua Supabase
  // Mỗi lần SP nào update thì updated_at đổi → so sánh để biết có cần reload không
  try {
    const { data: vRow, error: vErr } = await supa
      .from('san_pham')
      .select('updated_at')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (vErr) throw vErr;
    const newVer = vRow ? vRow.updated_at : '0';
    if (BH.spVersion === newVer && BH.spList.length > 0) {
      // Version trùng → dùng cache, không tải lại
      return;
    }
    // 3) Tải toàn bộ SP — dùng pagination 1000/lần để tránh limit
    const allRows = [];
    let offset = 0;
    const PAGE = 1000;
    while (true) {
      const { data: rows, error } = await supa
        .from('san_pham')
        .select('ma_sp, ten_sp, ma_vach, ma_tham_chieu, sku, gia_niem_yet, gia_sale, gia_ban, nganh_hang_1, nganh_hang_2, nganh_hang_3')
        .eq('trang_thai', 'ACTIVE')
        .order('ma_sp', { ascending: true })
        .range(offset, offset + PAGE - 1);
      if (error) throw error;
      if (!rows || !rows.length) break;
      allRows.push(...rows);
      if (rows.length < PAGE) break;
      offset += PAGE;
      if (offset > 50000) break; // safety
    }
    // Convert sang format frontend kỳ vọng (maCu, ten, sku, giaNY, giaSale...)
    const list = allRows.map(r => ({
      maCu:    r.ma_sp,
      maThamChieu: r.ma_tham_chieu || '',
      ten:     r.ten_sp,
      maVach:  r.ma_vach || '',
      sku:     r.sku || '',
      giaNY:   parseFloat(r.gia_niem_yet || r.gia_ban || 0) || 0,
      giaSale: parseFloat(r.gia_sale || 0) || 0,
      nh1:     r.nganh_hang_1 || '',
      nh2:     r.nganh_hang_2 || '',
      nh3:     r.nganh_hang_3 || '',
    }));
    if (list.length) {
      BH.spList = list;
      BH.spVersion = newVer;
      bhBuildSpCacheAndIndex(list);
      try {
        localStorage.setItem(BH_SP_LS_KEY, JSON.stringify(list));
        localStorage.setItem(BH_SP_LS_VER, newVer);
      } catch(e){
        // QuotaExceeded → vẫn dùng in-memory
      }
      console.log('[BH] Đã tải ' + list.length + ' SP từ Supabase');
    }
  } catch(e) {
    if (!BH.spList.length) {
      console.warn('[BH] Không load được danh sách SP:', e);
    }
  }
}

function bhBuildSpCacheAndIndex(list) {
  BH.spCache = {};
  // Index: prefix-trie đơn giản dùng Map
  // Mỗi token (mã, sku, mã vạch, từ trong tên) → danh sách index
  BH.spIndex = {
    byMaCu: {},        // exact match maCu → index
    bySku: {},         // exact match sku
    byBarcode: {},     // exact match barcode
    byMaThamChieu: {}, // [v9.45] exact match mã tham chiếu (MC001-XM21)
    tokens: [],        // [[token, idx], ...] để partial match nhanh
  };
  list.forEach((sp, idx) => {
    // Backward compat: BH_SP_CACHE cũng cập nhật để code cũ vẫn chạy
    BH_SP_CACHE[sp.maCu] = sp;
    BH.spCache[sp.maCu] = sp;
    if (sp.sku) BH.spCache[sp.sku] = sp;

    if (sp.maCu)         BH.spIndex.byMaCu[sp.maCu.toLowerCase()] = idx;
    if (sp.sku)          BH.spIndex.bySku[sp.sku.toLowerCase()] = idx;
    if (sp.maVach)       BH.spIndex.byBarcode[sp.maVach] = idx;
    if (sp.maThamChieu)  BH.spIndex.byMaThamChieu[sp.maThamChieu.toLowerCase()] = idx;

    // Tách tên thành tokens để search prefix nhanh
    const tokens = (sp.ten || '').toLowerCase().split(/\s+/).filter(Boolean);
    tokens.forEach(tk => {
      BH.spIndex.tokens.push([tk, idx]);
    });
  });
}

// [v11.2 BH-04] Search nhanh với indexed approach
function bhSearchSpLocal(query, limit) {
  query = String(query || '').trim().toLowerCase();
  limit = limit || 30;
  if (!query || !BH.spList.length) return [];

  const matched = new Set();
  const results = [];

  // 1) Exact match maCu/sku/barcode/maThamChieu (highest priority)
  if (BH.spIndex.byMaCu[query] !== undefined) {
    const idx = BH.spIndex.byMaCu[query];
    matched.add(idx);
    results.push(BH.spList[idx]);
  }
  if (BH.spIndex.bySku[query] !== undefined) {
    const idx = BH.spIndex.bySku[query];
    if (!matched.has(idx)) { matched.add(idx); results.push(BH.spList[idx]); }
  }
  if (BH.spIndex.byBarcode[query] !== undefined) {
    const idx = BH.spIndex.byBarcode[query];
    if (!matched.has(idx)) { matched.add(idx); results.push(BH.spList[idx]); }
  }
  // [v9.45] Exact match mã tham chiếu (MC001-XM21)
  if (BH.spIndex.byMaThamChieu && BH.spIndex.byMaThamChieu[query] !== undefined) {
    const idx = BH.spIndex.byMaThamChieu[query];
    if (!matched.has(idx)) { matched.add(idx); results.push(BH.spList[idx]); }
  }

  // 2) Prefix match maCu/sku/barcode/maThamChieu
  if (results.length < limit) {
    const indices = [BH.spIndex.byMaCu, BH.spIndex.bySku, BH.spIndex.byBarcode, BH.spIndex.byMaThamChieu || {}];
    for (let j = 0; j < indices.length && results.length < limit; j++) {
      const keys = Object.keys(indices[j]);
      for (let i = 0; i < keys.length && results.length < limit; i++) {
        if (keys[i].indexOf(query) === 0) {
          const idx = indices[j][keys[i]];
          if (!matched.has(idx)) { matched.add(idx); results.push(BH.spList[idx]); }
        }
      }
    }
  }

  // 3) Token prefix match (tên SP)
  if (results.length < limit) {
    for (let i = 0; i < BH.spIndex.tokens.length && results.length < limit; i++) {
      const [tk, idx] = BH.spIndex.tokens[i];
      if (tk.indexOf(query) === 0 && !matched.has(idx)) {
        matched.add(idx);
        results.push(BH.spList[idx]);
      }
    }
  }

  // 4) Substring match cuối cùng (cả tên + mã + maThamChieu)
  if (results.length < limit) {
    for (let i = 0; i < BH.spList.length && results.length < limit; i++) {
      if (matched.has(i)) continue;
      const sp = BH.spList[i];
      const hay = (sp.ten + ' ' + sp.sku + ' ' + sp.maCu + ' ' + (sp.maVach||'') + ' ' + (sp.maThamChieu||'')).toLowerCase();
      if (hay.indexOf(query) >= 0) {
        matched.add(i);
        results.push(sp);
      }
    }
  }

  return results;
}

// ─── INIT PAGE ────────────────────────────────────────────────
function bhInitPage() {
  if (!SESSION) return;
  const viewCH = document.getElementById('bh-view-ch');
  const viewQL = document.getElementById('bh-view-qlbh');
  const isCH = SESSION.vaiTro === 'CUA_HANG';
  // [v18.152] Gate theo QUYỀN: ai có quyền banhang.phien (cấu hình phân quyền) + không phải cửa hàng → thấy view
  //   quản lý (toàn hệ thống). Trước đây hardcode QLBH/ADMIN nên QLNS được cấp quyền vẫn mở ra TRỐNG.
  const _canSales = (typeof coQuyen === 'function') ? coQuyen('banhang.phien') : false;
  const isQLBH = !isCH && (SESSION.vaiTro === 'QLBH' || SESSION.vaiTro === 'ADMIN'
                 || String(SESSION.vaiTro || '').startsWith('QLBH') || _canSales);

  // Load SP data (async, không block UI); xong thì thay mã bằng tên sản phẩm
  const _spTruoc = BH.spCache;
  bhLoadSpData().then(() => { if (BH.spCache === _spTruoc) return; if (isQLBH) { bhQlRenderLive(); bhQlRenderHistory(); } else if (isCH) bhRenderSessions(); });

  // [v9.45] Load bảng xếp hạng (mọi role đều xem được)
  bxhLoad();
  // [v9.45] Realtime subscription cho BXH — Apps Script push → Supabase → realtime → app
  bxhStartRealtime();

  document.getElementById('page-banhang').classList.toggle('nsb-la-ch', isCH);
  if (isCH) {
    viewCH.style.display = '';
    viewQL.style.display = 'none';
    bhInitViewCH();
  } else if (isQLBH) {
    viewCH.style.display = 'none';
    viewQL.style.display = '';
    bhInitViewQLBH();
  } else {
    viewCH.style.display = 'none';
    viewQL.style.display = 'none';
  }
}

// ═══════════════════════════════════════════════════════════════════
// [v9.45] BẢNG XẾP HẠNG — Light Luxury, SVG icons, 10 rows mini
// ═══════════════════════════════════════════════════════════════════
let BXH = {
  data: { NGAY: [], TUAN: [], THANG: [] },
  currentLoai: 'NGAY',
  lastFetch: 0,
  refreshInterval: null,
  prevRanks: {}  // localStorage cho rank change
};

// SVG mũi tên ↑↓
const BXH_ARROW_UP = '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>';
const BXH_ARROW_DOWN = '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>';
const BXH_DASH = '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>';

async function bxhLoad(force) {
  // Cache 4 phút — nếu chưa có subscription event báo có data mới thì giữ cache
  if (!force && Date.now() - BXH.lastFetch < 240000 && BXH.data.NGAY.length) {
    bxhRenderMini();
    bxhVeQl();
    return;
  }
  try {
    const { data, error } = await supa.from('bang_xep_hang')
      .select('loai, xep_hang, ma_nv, ten_nv, ma_ch, ten_ch, diem, updated_at')
      .order('xep_hang');
    if (error) throw error;
    
    // [v9.45] Detect đã có data trước đó để biết có flash hay không
    const hadPrevData = BXH.data.NGAY.length > 0;
    const prevUpdatedAt = BXH.updatedAt;
    
    BXH.data = { NGAY: [], TUAN: [], THANG: [] };
    let updatedAt = null;
    (data || []).forEach(r => {
      if (BXH.data[r.loai]) BXH.data[r.loai].push(r);
      if (!updatedAt && r.updated_at) updatedAt = r.updated_at;
    });
    BXH.lastFetch = Date.now();
    BXH.updatedAt = updatedAt;
    try {
      const prev = JSON.parse(localStorage.getItem('bxh_prev_ranks') || '{}');
      BXH.prevRanks = prev;
    } catch(e) { BXH.prevRanks = {}; }
    
    // [v9.45] Check tôi tăng hạng → confetti (chỉ khi đã có data trước, không bắn lần đầu)
    if (hadPrevData) {
      bxhCheckMyRankImproved(BXH.data.NGAY);
    }
    
    // [v9.45] Flag để animation chỉ chạy 1 lần khi data mới đến, không phải mỗi render
    BXH._justUpdated = !!(hadPrevData && updatedAt && prevUpdatedAt && updatedAt !== prevUpdatedAt);
    bxhRenderMini();
    bxhVeQl();
    BXH._justUpdated = false;
    
    // [v9.45] Flash khi vừa có update mới (updatedAt thay đổi)
    if (hadPrevData && updatedAt && prevUpdatedAt && updatedAt !== prevUpdatedAt) {
      bxhFlashUpdate();
    }
    
    if (document.getElementById('bxh-modal') && document.getElementById('bxh-modal').classList.contains('show')) {
      bxhRenderFull();
    }
  } catch (e) {
    console.warn('[BXH] Lỗi:', e);
    if (!BXH.data.NGAY.length) {
      ['bxh-mini-list', 'bh-ql-content-bxh'].forEach(id => { const el = document.getElementById(id); if (el) { el.innerHTML = nsLoiHtml('', 'bxhLoad(true)'); el._ky = null; } });
    }
  }
}

// [v9.45] Subscribe Realtime: Supabase tự push khi Apps Script ghi data mới
// Nhịp 5 phút (Apps Script cron) → app nhận event → fetch 1 lần
// Tiết kiệm 90% bandwidth so với polling 30s
// [v10.85] Thay realtime bằng polling để tiết kiệm Supabase Realtime Messages quota
// Trước: subscribe `bang_xep_hang` event * không filter → tốn hàng triệu msg/ngày
// Sau: poll mỗi 60s khi user đang ở tab Bán hàng + tab active (không hidden)
let _bxhPollingTimer = null;
function bxhStartRealtime() {
  bxhStopRealtime();
  _bxhPollingTimer = setInterval(() => {
    if (document.hidden) return;
    if (!SESSION) return;
    const pageBH = document.getElementById('page-banhang');
    if (!pageBH || !pageBH.classList.contains('active')) return;
    bxhLoad(true);
  }, 60000);
}

function bxhStopRealtime() {
  // Clear realtime channel cũ (legacy v9.45)
  if (BXH.realtimeChannel) {
    try { supa.removeChannel(BXH.realtimeChannel); } catch(e){}
    BXH.realtimeChannel = null;
  }
  // Clear polling timer
  if (_bxhPollingTimer) { clearInterval(_bxhPollingTimer); _bxhPollingTimer = null; }
  if (BXH._debounceTimer) {
    clearTimeout(BXH._debounceTimer);
    BXH._debounceTimer = null;
  }
}

// Khi tab browser quay lại sau khi ẩn → fetch ngay (đề phòng miss event)
if (!window._bxhVisHandler) {
  window._bxhVisHandler = true;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      const pageBH = document.getElementById('page-banhang');
      if (pageBH && pageBH.classList.contains('active')) {
        bxhLoad(true);
      }
    }
  });
}

function _bxhRankChangeHtml(loai, maNV, currentRank) {
  const prevKey = loai + ':' + maNV;
  const prevRank = BXH.prevRanks[prevKey];
  if (prevRank === undefined) {
    if (!Object.keys(BXH.prevRanks).some(k => k.startsWith(loai + ':'))) return `<span class="nsb-doi">${BXH_DASH}</span>`;   // [v19.5] máy này chưa từng xem bảng → không ghi cả loạt 'Mới'
    return `<span class="nsb-doi moi">Mới</span>`;
  }
  if (prevRank === currentRank) {
    return `<span class="nsb-doi">${BXH_DASH}</span>`;
  }
  const diff = prevRank - currentRank;
  if (diff > 0) return `<span class="nsb-doi len">${BXH_ARROW_UP}${diff}</span>`;
  return `<span class="nsb-doi xuong">${BXH_ARROW_DOWN}${Math.abs(diff)}</span>`;
}

function bxhRenderMini() {
  // [v10.85] Setting ẩn BXH cho NV (ADMIN/QLBH luôn xem được)
  const role = String(SESSION && SESSION.vaiTro || '').toUpperCase();
  const nvXem = _getSetting('ui.nv_xem_bxh', true);
  if (role === 'NV' && (nvXem === false || nvXem === 'false')) {
    const panelMini = document.getElementById('bxh-mini');
    if (panelMini) panelMini.style.display = 'none';
    return;
  }
  // Dùng setting top_n để cắt list
  const topN = Number(_getSetting('ui.bxh_top_n', 10));
  const top = (BXH.data.NGAY || []).slice(0, topN);
  const el = document.getElementById('bxh-mini-list');
  if (!el) return;
  if (!top.length) {
    el.innerHTML = '<div class="nsh-trong">Chưa có dữ liệu xếp hạng</div>';
    return;
  }
  const meCode = SESSION && SESSION.ma ? String(SESSION.ma).toUpperCase() : '';

  // ─── Top 3 podium ───
  const top3 = top.slice(0, 3);
  const rest = top.slice(3);

  let podiumHtml = '<div class="nsb-buc">';
  top3.forEach(e => {
    const r = e.xep_hang;
    const isMe = e.ma_nv && String(e.ma_nv).toUpperCase() === meCode;
    podiumHtml += `<div class="nsb-buc-o h${r} ${isMe ? 'toi' : ''}" data-ma-nv="${bxhEsc(e.ma_nv)}">
      <div class="nsb-buc-anh">${_renderAvatar(e.ma_nv, e.ten_nv || e.ma_nv, 56)}<i>${r}</i></div>
      <b>${bxhEsc(e.ten_nv || e.ma_nv)}</b>
      ${isMe ? '<em class="nsb-ban">Bạn</em>' : ''}
      <span>${bxhEsc(e.ten_ch || '—')}</span>
      <strong>${e.diem.toLocaleString('vi-VN')}</strong>
      ${_bxhRankChangeHtml('NGAY', e.ma_nv, r)}
    </div>`;
  });
  podiumHtml += '</div>';

  // ─── Danh sách từ #4 ───
  let listHtml = '';
  rest.forEach((e, i) => {
    const idx = i + 3; // index trong top
    const isMe = e.ma_nv && String(e.ma_nv).toUpperCase() === meCode;
    const prevKey = 'NGAY:' + e.ma_nv;
    const prevRank = BXH.prevRanks[prevKey];
    let animClass = '';
    if (BXH._justUpdated) {
      if (prevRank !== undefined && prevRank !== e.xep_hang) {
        animClass = (prevRank - e.xep_hang > 0) ? 'anim-up' : 'anim-down';
      } else if (prevRank === undefined) {
        animClass = 'anim-new';
      }
    }
    let gapHtml = '';
    const gap = top[idx-1].diem - e.diem;
    if (gap > 0) gapHtml = ` · <em class="nsb-cach">cách ${gap.toLocaleString('vi-VN')} điểm</em>`;
    const changeHtml = _bxhRankChangeHtml('NGAY', e.ma_nv, e.xep_hang);
    const meBadge = isMe ? '<em class="nsb-ban">Bạn</em>' : '';
    listHtml += `<div class="nsb-hang ${isMe ? 'toi' : ''} ${animClass}" data-ma-nv="${bxhEsc(e.ma_nv)}">
      <i>${e.xep_hang}</i>
      ${_renderAvatar(e.ma_nv, e.ten_nv || e.ma_nv, 36)}
      <div class="nsh-dong-chu"><b>${bxhEsc(e.ten_nv || e.ma_nv)}${meBadge}</b><span>${bxhEsc(e.ten_ch || '—')}${gapHtml}</span></div>
      ${changeHtml}
      <strong>${e.diem.toLocaleString('vi-VN')}</strong>
    </div>`;
  });

  const html = podiumHtml + (listHtml ? `<div class="nsb-hang-ds">${listHtml}</div>` : '');
  // [v19] Cùng nội dung thì không vẽ lại (hết nháy ảnh đại diện mỗi 60 giây)
  if (el._nsbHtml !== html || !el.querySelector('.nsb-buc')) { el.innerHTML = html; el._nsbHtml = html; }
  try { if (window._avatarLoadedAll) _patchAvatars(); } catch(e){}
  
  _bxhLuuHang('NGAY', top);
}
// Nhớ hạng đã xem trong máy để lần sau hiện tăng/giảm (đọc lại kho trước khi ghi → các khoảng không đè nhau)
function _bxhLuuHang(loai, ds) {
  try {
    const kho = JSON.parse(localStorage.getItem('bxh_prev_ranks') || '{}');
    ds.forEach(e => { kho[loai + ':' + e.ma_nv] = e.xep_hang; });
    localStorage.setItem('bxh_prev_ranks', JSON.stringify(kho));
  } catch(e) {}
}

// [v9.45] Flash banner + LIVE badge khi vừa cập nhật
function bxhFlashUpdate() {
  ['bxh-mini'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('flash');
      void el.offsetWidth; // reflow
      el.classList.add('flash');
    }
  });
  ['bxh-live-badge'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('just-updated');
      void el.offsetWidth;
      el.classList.add('just-updated');
      el.innerHTML = '<span class="dot"></span>Vừa cập nhật';
      setTimeout(() => {
        if (el) el.innerHTML = '<span class="dot"></span>LIVE';
      }, 2000);
    }
  });
}

// [v9.45] Confetti khi tôi tăng hạng
function bxhConfetti() {
  let container = document.getElementById('bxh-confetti');
  if (!container) {
    container = document.createElement('div');
    container.id = 'bxh-confetti';
    document.body.appendChild(container);
  }
  const colors = ['#12305A', '#1D4A80', '#2A629F', '#3B7DC4', '#9DBFE3', '#C7DAEF'];
  for (let i = 0; i < 35; i++) {
    const piece = document.createElement('div');
    piece.className = 'bxh-confetti-piece';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = (Math.random() * 0.5) + 's';
    piece.style.animationDuration = (1.5 + Math.random()) + 's';
    container.appendChild(piece);
    setTimeout(() => piece.remove(), 3000);
  }
}

// [v9.45] Check tôi có tăng hạng không → confetti
function bxhCheckMyRankImproved(top) {
  if (!SESSION || !SESSION.ma) return;
  const meCode = String(SESSION.ma).toUpperCase();
  const me = top.find(e => String(e.ma_nv || '').toUpperCase() === meCode);
  if (!me) return;
  const prevKey = 'NGAY:' + me.ma_nv;
  const prevRank = BXH.prevRanks[prevKey];
  // Tăng hạng (rank giảm số) → confetti
  if (prevRank !== undefined && me.xep_hang < prevRank) {
    setTimeout(() => bxhConfetti(), 200);
  }
  // Mới vào top 10 lần đầu → confetti
  else if (prevRank === undefined && me.xep_hang <= 10) {
    setTimeout(() => bxhConfetti(), 200);
  }
}


function bxhOpenModal() {
  document.getElementById('bxh-modal').classList.add('show');
  bxhSetLoai('NGAY');
}

function bxhCloseModal() {
  document.getElementById('bxh-modal').classList.remove('show');
}

function bxhSetLoai(loai) {
  BXH.currentLoai = loai;
  document.querySelectorAll('.bxh-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.loai === loai);
  });
  bxhRenderFull();
}

function bxhRenderFull() {
  const top = BXH.data[BXH.currentLoai] || [];
  const body = document.getElementById('bxh-modal-body');
  if (!body) return;

  // Updated time
  const upEl = document.getElementById('bxh-updated-time');
  if (upEl && BXH.updatedAt) {
    const d = new Date(BXH.updatedAt);
    const pad = n => String(n).padStart(2,'0');
    upEl.textContent = 'Cập nhật: ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' · ' + pad(d.getDate()) + '/' + pad(d.getMonth()+1) + '/' + d.getFullYear();
  }

  if (!top.length) {
    body.innerHTML = '<div class="nsh-trong">Chưa có dữ liệu xếp hạng cho khoảng này.</div>';
    return;
  }

  const top3 = top.slice(0, 3);
  const rest = top.slice(3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  const meCode = SESSION && SESSION.ma ? String(SESSION.ma).toUpperCase() : '';
  const laToi = e => !!(e.ma_nv && String(e.ma_nv).toUpperCase() === meCode);
  const podiumHtml = `
    <div class="nsb-buc lon">
      ${podiumOrder.map(e => `
        <div class="nsb-buc-o h${e.xep_hang} ${laToi(e) ? 'toi' : ''}">
          <div class="nsb-buc-anh">${_renderAvatar(e.ma_nv, e.ten_nv || e.ma_nv, e.xep_hang === 1 ? 76 : 62)}<i>${e.xep_hang}</i></div>
          <b>${bxhEsc(e.ten_nv || e.ma_nv)}</b>
          ${laToi(e) ? '<em class="nsb-ban">Bạn</em>' : ''}
          <span>${bxhEsc(e.ten_ch || '—')}</span>
          <strong>${e.diem.toLocaleString('vi-VN')} <small>điểm</small></strong>
        </div>`).join('')}
    </div>
  `;

  const listHtml = rest.length ? `
    <div class="nsb-hang-ds">
      ${rest.map(e => `
          <div class="nsb-hang ${laToi(e) ? 'toi' : ''}">
            <i>${e.xep_hang}</i>
            ${_renderAvatar(e.ma_nv, e.ten_nv || e.ma_nv, 36)}
            <div class="nsh-dong-chu"><b>${bxhEsc(e.ten_nv || e.ma_nv)}${laToi(e) ? '<em class="nsb-ban">Bạn</em>' : ''}</b><span>${bxhEsc(e.ten_ch || '—')}</span></div>
            ${_bxhRankChangeHtml(BXH.currentLoai, e.ma_nv, e.xep_hang)}
            <strong>${e.diem.toLocaleString('vi-VN')}</strong>
          </div>`).join('')}
    </div>
  ` : '';

  body.innerHTML = podiumHtml + listHtml;

  _bxhLuuHang(BXH.currentLoai, top);
}

function bxhEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function bhInitViewCH() {
  document.getElementById('bh-ch-name').textContent = SESSION.cuaHangTen || SESSION.ten;
  document.getElementById('bh-ch-sub').textContent = (SESSION.ma || '') + (SESSION.khuVuc ? ' · ' + SESSION.khuVuc : '');

  bhUpdateClock();
  if (!BH.clockInterval) BH.clockInterval = setInterval(bhUpdateClock, 1000);
  // [v11.7+] Timer 100ms (giảm từ 50ms để bớt load PC) - vẫn đủ mượt cho hiển thị MM:SS
  if (!BH.timerInterval) {
    BH.timerInterval = true; // mark as started
    bhStartTickLoop();
  }

  try {
    const s = localStorage.getItem('bh_sound');
    if (s !== null) BH.soundOn = s === '1';
  } catch(e){}
  bhUpdateSoundUI();

  // [v11.7+ fix sync] Flush queue trước (gửi các phiên chưa đồng bộ từ phiên trước)
  bhFlushKtQueue().then(() => bhLoadPhienDangBan());
  // Auto reload mỗi 10 phút
  bhStartAutoReload();
  // [v12-P1] Realtime sub thay thế polling — phiên thay đổi → reload ngay
  bhStartRealtimeSubCH();
  // Schedule logout 0h sáng hôm sau (chỉ cho CUA_HANG)
  bhScheduleLogoutAt0h();
}

function bhUpdateClock() {
  const d = new Date();
  const tEl = document.getElementById('bh-ch-time');
  if (tEl) tEl.textContent = bhPad(d.getHours()) + ':' + bhPad(d.getMinutes());
}

function bhToggleSound() {
  BH.soundOn = !BH.soundOn;
  try { localStorage.setItem('bh_sound', BH.soundOn ? '1' : '0'); } catch(e){}
  bhUpdateSoundUI();
  // [v11.7 BH-1] Tone preview khi bật âm thanh
  if (BH.soundOn) bhPlayBeep(523, 800);  // C5
}
function bhUpdateSoundUI() {
  const lbl = document.getElementById('bh-sound-label');
  const icon = document.getElementById('bh-sound-icon');
  if (lbl) lbl.textContent = BH.soundOn ? 'Bật' : 'Tắt';
  if (icon) {
    icon.innerHTML = BH.soundOn
      ? '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'
      : '<path d="M11 5 6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
  }
}

async function bhLoadPhienDangBan(opts) {
  opts = opts || {};
  if (!SESSION.cuaHangMa) return;
  // [v12] Auto đóng phiên quá 60 phút (DB tự xử lý, fire-and-forget)
  try { supa.rpc('fn_bh_auto_close_phien'); } catch(e){}
  try {
    // [v12-P1] Query trực tiếp Supabase: lấy phiên DANG_MO của CH
    const { data: rows, error } = await supa
      .from('phien_ban_hang')
      .select('id, stt_trong_ngay, stt_toan_cuc, ma_nv, ten_nv_snapshot, gio_mo, sp_quan_tam_text, yeu_cau_xoa, ly_do_xoa, nguoi_yeu_cau_xoa, thoi_gian_yeu_cau_xoa, ngay')
      .eq('ma_ch', SESSION.cuaHangMa)
      .eq('trang_thai', 'DANG_MO')
      .order('gio_mo', { ascending: true });
    if (error) throw error;
    // Convert sang format mà code cũ kỳ vọng
    const list = (rows || []).map(r => ({
      idPhien: r.id,
      stt: r.stt_trong_ngay,
      sttToanCuc: r.stt_toan_cuc,
      maNV: r.ma_nv,
      tenNV: r.ten_nv_snapshot,
      gioBD: r.gio_mo,
      ngay: r.ngay,
      spQuanTam: r.sp_quan_tam_text ? r.sp_quan_tam_text.split('\n').filter(Boolean) : [],
      yeuCauXoa: r.yeu_cau_xoa ? {
        co: true, lyDo: r.ly_do_xoa,
        maNguoi: r.nguoi_yeu_cau_xoa,
        ts: r.thoi_gian_yeu_cau_xoa
      } : null,
    }));
    const wasEmpty = BH.sessions.length === 0;

    // [v11.8+] Smart reconcile: detect các phiên bị QLBH xóa
    const serverIds = new Set(list.map(p => p.idPhien));
    const deletedSessions = BH.sessions.filter(s =>
      s.status === 'selling' &&
      !String(s.idPhien).startsWith('temp_') &&
      !serverIds.has(s.idPhien)
    );
    const deletedCount = deletedSessions.length;

    BH.sessions = list.map((p, idx) => {
      let startMs = Date.now();
      try { startMs = new Date(p.gioBD).getTime(); } catch(e){}
      return {
        idPhien: p.idPhien,
        num: p.stt,
        sttToanCuc: p.sttToanCuc || 0,
        startMs,
        products: p.spQuanTam || [],
        nv: p.maNV ? { ma: p.maNV, ten: p.tenNV || p.maNV } : null,
        status: 'selling',
        xinXoa: p.yeuCauXoa,
      };
    });
    if (BH.sessions.length > 0) {
      BH.counterToday = Math.max(...BH.sessions.map(s => s.num || 0));
    }
    bhLoadStatsToday();
    bhRenderSessions();
    bhUpdateStats();

    // [v11.8+] Thông báo nếu có phiên bị QLBH xóa
    if (deletedCount > 0) {
      const txt = deletedCount === 1
        ? `Phiên #${deletedSessions[0].num} đã được QLBH xóa`
        : `${deletedCount} phiên đã được QLBH xóa`;
      try { bhShowToast(txt, null); } catch(e){}
      console.log('[BH] QLBH đã xóa ' + deletedCount + ' phiên:', deletedSessions.map(s => '#' + s.num).join(', '));
    }

    // [v11.7+] Thông báo khi load lại có phiên cũ chưa đóng (chỉ khi không phải auto-silent)
    if (wasEmpty && list.length > 0 && !opts.silent) {
      console.log('[BH] Đã khôi phục ' + list.length + ' phiên đang bán dở từ session trước');
      try {
        bhShowToast('Đã khôi phục ' + list.length + ' phiên đang bán dở (từ lần đăng nhập trước). Có thể kết thúc hoặc tự đóng sau 60 phút.', null);
      } catch(e){}
    }
  } catch(e) {
    console.error('[BH] Load phien dang ban lỗi:', e);
  }
}

// [v11.7+ fix sync] Manual reload thủ công - user bấm nút
async function bhManualReload() {
  const btn = document.getElementById('bh-reload-btn');
  const icon = document.getElementById('bh-reload-icon');
  if (btn) btn.disabled = true;
  if (icon) {
    icon.style.transition = 'transform 0.6s';
    icon.style.transform = 'rotate(360deg)';
  }
  // Flush queue trước (gửi các kt_phien đang chờ)
  await bhFlushKtQueue();
  // Sau đó load lại từ server
  await bhLoadPhienDangBan();
  if (btn) btn.disabled = false;
  if (icon) {
    setTimeout(() => { icon.style.transition = 'none'; icon.style.transform = ''; }, 600);
  }
  bhShowToast('✓ Đã cập nhật từ server', 'success');
}

// [v11.8+] Auto reload mỗi 30 giây cho CH - phát hiện QLBH xóa phiên realtime
//          Chỉ chạy khi tab visible + ở tab bán hàng + không có modal mở
let _bhAutoReloadTimer = null;
const AUTO_RELOAD_MS = 30 * 1000; // 30 giây

// ════════════════════════════════════════════════════════════════
// [v12-P1] REALTIME SUBSCRIPTIONS — thay thế polling
// ════════════════════════════════════════════════════════════════
let _bhRtChannelCH = null;
let _bhRtChannelQL = null;
let _bhRtDebouncer = null;

// Debounce: gom nhiều events thành 1 lần reload (tránh spam khi nhiều CH update cùng lúc)
function _bhRtDebounce(fn, delay) {
  if (_bhRtDebouncer) clearTimeout(_bhRtDebouncer);
  _bhRtDebouncer = setTimeout(() => { _bhRtDebouncer = null; fn(); }, delay || 600);
}

// CH subscription: lắng phiên của CH hiện tại
function bhStartRealtimeSubCH() {
  if (!supa || !SESSION.cuaHangMa) return;
  bhStopRealtimeSubCH();
  try {
    _bhRtChannelCH = supa.channel('ch-phien-' + SESSION.cuaHangMa)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'phien_ban_hang',
        filter: 'ma_ch=eq.' + SESSION.cuaHangMa
      }, (payload) => {
        // DELETE hoặc trạng thái đổi (QLBH xóa) → reload ngay lập tức
        if (payload.eventType === 'DELETE' || 
            (payload.eventType === 'UPDATE' && payload.new && payload.new.trang_thai !== 'DANG_MO')) {
          if (currentPage === 'banhang') bhLoadPhienDangBan({ silent: true });
          return;
        }
        // INSERT/UPDATE bình thường → debounce ngắn, skip nếu modal mở
        const anyModal = document.querySelector('.bh-modal.show');
        if (anyModal) return;
        _bhRtDebounce(() => {
          if (currentPage !== 'banhang') return;
          bhLoadPhienDangBan({ silent: true });
        }, 300);
      })
      // [v9.45] Channel phụ chỉ nghe DELETE (không filter, vì payload.old của DELETE có thể bị strip)
      // Bất cứ phiên nào bị xóa trong DB → reload phiên của CH này
      .on('postgres_changes', {
        event: 'DELETE', schema: 'public', table: 'phien_ban_hang'
      }, (payload) => {
        // Filter client-side bằng payload.old (nếu có ma_ch) hoặc reload luôn cho chắc
        const matches = !payload.old || !payload.old.ma_ch || payload.old.ma_ch === SESSION.cuaHangMa;
        if (matches && currentPage === 'banhang') {
          bhLoadPhienDangBan({ silent: true });
        }
      })
      .subscribe((status) => {
        console.log('[BH RT CH]', status);
      });
  } catch(e) { console.error('[BH RT CH] init', e); }
}
function bhStopRealtimeSubCH() {
  try { if (_bhRtChannelCH) supa.removeChannel(_bhRtChannelCH); } catch(e){}
  _bhRtChannelCH = null;
}

// [v10.85] Thay realtime bằng polling để tiết kiệm Realtime Messages quota
// Trước: subscribe `phien_ban_hang` event * không filter → 50 QLBH × ~7,700 events/ngày = 385K msg/ngày
// Sau: poll mỗi 30s khi user ở tab Bán hàng (live hoặc history)
let _bhQlPollingTimer = null;
function bhStartRealtimeSubQL() {
  if (!supa) return;
  bhStopRealtimeSubQL();
  _bhQlPollingTimer = setInterval(() => {
    if (document.hidden) return;
    if (!SESSION) return;
    if (currentPage !== 'banhang') return;
    if (BH.qlTab !== 'live' && BH.qlTab !== 'history') return;
    if (document.querySelector('.bh-modal.show,#app-confirm.show')) return;
    bhQlLoadPhien({ im: true });
  }, 30000);
}
function bhStopRealtimeSubQL() {
  // Clear realtime channel cũ
  try { if (_bhRtChannelQL) supa.removeChannel(_bhRtChannelQL); } catch(e){}
  _bhRtChannelQL = null;
  // Clear polling timer
  if (_bhQlPollingTimer) { clearInterval(_bhQlPollingTimer); _bhQlPollingTimer = null; }
}

function bhStartAutoReload() {
  if (_bhAutoReloadTimer) clearInterval(_bhAutoReloadTimer);
  _bhAutoReloadTimer = setInterval(() => {
    // Skip nếu tab ẩn
    if (document.hidden) return;
    // Skip nếu user không ở tab bán hàng (avoid disrupt khi đang xem tab khác)
    if (typeof CURRENT_PAGE !== 'undefined' && CURRENT_PAGE !== 'banhang') return;
    // Skip nếu đang có modal mở (tránh ngắt user nhập liệu)
    const anyModal = document.querySelector('.bh-modal.show');
    if (anyModal) return;
    // Skip nếu đang có phiên syncing
    if (BH.sessions.some(s => s.syncing)) return;

    console.log('[BH] Auto reload (30s)...');
    bhFlushKtQueue().then(() => bhLoadPhienDangBan({ silent: true }));
  }, AUTO_RELOAD_MS);
}

// [v11.7+ fix sync] Schedule logout vào lúc 0h sáng hôm sau
// Trong ngày KHÔNG logout (kể cả nhận update)
let _bhLogoutTimer = null;
function bhScheduleLogoutAt0h() {
  if (_bhLogoutTimer) clearTimeout(_bhLogoutTimer);
  if (!SESSION) return;
  // Chỉ áp dụng cho tài khoản CUA_HANG (NV/QLNS/QLBH thì không tự logout)
  if (SESSION.vaiTro !== 'CUA_HANG') return;

  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
  const msUntil = tomorrow.getTime() - now.getTime();
  console.log('[BH] Schedule auto-logout lúc 0h:00:05 - sau ' + Math.round(msUntil/1000/60) + ' phút');
  _bhLogoutTimer = setTimeout(() => {
    bhShowToast('Hết ngày làm việc - đăng xuất tự động', null);
    setTimeout(() => {
      try {
        // [v10.85] CUA_HANG vẫn auto logout 0h — xóa cả localStorage
        localStorage.removeItem('session_cc');
        localStorage.removeItem('session_login_ts');
        sessionStorage.removeItem('session_cc');
        // Xóa cache local nhưng giữ queue (gửi lên ngày mai khi login)
        location.reload();
      } catch(e) {
        location.reload();
      }
    }, 2000);
  }, msUntil);
}

async function bhLoadStatsToday() {
  try {
    // [v13.54] Hiển thị phiên CHỈ TRONG NGÀY (hôm nay).
    //   Ngoại lệ: đơn TỰ ĐÓNG chưa bổ sung trong 6 ngày trước → vẫn lấy về
    //   để NV nhập lại kết quả (trước đây không tìm thấy đơn nên không nhập được).
    const today = new Date();
    const ngayStr = today.getFullYear() + '-' + String(today.getMonth()+1).padStart(2,'0') + '-' + String(today.getDate()).padStart(2,'0');
    const _from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
    const ngay7Str = _from.getFullYear() + '-' + String(_from.getMonth()+1).padStart(2,'0') + '-' + String(_from.getDate()).padStart(2,'0');
    const SEL = 'id, stt_trong_ngay, ma_nv, ten_nv_snapshot, gio_mo, gio_dong, ket_qua, ly_do_khong_mua, tong_gia_tri, thoi_luong_phut, sp_da_mua_text, sp_quan_tam_text, ngay';

    // Query 1: phiên DA_DONG HÔM NAY (mọi kết quả) — dùng cho thống kê + hiển thị
    const p1 = supa.from('phien_ban_hang').select(SEL)
      .eq('ma_ch', SESSION.cuaHangMa).eq('trang_thai', 'DA_DONG').eq('ngay', ngayStr)
      .order('gio_mo', { ascending: false }).limit(300);
    // Query 2: phiên TỰ ĐÓNG chưa bổ sung trong 6 ngày TRƯỚC (để bổ sung kết quả)
    const p2 = supa.from('phien_ban_hang').select(SEL)
      .eq('ma_ch', SESSION.cuaHangMa).eq('trang_thai', 'DA_DONG').eq('ket_qua', 'TU_DONG')
      .gte('ngay', ngay7Str).lt('ngay', ngayStr)
      .order('gio_mo', { ascending: false }).limit(100);

    const [r1, r2] = await Promise.all([p1, p2]);
    if (r1.error) throw r1.error;

    const fmtTime = ts => {
      if (!ts) return '';
      try { const d = new Date(ts); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); }
      catch(e){ return ''; }
    };
    const fmtThoiLuong = m => {
      if (!m) return '';
      const totalSec = Math.round(m * 60);
      return String(Math.floor(totalSec/60)).padStart(2,'0') + ':' + String(totalSec%60).padStart(2,'0');
    };
    const mapRow = r => {
      let trangThai = 'Đã mua';
      if (r.ket_qua === 'CHUA_MUA')        trangThai = 'Chưa mua';
      else if (r.ket_qua === 'TU_DONG')    trangThai = 'Tự đóng';
      else if (r.ket_qua === 'ADMIN_DONG') trangThai = 'Admin đã đóng';
      return {
        idPhien: r.id, stt: r.stt_trong_ngay, maNV: r.ma_nv, tenNV: r.ten_nv_snapshot,
        gioBD: fmtTime(r.gio_mo), gioKT: fmtTime(r.gio_dong), thoiLuong: fmtThoiLuong(r.thoi_luong_phut),
        trangThai, lyDo: r.ly_do_khong_mua, tongGiaTri: r.tong_gia_tri,
        spDaMua: r.sp_da_mua_text ? r.sp_da_mua_text.split('\n').filter(Boolean) : [],
        spQuanTam: r.sp_quan_tam_text ? r.sp_quan_tam_text.split('\n').filter(Boolean) : [],
        ngay: r.ngay,   // để hiển thị nhãn ngày khi không phải hôm nay
      };
    };

    BH.historyToday    = (r1.data || []).map(mapRow);                       // hôm nay
    BH.historyTuDongCu = (r2.error ? [] : (r2.data || []).map(mapRow));     // tự đóng cũ (cần bổ sung)
    BH.statsToday = {
      bought:    BH.historyToday.filter(p => p.trangThai === 'Đã mua').length,
      notBought: BH.historyToday.filter(p => p.trangThai === 'Chưa mua' || p.trangThai === 'Tự đóng' || p.trangThai === 'Admin đã đóng').length,
    };
    bhUpdateStats();
    if (BH.filterStatus !== 'selling' && BH.filterStatus !== undefined) {
      bhRenderSessions();
    }
  } catch(e){
    console.error('[BH stats today]', e);
  }
}

// [v11.2 BH-01 + BH-07] Update stats với 5 thẻ + filter
function bhUpdateStats() {
  const selling = BH.sessions.filter(s => s.status !== 'finished').length;
  const total = BH.statsToday.bought + BH.statsToday.notBought + selling;

  document.getElementById('bh-stat-selling').textContent = selling;
  document.getElementById('bh-stat-bought').textContent = BH.statsToday.bought;
  document.getElementById('bh-stat-notbought').textContent = BH.statsToday.notBought;
  const allEl = document.getElementById('bh-stat-all');
  if (allEl) allEl.textContent = total;

  const ratebase = BH.statsToday.bought + BH.statsToday.notBought;
  document.getElementById('bh-stat-rate').textContent = ratebase > 0 ? Math.round(BH.statsToday.bought / ratebase * 100) + '%' : '–';

  // Visual filter active
  ['all', 'selling', 'bought', 'notbought'].forEach(k => {
    const card = document.querySelector('[data-stat-filter="' + k + '"]');
    if (card) card.classList.toggle('active-filter', BH.filterStatus === k);
  });

  // Warn banner
  const warn = document.getElementById('bh-warn');
  if (selling >= 5) {
    warn.style.display = 'flex';
    document.getElementById('bh-warn-text').textContent = 'Đang có ' + selling + ' phiên cùng lúc - kiểm tra phiên cũ nếu quên đóng';
  } else {
    warn.style.display = 'none';
  }
  // Tab badge
  const badge = document.getElementById('bh-nav-badge');
  if (badge) {
    if (selling > 0) { badge.textContent = selling; badge.style.display = ''; }
    else badge.style.display = 'none';
  }
}

// [v11.2 BH-01] Click thẻ stat → filter
function bhSetFilter(status) {
  BH.filterStatus = status;
  bhRenderSessions();
  bhUpdateStats();
}

function bhRenderSessions() {
  const wrap = document.getElementById('bh-sessions'), empty = document.getElementById('bh-empty'), filter = BH.filterStatus || 'selling';
  // selling: phiên đang bán · bought: đã mua hôm nay · notbought: chưa mua/tự đóng hôm nay + tự đóng cũ cần điền · all: đang bán + đã xong hôm nay
  const chiXong = filter === 'bought' || filter === 'notbought', homNay = BH.historyToday || [];
  const active = chiXong ? [] : BH.sessions.filter(s => s.status !== 'finished');
  let hist = filter === 'bought' ? homNay.filter(p => p.trangThai === 'Đã mua')
    : filter === 'notbought' ? homNay.filter(p => p.trangThai !== 'Đã mua').concat(BH.historyTuDongCu || [])
    : filter === 'all' ? homNay.slice() : [];
  const luc = p => (p.ngay || '') + (p.gioBD || '');
  hist.sort((a, b) => luc(b).localeCompare(luc(a)));

  // Thẻ phiên đang bán
  wrap.querySelectorAll('.bh-card').forEach(c => {
    if (active.some(s => s.idPhien === c.dataset.sid)) return;
    if (chiXong) c.remove(); else { c.classList.add('finished'); setTimeout(() => c.remove(), 500); }
  });
  const moc = document.getElementById('bh-ls-ch');
  active.forEach(s => {
    let card = wrap.querySelector('.bh-card[data-sid="' + s.idPhien + '"]');
    if (!card) {
      card = document.createElement('div');
      card.className = 'bh-card';
      card.dataset.sid = s.idPhien;
      wrap.insertBefore(card, moc);
    }
    bhRenderCardContent(card, s);
  });

  // [v19.5] Phiên đã xong: một bảng gọn bên dưới
  moc.style.display = hist.length ? '' : 'none';
  if (hist.length) {
    _bhDatHtml(document.getElementById('bh-ls-ch-dau'), (filter === 'bought' ? 'Khách đã mua' : filter === 'notbought' ? 'Khách chưa mua' : 'Đã xong hôm nay') + '<span>' + hist.length + ' phiên</span>');
    _bhGhepDong(document.getElementById('bh-ls-ch-ds'), hist.map(bhDongLsCh));
  }

  empty.style.display = active.length || hist.length ? 'none' : 'block';
  if (!active.length && !hist.length) {
    empty.querySelector('.bh-empty-title').textContent = filter === 'bought' ? 'Chưa có khách mua hôm nay' : filter === 'notbought' ? 'Không có phiên chưa mua hôm nay' : 'Chưa có phiên nào';
    empty.querySelector('.bh-empty-sub').textContent = chiXong ? 'Bấm "Đang bán" để quay lại các phiên đang mở' : 'Bấm "Bắt đầu phiên mới" khi có khách vào';
  }
}

// [v11.8] Một dòng phiên đã xong của cửa hàng (v16.0: không hiện doanh thu, chỉ sản phẩm)
function bhDongLsCh(p) {
  const mua = p.trangThai === 'Đã mua', sp = mua ? (p.spDaMua || []).map(_bhSpMua) : [];
  const ngay = p.ngay && p.ngay !== nsHomNayVN() ? _bhNgayGon(p.ngay) + ' · ' : '';   // [v13.50] phiên ngày trước cần điền kết quả
  return {
    k: p.idPhien, cls: 'nsq-dong nsb-d',
    html: `<span class="giua nsb-c-so nsq-so">#${p.stt || '?'}</span>
      <div class="nsq-ten nsb-c-ch"><b>${p.tenNV ? bhEscHtml(p.tenNV) : 'Chưa chọn nhân viên'}</b><span><i class="nsb-dt">#${p.stt || '?'} · ${ngay}${p.gioBD || '--'} – ${p.gioKT || '--'} · </i>${bhEscHtml(p.maNV || '')}</span></div>
      <span class="giua nsb-c-gio">${ngay}${p.gioBD || '--'} – ${p.gioKT || '--'}</span><span class="giua nsb-c-ph nsq-so">${p.thoiLuong ? nsGio(bhParseThoiLuong(p.thoiLuong)) : '–'}</span>
      <div class="nsb-c-sp">${mua ? _bhOSp(sp.map(x => x.ten + (x.sl > 1 ? ' × ' + x.sl : ''))) : p.trangThai === 'Tự đóng' ? `<button type="button" class="nsq-nut chinh" onclick="bhMoModalDienKetQua('${p.idPhien}')">Điền kết quả</button>` : p.lyDo ? '<span>' + bhEscHtml(p.lyDo) + '</span>' : '<span class="nsb-chua">Chưa ghi lý do</span>'}</div>
      <span class="giua nsb-c-tt">${_bhNhanKq(p)}</span>`
  };
}

// [v11.8] CH: Hủy yêu cầu xóa
async function bhHuyYeuCauXoa(idPhien) {
  const s = BH.sessions.find(x => x.idPhien === idPhien);
  if (!s || !s.xinXoa) return;
  // Optimistic UI
  const cu = s.xinXoa;
  s.xinXoa = null;
  bhRenderSessions();
  // [v19] supa.rpc chỉ gửi đi khi được await/then — trước đây thiếu nên máy chủ không hề nhận
  const loi = await _bhGuiNgam('fn_bh_huy_yc_xoa', { p_phien_id: idPhien });
  if (!loi) { bhShowToast('✓ Đã hủy yêu cầu xóa', 'success'); return; }
  const s2 = BH.sessions.find(x => x.idPhien === idPhien);   // danh sách có thể vừa tải lại
  if (s2) { s2.xinXoa = s2.xinXoa || cu; bhRenderSessions(); }
  bhShowToast('Chưa hủy được yêu cầu xóa: ' + loi, null);
}
// [v19] Gửi lệnh ngầm, trả '' nếu xong hoặc câu lỗi. Hàm máy chủ không trả success (void) vẫn tính là xong.
async function _bhGuiNgam(ham, thamSo) {
  try {
    const { data: d, error } = await supa.rpc(ham, thamSo);
    if (error) return error.message || 'Máy chủ báo lỗi';
    if (d && d.success === false) return d.error || 'Máy chủ từ chối';
    return '';
  } catch(e) { return 'Mất kết nối'; }
}

// [v18.158] CH: XÓA phiên TRỰC TIẾP (thay "Yêu cầu xóa"). Chỉ xóa phiên ĐANG DỞ DANG (DANG_MO) của cửa hàng mình.
//   Chặn 2 lớp: nút chỉ hiện trên phiên đang mở (BH.sessions) + RPC fn_bh_ch_xoa_phien kiểm tra ma_ch + trang_thai (server-side).
async function bhXoaPhienCH(idPhien) {
  if (window._bhXoaChLock && window._bhXoaChLock[idPhien]) return;   // chống double-click
  window._bhXoaChLock = window._bhXoaChLock || {};
  window._bhXoaChLock[idPhien] = Date.now();
  setTimeout(() => { try { delete window._bhXoaChLock[idPhien]; } catch(e){} }, 10000);
  try {
    const s = BH.sessions.find(x => x.idPhien === idPhien);
    if (!s) return;
    if (String(idPhien).startsWith('temp_') || s.syncing) {
      bhShowToast('Phiên đang đồng bộ, vui lòng đợi...', null);
      return;
    }
    const ok = await appConfirm('Xóa phiên này? Thao tác không khôi phục được.', {
      title: 'Xóa phiên #' + (s.num || ''),
      okLabel: 'Xóa phiên',
      danger: true
    });
    if (!ok) return;
    const { data: d, error } = await supa.rpc('fn_bh_ch_xoa_phien', {
      p_phien_id: idPhien,
      p_ma_ch: SESSION.cuaHangMa,
    });
    if (error || !(d && d.success)) {
      bhShowToast('Không xóa được: ' + ((d && d.error) || (error && error.message) || 'Lỗi'), null);
      return;
    }
    const i = BH.sessions.findIndex(x => x.idPhien === idPhien);
    if (i >= 0) BH.sessions.splice(i, 1);
    bhRenderSessions();
    bhShowToast('✓ Đã xóa phiên', 'success');
  } catch(e) {
    console.error('[BH Xóa phiên CH] error:', e);
    bhShowToast('Lỗi xóa phiên', null);
  } finally {
    try { delete window._bhXoaChLock[idPhien]; } catch(e){}
  }
}

function bhRenderCardContent(card, s) {
  const elapsedMs = Date.now() - s.startMs;
  const elapsed = Math.floor(elapsedMs / 1000);
  const tc = elapsed >= 3600 ? ' danger' : (elapsed >= 1200 ? ' warn' : '');
  const timeLabel = new Date(s.startMs).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  // [v9.0c] Khi xinXoa → lock tương tác. Đồng hồ vẫn chạy.
  const locked = !!s.xinXoa;

  // [v11.1 BH-06] Closing state
  const isClosing = s.status === 'closing';
  if (isClosing) {
    card._ky = null;
    card.innerHTML = `
      <div class="nsb-the-dau">
        <div class="nsh-dong-chu"><b>Phiên #${s.num}</b><span>đang lưu kết quả...</span></div>
        <span class="nsh-nhan-tt mo"><svg class="nsb-xoay" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15A9 9 0 1 1 5.64 5.64L23 10"/></svg>Đang lưu</span>
      </div>`;
    return;
  }

  // [v11.7 BH-6] SP trên card phiên hiển thị dạng list dọc, mỗi SP 1 dòng
  let spListHtml = '';
  if (s.products.length > 0) {
    spListHtml = s.products.map(maCu => {
      const sp = (BH.spCache && BH.spCache[maCu]) || BH_SP_CACHE[maCu];
      const ten = sp ? sp.ten : maCu;
      const ma  = sp ? (sp.maThamChieu || sp.maCu) : maCu;
      return `<div class="nsb-sp"><b>${bhEscHtml(ten)}</b><span>Mã: ${bhEscHtml(ma)}</span></div>`;
    }).join('');
  }
  // [v9.0] Khi locked → bỏ nút thêm SP, NV row không click được, buttons disable
  const addBtnHtml = locked ? '' : `<button type="button" class="nsb-them" onclick="bhOpenSpModal('${s.idPhien}')">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
    <span>${s.products.length > 0 ? 'Thêm sản phẩm' : 'Thêm sản phẩm khách quan tâm'}</span>
  </button>`;

  // [v11.8] Đổi class card khi đã yêu cầu xóa
  if (s.xinXoa) {
    card.classList.add('bh-card-xinxoa');
  } else {
    card.classList.remove('bh-card-xinxoa');
  }

  const html = `
    <div class="nsb-the-dau">
      <div class="nsh-dong-chu"><b>Phiên #${s.num}${s.xinXoa ? ' <em class="nsh-nhan-tt cho">chờ xóa</em>' : ''}</b><span>bắt đầu ${timeLabel}</span></div>
      <div class="bh-timer" data-timer="${s.idPhien}"></div>
    </div>
    <!-- [v11.7 BH-3] Nhân viên trực phiên (nằm trên SP) -->
    <button type="button" class="nsb-nv-dong" ${locked ? 'disabled' : `onclick="bhOpenSessionNVModal('${s.idPhien}')"`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      ${s.nv ? `<span><b>${bhEscHtml(s.nv.ma)}</b> · ${bhEscHtml(s.nv.ten)}</span>${locked ? '' : '<u>đổi</u>'}` : '<span class="nsb-chua">Chọn nhân viên tư vấn (không bắt buộc)</span>'}
    </button>
    <div class="nsb-sp-ds"><div class="nsh-nhan">Sản phẩm khách quan tâm</div>${spListHtml}${addBtnHtml}</div>
    ${locked
      ? `<div class="nsh-bao cho nsb-khoa"><span><b>Phiên đang chờ xóa</b><br>Đã khóa thao tác. Hủy yêu cầu xóa để tiếp tục bán.</span></div>`
      : ''}
    <div class="nsb-the-nut${locked ? ' khoa' : ''}">
      <button type="button" class="nsb-xoa" onclick="bhXoaPhienCH('${s.idPhien}')">Xóa phiên</button>
      ${locked ? `<button type="button" class="nsh-nut phu" onclick="bhHuyYeuCauXoa('${s.idPhien}')">Hủy yêu cầu xóa</button>` : `<button type="button" class="nsh-nut phu" onclick="bhOpenNotBoughtModal('${s.idPhien}')">${nsIc('x')}Chưa mua</button>
      <button type="button" class="nsh-nut" onclick="bhOpenBoughtModal('${s.idPhien}')">${nsIc('chon')}Đã mua</button>`}
    </div>`;
  // [v19.5] Cùng nội dung thì giữ nguyên thẻ (trước đây 30 giây vẽ lại một lần → nháy)
  _bhDatHtml(card, html);
  const dh = card.querySelector('.bh-timer');
  if (dh) { dh.textContent = bhFormatTimeCs(elapsedMs); dh.className = 'bh-timer' + tc; }
}

// [v11.2 BH-02] Tick mỗi 50ms cho centiseconds mượt
function bhTickTimers() {
  // [v11.7 perf] Skip khi tab ẩn - timer sẽ catch-up khi tab visible lại
  if (document.hidden) return;
  // [v11.7+ perf] Skip nếu không có phiên đang bán (tiết kiệm CPU)
  let hasSelling = false;
  for (let i = 0; i < BH.sessions.length; i++) {
    if (BH.sessions[i].status === 'selling') { hasSelling = true; break; }
  }
  if (!hasSelling) return;
  BH.sessions.forEach(s => {
    if (s.status !== 'selling') return;
    const el = document.querySelector('[data-timer="' + s.idPhien + '"]');
    if (!el) return;

    // [v9.0c] Đồng hồ LUÔN đếm thật. Không freeze.
    const elapsedMs = Date.now() - s.startMs;
    const elapsed = Math.floor(elapsedMs / 1000);
    el.textContent = bhFormatTimeCs(elapsedMs);
    el.className = 'bh-timer' + (elapsed >= 3600 ? ' danger' : (elapsed >= 1200 ? ' warn' : ''));

    // Auto-close 60p (kể cả khi đã gửi YC xóa - vẫn auto close)
    if (elapsed >= 3600 && !s._autoClosing && !s.xinXoa) {
      s._autoClosing = true;
      bhAutoClosePhien(s);
    }
  });
}

// [v9.0] Tự động đóng phiên khi đủ 60p
async function bhAutoClosePhien(s) {
  try {
    const { data: res } = await supa.rpc('fn_bh_auto_dong_phien', { p_phien_id: s.idPhien });
    if (res && res.success) {
      s.status = 'finished';
      s.ketQua = 'TU_DONG';
      bhShowToast('Phiên #' + s.num + ' đã tự đóng (quá 60 phút). Vui lòng điền kết quả.', null);
      bhRenderSessions();
      bhUpdateStats();
      // Reload lịch sử để phiên hiện trong list "cần điền"
      try { bhLoadStatsToday && bhLoadStatsToday(); } catch(e){}
    }
  } catch(e) {
    console.warn('[BH] Auto-close error:', e);
    s._autoClosing = false; // cho phép retry
  }
}

// [v9.0/v13.55] Modal khi bị chặn mở phiên mới vì còn phiên tự đóng chưa điền.
//   Query TRỰC TIẾP đơn TỰ ĐÓNG chưa điền trong 7 ngày (không phụ thuộc list đã load).
async function bhShowPhienCanDienModal(soPhien) {
  const today = new Date();
  const hnStr = today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
  const _from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  const ngay7 = _from.getFullYear()+'-'+String(_from.getMonth()+1).padStart(2,'0')+'-'+String(_from.getDate()).padStart(2,'0');
  let phienCanDien = [];
  try {
    const { data, error } = await supa.from('phien_ban_hang')
      .select('id, stt_trong_ngay, gio_mo, gio_dong, ngay')
      .eq('ma_ch', SESSION.cuaHangMa).eq('trang_thai', 'DA_DONG').eq('ket_qua', 'TU_DONG')
      .gte('ngay', ngay7).order('gio_mo', { ascending: false }).limit(50);
    if (!error && Array.isArray(data)) {
      const fmt = ts => { try { const d=new Date(ts); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); } catch(e){ return ''; } };
      phienCanDien = data.map(r => ({ idPhien: r.id, stt: r.stt_trong_ngay, gioBD: fmt(r.gio_mo), gioKT: fmt(r.gio_dong), ngay: r.ngay }));
    }
  } catch(e){ console.warn('[BH] load phiên cần điền:', e); }
  BH._phienCanDienList = phienCanDien;  // lưu cho modal con dùng

  let listHtml;
  if (phienCanDien.length) {
    listHtml = phienCanDien.map(p => {
      const nb = (p.ngay && p.ngay !== hnStr) ? ' · ' + String(p.ngay).split('-').reverse().slice(0,2).join('/') : '';
      return `
      <div class="nsh-dong nsb-candien">
        <div class="nsh-dong-chu"><b>Phiên #${p.stt} · ${p.gioBD} → ${p.gioKT}${nb}</b><span>Đã quá 60 phút, tự đóng</span></div>
        <button type="button" class="nsh-nut nho" onclick="bhMoModalDienKetQua('${p.idPhien}')">Điền kết quả</button>
      </div>`;
    }).join('');
  } else {
    listHtml = bhTrong('Không còn phiên tự đóng nào cần điền (có thể đã được xử lý ở thiết bị khác).');
  }
  const modal = document.createElement('div');
  modal.id = 'bh-can-dien-modal';
  modal.className = 'nsh-nen';
  modal.onclick = ev => { if (ev.target === modal) modal.remove(); };
  modal.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-modal="true">
      <div class="nsh-hop-dau"><h3>Còn ${phienCanDien.length || soPhien} phiên chưa điền kết quả</h3><button type="button" class="nsh-icon" onclick="document.getElementById('bh-can-dien-modal').remove()" aria-label="Đóng"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
      <div class="nsh-hop-than">
        <div class="nsh-bao cho"><span>Phải điền kết quả (Mua/Chưa mua) hoặc gửi yêu cầu xóa cho phiên cũ trước khi mở phiên mới.</span></div>
        <div class="nsb-candien-ds">${listHtml}</div>
      </div>
      <div class="nsh-hop-chan"><button type="button" class="nsh-nut phu" onclick="document.getElementById('bh-can-dien-modal').remove()">Đóng</button></div>
    </div>`;
  document.body.appendChild(modal);
}

// [v9.0] Mở modal điền kết quả cho phiên tự đóng
function bhMoModalDienKetQua(phienId) {
  const p = (BH._phienCanDienList || []).find(x => x.idPhien === phienId)
         || (BH.historyToday || []).find(x => x.idPhien === phienId)
         || (BH.historyTuDongCu || []).find(x => x.idPhien === phienId);
  if (!p) { bhShowToast('Không tìm thấy phiên', null); return; }
  // Đóng modal cha nếu đang mở
  const cur = document.getElementById('bh-can-dien-modal');
  if (cur) cur.remove();
  // Mở modal nhỏ chọn Mua / Chưa mua
  const modal = document.createElement('div');
  modal.id = 'bh-dien-kq-modal';
  modal.className = 'nsh-nen';
  modal.onclick = ev => { if (ev.target === modal) modal.remove(); };
  modal.innerHTML = `
    <div class="nsh-hop" role="dialog" aria-modal="true">
      <div class="nsh-hop-dau"><div class="nsb-hop-ten"><h3>Điền kết quả phiên #${p.stt}</h3><div class="nsh-muc-phu">${p.gioBD} → ${p.gioKT}</div></div><button type="button" class="nsh-icon" onclick="document.getElementById('bh-dien-kq-modal').remove()" aria-label="Đóng"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
      <div class="nsh-hop-than nsb-kq-nut">
        <button type="button" class="nsh-nut full" onclick="bhDienKetQuaPhien('${phienId}','MUA')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Khách đã mua</button>
        <button type="button" class="nsh-nut phu full" onclick="bhDienKetQuaPhien('${phienId}','CHUA_MUA')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>Khách chưa mua</button>
        <button type="button" class="nsh-nut nguy-phu full" onclick="bhYCXoaTuModal('${phienId}')">Gửi yêu cầu xóa phiên này</button>
      </div>
      <div class="nsh-hop-chan"><button type="button" class="nsh-nut phu" onclick="document.getElementById('bh-dien-kq-modal').remove()">Huỷ</button></div>
    </div>`;
  document.body.appendChild(modal);
}

// [v9.0] Gọi RPC cập nhật kết quả phiên đã tự đóng
async function bhDienKetQuaPhien(phienId, ketQua) {
  let lyDo = null;
  if (ketQua === 'CHUA_MUA') {
    lyDo = await nsHoiChu({ tieuDe:'Lý do khách chưa mua', moTa:'Không bắt buộc, có thể để trống.', nut:'Ghi nhận', nutHuy:'Bỏ qua', nhieuDong:true }) || null;
  }
  try {
    const { data: res, error } = await supa.rpc('fn_bh_capnhat_ket_qua_sau_tu_dong', {
      p_phien_id: phienId,
      p_ma_nguoi_cap_nhat: SESSION.ma,
      p_ket_qua: ketQua,
      p_ly_do_khong_mua: lyDo,
    });
    if (error || !res || !res.success) {
      bhShowToast('Lỗi: ' + ((res && res.error) || (error && error.message) || 'Không cập nhật được'), null);
      return;
    }
    document.getElementById('bh-dien-kq-modal')?.remove();
    bhShowToast('✓ Đã ghi nhận kết quả', 'success');
    try { bhLoadStatsToday && bhLoadStatsToday(); } catch(e){}
  } catch(e) {
    bhShowToast('Lỗi kết nối', null);
  }
}

// [v9.45] Gửi YC xóa cho phiên tự đóng (từ modal điền kết quả)
async function bhYCXoaTuModal(phienId) {
  const ok = await appConfirm('Gửi yêu cầu xóa phiên #' + (phienId.slice(-4)) + ' lên QLBH?', {
    title: 'Yêu cầu xóa phiên tự đóng',
    okLabel: 'Gửi yêu cầu',
    danger: false
  });
  if (!ok) return;
  try {
    const { data: d, error } = await supa.rpc('fn_bh_yc_xoa_phien', {
      p_phien_id: phienId,
      p_ma_nguoi_yc: SESSION.ma || SESSION.cuaHangMa,
      p_ly_do: 'Phiên tự đóng quá 60 phút',
    });
    if (error || !(d && d.success)) {
      bhShowToast('Lỗi: ' + ((d && d.error) || (error && error.message) || 'Không gửi được'), null);
      return;
    }
    document.getElementById('bh-dien-kq-modal')?.remove();
    bhShowToast('✓ Đã gửi yêu cầu xóa - chờ QLBH', 'success');
    try { bhLoadStatsToday && bhLoadStatsToday(); } catch(e){}
  } catch(e) {
    bhShowToast('Lỗi kết nối', null);
  }
}

// [v11.7 fix centi] Dùng requestAnimationFrame cho centi mượt thay setInterval
// RAF tự động sync với refresh rate của màn hình → ổn định hơn setInterval
let _bhTickRAF = null;
let _bhLastTick = 0;
function bhStartTickLoop() {
  if (_bhTickRAF) return; // đã chạy
  function loop(now) {
    // Throttle ~50ms (20fps - đủ mượt cho centi đổi)
    if (now - _bhLastTick >= 50) {
      bhTickTimers();
      _bhLastTick = now;
    }
    _bhTickRAF = requestAnimationFrame(loop);
  }
  _bhTickRAF = requestAnimationFrame(loop);
}

// ─── BẮT ĐẦU PHIÊN ──────────────────────────────────────────
async function bhBatDauPhien(e) {
  // [v11.7+] CHẶN keyboard activation (Enter/Space) khi nút có focus
  // Trên PC, sau khi user click nút khác rồi gõ Enter có thể trigger lại nút này
  if (e && e.detail === 0 && e.type === 'click') {
    // event.detail === 0 => không phải mouse click thật, mà do keyboard activation
    console.log('[BH] Bỏ qua click không phải từ chuột (keyboard activation)');
    return;
  }
  // [v11.7 fix] Lock IMMEDIATELY trước khi làm gì khác - chống double-click PC chắc chắn
  if (BH._batDauPhienLock) {
    console.log('[BH] Bỏ qua click - đang xử lý phiên trước');
    return;
  }
  if (!SESSION || !SESSION.cuaHangMa) {
    bhShowToast('Thiếu thông tin cửa hàng', null);
    return;
  }
  BH._batDauPhienLock = true;
  // Disable button visual để user thấy đang xử lý
  const btn = document.querySelector('.bh-btn-primary');
  if (btn) {
    btn.style.opacity = '0.5';
    btn.style.pointerEvents = 'none';
  }
  // Cooldown 2 giây (thay vì 1) - đủ thời gian cho server trả về
  setTimeout(() => {
    BH._batDauPhienLock = false;
    if (btn) {
      btn.style.opacity = '';
      btn.style.pointerEvents = '';
    }
  }, 2000);

  // [v11.8] LUÔN hỏi confirm trước khi tạo phiên - chống tap đôi/nhầm
  const dangBan = BH.sessions.filter(s => s.status === 'selling').length;
  const confirmText = dangBan >= 3
    ? `Hiện đã có ${dangBan} phiên đang bán. Tạo thêm phiên mới?`
    : (dangBan > 0
      ? `Bắt đầu phiên bán mới? (đang có ${dangBan} phiên)`
      : 'Bắt đầu phiên bán mới?');
  const ok = await appConfirm(confirmText, {
    title: 'Khách mới vào',
    okLabel: '+ Tạo phiên',
    cancelLabel: 'Hủy',
    danger: false
  });
  if (!ok) {
    // Release lock + restore button ngay
    BH._batDauPhienLock = false;
    if (btn) {
      btn.style.opacity = '';
      btn.style.pointerEvents = '';
    }
    return;
  }

  bhVibrate(20);
  // [v11.7 BH-1] Tone E5 hài hòa
  bhPlayBeep(659, 800);

  BH.counterToday++;
  const tempId = 'temp_' + Date.now();
  const tempSession = {
    idPhien: tempId,
    num: BH.counterToday,
    sttToanCuc: 0,
    startMs: Date.now(),
    products: [],
    nv: null,           // [v11.7 BH-3] NV chưa chọn lúc đầu
    status: 'selling',
    syncing: true
  };
  BH.sessions.push(tempSession);
  bhRenderSessions();
  bhUpdateStats();

  try {
    // [v12-P1] Supabase RPC thay vì Apps Script
    // Idempotency key = tempId để tránh tạo trùng nếu network retry
    const { data, error } = await supa.rpc('fn_bh_mo_phien', {
      p_ma_ch: SESSION.cuaHangMa,
      p_ma_nv: SESSION.vaiTro === 'CUA_HANG' ? null : SESSION.ma,
      p_ten_nv: SESSION.vaiTro === 'CUA_HANG' ? null : SESSION.ten,
      p_idempotency_key: tempId,
      p_device_info: navigator.userAgent.substring(0, 200),
    });
    if (error) throw error;
    const d = data || {};
    if (d.success) {
      tempSession.idPhien = d.idPhien;
      tempSession.num = d.stt;
      tempSession.sttToanCuc = d.sttToanCuc || 0;
      tempSession.syncing = false;
      if (d.gioMo) {
        try { tempSession.startMs = new Date(d.gioMo).getTime(); } catch(e){}
      }
      const card = document.querySelector('[data-sid="' + tempId + '"]');
      if (card) card.dataset.sid = d.idPhien;
      bhRenderSessions();
    } else {
      BH.sessions = BH.sessions.filter(s => s.idPhien !== tempId);
      bhRenderSessions();
      console.error('[BH] Tạo phiên thất bại:', d);
      // [v9.0] Nếu bị chặn vì còn phiên cần điền kết quả → mở modal hướng dẫn
      if (d.block_reason === 'PHIEN_CAN_DIEN') {
        bhShowPhienCanDienModal(d.so_phien_can_dien || 1);
      } else {
        bhShowToast('Lỗi: ' + (d.error || 'Không tạo được phiên'), null);
      }
    }
  } catch(e) {
    BH.sessions = BH.sessions.filter(s => s.idPhien !== tempId);
    bhRenderSessions();
    console.error('[BH] Network error khi tạo phiên:', e);
    bhShowToast('Mất kết nối. Vui lòng thử lại.', null);
  }
}

// ═══════════════════════════════════════════════════════════════════
// MODAL HELPERS
// ═══════════════════════════════════════════════════════════════════
function bhOpenModal(name) {
  document.getElementById('bh-md-' + name).classList.add('show');
  document.getElementById('bh-md-' + name + '-bd').classList.add('show');
  BH.currentModal = name;
  document.getElementById('bh-md-' + name + '-bd').onclick = () => bhCloseModal(name);
}
function bhCloseModal(name) {
  document.getElementById('bh-md-' + name).classList.remove('show');
  document.getElementById('bh-md-' + name + '-bd').classList.remove('show');
  BH.currentModal = null;
  if (name === 'detail') _bhQlDanhDau(null);
}

// ═══════════════════════════════════════════════════════════════════
// MODAL: SP QUAN TÂM (đầu phiên)
// ═══════════════════════════════════════════════════════════════════

let _bhSpSearchTimer = null;

function bhOpenSpModal(sid) {
  BH.currentSessionId = sid;
  const s = BH.sessions.find(x => x.idPhien === sid);
  if (!s) return;
  BH.tempProducts = [...s.products];
  document.getElementById('bh-md-sp-sub').textContent = 'Phiên #' + s.num;
  document.getElementById('bh-sp-search').value = '';
  bhRenderSpListLocal('bh-sp-list', '', 'bhToggleSpQuanTam', BH.tempProducts);
  bhRenderSpSelectedQT();
  bhOpenModal('sp');
  setTimeout(() => document.getElementById('bh-sp-search').focus(), 300);
  document.getElementById('bh-sp-search').oninput = function(e) {
    clearTimeout(_bhSpSearchTimer);
    _bhSpSearchTimer = setTimeout(() => bhRenderSpListLocal('bh-sp-list', e.target.value, 'bhToggleSpQuanTam', BH.tempProducts), 100);
  };
}

// [v11.2 BH-04] Render từ local cache, fallback server nếu chưa có cache
async function bhRenderSpListLocal(containerId, query, toggleFn, selectedList) {
  const list = document.getElementById(containerId);
  query = String(query || '').trim();

  // Fallback nếu chưa có cache
  if (!BH.spList.length) {
    list.innerHTML = bhTrong('Đang tải SP...');
    await bhLoadSpData();
    if (!BH.spList.length) {
      list.innerHTML = nsLoiHtml('Không tải được dữ liệu SP. Kiểm tra mạng?');
      return;
    }
  }

  // [v11.7 BH-4] Khi query rỗng - ẩn list (không hiện dòng hint thừa)
  if (query.length < 1) {
    list.innerHTML = '';
    list.style.display = 'none';
    return;
  }
  list.style.display = '';

  const items = bhSearchSpLocal(query, 20);
  if (!items.length) {
    list.innerHTML = bhTrong('Không tìm thấy');
    return;
  }
  const selSet = new Set(selectedList || []);
  list.innerHTML = items.map(p => {
    const sel = selSet.has(p.maCu);
    const gia = (p.giaSale > 0) ? p.giaSale : p.giaNY;
    return `
      <button type="button" class="nsb-kq-o ${sel ? 'chon' : ''}" onclick="${toggleFn}('${bhEscHtml(p.maCu)}')">
        <span class="nsh-dong-chu"><b>${bhEscHtml(p.ten)}</b><span>${bhEscHtml(p.maThamChieu || p.maCu)}</span></span>
        ${gia > 0 ? '<strong>' + bhFormatMoney(gia) + 'đ</strong>' : ''}
      </button>
    `;
  }).join('');
}

// [v11.7 BH-6] Render SP quan tâm dạng list dọc - mỗi SP 1 dòng đầy đủ thông tin
function bhRenderSpSelectedQT() {
  const wrap = document.getElementById('bh-sp-selected');
  if (!wrap) return;
  if (!BH.tempProducts.length) {
    wrap.innerHTML = '<div class="nsb-chua">Chưa chọn sản phẩm</div>';
    return;
  }
  wrap.innerHTML = BH.tempProducts.map(maCu => {
    const sp = (BH.spCache && BH.spCache[maCu]) || BH_SP_CACHE[maCu];
    const ten = sp ? sp.ten : maCu;
    const ma  = sp ? (sp.maThamChieu || sp.maCu) : maCu;
    const gia = sp ? ((sp.giaSale > 0) ? sp.giaSale : (sp.giaNY || 0)) : 0;
    return `
      <div class="nsb-chon-o">
        <div class="nsh-dong-chu"><b>${bhEscHtml(ten)}</b><span>Mã: ${bhEscHtml(ma)}</span></div>
        <button type="button" class="nsb-bo" onclick="bhToggleSpQuanTam('${bhEscHtml(maCu)}')" aria-label="Bỏ chọn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>`;
  }).join('');
}

function bhToggleSpQuanTam(maCu) {
  const i = BH.tempProducts.indexOf(maCu);
  if (i >= 0) BH.tempProducts.splice(i, 1);
  else BH.tempProducts.push(maCu);
  bhRenderSpSelectedQT();
  // [v11.7 BH-5] Sau khi thêm 1 SP - clear ô search + ẩn list để user gõ tìm SP tiếp
  const searchInp = document.getElementById('bh-sp-search');
  if (searchInp) {
    searchInp.value = '';
    searchInp.focus();
  }
  const list = document.getElementById('bh-sp-list');
  if (list) {
    list.innerHTML = '';
    list.style.display = 'none';
  }
}

async function bhSpConfirm() {
  const s = BH.sessions.find(x => x.idPhien === BH.currentSessionId);
  if (s) {
    s.products = [...BH.tempProducts];
    bhRenderSessions();
    try {
      // [v12-P1] Supabase RPC
      await supa.rpc('fn_bh_update_sp_quan_tam', {
        p_phien_id: s.idPhien,
        p_sp_quan_tam: s.products,
      });
    } catch(e){
      console.error('[BH update SP]', e);
    }
  }
  bhCloseModal('sp');
}

// ═══════════════════════════════════════════════════════════════════
// [v11.2 BH-10] MODAL: KẾT THÚC - ĐÃ MUA (NEW)
// Form 4 trường: Nhân viên / Sản phẩm với qty / Ghi chú bắt buộc / (auto: tổng giá trị)
// ═══════════════════════════════════════════════════════════════════

// [v11.7 BH-3] Cache NV toàn hệ thống (load 1 lần trong session, search theo tên/mã)
let _bhNvCacheAll = null; // [{ma, ten, cuaHang, khuVuc}]
let _bhBoughtSpSearchTimer = null;

// Helper: load NV toàn hệ thống (1 lần) — [v12-P1] Supabase
async function bhLoadAllNV() {
  if (_bhNvCacheAll) return _bhNvCacheAll;
  try {
    // Pagination để không bị giới hạn 1000 dòng default
    const allRows = [];
    let offset = 0;
    const PAGE = 1000;
    while (true) {
      const { data: rows, error } = await supa
        .from('nhan_vien')
        .select('ma_nv, ho_ten, khu_vuc, ten_ch_snapshot, ma_ch_mac_dinh')
        .eq('trang_thai', 'ACTIVE')
        .order('ho_ten', { ascending: true })
        .range(offset, offset + PAGE - 1);
      if (error) throw error;
      if (!rows || !rows.length) break;
      allRows.push(...rows);
      if (rows.length < PAGE) break;
      offset += PAGE;
      if (offset > 5000) break;
    }
    _bhNvCacheAll = allRows.map(r => ({
      ma:       r.ma_nv,
      ten:      r.ho_ten,
      khuVuc:   r.khu_vuc || '',
      cuaHang:  r.ten_ch_snapshot || r.ma_ch_mac_dinh || '',
    }));
  } catch(e) {
    console.error('[BH NV all]', e);
    return [];   // [v19.5] không nhớ danh sách rỗng khi lỗi mạng → lần mở sau tải lại được
  }
  return _bhNvCacheAll;
}

async function bhOpenBoughtModal(sid) {
  BH.currentSessionId = sid;
  const s = BH.sessions.find(x => x.idPhien === sid);
  if (!s) return;

  // [v11.2 BH-10c] Pre-fill SP từ SP quan tâm với qty=1
  BH.tempItems = s.products.map(maCu => ({ maCu, qty: 1 }));
  // [v11.7 BH-3] Pre-fill NV nếu phiên đã có NV nhập sẵn từ đầu phiên
  BH.tempBoughtNV = s.nv ? { ma: s.nv.ma, ten: s.nv.ten } : null;

  document.getElementById('bh-md-bought-sub').textContent = 'Phiên #' + s.num;
  const nvInp = document.getElementById('bh-bought-nv-input');
  const nvInfo = document.getElementById('bh-bought-nv-info');
  if (BH.tempBoughtNV) {
    nvInp.value = BH.tempBoughtNV.ma;
    nvInfo.innerHTML = bhNvDaChon(BH.tempBoughtNV.ten);
  } else {
    nvInp.value = '';
    nvInfo.innerHTML = BH_NV_CHUA;
  }
  document.getElementById('bh-bought-search').value = '';
  document.getElementById('bh-bought-note').value = '';
  // [v11.7 BH-4] Không hiện dòng hint thừa
  const boughtList = document.getElementById('bh-bought-list');
  boughtList.innerHTML = '';
  boughtList.style.display = 'none';
  bhRenderBoughtSelected();
  bhRenderBoughtTotal();
  bhUpdateBoughtConfirmBtn();

  // [v19.5] Mở hộp NGAY, danh sách nhân viên tải ngầm (trước đây đợi tải xong mới mở → bấm mà như đơ)
  bhOpenModal('bought');
  bhLoadAllNV().then(() => { if (document.activeElement === nvInp) bhRenderNvSuggest(); });

  // NV input handler (dùng lại biến nvInp đã khai báo phía trên)
  nvInp.oninput = bhRenderNvSuggest;
  nvInp.onfocus = bhRenderNvSuggest;
  nvInp.onblur = function() { setTimeout(() => {
    const sg = document.getElementById('bh-bought-nv-sug');
    if (sg) sg.style.display = 'none';
  }, 250); };

  // SP search handler
  document.getElementById('bh-bought-search').oninput = function(e) {
    clearTimeout(_bhBoughtSpSearchTimer);
    _bhBoughtSpSearchTimer = setTimeout(() => bhRenderSpListLocal('bh-bought-list', e.target.value, 'bhAddBoughtSp',
      BH.tempItems.map(it => it.maCu)), 100);
  };
}

// [v11.7 BH-3] Modal chọn NV cho phiên (đầu phiên, từ chip trên card)
async function bhOpenSessionNVModal(sid) {
  BH.currentSessionNVId = sid;
  const s = BH.sessions.find(x => x.idPhien === sid);
  if (!s) return;
  BH.tempSessionNV = s.nv ? { ma: s.nv.ma, ten: s.nv.ten } : null;
  document.getElementById('bh-md-sessnv-sub').textContent = 'Phiên #' + s.num;
  const inp = document.getElementById('bh-sessnv-nv-input');
  if (BH.tempSessionNV) {
    inp.value = BH.tempSessionNV.ma;
    document.getElementById('bh-sessnv-nv-info').innerHTML =
      bhNvDaChon(BH.tempSessionNV.ten);
  } else {
    inp.value = '';
    document.getElementById('bh-sessnv-nv-info').innerHTML = BH_NV_CHUA;
  }
  bhUpdateSessNVConfirmBtn();
  bhOpenModal('sessnv');
  bhLoadAllNV().then(() => { if (document.activeElement === inp) bhRenderSessNvSuggest(); });
  inp.oninput = bhRenderSessNvSuggest;
  inp.onfocus = bhRenderSessNvSuggest;
  inp.onblur = function() { setTimeout(() => {
    const sg = document.getElementById('bh-sessnv-nv-sug');
    if (sg) sg.style.display = 'none';
  }, 250); };
  setTimeout(() => inp.focus(), 300);
}
function bhRenderSessNvSuggest() {
  _bhRenderNvSuggestGeneric('sessnv', 'bhSelectSessNV');
}
function bhSelectSessNV(ma, ten) {
  // [v11.7 fix] Click chọn = chọn luôn, đóng modal, gửi server ngầm
  // Không cần nút Xác nhận nữa
  BH.tempSessionNV = { ma, ten };
  const s = BH.sessions.find(x => x.idPhien === BH.currentSessionNVId);
  if (!s) {
    bhCloseModal('sessnv');
    return;
  }
  const cu = s.nv || null;
  s.nv = { ma, ten };
  bhRenderSessions();
  bhCloseModal('sessnv');
  // [v19] Gửi máy chủ THẬT (trước thiếu await nên không hề gửi); lỗi → báo + trả lại nhân viên cũ
  (async () => {
    const id = await _bhIdThat(s.idPhien, false);   // phiên vừa mở còn mã tạm
    const loi = id ? await _bhGuiNgam('fn_bh_update_nv_phien', { p_phien_id: id, p_ma_nv: ma, p_ten_nv: ten }) : 'Phiên đang đồng bộ, chọn lại sau giây lát';
    if (!loi) { bhShowToast('✓ Đã chọn ' + ten, 'success'); return; }
    const s2 = BH.sessions.find(x => x.idPhien === s.idPhien || x.idPhien === id);
    if (s2 && s2.nv && s2.nv.ma === ma) { s2.nv = cu; bhRenderSessions(); }
    bhShowToast('Chưa lưu được nhân viên: ' + loi, null);
  })();
}
function bhUpdateSessNVConfirmBtn() {
  // [v11.7 fix] Không còn nút Xác nhận - hàm này giữ no-op để tương thích
}

// [v11.7 BH-3] Helper search NV chung - dùng cho đầu phiên, Đã mua, Chưa mua
// suffix = 'bought' | 'notbought' | 'session' (cho mỗi ô input riêng)
function _bhRenderNvSuggestGeneric(suffix, onSelectFn) {
  const inp = document.getElementById('bh-' + suffix + '-nv-input');
  const sug = document.getElementById('bh-' + suffix + '-nv-sug');
  if (!inp || !sug) return;
  if (!_bhNvCacheAll) { sug.innerHTML = bhTrong('Đang tải danh sách nhân viên...'); sug.style.display = 'block'; return; }
  const q = inp.value.trim().toUpperCase();
  let matched;
  if (!q) {
    matched = _bhNvCacheAll.slice(0, 10);
  } else {
    matched = _bhNvCacheAll.filter(nv =>
      nv.ma.toUpperCase().indexOf(q) >= 0 || nv.ten.toUpperCase().indexOf(q) >= 0
    ).slice(0, 12);
  }
  if (!matched.length) {
    sug.innerHTML = bhTrong('Không có NV nào khớp');
    sug.style.display = 'block';
    return;
  }
  // [v11.7 fix mobile] Dùng onpointerdown (mouse + touch unified) thay onmousedown
  // Tránh tên NV có dấu ' phá syntax: dùng JSON.stringify để escape an toàn
  sug.innerHTML = matched.map(nv => {
    const maJs = JSON.stringify(nv.ma || '');
    const tenJs = JSON.stringify(nv.ten || '');
    return `<div class="nsb-sug-o" onpointerdown="event.preventDefault();${onSelectFn}(${maJs.replace(/"/g, '&quot;')},${tenJs.replace(/"/g, '&quot;')})">
      <b>${bhEscHtml(nv.ma)} · ${bhEscHtml(nv.ten)}</b>${nv.cuaHang ? '<span>' + bhEscHtml(nv.cuaHang) + '</span>' : ''}
    </div>`;
  }).join('');
  sug.style.display = 'block';
}

function bhRenderNvSuggest() {
  _bhRenderNvSuggestGeneric('bought', 'bhSelectNV');
}

function bhSelectNV(ma, ten) {
  BH.tempBoughtNV = { ma, ten };
  document.getElementById('bh-bought-nv-input').value = ma;
  document.getElementById('bh-bought-nv-info').innerHTML =
    bhNvDaChon(ten);
  document.getElementById('bh-bought-nv-sug').style.display = 'none';
  bhUpdateBoughtConfirmBtn();
}

function bhAddBoughtSp(maCu) {
  // Nếu đã có → tăng qty
  const existing = BH.tempItems.find(it => it.maCu === maCu);
  if (existing) {
    existing.qty++;
  } else {
    BH.tempItems.push({ maCu, qty: 1 });
  }
  bhRenderBoughtSelected();
  bhRenderBoughtTotal();
  bhUpdateBoughtConfirmBtn();
  // [v11.7 BH-5] Sau khi thêm SP - clear ô search + ẩn list
  const searchInp = document.getElementById('bh-bought-search');
  if (searchInp) {
    searchInp.value = '';
    searchInp.focus();
  }
  const list = document.getElementById('bh-bought-list');
  if (list) {
    list.innerHTML = '';
    list.style.display = 'none';
  }
}

function bhChangeQty(maCu, delta) {
  const it = BH.tempItems.find(x => x.maCu === maCu);
  if (!it) return;
  it.qty += delta;
  if (it.qty <= 0) {
    BH.tempItems = BH.tempItems.filter(x => x.maCu !== maCu);
  }
  bhRenderBoughtSelected();
  bhRenderBoughtTotal();
  bhUpdateBoughtConfirmBtn();
  const q = document.getElementById('bh-bought-search').value;
  if (q) bhRenderSpListLocal('bh-bought-list', q, 'bhAddBoughtSp', BH.tempItems.map(it => it.maCu));
}

function bhRemoveBoughtSp(maCu) {
  BH.tempItems = BH.tempItems.filter(x => x.maCu !== maCu);
  bhRenderBoughtSelected();
  bhRenderBoughtTotal();
  bhUpdateBoughtConfirmBtn();
}

// [v11.2 BH-10d] Render với +/− qty
function bhRenderBoughtSelected() {
  const wrap = document.getElementById('bh-bought-selected');
  if (!wrap) return;
  if (!BH.tempItems.length) {
    wrap.innerHTML = '<div class="nsb-chua">Chưa chọn SP đã mua</div>';
    return;
  }
  // [v11.7 BH-6] List dọc, mỗi SP 1 dòng đầy đủ thông tin (tên không bị cắt)
  wrap.innerHTML = BH.tempItems.map(it => {
    const sp = (BH.spCache && BH.spCache[it.maCu]) || BH_SP_CACHE[it.maCu];
    const ten = sp ? sp.ten : it.maCu;
    const ma  = sp ? (sp.maThamChieu || sp.maCu) : it.maCu;
    const gia = bhGiaSP(it.maCu);
    const subtotal = gia * it.qty;
    return `
      <div class="nsb-chon-o">
        <div class="nsh-dong-chu"><b>${bhEscHtml(ten)}</b><span>Mã: ${bhEscHtml(ma)}</span></div>
        <div class="nsb-sl">
          <button type="button" onclick="bhChangeQty('${bhEscHtml(it.maCu)}',-1)" aria-label="Bớt"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
          <span>${it.qty}</span>
          <button type="button" onclick="bhChangeQty('${bhEscHtml(it.maCu)}',1)" aria-label="Thêm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
        </div>
        <button type="button" class="nsb-bo" onclick="bhRemoveBoughtSp('${bhEscHtml(it.maCu)}')" aria-label="Bỏ sản phẩm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>
    `;
  }).join('');
}

function bhRenderBoughtTotal() {
  // [v16.0] Bỏ hiển thị tổng tiền (doanh thu) — giá chưa trừ KM/chiết khấu nên không phản ánh đúng
  const el = document.getElementById('bh-bought-total');
  if (el) {
    el.textContent = '';
    const wrap = el.closest('.bh-bought-total-bar') || el.closest('.bh-bought-total-wrap') || el.parentElement;
    if (wrap) wrap.style.display = 'none';
  }
}

function bhUpdateBoughtConfirmBtn() {
  // [v11.7 perf] Debounce
  if (BH._boughtBtnTimer) clearTimeout(BH._boughtBtnTimer);
  BH._boughtBtnTimer = setTimeout(() => {
    const btn = document.getElementById('bh-bought-confirm-btn');
    if (!btn) return;
    const note = document.getElementById('bh-bought-note').value.trim();
    const ok = !!BH.tempBoughtNV && BH.tempItems.length > 0 && note.length > 0;
    btn.disabled = !ok;
  }, 80);
}

async function bhBoughtConfirm() {
  const s = BH.sessions.find(x => x.idPhien === BH.currentSessionId);
  if (!s) return;

  // [v11.1 BH-06] Chặn race condition
  if (s.syncing || String(s.idPhien).startsWith('temp_')) {
    bhShowToast('Phiên đang đồng bộ, vui lòng đợi 1-2 giây...', null);
    return;
  }
  if (s.status !== 'selling') {
    bhShowToast('Phiên này đã kết thúc trước đó.', null);
    bhCloseModal('bought');
    return;
  }

  // Validate
  if (!BH.tempBoughtNV) {
    bhShowToast('Vui lòng nhập mã nhân viên', null);
    return;
  }
  if (!BH.tempItems.length) {
    bhShowToast('Vui lòng chọn ít nhất 1 sản phẩm', null);
    return;
  }
  const note = document.getElementById('bh-bought-note').value.trim();
  if (!note) {
    bhShowToast('Vui lòng nhập ghi chú (khách hàng phản hồi thế nào?)', null);
    return;
  }

  // [v11.7+ fix] Finalize UI NGAY - không đợi server
  // Status='finished' → bhTickTimers skip → timer dừng. Render xong là card biến mất.
  const sid = s.idPhien;
  const items = [...BH.tempItems];
  const nv = { ma: BH.tempBoughtNV.ma, ten: BH.tempBoughtNV.ten };

  s.status = 'finished';
  BH.statsToday.bought++;
  bhRenderSessions();
  bhUpdateStats();
  bhCloseModal('bought');
  bhPlayBeep(784, 900);
  bhVibrate(50);

  // Tổng giá trị từ items
  let total = 0;
  items.forEach(it => total += bhGiaSP(it.maCu) * it.qty);
  const undoFn = async () => {
    // Hoàn tác: chỉ chạy được nếu server đã nhận → có request hoan_tac
    try {
      const { data: d2, error } = await supa.rpc('fn_bh_hoan_tac_phien', { p_phien_id: sid });
      if (!error && d2 && d2.success) {
        s.status = 'selling';
        BH.statsToday.bought--;
        bhRenderSessions();
        bhUpdateStats();
        bhShowToast('Đã hoàn tác', null);
      } else if (d2 && d2.error) {
        bhShowToast('Không hoàn tác được: ' + d2.error, null);
      }
    } catch(e) {}
  };
  bhShowToast('✓ Phiên #' + s.num + ' - Đã mua', 'success', undoFn);

  // Gửi server NGẦM với retry (3 lần)
  bhSendKtPhienWithRetry({
    action: 'kt_phien_mua',
    idPhien: sid,
    maNV: nv.ma,
    tenNV: nv.ten,
    spDaMua: items,
    spQuanTam: s.products,
    ghiChu: note
  }, s, 'bought');
}

// [v12-P1] Helper: gửi kết thúc phiên với retry tự động qua Supabase RPC
// Payload format giữ nguyên cho code cũ tương thích
// [v18.250] Phiên mở lúc mất mạng còn mã tạm 'temp_…' (không phải uuid) → máy chủ trả 400 mãi, hàng đợi gửi lại
//   vô hạn (log 21/12: ~150 lỗi/15 phút). Đổi mã tạm → mã thật theo idempotency_key; lúc kết phiên trực tiếp mà
//   máy chủ chưa có phiên thì mở bù với cùng mã chống trùng rồi kết.
const _BH_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function _bhIdThat(idPhien, moBu) {
  if (!idPhien || _BH_UUID.test(String(idPhien))) return idPhien;
  try {
    const { data } = await supa.from('phien_ban_hang').select('id').eq('idempotency_key', String(idPhien)).limit(1);
    if (data && data[0] && data[0].id) return data[0].id;
    if (moBu && SESSION) {
      const { data: d } = await supa.rpc('fn_bh_mo_phien', {
        p_ma_ch: SESSION.cuaHangMa, p_ma_nv: SESSION.vaiTro === 'CUA_HANG' ? null : SESSION.ma,
        p_ten_nv: SESSION.vaiTro === 'CUA_HANG' ? null : SESSION.ten,
        p_idempotency_key: String(idPhien), p_device_info: navigator.userAgent.substring(0, 200) });
      if (d && d.success && d.idPhien) return d.idPhien;
    }
  } catch (e) {}
  return null;
}
async function bhSendKtPhienWithRetry(payload, s, kind, retries) {
  retries = retries || 0;
  try {
    let data, error;
    if (!_BH_UUID.test(String(payload.idPhien || ''))) {
      const idThat = await _bhIdThat(payload.idPhien, true);
      if (!idThat) throw new Error('Phiên chưa tạo được trên máy chủ');
      if (s && s.idPhien === payload.idPhien) s.idPhien = idThat;
      payload.idPhien = idThat;
    }
    if (payload.action === 'kt_phien_mua') {
      ({ data, error } = await supa.rpc('fn_bh_kt_phien_mua', {
        p_phien_id: payload.idPhien,
        p_ma_nv: payload.maNV || '',
        p_ten_nv: payload.tenNV || '',
        p_sp_da_mua: payload.spDaMua || [],
        p_sp_quan_tam: payload.spQuanTam || [],
        p_ghi_chu: payload.ghiChu || '',
      }));
    } else if (payload.action === 'kt_phien_khong_mua') {
      ({ data, error } = await supa.rpc('fn_bh_kt_phien_khong_mua', {
        p_phien_id: payload.idPhien,
        p_ly_do: payload.lyDo || '',
        p_sp_quan_tam: payload.spQuanTam || [],
        p_ghi_chu: payload.ghiChu || '',
        p_ma_nv: payload.maNV || '',
        p_ten_nv: payload.tenNV || '',
      }));
    } else {
      throw new Error('Action không hỗ trợ: ' + payload.action);
    }
    if (error) throw error;
    if (data && data.success) return;
    throw new Error((data && data.error) || 'Lỗi không xác định');
  } catch(e) {
    const msg = (e && e.message) || '';
    // [V3] Trigger chặn kết phiên khi đang YC xóa → không retry, toast rõ ràng
    if (msg.includes('yêu cầu xóa') || msg.includes('yeu cau xoa') || msg.includes('P0001')) {
      bhShowToast(msg.replace(/^.*?:\s*/,''), null);
      // Mở khóa phiên trên UI để CH có thể hủy YC xóa hoặc chờ QLBH
      if (s) { s.syncing = false; bhRenderSessions(); }
      return;
    }
    console.error('[BH KT phiên] Lần ' + (retries+1) + ' thất bại:', e);
    if (retries < 3) {
      const delay = 2000 * Math.pow(2, retries);
      setTimeout(() => bhSendKtPhienWithRetry(payload, s, kind, retries + 1), delay);
    } else {
      bhQueueKtPhien(payload);
      bhShowToast('Không gửi được lên server. Đã lưu, sẽ gửi lại khi có mạng.', null);
    }
  }
}

// Queue local lưu các kt_phien chưa gửi được
function bhQueueKtPhien(payload) {
  try {
    const queue = JSON.parse(localStorage.getItem('bh_kt_queue') || '[]');
    queue.push({ payload, ts: Date.now() });
    localStorage.setItem('bh_kt_queue', JSON.stringify(queue));
  } catch(e) {}
}

// Resend queue khi tab visible / login
async function bhFlushKtQueue() {
  try {
    const queue = JSON.parse(localStorage.getItem('bh_kt_queue') || '[]');
    if (!queue.length) return;
    const remaining = [], boQua = [];
    for (const item of queue) {
      try {
        const p = item.payload;
        let data, error;
        // [v18.250] Mã tạm không tra được ra phiên thật → bỏ khỏi hàng đợi (lưu riêng để tra cứu), không gửi lại mãi
        if (!_BH_UUID.test(String(p.idPhien || ''))) {
          const idThat = await _bhIdThat(p.idPhien, false);
          if (!idThat) { boQua.push(Object.assign({ lyDo: 'Không tìm thấy phiên trên máy chủ' }, item)); continue; }
          p.idPhien = idThat;
        }
        if (p.action === 'kt_phien_mua') {
          ({ data, error } = await supa.rpc('fn_bh_kt_phien_mua', {
            p_phien_id: p.idPhien,
            p_ma_nv: p.maNV || '',
            p_ten_nv: p.tenNV || '',
            p_sp_da_mua: p.spDaMua || [],
            p_sp_quan_tam: p.spQuanTam || [],
            p_ghi_chu: p.ghiChu || '',
          }));
        } else if (p.action === 'kt_phien_khong_mua') {
          ({ data, error } = await supa.rpc('fn_bh_kt_phien_khong_mua', {
            p_phien_id: p.idPhien,
            p_ly_do: p.lyDo || '',
            p_sp_quan_tam: p.spQuanTam || [],
            p_ghi_chu: p.ghiChu || '',
            p_ma_nv: p.maNV || '',
            p_ten_nv: p.tenNV || '',
          }));
        }
        if (error) {
          // Lỗi dữ liệu (4xx có mã lỗi Postgres/PostgREST) → gửi lại cũng hỏng như cũ; chỉ giữ lỗi mạng
          if (error.code && error.code !== 'P0001') boQua.push(Object.assign({ lyDo: error.message || error.code }, item)); else remaining.push(item);
        } else if (!(data && data.success)) {
          const m = (data && data.error) || '';
          if (/đã kết thúc|không tìm thấy/i.test(m)) boQua.push(Object.assign({ lyDo: m }, item)); else remaining.push(item);
        }
      } catch(e) {
        remaining.push(item);
      }
    }
    localStorage.setItem('bh_kt_queue', JSON.stringify(remaining));
    if (boQua.length) {
      try { const cu = JSON.parse(localStorage.getItem('bh_kt_queue_bo') || '[]'); localStorage.setItem('bh_kt_queue_bo', JSON.stringify(cu.concat(boQua).slice(-50))); } catch(e) {}
      console.warn('[BH] Bỏ ' + boQua.length + ' phiên trong hàng đợi không gửi được (xem localStorage bh_kt_queue_bo)');
    }
    if (queue.length > remaining.length) {
      console.log('[BH] Đã flush ' + (queue.length - remaining.length) + ' phiên trong queue');
    }
  } catch(e) {}
}

// ═══════════════════════════════════════════════════════════════════
// [v11.2 BH-09] MODAL: CHƯA MUA — Bỏ "Chỉ xem tham khảo", đổi text, ghi chú bắt buộc
// ═══════════════════════════════════════════════════════════════════
async function bhOpenNotBoughtModal(sid) {
  BH.currentSessionId = sid;
  const s = BH.sessions.find(x => x.idPhien === sid);
  if (!s) return;
  BH.tempReason = null;
  // [v11.7 BH-3] Pre-fill NV nếu phiên đã có (từ đầu phiên)
  BH.tempNotBoughtNV = s.nv ? { ma: s.nv.ma, ten: s.nv.ten } : null;
  document.getElementById('bh-md-notbought-sub').textContent = 'Phiên #' + s.num;
  const nvInp = document.getElementById('bh-notbought-nv-input');
  const nvInfo = document.getElementById('bh-notbought-nv-info');
  if (BH.tempNotBoughtNV) {
    nvInp.value = BH.tempNotBoughtNV.ma;
    nvInfo.innerHTML = bhNvDaChon(BH.tempNotBoughtNV.ten);
  } else {
    nvInp.value = '';
    nvInfo.innerHTML = BH_NV_CHUA;
  }
  document.getElementById('bh-notbought-note').value = '';
  [...document.querySelectorAll('.bh-reason-item')].forEach(r => r.classList.remove('selected'));
  bhUpdateNotBoughtConfirmBtn();
  bhOpenModal('notbought');
  bhLoadAllNV().then(() => { if (document.activeElement === nvInp) bhRenderNotBoughtNvSuggest(); });

  // NV input handler
  nvInp.oninput = bhRenderNotBoughtNvSuggest;
  nvInp.onfocus = bhRenderNotBoughtNvSuggest;
  nvInp.onblur = function() { setTimeout(() => {
    const sg = document.getElementById('bh-notbought-nv-sug');
    if (sg) sg.style.display = 'none';
  }, 250); };
}
// [v11.7 BH-3] Render suggest cho input NV ở Chưa mua
function bhRenderNotBoughtNvSuggest() {
  _bhRenderNvSuggestGeneric('notbought', 'bhSelectNvNotBought');
}
function bhSelectNvNotBought(ma, ten) {
  BH.tempNotBoughtNV = { ma, ten };
  document.getElementById('bh-notbought-nv-input').value = ma;
  document.getElementById('bh-notbought-nv-info').innerHTML =
    bhNvDaChon(ten);
  document.getElementById('bh-notbought-nv-sug').style.display = 'none';
  bhUpdateNotBoughtConfirmBtn();
}

function bhPickReason(el, reason) {
  [...document.querySelectorAll('.bh-reason-item')].forEach(r => r.classList.remove('selected'));
  el.classList.add('selected');
  BH.tempReason = reason;
  bhUpdateNotBoughtConfirmBtn();
}

function bhUpdateNotBoughtConfirmBtn() {
  // [v11.7 perf] Debounce 80ms để không gọi mỗi keystroke gây render-thrash
  if (BH._notBoughtBtnTimer) clearTimeout(BH._notBoughtBtnTimer);
  BH._notBoughtBtnTimer = setTimeout(() => {
    const btn = document.getElementById('bh-notbought-btn');
    if (!btn) return;
    const note = document.getElementById('bh-notbought-note').value.trim();
    const ok = !!BH.tempNotBoughtNV && !!BH.tempReason && note.length > 0;
    btn.disabled = !ok;
  }, 80);
}

async function bhNotboughtConfirm() {
  // [v11.7 BH-3] Validate NV
  if (!BH.tempNotBoughtNV) {
    bhShowToast('Vui lòng nhập mã nhân viên', null);
    return;
  }
  if (!BH.tempReason) {
    bhShowToast('Vui lòng chọn lý do', null);
    return;
  }
  const note = document.getElementById('bh-notbought-note').value.trim();
  if (!note) {
    bhShowToast('Vui lòng nhập ghi chú', null);
    return;
  }
  const s = BH.sessions.find(x => x.idPhien === BH.currentSessionId);
  if (!s) return;

  if (s.syncing || String(s.idPhien).startsWith('temp_')) {
    bhShowToast('Phiên đang đồng bộ, vui lòng đợi...', null);
    return;
  }
  if (s.status !== 'selling') {
    bhShowToast('Phiên này đã kết thúc trước đó.', null);
    bhCloseModal('notbought');
    return;
  }

  // [v11.7+ fix] Finalize UI NGAY - không đợi server
  const sid = s.idPhien;
  const reason = BH.tempReason;
  const nv = { ma: BH.tempNotBoughtNV.ma, ten: BH.tempNotBoughtNV.ten };

  s.status = 'finished';
  BH.statsToday.notBought++;
  bhRenderSessions();
  bhUpdateStats();
  bhCloseModal('notbought');
  bhPlayBeep(587, 700);
  bhVibrate(30);

  const undoFn = async () => {
    try {
      const { data: d2, error } = await supa.rpc('fn_bh_hoan_tac_phien', { p_phien_id: sid });
      if (!error && d2 && d2.success) {
        s.status = 'selling';
        BH.statsToday.notBought--;
        bhRenderSessions();
        bhUpdateStats();
        bhShowToast('Đã hoàn tác', null);
      } else if (d2 && d2.error) {
        bhShowToast('Không hoàn tác được: ' + d2.error, null);
      }
    } catch(e){}
  };
  bhShowToast('Phiên #' + s.num + ' - ' + reason.slice(0, 30), null, undoFn);

  // Gửi server NGẦM với retry
  bhSendKtPhienWithRetry({
    action: 'kt_phien_khong_mua',
    idPhien: sid,
    lyDo: reason,
    spQuanTam: s.products,
    ghiChu: note,
    maNV: nv.ma,
    tenNV: nv.ten,
  }, s, 'notbought');
}

// ═══════════════════════════════════════════════════════════════════
// [v19.5] VIEW QUẢN LÝ — khung quản trị (.nsq-*): máy tính là bảng, điện thoại là dòng, cùng một HTML.
//   LIVE · Lịch sử · Dashboard · Xếp hạng. Danh sách vẽ TẠI CHỖ (_bhGhepDong): không nháy, không mất vị trí cuộn.
// ═══════════════════════════════════════════════════════════════════
const BH_LAU_GIAY = 900;      // phiên mở quá 15 phút → nhắc "Đang lâu"
const BH_LS_MOI_LAN = 50;     // Lịch sử: số dòng mỗi lần hiện thêm
const BH_DB_DONG = 12;        // Dashboard: số dòng đầu của bảng cửa hàng / xếp hạng
const BH_DB_THANH = 8;        // Dashboard: số thanh đầu của lý do / sản phẩm

function _bhSo(n) { return Number(n || 0).toLocaleString('vi-VN'); }
function _bhKv(kv) { return String(kv || '').replace(/^khu vực\s+/i, ''); }
function _bhThu(ngay) { return ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][new Date(ngay + 'T00:00:00').getDay()] || ''; }
function _bhNgayGon(ngay) { return ngay ? ngay.slice(8, 10) + '/' + ngay.slice(5, 7) : ''; }
function _bhCongNgay(ngay, n) { const d = new Date(ngay + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function _bhTyLe(mua, chua) { return mua + chua > 0 ? Math.round(mua / (mua + chua) * 100) : null; }
function _bhQlLaQuanLy() { const v = String(SESSION && SESSION.vaiTro || ''); return v === 'ADMIN' || v.startsWith('QLBH'); }
// Dòng "MÃ_TC (x2)" → { ma, ten, sl }
function _bhSpMua(dong) {
  const m = String(dong || '').match(/\(x\s*(\d+)\)\s*$/i);
  const ma = String(dong || '').replace(/\s*\(x\s*\d+\)\s*$/i, '').trim();
  const i = BH.spIndex && BH.spIndex.byMaThamChieu[ma.toLowerCase()];
  const sp = i != null ? BH.spList[i] : (BH.spCache && BH.spCache[ma]);
  return { ma, ten: sp ? sp.ten : ma, sl: m ? parseInt(m[1], 10) : 1 };
}
// Một dòng bảng phien_ban_hang → dạng dùng trên màn (một nguồn cho LIVE, Lịch sử, chi tiết)
function _bhChuanPhien(r, dangMo) {
  const gio = ts => { const d = ts ? new Date(ts) : null; return d && !isNaN(d) ? bhPad(d.getHours()) + ':' + bhPad(d.getMinutes()) : ''; };
  const dong = t => t ? String(t).split('\n').filter(Boolean) : [];
  const phut = parseFloat(r.thoi_luong_phut) || 0, giay = Math.round(phut * 60);
  const batDau = new Date(r.gio_mo).getTime();
  return {
    idPhien: r.id, maCH: r.ma_ch, tenCH: r.ten_ch_snapshot || r.ma_ch, khuVuc: r.khu_vuc || '',
    maNV: r.ma_nv, tenNV: r.ten_nv_snapshot,
    gioBD: gio(r.gio_mo), gioKT: gio(r.gio_dong), ngay: r.ngay, stt: r.stt_trong_ngay, sttToanCuc: r.stt_toan_cuc,
    phut, thoiLuong: giay ? bhPad(Math.floor(giay / 60)) + ':' + bhPad(giay % 60) : '',
    trangThai: dangMo ? 'Đang bán' : r.ket_qua === 'CHUA_MUA' ? 'Chưa mua' : r.ket_qua === 'TU_DONG' ? 'Tự đóng' : r.ket_qua === 'ADMIN_DONG' ? 'Admin đã đóng' : 'Đã mua',
    lyDo: r.ly_do_khong_mua, tongGiaTri: r.tong_gia_tri, ghiChu: r.ghi_chu,
    spQuanTam: dong(r.sp_quan_tam_text), spDaMua: dong(r.sp_da_mua_text),
    yeuCauXoa: r.yeu_cau_xoa ? { co: true, lyDo: r.ly_do_xoa, maNguoi: r.nguoi_yeu_cau_xoa, ts: r.thoi_gian_yeu_cau_xoa } : null,
    _gioMoIso: r.gio_mo, batDau: isNaN(batDau) ? Date.now() : batDau,   // giờ mở đủ giây cho đồng hồ
  };
}
function _bhCoYc(p) { return !!(p.yeuCauXoa && p.yeuCauXoa.co); }
function _bhLau(p) { return !_bhCoYc(p) && Date.now() - p.batDau >= BH_LAU_GIAY * 1000; }
const _BH_LS_CHUA = { 'Chưa mua': 1, 'Tự đóng': 1, 'Admin đã đóng': 1 };
function _bhNhanKq(p) {
  const t = _bhCoYc(p) ? 'Yêu cầu xóa' : p.trangThai;
  const c = { 'Đã mua': ' dat', 'Chưa mua': ' mo', 'Tự đóng': ' cho', 'Admin đã đóng': ' cho', 'Yêu cầu xóa': ' loi' }[t] || '';
  return '<em class="nsh-nhan-tt' + c + '">' + (t === 'Admin đã đóng' ? 'Quản lý đóng' : t) + '</em>';
}
// Ô sản phẩm trong bảng: tên đầu + "+N" (đủ danh sách nằm ở ngăn chi tiết)
function _bhOSp(ten) {
  if (!ten.length) return '<span class="nsb-chua">Chưa ghi sản phẩm</span>';
  return '<span>' + bhEscHtml(ten[0]) + (ten.length > 1 ? ' <em class="nsb-con" title="' + bhEscHtml(ten.slice(1).join(', ')) + '">+' + (ten.length - 1) + '</em>' : '') + '</span>';
}
function _bhOCh(p, dauDt, cuoiDt) {
  return '<div class="nsq-ten nsb-c-ch"><b>' + bhEscHtml(p.tenCH) + '</b><span>' + (dauDt ? '<i class="nsb-dt">' + dauDt + ' · </i>' : '') + bhEscHtml(p.maCH) + (p.khuVuc ? ' · ' + bhEscHtml(_bhKv(p.khuVuc)) : '') + (cuoiDt ? '<i class="nsb-dt"> · ' + cuoiDt + '</i>' : '') + '</span></div>';
}
function _bhONv(p) {
  return '<div class="nsq-ten nsb-c-nv' + (p.tenNV || p.maNV ? '' : ' rong') + '">' + (p.tenNV || p.maNV ? '<span class="t">' + bhEscHtml(p.tenNV || p.maNV) + '</span><span class="nsq-phu">' + bhEscHtml(p.maNV || '') + '</span>' : '<span class="nsb-chua">Chưa chọn nhân viên</span>') + '</div>';
}
// Đầu cột bấm được để sắp xếp. cot: [nhãn, khóa | '', lớp]
function _bhDauCot(cot, dang, ham) {
  const [k0, huong] = String(dang || '').split(/_(?=asc$|desc$)/);
  return '<div class="nsq-dau">' + cot.map(([nhan, k, lop]) => {
    if (!k) return '<span class="' + (lop || '') + '">' + nhan + '</span>';
    const on = k === k0;
    return '<button type="button" class="nsb-sap ' + (lop || '') + (on ? ' on' : '') + '" onclick="' + ham + '(\'' + k + '\')" title="Bấm để sắp xếp"><span>' + nhan + '</span>' + nsIc(on ? (huong === 'asc' ? 'len' : 'xuong') : 'sapXep') + '</button>';
  }).join('') + '</div>';
}
// Vẽ danh sách TẠI CHỖ. ds: [{ k: khóa, cls, attr, html }] — dòng giống hệt thì giữ nguyên, khác thì thay đúng dòng đó.
function _bhGhepDong(khung, ds) {
  const con = new Map(ds.map(d => [String(d.k), d])), cu = new Map();
  Array.from(khung.children).forEach(e => { if (con.has(e.dataset.k)) cu.set(e.dataset.k, e); else e.remove(); });
  let truoc = null;
  ds.forEach(d => {
    const ky = d.cls + '|' + (d.attr || '') + '|' + d.html;
    let e = cu.get(String(d.k));
    if (!e || e._ky !== ky) {
      const t = document.createElement('div');
      t.innerHTML = '<div class="' + d.cls + '" data-k="' + bhEscHtml(d.k) + '" ' + (d.attr || '') + '>' + d.html + '</div>';
      const m = t.firstChild; m._ky = ky;
      if (e) e.replaceWith(m);
      e = m;
    }
    const sau = truoc ? truoc.nextSibling : khung.firstChild;
    if (sau !== e) khung.insertBefore(e, sau);
    truoc = e;
  });
}
function _bhDatHtml(el, html) { if (el && el._ky !== html) { el.innerHTML = html; el._ky = html; } }
function _bhDatChu(id, chu) { const e = document.getElementById(id); if (e && e.textContent !== String(chu)) e.textContent = chu; }

function bhInitViewQLBH() {
  if (typeof CH_LIST !== 'undefined' && CH_LIST && CH_LIST.length) {
    const sel = document.getElementById('bh-ql-kv');
    const kvSet = new Set();
    CH_LIST.forEach(c => { if (c.khuVuc) kvSet.add(c.khuVuc); });
    const current = sel.value;
    sel.innerHTML = '<option value="">Tất cả khu vực</option>' + [...kvSet].sort().map(kv => `<option value="${bhEscHtml(kv)}">${bhEscHtml(kv)}</option>`).join('');
    if (current) sel.value = current;
  }
  BH.qlLocLive = 'live';
  BH.qlStatusFilter = 'all';
  BH.qlSapLive = BH.qlSapLive || 'bd_desc';
  _bhQlDatKhoang('homnay');
  bhQlSwitchTab('live', true);

  // Tự làm mới mỗi 30 giây (LIVE, Lịch sử) — một nhịp duy nhất, xem bhStartRealtimeSubQL
  if (BH.qlAutoRefresh) { clearInterval(BH.qlAutoRefresh); BH.qlAutoRefresh = null; }
  bhStartRealtimeSubQL();

  ['live', 'history'].forEach(t => { const el = document.getElementById('bh-ql-content-' + t); if (el && !el.innerHTML.trim()) el.innerHTML = bhTrong('Đang tải...'); });
  bhQlReload();
}

function bhQlSwitchTab(tab, noReload) {
  BH.qlTab = tab;
  const vu = document.getElementById('bh-view-qlbh'); if (vu) vu.dataset.tab = tab;   // css ẩn ô lọc không dùng ở từng tab
  ['live', 'history', 'dashboard', 'bxh'].forEach(t => {
    const btn = document.getElementById('bh-ql-tab-' + t);
    const content = document.getElementById('bh-ql-content-' + t);
    if (btn) btn.classList.toggle('active', t === tab);
    if (content) content.style.display = (t === tab) ? '' : 'none';
  });
  _bhQlSoLieu();
  BH.qlFilterQ = document.getElementById('bh-ql-q').value.trim();
  if (tab === 'history') bhQlRenderHistory(); else if (tab === 'bxh') bxhVeQl();   // có sẵn trong máy thì hiện ngay
  if (!noReload) bhQlReload();
}

// ─── KỲ XEM ───
function _bhKhoang(ky) {
  const hn = nsHomNayVN();
  if (ky === 'homqua') { const q = _bhCongNgay(hn, -1); return [q, q]; }
  if (ky === '7ngay') return [_bhCongNgay(hn, -6), hn];
  if (ky === '30ngay') return [_bhCongNgay(hn, -29), hn];
  if (ky === 'thangnay') return [hn.slice(0, 8) + '01', hn];
  if (ky === 'thangtruoc') { const c = _bhCongNgay(hn.slice(0, 8) + '01', -1); return [c.slice(0, 8) + '01', c]; }
  return [hn, hn];
}
function _bhQlDatKhoang(ky, tu, den) {
  if (ky !== 'tuy') [tu, den] = _bhKhoang(ky);
  const o = id => document.getElementById(id);
  if (o('bh-ql-ky').value !== ky) o('bh-ql-ky').value = ky;
  if (tu != null && o('bh-ql-tu').value !== tu) o('bh-ql-tu').value = tu;
  if (den != null && o('bh-ql-den').value !== den) o('bh-ql-den').value = den;
  o('bh-view-qlbh').dataset.ky = ky;
  BH.qlFilterTuNgay = o('bh-ql-tu').value;
  BH.qlFilterDenNgay = o('bh-ql-den').value;
  BH.qlHien = BH_LS_MOI_LAN;
}
function bhQlDatKy(ky) { _bhQlDatKhoang(ky); if (ky !== 'tuy') bhQlReload(); }
function bhQlDoiNgay() {
  const tu = document.getElementById('bh-ql-tu').value, den = document.getElementById('bh-ql-den').value;
  if (tu && den && tu > den) { bhShowToast('Từ ngày đang sau đến ngày', null); return; }
  const ky = ['homnay', 'homqua', '7ngay', '30ngay', 'thangnay', 'thangtruoc'].find(k => { const [a, b] = _bhKhoang(k); return a === tu && b === den; });
  _bhQlDatKhoang(ky || 'tuy', tu, den);
  bhQlReload();
}

function bhQlDebouncedReload() {
  clearTimeout(BH.qlReloadTimer);
  BH.qlReloadTimer = setTimeout(() => {   // lọc ngay trong máy, không gọi máy chủ mỗi lần gõ
    BH.qlFilterQ = document.getElementById('bh-ql-q').value.trim();
    BH.qlHien = BH_LS_MOI_LAN;
    bhQlRenderHistory();
    bhQlRenderLive();
    bxhVeQl();
  }, 80);
}
function _bhQlKhop(p) {
  const q = BH.qlFilterQ || '';
  return !q || [p.tenCH, p.maCH, p.tenNV, p.maNV, '#' + p.stt].concat((p.spQuanTam || []).map(bhTenSP), (p.spDaMua || []).map(d => { const s = _bhSpMua(d); return s.ten + ' ' + s.ma; })).join(' ').nsCo(q);
}

// ─── LIVE ───
function bhQlSapLive(k) {
  const d = BH.qlSapLive || 'bd_desc', macDinh = k === 'bd' ? 'desc' : 'asc';
  BH.qlSapLive = d.startsWith(k + '_') ? k + (d.endsWith('_asc') ? '_desc' : '_asc') : k + '_' + macDinh;
  bhQlRenderLive();
}
function bhQlRenderLive() {
  const liveEl = document.getElementById('bh-ql-content-live');
  if (!liveEl || !BH.qlDaTai) return;
  const loc = BH.qlLocLive || 'live', tatCa = BH.qlLastLive || [];
  // [v18.111] 'Đang bán' KHÔNG gồm phiên đang yêu cầu xóa (2 nhóm tách riêng)
  const live = tatCa.filter(p => (loc === 'yc' ? _bhCoYc(p) : loc === 'lau' ? _bhLau(p) : !_bhCoYc(p)) && _bhQlKhop(p));
  const [k, huong] = (BH.qlSapLive || 'bd_desc').split('_'), chieu = huong === 'asc' ? 1 : -1;
  const chu = { ch: p => p.tenCH, nv: p => p.tenNV || 'zzz' }[k];
  live.sort((a, b) => chieu * (chu ? chu(a).localeCompare(chu(b), 'vi') : k === 'stt' ? (a.stt || 0) - (b.stt || 0) : a.batDau - b.batDau) || b.batDau - a.batDau);
  _bhDatChu('bh-ql-count-live', tatCa.filter(p => !_bhCoYc(p)).length);
  if (BH.qlTab === 'live') _bhDatHtml(document.getElementById('bh-ql-dem'), '<b>' + _bhSo(live.length) + '</b> phiên' + (BH.qlLuc ? ' · cập nhật ' + BH.qlLuc : ''));
  if (!live.length) {
    _bhDatHtml(liveEl, bhTrong(BH.qlFilterQ ? 'Không tìm thấy phiên nào khớp' : loc === 'yc' ? 'Không có yêu cầu xóa nào' : loc === 'lau' ? 'Không có phiên nào quá 15 phút' : 'Hiện không có phiên nào đang mở'));
    bhQlUpdateBulkBar(tatCa);
    return;
  }
  if (!document.getElementById('bh-ql-ds-live')) _bhDatHtml(liveEl, '<div class="nsq-ds nsb-ds nsb-ds-live"><div id="bh-ql-dau-live"></div><div id="bh-ql-ds-live"></div></div>');
  const ql = _bhQlLaQuanLy();
  _bhDatHtml(document.getElementById('bh-ql-dau-live'), _bhDauCot([['Phiên', 'stt', 'giua'], ['Cửa hàng', 'ch'], ['Nhân viên', 'nv'], ['Sản phẩm khách quan tâm', ''], ['Bắt đầu', 'bd', 'giua'], ['Đã trôi qua', '', 'giua'], ['Trạng thái', '', 'giua'], [ql ? 'Việc' : '', '', 'phai']], BH.qlSapLive, 'bhQlSapLive'));
  _bhGhepDong(document.getElementById('bh-ql-ds-live'), live.map(p => {
    const yc = _bhCoYc(p), id = bhEscHtml(p.idPhien);
    return {
      k: p.idPhien, cls: 'nsq-dong nsb-d' + (yc ? ' yc' : ''),
      attr: `role="button" tabindex="0" data-start="${p.batDau}" onclick="bhQlOpenDetail('${id}')" onkeydown="if(event.key==='Enter'&&event.target===this)this.click()"`,
      html: `<span class="giua nsb-c-so nsq-so">#${p.stt || '–'}</span>${_bhOCh(p, '#' + (p.stt || '–'), p.gioBD)}${_bhONv(p)}
        <div class="nsb-c-sp${p.spQuanTam.length ? '' : ' rong'}">${_bhOSp(p.spQuanTam.map(bhTenSP))}</div>
        <span class="giua nsb-c-bd nsq-so">${p.gioBD}</span><b class="giua nsb-c-tg" data-dh></b><span class="giua nsb-c-tt">${yc ? _bhNhanKq(p) : '<em class="nsh-nhan-tt" data-tt>Đang bán</em>'}</span>
        <div class="nsq-viec">${!ql ? nsIc('toi') : yc ? `<button type="button" class="nsq-nut do" onclick="bhQlViec(event,'${id}','xoa')">Xóa phiên</button>` : `<button type="button" class="nsq-nut" onclick="bhQlViec(event,'${id}','dong')" aria-label="Đóng phiên">Đóng<span class="nsb-rong"> phiên</span></button><button type="button" class="nsq-nut hinh do" onclick="bhQlViec(event,'${id}','xoa')" title="Xóa phiên" aria-label="Xóa phiên">${nsIc('rac')}</button>`}</div>`
    };
  }));
  bhQlTick();
  bhQlUpdateBulkBar(tatCa);
}
// Đồng hồ chạy giây: chỉ đổi chữ trong ô, không vẽ lại dòng
function bhQlTick() {
  const nay = Date.now();
  if (BH.qlTab === 'live') {
    document.querySelectorAll('#bh-ql-ds-live > .nsq-dong').forEach(e => {
      const giay = Math.max(0, Math.floor((nay - Number(e.dataset.start)) / 1000)), o = e.querySelector('[data-dh]'), tt = e.querySelector('[data-tt]');
      if (o) o.textContent = bhFormatTimeShort(giay);
      const lau = giay >= BH_LAU_GIAY;
      if (e.classList.contains('lau') !== lau) e.classList.toggle('lau', lau);
      if (tt && tt.classList.contains('cho') !== lau) { tt.classList.toggle('cho', lau); tt.textContent = lau ? 'Đang lâu' : 'Đang bán'; }
    });
    if (BH.qlDaTai) _bhDatChu('bh-ql-stat-lau', _bhSo((BH.qlLastLive || []).filter(_bhLau).length));
  }
  const d = document.getElementById('bh-ct-dongho');
  if (d) d.textContent = bhFormatTimeShort(Math.max(0, Math.floor((nay - Number(d.dataset.start)) / 1000)));
}
setInterval(() => { if (currentPage === 'banhang' && !document.hidden) bhQlTick(); }, 1000);

// [v11.8] Thanh báo cửa hàng yêu cầu xóa phiên + nút xóa hàng loạt (v18.107: nêu TÊN cửa hàng)
function bhQlUpdateBulkBar(live) {
  const bar = document.getElementById('bh-ql-bulk-bar');
  if (!bar) return;
  const yc = live.filter(_bhCoYc);
  bar.classList.toggle('show', !!yc.length);
  if (!yc.length) return;
  const dem = {};
  yc.forEach(p => { (dem[p.maCH] = dem[p.maCH] || { ten: p.tenCH || p.maCH, n: 0 }).n++; });
  const ds = Object.values(dem), ten = ds.slice(0, 3).map(c => bhEscHtml(c.ten) + (c.n > 1 ? ' (' + c.n + ')' : '')).join(', ');
  _bhDatHtml(document.getElementById('bh-ql-bulk-text'), '<b>' + _bhSo(yc.length) + ' phiên</b> cửa hàng yêu cầu xóa<span class="nsb-mt">: ' + ten + (ds.length > 3 ? ' và ' + (ds.length - 3) + ' cửa hàng khác' : '') + '</span>');
}

// [v11.8] Xóa hàng loạt phiên đã yêu cầu (theo khu vực được phép)
async function bhQlXoaHangLoat() {
  const yc = (BH.qlLastLive || []).filter(_bhCoYc);
  if (!yc.length) { bhShowToast('Không có yêu cầu xóa nào', null); return; }
  if (!await appConfirm(`Xóa toàn bộ ${yc.length} phiên đã yêu cầu? Hành động không thể hoàn tác.`, { title: 'Xóa hàng loạt', okLabel: 'Xóa tất cả', danger: true })) return;
  if (!await appConfirm(`Xác nhận lần cuối: xóa hẳn ${yc.length} phiên?`, { title: 'Xác nhận lần cuối', okLabel: 'Tôi đồng ý', danger: true })) return;
  const idList = yc.map(p => p.idPhien);
  _bhQlGoPhien(idList);
  bhShowToast('Đang xóa ' + yc.length + ' phiên...', 'success');
  try {
    const { data: d, error } = await supa.rpc('fn_bh_xoa_hang_loat', { p_ma_nguoi_xoa: SESSION.ma, p_ids: idList });   // [FIX BH-1] truyền danh sách ID cụ thể
    if (!error && d && d.success) { bhShowToast('Đã xóa ' + d.deleted + ' phiên', 'success'); return; }
    bhShowToast((d && d.error) || (error && error.message) || 'Lỗi xóa', null);
  } catch (e) { bhShowToast('Mất kết nối', null); }
  bhQlReload();   // chưa xóa được → lấy lại danh sách thật
}
// Gỡ ngay các phiên khỏi danh sách trong máy rồi vẽ lại tại chỗ
function _bhQlGoPhien(ids) {
  const bo = p => !ids.includes(p.idPhien);
  BH.sessions = BH.sessions.filter(bo);
  ['qlLastLive', 'qlLastFinished', 'qlFinNay'].forEach(k => { BH[k] = (BH[k] || []).filter(bo); });
  _bhQlSoLieu();
  bhQlRenderLive();
  bhQlRenderHistory();
}

async function bhQlReload() {
  BH.qlFilterKV = document.getElementById('bh-ql-kv').value;
  BH.qlFilterQ = document.getElementById('bh-ql-q').value.trim();
  return BH.qlTab === 'dashboard' ? bhQlLoadDashboard() : BH.qlTab === 'bxh' ? bxhLoad(true) : bhQlLoadPhien();   // false = chưa tải được
}
// Nút Tải lại trên băng đầu trang
async function bhQlTaiLai() { if (await bhQlReload() !== false) bhShowToast('Đã cập nhật', 'success'); }

// Bấm ô số liệu để lọc. Ở LIVE: 'Đã mua' / 'Chưa mua' mở Lịch sử hôm nay.
function bhQlSetStatusFilter(filter) {
  if (BH.qlTab === 'live' && !['live', 'lau', 'yc'].includes(filter)) {
    BH.qlStatusFilter = filter;
    _bhQlDatKhoang('homnay');
    bhQlSwitchTab('history');
    return;
  }
  if (BH.qlTab === 'live') BH.qlLocLive = filter; else BH.qlStatusFilter = filter;
  BH.qlHien = BH_LS_MOI_LAN;
  _bhQlSoLieu();
  bhQlRenderLive();
  bhQlRenderHistory();
}
function bhQlSetSort(sortBy) {
  BH.qlSort = sortBy;
  BH.qlHien = BH_LS_MOI_LAN;
  const s = document.getElementById('bh-ql-sort'); if (s && s.value !== sortBy) s.value = sortBy;
  bhQlRenderHistory();
}
function bhQlSapLs(k) {
  const d = BH.qlSort || 'time_desc', macDinh = k === 'time' || k === 'dur' ? 'desc' : 'asc';
  bhQlSetSort(d.startsWith(k + '_') ? k + (d.endsWith('_asc') ? '_desc' : '_asc') : k + '_' + macDinh);
}
// Phiên đang mở nằm trong kỳ đang xem (kỳ đã qua thì không có)
function _bhQlLiveTrongKy() {
  return (BH.qlLastLive || []).filter(p => (!BH.qlFilterTuNgay || p.ngay >= BH.qlFilterTuNgay) && (!BH.qlFilterDenNgay || p.ngay <= BH.qlFilterDenNgay));
}
// Dải số liệu + số trên tab (LIVE: hôm nay · Lịch sử: theo kỳ). "Tất cả phiên" = đúng tổng số dòng của bảng.
function _bhQlSoLieu() {
  const laLive = BH.qlTab === 'live', on = laLive ? (BH.qlLocLive || 'live') : (BH.qlStatusFilter || 'all');
  ['all', 'live', 'lau', 'bought', 'notbought', 'yc'].forEach(f => { const c = document.getElementById('bh-ql-stat-card-' + f); if (c) c.classList.toggle('on', f === on); });
  document.getElementById('bh-view-qlbh').dataset.loc = on;
  if (!BH.qlDaTai) return;
  const live = laLive ? (BH.qlLastLive || []) : _bhQlLiveTrongKy(), fin = (laLive ? BH.qlFinNay : BH.qlLastFinished) || [];
  const yc = live.filter(_bhCoYc).length, mua = fin.filter(p => p.trangThai === 'Đã mua').length, chua = fin.length - mua, tl = _bhTyLe(mua, chua);
  _bhDatChu('bh-ql-stat-live', _bhSo(live.length - yc));
  _bhDatChu('bh-ql-stat-yc', _bhSo(yc));
  _bhDatChu('bh-ql-stat-bought', _bhSo(mua));
  _bhDatChu('bh-ql-stat-notbought', _bhSo(chua));
  _bhDatChu('bh-ql-stat-all', _bhSo(live.length + fin.length));
  _bhDatChu('bh-ql-stat-rate', tl == null ? '–' : tl + '%');
  document.getElementById('bh-ql-stat-card-yc').classList.toggle('has-yc', yc > 0);
  const soNgay = laLive ? 1 : _bhQlSoNgay(fin), so = { bought: mua, notbought: chua, all: live.length + fin.length };
  Object.keys(so).forEach(k => nsDatTb(document.getElementById('bh-ql-stat-' + k), soNgay > 1 ? so[k] : null, soNgay));   // kỳ 1 ngày thì bỏ dòng TB/ngày
}

// Lấy phiên theo kỳ + khu vực được xem, đủ mọi trang (1.000 dòng/trang; trang đầu rồi 4 trang một lượt)
async function _bhLayPhien(cot, { tu, den, trangThai }) {
  const kvDuocXem = SESSION && SESSION.vaiTro !== 'ADMIN' && SESSION.bhKVList && SESSION.bhKVList.length ? SESSION.bhKVList : null;   // ADMIN xem toàn hệ thống
  const TRANG = 1000, TOI_DA = 200000;
  const lay = async tuDong => {
    let q = supa.from('phien_ban_hang').select(cot).order('gio_mo', { ascending: false }).order('id').range(tuDong, tuDong + TRANG - 1);
    if (trangThai) q = q.eq('trang_thai', trangThai);
    if (tu) q = q.gte('ngay', tu);
    if (den) q = q.lte('ngay', den);
    if (BH.qlFilterKV) q = q.eq('khu_vuc', BH.qlFilterKV);
    else if (kvDuocXem) q = q.in('khu_vuc', kvDuocXem);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  };
  const ds = await lay(0);
  let con = ds.length === TRANG;
  for (let i = 1; con && i * TRANG < TOI_DA; i += 4) {
    const lo = await Promise.all([0, 1, 2, 3].map(k => lay((i + k) * TRANG)));
    lo.forEach(x => ds.push(...x));
    con = lo.every(x => x.length === TRANG);
  }
  return ds;
}

async function bhQlLoadPhien(opts) {
  const im = !!(opts && opts.im), laLive = BH.qlTab === 'live', lan = BH.qlLan = (BH.qlLan || 0) + 1;
  const hn = nsHomNayVN(), tu = laLive ? hn : BH.qlFilterTuNgay, den = laLive ? hn : BH.qlFilterDenNgay;
  const khoa = [tu, den, BH.qlFilterKV || ''].join('|'), o = document.getElementById('bh-ql-content-history');
  o.classList.toggle('dang-tai', !laLive && BH.qlKhoa !== khoa);   // đổi kỳ/khu vực: làm mờ số cũ tới khi có số mới
  try {
    // [v12] Tự đóng phiên quá 60 phút (máy chủ xử lý)
    try { await supa.rpc('fn_bh_auto_close_phien'); } catch (e) {}
    const layLive = _bhLayPhien('id, ma_ch, ten_ch_snapshot, khu_vuc, ma_nv, ten_nv_snapshot, gio_mo, ngay, stt_trong_ngay, stt_toan_cuc, sp_quan_tam_text, yeu_cau_xoa, ly_do_xoa, nguoi_yeu_cau_xoa, thoi_gian_yeu_cau_xoa', { trangThai: 'DANG_MO' });
    const layXong = tuNgay => _bhLayPhien('id, ma_ch, ten_ch_snapshot, khu_vuc, ma_nv, ten_nv_snapshot, gio_mo, gio_dong, ngay, stt_trong_ngay, stt_toan_cuc, ket_qua, ly_do_khong_mua, tong_gia_tri, thoi_luong_phut, sp_quan_tam_text, sp_da_mua_text, ghi_chu', { trangThai: 'DA_DONG', tu: tuNgay, den }).then(ds => ds.map(r => _bhChuanPhien(r)));
    // Nhịp tự làm mới của kỳ dài: chỉ lấy lại HÔM NAY, ngày cũ giữ trong máy; kỳ đã qua thì khỏi lấy
    const coSan = im && !laLive && BH.qlKhoa === khoa, cu = BH.qlLastFinished || [];
    const layFin = coSan && den && den < hn ? Promise.resolve(cu)
      : coSan && tu !== hn ? layXong(hn).then(ds => ds.concat(cu.filter(p => p.ngay < hn)))
      : layXong(tu);
    const [live, fin] = await Promise.all([layLive, layFin]);
    if (lan !== BH.qlLan) return;   // đã có lượt tải mới hơn
    BH.qlLastLive = live.map(r => _bhChuanPhien(r, true));
    if (laLive) BH.qlFinNay = fin; else { BH.qlLastFinished = fin; BH.qlKhoa = khoa; }
    if (laLive && BH.qlFilterTuNgay === hn && BH.qlFilterDenNgay === hn) { BH.qlLastFinished = fin; BH.qlKhoa = khoa; }
    const d = new Date(); BH.qlLuc = bhPad(d.getHours()) + ':' + bhPad(d.getMinutes());
    BH.qlDaTai = true;
    o.classList.remove('dang-tai');
    _bhQlSoLieu();
    bhQlRenderLive();
    bhQlRenderHistory();
  } catch (e) {
    console.error('[BH QL] Load lỗi:', e);
    if (lan !== BH.qlLan) return;
    o.classList.remove('dang-tai');
    if (BH.qlDaTai) { if (!im) bhShowToast('Chưa cập nhật được, đang giữ số liệu cũ', null); return false; }
    ['live', 'history'].forEach(t => { const el = document.getElementById('bh-ql-content-' + t); el.innerHTML = nsLoiHtml('Lỗi tải dữ liệu: ' + (e.message || ''), 'bhQlReload()'); el._ky = null; });
    return false;
  }
}

// ─── LỊCH SỬ ───
function bhQlRenderHistory() {
  const histEl = document.getElementById('bh-ql-content-history');
  if (!histEl || !BH.qlDaTai) return;
  const sf = BH.qlStatusFilter || 'all', live = _bhQlLiveTrongKy(), xong = BH.qlLastFinished || [];
  // [v18.110] Đang bán / Yêu cầu xóa lấy từ phiên đang mở, hiện chung khuôn với Đã mua / Chưa mua
  let ds = sf === 'live' ? live.filter(p => !_bhCoYc(p)) : sf === 'yc' ? live.filter(_bhCoYc)
    : sf === 'bought' ? xong.filter(p => p.trangThai === 'Đã mua') : sf === 'notbought' ? xong.filter(p => _BH_LS_CHUA[p.trangThai]) : live.concat(xong);
  ds = ds.filter(_bhQlKhop);
  const sb = BH.qlSort || 'time_desc', luc = p => (p.ngay || '') + (p.gioBD || ''), phut = p => p.phut || (p.trangThai === 'Đang bán' ? (Date.now() - p.batDau) / 60000 : 0);
  const so = {
    time: (a, b) => luc(a).localeCompare(luc(b)), dur: (a, b) => phut(a) - phut(b), value: (a, b) => (parseFloat(a.tongGiaTri) || 0) - (parseFloat(b.tongGiaTri) || 0),
    stt: (a, b) => (a.ngay || '').localeCompare(b.ngay || '') || (parseInt(a.stt) || 0) - (parseInt(b.stt) || 0),   // [v10.85 YC#2] theo ngày rồi số phiên
    ch: (a, b) => a.tenCH.localeCompare(b.tenCH, 'vi'), nv: (a, b) => (a.tenNV || 'zzz').localeCompare(b.tenNV || 'zzz', 'vi'), kq: (a, b) => a.trangThai.localeCompare(b.trangThai, 'vi')
  }[sb.replace(/_(asc|desc)$/, '')];
  const chieu = sb.endsWith('_asc') ? 1 : -1;
  ds.sort((a, b) => chieu * so(a, b) || luc(b).localeCompare(luc(a)));

  _bhDatChu('bh-ql-count-history', _bhSo(ds.length));
  if (BH.qlTab === 'history') _bhDatHtml(document.getElementById('bh-ql-dem'), '<b>' + _bhSo(ds.length) + '</b> phiên');
  if (!ds.length) { _bhDatHtml(histEl, bhTrong(BH.qlFilterQ ? 'Không tìm thấy phiên nào khớp' : 'Không có phiên nào trong kỳ này')); return; }
  if (!document.getElementById('bh-ql-ds-ls')) _bhDatHtml(histEl, '<div class="nsq-ds nsb-ds nsb-ds-ls"><div id="bh-ql-dau-ls"></div><div id="bh-ql-ds-ls"></div><div class="nsq-chan" id="bh-ql-chan-ls"></div></div>');
  _bhDatHtml(document.getElementById('bh-ql-dau-ls'), _bhDauCot([['Phiên', 'stt', 'giua'], ['Cửa hàng', 'ch'], ['Nhân viên', 'nv'], ['Thời gian', 'time', 'giua'], ['Số phút', 'dur', 'giua'], ['Sản phẩm mua / Lý do chưa mua', ''], ['Kết quả', 'kq', 'giua'], ['', '']], sb, 'bhQlSapLs'));
  // Nhóm theo ngày khi xếp theo thời gian / số phiên
  const nhieuNgay = ds.some(p => p.ngay !== ds[0].ngay), theoNgay = /^(time|stt)_/.test(sb) && nhieuNgay, tongNgay = {};
  if (theoNgay) ds.forEach(p => { const t = tongNgay[p.ngay] = tongNgay[p.ngay] || { n: 0, mua: 0, chua: 0 }; t.n++; if (p.trangThai === 'Đã mua') t.mua++; else if (_BH_LS_CHUA[p.trangThai]) t.chua++; });
  const hien = Math.min(BH.qlHien || BH_LS_MOI_LAN, ds.length), dong = [];
  let ngayTruoc = null;
  ds.slice(0, hien).forEach(p => {
    if (theoNgay && p.ngay !== ngayTruoc) {
      ngayTruoc = p.ngay;
      const t = tongNgay[p.ngay], tl = _bhTyLe(t.mua, t.chua);
      dong.push({ k: 'n' + p.ngay, cls: 'nsq-nhom', html: _bhThu(p.ngay) + ', ' + fmtNgay(p.ngay) + '<span>' + _bhSo(t.n) + ' phiên' + (tl == null ? '' : ' · mua ' + tl + '%') + '</span>' });
    }
    const mua = p.trangThai === 'Đã mua', dang = p.trangThai === 'Đang bán', id = bhEscHtml(p.idPhien);
    const ngay = theoNgay || !nhieuNgay ? '' : _bhNgayGon(p.ngay);
    const sp = mua ? p.spDaMua.map(_bhSpMua) : [];
    const noiDung = mua ? _bhOSp(sp.map(s => s.ten + (s.sl > 1 ? ' × ' + s.sl : '')))
      : dang ? _bhOSp(p.spQuanTam.map(bhTenSP))
      : (p.lyDo ? '<span>' + bhEscHtml(p.lyDo) + '</span>' : '<span class="nsb-chua">Chưa ghi lý do</span>') + (p.spQuanTam.length ? '<span class="nsq-phu nsb-mt">Quan tâm: ' + bhEscHtml(bhTenSP(p.spQuanTam[0])) + (p.spQuanTam.length > 1 ? ' +' + (p.spQuanTam.length - 1) : '') + '</span>' : '');
    dong.push({
      k: p.idPhien, cls: 'nsq-dong nsb-d',
      attr: `role="button" tabindex="0" onclick="bhQlOpenDetail('${id}')" onkeydown="if(event.key==='Enter')this.click()"`,
      html: `<span class="giua nsb-c-so nsq-so">#${p.stt || '–'}</span>${_bhOCh(p, '#' + (p.stt || '–'))}${_bhONv(p)}
        <span class="giua nsb-c-gio">${ngay ? ngay + ' · ' : ''}${p.gioBD} – ${p.gioKT || 'đang bán'}</span><span class="giua nsb-c-ph nsq-so">${p.phut ? nsGio(p.phut) : '–'}</span>
        <div class="nsb-c-sp">${noiDung}</div><span class="giua nsb-c-tt">${_bhNhanKq(p)}</span><span class="nsb-c-mui">${nsIc('toi')}</span>`
    });
  });
  _bhGhepDong(document.getElementById('bh-ql-ds-ls'), dong);
  _bhDatHtml(document.getElementById('bh-ql-chan-ls'), '<span>Đang hiện ' + _bhSo(hien) + ' / ' + _bhSo(ds.length) + ' phiên</span>' + (hien < ds.length ? '<button type="button" class="nsq-nut" onclick="bhQlHienThem()">Xem thêm ' + Math.min(BH_LS_MOI_LAN, ds.length - hien) + ' phiên</button>' : ''));
}
function bhQlHienThem() { BH.qlHien = (BH.qlHien || BH_LS_MOI_LAN) + BH_LS_MOI_LAN; bhQlRenderHistory(); }

// "5:30" → 5,5 phút
function bhParseThoiLuong(s) {
  if (!s) return 0;
  const m = String(s).split(':').map(x => parseInt(x) || 0);
  return (m[0] || 0) + (m[1] || 0) / 60;
}

// ─── CHI TIẾT PHIÊN (máy tính: ngăn bên phải · điện thoại: hộp từ dưới lên) ───
function _bhQlTimPhien(id) { return (BH.qlLastLive || []).concat(BH.qlLastFinished || [], BH.qlFinNay || []).find(p => p.idPhien === id); }
function _bhQlDanhDau(id) { document.querySelectorAll('#bh-view-qlbh .nsq-dong.on').forEach(e => e.classList.remove('on')); if (id) document.querySelectorAll('#bh-view-qlbh .nsq-dong[data-k="' + id + '"]').forEach(e => e.classList.add('on')); }
function _bhQlVeChiTiet(p) {
  const o = id => document.getElementById(id), dang = p.trangThai === 'Đang bán', ql = _bhQlLaQuanLy();
  o('bh-md-detail-title').innerHTML = 'Phiên #' + (p.stt || '–') + ' ' + _bhNhanKq(p);
  o('bh-md-detail-sub').textContent = p.tenCH + ' · ' + p.maCH;
  o('bh-md-detail-delete').style.display = ql ? '' : 'none';
  o('bh-md-detail-close').style.display = ql && dang ? '' : 'none';
  const sp = (ten, ma, sl) => '<div class="nsb-ct-sp"><div class="nsq-ten"><b>' + bhEscHtml(ten) + '</b>' + (ma && ma !== ten ? '<span>' + bhEscHtml(ma) + '</span>' : '') + '</div>' + (sl ? '<b class="nsq-so">× ' + sl + '</b>' : '') + '</div>';
  const quanTam = p.spQuanTam.map(m => { const s = (BH.spCache && BH.spCache[m]) || BH_SP_CACHE[m]; return sp(s ? s.ten : m, s ? (s.maThamChieu || s.maCu) : ''); }).join('');
  const mua = p.spDaMua.map(_bhSpMua).map(s => sp(s.ten, s.ma, s.sl)).join('');
  const yc = p.yeuCauXoa, lucYc = yc && yc.ts ? new Date(yc.ts) : null;
  _bhDatHtml(o('bh-md-detail-body'), `
    ${yc ? '<div class="nsh-bao loi nsb-ct-yc">' + nsIc('canh') + '<span><b>Cửa hàng yêu cầu xóa phiên này</b>' + (lucYc && !isNaN(lucYc) ? ' lúc ' + bhPad(lucYc.getHours()) + ':' + bhPad(lucYc.getMinutes()) : '') + (yc.lyDo ? '<br>Lý do: ' + bhEscHtml(yc.lyDo) : '') + '</span></div>' : ''}
    <dl class="nsb-ct-luoi">
      <div><dt>${dang ? 'Đã trôi qua' : 'Số phút'}</dt><dd class="lon">${dang ? '<b id="bh-ct-dongho" data-start="' + p.batDau + '"></b>' : '<b>' + (p.phut ? nsGio(p.phut) : '–') + '</b>'}</dd></div>
      <div><dt>Thời gian</dt><dd>${p.gioBD} – ${p.gioKT || 'đang bán'}<br>${_bhThu(p.ngay)}, ${fmtNgay(p.ngay)}</dd></div>
      <div><dt>Nhân viên tư vấn</dt><dd>${p.tenNV || p.maNV ? bhEscHtml(p.tenNV || '') + '<br><span class="nsq-phu">' + bhEscHtml(p.maNV || '') + '</span>' : '<span class="nsb-chua">Chưa chọn</span>'}</dd></div>
      <div><dt>Khu vực</dt><dd>${bhEscHtml(_bhKv(p.khuVuc) || '–')}</dd></div>
    </dl>
    ${p.trangThai === 'Đã mua' ? '<section class="nsb-ct-muc"><h4>Sản phẩm đã mua</h4>' + (mua || '<div class="nsb-chua">Chưa ghi sản phẩm</div>') + '</section>' : ''}
    ${p.lyDo || _BH_LS_CHUA[p.trangThai] ? '<section class="nsb-ct-muc"><h4>Lý do chưa mua</h4><p>' + (p.lyDo ? bhEscHtml(p.lyDo) : '<span class="nsb-chua">Chưa ghi lý do</span>') + '</p></section>' : ''}
    <section class="nsb-ct-muc"><h4>Sản phẩm khách quan tâm</h4>${quanTam || '<div class="nsb-chua">Chưa ghi sản phẩm</div>'}</section>
    ${p.ghiChu ? '<section class="nsb-ct-muc"><h4>Ghi chú</h4><p class="nsb-giudong">' + bhEscHtml(p.ghiChu) + '</p></section>' : ''}`);
  bhQlTick();
}
function bhQlOpenDetail(idPhien) {
  BH.qlCurrentDetailId = idPhien;
  const than = document.getElementById('bh-md-detail-body'), san = _bhQlTimPhien(idPhien);
  than.scrollTop = 0;
  if (san) _bhQlVeChiTiet(san);   // đã có trong danh sách → hiện ngay, máy chủ trả về thì cập nhật tại chỗ
  else {
    document.getElementById('bh-md-detail-title').textContent = 'Chi tiết phiên';
    document.getElementById('bh-md-detail-sub').textContent = '';
    _bhDatHtml(than, bhTrong('Đang tải...'));
    ['delete', 'close'].forEach(n => { document.getElementById('bh-md-detail-' + n).style.display = 'none'; });
  }
  _bhQlDanhDau(idPhien);
  bhOpenModal('detail');
  supa.from('phien_ban_hang')
    .select('id, ma_ch, ten_ch_snapshot, khu_vuc, ma_nv, ten_nv_snapshot, gio_mo, gio_dong, ngay, stt_trong_ngay, trang_thai, ket_qua, ly_do_khong_mua, tong_gia_tri, thoi_luong_phut, sp_quan_tam_text, sp_da_mua_text, ghi_chu, yeu_cau_xoa, ly_do_xoa, nguoi_yeu_cau_xoa, thoi_gian_yeu_cau_xoa')
    .eq('id', idPhien)
    .maybeSingle()
    .then(({ data: r, error }) => {
      if (BH.qlCurrentDetailId !== idPhien) return;
      if (error && san) return;
      if (error || !r) {
        _bhDatHtml(than, bhTrong(error ? 'Chưa tải được phiên này' : 'Phiên này không còn trong hệ thống'));
        ['delete', 'close'].forEach(n => { document.getElementById('bh-md-detail-' + n).style.display = 'none'; });
        return;
      }
      _bhQlVeChiTiet(_bhChuanPhien(r, r.trang_thai === 'DANG_MO'));
    }, e => {
      console.error('[BH detail]', e);
      if (!san && BH.qlCurrentDetailId === idPhien) { than.innerHTML = nsLoiHtml('Lỗi mạng', "bhQlOpenDetail('" + idPhien + "')"); than._ky = null; }
    });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && BH.currentModal === 'detail' && !Array.from(document.querySelectorAll('#app-confirm.show,.nsh-nen')).some(x => x.getClientRects().length)) bhCloseModal('detail'); });

// Nút ngay trên dòng của bảng LIVE
function bhQlViec(ev, idPhien, viec) {
  if (ev) ev.stopPropagation();
  BH.qlCurrentDetailId = idPhien;
  return viec === 'xoa' ? bhQlXoaPhien() : bhQlDongPhien();
}
function _bhQlTenPhien(id) { const p = _bhQlTimPhien(id); return p ? 'phiên #' + (p.stt || '–') + ' của ' + p.tenCH : 'phiên này'; }

// [v12] QLBH/ADMIN đóng phiên đang mở → chưa mua
async function bhQlDongPhien() {
  const idPhien = BH.qlCurrentDetailId;
  if (!idPhien) return;
  const ok = await appConfirm('Phiên bị đóng ngay và tính là khách chưa mua. Nhân viên cửa hàng không thao tác tiếp được trên phiên này.', { title: 'Đóng ' + _bhQlTenPhien(idPhien) + '?', okLabel: 'Đóng phiên', danger: true });
  if (!ok) return;
  bhCloseModal('detail');
  bhShowToast('Đang đóng phiên...', 'success');
  _bhQlGoPhien([idPhien]);
  await _bhQlGui('fn_bh_dong_phien', { p_phien_id: idPhien, p_ma_nguoi_dong: SESSION.ma }, 'Đã đóng phiên', 'Lỗi đóng phiên');
}
// [v11.7+] QLBH/ADMIN xóa phiên — hỏi 2 lớp, gỡ khỏi màn ngay, máy chủ báo lỗi thì lấy lại danh sách
async function bhQlXoaPhien() {
  const idPhien = BH.qlCurrentDetailId;
  if (!idPhien) return;
  if (!await appConfirm('Hành động này KHÔNG thể hoàn tác. Phiên sẽ bị xóa hẳn khỏi hệ thống.', { title: 'Xóa ' + _bhQlTenPhien(idPhien) + '?', okLabel: 'Xóa', danger: true })) return;
  if (!await appConfirm('Bạn chắc chắn 100% muốn xóa phiên này?', { title: 'Xác nhận lần cuối', okLabel: 'Tôi đồng ý xóa', danger: true })) return;
  bhCloseModal('detail');
  bhShowToast('Đang xóa phiên...', 'success');
  _bhQlGoPhien([idPhien]);
  await _bhQlGui('fn_bh_xoa_phien', { p_phien_id: idPhien, p_ma_nguoi_xoa: SESSION.ma }, 'Đã xóa phiên', 'Lỗi xóa');
}
async function _bhQlGui(ham, thamSo, xong, loi) {
  try {
    const { data: d, error } = await supa.rpc(ham, thamSo);
    if (!error && d && d.success) bhShowToast(d.message || xong, 'success');
    else { bhShowToast('Máy chủ: ' + ((d && d.error) || (error && error.message) || loi), null); console.error('[BH]', ham, d || error); }
  } catch (e) { bhShowToast('Mất kết nối', null); console.error('[BH]', ham, e); }
  if (BH.qlTab === 'live' || BH.qlTab === 'history') bhQlLoadPhien();
}

// ─── DASHBOARD ───
const _BH_CHUA_MUA = { CHUA_MUA: 1, TU_DONG: 1, ADMIN_DONG: 1 };   // kết quả phiên tính là CHƯA MUA (một nguồn cho Dashboard)
// Số ngày của kỳ đang lọc; bỏ trống 'từ ngày' → tính từ phiên cũ nhất đã tải
function _bhQlSoNgay(ds) {
  const tu = BH.qlFilterTuNgay || (ds || []).reduce((m, r) => (r.ngay && (!m || r.ngay < m)) ? r.ngay : m, '');
  return nsSoNgayKy(tu, BH.qlFilterDenNgay);
}
// Cộng dồn một lượt: tổng, khu vực, cửa hàng, lý do, sản phẩm, diễn biến
function _bhTongHop(ds) {
  const t = { tong: ds.length, dangBan: 0, ycXoa: 0, mua: 0, chua: 0, phut: 0, soPhut: 0 }, kv = {}, ch = {}, lyDo = {}, qt = {}, ban = {}, ngay = {}, gio = {};
  const o = (kho, k, ten, them) => kho[k] = kho[k] || Object.assign({ k, ten, tong: 0, mua: 0, chua: 0, phut: 0, soPhut: 0 }, them);
  ds.forEach(r => {
    const kvTen = _bhKv(r.khu_vuc) || 'Chưa gắn khu vực', d = new Date(r.gio_mo), g = isNaN(d) ? 0 : d.getHours();
    const nhom = [t, o(kv, kvTen, kvTen), o(ch, r.ma_ch, r.ten_ch_snapshot || r.ma_ch, { kv: kvTen }), o(ngay, r.ngay, r.ngay), o(gio, g, g)];
    nhom.slice(1).forEach(x => x.tong++);
    if (r.trang_thai === 'DANG_MO') { if (r.yeu_cau_xoa) t.ycXoa++; else t.dangBan++; }   // [v19] 'Đang bán' không gồm phiên đang yêu cầu xóa
    else if (r.trang_thai === 'DA_DONG') {
      const chua = _BH_CHUA_MUA[r.ket_qua], p = parseFloat(r.thoi_luong_phut) || 0;
      nhom.forEach(x => { if (chua) x.chua++; else x.mua++; if (p) { x.phut += p; x.soPhut++; } });
      if (chua) {
        const l = r.ket_qua === 'ADMIN_DONG' ? 'Quản lý đóng phiên' : r.ly_do_khong_mua || (r.ket_qua === 'TU_DONG' ? 'Tự đóng, chưa điền kết quả' : 'Chưa ghi lý do');
        lyDo[l] = (lyDo[l] || 0) + 1;
      }
    }
    String(r.sp_quan_tam_text || '').split('\n').filter(Boolean).forEach(m => { qt[m] = (qt[m] || 0) + 1; });
    String(r.sp_da_mua_text || '').split('\n').filter(Boolean).forEach(l => { const s = _bhSpMua(l); ban[s.ma] = (ban[s.ma] || 0) + s.sl; });
  });
  const xep = kho => Object.entries(kho).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
  return { t, kv: Object.values(kv).sort((a, b) => b.tong - a.tong), ch: Object.values(ch), lyDo: xep(lyDo), qt: xep(qt), ban: xep(ban), ngay, gio };
}

async function bhQlLoadDashboard() {
  const el = document.getElementById('bh-ql-content-dashboard'), lan = BH.dbLan = (BH.dbLan || 0) + 1;
  if (!el.querySelector('.nsb-db')) _bhDatHtml(el, bhTrong('Đang tải số liệu...'));   // tải lại: giữ nội dung cũ tới khi có mới
  el.classList.add('dang-tai');
  bxhLoad();
  try {
    const ds = await _bhLayPhien('id, ma_ch, ten_ch_snapshot, khu_vuc, gio_mo, ngay, trang_thai, ket_qua, ly_do_khong_mua, thoi_luong_phut, sp_quan_tam_text, sp_da_mua_text, yeu_cau_xoa', { tu: BH.qlFilterTuNgay, den: BH.qlFilterDenNgay });
    if (lan !== BH.dbLan) return;
    BH.db = Object.assign(_bhTongHop(ds), { soNgay: _bhQlSoNgay(ds), tu: BH.qlFilterTuNgay || (ds.length ? ds[ds.length - 1].ngay : ''), den: BH.qlFilterDenNgay });
    bhDbVe();
  } catch (e) {
    console.error('[BH dashboard]', e);
    el.classList.remove('dang-tai');
    if (lan === BH.dbLan) { if (BH.db) bhShowToast('Chưa cập nhật được, đang giữ số liệu cũ', null); else { el.innerHTML = nsLoiHtml('Lỗi tải dashboard: ' + (e.message || ''), 'bhQlReload()'); el._ky = null; } }
    return false;
  }
  if (lan === BH.dbLan) el.classList.remove('dang-tai');
}
function bhDbMo(muc) { BH.dbMo = BH.dbMo || {}; BH.dbMo[muc] = !BH.dbMo[muc]; bhDbVe(); }
function bhDbSapCh(k) { const d = BH.dbSap || 'tong_desc'; BH.dbSap = d.startsWith(k + '_') ? k + (d.endsWith('_desc') ? '_asc' : '_desc') : k + (k === 'ten' ? '_asc' : '_desc'); bhDbVe(); }
// Bấm một cửa hàng → Lịch sử của đúng cửa hàng đó, giữ nguyên kỳ
function bhDbXemCh(ma) { document.getElementById('bh-ql-q').value = ma; BH.qlStatusFilter = 'all'; BH.qlHien = BH_LS_MOI_LAN; bhQlSwitchTab('history'); window.scrollTo({ top: 0 }); }

function bhDbVe() {
  const el = document.getElementById('bh-ql-content-dashboard'), D = BH.db;
  if (!el || !D) return;
  const { t, soNgay } = D, coTb = soNgay > 1, mo = BH.dbMo || {}, tl = _bhTyLe(t.mua, t.chua), tb = n => nsTbNgay(n, soNgay);
  const oSo = (nhan, so, phu) => '<div><span>' + nhan + '</span><b>' + so + '</b>' + (phu ? '<small>' + phu + '</small>' : '') + '</div>';
  const tbPhu = n => coTb ? 'TB/ngày ' + tb(n) : '';
  const phutTb = x => x.soPhut ? nsGio(x.phut / x.soPhut) : '–';
  const thanhTl = x => { const p = _bhTyLe(x.mua, x.chua); return '<div class="nsb-tl"><i><u style="width:' + (p || 0) + '%"></u></i><b>' + (p == null ? '–' : p + '%') + '</b></div>'; };
  const nutMo = (muc, tong, dau, ten) => tong > dau ? '<button type="button" class="nsq-nut nsb-db-mo" onclick="bhDbMo(\'' + muc + '\')">' + (mo[muc] ? 'Thu gọn' : 'Xem đủ ' + _bhSo(tong) + ' ' + ten) + '</button>' : '';

  // Thanh ngang: lý do, sản phẩm. Dòng cuối gộp phần chưa hiện để cộng khớp tổng.
  const thanh = (muc, ten, moTa, ds, tenMuc, nhan, cachTinh) => {
    const tong = ds.reduce((s, x) => s + x.n, 0), dai = ds.length ? ds[0].n : 1, hien = mo[muc] || ds.length <= BH_DB_THANH + 1 ? ds : ds.slice(0, BH_DB_THANH), con = ds.slice(hien.length);
    const mot = (chu, n, phu) => '<div class="nsb-cot' + (phu ? ' phu' : '') + '"><span>' + chu + '</span><b>' + _bhSo(n) + '<small>' + (n / tong < .005 ? '<1' : Math.round(n / tong * 100)) + '%' + (coTb ? ' · ' + tb(n) + '/ngày' : '') + '</small></b>' + (phu ? '' : '<i><u style="width:' + Math.max(1, Math.round(n / dai * 100)) + '%"></u></i>') + '</div>';
    return '<section class="nsh-the nsb-db-the ' + muc + '"><header><h3>' + ten + '</h3><span>' + (ds.length ? _bhSo(tong) + ' ' + cachTinh : moTa) + '</span></header>' +
      (ds.length ? hien.map(x => mot(bhEscHtml(nhan(x.k)), x.n)).join('') + (con.length ? mot(con.length + ' ' + tenMuc + ' còn lại', con.reduce((s, x) => s + x.n, 0), 1) : '') + nutMo(muc, ds.length, BH_DB_THANH + 1, tenMuc) : '<div class="nsb-chua">Chưa có dữ liệu trong kỳ này</div>') + '</section>';
  };

  const bangKv = '<section class="nsh-the nsb-db-the kv"><header><h3>Tỷ lệ mua theo khu vực</h3></header><div class="nsb-bang-cuon"><table class="nsh-bang"><thead><tr><th class="trai">Khu vực</th><th>Phiên</th>' + (coTb ? '<th>TB/ngày</th>' : '') + '<th class="nsb-mt nsb-rong">Đã mua</th><th>Tỷ lệ mua</th></tr></thead><tbody>' +
    D.kv.map(x => '<tr><td class="trai">' + bhEscHtml(x.ten) + '</td><td>' + _bhSo(x.tong) + '</td>' + (coTb ? '<td>' + tb(x.tong) + '</td>' : '') + '<td class="nsb-mt nsb-rong">' + _bhSo(x.mua) + '</td><td>' + thanhTl(x) + '</td></tr>').join('') +
    '<tr class="tong"><td class="trai">Tổng</td><td>' + _bhSo(t.tong) + '</td>' + (coTb ? '<td>' + tb(t.tong) + '</td>' : '') + '<td class="nsb-mt nsb-rong">' + _bhSo(t.mua) + '</td><td>' + thanhTl(t) + '</td></tr></tbody></table></div></section>';

  const [sk, sh] = (BH.dbSap || 'tong_desc').split('_'), chieu = sh === 'asc' ? 1 : -1;
  const giaTri = { tong: x => x.tong, mua: x => x.mua, chua: x => x.chua, tl: x => { const p = _bhTyLe(x.mua, x.chua); return p == null ? -1 : p; }, phut: x => x.soPhut ? x.phut / x.soPhut : 0 }[sk];
  const ch = D.ch.slice().sort((a, b) => (sk === 'ten' ? chieu * a.ten.localeCompare(b.ten, 'vi') : chieu * (giaTri(a) - giaTri(b))) || b.tong - a.tong);
  const th = (nhan, k, lop) => '<th class="' + (lop || '') + '"><button type="button" class="nsb-sap' + (k === sk ? ' on' : '') + '" onclick="bhDbSapCh(\'' + k + '\')"><span>' + nhan + '</span>' + nsIc(k === sk ? (sh === 'asc' ? 'len' : 'xuong') : 'sapXep') + '</button></th>';
  const hienCh = mo.ch ? ch : ch.slice(0, BH_DB_DONG);
  const bangCh = '<section class="nsh-the nsb-db-the ch"><header><h3>Tỷ lệ mua theo cửa hàng</h3><span>' + _bhSo(ch.length) + ' cửa hàng có phiên</span></header><div class="nsb-bang-cuon"><table class="nsh-bang"><thead><tr>' + th('Cửa hàng', 'ten', 'trai') + th('Phiên', 'tong') + (coTb ? '<th class="nsb-mt">TB/ngày</th>' : '') + th('Đã mua', 'mua', 'nsb-mt') + th('Chưa mua', 'chua', 'nsb-mt') + th('Tỷ lệ mua', 'tl') + th('Phút TB', 'phut', 'nsb-mt nsb-rong') + '</tr></thead><tbody>' +
    hienCh.map(x => '<tr class="bam" onclick="bhDbXemCh(\'' + bhEscHtml(x.k) + '\')" title="Xem các phiên của cửa hàng này"><td class="trai"><b>' + bhEscHtml(x.ten) + '</b><span class="nsq-phu">' + bhEscHtml(x.k) + ' · ' + bhEscHtml(x.kv) + '</span></td><td>' + _bhSo(x.tong) + (coTb ? '<small class="nsb-dt">' + tb(x.tong) + '/ngày</small>' : '') + '</td>' + (coTb ? '<td class="nsb-mt">' + tb(x.tong) + '</td>' : '') + '<td class="nsb-mt">' + _bhSo(x.mua) + '</td><td class="nsb-mt">' + _bhSo(x.chua) + '</td><td>' + thanhTl(x) + '</td><td class="nsb-mt nsb-rong">' + phutTb(x) + '</td></tr>').join('') +
    '<tr class="tong"><td class="trai">Tổng ' + _bhSo(ch.length) + ' cửa hàng</td><td>' + _bhSo(t.tong) + '</td>' + (coTb ? '<td class="nsb-mt">' + tb(t.tong) + '</td>' : '') + '<td class="nsb-mt">' + _bhSo(t.mua) + '</td><td class="nsb-mt">' + _bhSo(t.chua) + '</td><td>' + thanhTl(t) + '</td><td class="nsb-mt nsb-rong">' + phutTb(t) + '</td></tr></tbody></table></div>' + nutMo('ch', ch.length, BH_DB_DONG, 'cửa hàng') + '</section>';

  _bhDatHtml(el, `<div class="nsb-db">
    <div class="nsq-so-dai nsb-so-dai">
      ${oSo('Tổng phiên', _bhSo(t.tong), tbPhu(t.tong) || (t.dangBan + t.ycXoa ? _bhSo(t.dangBan + t.ycXoa) + ' phiên đang mở' : ''))}
      ${oSo('Đã mua', _bhSo(t.mua), tbPhu(t.mua))}
      ${oSo('Chưa mua', _bhSo(t.chua), tbPhu(t.chua))}
      ${oSo('Tỷ lệ mua', tl == null ? '–' : tl + '%', _bhSo(t.mua + t.chua) + ' phiên đã xong')}
      ${oSo('Phút TB', phutTb(t), 'mỗi phiên')}
      ${oSo('Cửa hàng', _bhSo(ch.length), ch.length ? 'TB ' + nsGio(t.tong / ch.length) + ' phiên' : '')}
    </div>
    ${_bhDbBieuDo(D)}
    ${bangKv}
    ${bangCh}
    <section class="nsh-the nsb-db-the xh" id="bh-db-bxh">${bxhKhoiHtml(_bxhSoDong())}</section>
    ${thanh('lydo', 'Lý do khách chưa mua', 'Chưa có phiên chưa mua', D.lyDo, 'lý do', k => k, 'phiên chưa mua')}
    ${thanh('qt', 'Sản phẩm khách quan tâm', 'Chưa có sản phẩm', D.qt, 'sản phẩm', bhTenSP, 'lượt hỏi')}
    ${thanh('ban', 'Sản phẩm đã bán', 'Chưa có sản phẩm', D.ban, 'sản phẩm', k => _bhSpMua(k).ten, 'sản phẩm')}
  </div>`);
  try { if (window._avatarLoadedAll) _patchAvatars(); } catch (e) {}
}
// Cột chồng đã mua / chưa mua: 1 ngày → theo giờ · tới 45 ngày → theo ngày · dài hơn → theo tháng
function _bhDbBieuDo(D) {
  let cot = [], ten = 'Diễn biến theo ngày';
  const lay = (x, nhan, day) => ({ nhan, day, mua: x ? x.mua : 0, chua: x ? x.chua : 0 });
  if (D.soNgay <= 1) {
    ten = 'Diễn biến theo giờ trong ngày';
    const g = Object.keys(D.gio).map(Number), a = Math.min(8, ...g), b = Math.max(21, ...g);
    for (let i = a; i <= b; i++) cot.push(lay(D.gio[i], i + 'h', i + ':00 – ' + (i + 1) + ':00'));
  } else {
    const ngay = [];
    for (let i = 0; i < Math.min(D.soNgay, 1200); i++) ngay.push(_bhCongNgay(D.tu, i));
    if (D.soNgay <= 45) cot = ngay.map(n => lay(D.ngay[n], _bhNgayGon(n), _bhThu(n) + ', ' + fmtNgay(n)));
    else {
      ten = 'Diễn biến theo tháng';
      const th = {};
      ngay.forEach(n => { const k = n.slice(0, 7), x = th[k] = th[k] || { mua: 0, chua: 0 }, d = D.ngay[n]; if (d) { x.mua += d.mua; x.chua += d.chua; } });
      cot = Object.keys(th).map(k => lay(th[k], 'T' + Number(k.slice(5)), 'Tháng ' + k.slice(5) + '/' + k.slice(0, 4)));
    }
  }
  const caoNhat = Math.max(1, ...cot.map(c => c.mua + c.chua)), bac = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].find(b => caoNhat / b <= 4) || Math.ceil(caoNhat / 4), dinh = Math.ceil(caoNhat / bac) * bac;
  const vach = []; for (let v = 0; v <= dinh; v += bac) vach.push('<i style="bottom:' + v / dinh * 100 + '%"><u>' + _bhSo(v) + '</u></i>');
  const nhay = Math.ceil(cot.length / 14);
  return '<section class="nsh-the nsb-db-the bd"><header><h3>' + ten + '</h3><span class="nsb-chu-giai"><i class="m"></i>Đã mua<i class="c"></i>Chưa mua</span></header><div class="nsb-bd" onpointerleave="bhBdTip(null,this)"><div class="nsb-bd-vach">' + vach.join('') + '</div><div class="nsb-bd-ds">' +
    cot.map((c, i) => { const p = _bhTyLe(c.mua, c.chua); return '<div class="nsb-bd-c" tabindex="0" onpointerenter="bhBdTip(this)" onfocus="bhBdTip(this)" data-t="' + bhEscHtml('<b>' + c.day + '</b><span>' + _bhSo(c.mua + c.chua) + ' phiên đã xong</span><span>Đã mua ' + _bhSo(c.mua) + ' · Chưa mua ' + _bhSo(c.chua) + '</span>' + (p == null ? '' : '<span>Tỷ lệ mua ' + p + '%</span>')) + '"><div>' + (c.chua ? '<i class="c" style="height:' + c.chua / dinh * 100 + '%"></i>' : '') + (c.mua ? '<i class="m" style="height:' + c.mua / dinh * 100 + '%"></i>' : '') + '</div><span' + (i % (nhay * 2) ? ' class="nsb-mt"' : '') + '>' + (i % nhay ? '' : c.nhan) + '</span></div>'; }).join('') +
    '</div><div class="nsb-bd-tip" hidden></div></div></section>';
}
function bhBdTip(cot, khung) {
  const bd = khung || cot.closest('.nsb-bd'), tip = bd.querySelector('.nsb-bd-tip');
  if (!cot) { tip.hidden = true; return; }
  tip.innerHTML = cot.dataset.t; tip.hidden = false;
  const a = cot.getBoundingClientRect(), b = bd.getBoundingClientRect(), r = tip.offsetWidth;
  tip.style.left = Math.max(0, Math.min(b.width - r, a.left - b.left + a.width / 2 - r / 2)) + 'px';
}

// ─── XẾP HẠNG (tab riêng đủ dòng + khối trong Dashboard) ───
function bxhDoiLoaiQl(loai) { BXH.loaiQl = loai; bxhVeQl(); }
function _bxhDoanHtml() {
  const l = BXH.loaiQl || 'NGAY';
  return '<div class="nsh-doan">' + [['NGAY', 'Hôm nay'], ['TUAN', 'Tuần'], ['THANG', 'Tháng']].map(([k, t]) => '<button type="button" class="' + (k === l ? 'on' : '') + '" onclick="bxhDoiLoaiQl(\'' + k + '\')">' + t + '</button>').join('') + '</div>';
}
function _bxhLuc() { const d = BXH.updatedAt ? new Date(BXH.updatedAt) : null; return d && !isNaN(d) ? 'Cập nhật ' + bhPad(d.getHours()) + ':' + bhPad(d.getMinutes()) + ' ngày ' + bhPad(d.getDate()) + '/' + bhPad(d.getMonth() + 1) : ''; }
function _bxhLop(e) { const toi = SESSION && SESSION.ma && String(e.ma_nv || '').toUpperCase() === String(SESSION.ma).toUpperCase(); return (e.xep_hang <= 3 ? ' h' + e.xep_hang : '') + (toi ? ' on' : ''); }
function _bxhSoDong() { return 1 + (BH.dbMo && BH.dbMo.ch && BH.db ? BH.db.ch.length : BH_DB_DONG); }   // cao bằng bảng cửa hàng bên cạnh
function bxhKhoiHtml(n) {
  const loai = BXH.loaiQl || 'NGAY', ds = BXH.data[loai] || [];
  return '<header><h3>Bảng xếp hạng</h3>' + _bxhDoanHtml() + '</header>' + (ds.length ? '<div class="nsb-xh-gon">' + ds.slice(0, n).map(e => '<div class="nsb-xh-d' + _bxhLop(e) + '"><i class="nsb-hg">' + e.xep_hang + '</i><div class="nsq-nguoi">' + _renderAvatar(e.ma_nv, e.ten_nv || e.ma_nv, 32) + '<div class="nsq-ten"><b>' + bxhEsc(e.ten_nv || e.ma_nv) + '</b><span>' + bxhEsc(e.ten_ch || '–') + '</span></div></div>' + _bxhRankChangeHtml(loai, e.ma_nv, e.xep_hang) + '<b class="nsq-so">' + _bhSo(e.diem) + '</b></div>').join('') + '</div><button type="button" class="nsq-nut nsb-db-mo" onclick="bhQlSwitchTab(\'bxh\');window.scrollTo({top:0})">Xem đủ ' + _bhSo(ds.length) + ' người</button>' : '<div class="nsb-chua">Chưa có dữ liệu xếp hạng</div>');
}
function bxhVeQl() {
  if (!BXH.lastFetch) return;
  const loai = BXH.loaiQl || 'NGAY', tatCa = BXH.data[loai] || [], q = BH.qlFilterQ || '';
  const khoi = document.getElementById('bh-db-bxh'), el = document.getElementById('bh-ql-content-bxh');
  if (khoi) _bhDatHtml(khoi, bxhKhoiHtml(_bxhSoDong()));
  const ds = q ? tatCa.filter(e => [e.ten_nv, e.ma_nv, e.ten_ch, e.ma_ch].join(' ').nsCo(q)) : tatCa;
  _bhDatHtml(document.getElementById('bh-ql-bxh-loai'), _bxhDoanHtml());
  if (BH.qlTab === 'bxh') _bhDatHtml(document.getElementById('bh-ql-dem'), '<b>' + _bhSo(ds.length) + '</b> người' + (_bxhLuc() ? ' · ' + _bxhLuc() : ''));
  if (!el) return;
  _bhDatHtml(el, !ds.length ? bhTrong(q ? 'Không tìm thấy nhân viên nào khớp' : 'Chưa có dữ liệu xếp hạng cho khoảng này') :
    '<div class="nsq-ds nsb-ds nsb-ds-xh">' + _bhDauCot([['Hạng', '', 'giua'], ['Nhân viên', ''], ['Cửa hàng', ''], ['Điểm', '', 'giua'], ['Cách hạng trên', '', 'giua'], ['Thay đổi', '', 'giua']], '', '') + '<div>' + ds.map(e => {
      const tren = tatCa.find(x => x.xep_hang === e.xep_hang - 1), cach = tren ? tren.diem - e.diem : 0;
      return '<div class="nsq-dong nsb-d' + _bxhLop(e) + '"><i class="giua nsb-hg">' + e.xep_hang + '</i><div class="nsq-nguoi nsb-c-ch">' + _renderAvatar(e.ma_nv, e.ten_nv || e.ma_nv, 34) + '<div class="nsq-ten"><b>' + bxhEsc(e.ten_nv || e.ma_nv) + '</b><span>' + bxhEsc(e.ma_nv) + '<i class="nsb-dt"> · ' + bxhEsc(e.ten_ch || '–') + '</i></span></div></div><div class="nsq-ten nsb-c-nv"><span class="t">' + bxhEsc(e.ten_ch || '–') + '</span><span class="nsq-phu">' + bxhEsc(e.ma_ch || '') + '</span></div><b class="giua nsq-so nsb-c-tg">' + _bhSo(e.diem) + '</b><span class="giua nsq-so nsb-c-cach">' + (cach > 0 ? _bhSo(cach) : '–') + '</span><span class="giua nsb-c-tt">' + _bxhRankChangeHtml(loai, e.ma_nv, e.xep_hang) + '</span></div>';
    }).join('') + '</div></div>');
  _bxhLuuHang(loai, tatCa);
  try { if (window._avatarLoadedAll) _patchAvatars(); } catch (e) {}
}

window.addEventListener('beforeunload', () => {
  if (BH.clockInterval) clearInterval(BH.clockInterval);
  if (BH.timerInterval) clearInterval(BH.timerInterval);
  if (BH.qlAutoRefresh) clearInterval(BH.qlAutoRefresh);
  // [v12-P1] cleanup Realtime channels
  try { bhStopRealtimeSubCH(); bhStopRealtimeSubQL(); } catch(e){}
});

// ─── End module bán hàng v11.2 ──────────────────────────────────
