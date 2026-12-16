# Pemetaan SIAKAD — Akun Fakultas (admin/TU)

Sumber: tangkapan layar dari Pak Achmad, 16 Desember 2026. Isi halaman belum
dibuka; yang tercatat baru menu dan alamat halaman utama.

## Alamat

- Halaman utama: `/krs/fakultas/menu_utama.php`
- Pola alamat: `/krs/<peran>/...` (akun mahasiswa kemungkinan `/krs/` atau
  `/krs/mahasiswa/`; perlu dipastikan).
- Tata letak lama: menu di kiri, isi di kanan (kemungkinan frame/iframe).
  Tiap menu kemungkinan halaman PHP terpisah.

## Menu

| Kelompok | Menu | Relevan untuk aplikasi? |
|---|---|---|
| Mahasiswa | Status Mahasiswa | Ya (admin) |
| | Rekapitulasi KRS | Ya (admin, rekap) |
| | Kartu Hasil Studi | Ya |
| | Transkrip Akademik | Ya |
| | Reset Password Mahasiswa | **Tidak boleh dipakai aplikasi** |
| Pengelolaan | Pindah Kelas, Cetak Bukti Input, Cetak Absen Harian, Cetak Absen & Nilai UAS, List Penawaran Mata Kuliah, Cetak Seluruh Mhs, Input Asesmen RPL, Setting Pendaftaran BBTHA, Dosen Pengampu Mata Kuliah/Kelas PDDIKTI | Tidak untuk tahap awal |
| | Input Nilai | Tidak (nilai mata kuliah, bukan nilai sidang) |
| Yudisium & Lulusan | Daftar Peserta, Transkrip Lulusan | Mungkin nanti |
| Konfigurasi | Informasi Prodi, Ganti Password, Logout | Tidak |

## Temuan penting

1. **Tidak ada menu sidang skripsi, proposal, atau PKL.** Jadwal, penguji, dan
   nilai sidang memang hanya ada di spreadsheet TU. Jadi bagian inti aplikasi
   (nilai sidang, BA, tanda tangan) tidak bergantung pada SIAKAD sama sekali.
   SIAKAD hanya dipakai untuk login dan tampilan data akademik.
2. **Akun fakultas sangat berkuasa** (melihat semua mahasiswa, mereset password,
   input nilai). Aplikasi tidak boleh memakai akun ini sebagai akun bersama
   untuk mengambil data. Setiap pengguna tetap login dengan akunnya sendiri,
   sesuai rencana.
3. Login fakultas memakai form yang sama (`/krs/login.html`) dengan isian NIM;
   perlu dipastikan apakah dosen punya akun SIAKAD sendiri dan di alamat mana.

## Masih perlu

- Alamat tiap menu (klik kanan menu → Salin alamat link), terutama Kartu Hasil
  Studi, Transkrip Akademik, Status Mahasiswa.
- Isi satu halaman KHS dan transkrip (tampilan tabel HTML atau PDF?).
- Tangkapan layar akun mahasiswa: alamat halaman utama dan menunya.
- Apakah dosen biasa punya akun SIAKAD? Menu apa yang muncul?
