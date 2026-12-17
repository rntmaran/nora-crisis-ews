# Keputusan desain — N.O.R.A. live (nora-live/index.html)

Tanggal keputusan: 17 Desember 2026. Ditetapkan oleh penulis skripsi: dashboard live mengikuti brief baru, bukan skill `ews-spec`.

| Aspek | Dipakai (brief baru) | Ditolak (ews-spec / proposal) | Alasan |
|---|---|---|---|
| Level | Normal, Waspada, Kritis | Normal, Waspada, Siaga | Pilihan penulis pada brief 17 Des 2026 |
| Ambang | Tetap: <40, 40–69, ≥70 | Per kasus dari baseline (μ_b+2σ_b, μ_b+3σ_b) | Sama |
| Bobot | Volume 30%, Sentimen 30%, Atribusi 25%, Divergensi 15% | Setara 0,25 | Sama |
| Skala | 0–100 | 0–1 | Sama |
| Data | Simulasi live acak (tenang / bertahap / lonjakan), 1 tick = 1 jam | Kasus K1–K5 / N1–N5, 288 jam | Demo pemantauan langsung |

## Revisi tampilan (17 Des 2026, masukan penulis)

| Keputusan | Ditolak | Alasan |
|---|---|---|
| Tata letak kartu dengan jarak lega, mengikuti contoh dashboard analitik | Bagian bertumpuk dengan tabel dan paragraf | Terlalu padat teks untuk praktisi yang bekerja cepat |
| Palet: hitam #03060B, oranye jasper #DBA145 (Waspada), merah tembaga #D67347 (Kritis), putih; Normal netral abu | Hijau/kuning/merah | Palet yang ditetapkan penulis |
| Banner simulasi besar diganti label kecil "Data simulasi" + menu Simulasi | Banner penuh | Mengganggu; kejujuran data tetap tampil |
| Tab Playbook respons dan Roadmap fitur dihapus | Dipertahankan | Bukan alat kerja harian praktisi; roadmap pindah ke naskah |
| Penjelasan "yang dihitung dan tidak" serta definisi panjang indikator dihapus dari layar | Ditampilkan | Bertele-tele; definisi masuk naskah Bab 3 |
| Hanya mode terang | Mode terang dan gelap | Pilihan penulis; satu tampilan konsisten untuk demo |
| Hanya laptop dan tablet (lebar ≥720 px); di layar lebih kecil muncul pesan untuk membuka di laptop/tablet | Versi ponsel | Dashboard dipakai sebagai layar kerja analis |
| Margin samping 32–72 px, mengikuti lebar layar | Margin tipis | Konten tidak menempel ke tepi layar |
| Setiap peringatan di Verifikasi menampilkan nilai empat indikator, penyumbang terbesar, platform paling ramai, unggahan pemicu, dan pertanyaan "Apakah kenaikan ini mengarah ke potensi krisis reputasi?" | Daftar peringatan tanpa konteks | Analis harus tahu apa yang diverifikasi |

## Integrasi data aktual (17 Des 2026, panduan Tugas Akhir MI v7)

| Keputusan | Ditolak | Alasan |
|---|---|---|
| Mode **Data aktual** (bawaan) dan **Simulasi** bisa dipilih; penanda sumber dan proporsinya selalu tampil | Hanya simulasi | Panduan TA 1(c): pisahkan dan nyatakan data aktual vs simulasi |
| Kata kunci "kebocoran data"; 5 platform (X, Threads, Instagram, TikTok, Google News), maks. 50 per platform | Kata kunci merek tertentu; tarikan tanpa batas | Pilihan penulis; kuota Apify FREE kelas $5 (terpakai sekitar $0,32) |
| Apify dan Gemini hanya dijalankan lokal; hasil di-cache ke `data-aktual.js` | Dashboard memanggil API langsung | Kunci tidak boleh ada di frontend; panduan melarang memanggil Actor tiap halaman dibuka |
| Dua lapis: Gemini melabeli per baris, skor dihitung rumus di peramban; analis bisa mengoreksi label dan koreksinya tercatat di log | AI langsung memberi skor | Bisa diaudit; human-in-the-loop (panduan 4.1) |
| Skor data aktual per hari, jendela 14 hari, pooling maks. 3 hari | Per jam | 229 unggahan terlalu jarang untuk per jam |
| Deviasi volume "tidak tersedia" pada data aktual; bobot indikator yang ada dinormalisasi dan hal ini tertulis di layar | Menghitung volume dari sampel | Jumlah sampel dikunci 50/platform, bukan volume percakapan sebenarnya |
| Divergensi "tidak tersedia" sampai `data/narasi-acuan.txt` diisi | Mengarang narasi acuan | Topik umum tanpa satu organisasi; narasi acuan harus pernyataan resmi nyata |
| Teks asli dipotong ≤ 280 karakter, akun di-hash, mention/tautan/nomor disamarkan; hanya nama media yang disebut | Parafrase manual seluruh unggahan | Data aktual harus tetap bisa ditelusuri (drill-down), tanpa identitas pribadi |
| Satu kalimat pengantar di bawah judul | Halaman onboarding terpisah | Panduan 1(a) tanpa menambah layar yang bertele-tele |
| Klik titik di grafik skor membuka unggahan hari/jam itu | Angka agregat saja | Panduan 1(b): drill-down sampai baris bukti |

