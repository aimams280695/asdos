import assert from "node:assert/strict";
import { test } from "node:test";
import type { JenisSidang } from "../src/domain.ts";
import { LembarMemori, RepositoryLembar } from "../src/repo/lembar.ts";
import type { SumberTU } from "../src/repo/repository.ts";
import { sinkron } from "../src/sinkron/jalankan.ts";
import { SKEMA, TAB_MILIK_SINKRON } from "../src/skema.ts";
import { baris, DOSEN, JUDUL_PKL, JUDUL_PROPOSAL, JUDUL_SKRIPSI } from "./bahan.ts";

// Mahasiswa di bawah ini rekaan; pola isinya meniru spreadsheet TU.
const skripsi = (): string[][] => [
  JUDUL_SKRIPSI,
  baris(JUDUL_SKRIPSI, {
    "Nomor Induk Mahasiswa (NIM)": "20.52.000001", "Cap waktu": "04/12/2026 10:31:43",
    "Sudah Sidang": "Diterima Berkas", "Nama Lengkap": "Mahasiswa Satu",
    "Hari, Tanggal Sidang": "Jumat, 11 Desember 2026", Semester: "Ganjil", Pukul: "08.00 – 09.30",
    Tempat: "R.Sidang (Dosen)", "Penguji 1": "Ir. Achmad Imam S., M.Ling",
    "Penguji 2": "Dr. Ir. Diharyo, MT", "Program Studi": "Teknik Lingkungan",
    "Judul Skripsi": "Judul A", "Pembimbing 1": "Dr. Ir. Sari Marlina, M.Si",
    "Pembimbing 2": "Ir. Dr. Diharyo, MT", "Status Pembayaran": "Sudah Bayar",
    "Bukti Pembayaran (Cek Siakad Mahasiswa)": "https://drive.google.com/open?id=RAHASIA",
  }),
  baris(JUDUL_SKRIPSI, { // prodi lain: tidak boleh ikut tersalin
    "Nomor Induk Mahasiswa (NIM)": "20.51.000002", "Cap waktu": "05/12/2026 10:00:00",
    "Nama Lengkap": "Mahasiswa Sipil", "Program Studi": "Teknik Sipil",
    "Hari, Tanggal Sidang": "Jumat, 11 Desember 2026", Pukul: "10.00 - 11.00",
    "Penguji 1": "Ir. Amelia Faradila, MT",
  }),
  [],
  baris(JUDUL_SKRIPSI, { // jam terbalik, dosen tak dikenal, hari salah
    "Nomor Induk Mahasiswa (NIM)": "2052000003", "Cap waktu": "06/12/2026 9:05:01",
    "Nama Lengkap": "Mahasiswa Tiga", "Program Studi": "Teknik Lingkungan",
    "Hari, Tanggal Sidang": "Sabtu, 11 Desember 2026", Pukul: "09.00 - 08.00",
    "Penguji 1": "Dosen Tamu, MT", "Pembimbing 1": "Ir. Rudy Yoga Lesmana, M.Si",
  }),
  baris(JUDUL_SKRIPSI, { // baru mendaftar, belum dijadwalkan: bukan galat
    "Nomor Induk Mahasiswa (NIM)": "20.52.000004", "Cap waktu": "07/12/2026 9:05:01",
    "Nama Lengkap": "Mahasiswa Empat", "Program Studi": "Teknik Lingkungan",
    "Pembimbing 1": "Ir. Achmad Imam Santoso, M. Ling",
  }),
  baris(JUDUL_SKRIPSI, { // NIM rusak
    "Nomor Induk Mahasiswa (NIM)": "20.52.00", "Nama Lengkap": "Mahasiswa Lima",
    "Program Studi": "Teknik Lingkungan",
  }),
];

