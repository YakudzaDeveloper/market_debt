import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { parseNum, round2 } from "@/lib/money";
import { audit } from "@/lib/audit";
import { reminderStage } from "@/lib/ledger";
import { todayStr } from "@/lib/dates";

export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { perm: "suppliers", write: true });
  const b = await body(req);
  const [s] = await sql`select id, name from suppliers where id=${Number(b.supplierId)} and shop_id=${ctx.shop.id}`;
  if (!s) bad("no_supplier");
  const amount = round2(parseNum(b.amount));
  if (!(amount > 0)) bad("bad_amount");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.due))) bad("bad_due");
  const currency = b.currency === "USD" ? "USD" : "UZS";
  const stage = reminderStage(b.due, todayStr(), { enabled: true, before: [3, 1], onDay: true, overdueEvery: 3 });
  const [d] = await sql`insert into supplier_debts (shop_id, supplier_id, currency, amount, due_date, note, reminder_stage, created_by)
    values (${ctx.shop.id}, ${s.id}, ${currency}, ${amount}, ${b.due}, ${String(b.note || "").slice(0, 300) || null}, ${stage}, ${ctx.user.id}) returning id`;
  await audit(ctx.shop.id, ctx.user.id, "create", "supplier_debt", d.id, { supplier: s.name, amount, currency });
  return { ok: true, id: d.id };
});
