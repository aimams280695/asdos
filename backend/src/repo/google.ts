import { createSign } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { JenisSidang } from "../domain.ts";
import { SKEMA, type NamaTab } from "../skema.ts";
import type { Lembar } from "./lembar.ts";
import type { SumberTU } from "./repository.ts";

const API = "https://sheets.googleapis.com/v4/spreadsheets";
const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url");
const a1 = (tab: string, rentang = "") =>
  encodeURIComponent(`'${tab.replace(/'/g, "''")}'${rentang ? `!${rentang}` : ""}`);

/** Klien Sheets API kecil dengan login service account (tanpa pustaka luar). */
export class KlienSheets {
  private token: { nilai: string; kedaluwarsa: number } | null = null;
  private readonly berkasKunci: string;
  constructor(berkasKunci: string) {
    this.berkasKunci = berkasKunci;
  }

  private async akses(): Promise<string> {
    if (this.token && this.token.kedaluwarsa > Date.now() + 60_000) return this.token.nilai;
    const kunci = JSON.parse(await readFile(this.berkasKunci, "utf8")) as {
      client_email: string; private_key: string; token_uri: string;
    };
    const kini = Math.floor(Date.now() / 1000);
    const kepala = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const isi = b64(JSON.stringify({
      iss: kunci.client_email, aud: kunci.token_uri, iat: kini, exp: kini + 3600,
      scope: "https://www.googleapis.com/auth/spreadsheets",
    }));
    const ttd = createSign("RSA-SHA256").update(`${kepala}.${isi}`).sign(kunci.private_key);
    const r = await fetch(kunci.token_uri, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${kepala}.${isi}.${b64(ttd)}`,
      }),
    });
    if (!r.ok) throw new Error(`login service account gagal (HTTP ${r.status})`);
    const j = (await r.json()) as { access_token: string; expires_in: number };
    this.token = { nilai: j.access_token, kedaluwarsa: Date.now() + j.expires_in * 1000 };
    return j.access_token;
  }

  async panggil<T>(metode: string, jalur: string, badan?: unknown): Promise<T> {
    const r = await fetch(`${API}/${jalur}`, {
      method: metode,
      headers: { authorization: `Bearer ${await this.akses()}`, "content-type": "application/json" },
      body: badan === undefined ? undefined : JSON.stringify(badan),
    });
    if (!r.ok) {
      throw new Error(`Sheets API ${metode} ${jalur.split("?")[0]} gagal (HTTP ${r.status}): ${(await r.text()).slice(0, 300)}`);
    }
    return (await r.json()) as T;
  }

  async nilai(id: string, tab: string): Promise<string[][]> {
    const j = await this.panggil<{ values?: string[][] }>("GET", `${id}/values/${a1(tab)}`);
    return j.values ?? [];
  }
}

/** Tiga spreadsheet TU. Hanya ada operasi baca. */
export class SumberGoogle implements SumberTU {
  private readonly klien: KlienSheets;
  private readonly id: Record<JenisSidang, string>;
  constructor(klien: KlienSheets, id: Record<JenisSidang, string>) {
    this.klien = klien;
    this.id = id;
  }
  baca(jenis: JenisSidang, tab: string) {
    return this.klien.nilai(this.id[jenis], tab);
  }
}

/** Spreadsheet sistem. */
export class LembarGoogle implements Lembar {
  private readonly klien: KlienSheets;
  private readonly id: string;
  constructor(klien: KlienSheets, id: string) {
    this.klien = klien;
    this.id = id;
  }

  baca(tab: NamaTab) {
    return this.klien.nilai(this.id, tab);
  }

  async tulisUlang(tab: NamaTab, baris: string[][]) {
    await this.klien.panggil("POST", `${this.id}/values/${a1(tab)}:clear`, {});
    await this.klien.panggil("PUT", `${this.id}/values/${a1(tab, "A1")}?valueInputOption=RAW`, { values: baris });
  }

  async tambah(tab: NamaTab, baris: string[][]) {
    await this.klien.panggil(
      "POST",
      `${this.id}/values/${a1(tab, "A1")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { values: baris },
    );
  }

  /** Membuat tab yang belum ada dan mengisi baris judulnya. Tab yang sudah ada tidak diubah. */
  async siapkan(): Promise<NamaTab[]> {
    const meta = await this.klien.panggil<{ sheets: { properties: { title: string } }[] }>(
      "GET", `${this.id}?fields=sheets.properties.title`,
    );
    const ada = new Set(meta.sheets.map((s) => s.properties.title));
    const baru = (Object.keys(SKEMA) as NamaTab[]).filter((t) => !ada.has(t));
    if (baru.length) {
      await this.klien.panggil("POST", `${this.id}:batchUpdate`, {
        requests: baru.map((t) => ({
          addSheet: { properties: { title: t, gridProperties: { frozenRowCount: 1 } } },
        })),
      });
      for (const t of baru) await this.tulisUlang(t, [[...SKEMA[t]]]);
    }
    return baru;
  }
}
