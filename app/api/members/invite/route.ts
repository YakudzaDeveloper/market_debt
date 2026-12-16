import { NextRequest } from "next/server";
import { route, body } from "@/lib/api";
import { requireShop, SELLER_DEFAULT } from "@/lib/auth";
import { sql } from "@/lib/db";
import { BOT_USERNAME } from "@/lib/telegram";
import crypto from "crypto";

export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { owner: true, write: true });
  const b = await body(req);
  const [{ n }] = await sql`select count(*)::int as n from members where shop_id=${ctx.shop.id} and role='seller' and active`;
  if (n >= 5) return { error: "seller_limit" };
  const perms = { ...SELLER_DEFAULT, ...(b.perms || {}) };
  const token = crypto.randomBytes(9).toString("base64url");
  await sql`insert into invites (token, shop_id, role, perms, created_by) values (${token}, ${ctx.shop.id}, 'seller', ${sql.json(perms)}, ${ctx.user.id})`;
  return { url: `https://t.me/${BOT_USERNAME()}?start=s_${token}` };
});
