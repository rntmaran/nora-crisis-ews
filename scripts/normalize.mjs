// Lapis 0b: ubah data mentah Apify (data/raw, berisi akun asli) menjadi baris anonim di data/cache/posts.json.
// Yang dibuang: username, nama, foto, bio, jumlah pengikut, tautan profil. Tautan unggahan disimpan dari ID saja (tanpa username).
// Yang disimpan: platform, waktu, potongan teks (≤280 karakter, mention/tautan disamarkan),
// interaksi (null bila platform tidak menyediakan), dan kelas sumber (biasa/berpengaruh/media).
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { readJSON, writeJSON, P, scrub, num } from './lib.mjs';

const SALT = randomBytes(16).toString('hex'); // dibuang setelah proses: hash akun tidak bisa dibalik
const h = (s, n = 10) => createHash('sha256').update(SALT + String(s)).digest('hex').slice(0, n);
// Nama/handle orang biasa yang disebut di teks (mis. korban, anak) → disamarkan [nama]; daftar di data/samarkan.txt.
const SF = P('data', 'samarkan.txt');
const MASK = existsSync(SF) ? readFileSync(SF, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
  .map(w => new RegExp(`@?${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*`, 'gi')) : [];
const INFLUENCER = 10000; // pengikut ≥ ini atau terverifikasi → akun berpengaruh (bobot 2)

const kelas = (followers, verified) => {
  if (verified) return { src: 'berpengaruh', src_known: true };
  if (followers === null) return { src: 'biasa', src_known: false };
  return { src: followers >= INFLUENCER ? 'berpengaruh' : 'biasa', src_known: true };
};
const iso = v => { if (v === null || v === undefined || v === '') return null; const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v); return Number.isNaN(+d) ? null : d.toISOString(); };

const MAP = {
  x: it => ({ nid: it.id, link: it.id ? `https://x.com/i/status/${it.id}` : null, ts: iso(it.createdAt), text: it.text, author: it.author?.id,
    ...kelas(num(it.author?.followers), !!(it.author?.isVerified || it.author?.verifiedType)),
    eng: { like: num(it.likeCount), com: num(it.replyCount), share: sumN(it.retweetCount, it.quoteCount), view: num(it.viewCount) },
    skip: it.isRetweet }),
  th: it => ({ nid: it.post_code, link: it.post_code ? `https://www.threads.com/t/${it.post_code}` : null, ts: iso(it.created_at_timestamp ?? it.created_at), text: it.text_content, author: it.user_id || it.username,
    ...kelas(num(it.followers_count), !!it.is_verified),
    eng: { like: num(it.like_count), com: num(it.reply_count), share: sumN(it.repost_count, it.quote_count, it.share_count), view: num(it.view_count) },
    skip: it.is_repost || it.record_type && it.record_type !== 'post' }),
  ig: it => ({ nid: it.id, link: it.shortCode ? `https://www.instagram.com/p/${it.shortCode}/` : null, ts: iso(it.timestamp), text: it.caption, author: it.ownerId,
    ...kelas(null, false),
    eng: { like: num(it.likesCount) !== null && it.likesCount >= 0 ? num(it.likesCount) : null, com: num(it.commentsCount), share: num(it.sharesCount), view: null } }),
  tt: it => ({ nid: it.id, link: it.id ? `https://www.tiktok.com/@/video/${it.id}` : null, ts: iso(it.createTimeISO ?? it.createTime), text: it.text, author: it.authorMeta?.id,
    ...kelas(num(it.authorMeta?.fans), !!it.authorMeta?.verified),
    eng: { like: num(it.diggCount), com: num(it.commentCount), share: num(it.shareCount), view: num(it.playCount) },
    skip: it.isAd || it.isSponsored }),
  nf: it => ({ nid: it.guid || it.link, ts: iso(it.publishedAt), text: it.title, author: it.source,
    src: 'media', src_known: true, outlet: it.source || null, url: it.link || null,
    eng: { like: null, com: null, share: null, view: null } }),
};
function sumN(...v) { const a = v.map(num).filter(x => x !== null); return a.length ? a.reduce((s, x) => s + x, 0) : null; }

const log = readJSON(P('data', 'raw', '_fetch-log.json'), {});
const out = [], seen = new Set(), stats = {};
for (const [p, fn] of Object.entries(MAP)) {
  const raw = readJSON(P('data', 'raw', `${p}.json`), []);
  let kept = 0;
  for (const it of raw) {
    const r = fn(it);
    if (r.skip || !r.text || !r.nid) continue;
    // ID unggahan stabil antar-proses (agar label & koreksi analis tidak hilang); hash akun tetap memakai salt acak.
    const id = `${p}-${createHash('sha256').update('nora:' + p + r.nid).digest('hex').slice(0, 8)}`;
    if (seen.has(id)) continue; seen.add(id);
    const base = scrub(r.text, p === 'nf' ? 200 : 280);
    const text = MASK.reduce((s, re) => s.replace(re, '[nama]'), base);
    // Tautan ke unggahan asli dibuat dari ID saja (tanpa username). Unggahan yang memuat nama orang biasa
    // yang disamarkan tidak diberi tautan, karena tautan akan membuka identitas yang sengaja disembunyikan.
    const masked = text !== base;
    const url = masked ? null : (p === 'nf' ? r.url : r.link) || null;
    if (text.length < 8) continue;
    out.push({ id, p, ts: r.ts, text, src: r.src, src_known: r.src_known, author: p === 'nf' ? (r.outlet || null) : `akun-${h(p + r.author, 6)}`,
      outlet: r.outlet ?? null, url, url_hidden: masked || undefined, eng: r.eng });
    kept++;
  }
  stats[p] = { raw: raw.length, kept };
}
out.sort((a, b) => (a.ts || '').localeCompare(b.ts || ''));
writeJSON(P('data', 'cache', 'posts.json'), { keyword: log.keyword, sejak: log.sejak || null, fetched_at: log.fetched_at, max_rows: log.max_rows, platforms: log.platforms, posts: out });
console.log('baris anonim:', out.length, JSON.stringify(stats));
