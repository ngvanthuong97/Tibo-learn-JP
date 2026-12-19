// Tibo & Wisp học tiếng Nhật — toàn bộ logic app (không cần server, lưu tiến độ trên máy)
'use strict';

// ---------- Dữ liệu theo cấp ----------
const LEVELS = [
  { k: 'n5', name: 'N5', book: 'Minna no Nihongo I' },
  { k: 'n4', name: 'N4', book: 'Minna no Nihongo II' },
  { k: 'n3', name: 'N3', book: 'Minna no Nihongo Trung cấp I' }
];
const LD = {}, ALLV = [], ALLG = [];
for (const L of LEVELS) {
  const d = DATA[L.k];
  if (!d || !Object.keys(d.vocab).length) { L.soon = true; continue; }
  const lessons = Object.keys(d.vocab).map(Number).sort((a, b) => a - b);
  const vs = [];
  for (const bai of lessons) d.vocab[bai].forEach(w => vs.push({ id: `v${bai}-${w[0]}`, lv: L.k, bai, k: w[0], r: w[1], hv: w[2], m: w[3], e: w[4] }));
  const gs = d.grammar.map(g => ({ ...g, id: 'g' + g.id, lv: L.k }));
  LD[L.k] = { ...L, lessons, V: vs, G: gs, info: d.info };
  ALLV.push(...vs); ALLG.push(...gs);
}
const VBY = Object.fromEntries(ALLV.map(v => [v.id, v]));
const GBY = Object.fromEntries(ALLG.map(g => [g.id, g]));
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
  return [...V, ...G].filter(x => isDue(x.id)).sort((a, b) => (dueOf(a.id) < dueOf(b.id) ? -1 : dueOf(a.id) > dueOf(b.id) ? 1 : box(a.id) - box(b.id)));
}
function record(id, ok) {
  const s = st(id); s.t = Date.now();
  if (ok) { s.c++; s.box = Math.min(5, s.box + 1); addXP(10); sched(s); return ''; }
  s.w++; s.box = 0; sched(s);
  if (S.set.autostar && s.w >= 2 && !S.star[id]) { S.star[id] = Date.now(); return 'star'; }
  return '';
}

// ---------- Cấp đang học ----------
let LVL, V, G, LESSONS, INFO;
const QZ = { sel: new Set(), what: 'both', src: 'all', n: 20, exam: false };
function setLevel(k) {
  if (!LD[k]) k = 'n4';
  LVL = LD[k]; V = LVL.V; G = LVL.G; LESSONS = LVL.lessons; INFO = LVL.info;
  if (S.lv !== k) { S.lv = k; save(); }
  QZ.sel = new Set([LESSONS[0]]);
}
setLevel(S.lv || (Object.keys(S.s).some(id => (VBY[id] || GBY[id] || {}).lv === 'n4') ? 'n4' : 'n5'));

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
const TABS = [['home', '🏠', 'Học'], ['quiz', '🎯', 'Luyện'], ['star', '⭐', 'Sổ tay'], ['prog', '📊', 'Tiến độ'], ['set', '⚙️', 'Cài đặt']];
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, i, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}"><b>${i}</b>${n}</button>`).join('');
  $('#tabs').querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
}
function go(t) { tab = t; document.body.classList.remove('full'); stopTimer(); renderTabs(); ({ home: Home, quiz: QuizSetup, star: Stars, prog: Progress, set: Settings })[t](); scrollTo(0, 0); }
function view(html, full) { document.body.classList.toggle('full', !!full); $('#app').innerHTML = html; }
const on = (sel, fn) => document.querySelectorAll(sel).forEach(el => el.onclick = e => fn(el, e));
function levelBar() {
  return `<div class="lvbar">${LEVELS.map(L => `<button data-lv="${L.k}" class="${S.lv === L.k ? 'on' : ''} ${L.soon ? 'soon' : ''}">${L.name}${L.soon ? ' 🔒' : ''}</button>`).join('')}</div>`;
}
function bindLevel(rerender) {
  on('[data-lv]', el => {
    const k = el.dataset.lv;
    if (!LD[k]) return toast(`${k.toUpperCase()} (Minna Trung cấp I) sẽ có ở giai đoạn 3 nhé!`);
    if (k === S.lv) return;
    setLevel(k); rerender(); toast(`Đã chuyển sang ${LVL.name} · ${LVL.book}`);
  });
}

