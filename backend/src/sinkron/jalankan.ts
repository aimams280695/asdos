import { SEMUA_JENIS, type JenisSidang } from "../domain.ts";
import { IndukDosen } from "../normalisasi/dosen.ts";
import type { CatatanSinkron, Repository, SumberTU } from "../repo/repository.ts";
import { normalkan } from "./normalkan.ts";
import { SUMBER } from "./sumber.ts";

/**
 * Satu putaran sinkronisasi satu arah TU → sistem. Tiap jenis sidang berdiri
 * sendiri: bila satu spreadsheet gagal dibaca atau strukturnya berubah, data
 * lama jenis itu dibiarkan dan jenis lain tetap diperbarui.
 */
export async function sinkron(
  sumber: SumberTU,
  repo: Repository,
  opsi: { prodi: string[]; jenis?: JenisSidang[]; sekarang?: () => Date },
): Promise<CatatanSinkron[]> {
  const waktu = (opsi.sekarang?.() ?? new Date()).toISOString();
  const induk = new IndukDosen((await repo.bacaDosen()).filter((d) => d.aktif));
  const catatan: CatatanSinkron[] = [];

  for (const jenis of opsi.jenis ?? SEMUA_JENIS) {
    const def = SUMBER[jenis];
    let c: CatatanSinkron;
    try {
      const h = normalkan(def, await sumber.baca(jenis, def.tab), induk, opsi.prodi);
      await repo.gantiHasilSinkron(jenis, h.salinan, h.sidang, h.penilai);
      await repo.gantiGalat(jenis, waktu, h.galat);
      c = {
        waktu, sumber: jenis, status: "berhasil",
        barisDisalin: h.salinan.length, sidang: h.sidang.length,
        galat: h.galat.filter((g) => g.tingkat === "galat").length,
        peringatan: h.galat.filter((g) => g.tingkat === "peringatan").length,
      };
    } catch (e) {
      const alasan = e instanceof Error ? e.message : String(e);
      await repo.gantiGalat(jenis, waktu, [
        { sumber: jenis, baris: 0, nim: "", kolom: "", nilai: "", alasan: `sinkronisasi dihentikan: ${alasan}`, tingkat: "galat" },
      ]);
      c = { waktu, sumber: jenis, status: "gagal", barisDisalin: 0, sidang: 0, galat: 1, peringatan: 0 };
    }
    await repo.catatSinkron(c);
    catatan.push(c);
  }
  return catatan;
}
