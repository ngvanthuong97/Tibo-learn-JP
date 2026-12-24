// Kho dữ liệu theo cấp: mỗi file data/<cấp>/*.js ghi vào LV('<cấp>')
window.DATA = {};
window.LV = l => DATA[l] || (DATA[l] = { info: {}, vocab: {}, grammar: [], kanji: [] });

// Ngữ pháp và bài đọc chỉ dùng ở cấp đang học nên tải khi cần.
// Từ vựng và Hán tự luôn nạp đủ 3 cấp (furigana, từ ví dụ của chữ Hán, huy hiệu dùng chung).
const LAZY = { n5: ['grammar', 'grammar2'], n4: ['grammar', 'grammar2'], n3: ['grammar', 'grammar2', 'grammar3', 'reading'] };
const loading = {};
// Nạp một file script, mỗi file chỉ nạp một lần; lỗi mạng thì lần gọi sau thử lại
function loadScript(src) {
  return loading[src] || (loading[src] = new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = src; s.async = false;
    s.onload = ok; s.onerror = () => { delete loading[src]; s.remove(); fail(new Error(src)); };
    document.head.appendChild(s);
  }));
}
const loadLevelData = k => Promise.all(LAZY[k].map(f => loadScript(`data/${k}/${f}.js`)));
// Tải sớm cấp đang học, song song với phần còn lại của app
(() => {
  let k; try { k = JSON.parse(localStorage.getItem('tibo-n4-v1')).lv; } catch { }
  loadLevelData(LAZY[k] ? k : 'n5').catch(() => { });
})();
