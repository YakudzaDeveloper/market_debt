import { NextRequest, after } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { parseNum, round2 } from "@/lib/money";
import { audit } from "@/lib/audit";
import { notifyDebtCreated } from "@/lib/notify";

export const PATCH = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "edit", write: true });
  const id = Number((await params).id);
  const b = await body(req);
  const [d] = await sql`select d.*, c.tg_chat_id from debts d join customers c on c.id=d.customer_id where d.id=${id} and d.shop_id=${ctx.shop.id} and d.deleted_at is null`;
  if (!d) throw new HttpError(404, "not_found");
  const parts = await sql`select id, due_date::text as due, amount, paid from installments where debt_id=${id} order by seq`;
  const upd: { id: number; due: string; amount: number }[] = [];
  if (Array.isArray(b.parts)) {
    for (const p of b.parts) {
      const cur = parts.find((x: any) => x.id === Number(p.id));
      if (!cur) bad("bad_part");
      const amount = round2(parseNum(p.amount));
      if (!(amount > 0) || amount + 0.001 < Number(cur.paid)) bad("below_paid");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.due))) bad("bad_due");
      upd.push({ id: cur.id, due: String(p.due), amount });
    }
  }
  const before = { amount: Number(d.amount), note: d.note, parts: parts.map((p: any) => ({ due: p.due, amount: Number(p.amount) })) };
  let newTotal = Number(d.amount);
  await sql.begin(async (tx) => {
    for (const u of upd) {
      const old = parts.find((x: any) => x.id === u.id)!;
      await tx`update installments set due_date=${u.due}, amount=${u.amount},
        reminder_stage = case when ${u.due}::date <> due_date then null else reminder_stage end where id=${u.id}`;
      newTotal = round2(newTotal - Number(old.amount) + u.amount);
    }
    await tx`update debts set amount=${newTotal}, note=${b.note !== undefined ? String(b.note).slice(0, 500) || null : d.note} where id=${id}`;
  });
  const changed = Math.abs(newTotal - Number(d.amount)) > 0.001;
  if (changed) await sql`update debts set confirm_status='none' where id=${id}`;
  await audit(ctx.shop.id, ctx.user.id, "update", "debt", id, { before, after: { amount: newTotal, note: b.note, parts: upd.map((u) => ({ due: u.due, amount: u.amount })) } });
  if (changed && d.tg_chat_id) after(() => notifyDebtCreated(id).then(() => undefined));
  return { ok: true };
});

export const DELETE = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "delete", write: true });
  const id = Number((await params).id);
  const [d] = await sql`select d.id, d.amount, d.currency, c.name, (select coalesce(sum(paid),0) from installments where debt_id=d.id) as paid
    from debts d join customers c on c.id=d.customer_id where d.id=${id} and d.shop_id=${ctx.shop.id} and d.deleted_at is null`;
  if (!d) throw new HttpError(404, "not_found");
  if (Number(d.paid) > 0) bad("debt_has_payments");
  await sql`update debts set deleted_at=now(), deleted_by=${ctx.user.id} where id=${id}`;
  await audit(ctx.shop.id, ctx.user.id, "delete", "debt", id, { customer: d.name, amount: Number(d.amount), currency: d.currency });
  return { ok: true };
});
