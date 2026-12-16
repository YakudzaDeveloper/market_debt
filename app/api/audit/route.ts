import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";

export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { owner: true });
  const before = Number(new URL(req.url).searchParams.get("before") || 0);
  const rows = await sql`select a.id, a.action, a.entity, a.entity_id, a.details, a.created_at, coalesce(u.name, u.phone) as who
    from audit_log a left join users u on u.id=a.user_id
    where a.shop_id=${ctx.shop.id} ${before ? sql`and a.id < ${before}` : sql``}
    order by a.id desc limit 100`;
  return { rows };
});
