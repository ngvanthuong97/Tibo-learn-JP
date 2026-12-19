// Tibo & Wisp học N4 — toàn bộ logic app (không cần server, lưu tiến độ trên máy)
'use strict';

// ---------- Dữ liệu ----------
const LESSONS = Object.keys(VOCAB).map(Number).sort((a, b) => a - b);
const V = [];
for (const bai of LESSONS) VOCAB[bai].forEach(w => V.push({ id: `v${bai}-${w[0]}`, bai, k: w[0], r: w[1], hv: w[2], m: w[3], e: w[4] }));
const VBY = Object.fromEntries(V.map(v => [v.id, v]));
const G = GRAMMAR.map(g => ({ ...g, id: 'g' + g.id }));
const GBY = Object.fromEntries(G.map(g => [g.id, g]));

// ---------- Lưu trữ ----------
const KEY = 'tibo-n4-v1';
const DEF = { s: {}, star: {}, xp: {}, hist: [], set: { hv: true, sound: true, voice: true, autostar: true, reading: true, goal: 50 } };
let S;
try { S = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY) || '{}')); S.set = Object.assign({}, DEF.set, S.set); }
catch { S = structuredClone(DEF); }
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const st = id => S.s[id] || (S.s[id] = { c: 0, w: 0, box: 0, t: 0 });
const box = id => (S.s[id] ? S.s[id].box : 0);
const learned = id => box(id) >= 3;
function addXP(n) { const d = today(); S.xp[d] = (S.xp[d] || 0) + n; }
function streak() {
  let n = 0; const d = new Date();
  if (!S.xp[today()]) d.setDate(d.getDate() - 1);
  for (;;) { const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (S.xp[k]) { n++; d.setDate(d.getDate() - 1); } else break; }
  return n;
}
function record(id, ok) {
  const s = st(id); s.t = Date.now();
  if (ok) { s.c++; s.box = Math.min(5, s.box + 1); addXP(10); }
  else { s.w++; s.box = 0; if (S.set.autostar && s.w >= 2 && !S.star[id]) { S.star[id] = Date.now(); return 'star'; } }
  return '';
}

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

// Phát âm bằng giọng tiếng Nhật có sẵn trên máy
let jaVoice = null;
function loadVoice() { const vs = speechSynthesis.getVoices(); jaVoice = vs.find(v => v.lang === 'ja-JP' && /Kyoko|O-ren|Otoya/.test(v.name)) || vs.find(v => v.lang && v.lang.startsWith('ja')) || null; }
if ('speechSynthesis' in window) { loadVoice(); speechSynthesis.onvoiceschanged = loadVoice; }
function speak(text) {
  if (!('speechSynthesis' in window) || !S.set.voice) return;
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
const TABS = [['home', '🏠', 'Học'], ['quiz', '🎯', 'Quiz'], ['star', '⭐', 'Sao'], ['prog', '📊', 'Tiến độ'], ['set', '⚙️', 'Cài đặt']];
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, i, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}"><b>${i}</b>${n}</button>`).join('');
  $('#tabs').querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
}
function go(t) { tab = t; document.body.classList.remove('full'); stopTimer(); renderTabs(); ({ home: Home, quiz: QuizSetup, star: Stars, prog: Progress, set: Settings })[t](); scrollTo(0, 0); }
function view(html, full) { document.body.classList.toggle('full', !!full); $('#app').innerHTML = html; }
const on = (sel, fn) => document.querySelectorAll(sel).forEach(el => el.onclick = e => fn(el, e));

