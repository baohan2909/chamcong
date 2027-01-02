/* ════════════════════════════════════════════════════════════════════════════
 *  [v13.41] NHÂN VIÊN AI — Sprint B1
 *  Page chat ChatGPT-style + floating button + session sidebar + agent call
 * ════════════════════════════════════════════════════════════════════════════ */

let nvaiCurrentSession = null;  // {id, tieu_de, message_count}
let nvaiSessionList = [];
let nvaiMessages = [];           // [{role, content, tool_calls, meta, created_at}]
let nvaiSending = false;

// Show floating button cho ADMIN sau khi login
function nvaiInitFab(){
  const fab = document.getElementById('nvai-fab');
  const menu = document.getElementById('menu-nvai');
  if (!fab) return;
  const isAdmin = (typeof SESSION !== 'undefined' && SESSION && SESSION.vaiTro === 'ADMIN');
  fab.style.display = isAdmin ? '' : 'none';
  if (menu) menu.style.display = isAdmin ? '' : 'none';
}

// Hook vào khi page load
if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(nvaiInitFab, 1500); // chờ SESSION load
  });
  // Re-check sau mỗi 2s đầu phòng race
  let nvaiTries = 0;
  const iv = setInterval(() => {
    nvaiInitFab();
    nvaiTries++;
    if (nvaiTries > 5) clearInterval(iv);
  }, 1000);
}

// Page init khi vào page-nvai
window.nvaiPageInit = async function(){
  const isAdmin = (typeof SESSION !== 'undefined' && SESSION && SESSION.vaiTro === 'ADMIN');
  if (!isAdmin) {
    showToast && showToast('Tính năng dành cho ADMIN', 'warn');
    goToPage('home');
    return;
  }
  // [v13.53] Ẩn FAB + bottom-nav chắc chắn khi ở page nvai (class trên body
  // override mọi CSS) → ô chat dính đáy, bàn phím không bị nav che/đẩy.
  const fab = document.getElementById('nvai-fab');
  if (fab) fab.style.display = 'none';
  document.body.classList.add('nvai-active');
  // [v13.58] Ép chiều cao trang chat = vùng NHÌN THẤY (visualViewport) - header cứng.
  //   Nhờ vậy ô nhập luôn SÁT đáy/bàn phím (không hở), header cứng vẫn cố định trên.
  const _vvFit = () => {
    if (!document.body.classList.contains('nvai-active')) return;
    const page = document.getElementById('page-nvai');
    if (!page) return;
    const vv = window.visualViewport;
    const vh = vv ? vv.height : window.innerHeight;
    // [v19] đầu app + băng tên trang như mọi trang; bàn phím mở thì khung chat phủ lên đầu app cho rộng chỗ
    const go = vh < window.innerHeight * 0.78 || vh < window.screen.height * 0.6;
    document.body.classList.toggle('nvai-go', go);
    const mh = document.getElementById('main-header');
    const bang = typeof nsBangCao === 'function' ? nsBangCao() : 0;
    const dau = (!go && mh) ? mh.offsetHeight + (bang ? bang + 10 : -1) : 0;   // thẻ tên trang: lề trên 2 + hở dưới 8
    page.style.setProperty('--nv-dau', ((!go && mh) ? mh.offsetHeight : 0) + 'px');   // ngăn lịch sử chừa đầu app
    page.style.height = Math.max(220, Math.round(vh) - dau) + 'px';
    page.style.top = ((vv ? Math.round(vv.offsetTop) : 0) + dau) + 'px';
  };
  window._nvaiVVFit = _vvFit;
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', _vvFit);
    window.visualViewport.addEventListener('scroll', _vvFit);
  }
  _vvFit();
  setTimeout(_vvFit, 150);
  setTimeout(_vvFit, 500);
  const nav = document.querySelector('.bottom-nav');
  if (nav) nav.style.display = 'none';
  await nvaiLoadSessions();
};

