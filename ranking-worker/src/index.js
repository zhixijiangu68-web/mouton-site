// みずみち・全国ランキング（Cloudflare Worker + D1）。2026-12-10 オーナー「ランキング機能も欲しい」→「両方（端末→全国の順）」。
// 記録を受け取ると、盤をページと同じ手順で作り直し、送られた手の並びで本当に満開になるかを確かめてから載せる。
// 名前は12文字まで。URL・メールアドレス・不適切な言葉は断る。連続の投稿は、IP をハッシュにした値で数えて止め、1日で消す。
import { makeBoard, replay, sizeOf, moonSizeOf, normalSeed, optOf } from './puzzle.js';

const BOARDS = ['n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'moon'];
const DEFAULT_NAME = '名無しの庭師';
const NG = ['死ね', 'しね', '殺す', 'ころす', 'きもい', 'キモい', 'うざい', 'ばか', 'バカ', 'あほ', 'アホ', 'ちんこ', 'まんこ', 'セックス', 'fuck', 'shit', 'bitch', 'nigger', 'nazi', 'ナチ'];

export function cleanName(raw) {
  let s = String(raw == null ? '' : raw).normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return DEFAULT_NAME;
  if ([...s].length > 12) return null;
  const low = s.toLowerCase();
  if (/https?:|www\.|\.(com|net|jp|org|io|me|xyz)\b|@|<|>/.test(low)) return null;
  if (NG.some(w => low.includes(w.toLowerCase()))) return null;
  return s;
}

const json = (body, status, origin, extra) => new Response(JSON.stringify(body), {
  status, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': origin || 'null', 'vary': 'Origin' }, extra || {}),
});
function allowOrigin(req, env) {
  const o = req.headers.get('origin') || '';
  const list = String(env.ALLOWED_ORIGINS || 'https://moutonarchive.com').split(',').map(s => s.trim()).filter(Boolean);
  return list.includes(o) ? o : '';
}
async function sha256(text) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}

// 送られた記録を確かめる。正しければ { board, name, moves, secs, remain, level } を返す
export function checkScore(b) {
  if (!b || typeof b !== 'object') return { error: 'bad_body' };
  const board = String(b.board || '');
  if (!BOARDS.includes(board)) return { error: 'bad_board' };
  if (!/^[a-z0-9-]{8,40}$/.test(String(b.player || ''))) return { error: 'bad_player' };
  const name = cleanName(b.name);
  if (name === null) return { error: 'bad_name' };
  const level = b.level, moves = b.moves, secs = b.secs, hist = b.hist;
  if (!Number.isInteger(level) || level < 1 || level > 999) return { error: 'bad_level' };
  if (!Number.isInteger(moves) || moves < 1 || moves > 5000) return { error: 'bad_moves' };
  if (!Number.isInteger(secs) || secs < 1 || secs > 86400) return { error: 'bad_secs' };
  if (!Array.isArray(hist) || hist.length !== moves) return { error: 'bad_hist' };
  if (secs * 1000 < moves * 120) return { error: 'too_fast' };
  let n, sd, opt = {}, remain = null;
  if (board === 'moon') {
    n = moonSizeOf(level);
    sd = b.seed;
    if (!Number.isInteger(sd) || sd < 1 || sd > 2147483646) return { error: 'bad_seed' };
    const limit = n * n * 3;
    if (secs > limit) return { error: 'over_limit' };
    remain = limit - secs;
  } else {
    n = sizeOf(level);
    const variant = b.variant;
    if (!Number.isInteger(variant) || variant < 0 || variant > 9999) return { error: 'bad_variant' };
    if (board !== 'n' + n) return { error: 'board_mismatch' };
    sd = normalSeed(level, variant);
    opt = optOf(level);
  }
  const P = makeBoard(n, sd, opt);
  if (!replay(P, hist)) return { error: 'not_solved' };
  return { board, name, moves, secs, remain, level, player: b.player, n };
}

