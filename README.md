# N.O.R.A. — Narrative & Online Reputation Alert

Prototype dashboard peringatan dini potensi krisis reputasi pada percakapan digital berbahasa Indonesia.

**Coba langsung:** https://rntmaran.github.io/nora-crisis-ews/ (buka di laptop atau tablet)

- **Pengguna sasaran:** analis PR, tim komunikasi korporat, dan tim monitoring media sosial.
- **Keputusan yang dibantu:** *apakah sebuah isu sudah perlu dieskalasi ke penanggung jawab krisis sekarang, atau cukup dipantau?*
- **Batas peran:** sistem hanya memberi **level peringatan** (Normal < 40, Waspada 40–69, Kritis ≥ 70). **Status isu** (Insiden, Darurat, Krisis) selalu ditetapkan analis, tidak pernah diisi otomatis.

## Data aktual vs simulasi

Dashboard punya dua mode yang bisa dipilih di bawah judul. Penanda sumbernya selalu tampil di layar.

| Mode | Isi | Proporsi |
|---|---|---|
| **Data aktual** (bawaan) | Studi kasus **Sushi Yay!**: dugaan keracunan makanan di outlet Bogor Sudirman yang viral di TikTok sejak 15 Nov 2026. 211 unggahan publik periode 8 Nov–17 Des 2026, ditarik 17 Des 2026 lewat Apify dari X (50), Threads (49), Instagram (30), TikTok (50), dan Google News (32). Semua dilabeli Gemini; 107 menyebut Sushi Yay! dan ikut dihitung. | 100% aktual (snapshot, bukan live) |
| **Simulasi** | Percakapan sintetis per jam untuk kata kunci apa pun, dengan skenario tenang, meningkat bertahap, atau lonjakan. | 100% sintetis |

Nilai yang tidak disediakan platform ditampilkan **"tidak tersedia"**, bukan 0. Contohnya interaksi berita, kredibilitas akun Instagram (tanpa jumlah pengikut), deviasi volume selama 7 hari baseline, dan divergensi narasi sebelum narasi acuan berlaku.

## Arsitektur

```
Apify (5 aktor, maks. 50/platform) ──► data/raw/            (mentah, TIDAK di-commit)
        scripts/fetch-apify.mjs
                │
scripts/normalize.mjs ──► data/cache/posts.json            (anonim: akun di-hash, mention/tautan disamarkan, teks ≤ 280 karakter)
                │
Lapis 1 · AI per baris
scripts/label-gemini.mjs ──► data/cache/labels.json        (sentimen, atribusi SCCT, δ, sarkasme, campur kode, relevansi, alasan)
                │
scripts/build-data.mjs ──► nora-live/data-aktual.js         (dibaca dashboard; tanpa kunci, tanpa server)
                │
Lapis 2 · rumus deterministik di peramban (nora-live/index.html)
  skor = Σ bobot × indikator / Σ bobot indikator yang tersedia   (bobot 30 / 30 / 25 / 15)
  analis bisa mengoreksi label per unggahan → skor dihitung ulang, koreksi tercatat di log
```

- Antarmuka web **tidak pernah memanggil Apify atau Gemini**. Semua panggilan API dijalankan lokal dan hasilnya di-cache (panduan TA 4.1).
- **Deviasi volume** data aktual = jumlah unggahan relevan per hari, berbobot kredibilitas sumber, dibanding rata-rata dan simpangan baku **7 hari pertama (8–14 Nov) sebagai baseline**: v = min(max(z, 0), 3) / 3 × 100. Ini **volume sampel**, bukan volume populasi, karena tarikan dibatasi 50 per platform. Angkanya menunjukkan perubahan relatif, bukan jumlah percakapan sebenarnya. Selama masa baseline, volume tidak tersedia. Indikator lain yang tidak tersedia dilewati dan bobotnya dinormalisasi; hal ini tertulis di layar.
- Skor data aktual dihitung **per hari** untuk jendela kasus (8 Nov–17 Des), karena sampelnya terlalu jarang untuk per jam. Hari dengan kurang dari 10 unggahan relevan digabung dengan hari sebelumnya, hingga jendela 7 hari. Kalau tetap kurang, skornya "tidak tersedia", dan layar menampilkan skor terakhir yang tersedia.
- Narasi acuan memakai klarifikasi pertama manajemen Sushi Yay! (16 Nov 2026, dikutip media), berlaku sejak 17 Nov 00.00 WIB. Unggahan sebelum itu tidak dinilai divergensinya.
- Mode data aktual **memutar ulang** snapshot itu seperti pemantauan berjalan. Setiap tick (bawaan 1 detik) maju 6 jam data, unggahan muncul sesuai jam terbitnya, lalu skor, peringatan, dan riwayat terbentuk bertahap. Setelah 17 Des, putaran kembali ke 8 Nov. Kontrol Jeda, Kecepatan, dan Lompat ke akhir ada di menu "Putar ulang". Layar selalu menulis "diputar ulang", bukan "live".
- Data aktual adalah **snapshot**, bukan aliran langsung. Panduan TA melarang antarmuka memanggil Apify setiap halaman dibuka, dan kunci API tidak boleh ada di frontend. Untuk memperbarui, jalankan ulang `npm run fetch && npm run data`.

