import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { parseNum, round2 } from "@/lib/money";
import { audit } from "@/lib/audit";

export const POST = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "suppliers", write: true });
  const id = Number((await params).id);
  const b = await body(req);
  const amount = round2(parseNum(b.amount));
  const [d] = await sql`select id, amount, paid from supplier_debts where id=${id} and shop_id=${ctx.shop.id} and deleted_at is null`;
  if (!d) throw new HttpError(404, "not_found");
  if (!(amount > 0) || amount > round2(Number(d.amount) - Number(d.paid)) + 0.001) bad("overpay");
  await sql.begin(async (tx) => {
    await tx`update supplier_debts set paid = paid + ${amount} where id=${id}`;
    await tx`insert into supplier_payments (shop_id, supplier_debt_id, amount, method, created_by) values (${ctx.shop.id}, ${id}, ${amount}, ${String(b.method || "cash")}, ${ctx.user.id})`;
  });
  await audit(ctx.shop.id, ctx.user.id, "pay", "supplier_debt", id, { amount });
  return { ok: true };
});
