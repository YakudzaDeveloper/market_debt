import { NextRequest } from "next/server";
import { after } from "next/server";
import { route, body } from "@/lib/api";
import { getCtx, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { normLang } from "@/lib/i18n";
import { getKv, maybeRunDaily } from "@/lib/daily";
import { todayStr, diffDays } from "@/lib/dates";

export const GET = route(async (req: NextRequest) => {
  const ctx = await getCtx(req);
  if (!ctx) throw new HttpError(401, "unauthorized");
  after(maybeRunDaily);
  const g = await getKv<any>("settings", {});
  return {
    user: ctx.user,
    isSuper: ctx.isSuper,
    shop: ctx.shop ? { ...ctx.shop, daysLeft: diffDays(todayStr(), ctx.shop.paid_until) } : null,
    member: ctx.member,
    shops: ctx.shops,
    global: { support: g.support || "", payInfo: g.payInfo || "", price: g.price || 79000 },
    bot: (process.env.BOT_USERNAME || "").replace(/^@/, ""),
  };
});

export const PATCH = route(async (req: NextRequest) => {
  const ctx = await getCtx(req);
  if (!ctx) throw new HttpError(401, "unauthorized");
  const b = await body(req);
  if (b.lang) {
    const l = normLang(b.lang);
    await sql`update users set lang=${l} where id=${ctx.user.id}`;
    if (ctx.user.tg_id) await sql`update customers set lang=${l} where tg_chat_id=${ctx.user.tg_id}`;
  }
  if (typeof b.name === "string" && b.name.trim()) await sql`update users set name=${b.name.trim().slice(0, 80)} where id=${ctx.user.id}`;
  return { ok: true };
});
