/**
 * Nón Sơn — Service Worker
 * Strategy:
 *   - HTML (index.html, /) : NETWORK-FIRST (luôn lấy bản mới khi có mạng)
 *   - Static assets (icons, manifest) : STALE-WHILE-REVALIDATE
 *   - Supabase API : Never cached (always fresh)
 *
 * Update flow:
 *   1. Đổi CACHE_VERSION khi update HTML
 *   2. SW mới install ngầm
 *   3. Postmessage cho app → app hiển thị banner "Có bản mới"
 *   4. User bấm → skipWaiting + reload
 */

const CACHE_VERSION = 'nonson-v19.6';
const CACHE_NAME = `nonson-cache-${CACHE_VERSION}`;
// [ỔN ĐỊNH v18.49] Cache RIÊNG cho model khuôn mặt (self-host ~7.8MB) — BỀN qua mọi lần deploy
// (KHÔNG bị xoá khi đổi CACHE_VERSION). Chỉ đổi khi CHÍNH model đổi → khỏi tải lại 7.8MB mỗi deploy.
const MODEL_CACHE = 'nonson-face-models-v1';
// BH! 2026-12-15 (1): gốc app tính theo chỗ đặt sw.js → chạy cả /chamcong/ (github.io) lẫn / (chamcong.nonson.vn)
const GOC = new URL('./', self.location).pathname;

// Files cần precache cho offline (chỉ static assets quan trọng)
// CSS/JS không cần precache vì đã có cache-busting qua query string ?v=X.X
// và sẽ được cache runtime khi browser fetch lần đầu
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

// ─── INSTALL ──────────────────────────────────────────────────────────────
self.addEventListener('install', event => {
  // [v18.177] AUTO skipWaiting BẬT LẠI — SW mới chiếm quyền nền để app TỰ cập nhật (NV khỏi bấm banner).
  //   NHƯNG việc RELOAD trang được HOÃN tới THỜI ĐIỂM AN TOÀN (app chuyển nền/ẩn, hoặc camera/quét mặt
  //   vừa đóng) — xử lý ở js/core/03-router.js. => tự cập nhật mà KHÔNG văng giữa lúc chấm công.
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      // [v18.258] CẬP NHẬT NHANH: tải thẳng từ máy chủ (cache:'reload'), không lấy bản cũ trong bộ nhớ đệm trình duyệt (GitHub Pages giữ 10 phút)
      .then(cache => cache.addAll(PRECACHE_ASSETS.map(u => new Request(u, { cache: 'reload' }))).catch(err => {
        console.warn('[SW] Precache partial:', err);
      }))
  );
});

// ─── ACTIVATE — xóa cache cũ ──────────────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => (k !== CACHE_NAME && k.startsWith('nonson-cache-')) ||
                         (k !== MODEL_CACHE && k.startsWith('nonson-face-models-')))
            .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ─── FETCH ────────────────────────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  
  // Chỉ handle GET
  if (req.method !== 'GET') return;
  
  // Bỏ qua: Supabase API, GitHub raw, websocket, chrome-extension
  if (url.hostname.includes('supabase.co') ||
      url.hostname.includes('googleapis.com') ||
      url.protocol === 'chrome-extension:' ||
      url.protocol === 'ws:' || url.protocol === 'wss:') {
    return;
  }
  
  // HTML / navigation → NETWORK FIRST
  if (req.mode === 'navigate' || 
      (req.destination === 'document') ||
      url.pathname.endsWith('.html') ||
      url.pathname === GOC ||
      url.pathname + '/' === GOC) {
    event.respondWith(networkFirst(req));
    return;
  }
  
  // [ỔN ĐỊNH v18.49] Model khuôn mặt self-host (/face-models/) → CACHE-FIRST BỀN
  // Tải 1 lần lưu mãi (cache riêng, không xoá theo deploy) → quét mặt bật tức thì, hết phụ thuộc mạng.
  if (url.pathname.includes('/face-models/') || url.pathname.includes('/face2/')) {
    // [face v2] /face2/ (ort wasm + yunet + mobilefacenet) dùng CHUNG cache bền — tải 1 lần dùng mãi
    event.respondWith(cacheFirstModels(req));
    return;
  }

  // Static assets → STALE-WHILE-REVALIDATE
  if (url.pathname.match(/\.(png|jpg|jpeg|svg|webp|ico|woff2?|ttf|json)$/i)) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
  
  // [v19.1] css/js của app (có ?v=) → dùng NGAY bản trong máy, đồng thời hỏi lại máy chủ ngầm.
  //   Tên kho đệm đổi theo CACHE_VERSION nên bản mới luôn nạp tệp mới (mỗi lần phát hành PHẢI nâng ?v=).
  if (url.origin === self.location.origin && url.search.indexOf('v=') > 0 && /\.(css|js)$/i.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }

  // Default: try cache, fallback network
  event.respondWith(
    caches.match(req).then(r => r || fetch(req))
  );
});

