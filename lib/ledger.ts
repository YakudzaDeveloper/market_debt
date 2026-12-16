import { sql } from "./db";
import { addDays, diffDays, todayStr, toDateStr } from "./dates";
import { round2 } from "./money";

export type ReminderCfg = { enabled: boolean; before: number[]; onDay: boolean; overdueEvery: number };
export const DEFAULT_REMINDERS: ReminderCfg = { enabled: true, before: [3, 1], onDay: true, overdueEvery: 3 };

export function reminderCfg(settings: any): ReminderCfg {
  const r = settings?.reminders || {};
  return {
    enabled: r.enabled !== false,
    before: Array.isArray(r.before) ? r.before.map(Number).filter((x: number) => x > 0 && x <= 30) : DEFAULT_REMINDERS.before,
    onDay: r.onDay !== false,
    overdueEvery: r.overdueEvery === 0 ? 0 : Number(r.overdueEvery) || DEFAULT_REMINDERS.overdueEvery,
  };
}

/**
 * Eslatma "bosqichi": hozirgacha sodir bo'lgan eng so'nggi eslatma hodisasi (muddatga nisbatan kun).
 * -3 = 3 kun oldin, 0 = muddat kuni, 3/6/9 = muddatdan keyin. null = hali eslatma vaqti kelmagan.
 * Cron kunda 1 marta ishlasa ham, bir necha kun o'tkazib yuborilsa ham to'g'ri ishlaydi.
 */
export function reminderStage(due: string, today: string, cfg: ReminderCfg): number | null {
  const passed = diffDays(due, today); // >0 bo'lsa muddat o'tgan
  const cands: number[] = [];
  for (const o of cfg.before) if (-o <= passed) cands.push(-o);
  if (cfg.onDay && passed >= 0) cands.push(0);
  if (cfg.overdueEvery > 0 && passed >= cfg.overdueEvery) cands.push(Math.floor(passed / cfg.overdueEvery) * cfg.overdueEvery);
  return cands.length ? Math.max(...cands) : null;
}

export type Balance = { UZS: number; USD: number };

export async function customerBalance(shopId: number, customerId: number): Promise<Balance> {
  const rows = await sql<{ currency: string; rest: number }[]>`
    select d.currency, coalesce(sum(i.amount - i.paid),0) as rest
    from installments i join debts d on d.id = i.debt_id
    where d.shop_id = ${shopId} and d.customer_id = ${customerId} and d.deleted_at is null
    group by d.currency`;
  const b: Balance = { UZS: 0, USD: 0 };
  for (const r of rows) (b as any)[r.currency] = round2(Number(r.rest));
  return b;
}

export async function customerOverdue(shopId: number, customerId: number) {
  const [r] = await sql<{ n: number; sum: number; maxdays: number }[]>`
    select count(*)::int as n, coalesce(sum(i.amount - i.paid),0) as sum,
      coalesce(max(${todayStr()}::date - i.due_date),0)::int as maxdays
    from installments i join debts d on d.id = i.debt_id
    where d.shop_id = ${shopId} and d.customer_id = ${customerId} and d.deleted_at is null
      and i.paid < i.amount and i.due_date < ${todayStr()}::date`;
  return r;
}

/** Ishonch belgisini tarix asosida hisoblaydi. */
export async function recomputeTrust(shopId: number, customerId: number) {
  const today = todayStr();
  const [o] = await sql<{ maxdays: number }[]>`
    select coalesce(max(${today}::date - i.due_date),0)::int as maxdays
    from installments i join debts d on d.id = i.debt_id
    where d.shop_id=${shopId} and d.customer_id=${customerId} and d.deleted_at is null
      and i.paid < i.amount and i.due_date < ${today}::date`;
  const [h] = await sql<{ closed: number; late: number }[]>`
    with closed as (
      select i.id, i.due_date, max(p.paid_at) as last_paid
      from installments i
      join debts d on d.id = i.debt_id
      join allocations a on a.installment_id = i.id
      join payments p on p.id = a.payment_id and p.deleted_at is null
      where d.shop_id=${shopId} and d.customer_id=${customerId} and d.deleted_at is null and i.paid >= i.amount
      group by i.id, i.due_date)
    select count(*)::int as closed,
      count(*) filter (where (last_paid at time zone 'Asia/Tashkent')::date > due_date + 2)::int as late
    from closed`;
  let trust = "green";
  if (o.maxdays > 30) trust = "red";
  else if (o.maxdays > 3) trust = "yellow";
  else if (h.closed >= 2 && h.late / h.closed > 0.34) trust = "yellow";
  await sql`update customers set trust_auto = ${trust} where id = ${customerId} and shop_id = ${shopId}`;
  return trust;
}

export type ScheduleRow = { due: string; amount: number };

