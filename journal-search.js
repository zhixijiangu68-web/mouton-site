// すべての記事のページ（journal.html）の検索。2026-12-10 オーナー「すべての記事のページでは細かく過去の記事を検索できるようにしたい」。
// 索引は search.json（今の記事とこれまでの記事の、題・副題・説明・判定表・本文）。探しはじめたときに一度だけ読み込む。外のサービスは使わない。
// ひらがな・カタカナ、全角・半角、大文字・小文字の違いは無視し、スペースで区切った言葉をすべて含む記事を出す。
// 条件は URL（?q=…&shelf=…&month=…&sort=…&arc=0）に残すので、そのまま共有できる。
(() => {
  'use strict';
  const form = document.querySelector('.rn-seek');
  if (!form) return;
  const q = form.elements.q, shelf = form.elements.shelf, month = form.elements.month, sort = form.elements.sort, arc = form.elements.arc;
  const count = form.querySelector('.rn-seek-count');
  const base = document.querySelector('.rn-current');
  const out = document.querySelector('.rn-results');
  const moreWrap = document.querySelector('.rn-more-wrap');
  const more = moreWrap.querySelector('.rn-more');
  const PAGE = 40;
  const GROUPS = {
    thought: ['thought'], life: ['life', 'philosophy'], body: ['body', 'food'], money: ['money', 'work'],
    hobby: ['fashion', 'interior', 'scent', 'music', 'gourmet', 'outing'], security: ['ctf', 'vuln', 'defense'], books: ['books'],
  };
  const LABEL = {
    thought: '考え', life: '生き方', philosophy: '哲学', body: '身体', food: '食', money: 'お金', work: '仕事',
    fashion: '装い', interior: '部屋', scent: '香り', music: '音楽', gourmet: '食べ歩き', outing: 'おでかけ',
    ctf: '演習・CTF', vuln: '脆弱性・事件', defense: '守る', books: '本', making: '制作',
  };
  const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const safeHref = h => (/^[a-z0-9][a-z0-9-]*\.html$/.test(h) ? h : '#');

  let idx = null, loading = null, shown = PAGE, last = '';
  function load() {
    if (idx) return Promise.resolve(idx);
    if (!loading) {
      loading = fetch('search.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(list => {
        idx = list.map(e => Object.assign(e, { nt: norm(e.t), ns: norm(e.s), nx: norm(e.x), nl: norm(LABEL[e.c] || '') }));
        return idx;
      });
      loading.catch(() => { loading = null; });
    }
    return loading;
  }

  // 見つかった言葉に印を付ける。文字は textContent で入れ、HTML として解釈しない
  function mark(el, text, terms) {
    el.textContent = '';
    if (!terms.length) { el.textContent = text; return; }
    const n = norm(text);
    const on = new Array(text.length).fill(false);
    if (n.length === text.length) {
      for (const t of terms) for (let i = n.indexOf(t); i !== -1; i = n.indexOf(t, i + t.length)) for (let k = i; k < i + t.length; k++) on[k] = true;
    }
    let i = 0;
    while (i < text.length) {
      let j = i;
      while (j < text.length && on[j] === on[i]) j++;
      const part = text.slice(i, j);
      if (on[i]) { const m = document.createElement('mark'); m.textContent = part; el.appendChild(m); }
      else el.appendChild(document.createTextNode(part));
      i = j;
    }
  }
  // 本文の中で言葉が出てくるところを、前後を少し付けて抜き出す
  function snippet(e, terms) {
    for (const t of terms) {
      const i = e.nx.indexOf(t);
      if (i === -1) continue;
      const from = Math.max(0, i - 40), to = Math.min(e.x.length, i + t.length + 60);
      return (from > 0 ? '…' : '') + e.x.slice(from, to) + (to < e.x.length ? '…' : '');
    }
    return '';
  }
  const occurrences = (hay, t) => { let n = 0; for (let i = hay.indexOf(t); i !== -1 && n < 20; i = hay.indexOf(t, i + t.length)) n++; return n; };

  const state = () => ({ q: q.value.trim(), shelf: shelf.value, month: month.value, sort: sort.value, arc: arc.checked });
  const active = s => Boolean(s.q || s.shelf || s.month || s.sort === 'old');

  function syncUrl(s) {
    const p = new URLSearchParams();
    if (s.q) p.set('q', s.q);
    if (s.shelf) p.set('shelf', s.shelf);
    if (s.month) p.set('month', s.month);
    if (s.sort !== 'match') p.set('sort', s.sort);
    if (!s.arc) p.set('arc', '0');
    const qs = p.toString();
    history.replaceState(null, '', qs ? '?' + qs : location.pathname);
  }

  function showBase() {
    base.hidden = false; out.hidden = true; moreWrap.hidden = true; count.textContent = '';
  }

  function render() {
    const s = state();
    syncUrl(s);
    if (!active(s)) { showBase(); return; }
    if (!idx) {
      count.textContent = '記事の索引を読み込んでいます…';
      load().then(render, () => { count.textContent = '索引を読み込めませんでした。通信のよい場所で、もう一度試してください。'; });
      return;
    }
    const terms = s.q ? norm(s.q).split(/\s+/).filter(Boolean) : [];
    const groups = s.shelf ? GROUPS[s.shelf] || [] : null;
    const hits = [];
    for (const e of idx) {
      if (!s.arc && e.a) continue;
      if (groups && !groups.includes(e.c)) continue;
      if (s.month && e.d.slice(0, 7) !== s.month.replace('-', '.')) continue;
      let score = 0, ok = true;
      for (const t of terms) {
        const inT = e.nt.includes(t), inS = e.ns.includes(t), inL = e.nl.includes(t), nX = occurrences(e.nx, t);
        if (!inT && !inS && !inL && !nX) { ok = false; break; }
        score += (inT ? 30 : 0) + (inS ? 8 : 0) + (inL ? 4 : 0) + Math.min(nX, 10);
      }
      if (ok) hits.push({ e, score });
    }
    const byDate = (a, b) => (a.e.d < b.e.d ? 1 : a.e.d > b.e.d ? -1 : 0);
    if (s.sort === 'old') hits.sort((a, b) => -byDate(a, b));
    else if (s.sort === 'match' && terms.length) hits.sort((a, b) => b.score - a.score || byDate(a, b));
    else hits.sort(byDate);

    const key = JSON.stringify(s);
    if (key !== last) { shown = PAGE; last = key; }
    const cur = hits.filter(h => !h.e.a).length;
    const label = s.q ? `「${s.q}」　` : '';
    count.textContent = hits.length
      ? `${label}${hits.length}件（今の記事 ${cur}・これまでの記事 ${hits.length - cur}）`
      : `${label}見つかりませんでした。言葉を短くするか、棚や時期を「すべて」にしてみてください。`;

    out.replaceChildren(...hits.slice(0, shown).map(({ e }) => {
      const li = document.createElement('li');
      li.className = 'rn-item rn-hit';
      const a = document.createElement('a');
      a.className = 'rn-list-title';
      a.href = safeHref(e.h);
      mark(a, e.t, terms);
      li.appendChild(a);
      const meta = document.createElement('p');
      meta.className = 'rn-hit-meta';
      meta.textContent = [e.d, LABEL[e.c] || '記事', e.a ? 'これまでの記事' : ''].filter(Boolean).join('　·　');
      li.appendChild(meta);
      if (terms.length) {
        const sn = e.nt.includes(terms[0]) && e.s ? e.s : snippet(e, terms) || e.s;
        if (sn) { const p = document.createElement('p'); p.className = 'rn-hit-snip'; mark(p, sn.length > 140 ? sn.slice(0, 140) + '…' : sn, terms); li.appendChild(p); }
      }
      return li;
    }));
    base.hidden = true;
    out.hidden = !hits.length;
    moreWrap.hidden = hits.length <= shown;
  }

  let timer = 0;
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 160); });
  q.addEventListener('focus', () => { load().catch(() => {}); }, { once: true });
  for (const el of [shelf, month, sort, arc]) el.addEventListener('change', render);
  form.addEventListener('submit', e => { e.preventDefault(); clearTimeout(timer); render(); q.blur(); });
  more.addEventListener('click', () => { shown += PAGE; render(); });

  // URL の条件から始める
  const p = new URLSearchParams(location.search);
  if (p.has('q')) q.value = p.get('q');
  if (p.has('shelf') && GROUPS[p.get('shelf')]) shelf.value = p.get('shelf');
  if (p.has('month') && [...month.options].some(o => o.value === p.get('month'))) month.value = p.get('month');
  if (['new', 'old', 'match'].includes(p.get('sort'))) sort.value = p.get('sort');
  if (p.get('arc') === '0') arc.checked = false;
  if (active(state())) render();
})();
