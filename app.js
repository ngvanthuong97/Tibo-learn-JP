// Tibo & Wisp học tiếng Nhật — toàn bộ logic app (không cần server, lưu tiến độ trên máy)
'use strict';

// ---------- Dữ liệu theo cấp ----------
const LEVELS = [
  { k: 'n5', name: 'N5', book: 'Minna no Nihongo I' },
  { k: 'n4', name: 'N4', book: 'Minna no Nihongo II' },
  { k: 'n3', name: 'N3', book: 'Minna no Nihongo Trung cấp I' }
];
const LD = {}, ALLV = [], ALLG = [], ALLK = [];
for (const L of LEVELS) {
  const d = DATA[L.k];
  if (!d || !Object.keys(d.vocab).length) { L.soon = true; continue; }
  const lessons = Object.keys(d.vocab).map(Number).sort((a, b) => a - b);
  const vs = [];
  for (const bai of lessons) d.vocab[bai].forEach(w => vs.push({ id: `v${bai}-${w[0]}`, lv: L.k, bai, k: w[0], r: w[1], hv: w[2], m: w[3], e: w[4] }));
  const gs = d.grammar.map(g => ({ ...g, id: 'g' + g.id, lv: L.k }));
  const ks = (d.kanji || []).map(r => ({ id: 'k' + r[0], lv: L.k, c: r[0], hv: r[1], on: r[2], kun: r[3], m: r[4], bai: r[5] }));
  LD[L.k] = { ...L, lessons, V: vs, G: gs, K: ks, info: d.info, read: d.read || {} };
  ALLV.push(...vs); ALLG.push(...gs); ALLK.push(...ks);
}
const VBY = Object.fromEntries(ALLV.map(v => [v.id, v]));
const GBY = Object.fromEntries(ALLG.map(g => [g.id, g]));
const KBY = Object.fromEntries(ALLK.map(k => [k.id, k]));
const ITEM = id => VBY[id] || GBY[id] || KBY[id];
const bn = b => b > 100 ? b - 100 : b; // N3 đánh số nội bộ 101–112, hiển thị Bài 1–12
const byLesson = bai => ALLV.filter(x => x.bai === bai);

// ---------- Lưu trữ (giữ khóa cũ để không mất tiến độ N4) ----------
const KEY = 'tibo-n4-v1';
const DEF = { s: {}, star: {}, xp: {}, hist: [], step: {}, lv: '', set: { hv: true, sound: true, voice: true, autostar: true, reading: true, goal: 50, revmax: 30, theme: 'auto' } };
let S;
try { S = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY) || '{}')); S.set = Object.assign({}, DEF.set, S.set); }
catch { S = structuredClone(DEF); }
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const dkey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const today = () => dkey(Date.now());
const st = id => S.s[id] || (S.s[id] = { c: 0, w: 0, box: 0, t: 0 });
const box = id => (S.s[id] ? S.s[id].box : 0);
const learned = id => box(id) >= 3;
function addXP(n) { const d = today(); S.xp[d] = (S.xp[d] || 0) + n; }
function streak() {
  let n = 0; const d = new Date();
  if (!S.xp[today()]) d.setDate(d.getDate() - 1);
  for (;;) { if (S.xp[dkey(d)]) { n++; d.setDate(d.getDate() - 1); } else break; }
  return n;
}

// Ôn tập lặp lại ngắt quãng: đúng thì giãn 1 → 3 → 7 → 16 → 35 ngày, sai thì ôn lại ngay hôm nay
const INT = [0, 1, 3, 7, 16, 35];
function sched(s) { s.due = dkey(Date.now() + INT[s.box] * 864e5); }
function dueOf(id) { const s = S.s[id]; if (!s) return null; return s.due || dkey((s.t || Date.now()) + INT[s.box] * 864e5); }
const isDue = id => { const d = dueOf(id); return !!d && d <= today(); };
function dueItems() {
  return [...V, ...G, ...K].filter(x => isDue(x.id)).sort((a, b) => (dueOf(a.id) < dueOf(b.id) ? -1 : dueOf(a.id) > dueOf(b.id) ? 1 : box(a.id) - box(b.id)));
}
function record(id, ok) {
  const s = st(id); s.t = Date.now();
  if (ok) { s.c++; s.box = Math.min(5, s.box + 1); addXP(10); sched(s); bump('rev'); if (id[0] === 'k') bump('kj'); return ''; }
  s.w++; s.box = 0; sched(s);
  if (S.set.autostar && s.w >= 2 && !S.star[id]) { S.star[id] = Date.now(); return 'star'; }
  return '';
}

// ---------- Cấp đang học ----------
let LVL, V, G, K, LESSONS, INFO, READ;
const QZ = { sel: new Set(), what: 'both', src: 'all', n: 20, exam: false };
function setLevel(k) {
  if (!LD[k]) k = 'n4';
  LVL = LD[k]; V = LVL.V; G = LVL.G; K = LVL.K; LESSONS = LVL.lessons; INFO = LVL.info; READ = LVL.read;
  if (S.lv !== k) { S.lv = k; save(); }
  QZ.sel = new Set([LESSONS[0]]);
}
setLevel(S.lv || (Object.keys(S.s).some(id => (ITEM(id) || {}).lv === 'n4') ? 'n4' : 'n5'));

// ---------- Tiện ích ----------
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const IMG = n => `img/${n}.jpg`;
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const clean = s => s.replace(/[～\[\]]/g, '').replace(/な$/, '');
let toastT;
function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>` + (undo ? '<button id="undo">Hoàn tác</button>' : '');
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3500);
  if (undo) $('#undo').onclick = () => { undo(); t.classList.remove('on'); };
}
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti';
  box.innerHTML = Array.from({ length: 28 }, () => `<i style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * .6).toFixed(2)}s;background:${pick(['#F6A73E', '#7E4996', '#7FA34A', '#D9622B', '#DBA455', '#8fb8e6'])}"></i>`).join('');
  document.body.appendChild(box); setTimeout(() => box.remove(), 2600);
}

// Giao diện sáng / tối
function applyTheme() {
  document.documentElement.dataset.theme = S.set.theme;
  const dark = S.set.theme === 'dark' || (S.set.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]').content = dark ? '#221a29' : '#FFF6E8';
}
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// Phát âm bằng giọng tiếng Nhật có sẵn trên máy
let jaVoice = null;
function loadVoice() { const vs = speechSynthesis.getVoices(); jaVoice = vs.find(v => v.lang === 'ja-JP' && /Kyoko|O-ren|Otoya/.test(v.name)) || vs.find(v => v.lang && v.lang.startsWith('ja')) || null; }
if ('speechSynthesis' in window) { loadVoice(); speechSynthesis.onvoiceschanged = loadVoice; }
function speak(text, force) {
  if (!('speechSynthesis' in window) || (!S.set.voice && !force)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean(text)); u.lang = 'ja-JP'; u.rate = 0.9; if (jaVoice) u.voice = jaVoice;
  speechSynthesis.speak(u);
}
// Tiếng "ting" khi đúng, "bụp" khi sai
let AC;
function beep(ok) {
  if (!S.set.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [880, 1320] : [220, 170];
    notes.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = ok ? 'sine' : 'triangle'; o.frequency.value = f;
      const t0 = AC.currentTime + i * 0.11; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + 0.22);
    });
  } catch { }
}

// ---------- Điều hướng ----------
let tab = 'home';
const TABS = [['home', '🏠', 'Học'], ['quiz', '🎯', 'Luyện'], ['kanji', '漢', 'Hán tự'], ['star', '⭐', 'Sổ tay'], ['prog', '👤', 'Tôi']];
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, i, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}"><b>${i}</b>${n}</button>`).join('');
  $('#tabs').querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
}
function go(t) { tab = t; document.body.classList.remove('full'); stopTimer(); renderTabs(); ({ home: Home, quiz: QuizSetup, kanji: KanjiHome, star: Stars, prog: Progress, set: Settings })[t](); scrollTo(0, 0); }
function view(html, full) { document.body.classList.toggle('full', !!full); $('#app').innerHTML = html; }
const on = (sel, fn) => document.querySelectorAll(sel).forEach(el => el.onclick = e => fn(el, e));
function levelBar() {
  return `<div class="lvbar">${LEVELS.map(L => `<button data-lv="${L.k}" class="${S.lv === L.k ? 'on' : ''} ${L.soon ? 'soon' : ''}">${L.name}${L.soon ? ' 🔒' : ''}</button>`).join('')}</div>`;
}
function bindLevel(rerender) {
  on('[data-lv]', el => {
    const k = el.dataset.lv;
    if (!LD[k]) return toast(`${k.toUpperCase()} sẽ sớm có nhé!`);
    if (k === S.lv) return;
    setLevel(k); rerender(); toast(`Đã chuyển sang ${LVL.name} · ${LVL.book}`);
  });
}

// ---------- Các bước của một bài ----------
const STEPS = [['new', '🃏', 'Từ mới'], ['vp', '✏️', 'Luyện từ'], ['kj', '漢', 'Chữ Hán'], ['gr', '📘', 'Ngữ pháp'], ['gp', '🧩', 'Luyện ngữ pháp'], ['li', '🎧', 'Nghe'], ['te', '🏁', 'Kiểm tra bài']];
const RD_STEP = ['rd', '📖', 'Đọc hiểu'];
const stepsOf = bai => READ && READ[bai] ? [...STEPS.slice(0, -1), RD_STEP, STEPS[STEPS.length - 1]] : STEPS;
const skey = bai => `${S.lv}-${bai}`;
const stepDone = (bai, k) => (S.step[skey(bai)] || []).includes(k);
const stepsDone = bai => stepsOf(bai).filter(([k]) => stepDone(bai, k)).length;
const crowned = bai => stepDone(bai, 'te');
function markStep(bai, k) {
  const a = S.step[skey(bai)] || (S.step[skey(bai)] = []);
  if (!a.includes(k)) { a.push(k); addXP(5); bump('step'); save(); return true; }
  return false;
}
function nextLesson() {
  for (const b of LESSONS) { const i = stepsOf(b).findIndex(([k]) => !stepDone(b, k)); if (i >= 0) return { bai: b, i }; }
  return null;
}
function lessonStats(bai) {
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai);
  return { v: pct(vs.filter(v => learned(v.id)).length, vs.length), g: gs.length ? pct(gs.filter(g => learned(g.id)).length, gs.length) : null, nv: vs.length, ng: gs.length };
}

