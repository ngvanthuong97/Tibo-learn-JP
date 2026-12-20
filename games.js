// Trò chơi (Lật thẻ trí nhớ, Wisp hứng chữ) và Thi thử JLPT. Dùng chung dữ liệu và hàm của app.js.
'use strict';

const GS = () => S.game || (S.game = { mem: {}, catch: {}, mock: {} });
// Lấy từ/chữ trong các bài đang chọn ở tab Luyện; ít quá thì lấy cả cấp
function gamePool(kind, min) {
  const sel = x => QZ.sel.has(x.bai);
  if (kind === 'k') { const a = K.filter(sel); return a.length >= min ? a : K; }
  const ok = kind === 'kr' ? (v => v.k !== v.r && v.k.length <= 5) : (v => v.m.length <= 18 && v.k.length <= 6);
  const a = V.filter(v => sel(v) && ok(v)); return a.length >= min ? a : V.filter(ok);
}
function uniqBy(list, key, n) { const seen = new Set(), out = []; for (const x of shuffle(list)) { const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); if (out.length >= n) break; } } return out; }
const MODES = { vm: ['Từ ↔ Nghĩa', 'v'], kr: ['Chữ Hán ↔ Cách đọc', 'kr'], kh: ['Hán tự ↔ Âm Hán Việt', 'k'] };
const fmtT = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ---------- Lật thẻ trí nhớ ----------
const MEM = { mode: 'vm', n: 6 };
function MemorySetup() {
  const best = GS().mem[`${S.lv}-${MEM.mode}-${MEM.n}`];
  view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ Luyện</button><span class="pill">${LVL.name}</span></div>
  <div class="row" style="gap:12px;margin:4px 0 10px"><img src="${IMG('tibo_vui')}" class="gface"><div><h1 style="margin:0">Lật thẻ trí nhớ</h1><div class="muted">Lật 2 thẻ, ghép đúng cặp thì thẻ được giữ lại. Càng ít lượt càng nhiều sao!</div></div></div>
  <h2>Kiểu ghép</h2><div class="seg">${Object.entries(MODES).map(([k, [l]]) => `<button data-m="${k}" class="${MEM.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <h2>Số cặp</h2><div class="seg">${[[6, '6 cặp (dễ)'], [8, '8 cặp (khó)']].map(([v, l]) => `<button data-n="${v}" class="${MEM.n === v ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="muted" style="margin:12px 0">Lấy từ các bài đang chọn ở tab Luyện (${QZ.sel.size} bài).${best ? ` Kỷ lục: <b>${best.moves} lượt · ${fmtT(best.secs)}</b>` : ''}</div>
  <button class="btn" id="go">CHƠI</button>`);
  $('#back').onclick = () => go('quiz');
  on('[data-m]', el => { MEM.mode = el.dataset.m; MemorySetup(); });
  on('[data-n]', el => { MEM.n = +el.dataset.n; MemorySetup(); });
  $('#go').onclick = Memory;
}
function Memory() {
  const mode = MEM.mode, n = MEM.n, pool = gamePool(MODES[mode][1], n);
  const key = mode === 'vm' ? (x => x.m) : mode === 'kr' ? (x => x.r) : (x => x.hv);
  const items = uniqBy(pool, key, n);
  if (items.length < n) return toast('Chưa đủ từ để chơi, hãy chọn thêm bài ở tab Luyện');
  const face = (x, side) => side === 0 ? { t: mode === 'kh' ? x.c : x.k, cls: 'jp' } : { t: mode === 'vm' ? x.m : mode === 'kr' ? x.r : x.hv, cls: mode === 'kr' ? 'jp' : 'vn' };
  const cards = shuffle(items.flatMap((x, i) => [0, 1].map(side => ({ i, side, ...face(x, side) }))));
  let open = [], done = 0, moves = 0, lock = false; const t0 = Date.now();
  view(`<div class="top"><button class="x" id="quit">✕</button><div class="prog"><i id="mp" style="width:0%"></i></div><span class="pill" id="mv">0 lượt</span></div>
  <div class="mgrid c${n === 6 ? 3 : 4}">${cards.map((c, k) => `<button class="mcd" data-c="${k}"><i class="bk"></i><i class="fr ${c.cls} ${c.t.length > 6 ? 'sm' : ''}">${esc(c.t)}</i></button>`).join('')}</div>`, true);
  $('#quit').onclick = MemorySetup;
  on('.mcd', el => {
    const k = +el.dataset.c, c = cards[k];
    if (lock || el.classList.contains('up')) return;
    el.classList.add('up'); open.push([k, el]);
    if (c.side === 0) speak(mode === 'kh' ? kunSay(items[c.i]) || items[c.i].c : items[c.i].r);
    if (open.length < 2) return;
    moves++; $('#mv').textContent = `${moves} lượt`;
    const [[a, ea], [b, eb]] = open; open = [];
    if (cards[a].i === cards[b].i) {
      done++; ea.classList.add('ok'); eb.classList.add('ok'); beep(true); addXP(2); $('#mp').style.width = pct(done, n) + '%';
      if (done === n) setTimeout(() => memEnd(moves, Math.round((Date.now() - t0) / 1000), n, mode, items), 600);
    } else { lock = true; ea.classList.add('no'); eb.classList.add('no'); setTimeout(() => { ea.classList.remove('up', 'no'); eb.classList.remove('up', 'no'); lock = false; }, 850); }
  });
}
function memEnd(moves, secs, n, mode, items) {
  const stars = moves <= n + 2 ? 3 : moves <= Math.round(n * 1.7) ? 2 : 1;
  const k = `${S.lv}-${mode}-${n}`, b = GS().mem[k], rec = !b || moves < b.moves || (moves === b.moves && secs < b.secs);
  if (rec) GS().mem[k] = { moves, secs };
  addXP(stars * 5); save(); bump('game'); if (stars === 3 || rec) confetti();
  view(`<div class="res"><div style="font-size:16px;font-weight:800;color:var(--camdam)">Lật thẻ trí nhớ · ${MODES[mode][0]}</div>
  <div class="duo"><img src="${IMG(stars === 3 ? 'tibo_cuoi' : 'tibo_vui')}"><img src="${IMG('wisp_me')}"></div>
  <div class="big">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><div style="font-size:14px;font-weight:700">${moves} lượt · ${fmtT(secs)}${rec ? ' · 🏆 Kỷ lục mới!' : ''}</div></div>
  <h2>Các cặp vừa ghép</h2>${items.map(x => x.c ? kItem(x) : vItem(x)).join('')}
  <div class="spacer"></div><div class="dock"><div class="row"><button class="btn o f1" id="menu">Đổi kiểu</button><button class="btn g f1" id="again">CHƠI LẠI</button></div></div>`, true);
  bindVItems(() => { }); on('[data-kc]', el => KCard(el.dataset.kc, () => memEnd(moves, secs, n, mode, items)));
  $('#menu').onclick = MemorySetup; $('#again').onclick = Memory;
}

// ---------- Wisp hứng chữ ----------
const CT = { mode: 'vm' };
function CatchSetup() {
  const best = GS().catch[`${S.lv}-${CT.mode}`] || 0;
  view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ Luyện</button><span class="pill">${LVL.name}</span></div>
  <div class="row" style="gap:12px;margin:4px 0 10px"><img src="${IMG('wisp_cute')}" class="gface"><div><h1 style="margin:0">Wisp hứng chữ</h1><div class="muted">Đọc gợi ý ở trên, rồi chạm trái/giữa/phải để Wisp hứng đúng chữ đang rơi. Có 3 mạng ❤️.</div></div></div>
  <h2>Gợi ý → Hứng chữ</h2><div class="seg">${[['vm', 'Nghĩa → Từ'], ['kr', 'Cách đọc → Chữ Hán'], ['kh', 'Âm HV → Hán tự']].map(([k, l]) => `<button data-m="${k}" class="${CT.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="muted" style="margin:12px 0">Lấy từ các bài đang chọn ở tab Luyện (${QZ.sel.size} bài). Kỷ lục: <b>${best}</b> chữ</div>
  <button class="btn" id="go">CHƠI</button>`);
  $('#back').onclick = () => go('quiz');
  on('[data-m]', el => { CT.mode = el.dataset.m; CatchSetup(); });
  $('#go').onclick = Catch;
}
function Catch() {
  const mode = CT.mode, pool = gamePool(MODES[mode][1], 6);
  const key = mode === 'vm' ? (x => x.m) : mode === 'kr' ? (x => x.r) : (x => x.hv);
  if (uniqBy(pool, key, 6).length < 4) return toast('Chưa đủ từ để chơi, hãy chọn thêm bài ở tab Luyện');
  const hint = x => mode === 'vm' ? `${x.e || ''} ${esc(x.m)}` : mode === 'kr' ? esc(x.r) : `${esc(x.hv)}<small>${esc(x.m)}</small>`;
  const label = x => esc(mode === 'kh' ? x.c : x.k);
  let lane = 1, hearts = 3, score = 0, combo = 0, speed = 60, wave = null, last = 0, over = false, pauseT = 0;
  const missed = [];
  view(`<div class="top"><button class="x" id="quit">✕</button><span class="pill" id="ch">❤️❤️❤️</span><span class="pill" id="cs">0 chữ</span></div>
  <div class="chint" id="hint"></div>
  <div class="cf" id="cf"><div class="cwave" id="cw"></div><img src="${IMG('wisp_cute')}" class="cwisp" id="wisp"></div>
  <div class="row" style="gap:8px;margin-top:8px"><button class="btn o f1" id="cl">◀</button><button class="btn o f1" id="cr">▶</button></div>`, true);
  const cf = $('#cf'), cw = $('#cw'), wisp = $('#wisp');
  const place = () => { wisp.style.left = `calc(${lane * 33.333 + 16.666}% - 32px)`; };
  const newWave = () => {
    const right = pick(pool), wrong = distract(pool, 2, key, key(right));
    if (wrong.length < 2) return newWave();
    const items = shuffle([right, ...wrong]);
    wave = { y: -60, items, ans: items.indexOf(right), right };
    $('#hint').innerHTML = hint(right);
    cw.innerHTML = items.map((x, i) => `<span class="cb ${(mode === 'kh' ? x.c : x.k).length > 3 ? 'sm' : ''}" style="left:${i * 33.333}%">${label(x)}</span>`).join('');
    cw.style.transform = `translateY(-60px)`;
  };
  const end = () => {
    over = true; const k = `${S.lv}-${mode}`, best = GS().catch[k] || 0, rec = score > best;
    if (rec) GS().catch[k] = score; addXP(score); save(); bump('game'); if (rec && score) confetti();
    view(`<div class="res"><div style="font-size:16px;font-weight:800;color:var(--camdam)">Wisp hứng chữ</div>
    <div class="duo"><img src="${IMG(score >= 15 ? 'tibo_cuoi' : 'tibo_tinh')}"><img src="${IMG(rec ? 'wisp_me' : 'wisp_buon')}"></div>
    <div class="big">${score}</div><div style="font-size:14px;font-weight:700">chữ hứng đúng${rec ? ' · 🏆 Kỷ lục mới!' : ` · Kỷ lục: ${best}`}</div></div>
    ${missed.length ? `<h2>Chữ bị lỡ</h2>${missed.map(x => x.c ? kItem(x) : vItem(x)).join('')}` : ''}
    <div class="spacer"></div><div class="dock"><div class="row"><button class="btn o f1" id="menu">Đổi kiểu</button><button class="btn g f1" id="again">CHƠI LẠI</button></div></div>`, true);
    bindVItems(() => { }); on('[data-kc]', el => KCard(el.dataset.kc, CatchSetup));
    $('#menu').onclick = CatchSetup; $('#again').onclick = Catch;
  };
  const judge = () => {
    const ok = lane === wave.ans, x = wave.right, el = cw.children[wave.ans];
    el.classList.add('hit'); if (!ok && cw.children[lane]) cw.children[lane].classList.add('miss');
    beep(ok);
    if (ok) { score++; combo++; speed = Math.min(190, speed + 6); speak(mode === 'kh' ? kunSay(x) || x.c : x.r); $('#cs').textContent = `${score} chữ`; wisp.classList.add('yay'); }
    else { hearts--; combo = 0; if (!missed.includes(x)) missed.push(x); $('#ch').textContent = '❤️'.repeat(hearts) + '🤍'.repeat(3 - hearts); cf.classList.add('shake'); }
    if (S.s[x.id] || !ok) record(x.id, ok);
    pauseT = ok ? 450 : 1300; wave = null;
    setTimeout(() => { wisp.classList.remove('yay'); cf.classList.remove('shake'); }, 400);
    if (hearts <= 0) setTimeout(end, 1100);
  };
  const loop = t => {
    if (over || !document.body.contains(cf)) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (pauseT > 0) { pauseT -= dt * 1000; if (pauseT <= 0 && hearts > 0) newWave(); }
    else if (wave) {
      wave.y += speed * dt; cw.style.transform = `translateY(${wave.y}px)`;
      if (wave.y >= cf.clientHeight - 118) judge();
    }
    requestAnimationFrame(loop);
  };
  const move = d => { lane = Math.max(0, Math.min(2, lane + d)); place(); };
  cf.onpointerdown = e => { const r = cf.getBoundingClientRect(); lane = Math.max(0, Math.min(2, Math.floor((e.clientX - r.left) / r.width * 3))); place(); };
  $('#cl').onclick = () => move(-1); $('#cr').onclick = () => move(1);
  const kd = e => { if (!document.body.contains(cf)) return removeEventListener('keydown', kd); if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); };
  addEventListener('keydown', kd);
  $('#quit').onclick = () => { over = true; CatchSetup(); };
  place(); newWave(); requestAnimationFrame(loop);
}

// ---------- Thi thử JLPT ----------
const SECS = [['tv', 'Từ vựng – Chữ Hán'], ['np', 'Ngữ pháp'], ['dh', 'Đọc hiểu'], ['ng', 'Nghe']];
function mockQs() {
  const kw = V.filter(v => v.k !== v.r && v.k.length <= 6), tag = (q, sec) => ({ ...q, sec, force: true });
  const qs = [];
  // Từ vựng – chữ Hán: đọc chữ Hán, viết chữ Hán từ cách đọc, chọn nghĩa, chọn từ hợp nghĩa
  shuffle(kw).slice(0, 4).forEach(v => qs.push(tag({ ...vocabQ(v, kw, 'k2r'), q: 'Chọn cách đọc của từ' }, 'tv')));
  shuffle(kw).slice(0, 4).forEach(v => {
    const sameLen = kw.filter(x => x.k.length === v.k.length), wr = distract(sameLen.length >= 4 ? sameLen : kw, 3, x => x.k, v.k), opts = shuffle([v, ...wr]);
    qs.push({ kind: 'mc', id: v.id, item: v, sec: 'tv', q: 'Chọn cách viết bằng chữ Hán', prompt: `<div class="kanji s">${esc(v.r)}</div><div class="muted">${esc(v.m)}</div>`, opts: opts.map(x => esc(x.k)), ans: opts.indexOf(v), say: v.r, force: true });
  });
  shuffle(V).slice(0, 4).forEach(v => qs.push(tag(vocabQ(v, V, 'k2m'), 'tv')));
  // Ngữ pháp: điền vào chỗ trống + sắp xếp câu
  const gq = G.flatMap(grammarQs);
  shuffle(gq.filter(q => q.kind === 'mc')).slice(0, 10).forEach(q => qs.push(tag(q, 'np')));
  shuffle(gq.filter(q => q.kind === 'order')).slice(0, 2).forEach(q => qs.push(tag(q, 'np')));
  // Đọc hiểu: bài đọc (nếu cấp có) + hiểu câu
  const rbs = Object.keys(READ || {});
  if (rbs.length) {
    const b = pick(rbs), r = READ[b];
    r.q.forEach((x, i) => { const opts = shuffle([x.a, ...x.o]); qs.push({ kind: 'mc', id: `r${S.lv}-${b}-${i}`, norec: true, sec: 'dh', q: `Đọc đoạn văn và trả lời (${i + 1}/${r.q.length})`, prompt: `<div class="rdmini">${r.jp.map(x => S.set.reading ? furi(x) : esc(x)).join('')}</div><div class="jp" style="margin-top:10px">${esc(x.q)}</div>`, opts: opts.map(esc), ans: opts.indexOf(x.a), explain: x.a }); });
  }
  const exs = G.flatMap(g => g.vd.map(e => ({ g, e }))), allM = exs.map(x => x.e[2]);
  shuffle(exs).slice(0, rbs.length ? 2 : 5).forEach(({ g, e }) => {
    const opts = shuffle([e[2], ...distract(allM.map(m => ({ m })), 3, x => x.m, e[2]).map(x => x.m)]);
    qs.push({ kind: 'mc', id: g.id, item: g, sec: 'dh', q: 'Câu này có nghĩa là gì?', prompt: `<div class="jp">${esc(e[0])}</div>`, opts: opts.map(esc), ans: opts.indexOf(e[2]), say: e[0], force: true, explain: `${g.mau}: ${g.nghia}` });
  });
  // Nghe
  if ('speechSynthesis' in window) listenQs(shuffle(V).slice(0, 12), shuffle(G).slice(0, 6)).slice(0, 5).forEach(q => qs.push({ ...q, sec: 'ng' }));
  return qs;
}
function MockHome() {
  const hist = (GS().mock[S.lv] || []).slice(0, 5), hasR = Object.keys(READ || {}).length;
  view(`<div class="row sp" style="margin-bottom:8px"><button class="x" id="back">‹ Luyện</button><span class="pill">${LVL.name}</span></div>
  <div class="row" style="gap:12px;margin:4px 0 10px"><img src="${IMG('tibo_tinh')}" class="gface"><div><h1 style="margin:0">Thi thử JLPT ${LVL.name}</h1><div class="muted">Đề do app tự soạn theo dạng câu hỏi JLPT, lấy từ toàn bộ ${LVL.lessons.length} bài của ${LVL.name}. Mỗi lần thi là một đề mới.</div></div></div>
  <div class="mockt"><div><b>📖 Từ vựng – Chữ Hán</b>12 câu</div><div><b>📘 Ngữ pháp</b>12 câu</div><div><b>📰 Đọc hiểu</b>${hasR ? '1 bài đọc + 2 câu' : '5 câu'}</div><div><b>🎧 Nghe</b>5 câu</div></div>
  <div class="muted" style="margin:10px 0">⏱ 45 giây mỗi câu, không báo đúng sai giữa chừng. <b>Đạt</b> khi tổng ≥ 60% và không phần nào dưới 1/3.</div>
  <button class="btn" id="go">BẮT ĐẦU THI</button>
  ${hist.length ? `<h2>Lần thi gần đây</h2>${hist.map(h => `<div class="item"><span class="e">${h.pass ? '✅' : '📝'}</span><div class="m"><b>${h.score}% · ${h.pass ? 'Đạt' : 'Chưa đạt'}</b><small>${new Date(h.t).toLocaleDateString('vi-VN')} · ${SECS.filter(([k]) => h.sec[k]).map(([k, n]) => `${n} ${h.sec[k]}`).join(' · ')}</small></div></div>`).join('')}` : ''}`);
  $('#back').onclick = () => go('quiz');
  $('#go').onclick = () => {
    const qs = mockQs();
    Session(qs, `Thi thử JLPT ${LVL.name}`, MockHome, { exam: true, noRequeue: true, secs: qs.length * 45, onDone: score => mockDone(score, qs) });
  };
}
function mockDone(score, qs) {
  const right = SS.sec || {}, sec = {}; let pass = score >= 60;
  for (const [k] of SECS) { const n = qs.filter(q => q.sec === k).length; if (!n) continue; const r = right[k] || 0; sec[k] = `${r}/${n}`; if (r * 3 < n) pass = false; }
  const L = GS().mock[S.lv] || (GS().mock[S.lv] = []); L.unshift({ t: Date.now(), score, pass, sec }); GS().mock[S.lv] = L.slice(0, 20); save(); bump('game');
  if (pass) confetti();
  return `${pass ? '🎉 ĐẠT' : '📝 Chưa đạt'} · ` + SECS.filter(([k]) => sec[k]).map(([k, n]) => `${n}: ${sec[k]}`).join(' · ');
}

// ---------- Nhiệm vụ hằng ngày, hạt dẻ 🌰, huy hiệu ----------
const MISS = [['rev', 20, 'Trả lời đúng 20 câu'], ['step', 1, 'Hoàn thành 1 bước bài học'], ['step', 3, 'Hoàn thành 3 bước bài học'], ['game', 1, 'Chơi 1 trò chơi hoặc thi thử'], ['kj', 5, 'Trả lời đúng 5 câu Hán tự'], ['rev', 40, 'Trả lời đúng 40 câu']];
function dayState() {
  const d = today();
  if (!S.day || S.day.d !== d) {
    let h = 0; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const a = MISS[h % MISS.length]; let b = MISS[(h >> 4) % MISS.length]; if (b[0] === a[0]) b = MISS[(MISS.indexOf(a) + 3) % MISS.length];
    S.day = { d, c: {}, got: [], list: [['xp', 0, 'Đạt mục tiêu XP hôm nay'], a, b].map(m => m.slice()) };
  }
  return S.day;
}
const missNeed = m => m[0] === 'xp' ? S.set.goal : m[1];
const missHave = m => m[0] === 'xp' ? (S.xp[today()] || 0) : (dayState().c[m[0]] || 0);
function checkMissions(quiet) {
  const D = dayState(); let gain = 0;
  D.list.forEach((m, i) => { if (!D.got.includes(i) && missHave(m) >= missNeed(m)) { D.got.push(i); gain += 5; if (!quiet) toast(`🌰 +5 · Xong nhiệm vụ: ${m[2]}`); } });
  if (gain && D.got.length === D.list.length && !D.bonus) { D.bonus = 1; gain += 10; if (!quiet) setTimeout(() => toast('🎉 Xong cả 3 nhiệm vụ! Thưởng thêm 🌰 +10'), 1800); }
  if (gain) { S.nut = (S.nut || 0) + gain; save(); }
}
function bump(k, n = 1) { const D = dayState(); D.c[k] = (D.c[k] || 0) + n; checkMissions(); }
function missionsCard() {
  checkMissions(true); const D = dayState();
  return `<div class="miss"><div class="row sp"><b>🎯 Nhiệm vụ hôm nay</b><span class="pill">🌰 ${S.nut || 0}</span></div>
  ${D.list.map((m, i) => { const have = Math.min(missHave(m), missNeed(m)), ok = D.got.includes(i); return `<div class="mrow ${ok ? 'ok' : ''}"><span>${ok ? '✅' : '⬜'}</span><div class="f1">${esc(m[2])}<i><u style="width:${pct(have, missNeed(m))}%"></u></i></div><small>${have}/${missNeed(m)}</small></div>`; }).join('')}</div>`;
}
const STAGES = [[0, 'Wisp trứng', '🥚'], [30, 'Wisp con', '🌱'], [100, 'Wisp nhỏ', '🍃'], [250, 'Wisp lớn', '🌳'], [500, 'Wisp thần rừng', '✨']];
function wispCard() {
  const n = S.nut || 0; let i = 0; while (i + 1 < STAGES.length && n >= STAGES[i + 1][0]) i++;
  const nx = STAGES[i + 1], p = nx ? pct(n - STAGES[i][0], nx[0] - STAGES[i][0]) : 100;
  return `<div class="wispc"><img src="${IMG(['wisp_ngu', 'wisp_cute', 'wisp_me', 'wisp_toimo', 'wisp_me'][i])}" style="transform:scale(${0.8 + i * 0.06})"><div class="f1"><b>${STAGES[i][2]} ${STAGES[i][1]}</b><small>🌰 ${n} hạt dẻ${nx ? ` · còn ${nx[0] - n} hạt nữa để thành ${nx[1]}` : ' · đã lớn hết cỡ!'}</small><i><u style="width:${p}%"></u></i></div></div>`;
}
function badges() {
  const crowns = Object.values(S.step).filter(a => a.includes('te')).length;
  const lw = ALLV.filter(v => learned(v.id)).length, lk = ALLK.filter(k => learned(k.id)).length, sk = streak(), G0 = GS();
  const mock = Object.values(G0.mock).some(l => l.some(h => h.pass));
  const mem3 = Object.entries(G0.mem).some(([k, b]) => b.moves <= +k.split('-')[2] + 2), ct = Math.max(0, ...Object.values(G0.catch));
  return [['🔥', 'Chuỗi 3 ngày', sk >= 3], ['🔥', 'Chuỗi 7 ngày', sk >= 7], ['🏅', 'Chuỗi 30 ngày', sk >= 30],
    ['👑', 'Bài đầu tiên', crowns >= 1], ['👑', '10 bài', crowns >= 10], ['🏰', '25 bài', crowns >= 25],
    ['📗', '100 từ', lw >= 100], ['📚', '500 từ', lw >= 500], ['🎓', '1000 từ', lw >= 1000],
    ['漢', '50 chữ Hán', lk >= 50], ['🀄', '200 chữ Hán', lk >= 200], ['📝', 'Đậu thi thử', mock],
    ['🃏', 'Trí nhớ 3 sao', mem3], ['🧚', 'Hứng 20 chữ', ct >= 20], ['🌰', '100 hạt dẻ', (S.nut || 0) >= 100]];
}
function rewardsHTML() {
  const b = badges();
  return `<h2>Wisp của bạn</h2>${wispCard()}
  <h2>Huy hiệu · ${b.filter(x => x[2]).length}/${b.length}</h2><div class="bdg">${b.map(([i, n, ok]) => `<div class="${ok ? 'ok' : ''}"><b>${i}</b>${n}</div>`).join('')}</div>`;
}

// Mở app
go('home');
