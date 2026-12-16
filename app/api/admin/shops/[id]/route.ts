import { NextRequest } from "next/server";
import { route, body } from "@/lib/api";
import { requireSuper, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addMonths, todayStr, fmtDate } from "@/lib/dates";
import { parseNum } from "@/lib/money";
import { notifyOwners } from "@/lib/notify";
import { t } from "@/lib/i18n";
import { esc } from "@/lib/telegram";

export const PATCH = route(async (req: NextRequest, { params }) => {
  await requireSuper(req);
  const id = Number((await params).id);
  const b = await body(req);
  const [s] = await sql`select id, name, paid_until::text as paid_until from shops where id=${id}`;
  if (!s) throw new HttpError(404, "not_found");
  if (typeof b.blocked === "boolean") await sql`update shops set blocked=${b.blocked} where id=${id}`;
  if (b.paid) {
    const months = Math.max(1, Math.min(24, Number(b.paid.months) || 1));
    const amount = parseNum(b.paid.amount);
    const base = s.paid_until > todayStr() ? s.paid_until : todayStr();
    const until = addMonths(base, months);
    await sql`update shops set paid_until=${until} where id=${id}`;
    await sql`insert into sub_payments (shop_id, months, amount, paid_until) values (${id}, ${months}, ${amount}, ${until})`;
    await notifyOwners(id, "✅ " + t("kaa", "bot.sub_paid", { shop: esc(s.name), date: fmtDate(until) }));
    return { ok: true, paid_until: until };
  }
  if (typeof b.paid_until === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.paid_until)) await sql`update shops set paid_until=${b.paid_until} where id=${id}`;
  return { ok: true };
});

export const DELETE = route(async (req: NextRequest, { params }) => {
  await requireSuper(req);
  const id = Number((await params).id);
  const [s] = await sql`select is_demo from shops where id=${id}`;
  if (!s?.is_demo) throw new HttpError(400, "only_demo");
  await sql`delete from shops where id=${id}`;
  return { ok: true };
});
