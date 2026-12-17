// Audit sebelum commit: cari kunci API (nilai dari .env maupun pola umum) dan sisa identitas di berkas yang akan di-commit.
// Pakai: node scripts/audit.mjs   (keluar dengan kode 1 bila ada temuan)
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { P, ROOT } from './lib.mjs';

const SKIP = new Set(['.env', 'node_modules', '.git', 'raw', '.claude']);
const secrets = [];
if (existsSync(P('.env'))) for (const l of readFileSync(P('.env'), 'utf8').split('\n')) { const m = l.match(/^\s*\w+\s*=\s*(.+?)\s*$/); if (m && m[1].length > 12) secrets.push(m[1].replace(/^["']|["']$/g, '')); }
const PAT = [/AIza[0-9A-Za-z_-]{30,}/, /apify_api_[0-9A-Za-z]{20,}/, /sk-[A-Za-z0-9]{20,}/, /Bearer\s+[A-Za-z0-9._-]{20,}/];

const files = [];
(function walk(d) { for (const n of readdirSync(d)) { if (SKIP.has(n) || n.startsWith('.env.') && n !== '.env.example') continue; const f = join(d, n); statSync(f).isDirectory() ? walk(f) : files.push(f); } })(ROOT);

let bad = 0;
// Tautan unggahan media sosial wajib dari ID saja, tanpa username.
const SAFE_URL = /^https:\/\/(x\.com\/i\/status\/\d+|www\.threads\.com\/t\/[\w-]+|www\.instagram\.com\/p\/[\w-]+\/|www\.tiktok\.com\/@\/video\/\d+)$/;
for (const f of files) {
  if (/\.(png|jpe?g|pdf|ico|woff2?)$/i.test(f)) continue;
  const t = readFileSync(f, 'utf8'), rel = relative(ROOT, f);
  if (secrets.some(s => t.includes(s))) { console.log(`KUNCI (.env) ditemukan di ${rel}`); bad++; }
  for (const p of PAT) if (p.test(t)) { console.log(`Pola kunci ${p} di ${rel}`); bad++; }
}
// Data yang ikut dipublikasikan: tidak boleh ada handle, profil, atau nomor telepon.
const dataF = P('nora-live', 'data-aktual.js');
if (existsSync(dataF)) {
  const d = JSON.parse(readFileSync(dataF, 'utf8').replace(/^[\s\S]*?window\.NORA_AKTUAL=/, '').replace(/;\s*$/, ''));
  for (const p of d.posts) {
    const hits = [p.text.match(/@(?!akun(?![\p{L}\p{N}]))[\p{L}\p{N}_.]{2,}/u), p.text.match(/(\+62|\b0)8\d{8,11}/), p.p !== 'nf' && p.url && !SAFE_URL.test(p.url) && `URL tidak berformat ID-saja: ${p.url}`, p.url && /\[nama\]/.test(p.text) && 'tautan pada unggahan yang namanya disamarkan', p.p !== 'nf' && !/^akun-[0-9a-f]{6}$/.test(p.author || '')].filter(Boolean);
    if (hits.length) { console.log(`Identitas tersisa di ${p.id}: ${hits.map(String).join(', ').slice(0, 80)}`); bad++; }
  }
  const sf = P('data', 'samarkan.txt');
  if (existsSync(sf)) for (const w of readFileSync(sf, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')))
    if (JSON.stringify(d).toLowerCase().includes(w.toLowerCase())) { console.log(`Nama yang wajib disamarkan masih ada: ${w}`); bad++; }
  for (const k of ['followers', 'username', 'userName', 'ownerUsername', 'profile']) if (JSON.stringify(d).includes(`"${k}"`)) { console.log(`Field ${k} ada di data-aktual.js`); bad++; }
}
console.log(bad ? `\n${bad} temuan. Perbaiki sebelum commit.` : `Bersih: ${files.length} berkas diperiksa, tidak ada kunci atau identitas akun.`);
process.exit(bad ? 1 : 0);
