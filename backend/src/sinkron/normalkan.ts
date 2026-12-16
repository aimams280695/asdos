import type { Galat, Penilai, Sidang } from "../domain.ts";
import type { IndukDosen } from "../normalisasi/dosen.ts";
import { uraiJam } from "../normalisasi/jam.ts";
import { uraiNim } from "../normalisasi/nim.ts";
import { kunciCapWaktu, uraiTanggal } from "../normalisasi/tanggal.ts";
import type { DefinisiSumber } from "./sumber.ts";
import { bacaTabel } from "./tabel.ts";

export interface HasilNormal {
  /** Baris tab salinan (tanpa judul): baris_sumber + kolom terpilih apa adanya. */
  salinan: string[][];
  sidang: Sidang[];
  penilai: Penilai[];
  galat: Galat[];
}

const TEKS_KOSONG = /^(data tidak ditemukan|#n\/a|#ref!|-)$/i;

/**
 * Mengubah isi satu tab TU menjadi data baku. Baris prodi lain dilewati
 * seluruhnya (tidak ikut disalin). Kesalahan per baris tidak menghentikan
 * proses: dicatat sebagai galat, dan bagian yang masih terbaca tetap dipakai.
 */
export function normalkan(
  def: DefinisiSumber,
  values: unknown[][],
  induk: IndukDosen,
  prodiIkut: string[],
): HasilNormal {
  const hasil: HasilNormal = { salinan: [], sidang: [], penilai: [], galat: [] };
  const prodiSet = new Set(prodiIkut.map((p) => p.toLowerCase()));
  const idTerpakai = new Set<string>();

  for (const b of bacaTabel(values, def.barisJudul, def.kolom)) {
    const v = b.nilai;
    for (const k of Object.keys(v)) if (TEKS_KOSONG.test(v[k]!)) v[k] = "";
    for (const [utama, lain] of Object.entries(def.cadangan ?? {})) {
      if (!v[utama]) v[utama] = lain.map((k) => v[k]!).find(Boolean) ?? "";
    }
    if (!prodiSet.has(v.prodi!.toLowerCase())) continue;

    const catat = (kolom: string, alasan: string, tingkat: Galat["tingkat"] = "galat") =>
      hasil.galat.push({
        sumber: def.jenis, baris: b.nomor, nim: v.nim!, kolom, nilai: v[kolom] ?? "", alasan, tingkat,
      });

    hasil.salinan.push([String(b.nomor), ...def.salinan.map((k) => v[k]!)]);

    const nim = uraiNim(v.nim);
    if (!nim.ok) {
      catat("nim", `${nim.alasan}; baris tidak dijadikan sidang`);
      continue;
    }

    let tanggal = "", jamMulai = "", jamSelesai = "";
    if (v.tanggal) {
      const t = uraiTanggal(v.tanggal, v.hari);
      if (!t.ok) catat("tanggal", t.alasan);
      else {
        tanggal = t.iso;
        if (!t.hariCocok) {
          catat("tanggal", `hari tertulis ${t.hariTertulis}, padahal tanggal itu hari ${t.hari}`, "peringatan");
        }
      }
    }
    if (v.jam) {
      const j = uraiJam(v.jam);
      if (!j.ok) catat("jam", j.alasan);
      else [jamMulai, jamSelesai] = [j.mulai, j.selesai ?? ""];
    }

    // ID tetap walau baris diurutkan ulang: jenis + NIM + cap waktu pendaftaran.
    const kunci = kunciCapWaktu(v.cap_waktu);
    if (!kunci) catat("cap_waktu", "cap waktu tidak terbaca; ID memakai nomor baris (bisa berubah bila baris digeser)", "peringatan");
    let id = `${def.awalanId}-${nim.nim.replace(/\./g, "")}-${kunci ?? `B${b.nomor}`}`;
    if (idTerpakai.has(id)) {
      catat("cap_waktu", "pendaftaran ganda (NIM dan cap waktu sama)", "peringatan");
      id += `-B${b.nomor}`;
    }
    idTerpakai.add(id);

    hasil.sidang.push({
      id, jenis: def.jenis, nim: nim.nim, nama: v.nama!, prodi: v.prodi!, judul: v.judul!,
      tanggal, jamMulai, jamSelesai, tempat: v.tempat!, semester: v.semester!,
      statusTu: v.status!, barisSumber: b.nomor,
    });

    const sudahAda = new Map<string, string>();
    for (const [kolom, peran] of def.penilai) {
      const nama = v[kolom]!;
      if (!nama) continue; // belum ditetapkan TU
      const c = induk.cocokkan(nama);
      if (!c.ok) catat(kolom, c.alasan);
      else if (sudahAda.has(c.dosen.id)) {
        catat(kolom, `dosen yang sama juga tercatat sebagai ${sudahAda.get(c.dosen.id)}`, "peringatan");
      }
      if (c.ok) sudahAda.set(c.dosen.id, peran);
      hasil.penilai.push({ idSidang: id, peran, idDosen: c.ok ? c.dosen.id : "", namaTertulis: nama });
    }
  }
  return hasil;
}
