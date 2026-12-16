import type { Dosen, Galat, JenisSidang, Penilai, Sidang } from "../domain.ts";

export interface CatatanSinkron {
  waktu: string;
  sumber: JenisSidang;
  status: "berhasil" | "gagal";
  barisDisalin: number;
  sidang: number;
  galat: number;
  peringatan: number;
}

/**
 * Semua akses data sistem lewat antarmuka ini. Implementasi sekarang Google
 * Sheets; saat pindah ke PostgreSQL cukup menulis implementasi baru.
 */
export interface Repository {
  bacaDosen(): Promise<Dosen[]>;
  /** Mengganti salinan, sidang, dan penilai untuk SATU jenis sidang. */
  gantiHasilSinkron(
    jenis: JenisSidang,
    salinan: string[][],
    sidang: Sidang[],
    penilai: Penilai[],
  ): Promise<void>;
  /** Mengganti daftar galat untuk satu jenis sidang. */
  gantiGalat(jenis: JenisSidang, waktu: string, galat: Galat[]): Promise<void>;
  catatSinkron(catatan: CatatanSinkron): Promise<void>;
}

/** Sumber hanya-baca: spreadsheet TU. Sengaja tidak punya operasi tulis. */
export interface SumberTU {
  baca(jenis: JenisSidang, tab: string): Promise<unknown[][]>;
}