// Hook khi rời page nvai → show FAB + bottom-nav lại
window.nvaiPageLeave = function(){
  document.body.classList.remove('nvai-active', 'nvai-go');
  if (window._nvaiVVFit && window.visualViewport) {
    window.visualViewport.removeEventListener('resize', window._nvaiVVFit);
    window.visualViewport.removeEventListener('scroll', window._nvaiVVFit);
  }
  window._nvaiVVFit = null;
  const _pg = document.getElementById('page-nvai');
  if (_pg) { _pg.style.height = ''; _pg.style.top = ''; }
  if (typeof _nvaiStreamTimer !== 'undefined' && _nvaiStreamTimer) { clearTimeout(_nvaiStreamTimer); _nvaiStreamTimer = null; }
  // [v13.62] Chỉ hiện lại bottom-nav nếu trang hiện tại KHÔNG thuộc nhóm ẩn nav
  // (home + các page đơn hàng có header riêng, ẩn nav để bàn phím không đẩy thanh nav).
  const _hideNav = ['home'];
  const _cur = (typeof currentPage !== 'undefined') ? currentPage : '';
  const nav = document.querySelector('.bottom-nav');
  if (nav && _hideNav.indexOf(_cur) === -1) nav.style.display = '';
  if (_hideNav.indexOf(_cur) === -1) nvaiInitFab();
};

async function nvaiLoadSessions(){
  try {
    const { data, error } = await supa.rpc('fn_chat_session_list', { p_ma_nv: SESSION.ma, p_limit: 30 });
    if (error) throw error;
    nvaiSessionList = Array.isArray(data) ? data : [];
    nvaiRenderSessionList();
  } catch(e){
    const box = document.getElementById('nvai-session-list');
    if (box) box.innerHTML = `<div class="nvai-rong loi">Lỗi: ${escHtml(e.message)}</div>`;
  }
}

function nvaiRenderSessionList(){
  const box = document.getElementById('nvai-session-list');
  if (!box) return;
  if (nvaiSessionList.length === 0) {
    box.innerHTML = '<div class="nvai-rong">Chưa có cuộc nào</div>';
    return;
  }
  let moc = '';   // nhóm theo thời gian: Hôm nay · Hôm qua · 7 ngày qua · Cũ hơn
  box.innerHTML = nvaiSessionList.map(s => {
    const isActive = nvaiCurrentSession && nvaiCurrentSession.id === s.id;
    const t = new Date(s.updated_at);
    const tStr = nvaiFmtAgo(t);
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const lui = Math.ceil((d0 - t) / 86400000), m = lui <= 0 ? 'Hôm nay' : lui === 1 ? 'Hôm qua' : lui <= 7 ? '7 ngày qua' : 'Cũ hơn';
    const dau = m !== moc ? `<div class="nvai-moc">${m}</div>` : ''; moc = m;
    return dau + `<div class="nvai-sess-row ${isActive?'active':''}" onclick="nvaiOpenSession('${s.id}')">
      <div class="nvai-sess-ttl">${escHtml(s.tieu_de || 'Không tên')}</div>
      <div class="nvai-sess-meta">${tStr} · ${s.message_count||0} tin</div>
      <button class="nvai-sess-del" onclick="event.stopPropagation(); nvaiDeleteSession('${s.id}')" title="Xóa" aria-label="Xóa cuộc hội thoại"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button>
    </div>`;
  }).join('');
}

function nvaiFmtAgo(t){
  const diff = Date.now() - t.getTime();
  const min = Math.floor(diff/60000);
  if (min < 1) return 'Vừa xong';
  if (min < 60) return min + ' phút trước';
  const h = Math.floor(min/60);
  if (h < 24) return h + ' giờ trước';
  const d = Math.floor(h/24);
  if (d < 7) return d + ' ngày trước';
  return pad(t.getDate())+'/'+pad(t.getMonth()+1);
}

window.nvaiNewChat = function(){
  nvaiCurrentSession = null;
  nvaiMessages = [];
  nvaiRenderSessionList();
  const list = document.getElementById('nvai-msg-list');
  if (list) {
    list.innerHTML = `<div class="nvai-welcome">
      <div class="nvai-welcome-ttl">Xin chào, em là Nhân viên AI của anh.</div>
      <div class="nvai-welcome-sub">Em hiểu data toàn hệ thống Nón Sơn: nhân sự, chấm công, lịch ca, bàn giao, sự vụ. Anh hỏi tự nhiên, em truy vấn data thật và trả lời.</div>
      <div class="nvai-suggest-grid">
        <button class="nvai-suggest" onclick="nvaiSendSuggest('Cho anh xem tổng quan hệ thống hôm nay')">Tổng quan hệ thống hôm nay</button>
        <button class="nvai-suggest" onclick="nvaiSendSuggest('Hôm nay có ai đi trễ hoặc chưa chấm công không?')">Ai đi trễ hôm nay?</button>
        <button class="nvai-suggest" onclick="nvaiSendSuggest('Liệt kê các sự vụ khẩn cấp đang còn mở')">Sự vụ khẩn cấp đang mở</button>
        <button class="nvai-suggest" onclick="nvaiSendSuggest('Top 5 cửa hàng có nhiều sự vụ nhất 7 ngày qua')">Top CH nhiều vấn đề</button>
      </div>
    </div>`;
  }
};

