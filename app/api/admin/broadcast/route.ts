import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireSuper } from "@/lib/auth";
import { sql } from "@/lib/db";
import { sendMessage, esc } from "@/lib/telegram";

export const maxDuration = 60;

/** Barcha do'kon egalariga (va xohlasa sotuvchilarga) e'lon. */
export const POST = route(async (req: NextRequest) => {
  await requireSuper(req);
  const b = await body(req);
  const text = String(b.text || "").trim();
  if (text.length < 2) bad("empty");
  const users = await sql`select distinct u.tg_id from members m join users u on u.id=m.user_id join shops s on s.id=m.shop_id
    where m.active and u.tg_id is not null and not s.is_demo ${b.sellers ? sql`` : sql`and m.role='owner'`}`;
  let ok = 0;
  for (const u of users) {
    if (await sendMessage(u.tg_id, "📢 " + esc(text))) ok++;
    await new Promise((r) => setTimeout(r, 40));
  }
  return { ok: true, sent: ok, total: users.length };
});
