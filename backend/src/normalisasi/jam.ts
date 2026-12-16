import { rapikan } from "./teks.ts";

export type HasilJam =
  | { ok: true; mulai: string; selesai: string | null }
  | { ok: false; alasan: string };

function waktu(j: string, m: string): string | null {
  const jam = Number(j), menit = Number(m);
  if (jam > 23 || menit > 59) return null;
  return `${String(jam).padStart(2, "0")}:${m}`;
}

/** "08.00 – 09.30", "08.00-08.45", "13:00 s/d 14:00", "08.00" → jam baku 24 jam. */
export function uraiJam(teks: unknown): HasilJam {
  const t = rapikan(teks);
  if (!t) return { ok: false, alasan: "jam kosong" };
  const m = t.match(
    /^(\d{1,2})[.:](\d{2})(?:\s*(?:-|–|—|s\/d|sd|sampai)\s*(\d{1,2})[.:](\d{2}))?(?:\s*WIB)?$/i,
  );
  if (!m) return { ok: false, alasan: "format jam tidak dikenal" };
  const mulai = waktu(m[1]!, m[2]!);
  const selesai = m[3] ? waktu(m[3], m[4]!) : null;
  if (!mulai || (m[3] && !selesai)) return { ok: false, alasan: "jam di luar 00.00–23.59" };
  if (selesai && selesai <= mulai) {
    return { ok: false, alasan: "jam selesai tidak setelah jam mulai" };
  }
  return { ok: true, mulai, selesai };
}
