import { NextRequest } from "next/server";
import { route, body } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { customerDetail } from "@/lib/queries";
import { customerBalance, customerOverdue } from "@/lib/ledger";
import { customerFields } from "@/lib/customers";
import { audit } from "@/lib/audit";

export const GET = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req);
  const id = Number((await params).id);
  const d = await customerDetail(ctx.shop.id, id);
  if (!d) throw new HttpError(404, "not_found");
  const balance = await customerBalance(ctx.shop.id, id);
  const overdue = await customerOverdue(ctx.shop.id, id);
  return { ...d, balance, overdue };
});

export const PATCH = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "customers", write: true });
  const id = Number((await params).id);
  const b = await body(req);
  const f = customerFields(b);
  const [before] = await sql`select name, phone, village, landmark, note, credit_limit from customers where id=${id} and shop_id=${ctx.shop.id} and deleted_at is null`;
  if (!before) throw new HttpError(404, "not_found");
  await sql`update customers set name=${f.name}, phone=${f.phone}, village=${f.village}, landmark=${f.landmark}, note=${f.note},
    photo_id=${f.photo_id}, credit_limit=${f.credit_limit}, lang=${f.lang}
    where id=${id} and shop_id=${ctx.shop.id}`;
  await audit(ctx.shop.id, ctx.user.id, "update", "customer", id, { before, after: { name: f.name, phone: f.phone, village: f.village, landmark: f.landmark, note: f.note, credit_limit: f.credit_limit } });
  return { ok: true };
});

export const DELETE = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "delete", write: true });
  const id = Number((await params).id);
  const r = await sql`update customers set deleted_at=now(), deleted_by=${ctx.user.id} where id=${id} and shop_id=${ctx.shop.id} and deleted_at is null returning name`;
  if (!r.length) throw new HttpError(404, "not_found");
  await audit(ctx.shop.id, ctx.user.id, "delete", "customer", id, { name: r[0].name });
  return { ok: true };
});
