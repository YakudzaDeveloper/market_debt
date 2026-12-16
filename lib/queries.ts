import { sql } from "./db";
import { todayStr, addDays } from "./dates";

export async function listCustomers(shopId: number, q: string, f: string, limit = 300) {
  const today = todayStr();
  const qq = (q || "").trim();
  const digits = qq.replace(/\D/g, "");
  const like = "%" + qq.toLowerCase() + "%";
  const rows = await sql`
    select c.id, c.name, c.phone, c.village, c.landmark, c.trust_manual, c.trust_auto, (c.tg_chat_id is not null) as linked,
      c.photo_id, c.credit_limit, c.use_count,
      coalesce(b.uzs,0) as uzs, coalesce(b.usd,0) as usd, coalesce(b.overdue_uzs,0) as overdue_uzs, coalesce(b.overdue_usd,0) as overdue_usd,
      b.next_due::text as next_due, coalesce(b.maxlate,0)::int as maxlate
    from customers c
    left join (
      select d.customer_id,
        sum(case when d.currency='UZS' then i.amount-i.paid else 0 end) as uzs,
        sum(case when d.currency='USD' then i.amount-i.paid else 0 end) as usd,
        sum(case when d.currency='UZS' and i.due_date < ${today}::date then i.amount-i.paid else 0 end) as overdue_uzs,
        sum(case when d.currency='USD' and i.due_date < ${today}::date then i.amount-i.paid else 0 end) as overdue_usd,
        min(i.due_date) as next_due,
        max(${today}::date - i.due_date) as maxlate
      from installments i join debts d on d.id=i.debt_id
      where d.shop_id=${shopId} and d.deleted_at is null and i.paid < i.amount
      group by d.customer_id) b on b.customer_id = c.id
    where c.shop_id=${shopId} and c.deleted_at is null
      ${qq ? sql`and (lower(c.name) like ${like} or lower(coalesce(c.village,'')) like ${like} ${digits.length >= 3 ? sql`or c.phone like ${"%" + digits + "%"}` : sql``})` : sql``}
      ${f === "debtors" ? sql`and (coalesce(b.uzs,0) > 0 or coalesce(b.usd,0) > 0)` : sql``}
      ${f === "overdue" ? sql`and (coalesce(b.overdue_uzs,0) > 0 or coalesce(b.overdue_usd,0) > 0)` : sql``}
      ${f === "today" ? sql`and b.next_due <= ${today}::date` : sql``}
      ${f === "red" ? sql`and coalesce(c.trust_manual, c.trust_auto) = 'red'` : sql``}
    order by ${f === "overdue" ? sql`coalesce(b.overdue_uzs,0) desc,` : f === "debtors" ? sql`coalesce(b.uzs,0) desc,` : sql``} c.use_count desc, c.last_used_at desc nulls last, c.name
    limit ${limit}`;
  return rows;
}

