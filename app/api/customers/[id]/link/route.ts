import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { customerLink } from "@/lib/notify";
import crypto from "crypto";

export const GET = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req);
  const id = Number((await params).id);
  let [c] = await sql`select id, name, link_token, tg_chat_id from customers where id=${id} and shop_id=${ctx.shop.id}`;
  if (!c) throw new HttpError(404, "not_found");
  if (!c.link_token) {
    const tok = crypto.randomBytes(9).toString("base64url");
    await sql`update customers set link_token=${tok} where id=${id}`;
    c.link_token = tok;
  }
  return { url: customerLink(c.link_token), linked: !!c.tg_chat_id, name: c.name, shop: ctx.shop.name };
});

/** Mijozni botdan uzish */
export const DELETE = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { owner: true, write: true });
  const id = Number((await params).id);
  const tok = crypto.randomBytes(9).toString("base64url");
  await sql`update customers set tg_chat_id=null, link_token=${tok} where id=${id} and shop_id=${ctx.shop.id}`;
  return { ok: true };
});
