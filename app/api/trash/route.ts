import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";

export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { perm: "delete" });
  const debts = await sql`select d.id, d.amount, d.currency, d.given_at, d.deleted_at, c.name, coalesce(u.name,u.phone) as who
    from debts d join customers c on c.id=d.customer_id left join users u on u.id=d.deleted_by
    where d.shop_id=${ctx.shop.id} and d.deleted_at is not null order by d.deleted_at desc limit 200`;
  const payments = await sql`select p.id, p.amount, p.currency, p.paid_at, p.deleted_at, c.name, coalesce(u.name,u.phone) as who
    from payments p join customers c on c.id=p.customer_id left join users u on u.id=p.deleted_by
    where p.shop_id=${ctx.shop.id} and p.deleted_at is not null order by p.deleted_at desc limit 200`;
  const customers = await sql`select c.id, c.name, c.phone, c.deleted_at, coalesce(u.name,u.phone) as who
    from customers c left join users u on u.id=c.deleted_by
    where c.shop_id=${ctx.shop.id} and c.deleted_at is not null order by c.deleted_at desc limit 200`;
  return { debts, payments, customers };
});
