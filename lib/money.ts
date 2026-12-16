export type Currency = "UZS" | "USD";

/** 1250000 -> "1 250 000" */
export function groupNum(n: number, decimals = 0): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const fixed = abs.toFixed(decimals);
  const [i, f] = fixed.split(".");
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return (neg ? "−" : "") + g + (f && Number(f) ? "." + f : "");
}

export function currencyLabel(cur: string, lang: string): string {
  if (cur === "USD") return "$";
  return ({ kaa: "swm", uz: "so'm", ru: "сум", en: "UZS" } as Record<string, string>)[lang] || "so'm";
}

export function fmtMoney(n: number, cur: string = "UZS", lang = "kaa"): string {
  if (cur === "USD") return "$" + groupNum(n, 2);
  return groupNum(Math.round(n)) + " " + currencyLabel(cur, lang);
}

/** "1 250 000" -> 1250000 */
export function parseNum(s: string | number | null | undefined): number {
  if (typeof s === "number") return s;
  if (!s) return 0;
  const clean = String(s).replace(/[^\d.,]/g, "").replace(",", ".");
  const n = Number(clean);
  return isFinite(n) ? n : 0;
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}
