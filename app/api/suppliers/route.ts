import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { normPhone } from "@/lib/phone";
import { audit } from "@/lib/audit";

export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { perm: "suppliers" });
  const suppliers = await sql`select s.id, s.name, s.phone, s.note,
      coalesce((select sum(amount-paid) from supplier_debts where supplier_id=s.id and deleted_at is null and currency='UZS'),0) as rest_uzs,
      coalesce((select sum(amount-paid) from supplier_debts where supplier_id=s.id and deleted_at is null and currency='USD'),0) as rest_usd
    from suppliers s where s.shop_id=${ctx.shop.id} and s.deleted_at is null order by s.name`;
  const debts = await sql`select sd.id, sd.supplier_id, sd.currency, sd.amount, sd.paid, sd.due_date::text as due, sd.note, sd.created_at, s.name as supplier
    from supplier_debts sd join suppliers s on s.id=sd.supplier_id
    where sd.shop_id=${ctx.shop.id} and sd.deleted_at is null order by (sd.paid >= sd.amount), sd.due_date limit 300`;
  return { suppliers, debts };
});

export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { perm: "suppliers", write: true });
  const b = await body(req);
  const name = String(b.name || "").trim().slice(0, 80);
  if (name.length < 2) bad("bad_name");
  const [s] = await sql`insert into suppliers (shop_id, name, phone, note) values (${ctx.shop.id}, ${name}, ${normPhone(b.phone)}, ${String(b.note || "").slice(0, 300) || null}) returning id`;
  await audit(ctx.shop.id, ctx.user.id, "create", "supplier", s.id, { name });
  return { ok: true, id: s.id };
});
