import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import handler, { cleanName, checkScore } from '../src/index.js';
import { makeBoard, replay, rotm, sizeOf, moonSizeOf, normalSeed, optOf } from '../src/puzzle.js';

// ページ（mizumichi/index.html）の盤づくりを取り出して、サーバーと同じ盤になるかを比べる
const page = readFileSync(new URL('../../mizumichi/index.html', import.meta.url), 'utf8');
const pick = re => page.match(re)[0];
const lib = [pick(/const DIRS=.*\n/), pick(/const OPP=.*\n/), pick(/const rotm=.*\n/), pick(/const pop=.*\n/), 'let seed=1;\n', pick(/const rnd=.*\n/),
  pick(/const optOf=.*\n/), pick(/function gen\(n,sd,opt\)\{[\s\S]*?\n\}\n/), pick(/function grow1\(n,two\)\{[\s\S]*?\n\}\n/), pick(/function flow\(rot\)\{[\s\S]*?\n\}\n/), pick(/function scramble\(\)\{[\s\S]*?\n\}\n/)].join('');
const pageBoard = new Function(lib + ';return (n,sd,opt)=>{P=gen(n,sd,opt);const init=scramble();return {base:P.base,sp:P.sp,sps:P.sps,fixed:P.fixed,init}};var P;')();

// 満開にする手の並び（ページの st.hist と同じ形：[石, 戻すときの向き]）
function solveHist(B) {
  const hist = [];
  B.init.forEach((r, i) => { let k = 0; while (k < 4 && rotm(B.base[i], r + k) !== B.base[i]) k++; for (let j = 0; j < k; j++) hist.push([i, -1]); });
  return hist;
}

test('the server builds the same boards as the page', () => {
  for (const [level, variant] of [[1, 0], [2, 0], [4, 2], [5, 3], [8, 0], [9, 0], [11, 1], [12, 0], [15, 2], [17, 0], [19, 1], [40, 7]]) {
    const n = sizeOf(level), sd = normalSeed(level, variant), opt = optOf(level);
    const a = makeBoard(n, sd, opt), b = pageBoard(n, sd, opt);
    assert.deepEqual(a.base, b.base); assert.deepEqual(a.sps, b.sps); assert.deepEqual(a.fixed, b.fixed); assert.deepEqual(a.init, b.init);
    assert.equal(a.sps.length, level >= 9 ? 2 : 1, 'springs at ' + level);
    assert.equal(a.fixed.length, level >= 5 ? Math.max(2, Math.floor(n * n / 8) - Math.max(0, level - 11)) : 0, 'fixed at ' + level);
    for (const i of a.fixed) assert.equal(a.init[i], 0);
  }
  for (const sd of [1, 777, 123456789, 2147480000]) {
    const n = moonSizeOf(6), a = makeBoard(n, sd), b = pageBoard(n, sd);
    assert.deepEqual(a.init, b.init);
  }
});

test('replay accepts a real solution and rejects fakes', () => {
  const B = makeBoard(4, normalSeed(1, 0)), hist = solveHist(B);
  assert.equal(replay(B, hist), true);
  assert.equal(replay(B, hist.slice(1)), false);
  assert.equal(replay(B, []), false);
  assert.equal(replay(B, [[99, -1]]), false);
  assert.equal(replay(B, [[0, 2]]), false);
  const F = makeBoard(sizeOf(9), normalSeed(9, 0), optOf(9)), fh = solveHist(F);
  assert.equal(replay(F, fh), true);
  assert.equal(replay(F, [[F.fixed[0], -1], [F.fixed[0], -1], [F.fixed[0], -1], [F.fixed[0], -1], ...fh]), false);
});