async function rateLimited(req, env, now) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  const h = await sha256(ip + '|' + (env.RANK_SALT || ''));
  await env.SCORES.prepare('DELETE FROM hits WHERE at < ?').bind(now - 86400).run();
  const row = await env.SCORES.prepare('SELECT COUNT(*) AS c FROM hits WHERE ip_hash = ? AND at > ?').bind(h, now - 600).first();
  if (row && row.c >= 20) return true;
  await env.SCORES.prepare('INSERT INTO hits (ip_hash, at) VALUES (?, ?)').bind(h, now).run();
  return false;
}
const better = (a, b, moon) => (moon ? (a.remain > b.remain || (a.remain === b.remain && a.moves < b.moves)) : (a.moves < b.moves || (a.moves === b.moves && a.secs < b.secs)));

export async function handlePost(req, env, origin) {
  if (!origin) return json({ error: 'origin' }, 403, '');
  if (!env.SCORES || !env.RANK_SALT) return json({ error: 'not_configured' }, 503, origin);
  let body;
  try { body = JSON.parse(await req.text()); } catch (e) { return json({ error: 'bad_json' }, 400, origin); }
  const s = checkScore(body);
  if (s.error) return json({ error: s.error }, 400, origin);
  const now = Math.floor(Date.now() / 1000);
  if (await rateLimited(req, env, now)) return json({ error: 'slow_down' }, 429, origin);
  const moon = s.board === 'moon';
  const old = await env.SCORES.prepare('SELECT moves, secs, remain FROM scores WHERE board = ? AND player = ?').bind(s.board, s.player).first();
  if (!old) {
    await env.SCORES.prepare('INSERT INTO scores (board, player, name, moves, secs, remain, level, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(s.board, s.player, s.name, s.moves, s.secs, s.remain, s.level, now).run();
  } else if (better({ moves: s.moves, secs: s.secs, remain: s.remain }, old, moon)) {
    await env.SCORES.prepare('UPDATE scores SET name = ?, moves = ?, secs = ?, remain = ?, level = ?, created_at = ? WHERE board = ? AND player = ?')
      .bind(s.name, s.moves, s.secs, s.remain, s.level, now, s.board, s.player).run();
  } else {
    await env.SCORES.prepare('UPDATE scores SET name = ? WHERE board = ? AND player = ?').bind(s.name, s.board, s.player).run();
  }
  const mine = await env.SCORES.prepare('SELECT moves, secs, remain FROM scores WHERE board = ? AND player = ?').bind(s.board, s.player).first();
  const ahead = moon
    ? await env.SCORES.prepare('SELECT COUNT(*) AS c FROM scores WHERE board = ? AND (remain > ? OR (remain = ? AND moves < ?))').bind(s.board, mine.remain, mine.remain, mine.moves).first()
    : await env.SCORES.prepare('SELECT COUNT(*) AS c FROM scores WHERE board = ? AND (moves < ? OR (moves = ? AND secs < ?))').bind(s.board, mine.moves, mine.moves, mine.secs).first();
  const total = await env.SCORES.prepare('SELECT COUNT(*) AS c FROM scores WHERE board = ?').bind(s.board).first();
  return json({ ok: true, place: (ahead ? ahead.c : 0) + 1, total: total ? total.c : 1, best: mine }, 200, origin);
}

export async function handleGet(url, env, origin) {
  if (!env.SCORES) return json({ error: 'not_configured' }, 503, origin || '*');
  const board = url.searchParams.get('board') || 'n4';
  if (!BOARDS.includes(board)) return json({ error: 'bad_board' }, 400, origin || '*');
  const by = url.searchParams.get('by') === 'time' ? 'time' : 'moves';
  const order = board === 'moon' ? 'remain DESC, moves ASC' : by === 'time' ? 'secs ASC, moves ASC' : 'moves ASC, secs ASC';
  const { results } = await env.SCORES.prepare(`SELECT name, moves, secs, remain, created_at FROM scores WHERE board = ? ORDER BY ${order}, created_at ASC LIMIT 20`).bind(board).all();
  return json({ board, by, top: results || [] }, 200, origin || '*', { 'cache-control': 'public, max-age=60' });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = allowOrigin(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin || 'null', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', 'vary': 'Origin' } });
    if (url.pathname === '/health') return json({ ok: Boolean(env.SCORES && env.RANK_SALT) }, env.SCORES && env.RANK_SALT ? 200 : 503, origin || '*');
    if (url.pathname === '/scores' && req.method === 'GET') return handleGet(url, env, origin);
    if (url.pathname === '/scores' && req.method === 'POST') return handlePost(req, env, origin);
    return json({ error: 'not_found' }, 404, origin || '*');
  },
};
