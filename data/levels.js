// Kho dữ liệu theo cấp: mỗi file data/<cấp>/*.js ghi vào LV('<cấp>')
window.DATA = {};
window.LV = l => DATA[l] || (DATA[l] = { info: {}, vocab: {}, grammar: [], kanji: [] });
