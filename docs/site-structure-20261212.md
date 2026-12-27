# サイト構成部（2026-12-12、オーナー）

`CLAUDE.md` の先頭の節。英語版については、2026-12-09 の「英語版の中止」より優先する。

## オーナーの言葉

- 「x部長はサイト構成部に変更します。英語版のサイトの構築、サイトをより大人っぽく洗練されたものにする。セキュリティを追求する。そういったことをして欲しい」

## 仕事は3つ

| 柱 | すること | 正の文書 |
| --- | --- | --- |
| 英語版 | 英語のサイトを作り直す | この文書の「英語版の進め方」 |
| 大人っぽく | 見た目と言葉を、より大人っぽく洗練させる | `docs/adult-site-20261206.md` の「やること」 |
| セキュリティ | サイトとワーカーの守りを固める | この文書の「セキュリティの進め方」 |

- 定期の実行「MOUTON サイト構成部（毎日 5:27）」が、日付で柱を回す（日本時間の日の番号を3で割った余りが 0＝英語版／1＝大人っぽく／2＝セキュリティ）。その柱でやることが無い日は、ほかの柱に回す
- 1回に1つ、小さく。毎回 PR にする。マージ・公開はオーナー。まだマージされていないサイト構成部の PR が3本以上あれば、新しく作らない
- ゲーム（「あそび」の棚）はゲーム部長の仕事なので触らない

## 英語版の進め方

2026-12-09 の中止で、英語の記事のページは noindex のまま残り、日本語のトップには「This site is written in Japanese only. If you want to read it, please learn Japanese.」の一文がある。これを、次の順で作り直す。

1. **訳す**：いまの記事（`src/_data/currentArticles.js`）を、同じファイル名で `src/en/articles/<slug>.html` に訳す。1回に1本。順番は、棚「考え」（`pillar: thought`）→ セキュリティ → 身体・食・生き方。直訳ではなく、英語として自然な文にする。出典・数字・判定は日本語の記事と同じにし、日本語だけの出典には（in Japanese）と書く。アフィリエイトと PR 表示は出さない（今までどおり）
2. **入口を開く**：いまの記事の英訳が5本そろったら、その回で `site.english` を true にし、英語のトップ（`src/en/index.njk`）を英語の記事の一覧にする。日本語のトップの「learn Japanese」の一文は、英語版への入口（English）に置き換える。hreflang・言語の切り替え・サイトマップが戻る。この PR は、オーナーが見た目を確かめてからマージする
3. **古い英語の記事**：アーカイブの記事の英語版（前からある `src/en/articles/` のもの）は、noindex のまま。いまの記事に入っていないものは訳し直さない
- 英語版も大人版の見た目（紙と墨、明朝体の見出しは英語では serif、余白）にそろえる

## セキュリティの進め方

自分のサイトとワーカー（`fulfillment-worker/`・`ranking-worker/`）だけを対象にする。他人のサイトやサービスには試さない。

- 候補（効き目の大きい順。済んだら下の「済んだこと」に1行）：
  1. CSP を強める（`src/_includes/base.njk` の meta。`script-src`・`style-src`・`img-src`・`connect-src`・`frame-ancestors` 相当を、実際に読み込んでいるものだけに絞る。壊さないよう、ブラウザのスモークテストと全ページのコンソールのエラーで確かめる）
  2. 外部の読み込みに SRI（`integrity`）を付ける。外部へのリンクに `rel="noopener noreferrer"`
  3. `Referrer-Policy` 相当の meta、`/.well-known/security.txt`（連絡先はオーナーが決めるまで、GitHub の Issue へのリンク）
  4. GitHub Actions：`permissions` を最小に、外部のアクションを SHA で固定
  5. ワーカー：入力の検査、レート制限、エラーに内部の情報を出さない、秘密情報がリポジトリにないこと（テストを足して確かめる）
  6. 依存関係：`npm audit` の結果を見て、直せるものを直す（dependabot の PR は閉じず、まとめて直すなら別の PR に）
- 悪用の手順や、まだ直していない弱点の詳しい中身は PR の本文に書かない（「直した」とだけ書く）。弱点を見つけて直せないときは、オーナーにだけ知らせる

## 守ること

- 大人版の「守ること」（`docs/adult-site-20261206.md`）：本文はゴシック、13px 未満を作らない、大人っぽさのために言葉を削らない、動きを足さない
- オーナーが決めること（文体を寄せるか、テーマを絞る並び、写真を使うか、`site.english` を true にする時期の見た目）は、案を PR にして、決めるのはオーナー
- `npm run build`・`npm test`・ブラウザのスモークテスト（`node --test tests/browser-smoke.mjs`）を通す。390px で崩さない
- 作業ログ `promo/log/<日付>.md` を同じ PR に入れる

## 済んだこと

- 2026-12-12：X 部長をサイト構成部に作り替え、この文書を書いた
- 2026-12-13：セキュリティ 2 の一部。新しいタブで開く外部へのリンク（出典など）に `noreferrer` を足し、`npm test` が `noopener noreferrer` を確かめるようにした（アフィリエイトの `sponsored` は計測を変えないため `noopener` のまま）。SRI は、外部の読み込みが GA4 と AdSense だけで中身が変わるため付けられない。CSP（候補 1）は AdSense を壊すおそれがあり、広告を続けるかどうかと合わせてオーナーの判断が要る
- 2026-12-14：英語版 1。いまの記事の英訳の1本目（棚「考え」の iroke-pressure → `src/en/articles/iroke-pressure.html`）。大人版の枠（`renewal.njk`・`renewal-article.njk`）を lang が en のとき英語の言葉にした（メニュー・フッター・棚の名前・更新日・目次・戻る）。英語のページは noindex のまま、入口もまだ出さない（1 / 5）
- 2026-12-14：英語版 2本目。考えの azatosa-iroke（Is calculated charm a hair's breadth from allure?）を訳した。「あざとさ」は calculated charm、エルスターの言葉は原典の英語のまま（2 / 5）
- 2026-12-17：英語版 3本目。考えの peace-is-boring（Peace is boring）を訳した。実験の数字と参考文献は日本語と同じ（3 / 5）
- 2026-12-28：セキュリティ 3。`/.well-known/security.txt`（RFC 9116）を足した（`src/security-txt.njk`。連絡先は GitHub の Issue、Expires は 2027-12-01 の固定）。`npm test` が、ファイルがない・Contact がない・Expires が30日以内のときに止める。Referrer-Policy 相当の meta は前から `base.njk` にある
