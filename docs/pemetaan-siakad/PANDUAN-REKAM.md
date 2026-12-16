# Panduan Merekam SIAKAD untuk Pemetaan (tanpa membagikan password)

Tujuan: memetakan alur login, menu, halaman data, struktur URL, dan format data
SIAKAD dari dua sisi akun (dosen/admin/TU dan mahasiswa), tanpa password
dikirim ke siapa pun.

## Yang direkam per akun
Lakukan sekali dengan akun dosen/TU, sekali dengan akun mahasiswa uji coba
(mahasiswa yang sudah setuju, sebaiknya tertulis).

1. Buka Chrome/Edge di laptop, tekan F12, buka tab **Network**.
2. Centang **Preserve log** dan **Disable cache**.
3. Buka halaman login SIAKAD, lalu login seperti biasa.
4. Klik setiap menu satu per satu: biodata, KRS, KHS (pilih 2 semester berbeda),
   transkrip, jadwal kuliah, presensi, daftar mahasiswa bimbingan/perwalian
   (dosen), input nilai (dosen; cukup buka, jangan simpan), unduh/cetak PDF
   jika ada.
5. Klik kanan di daftar request, pilih **Save all as HAR with content**.
   Beri nama `dosen.har` / `mahasiswa.har`.
6. **Logout** dari SIAKAD (agar sesi yang terekam di file langsung tidak berlaku).
7. Bersihkan file dengan skrip di bawah, lalu kirim hasil yang `*-bersih.har`.

Tambahan yang sangat membantu: screenshot tiap menu (boleh nama/NIM disamarkan)
dan satu contoh PDF (KHS/transkrip) jika SIAKAD menyediakannya.

## Membersihkan HAR

    python3 tools/bersihkan_har.py dosen.har dosen-bersih.har

Skrip menghapus nilai password, cookie, header Authorization, dan token
sesi/CSRF, tetapi tetap menyimpan nama field-nya (yang dibutuhkan untuk
pemetaan). Isi halaman (nama, NIM, nilai) tetap ada: kirim hanya lewat saluran
pribadi, dan hapus setelah pemetaan selesai.
