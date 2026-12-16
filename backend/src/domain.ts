export type JenisSidang = "skripsi" | "proposal" | "pkl";
export const SEMUA_JENIS: JenisSidang[] = ["skripsi", "proposal", "pkl"];

export type Peran = "pembimbing_1" | "pembimbing_2" | "penguji_1" | "penguji_2";

export interface Dosen {
  id: string;
  nidn: string;
  namaResmi: string;
  /** Ejaan lain yang tidak tertangkap pencocokan otomatis. */
  alias: string[];
  prodi: string;
  aktif: boolean;
}

export interface Sidang {
  id: string;
  jenis: JenisSidang;
  nim: string;
  nama: string;
  prodi: string;
  judul: string;
  /** YYYY-MM-DD; kosong bila belum dijadwalkan atau gagal diurai. */
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  tempat: string;
  semester: string;
  statusTu: string;
  barisSumber: number;
}

export interface Penilai {
  idSidang: string;
  peran: Peran;
  /** Kosong bila nama tidak cocok dengan tabel induk dosen. */
  idDosen: string;
  namaTertulis: string;
}

export interface Galat {
  sumber: JenisSidang;
  baris: number;
  nim: string;
  kolom: string;
  nilai: string;
  alasan: string;
  tingkat: "galat" | "peringatan";
}
