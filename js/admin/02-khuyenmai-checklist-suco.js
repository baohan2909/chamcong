// [v10.85] CHƯƠNG TRÌNH KHUYẾN MÃI — Tháng 6 Rực Rỡ
// ════════════════════════════════════════════════════════════
let ctRows = []; // mảng giá (number) - mỗi phần tử = 1 ô; rỗng nếu chưa nhập

function ctInitPage(){
  if (!ctRows.length) ctRows = [0, 0]; // 2 ô mặc định
  ctRenderRows();
  ctRecalc();
}

function ctRenderRows(){
  let html = '';
  ctRows.forEach((v, i) => {
    const display = v > 0 ? _ctFmtVN(v) : '';
    html += `<div class="ct-row">
      <div class="ct-row-num">${i+1}</div>
      <input type="text" inputmode="numeric" class="ct-row-input" placeholder="0"
             value="${display}" data-idx="${i}" oninput="ctOnInput(${i}, this)" />
      <span class="ct-row-unit">₫</span>
      ${ctRows.length > 1 ? `<button class="ct-row-del" onclick="ctDelRow(${i})">✕</button>` : ''}
    </div>`;
  });
  document.getElementById('ct-prices').innerHTML = html;
}

function ctAddRow(){
  if (ctRows.length >= 12) { showToast('Tối đa 12 sản phẩm', 'warn'); return; }
  ctRows.push(0);
  ctRenderRows();
  // Focus ô vừa thêm
  setTimeout(() => {
    const inputs = document.querySelectorAll('#ct-prices .ct-row-input');
    if (inputs.length) inputs[inputs.length-1].focus();
  }, 50);
  ctRecalc();
}

function ctDelRow(i){
  ctRows.splice(i, 1);
  if (!ctRows.length) ctRows = [0];
  ctRenderRows();
  ctRecalc();
}

function ctReset(){
  ctRows = [0, 0];
  ctRenderRows();
  ctRecalc();
}

function ctOnInput(idx, el){
  // Parse số từ input (bỏ dấu chấm, ký tự không phải số)
  const raw = el.value.replace(/[^\d]/g, '');
  const num = parseInt(raw) || 0;
  ctRows[idx] = num;
  // Format lại + giữ cursor cuối
  el.value = num > 0 ? _ctFmtVN(num) : '';
  // Đặt cursor cuối input
  const len = el.value.length;
  el.setSelectionRange(len, len);
  ctRecalc();
}

function _ctFmtVN(n){
  return Math.round(n).toLocaleString('vi-VN');
}

// ─── Thuật toán chính: chọn phương án tối ưu cho khách ─────
function _ctTinhToan(prices){
  const n = prices.length;
  const total = prices.reduce((s,p) => s+p, 0);

  // ═══ CASE n=0
  if (n === 0) return { total, n, best:{applicable:false, ten:'Chưa nhập giá', saving:0, paid:0, groups:[], singles:[]}, optA:null, optB:null };

  // ═══ CASE n=1: không có khuyến mãi
  if (n === 1) {
    const best = { applicable:false, ten:'Không áp dụng khuyến mãi (1 SP)', saving:0, paid:total, pct:0, groups:[],
      singles:[{idx:0, p:prices[0], rate:0, saving:0, paid:prices[0]}] };
    return { total, n, best, optA:{ten:'Không áp dụng (1 SP)', saving:0, applicable:false}, optB:null };
  }

  // ═══ CASE n>=2: so sánh CT A vs CT B (DP)
  // CT A — giảm 20% TỔNG bill (mọi SP -20%)
  const optA = {
    applicable:true, ten:'Giảm 20% tổng bill', saving:total*0.2, paid:total*0.8, pct:20,
    groups:[], singles:prices.map((p,i)=>({idx:i, p, rate:0.2, saving:p*0.2, paid:p*0.8}))
  };

  // CT B — DP tối ưu ghép nhóm (Mua 2 Tặng 1 nhiều lần) + SP lẻ giảm 20%
  const dp = _ctDPOptimize(prices);
  const hasGroups = dp.groups.length > 0;
  const optB = {
    applicable: hasGroups,
    ten: hasGroups
      ? (dp.groups.length > 1
          ? `${dp.groups.length} nhóm Mua 2 Tặng 1${dp.singles.length ? ' + giảm 20%' : ''}`
          : `Mua 2 Tặng 1${dp.singles.length ? ' + giảm 20% các SP còn lại' : ''}`)
      : 'Không khả dụng',
    saving: dp.saving, paid: total - dp.saving, pct: total>0 ? dp.saving/total*100 : 0,
    groups: dp.groups, singles: dp.singles
  };

  // Chọn best: optB chỉ thắng khi có nhóm VÀ saving > optA
  let best;
  if (optB.applicable && optB.saving > optA.saving + 0.5) best = { ...optB, key:'B' };
  else best = { ...optA, key:'A' };

  return { total, n, best, optA, optB };
}