// ---------- Trang Học ----------
function lessonStats(bai) {
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai);
  return { v: pct(vs.filter(v => learned(v.id)).length, vs.length), g: gs.length ? pct(gs.filter(g => learned(g.id)).length, gs.length) : null, nv: vs.length, ng: gs.length };
}
function Home() {
  const xpT = S.xp[today()] || 0, stars = Object.keys(S.star).length, sk = streak();
  const greet = xpT >= S.set.goal ? 'Xong mục tiêu hôm nay rồi! すごい! 🎉' : sk ? `Chuỗi ${sk} ngày rồi, giữ lửa nhé! 🔥` : 'おはよう! Mình học bài nào hôm nay? 💪';
  view(`
  <div class="row sp"><div class="row"><span class="pill">🔥 ${sk} ngày</span><span class="pill">⭐ ${stars}</span></div><span class="pill" style="color:var(--camdam)">⚡ ${xpT}/${S.set.goal} XP</span></div>
  <div class="hero"><img src="img/hero.jpg" alt=""><div class="bubble">${greet}</div></div>
  <h2>Minna no Nihongo II · N4</h2>
  <div class="grid">${LESSONS.map(b => { const s = lessonStats(b); const crown = s.v >= 90 && (s.g === null || s.g >= 90) ? '👑' : '';
    return `<button class="les" data-b="${b}"><div class="n">Bài ${b} ${crown}</div><div class="t">${esc(LESSON_INFO[b] || '')}</div>
    <div class="bar"><i style="width:${s.v}%"></i></div><div class="bar g"><i style="width:${s.g || 0}%"></i></div>
    <div class="mini"><span>Từ ${s.v}%</span><span>${s.g === null ? 'NP đang soạn' : 'NP ' + s.g + '%'}</span></div></button>`; }).join('')}</div>`);
  on('.les', el => Lesson(+el.dataset.b));
}

let lessonTab = 'v';
function Lesson(bai, t) {
  if (t) lessonTab = t;
  const vs = V.filter(v => v.bai === bai), gs = G.filter(g => g.bai === bai), s = lessonStats(bai);
  let body;
  if (lessonTab === 'v') {
    body = `<div class="row" style="gap:8px;margin:12px 0"><button class="btn o f1" id="fc">🃏 Lật thẻ</button><button class="btn f1" id="pr">✏️ Luyện tập</button></div>
    <button class="btn t" id="weak" style="margin-bottom:12px">🔁 Ôn từ chưa thuộc (${vs.filter(v => !learned(v.id)).length})</button>
    ${vs.map(v => vItem(v)).join('')}`;
  } else {
    body = gs.length ? `<button class="btn" id="gp" style="margin:12px 0">✏️ Luyện tập ngữ pháp bài ${bai}</button>
    ${gs.map(g => `<button class="item" data-g="${g.id}"><span class="e">${learned(g.id) ? '✅' : '📘'}</span><div class="m"><b style="font-size:16px">${esc(g.mau)}</b><small>${esc(g.nghia)}</small></div><span class="s" data-st="${g.id}">${S.star[g.id] ? '⭐' : '☆'}</span></button>`).join('')}`
      : `<div class="empty"><img src="${IMG('tibo_nghi')}"><br>Ngữ pháp bài ${bai} đang được soạn, sắp có nhé!</div>`;
  }
  view(`<div class="row sp" style="margin-bottom:6px"><button class="x" id="back">‹</button><span class="pill">Từ ${s.v}% · NP ${s.g ?? '–'}%</span></div>
  <h1 style="margin-top:0">Bài ${bai} <span class="muted" style="font-size:14px;font-weight:600">${esc(LESSON_INFO[bai] || '')}</span></h1>
  <div class="seg"><button data-t="v" class="${lessonTab === 'v' ? 'on' : ''}">Từ vựng (${vs.length})</button><button data-t="g" class="${lessonTab === 'g' ? 'on' : ''}">Ngữ pháp (${gs.length})</button></div>
  ${body}`);
  $('#back').onclick = () => go('home');
  on('.seg button', el => Lesson(bai, el.dataset.t));
  bindVItems(() => Lesson(bai));
  const back = () => Lesson(bai);
  if (lessonTab === 'v') {
    $('#fc').onclick = () => Flash(shuffle(vs), `Bài ${bai}`, back);
    $('#pr').onclick = () => Session(vocabQs(shuffle(vs).slice(0, 12), vs), `Bài ${bai} · Từ vựng`, back);
    $('#weak').onclick = () => { const w = vs.filter(v => !learned(v.id)); if (!w.length) return toast('Thuộc hết từ bài này rồi! 🎉'); Session(vocabQs(shuffle(w).slice(0, 12), vs), `Bài ${bai} · Ôn từ`, back); };
  } else if (gs.length) {
    $('#gp').onclick = () => Session(shuffle(gs.flatMap(grammarQs)).slice(0, 12), `Bài ${bai} · Ngữ pháp`, back);
    on('[data-g]', (el, e) => { if (e.target.dataset.st) return; GDetail(el.dataset.g, back); });
    bindStar(back);
  }
}
function vItem(v) {
  return `<div class="item"><span class="e">${v.e || '🔤'}</span>
  <button class="f1 row" data-sp="${esc(v.r)}" style="text-align:left;gap:10px"><span class="k">${esc(v.k)}</span><span class="m">${v.k !== v.r ? esc(v.r) + ' · ' : ''}${esc(v.m)}${S.set.hv && v.hv ? `<small>${esc(v.hv)}${learned(v.id) ? ' · ✅ đã thuộc' : ''}</small>` : learned(v.id) ? '<small>✅ đã thuộc</small>' : ''}</span></button>
  <button class="s" data-st="${v.id}">${S.star[v.id] ? '⭐' : '☆'}</button></div>`;
}
function bindVItems(rerender) { on('[data-sp]', el => speak(el.dataset.sp)); bindStar(rerender); }
function bindStar(rerender) {
  on('[data-st]', (el, e) => {
    e.stopPropagation(); const id = el.dataset.st;
    if (S.star[id]) { delete S.star[id]; el.textContent = '☆'; } else { S.star[id] = Date.now(); el.textContent = '⭐'; toast('Đã thêm vào mục ⭐ Sao'); }
    save();
  });
}

