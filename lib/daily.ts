import { sql } from "./db";
import { t } from "./i18n";
import { fmtMoney } from "./money";
import { fmtDate, todayStr, tashkentHour, diffDays, addDays } from "./dates";
import { sendMessage, esc } from "./telegram";
import { reminderCfg, reminderStage } from "./ledger";
import { fillTpl, reminderTemplate, balanceText, appButton, TplKind } from "./notify";
import { fmtPhone } from "./phone";

export const QUIET_FROM = 9; // 09:00
export const QUIET_TO = 20; // 20:00

export async function getKv<T = any>(key: string, def: T): Promise<T> {
  const [r] = await sql`select value from kv where key=${key}`;
  return r ? (r.value as T) : def;
}
export async function setKv(key: string, value: any) {
  await sql`insert into kv (key, value) values (${key}, ${sql.json(value)}) on conflict (key) do update set value = excluded.value`;
}

/** Kunlik ish. Kuniga faqat bir marta bajariladi (kv.last_daily orqali). */
export async function runDaily(opts: { force?: boolean } = {}) {
  const today = todayStr();
  const hour = tashkentHour();
  if (!opts.force && (hour < QUIET_FROM || hour >= QUIET_TO)) return { skipped: "quiet_hours" };
  const claim = await sql`
    insert into kv (key, value) values ('last_daily', ${sql.json(today)})
    on conflict (key) do update set value = excluded.value where kv.value <> excluded.value
    returning key`;
  if (!claim.length && !opts.force) return { skipped: "already_ran" };

  const stats = { reminders: 0, digests: 0, subs: 0 };
  const shops = await sql`select * from shops where not blocked`;
  for (const shop of shops) {
    const active = toStr(shop.paid_until) >= today;
    await recomputeTrustShop(shop.id, today);
    if (active) {
      stats.reminders += await customerReminders(shop, today);
      stats.digests += await ownerDigest(shop, today);
    }
    stats.subs += await subscriptionNotice(shop, today);
  }
  await adminDigest(today);
  return { ok: true, today, ...stats };
}

function toStr(d: any) {
  return d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);
}

export async function recomputeTrustShop(shopId: number, today: string) {
  await sql`
    with od as (
      select d.customer_id, max(${today}::date - i.due_date) as maxdays
      from installments i join debts d on d.id = i.debt_id
      where d.shop_id = ${shopId} and d.deleted_at is null and i.paid < i.amount and i.due_date < ${today}::date
      group by d.customer_id),
    cl as (
      select i.id, d.customer_id, i.due_date, max(p.paid_at) as last_paid
      from installments i join debts d on d.id = i.debt_id
      join allocations a on a.installment_id = i.id
      join payments p on p.id = a.payment_id and p.deleted_at is null
      where d.shop_id = ${shopId} and d.deleted_at is null and i.paid >= i.amount
      group by i.id, d.customer_id, i.due_date),
    lt as (
      select customer_id, count(*) as closed,
        count(*) filter (where (last_paid at time zone 'Asia/Tashkent')::date > due_date + 2) as late
      from cl group by customer_id)
    update customers c set trust_auto = case
        when coalesce(od.maxdays, 0) > 30 then 'red'
        when coalesce(od.maxdays, 0) > 3 then 'yellow'
        when coalesce(lt.closed, 0) >= 2 and lt.late::float / lt.closed > 0.34 then 'yellow'
        else 'green' end
    from customers c2
    left join od on od.customer_id = c2.id
    left join lt on lt.customer_id = c2.id
    where c.id = c2.id and c2.shop_id = ${shopId}`;
}