// ─── DP tối ưu: chia n SP thành các nhóm 3 + SP lẻ giảm 20% ───
// Trả về { saving, groups:[{mua:[i1,i2], nhan, tb, pNhan, savingGroup, bu}], singles:[{idx,p,rate,saving,paid}] }
function _ctDPOptimize(prices){
  const n = prices.length;
  if (n < 2) return { saving:0, groups:[], singles:[] };

  const full = (1 << n) - 1;
  const dp = new Array(1 << n).fill(0);
  const trace = new Array(1 << n).fill(null);

  for (let mask = 1; mask <= full; mask++) {
    // Bits trong mask
    const bits = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) bits.push(i);

    // Option 1: tách 1 SP làm single giảm 20%
    for (const i of bits) {
      const sub = mask ^ (1 << i);
      const val = dp[sub] + prices[i] * 0.2;
      if (val > dp[mask]) { dp[mask] = val; trace[mask] = { kind:'single', idx:i, sub }; }
    }
    // Option 2: tách 3 SP làm 1 nhóm
    if (bits.length >= 3) {
      for (let a = 0; a < bits.length; a++) {
        for (let b = a+1; b < bits.length; b++) {
          for (let c = b+1; c < bits.length; c++) {
            const i = bits[a], j = bits[b], k = bits[c];
            const g = _ctGroupBest(prices, i, j, k);
            const sub = mask ^ (1<<i) ^ (1<<j) ^ (1<<k);
            const val = dp[sub] + g.savingGroup;
            if (val > dp[mask]) { dp[mask] = val; trace[mask] = { kind:'group', group:g, sub }; }
          }
        }
      }
    }
  }

  // Truy vết
  const groups = [], singles = [];
  let cur = full;
  while (cur > 0) {
    const t = trace[cur];
    if (!t) break;
    if (t.kind === 'single') {
      singles.push({ idx:t.idx, p:prices[t.idx], rate:0.2, saving:prices[t.idx]*0.2, paid:prices[t.idx]*0.8 });
    } else {
      groups.push(t.group);
    }
    cur = t.sub;
  }
  // Sắp groups theo saving giảm dần để hiển thị "nhóm to nhất" trước
  groups.sort((a,b) => b.savingGroup - a.savingGroup);
  // Sắp singles giảm dần theo giá
  singles.sort((a,b) => b.p - a.p);

  return { saving: dp[full], groups, singles };
}

// ─── Chọn cách bố trí tốt nhất cho 1 nhóm 3 SP ───
// Trả về { mua:[idx1,idx2] (giá cao trước), nhan:idx3, tb, pNhan, savingGroup, bu, paidNhan }
function _ctGroupBest(prices, i, j, k){
  // 3 cách chọn SP "nhận"
  const opts = [
    { mua:[i,j], nhan:k, pNhan:prices[k], tb:(prices[i]+prices[j])/2 },
    { mua:[i,k], nhan:j, pNhan:prices[j], tb:(prices[i]+prices[k])/2 },
    { mua:[j,k], nhan:i, pNhan:prices[i], tb:(prices[j]+prices[k])/2 }
  ];
  let best = null;
  opts.forEach(o => {
    o.savingGroup = Math.min(o.pNhan, o.tb);
    o.bu = Math.max(0, o.pNhan - o.tb);
    o.paidNhan = Math.max(0, o.pNhan - o.tb); // đúng bằng bù
    if (!best || o.savingGroup > best.savingGroup) best = o;
  });
  // Sắp mua theo giá cao → thấp
  best.mua.sort((x,y) => prices[y] - prices[x]);
  return best;
}

