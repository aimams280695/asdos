import type { JenisSidang } from "./domain.ts";

/** Satu-satunya sumber nama tab dan judul kolom spreadsheet sistem. */
export const SKEMA = {
  salinan_skripsi: [
    "baris_sumber", "nim", "nama", "prodi", "judul", "status", "cap_waktu", "tanggal_sidang",
    "pukul", "tempat", "semester", "penguji_1", "penguji_2", "pembimbing_1", "pembimbing_2",
  ],
  salinan_proposal: [
    "baris_sumber", "nim", "nama", "prodi", "judul", "status", "cap_waktu", "tanggal_seminar",
    "pukul", "tempat", "semester", "tahun_akademik", "penguji_1", "penguji_2", "pembimbing",
  ],
  salinan_pkl: [
    "baris_sumber", "nim", "nama", "prodi", "judul", "status", "tanggal_daftar", "tanggal_sidang",
    "hari_sidang", "jam_sidang", "tempat", "semester", "penguji", "pembimbing",
  ],
  dosen: ["id", "nidn", "nama_resmi", "alias", "prodi", "jabatan", "peran", "berkas_ttd", "aktif"],
  sidang: [
    "id", "jenis", "nim", "nama", "prodi", "judul", "tanggal", "jam_mulai", "jam_selesai",
    "tempat", "semester", "status_tu", "baris_sumber",
  ],
  penilai_sidang: ["id_sidang", "peran", "id_dosen", "nama_tertulis"],
  nilai: [
    "id_sidang", "id_dosen", "peran", "isi_tata_tulis", "sikap_penampilan", "penyampaian",
    "penguasaan_materi", "nilai_penilai", "status", "waktu_simpan", "waktu_konfirmasi",
  ],
  nilai_akhir: [
    "id_sidang", "jumlah_penilai", "rerata", "huruf", "hasil", "terkunci", "waktu_kunci",
  ],
  log_perubahan: [
    "waktu", "oleh", "id_sidang", "id_dosen", "kolom", "nilai_lama", "nilai_baru", "alasan",
  ],
  dokumen: ["kode_verifikasi", "id_sidang", "jenis_dokumen", "sidik_berkas", "waktu_terbit"],
  sinkron_galat: ["waktu", "sumber", "baris", "nim", "kolom", "nilai", "alasan", "tingkat"],
  sinkron_log: ["waktu", "sumber", "status", "baris_disalin", "sidang", "galat", "peringatan"],
} as const;

export type NamaTab = keyof typeof SKEMA;

export const TAB_SALINAN: Record<JenisSidang, NamaTab> = {
  skripsi: "salinan_skripsi",
  proposal: "salinan_proposal",
  pkl: "salinan_pkl",
};

/**
 * Tab yang boleh ditulis sinkronisasi. Tab lain (nilai, nilai_akhir,
 * log_perubahan, dokumen, dosen) tidak pernah disentuhnya.
 */
export const TAB_MILIK_SINKRON: ReadonlySet<NamaTab> = new Set<NamaTab>([
  "salinan_skripsi", "salinan_proposal", "salinan_pkl",
  "sidang", "penilai_sidang", "sinkron_galat", "sinkron_log",
]);
