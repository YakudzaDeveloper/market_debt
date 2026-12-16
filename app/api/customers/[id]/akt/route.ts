import { NextRequest, NextResponse } from "next/server";
import { route, body } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { aktData, aktPdf } from "@/lib/akt";
import { sendDocument, esc } from "@/lib/telegram";
import { normLang, t } from "@/lib/i18n";
import { audit } from "@/lib/audit";

export const runtime = "nodejs";

export const GET = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req);
  const id = Number((await params).id);
  const u = new URL(req.url);
  const lang = normLang(u.searchParams.get("lang") || ctx.user.lang);
  const data = await aktData(ctx.shop.id, id, lang);
  if (!data) throw new HttpError(404, "not_found");
  if (u.searchParams.get("format") === "pdf") {
    const pdf = await aktPdf(data, lang);
    return new NextResponse(pdf as any, {
      headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="akt-${id}.pdf"` },
    });
  }
  return data;
});

/** Akt sverkani Telegram orqali yuborish: o'zimga yoki mijozga. */
export const POST = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req);
  const id = Number((await params).id);
  const b = await body(req);
  const [c] = await sql`select tg_chat_id, lang, name from customers where id=${id} and shop_id=${ctx.shop.id}`;
  if (!c) throw new HttpError(404, "not_found");
  const toCustomer = b.to === "customer";
  const chat = toCustomer ? c.tg_chat_id : ctx.user.tg_id;
  if (!chat) return { error: toCustomer ? "not_linked" : "no_tg" };
  const lang = normLang(toCustomer ? c.lang : ctx.user.lang);
  const data = await aktData(ctx.shop.id, id, lang);
  if (!data) throw new HttpError(404, "not_found");
  const pdf = await aktPdf(data, lang);
  const r = await sendDocument(chat, `akt-sverka-${id}.pdf`, pdf, `📄 <b>${esc(t(lang, "akt.title"))}</b>\n${esc(ctx.shop.name)} — ${esc(c.name)}`);
  await audit(ctx.shop.id, ctx.user.id, "akt", "customer", id, { to: b.to });
  return r?.ok ? { ok: true } : { error: "send_failed" };
});
