// Gabungkan cache anonim + label AI menjadi nora-live/data-aktual.js (dibaca dashboard tanpa server/API).
// Berkas ini aman di-commit: tidak memuat kunci API, username, atau jumlah pengikut.
import { writeFileSync } from 'node:fs';
import { readJSON, P } from './lib.mjs';

const d = readJSON(P('data', 'cache', 'posts.json'));
const L = readJSON(P('data', 'cache', 'labels.json'), { labels: {} });
if (!d) { console.error('Jalankan dulu: npm run normalize'); process.exit(1); }

const posts = d.posts.map(p => {
  const l = L.labels[p.id];
  return { ...p, label: l ? { rel: l.rel, sent: l.sent, attr: l.attr, delta: l.delta, tema: l.tema ?? null, sark: l.sark, ck: l.ck, why: l.why } : null };
});
const platforms = Object.fromEntries(Object.entries(d.platforms || {}).map(([k, v]) => [k, { actor: v.actor, n: v.n, status: v.status }]));
const out = {
  meta: {
    keyword: d.keyword, sejak: d.sejak || null, fetched_at: d.fetched_at, max_rows: d.max_rows, platforms,
    labeled_at: L.labeled_at || null, model: [...new Set(Object.values(L.labels).map(x => x.model).filter(Boolean))].join(', ') || null,
    narasi: L.narasi || null, narasi_berlaku: L.narasi_berlaku || null, n: posts.length, n_label: posts.filter(p => p.label).length,
  },
  posts,
};
writeFileSync(P('nora-live', 'data-aktual.js'), `// Dibuat oleh scripts/build-data.mjs. Data publik teranonimisasi; jangan edit manual.\nwindow.NORA_AKTUAL=${JSON.stringify(out)};\n`, 'utf8');

const byDay = {};
for (const p of posts) { const k = p.ts ? new Date(new Date(p.ts).getTime() + 7 * 3600e3).toISOString().slice(0, 10) : 'tanpa-waktu'; byDay[k] = (byDay[k] || 0) + 1; }
console.log(`data-aktual.js: ${posts.length} baris, ${out.meta.n_label} berlabel`);
console.log(Object.entries(byDay).sort().map(([k, v]) => `${k}:${v}`).join('  '));
