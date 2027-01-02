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
    html += `<div class="nsb-gia">
      <i>${i+1}</i>
      <input type="text" inputmode="numeric" class="nsh-o ct-row-input" placeholder="0"
             value="${display}" data-idx="${i}" oninput="ctOnInput(${i}, this)" />
      <span>₫</span>
      ${ctRows.length > 1 ? `<button type="button" class="nsb-bo" onclick="ctDelRow(${i})" aria-label="Bỏ dòng"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>` : ''}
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
  const box = document.getElementById('ct-result'), tbCard = document.getElementById('ct-tb-card'), best = r.best, tien = n => _ctFmtVN(n) + ' ₫';
  // [v10.85] Giá trung bình 2 sản phẩm: chỉ hiện khi nhập đúng 2 giá
  if (tbCard) {
    tbCard.style.display = r.n === 2 ? '' : 'none';
    if (r.n === 2) document.getElementById('ct-tb-val').textContent = tien(r.total / 2);
  }
  if (validCount === 0) { box.innerHTML = '<div class="nsh-the nsh-trong">Nhập giá ít nhất 1 sản phẩm để xem gợi ý chương trình.</div>'; return; }
  if (!best.applicable) { box.innerHTML = `<div class="nsh-the nsh-trong">${escHtml(best.ten)}. Khách thanh toán nguyên giá <b>${tien(r.total)}</b>.</div>`; return; }

  // [v19.5] Cách xếp trên máy bán hàng = một bảng: thứ tự · cách tính · giá gốc · khách trả, dòng cuối cộng khớp
  let stt = 1;
  const dong = (nhan, lop, goc, tra) => `<tr><td><i class="stt">${stt++}</i></td><td class="trai"><em class="nsh-nhan-tt ${lop}">${nhan}</em></td><td class="tien">${goc === tra ? tien(goc) : '<s>' + tien(goc) + '</s>'}</td><td class="tien"><b>${tra > 0.5 ? tien(tra) : 'Tặng'}</b></td></tr>`;
  const nhom = (ten, phu, giam) => `<tr class="nhom"><td colspan="3"><b>${ten}</b>${phu ? `<span class="nsq-phu">${phu}</span>` : ''}</td><td>−${tien(giam)}</td></tr>`;
  let hang = '';
  (best.groups || []).forEach((g, i) => {
    hang += nhom(`Nhóm ${i + 1}: Mua 2 Tặng 1`, `Trung bình 2 sản phẩm mua ${tien(g.tb)}` + (g.bu > 0.5 ? `, khách bù thêm ${tien(g.bu)}` : ', sản phẩm nhận không cao hơn nên được tặng'), g.savingGroup)
      + g.mua.map((m, k) => dong('Mua thứ ' + (k + 1), 'mo', _ctPriceAt(r, m), _ctPriceAt(r, m))).join('')
      + dong(g.bu > 0.5 ? 'Nhận, bù thêm' : 'Được tặng', 'dat', g.pNhan, g.bu > 0.5 ? g.bu : 0);
  });
  if (best.singles && best.singles.length) {
    hang += nhom(best.key === 'A' ? 'Giảm 20% tất cả sản phẩm' : 'Sản phẩm còn lại: giảm 20%', '', best.singles.reduce((t, x) => t + x.saving, 0))
      + best.singles.map(x => dong('Giảm ' + Math.round(x.rate * 100) + '%', '', x.p, x.paid)).join('');
  }
  const ss = (ten, pa, on, khong) => `<div class="nsb-ss-o ${on ? 'on' : ''}"><div>${ten}</div>${on ? '<em class="nsh-nhan-tt dat">Lợi nhất</em>' : ''}${pa && pa.applicable ? `<b>−${tien(pa.saving)}</b>` : `<small>${khong}</small>`}</div>`;
  box.innerHTML = `
    <div class="nsh-the">
      <div class="nsb-pa-ten">Phương án lợi nhất cho khách<b>${escHtml(best.ten)}</b></div>
      <div class="nsb-pa-so">
        <div class="chinh"><span>Khách thanh toán</span><b>${tien(best.paid)}</b></div>
        <div class="lai"><span>Khách tiết kiệm</span><b>${tien(best.saving)}</b><small>${best.pct.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}% giá gốc</small></div>
        <div><span>Tổng giá gốc</span><b>${tien(r.total)}</b><small>${r.n} sản phẩm</small></div>
      </div>
      <div class="nsb-xep">
        <h4>Cách sắp xếp trên máy bán hàng</h4>
        <table class="nsh-bang"><thead><tr><th>Thứ tự</th><th class="trai">Cách tính</th><th class="tien">Giá gốc</th><th class="tien">Khách trả</th></tr></thead>
        <tbody>${hang}<tr class="tong"><td></td><td class="trai">Tổng</td><td class="tien">${tien(r.total)}</td><td class="tien">${tien(best.paid)}</td></tr></tbody></table>
      </div>
    </div>
    ${r.n >= 2 ? `<div class="nsh-the nsb-ss"><h4>So sánh các phương án</h4>${ss('Giảm 20% tổng bill', r.optA, best.key === 'A', 'Không áp dụng')}${ss('Ghép nhóm Mua 2 Tặng 1', r.optB, best.key === 'B', r.n < 3 ? 'Cần từ 3 sản phẩm' : 'Không lợi hơn')}</div>` : ''}`;
}

// Helper: tra giá của 1 SP theo index (dùng trong render)
function _ctPriceAt(r, idx){
  return ctRows.filter(v => v > 0)[idx];
}