// ---------- Các bước của một bài ----------
const STEPS = [['new', '🃏', 'Từ mới'], ['vp', '✏️', 'Luyện từ'], ['gr', '📘', 'Ngữ pháp'], ['gp', '🧩', 'Luyện ngữ pháp'], ['li', '🎧', 'Nghe'], ['te', '🏁', 'Kiểm tra bài']];
const skey = bai => `${S.lv}-${bai}`;
const stepDone = (bai, k) => (S.step[skey(bai)] || []).includes(k);
const stepsDone = bai => STEPS.filter(([k]) => stepDone(bai, k)).length;
const crowned = bai => stepDone(bai, 'te');
function markStep(bai, k) {
  const a = S.step[skey(bai)] || (S.step[skey(bai)] = []);
  if (!a.includes(k)) { a.push(k); addXP(5); save(); return true; }
  return false;
}
function nextLesson() {
  for (const b of LESSONS) { const i = STEPS.findIndex(([k]) => !stepDone(b, k)); if (i >= 0) return { bai: b, i }; }
  return null;
}
function lessonStats(bai) {
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai);
  return { v: pct(vs.filter(v => learned(v.id)).length, vs.length), g: gs.length ? pct(gs.filter(g => learned(g.id)).length, gs.length) : null, nv: vs.length, ng: gs.length };
}

// ---------- Trang Học: Hôm nay + lộ trình ----------
function Home() {
  const xpT = S.xp[today()] || 0, sk = streak(), due = dueItems();
  const dv = due.filter(x => x.k).length, dg = due.length - dv, nx = nextLesson();
  const greet = xpT >= S.set.goal ? 'Xong mục tiêu hôm nay rồi! すごい! 🎉' : due.length ? `Có ${due.length} mục cần ôn, mình làm nhé! 💪` : sk ? `Chuỗi ${sk} ngày rồi, giữ lửa nhé! 🔥` : 'おはよう! Hôm nay học bài nào đây? 🌱';
  const path = [];
  LESSONS.forEach((b, n) => {
    const done = stepsDone(b), cur = nx && nx.bai === b, off = [0, 46, 70, 46, 0, -46, -70, -46][n % 8];
    path.push(`<div class="node ${cur ? 'cur' : ''}" style="--x:${off}px">
      ${cur ? `<img class="buddy" src="${IMG(n % 2 ? 'wisp_cute' : 'tibo_vui')}" alt="">` : ''}
      <button class="dot ${crowned(b) ? 'crown' : ''}" data-b="${b}" style="--p:${pct(done, STEPS.length)}%"><span>${crowned(b) ? '👑' : b}</span></button>
      <div class="lbl"><b>Bài ${b}</b>${esc(INFO[b] || '')}</div></div>`);
    if ((n + 1) % 5 === 0) { const a = LESSONS[n - 4]; path.push(`<div class="node chk" style="--x:0px"><button class="dot gift" data-r="${a}-${b}"><span>🎁</span></button><div class="lbl"><b>Ôn tập bài ${a}–${b}</b>20 câu tổng hợp</div></div>`); }
  });
  view(`
  <div class="row sp">${levelBar()}<div class="row" style="gap:6px"><span class="pill">🔥 ${sk}</span><span class="pill" style="color:var(--camdam)">⚡ ${xpT}/${S.set.goal}</span></div></div>
  <div class="hero"><img src="img/hero.jpg" alt=""><div class="bubble">${greet}</div></div>
  <div class="today">
    <button class="tcard rv" id="rev"><span class="ti">🔁</span><div class="f1"><b>Ôn tập hôm nay</b><small>${due.length ? `${dv} từ · ${dg} ngữ pháp đến hạn` : 'Hết mục đến hạn rồi, giỏi quá!'}</small></div><span class="go">${due.length ? 'ÔN' : '✓'}</span></button>
    ${nx ? `<button class="tcard nx" id="cont"><span class="ti">${STEPS[nx.i][1]}</span><div class="f1"><b>Học tiếp: Bài ${nx.bai}</b><small>Bước ${nx.i + 1}/${STEPS.length} · ${STEPS[nx.i][2]}</small></div><span class="go">▶</span></button>`
      : `<div class="tcard nx"><span class="ti">👑</span><div class="f1"><b>Xong cả ${LVL.name} rồi!</b><small>Ôn tập đều để nhớ lâu nhé</small></div></div>`}
  </div>
  <h2>Lộ trình ${LVL.name} · ${LVL.book}</h2>
  <div class="path">${path.join('')}</div>`);
  bindLevel(Home);
  $('#rev').onclick = startReview;
  const c = $('#cont'); if (c) c.onclick = () => runStep(nx.bai, STEPS[nx.i][0], () => go('home'));
  on('.dot[data-b]', el => Lesson(+el.dataset.b));
  on('.dot[data-r]', el => { const [a, b] = el.dataset.r.split('-').map(Number); const items = shuffle([...V, ...G].filter(x => x.bai >= a && x.bai <= b)).slice(0, 20); Session(shuffle(items.map(x => x.k ? vocabQ(x, V.filter(v => v.bai >= a && v.bai <= b)) : pick(grammarQs(x)))), `Ôn tập bài ${a}–${b}`, () => go('home')); });
  const cur = $('.node.cur'); if (cur && sessionStorage.getItem('scrolled') !== S.lv) { sessionStorage.setItem('scrolled', S.lv); cur.scrollIntoView({ block: 'center' }); }
}
function startReview() {
  const due = dueItems();
  if (!due.length) return toast('Hôm nay không còn mục nào đến hạn ôn 🎉');
  const items = due.slice(0, S.set.revmax);
  const qs = shuffle(items.map(x => x.k ? vocabQ(x, byLesson(x.bai)) : pick(grammarQs(x))));
  Session(qs, 'Ôn tập hôm nay', () => go('home'));
}

