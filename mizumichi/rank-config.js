// みずみち・全国ランキングの送り先。ranking-worker を Cloudflare に公開したら、その URL（例 https://mouton-mizumichi-ranking.<name>.workers.dev）を入れる。
// 空のあいだは、全国ランキングの入口を出さない（端末のランキングだけ）。手順は ranking-worker/README.md。
window.MZ_RANK_ENDPOINT = '';
