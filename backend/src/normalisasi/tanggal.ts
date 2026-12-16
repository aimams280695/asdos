import { rapikan } from "./teks.ts";

const BULAN: Record<string, number> = {
  januari: 1, jan: 1, februari: 2, pebruari: 2, feb: 2, maret: 3, mar: 3,
  april: 4, apr: 4, mei: 5, juni: 6, jun: 6, juli: 7, jul: 7,
  agustus: 8, agu: 8, agt: 8, september: 9, sept: 9, sep: 9,
  oktober: 10, okt: 10, november: 11, nopember: 11, nov: 11,
  desember: 12, des: 12,
};
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function bakukanHari(teks: string): string | null {
  const t = teks.toLowerCase().replace(/[^a-z]/g, "");
  if (t === "ahad") return "Minggu";
  if (t === "jumat" || t === "jumaat") return "Jumat";
  return HARI.find((h) => h.toLowerCase() === t) ?? null;
}

export type HasilTanggal =
  | { ok: true; iso: string; hari: string; hariTertulis: string | null; hariCocok: boolean }
  | { ok: false; alasan: string };

/**
 * Mengurai tanggal teks bebas dari spreadsheet TU, mis.
 * "Jumat, 11 Desember 2026", "04 Januari 2024", "16/12/2021".
 * `hariTerpisah` dipakai bila nama hari ada di kolom lain (tab PKL).
 */
export function uraiTanggal(teks: unknown, hariTerpisah?: unknown): HasilTanggal {
  const t = rapikan(teks);
  if (!t) return { ok: false, alasan: "tanggal kosong" };

  let tgl: number, bln: number, thn: number;
  const a = t.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  const b = t.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (a) {
    const namaBulan = BULAN[a[2]!.toLowerCase()];
    if (!namaBulan) return { ok: false, alasan: `nama bulan tidak dikenal: "${a[2]}"` };
    [tgl, bln, thn] = [Number(a[1]), namaBulan, Number(a[3])];
  } else if (b) {
    [tgl, bln, thn] = [Number(b[1]), Number(b[2]), Number(b[3])];
  } else {
    return { ok: false, alasan: "format tanggal tidak dikenal" };
  }

  const d = new Date(Date.UTC(thn, bln - 1, tgl));
  if (d.getUTCFullYear() !== thn || d.getUTCMonth() !== bln - 1 || d.getUTCDate() !== tgl) {
    return { ok: false, alasan: "tanggal tidak ada di kalender" };
  }
  const iso = d.toISOString().slice(0, 10);
  const hari = HARI[d.getUTCDay()]!;

  const awalan = t.match(/^([A-Za-z']+)\s*,/);
  const hariTertulis =
    bakukanHari(rapikan(hariTerpisah)) ?? (awalan ? bakukanHari(awalan[1]!) : null);
  return { ok: true, iso, hari, hariTertulis, hariCocok: !hariTertulis || hariTertulis === hari };
}

/** Cap waktu Google Form ("22/01/2026 20:02:23" atau "16/12/2021") → "20260122200223". */
export function kunciCapWaktu(teks: unknown): string | null {
  const m = rapikan(teks).match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}):(\d{2}))?$/,
  );
  if (!m) return null;
  const p = (s: string | undefined) => (s ?? "0").padStart(2, "0");
  const jam = m[4] ? p(m[4]) + p(m[5]) + p(m[6]) : "";
  return m[3]! + p(m[2]) + p(m[1]) + jam;
}
