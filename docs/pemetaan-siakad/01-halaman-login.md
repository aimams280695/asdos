# Pemetaan SIAKAD — Bagian Publik (tanpa login)

Diperiksa 15 Desember 2026 dengan permintaan GET biasa ke halaman depan.
Tidak ada percobaan login.

| Hal | Temuan |
|---|---|
| Alamat | `https://siakad.umpalangkaraya.ac.id/` → dialihkan ke `/krs/` → `/krs/login.html` |
| Teknologi | PHP 8.5 buatan sendiri (bukan paket SIAKAD umum), tampilan AdminLTE 3 + Bootstrap 4 + jQuery, di belakang Cloudflare |
| Form login | `POST /krs/cek_oke.php`, isian `user` (NIM dengan titik, mis. `23.53.012345`) dan `pass` |
| Token CSRF | Tidak ada |
| Captcha | Tidak ada di halaman login |
| Sesi | Cookie `PHPSESSID`, dibuat sejak sebelum login; tanpa atribut `Secure`, `HttpOnly`, `SameSite` |
| Halaman | Dirender di server (HTML); belum terlihat API JSON |

## Arti untuk aplikasi

- Meneruskan login secara teknis sederhana: kirim `user` dan `pass` ke
  `cek_oke.php`, simpan cookie `PHPSESSID`, lalu ambil halaman dengan cookie itu.
- Cloudflare bisa menampilkan tantangan anti-bot jika permintaan datang dari
  server dalam jumlah banyak. Ini alasan kuat agar IT kampus mengetahui dan
  mengizinkan alamat server aplikasi.
- Karena halaman dirender di server, data kemungkinan besar harus dibaca dari
  tabel HTML. Perlu dipastikan dari rekaman setelah login.

## Belum diketahui (perlu rekaman setelah login)

- Alamat login dosen/admin/TU: sama dengan `/krs/` atau terpisah?
- Balasan `cek_oke.php` saat berhasil dan gagal.
- Daftar menu dan alamat tiap halaman (KRS, KHS, transkrip, jadwal, biodata).
- Bentuk data: tabel HTML, JSON, atau PDF.
- Lama sesi bertahan dan perilaku logout.

## Catatan untuk IT kampus

Cookie sesi tanpa `Secure`/`HttpOnly`/`SameSite` dan form login tanpa token
CSRF adalah hal yang lazim diperbaiki; layak disampaikan saat memberi tahu
soal uji coba.

## Tambahan 16 Desember 2026 — sisi fakultas/admin

Dari halaman login publik dan satu tangkapan layar pemilik (belum dari
penelusuran halaman demi halaman).

| Hal | Temuan |
|---|---|
| Login fakultas | `/krs/fakultas/login.php`, form `POST ../cek_oke.php` (berkas yang sama dengan mahasiswa), isian `user` dan `pass`, tanpa captcha, tanpa token |
| Setelah login | `/krs/fakultas/menu_utama.php` |
| Sesi habis | Dialihkan ke `login.php` dengan pesan "Sesi login anda telah habis" |
| Cookie | `PHPSESSID` terbaca dari JavaScript halaman (tanpa `HttpOnly`) |
| Tampilan | Tema lama (bukan AdminLTE 3 seperti login mahasiswa), menu di sisi kiri |

Menu akun fakultas:

- **Mahasiswa:** Status Mahasiswa, Rekapitulasi KRS, Kartu Hasil Studi,
  Transkrip Akademik, Reset Password Mahasiswa
- **Pengelolaan:** Pindah Kelas, Cetak Bukti Input, Cetak Absen Harian,
  Cetak Absen & Nilai UAS, List Penawaran Mata Kuliah, Cetak Seluruh Mhs,
  Input Asesmen RPL, Setting Pendaftaran BBTHA, Input Nilai,
  Dosen Pengampu Mata Kuliah/Kelas PDDIKTI
- **Yudisium & Lulusan:** Daftar Peserta, Transkrip Lulusan
- **Konfigurasi:** Informasi Prodi, Ganti Password, Logout

Belum dipetakan: alamat dan bentuk data tiap menu, dan apakah ada login dosen
terpisah dari akun fakultas. Perlu sesi login di Chrome PC yang tersambung ke
Claude (login di tablet tidak terbawa).
