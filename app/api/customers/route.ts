import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { listCustomers } from "@/lib/queries";
import { customerFields } from "@/lib/customers";
import { audit } from "@/lib/audit";
import crypto from "crypto";

export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req);
  const u = new URL(req.url);
  const rows = await listCustomers(ctx.shop.id, u.searchParams.get("q") || "", u.searchParams.get("f") || "all");
  return { rows };
});

export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { perm: "customers", write: true });
  const f = customerFields(await body(req));
  if (f.phone) {
    const [dup] = await sql`select id, name from customers where shop_id=${ctx.shop.id} and phone=${f.phone} and deleted_at is null`;
    if (dup) return { error: "duplicate_phone", id: dup.id, name: dup.name };
  }
  // telefon bo'yicha bot orqali allaqachon ulangan foydalanuvchi bo'lsa — darhol ulaymiz
  let chat: number | null = null;
  if (f.phone) {
    const [u] = await sql`select tg_id from users where phone=${f.phone} and tg_id is not null`;
    if (u) chat = u.tg_id;
  }
  const [c] = await sql`insert into customers (shop_id, name, phone, village, landmark, note, photo_id, credit_limit, lang, trust_manual, link_token, tg_chat_id, created_by)
    values (${ctx.shop.id}, ${f.name}, ${f.phone}, ${f.village}, ${f.landmark}, ${f.note}, ${f.photo_id}, ${f.credit_limit}, ${f.lang}, ${f.trust},
      ${crypto.randomBytes(9).toString("base64url")}, ${chat}, ${ctx.user.id})
    returning id`;
  await audit(ctx.shop.id, ctx.user.id, "create", "customer", c.id, { name: f.name });
  return { ok: true, id: c.id };
});
