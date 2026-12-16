import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";

export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { owner: true });
  const rows = await sql`select m.id, m.role, m.perms, m.active, coalesce(m.display_name, u.name) as name, u.phone, u.tg_id is not null as tg
    from members m join users u on u.id=m.user_id where m.shop_id=${ctx.shop.id} order by m.role desc, m.id`;
  return { rows };
});
