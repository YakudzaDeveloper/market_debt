import { NextRequest, after } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { parseNum, round2 } from "@/lib/money";
import { recordPayment, recomputeTrust, LedgerError } from "@/lib/ledger";
import { audit } from "@/lib/audit";
import { notifyPayment } from "@/lib/notify";

const METHODS = ["cash", "card", "click", "payme", "transfer"];

export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { perm: "payments", write: true });
  const b = await body(req);
  const cid = Number(b.customerId);
  const [c] = await sql`select id, name, tg_chat_id from customers where id=${cid} and shop_id=${ctx.shop.id} and deleted_at is null`;
  if (!c) bad("no_customer");
  const amount = round2(parseNum(b.amount));
  const currency = b.currency === "USD" ? "USD" : "UZS";
  const method = METHODS.includes(b.method) ? b.method : "cash";
  let debtId: number | null = null;
  if (b.debtId) {
    const [d] = await sql`select id from debts where id=${Number(b.debtId)} and customer_id=${cid} and shop_id=${ctx.shop.id} and deleted_at is null`;
    if (!d) bad("bad_debt");
    debtId = d.id;
  }
  try {
    const r = await recordPayment({ shopId: ctx.shop.id, customerId: cid, userId: ctx.user.id, currency, amount, method, note: String(b.note || "").slice(0, 300), debtId });
    await audit(ctx.shop.id, ctx.user.id, "create", "payment", r.paymentId, { customer: c.name, amount, currency, method });
    after(async () => {
      await recomputeTrust(ctx.shop.id, cid);
      if (c.tg_chat_id) await notifyPayment(r.paymentId);
    });
    return { ok: true, ...r, linked: !!c.tg_chat_id };
  } catch (e) {
    if (e instanceof LedgerError) bad(e.message);
    throw e;
  }
});
