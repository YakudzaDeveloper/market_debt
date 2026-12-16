import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { notifyDebtCreated } from "@/lib/notify";

export const POST = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { write: true });
  const id = Number((await params).id);
  const [d] = await sql`select id, confirm_status from debts where id=${id} and shop_id=${ctx.shop.id} and deleted_at is null`;
  if (!d) throw new HttpError(404, "not_found");
  if (d.confirm_status === "confirmed") return { ok: true };
  const ok = await notifyDebtCreated(id);
  return ok ? { ok: true } : { error: "not_linked" };
});
