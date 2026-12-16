import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireSuper } from "@/lib/auth";
import { sql } from "@/lib/db";
import { todayStr, addDays } from "@/lib/dates";
import { getKv } from "@/lib/daily";

export const GET = route(async (req: NextRequest) => {
  await requireSuper(req);
  const today = todayStr();
  const monthStart = today.slice(0, 8) + "01";
  const shops = await sql`
    select s.id, s.name, s.phone, s.address, s.paid_until::text as paid_until, s.blocked, s.is_demo, s.last_active_at, s.created_at,
      coalesce(u.name, '') as owner, coalesce(u.phone, s.phone) as owner_phone,
      (select count(*)::int from customers where shop_id=s.id and deleted_at is null) as customers,
      (select count(*)::int from members where shop_id=s.id and active) as members,
      (select coalesce(sum(i.amount-i.paid),0) from installments i join debts d on d.id=i.debt_id where d.shop_id=s.id and d.deleted_at is null and d.currency='UZS') as receivable
    from shops s left join users u on u.id=s.owner_user_id order by s.created_at desc`;
  const [st] = await sql`select
      (select count(*)::int from shops where not is_demo) as total,
      (select count(*)::int from shops where not is_demo and not blocked and paid_until >= ${today}::date) as active,
      (select count(*)::int from shops where not is_demo and last_active_at > now() - interval '7 days') as active7,
      (select coalesce(sum(amount),0) from sub_payments where created_at >= ${monthStart}::date) as revenue_month,
      (select coalesce(sum(amount),0) from sub_payments) as revenue_total,
      (select count(*)::int from shops where not is_demo and paid_until between ${today}::date and ${addDays(today, 3)}::date) as expiring`;
  const settings = await getKv<any>("settings", {});
  const revenue = await sql`select to_char(created_at at time zone 'Asia/Tashkent','YYYY-MM') as ym, sum(amount) as sum from sub_payments group by 1 order by 1 desc limit 6`;
  return { shops, stats: st, settings: { price: 79000, trialDays: 14, payInfo: "", support: "", ...settings }, revenue };
});
