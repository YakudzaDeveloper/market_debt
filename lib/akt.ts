import { sql } from "./db";
import { t } from "./i18n";
import { fmtMoney, groupNum } from "./money";
import { fmtDate, toDateStr, todayStr } from "./dates";
import { fmtPhone } from "./phone";
import { PDFDocument, rgb, PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "fs";
import path from "path";

export type AktRow = { date: string; kind: "debt" | "payment"; text: string; debit: number; credit: number; balance: number };
export type AktSection = { currency: string; rows: AktRow[]; debit: number; credit: number; balance: number };

export async function aktData(shopId: number, customerId: number, lang: string) {
  const [c] = await sql`select c.*, s.name as shop_name, s.phone as shop_phone, s.address as shop_address from customers c join shops s on s.id=c.shop_id where c.id=${customerId} and c.shop_id=${shopId}`;
  if (!c) return null;
  const debts = await sql`select d.id, d.currency, d.amount, d.given_at, d.items, d.note, d.confirm_status,
      (select string_agg(to_char(due_date,'DD.MM.YYYY'), ', ' order by seq) from installments where debt_id=d.id) as dues
    from debts d where d.customer_id=${customerId} and d.shop_id=${shopId} and d.deleted_at is null`;
  const pays = await sql`select id, currency, amount, paid_at, method, note from payments where customer_id=${customerId} and shop_id=${shopId} and deleted_at is null`;
  const events: { at: number; date: string; currency: string; kind: "debt" | "payment"; text: string; amount: number }[] = [];
  for (const d of debts) {
    let text = t(lang, "akt.debt") + " · " + t(lang, "akt.due") + ": " + d.dues;
    if (Array.isArray(d.items) && d.items.length) text += " · " + d.items.map((i: any) => `${i.name} ×${i.qty}`).join(", ");
    else if (d.note) text += " · " + d.note;
    if (d.confirm_status === "confirmed") text += " ✓";
    events.push({ at: new Date(d.given_at).getTime(), date: toDateStr(d.given_at), currency: d.currency, kind: "debt", text, amount: Number(d.amount) });
  }
  for (const p of pays) {
    events.push({ at: new Date(p.paid_at).getTime(), date: toDateStr(p.paid_at), currency: p.currency, kind: "payment", text: t(lang, "akt.payment") + " · " + t(lang, "method." + p.method) + (p.note ? " · " + p.note : ""), amount: Number(p.amount) });
  }
  events.sort((a, b) => a.at - b.at);
  const sections: AktSection[] = [];
  for (const cur of ["UZS", "USD"]) {
    const ev = events.filter((e) => e.currency === cur);
    if (!ev.length) continue;
    let bal = 0, deb = 0, cre = 0;
    const rows: AktRow[] = ev.map((e) => {
      const debit = e.kind === "debt" ? e.amount : 0;
      const credit = e.kind === "payment" ? e.amount : 0;
      bal += debit - credit;
      deb += debit;
      cre += credit;
      return { date: e.date, kind: e.kind, text: e.text, debit, credit, balance: Math.round(bal * 100) / 100 };
    });
    sections.push({ currency: cur, rows, debit: deb, credit: cre, balance: Math.round(bal * 100) / 100 });
  }
  return {
    shop: { name: c.shop_name, phone: c.shop_phone ? fmtPhone(c.shop_phone) : "", address: c.shop_address || "" },
    customer: { name: c.name, phone: c.phone ? fmtPhone(c.phone) : "", village: c.village || "", landmark: c.landmark || "" },
    date: todayStr(),
    sections,
  };
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (font.widthOfTextAtSize(test, size) > width && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

export async function aktPdf(data: NonNullable<Awaited<ReturnType<typeof aktData>>>, lang: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const dir = path.join(process.cwd(), "fonts");
  const font = await pdf.embedFont(fs.readFileSync(path.join(dir, "DejaVuSans.ttf")), { subset: true });
  const bold = await pdf.embedFont(fs.readFileSync(path.join(dir, "DejaVuSans-Bold.ttf")), { subset: true });
  const W = 595, H = 842, M = 36;
  let page = pdf.addPage([W, H]);
  let y = H - M;
  const ink = rgb(0.1, 0.1, 0.1), mute = rgb(0.4, 0.4, 0.4), line = rgb(0.8, 0.8, 0.8);
  const text = (s: string, x: number, yy: number, size = 9, f = font, color = ink) => page.drawText(s, { x, y: yy, size, font: f, color });
  const right = (s: string, xr: number, yy: number, size = 9, f = font) => text(s, xr - f.widthOfTextAtSize(s, size), yy, size, f);

  text(t(lang, "akt.title"), M, y - 14, 16, bold);
  y -= 34;
  text(`${t(lang, "akt.shop")}: ${data.shop.name}${data.shop.phone ? "  ·  " + data.shop.phone : ""}`, M, y, 10, bold);
  y -= 15;
  text(`${t(lang, "akt.customer")}: ${data.customer.name}${data.customer.phone ? "  ·  " + data.customer.phone : ""}`, M, y, 10, bold);
  y -= 13;
  const addr = [data.customer.village, data.customer.landmark].filter(Boolean).join(", ");
  if (addr) { text(addr, M, y, 9, font, mute); y -= 13; }
  text(`${t(lang, "akt.date")}: ${fmtDate(data.date)}`, M, y, 9, font, mute);
  y -= 22;

  const cols = { date: M, text: M + 62, debit: W - M - 170, credit: W - M - 85, bal: W - M };
  const textW = cols.debit - 70 - cols.text;
  const newPage = () => { page = pdf.addPage([W, H]); y = H - M; header(); };
  const header = () => {
    page.drawRectangle({ x: M - 4, y: y - 5, width: W - 2 * M + 8, height: 18, color: rgb(0.94, 0.95, 0.97) });
    text(t(lang, "akt.col_date"), cols.date, y, 8.5, bold);
    text(t(lang, "akt.col_op"), cols.text, y, 8.5, bold);
    right(t(lang, "akt.col_debit"), cols.debit, y, 8.5, bold);
    right(t(lang, "akt.col_credit"), cols.credit, y, 8.5, bold);
    right(t(lang, "akt.col_balance"), cols.bal, y, 8.5, bold);
    y -= 18;
  };
  for (const sec of data.sections) {
    if (y < 120) newPage();
    text(sec.currency === "USD" ? "USD ($)" : t(lang, "akt.uzs"), M, y, 11, bold);
    y -= 18;
    header();
    const num = (n: number) => (n ? (sec.currency === "USD" ? groupNum(n, 2) : groupNum(n)) : "");
    for (const r of sec.rows) {
      const lines = wrap(r.text, font, 8.5, textW);
      const h = 12 * lines.length + 4;
      if (y - h < 80) newPage();
      text(fmtDate(r.date), cols.date, y, 8.5);
      lines.forEach((l, i) => text(l, cols.text, y - i * 12, 8.5));
      right(num(r.debit), cols.debit, y, 8.5);
      right(num(r.credit), cols.credit, y, 8.5);
      right(num(r.balance), cols.bal, y, 8.5, bold);
      y -= h;
      page.drawLine({ start: { x: M - 4, y: y + 8 }, end: { x: W - M + 4, y: y + 8 }, thickness: 0.4, color: line });
    }
    y -= 4;
    text(t(lang, "akt.total"), cols.text, y, 9.5, bold);
    right(num(sec.debit), cols.debit, y, 9.5, bold);
    right(num(sec.credit), cols.credit, y, 9.5, bold);
    right(num(sec.balance), cols.bal, y, 9.5, bold);
    y -= 18;
    text(t(lang, "akt.final", { amount: fmtMoney(sec.balance, sec.currency, lang) }), M, y, 11, bold);
    y -= 28;
  }
  if (!data.sections.length) { text(t(lang, "akt.empty"), M, y, 10); y -= 20; }
  if (y < 90) newPage();
  y -= 20;
  text(t(lang, "akt.shop") + ": ____________________", M, y, 10);
  text(t(lang, "akt.customer") + ": ____________________", W / 2 + 10, y, 10);
  text("Qarız dápteri", M, 20, 7, font, mute);
  return await pdf.save();
}
