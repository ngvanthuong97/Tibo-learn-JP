// Lưu toàn bộ app vào máy để học khi không có mạng.
// VERSION: đổi mỗi khi cập nhật code hoặc bài học, để iPhone tải bản mới.
// STATIC: hình và nét chữ (nặng, hiếm khi đổi), giữ lại qua các bản cập nhật. Chỉ đổi khi thay các file này.
const VERSION = 'tibo-v14', STATIC = 'tibo-tinh-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'games.js', 'manifest.json',
  'data/levels.js', 'data/kanji.js', 'data/n5/vocab.js', 'data/n5/vocab2.js', 'data/n5/grammar.js', 'data/n5/grammar2.js',
  'data/n4/vocab.js', 'data/n4/vocab2.js', 'data/n4/grammar.js', 'data/n4/grammar2.js',
  'data/n3/vocab.js', 'data/n3/grammar.js', 'data/n3/grammar2.js', 'data/n3/grammar3.js', 'data/n3/reading.js'];
const STATIC_FILES = ['data/strokes.js',
  'img/hero.jpg', 'img/icon-192.png', 'img/icon-512.png', 'img/apple-touch-icon.png',
  ...['vui','nghi','buon','tinh','lo','cuoi'].map(n => `img/tibo_${n}.jpg`),
  ...['buon','so','toimo','ngu','me','cute'].map(n => `img/wisp_${n}.jpg`)];
const isStatic = url => /\/(img\/|data\/strokes\.js)/.test(new URL(url).pathname);

async function precache() {
  await (await caches.open(VERSION)).addAll(FILES);
  const c = await caches.open(STATIC), have = new Set((await c.keys()).map(r => r.url));
  await c.addAll(STATIC_FILES.filter(f => !have.has(new URL(f, self.location).href)));
}
self.addEventListener('install', e => e.waitUntil(precache().then(() => self.skipWaiting())));
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== STATIC).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Tải từ mạng rồi lưu lại (không lưu trang lỗi)
async function fromNet(req, cache) {
  const r = await fetch(req);
  if (r.ok) { const copy = r.clone(); caches.open(cache).then(c => c.put(req, copy)).catch(() => { }); }
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const saved = () => caches.match(req, { ignoreSearch: true });
  if (isStatic(req.url)) {
    // Hình, nét chữ: dùng ngay bản đã lưu, đồng thời kiểm tra bản mới ở nền cho lần mở sau
    const net = fromNet(req, STATIC);
    e.waitUntil(net.catch(() => { }));
    e.respondWith(saved().then(r => r || net));
  } else {
    // Code, bài học: mạng trước (để có bản mới nhất), mất mạng thì dùng bản đã lưu
    e.respondWith(fromNet(req, VERSION).catch(saved));
  }
});
