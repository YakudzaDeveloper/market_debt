import { NextRequest } from "next/server";
import { route, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { reversePayment, LedgerError } from "@/lib/ledger";
import { audit } from "@/lib/audit";

export const DELETE = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "delete", write: true });
  const id = Number((await params).id);
  const [p] = await sql`select p.amount, p.currency, c.name from payments p join customers c on c.id=p.customer_id where p.id=${id} and p.shop_id=${ctx.shop.id}`;
  try {
    await reversePayment(ctx.shop.id, id, ctx.user.id);
  } catch (e) {
    if (e instanceof LedgerError) bad(e.message);
    throw e;
  }
  await audit(ctx.shop.id, ctx.user.id, "delete", "payment", id, { customer: p?.name, amount: Number(p?.amount), currency: p?.currency });
  return { ok: true };
});
