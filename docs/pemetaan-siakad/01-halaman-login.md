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