## Studi kasus Sushi Yay! (17 Des 2026)

| Keputusan | Ditolak | Alasan |
|---|---|---|
| Data aktual memakai kasus nyata Sushi Yay! (dugaan keracunan, Bogor Sudirman, viral 15 Nov 2026) | Kata kunci umum "kebocoran data" (diarsipkan di `data/arsip/`) | Pilihan penulis: satu organisasi dan satu kasus nyata lebih jelas daripada topik yang samar |
| Jendela pantau 8 Nov–17 Des (seminggu sebelum viral sampai hari penarikan) | 14 hari terakhir | Puncak kasus jatuh di pertengahan November |
| Narasi acuan = klarifikasi pertama manajemen 16 Nov (dikutip media), berlaku 17 Nov 00.00 WIB; δ sebelum itu tidak tersedia | Klarifikasi kedua | Tanggal klarifikasi kedua tidak bisa dipastikan dari sumber yang ada |
| Penggabungan hari sepi hingga jendela 7 hari | 3 hari | Rata-rata hanya 2–3 unggahan relevan per hari; dengan 3 hari hampir semua skor tidak tersedia |
| Bila skor hari ini tidak tersedia, tampilkan skor terakhir yang tersedia beserta tanggalnya | Hanya tanda "—" | Analis tetap tahu posisi terakhir, tanpa mengarang angka |
| Nama/handle korban disamarkan "[nama]" lewat `data/samarkan.txt` (tidak di-commit), dicek oleh audit | Hanya menyamarkan @mention | Korban adalah warga biasa (UU PDP) |
| Data aktual diputar ulang berulang (1 tick = 6 jam data, unggahan muncul sesuai jam terbit, berulang dari awal), berlabel "diputar ulang" | Tampilan statis; atau menyebutnya "live" | Permintaan penulis agar terasa seperti pemantauan berjalan; tetap jujur karena datanya snapshot 17 Des (panduan 1c) |
| Gemini diberi konteks kasus; brand bernama mirip "SushiYa" tidak relevan | Relevansi dari kata kunci saja | Menghindari salah sasaran ke brand lain |

## Koreksi label dan tautan unggahan (17 Des 2026, masukan penulis)

| Keputusan | Ditolak | Alasan |
|---|---|---|
| Tautan "Lihat unggahan asli" pada tiap unggahan data aktual, URL dari ID saja | Tanpa tautan; atau URL asli platform yang memuat username | Analis perlu memeriksa bukti aslinya (panduan 1b), tanpa menyimpan username di repo (UU PDP) |
| Unggahan yang menyebut nama orang biasa yang disamarkan tidak diberi tautan | Tautan untuk semua | Tautan akan membuka identitas korban/anak yang sengaja disamarkan |
| Koreksi label juga di kartu peringatan (Verifikasi) dan di mode simulasi; di simulasi koreksi memindahkan unggahan antarkategori pada hitungan jam itu | Hanya di tab Unggahan, mode aktual | Human-in-the-loop harus konsisten di semua tempat unggahan tampil |
| Pemutaran dijeda otomatis selama form koreksi terbuka | Pemutaran jalan terus | Render tiap tick menghapus form yang sedang diisi |

## Deviasi volume data aktual (17 Des 2026, masukan penulis)

| Keputusan | Ditolak | Alasan |
|---|---|---|
| Deviasi volume dihitung dari volume sampel harian berbobot terhadap baseline 7 hari pertama (8–14 Nov); menggantikan keputusan "tidak tersedia" di atas | Volume tetap "tidak tersedia" | Penulis menilai indikator volume wajib berjalan; keterbatasan sampel (maks. 50/platform) ditulis di layar dan README |
| Volume tetap dihitung pada hari dengan < 10 unggahan relevan | Ikut aturan minimal 10 unggahan | Aturan minimal 10 unggahan untuk indikator proporsi (X2–X4); hari sepi justru berarti deviasi volume rendah |

## Yang tetap mengikuti spec

- Status isu (Insiden/Darurat/Krisis) diisi analis, terpisah dari level, tidak otomatis.
- Indikator yang tidak tersedia ditulis "tidak tersedia", bukan 0. Jam dengan kurang dari 10 unggahan digabung dengan jam sebelumnya, paling jauh 24 jam ke belakang.
- Verifikasi mencatat nama analis, waktu, dan catatan; semua masuk riwayat.
- Tidak ada nama akun, username, atau jumlah pengikut. Mode simulasi: teks fiktif. Mode data aktual: teks asli dipotong dan disamarkan (lihat tabel integrasi).
- Tidak ada fitur pembungkaman kritik atau balasan otomatis ke warganet.

## Yang perlu disesuaikan di luar prototype

- Naskah proposal/skripsi (3.8.3, Tabel 2.1) masih memakai Siaga, ambang dari baseline, dan bobot setara. Samakan naskah dengan keputusan ini, atau jelaskan di Bab 4 bahwa prototype memakai konfigurasi berbeda.
- Dashboard lama `ews-dashboard/` (spec lama, kasus K1–K5/N1–N5) dihapus pada 17 Des 2026 atas permintaan penulis; N.O.R.A. tidak bergantung padanya.
