# Template Dokumen TU (AutoCrat) dan Pemakaiannya di Sistem

Diperiksa 16 Desember 2026, hanya-baca: tab tersembunyi
"DO NOT DELETE - AutoCrat Job Settings" di tiga spreadsheet TU dan tiga
template berita acara. Tidak ada yang diubah.

## Job AutoCrat yang ada

Semua job dijalankan manual, menghasilkan Google Docs (bukan PDF), satu berkas
per baris, disimpan ke folder Drive akun fakultas.

| Spreadsheet | Job | Dipakai sistem? |
|---|---|---|
| Skripsi | Surat Undangan Sidang Skripsi | Tidak (tetap di TU) |
| Skripsi | **BA Sidang Skripsi** | **Ya** |
| Proposal | BA TS & TP (Sipil, Pertambangan) | Nanti, saat fakultas |
| Proposal | **BA Proposal TL** | **Ya** |
| Proposal | SK DosPem 2 | Tidak |
| Proposal | Surat Undangan Seminar Proposal | Tidak |
| PKL | Cetak Surat PKL (otomatis saat form masuk, kirim email) | Tidak |
| PKL | Cetak SK Dekan PKL | Tidak |
| PKL | Surat Nilai PKL | Tidak |
| PKL | **BA SIDANG PKL** | **Ya** |

Tidak ada job maupun template **DPNA**. Contoh DPNA resmi masih diperlukan.

## Tiga template yang dipakai

| Template | ID Google Docs | Isi |
|---|---|---|
| "Tamplate BA Sidang Skripsi" | `1ix_TJyBMtGuAl1IvHIcDyRIFEC5wHCBOBiBdasXJfX8` | 4 lembar penilaian (Ketua, Sekretaris, Anggota I, Anggota II), kartu revisi, berita acara (2 rangkap) |
| "Tamplate Proposal TL" | `1VjGNdoQWlT87moAGyDVFleAlINs6zzgsmZMuARnQ6XM` | 3 lembar penilaian, lembar revisi, berita acara |
| "Template BA PKL" | `1l9LpaVX82So93Sg56Gc61_8zB6qmGf_SJppLWa1_qnM` | 2 lembar penilaian (Penguji I, II), lembar revisi, berita acara |

Yang sekarang diisi AutoCrat hanya identitas: nama, NIM, prodi, judul/lokasi,
hari-tanggal, nama dosen. **Semua ini masih ditulis tangan:** nilai tiap
komponen, total, rerata, nilai akhir dan huruf, lulus/tidak, hari-tanggal-jam-
tempat di kalimat pembuka berita acara, NIDN, tanda tangan, tanggal penetapan.

Peran di dokumen:

| Jenis | Urutan penilai di berita acara |
|---|---|
| Skripsi | I Ketua = Penguji 1, II Sekretaris = Penguji 2, III Anggota I = Pembimbing 1, IV Anggota II = Pembimbing 2; rerata dibagi 4 |
| Proposal | 1 Pembimbing, 2 Pembahas I = Penguji 1, 3 Pembahas II = Penguji 2; rerata dibagi 3 |
| PKL | Penguji I = **Pembimbing**, Penguji II = Penguji; rerata dibagi 2 |

## Cara sistem memakainya

Template TU **tidak diubah**, supaya AutoCrat TU tetap jalan selama uji coba.
Sistem memakai **salinan** ketiga template di folder milik sistem, lalu di
salinan itu ditambahkan penanda untuk bagian yang sekarang ditulis tangan:

- nilai per penilai per komponen, nilai (A)×(B), total;
- rekap berita acara: nilai tiap penilai, rerata, nilai akhir, huruf;
- hasil (Lulus/Tidak Lulus; untuk proposal empat pilihan kesimpulan);
- hari, tanggal, bulan, tahun, tempat, jam mulai-selesai di kalimat pembuka;
- NIDN tiap penilai, tempat tanda tangan tiap penilai, kode QR;
- nama Dekan (sekarang tertulis tetap di template; dijadikan konfigurasi).

Alurnya tetap seperti rencana: salin template → isi penanda → tempel tanda
tangan dosen yang sudah mengonfirmasi → tambah QR → ekspor PDF.

## Kekeliruan di template yang perlu diputuskan

1. **Lembar Revisi Proposal salah isi.** Baris "Judul Proposal" terisi program
   studi, dan baris "Hari/Tanggal Seminar" (tertulis dua kali) terisi judul.
   Di salinan sistem akan dibetulkan; template TU sebaiknya dibetulkan TU.
2. **Lembar penilaian proposal dan PKL tidak mencantumkan nama dosen**
   (hanya titik-titik). Di salinan sistem diisi nama dan NIDN penilainya.
3. **Berita acara skripsi dicetak dua rangkap** dalam satu berkas. Perlu
   dipastikan apakah PDF sistem juga harus dua rangkap.
4. Skala huruf di BA PKL menulis "C-" untuk 55–59,99, sedangkan skripsi dan
   proposal menulis "C". Sistem memakai "C" kecuali diputuskan lain.
5. Nama penanda tidak seragam antar-template (`NIM`/`Nim`, `DosPem`/`DosePem`).
   Tidak masalah: salinan sistem memakai penanda sendiri yang seragam.

## Catatan keamanan untuk TU

Ketiga spreadsheet TU berstatus **"Siapa saja yang memiliki link dapat
melihat"**, tanpa perlu login. Isinya mencakup nomor WA, email, dan tautan bukti
pembayaran mahasiswa seluruh fakultas. Sebaiknya dibatasi ke orang tertentu.
Dampaknya ke sistem: service account (dan akun yang dipakai memeriksa) harus
ditambahkan sebagai Viewer secara eksplisit sebelum akses link dicabut.
