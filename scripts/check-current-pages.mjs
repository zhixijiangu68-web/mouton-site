// オーナーが決めたことを、生成されたページで確かめる。
// 2026-10-21 作り直し（docs/site-renewal-20261021.md）で、トップと記事の型を新しくした：
// - トップに見える見出しは置かない（2026-12-09、オーナー「この部分は必要ない」）。それまでの h1 は「調べて、試して、書き残す。」（2026-11-13、オーナー「セキュリティに限らず、幅広いテーマを扱いたい」。その前は「セキュリティを、手を動かして学ぶ。」（2026-11-04、オーナー「セキュリティの個人研究サイト、勉強用にしたい」。見出しはオーナーが決めるまでの仮）
// - 今の記事がまだないときは、トップに「最初の記事を準備している」の一文が出る
// - トップにオープニングの演出（intro-veil）がない（見出しが最初に見える。2026-10-18 コピーライティング第一）
// - 今の記事（src/_data/currentArticles.js）は新しい型：書き込みワーク・穴埋め・○×クイズ・アーカイブの注記が出ない
// - 公開前の下書き（checking: true）は noindex で、上に「公開前の下書き」の注記が出る
// - それ以外の日本語の記事（アーカイブ）と、アーカイブに移したページには、上に「アーカイブ」の注記が出る
// - 記事一覧は今の記事だけ、アーカイブの一覧はアーカイブの記事をすべて載せる
// - 残すページの小見出し（eyebrow など）は日本語
// - 新しいページの CSS（renewal.css）に、文章を行数や「…」で切る指定がない
// - 理解度テスト（test.html、2026-10-22）：問題のデータの形、記事の節へのリンク、記事とテストが切り離されていること
// - 新しい型の今の記事の本文の長さは、棚（pillar）で変える（2026-11-13、オーナー「テーマごとに変える」）：
//   セキュリティ（ctf・vuln・defense）5,000〜6,000字／食・身体・お金・生き方・哲学（food・body・money・life・philosophy）10,000〜20,000字／
//   暮らし・趣味（fashion・interior・scent・music・gourmet・outing）2,000〜3,000字／
//   考え（thought。2026-12-05 オーナー「自身の伝えたいことを一つずつ記事にしていきたい」「少しずつ開示したい」）1本1,000〜2,000字
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import currentArticles from '../src/_data/currentArticles.js';

const problems = [];
const report = (page, message) => problems.push(`${page}: ${message}`);
const read = f => readFileSync(f, 'utf8');
// タグは1文字ずつ読んで外す（正規表現の置き換えで外すと、CodeQL が「不完全な複数文字の除去」と判定するため）
const stripTags = s => {
  let out = '';
  let inTag = false;
  for (const ch of String(s)) {
    if (ch === '<') inTag = true;
    else if (ch === '>' && inTag) inTag = false;
    else if (!inTag) out += ch;
  }
  return out;
};
const text = html => stripTags(html);
// 2026-11-04、オーナー『記事が長い。分割を求める』、3本・各5,000〜6,000字を選んだ。これからのセキュリティの記事もこの長さ。
// （それまでは 2026-10-22 の「サイトは1万~2万文字にする」で 10,000〜20,000 字だった）
// 新しい型の今の記事は、本文が 5,000〜6,000 字。数えないもの：front matter、参考文献（class="rn-refs" の要素から後ろ）、
// テンプレートのタグ（{% %} と {{ }}）、HTML のタグ、空白と改行。数え方は記事を書くときの道具（count.mjs）と同じ。
// タグは stripTags と同じく1文字ずつ読んで外す（正規表現の置き換えで外さない）
const BODY_RANGES = {
  security: { min: 5000, max: 6000, why: 'セキュリティの記事は5,000〜6,000字（オーナー、2026-11-04「記事が長い。分割を求める」。長いテーマは分けて書く）' },
  evidence: { min: 10000, max: 20000, why: '食・身体・お金・生き方・哲学の記事は1万〜2万字（オーナー、2026-10-22「サイトは決定版だから重厚にして欲しい」。2026-11-13「テーマごとに変える」）' },
  hobby: { min: 2000, max: 3000, why: '暮らし・趣味の記事は2,000〜3,000字（オーナー、2026-11-13「テーマごとに変える」）' },
  thought: { min: 1000, max: 2000, why: '考えの記事は1本1,000〜2,000字（オーナー、2026-12-05「記事の内容も少しずつ開示したい」「未完成で、続きを知りたくなるような構成にしたい。1000〜2000文字でいい」）' },
  essay: { min: 2000, max: 3000, why: '5分哲学の記事は1本2,000〜3,000字（オーナー、2026-12-15「哲学、生き方について5分程度で読める記事を作成する」「5分哲学というコーナーを作成して充実させる」）' },
};
const PILLAR_GROUP = { ctf: 'security', vuln: 'security', defense: 'security', food: 'evidence', body: 'evidence', money: 'evidence', life: 'evidence', philosophy: 'evidence', fashion: 'hobby', interior: 'hobby', scent: 'hobby', music: 'hobby', gourmet: 'hobby', outing: 'hobby', thought: 'thought', essay: 'essay' };
const bodyLength = src => {
  let body = src.split('\n---\n').slice(1).join('\n---\n');
  const refs = body.indexOf('class="rn-refs"');
  if (refs > 0) body = body.slice(0, body.lastIndexOf('<', refs));
  let n = 0;
  let i = 0;
  while (i < body.length) {
    const two = body.slice(i, i + 2);
    if (two === '{%' || two === '{{') {
      const end = body.indexOf(two === '{%' ? '%}' : '}}', i + 2);
      if (end < 0) break;
      i = end + 2;
      continue;
    }
    if (body[i] === '<') {
      const end = body.indexOf('>', i);
      if (end < 0) break;
      i = end + 1;
      continue;
    }
    if (!/\s/.test(body[i])) n += 1;
    i += 1;
  }
  return n;
};
const slugs = readdirSync('src/articles').filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, ''));
const archived = slugs.filter(s => !currentArticles.includes(s));

