import { NextRequest, after } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { parseNum, round2 } from "@/lib/money";
import { createDebt, customerBalance, customerOverdue } from "@/lib/ledger";
import { audit } from "@/lib/audit";
import { notifyDebtCreated } from "@/lib/notify";

const isDate = (s: any) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { write: true });
  const b = await body(req);
  const cid = Number(b.customerId);
  const [c] = await sql`select id, name, credit_limit, coalesce(trust_manual, trust_auto) as trust, tg_chat_id from customers
    where id=${cid} and shop_id=${ctx.shop.id} and deleted_at is null`;
  if (!c) bad("no_customer");
  const currency = b.currency === "USD" && ctx.shop.settings?.usd ? "USD" : "UZS";
  let items: { name: string; qty: number; price: number }[] | null = null;
  let amount = round2(parseNum(b.amount));
  if (Array.isArray(b.items) && b.items.length) {
    items = b.items
      .map((it: any) => ({ name: String(it.name || "").trim().slice(0, 80), qty: parseNum(it.qty) || 1, price: parseNum(it.price) }))
      .filter((it: any) => it.name || it.price > 0)
      .slice(0, 100);
    if (items && items.length) amount = round2(items.reduce((s, it) => s + it.qty * it.price, 0));
    else items = null;
  }
  if (!(amount > 0) || amount > 1e13) bad("bad_amount");
  let schedule: { due: string; amount: number }[];
  if (Array.isArray(b.schedule) && b.schedule.length > 1) {
    schedule = b.schedule.map((s: any) => ({ due: String(s.due), amount: round2(parseNum(s.amount)) }));
    if (schedule.some((s) => !isDate(s.due) || !(s.amount > 0))) bad("bad_schedule");
    const sum = round2(schedule.reduce((s, x) => s + x.amount, 0));
    if (Math.abs(sum - amount) > 0.01) bad("schedule_sum");
    if (schedule.length > 36) bad("bad_schedule");
  } else {
    if (!isDate(b.due)) bad("bad_due");
    schedule = [{ due: b.due, amount }];
  }

  if (!b.force) {
    const warnings: any[] = [];
    const bal = await customerBalance(ctx.shop.id, cid);
    const cur = (bal as any)[currency] as number;
    if (c.credit_limit && currency === "UZS" && cur + amount > Number(c.credit_limit))
      warnings.push({ code: "limit", limit: Number(c.credit_limit), balance: cur });
    const od = await customerOverdue(ctx.shop.id, cid);
    if (od.n > 0) warnings.push({ code: "overdue", sum: Number(od.sum), days: od.maxdays });
    if (c.trust === "red") warnings.push({ code: "red" });
    if (warnings.length) return { warnings };
  }

  const id = await createDebt({
    shopId: ctx.shop.id,
    customerId: cid,
    userId: ctx.user.id,
    currency,
    amount,
    items,
    note: String(b.note || "").slice(0, 500) || null,
    receiptPhotoId: Number(b.receiptPhotoId) || null,
    schedule,
    settings: ctx.shop.settings,
  });
  await audit(ctx.shop.id, ctx.user.id, "create", "debt", id, { customer: c.name, amount, currency, parts: schedule.length, forced: !!b.force });
  if (c.tg_chat_id) after(() => notifyDebtCreated(id).then(() => undefined));
  return { ok: true, id, linked: !!c.tg_chat_id };
});
