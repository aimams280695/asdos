import type { JenisSidang, Peran } from "../domain.ts";
import type { Kolom } from "./tabel.ts";

/** Cara membaca satu spreadsheet TU. Hanya kolom yang dibutuhkan yang diambil. */
export interface DefinisiSumber {
  jenis: JenisSidang;
  awalanId: string;
  tab: string;
  barisJudul: number;
  kolom: Kolom[];
  /** kunci kolom → peran penilai */
  penilai: [kunci: string, peran: Peran][];
  /** kunci kolom, berurutan sesuai SKEMA tab salinan (setelah baris_sumber). */
  salinan: string[];
  /** Kolom pengganti bila kolom utama kosong (form bercabang per prodi). */
  cadangan?: Record<string, string[]>;
}

export const SUMBER: Record<JenisSidang, DefinisiSumber> = {
  skripsi: {
    jenis: "skripsi",
    awalanId: "SKR",
    tab: "Data ", // nama tab aslinya memang berspasi di akhir
    barisJudul: 1,
    kolom: [
      { kunci: "nim", judul: "Nomor Induk Mahasiswa (NIM)" },
      { kunci: "nama", judul: "Nama Lengkap" },
      { kunci: "prodi", judul: "Program Studi" },
      { kunci: "judul", judul: "Judul Skripsi" },
      { kunci: "status", judul: "Sudah Sidang" },
      { kunci: "cap_waktu", judul: "Cap waktu" },
      { kunci: "tanggal", judul: "Hari, Tanggal Sidang" },
      { kunci: "jam", judul: "Pukul" },
      { kunci: "tempat", judul: "Tempat" },
      { kunci: "semester", judul: "Semester" },
      { kunci: "penguji_1", judul: "Penguji 1" },
      { kunci: "penguji_2", judul: "Penguji 2" },
      { kunci: "pembimbing_1", judul: "Pembimbing 1" },
      { kunci: "pembimbing_2", judul: "Pembimbing 2" },
    ],
    penilai: [
      ["penguji_1", "penguji_1"], ["penguji_2", "penguji_2"],
      ["pembimbing_1", "pembimbing_1"], ["pembimbing_2", "pembimbing_2"],
    ],
    salinan: [
      "nim", "nama", "prodi", "judul", "status", "cap_waktu", "tanggal", "jam", "tempat",
      "semester", "penguji_1", "penguji_2", "pembimbing_1", "pembimbing_2",
    ],
  },
  proposal: {
    jenis: "proposal",
    awalanId: "PRO",
    tab: "Pendaftaran Proposal",
    barisJudul: 1,
    kolom: [
      { kunci: "nim", judul: "NIM" },
      { kunci: "nama", judul: "Nama" },
      { kunci: "prodi", judul: "Program Studi" },
      { kunci: "status", judul: "Status Proposal" },
      { kunci: "cap_waktu", judul: "Cap waktu" },
      { kunci: "tanggal", judul: "Hari, Tanggal Seminar" },
      { kunci: "jam", judul: "Pukul" },
      { kunci: "tempat", judul: "Tempat" },
      { kunci: "semester", judul: "Semester" },
      { kunci: "tahun_akademik", judul: "Tahun Akademik" },
      { kunci: "penguji_1", judul: "1" },
      { kunci: "penguji_2", judul: "2" },
      // Isian form berulang tiga kali (satu set per cabang prodi).
      { kunci: "judul", judul: "Judul Proposal" },
      { kunci: "judul_b", judul: "Judul Proposal", ke: 2, opsional: true },
      { kunci: "judul_c", judul: "Judul Proposal", ke: 3, opsional: true },
      { kunci: "pembimbing_1", judul: "Dosen Pembimbing Proposal" },
      { kunci: "pembimbing_b", judul: "Dosen Pembimbing Proposal", ke: 2, opsional: true },
      { kunci: "pembimbing_c", judul: "Dosen Pembimbing Proposal", ke: 3, opsional: true },
    ],
    cadangan: {
      judul: ["judul_b", "judul_c"],
      pembimbing_1: ["pembimbing_b", "pembimbing_c"],
    },
    penilai: [
      ["pembimbing_1", "pembimbing_1"], ["penguji_1", "penguji_1"], ["penguji_2", "penguji_2"],
    ],
    salinan: [
      "nim", "nama", "prodi", "judul", "status", "cap_waktu", "tanggal", "jam", "tempat",
      "semester", "tahun_akademik", "penguji_1", "penguji_2", "pembimbing_1",
    ],
  },
  pkl: {
    jenis: "pkl",
    awalanId: "PKL",
    tab: "Pendaftar Sidang PKL",
    barisJudul: 5,
    kolom: [
      { kunci: "nim", judul: "NIM" },
      { kunci: "nama", judul: "Nama" },
      { kunci: "prodi", judul: "Prodi" },
      { kunci: "judul", judul: "Judul Laporan" },
      { kunci: "status", judul: "Status" },
      { kunci: "cap_waktu", judul: "Tanggal Daftr" },
      { kunci: "tanggal", judul: "Tanggal Sidang" },
      { kunci: "hari", judul: "Hari Sidang" },
      { kunci: "jam", judul: "Jam Sidang" },
      { kunci: "tempat", judul: "Tempat Sidang" },
      { kunci: "semester", judul: "Semester" },
      { kunci: "penguji_1", judul: "Penguji" },
      { kunci: "penguji_b", judul: "Penguji", ke: 2, opsional: true },
      { kunci: "pembimbing_1", judul: "Dosen Pembimbing" },
    ],
    cadangan: { penguji_1: ["penguji_b"] },
    penilai: [["pembimbing_1", "pembimbing_1"], ["penguji_1", "penguji_1"]],
    salinan: [
      "nim", "nama", "prodi", "judul", "status", "cap_waktu", "tanggal", "hari", "jam",
      "tempat", "semester", "penguji_1", "pembimbing_1",
    ],
  },
};