window.nvaiOpenSession = async function(sid){
  try {
    const { data, error } = await supa.rpc('fn_chat_message_list', { p_session_id: sid, p_ma_nv: SESSION.ma });
    if (error || (data && data.ok === false)) throw new Error((data&&data.error)||(error||{}).message);
    nvaiCurrentSession = nvaiSessionList.find(s => s.id === sid);
    nvaiMessages = data.messages || [];
    nvaiRenderSessionList();
    nvaiRenderMessages();
  } catch(e){ showToast(e.message, 'warn'); }
};

window.nvaiDeleteSession = async function(sid){
  if (!await appConfirm('Xóa cuộc hội thoại này? Không thể hoàn tác.', { title:'Xóa hội thoại', okLabel:'Xóa', danger:true })) return;
  try {
    const { data, error } = await supa.rpc('fn_chat_session_delete', { p_id: sid, p_ma_nv: SESSION.ma });
    if (error || (data && data.ok === false)) throw new Error((data&&data.error)||(error||{}).message);
    if (nvaiCurrentSession && nvaiCurrentSession.id === sid) nvaiNewChat();
    await nvaiLoadSessions();
  } catch(e){ showToast(e.message, 'warn'); }
};

function nvaiRenderMessages(){
  const list = document.getElementById('nvai-msg-list');
  if (!list) return;
  if (nvaiMessages.length === 0) {
    nvaiNewChat();
    return;
  }
  list.innerHTML = nvaiMessages.map(m => nvaiRenderMsg(m)).join('');
  // Scroll to bottom
  setTimeout(() => { list.scrollTop = list.scrollHeight; }, 50);
}

function nvaiRenderMsg(m){
  if (m.role === 'user') {
    return `<div class="nvai-msg user"><div class="nvai-bubble user">${escHtml(m.content||'')}</div></div>`;
  }
  if (m.role === 'assistant') {
    const tcCount = Array.isArray(m.tool_calls) ? m.tool_calls.length : 0;
    const tokens = m.meta && m.meta.tokens_out ? m.meta.tokens_out : null;
    const model = m.meta && m.meta.model ? (m.meta.model.includes('haiku') ? 'Haiku' : 'Sonnet') : '';
    const body = nvaiFormatMarkdown(m.content || '');
    return `<div class="nvai-msg assistant">
      <div class="nvai-avatar">AI</div>
      <div class="nvai-bubble assistant">
        <div class="nvai-tool-hint">Nhân viên AI</div>
        <div class="nvai-content">${body}</div>
        ${(model||tokens)?`<div class="nvai-meta-foot">${model}${tokens?' · '+tokens+' token':''}</div>`:''}
      </div>
    </div>`;
  }
  return '';
}

