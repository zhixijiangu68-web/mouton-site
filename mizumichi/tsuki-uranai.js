// みずみち・今夜の月占い（2026-12-10 オーナー「個人的に占いが好きだ。スピリチュアルを採用したい」
// 「シークレットステージを攻略後、占いが表示されるようにしたい。また、任意で生年月日を入力して、より詳細なものも提供できるようにしたい」）。
// 秘密の庭を満開にしたあとに出す。今夜の月齢を計算し、8つの月の形から、言葉・和の色・問いを渡す。
// 生年月日を入れると、生まれた夜の月・誕生数・今夜との巡り・十二の字から「あなたの字」を足す。
// 生年月日は、この端末の中で計算に使うだけ。どこにも送らず、保存もしない。占いは遊びとして出し、言い切らない。
window.MZ_URA = (() => {
  'use strict';
  const SYN = 29.530588853;                         // 朔望月（日）
  const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);    // 基準の新月（2000-01-06 18:14 UTC）
  const ageAt = t => { const a = ((t - NEW_MOON) / 86400000) % SYN; return a < 0 ? a + SYN : a; };
  // 月齢から8つの形へ（新月は前後をまたぐ）
  const phaseOf = age => { const i = Math.floor((age + SYN / 16) / (SYN / 8)) % 8; return i; };
  const PHASES = [
    { n: '新月', c: ['墨色', '#595857'], m: '月が姿を隠す夜。何かを始めるより、何を始めたいかを、静かに決める夜とされる。', q: 'まだ誰にも言っていない願いは、何だろう。' },
    { n: '三日月', c: ['白藍', '#c1e4e9'], m: '細い光が戻ってくる夜。小さく始めたことが、いちばん育ちやすい頃とされる。', q: '明日、ほんの少しだけ進めたいことは、何だろう。' },
    { n: '上弦の月', c: ['若竹色', '#68be8d'], m: '光と影が、ちょうど半分になる夜。迷いが出やすいのは、選べるところまで来たしるし。', q: '二つの道のうち、本当はどちらに惹かれているだろう。' },
    { n: '十三夜', c: ['薄紅', '#f0908d'], m: '満ちる少し手前の月。昔の人は、欠けの残るこの月を、満月と同じくらい愛でた。', q: '足りないままでも、愛せているものは、何だろう。' },
    { n: '満月', c: ['月白', '#eaf4fc'], m: '月が満ちる夜。積み重ねてきたことが、形になって見えやすい頃とされる。', q: 'この一か月で、満ちたものは、何だろう。' },
    { n: '寝待月', c: ['藤色', '#bbbcde'], m: '月の出が遅く、寝て待つほどだった夜。急がずに、来るものを待つ頃とされる。', q: 'いま、待っているものは、何だろう。' },
    { n: '下弦の月', c: ['鈍色', '#9a9a98'], m: '光が欠けて、半分になる夜。手放すことが、いちばん軽くできる頃とされる。', q: '抱えたままの荷物で、置いていけるものは、何だろう。' },
    { n: '有明の月', c: ['東雲色', '#f19072'], m: '夜が明けても、空に残る月。終わりかけのものに、ありがとうを言う頃とされる。', q: '終わりにする前に、感謝しておきたいことは、何だろう。' },
  ];
  const BORN = [
    '内に秘める人。始まりの力を持ち、ひとりの時間で強くなる。',
    '変化に敏い人。小さな兆しを、誰より早く見つける。',
    '決める人。迷いながらも、最後は自分で道を選ぶ。',
    '余白を愛する人。完璧よりも、途中にある美しさを知っている。',
    '照らす人。そこにいるだけで、周りが少し明るくなる。',
    '待てる人。急がずに、熟すのを見届けられる。',
    '手放せる人。終わらせることで、次を呼び込む。',
    '見送る人。去っていくものにも、光を残せる。',
  ];
  const NUM = [
    null,
    ['はじまりの数', '自分から動いたとき、道が開きやすい。'],
    ['つなぐ数', '人と人のあいだで、力が出やすい。'],
    ['よろこびの数', '楽しむことが、そのまま才能になりやすい。'],
    ['土台の数', '積み重ねたものが、いちばん強い味方になる。'],
    ['自由の数', '変化の中で、いきいきとしやすい。'],
    ['いつくしむ数', '誰かを守ろうとするとき、いちばん強くなる。'],
    ['探る数', 'ひとりで深く考える時間が、答えを連れてくる。'],
    ['実りの数', '形にして続けることで、大きく実りやすい。'],
    ['しめくくる数', '広く受け止め、終わらせ、次へ渡す力がある。'],
  ];
  const RELATION = d => (d === 0 ? ['還りの夜', '生まれた夜と、同じ形の月。自分に還る夜。はじめの気持ちを、思い出しやすい。']
    : d === 4 ? ['向かいの夜', '生まれた夜と、向かい合う形の月。いつもと反対の選び方を、一度だけ試してみたくなる夜。']
      : d < 4 ? ['満ちていく巡り', '生まれの月から、光が増えていく途中。新しいことへの、追い風が吹きやすい。']
        : ['還っていく巡り', '生まれの月へ、戻っていく途中。整えること、振り返ることに向いている。']);

  // 月の絵（北半球の見え方。満ちていく月は右から光る）
  function moonSVG(age, size) {
    const r = 40, p = age / SYN, k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, wax = p < .5;
    const outer = `A ${r} ${r} 0 0 ${wax ? 1 : 0} 0 ${r}`;
    const inner = wax ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    const lit = `M 0 ${-r} ${outer} A ${rx.toFixed(2)} ${r} 0 0 ${inner} 0 ${-r} Z`;
    return `<svg class="u-moon" viewBox="-50 -50 100 100" width="${size}" height="${size}" role="img" aria-label="今夜の月の形"><defs><radialGradient id="uglow"><stop offset=".55" stop-color="#f4ead0" stop-opacity=".25"/><stop offset="1" stop-color="#f4ead0" stop-opacity="0"/></radialGradient></defs><circle r="50" fill="url(#uglow)"/><circle r="${r}" fill="#262c3d"/><path d="${lit}" fill="#f4ead0"/></svg>`;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const digitRoot = s => { let n = [...s].filter(c => /\d/.test(c)).reduce((a, c) => a + +c, 0); while (n > 9) n = [...String(n)].reduce((a, c) => a + +c, 0); return n || 9; };

  // 占いを箱に描く。words は月の帖（MZ_MOON）。
  function render(box, words) {
    const now = new Date(), night = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21).getTime();
    const age = ageAt(night), pi = phaseOf(age), P = PHASES[pi];
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    box.innerHTML = `<p class="u-h">今夜の月占い</p>
      ${moonSVG(age, 96)}
      <b class="u-name">${esc(P.n)}</b><span class="u-age">月齢 ${age.toFixed(1)}</span>
      <p class="u-msg">${esc(P.m)}</p>
      <p class="u-color">今夜の色　<i style="background:${P.c[1]}"></i>${esc(P.c[0])}</p>
      <p class="u-q">${esc(P.q)}</p>
      <details class="u-more"><summary>生年月日から、もう少し詳しく</summary>
        <form class="u-form"><label>生年月日 <input type="date" name="d" min="1900-01-01" max="${today}" required></label><button type="submit">占う</button></form>
        <p class="u-note">生年月日は、この端末の中で計算に使うだけです。どこにも送らず、保存もしません。</p>
        <div class="u-detail" hidden></div>
      </details>
      <p class="u-foot">占いは、遊びとして。決めるのは、あなた。</p>`;
    const form = box.querySelector('.u-form'), out = box.querySelector('.u-detail');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = form.elements.d.value, m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
      if (!m) return;
      const t = new Date(+m[1], +m[2] - 1, +m[3], 12).getTime();
      if (!(t < Date.now())) return;
      const bAge = ageAt(t), bi = phaseOf(bAge), num = digitRoot(v), rel = RELATION((pi - bi + 8) % 8);
      const wi = Math.floor(bAge / SYN * 12) % 12, W = words && words.WORDS ? words.WORDS[wi] : null;
      const have = W && words.read ? Boolean(words.read()[wi]) : false;
      out.innerHTML = `
        <div class="u-row"><span class="u-k">生まれた夜の月</span>${moonSVG(bAge, 56)}<b>${esc(PHASES[bi].n)}</b><p>${esc(BORN[bi])}</p></div>
        <div class="u-row"><span class="u-k">誕生数</span><b>${num}・${esc(NUM[num][0])}</b><p>${esc(NUM[num][1])}</p></div>
        <div class="u-row"><span class="u-k">今夜との巡り</span><b>${esc(rel[0])}</b><p>${esc(rel[1])}</p></div>
        ${W ? `<div class="u-row"><span class="u-k">あなたの字</span><b class="u-char">${esc(W.k)}</b><p>${esc(W.t)}</p><p class="u-have">${have ? 'この字の印は、もう月の帖にある。' : 'この字の印は、まだ月の帖にない。月の出る夜を、待っていてほしい。'}</p></div>` : ''}`;
      out.hidden = false;
      form.elements.d.value = '';
    });
  }
  return { ageAt, phaseOf, PHASES, moonSVG, render };
})();
