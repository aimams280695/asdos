/** Rapikan spasi (termasuk spasi tak-putus dan baris baru) dan pangkas ujungnya. */
export function rapikan(nilai: unknown): string {
  return String(nilai ?? "").replace(/[\s ]+/g, " ").trim();
}