const proposal = (): string[][] => [
  JUDUL_PROPOSAL,
  baris(JUDUL_PROPOSAL, { // pembimbing dan judul ada di set isian ke-2
    NIM: "23.52.000010", "Nama ": "Mahasiswa Sepuluh", "Cap waktu": "01/12/2026 8:00:00",
    "Status Proposal": "Diterima", "1": "Gusti Iqbal Tawaqal, MT", "2": "Dr. Ir. Diharyo, MT",
    "Hari, Tanggal Seminar": "Kamis, 10 Desember 2026", Pukul: "08.00 – 08.30",
    Tempat: "Kelas A (Ruang 1)", "Program Studi": "Teknik Lingkungan", "Tahun Akademik": "2026/2027",
    "Dosen Pembimbing Proposal": "Ir. Rudy Yoga Lesmana, M.Si", "Judul Proposal": "Judul P",
  }, { "Dosen Pembimbing Proposal": 2, "Judul Proposal": 2 }),
];

const pkl = (): string[][] => [
  ["Data Pendaftar Sidang PKL di FTI"], ["Warna Merah Hijau dan Biru Jangan Diubah"],
  ["Teknik Sipil / Teknik Lingkungan"], ["Ilmu Komputer"],
  JUDUL_PKL,
  baris(JUDUL_PKL, {
    Status: "Sudah Sidang", "Tanggal Sidang": "07 November 2024", "Hari Sidang": "Kamis",
    "Jam Sidang": "08.00 - 09.00", "Tempat Sidang": "R. Sidang Lt. 4", Semester: "Ganjil",
    Penguji: "Achmad Imam S, M.Ling", "Tanggal Daftr": "20/10/2024", Nama: "MAHASISWA PKL",
    NIM: "22.52.000020", Prodi: "Teknik Lingkungan", "Judul Laporan": "Judul PKL",
    "Dosen Pembimbing": "Dhymas Sulistyono P., M.Ling",
  }),
];

class SumberTiruan implements SumberTU {
  data: Record<JenisSidang, () => string[][]> = { skripsi, proposal, pkl };
  async baca(jenis: JenisSidang) {
    return this.data[jenis]();
  }
}

async function siapkan() {
  const lembar = new LembarMemori();
  lembar.tab.set("dosen", [
    [...SKEMA.dosen],
    ...DOSEN.map((d) => [d.id, "", d.namaResmi, "", d.prodi, "", "dosen", "", "ya"]),
  ]);
  lembar.tab.set("nilai", [[...SKEMA.nilai], ["SKR-2052000001-20261204103143", "D012", "penguji_1", "80", "80", "80", "80", "80", "draf", "", ""]]);
  return { lembar, repo: new RepositoryLembar(lembar), sumber: new SumberTiruan() };
}
const opsi = { prodi: ["Teknik Lingkungan"], sekarang: () => new Date("2026-12-16T00:00:00Z") };
const objek = (b: string[][]) => b.slice(1).map((r) => Object.fromEntries(b[0]!.map((j, i) => [j, r[i]])));

test("sinkron: data baku, penilai, dan galat", async () => {
  const { lembar, repo, sumber } = await siapkan();
  const c = await sinkron(sumber, repo, opsi);
  assert.deepEqual(c.map((x) => x.status), ["berhasil", "berhasil", "berhasil"]);

  const sidang = objek(await lembar.baca("sidang"));
  assert.deepEqual(sidang.map((s) => s.id), [
    "SKR-2052000001-20261204103143", "SKR-2052000003-20261206090501",
    "SKR-2052000004-20261207090501", "PRO-2352000010-20261201080000", "PKL-2252000020-20241020",
  ]);
  assert.deepEqual(
    [sidang[0]!.tanggal, sidang[0]!.jam_mulai, sidang[0]!.jam_selesai],
    ["2026-12-11", "08:00", "09:30"],
  );
  assert.deepEqual([sidang[1]!.nim, sidang[1]!.tanggal, sidang[1]!.jam_mulai], ["20.52.000003", "2026-12-11", ""]);
  assert.equal(sidang[2]!.tanggal, ""); // belum dijadwalkan
  assert.equal(sidang[3]!.judul, "Judul P");

  const penilai = objek(await lembar.baca("penilai_sidang"));
  const milik = (id: string) => penilai.filter((p) => p.id_sidang === id).map((p) => `${p.peran}=${p.id_dosen}`);
  assert.deepEqual(milik("SKR-2052000001-20261204103143"), [
    "penguji_1=D012", "penguji_2=D016", "pembimbing_1=D010", "pembimbing_2=D016",
  ]);
  assert.deepEqual(milik("SKR-2052000003-20261206090501"), ["penguji_1=", "pembimbing_1=D011"]);
  assert.deepEqual(milik("PRO-2352000010-20261201080000"), ["pembimbing_1=D011", "penguji_1=D015", "penguji_2=D016"]);
  assert.deepEqual(milik("PKL-2252000020-20241020"), ["pembimbing_1=D019", "penguji_1=D012"]);

  const galat = objek(await lembar.baca("sinkron_galat")).map((g) => `${g.sumber}:${g.baris}:${g.kolom}:${g.tingkat}`);
  assert.deepEqual(galat.sort(), [
    "skripsi:2:pembimbing_2:peringatan", // dosen sama di dua peran
    "skripsi:5:jam:galat", "skripsi:5:penguji_1:galat", "skripsi:5:tanggal:peringatan",
    "skripsi:7:nim:galat",
  ].sort());
});

