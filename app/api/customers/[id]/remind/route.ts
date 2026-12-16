import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { reminderTextFor } from "@/lib/notify";
import { sendMessage } from "@/lib/telegram";
import { audit } from "@/lib/audit";
import { tashkentHour } from "@/lib/dates";
import { QUIET_FROM, QUIET_TO } from "@/lib/daily";

/** Tayyor eslatma matni (nusxa olish uchun). */
export const GET = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req);
  const id = Number((await params).id);
  const r = await reminderTextFor(ctx.shop.id, id);
  if (!r) throw new HttpError(404, "not_found");
  const [c] = await sql`select phone, (tg_chat_id is not null) as linked from customers where id=${id}`;
  return { text: r.text.replace(/<[^>]+>/g, ""), lang: r.lang, phone: c.phone, linked: c.linked };
});

/** Bot orqali hozir yuborish (09:00–20:00 oralig'ida). */
export const POST = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { write: true });
  const id = Number((await params).id);
  const h = tashkentHour();
  if (h < QUIET_FROM || h >= QUIET_TO) return { error: "quiet_hours" };
  const [c] = await sql`select tg_chat_id from customers where id=${id} and shop_id=${ctx.shop.id}`;
  if (!c?.tg_chat_id) return { error: "not_linked" };
  const r = await reminderTextFor(ctx.shop.id, id);
  if (!r) throw new HttpError(404, "not_found");
  const ok = await sendMessage(c.tg_chat_id, r.text);
  await sql`insert into reminders_log (shop_id, customer_id, kind, ok) values (${ctx.shop.id}, ${id}, 'manual', ${ok})`;
  await audit(ctx.shop.id, ctx.user.id, "remind", "customer", id, null);
  return ok ? { ok: true } : { error: "send_failed" };
});
