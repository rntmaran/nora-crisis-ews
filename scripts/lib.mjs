// Utilitas bersama pipeline N.O.R.A. (tanpa dependency npm; Node >= 20.12).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const P = (...a) => join(ROOT, ...a);

// Baca .env lokal (sejajar package.json). Kunci tidak pernah dicetak.
export function env(name) {
  const f = P('.env');
  if (!process.env[name] && existsSync(f)) process.loadEnvFile(f);
  const v = process.env[name];
  if (!v) { console.error(`Variabel ${name} belum ada. Salin .env.example menjadi .env lalu isi.`); process.exit(1); }
  return v;
}

export const readJSON = (f, d = null) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d);
export function writeJSON(f, data) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(data, null, 2), 'utf8'); }

export function arg(name, d) {
  const hit = process.argv.find(a => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : d;
}

// Batas kuota Apify FREE kelas: 30–100 per platform (panduan TA 4.1).
export function maxRows(d = 50) {
  const n = Number(arg('max', process.env.MAX_ROWS || d));
  return Math.min(100, Math.max(10, Number.isFinite(n) ? Math.round(n) : d));
}

// Anonimisasi teks unggahan: mention, tautan, surel, dan nomor telepon disamarkan.
export function scrub(t, max = 280) {
  if (!t) return '';
  let s = String(t)
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) // kode \uXXXX mentah dari sebagian aktor → karakter/emoji
    .replace(/\\(?=\s|$)/g, '')
    .replace(/https?:\/\/\S+/gi, '[tautan]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[surel]')
    .replace(/@[\p{L}\p{N}_.]{2,}/gu, '@akun') // termasuk handle beraksara non-Latin
    .replace(/(\+62|\b0)8\d[\d\s-]{6,12}\d/g, '[nomor]')
    .replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}

export const num = v => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
