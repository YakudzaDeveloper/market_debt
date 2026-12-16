// Barcha sanalar Asia/Tashkent (UTC+5, yozgi vaqt yo'q) bo'yicha.
const OFFSET_MS = 5 * 3600 * 1000;

export function nowTashkent(): Date {
  return new Date(Date.now() + OFFSET_MS);
}
/** YYYY-MM-DD (Toshkent bo'yicha bugun) */
export function todayStr(): string {
  return nowTashkent().toISOString().slice(0, 10);
}
export function tashkentHour(): number {
  return nowTashkent().getUTCHours();
}
export function addDays(d: string, n: number): string {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export function addMonths(d: string, n: number): string {
  const x = new Date(d + "T00:00:00Z");
  const day = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + n);
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(day, last));
  return x.toISOString().slice(0, 10);
}
/** b - a kunlarda */
export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}
export function toDateStr(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) return new Date(v.getTime() + OFFSET_MS).toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}
/** 16.12.2026 */
export function fmtDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const s = d instanceof Date ? toDateStr(d) : String(d).slice(0, 10);
  const [y, m, dd] = s.split("-");
  return `${dd}.${m}.${y}`;
}
export function fmtDateTime(d: string | Date | null | undefined): string {
  if (!d) return "";
  const x = new Date(new Date(d as string).getTime() + OFFSET_MS);
  const s = x.toISOString();
  return `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)} ${s.slice(11, 16)}`;
}