// ---------- Trang Học: Hôm nay + lộ trình ----------
function ring(p, inner, cls = '') { return `<span class="ring ${cls}" style="--p:${Math.min(100, p)}%"><i>${inner}</i></span>`; }
const CHOPEN = {};
function Home() {
  const xpT = S.xp[today()] || 0, sk = streak(), due = dueItems(), nx = nextLesson();
  const greet = xpT >= S.set.goal ? 'Xong mục tiêu hôm nay rồi! すごい! 🎉' : due.length ? `Có ${due.length} mục cần ôn, mình làm nhé! 💪` : sk ? `Chuỗi ${sk} ngày rồi, giữ lửa nhé! 🔥` : 'おはよう! Hôm nay học bài nào đây? 🌱';
  const bigHero = S.heroDay !== today(); if (bigHero) { S.heroDay = today(); save(); }
  const D = dayState(); checkMissions(true);
  const mDone = D.got.length, curCh = nx ? Math.floor(LESSONS.indexOf(nx.bai) / 5) : -1;
  const chs = []; for (let i = 0; i < LESSONS.length; i += 5) chs.push(LESSONS.slice(i, i + 5));
  const chapters = chs.map((ls, ci) => {
    const crowns = ls.filter(crowned).length, done = crowns === ls.length, key = `${S.lv}-${ci}`;
    const open = CHOPEN[key] ?? (ci === curCh || (curCh < 0 && ci === chs.length - 1));
    const nodes = ls.map((b, n) => {
      const cur = nx && nx.bai === b, off = [0, 50, 72, 50, 0][n];
      return `<div class="node ${cur ? 'cur' : ''}" style="--x:${off}px">${cur ? `<img class="buddy" src="${IMG(n % 2 ? 'wisp_cute' : 'tibo_vui')}" alt="">` : ''}
      <button class="dot ${crowned(b) ? 'crown' : ''}" data-b="${b}" style="--p:${pct(stepsDone(b), stepsOf(b).length)}%"><span>${crowned(b) ? '👑' : bn(b)}</span></button><div class="lbl"><b>Bài ${bn(b)}</b></div></div>`;
    }).join('') + (ls.length > 1 ? `<div class="node chk"><button class="dot gift" data-r="${ls[0]}-${ls[ls.length - 1]}"><span>🎁</span></button><div class="lbl"><b>Ôn chương</b></div></div>` : '');
    return `<div class="chap ${open ? 'open' : ''} ${done ? 'done' : ''}"><button class="chh" data-ch="${key}"><span class="chn">${done ? '👑' : ci + 1}</span><div class="f1"><b>Chương ${ci + 1} · Bài ${bn(ls[0])}–${bn(ls[ls.length - 1])}</b><small>${crowns}/${ls.length} bài xong${ci === curCh ? ' · đang học' : ''}</small></div><span class="chv">${open ? '▴' : '▾'}</span></button>${open ? `<div class="path">${nodes}</div>` : ''}</div>`;
  }).join('');
  view(`
  <div class="row sp">${levelBar()}<div class="row" style="gap:6px"><span class="pill">🔥 ${sk}</span><span class="pill" style="color:var(--camdam)">⚡ ${xpT}/${S.set.goal}</span></div></div>
  ${bigHero ? `<div class="hero"><img src="img/hero.jpg" alt=""><div class="bubble">${greet}</div></div>`
    : `<div class="mini"><img src="${IMG(due.length ? 'wisp_cute' : 'tibo_vui')}"><div class="mb">${greet}</div></div>`}
  ${nx ? `<button class="btn big" id="cont"><span>▶ HỌC TIẾP · BÀI ${bn(nx.bai)}</span><small>Bước ${nx.i + 1}/${stepsOf(nx.bai).length} · ${stepsOf(nx.bai)[nx.i][2]}</small></button>`
    : `<div class="btn big g"><span>👑 Xong cả ${LVL.name} rồi!</span><small>Ôn tập đều để nhớ lâu nhé</small></div>`}
  <div class="todayc"><b class="tt">Hôm nay</b><div class="rings">
    <button id="rev">${ring(due.length ? 0 : 100, due.length ? due.length : '✓', due.length ? 'warn' : '')}<span>Ôn tập</span><small>${due.length ? `${due.length} mục đến hạn` : 'Đã ôn xong'}</small></button>
    <button id="xpg">${ring(pct(xpT, S.set.goal), '⚡')}<span>Mục tiêu</span><small>${xpT}/${S.set.goal} XP</small></button>
    <button id="mis">${ring(pct(mDone, D.list.length), `${mDone}/${D.list.length}`)}<span>Nhiệm vụ</span><small>🌰 ${S.nut || 0}</small></button>
  </div><div id="mlist" class="hide">${missionsCard()}</div></div>
  <h2>Lộ trình ${LVL.name}</h2>
  ${chapters}`);
  bindLevel(Home);
  $('#rev').onclick = startReview;
  $('#xpg').onclick = () => toast(xpT >= S.set.goal ? 'Đã đạt mục tiêu XP hôm nay 🎉' : `Còn ${S.set.goal - xpT} XP nữa là đạt mục tiêu. Mỗi câu đúng +10 XP`);
  $('#mis').onclick = () => $('#mlist').classList.toggle('hide');
  const c = $('#cont'); if (c && nx) c.onclick = () => runStep(nx.bai, stepsOf(nx.bai)[nx.i][0], () => go('home'));
  on('.chh', el => { const k = el.dataset.ch; CHOPEN[k] = !el.parentNode.classList.contains('open'); Home(); const h = document.querySelector(`[data-ch="${k}"]`); if (h) h.scrollIntoView({ block: 'start' }); });
  on('.dot[data-b]', el => Lesson(+el.dataset.b));
  on('.dot[data-r]', el => { const [a, b] = el.dataset.r.split('-').map(Number); const items = shuffle([...V, ...G, ...K].filter(x => x.bai >= a && x.bai <= b)).slice(0, 20); Session(shuffle(items.map(x => qOf(x, V.filter(v => v.bai >= a && v.bai <= b)))), `Ôn tập bài ${bn(a)}–${bn(b)}`, () => go('home')); });
}

function startReview() {
  const due = dueItems();
  if (!due.length) return toast('Hôm nay không còn mục nào đến hạn ôn 🎉');
  const items = due.slice(0, S.set.revmax);
  const qs = shuffle(items.map(x => qOf(x)));
  Session(qs, 'Ôn tập hôm nay', () => go('home'));
}

// ---------- Trang một bài ----------
let lessonTab = 'v';
function runStep(bai, k, back) {
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai);
  const pass = (k, min) => sc => { if (sc >= min && markStep(bai, k)) { if (k === 'te') { confetti(); return `👑 Hoàn thành bài ${bn(bai)}! Nhận vương miện`; } return `✅ Xong bước "${[...STEPS, RD_STEP].find(s => s[0] === k)[2]}"`; } return sc < min ? `Cần đạt ${min}% để qua bước này, thử lại nhé!` : ''; };
  if (k === 'new') return Flash(vs, `Bài ${bn(bai)} · Từ mới`, back, { onDone: () => markStep(bai, 'new') });
  if (k === 'vp') return Session(vocabQs(shuffle(vs).slice(0, 12), vs), `Bài ${bn(bai)} · Luyện từ`, back, { onDone: pass('vp', 60) });
  if (k === 'kj') { const ks = K.filter(x => x.bai === bai); if (!ks.length) { markStep(bai, 'kj'); toast('Bài này không có chữ Hán mới, qua bước sau nhé'); return back(); } return KCard(ks[0].id, back, { list: ks, i: 0, onEnd: () => markStep(bai, 'kj') }); }
  if (k === 'gr') { if (!gs.length) { markStep(bai, 'gr'); return back(); } return GDetail(gs[0].id, back, { list: gs, i: 0, onEnd: () => markStep(bai, 'gr') }); }
  if (k === 'gp') { if (!gs.length) { markStep(bai, 'gp'); return back(); } return Session(shuffle(gs.flatMap(grammarQs)).slice(0, 12), `Bài ${bn(bai)} · Luyện ngữ pháp`, back, { onDone: pass('gp', 60) }); }
  if (k === 'li') {
    if (!('speechSynthesis' in window)) { toast('Máy này chưa có giọng đọc tiếng Nhật'); markStep(bai, 'li'); return back(); }
    return Session(listenQs(vs, gs), `Bài ${bn(bai)} · Nghe`, back, { onDone: pass('li', 60) });
  }
  if (k === 'rd') return Reading(bai, back, pass('rd', 60));
  if (k === 'te') {
    const ks = K.filter(x => x.bai === bai);
    const qs = shuffle([...shuffle(vs).slice(0, ks.length ? 7 : 8).map(v => vocabQ(v, vs)), ...shuffle(ks).slice(0, 3).map(kanjiQ), ...shuffle(gs).slice(0, ks.length ? 5 : 7).map(g => pick(grammarQs(g)))]);
    return Session(qs, `Bài ${bn(bai)} · Kiểm tra`, back, { onDone: pass('te', 80), noRequeue: true });
  }
}
function Lesson(bai) {
  const st = stepsOf(bai), nxt = st.findIndex(([k]) => !stepDone(bai, k)), s = lessonStats(bai), vs = V.filter(v => v.bai === bai);
  const back = () => Lesson(bai), ns = st[nxt];
  view(`<div class="row sp" style="margin-bottom:6px"><button class="x" id="back">‹ Lộ trình</button><span class="pill">${crowned(bai) ? '👑 ' : ''}Từ ${s.v}% · NP ${s.g ?? '–'}%</span></div>
  <h1 style="margin:0">Bài ${bn(bai)}</h1><div class="muted" style="margin:2px 0 14px">${esc(INFO[bai] || '')}</div>
  <div class="sdots">${st.map(([k, ic, nm], i) => `<button class="sd ${stepDone(bai, k) ? 'done' : ''} ${i === nxt ? 'next' : ''}" data-k="${k}" title="${nm}"><span>${stepDone(bai, k) ? '✓' : ic}</span><small>${nm}</small></button>`).join('')}</div>
  <div class="stickyb">${ns ? `<button class="btn big" id="go"><span>▶ BƯỚC ${nxt + 1}/${st.length}: ${ns[2].toUpperCase()}</span><small>Xong bước này để mở bước tiếp theo</small></button>`
    : `<button class="btn big g" id="go"><span>👑 ĐÃ XONG BÀI · LÀM LẠI KIỂM TRA</span><small>Muốn ôn bước nào thì chạm vào chấm ở trên</small></button>`}</div>
  <div class="grid" style="margin-top:14px">
    <button class="tcard sm" id="fc"><span class="ti">🃏</span><div class="f1"><b>Lật thẻ</b><small>${vs.length} từ</small></div></button>
    <button class="tcard sm" id="ref"><span class="ti">📖</span><div class="f1"><b>Tra cứu</b><small>Từ · NP · Hán tự</small></div></button>
  </div>`);
  $('#back').onclick = () => go('home');
  on('.sd', el => runStep(bai, el.dataset.k, back));
  $('#go').onclick = () => runStep(bai, ns ? ns[0] : 'te', back);
  $('#fc').onclick = () => Flash(shuffle(vs), `Bài ${bn(bai)}`, back);
  $('#ref').onclick = () => LessonRef(bai);
}
function LessonRef(bai, t) {
  if (t) lessonTab = t;
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai), ks = K.filter(k => k.bai === bai), back = () => LessonRef(bai);
  let body;
  if (lessonTab === 'v') body = `<button class="btn t" id="weak" style="margin:12px 0">🔁 Ôn từ chưa thuộc (${vs.filter(v => !learned(v.id)).length})</button>${vs.map(v => vItem(v)).join('')}`;
  else if (lessonTab === 'k') body = ks.length ? `<div class="kgrid" style="margin-top:12px">${ks.map(k => `<button data-kc="${k.id}" class="${learned(k.id) ? 'ok' : S.s[k.id] ? 'seen' : ''}"><b>${esc(k.c)}</b><small>${esc(k.hv)}</small></button>`).join('')}</div>` : '<div class="empty">Bài này không có chữ Hán mới.</div>';
  else body = gs.length ? `<div style="height:12px"></div>${gs.map(g => `<button class="item" data-g="${g.id}"><span class="e">${learned(g.id) ? '✅' : '📘'}</span><div class="m"><b style="font-size:16px">${esc(g.mau)}</b><small>${esc(g.nghia)}</small></div><span class="s" data-st="${g.id}">${S.star[g.id] ? '⭐' : '☆'}</span></button>`).join('')}` : '<div class="empty">Chưa có ngữ pháp.</div>';
  view(`<div class="row sp" style="margin-bottom:6px"><button class="x" id="back">‹ Bài ${bn(bai)}</button><span class="pill">📖 Tra cứu</span></div>
  <div class="seg"><button data-t="v" class="${lessonTab === 'v' ? 'on' : ''}">Từ vựng (${vs.length})</button><button data-t="g" class="${lessonTab === 'g' ? 'on' : ''}">Ngữ pháp (${gs.length})</button><button data-t="k" class="${lessonTab === 'k' ? 'on' : ''}">Hán tự (${ks.length})</button></div>
  ${body}`);
  $('#back').onclick = () => Lesson(bai);
  on('.seg button', el => LessonRef(bai, el.dataset.t));
  bindVItems(back);
  const w = $('#weak'); if (w) w.onclick = () => { const x = vs.filter(v => !learned(v.id)); if (!x.length) return toast('Thuộc hết từ bài này rồi! 🎉'); Session(vocabQs(shuffle(x).slice(0, 12), vs), `Bài ${bn(bai)} · Ôn từ`, back); };
  on('[data-g]', (el, e) => { if (e.target.dataset.st) return; GDetail(el.dataset.g, back); });
  on('[data-kc]', el => KCard(el.dataset.kc, back));
}