async function customerReminders(shop: any, today: string) {
  const cfg = reminderCfg(shop.settings);
  const rows = await sql<{ id: number; customer_id: number; due: string; rest: number; currency: string; stage: number | null; chat: number | null; lang: string; name: string }[]>`
    select i.id, i.customer_id, i.due_date::text as due, (i.amount - i.paid) as rest, d.currency, i.reminder_stage as stage,
      c.tg_chat_id as chat, c.lang, c.name
    from installments i join debts d on d.id = i.debt_id join customers c on c.id = i.customer_id
    where i.shop_id = ${shop.id} and d.deleted_at is null and c.deleted_at is null and i.paid < i.amount
      and i.due_date <= ${addDays(today, 31)}::date
    order by i.due_date`;
  const byCustomer = new Map<number, { rows: typeof rows; ids: { id: number; stage: number }[] }>();
  for (const r of rows) {
    const st = reminderStage(r.due, today, cfg);
    if (st === null) continue;
    if (r.stage !== null && st <= r.stage) continue;
    const g = byCustomer.get(r.customer_id) || { rows: [] as any, ids: [] as { id: number; stage: number }[] };
    g.rows.push(r);
    g.ids.push({ id: r.id, stage: st });
    byCustomer.set(r.customer_id, g);
  }
  let sent = 0;
  for (const [cid, g] of byCustomer) {
    const r0 = g.rows[0];
    if (cfg.enabled && r0.chat) {
      const lang = r0.lang || "kaa";
      const days = diffDays(today, r0.due);
      const kind: TplKind = days > 0 ? "before" : days === 0 ? "today" : "overdue";
      const sum = g.rows.filter((r) => r.currency === r0.currency).reduce((s, r) => s + Number(r.rest), 0);
      const bal = await sql<{ currency: string; rest: number }[]>`
        select d.currency, sum(i.amount - i.paid) as rest from installments i join debts d on d.id=i.debt_id
        where d.customer_id=${cid} and d.deleted_at is null group by d.currency`;
      const b = { UZS: 0, USD: 0 } as any;
      for (const x of bal) b[x.currency] = Number(x.rest);
      const text = fillTpl(reminderTemplate(shop.settings, lang, kind), {
        name: esc(r0.name),
        shop: esc(shop.name),
        amount: fmtMoney(sum, r0.currency, lang),
        date: fmtDate(r0.due),
        days: Math.abs(days),
        total: balanceText(b, lang),
        phone: shop.phone ? fmtPhone(shop.phone) : "",
      });
      const ok = await sendMessage(r0.chat, text);
      await sql`insert into reminders_log (shop_id, customer_id, kind, ok) values (${shop.id}, ${cid}, ${kind}, ${ok})`;
      if (ok) sent++;
    }
    for (const x of g.ids) await sql`update installments set reminder_stage = ${x.stage}, reminded_at = ${today} where id = ${x.id}`;
  }
  return sent;
}

async function ownerDigest(shop: any, today: string) {
  if (shop.settings?.digest === false) return 0;
  const owners = await sql<{ tg_id: number; lang: string }[]>`
    select u.tg_id, u.lang from members m join users u on u.id = m.user_id
    where m.shop_id = ${shop.id} and m.role = 'owner' and m.active and u.tg_id is not null`;
  if (!owners.length) return 0;
  const agg = await sql<{ cid: number; name: string; phone: string; currency: string; due_today: number; overdue: number }[]>`
    select c.id as cid, c.name, c.phone, d.currency,
      sum(case when i.due_date = ${today}::date then i.amount - i.paid else 0 end) as due_today,
      sum(case when i.due_date < ${today}::date then i.amount - i.paid else 0 end) as overdue
    from installments i join debts d on d.id = i.debt_id join customers c on c.id = i.customer_id
    where i.shop_id = ${shop.id} and d.deleted_at is null and c.deleted_at is null and i.paid < i.amount and i.due_date <= ${today}::date
    group by c.id, c.name, c.phone, d.currency`;
  const todayL = agg.filter((a) => Number(a.due_today) > 0);
  const overL = agg.filter((a) => Number(a.overdue) > 0).sort((a, b) => Number(b.overdue) - Number(a.overdue));
  // ta'minotchi qarzlari
  const sup = await sql<{ id: number; name: string; rest: number; currency: string; due: string; stage: number | null }[]>`
    select sd.id, s.name, (sd.amount - sd.paid) as rest, sd.currency, sd.due_date::text as due, sd.reminder_stage as stage
    from supplier_debts sd join suppliers s on s.id = sd.supplier_id
    where sd.shop_id = ${shop.id} and sd.deleted_at is null and sd.paid < sd.amount and sd.due_date <= ${addDays(today, 3)}::date
    order by sd.due_date`;
  const supCfg = { enabled: true, before: [3, 1], onDay: true, overdueEvery: 3 };
  const supDue = sup.filter((s) => {
    const st = reminderStage(s.due, today, supCfg);
    return st !== null && (s.stage === null || st > s.stage);
  });
  if (!todayL.length && !overL.length && !supDue.length) return 0;

  type AggRow = (typeof agg)[number];
  const sumBy = (list: AggRow[], key: "due_today" | "overdue", cur: string) =>
    list.filter((a) => a.currency === cur).reduce((s, a) => s + Number(a[key]), 0);
  const uniq = (list: AggRow[]) => new Set(list.map((a) => a.cid)).size;

  for (const o of owners) {
    const lang = o.lang || "kaa";
    const money = (list: AggRow[], key: "due_today" | "overdue") => {
      const parts = [fmtMoney(sumBy(list, key, "UZS"), "UZS", lang)];
      const usd = sumBy(list, key, "USD");
      if (usd) parts.push(fmtMoney(usd, "USD", lang));
      return parts.join(" + ");
    };
    let text = `☀️ <b>${esc(shop.name)}</b> — ${fmtDate(today)}\n\n`;
    text += "📅 " + t(lang, "bot.digest_today", { n: uniq(todayL), sum: money(todayL, "due_today") }) + "\n";
    text += "🔴 " + t(lang, "bot.digest_overdue", { n: uniq(overL), sum: money(overL, "overdue") }) + "\n";
    const list = [...todayL.map((a) => ({ ...a, v: Number(a.due_today), mark: "📅" })), ...overL.map((a) => ({ ...a, v: Number(a.overdue), mark: "🔴" }))].slice(0, 12);
    if (list.length) {
      text += "\n" + list.map((a) => `${a.mark} <b>${esc(a.name)}</b> — ${fmtMoney(a.v, a.currency, lang)}${a.phone ? "\n     📞 " + fmtPhone(a.phone) : ""}`).join("\n");
    }
    if (supDue.length) {
      text += "\n\n🚚 <b>" + t(lang, "bot.digest_suppliers") + "</b>\n";
      text += supDue.map((s) => `• ${esc(s.name)} — ${fmtMoney(Number(s.rest), s.currency, lang)} (${fmtDate(s.due)})`).join("\n");
    }
    const buttons: any[][] = [];
    const callList = list.filter((a) => a.phone).slice(0, 6);
    for (let i = 0; i < callList.length; i += 2) {
      buttons.push(callList.slice(i, i + 2).map((a) => ({ text: "📞 " + a.name.slice(0, 18), web_app: { url: appButton(lang).web_app.url.replace(/next=[^&]*/, "next=" + encodeURIComponent("/app/customers/" + a.cid)) } })));
    }
    buttons.push([appButton(lang, "/app/customers?f=overdue")]);
    await sendMessage(o.tg_id, text, { buttons });
  }
  for (const s of supDue) {
    const st = reminderStage(s.due, today, supCfg);
    await sql`update supplier_debts set reminder_stage = ${st} where id = ${s.id}`;
  }
  return 1;
}

