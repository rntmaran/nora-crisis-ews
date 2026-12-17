// Lapis 1: Gemini melabeli tiap baris (sentimen, atribusi SCCT, divergensi δ, sarkasme, campur kode, relevansi).
// Hasil disimpan di data/cache/labels.json dan bisa dikoreksi analis di dashboard (human-in-the-loop).
// Skor TIDAK dihitung di sini; skor dihitung rumus deterministik di dashboard (Lapis 2).
// Pakai:  node scripts/label-gemini.mjs [--model=gemini-flash-latest] [--ulang]
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { env, arg, readJSON, writeJSON, P } from './lib.mjs';

const KEY = env('GEMINI_API_KEY');
const MODELS = [arg('model', 'gemini-flash-latest'), 'gemini-3.8-flash', 'gemini-2.5-flash'];
const BATCH = 20;
const data = readJSON(P('data', 'cache', 'posts.json'));
if (!data) { console.error('Jalankan dulu: npm run normalize'); process.exit(1); }

// Narasi acuan = pernyataan resmi terakhir organisasi. Kosong → δ tidak tersedia (bukan 0).
const NF = P('data', 'narasi-acuan.txt');
const nRaw = existsSync(NF) ? readFileSync(NF, 'utf8') : '';
const NARASI = nRaw.split('\n').filter(l => !l.trim().startsWith('#')).join('\n').trim();
// "# berlaku: <ISO>" = narasi baru berlaku sejak pernyataan terbit; unggahan sebelumnya → δ tidak tersedia.
const BERLAKU = NARASI ? (nRaw.match(/^#\s*berlaku:\s*(\S+)/m) || [])[1] || null : null;
const KF = P('data', 'konteks.txt');
const KONTEKS = existsSync(KF) ? readFileSync(KF, 'utf8').split('\n').filter(l => !l.trim().startsWith('#')).join('\n').trim() : '';
const nHash = createHash('sha256').update(NARASI + BERLAKU + KONTEKS).digest('hex').slice(0, 8);

const LF = P('data', 'cache', 'labels.json');
let store = readJSON(LF, { labels: {} });
if (process.argv.includes('--ulang') || store.narasi_hash !== nHash) store = { labels: {} };

const todo = data.posts.filter(p => !store.labels[p.id]);
console.log(`${data.posts.length} baris, ${todo.length} perlu dilabeli. Narasi acuan: ${NARASI ? 'ada' : 'TIDAK ADA → δ tidak tersedia'}`);

const S = (type, extra = {}) => ({ type, ...extra });
const schema = S('OBJECT', { properties: { items: S('ARRAY', { items: S('OBJECT', {
  properties: {
    id: S('STRING'),
    relevan: S('BOOLEAN'),
    sentimen: S('STRING', { enum: ['positif', 'netral', 'negatif'] }),
    atribusi: S('STRING', { enum: ['victim', 'accidental', 'preventable', 'tidak_jelas'] }),
    delta: S('STRING', { enum: ['0', '0.5', '1', 'tidak_tersedia'] }),
    tema: S('STRING', { enum: ['kejujuran', 'keamanan', 'kompetensi', 'tidak_ada'] }),
    sarkasme: S('BOOLEAN'),
    campur_kode: S('BOOLEAN'),
    alasan: S('STRING'),
  },
  required: ['id', 'relevan', 'sentimen', 'atribusi', 'delta', 'tema', 'sarkasme', 'campur_kode', 'alasan'],
}) }) }, required: ['items'] });

const PROMPT = rows => `Kamu pelabel data untuk sistem peringatan dini isu reputasi. Topik pantauan: "${data.keyword}".
${KONTEKS ? `KONTEKS KASUS:\n${KONTEKS}\n` : ''}
Labeli SETIAP unggahan berbahasa Indonesia (ragam informal, slang, campur kode) di bawah ini. Jangan menebak identitas orang.

Definisi:
- relevan: ${KONTEKS ? 'ikuti definisi relevan pada KONTEKS KASUS.' : 'true bila unggahan membahas topik pantauan (insiden, dampak, tuduhan, tanggapan, atau tips terkait topik). Iklan/promosi tak terkait = false.'}
- sentimen terhadap organisasi/pihak yang dibicarakan: positif, netral, negatif. Sarkasme dinilai dari maksudnya, bukan kata-katanya.
- atribusi tanggung jawab (SCCT), hanya bermakna bila sentimen negatif:
  victim = organisasi digambarkan sebagai korban (mis. diserang peretas);
  accidental = kejadian tak disengaja/di luar kendali;
  preventable = organisasi dianggap lalai, menutupi, atau sebenarnya bisa mencegah;
  tidak_jelas = tidak ada atribusi jelas, atau sentimen bukan negatif.
- delta (divergensi terhadap narasi acuan): ${NARASI
    ? `0 = sejalan atau hanya beda penilaian; 0.5 = mempertanyakan klaim inti (kejujuran, keamanan, kompetensi) tanpa tuduhan; 1 = menyatakan klaim inti tidak benar.\n  NARASI ACUAN: """${NARASI}"""`
    : 'narasi acuan belum ditetapkan, jadi isi "tidak_tersedia" untuk semua baris.'}
- tema: klaim inti yang dipersoalkan bila delta 0.5 atau 1 (kejujuran, keamanan, kompetensi); selain itu "tidak_ada".
- alasan: satu kalimat pendek (≤ 20 kata) dalam bahasa Indonesia, tanpa menyebut nama akun.

Unggahan (JSON):
${JSON.stringify(rows.map(r => ({ id: r.id, platform: r.p, teks: r.text })))}`;

async function call(rows) {
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: PROMPT(rows) }] }],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json', responseSchema: schema } }),
      });
      if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 4000 * (attempt + 1))); continue; }
      const j = await r.json();
      if (!r.ok) { console.log(`  ${model}: ${r.status} ${j?.error?.message?.slice(0, 120)}`); break; }
      const txt = j.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
      try { return { model, items: JSON.parse(txt).items || [] }; } catch { console.log(`  ${model}: JSON rusak, coba lagi`); }
    }
  }
  return { model: null, items: [] };
}