// Markdown lite: **bold**, *italic*, `code`, list "- ", line break
function nvaiFormatMarkdown(text){
  let s = escHtml(text||'');
  // [v19] Bảng | a | b | → bảng thật (cuộn ngang trong khung); giữ chỗ bằng dấu riêng để bước xuống dòng bên dưới không chèn <br> vào bảng
  const bang = [];
  s = s.replace(/^[ \t]*\|.*\|[ \t]*\n[ \t]*\|[ \t:|-]+\|[ \t]*(?:\n[ \t]*\|.*\|[ \t]*)*/gm, m => {
    const o = d => d.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim());
    const dong = m.trim().split('\n'), dau = o(dong[0]);
    const so = dau.map((_, i) => dong.slice(2).every(d => /^[\s\d.,%+\-–—đ]*$/.test((o(d)[i] || '').replace(/\*/g, ''))));
    const ve = (t, d) => '<tr>' + dau.map((_, i) => '<' + t + (i === 0 ? ' class="trai"' : so[i] ? '' : ' class="trai"') + '>' + (d[i] || '') + '</' + t + '>').join('') + '</tr>';
    bang.push('<div class="nvai-bang nsh-bang-khung"><table class="nsh-bang"><thead>' + ve('th', dau) + '</thead><tbody>' + dong.slice(2).map(d => ve('td', o(d))).join('') + '</tbody></table></div>');
    return '\n\u0001' + (bang.length - 1) + '\u0001\n';
  });
  // Bold
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  // Italic
  s = s.replace(/(?<![\*])\*([^*\n]+)\*(?![\*])/g, '<i>$1</i>');
  // Inline code
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // List items
  s = s.replace(/^- (.+)$/gm, '<li>$1</li>');
  s = s.replace(/(<li>[\s\S]+?<\/li>)/g, m => '<ul>'+m+'</ul>');
  // Headings
  s = s.replace(/^### (.+)$/gm, '<h4>$1</h4>');
  s = s.replace(/^## (.+)$/gm, '<h3>$1</h3>');
  // [v13.60] Giữ ngắt đoạn cho rõ ràng (xuống dòng), chỉ bỏ dòng trống thừa (3+ → 2)
  s = s.replace(/\n{3,}/g, '\n\n');
  s = s.replace(/\n\n/g, '<br><br>');
  s = s.replace(/\n/g, '<br>');
  // Bỏ <br> dư ngay quanh khối list/heading (tránh khoảng trống lớn)
  s = s.replace(/<br>\s*(<(?:ul|h3|h4))/g, '$1');
  s = s.replace(/(<\/(?:ul|h3|h4)>)\s*<br>/g, '$1');
  s = s.replace(/(?:<br>\s*)*\u0001(\d+)\u0001(?:\s*<br>)*/g, (m, i) => bang[+i].replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'));
  return s;
}

window.nvaiOnKey = function(e){
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    nvaiSendMessage();
  }
};

window.nvaiAutoResize = function(el){
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 200) + 'px';
};

window.nvaiSendSuggest = function(text){
  const input = document.getElementById('nvai-input');
  if (input) {
    input.value = text;
    nvaiAutoResize(input);
  }
  nvaiSendMessage();
};

window.nvaiSendMessage = async function(){
  if (nvaiSending) return;
  const input = document.getElementById('nvai-input');
  if (!input) return;
  const text = (input.value || '').trim();
  if (!text) return;
  
  // Push user msg vào UI ngay
  nvaiMessages.push({ role: 'user', content: text, created_at: new Date().toISOString() });
  nvaiRenderMessages();
  
  input.value = '';
  nvaiAutoResize(input);
  nvaiSending = true;
  nvaiAddThinkingBubble();
  document.getElementById('nvai-send-btn').disabled = true;
  
  try {
    // Build history (loại trừ message user vừa thêm, sẽ truyền riêng)
    const history = nvaiMessages.slice(0, -1).filter(m => m.role === 'user' || m.role === 'assistant').map(m => ({
      role: m.role,
      content: m.content || ''
    }));
    
    const { data: result, error: invokeErr } = await supa.functions.invoke('ai-agent', {
      body: {
        ma_nv: SESSION.ma,
        session_id: nvaiCurrentSession?.id || null,
        user_message: text,
        history
      }
    });
    if (invokeErr) throw new Error(invokeErr.message || 'Lỗi kết nối AI');
    if (!result || !result.ok) throw new Error((result && result.error) || 'Lỗi AI');
    
    // Update session_id (nếu tạo mới)
    if (!nvaiCurrentSession && result.session_id) {
      nvaiCurrentSession = { id: result.session_id, tieu_de: text.slice(0,60), message_count: 2 };
    }
    
    // Append assistant
    nvaiMessages.push({
      role: 'assistant',
      content: result.reply,
      tool_calls: result.tool_calls_detail || null,
      meta: {
        model: result.model,
        tokens_in: result.tokens?.input,
        tokens_out: result.tokens?.output
      },
      created_at: new Date().toISOString()
    });
    
    nvaiRemoveThinkingBubble();
    nvaiRenderMessages();
    nvaiStreamLastAssistant(result.reply);  // [v13.54] chữ chạy từ từ như ChatGPT
    await nvaiLoadSessions();  // refresh sidebar
    
  } catch(e){
    nvaiRemoveThinkingBubble();
    nvaiMessages.push({
      role: 'assistant',
      content: 'Lỗi: ' + e.message,
      created_at: new Date().toISOString()
    });
    nvaiRenderMessages();
  } finally {
    nvaiSending = false;
    document.getElementById('nvai-send-btn').disabled = false;
  }
};