test('names are cleaned and bad names refused', () => {
  assert.equal(cleanName(''), '名無しの庭師');
  assert.equal(cleanName('  ムートン　 '), 'ムートン');
  assert.equal(cleanName('ＡＢＣ'), 'ABC');
  assert.equal(cleanName('あいうえおかきくけこさしす'), null);
  for (const bad of ['http://x', 'see example.com', 'a@b', '<b>', 'バカ', 'Fuck'] ) assert.equal(cleanName(bad), null, bad);
});

function validBody(over) {
  const level = 3, variant = 0, B = makeBoard(sizeOf(level), normalSeed(level, variant)), hist = solveHist(B);
  return Object.assign({ board: 'n' + sizeOf(level), player: 'p-0123456789', name: '庭師', level, variant, moves: hist.length, secs: 60, hist }, over || {});
}
test('scores are checked against the board', () => {
  assert.equal(checkScore(validBody()).error, undefined);
  assert.equal(checkScore(validBody({ moves: 1 })).error, 'bad_hist');
  assert.equal(checkScore(validBody({ board: 'n9' })).error, 'board_mismatch');
  assert.equal(checkScore(validBody({ secs: 1 })).error, 'too_fast');
  assert.equal(checkScore(validBody({ variant: 1 })).error, 'not_solved');
  assert.equal(checkScore(validBody({ player: 'x' })).error, 'bad_player');
  const level = 4, sd = 4242, n = moonSizeOf(level), B = makeBoard(n, sd), hist = solveHist(B);
  const moon = { board: 'moon', player: 'p-0123456789', name: '', level, seed: sd, moves: hist.length, secs: 50, hist };
  const ok = checkScore(moon);
  assert.equal(ok.error, undefined); assert.equal(ok.remain, n * n * 3 - 50); assert.equal(ok.name, '名無しの庭師');
  assert.equal(checkScore({ ...moon, secs: n * n * 3 + 1 }).error, 'over_limit');
});

// D1 の代わり：node:sqlite に同じ形の口を付ける
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0001_scores.sql', import.meta.url), 'utf8'));
  return { prepare(sql) { const st = db.prepare(sql); return { bind(...a) { return { first: async () => st.get(...a) || null, run: async () => st.run(...a), all: async () => ({ results: st.all(...a) }) }; } }; } };
}
const env = () => ({ SCORES: fakeD1(), RANK_SALT: 'salt-for-tests', ALLOWED_ORIGINS: 'https://moutonarchive.com' });
const post = (e, body, ip = '1.2.3.4', origin = 'https://moutonarchive.com') => handler.fetch(new Request('https://w.example/scores', { method: 'POST', headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify(body) }), e);

test('post, keep the best, rank and list', async () => {
  const e = env();
  let r = await post(e, validBody({ secs: 90 }));
  assert.equal(r.status, 200); let j = await r.json(); assert.equal(j.place, 1); assert.equal(j.total, 1);
  r = await post(e, validBody({ secs: 70, player: 'p-other-player' }));
  j = await r.json(); assert.equal(j.place, 1); assert.equal(j.total, 2);
  r = await post(e, validBody({ secs: 200 }));
  j = await r.json(); assert.equal(j.best.secs, 90, 'a worse run does not replace the best');
  const list = await (await handler.fetch(new Request('https://w.example/scores?board=n5&by=time', { headers: { origin: 'https://moutonarchive.com' } }), e)).json();
  assert.equal(list.top.length, 2); assert.equal(list.top[0].secs, 70); assert.equal('player' in list.top[0], false);
});

test('origin, configuration and rate limits', async () => {
  assert.equal((await post(env(), validBody(), '1.1.1.1', 'https://evil.example')).status, 403);
  assert.equal((await handler.fetch(new Request('https://w.example/health'), {})).status, 503);
  const e = env();
  let last;
  for (let k = 0; k < 21; k++) last = await post(e, validBody({ player: 'p-rate-' + k + '-xxxx' }), '9.9.9.9');
  assert.equal(last.status, 429);
  assert.equal((await post(e, validBody({ player: 'p-other-ip-1' }), '8.8.8.8')).status, 200);
});