// ─── Strategies ───────────────────────────────────────────────────────────
async function networkFirst(req) {
  try {
    // [v18.258] CẬP NHẬT NHANH: luôn hỏi lại máy chủ (cache:'no-cache' — so ETag, không tải lại nếu chưa đổi)
    //   thay vì dùng index.html cũ trong bộ nhớ đệm trình duyệt tới 10 phút sau mỗi lần đưa bản mới lên.
    const tuoi = req.mode === 'navigate'
      ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      : new Request(req, { cache: 'no-cache' });
    const fresh = await fetch(tuoi);
    if (fresh && fresh.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(req, fresh.clone());
    }
    return fresh;
  } catch (err) {
    const cached = await caches.match(req);
    if (cached) return cached;
    // Fallback: trả index.html cached nếu navigate fail
    if (req.mode === 'navigate') {
      const fallback = await caches.match(GOC + 'index.html');
      if (fallback) return fallback;
    }
    throw err;
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);
  const fetchPromise = fetch(req).then(resp => {
    if (resp && resp.status === 200) {
      cache.put(req, resp.clone());
    }
    return resp;
  }).catch(() => cached);
  return cached || fetchPromise;
}

// [ỔN ĐỊNH] Model khuôn mặt: CACHE-FIRST vào cache RIÊNG bền (MODEL_CACHE) — tải 1 lần dùng mãi,
// không phụ thuộc mạng cửa hàng, không bị xoá khi deploy. File model bất biến nên cache-first là chuẩn.
async function cacheFirstModels(req) {
  const cache = await caches.open(MODEL_CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  const fresh = await fetch(req);
  if (fresh && fresh.status === 200) cache.put(req, fresh.clone());
  return fresh;
}

// ─── Message handler — cho phép app ra lệnh skipWaiting ────────────────
self.addEventListener('message', event => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
  if (event.data && event.data.action === 'getVersion') {
    event.ports[0].postMessage({ version: CACHE_VERSION });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// [v18.260] WEB PUSH — máy chủ day-thong-bao đẩy mọi thong_bao (trigger push_thong_bao)
//   nội dung: { title, body, url, tag, id }. Luôn hiện thông báo (Safari bắt buộc mỗi lần đẩy phải hiện).
// ═══════════════════════════════════════════════════════════════════════════
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch(e) {
    payload = { title: 'Nón Sơn', body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'Nón Sơn · Thông báo';
  const options = {
    body: payload.body || '',
    icon: payload.icon || './icons/icon-192.png',
    badge: payload.badge || './icons/icon-192.png',
    tag: payload.tag || 'nonson-tb',
    renotify: true,
    data: { url: payload.url || './', id: payload.id || null }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// bấm thông báo: app đang mở → nhắn 'mo_url' để app tự vào đúng trang (không tải lại) rồi đưa lên trước;
// app đang đóng → mở cửa sổ mới đúng đường dẫn (link ?mo=chiase&dot=… do app xử lý lúc khởi động)
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || './', self.location.href).href;
  event.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if (new URL(c.url).origin !== self.location.origin) continue;
      try { c.postMessage({ action: 'mo_url', url }); } catch (e) {}
      if ('focus' in c) { try { await c.focus(); } catch (e) {} }
      return;
    }
    if (clients.openWindow) return clients.openWindow(url);
  })());
});
