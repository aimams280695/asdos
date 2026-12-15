# Rencana Sistem — Uji Coba Prodi Teknik Lingkungan

## Arsitektur

    HP (Android/iPhone)          Backend (HTTPS)              Sumber data
    ┌──────────────────┐   ┌──────────────────────┐   ┌─────────────────────┐
    │ Aplikasi          │──▶│ API                  │──▶│ SIAKAD (adapter)    │
    │ mahasiswa/dosen/TU│   │ - sesi & peran       │   ├─────────────────────┤
    │ password hanya di │   │ - nilai, kunci, audit│──▶│ Spreadsheet sistem  │
    │ Keychain/Keystore │   │ - PDF, ttd, QR       │   │ (service account)   │
    └──────────────────┘   │ - notifikasi         │   ├─────────────────────┤
    Panel admin (web) ────▶│ - sinkronisasi       │◀──│ 3 spreadsheet TU    │
                           └──────────────────────┘   │ (hanya-baca)        │
                                                      └─────────────────────┘

- **Aplikasi:** React Native (Expo), satu kode untuk Android dan iPhone.
  Biometrik dan penyimpanan aman memakai Keychain/Keystore bawaan.
- **Backend:** TypeScript, di layanan terkelola (mis. Cloud Run). Tidak pernah
  menyimpan password SIAKAD; hanya memegang sesi sementara.
- **Lapisan data:** semua akses lewat antarmuka `Repository`. Implementasi
  pertama Google Sheets; nanti diganti PostgreSQL tanpa mengubah aplikasi.
- **Adapter SIAKAD:** modul terpisah. Bentuknya ditentukan setelah pemetaan.

## Spreadsheet sistem

| Tab | Ditulis oleh | Isi |
|---|---|---|
| `salinan_skripsi`, `salinan_proposal`, `salinan_pkl` | Sinkronisasi (ditimpa) | Kolom terpilih dari TU |
| `dosen` | Admin | ID, NIDN, nama resmi, alias, prodi, peran, berkas ttd |
| `sidang` | Sinkronisasi (hasil normalisasi) | ID, jenis, NIM, tanggal baku, jam, tempat, ID penilai + peran |
| `nilai` | Dosen lewat aplikasi | Per sidang × dosen: 4 komponen, status draf/terkonfirmasi, waktu |
| `nilai_akhir` | Backend | Rerata, huruf, hasil, status kunci |
| `log_perubahan` | Backend (hanya tambah) | Siapa, kapan, nilai lama, nilai baru, alasan |
| `dokumen` | Backend | Kode verifikasi QR, jenis, sidik berkas, waktu terbit |
| `sinkron_galat` | Sinkronisasi | Baris yang gagal diurai (nama dosen tak dikenal, tanggal rusak) |

Sinkronisasi: service account diberi akses **Viewer** saja ke tiga spreadsheet
TU, menyalin tiap beberapa menit. Karena hanya-baca, sistem tidak bisa mengubah
data TU walau diretas (data yang disalin tetap bisa terbaca, maka kolom pribadi
tidak ikut disalin). Tab nilai tidak pernah disentuh sinkronisasi.
Cadangan harian: salinan spreadsheet sistem ke folder Drive terpisah.

## Aturan nilai

- Empat komponen berbobot 30/10/10/50, skala 0–100.
- Nilai akhir = rerata semua penilai; jumlah penilai mengikuti jenis sidang.
- Aturan disimpan sebagai konfigurasi per jenis sidang, bukan di kode, supaya
  prodi lain atau perubahan bobot tidak perlu rilis ulang.
- Dosen mengonfirmasi → nilainya terkunci baginya. Semua penilai konfirmasi →
  nilai akhir dihitung dan dikunci. Setelah itu hanya admin yang bisa mengubah,
  wajib isi alasan, tercatat di `log_perubahan`.

## Dokumen PDF

Template resmi sudah berbentuk Google Docs (yang dipakai AutoCrat). Sistem
menyalin template, mengisi data dan nilai, menempel tanda tangan dosen yang
sudah mengonfirmasi, menambah QR, lalu mengekspor PDF. QR berisi tautan ke
halaman verifikasi yang menampilkan data pokok dokumen. Berkas tanda tangan di
folder Drive yang hanya dibagikan ke service account, nama berkas = NIDN.

## Tahapan

| Tahap | Isi | Bergantung pada |
|---|---|---|
| 0 | Pemberitahuan ke IT kampus; pemetaan SIAKAD | Alamat SIAKAD + rekaman HAR |
| 1 | Spreadsheet sistem, sinkronisasi, tabel induk dosen, normalisasi | Akses Viewer service account, NIDN dosen |
| 2 | Backend + aplikasi dosen: jadwal, input nilai, hitung, kunci, audit | Tahap 1 |
| 3 | PDF, tanda tangan, QR, halaman verifikasi | Template resmi, berkas ttd |
| 4 | Aplikasi mahasiswa + notifikasi (jadwal baru, H-1, nilai keluar, pengingat dosen) | Tahap 2 |
| 5 | Panel admin: dosen & ttd, nilai belum lengkap, rekap per periode | Tahap 2 |
| 6 | Tampilan data akademik SIAKAD (KHS, KRS, transkrip, jadwal) | Tahap 0 |
| 7 | Uji coba TL satu periode sidang, evaluasi, lalu fakultas + PostgreSQL | Semua |

Tahap 1–5 tidak bergantung pada SIAKAD kecuali untuk login. Selama pemetaan
SIAKAD belum selesai, login dibuat sebagai modul yang bisa diganti, sehingga
pembangunan tidak tertahan.

## Yang perlu diputuskan

1. Alamat SIAKAD dan hasil rekaman dua akun.
2. Bobot pembimbing vs penguji: formulir sekarang memakai rerata sederhana.
   Tetap begitu, atau ada bobot berbeda?
3. Data sinopsis ada di mana? Tidak ditemukan tab khususnya.
4. NIDN/NUPTK semua dosen TL (kolomnya kosong di spreadsheet).
5. Contoh DPNA resmi (belum ada di ketiga spreadsheet).
6. Selama uji coba, apakah TU tetap menjalankan AutoCrat secara paralel?
