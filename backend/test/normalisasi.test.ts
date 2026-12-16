import assert from "node:assert/strict";
import { test } from "node:test";
import type { Dosen } from "../src/domain.ts";
import { IndukDosen, kunciNama } from "../src/normalisasi/dosen.ts";
import { uraiJam } from "../src/normalisasi/jam.ts";
import { uraiNim } from "../src/normalisasi/nim.ts";
import { kunciCapWaktu, uraiTanggal } from "../src/normalisasi/tanggal.ts";
import { DOSEN } from "./bahan.ts";

test("tanggal: bentuk yang dipakai TU", () => {
  assert.deepEqual(uraiTanggal("Jumat, 11 Desember 2026"), {
    ok: true, iso: "2026-12-11", hari: "Jumat", hariTertulis: "Jumat", hariCocok: true,
  });
  assert.equal((uraiTanggal("Rabu, 01 Juli 2026") as any).iso, "2026-07-01");
  assert.equal((uraiTanggal("4 Juli 2024") as any).iso, "2024-07-04");
  assert.equal((uraiTanggal("Kamis,\n10 Desember 2026") as any).iso, "2026-12-10");
  assert.equal((uraiTanggal("16/12/2021") as any).iso, "2021-12-16");
});

test("tanggal: hari tidak cocok ditandai, tanggal tetap dipakai", () => {
  const t = uraiTanggal("04 Januari 2024", "Jumat"); // sebenarnya Kamis
  assert.ok(t.ok && !t.hariCocok && t.hari === "Kamis" && t.hariTertulis === "Jumat");
  assert.ok((uraiTanggal("04 Januari 2024", "Kamis") as any).hariCocok);
  assert.ok((uraiTanggal("Jum'at, 11 Desember 2026") as any).hariCocok);
});

test("tanggal: yang rusak ditolak", () => {
  for (const s of ["", "Data Tidak ditemukan", "31 Februari 2026", "11 Desembar 2026", "besok"]) {
    assert.equal(uraiTanggal(s).ok, false, s);
  }
});

test("cap waktu → kunci", () => {
  assert.equal(kunciCapWaktu("22/01/2026 20:02:23"), "20260122200223");
  assert.equal(kunciCapWaktu("10/03/2026 8:36:43"), "20260310083643");
  assert.equal(kunciCapWaktu("16/12/2021"), "20211216");
  assert.equal(kunciCapWaktu(""), null);
});

test("jam", () => {
  assert.deepEqual(uraiJam("08.00 – 09.30"), { ok: true, mulai: "08:00", selesai: "09:30" });
  assert.deepEqual(uraiJam("08.00-08.45"), { ok: true, mulai: "08:00", selesai: "08:45" });
  assert.deepEqual(uraiJam("13:00 s/d 14:00 WIB"), { ok: true, mulai: "13:00", selesai: "14:00" });
  assert.deepEqual(uraiJam("7.30"), { ok: true, mulai: "07:30", selesai: null });
  assert.equal(uraiJam("09.00 - 08.00").ok, false); // kasus nyata: jam terbalik
  assert.equal(uraiJam("25.00 - 26.00").ok, false);
  assert.equal(uraiJam("pagi").ok, false);
});

test("NIM", () => {
  assert.deepEqual(uraiNim(" 23.52.028471 "), { ok: true, nim: "23.52.028471" });
  assert.deepEqual(uraiNim("2352028471"), { ok: true, nim: "23.52.028471" });
  assert.equal(uraiNim("23.52.0284").ok, false);
  assert.equal(uraiNim("").ok, false);
});

test("nama dosen: gelar dibuang", () => {
  assert.equal(kunciNama("Ir. Noviyanthy Handayani, MT., IPM"), "noviyanthy handayani");
  assert.equal(kunciNama("Noviyanthy Handayani ST., MT"), "noviyanthy handayani");
  assert.equal(kunciNama("Ir. Dr. Diharyo, MT"), "diharyo");
  assert.equal(kunciNama("Dr. Diharyo, ST., MT"), "diharyo");
  assert.equal(kunciNama("Ika Safitri W.,M.Eng(Adv)., PhD"), "ika safitri w");
  assert.equal(kunciNama("M. Haris Qamaruzzaman, M.Kom"), "m haris qamaruzzaman");
  assert.equal(kunciNama("Rudy Yoga Lesmana M.Si"), "rudy yoga lesmana");
});

test("nama dosen: semua ejaan yang ditemukan di spreadsheet cocok ke satu ID", () => {
  const induk = new IndukDosen(DOSEN);
  const kasus: [string, string][] = [
    ["Ir. Achmad Imam S., M.Ling", "D012"],
    ["Ir. Achmad Imam Santoso, M. Ling", "D012"],
    ["Achmad Imam S, M.Ling", "D012"],
    ["Ir. Achmad Imam S, M.Ling", "D012"],
    ["Dr. Ir. Diharyo, MT", "D016"],
    ["Dr. Diharyo, ST., MT", "D016"],
    ["Ir. Dr. Diharyo, MT", "D016"],
    ["Dr. Ir. Rida Respati, MT", "D001"],
    ["Rida Respati, MT", "D001"],
    ["Noviyanthy H., MT", "D002"],
    ["Ir. Noviyanthy Handayani, MT", "D002"],
    ["Noviyanthy Handayani ST., MT", "D002"],
    ["Reza Zulfikar A.,M.Sc", "D007"],
    ["Reza Zulfikar A, M.Sc", "D007"],
    ["Rizkan Maulidi Ansyari", "D009"],
    ["Dhymas Sulistyono P, M.Ling", "D019"],
    ["Gusti Iqbal Tawaqal, MT", "D015"],
    ["Novrianti, MT", "D014"],
  ];
  for (const [nama, id] of kasus) {
    const h = induk.cocokkan(nama);
    assert.ok(h.ok, `${nama}: ${!h.ok && h.alasan}`);
    assert.equal(h.dosen.id, id, nama);
  }
});

test("nama dosen: tidak dikenal, salah ketik, dan ambigu tidak ditebak", () => {
  const induk = new IndukDosen(DOSEN);
  assert.equal(induk.cocokkan("Sutami, M.Kom").ok, false);
  assert.equal(induk.cocokkan("Noviyanti Handayani, MT").ok, false); // salah ketik → perlu alias
  assert.equal(induk.cocokkan("Achmad, M.Ling").ok, false); // satu kata saja tidak cukup
  assert.equal(induk.cocokkan("").ok, false);
  const kembar: Dosen[] = [
    { id: "X1", nidn: "", namaResmi: "Ahmad Fauzi Rahman", alias: [], prodi: "", aktif: true },
    { id: "X2", nidn: "", namaResmi: "Ahmad Fauzi Ridwan", alias: [], prodi: "", aktif: true },
  ];
  const h = new IndukDosen(kembar).cocokkan("Ahmad Fauzi R., MT");
  assert.ok(!h.ok && /lebih dari satu/.test(h.alasan));
});

test("nama dosen: alias dari tabel induk dipakai", () => {
  const d = DOSEN.map((x) => (x.id === "D002" ? { ...x, alias: ["Noviyanti Handayani"] } : x));
  const h = new IndukDosen(d).cocokkan("Ir. Noviyanti Handayani, MT");
  assert.ok(h.ok && h.dosen.id === "D002");
});
