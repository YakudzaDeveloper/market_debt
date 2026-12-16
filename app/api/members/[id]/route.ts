import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop, SELLER_DEFAULT } from "@/lib/auth";
import { sql } from "@/lib/db";
import { audit } from "@/lib/audit";

export const PATCH = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { owner: true, write: true });
  const id = Number((await params).id);
  const b = await body(req);
  const [m] = await sql`select * from members where id=${id} and shop_id=${ctx.shop.id}`;
  if (!m || m.role === "owner") bad("forbidden");
  const perms: any = { ...SELLER_DEFAULT, ...(m.perms || {}) };
  if (b.perms) for (const k of Object.keys(SELLER_DEFAULT)) if (typeof b.perms[k] === "boolean") perms[k] = b.perms[k];
  const active = typeof b.active === "boolean" ? b.active : m.active;
  const name = typeof b.name === "string" && b.name.trim() ? b.name.trim().slice(0, 60) : m.display_name;
  await sql`update members set perms=${sql.json(perms)}, active=${active}, display_name=${name} where id=${id}`;
  await audit(ctx.shop.id, ctx.user.id, "update", "member", id, { perms, active });
  return { ok: true };
});