export async function dashboard(shopId: number, full: boolean, userId: number) {
  const today = todayStr();
  const monthStart = today.slice(0, 8) + "01";
  const weekEnd = addDays(today, 6);
  const [tot] = await sql`
    select
      coalesce(sum(case when d.currency='UZS' then i.amount-i.paid end),0) as total_uzs,
      coalesce(sum(case when d.currency='USD' then i.amount-i.paid end),0) as total_usd,
      coalesce(sum(case when d.currency='UZS' and i.due_date < ${today}::date then i.amount-i.paid end),0) as overdue_uzs,
      coalesce(sum(case when d.currency='USD' and i.due_date < ${today}::date then i.amount-i.paid end),0) as overdue_usd,
      count(distinct case when i.due_date < ${today}::date then d.customer_id end)::int as overdue_n,
      coalesce(sum(case when d.currency='UZS' and i.due_date = ${today}::date then i.amount-i.paid end),0) as today_uzs,
      count(distinct case when i.due_date = ${today}::date then d.customer_id end)::int as today_n,
      coalesce(sum(case when d.currency='UZS' and i.due_date between ${today}::date and ${weekEnd}::date then i.amount-i.paid end),0) as week_uzs,
      count(distinct case when i.due_date between ${today}::date and ${weekEnd}::date then d.customer_id end)::int as week_n,
      count(distinct d.customer_id)::int as debtors_n
    from installments i join debts d on d.id=i.debt_id
    where d.shop_id=${shopId} and d.deleted_at is null and i.paid < i.amount`;
  const [mon] = await sql`
    select
      (select coalesce(sum(amount),0) from payments where shop_id=${shopId} and deleted_at is null and currency='UZS' and (paid_at at time zone 'Asia/Tashkent')::date >= ${monthStart}::date) as collected_uzs,
      (select coalesce(sum(amount),0) from debts where shop_id=${shopId} and deleted_at is null and currency='UZS' and (given_at at time zone 'Asia/Tashkent')::date >= ${monthStart}::date) as given_uzs,
      (select count(*)::int from customers where shop_id=${shopId} and deleted_at is null) as customers_n,
      (select count(*)::int from customers where shop_id=${shopId} and deleted_at is null and tg_chat_id is not null) as linked_n`;
  const dueToday = await sql`
    select c.id, c.name, c.phone, sum(i.amount-i.paid) as rest, d.currency, min(i.due_date)::text as due
    from installments i join debts d on d.id=i.debt_id join customers c on c.id=d.customer_id
    where d.shop_id=${shopId} and d.deleted_at is null and c.deleted_at is null and i.paid<i.amount and i.due_date <= ${today}::date
    group by c.id, c.name, c.phone, d.currency order by min(i.due_date) desc, sum(i.amount-i.paid) desc limit 30`;

  const mine = await sql`
    select
      (select count(*)::int from debts where shop_id=${shopId} and created_by=${userId} and deleted_at is null and (given_at at time zone 'Asia/Tashkent')::date = ${today}::date) as debts_n,
      (select coalesce(sum(amount),0) from debts where shop_id=${shopId} and created_by=${userId} and deleted_at is null and currency='UZS' and (given_at at time zone 'Asia/Tashkent')::date = ${today}::date) as debts_sum,
      (select count(*)::int from payments where shop_id=${shopId} and created_by=${userId} and deleted_at is null and (paid_at at time zone 'Asia/Tashkent')::date = ${today}::date) as pays_n,
      (select coalesce(sum(amount),0) from payments where shop_id=${shopId} and created_by=${userId} and deleted_at is null and currency='UZS' and (paid_at at time zone 'Asia/Tashkent')::date = ${today}::date) as pays_sum`;

  if (!full) return { limited: true, today, mine: mine[0], dueToday, totals: { today_n: tot.today_n, overdue_n: tot.overdue_n } };

  const monthly = await sql`
    with m as (select to_char(date_trunc('month', (${today}::date - (n || ' months')::interval)), 'YYYY-MM') as ym
               from generate_series(0, 5) n)
    select m.ym,
      (select coalesce(sum(amount),0) from debts where shop_id=${shopId} and deleted_at is null and currency='UZS' and to_char(given_at at time zone 'Asia/Tashkent','YYYY-MM')=m.ym) as given,
      (select coalesce(sum(amount),0) from payments where shop_id=${shopId} and deleted_at is null and currency='UZS' and to_char(paid_at at time zone 'Asia/Tashkent','YYYY-MM')=m.ym) as returned
    from m order by m.ym`;
  const [aging] = await sql`
    select
      coalesce(sum(case when i.due_date >= ${today}::date then i.amount-i.paid end),0) as ontime,
      coalesce(sum(case when ${today}::date - i.due_date between 1 and 30 then i.amount-i.paid end),0) as d30,
      coalesce(sum(case when ${today}::date - i.due_date between 31 and 60 then i.amount-i.paid end),0) as d60,
      coalesce(sum(case when ${today}::date - i.due_date > 60 then i.amount-i.paid end),0) as d90
    from installments i join debts d on d.id=i.debt_id
    where d.shop_id=${shopId} and d.deleted_at is null and d.currency='UZS' and i.paid < i.amount`;
  const top = await sql`
    select c.id, c.name, sum(i.amount-i.paid) as rest, coalesce(c.trust_manual,c.trust_auto) as trust
    from installments i join debts d on d.id=i.debt_id join customers c on c.id=d.customer_id
    where d.shop_id=${shopId} and d.deleted_at is null and c.deleted_at is null and d.currency='UZS' and i.paid < i.amount
    group by c.id order by rest desc limit 10`;
  const sellers = await sql`
    select u.id, coalesce(m.display_name, u.name, u.phone) as name, m.role,
      (select count(*)::int from debts where shop_id=${shopId} and created_by=u.id and deleted_at is null and (given_at at time zone 'Asia/Tashkent')::date >= ${monthStart}::date) as debts_n,
      (select coalesce(sum(amount),0) from debts where shop_id=${shopId} and created_by=u.id and deleted_at is null and currency='UZS' and (given_at at time zone 'Asia/Tashkent')::date >= ${monthStart}::date) as debts_sum,
      (select count(*)::int from payments where shop_id=${shopId} and created_by=u.id and deleted_at is null and (paid_at at time zone 'Asia/Tashkent')::date >= ${monthStart}::date) as pays_n,
      (select coalesce(sum(amount),0) from payments where shop_id=${shopId} and created_by=u.id and deleted_at is null and currency='UZS' and (paid_at at time zone 'Asia/Tashkent')::date >= ${monthStart}::date) as pays_sum
    from members m join users u on u.id=m.user_id where m.shop_id=${shopId} order by m.role desc, m.id`;
  return { limited: false, today, totals: { ...tot, ...mon }, monthly, aging, top, sellers, dueToday, mine: mine[0] };
}

/** Mijoz kartochkasi uchun to'liq ma'lumot. */
export async function customerDetail(shopId: number, id: number) {
  const [c] = await sql`select c.*, (c.tg_chat_id is not null) as linked, coalesce(c.trust_manual, c.trust_auto) as trust
    from customers c where c.id=${id} and c.shop_id=${shopId}`;
  if (!c) return null;
  delete c.tg_chat_id;
  const debts = await sql`
    select d.id, d.currency, d.amount, d.items, d.note, d.receipt_photo_id, d.given_at, d.confirm_status, d.deleted_at,
      coalesce(u.name, u.phone) as author,
      (select coalesce(json_agg(json_build_object('id', i.id, 'seq', i.seq, 'due', i.due_date, 'amount', i.amount, 'paid', i.paid) order by i.seq), '[]'::json)
        from installments i where i.debt_id = d.id) as parts
    from debts d left join users u on u.id=d.created_by
    where d.customer_id=${id} and d.shop_id=${shopId} and d.deleted_at is null
    order by d.given_at desc`;
  const payments = await sql`
    select p.id, p.currency, p.amount, p.method, p.note, p.paid_at, coalesce(u.name, u.phone) as author,
      (select coalesce(json_agg(json_build_object('debt_id', i.debt_id, 'amount', a.amount, 'due', i.due_date)), '[]'::json)
        from allocations a join installments i on i.id=a.installment_id where a.payment_id = p.id) as allocs
    from payments p left join users u on u.id=p.created_by
    where p.customer_id=${id} and p.shop_id=${shopId} and p.deleted_at is null
    order by p.paid_at desc`;
  return { customer: c, debts, payments };
}
