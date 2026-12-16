import { muatEnv, wajib } from "../konfigurasi.ts";
import { KlienSheets, LembarGoogle } from "../repo/google.ts";

muatEnv();
const lembar = new LembarGoogle(
  new KlienSheets(wajib("GOOGLE_APPLICATION_CREDENTIALS")),
  wajib("ID_SPREADSHEET_SISTEM"),
);
const baru = await lembar.siapkan();
console.log(baru.length ? `Tab dibuat: ${baru.join(", ")}` : "Semua tab sudah ada.");
