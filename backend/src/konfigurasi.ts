import { existsSync, readFileSync } from "node:fs";

/** Membaca .env sederhana (KUNCI=nilai) bila ada; variabel lingkungan menang. */
export function muatEnv(berkas = ".env") {
  if (!existsSync(berkas)) return;
  for (const baris of readFileSync(berkas, "utf8").split(/\r?\n/)) {
    const m = baris.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]!] === undefined) process.env[m[1]!] = m[2]!;
  }
}

export function wajib(nama: string): string {
  const v = process.env[nama];
  if (!v) throw new Error(`variabel ${nama} belum diisi (lihat .env.contoh)`);
  return v;
}
