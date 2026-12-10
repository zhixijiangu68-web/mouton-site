// みずみち・月の帖（2026-12-10 オーナー「シークレットステージを攻略すると何を与えた方がいいのか」→ 案 1「月の帖」）。
// 秘密の庭を満開にした夜ごとに、その夜の日付入りの「月の印」を一つ押す。言葉は12。まだ持っていない言葉から選ぶ。
// 印は帖（cho.html）にたまり、画像で保存できる。記録はこの端末の localStorage（mizumichi-cho）にだけ置く。
window.MZ_MOON = (() => {
  'use strict';
  const WORDS = [
    { k: '流', t: '月の下でも、水は流れる。', b: '見えにくい夜にも、道はある。急がなくていい。止まらなければいい。' },
    { k: '限', t: '限りがあるから、庭は美しい。', b: '時間がなければ、人は選ばない。選ぶから、咲く。' },
    { k: '扉', t: '偶然の扉は、二度は開かない。', b: '今夜の庭は、今夜だけのものだ。' },
    { k: '息', t: '焦りは、石を余計に回す。', b: '急ぐほど、手数が増える。一度だけ、深く息をする。' },
    { k: '月', t: '月は、咲かせ続けた人の前に出る。', b: '秘密は探して見つかるものではない。いつもの庭を咲かせていた人に、ふいに来る。' },
    { k: '咲', t: '夜の花は、誰のためでもなく咲く。', b: '見ている人がいなくても、咲く。それで、いい。' },
    { k: '光', t: '暗いから、水の光が見える。', b: '昼には見えなかった光が、夜にはある。暗さは、見えるものを変えるだけだ。' },
    { k: '間', t: '間に合ったのは、急いだからではない。', b: '迷わずに置けた石が、時間をつくった。速さは、たいてい落ち着きから来る。' },
    { k: '静', t: '静けさの中で、音はよく聞こえる。', b: '庭が黙ると、水の音が聞こえてくる。自分の声も、たぶん同じだ。' },
    { k: '一', t: '一度きりだから、覚えている。', b: '何度でも来られる庭なら、きっと忘れる。今夜は、もう来ない。' },
    { k: '満', t: '満ちた月も、また欠けていく。', b: '咲いた庭も、朝には表の庭に戻る。欠けるから、また満ちる。' },
    { k: '朝', t: '夜を越えた人は、朝を少し好きになる。', b: '眠れない夜の向こうにも、朝は来る。今夜の庭は、その練習だった。' },
  ];
  const KEY = 'mizumichi-cho';
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; };
  function read() {
    try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 保存できない端末では、その夜かぎり */ } }
  const count = () => Object.keys(read()).filter(k => WORDS[k]).length;
  // まだ持っていない言葉から、その夜の庭の番号で一つ選ぶ（同じ夜に何度開いても同じ言葉）
  function pick(seed) {
    const got = read();
    const free = WORDS.map((w, i) => i).filter(i => !got[i]);
    const pool = free.length ? free : WORDS.map((w, i) => i);
    return pool[Math.abs(seed | 0) % pool.length];
  }
  function stamp(i) {
    const got = read(), isNew = !got[i], d = today();
    if (isNew) got[i] = { d, n: 0 };
    got[i].n = (got[i].n | 0) + 1; got[i].last = d;
    write(got);
    return { isNew, date: isNew ? d : got[i].d, count: Object.keys(got).filter(k => WORDS[k]).length };
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 朱の角印。右上に三日月、真ん中に一字、下に日付
  function sealSVG(i, date) {
    const w = WORDS[i];
    return `<svg class="seal" viewBox="0 0 120 120" role="img" aria-label="月の印「${esc(w.k)}」${esc(date || '')}"><rect x="6" y="6" width="108" height="108" rx="14" fill="#b0413e"/><rect x="13" y="13" width="94" height="94" rx="9" fill="none" stroke="#f6e8dc" stroke-width="2" opacity=".85"/><circle cx="91" cy="29" r="9" fill="#f6e8dc" opacity=".92"/><circle cx="95" cy="26" r="8.2" fill="#b0413e"/><text x="60" y="78" text-anchor="middle" font-family="Noto Serif JP, Hiragino Mincho ProN, Yu Mincho, serif" font-weight="500" font-size="52" fill="#fbf3ea">${esc(w.k)}</text><text x="60" y="101" text-anchor="middle" font-family="Noto Sans JP, sans-serif" font-size="9.5" letter-spacing="1" fill="#f6e8dc" opacity=".92">${esc(date || '')}</text></svg>`;
  }
  // 印の画像（1080×1350、夜の紙）を作って保存する
  async function savePNG(i, date) {
    const w = WORDS[i];
    try { await Promise.all([document.fonts.load('500 60px "Noto Serif JP"'), document.fonts.load('400 30px "Noto Sans JP"')]); } catch (e) { /* 字の形が変わるだけ */ }
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f1320'); bg.addColorStop(1, '#1c2235'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 70; k++) { g.globalAlpha = .2 + Math.random() * .5; g.fillStyle = '#e9ecf6'; g.beginPath(); g.arc(Math.random() * W, Math.random() * H * .55, Math.random() * 1.8 + .4, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
    const S = 380, x0 = (W - S) / 2, y0 = 210, r = S / 120;
    const rr = (x, y, ww, hh, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + ww, y, x + ww, y + hh, rad); g.arcTo(x + ww, y + hh, x, y + hh, rad); g.arcTo(x, y + hh, x, y, rad); g.arcTo(x, y, x + ww, y, rad); g.closePath(); };
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40; g.fillStyle = '#b0413e'; rr(x0 + 6 * r, y0 + 6 * r, 108 * r, 108 * r, 14 * r); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(246,232,220,.85)'; g.lineWidth = 2 * r; rr(x0 + 13 * r, y0 + 13 * r, 94 * r, 94 * r, 9 * r); g.stroke();
    g.fillStyle = 'rgba(246,232,220,.92)'; g.beginPath(); g.arc(x0 + 91 * r, y0 + 29 * r, 9 * r, 0, 6.3); g.fill();
    g.fillStyle = '#b0413e'; g.beginPath(); g.arc(x0 + 95 * r, y0 + 26 * r, 8.2 * r, 0, 6.3); g.fill();
    g.textAlign = 'center'; g.fillStyle = '#fbf3ea'; g.font = `500 ${52 * r}px "Noto Serif JP", serif`; g.fillText(w.k, W / 2, y0 + 78 * r);
    g.fillStyle = 'rgba(246,232,220,.92)'; g.font = `400 ${9.5 * r}px "Noto Sans JP", sans-serif`; g.fillText(date || '', W / 2, y0 + 101 * r);
    const wrap = (text, max) => { const out = []; let line = ''; for (const ch of text) { if (g.measureText(line + ch).width > max && line) { out.push(line); line = ch; } else line += ch; } if (line) out.push(line); return out; };
    g.fillStyle = '#f4ead0'; g.font = '500 58px "Noto Serif JP", serif';
    let y = y0 + S + 140; for (const l of wrap(w.t, 900)) { g.fillText(l, W / 2, y); y += 84; }
    g.fillStyle = '#c9cfdd'; g.font = '400 34px "Noto Sans JP", sans-serif';
    y += 20; for (const l of wrap(w.b, 860)) { g.fillText(l, W / 2, y); y += 60; }
    g.fillStyle = '#8f97ab'; g.font = '400 26px "Noto Sans JP", sans-serif'; g.fillText('みずみち・月の帖　moutonarchive.com/mizumichi/', W / 2, H - 70);
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (!blob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tsuki-no-in-${(date || today()).replace(/\./g, '')}-${i + 1}.png`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  return { WORDS, read, count, pick, stamp, sealSVG, savePNG, today };
})();