function nvaiAddThinkingBubble(){
  const list = document.getElementById('nvai-msg-list');
  if (!list) return;
  const b = document.createElement('div');
  b.id = 'nvai-thinking';
  b.className = 'nvai-msg assistant';
  b.innerHTML = `<div class="nvai-avatar">AI</div>
    <div class="nvai-bubble assistant"><div class="nvai-typing"><span></span><span></span><span></span></div></div>`;
  list.appendChild(b);
  list.scrollTop = list.scrollHeight;
}
function nvaiRemoveThinkingBubble(){
  const b = document.getElementById('nvai-thinking');
  if (b) b.remove();
}

// [v13.54] Hiệu ứng chữ chạy từ từ (như ChatGPT) cho câu trả lời mới nhất
let _nvaiStreamTimer = null;
function nvaiStreamLastAssistant(fullText){
  if (_nvaiStreamTimer) { clearTimeout(_nvaiStreamTimer); _nvaiStreamTimer = null; }
  const list = document.getElementById('nvai-msg-list');
  if (!list || !fullText) return;
  const conts = list.querySelectorAll('.nvai-msg.assistant .nvai-content');
  const el = conts[conts.length - 1];
  if (!el) return;
  // Tách theo từ (giữ khoảng trắng) để chạy mượt, không quá chậm
  const tokens = String(fullText).split(/(\s+)/);
  let i = 0;
  el.textContent = '';
  el.classList.add('nvai-streaming');
  const nearBottom = () => (list.scrollHeight - list.scrollTop - list.clientHeight) < 90;
  function step(){
    el.textContent += tokens.slice(i, i + 2).join('');  // 2 token/nhịp
    i += 2;
    if (nearBottom()) list.scrollTop = list.scrollHeight;
    if (i < tokens.length) {
      _nvaiStreamTimer = setTimeout(step, 16);
    } else {
      el.innerHTML = nvaiFormatMarkdown(fullText);  // format markdown đầy đủ khi xong
      el.classList.remove('nvai-streaming');
      _nvaiStreamTimer = null;
      if (nearBottom()) list.scrollTop = list.scrollHeight;
    }
  }
  step();
}

// [v13.41.2] Toggle drawer session list (mobile)
window.nvaiToggleSessionDrawer = function(){
  const sb = document.getElementById('nvai-sidebar');
  const bd = document.getElementById('nvai-drawer-bd');
  if (!sb || !bd) return;
  const isOpen = sb.classList.contains('open');
  if (isOpen) {
    sb.classList.remove('open');
    bd.classList.remove('open');
  } else {
    sb.classList.add('open');
    bd.classList.add('open');
  }
};

// [v13.41.2] Update title mobile bar khi đổi session
function nvaiUpdateMobileBarTtl(){
  const el = document.getElementById('nvai-mb-ttl');
  if (!el) return;
  el.textContent = nvaiCurrentSession?.tieu_de || 'Cuộc hội thoại mới';
}

// Hook: tự đóng drawer khi click session
const _origOpenSession = window.nvaiOpenSession;
window.nvaiOpenSession = async function(sid){
  await _origOpenSession(sid);
  // Đóng drawer sau khi mở
  const sb = document.getElementById('nvai-sidebar');
  const bd = document.getElementById('nvai-drawer-bd');
  if (sb) sb.classList.remove('open');
  if (bd) bd.classList.remove('open');
  nvaiUpdateMobileBarTtl();
};

// Hook: update title khi new chat
const _origNewChat = window.nvaiNewChat;
window.nvaiNewChat = function(){
  _origNewChat();
  nvaiUpdateMobileBarTtl();
  // Đóng drawer trên mobile
  const sb = document.getElementById('nvai-sidebar');
  const bd = document.getElementById('nvai-drawer-bd');
  if (sb) sb.classList.remove('open');
  if (bd) bd.classList.remove('open');
};
