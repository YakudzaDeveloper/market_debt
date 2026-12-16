/** Telefonni yagona ko'rinishga keltiradi: 998901234567 */
export function normPhone(p: string | null | undefined): string | null {
  if (!p) return null;
  let d = String(p).replace(/\D/g, "");
  if (d.length === 9) d = "998" + d;
  if (d.length < 9) return null;
  return d;
}
export function fmtPhone(p: string | null | undefined): string {
  const d = normPhone(p);
  if (!d) return p || "";
  if (d.length === 12 && d.startsWith("998"))
    return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10, 12)}`;
  return "+" + d;
}