test("sinkron: prodi lain dan kolom pribadi tidak ikut tersalin", async () => {
  const { lembar, repo, sumber } = await siapkan();
  await sinkron(sumber, repo, opsi);
  const semua = JSON.stringify([...lembar.tab.values()]);
  assert.ok(!semua.includes("Mahasiswa Sipil"));
  assert.ok(!semua.includes("RAHASIA"));
  assert.ok(!semua.includes("Sudah Bayar"));
  assert.equal((await lembar.baca("salinan_skripsi")).length, 1 + 4);
});

test("sinkron: hanya menulis tab miliknya; nilai tidak tersentuh", async () => {
  const { lembar, repo, sumber } = await siapkan();
  const nilaiAwal = JSON.stringify(await lembar.baca("nilai"));
  await sinkron(sumber, repo, opsi);
  await sinkron(sumber, repo, opsi);
  for (const t of lembar.riwayatTulis) assert.ok(TAB_MILIK_SINKRON.has(t), t);
  assert.equal(JSON.stringify(await lembar.baca("nilai")), nilaiAwal);
  assert.ok(!TAB_MILIK_SINKRON.has("nilai") && !TAB_MILIK_SINKRON.has("dosen"));
});

test("sinkron: dijalankan ulang hasilnya sama; ID tidak berubah walau baris digeser", async () => {
  const { lembar, repo, sumber } = await siapkan();
  await sinkron(sumber, repo, opsi);
  const a = JSON.stringify(await lembar.baca("sidang"));
  await sinkron(sumber, repo, opsi);
  assert.equal(JSON.stringify(await lembar.baca("sidang")), a);

  const asli = skripsi();
  sumber.data.skripsi = () => [asli[0]!, asli[6]!, asli[5]!, asli[4]!, asli[1]!];
  await sinkron(sumber, repo, opsi);
  const id = objek(await lembar.baca("sidang")).filter((s) => s.jenis === "skripsi").map((s) => s.id).sort();
  assert.deepEqual(id, ["SKR-2052000001-20261204103143", "SKR-2052000003-20261206090501", "SKR-2052000004-20261207090501"]);
});

test("sinkron: struktur TU berubah → jenis itu dihentikan, data lama dan jenis lain aman", async () => {
  const { lembar, repo, sumber } = await siapkan();
  await sinkron(sumber, repo, opsi);
  const lama = JSON.stringify(objek(await lembar.baca("sidang")).filter((s) => s.jenis === "skripsi"));

  sumber.data.skripsi = () => skripsi().map((b, i) => (i === 0 ? b.map((j) => (j === "Pukul" ? "Jam" : j)) : b));
  const c = await sinkron(sumber, repo, opsi);
  assert.deepEqual(c.map((x) => x.status), ["gagal", "berhasil", "berhasil"]);
  assert.equal(JSON.stringify(objek(await lembar.baca("sidang")).filter((s) => s.jenis === "skripsi")), lama);
  const g = objek(await lembar.baca("sinkron_galat")).filter((x) => x.sumber === "skripsi");
  assert.equal(g.length, 1);
  assert.match(g[0]!.alasan!, /kolom "Pukul" tidak ditemukan/);
  assert.equal((await lembar.baca("sinkron_log")).length, 1 + 6);
});