function ctRecalc(){
  const prices = ctRows.filter(v => v > 0);
  const r = _ctTinhToan(prices);
  _ctRenderResult(r, prices.length, ctRows.length);
}

function _ctRenderResult(r, validCount, totalRows){
  const box = document.getElementById('ct-result');
  // [v10.85] Reset card TB ở trên — chỉ hiện khi n=2 (xử lý dưới)
  const _tbCardEl = document.getElementById('ct-tb-card');
  if (_tbCardEl && r.n !== 2) _tbCardEl.style.display = 'none';
  if (validCount === 0) {
    box.innerHTML = `<div class="ct-empty-hint">Nhập giá ít nhất 1 sản phẩm để xem gợi ý chương trình.</div>`;
    return;
  }
  const best = r.best;
  if (!best.applicable) {
    box.innerHTML = `<div class="ct-empty-hint">${escHtml(best.ten)}. Khách thanh toán nguyên giá <b>${_ctFmtVN(r.total)} ₫</b>.</div>`;
    return;
  }

  // Build nhóm + lẻ
  let arrangeHtml = '';
  let rankGlobal = 1;
  (best.groups||[]).forEach((g, gi) => {
    const muaItems = g.mua.map((mIdx) => {
      const p = _ctFmtVN(g.pNhan === undefined ? 0 : 0); // placeholder
      return `<div class="ct-order-item nguyen">
        <div class="ct-order-rank">${rankGlobal++}</div>
        <span class="ct-order-tag nguyen">SP MUA ${g.mua.indexOf(mIdx)+1}</span>
        <div class="ct-order-price">${_ctFmtVN(_ctPriceAt(r, mIdx))} ₫</div>
      </div>`;
    }).join('');
    const isBu = g.bu > 0.5;
    const nhanPrice = _ctFmtVN(g.pNhan);
    const nhanHtml = isBu
      ? `<s>${nhanPrice}</s> KH bù <b>${_ctFmtVN(g.bu)} ₫</b>`
      : `<s>${nhanPrice}</s> <b>Tặng</b>`;
    const giftLine = `<div class="ct-order-item gift">
      <div class="ct-order-rank">${rankGlobal++}</div>
      <span class="ct-order-tag gift">SP NHẬN</span>
      <div class="ct-order-price">${nhanHtml}</div>
    </div>`;
    const hint = `TB(2 SP mua) = <b>${_ctFmtVN(g.tb)} ₫</b>` + (isBu
      ? ` · KH chọn SP <b>${nhanPrice} ₫</b> nên bù thêm <b>${_ctFmtVN(g.bu)} ₫</b>`
      : ` · SP nhận ${nhanPrice} ₫ ≤ TB → tặng nguyên`);
    arrangeHtml += `<div class="ct-grp-card">
      <div class="ct-grp-head">
        <span class="ct-grp-num">${gi+1}</span>
        <span class="ct-grp-title">Nhóm Mua 2 Tặng 1</span>
        <span class="ct-grp-saving">-${_ctFmtVN(g.savingGroup)} ₫</span>
      </div>
      ${muaItems}${giftLine}
      <div class="ct-grp-hint">${hint}</div>
    </div>`;
  });

  if (best.singles && best.singles.length) {
    const sumSav = best.singles.reduce((s,x)=>s+x.saving, 0);
    const isFullPrice = best.singles.every(s => s.rate === 0); // case n=1 không có KM
    const titleLine = best.key === 'A' ? 'Giảm 20% tất cả' : (isFullPrice ? 'Sản phẩm chưa áp khuyến mãi' : 'Sản phẩm còn lại — Giảm 20%');
    const headSavingHtml = sumSav > 0 ? `<span class="ct-grp-saving">-${_ctFmtVN(sumSav)} ₫</span>` : '';
    const lines = best.singles.map(s => {
      if (s.rate === 0) {
        return `<div class="ct-order-item nguyen">
          <div class="ct-order-rank">${rankGlobal++}</div>
          <span class="ct-order-tag nguyen">NGUYÊN GIÁ</span>
          <div class="ct-order-price">${_ctFmtVN(s.p)} ₫</div>
        </div>`;
      }
      const pct = (s.rate*100).toFixed(0);
      return `<div class="ct-order-item giam">
        <div class="ct-order-rank">${rankGlobal++}</div>
        <span class="ct-order-tag giam">-${pct}%</span>
        <div class="ct-order-price"><s>${_ctFmtVN(s.p)}</s> ${_ctFmtVN(s.paid)} ₫</div>
      </div>`;
    }).join('');
    arrangeHtml += `<div class="ct-grp-card singles">
      <div class="ct-grp-head">
        <span class="ct-grp-icon">📦</span>
        <span class="ct-grp-title">${titleLine}</span>
        ${headSavingHtml}
      </div>
      ${lines}
    </div>`;
  }

  // Compare
  const aSav = r.optA && r.optA.applicable ? _ctFmtVN(r.optA.saving) : null;
  const bSav = r.optB && r.optB.applicable ? _ctFmtVN(r.optB.saving) : null;
  const aIsBest = best.key === 'A';
  const bIsBest = best.key === 'B';
  const compareHtml = (r.n >= 2) ? `
    <div class="ct-compare">
      <div class="ct-compare-title">SO SÁNH CÁC PHƯƠNG ÁN</div>
      <div class="ct-compare-row ${aIsBest?'best':''}">
        <div class="ct-compare-dot"></div>
        <div class="ct-compare-name">Giảm 20% tổng bill</div>
        ${r.optA.applicable ? `<div class="ct-compare-saving">-${aSav} ₫</div>` : `<div class="ct-compare-na">Không áp dụng</div>`}
      </div>
      <div class="ct-compare-row ${bIsBest?'best':''}">
        <div class="ct-compare-dot"></div>
        <div class="ct-compare-name">Ghép nhóm Mua 2 Tặng 1 tối ưu</div>
        ${r.optB && r.optB.applicable ? `<div class="ct-compare-saving">-${bSav} ₫</div>` : `<div class="ct-compare-na">${r.n<3?'Cần ≥ 3 SP':'Không lợi hơn'}</div>`}
      </div>
    </div>` : '';

  // [v10.85] Cập nhật card giá trung bình ở trên (chỉ hiện khi n=2)
  const tbCard = document.getElementById('ct-tb-card');
  if (tbCard) {
    if (r.n === 2) {
      const pp = ctRows.filter(v => v > 0);
      const tb = (pp[0] + pp[1]) / 2;
      document.getElementById('ct-tb-val').innerHTML = `${_ctFmtVN(tb)} <span>₫</span>`;
      tbCard.style.display = '';
    } else {
      tbCard.style.display = 'none';
    }
  }

  box.innerHTML = `
    <div class="ct-best">
      <div class="ct-best-head">
        <div class="ct-best-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
        </div>
        <div class="ct-best-title-wrap">
          <div class="ct-best-eyebrow">PHƯƠNG ÁN TỐI ƯU</div>
          <div class="ct-best-name">${escHtml(best.ten)}</div>
        </div>
      </div>
      <div class="ct-best-stats">
        <div class="ct-best-stat saving">
          <div class="ct-best-stat-lbl">KH TIẾT KIỆM</div>
          <div class="ct-best-stat-val">-${_ctFmtVN(best.saving)} <small>₫</small></div>
          <div class="ct-best-stat-lbl" style="margin-top:2px">≈ ${best.pct.toFixed(1)}%</div>
        </div>
        <div class="ct-best-stat paid">
          <div class="ct-best-stat-lbl">KH THANH TOÁN</div>
          <div class="ct-best-stat-val">${_ctFmtVN(best.paid)} <small>₫</small></div>
          <div class="ct-best-stat-lbl" style="margin-top:2px">từ ${_ctFmtVN(r.total)} ₫</div>
        </div>
      </div>
      <div class="ct-order-title">Cách sắp xếp trên máy bán hàng</div>
      ${arrangeHtml}
    </div>
    ${compareHtml}
  `;
}

// Helper: tra giá của 1 SP theo index (dùng trong render)
function _ctPriceAt(r, idx){
  return ctRows.filter(v => v > 0)[idx];
}
