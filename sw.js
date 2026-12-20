// Lưu toàn bộ app vào máy để học khi không có mạng.
// Đổi VERSION mỗi khi cập nhật để iPhone tải bản mới.
const VERSION = 'tibo-v13';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'games.js', 'manifest.json',
  'data/levels.js', 'data/kanji.js', 'data/strokes.js', 'data/n5/vocab.js', 'data/n5/vocab2.js', 'data/n5/grammar.js', 'data/n5/grammar2.js',
  'data/n4/vocab.js', 'data/n4/vocab2.js', 'data/n4/grammar.js', 'data/n4/grammar2.js',
  'data/n3/vocab.js', 'data/n3/grammar.js', 'data/n3/grammar2.js', 'data/n3/grammar3.js', 'data/n3/reading.js',
  'img/hero.jpg', 'img/icon-192.png', 'img/icon-512.png', 'img/apple-touch-icon.png',
  ...['vui','nghi','ngac','hoang','buon','tinh','lo','cuoi'].map(n => `img/tibo_${n}.jpg`),
  ...['gian','doi','buon','ngac','so','toimo','ngu','me','cute'].map(n => `img/wisp_${n}.jpg`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Mạng trước (để có bản mới nhất), mất mạng thì dùng bản đã lưu.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