// ---------- Chi tiết ngữ pháp ----------
function GDetail(id, back) {
  const g = GBY[id];
  view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ Bài ${g.bai}</button><button class="s" data-st="${g.id}" style="font-size:28px">${S.star[g.id] ? '⭐' : '☆'}</button></div>
  <div class="gtitle">${esc(g.mau)}</div>
  <div class="form">${esc(g.cautruc)}</div>
  <div class="note"><b>Ý nghĩa:</b> ${esc(g.nghia)}<br>${esc(g.giaithich)}${g.luuy ? `<div class="warn">⚠ ${esc(g.luuy)}</div>` : ''}</div>
  <h2>Ví dụ (bấm để nghe)</h2>
  ${g.vd.map(([j, r, n]) => `<button class="exs" data-sp="${esc(j)}"><div class="j">${esc(j)} 🔊</div>${S.set.reading ? `<div class="r">${esc(r)}</div>` : ''}${esc(n)}</button>`).join('')}
  <div class="spacer"></div>
  <div class="dock"><div><button class="btn" id="do">LÀM BÀI TẬP MẪU NÀY ✏️</button></div></div>`, true);
  $('#back').onclick = back;
  on('[data-sp]', el => speak(el.dataset.sp));
  bindStar(() => { });
  $('#do').onclick = () => Session(shuffle(grammarQs(g)), g.mau, () => GDetail(id, back));
}

// ---------- Sinh câu hỏi ----------
function distract(list, n, key, avoid) {
  const seen = new Set([avoid]); const out = [];
  for (const x of shuffle(list)) { const val = key(x); if (!seen.has(val)) { seen.add(val); out.push(x); if (out.length >= n) break; } }
  return out;
}
function vocabQ(v, pool) {
  const big = pool.length >= 4 ? pool : V.filter(x => x.bai === v.bai);
  const types = ['k2m', 'm2k', 'k2m', 'm2k'];
  if (v.k !== v.r) types.push('k2r', 'k2r');
  if ('speechSynthesis' in window && S.set.voice) types.push('listen');
  const t = pick(types);
  const mk = (prompt, right, wrongs, fmt, q) => {
    const opts = shuffle([right, ...wrongs]);
    return { kind: 'mc', id: v.id, item: v, q, prompt, opts: opts.map(fmt), ans: opts.indexOf(right), say: v.r };
  };
  const word = x => x.k !== x.r ? `${esc(x.k)}<small>${esc(x.r)}</small>` : esc(x.k);
  if (t === 'k2m') return mk(`<div class="kanji ${v.k.length > 5 ? 's' : ''}">${esc(v.k)}</div>`, v, distract(big, 3, x => x.m, v.m), x => esc(x.m), 'Chọn nghĩa đúng');
  if (t === 'm2k') return mk(`<div class="emo">${v.e || ''}</div><div class="mean">${esc(v.m)}</div>`, v, distract(big, 3, x => x.k, v.k), word, 'Chọn từ tiếng Nhật đúng');
  if (t === 'k2r') return mk(`<div class="kanji ${v.k.length > 5 ? 's' : ''}">${esc(v.k)}</div>`, v, distract(big.filter(x => x.k !== x.r), 3, x => x.r, v.r), x => esc(x.r), 'Chọn cách đọc đúng');
  const q = mk(`<button class="emo" data-say>🔊</button><div class="muted">Bấm loa để nghe lại</div>`, v, distract(big, 3, x => x.k, v.k), x => esc(x.k), 'Nghe và chọn từ đúng');
  q.autoplay = true; return q;
}
function vocabQs(items, pool) {
  const qs = items.map(v => vocabQ(v, pool));
  if (items.length >= 5) qs.splice(Math.min(4, qs.length), 0, { kind: 'match', items: shuffle(items).slice(0, 5) });
  return qs;
}
function grammarQs(g) {
  const qs = g.bt.map(b => {
    const opts = shuffle([b.a, ...b.o]);
    return { kind: 'mc', id: g.id, item: g, q: 'Chọn từ điền vào chỗ trống', prompt: `<div class="jp">${esc(b.q).replace('＿＿', '<span class="blank">？</span>')}</div><div class="muted" style="margin-top:6px">${esc(b.vn)}</div>`, opts: opts.map(esc), ans: opts.indexOf(b.a), say: b.q.replace('＿＿', b.a), explain: `${g.mau}: ${g.nghia}` };
  });
  (g.sx || []).forEach(x => qs.push({ kind: 'order', id: g.id, item: g, vn: x.vn, tu: x.tu, chips: shuffle([...x.tu, ...(x.nhieu || [])]), explain: `${g.mau}: ${g.nghia}` }));
  return qs;
}

// ---------- Một lượt học kiểu Duolingo ----------
let SS = null, timerId = null;
function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
function Session(qs, title, back, opt = {}) {
  if (!qs.length) return toast('Chưa có câu hỏi nào trong phạm vi này');
  SS = { qs: qs.slice(), i: 0, total: qs.length, right: 0, wrong: [], combo: 0, title, back, exam: !!opt.exam, start: Date.now(), xp0: S.xp[today()] || 0, requeued: new Set(), answered: 0 };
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
  on('[data-say]', () => speak(q.say));
  if (q.autoplay) setTimeout(() => speak(q.say), 250);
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
  else { SS.combo = 0; if (firstTry && !SS.wrong.includes(q.item)) SS.wrong.push(q.item); if (!SS.exam && !SS.requeued.has(q)) { SS.requeued.add(q); SS.qs.push(q); } }
  if (SS.exam) { SS.i++; return showQ(); }
  beep(ok); if (q.say && ok) speak(q.say);
  const face = ok ? (SS.combo >= 5 && SS.combo % 5 === 0 ? 'tibo_cuoi' : pick(['tibo_vui', 'wisp_me'])) : pick(['tibo_buon', 'wisp_buon']);
  const it = q.item, isV = q.id.startsWith('v');
  const detail = isV ? `${esc(it.k)}${it.k !== it.r ? ' (' + esc(it.r) + ')' : ''} = <b style="font-size:13px">${esc(it.m)}</b>` : esc(q.explain || '');
  const head = ok ? (SS.combo >= 5 && SS.combo % 5 === 0 ? `Combo x${SS.combo}! 最高!` : pick(['Giỏi quá! すごい!', 'Chính xác! 正解!', 'Tuyệt! いいね!', 'Đúng rồi! やった!'])) : pick(['Tiếc quá…', 'Chưa đúng rồi…', 'Suýt nữa thôi!']);
  const sub = ok ? `+10 XP${isV ? ' · ' + detail : ''}` : `Đáp án: <b style="font-size:13px">${rightText}</b><br>${detail}${r === 'star' ? '<br>⭐ Sai 2 lần nên đã thêm vào mục Sao' : ''}<br>Câu này sẽ quay lại nhé!`;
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
  const [f1, f2, msg] = score >= 90 ? ['tibo_cuoi', 'wisp_me', 'やったね! Xuất sắc!'] : score >= 60 ? ['tibo_tinh', 'wisp_toimo', 'Gần được rồi! Ôn thêm chút nữa nhé'] : ['tibo_lo', 'wisp_so', 'Không sao, mình ôn lại nhé!'];
  view(`<div class="res"><div style="font-size:16px;font-weight:800;color:var(--camdam)">Hoàn thành: ${esc(SS.title)}</div>
  <div class="duo"><img src="${IMG(f1)}"><img src="${IMG(f2)}"></div>
  <div class="big" style="color:${score >= 60 ? 'var(--ladam)' : 'var(--sai)'}">${score}%</div><div style="font-size:14px;font-weight:700">${SS.right}/${SS.total} câu đúng ngay lần đầu · ${msg}</div></div>
  <div class="stats"><div><b>+${xp}</b>XP</div><div><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b>thời gian</div><div><b>🔥${streak()}</b>ngày liền</div></div>
  ${SS.wrong.length ? `<h2>Câu sai (bấm ☆ để lưu ôn lại)</h2>${SS.wrong.map(it => it.k ? vItem(it) : `<div class="item"><span class="e">📘</span><div class="m"><b>${esc(it.mau)}</b><small>${esc(it.nghia)}</small></div><button class="s" data-st="${it.id}">${S.star[it.id] ? '⭐' : '☆'}</button></div>`).join('')}` : ''}
  <div class="spacer"></div>
  <div class="dock"><div class="row">${SS.wrong.length ? '<button class="btn o f1" id="redo">Làm lại câu sai</button>' : ''}<button class="btn g f1" id="done">XONG</button></div></div>`, true);
  bindVItems(() => { });
  $('#done').onclick = SS.back;
  const rd = $('#redo'); if (rd) rd.onclick = () => { const w = SS.wrong; const qs = w.flatMap(it => it.k ? [vocabQ(it, V.filter(x => x.bai === it.bai))] : grammarQs(it).slice(0, 1)); Session(shuffle(qs), 'Làm lại câu sai', SS.back); };
}

// ---------- Lật thẻ ----------
function Flash(list, title, back) {
  const q = list.slice(); let i = 0, flipped = false, ok = 0;
  const draw = () => {
    if (i >= q.length) {
      view(`<div class="res"><div class="duo"><img src="${IMG('tibo_vui')}"><img src="${IMG('wisp_me')}"></div><div class="big">${ok}</div><div style="font-weight:700">từ đã nhớ trong lượt này</div></div><div class="spacer"></div><div class="dock"><div class="row"><button class="btn o f1" id="again">Học lại</button><button class="btn g f1" id="done">XONG</button></div></div>`, true);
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
    bindStar(() => { });
    $('#yes').onclick = () => { const s = st(v.id); s.box = Math.min(5, s.box + 1); s.t = Date.now(); addXP(2); save(); ok++; i++; flipped = false; draw(); };
    $('#no').onclick = () => { st(v.id).box = 0; save(); q.push(v); i++; flipped = false; draw(); };
    // vuốt trái/phải
    let x0 = null; const c = $('#card');
    c.ontouchstart = e => x0 = e.touches[0].clientX;
    c.ontouchend = e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (dx > 70) $('#yes').click(); else if (dx < -70) $('#no').click(); };
  };
  draw();
}

// ---------- Quiz tổng hợp ----------
const QZ = { sel: new Set([26]), what: 'both', src: 'all', n: 20, exam: false };
function QuizSetup() {
  const pool = quizPool();
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(QZ[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  view(`<div class="row" style="gap:12px;margin:4px 0 6px"><img src="${IMG('wisp_toimo')}" style="width:62px;height:62px;border-radius:50%;object-fit:cover;border:3px solid #fff"><div><h1 style="margin:0">Quiz tổng hợp</h1><div class="muted">Đã chọn ${QZ.sel.size} bài · có ${pool.length} mục để hỏi</div></div></div>
  <h2>Chọn bài</h2>
  <div class="quick"><button data-q="all">Tất cả</button><button data-q="none">Bỏ chọn</button>${[[26, 30], [31, 35], [36, 40], [41, 45], [46, 50]].map(([a, b]) => `<button data-q="${a}-${b}">${a}–${b}</button>`).join('')}</div>
  <div class="lgrid">${LESSONS.map(b => `<button data-l="${b}" class="${QZ.sel.has(b) ? 'on' : ''}">${b}</button>`).join('')}</div>
  <h2>Nội dung</h2>${seg('what', [['v', 'Từ vựng'], ['g', 'Ngữ pháp'], ['both', 'Cả hai']])}
  <h2>Lấy câu từ</h2>${seg('src', [['all', 'Toàn bộ'], ['star', 'Chỉ ⭐'], ['weak', 'Hay sai']])}
  <h2>Số câu</h2>${seg('n', [[10, '10'], [20, '20'], [30, '30'], [50, '50']])}
  <div class="tog">⏱ Chế độ thi thử (bấm giờ, chấm điểm cuối bài)<span class="sw ${QZ.exam ? 'on' : ''}" id="exam"></span></div>
  <div style="height:16px"></div>
  <button class="btn" id="go">BẮT ĐẦU QUIZ</button>`);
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
  Session(qs, `Quiz bài ${name}`, () => go('quiz'), { exam: QZ.exam });
}

// ---------- Mục Sao ----------
let starTab = 'v';
function Stars() {
  const ids = Object.keys(S.star).sort((a, b) => S.star[b] - S.star[a]);
  const vs = ids.filter(i => VBY[i]).map(i => VBY[i]), gs = ids.filter(i => GBY[i]).map(i => GBY[i]);
  const list = starTab === 'v' ? vs : gs;
  view(`<h1>⭐ Cần ôn lại</h1>
  <div class="seg" style="margin-bottom:12px"><button data-t="v" class="${starTab === 'v' ? 'on' : ''}">Từ vựng (${vs.length})</button><button data-t="g" class="${starTab === 'g' ? 'on' : ''}">Ngữ pháp (${gs.length})</button></div>
  ${list.length ? `<div class="row" style="gap:8px;margin-bottom:12px">${starTab === 'v' ? '<button class="btn o f1" id="fc">🃏 Học thẻ</button>' : ''}<button class="btn f1" id="qz">🎯 Quiz mục sao</button></div>
  <div class="muted" style="margin-bottom:8px">Nhớ rồi thì bấm ⭐ để bỏ sao.</div>
  ${list.map(x => x.k ? `<div class="item"><span class="e">${x.e || '🔤'}</span><button class="f1 row" data-sp="${esc(x.r)}" style="text-align:left;gap:10px"><span class="k">${esc(x.k)}</span><span class="m">${x.k !== x.r ? esc(x.r) + ' · ' : ''}${esc(x.m)}<small>Bài ${x.bai} · sai ${S.s[x.id]?.w || 0} lần</small></span></button><button class="s" data-un="${x.id}">⭐</button></div>`
    : `<div class="item"><span class="e">📘</span><button class="f1 m" data-g="${x.id}" style="text-align:left"><b style="font-size:15px">${esc(x.mau)}</b><small>Bài ${x.bai} · ${esc(x.nghia)}</small></button><button class="s" data-un="${x.id}">⭐</button></div>`).join('')}`
    : `<div class="empty"><img src="${IMG('wisp_ngu')}"><br><b>Không có mục sao nào.</b><br>Khi học, bấm ☆ ở từ hoặc mẫu ngữ pháp khó để lưu vào đây.</div>`}`);
  on('.seg button', el => { starTab = el.dataset.t; Stars(); });
  on('[data-sp]', el => speak(el.dataset.sp));
  on('[data-g]', el => GDetail(el.dataset.g, () => go('star')));
  on('[data-un]', el => { const id = el.dataset.un, t = S.star[id]; delete S.star[id]; save(); Stars(); toast('Đã bỏ sao', () => { S.star[id] = t; save(); Stars(); }); });
  const fc = $('#fc'); if (fc) fc.onclick = () => Flash(shuffle(vs), 'Mục sao', () => go('star'));
  const qz = $('#qz'); if (qz) qz.onclick = () => { const qs = shuffle(list).slice(0, 30).map(x => x.k ? vocabQ(x, vs.length >= 4 ? vs : V.filter(v => v.bai === x.bai)) : pick(grammarQs(x))); Session(qs, 'Quiz mục sao', () => go('star')); };
}

// ---------- Tiến độ ----------
function Progress() {
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; days.push([k, S.xp[k] || 0, 'CN T2 T3 T4 T5 T6 T7'.split(' ')[d.getDay()]]); }
  const mx = Math.max(S.set.goal, ...days.map(d => d[1]));
  const lv = V.filter(v => learned(v.id)).length, lg = G.filter(g => learned(g.id)).length, totalXP = Object.values(S.xp).reduce((a, b) => a + b, 0);
  view(`<h1>📊 Tiến độ</h1>
  <div class="stats"><div><b>🔥${streak()}</b>ngày liền</div><div><b>${lv}</b>/ ${V.length} từ thuộc</div><div><b>${lg}</b>/ ${G.length} ngữ pháp</div></div>
  <h2>XP 7 ngày qua · tổng ${totalXP} XP</h2>
  <div class="wbars">${days.map(([k, x, n], i) => `<div class="${i === 6 ? 'td' : ''}"><span style="font-size:10px">${x || ''}</span><i style="height:${Math.round(x / mx * 70)}px"></i>${n}</div>`).join('')}</div>
  <h2>Từng bài</h2>
  <table><tr><th>Bài</th><th>Từ vựng</th><th>Ngữ pháp</th></tr>${LESSONS.map(b => { const s = lessonStats(b); return `<tr><td><b>${b}</b></td><td>${s.v}%</td><td>${s.g === null ? '–' : s.g + '%'}</td></tr>`; }).join('')}</table>
  <h2>Lịch sử gần đây</h2>
  ${S.hist.length ? `<table>${S.hist.slice(0, 15).map(h => `<tr><td>${new Date(h.t).toLocaleDateString('vi-VN')}</td><td>${esc(h.title)}</td><td><b>${h.score}%</b></td></tr>`).join('')}</table>` : '<div class="muted">Chưa có lượt nào.</div>'}`);
}

// ---------- Cài đặt ----------
function Settings() {
  const t = (k, l) => `<div class="tog"><span>${l}</span><span class="sw ${S.set[k] ? 'on' : ''}" data-s="${k}"></span></div>`;
  view(`<h1>⚙️ Cài đặt</h1>
  ${t('hv', 'Hiện âm Hán Việt')}${t('reading', 'Hiện cách đọc ở câu ví dụ')}${t('voice', 'Đọc tiếng Nhật (giọng iPhone)')}${t('sound', 'Âm thanh đúng / sai')}${t('autostar', 'Tự đánh ⭐ khi sai 2 lần')}
  <div class="tog"><span>Mục tiêu XP mỗi ngày</span><input type="number" id="goal" min="10" step="10" value="${S.set.goal}"></div>
  <h2>Sao lưu dữ liệu</h2>
  <div class="muted" style="margin-bottom:8px">Điểm, sao và tiến độ chỉ lưu trên máy này. Thỉnh thoảng anh nên sao lưu ra file.</div>
  <div class="row" style="gap:8px"><button class="btn o f1" id="exp">⬇️ Sao lưu</button><label class="btn o f1" style="cursor:pointer">⬆️ Khôi phục<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
  <h2>Cài lên iPhone</h2>
  <div class="note">Mở trang này bằng <b>Safari</b> → bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên) → <b>Thêm vào MH chính</b>. App sẽ có biểu tượng Tibo &amp; Wisp và dùng được khi không có mạng.</div>
  <h2>Khác</h2>
  <button class="btn r" id="reset">Xóa toàn bộ tiến độ</button>
  <div class="muted" style="margin:14px 0;text-align:center">Dữ liệu: ${V.length} từ vựng · ${G.length} mẫu ngữ pháp · bài ${LESSONS[0]}–${LESSONS[LESSONS.length - 1]}</div>`);
  on('[data-s]', el => { const k = el.dataset.s; S.set[k] = !S.set[k]; save(); el.classList.toggle('on', S.set[k]); });
  $('#goal').onchange = e => { S.set.goal = Math.max(10, +e.target.value || 50); save(); };
  $('#exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `tibo-n4-saoluu-${today()}.json`; a.click(); };
  $('#imp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(txt => { try { const d = JSON.parse(txt); if (!d.s || !d.set) throw 0; S = Object.assign(structuredClone(DEF), d); save(); toast('Đã khôi phục dữ liệu ✅'); Settings(); } catch { toast('File không hợp lệ'); } }); };
  let armed = false;
  $('#reset').onclick = e => { if (!armed) { armed = true; e.target.textContent = 'Bấm lần nữa để xóa hẳn'; setTimeout(() => { armed = false; const b = $('#reset'); if (b) b.textContent = 'Xóa toàn bộ tiến độ'; }, 3000); return; } S = structuredClone(DEF); save(); toast('Đã xóa tiến độ'); Settings(); };
}

go('home');
