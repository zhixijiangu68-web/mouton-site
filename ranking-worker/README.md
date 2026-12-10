# みずみち・全国ランキング（Cloudflare Worker + D1）

**現在の状態：コードはある。まだ公開していない。** `mizumichi/rank-config.js` の `MZ_RANK_ENDPOINT` が空のあいだは、サイトに全国ランキングの入口は出ない（端末のランキングだけ）。

## 何をするか

- `POST /scores`：みずみちの満開の記録を受け取る。受け取るのは次のもの
  - 盤（4×4〜9×9、秘密の庭）
  - 名前（12文字まで）
  - 手数・秒数・手の並び
  - ステージ（と配置の番号、秘密の庭なら盤の番号）
  - 端末の番号（でたらめな文字列）
- `GET /scores?board=n4&by=moves|time`：上位20を返す（名前・手数・秒数・残り・日付）。端末の番号は返さない
- `GET /health`：設定が揃っていれば 200

## ズルを防ぐしくみ

- 盤をページと同じ手順で作り直し、送られた手の並びで本当に満開になるかを確かめてから載せる。手数が手の並びと合わなければ断る
  - ページと同じ盤になることは `tests/worker.test.mjs` が確かめる
- 1手 0.12 秒より速い記録は断る。秘密の庭は制限時間を超えた記録を断る
- 秒数そのものは確かめられない（端末の時計なので）
- 一人（端末の番号）につき、盤ごとにいちばんよい記録を一つだけ残す
- 名前
  - 12文字まで
  - URL・メールアドレス・タグ・不適切な言葉（`src/index.js` の NG）は断る
  - 空なら「名無しの庭師」
- 連続の投稿：IP を `RANK_SALT` と合わせて SHA-256 にした値で数える。10分に20回までで、数えた記録は1日で消す。IP そのものは残さない
- 受け付けるのは `ALLOWED_ORIGINS`（https://moutonarchive.com）からの投稿だけ

## 公開の手順（オーナーの Cloudflare で）

1. D1 を作る：`npx wrangler d1 create mouton-mizumichi-ranking`
2. `wrangler.example.toml` を `wrangler.toml` にコピーして、D1 の ID を入れる
3. 表を作る：`npx wrangler d1 migrations apply mouton-mizumichi-ranking --remote`
4. 秘密の値を登録する：`npx wrangler secret put RANK_SALT`
   - 32文字以上のでたらめな文字列
   - コードや GitHub には貼らない
5. 公開する：`npx wrangler deploy`
   - `https://mouton-mizumichi-ranking.<アカウント名>.workers.dev` ができる
   - `/health` が `{"ok":true}` を返すことを確かめる
6. プライバシーポリシーに、下の「追記の案」を足す
7. `mizumichi/rank-config.js` の `MZ_RANK_ENDPOINT` に 5 の URL を入れて、PR を出す

## プライバシーポリシーへの追記の案

> **ゲームのランキング（みずみち）**
> 全国ランキングに記録を載せると、次のものを当サイトのサーバー（Cloudflare）に送ります。
> - 入力した名前
> - 記録（盤の大きさ・手数・かかった時間・手の並び・ステージ）
> - 端末ごとのでたらめな番号
>
> 名前と記録はランキングとして公開されます。
> 連続の投稿を防ぐため、IP アドレスを元に戻せない形（ハッシュ）にして数え、1日で消します。
> 生年月日（月占い）や、端末の中の成績・月の帖は送りません。
> 載せた記録を消したいときは、お問い合わせからご連絡ください。

## 消してほしいと言われたとき

`npx wrangler d1 execute mouton-mizumichi-ranking --remote --command "DELETE FROM scores WHERE name = '名前'"`（同じ名前が複数あるときは、日付と記録で絞る）

## テスト

- `npm --prefix ranking-worker test`（Node 22。D1 の代わりに `node:sqlite` を使う）
- `wrangler.toml` と `.dev.vars` は gitignore の対象
