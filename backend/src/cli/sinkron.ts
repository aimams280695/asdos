import { muatEnv, wajib } from "../konfigurasi.ts";
import { KlienSheets, LembarGoogle, SumberGoogle } from "../repo/google.ts";
import { RepositoryLembar } from "../repo/lembar.ts";
import { sinkron } from "../sinkron/jalankan.ts";

muatEnv();
const klien = new KlienSheets(wajib("GOOGLE_APPLICATION_CREDENTIALS"));
const sumber = new SumberGoogle(klien, {
  skripsi: wajib("ID_SPREADSHEET_SKRIPSI"),
  proposal: wajib("ID_SPREADSHEET_PROPOSAL"),
  pkl: wajib("ID_SPREADSHEET_PKL"),
});
const repo = new RepositoryLembar(new LembarGoogle(klien, wajib("ID_SPREADSHEET_SISTEM")));
const prodi = wajib("PRODI").split(";").map((s) => s.trim()).filter(Boolean);

const hasil = await sinkron(sumber, repo, { prodi });
console.table(hasil);
if (hasil.some((h) => h.status === "gagal")) process.exitCode = 1;