export async function createDebt(p: {
  shopId: number;
  customerId: number;
  userId: number;
  currency: string;
  amount: number;
  items?: { name: string; qty: number; price: number }[] | null;
  note?: string | null;
  receiptPhotoId?: number | null;
  schedule: ScheduleRow[];
  settings: any;
}) {
  const cfg = reminderCfg(p.settings);
  const today = todayStr();
  return await sql.begin(async (tx) => {
    const [d] = await tx<{ id: number }[]>`
      insert into debts (shop_id, customer_id, currency, amount, items, note, receipt_photo_id, created_by)
      values (${p.shopId}, ${p.customerId}, ${p.currency}, ${p.amount}, ${p.items ? tx.json(p.items as any) : null},
        ${p.note || null}, ${p.receiptPhotoId || null}, ${p.userId})
      returning id`;
    let seq = 1;
    for (const s of p.schedule) {
      await tx`insert into installments (debt_id, shop_id, customer_id, seq, due_date, amount, reminder_stage)
        values (${d.id}, ${p.shopId}, ${p.customerId}, ${seq++}, ${s.due}, ${round2(s.amount)}, ${reminderStage(s.due, today, cfg)})`;
    }
    await tx`update customers set use_count = use_count + 1, last_used_at = now() where id = ${p.customerId}`;
    return d.id;
  });
}

export class LedgerError extends Error {}

/**
 * To'lovni qarzlarga taqsimlaydi: avval tanlangan qarz (agar berilsa), keyin eng eski muddatdan boshlab.
 */
export async function recordPayment(p: {
  shopId: number;
  customerId: number;
  userId: number;
  currency: string;
  amount: number;
  method: string;
  note?: string | null;
  debtId?: number | null;
}) {
  return await sql.begin(async (tx) => {
    const open = await tx<{ id: number; debt_id: number; rest: number; due_date: string }[]>`
      select i.id, i.debt_id, (i.amount - i.paid) as rest, i.due_date::text as due_date
      from installments i join debts d on d.id = i.debt_id
      where d.shop_id = ${p.shopId} and d.customer_id = ${p.customerId} and d.deleted_at is null
        and d.currency = ${p.currency} and i.paid < i.amount
      order by (case when i.debt_id = ${p.debtId || 0} then 0 else 1 end), i.due_date, i.debt_id, i.seq
      for update of i`;
    const total = round2(open.reduce((s, r) => s + Number(r.rest), 0));
    if (p.amount <= 0) throw new LedgerError("bad_amount");
    if (round2(p.amount) > total + 0.001) throw new LedgerError("overpay");
    const [pay] = await tx<{ id: number }[]>`
      insert into payments (shop_id, customer_id, currency, amount, method, note, created_by)
      values (${p.shopId}, ${p.customerId}, ${p.currency}, ${round2(p.amount)}, ${p.method}, ${p.note || null}, ${p.userId})
      returning id`;
    let left = round2(p.amount);
    const allocs: { installment_id: number; debt_id: number; amount: number }[] = [];
    for (const r of open) {
      if (left <= 0) break;
      const take = round2(Math.min(left, Number(r.rest)));
      await tx`update installments set paid = paid + ${take} where id = ${r.id}`;
      await tx`insert into allocations (payment_id, installment_id, amount) values (${pay.id}, ${r.id}, ${take})`;
      allocs.push({ installment_id: r.id, debt_id: r.debt_id, amount: take });
      left = round2(left - take);
    }
    await tx`update customers set use_count = use_count + 1, last_used_at = now() where id = ${p.customerId}`;
    return { paymentId: pay.id, allocations: allocs, remaining: round2(total - p.amount) };
  });
}

export async function reversePayment(shopId: number, paymentId: number, userId: number) {
  return await sql.begin(async (tx) => {
    const [pay] = await tx`select id, deleted_at from payments where id=${paymentId} and shop_id=${shopId} for update`;
    if (!pay || pay.deleted_at) throw new LedgerError("not_found");
    const al = await tx<{ installment_id: number; amount: number }[]>`select installment_id, amount from allocations where payment_id=${paymentId}`;
    for (const a of al) await tx`update installments set paid = greatest(paid - ${a.amount}, 0) where id = ${a.installment_id}`;
    await tx`update payments set deleted_at = now(), deleted_by = ${userId} where id = ${paymentId}`;
  });
}

export async function restorePayment(shopId: number, paymentId: number) {
  return await sql.begin(async (tx) => {
    const [pay] = await tx`select id, deleted_at from payments where id=${paymentId} and shop_id=${shopId} for update`;
    if (!pay || !pay.deleted_at) throw new LedgerError("not_found");
    const al = await tx<{ installment_id: number; amount: number; rest: number; ddel: any }[]>`
      select a.installment_id, a.amount, (i.amount - i.paid) as rest, d.deleted_at as ddel
      from allocations a join installments i on i.id = a.installment_id join debts d on d.id = i.debt_id
      where a.payment_id = ${paymentId}`;
    for (const a of al) if (a.ddel || Number(a.rest) + 0.001 < Number(a.amount)) throw new LedgerError("cannot_restore");
    for (const a of al) await tx`update installments set paid = paid + ${a.amount} where id = ${a.installment_id}`;
    await tx`update payments set deleted_at = null, deleted_by = null where id = ${paymentId}`;
  });
}

/** Bo'lib to'lash grafigi: summani n bo'lakka teng bo'ladi, oxirgi bo'lak qoldiqni oladi. */
export function splitSchedule(total: number, n: number, firstDue: string, stepMonths: number, addMonthsFn: (d: string, n: number) => string, currency: string): ScheduleRow[] {
  const unit = currency === "USD" ? 0.01 : 1000;
  const base = Math.floor(total / n / unit) * unit;
  const rows: ScheduleRow[] = [];
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const amt = i === n - 1 ? round2(total - acc) : base;
    acc = round2(acc + amt);
    rows.push({ due: addMonthsFn(firstDue, i * stepMonths), amount: amt });
  }
  return rows;
}

export { addDays, toDateStr };