## Menjalankan

Butuh Node.js ≥ 20.12. Tidak ada dependency npm.

```bash
npm run serve          # buka http://127.0.0.1:5173 (atau PORT=5174) (dashboard + data-aktual.js yang sudah ada)
```

Menarik ulang data (memakai kuota Apify/Gemini):

```bash
cp .env.example .env   # isi GEMINI_API_KEY dan APIFY_API_TOKEN
npm run fetch          # --max dikunci 10–100 per platform; uji dulu dengan --max=10
npm run data           # normalize → label → build
node scripts/audit.mjs # wajib bersih sebelum commit
```

Berkas pengaturan kasus:

- `data/konteks.txt`: siapa organisasinya dan apa yang dihitung relevan, misalnya brand bernama mirip "SushiYa" dikecualikan.
- `data/narasi-acuan.txt`: pernyataan resmi beserta baris `# berlaku:`.
- `data/samarkan.txt` (tidak di-commit, contoh di `samarkan.example.txt`): nama orang biasa, misalnya korban, yang wajib disamarkan.

Setelah mengubahnya, jalankan `npm run data` (tambahkan `-- --ulang` pada label bila narasi berubah).

Data kasus sebelumnya ("kebocoran data") hanya diarsipkan lokal di `data/arsip/` dan tidak di-commit.

## Hosting

GitHub Pages lewat `.github/workflows/pages.yml`. Workflow ini menerbitkan folder `nora-live/` setiap ada push ke `main`. Aktifkan di **Settings → Pages → Source: GitHub Actions**. Situsnya statis dan tidak memuat kunci API.

## Privasi dan hak cipta

- **Tautan ke unggahan asli** ("Lihat unggahan asli ↗") tersedia untuk drill-down sampai bukti. URL disusun dari ID unggahan saja, tanpa username (misalnya `x.com/i/status/<id>`, `instagram.com/p/<kode>`). Unggahan yang menyebut nama orang biasa yang disamarkan, misalnya korban atau anak-anak, **tidak diberi tautan**. Audit menolak URL yang memuat username.
- Tidak ada username, nama, foto, bio, jumlah pengikut, atau tautan profil di repo maupun di layar. Akun hanya tampil sebagai hash acak, misalnya `akun-63252a`. Hanya nama media berita yang disebut.
- Teks unggahan dipotong ≤ 280 karakter (judul berita ≤ 200), dan mention, tautan, surel, serta nomor telepon disamarkan (UU 27/2022 PDP). Berita ditautkan ke sumber aslinya (UU 28/2014).
- Data mentah Apify (`data/raw/`) dan `.env` tercantum di `.gitignore`. `scripts/audit.mjs` memeriksa kunci dan sisa identitas.
- Bukan alat untuk memantau individu atau meredam kritik yang sah: tidak ada daftar akun, tombol lapor, atau balasan otomatis.

## Keterbatasan

- Sampel kecil (maks. 50 per platform) dan bergantung urutan hasil pencarian tiap aktor. Threads misalnya hanya 8 dari 49 unggahan yang menyebut Sushi Yay!, dan TikTok 9 dari 50.
- Setelah puncak 17–21 Nov, unggahan relevan tinggal 0–2 per hari, sehingga skor Desember "tidak tersedia". Skor terakhir yang tersedia adalah Waspada 47,0 pada 26 Nov. Deviasi volume tetap tampil setiap hari setelah baseline. Skor mencapai Kritis pada 14, 15, 18, dan 20 Nov, dengan puncak 83,6 pada 14 Nov.
- Penyebab sakit belum terbukti menurut sumber yang ada. Dashboard hanya mengukur percakapan, bukan menilai benar-salahnya klaim.
- Label Gemini bisa keliru, terutama untuk sarkasme. Karena itu analis bisa mengoreksi label di tab Unggahan dan di kartu peringatan (tab Verifikasi), baik di mode data aktual maupun simulasi. Pemutaran dijeda selama form koreksi terbuka. Koreksi hanya tersimpan selama halaman terbuka.
- Tautan unggahan asli bisa mati kalau pemiliknya menghapus atau memprivatkan unggahan. Mode simulasi tidak punya tautan karena datanya sintetis.
- Kunci API kelas dicabut setelah 18 Des 2026. Dashboard tetap berjalan dari cache, tetapi tarik ulang data butuh kunci baru.
