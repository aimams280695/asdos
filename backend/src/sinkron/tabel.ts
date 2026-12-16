import { rapikan } from "../normalisasi/teks.ts";

export class StrukturBerubah extends Error {}

export interface Kolom {
  kunci: string;
  /** Judul kolom di spreadsheet TU (spasi dan huruf besar-kecil diabaikan). */
  judul: string;
  /** Kemunculan ke-berapa bila judul berulang (mulai 1). */
  ke?: number;
  opsional?: boolean;
}

export interface Baris {
  /** Nomor baris di spreadsheet sumber (mulai 1). */
  nomor: number;
  nilai: Record<string, string>;
}

const samakan = (s: unknown) => rapikan(s).toLowerCase();

/**
 * Membaca tabel berdasarkan NAMA kolom, bukan posisinya, supaya penambahan
 * atau pergeseran kolom oleh TU tidak membuat data salah baca. Bila kolom
 * wajib hilang, berhenti dengan StrukturBerubah.
 */
export function bacaTabel(values: unknown[][], barisJudul: number, kolom: Kolom[]): Baris[] {
  const judul = (values[barisJudul - 1] ?? []).map(samakan);
  const indeks = new Map<string, number>();
  for (const k of kolom) {
    let sisa = k.ke ?? 1;
    const i = judul.findIndex((j) => j === samakan(k.judul) && --sisa === 0);
    if (i >= 0) indeks.set(k.kunci, i);
    else if (!k.opsional) {
      throw new StrukturBerubah(
        `kolom "${k.judul}"${k.ke ? ` (ke-${k.ke})` : ""} tidak ditemukan di baris judul ${barisJudul}`,
      );
    }
  }
  const hasil: Baris[] = [];
  for (let r = barisJudul; r < values.length; r++) {
    const nilai: Record<string, string> = {};
    let berisi = false;
    for (const k of kolom) {
      const i = indeks.get(k.kunci);
      const v = i === undefined ? "" : rapikan(values[r]?.[i]);
      nilai[k.kunci] = v;
      if (v) berisi = true;
    }
    if (berisi) hasil.push({ nomor: r + 1, nilai });
  }
  return hasil;
}
