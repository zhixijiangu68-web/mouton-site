// みずみち・今夜の月（2026-12-10 にオーナーが「今夜の月占い」として入れた。秘密の庭を満開にしたあとに出す）。
// 2026-12-14 オーナー「軸がぼやけてきたのは良くない」「軸が定まっていて、必要であれば残す」：
// 月の出た夜の庭という世界観に合う「今夜の月」（月齢から8つの形・言い伝え・問い）だけを残した。
// 生年月日から占う部分（生まれた夜の月・誕生数・今夜との巡り・あなたの字）と、今夜の色は外した。ファイル名と URL はそのまま。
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
    { n: '上弦の月', c: ['若竹色', '#68be8d'], m: '光と影が、ちょうど半分になる夜。迷いが出るのは、選べるところまで来たしるし、とも言われる。', q: '二つの道のうち、本当はどちらに惹かれているだろう。' },
    { n: '十三夜', c: ['薄紅', '#f0908d'], m: '満ちる少し手前の月。昔の人は、欠けの残るこの月を、満月と同じくらい愛でた。', q: '足りないままでも、愛せているものは、何だろう。' },
    { n: '満月', c: ['月白', '#eaf4fc'], m: '月が満ちる夜。積み重ねてきたことが、形になって見えやすい頃とされる。', q: 'この一か月で、満ちたものは、何だろう。' },
    { n: '寝待月', c: ['藤色', '#bbbcde'], m: '月の出が遅く、寝て待つほどだった夜。急がずに、来るものを待つ頃とされる。', q: 'いま、待っているものは、何だろう。' },
    { n: '下弦の月', c: ['鈍色', '#9a9a98'], m: '光が欠けて、半分になる夜。手放すことが、いちばん軽くできる頃とされる。', q: '抱えたままの荷物で、置いていけるものは、何だろう。' },
    { n: '有明の月', c: ['東雲色', '#f19072'], m: '夜が明けても、空に残る月。終わりかけのものに、ありがとうを言う頃とされる。', q: '終わりにする前に、感謝しておきたいことは、何だろう。' },
  ];

  // 月の絵（北半球の見え方。満ちていく月は右から光る）
  function moonSVG(age, size) {
    const r = 40, p = age / SYN, k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, wax = p < .5;
    const outer = `A ${r} ${r} 0 0 ${wax ? 1 : 0} 0 ${r}`;
    const inner = wax ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    const lit = `M 0 ${-r} ${outer} A ${rx.toFixed(2)} ${r} 0 0 ${inner} 0 ${-r} Z`;
    return `<svg class="u-moon" viewBox="-50 -50 100 100" width="${size}" height="${size}" role="img" aria-label="今夜の月の形"><defs><radialGradient id="uglow"><stop offset=".55" stop-color="#f4ead0" stop-opacity=".25"/><stop offset="1" stop-color="#f4ead0" stop-opacity="0"/></radialGradient></defs><circle r="50" fill="url(#uglow)"/><circle r="${r}" fill="#262c3d"/><path d="${lit}" fill="#f4ead0"/></svg>`;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // 今夜の月を箱に描く（月の形・名前・月齢・言い伝え・問い）。
  function render(box) {
    const now = new Date(), night = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21).getTime();
    const age = ageAt(night), P = PHASES[phaseOf(age)];
    box.innerHTML = `<p class="u-h">今夜の月</p>
      ${moonSVG(age, 96)}
      <b class="u-name">${esc(P.n)}</b><span class="u-age">月齢 ${age.toFixed(1)}</span>
      <p class="u-msg">${esc(P.m)}</p>
      <p class="u-q">${esc(P.q)}</p>`;
  }
  return { ageAt, phaseOf, PHASES, moonSVG, render };
})();
