import { rapikan } from "./teks.ts";

export type HasilNim = { ok: true; nim: string } | { ok: false; alasan: string };

/** NIM UMPR berbentuk "23.52.028471"; ditulis tanpa titik pun diterima. */
export function uraiNim(teks: unknown): HasilNim {
  const t = rapikan(teks).replace(/\s/g, "");
  if (!t) return { ok: false, alasan: "NIM kosong" };
  const angka = t.replace(/[.,]/g, "");
  if (!/^\d{10}$/.test(angka)) return { ok: false, alasan: "NIM bukan 10 angka" };
  return { ok: true, nim: `${angka.slice(0, 2)}.${angka.slice(2, 4)}.${angka.slice(4)}` };
}
