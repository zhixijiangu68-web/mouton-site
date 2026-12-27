// みずみちの盤を、ページ（mizumichi/index.html）と同じ手順で作る。全国ランキングの記録を、サーバーで並べ直して確かめるため。
// ページの gen / grow1 / flow / scramble と同じ結果になることを tests/puzzle.test.mjs が確かめる。
export const DIRS = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];
export const OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
export const rotm = (m, r) => { r = ((r % 4) + 4) % 4; for (let k = 0; k < r; k++) m = ((m << 1) | (m >> 3)) & 15; return m; };
const pop = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
export const sizeOf = L => Math.min(4 + Math.floor((L - 1) / 2), 9);
export const moonSizeOf = L => Math.max(5, Math.min(sizeOf(L) + 1, 9));
export const normalSeed = (level, variant) => level * 7919 + variant * 104729 + 13;
// 2026-12-11：ステージ5から「動かない石」、ステージ9から「泉がふたつ」（ページの optOf と同じ）。秘密の庭は仕掛けなし
// 2026-12-28：ステージ12から、動かない石を一面ごとに一つ減らす（ステージ19 からは 2 個。ページの optOf と同じ）
export const optOf = L => ({ fixed: L >= 5, two: L >= 9, thin: Math.max(0, L - 11) });

export function makeBoard(n, sd, opt = {}) {
  let seed = (sd % 2147483646) + 1;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 6; k++) rnd();
  const grow1 = () => {
    const N = n * n, base = new Array(N).fill(0), seen = new Array(N).fill(false);
    const sps = opt.two ? [Math.floor(n / 2) * n + Math.floor((n - 1) / 4), Math.floor((n - 1) / 2) * n + n - 1 - Math.floor((n - 1) / 4)] : [Math.floor(n / 2) * n + Math.floor((n - 1) / 2)];
    const sp = sps[0];
    const fr = [];
    const grow = i => { seen[i] = true; const x = i % n, y = (i / n) | 0; for (const [dx, dy, b] of DIRS) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < n && Y < n && !seen[Y * n + X]) fr.push([i, Y * n + X, b]); } };
    sps.forEach(grow);
    while (fr.length) {
      const k = rnd() < .3 ? fr.length - 1 : Math.floor(rnd() * fr.length);
      const [a, b, bit] = fr.splice(k, 1)[0];
      if (seen[b]) continue;
      base[a] |= bit; base[b] |= OPP[bit]; grow(b);
    }
    const flowers = [];
    base.forEach((m, i) => { if (!sps.includes(i) && pop(m) === 1) flowers.push(i); });
    return { n, base, sp, sps, flowers };
  };
  let P;
  for (let tries = 0; tries < 40; tries++) { P = grow1(); if (P.flowers.length >= Math.ceil(n * n / 4.5) && P.sps.every(s => pop(P.base[s]) > 0)) break; }
  const N = n * n, fixed = [];
  if (opt.fixed) {
    const want = Math.max(2, Math.floor(N / 8) - (opt.thin | 0));
    while (fixed.length < want) { const i = Math.floor(rnd() * N); if (!P.sps.includes(i) && !fixed.includes(i)) fixed.push(i); }
  }
  let rot;
  do { rot = Array.from({ length: N }, () => Math.floor(rnd() * 4)); for (const i of fixed) rot[i] = 0; } while (wetCount(P, rot) === N);
  return { ...P, fixed, init: rot };
}

export function wetCount(P, rot) {
  const sps = P.sps || [P.sp], n = P.n, wet = new Set(sps), q = sps.slice();
  while (q.length) {
    const i = q.shift(), m = rotm(P.base[i], rot[i]), x = i % n, y = (i / n) | 0;
    for (const [dx, dy, b] of DIRS) {
      if (!(m & b)) continue;
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
      const j = Y * n + X;
      if (wet.has(j)) continue;
      if (rotm(P.base[j], rot[j]) & OPP[b]) { wet.add(j); q.push(j); }
    }
  }
  return wet.size;
}

// 手の並び（ページの st.hist。各要素は [石の番号, 戻すときの向き]）を最初の盤に当て、満開になるかを確かめる
export function replay(board, hist) {
  const N = board.n * board.n, rot = board.init.slice();
  for (const h of hist) {
    if (!Array.isArray(h) || h.length !== 2) return false;
    const [i, back] = h;
    if (!Number.isInteger(i) || i < 0 || i >= N || (back !== 1 && back !== -1)) return false;
    if (board.fixed && board.fixed.includes(i)) return false;
    rot[i] -= back;
  }
  return wetCount(board, rot) === N;
}
