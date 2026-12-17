import { NextRequest } from "next/server";
import { route, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { todayStr, diffDays } from "@/lib/dates";

const D = /^\d{4}-\d{2}-\d{2}$/;
const TZ = "Asia/Tashkent";

/**
 * GET /api/stats?from=YYYY-MM-DD&to=YYYY-MM-DD  — davr bo'yicha yig'ma + kunma-kun qator (kun/hafta/oy/ixtiyoriy)
 * GET /api/stats?month=YYYY-MM                  — kalendar: har kunga to'lov muddati, qaytgan va berilgan pul
 * GET /api/stats?day=YYYY-MM-DD                 — bitta kun: kimdan to'lov kutiladi, kim to'ladi, kimga nasiya berildi
 */
export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { perm: "reports" });
  const shopId = ctx.shop.id;
  const u = new URL(req.url).searchParams;
  const today = todayStr();

  const day = u.get("day");
  if (day) {
    if (!D.test(day)) bad("bad_date");
    const due = await sql`
      select c.id, c.name, c.phone, d.currency, sum(i.amount - i.paid) as rest
      from installments i join debts d on d.id = i.debt_id join customers c on c.id = d.customer_id
      where d.shop_id = ${shopId} and d.deleted_at is null and c.deleted_at is null and i.paid < i.amount and i.due_date = ${day}::date
      group by c.id, c.name, c.phone, d.currency order by sum(i.amount - i.paid) desc limit 100`;
    const pays = await sql`
      select p.id, c.id as cid, c.name, p.currency, p.amount, p.method
      from payments p join customers c on c.id = p.customer_id
      where p.shop_id = ${shopId} and p.deleted_at is null and (p.paid_at at time zone ${TZ})::date = ${day}::date
      order by p.paid_at desc limit 100`;
    const debts = await sql`
      select d.id, c.id as cid, c.name, d.currency, d.amount
      from debts d join customers c on c.id = d.customer_id
      where d.shop_id = ${shopId} and d.deleted_at is null and (d.given_at at time zone ${TZ})::date = ${day}::date
      order by d.given_at desc limit 100`;
    return { day, due, pays, debts };
  }

  const month = u.get("month");
  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) bad("bad_month");
    const first = month + "-01";
    const rows = await sql`
      with days as (select g::date as d from generate_series(${first}::date, ((${first}::date + interval '1 month')::date - 1), '1 day') g)
      select days.d::text as d,
        (select coalesce(sum(i.amount - i.paid), 0) from installments i join debts x on x.id = i.debt_id
          where x.shop_id = ${shopId} and x.deleted_at is null and x.currency = 'UZS' and i.paid < i.amount and i.due_date = days.d) as due,
        (select count(distinct x.customer_id)::int from installments i join debts x on x.id = i.debt_id
          where x.shop_id = ${shopId} and x.deleted_at is null and i.paid < i.amount and i.due_date = days.d) as due_n,
        (select coalesce(sum(amount), 0) from payments where shop_id = ${shopId} and deleted_at is null and currency = 'UZS' and (paid_at at time zone ${TZ})::date = days.d) as collected,
        (select coalesce(sum(amount), 0) from debts where shop_id = ${shopId} and deleted_at is null and currency = 'UZS' and (given_at at time zone ${TZ})::date = days.d) as given
      from days order by days.d`;
    return { month, today, days: rows };
  }

  const from = u.get("from") || today;
  const to = u.get("to") || today;
  if (!D.test(from) || !D.test(to) || to < from) bad("bad_range");
  if (diffDays(from, to) > 400) bad("range_too_long");
  const rows = await sql`
    with days as (select g::date as d from generate_series(${from}::date, ${to}::date, '1 day') g)
    select days.d::text as d,
      (select coalesce(sum(amount), 0) from debts where shop_id = ${shopId} and deleted_at is null and currency = 'UZS' and (given_at at time zone ${TZ})::date = days.d) as given,
      (select coalesce(sum(amount), 0) from payments where shop_id = ${shopId} and deleted_at is null and currency = 'UZS' and (paid_at at time zone ${TZ})::date = days.d) as collected
    from days order by days.d`;
  const [x] = await sql`
    select
      (select count(*)::int from debts where shop_id = ${shopId} and deleted_at is null and (given_at at time zone ${TZ})::date between ${from}::date and ${to}::date) as given_n,
      (select coalesce(sum(amount), 0) from debts where shop_id = ${shopId} and deleted_at is null and currency = 'USD' and (given_at at time zone ${TZ})::date between ${from}::date and ${to}::date) as given_usd,
      (select count(*)::int from payments where shop_id = ${shopId} and deleted_at is null and (paid_at at time zone ${TZ})::date between ${from}::date and ${to}::date) as pays_n,
      (select coalesce(sum(amount), 0) from payments where shop_id = ${shopId} and deleted_at is null and currency = 'USD' and (paid_at at time zone ${TZ})::date between ${from}::date and ${to}::date) as collected_usd,
      (select count(distinct customer_id)::int from payments where shop_id = ${shopId} and deleted_at is null and (paid_at at time zone ${TZ})::date between ${from}::date and ${to}::date) as payers_n,
      (select coalesce(sum(i.amount - i.paid), 0) from installments i join debts d on d.id = i.debt_id
        where d.shop_id = ${shopId} and d.deleted_at is null and d.currency = 'UZS' and i.paid < i.amount and i.due_date between ${from}::date and ${to}::date) as expected_uzs`;
  const given = rows.reduce((s: number, r: any) => s + Number(r.given), 0);
  const collected = rows.reduce((s: number, r: any) => s + Number(r.collected), 0);
  return { from, to, today, given, collected, ...x, series: rows };
});
