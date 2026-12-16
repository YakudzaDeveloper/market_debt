import { NextRequest, NextResponse } from "next/server";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { t, normLang } from "@/lib/i18n";
import { toDateStr, todayStr } from "@/lib/dates";
import ExcelJS from "exceljs";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireShop(req, { perm: "reports" });
    const lang = normLang(ctx.user.lang);
    const today = todayStr();
    const wb = new ExcelJS.Workbook();
    wb.creator = "Qarız dápteri";
    const style = (ws: ExcelJS.Worksheet) => {
      ws.getRow(1).font = { bold: true };
      ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8F0FE" } };
      ws.views = [{ state: "frozen", ySplit: 1 }];
    };
    const money = "#,##0";

    const cust = await sql`
      select c.id, c.name, c.phone, c.village, c.landmark, c.note, c.credit_limit, coalesce(c.trust_manual,c.trust_auto) as trust,
        coalesce((select sum(i.amount-i.paid) from installments i join debts d on d.id=i.debt_id where d.customer_id=c.id and d.deleted_at is null and d.currency='UZS'),0) as uzs,
        coalesce((select sum(i.amount-i.paid) from installments i join debts d on d.id=i.debt_id where d.customer_id=c.id and d.deleted_at is null and d.currency='USD'),0) as usd,
        coalesce((select sum(i.amount-i.paid) from installments i join debts d on d.id=i.debt_id where d.customer_id=c.id and d.deleted_at is null and d.currency='UZS' and i.due_date < ${today}::date),0) as overdue
      from customers c where c.shop_id=${ctx.shop.id} and c.deleted_at is null order by c.name`;
    const ws1 = wb.addWorksheet(t(lang, "nav.customers"));
    ws1.columns = [
      { header: "ID", key: "id", width: 7 },
      { header: t(lang, "f.name"), key: "name", width: 28 },
      { header: t(lang, "f.phone"), key: "phone", width: 16 },
      { header: t(lang, "f.village"), key: "village", width: 18 },
      { header: t(lang, "f.landmark"), key: "landmark", width: 22 },
      { header: t(lang, "f.limit"), key: "credit_limit", width: 14, style: { numFmt: money } },
      { header: t(lang, "trust.title"), key: "trust", width: 10 },
      { header: t(lang, "x.debt_uzs"), key: "uzs", width: 16, style: { numFmt: money } },
      { header: t(lang, "x.overdue"), key: "overdue", width: 16, style: { numFmt: money } },
      { header: "USD", key: "usd", width: 10 },
      { header: t(lang, "f.note"), key: "note", width: 30 },
    ];
    for (const r of cust) ws1.addRow({ ...r, trust: t(lang, "trust." + r.trust), credit_limit: r.credit_limit ? Number(r.credit_limit) : null });
    style(ws1);

    const debts = await sql`select d.id, d.given_at, c.name, d.currency, d.amount, d.note, d.confirm_status, coalesce(u.name,u.phone) as who,
        (select string_agg(to_char(due_date,'DD.MM.YYYY'), ', ' order by seq) from installments where debt_id=d.id) as dues,
        (select sum(amount - paid) from installments where debt_id=d.id) as rest
      from debts d join customers c on c.id=d.customer_id left join users u on u.id=d.created_by
      where d.shop_id=${ctx.shop.id} and d.deleted_at is null order by d.given_at desc`;
    const ws2 = wb.addWorksheet(t(lang, "x.debts"));
    ws2.columns = [
      { header: "ID", key: "id", width: 7 },
      { header: t(lang, "akt.col_date"), key: "date", width: 12 },
      { header: t(lang, "f.name"), key: "name", width: 26 },
      { header: t(lang, "f.amount"), key: "amount", width: 14, style: { numFmt: money } },
      { header: t(lang, "x.rest"), key: "rest", width: 14, style: { numFmt: money } },
      { header: t(lang, "f.currency"), key: "currency", width: 8 },
      { header: t(lang, "f.due"), key: "dues", width: 26 },
      { header: t(lang, "x.confirm"), key: "confirm", width: 14 },
      { header: t(lang, "x.who"), key: "who", width: 16 },
      { header: t(lang, "f.note"), key: "note", width: 30 },
    ];
    for (const r of debts) ws2.addRow({ ...r, date: toDateStr(r.given_at), amount: Number(r.amount), rest: Number(r.rest), confirm: t(lang, "confirm." + r.confirm_status) });
    style(ws2);

    const pays = await sql`select p.id, p.paid_at, c.name, p.currency, p.amount, p.method, p.note, coalesce(u.name,u.phone) as who
      from payments p join customers c on c.id=p.customer_id left join users u on u.id=p.created_by
      where p.shop_id=${ctx.shop.id} and p.deleted_at is null order by p.paid_at desc`;
    const ws3 = wb.addWorksheet(t(lang, "x.payments"));
    ws3.columns = [
      { header: "ID", key: "id", width: 7 },
      { header: t(lang, "akt.col_date"), key: "date", width: 12 },
      { header: t(lang, "f.name"), key: "name", width: 26 },
      { header: t(lang, "f.amount"), key: "amount", width: 14, style: { numFmt: money } },
      { header: t(lang, "f.currency"), key: "currency", width: 8 },
      { header: t(lang, "f.method"), key: "method", width: 14 },
      { header: t(lang, "x.who"), key: "who", width: 16 },
      { header: t(lang, "f.note"), key: "note", width: 30 },
    ];
    for (const r of pays) ws3.addRow({ ...r, date: toDateStr(r.paid_at), amount: Number(r.amount), method: t(lang, "method." + r.method) });
    style(ws3);

    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(buf as any, {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename="qarz-daftari-${today}.xlsx"`,
      },
    });
  } catch (e: any) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.code }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
