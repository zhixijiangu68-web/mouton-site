// みずみち・記録（2026-12-10 オーナー「戦績、成績を閲覧できる機能が欲しい。また、ランキング機能も欲しい」→「両方（端末→全国の順）」）。
// 満開した庭・秘密の庭の結果を、この端末の localStorage（mizumichi-rec）にだけ残す。記録のページは kiroku.html。
// ランキングはまずこの端末の中だけ（大きさごとの最短手数・最短時間、秘密の庭の残り時間）。全国のランキングは別に用意する。
window.MZ_REC = (() => {
  'use strict';
  const KEY = 'mizumichi-rec', MAX_RUNS = 300;
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; };
  const blank = () => ({ v: 1, first: '', last: '', days: [], clears: 0, moves: 0, time: 0, hints: 0, moon: { tries: 0, clears: 0, fails: 0 }, runs: [] });
  function read() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!o || typeof o !== 'object') return blank();
      const b = blank();
      return Object.assign(b, o, { moon: Object.assign(b.moon, o.moon || {}), runs: Array.isArray(o.runs) ? o.runs : [], days: Array.isArray(o.days) ? o.days : [] });
    } catch (e) { return blank(); }
  }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 保存できない端末では、その場かぎり */ } }
  function touch(o) {
    const d = today();
    if (!o.first) o.first = d;
    o.last = d;
    if (!o.days.includes(d)) { o.days.push(d); if (o.days.length > 800) o.days = o.days.slice(-800); }
  }
  // 満開を一つ残す。run = { s: 0|1（秘密の庭か）, dy: 1（今日の庭。lv は 0）, lv, n（盤の大きさ）, m（手数）, t（秒）, h（ヒント）, r（秘密の庭の残り秒） }
  function add(run) {
    const o = read(); touch(o);
    o.clears++; o.moves += run.m | 0; o.time += run.t | 0; o.hints += run.h | 0;
    if (run.s) o.moon.clears++;
    o.runs.push(Object.assign({ d: today() }, run));
    if (o.runs.length > MAX_RUNS) o.runs = o.runs.slice(-MAX_RUNS);
    write(o);
    return rankOf(o, run);
  }
  function moonTry() { const o = read(); touch(o); o.moon.tries++; write(o); }
  function moonFail(run) { const o = read(); touch(o); o.moon.fails++; o.moves += (run && run.m) | 0; o.time += (run && run.t) | 0; write(o); }

  // 連続して遊んだ日数（今日か昨日で終わる続き）
  function streak(days) {
    const set = new Set(days), d = new Date();
    const key = x => `${x.getFullYear()}.${pad(x.getMonth() + 1)}.${pad(x.getDate())}`;
    if (!set.has(key(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (set.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  // ランキング（この端末）。ヒントを使った満開は、手数と時間の順位に入れない
  function boards(o) {
    o = o || read();
    const plain = o.runs.filter(r => !r.s && !r.h && !r.dy);
    const sizes = [...new Set(plain.map(r => r.n))].sort((a, b) => a - b);
    const bySize = sizes.map(n => {
      const list = plain.filter(r => r.n === n);
      return {
        n,
        moves: [...list].sort((a, b) => a.m - b.m || a.t - b.t).slice(0, 5),
        time: [...list].sort((a, b) => a.t - b.t || a.m - b.m).slice(0, 5),
      };
    });
    const moon = o.runs.filter(r => r.s).sort((a, b) => (b.r | 0) - (a.r | 0) || a.m - b.m).slice(0, 10);
    return { bySize, moon };
  }
  // 今の満開が、この端末の中で何位か（手数）
  function rankOf(o, run) {
    if (run.s) {
      const list = o.runs.filter(r => r.s).map(r => r.r | 0).sort((a, b) => b - a);
      return { kind: 'moon', place: list.indexOf(run.r | 0) + 1, of: list.length };
    }
    if (run.h || run.dy) return null;
    const list = o.runs.filter(r => !r.s && !r.h && r.n === run.n).map(r => r.m).sort((a, b) => a - b);
    return { kind: 'moves', place: list.indexOf(run.m) + 1, of: list.length };
  }
  function summary() {
    const o = read();
    return {
      first: o.first, last: o.last, days: o.days.length, streak: streak(o.days),
      clears: o.clears, moves: o.moves, time: o.time, hints: o.hints,
      moon: o.moon, normal: o.clears - o.moon.clears,
      highest: o.runs.filter(r => !r.s).reduce((a, r) => Math.max(a, r.lv | 0), 0),
      boards: boards(o), recent: o.runs.slice(-8).reverse(),
    };
  }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { /* なし */ } }

  // 全国ランキング（ranking-worker）。送り先（rank-config.js）が空なら使わない
  const endpoint = () => String(window.MZ_RANK_ENDPOINT || '').replace(/\/$/, '');
  // この端末の番号（でたらめな文字列。名前や生年月日とは結びつかない）
  function playerId() {
    try {
      let id = localStorage.getItem('mizumichi-player');
      if (!id || !/^[a-z0-9-]{8,40}$/.test(id)) {
        const b = new Uint8Array(12); crypto.getRandomValues(b);
        id = 'p-' + [...b].map(x => x.toString(16).padStart(2, '0')).join('');
        localStorage.setItem('mizumichi-player', id);
      }
      return id;
    } catch (e) { return ''; }
  }
  const nameGet = () => { try { return localStorage.getItem('mizumichi-name') || ''; } catch (e) { return ''; } };
  const nameSet = v => { try { localStorage.setItem('mizumichi-name', v); } catch (e) { /* なし */ } };
  async function send(payload) {
    const url = endpoint(); if (!url) throw new Error('off');
    const r = await fetch(url + '/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ player: playerId() }, payload)) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || String(r.status)), { code: j.error || r.status });
    return j;
  }
  async function top(board, by) {
    const url = endpoint(); if (!url) throw new Error('off');
    const r = await fetch(`${url}/scores?board=${encodeURIComponent(board)}&by=${by === 'time' ? 'time' : 'moves'}`);
    if (!r.ok) throw new Error(String(r.status));
    return (await r.json()).top || [];
  }
  return { add, moonTry, moonFail, summary, read, clear, online: () => Boolean(endpoint()), send, top, nameGet, nameSet };
})();
