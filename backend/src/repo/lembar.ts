import type { Dosen, Galat, JenisSidang, Penilai, Sidang } from "../domain.ts";
import { SKEMA, TAB_MILIK_SINKRON, TAB_SALINAN, type NamaTab } from "../skema.ts";
import type { CatatanSinkron, Repository } from "./repository.ts";

/** Operasi mentah atas tab; diimplementasikan Google Sheets dan memori (uji). */
export interface Lembar {
  /** Semua baris termasuk baris judul. */
  baca(tab: NamaTab): Promise<string[][]>;
  /** Mengganti seluruh isi tab (baris judul + data). */
  tulisUlang(tab: NamaTab, baris: string[][]): Promise<void>;
  tambah(tab: NamaTab, baris: string[][]): Promise<void>;
}

export class LembarMemori implements Lembar {
  readonly tab = new Map<NamaTab, string[][]>();
  readonly riwayatTulis: NamaTab[] = [];
  async baca(tab: NamaTab) {
    return (this.tab.get(tab) ?? [[...SKEMA[tab]]]).map((b) => [...b]);
  }
  async tulisUlang(tab: NamaTab, baris: string[][]) {
    this.riwayatTulis.push(tab);
    this.tab.set(tab, baris.map((b) => [...b]));
  }
  async tambah(tab: NamaTab, baris: string[][]) {
    this.riwayatTulis.push(tab);
    this.tab.set(tab, [...(await this.baca(tab)), ...baris]);
  }
}

/** Repository di atas spreadsheet sistem. */
export class RepositoryLembar implements Repository {
  private readonly lembar: Lembar;
  constructor(lembar: Lembar) {
    this.lembar = lembar;
  }

  /** Baris data sebagai objek, dibaca berdasarkan nama kolom. */
  private async objek(tab: NamaTab): Promise<Record<string, string>[]> {
    const [judul = [], ...data] = await this.lembar.baca(tab);
    for (const k of SKEMA[tab]) {
      if (!judul.includes(k)) throw new Error(`tab ${tab}: kolom "${k}" tidak ada`);
    }
    return data
      .filter((b) => b.some((s) => String(s ?? "").trim()))
      .map((b) => Object.fromEntries(judul.map((j, i) => [j, String(b[i] ?? "").trim()])));
  }

  private async ganti(tab: NamaTab, data: string[][]) {
    if (!TAB_MILIK_SINKRON.has(tab)) {
      throw new Error(`sinkronisasi tidak boleh menulis tab ${tab}`);
    }
    await this.lembar.tulisUlang(tab, [[...SKEMA[tab]], ...data]);
  }

  /** Baris tab `tab` selain milik `jenis`, sesuai urutan kolom SKEMA. */
  private async selain(tab: NamaTab, jenis: JenisSidang, kolomJenis: (o: Record<string, string>) => string) {
    return (await this.objek(tab))
      .filter((o) => kolomJenis(o) !== jenis)
      .map((o) => SKEMA[tab].map((k) => o[k] ?? ""));
  }

  async bacaDosen(): Promise<Dosen[]> {
    return (await this.objek("dosen"))
      .filter((o) => o.id && o.nama_resmi)
      .map((o) => ({
        id: o.id!, nidn: o.nidn ?? "", namaResmi: o.nama_resmi!, prodi: o.prodi ?? "",
        alias: (o.alias ?? "").split(";").map((s) => s.trim()).filter(Boolean),
        aktif: !/^(tidak|false|0|n)$/i.test(o.aktif ?? ""),
      }));
  }

  async gantiHasilSinkron(jenis: JenisSidang, salinan: string[][], sidang: Sidang[], penilai: Penilai[]) {
    const jenisDariId = new Map(
      (await this.objek("sidang")).map((o) => [o.id!, o.jenis!] as const),
    );
    const sidangLain = await this.selain("sidang", jenis, (o) => o.jenis!);
    const penilaiLain = await this.selain("penilai_sidang", jenis, (o) => jenisDariId.get(o.id_sidang!) ?? "");
    await this.ganti(TAB_SALINAN[jenis], salinan);
    await this.ganti("sidang", [
      ...sidangLain,
      ...sidang.map((s) => [
        s.id, s.jenis, s.nim, s.nama, s.prodi, s.judul, s.tanggal, s.jamMulai, s.jamSelesai,
        s.tempat, s.semester, s.statusTu, String(s.barisSumber),
      ]),
    ]);
    await this.ganti("penilai_sidang", [
      ...penilaiLain,
      ...penilai.map((p) => [p.idSidang, p.peran, p.idDosen, p.namaTertulis]),
    ]);
  }

  async gantiGalat(jenis: JenisSidang, waktu: string, galat: Galat[]) {
    const lain = await this.selain("sinkron_galat", jenis, (o) => o.sumber!);
    await this.ganti("sinkron_galat", [
      ...lain,
      ...galat.map((g) => [waktu, g.sumber, String(g.baris), g.nim, g.kolom, g.nilai, g.alasan, g.tingkat]),
    ]);
  }

  async catatSinkron(c: CatatanSinkron) {
    await this.lembar.tambah("sinkron_log", [[
      c.waktu, c.sumber, c.status, String(c.barisDisalin), String(c.sidang),
      String(c.galat), String(c.peringatan),
    ]]);
  }
}