let done = 0, failed = 0;
for (let i = 0; i < todo.length; i += BATCH) {
  const rows = todo.slice(i, i + BATCH);
  const { model, items } = await call(rows);
  const byId = new Map(items.map(x => [x.id, x]));
  for (const r of rows) {
    const x = byId.get(r.id);
    if (!x) { failed++; continue; }
    // δ hanya bermakna setelah narasi acuan terbit (proposal 3.7.3); sebelum itu tidak tersedia, bukan 0.
    const before = BERLAKU && (!r.ts || Date.parse(r.ts) < Date.parse(BERLAKU));
    const delta = NARASI && !before && x.delta !== 'tidak_tersedia' ? Number(x.delta) : null;
    store.labels[r.id] = {
      rel: !!x.relevan, sent: x.sentimen, attr: x.sentimen === 'negatif' ? x.atribusi : 'tidak_jelas',
      delta, tema: delta !== null && delta >= 0.5 && x.tema !== 'tidak_ada' ? x.tema : null,
      sark: !!x.sarkasme, ck: !!x.campur_kode, why: String(x.alasan || '').slice(0, 160), model,
    };
    done++;
  }
  store = { ...store, narasi: NARASI || null, narasi_berlaku: BERLAKU, konteks: KONTEKS || null, narasi_hash: nHash, labeled_at: new Date().toISOString() };
  writeJSON(LF, store);
  console.log(`  batch ${i / BATCH + 1}: ${items.length}/${rows.length} label (${model || 'gagal'})`);
}
console.log(`selesai: ${done} dilabeli, ${failed} gagal (gagal = tidak tersedia di dashboard, bukan 0).`);
