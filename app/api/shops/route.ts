import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { getCtx, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addDays, todayStr } from "@/lib/dates";
import { getKv } from "@/lib/daily";
import { normPhone } from "@/lib/phone";
import { sendMessage, esc } from "@/lib/telegram";
import { audit } from "@/lib/audit";

/** Do'kon egasi o'zi ro'yxatdan o'tadi — bepul sinov avtomatik boshlanadi. */
export const POST = route(async (req: NextRequest) => {
  const ctx = await getCtx(req);
  if (!ctx) throw new HttpError(401, "unauthorized");
  const b = await body(req);
  const name = String(b.name || "").trim().slice(0, 80);
  if (name.length < 2) bad("bad_name");
  const owned = await sql`select count(*)::int as n from members where user_id=${ctx.user.id} and role='owner'`;
  if (owned[0].n >= 3) bad("too_many_shops");
  const g = await getKv<any>("settings", {});
  const trial = Number(g.trialDays ?? 14);
  const phone = normPhone(b.phone) || ctx.user.phone;
  if (b.ownerName) await sql`update users set name=${String(b.ownerName).slice(0, 80)} where id=${ctx.user.id}`;
  const [s] = await sql`insert into shops (name, address, phone, owner_user_id, paid_until, settings)
    values (${name}, ${String(b.address || "").slice(0, 200) || null}, ${phone}, ${ctx.user.id}, ${addDays(todayStr(), trial)}, ${sql.json({ usd: false })})
    returning id`;
  await sql`insert into members (shop_id, user_id, role, display_name) values (${s.id}, ${ctx.user.id}, 'owner', ${b.ownerName || ctx.user.name})`;
  await audit(s.id, ctx.user.id, "create", "shop", s.id, { name });
  const admin = process.env.SUPER_ADMIN_TG_ID;
  if (admin) await sendMessage(admin, `🆕 <b>${esc(name)}</b>\n👤 ${esc(b.ownerName || ctx.user.name || "")}\n📞 ${esc(phone || "—")}\n📍 ${esc(b.address || "—")}`);
  return { ok: true, id: s.id };
});