// ---------- Trang một bài ----------
let lessonTab = 'v';
function runStep(bai, k, back) {
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai);
  const pass = (k, min) => sc => { if (sc >= min && markStep(bai, k)) { if (k === 'te') { confetti(); return `👑 Hoàn thành bài ${bai}! Nhận vương miện`; } return `✅ Xong bước "${STEPS.find(s => s[0] === k)[2]}"`; } return sc < min ? `Cần đạt ${min}% để qua bước này, thử lại nhé!` : ''; };
  if (k === 'new') return Flash(vs, `Bài ${bai} · Từ mới`, back, { onDone: () => markStep(bai, 'new') });
  if (k === 'vp') return Session(vocabQs(shuffle(vs).slice(0, 12), vs), `Bài ${bai} · Luyện từ`, back, { onDone: pass('vp', 60) });
  if (k === 'gr') { if (!gs.length) { markStep(bai, 'gr'); return back(); } return GDetail(gs[0].id, back, { list: gs, i: 0, onEnd: () => markStep(bai, 'gr') }); }
  if (k === 'gp') { if (!gs.length) { markStep(bai, 'gp'); return back(); } return Session(shuffle(gs.flatMap(grammarQs)).slice(0, 12), `Bài ${bai} · Luyện ngữ pháp`, back, { onDone: pass('gp', 60) }); }
  if (k === 'li') {
    if (!('speechSynthesis' in window)) { toast('Máy này chưa có giọng đọc tiếng Nhật'); markStep(bai, 'li'); return back(); }
    return Session(listenQs(vs, gs), `Bài ${bai} · Nghe`, back, { onDone: pass('li', 60) });
  }
  if (k === 'te') {
    const qs = shuffle([...shuffle(vs).slice(0, 8).map(v => vocabQ(v, vs)), ...shuffle(gs).slice(0, 7).map(g => pick(grammarQs(g)))]);
    return Session(qs, `Bài ${bai} · Kiểm tra`, back, { onDone: pass('te', 80), noRequeue: true });
  }
}
function Lesson(bai, t) {
  if (t) lessonTab = t;
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai), s = lessonStats(bai);
  const nxt = STEPS.findIndex(([k]) => !stepDone(bai, k));
  const back = () => Lesson(bai);
  let body;
  if (lessonTab === 'v') {
    body = `<div class="row" style="gap:8px;margin:12px 0"><button class="btn o f1" id="fc">🃏 Lật thẻ</button><button class="btn t f1" id="weak">🔁 Từ chưa thuộc (${vs.filter(v => !learned(v.id)).length})</button></div>
    ${vs.map(v => vItem(v)).join('')}`;
  } else {
    body = gs.length ? `<div style="height:12px"></div>${gs.map(g => `<button class="item" data-g="${g.id}"><span class="e">${learned(g.id) ? '✅' : '📘'}</span><div class="m"><b style="font-size:16px">${esc(g.mau)}</b><small>${esc(g.nghia)}</small></div><span class="s" data-st="${g.id}">${S.star[g.id] ? '⭐' : '☆'}</span></button>`).join('')}`
      : `<div class="empty"><img src="${IMG('tibo_nghi')}"><br>Ngữ pháp bài ${bai} đang được soạn, sắp có nhé!</div>`;
  }
  view(`<div class="row sp" style="margin-bottom:6px"><button class="x" id="back">‹</button><span class="pill">${crowned(bai) ? '👑 ' : ''}Từ ${s.v}% · NP ${s.g ?? '–'}%</span></div>
  <h1 style="margin-top:0">Bài ${bai} <span class="muted" style="font-size:14px;font-weight:600">${esc(INFO[bai] || '')}</span></h1>
  <div class="steps">${STEPS.map(([k, ic, nm], i) => `<button class="stp ${stepDone(bai, k) ? 'done' : ''} ${i === nxt ? 'next' : ''}" data-k="${k}"><span>${stepDone(bai, k) ? '✓' : ic}</span><b>${i + 1}. ${nm}</b></button>`).join('')}</div>
  <div class="seg" style="margin-top:14px"><button data-t="v" class="${lessonTab === 'v' ? 'on' : ''}">Từ vựng (${vs.length})</button><button data-t="g" class="${lessonTab === 'g' ? 'on' : ''}">Ngữ pháp (${gs.length})</button></div>
  ${body}`);
  $('#back').onclick = () => go('home');
  on('.stp', el => runStep(bai, el.dataset.k, back));
  on('.seg button', el => Lesson(bai, el.dataset.t));
  bindVItems(back);
  if (lessonTab === 'v') {
    $('#fc').onclick = () => Flash(shuffle(vs), `Bài ${bai}`, back);
    $('#weak').onclick = () => { const w = vs.filter(v => !learned(v.id)); if (!w.length) return toast('Thuộc hết từ bài này rồi! 🎉'); Session(vocabQs(shuffle(w).slice(0, 12), vs), `Bài ${bai} · Ôn từ`, back); };
  } else if (gs.length) {
    on('[data-g]', (el, e) => { if (e.target.dataset.st) return; GDetail(el.dataset.g, back); });
  }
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
  view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ Bài ${g.bai}</button>${seq ? `<span class="pill">${seq.i + 1}/${seq.list.length}</span>` : ''}<button class="s" data-st="${g.id}" style="font-size:28px">${S.star[g.id] ? '⭐' : '☆'}</button></div>
  <div class="gtitle">${esc(g.mau)}</div>
  <div class="form">${esc(g.cautruc)}</div>
  <div class="note"><b>Ý nghĩa:</b> ${esc(g.nghia)}<br>${esc(g.giaithich)}${g.luuy ? `<div class="warn">⚠ ${esc(g.luuy)}</div>` : ''}</div>
  <h2>Ví dụ (bấm để nghe)</h2>
  ${g.vd.map(([j, r, n]) => `<button class="exs" data-sp="${esc(j)}"><div class="j">${esc(j)} 🔊</div>${S.set.reading ? `<div class="r">${esc(r)}</div>` : ''}${esc(n)}</button>`).join('')}
  <div class="spacer"></div>
  <div class="dock"><div class="row">${seq ? `<button class="btn o f1" id="do" style="padding:15px 8px">✏️ Làm thử</button><button class="btn g f1" id="nxt">${last ? 'ĐỌC XONG ✓' : 'MẪU TIẾP ›'}</button>` : '<button class="btn" id="do">LÀM BÀI TẬP MẪU NÀY ✏️</button>'}</div></div>`, true);
  $('#back').onclick = back;
  on('[data-sp]', el => speak(el.dataset.sp));
  bindStar();
  $('#do').onclick = () => Session(shuffle(grammarQs(g)), g.mau, () => GDetail(id, back, seq));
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
  if (SS.exam) { SS.deadline = Date.now() + qs.length * 40000; stopTimer(); timerId = setInterval(tick, 1000); }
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
  const r = record(q.id, ok); save();
  if (firstTry) SS.answered++;
  if (ok) { if (firstTry) SS.right++; SS.combo++; }
  else { SS.combo = 0; if (firstTry && !SS.wrong.includes(q.item)) SS.wrong.push(q.item); if (!SS.exam && !SS.opt.noRequeue && !SS.requeued.has(q)) { SS.requeued.add(q); SS.qs.push(q); } }
  if (SS.exam) { SS.i++; return showQ(); }
  beep(ok); if (q.say && ok) speak(q.say, q.force);
  const face = ok ? (SS.combo >= 5 && SS.combo % 5 === 0 ? 'tibo_cuoi' : pick(['tibo_vui', 'wisp_me'])) : pick(['tibo_buon', 'wisp_buon']);
  const it = q.item, isV = q.id.startsWith('v');
  const detail = isV ? `${esc(it.k)}${it.k !== it.r ? ' (' + esc(it.r) + ')' : ''} = <b style="font-size:13px">${esc(it.m)}</b>` : esc(q.explain || '');
  const head = ok ? (SS.combo >= 5 && SS.combo % 5 === 0 ? `Combo x${SS.combo}! 最高!` : pick(['Giỏi quá! すごい!', 'Chính xác! 正解!', 'Tuyệt! いいね!', 'Đúng rồi! やった!'])) : pick(['Tiếc quá…', 'Chưa đúng rồi…', 'Suýt nữa thôi!']);
  const again = !SS.opt.noRequeue ? '<br>Câu này sẽ quay lại nhé!' : '';
  const sub = ok ? `+10 XP${isV ? ' · ' + detail : ''}` : `Đáp án: <b style="font-size:13px">${rightText}</b><br>${detail}${r === 'star' ? '<br>⭐ Sai 2 lần nên đã thêm vào Sổ tay' : ''}${again}`;
  const dock = $('#dock'); dock.classList.add('fbw');
  dock.innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}"><div class="fbh"><img class="face" src="${IMG(face)}"><div><b>${head}</b><p>${sub}</p></div></div>
  <div class="row">${ok ? '' : `<button class="btn o" id="savestar" style="width:auto;padding:15px 14px">${S.star[q.id] ? '⭐ Đã lưu' : '☆ Lưu'}</button>`}<button class="btn ${ok ? 'g' : 'r'} f1" id="next">${ok ? 'TIẾP TỤC' : 'ĐÃ HIỂU'}</button></div></div>`;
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
  ${SS.wrong.length ? `<h2>Câu sai (bấm ☆ để lưu vào Sổ tay)</h2>${SS.wrong.map(it => it.k ? vItem(it) : `<div class="item"><span class="e">📘</span><div class="m"><b>${esc(it.mau)}</b><small>${esc(it.nghia)}</small></div><button class="s" data-st="${it.id}">${S.star[it.id] ? '⭐' : '☆'}</button></div>`).join('')}` : ''}
  <div class="spacer"></div>
  <div class="dock"><div class="row">${SS.wrong.length ? '<button class="btn o f1" id="redo">Làm lại câu sai</button>' : ''}<button class="btn g f1" id="done">XONG</button></div></div>`, true);
  bindVItems(() => { });
  $('#done').onclick = SS.back;
  const rd = $('#redo'); if (rd) rd.onclick = () => { const w = SS.wrong; const qs = w.flatMap(it => it.k ? [vocabQ(it, byLesson(it.bai))] : grammarQs(it).slice(0, 1)); Session(shuffle(qs), 'Làm lại câu sai', SS.back); };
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
function QuizSetup() {
  const pool = quizPool();
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(QZ[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const ranges = []; for (let i = 0; i < LESSONS.length; i += 5) ranges.push([LESSONS[i], LESSONS[Math.min(i + 4, LESSONS.length - 1)]]);
  view(`<div class="row sp">${levelBar()}</div>
  <div class="row" style="gap:12px;margin:10px 0 6px"><img src="${IMG('wisp_cute')}" style="width:62px;height:62px;border-radius:50%;object-fit:cover;border:3px solid var(--the)"><div><h1 style="margin:0">Quiz tổng hợp</h1><div class="muted">${LVL.name} · đã chọn ${QZ.sel.size} bài · có ${pool.length} mục để hỏi</div></div></div>
  <h2>Chọn bài</h2>
  <div class="quick"><button data-q="all">Tất cả</button><button data-q="none">Bỏ chọn</button>${ranges.map(([a, b]) => `<button data-q="${a}-${b}">${a}–${b}</button>`).join('')}</div>
  <div class="lgrid">${LESSONS.map(b => `<button data-l="${b}" class="${QZ.sel.has(b) ? 'on' : ''}">${b}</button>`).join('')}</div>
  <h2>Nội dung</h2>${seg('what', [['v', 'Từ vựng'], ['g', 'Ngữ pháp'], ['both', 'Cả hai']])}
  <h2>Lấy câu từ</h2>${seg('src', [['all', 'Toàn bộ'], ['star', 'Chỉ ⭐'], ['weak', 'Hay sai']])}
  <h2>Số câu</h2>${seg('n', [[10, '10'], [20, '20'], [30, '30'], [50, '50']])}
  <div class="tog">⏱ Chế độ thi thử (bấm giờ, chấm điểm cuối bài)<span class="sw ${QZ.exam ? 'on' : ''}" id="exam"></span></div>
  <div style="height:16px"></div>
  <button class="btn" id="go">BẮT ĐẦU QUIZ</button>
  <div class="soonbox">🎮 Trò chơi <b>Lật thẻ trí nhớ</b> và <b>Wisp hứng chữ</b> sẽ có ở bản sau.</div>`);
  bindLevel(QuizSetup);
  on('[data-l]', el => { const b = +el.dataset.l; QZ.sel.has(b) ? QZ.sel.delete(b) : QZ.sel.add(b); QuizSetup(); });
  on('[data-q]', el => { const v = el.dataset.q; if (v === 'all') LESSONS.forEach(b => QZ.sel.add(b)); else if (v === 'none') QZ.sel.clear(); else { const [a, b] = v.split('-').map(Number); QZ.sel.clear(); for (let i = a; i <= b; i++) QZ.sel.add(i); } QuizSetup(); });
  on('[data-k]', el => { const k = el.dataset.k; QZ[k] = k === 'n' ? +el.dataset.v : el.dataset.v; QuizSetup(); });
  $('#exam').onclick = () => { QZ.exam = !QZ.exam; QuizSetup(); };
  $('#go').onclick = () => startQuiz(pool);
}
function quizPool() {
  let items = [];
  if (QZ.what !== 'g') items.push(...V.filter(v => QZ.sel.has(v.bai)));
  if (QZ.what !== 'v') items.push(...G.filter(g => QZ.sel.has(g.bai)));
  if (QZ.src === 'star') items = items.filter(x => S.star[x.id]);
  if (QZ.src === 'weak') items = items.filter(x => S.s[x.id] && S.s[x.id].w > 0).sort((a, b) => S.s[b.id].w - S.s[a.id].w);
  return items;
}
function startQuiz(pool) {
  if (!pool.length) return toast(QZ.src === 'star' ? 'Chưa có mục ⭐ nào trong các bài đã chọn' : QZ.src === 'weak' ? 'Chưa có câu sai nào, giỏi quá!' : 'Hãy chọn ít nhất 1 bài');
  const items = (QZ.src === 'weak' ? pool.slice(0, QZ.n * 2) : shuffle(pool)).slice(0, QZ.n);
  const vpool = V.filter(v => QZ.sel.has(v.bai));
  const qs = shuffle(items.map(x => x.k ? vocabQ(x, vpool) : pick(grammarQs(x))));
  const lab = [...QZ.sel].sort((a, b) => a - b); const name = lab.length > 2 && lab[lab.length - 1] - lab[0] === lab.length - 1 ? `${lab[0]}–${lab[lab.length - 1]}` : lab.join(', ');
  Session(qs, `Quiz ${LVL.name} bài ${name}`, () => go('quiz'), { exam: QZ.exam });
}

// ---------- Sổ tay (mục sao) ----------
let starTab = 'v';
function Stars() {
  const ids = Object.keys(S.star).sort((a, b) => S.star[b] - S.star[a]);
  const vs = ids.filter(i => VBY[i] && VBY[i].lv === S.lv).map(i => VBY[i]), gs = ids.filter(i => GBY[i] && GBY[i].lv === S.lv).map(i => GBY[i]);
  const list = starTab === 'v' ? vs : gs;
  view(`<div class="row sp">${levelBar()}</div><h1 style="margin-top:12px">⭐ Sổ tay ${LVL.name}</h1>
  <div class="seg" style="margin-bottom:12px"><button data-t="v" class="${starTab === 'v' ? 'on' : ''}">Từ vựng (${vs.length})</button><button data-t="g" class="${starTab === 'g' ? 'on' : ''}">Ngữ pháp (${gs.length})</button></div>
  ${list.length ? `<div class="row" style="gap:8px;margin-bottom:12px">${starTab === 'v' ? '<button class="btn o f1" id="fc">🃏 Học thẻ</button>' : ''}<button class="btn f1" id="qz">🎯 Quiz Sổ tay</button></div>
  <div class="muted" style="margin-bottom:8px">Nhớ rồi thì bấm ⭐ để bỏ sao.</div>
  ${list.map(x => x.k ? `<div class="item"><span class="e">${x.e || '🔤'}</span><button class="f1 row" data-sp="${esc(x.r)}" style="text-align:left;gap:10px"><span class="k">${esc(x.k)}</span><span class="m">${x.k !== x.r ? esc(x.r) + ' · ' : ''}${esc(x.m)}<small>Bài ${x.bai} · sai ${S.s[x.id]?.w || 0} lần</small></span></button><button class="s" data-un="${x.id}">⭐</button></div>`
    : `<div class="item"><span class="e">📘</span><button class="f1 m" data-g="${x.id}" style="text-align:left"><b style="font-size:15px">${esc(x.mau)}</b><small>Bài ${x.bai} · ${esc(x.nghia)}</small></button><button class="s" data-un="${x.id}">⭐</button></div>`).join('')}`
    : `<div class="empty"><img src="${IMG('wisp_ngu')}"><br><b>Sổ tay ${LVL.name} đang trống.</b><br>Khi học, bấm ☆ ở từ hoặc mẫu ngữ pháp khó để lưu vào đây.</div>`}`);
  bindLevel(Stars);
  on('.seg button', el => { starTab = el.dataset.t; Stars(); });
  on('[data-sp]', el => speak(el.dataset.sp));
  on('[data-g]', el => GDetail(el.dataset.g, () => go('star')));
  on('[data-un]', el => { const id = el.dataset.un, t = S.star[id]; delete S.star[id]; save(); Stars(); toast('Đã bỏ sao', () => { S.star[id] = t; save(); Stars(); }); });
  const fc = $('#fc'); if (fc) fc.onclick = () => Flash(shuffle(vs), 'Sổ tay', () => go('star'));
  const qz = $('#qz'); if (qz) qz.onclick = () => { const qs = shuffle(list).slice(0, 30).map(x => x.k ? vocabQ(x, vs.length >= 4 ? vs : byLesson(x.bai)) : pick(grammarQs(x))); Session(qs, 'Quiz Sổ tay', () => go('star')); };
}

// ---------- Tiến độ ----------
function Progress() {
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = dkey(d); days.push([k, S.xp[k] || 0, 'CN T2 T3 T4 T5 T6 T7'.split(' ')[d.getDay()]]); }
  const mx = Math.max(S.set.goal, ...days.map(d => d[1]));
  const lv = V.filter(v => learned(v.id)).length, lg = G.filter(g => learned(g.id)).length, totalXP = Object.values(S.xp).reduce((a, b) => a + b, 0);
  const tmr = dkey(Date.now() + 864e5), items = [...V, ...G];
  const dueT = items.filter(x => isDue(x.id)).length, dueM = items.filter(x => dueOf(x.id) === tmr).length;
  const boxes = [0, 1, 2, 3, 4, 5].map(b => items.filter(x => S.s[x.id] && S.s[x.id].box === b).length);
  const crowns = LESSONS.filter(crowned).length;
  view(`<div class="row sp">${levelBar()}</div><h1 style="margin-top:12px">📊 Tiến độ ${LVL.name}</h1>
  <div class="stats"><div><b>🔥${streak()}</b>ngày liền</div><div><b>${lv}</b>/ ${V.length} từ thuộc</div><div><b>${lg}</b>/ ${G.length} ngữ pháp</div></div>
  <div class="stats"><div><b>👑${crowns}</b>/ ${LESSONS.length} bài xong</div><div><b>${dueT}</b>cần ôn hôm nay</div><div><b>${dueM}</b>đến hạn ngày mai</div></div>
  <h2>Độ nhớ (hộp ôn tập 0 → 5)</h2>
  <div class="boxes">${boxes.map((n, b) => `<div><i style="height:${Math.round(n / Math.max(1, ...boxes) * 60)}px"></i><b>${n}</b>${b === 0 ? 'mới/sai' : b === 5 ? 'rất chắc' : 'hộp ' + b}</div>`).join('')}</div>
  <h2>XP 7 ngày qua · tổng ${totalXP} XP</h2>
  <div class="wbars">${days.map(([k, x, n], i) => `<div class="${i === 6 ? 'td' : ''}"><span style="font-size:10px">${x || ''}</span><i style="height:${Math.round(x / mx * 70)}px"></i>${n}</div>`).join('')}</div>
  <h2>Từng bài</h2>
  <table><tr><th>Bài</th><th>Bước</th><th>Từ vựng</th><th>Ngữ pháp</th></tr>${LESSONS.map(b => { const s = lessonStats(b); return `<tr><td><b>${b}</b>${crowned(b) ? ' 👑' : ''}</td><td>${stepsDone(b)}/${STEPS.length}</td><td>${s.v}%</td><td>${s.g === null ? '–' : s.g + '%'}</td></tr>`; }).join('')}</table>
  <h2>Lịch sử gần đây</h2>
  ${S.hist.length ? `<table>${S.hist.slice(0, 15).map(h => `<tr><td>${new Date(h.t).toLocaleDateString('vi-VN')}</td><td>${esc(h.title)}</td><td><b>${h.score}%</b></td></tr>`).join('')}</table>` : '<div class="muted">Chưa có lượt nào.</div>'}`);
  bindLevel(Progress);
}

// ---------- Cài đặt ----------
function Settings() {
  const t = (k, l) => `<div class="tog"><span>${l}</span><span class="sw ${S.set[k] ? 'on' : ''}" data-s="${k}"></span></div>`;
  view(`<h1>⚙️ Cài đặt</h1>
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
  <div class="muted" style="margin:14px 0;text-align:center;line-height:1.7">${LEVELS.map(L => LD[L.k] ? `${L.name} (${L.book}): ${LD[L.k].V.length} từ · ${LD[L.k].G.length} mẫu ngữ pháp · bài ${LD[L.k].lessons[0]}–${LD[L.k].lessons[LD[L.k].lessons.length - 1]}` : `${L.name} (${L.book}): sắp có`).join('<br>')}<br>Câu ví dụ và bài tập do app tự soạn.</div>`);
  on('[data-s]', el => { const k = el.dataset.s; S.set[k] = !S.set[k]; save(); el.classList.toggle('on', S.set[k]); });
  on('[data-th]', el => { S.set.theme = el.dataset.th; save(); applyTheme(); Settings(); });
  $('#goal').onchange = e => { S.set.goal = Math.max(10, +e.target.value || 50); save(); };
  $('#revmax').onchange = e => { S.set.revmax = Math.max(10, +e.target.value || 30); save(); };
  $('#exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `tibo-jp-saoluu-${today()}.json`; a.click(); };
  $('#imp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(txt => { try { const d = JSON.parse(txt); if (!d.s || !d.set) throw 0; S = Object.assign(structuredClone(DEF), d); S.set = Object.assign({}, DEF.set, S.set); save(); setLevel(S.lv || 'n5'); applyTheme(); toast('Đã khôi phục dữ liệu ✅'); Settings(); } catch { toast('File không hợp lệ'); } }); };
  let armed = false;
  $('#reset').onclick = e => { if (!armed) { armed = true; e.target.textContent = 'Bấm lần nữa để xóa hẳn'; setTimeout(() => { armed = false; const b = $('#reset'); if (b) b.textContent = 'Xóa toàn bộ tiến độ'; }, 3000); return; } const lvNow = S.lv; S = structuredClone(DEF); S.lv = lvNow; save(); applyTheme(); toast('Đã xóa tiến độ'); Settings(); };
}

go('home');
