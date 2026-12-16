import { NextRequest } from "next/server";
import { route, body } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { audit } from "@/lib/audit";

export const POST = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { owner: true, write: true });
  const id = Number((await params).id);
  const { trust } = await body(req);
  const v = ["green", "yellow", "red"].includes(trust) ? trust : null;
  await sql`update customers set trust_manual=${v} where id=${id} and shop_id=${ctx.shop.id}`;
  await audit(ctx.shop.id, ctx.user.id, "trust", "customer", id, { trust: v ?? "auto" });
  return { ok: true };
});
