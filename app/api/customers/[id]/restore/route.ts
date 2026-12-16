import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { audit } from "@/lib/audit";

export const POST = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "delete", write: true });
  const id = Number((await params).id);
  await sql`update customers set deleted_at=null, deleted_by=null where id=${id} and shop_id=${ctx.shop.id}`;
  await audit(ctx.shop.id, ctx.user.id, "restore", "customer", id, null);
  return { ok: true };
});
