-- みずみち・全国ランキング。一人（端末の番号）につき、盤ごとにいちばんよい記録を一つ。
CREATE TABLE IF NOT EXISTS scores (
  board TEXT NOT NULL CHECK(board IN ('n4','n5','n6','n7','n8','n9','moon')),
  player TEXT NOT NULL,
  name TEXT NOT NULL,
  moves INTEGER NOT NULL,
  secs INTEGER NOT NULL,
  remain INTEGER,
  level INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (board, player)
);
CREATE INDEX IF NOT EXISTS idx_scores_moves ON scores(board, moves, secs);
CREATE INDEX IF NOT EXISTS idx_scores_secs ON scores(board, secs, moves);
CREATE INDEX IF NOT EXISTS idx_scores_remain ON scores(board, remain DESC, moves);
-- 連続の投稿を止めるための数え。IP はハッシュにしてから入れ、1日で消す
CREATE TABLE IF NOT EXISTS hits (ip_hash TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_hits ON hits(ip_hash, at);
