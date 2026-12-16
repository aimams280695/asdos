# Pemetaan Spreadsheet TU (Skripsi, Proposal, PKL)

Dibaca 15 Desember 2026, hanya-baca. Dokumen ini sengaja tidak memuat nama
mahasiswa, NIM, nomor HP, atau tautan berkas.

## Gambaran umum

Ketiga spreadsheet adalah hasil Google Form milik akun TU fakultas, dipakai
untuk semua prodi (Sipil, Lingkungan, Ilmu Komputer, Pertambangan). Polanya
sama:

1. Mahasiswa mendaftar lewat Google Form (unggah berkas ke Drive).
2. TU mengisi kolom tambahan di tab data: status, pembayaran, jadwal, penguji.
3. Tab "cetak" menyaring per prodi / status / semester / tahun akademik.
4. Add-on AutoCrat menggabungkan baris ke template Google Docs
   (undangan, berita acara, SK, surat nilai), dijalankan manual oleh TU.

**Nilai tidak disimpan di spreadsheet mana pun.** Berita acara dicetak dengan
kolom nilai kosong dan diisi tangan. Jadi tab nilai di sistem baru adalah data
baru, tidak ada yang perlu dimigrasi atau berisiko tertimpa.

## 1. Skripsi — "Pendaftaran Sidang Skripsi (Jawaban)"

| Tab | Isi | Dipakai sistem? |
|---|---|---|
| `Data ` (ada spasi di akhir nama) | Sumber utama, ±470 baris sejak 2021, 24 kolom | Ya |
| `Cek Prodi & BA` | Saringan + AutoCrat berita acara | Tidak (turunan) |
| `Cetak Jadwal` | Formulir jadwal F/LP3MPT/FTI/D.07-3.d | Tidak (turunan) |
| `Cetak Surat` | AutoCrat surat undangan | Tidak (turunan) |
| `Data Dosen` (tersembunyi) | Nama, jabatan, prodi; **kolom NIDN kosong** | Ya, sebagai bahan awal |
| `tanda terima uang`, `Copy of Konsumsi ttd` | Honor dan konsumsi | Tidak |
| `Dasboard` | Kosong | Tidak |

Kolom `Data `: NIM, cap waktu, Sudah Sidang (status), Status Pembayaran, nama,
tanggal surat, tahun, hari/tanggal sidang, semester, pukul, tempat,
Penguji 1, Penguji 2, tautan berkas (formulir, lembar pengesahan, bukti bayar,
bukti submit jurnal), prodi, judul, Pembimbing 1, Pembimbing 2.

Status yang terpakai: `Diterima Berkas` → `Sudah Sidang` → `Telah Sidang Nol`.
Pembayaran: `Sudah Bayar` / `Belum Bayar`.

Peran di berita acara: Penguji 1 = Ketua, Penguji 2 = Sekretaris,
Pembimbing 1 = Anggota I, Pembimbing 2 = Anggota II. Empat penilai.

## 2. Proposal — "Seminar Proposal"

| Tab | Isi | Dipakai sistem? |
|---|---|---|
| `Pendaftaran Proposal` | Sumber utama, 54 kolom | Ya |
| `Cetak BA`, `Jadwal` | Saringan + AutoCrat | Tidak (turunan) |
| `SK DosPem 2 `, `Allin Proposal` | Ringkasan untuk SK pembimbing | Tidak (turunan) |
| `data dosen` | Daftar dosen | Bahan awal |
| lainnya | Form lama, honor, konsumsi | Tidak |

Catatan `Pendaftaran Proposal`: judul kolom A rusak (`#REF!`); kolom isian form
berulang tiga kali (satu set per cabang prodi di form), jadi judul, pembimbing,
dan berkas harus diambil dari set yang terisi. Satu pembimbing + dua
penguji/pembahas = tiga penilai. Hasil: Diterima / Diterima dengan Syarat /
Diterima dengan Seminar Ulang / Ditolak.

Tab khusus sinopsis tidak ditemukan; hanya disebut di tab `Dashboard`.

## 3. PKL — "Pendaftaran PKL Fakultas Teknik dan Informatika (Respons)"

| Tab | Isi | Dipakai sistem? |
|---|---|---|
| `Pendaftar Sidang PKL` | Sumber utama sidang (judul kolom di baris 5) | Ya |
| `Berita Acara` | Saringan + AutoCrat BA | Tidak (turunan) |
| `LPP Dftar PKL` | Pendaftaran PKL, kelompok sampai 6 mahasiswa | Mungkin nanti |
| `2 Permohonan Dosen Pembimbing` | Dasar SK Dekan pembimbing PKL | Mungkin nanti |
| `2. Surat Nilai`, `1 Konfirmasi WA` | Surat ke instansi, pesan WA | Tidak |
| `Jumlah Dosen Pembimbing PKL FT` | Rekap beban per tahun | Tidak |

Sidang PKL: satu pembimbing dan satu penguji; di berita acara keduanya menjadi
Penguji I dan Penguji II. Dua penilai. Nilai lapangan diunggah sebagai berkas
terpisah.

## Aturan nilai (dari template berita acara)

| Komponen | Bobot |
|---|---|
| Isi/Tata Tulis | 30% |
| Sikap/Penampilan | 10% |
| Kemampuan Penyampaian/Penyajian | 10% |
| Penguasaan Materi/Jawaban | 50% |

Nilai tiap penilai = jumlah (bobot × nilai riil). Nilai akhir = rata-rata
sederhana semua penilai (skripsi 4, proposal 3, PKL 2). Tidak ada bobot berbeda
antara pembimbing dan penguji di formulir yang berlaku.

Huruf: A 90–100, A- 80–89,99, B+ 75–79,99, B 70–74,99, B- 65–69,99,
C+ 60–64,99, C 55–59,99, D 50–54,99, E 0–49,99.

Isi satu berkas BA: lembar penilaian per penilai, kartu/lembar revisi, berita
acara dan penilaian (rekap, lulus/tidak, tanda tangan tim, mengetahui Dekan).

## Masalah data yang harus ditangani sistem

1. **Nama dosen tidak konsisten.** Satu dosen ditulis dengan beberapa ejaan dan
   gelar berbeda, dan NIDN kosong. Perlu tabel induk dosen (ID tetap, NIDN,
   nama resmi, daftar alias) dan pencocokan alias saat sinkronisasi.
2. **Tanggal dan jam berupa teks bebas** ("Jumat, 11 Desember 2026",
   "08.00 – 09.30", ada yang berisi karakter baris baru). Di tab PKL ada hari
   yang tidak cocok dengan tanggalnya, dan sel berisi "Data Tidak ditemukan".
   Sistem harus mengurai ke tanggal baku dan menandai baris yang gagal.
3. **Nama mahasiswa berbeda antar-spreadsheet.** Kunci harus NIM, dan format
   NIM perlu dirapikan.
4. **Data pribadi.** Ada nomor WA, email, bukti bayar. Salinan ke sistem hanya
   mengambil kolom yang dibutuhkan.
5. **Struktur rapuh.** Nama tab berspasi di ujung, baris judul tidak selalu di
   baris 1, kolom berulang. Sinkronisasi harus membaca berdasarkan nama kolom
   dan berhenti dengan peringatan jika struktur berubah.
