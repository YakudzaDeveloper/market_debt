import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { audit } from "@/lib/audit";

export const DELETE = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "delete", write: true });
  const id = Number((await params).id);
  const r = await sql`update supplier_debts set deleted_at=now() where id=${id} and shop_id=${ctx.shop.id} and deleted_at is null returning amount`;
  if (!r.length) throw new HttpError(404, "not_found");
  await audit(ctx.shop.id, ctx.user.id, "delete", "supplier_debt", id, { amount: Number(r[0].amount) });
  return { ok: true };
});