// Furigana cho câu tiếng Nhật: gắn cách đọc cho các từ có chữ Hán tìm được trong kho từ vựng
let FURI = null;
// Cách đọc theo ngữ cảnh, ưu tiên hơn kho từ (tránh đọc sai như 十分以内 → じゅうぶん)
const FURI_FIX = { '十分以内': 'じっぷんいない', '三か月': 'さんかげつ', '日本人': 'にほんじん', '風邪': 'かぜ', '間違え': 'まちがえ', '間に合': 'まにあ', '帰国': 'きこく', '手伝': 'てつだ', '一本': 'いっぽん', '三百年': 'さんびゃくねん', '下がっ': 'さがっ', '曲がっ': 'まがっ', '話す': 'はなす', '話せ': 'はなせ', '年上': 'としうえ', '十日': 'とおか', '三日間': 'みっかかん', '防災用品': 'ぼうさいようひん', '何度': 'なんど', '客様': 'きゃくさま', '待合室': 'まちあいしつ', '次の日': 'つぎのひ', '以内': 'いない' };
const KJ = /[\u4e00-\u9fff]/;
function furi(t) {
  if (!FURI) { const m = new Map(); ALLV.forEach(v => { if (/[\u4e00-\u9fff]/.test(v.k) && !/[～〜\s（(]/.test(v.k) && v.k !== v.r && !m.has(v.k)) m.set(v.k, v.r.replace(/[～\s]/g, '')); }); Object.entries(FURI_FIX).forEach(([k, r]) => m.set(k, r)); FURI = { m, max: Math.max(...[...m.keys()].map(k => k.length)) }; }
  let out = '', i = 0;
  while (i < t.length) {
    let hit = 0;
    if (/[\u4e00-\u9fff]/.test(t[i])) for (let L = Math.min(FURI.max, t.length - i); L >= 1; L--) { const w = t.substr(i, L); if (L === 1 && (KJ.test(t[i - 1] || '') || KJ.test(t[i + 1] || ''))) continue; if (FURI.m.has(w)) { out += `<ruby>${esc(w)}<rt>${esc(FURI.m.get(w))}</rt></ruby>`; hit = L; break; } }
    if (!hit) { out += esc(t[i]); i++; } else i += hit;
  }
  return out;
}
const furiBtn = () => `<button class="pill furi" id="furi">${S.set.reading ? 'あ Ẩn furigana' : 'あ Hiện furigana'}</button>`;
function bindFuri(redraw) { const b = $('#furi'); if (b) b.onclick = () => { S.set.reading = !S.set.reading; save(); redraw(); }; }
// Bài đọc hiểu: đọc từng câu (bấm để nghe), xem bản dịch, rồi trả lời câu hỏi
function Reading(bai, back, onDone) {
  const r = READ[bai]; let tr = false;
  const draw = () => {
    view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ Bài ${bn(bai)}</button><span class="pill">📖 Đọc hiểu</span></div>
    <h1 style="margin-top:0">${esc(r.t)}</h1>
    <div class="muted" style="margin-bottom:8px">Bấm vào từng câu để nghe. Đọc xong thì trả lời ${r.q.length} câu hỏi.</div>
    <div class="row sp" style="margin-bottom:6px"><span></span>${furiBtn()}</div><div class="rdbox">${r.jp.map((x, i) => `<button class="rds" data-i="${i}">${S.set.reading ? furi(x) : esc(x)}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin:12px 0"><button class="btn o f1" id="all">🔊 Nghe cả bài</button><button class="btn o f1" id="tr">${tr ? 'Ẩn bản dịch' : '🇻🇳 Xem bản dịch'}</button></div>
    ${tr ? `<div class="rdvn">${esc(r.vn)}</div>` : ''}
    <button class="btn" id="go">TRẢ LỜI CÂU HỎI</button>`);
    $('#back').onclick = back;
    on('.rds', el => speak(r.jp[+el.dataset.i], true));
    $('#all').onclick = () => speak(r.jp.join(''), true);
    $('#tr').onclick = () => { tr = !tr; draw(); };
    bindFuri(draw);
    $('#go').onclick = () => {
      const qs = r.q.map((x, i) => { const opts = shuffle([x.a, ...x.o]); return { kind: 'mc', id: `r${S.lv}-${bai}-${i}`, norec: true, q: 'Đọc hiểu: chọn câu trả lời đúng', prompt: `<div class="jp" style="font-size:19px">${esc(x.q)}</div><div class="muted" style="margin-top:6px">${esc(x.vn)}</div>`, opts: opts.map(esc), ans: opts.indexOf(x.a), explain: x.a }; });
      Session(qs, `Bài ${bn(bai)} · Đọc hiểu`, () => Reading(bai, back, onDone), { onDone, noRequeue: true });
    };
  };
  draw();
}
function vItem(v) {
  return `<div class="item"><span class="e">${v.e || '🔤'}</span>
  <button class="f1 row" data-sp="${esc(v.r)}" style="text-align:left;gap:10px"><span class="k">${esc(v.k)}</span><span class="m">${v.k !== v.r ? esc(v.r) + ' · ' : ''}${esc(v.m)}${S.set.hv && v.hv ? `<small>${esc(v.hv)}${learned(v.id) ? ' · ✅ đã thuộc' : ''}</small>` : learned(v.id) ? '<small>✅ đã thuộc</small>' : ''}</span></button>
  <button class="s" data-st="${v.id}">${S.star[v.id] ? '⭐' : '☆'}</button></div>`;
}
function bindVItems(rerender) { on('[data-sp]', el => speak(el.dataset.sp)); bindStar(rerender); }
function bindStar() {
  on('[data-st]', (el, e) => {
    e.stopPropagation(); const id = el.dataset.st;
    if (S.star[id]) { delete S.star[id]; el.textContent = '☆'; } else { S.star[id] = Date.now(); el.textContent = '⭐'; toast('Đã thêm vào Sổ tay ⭐'); }
    save();
  });
}

// ---------- Chi tiết ngữ pháp (có thể đọc lần lượt cả bài) ----------
function GDetail(id, back, seq) {
  const g = GBY[id];
  const last = seq && seq.i >= seq.list.length - 1;
  view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ Bài ${bn(g.bai)}</button>${seq ? `<span class="pill">${seq.i + 1}/${seq.list.length}</span>` : ''}<button class="s" data-st="${g.id}" style="font-size:28px">${S.star[g.id] ? '⭐' : '☆'}</button></div>
  <div class="gtitle">${esc(g.mau)}</div>
  <div class="form">${esc(g.cautruc)}</div>
  <div class="note"><b>Ý nghĩa:</b> ${esc(g.nghia)}<br>${esc(g.giaithich)}${g.luuy ? `<div class="warn">⚠ ${esc(g.luuy)}</div>` : ''}</div>
  <div class="row sp"><h2>Ví dụ (bấm để nghe)</h2>${furiBtn()}</div>
  ${g.vd.map(([j, r, n]) => `<button class="exs" data-sp="${esc(j)}"><div class="j">${esc(j)} 🔊</div>${S.set.reading ? `<div class="r">${esc(r)}</div>` : ''}${esc(n)}</button>`).join('')}
  <div class="spacer"></div>
  <div class="dock"><div class="row">${seq ? `<button class="btn o f1" id="do" style="padding:15px 8px">✏️ Làm thử</button><button class="btn g f1" id="nxt">${last ? 'ĐỌC XONG ✓' : 'MẪU TIẾP ›'}</button>` : '<button class="btn" id="do">LÀM BÀI TẬP MẪU NÀY ✏️</button>'}</div></div>`, true);
  $('#back').onclick = back;
  on('[data-sp]', el => speak(el.dataset.sp));
  bindStar();
  $('#do').onclick = () => Session(shuffle(grammarQs(g)), g.mau, () => GDetail(id, back, seq));
  bindFuri(() => GDetail(id, back, seq));
  const nx = $('#nxt');
  if (nx) nx.onclick = () => {
    if (last) { const first = seq.onEnd(); toast(first !== false ? '✅ Xong bước Ngữ pháp, giờ luyện tập nhé!' : 'Đọc xong cả bài rồi 👍'); return back(); }
    const s2 = { ...seq, i: seq.i + 1 }; GDetail(seq.list[s2.i].id, back, s2); scrollTo(0, 0);
  };
}

// ---------- Sinh câu hỏi ----------
function distract(list, n, key, avoid) {
  const seen = new Set([avoid]); const out = [];
  for (const x of shuffle(list)) { const val = key(x); if (!seen.has(val)) { seen.add(val); out.push(x); if (out.length >= n) break; } }
  return out;
}
const word = x => x.k !== x.r ? `${esc(x.k)}<small>${esc(x.r)}</small>` : esc(x.k);
function vocabQ(v, pool, force) {
  const big = pool.length >= 4 ? pool : byLesson(v.bai);
  const types = ['k2m', 'm2k', 'k2m', 'm2k'];
  if (v.k !== v.r) types.push('k2r', 'k2r');
  if ('speechSynthesis' in window && S.set.voice) types.push('listen');
  const t = force || pick(types);
  const mk = (prompt, right, wrongs, fmt, q) => {
    const opts = shuffle([right, ...wrongs]);
    return { kind: 'mc', id: v.id, item: v, q, prompt, opts: opts.map(fmt), ans: opts.indexOf(right), say: v.r };
  };
  if (t === 'k2m') return mk(`<div class="kanji ${v.k.length > 5 ? 's' : ''}">${esc(v.k)}</div>`, v, distract(big, 3, x => x.m, v.m), x => esc(x.m), 'Chọn nghĩa đúng');
  if (t === 'm2k') return mk(`<div class="emo">${v.e || ''}</div><div class="mean">${esc(v.m)}</div>`, v, distract(big, 3, x => x.k, v.k), word, 'Chọn từ tiếng Nhật đúng');
  if (t === 'k2r') return mk(`<div class="kanji ${v.k.length > 5 ? 's' : ''}">${esc(v.k)}</div>`, v, distract(big.filter(x => x.k !== x.r), 3, x => x.r, v.r), x => esc(x.r), 'Chọn cách đọc đúng');
  if (t === 'l2m') { const q = mk(`<button class="emo" data-say>🔊</button><div class="muted">Bấm loa để nghe lại</div>`, v, distract(big, 3, x => x.m, v.m), x => esc(x.m), 'Nghe và chọn nghĩa đúng'); q.autoplay = true; return q; }
  const q = mk(`<button class="emo" data-say>🔊</button><div class="muted">Bấm loa để nghe lại</div>`, v, distract(big, 3, x => x.k, v.k), word, 'Nghe và chọn từ đúng');
  q.autoplay = true; return q;
}
function vocabQs(items, pool) {
  const qs = items.map(v => vocabQ(v, pool));
  if (items.length >= 5) qs.splice(Math.min(4, qs.length), 0, { kind: 'match', items: shuffle(items).slice(0, 5) });
  return qs;
}
// Bài nghe: nghe từ chọn từ/nghĩa, nghe câu ví dụ chọn nghĩa
function listenQs(vs, gs) {
  const qs = shuffle(vs).slice(0, 6).map((v, i) => vocabQ(v, vs, i % 2 ? 'l2m' : 'listen'));
  const exs = gs.flatMap(g => g.vd.map(e => ({ g, e })));
  const allEx = G.flatMap(g => g.vd.map(e => e[2]));
  shuffle(exs).slice(0, 4).forEach(({ g, e }) => {
    const wrong = distract(allEx.map(m => ({ m })), 3, x => x.m, e[2]).map(x => x.m);
    const opts = shuffle([e[2], ...wrong]);
    qs.push({ kind: 'mc', id: g.id, item: g, q: 'Nghe câu và chọn nghĩa đúng', prompt: `<button class="emo" data-say>🔊</button><div class="muted">Bấm loa để nghe lại</div>`, opts: opts.map(esc), ans: opts.indexOf(e[2]), say: e[0], autoplay: true, force: true, explain: e[0] });
  });
  return shuffle(qs).map(q => ({ ...q, force: true }));
}
function grammarQs(g) {
  const qs = g.bt.map(b => {
    const opts = shuffle([b.a, ...b.o]);
    return { kind: 'mc', id: g.id, item: g, q: 'Chọn từ điền vào chỗ trống', prompt: `<div class="jp">${esc(b.q).replace('＿＿', '<span class="blank">？</span>')}</div><div class="muted" style="margin-top:6px">${esc(b.vn)}</div>`, opts: opts.map(esc), ans: opts.indexOf(b.a), say: b.q.replace('＿＿', b.a).replace(/（[^）]*）/g, ''), explain: `${g.mau}: ${g.nghia}` };
  });
  (g.sx || []).forEach(x => qs.push({ kind: 'order', id: g.id, item: g, vn: x.vn, tu: x.tu, chips: shuffle([...x.tu, ...(x.nhieu || [])]), explain: `${g.mau}: ${g.nghia}` }));
  return qs;
}

// ---------- Một lượt học kiểu Duolingo ----------
let SS = null, timerId = null;
function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
function Session(qs, title, back, opt = {}) {
  if (!qs.length) return toast('Chưa có câu hỏi nào trong phạm vi này');
  SS = { qs: qs.slice(), i: 0, total: qs.length, right: 0, wrong: [], combo: 0, title, back, opt, exam: !!opt.exam, start: Date.now(), xp0: S.xp[today()] || 0, requeued: new Set(), answered: 0 };
  if (SS.exam) { SS.deadline = Date.now() + (opt.secs || qs.length * 40) * 1000; stopTimer(); timerId = setInterval(tick, 1000); }
  showQ();
}
function tick() {
  const left = Math.max(0, SS.deadline - Date.now()), el = $('#timer');
  if (el) { const s = Math.ceil(left / 1000); el.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; el.classList.toggle('low', s <= 30); }
  if (left <= 0) { stopTimer(); toast('Hết giờ!'); Result(); }
}
function header() {
  const done = Math.min(SS.answered, SS.total);
  return `<div class="top"><button class="x" id="quit">✕</button><div class="prog"><i style="width:${pct(done, SS.total)}%"></i></div>${SS.exam ? '<span class="pill timer" id="timer">⏱</span>' : `<span class="pill">${SS.combo >= 2 ? '🔥x' + SS.combo : `${done}/${SS.total}`}</span>`}</div>`;
}
function bindQuit() { $('#quit').onclick = () => { stopTimer(); SS.back(); }; }
function showQ() {
  if (SS.i >= SS.qs.length) return Result();
  const q = SS.qs[SS.i];
  if (q.kind === 'match') return showMatch(q);
  if (q.kind === 'order') return showOrder(q);
  if (q.kind === 'dict') return showDict(q);
  let sel = -1;
  view(`${header()}<div class="q">${q.q}</div><div class="card">${q.prompt}</div>
  <div class="opts">${q.opts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>
  <div class="spacer"></div><div class="dock" id="dock"><div><button class="btn" id="check" disabled>KIỂM TRA</button></div></div>`, true);
  bindQuit(); if (SS.exam) tick();
  on('[data-say]', () => speak(q.say, q.force));
  if (q.autoplay) setTimeout(() => speak(q.say, q.force), 250);
  on('.opt', el => { sel = +el.dataset.i; document.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o === el)); $('#check').disabled = false; });
  $('#check').onclick = () => {
    if (sel < 0) return;
    const ok = sel === q.ans;
    if (!SS.exam) document.querySelectorAll('.opt').forEach((o, i) => { o.classList.remove('sel'); o.classList.add(i === q.ans ? 'ok' : i === sel ? 'bad' : 'dim'); o.disabled = true; });
    answer(q, ok, q.opts[q.ans]);
  };
}
function showOrder(q) {
  const picked = [];
  const draw = () => {
    view(`${header()}<div class="q">Sắp xếp thành câu đúng</div>
    <div class="hint"><img src="${IMG('tibo_nghi')}"><div class="card">${esc(q.vn)}</div></div>
    <div class="answer">${picked.map((ci, n) => `<button class="chip" data-p="${n}">${esc(q.chips[ci])}</button>`).join('')}</div>
    <div class="chips">${q.chips.map((c, i) => `<button class="chip ${picked.includes(i) ? 'used' : ''}" data-c="${i}">${esc(c)}</button>`).join('')}</div>
    <div class="spacer"></div><div class="dock" id="dock"><div><button class="btn" id="check" ${picked.length ? '' : 'disabled'}>KIỂM TRA</button></div></div>`, true);
    bindQuit(); if (SS.exam) tick();
    on('[data-c]', el => { const i = +el.dataset.c; if (!picked.includes(i)) { picked.push(i); draw(); } });
    on('[data-p]', el => { picked.splice(+el.dataset.p, 1); draw(); });
    $('#check').onclick = () => {
      const ok = picked.map(i => q.chips[i]).join('') === q.tu.join('');
      document.querySelectorAll('.chip').forEach(c => c.disabled = true);
      q.say = q.tu.join(''); answer(q, ok, q.tu.join(' '));
    };
  };
  draw();
}
function showMatch(q) {
  const left = shuffle(q.items), right = shuffle(q.items); let a = null, b = null; const done = new Set(); let errs = 0;
  view(`${header()}<div class="q">Ghép cặp tiếng Nhật với nghĩa</div>
  <div class="row" style="align-items:flex-start;gap:10px"><div class="opts f1" style="margin-top:0">${left.map(v => `<button class="opt" data-l="${v.id}" style="text-align:center;font-size:18px">${esc(v.k)}</button>`).join('')}</div>
  <div class="opts f1" style="margin-top:0">${right.map(v => `<button class="opt" data-r="${v.id}" style="text-align:center;font-size:14px">${esc(v.m)}</button>`).join('')}</div></div>
  <div class="spacer"></div><div class="dock" id="dock"><div><button class="btn" id="check" disabled>GHÉP XONG 5 CẶP NHÉ</button></div></div>`, true);
  bindQuit(); if (SS.exam) tick();
  const tryPair = () => {
    if (!a || !b) return;
    const ea = $(`[data-l="${a}"]`), eb = $(`[data-r="${b}"]`);
    if (a === b) { done.add(a); [ea, eb].forEach(e => { e.classList.remove('sel'); e.classList.add('ok'); e.disabled = true; }); beep(true); speak(VBY[a].r); }
    else { errs++; [ea, eb].forEach(e => { e.classList.remove('sel'); e.classList.add('bad'); setTimeout(() => e.classList.remove('bad'), 500); }); beep(false); record(a, false); }
    a = b = null;
    if (done.size === q.items.length) { const c = $('#check'); c.disabled = false; c.textContent = 'TIẾP TỤC'; c.classList.add('g'); c.onclick = () => { q.items.forEach(v => record(v.id, true)); save(); SS.answered++; if (!errs) SS.right++; SS.combo = errs ? 0 : SS.combo + 1; SS.i++; showQ(); }; }
  };
  on('[data-l]', el => { if (el.disabled) return; document.querySelectorAll('[data-l]').forEach(e => e.classList.remove('sel')); el.classList.add('sel'); a = el.dataset.l; speak(VBY[a].r); tryPair(); });
  on('[data-r]', el => { if (el.disabled) return; document.querySelectorAll('[data-r]').forEach(e => e.classList.remove('sel')); el.classList.add('sel'); b = el.dataset.r; tryPair(); });
}
function answer(q, ok, rightText) {
  const firstTry = !SS.requeued.has(q);
  const r = q.norec ? '' : record(q.id, ok); save();
  if (firstTry) SS.answered++;
  if (q.sec && firstTry) { const o = SS.sec || (SS.sec = {}); o[q.sec] = (o[q.sec] || 0) + (ok ? 1 : 0); }
  if (ok) { if (firstTry) SS.right++; SS.combo++; }
  else { SS.combo = 0; if (firstTry && q.item && !SS.wrong.includes(q.item)) SS.wrong.push(q.item); if (!SS.exam && !SS.opt.noRequeue && !SS.requeued.has(q)) { SS.requeued.add(q); SS.qs.push(q); } }
  if (SS.exam) { SS.i++; return showQ(); }
  beep(ok); if (q.say && ok) speak(q.say, q.force);
  const face = ok ? (SS.combo >= 5 && SS.combo % 5 === 0 ? 'tibo_cuoi' : pick(['tibo_vui', 'wisp_me'])) : pick(['tibo_buon', 'wisp_buon']);
  const it = q.item, isV = !q.norec && q.id.startsWith('v'), isK = !q.norec && q.id.startsWith('k');
  const detail = isV ? `${esc(it.k)}${it.k !== it.r ? ' (' + esc(it.r) + ')' : ''} = <b style="font-size:13px">${esc(it.m)}</b>` : isK ? `${esc(it.c)} · ${esc(it.hv)} · ${esc(it.m)}${q.explain ? '<br>' + esc(q.explain) : ''}` : esc(q.explain || '');
  const head = ok ? (SS.combo >= 5 && SS.combo % 5 === 0 ? `Combo x${SS.combo}! 最高!` : pick(['Giỏi quá! すごい!', 'Chính xác! 正解!', 'Tuyệt! いいね!', 'Đúng rồi! やった!'])) : pick(['Tiếc quá…', 'Chưa đúng rồi…', 'Suýt nữa thôi!']);
  const again = !SS.opt.noRequeue ? '<br>Câu này sẽ quay lại nhé!' : '';
  const sub = ok ? `+10 XP${isV || isK ? ' · ' + detail : ''}` : `Đáp án: <b style="font-size:13px">${rightText}</b><br>${detail}${r === 'star' ? '<br>⭐ Sai 2 lần nên đã thêm vào Sổ tay' : ''}${again}`;
  const dock = $('#dock'); dock.classList.add('fbw');
  dock.innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}"><div class="fbh"><img class="face" src="${IMG(face)}"><div><b>${head}</b><p>${sub}</p></div></div>
  <div class="row">${ok || q.norec ? '' : `<button class="btn o" id="savestar" style="width:auto;padding:15px 14px">${S.star[q.id] ? '⭐ Đã lưu' : '☆ Lưu'}</button>`}<button class="btn ${ok ? 'g' : 'r'} f1" id="next">${ok ? 'TIẾP TỤC' : 'ĐÃ HIỂU'}</button></div></div>`;
  $('#next').onclick = () => { SS.i++; showQ(); };
  const ss = $('#savestar'); if (ss) ss.onclick = () => { S.star[q.id] = Date.now(); save(); ss.textContent = '⭐ Đã lưu'; };
}
function Result() {
  stopTimer();
  const score = pct(SS.right, SS.total), xp = (S.xp[today()] || 0) - SS.xp0, secs = Math.round((Date.now() - SS.start) / 1000);
  S.hist.unshift({ t: Date.now(), title: SS.title, score, n: SS.total }); S.hist = S.hist.slice(0, 50); save();
  const stepMsg = SS.opt.onDone ? SS.opt.onDone(score) : '';
  const [f1, f2, msg] = score >= 90 ? ['tibo_cuoi', 'wisp_me', 'やったね! Xuất sắc!'] : score >= 60 ? ['tibo_tinh', 'wisp_cute', 'Gần được rồi! Ôn thêm chút nữa nhé'] : ['tibo_lo', 'wisp_so', 'Không sao, mình ôn lại nhé!'];
  view(`<div class="res"><div style="font-size:16px;font-weight:800;color:var(--camdam)">Hoàn thành: ${esc(SS.title)}</div>
  <div class="duo"><img src="${IMG(f1)}"><img src="${IMG(f2)}"></div>
  <div class="big" style="color:${score >= 60 ? 'var(--ladam)' : 'var(--sai)'}">${score}%</div><div style="font-size:14px;font-weight:700">${SS.right}/${SS.total} câu đúng ngay lần đầu · ${msg}</div>
  ${stepMsg ? `<div class="stepmsg">${esc(stepMsg)}</div>` : ''}</div>
  <div class="stats"><div><b>+${xp}</b>XP</div><div><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b>thời gian</div><div><b>🔥${streak()}</b>ngày liền</div></div>
  ${SS.wrong.length ? `<h2>Câu sai (bấm ☆ để lưu vào Sổ tay)</h2>${SS.wrong.map(it => it.id[0] === 'v' ? vItem(it) : it.id[0] === 'k' ? kItem(it) : `<div class="item"><span class="e">📘</span><div class="m"><b>${esc(it.mau)}</b><small>${esc(it.nghia)}</small></div><button class="s" data-st="${it.id}">${S.star[it.id] ? '⭐' : '☆'}</button></div>`).join('')}` : ''}
  <div class="spacer"></div>
  <div class="dock"><div class="row">${SS.wrong.length ? '<button class="btn o f1" id="redo">Làm lại câu sai</button>' : ''}<button class="btn g f1" id="done">XONG</button></div></div>`, true);
  bindVItems(() => { });
  $('#done').onclick = SS.back;
  const rd = $('#redo'); if (rd) rd.onclick = () => { const w = SS.wrong; const qs = w.map(it => it.id[0] === 'g' ? grammarQs(it)[0] : qOf(it)); Session(shuffle(qs), 'Làm lại câu sai', SS.back); };
}

// ---------- Lật thẻ ----------
function Flash(list, title, back, opt = {}) {
  const q = list.slice(); let i = 0, flipped = false, ok = 0;
  const draw = () => {
    if (i >= q.length) {
      const first = opt.onDone ? opt.onDone() : false;
      view(`<div class="res"><div class="duo"><img src="${IMG('tibo_vui')}"><img src="${IMG('wisp_me')}"></div><div class="big">${ok}</div><div style="font-weight:700">từ đã nhớ trong lượt này</div>${first ? '<div class="stepmsg">✅ Xong bước "Từ mới"</div>' : ''}</div><div class="spacer"></div><div class="dock"><div class="row"><button class="btn o f1" id="again">Học lại</button><button class="btn g f1" id="done">XONG</button></div></div>`, true);
      $('#done').onclick = back; $('#again').onclick = () => Flash(shuffle(list), title, back); return;
    }
    const v = q[i];
    view(`<div class="top"><button class="x" id="quit">✕</button><div class="prog"><i style="width:${pct(i, q.length)}%"></i></div><span class="pill">${i + 1}/${q.length}</span></div>
    <div class="card flip" id="card" style="padding:28px 16px;min-height:330px;display:flex;flex-direction:column;justify-content:center">
      <button class="ic l" id="say">🔊</button><button class="ic r" data-st="${v.id}">${S.star[v.id] ? '⭐' : '☆'}</button>
      <div class="emo">${v.e || ''}</div><div class="kanji ${v.k.length > 5 ? 's' : ''}">${esc(v.k)}</div>
      ${flipped ? `${v.k !== v.r ? `<div class="kana">${esc(v.r)}</div>` : ''}${S.set.hv && v.hv ? `<div class="hv">${esc(v.hv)}</div>` : ''}<div class="mean">${esc(v.m)}</div>` : '<div class="muted" style="margin-top:18px">Chạm vào thẻ để lật</div>'}
    </div>
    <div class="spacer"></div>
    <div class="dock"><div class="row"><button class="btn o f1" id="no">😅 Chưa nhớ</button><button class="btn g f1" id="yes">😄 Nhớ rồi</button></div></div>`, true);
    $('#quit').onclick = back;
    $('#card').onclick = e => { if (e.target.closest('button')) return; flipped = !flipped; if (flipped) speak(v.r); draw(); };
    $('#say').onclick = () => speak(v.r);
    bindStar();
    $('#yes').onclick = () => { const s = st(v.id); s.box = Math.min(5, s.box + 1); s.t = Date.now(); sched(s); addXP(2); save(); ok++; i++; flipped = false; draw(); };
    $('#no').onclick = () => { const s = st(v.id); s.box = 0; s.t = Date.now(); sched(s); save(); q.push(v); i++; flipped = false; draw(); };
    // vuốt trái/phải
    let x0 = null; const c = $('#card');
    c.ontouchstart = e => x0 = e.touches[0].clientX;
    c.ontouchend = e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (dx > 70) $('#yes').click(); else if (dx < -70) $('#no').click(); };
  };
  draw();
}

// ---------- Luyện: quiz tổng hợp ----------
// Bài đã học: có bước đã xong hoặc có mục đã ôn
const studied = () => LESSONS.filter(b => (S.step[skey(b)] || []).length || [...V, ...G, ...K].some(x => x.bai === b && S.s[x.id]));
let qzInit = '';
function rangeLabel() { const a = [...QZ.sel].sort((x, y) => x - y); if (!a.length) return 'chưa chọn bài'; return a.length > 2 && a[a.length - 1] - a[0] === a.length - 1 ? `Bài ${bn(a[0])}–${bn(a[a.length - 1])}` : 'Bài ' + a.map(bn).join(', '); }
function QuizSetup() {
  if (qzInit !== S.lv) { qzInit = S.lv; const s = studied(); QZ.sel = new Set(s.length ? s : [LESSONS[0]]); }
  const selV = V.filter(v => QZ.sel.has(v.bai)), selG = G.filter(g => QZ.sel.has(g.bai)), selK = K.filter(k => QZ.sel.has(k.bai));
  const weak = [...V, ...G, ...K].filter(x => S.s[x.id] && S.s[x.id].w > 0 && S.s[x.id].box < 3);
  const card = (id, ic, t, s, cls = '') => `<button class="pcard ${cls}" id="${id}"><span class="ti">${ic}</span><b>${t}</b><small>${s}</small></button>`;
  view(`<div class="row sp"><h1 style="margin:0">🎯 Luyện tập ${LVL.name}</h1></div>
  <button class="scope" id="scope"><span>📚 ${rangeLabel()}</span><b>Tuỳ chỉnh ⚙️</b></button>
  <div class="pgrid">
    ${card('q-fast', '⚡', 'Quiz nhanh', '10 câu trộn từ, NP, Hán tự', 'hot')}
    ${card('q-weak', '🔁', 'Ôn câu sai', weak.length ? `${weak.length} mục hay sai` : 'Chưa có câu sai')}
    ${card('q-listen', '🎧', 'Luyện nghe', 'Nghe từ và câu ví dụ')}
    ${card('g-mock', '📝', 'Thi thử JLPT', 'Đề mới mỗi lần, bấm giờ')}
    ${card('g-mem', '🃏', 'Lật thẻ trí nhớ', 'Trò chơi ghép cặp')}
    ${card('g-catch', '🧚', 'Wisp hứng chữ', 'Trò chơi phản xạ')}
  </div>
  <div class="row" style="gap:8px;margin-top:10px"><button class="btn o f1" id="dict">✍️ Chép chính tả</button><button class="btn o f1" id="shad">🎙️ Shadowing</button></div>
  <div class="sheet hide" id="sheet"><div class="shbg" id="shbg"></div><div class="shc">
    <div class="row sp"><h2 style="margin:0">Tuỳ chỉnh quiz</h2><button class="x" id="shx">✕</button></div>
    <div id="shbody"></div>
  </div></div>`);
  bindLevel(QuizSetup);
  const run = (qs, t) => Session(shuffle(qs), t, () => go('quiz'));
  $('#q-fast').onclick = () => { const items = shuffle([...selV, ...selV, ...selG, ...selK]).filter((x, i, a) => a.indexOf(x) === i).slice(0, 10); if (!items.length) return toast('Hãy chọn bài ở Tuỳ chỉnh'); run(items.map(x => qOf(x, selV)), `Quiz nhanh · ${rangeLabel()}`); };
  $('#q-weak').onclick = () => { if (!weak.length) return toast('Chưa có câu sai nào, giỏi quá!'); const items = weak.sort((a, b) => S.s[b.id].w - S.s[a.id].w).slice(0, 15); run(items.map(x => qOf(x)), 'Ôn câu sai'); };
  $('#q-listen').onclick = () => { if (!('speechSynthesis' in window)) return toast('Máy này chưa có giọng đọc tiếng Nhật'); if (!selV.length) return toast('Hãy chọn bài ở Tuỳ chỉnh'); Session(listenQs(selV, selG), `Luyện nghe · ${rangeLabel()}`, () => go('quiz')); };
  $('#g-mem').onclick = () => MemorySetup();
  $('#g-catch').onclick = () => CatchSetup();
  $('#g-mock').onclick = () => MockHome();
  $('#dict').onclick = () => Dictation(selV);
  $('#shad').onclick = () => Shadowing(selG);
  const close = () => { $('#sheet').classList.add('hide'); QuizSetup(); };
  $('#scope').onclick = () => { $('#sheet').classList.remove('hide'); drawSheet(); };
  $('#shbg').onclick = close; $('#shx').onclick = close;
}
function drawSheet() {
  const pool = quizPool();
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(QZ[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const ranges = []; for (let i = 0; i < LESSONS.length; i += 5) ranges.push([LESSONS[i], LESSONS[Math.min(i + 4, LESSONS.length - 1)]]);
  $('#shbody').innerHTML = `<div class="muted" style="margin:4px 0 8px">${rangeLabel()} · có ${pool.length} mục để hỏi</div>
  <div class="quick"><button data-q="studied">Bài đã học</button><button data-q="all">Tất cả</button><button data-q="none">Bỏ chọn</button>${ranges.map(([a, b]) => `<button data-q="${a}-${b}">${bn(a)}–${bn(b)}</button>`).join('')}</div>
  <div class="lgrid">${LESSONS.map(b => `<button data-l="${b}" class="${QZ.sel.has(b) ? 'on' : ''}">${bn(b)}</button>`).join('')}</div>
  <h2>Nội dung</h2>${seg('what', [['v', 'Từ vựng'], ['k', 'Hán tự'], ['g', 'Ngữ pháp'], ['both', 'Từ + NP']])}
  <h2>Lấy câu từ</h2>${seg('src', [['all', 'Toàn bộ'], ['star', 'Chỉ ⭐'], ['weak', 'Hay sai']])}
  <h2>Số câu</h2>${seg('n', [[10, '10'], [20, '20'], [30, '30'], [50, '50']])}
  <div class="tog">⏱ Chế độ thi (bấm giờ, chấm cuối bài)<span class="sw ${QZ.exam ? 'on' : ''}" id="exam"></span></div>
  <button class="btn" id="go" style="margin-top:14px">BẮT ĐẦU QUIZ TUỲ CHỈNH</button>`;
  const sb = $('#shbody');
  sb.querySelectorAll('[data-l]').forEach(el => el.onclick = () => { const b = +el.dataset.l; QZ.sel.has(b) ? QZ.sel.delete(b) : QZ.sel.add(b); drawSheet(); });
  sb.querySelectorAll('[data-q]').forEach(el => el.onclick = () => { const v = el.dataset.q; if (v === 'all') LESSONS.forEach(b => QZ.sel.add(b)); else if (v === 'none') QZ.sel.clear(); else if (v === 'studied') { const s = studied(); QZ.sel = new Set(s.length ? s : [LESSONS[0]]); } else { const [a, b] = v.split('-').map(Number); QZ.sel.clear(); LESSONS.filter(x => x >= a && x <= b).forEach(x => QZ.sel.add(x)); } drawSheet(); });
  sb.querySelectorAll('[data-k]').forEach(el => el.onclick = () => { const k = el.dataset.k; QZ[k] = k === 'n' ? +el.dataset.v : el.dataset.v; drawSheet(); });
  $('#exam').onclick = () => { QZ.exam = !QZ.exam; drawSheet(); };
  $('#go').onclick = () => startQuiz(quizPool());
}

function quizPool() {
  let items = [];
  if (QZ.what === 'v' || QZ.what === 'both') items.push(...V.filter(v => QZ.sel.has(v.bai)));
  if (QZ.what === 'g' || QZ.what === 'both') items.push(...G.filter(g => QZ.sel.has(g.bai)));
  if (QZ.what === 'k') items.push(...K.filter(k => QZ.sel.has(k.bai)));
  if (QZ.src === 'star') items = items.filter(x => S.star[x.id]);
  if (QZ.src === 'weak') items = items.filter(x => S.s[x.id] && S.s[x.id].w > 0).sort((a, b) => S.s[b.id].w - S.s[a.id].w);
  return items;
}
function startQuiz(pool) {
  if (!pool.length) return toast(QZ.src === 'star' ? 'Chưa có mục ⭐ nào trong các bài đã chọn' : QZ.src === 'weak' ? 'Chưa có câu sai nào, giỏi quá!' : 'Hãy chọn ít nhất 1 bài');
  const items = (QZ.src === 'weak' ? pool.slice(0, QZ.n * 2) : shuffle(pool)).slice(0, QZ.n);
  const vpool = V.filter(v => QZ.sel.has(v.bai));
  const qs = shuffle(items.map(x => qOf(x, vpool)));
  const lab = [...QZ.sel].sort((a, b) => a - b); const name = lab.length > 2 && lab[lab.length - 1] - lab[0] === lab.length - 1 ? `${bn(lab[0])}–${bn(lab[lab.length - 1])}` : lab.map(bn).join(', ');
  Session(qs, `Quiz ${LVL.name} bài ${name}`, () => go('quiz'), { exam: QZ.exam });
}

// ---------- Sổ tay (mục sao) ----------
let starTab = 'v';
function Stars() {
  const ids = Object.keys(S.star).sort((a, b) => S.star[b] - S.star[a]);
  const vs = ids.filter(i => VBY[i] && VBY[i].lv === S.lv).map(i => VBY[i]), gs = ids.filter(i => GBY[i] && GBY[i].lv === S.lv).map(i => GBY[i]), ks = ids.filter(i => KBY[i] && KBY[i].lv === S.lv).map(i => KBY[i]);
  const list = starTab === 'v' ? vs : starTab === 'k' ? ks : gs;
  view(`<h1 style="margin-top:4px">⭐ Sổ tay ${LVL.name}</h1>
  <div class="seg" style="margin-bottom:12px"><button data-t="v" class="${starTab === 'v' ? 'on' : ''}">Từ (${vs.length})</button><button data-t="k" class="${starTab === 'k' ? 'on' : ''}">Hán tự (${ks.length})</button><button data-t="g" class="${starTab === 'g' ? 'on' : ''}">Ngữ pháp (${gs.length})</button></div>
  ${list.length ? `<div class="row" style="gap:8px;margin-bottom:12px">${starTab === 'v' ? '<button class="btn o f1" id="fc">🃏 Học thẻ</button>' : ''}<button class="btn f1" id="qz">🎯 Quiz Sổ tay</button></div>
  <div class="muted" style="margin-bottom:8px">Nhớ rồi thì bấm ⭐ để bỏ sao.</div>
  ${list.map(x => x.c ? `<div class="item"><button class="f1 row" data-kc="${x.id}" style="text-align:left;gap:12px"><span class="k" style="font-size:30px;min-width:40px">${esc(x.c)}</span><span class="m"><b>${esc(x.hv)}</b> · ${esc(x.m)}<small>Bài ${bn(x.bai)} · sai ${S.s[x.id]?.w || 0} lần</small></span></button><button class="s" data-un="${x.id}">⭐</button></div>` : x.k ? `<div class="item"><span class="e">${x.e || '🔤'}</span><button class="f1 row" data-sp="${esc(x.r)}" style="text-align:left;gap:10px"><span class="k">${esc(x.k)}</span><span class="m">${x.k !== x.r ? esc(x.r) + ' · ' : ''}${esc(x.m)}<small>Bài ${bn(x.bai)} · sai ${S.s[x.id]?.w || 0} lần</small></span></button><button class="s" data-un="${x.id}">⭐</button></div>`
    : `<div class="item"><span class="e">📘</span><button class="f1 m" data-g="${x.id}" style="text-align:left"><b style="font-size:15px">${esc(x.mau)}</b><small>Bài ${bn(x.bai)} · ${esc(x.nghia)}</small></button><button class="s" data-un="${x.id}">⭐</button></div>`).join('')}`
    : `<div class="empty"><img src="${IMG('wisp_ngu')}"><br><b>Sổ tay ${LVL.name} đang trống.</b><br>Khi học, bấm ☆ ở từ hoặc mẫu ngữ pháp khó để lưu vào đây.</div>`}`);
  bindLevel(Stars);
  on('.seg button', el => { starTab = el.dataset.t; Stars(); });
  on('[data-sp]', el => speak(el.dataset.sp));
  on('[data-g]', el => GDetail(el.dataset.g, () => go('star')));
  on('[data-kc]', el => KCard(el.dataset.kc, () => go('star')));
  on('[data-un]', el => { const id = el.dataset.un, t = S.star[id]; delete S.star[id]; save(); Stars(); toast('Đã bỏ sao', () => { S.star[id] = t; save(); Stars(); }); });
  const fc = $('#fc'); if (fc) fc.onclick = () => Flash(shuffle(vs), 'Sổ tay', () => go('star'));
  const qz = $('#qz'); if (qz) qz.onclick = () => { const qs = shuffle(list).slice(0, 30).map(x => qOf(x, vs)); Session(qs, 'Quiz Sổ tay', () => go('star')); };
}

// ---------- Tiến độ ----------
function Progress() {
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = dkey(d); days.push([k, S.xp[k] || 0, 'CN T2 T3 T4 T5 T6 T7'.split(' ')[d.getDay()]]); }
  const mx = Math.max(S.set.goal, ...days.map(d => d[1]));
  const lv = V.filter(v => learned(v.id)).length, lg = G.filter(g => learned(g.id)).length, totalXP = Object.values(S.xp).reduce((a, b) => a + b, 0);
  const tmr = dkey(Date.now() + 864e5), items = [...V, ...G, ...K], lk = K.filter(k => learned(k.id)).length;
  const dueT = items.filter(x => isDue(x.id)).length, dueM = items.filter(x => dueOf(x.id) === tmr).length;
  const boxes = [0, 1, 2, 3, 4, 5].map(b => items.filter(x => S.s[x.id] && S.s[x.id].box === b).length);
  const crowns = LESSONS.filter(crowned).length;
  view(`<div class="row sp" style="margin-top:4px"><h1 style="margin:0">👤 Tiến độ ${LVL.name}</h1><button class="pill" id="toset" style="font-size:15px;padding:8px 12px">⚙️ Cài đặt</button></div>
  <div class="stats"><div><b>${lv}</b>/ ${V.length} từ thuộc</div><div><b>${lk}</b>/ ${K.length} chữ Hán</div><div><b>${lg}</b>/ ${G.length} ngữ pháp</div></div>
  <div class="stats"><div><b>🔥${streak()}</b>ngày liền</div><div><b>👑${crowns}</b>/ ${LESSONS.length} bài xong</div><div><b>${dueT}</b>cần ôn hôm nay</div></div><div class="muted" style="margin:-6px 0 4px">Ngày mai đến hạn: ${dueM} mục</div>
  ${rewardsHTML()}
  <h2>Độ nhớ (hộp ôn tập 0 → 5)</h2>
  <div class="boxes">${boxes.map((n, b) => `<div><i style="height:${Math.round(n / Math.max(1, ...boxes) * 60)}px"></i><b>${n}</b>${b === 0 ? 'mới/sai' : b === 5 ? 'rất chắc' : 'hộp ' + b}</div>`).join('')}</div>
  <h2>XP 7 ngày qua · tổng ${totalXP} XP</h2>
  <div class="wbars">${days.map(([k, x, n], i) => `<div class="${i === 6 ? 'td' : ''}"><span style="font-size:10px">${x || ''}</span><i style="height:${Math.round(x / mx * 70)}px"></i>${n}</div>`).join('')}</div>
  <h2>Từng bài</h2>
  <table><tr><th>Bài</th><th>Bước</th><th>Từ vựng</th><th>Ngữ pháp</th></tr>${LESSONS.map(b => { const s = lessonStats(b); return `<tr><td><b>${bn(b)}</b>${crowned(b) ? ' 👑' : ''}</td><td>${stepsDone(b)}/${stepsOf(b).length}</td><td>${s.v}%</td><td>${s.g === null ? '–' : s.g + '%'}</td></tr>`; }).join('')}</table>
  <h2>Lịch sử gần đây</h2>
  ${S.hist.length ? `<table>${S.hist.slice(0, 15).map(h => `<tr><td>${new Date(h.t).toLocaleDateString('vi-VN')}</td><td>${esc(h.title)}</td><td><b>${h.score}%</b></td></tr>`).join('')}</table>` : '<div class="muted">Chưa có lượt nào.</div>'}`);
  bindLevel(Progress);
  $('#toset').onclick = () => Settings();
}

// ---------- Cài đặt ----------
function Settings() {
  const t = (k, l) => `<div class="tog"><span>${l}</span><span class="sw ${S.set[k] ? 'on' : ''}" data-s="${k}"></span></div>`;
  view(`<div class="row" style="margin-bottom:4px"><button class="x" id="back">‹</button><h1 style="margin:0">⚙️ Cài đặt</h1></div>
  <div class="tog"><span>Giao diện</span><div class="seg" style="width:190px">${[['auto', 'Tự động'], ['light', 'Sáng'], ['dark', 'Tối']].map(([v, l]) => `<button data-th="${v}" class="${S.set.theme === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
  ${t('hv', 'Hiện âm Hán Việt')}${t('reading', 'Hiện cách đọc ở câu ví dụ')}${t('voice', 'Đọc tiếng Nhật (giọng iPhone)')}${t('sound', 'Âm thanh đúng / sai')}${t('autostar', 'Tự đánh ⭐ khi sai 2 lần')}
  <div class="tog"><span>Mục tiêu XP mỗi ngày</span><input type="number" id="goal" min="10" step="10" value="${S.set.goal}"></div>
  <div class="tog"><span>Số mục ôn tối đa mỗi lượt</span><input type="number" id="revmax" min="10" step="5" value="${S.set.revmax}"></div>
  <h2>Sao lưu dữ liệu</h2>
  <div class="muted" style="margin-bottom:8px">Điểm, sao và tiến độ chỉ lưu trên máy này. Thỉnh thoảng nên sao lưu ra file.</div>
  <div class="row" style="gap:8px"><button class="btn o f1" id="exp">⬇️ Sao lưu</button><label class="btn o f1" style="cursor:pointer">⬆️ Khôi phục<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
  <h2>Cài lên iPhone</h2>
  <div class="note">Mở trang này bằng <b>Safari</b> → bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên) → <b>Thêm vào MH chính</b>. App sẽ có biểu tượng Tibo &amp; Wisp và dùng được khi không có mạng.</div>
  <h2>Khác</h2>
  <button class="btn r" id="reset">Xóa toàn bộ tiến độ</button>
  <div class="muted" style="margin:14px 0;text-align:center;line-height:1.7">${LEVELS.map(L => LD[L.k] ? `${L.name} (${L.book}): ${LD[L.k].V.length} từ · ${LD[L.k].G.length} mẫu ngữ pháp · bài ${bn(LD[L.k].lessons[0])}–${bn(LD[L.k].lessons[LD[L.k].lessons.length - 1])}` : `${L.name} (${L.book}): sắp có`).join('<br>')}<br>Câu ví dụ và bài tập do app tự soạn.<br>Thứ tự nét chữ Hán: KanjiVG (Ulrich Apel), giấy phép CC BY-SA 3.0.</div>`);
  $('#back').onclick = () => go('prog');
  on('[data-s]', el => { const k = el.dataset.s; S.set[k] = !S.set[k]; save(); el.classList.toggle('on', S.set[k]); });
  on('[data-th]', el => { S.set.theme = el.dataset.th; save(); applyTheme(); Settings(); });
  $('#goal').onchange = e => { S.set.goal = Math.max(10, +e.target.value || 50); save(); };
  $('#revmax').onchange = e => { S.set.revmax = Math.max(10, +e.target.value || 30); save(); };
  $('#exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `tibo-jp-saoluu-${today()}.json`; a.click(); };
  $('#imp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(txt => { try { const d = JSON.parse(txt); if (!d.s || !d.set) throw 0; S = Object.assign(structuredClone(DEF), d); S.set = Object.assign({}, DEF.set, S.set); save(); setLevel(S.lv || 'n5'); applyTheme(); toast('Đã khôi phục dữ liệu ✅'); Settings(); } catch { toast('File không hợp lệ'); } }); };
  let armed = false;
  $('#reset').onclick = e => { if (!armed) { armed = true; e.target.textContent = 'Bấm lần nữa để xóa hẳn'; setTimeout(() => { armed = false; const b = $('#reset'); if (b) b.textContent = 'Xóa toàn bộ tiến độ'; }, 3000); return; } const lvNow = S.lv; S = structuredClone(DEF); S.lv = lvNow; save(); applyTheme(); toast('Đã xóa tiến độ'); Settings(); };
}

// ---------- Câu hỏi chung theo loại mục ----------
function qOf(x, vpool) {
  if (x.id[0] === 'v') return vocabQ(x, vpool && vpool.length >= 4 ? vpool : byLesson(x.bai));
  if (x.id[0] === 'k') return kanjiQ(x);
  return pick(grammarQs(x));
}
const kWords = c => ALLV.filter(v => v.k.includes(c) && v.k !== v.r);
const kunSay = k => (k.kun.split('、')[0] || '').replace(/[()（）]/g, '');
function kanjiQ(k) {
  const pool = (LD[k.lv] || LVL).K, ws = kWords(k.c).filter(w => w.k.length <= 7 && !/[～\s]/.test(w.r));
  const types = ['c2m', 'm2c', 'c2m', 'm2c']; if (ws.length) types.push('w2r', 'w2r');
  const t = pick(types), say = ws.length ? ws[0].r : kunSay(k);
  const mk = (q, prompt, right, wrongs, fmt, extra = {}) => { const opts = shuffle([right, ...wrongs]); return { kind: 'mc', id: k.id, item: k, q, prompt, opts: opts.map(fmt), ans: opts.indexOf(right), say, ...extra }; };
  const hm = x => `<b>${esc(x.hv)}</b><small>${esc(x.m)}</small>`;
  if (t === 'c2m') return mk('Chữ Hán này là chữ gì?', `<div class="kanji" style="font-size:84px">${esc(k.c)}</div>`, k, distract(pool, 3, x => x.hv, k.hv), hm);
  if (t === 'm2c') return mk('Chọn chữ Hán đúng', `<div class="hvbig">${esc(k.hv)}</div><div class="mean" style="margin-top:2px">${esc(k.m)}</div>`, k, distract(pool, 3, x => x.c, k.c), x => `<span style="font-size:30px">${esc(x.c)}</span>`, {});
  const w = pick(ws), others = distract(ALLV.filter(x => x.k !== x.r && x.r !== w.r && !/[～\s]/.test(x.r) && x.r.length >= w.r.length - 1 && x.r.length <= w.r.length + 2), 3, x => x.r, w.r);
  const opts = shuffle([w, ...others]);
  return { kind: 'mc', id: k.id, item: k, q: 'Chọn cách đọc của từ', prompt: `<div class="kanji ${w.k.length > 5 ? 's' : ''}">${esc(w.k).replace(new RegExp(k.c, 'g'), `<span style="color:var(--cam)">${k.c}</span>`)}</div><div class="muted">${esc(w.m)}</div>`, opts: opts.map(x => esc(x.r)), ans: opts.indexOf(w), say: w.r, explain: `${w.k} (${w.r}) = ${w.m}` };
}
function kItem(k) {
  return `<div class="item"><button class="f1 row" data-kc="${k.id}" style="text-align:left;gap:12px"><span class="k" style="font-size:30px;min-width:40px">${esc(k.c)}</span><span class="m"><b>${esc(k.hv)}</b> · ${esc(k.m)}<small>${esc(k.on)}${k.kun ? ' · ' + esc(k.kun) : ''}</small></span></button><button class="s" data-st="${k.id}">${S.star[k.id] ? '⭐' : '☆'}</button></div>`;
}

// ---------- Nét chữ (KanjiVG, tải khi cần) ----------
function ensureStrokes(cb) {
  if (window.STROKES) return cb();
  const s = document.createElement('script'); s.src = 'data/strokes.js'; s.onload = cb; s.onerror = () => toast('Chưa tải được dữ liệu nét chữ, thử lại khi có mạng nhé'); document.head.appendChild(s);
}
function strokeSVG(c, cls) {
  const ps = (window.STROKES || {})[c] || [];
  return `<svg viewBox="0 0 109 109" class="${cls || ''}"><g class="bg">${ps.map(d => `<path d="${d}"/>`).join('')}</g><g class="fg">${ps.map((d, i) => `<path d="${d}" data-i="${i}"/>`).join('')}</g></svg>`;
}
function animateStrokes(svg, only) {
  const fg = svg.querySelectorAll('.fg path'); let delay = 0;
  fg.forEach((p, i) => {
    if (only !== undefined && i !== only) return;
    const L = p.getTotalLength(); p.style.transition = 'none'; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.opacity = 1;
    p.getBoundingClientRect();
    const dur = Math.max(.25, L / 120); p.style.transition = `stroke-dashoffset ${dur}s linear ${delay}s`; p.style.strokeDashoffset = 0; delay += dur + .12;
  });
}

// ---------- Tab Hán tự ----------
function KanjiHome() {
  const groups = LESSONS.map(b => [b, K.filter(k => k.bai === b)]).filter(g => g[1].length);
  const lk = K.filter(k => learned(k.id)).length, nx = nextLesson(), upto = nx ? nx.bai : LESSONS[LESSONS.length - 1];
  view(`<div class="row" style="gap:12px;margin:4px 0 4px"><div class="kicon">漢</div><div><h1 style="margin:0">Hán tự ${LVL.name}</h1><div class="muted">${lk}/${K.length} chữ đã thuộc · bấm vào chữ để xem nét và tập viết</div></div></div>
  <div class="row" style="gap:8px;margin:12px 0"><button class="btn f1" id="kq">🎯 Quiz Hán tự</button><button class="btn t f1" id="kw">✍️ Tập viết</button></div>
  ${groups.map(([b, ks]) => `<h2>Bài ${bn(b)} <span class="muted">${ks.filter(k => learned(k.id)).length}/${ks.length}</span></h2><div class="kgrid">${ks.map(k => `<button data-kc="${k.id}" class="${learned(k.id) ? 'ok' : S.s[k.id] ? 'seen' : ''}"><b>${esc(k.c)}</b><small>${esc(k.hv)}</small>${S.star[k.id] ? '<i>⭐</i>' : ''}</button>`).join('')}</div>`).join('')}
  <div class="muted" style="text-align:center;margin:18px 0">Thứ tự nét: KanjiVG (CC BY-SA 3.0)</div>`);
  bindLevel(KanjiHome);
  on('[data-kc]', el => KCard(el.dataset.kc, () => go('kanji')));
  const range = () => { const r = K.filter(k => k.bai <= upto); return r.length >= 4 ? r : K; };
  $('#kq').onclick = () => { const r = range(); const items = [...shuffle(r.filter(k => !learned(k.id))), ...shuffle(r.filter(k => learned(k.id)))].slice(0, 15); Session(shuffle(items.map(kanjiQ)), `Quiz Hán tự ${LVL.name}`, () => go('kanji')); };
  $('#kw').onclick = () => { const r = range(); const items = [...shuffle(r.filter(k => !learned(k.id))), ...shuffle(r)].slice(0, 5); TraceSeq(items, 0, () => go('kanji')); };
}
function KCard(id, back, seq) {
  const k = KBY[id], ws = ALLV.filter(v => v.k.includes(k.c)).slice(0, 8);
  const last = seq && seq.i >= seq.list.length - 1;
  const draw = () => {
    const n = ((window.STROKES || {})[k.c] || []).length;
    view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ ${seq ? 'Bài ' + bn(k.bai) : ''}</button>${seq ? `<span class="pill">${seq.i + 1}/${seq.list.length}</span>` : ''}<button class="s" data-st="${k.id}" style="font-size:28px">${S.star[k.id] ? '⭐' : '☆'}</button></div>
    <div class="kcard"><div class="kbox" id="kbox">${strokeSVG(k.c, 'ks')}</div>
      <div class="kside"><div class="hvbig">${esc(k.hv)}</div><div class="mean" style="margin:2px 0 8px">${esc(k.m)}</div>
      <div class="kr"><span>On</span>${esc(k.on || '–')}</div><div class="kr"><span>Kun</span>${esc(k.kun || '–')}</div><div class="kr"><span>Số nét</span>${n || '…'}</div>
      <button class="pill" id="replay" style="margin-top:8px">▶ Xem lại nét</button></div></div>
    <h2>Từ có chữ ${esc(k.c)} (bấm để nghe)</h2>
    ${ws.length ? ws.map(v => `<button class="exs" data-sp="${esc(v.r)}"><div class="j">${esc(v.k).replace(new RegExp(k.c, 'g'), `<span style="color:var(--cam)">${k.c}</span>`)} 🔊</div><div class="r">${esc(v.r)}</div>${esc(v.m)} <span class="muted">· bài ${bn(v.bai)}</span></button>`).join('') : '<div class="muted">Chưa có từ trong dữ liệu.</div>'}
    <div class="spacer"></div>
    <div class="dock"><div class="row">${seq ? `<button class="btn o f1" id="tr" style="padding:15px 8px">✍️ Tập viết</button><button class="btn g f1" id="nxt">${last ? 'HỌC XONG ✓' : 'CHỮ TIẾP ›'}</button>` : '<button class="btn" id="tr">✍️ TẬP VIẾT CHỮ NÀY</button>'}</div></div>`, true);
    $('#back').onclick = back;
    on('[data-sp]', el => speak(el.dataset.sp));
    bindStar();
    const svg = $('#kbox svg'); setTimeout(() => animateStrokes(svg), 200);
    $('#replay').onclick = () => animateStrokes(svg);
    $('#tr').onclick = () => Trace(k, () => KCard(id, back, seq));
    const nx = $('#nxt');
    if (nx) nx.onclick = () => {
      if (!S.s[k.id]) { const s = st(k.id); s.t = Date.now(); sched(s); save(); }
      if (last) { const first = seq.onEnd(); toast(first !== false ? '✅ Xong bước Chữ Hán!' : 'Học xong chữ Hán của bài 👍'); return back(); }
      KCard(seq.list[seq.i + 1].id, back, { ...seq, i: seq.i + 1 }); scrollTo(0, 0);
    };
  };
  if (!S.s[k.id] && !seq) { const s = st(k.id); s.t = Date.now(); sched(s); save(); }
  ensureStrokes(draw);
}
function TraceSeq(list, i, back) {
  if (i >= list.length) { toast('Tập viết xong rồi! 🎉'); return back(); }
  Trace(list[i], back, () => TraceSeq(list, i + 1, back), `${i + 1}/${list.length}`);
}
// Tập viết bằng ngón tay: so điểm đầu, điểm cuối của từng nét với nét mẫu
function Trace(k, back, next, count) {
  ensureStrokes(() => {
    const ps = STROKES[k.c] || []; let cur = 0, miss = 0, missHere = 0, guide = true;
    view(`<div class="top"><button class="x" id="quit">✕</button><div class="prog"><i id="tp" style="width:0%"></i></div><span class="pill">${count || esc(k.hv)}</span></div>
    <div class="q" style="text-align:center">Viết chữ <b style="font-size:18px">${esc(k.c)}</b> · ${esc(k.hv)} · ${esc(k.m)}</div>
    <div class="tbox" id="tbox">${strokeSVG(k.c, 'tr')}<canvas id="cv"></canvas></div>
    <div class="row" style="justify-content:center;gap:8px;margin-top:10px"><button class="pill" id="hint">💡 Gợi ý nét</button><button class="pill" id="gd">👁 Ẩn chữ mờ</button><button class="pill" id="rs">↺ Viết lại</button></div>
    <div class="muted" style="text-align:center;margin-top:8px" id="msg">Nét 1/${ps.length}: viết theo đúng thứ tự nét nhé</div>
    <div class="spacer"></div><div class="dock" id="dock"><div><button class="btn" id="skip" style="background:var(--the);color:var(--chu2);border-color:var(--vien)">Bỏ qua chữ này</button></div></div>`, true);
    const box = $('#tbox'), cv = $('#cv'), svg = box.querySelector('svg'), fg = svg.querySelectorAll('.fg path');
    const size = box.clientWidth; cv.width = size * 2; cv.height = size * 2; const ctx = cv.getContext('2d'); ctx.scale(2, 2);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = size / 109 * 6; ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--tim');
    fg.forEach(p => p.style.opacity = 0);
    const sc = 109 / size; let pts = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * sc, (e.clientY - r.top) * sc]; };
    cv.onpointerdown = e => { if (cur >= ps.length) return; cv.setPointerCapture(e.pointerId); pts = [pos(e)]; ctx.beginPath(); ctx.moveTo(pts[0][0] / sc, pts[0][1] / sc); };
    cv.onpointermove = e => { if (!pts) return; const p = pos(e); pts.push(p); ctx.lineTo(p[0] / sc, p[1] / sc); ctx.stroke(); };
    cv.onpointerup = () => { if (!pts) return; const u = pts; pts = null; ctx.clearRect(0, 0, size, size); judge(u); };
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const judge = u => {
      const p = fg[cur], L = p.getTotalLength(), a = p.getPointAtLength(0), b = p.getPointAtLength(L);
      const s0 = u[0], s1 = u[u.length - 1], ulen = u.reduce((t, q, i) => i ? t + d(q, u[i - 1]) : 0, 0);
      const tol = Math.max(18, L * 0.35);
      const ok = (L < 12 ? d(s0, [a.x, a.y]) < 20 : d(s0, [a.x, a.y]) < tol && d(s1, [b.x, b.y]) < tol && ulen > L * 0.4);
      if (ok) {
        p.style.transition = 'none'; p.style.strokeDasharray = 'none'; p.style.opacity = 1; p.classList.add('done');
        cur++; missHere = 0; $('#tp').style.width = pct(cur, ps.length) + '%';
        if (cur >= ps.length) return finish();
        $('#msg').textContent = `Nét ${cur + 1}/${ps.length}`;
      } else {
        miss++; missHere++; beep(false); box.classList.add('shake'); setTimeout(() => box.classList.remove('shake'), 350);
        $('#msg').textContent = missHere >= 2 ? `Xem gợi ý nét ${cur + 1} nhé (bắt đầu từ chỗ chấm cam)` : `Chưa đúng nét ${cur + 1}, thử lại nhé`;
        if (missHere >= 2) showHint();
      }
    };
    const showHint = () => { if (cur < ps.length) { fg[cur].classList.add('hint'); animateStrokes(svg, cur); setTimeout(() => { if (!fg[cur] || fg[cur].classList.contains('done')) return; fg[cur].classList.remove('hint'); fg[cur].style.opacity = 0; }, 1600); } };
    const finish = () => {
      const ok = miss <= 2, r = record(k.id, ok); save(); beep(ok);
      if (ok) speak(kunSay(k) || k.on);
      const dock = $('#dock'); dock.classList.add('fbw');
      dock.innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}"><div class="fbh"><img class="face" src="${IMG(ok ? pick(['tibo_vui', 'wisp_me']) : 'tibo_nghi')}"><div><b>${ok ? pick(['Đẹp quá! きれい!', 'Chuẩn nét rồi! すごい!']) : 'Xong rồi, nhưng sai ' + miss + ' nét'}</b><p>${esc(k.c)} · ${esc(k.hv)} · ${esc(k.m)}${ok ? ' · +10 XP' : '<br>Viết lại thêm lần nữa cho nhớ nhé'}${r === 'star' ? '<br>⭐ Đã thêm vào Sổ tay' : ''}</p></div></div>
      <div class="row"><button class="btn o" id="again" style="width:auto;padding:15px 14px">↺ Viết lại</button><button class="btn ${ok ? 'g' : 'r'} f1" id="nx">${next ? 'TIẾP TỤC' : 'XONG'}</button></div></div>`;
      $('#again').onclick = () => Trace(k, back, next, count);
      $('#nx').onclick = () => (next || back)();
    };
    $('#quit').onclick = back;
    $('#skip').onclick = () => (next || back)();
    $('#rs').onclick = () => Trace(k, back, next, count);
    $('#hint').onclick = () => { miss++; showHint(); };
    $('#gd').onclick = e => { guide = !guide; svg.querySelector('.bg').style.opacity = guide ? '' : 0; e.target.textContent = guide ? '👁 Ẩn chữ mờ' : '👁 Hiện chữ mờ'; };
  });
}

// ---------- Luyện nghe: chép chính tả ----------
const toHira = s => s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const dictText = v => v.r.replace(/[～\s]/g, '');
function Dictation(pool) {
  const ok = pool.filter(v => /^[\u3040-\u30ffー]+$/.test(dictText(v)) && dictText(v).length <= 9);
  if (!ok.length) return toast('Hãy chọn ít nhất 1 bài ở phía trên');
  if (!('speechSynthesis' in window)) return toast('Máy này chưa có giọng đọc tiếng Nhật');
  const items = shuffle(ok).slice(0, 10);
  Session(items.map(v => ({ kind: 'dict', id: v.id, item: v, ans: dictText(v), say: v.r, force: true })), 'Chép chính tả', () => go('quiz'));
}
const KROWS = { 'あ': 'あいうえお', 'か': 'かきくけこ', 'さ': 'さしすせそ', 'た': 'たちつてと', 'な': 'なにぬねの', 'は': 'はひふへほ', 'ま': 'まみむめも', 'や': 'やゆよ', 'ら': 'らりるれろ', 'わ': 'わをんー' };
const DAK = ['かきくけこさしすせそたちつてとはひふへほカキクケコサシスセソタチツテトハヒフヘホ', 'がぎぐげござじずぜぞだぢづでどばびぶべぼガギグゲゴザジズゼゾダヂヅデドバビブベボ'];
const HAN = ['はひふへほハヒフヘホ', 'ぱぴぷぺぽパピプペポ'];
const SML = ['あいうえおつやゆよわアイウエオツヤユヨワ', 'ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ'];
const swapLast = (t, [a, b]) => { const c = t.slice(-1); let i = a.indexOf(c); if (i >= 0) return t.slice(0, -1) + b[i]; i = b.indexOf(c); if (i >= 0) return t.slice(0, -1) + a[i]; return t; };
function showDict(q) {
  let txt = '', row = 'あ', kata = false;
  const draw = () => {
    const rowChars = [...KROWS[row]].map(c => kata && c !== 'ー' ? String.fromCharCode(c.charCodeAt(0) + 0x60) : c);
    $('#typed').innerHTML = txt ? esc(txt) : '<span class="muted">Gõ cách đọc bằng bàn phím bên dưới</span>';
    $('#krow').innerHTML = rowChars.map(c => `<button data-kk="${c}">${c}</button>`).join('');
    document.querySelectorAll('[data-row]').forEach(b => b.classList.toggle('on', b.dataset.row === row));
    $('#check').disabled = !txt;
    on('[data-kk]', el => { txt += el.dataset.kk; draw(); });
  };
  view(`${header()}<div class="q">Nghe rồi gõ lại cách đọc (hiragana/katakana)</div>
  <div class="card"><div class="row" style="justify-content:center;gap:18px"><button class="emo" data-say>🔊</button><button class="emo" data-slow style="font-size:44px">🐢</button></div><div class="muted">Bấm loa để nghe lại · rùa để nghe chậm</div>
  <button class="pill" id="hintm" style="margin-top:8px">💡 Xem nghĩa</button></div>
  <div class="typed" id="typed"></div>
  <div class="kb"><div class="kbrows">${Object.keys(KROWS).map(r => `<button data-row="${r}">${r}</button>`).join('')}</div>
  <div class="kbrow" id="krow"></div>
  <div class="kbrow fn"><button data-fn="dak">゛</button><button data-fn="han">゜</button><button data-fn="sml">小</button><button data-fn="kata">ア/あ</button><button data-fn="bs">⌫</button></div></div>
  <div class="spacer" style="height:90px"></div><div class="dock" id="dock"><div><button class="btn" id="check" disabled>KIỂM TRA</button></div></div>`, true);
  bindQuit();
  on('[data-say]', () => speak(q.say, true));
  on('[data-slow]', () => { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(clean(q.say)); u.lang = 'ja-JP'; u.rate = 0.55; if (jaVoice) u.voice = jaVoice; speechSynthesis.speak(u); });
  setTimeout(() => speak(q.say, true), 250);
  $('#hintm').onclick = e => { e.target.textContent = '💡 ' + q.item.m; };
  on('[data-row]', el => { row = el.dataset.row; draw(); });
  on('[data-fn]', el => { const f = el.dataset.fn; if (f === 'bs') txt = txt.slice(0, -1); else if (f === 'dak') txt = swapLast(txt, DAK); else if (f === 'han') txt = swapLast(txt, HAN); else if (f === 'sml') txt = swapLast(txt, SML); else kata = !kata; draw(); });
  draw();
  $('#check').onclick = () => {
    const ok = toHira(txt) === toHira(q.ans);
    document.querySelectorAll('.kb button').forEach(b => b.disabled = true);
    $('#typed').classList.add(ok ? 'ok' : 'bad');
    answer(q, ok, `${esc(q.ans)}`);
  };
}

// ---------- Luyện nghe: shadowing ----------
function Shadowing(gs) {
  const sents = shuffle(gs.flatMap(g => g.vd.map(v => ({ j: v[0], r: v[1], m: v[2], g })))).slice(0, 8);
  if (!sents.length) return toast('Hãy chọn ít nhất 1 bài có ngữ pháp ở phía trên');
  let i = 0, rec = null, chunks = [], myUrl = null, showText = true;
  const sayIt = (rate, cb) => { if (!('speechSynthesis' in window)) return cb && cb(); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(sents[i].j); u.lang = 'ja-JP'; u.rate = rate; if (jaVoice) u.voice = jaVoice; u.onend = () => cb && cb(); speechSynthesis.speak(u); };
  const canRec = !!(navigator.mediaDevices && window.MediaRecorder);
  const draw = () => {
    const s = sents[i];
    view(`<div class="top"><button class="x" id="quit">✕</button><div class="prog"><i style="width:${pct(i + 1, sents.length)}%"></i></div><span class="pill">${i + 1}/${sents.length}</span></div>
    <div class="q">Shadowing: nghe câu mẫu, nói theo, rồi nghe lại giọng mình</div>
    <div class="card" style="text-align:left">${showText ? `<div class="jp">${esc(s.j)}</div><div class="r" style="color:var(--tim);font-size:13px">${esc(s.r)}</div>` : '<div class="muted" style="padding:14px 0;text-align:center">(Đang ẩn chữ, thử nghe và nói theo)</div>'}<div style="margin-top:6px;font-size:14px">${esc(s.m)}</div><div class="muted" style="margin-top:6px">Mẫu: ${esc(s.g.mau)}</div></div>
    <div class="shgrid">
      <button class="shb" id="play">🔊<b>Nghe mẫu</b></button><button class="shb" id="slow">🐢<b>Nghe chậm</b></button>
      <button class="shb ${rec ? 'rec' : ''}" id="rec">${rec ? '⏹' : '🎙️'}<b>${rec ? 'Dừng ghi' : 'Ghi âm'}</b></button><button class="shb" id="mine" ${myUrl ? '' : 'disabled'}>▶️<b>Giọng mình</b></button>
      <button class="shb wide" id="both" ${myUrl ? '' : 'disabled'}>🔁<b>Nghe mẫu rồi tới giọng mình</b></button>
    </div>
    ${canRec ? '' : '<div class="muted" style="margin-top:8px">Trình duyệt này chưa cho ghi âm, anh vẫn có thể nghe và nói theo.</div>'}
    <button class="pill" id="tt" style="margin-top:12px">${showText ? '🙈 Ẩn chữ' : '👀 Hiện chữ'}</button>
    <div class="spacer"></div><div class="dock"><div class="row"><button class="btn o f1" id="prev" ${i ? '' : 'disabled'}>‹ Câu trước</button><button class="btn g f1" id="next">${i < sents.length - 1 ? 'CÂU TIẾP ›' : 'XONG ✓'}</button></div></div>`, true);
    $('#quit').onclick = () => { stopRec(); go('quiz'); };
    $('#play').onclick = () => sayIt(0.9);
    $('#slow').onclick = () => sayIt(0.6);
    $('#tt').onclick = () => { showText = !showText; draw(); };
    $('#rec').onclick = () => rec ? stopRec() : startRec();
    $('#mine').onclick = () => myUrl && new Audio(myUrl).play();
    $('#both').onclick = () => sayIt(0.9, () => myUrl && new Audio(myUrl).play());
    $('#prev').onclick = () => { stopRec(); i--; myUrl = null; draw(); };
    $('#next').onclick = () => { stopRec(); if (myUrl) addXP(3); save(); if (i >= sents.length - 1) { toast('Luyện shadowing xong! お疲れさま 🎉'); return go('quiz'); } i++; myUrl = null; draw(); };
  };
  const startRec = async () => {
    if (!canRec) return toast('Trình duyệt này chưa hỗ trợ ghi âm');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = []; rec = new MediaRecorder(stream);
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); myUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/mp4' })); rec = null; draw(); };
      rec.start(); draw();
    } catch { toast('Chưa được phép dùng micro'); rec = null; }
  };
  const stopRec = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
  draw();
}
// Mở app: go('home') được gọi ở cuối games.js (sau khi nạp xong trò chơi và nhiệm vụ)
