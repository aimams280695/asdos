import type { Dosen } from "../src/domain.ts";

const d = (id: string, namaResmi: string, prodi: string): Dosen => ({
  id, nidn: "", namaResmi, alias: [], prodi, aktif: true,
});

/** Sama dengan isi awal tab `dosen` di spreadsheet sistem. */
export const DOSEN: Dosen[] = [
  d("D001", "Dr. Ir. Rida Respati, MT", "Teknik Sipil"),
  d("D002", "Ir. Noviyanthy Handayani, MT., IPM", "Teknik Sipil"),
  d("D003", "Ir. Norseta Ajie Saputra, MT", "Teknik Sipil"),
  d("D004", "Ir. Nirwana Puspasari, MT", "Teknik Sipil"),
  d("D005", "Ridho Saleh Silaban, MT", "Teknik Sipil"),
  d("D006", "Ir. Hendra Putra Jaya, MT", "Teknik Sipil"),
  d("D007", "Ir. Reza Zulfikar Akbar, M.Sc", "Teknik Sipil"),
  d("D008", "Ir. Amelia Faradila, MT", "Teknik Sipil"),
  d("D009", "Ir. Rizkan Maulidi Ansyari, MT., IPM", "Teknik Sipil"),
  d("D010", "Dr. Ir. Sari Marlina, M.Si", "Teknik Lingkungan"),
  d("D011", "Ir. Rudy Yoga Lesmana, M.Si", "Teknik Lingkungan"),
  d("D012", "Ir. Achmad Imam Santoso, M.Ling", "Teknik Lingkungan"),
  d("D013", "Ir. Ryco Prawira Purba, MT", "Teknik Lingkungan"),
  d("D014", "Novrianti, MT", "Teknik Lingkungan"),
  d("D015", "Gusti Iqbal Tawaqal, MT", "Teknik Pertambangan"),
  d("D016", "Dr. Ir. Diharyo, MT", "Teknik Lingkungan"),
  d("D017", "Hernanda Basyir, MT", "Teknik Pertambangan"),
  d("D018", "Ir. Beny Wiranata, MT", "Teknik Pertambangan"),
  d("D019", "Dhymas Sulistyono P., M.Ling", "Teknik Lingkungan"),
];

/** Susun baris sesuai judul kolom; kolom tak disebut dikosongkan. */
export function baris(judul: string[], isi: Record<string, string>, ke: Record<string, number> = {}): string[] {
  const hitung = new Map<string, number>();
  return judul.map((j) => {
    const n = (hitung.get(j) ?? 0) + 1;
    hitung.set(j, n);
    return n === (ke[j] ?? 1) ? isi[j] ?? "" : "";
  });
}

export const JUDUL_SKRIPSI = [
  "Nomor Induk Mahasiswa (NIM)", "Cap waktu", "Sudah Sidang", "Status Pembayaran", "Nama Lengkap",
  "Surat Undangan", "Tanggal Surat Hijriah", "Tanggal Surat Undangan Sidang", "Tahun",
  "Hari, Tanggal Sidang", "Semester", "Pukul", "Tempat", "Penguji 1", "Penguji 2",
  "Nomor Induk Mahasiswa (NIM)", "Formulir Pendaftaran Sidang Skripsi (Diunduh Disini)",
  "Lembar Pengesahan Telah di Ajukan ke Sidang Skripsi", "Bukti Pembayaran (Cek Siakad Mahasiswa)",
  "Program Studi", "Bukti Submit Jurnal", "Judul Skripsi", "Pembimbing 1", "Pembimbing 2",
];

export const JUDUL_PROPOSAL = [
  "#REF!", "Cap waktu", "Status Proposal", "Status Pembayaran", "Nama ", "NIM", "1", "2",
  "Hari, Tanggal Seminar", "Pukul", "Tempat", "Program Studi", "Program Studi Huruf Besar",
  "Semester", "Tahun Akademik", "Tanggal Usulan Prodi", "Tanggal SK", "Tahun", "SK DosPem 2",
  "Tanggal Surat Undngan", "Tanggal Hijriah Surat Undangan",
  "Kelompok Bidang Keahlian", "Semester", "Dosen Pembimbing Proposal", "Formulir Pendaftaran",
  "Kartu Menonton Seminar", "Bukti Pembayaran", "Judul Proposal",
  "Kelompok Bidang Keahlian", "Semester", "Dosen Pembimbing Proposal", "Formulir Pendaftaran",
  "Kartu Menonton Seminar", "Bukti Pembayaran", "Judul Proposal",
  "Kelompok Bidang Keahlian", "Semester", "Dosen Pembimbing Proposal", "Formulir Pendaftaran",
  "Kartu Menonton Seminar", "Bukti Pembayaran", "Judul Proposal", "Bukti Turnitin",
];

export const JUDUL_PKL = [
  "Status", "Tanggal Sidang", "Hari Sidang", "Jam Sidang", "Tempat Sidang", "Semester", "Penguji",
  "Tanggal Daftr", "Nama", "NIM", "Prodi", "Judul Laporan", "Dosen Pembimbing",
  "Bukti Verifikasi LPP", "Bukti Selesai PKL", "Nilai Lapangan", "Kartu Menonton Seminar PKL",
  "Formulir Pendaftaran Sidang PKL", "Lokasi dan Pekerjaan PKL", "Lokasi dan Pekerjaan PKL", "Penguji",
];
