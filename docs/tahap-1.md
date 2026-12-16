# Tahap 1 — Spreadsheet sistem, tabel induk dosen, normalisasi, sinkronisasi

Status 16 Desember 2026: kode selesai dan lulus uji otomatis; **belum pernah
dijalankan terhadap spreadsheet asli**, karena service account belum ada.

## Yang sudah ada

- **Spreadsheet sistem** "Sistem Sidang TL (uji coba) - data sistem", milik akun
  Google pemilik proyek, belum dibagikan ke siapa pun. ID-nya diisi di `.env`
  (`ID_SPREADSHEET_SISTEM`), tidak dicatat di repo.
  12 tab sesuai `backend/src/skema.ts`.
- **Tab `dosen`** berisi 19 dosen (18 dari tab "Data Dosen" TU + 1 dosen TL yang
  muncul di data PKL). Kolom `nidn`, `berkas_ttd` masih kosong.
- **Kode** di `backend/` (TypeScript, Node 24, tanpa pustaka luar saat jalan):

| Bagian | Berkas |
|---|---|
| Tanggal, jam, NIM, nama dosen | `src/normalisasi/` |
| Cara membaca tiap spreadsheet TU (berdasarkan nama kolom) | `src/sinkron/sumber.ts`, `tabel.ts` |
| Baris TU → sidang, penilai, galat | `src/sinkron/normalkan.ts` |
| Satu putaran sinkron | `src/sinkron/jalankan.ts` |
| Antarmuka `Repository` (nanti diganti PostgreSQL) | `src/repo/repository.ts` |
| Implementasi Google Sheets + memori (uji) | `src/repo/lembar.ts`, `google.ts` |

## Perilaku sinkronisasi

- Satu arah TU → sistem. Kelas sumber TU tidak punya operasi tulis.
- Hanya menulis tab `salinan_*`, `sidang`, `penilai_sidang`, `sinkron_galat`,
  `sinkron_log`. Menulis tab lain ditolak di kode (dan diuji).
- Hanya baris prodi di `PRODI` yang disalin; kolom pribadi (HP, email, bukti
  bayar, tautan berkas) tidak diambil sama sekali.
- ID sidang = jenis + NIM + cap waktu pendaftaran, mis.
  `SKR-2052000001-20261204103143`. Tetap sama walau TU mengurutkan ulang baris,
  sehingga nilai tidak berpindah ke sidang lain.
- Nama dosen dicocokkan tanpa gelar dan menerima singkatan ("Achmad Imam S.",
  "Noviyanthy H."). Salah ketik dan nama ambigu **tidak ditebak**: masuk
  `sinkron_galat`, lalu admin menambah ejaan itu di kolom `alias` tab `dosen`
  (pisahkan dengan titik koma).
- Kesalahan per baris (jam terbalik, tanggal rusak, dosen tak dikenal) dicatat
  dan bagian lain baris itu tetap dipakai. Hari yang tidak cocok dengan
  tanggalnya hanya peringatan.
- Jika judul kolom wajib hilang/berganti nama, jenis sidang itu dihentikan,
  data lamanya dibiarkan, jenis lain tetap jalan.

Catatan: rencana awal menaruh penilai di tab `sidang`; sekarang dipisah ke
`penilai_sidang` (satu baris per penilai) agar mudah dipindah ke database.

## Menjalankan

    cd backend
    npm install
    npm test            # 15 uji
    cp .env.contoh .env # lalu isi
    npm run siapkan     # membuat tab yang belum ada
    npm run sinkron

## Yang masih diperlukan dari pemilik

1. **Service account** Google Cloud (Sheets API aktif), berkas kuncinya disimpan
   di luar repo. Dibagikan: **Viewer** ke tiga spreadsheet TU, **Editor** ke
   spreadsheet sistem.
2. **NIDN/NUPTK** tiap dosen TL untuk tab `dosen`.
3. Nama lengkap "Dhymas Sulistyono P." dan apakah masih aktif.
4. Penjadwalan sinkron (tiap beberapa menit) dan cadangan harian: dipasang
   setelah ada tempat menjalankan backend.

## Keterbatasan yang diketahui

- Penulisan ke Sheets berupa hapus-lalu-tulis, tidak atomik. Jika proses putus
  di tengah, satu tab bisa kosong sampai putaran berikutnya.
- Data lama sebelum 2024 belum diperiksa polanya; kemungkinan menghasilkan
  lebih banyak galat nama dosen (banyak dosen prodi lain/tidak aktif).