async function subscriptionNotice(shop: any, today: string) {
  const until = toStr(shop.paid_until);
  const left = diffDays(today, until);
  if (![3, 1, 0, -1].includes(left)) return 0;
  const price = await getKv<any>("settings", {});
  const owners = await sql<{ tg_id: number; lang: string }[]>`
    select u.tg_id, u.lang from members m join users u on u.id = m.user_id
    where m.shop_id = ${shop.id} and m.role = 'owner' and m.active and u.tg_id is not null`;
  for (const o of owners) {
    const lang = o.lang || "kaa";
    let text = left >= 0 ? t(lang, "bot.sub_soon", { shop: esc(shop.name), date: fmtDate(until), days: left }) : t(lang, "bot.sub_expired", { shop: esc(shop.name) });
    if (price.payInfo) text += "\n\n" + esc(price.payInfo);
    if (price.support) text += "\n" + t(lang, "bot.support", { contact: esc(price.support) });
    await sendMessage(o.tg_id, text);
  }
  return 1;
}

async function adminDigest(today: string) {
  const adminId = process.env.SUPER_ADMIN_TG_ID;
  if (!adminId) return;
  const soon = await sql`select name, paid_until::text as until from shops where not blocked and is_demo = false
    and paid_until between ${addDays(today, -1)}::date and ${addDays(today, 3)}::date order by paid_until`;
  if (!soon.length) return;
  const [u] = await sql`select lang from users where tg_id = ${adminId}`;
  const lang = u?.lang || "uz";
  const text = "🗓 <b>" + t(lang, "bot.admin_expiring") + "</b>\n" + soon.map((s) => `• ${esc(s.name)} — ${fmtDate(s.until)}`).join("\n");
  await sendMessage(adminId, text, { buttons: [[{ text: "⚙️ Admin", web_app: { url: appButton(lang).web_app.url.replace(/next=[^&]*/, "next=%2Fadmin") } }]] });
}

/** Har qanday so'rovda chaqiriladi: agar bugun cron ishlamagan bo'lsa (09–20 oralig'ida) — ishga tushiradi. */
export async function maybeRunDaily() {
  try {
    const h = tashkentHour();
    if (h < QUIET_FROM || h >= QUIET_TO) return;
    const last = await getKv<string>("last_daily", "");
    if (last === todayStr()) return;
    await runDaily();
  } catch (e) {
    console.error("maybeRunDaily", e);
  }
}