for (const s of currentArticles) {
  if (!slugs.includes(s)) { report('currentArticles.js', `no article "${s}"`); continue; }
  const html = read(`${s}.html`);
  for (const [needle, why] of [['mw-blank', '穴埋めの空欄'], ['＿＿＿', '穴埋めの空欄'], ['class="mini-work"', '1分ワーク'], ['class="quiz-more', '○×クイズ'], ['class="archive-note"', 'アーカイブの注記'], ['data-qloop', '○×クイズ']]) {
    if (html.includes(needle)) report(`${s}.html`, `今の記事に${why}が出ている（${needle}）`);
  }
  // 判定表は、2026-11-06（オーナー「表は必要なときに用いる」）から必須ではない（docs/security-renewal-20261104.md「書くときの決まり」8）
  const src = read(`src/articles/${s}.html`);
  if (/^checking:\s*true/m.test(src)) {
    if (!html.includes('<meta name="robots" content="noindex">')) report(`${s}.html`, '公開前の下書きなのに noindex がない');
    if (!html.includes('class="rn-checking"')) report(`${s}.html`, '公開前の下書きなのに、その注記がない');
  }
  if (/^health:\s*true/m.test(src) && !html.includes('class="rn-health"')) report(`${s}.html`, '健康の記事に注意書きがない');
  if (/^layout:\s*renewal-article\.njk\s*$/m.test(src)) {
    const n = bodyLength(src);
    const pillar = (src.match(/^pillar:\s*([a-z]+)/m) || [])[1];
    const range = BODY_RANGES[PILLAR_GROUP[pillar]];
    if (!range) report(`src/articles/${s}.html`, `pillar「${pillar || ''}」が決まった棚（${Object.keys(PILLAR_GROUP).join('・')}）のどれでもない`);
    else if (n < range.min || n > range.max) report(`src/articles/${s}.html`, `本文が ${n.toLocaleString('en-US')} 字。${range.why}`);
  }
}
for (const s of archived) {
  const html = read(`${s}.html`);
  if (!html.includes('class="archive-note"')) report(`${s}.html`, 'アーカイブの記事に注記がない');
}
// 今のページにも、穴埋めとワークの案内は出さない
for (const p of ['index.html', 'journal.html']) {
  const html = read(p);
  if (/mw-blank|＿＿＿/.test(html)) report(p, '穴埋めの空欄が出ている');
  if (/class="quiz-more|data-qloop/.test(html)) report(p, '○×クイズが出ている');
}
// アーカイブに移したページ（テーマ別・哲学の3本・連載・選び方・クイズ・いま取り組んでいること・お気に入り・制作・リンク集）には注記が出る
for (const p of ['topic-philosophy.html', 'topic-body.html', 'topic-work.html', 'topic-food.html', 'series.html', 'guides.html', 'quiz.html', 'now.html', 'favorites.html', 'making.html', 'links.html']) {
  if (!read(p).includes('class="archive-note"')) report(p, 'アーカイブのページに注記がない');
}
const index = read('index.html');
const h1 = index.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
// 2026-12-09 オーナー「この部分は必要ない」：見える見出しと説明文は外した。h1 は読み上げ用の「ムートン」だけ
if (!h1 || text(h1[1]) !== 'ムートン' || !/class="rn-visually-hidden"/.test(h1[0])) report('index.html', 'h1 が見えない「ムートン」になっていない');
const homeBody = (index.match(/<section class="rn-wrap rn-home"[\s\S]*?<\/nav>/) || [''])[0];
if (homeBody.includes('調べて、試して、') || homeBody.includes('class="rn-lead"')) report('index.html', '外した見出しか説明文が戻っている');
if (!currentArticles.length && !/<p class="rn-none">[^<]*最初の記事を準備している/.test(index)) report('index.html', '今の記事がないのに「最初の記事を準備している」の一文がない');
if (index.includes('intro-veil') || index.includes("classList.add('intro'")) report('index.html', 'オープニングの演出（intro-veil）が戻っている。見出しが最初に見えること');
const items = html => (html.match(/class="rn-item"/g) || []).length;
// 2026-12-08 オーナー案 B「トップを一つに絞る」：すべての記事は journal.html。トップは棚「考え」だけ、ほかの棚は shelf-*.html
{
  const html = read('journal.html');
  if (items(html) !== currentArticles.length) report('journal.html', `記事一覧が ${items(html)} 本（今の記事は ${currentArticles.length} 本）`);
  for (const s of currentArticles) if (!html.includes(`href="${s}.html"`)) report('journal.html', `今の記事 "${s}" が一覧にない`);
  for (const p of ['shelf-life.html', 'shelf-security.html']) if (!existsSync(p)) report(p, '棚のページがない');
  for (const href of ['daily-philosophy.html', 'shelf-life.html', 'shelf-security.html', 'journal.html', 'archive.html']) if (!index.includes(`href="${href}"`)) report('index.html', `トップから ${href} へのリンクがない`);
  if (!index.includes('data-dp-entry')) report('index.html', 'トップに今日の哲学がない');
  const inTop = new Set((index.match(/class="rn-list-title" href="([a-z0-9-]+)\.html"/g) || []).map(m => m.match(/href="([a-z0-9-]+)/)[1]));
  const sum = ['shelf-life.html', 'shelf-security.html'].reduce((n, p) => n + (existsSync(p) ? items(read(p)) : 0), 0);
  if (inTop.size + sum !== currentArticles.length) report('index.html', `トップ（考え ${inTop.size} 本）と棚のページ（${sum} 本）の合計が、今の記事 ${currentArticles.length} 本と合わない`);
}
// 2026-12-08（オーナー「見せる量を減らしたい」）：一覧は新しい順だけ。検索・並び替え・読了時間は出さない（2026-10-21 の検索と3つの並び順を置き換える）
for (const p of ['index.html', 'journal.html']) {
  const html = read(p);
  if (html.includes('id="rn-q"') || html.includes('role="tab"')) report(p, '一覧に検索欄や並び替えが残っている');
  if (/class="rn-list-meta">[^<]*約\d+分/.test(html)) report(p, '一覧に読了時間が残っている');
}
const archive = read('archive.html');
for (const s of archived) if (!archive.includes(`href="${s}.html"`)) report('archive.html', `アーカイブの記事 "${s}" が一覧にない`);

// 言葉を隠す・切る・英語の飾りで置き換える見た目がないこと（2026-10-18、コピーライティング第一）
for (const css of ['renewal.css', 'home.css']) {
  if (existsSync(css) && /line-clamp|text-overflow\s*:\s*ellipsis/.test(read(css))) report(css, '文章を行数や「…」で切る CSS（line-clamp / text-overflow）がある。言葉を見た目に合わせて削らない');
}
const jp = /[぀-ヿ一-鿿]/;
for (const p of ['index.html', 'journal.html', 'archive.html', ...currentArticles.map(s => `${s}.html`)]) {
  const html = read(p);
  for (const m of html.matchAll(/<p class="(eyebrow|rn-pillar|rn-list-h|cover-kicker)">([^<]*)<\/p>/g)) {
    const t = m[2].trim();
    if (!jp.test(t)) report(p, `英語だけの小見出し「${t}」（${m[1]}）。日本語にする（コピーライティング第一）`);
  }
}

// 2026-10-22 理解度テスト（オーナー「記事について、どれくらいの理解度があるのかを測るテストも作成したい」「記事とクイズは切り離す」「奇抜なことをせずに、シンプルに積み重ねていく」）
// - test.html があり、問題のある今の記事をすべて載せる（メニューからは 2026-11-04 に外した）
// - src/_data/understanding/<記事>.json：8〜10問、選択肢は4つ、answer は 0〜3、解説（why）がある、
//   section は記事の見出し（h2）と同じ文字で、生成された記事のその見出しに id があり、test.html からその id へリンクしている
// - 今の記事には、テストの印もテストへのリンクも出さない（メニューの「理解度テスト」は除く）
// - test.js は保存（localStorage など）も時間制限（タイマー）も使わない。renewal.css に動きの演出がない
const udir = 'src/_data/understanding';
const tested = existsSync(udir) ? readdirSync(udir).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')) : [];
const testPage = existsSync('test.html') ? read('test.html') : '';
if (!testPage) report('test.html', '理解度テストのページがない');
if (!existsSync('test.js')) report('test.js', '理解度テストのスクリプトがない');
else if (/localStorage|sessionStorage|indexedDB|document\.cookie|setTimeout|setInterval|requestAnimationFrame/.test(read('test.js'))) report('test.js', '保存やタイマー・動きの演出を使っている（オーナー：シンプルに。保存・時間制限・演出はしない）');
if (/@keyframes|\banimation\s*:|\btransition\s*:/.test(read('renewal.css'))) report('renewal.css', '動きの演出（animation / transition）がある。演出は足さない');
if (testPage && (!/<h1\b[^>]*>理解度テスト<\/h1>/.test(testPage) || !testPage.includes('src="test.js"'))) report('test.html', '見出し「理解度テスト」か test.js がない');
// 2026-11-04：メニューは「ムートンについて」と「アーカイブ」の2つ（理解度テストは外した。test.html は残す）
// 2026-12-05 オーナー「サイトに今日の哲学というコーナーを作成して」：先頭に「今日の哲学」を足して3つ
if (!/<nav class="rn-nav"[^>]*>\s*<a href="daily-philosophy.html">今日の哲学<\/a>\s*<a href="archive.html">アーカイブ<\/a>\s*<\/nav>/.test(index)) report('index.html', 'メニューが「今日の哲学」「アーカイブ」の2つになっていない（2026-12-09、オーナー「ムートンについて、これも必要ない」）');
const unescape = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
for (const s of tested) {
  const file = `${udir}/${s}.json`;
  let data;
  try { data = JSON.parse(read(file)); } catch (e) { report(file, `JSON として読めない（${e.message}）`); continue; }
  if (!slugs.includes(s)) { report(file, `記事 "${s}" がない（ファイル名は記事と同じにする）`); continue; }
  if (data.slug !== undefined && data.slug !== s) report(file, `slug "${data.slug}" がファイル名と違う`);
  const qs = Array.isArray(data.questions) ? data.questions : [];
  if (qs.length < 8 || qs.length > 10) report(file, `問題が ${qs.length} 問（8〜10問にする）`);
  const page = existsSync(`${s}.html`) ? read(`${s}.html`) : '';
  const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  const h2s = [...page.matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g)].map(m => ({ id: (m[1].match(/\sid="([^"]*)"/) || [])[1] || '', text: unescape(text(m[2])).trim() }));
  const listed = currentArticles.includes(s);
  if (listed && testPage && !testPage.includes(`data-test="${s}"`)) report('test.html', `今の記事 "${s}" のテストが一覧にない`);
  qs.forEach((q, i) => {
    const at = `${file} ${i + 1}問目`;
    if (!q || typeof q.q !== 'string' || !q.q.trim()) report(at, '問題文（q）がない');
    if (!Array.isArray(q?.choices) || q.choices.length !== 4 || q.choices.some(c => typeof c !== 'string' || !c.trim())) report(at, '選択肢（choices）が4つない');
    else if (new Set(q.choices.map(c => c.trim())).size !== 4) report(at, '同じ選択肢がある');
    if (!Number.isInteger(q?.answer) || q.answer < 0 || q.answer > 3) report(at, `answer が 0〜3 ではない（${q?.answer}）`);
    if (typeof q?.why !== 'string' || !q.why.trim()) report(at, '解説（why）がない');
    const want = String(q?.section ?? '').trim();
    const h = h2s.find(x => x.text === want);
    if (!want || !h) report(at, `section「${want}」が記事 ${s}.html の見出し（h2）にない`);
    else if (!h.id || !ids.has(h.id)) report(at, `section「${want}」の見出しに id がない`);
    else if (listed && testPage && !testPage.includes(`href="${s}.html#${h.id}"`)) report('test.html', `"${s}" の${i + 1}問目に、記事の節（${s}.html#${h.id}）へのリンクがない`);
  });
}
for (const s of currentArticles) {
  if (!slugs.includes(s)) continue;
  const html = read(`${s}.html`);
  for (const needle of ['test.js', 'class="rn-test', 'class="rn-quiz', 'class="rn-choice', 'rn-tests-data', 'data-test=']) {
    if (html.includes(needle)) report(`${s}.html`, `今の記事に理解度テストの部品が出ている（${needle}）。記事とテストは切り離す`);
  }
  const article = (html.match(/<article\b[\s\S]*?<\/article>/) || [''])[0];
  if (/href="test\.html|理解度テスト/.test(article)) report(`${s}.html`, '記事の本文に理解度テストへのリンクがある。記事とテストは切り離す（入口はメニューだけ）');
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Current pages checks passed (${currentArticles.length} current, ${archived.length} archived, ${tested.length} tests).`);
