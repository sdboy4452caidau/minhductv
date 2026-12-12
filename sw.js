// Service worker của Minh Đức.
// Mục đích chính: thỏa điều kiện "có hỗ trợ ngoại tuyến" để Chrome/Edge hiện icon Cài đặt
// trên thanh địa chỉ. Đồng thời cache nhẹ khung giao diện (app shell) để mở app nhanh hơn
// và không trắng trang khi mất mạng — KHÔNG cache dữ liệu phim/kênh (để luôn lấy bản mới).

const CACHE = 'md-shell-v1';
const SHELL = [
  './',
  './index.html',
  './css/style.css',
  './manifest.webmanifest',
  './assets/app-icon.svg',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Dữ liệu hay đổi (phim/kênh/code) luôn ưu tiên lấy mạng mới nhất.
  if (/\/js\/(movies|channels|app|data)\.js/.test(url.pathname)) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }

  // Khung giao diện: ưu tiên cache để mở nhanh/ngoại tuyến, nền âm thầm lấy bản mới cho lần sau.
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const fresh = fetch(e.request)
        .then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(e.request, res.clone()));
          return res;
        })
        .catch(() => cached);
      return cached || fresh;
    })
  );
});
