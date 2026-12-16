import type { Dosen } from "../domain.ts";
import { rapikan } from "./teks.ts";

const GELAR_DEPAN = new Set(["prof", "dr", "ir", "drs", "dra", "h", "hj"]);
const GELAR_BELAKANG = new Set([
  "st", "mt", "msi", "msc", "mling", "mkom", "meng", "mpd", "spd", "skom", "ssi",
  "phd", "ipm", "ipu", "asean", "eng",
]);

/**
 * Nama tanpa gelar, huruf kecil, sebagai daftar kata.
 * "Ir. Noviyanthy Handayani, MT., IPM" → ["noviyanthy","handayani"]
 * "Noviyanthy H., MT"                  → ["noviyanthy","h"]
 */
export function kataNama(nama: unknown): string[] {
  let t = rapikan(nama).toLowerCase();
  t = t.split(",")[0]!; // gelar belakang lazimnya setelah koma pertama
  t = t.replace(/\b(?:ph\.\s?d|[sm]\.\s?(?:si|sc|t|kom|ling|eng|pd|hum|ag|p|h|m))\b\.?/g, " ");
  const kata = t.replace(/[^a-z' ]+/g, " ").split(" ").filter(Boolean);
  while (kata.length > 1 && GELAR_DEPAN.has(kata[0]!)) kata.shift();
  while (kata.length > 1 && GELAR_BELAKANG.has(kata.at(-1)!)) kata.pop();
  return kata;
}

export const kunciNama = (nama: unknown): string => kataNama(nama).join(" ");

/** Dua kata cocok bila sama, atau salah satunya inisial dari yang lain. */
function kataCocok(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length === 1) return b.startsWith(a);
  if (b.length === 1) return a.startsWith(b);
  return false;
}

function namaCocok(tertulis: string[], resmi: string[]): boolean {
  if (tertulis.length === 0 || tertulis.length > resmi.length) return false;
  if (tertulis[0] !== resmi[0]) return false; // kata pertama harus utuh dan sama
  if (!tertulis.every((k, i) => kataCocok(k, resmi[i]!))) return false;
  // Satu kata saja hanya sah bila nama resminya memang satu kata.
  return tertulis.length >= 2 || resmi.length === 1;
}

export type HasilCocok =
  | { ok: true; dosen: Dosen }
  | { ok: false; alasan: string };

/** Tabel induk dosen + pencocokan nama tertulis ke ID dosen. */
export class IndukDosen {
  private readonly persis = new Map<string, Dosen[]>();
  private readonly daftar: { dosen: Dosen; kata: string[] }[] = [];

  constructor(dosen: Dosen[]) {
    for (const d of dosen) {
      this.daftar.push({ dosen: d, kata: kataNama(d.namaResmi) });
      for (const nama of [d.namaResmi, ...d.alias]) {
        const k = kunciNama(nama);
        if (!k) continue;
        const ada = this.persis.get(k) ?? [];
        if (!ada.includes(d)) ada.push(d);
        this.persis.set(k, ada);
      }
    }
  }

  cocokkan(namaTertulis: unknown): HasilCocok {
    const kata = kataNama(namaTertulis);
    if (kata.length === 0) return { ok: false, alasan: "nama dosen kosong" };
    let calon = this.persis.get(kata.join(" ")) ?? [];
    if (calon.length === 0) {
      calon = this.daftar.filter((d) => namaCocok(kata, d.kata)).map((d) => d.dosen);
    }
    if (calon.length === 1) return { ok: true, dosen: calon[0]! };
    if (calon.length === 0) return { ok: false, alasan: "nama dosen tidak ada di tabel induk" };
    return {
      ok: false,
      alasan: `nama dosen cocok dengan lebih dari satu: ${calon.map((d) => d.id).join(", ")}`,
    };
  }
}
