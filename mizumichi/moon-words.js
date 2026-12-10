// みずみち・月の帖（2026-12-10 オーナー「シークレットステージを攻略すると何を与えた方がいいのか」→ 案 1「月の帖」）。
// 秘密の庭を満開にした夜ごとに、その夜の日付入りの「月の印」を一つ押す。言葉は12。まだ持っていない言葉から選ぶ。
// 十二の字を帖の順に並べると、一つの言葉になる（WORDS の上の説明）。
// 印は帖（cho.html）にたまり、画像で保存できる。記録はこの端末の localStorage（mizumichi-cho）にだけ置く。
window.MZ_MOON = (() => {
  'use strict';
  // 2026-12-10 オーナー「12コには哲学的な意味があるのか。伏線を持たせたい」：
  // 十二の印の字を、帖の順に並べると『老子』第八章の冒頭「上善若水。水善利万物而不争」（上善は水の若し。水は善く万物を利して争わず）になる。
  // みずみちの最初の言葉「水は、争わない。」は、ここから来ている。十二は、一年に昇る満月のおよその数。
  // 一つひとつの言葉は、第八章の続き（衆人の悪む所に処る・心は善く淵し・動くは善く時など）を、先に少しずつ見せておく伏線。
  const WORDS = [
    { k: '上', t: '上へ行くほど、低いところを知る。', b: '水はいつも、いちばん低いところへ行く。高く積むより、低く流れるほうが、遠くまで届く。' },
    { k: '善', t: '善いことは、たいてい静かだ。', b: '水は、花を潤しても名乗らない。善さは、声の大きさでは測れない。' },
    { k: '若', t: '器が変われば、水は形を変える。', b: '丸い器では丸く、四角い器では四角く。それでも、水であることはやめない。' },
    { k: '水', t: '月の下でも、水は流れる。', b: '見えにくい夜にも、道はある。急がなくていい。止まらなければいい。' },
    { k: '水', t: '同じ水は、二度と流れない。', b: '同じ字の印が、もう一つある。けれど、さっきの水とは、もう違う水だ。' },
    { k: '善', t: '善い水は、深く静かに溜まる。', b: '浅い水ほど、音を立てる。深い淵は、何も言わずに、底まで澄んでいる。' },
    { k: '利', t: '役に立つとは、通すことだ。', b: '水路は、水を止めない。自分を通して、向こうへ渡す。' },
    { k: '万', t: '一つの泉から、万の花へ。', b: '分けても、泉は減らない。届けた先の数だけ、庭は広くなる。' },
    { k: '物', t: '石は、置かれた場所で語る。', b: '石は自分では動かない。どこに置かれ、どちらを向くかで、水の道が変わる。' },
    { k: '而', t: '而して、水はまた流れる。', b: '止められても、溜まって、あふれて、また流れる。終わりではなく、続きの言葉。' },
    { k: '不', t: '足りない場所へ、水は行く。', b: '満ちた器には、何も入らない。足りないところがあるから、流れが生まれる。' },
    { k: '争', t: '争わないから、負けない。', b: '水は、石と争わない。けれど長い時間をかけて、形を変えるのは石のほうだ。' },
  ];
  // 帖が満ちたときに明かす言葉
  const SOURCE = { text: '上善若水。水善利万物而不争。', read: '上善は水の若し。水は善く万物を利して争わず。', from: '『老子』第八章' };
  const KEY = 'mizumichi-cho';
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; };
  function read() {
    try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 保存できない端末では、その夜かぎり */ } }
  const count = () => Object.keys(read()).filter(k => WORDS[k]).length;
  // まだ持っていない言葉から、その夜の庭の番号で一つ選ぶ（同じ夜に何度開いても同じ言葉）
  function pick(seed) {
    const got = read();
    const free = WORDS.map((w, i) => i).filter(i => !got[i]);
    const pool = free.length ? free : WORDS.map((w, i) => i);
    return pool[Math.abs(seed | 0) % pool.length];
  }
  function stamp(i) {
    const got = read(), isNew = !got[i], d = today();
    if (isNew) got[i] = { d, n: 0 };
    got[i].n = (got[i].n | 0) + 1; got[i].last = d;
    write(got);
    return { isNew, date: isNew ? d : got[i].d, count: Object.keys(got).filter(k => WORDS[k]).length };
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 漢数字の日付（2026.12.10 → 二〇二六年十二月十日）
  const KD = '〇一二三四五六七八九';
  const kn = n => (n < 10 ? KD[n] : (n < 20 ? '十' : KD[Math.floor(n / 10)] + '十') + (n % 10 ? KD[n % 10] : ''));
  function kanjiDate(d) {
    const m = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(d || '');
    if (!m) return d || '';
    return [...m[1]].map(c => KD[+c]).join('') + '年' + kn(+m[2]) + '月' + kn(+m[3]) + '日';
  }
  // 白文の角印（2026-12-10 オーナー「印が子供っぽくない？」で作り直し）：深い朱の地に字を白く抜き、縁と地をかすれさせ、少し傾ける。
  function sealSVG(i, date) {
    const w = WORDS[i], id = 'ink' + i, sd = 7 + i * 13;
    return `<svg class="seal" viewBox="0 0 120 120" role="img" aria-label="月の印「${esc(w.k)}」${esc(date || '')}"><defs><filter id="${id}" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="${sd}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  16 0 0 0 -3.8" result="holes"/><feComposite in="SourceGraphic" in2="holes" operator="in" result="worn"/><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="${sd + 1}" result="w"/><feDisplacementMap in="worn" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g transform="rotate(-2.5 60 60)" filter="url(#${id})"><rect x="12" y="12" width="96" height="96" rx="2.5" fill="#a5352a"/><text x="60" y="83" text-anchor="middle" font-family="Noto Serif JP, Hiragino Mincho ProN, Yu Mincho, serif" font-weight="500" font-size="66" fill="#f2e9da">${esc(w.k)}</text></g></svg>`;
  }
  // 印を canvas に押す（縁を揺らし、字を抜き、地にかすれを散らす）
  function drawSeal(g, cx, cy, size, k) {
    const c = document.createElement('canvas'), P = Math.ceil(size * 1.2); c.width = c.height = P;
    const h = c.getContext('2d'), o = (P - size) / 2, jit = () => (Math.random() - .5) * size * .012;
    h.fillStyle = '#a5352a'; h.beginPath();
    const pts = []; const step = size / 24;
    for (let t = 0; t <= size; t += step) pts.push([o + t, o + jit()]);
    for (let t = 0; t <= size; t += step) pts.push([o + size + jit(), o + t]);
    for (let t = size; t >= 0; t -= step) pts.push([o + t, o + size + jit()]);
    for (let t = size; t >= 0; t -= step) pts.push([o + jit(), o + t]);
    pts.forEach(([x, y], n) => (n ? h.lineTo(x, y) : h.moveTo(x, y))); h.closePath(); h.fill();
    h.globalCompositeOperation = 'destination-out';
    h.textAlign = 'center'; h.textBaseline = 'middle'; h.font = `500 ${size * .62}px "Noto Serif JP", serif`; h.fillText(k, P / 2, P / 2 + size * .02);
    for (let n = 0; n < size * 3; n++) {
      const edge = Math.random() < .6, x = o + Math.random() * size, y = o + (edge ? (Math.random() < .5 ? Math.random() * size * .12 : size - Math.random() * size * .12) : Math.random() * size);
      h.globalAlpha = .3 + Math.random() * .6; h.beginPath(); h.arc(x, y, Math.random() * size * .008 + .4, 0, 6.3); h.fill();
    }
    g.save(); g.translate(cx, cy); g.rotate(-2.5 * Math.PI / 180); g.globalAlpha = .94; g.globalCompositeOperation = 'multiply'; g.drawImage(c, -P / 2, -P / 2); g.restore();
  }
  // 縦書き。右の列から左へ。句読点は字の右上に寄せる。いちばん左の列の x を返す
  function vtext(g, text, xRight, yTop, size, colGap, maxChars) {
    const cols = []; let col = '';
    for (const ch of text) { if (col.length >= maxChars && !'、。'.includes(ch)) { cols.push(col); col = ''; } col += ch; }
    if (col) cols.push(col);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    cols.forEach((cl, ci) => {
      const x = xRight - ci * colGap; let y = yTop + size / 2;
      for (const ch of cl) {
        if ('、。'.includes(ch)) g.fillText(ch, x + size * .55, y - size * .45);
        else g.fillText(ch, x, y);
        y += size * 1.12;
      }
    });
    return xRight - (cols.length - 1) * colGap;
  }
  // 印の画像（1080×1350）。和紙の地に、言葉を縦書きで。左下に印と日付
  async function savePNG(i, date) {
    const w = WORDS[i];
    try { await Promise.all([document.fonts.load('500 64px "Noto Serif JP"'), document.fonts.load('400 30px "Noto Sans JP"')]); } catch (e) { /* 字の形が変わるだけ */ }
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#f3eee4'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 2600; k++) { g.globalAlpha = Math.random() * .06; g.fillStyle = Math.random() < .5 ? '#8a7f6c' : '#ffffff'; g.fillRect(Math.random() * W, Math.random() * H, Math.random() * 3 + 1, Math.random() * 1.5 + .5); }
    const vg = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(90,70,40,.10)');
    g.globalAlpha = 1; g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1f1d1a'; g.font = '500 68px "Noto Serif JP", serif';
    const left = vtext(g, w.t, W - 210, 170, 68, 104, 11);
    g.fillStyle = '#4b463f'; g.font = '400 38px "Noto Serif JP", serif';
    vtext(g, w.b, left - 130, 250, 38, 70, 17);
    drawSeal(g, 250, H - 330, 190, w.k);
    g.fillStyle = '#6f685d'; g.font = '400 30px "Noto Serif JP", serif';
    vtext(g, kanjiDate(date || today()), 420, H - 520, 30, 40, 12);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#9a9184'; g.font = '400 24px "Noto Sans JP", sans-serif';
    g.fillText('みずみち・月の帖　moutonarchive.com/mizumichi/', 155, H - 90);
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (!blob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tsuki-no-in-${(date || today()).replace(/\./g, '')}-${i + 1}.png`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  return { WORDS, SOURCE, read, count, pick, stamp, sealSVG, savePNG, today, kanjiDate };
})();
