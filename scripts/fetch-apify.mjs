// Lapis 0: tarik sampel unggahan publik lewat Apify, simpan mentah ke data/raw/ (di-.gitignore).
// Pakai:  node scripts/fetch-apify.mjs --kw="Sushi Yay" --isu="keracunan" --sejak=2026-11-08 --max=50 [--only=tt,ig]
// --kw = nama organisasi/topik; --isu (opsional) = kata isu yang ikut dicari di TikTok agar tidak hanya konten kuliner;
// --sejak = awal jendela pantau (YYYY-MM-DD).
// Batas kuota kelas: --max dikunci 10..100 per platform, plus plafon biaya per aktor.
import { env, arg, maxRows, writeJSON, readJSON, P } from './lib.mjs';

const TOKEN = env('APIFY_API_TOKEN');
const KW = arg('kw', 'Sushi Yay');
const ISU = arg('isu', '');
const SEJAK = arg('sejak', ''); // YYYY-MM-DD: awal jendela pantau (mis. seminggu sebelum kasus viral)
const days = SEJAK ? Math.ceil((Date.now() - Date.parse(SEJAK)) / 864e5) + 1 : 14;
const N = maxRows(50);
const ONLY = arg('only', '').split(',').filter(Boolean);
const TAG = KW.toLowerCase().replace(/[^a-z0-9]/g, '');
const CAP_USD = 0.5; // plafon biaya tiap aktor per tarikan (minimum yang diterima Apify)

export const ACTORS = {
  // 'Top' (bukan 'Latest') agar sampel menyebar ke beberapa hari, bukan hanya beberapa jam terakhir.
  x:  { id: 'kaitoeasyapi~twitter-x-data-tweet-scraper-pay-per-result-cheapest',
        input: { searchTerms: [`"${KW}"${SEJAK ? ` since:${SEJAK}` : ''}`], maxItems: N, queryType: 'Top' } },
  th: { id: 'futurizerush~meta-threads-scraper',
        input: { mode: 'search', keywords: [KW], max_posts: N, search_filter: 'top', ...(SEJAK ? { start_date: SEJAK } : {}) } },
  ig: { id: 'apify~instagram-hashtag-scraper',
        input: { hashtags: [TAG], resultsType: 'posts', resultsLimit: N } },
  tt: { id: 'clockworks~tiktok-scraper',
        input: { searchQueries: ISU ? [KW, `${KW} ${ISU}`] : [KW], resultsPerPage: ISU ? Math.ceil(N / 2) : N, searchSection: '/video', videoSearchDateFilter: days > 30 ? 'LAST_3_MONTHS' : 'PAST_MONTH', shouldDownloadVideos: false, shouldDownloadCovers: false, shouldDownloadSubtitles: false, shouldDownloadSlideshowImages: false, shouldDownloadAvatars: false, shouldDownloadMusicCovers: false } },
  nf: { id: 'lhotanova~google-news-scraper',
        input: { query: `"${KW}"`, language: 'ID:id', maxItems: N, fetchArticlePage: false, fetchArticleDetails: false, openEndedDateRange: `${days}d` } },
};

const API = 'https://api.apify.com/v2';
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(key, { id, input }) {
  const q = `waitForFinish=60&maxItems=${N}&maxTotalChargeUsd=${CAP_USD}`;
  let r = await fetch(`${API}/acts/${id}/runs?${q}`, { method: 'POST', headers: H, body: JSON.stringify(input) });
  let j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${j?.error?.message || JSON.stringify(j).slice(0, 200)}`);
  let runObj = j.data;
  for (let i = 0; i < 20 && !['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT'].includes(runObj.status); i++) {
    await sleep(1000);
    runObj = (await (await fetch(`${API}/actor-runs/${runObj.id}?waitForFinish=60`, { headers: H })).json()).data;
  }
  if (runObj.status !== 'SUCCEEDED') {
    if (!['FAILED', 'ABORTED', 'TIMED-OUT'].includes(runObj.status)) await fetch(`${API}/actor-runs/${runObj.id}/abort`, { method: 'POST', headers: H });
    throw new Error(`status ${runObj.status}`);
  }
  const items = await (await fetch(`${API}/datasets/${runObj.defaultDatasetId}/items?clean=true&limit=${N}`, { headers: H })).json();
  return { items: items.slice(0, N), usd: runObj.usageTotalUsd ?? null };
}

const prev = readJSON(P('data', 'raw', '_fetch-log.json'), {});
const log = { keyword: KW, sejak: SEJAK || null, max_rows: N, fetched_at: new Date().toISOString(), platforms: prev.keyword === KW ? prev.platforms || {} : {} };
for (const [key, cfg] of Object.entries(ACTORS)) {
  if (ONLY.length && !ONLY.includes(key)) continue;
  process.stdout.write(`${key} (${cfg.id}) ... `);
  try {
    const { items, usd } = await run(key, cfg);
    writeJSON(P('data', 'raw', `${key}.json`), items);
    log.platforms[key] = { actor: cfg.id, n: items.length, usd, status: 'ok' };
    console.log(`${items.length} item, biaya $${usd?.toFixed(4) ?? '?'}`);
  } catch (e) {
    log.platforms[key] = { actor: cfg.id, n: 0, status: 'gagal', error: String(e.message).slice(0, 200) };
    console.log(`GAGAL: ${e.message}`);
  }
}
writeJSON(P('data', 'raw', '_fetch-log.json'), log);
