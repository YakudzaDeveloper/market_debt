import { sql } from "./db";
import { t } from "./i18n";
import { fmtMoney } from "./money";
import { fmtDate, todayStr, diffDays } from "./dates";
import { sendMessage, esc, APP_URL, BOT_USERNAME } from "./telegram";
import { customerBalance } from "./ledger";

export type TplKind = "before" | "today" | "overdue";

export function fillTpl(tpl: string, vars: Record<string, string | number>) {
  let s = tpl;
  for (const [k, v] of Object.entries(vars)) s = s.split("{" + k + "}").join(String(v));
  return s;
}

export function reminderTemplate(settings: any, lang: string, kind: TplKind): string {
  const custom = settings?.templates?.[lang]?.[kind];
  return custom && String(custom).trim() ? String(custom) : t(lang, "tpl." + kind);
}

export function balanceText(b: { UZS: number; USD: number }, lang: string) {
  const parts: string[] = [];
  if (b.UZS > 0 || !b.USD) parts.push(fmtMoney(b.UZS, "UZS", lang));
  if (b.USD > 0) parts.push(fmtMoney(b.USD, "USD", lang));
  return parts.join(" + ");
}

/** Mijoz uchun eslatma matni (bot ulanmagan bo'lsa ham "nusxa olish" uchun ishlatiladi). */
export async function reminderTextFor(shopId: number, customerId: number): Promise<{ text: string; lang: string } | null> {
  const [c] = await sql`select c.*, s.name as shop_name, s.settings from customers c join shops s on s.id=c.shop_id where c.id=${customerId} and c.shop_id=${shopId}`;
  if (!c) return null;
  const lang = c.lang || "kaa";
  const today = todayStr();
  const rows = await sql<{ due: string; rest: number; currency: string }[]>`
    select i.due_date::text as due, (i.amount - i.paid) as rest, d.currency
    from installments i join debts d on d.id=i.debt_id
    where d.customer_id=${customerId} and d.shop_id=${shopId} and d.deleted_at is null and i.paid < i.amount
    order by i.due_date`;
  if (!rows.length) return { text: t(lang, "tpl.nodebt", { name: c.name, shop: c.shop_name }), lang };
  const first = rows[0];
  const days = diffDays(today, first.due);
  const kind: TplKind = days > 0 ? "before" : days === 0 ? "today" : "overdue";
  const dueSum = rows.filter((r) => r.due === first.due && r.currency === first.currency).reduce((s, r) => s + Number(r.rest), 0);
  const total = balanceText(await customerBalance(shopId, customerId), lang);
  const text = fillTpl(reminderTemplate(c.settings, lang, kind), {
    name: c.name,
    shop: c.shop_name,
    amount: fmtMoney(dueSum, first.currency, lang),
    date: fmtDate(first.due),
    days: Math.abs(days),
    total,
    phone: c.settings?.phone || "",
  });
  return { text, lang };
}

export async function notifyDebtCreated(debtId: number) {
  const [d] = await sql`
    select d.*, c.tg_chat_id, c.lang, c.name as cname, s.name as shop_name,
      (select min(due_date)::text from installments where debt_id=d.id) as due,
      (select count(*)::int from installments where debt_id=d.id) as n
    from debts d join customers c on c.id=d.customer_id join shops s on s.id=d.shop_id where d.id=${debtId}`;
  if (!d || !d.tg_chat_id) return false;
  const lang = d.lang || "kaa";
  const bal = await customerBalance(d.shop_id, d.customer_id);
  let text = t(lang, "bot.debt_new", {
    shop: esc(d.shop_name),
    amount: fmtMoney(Number(d.amount), d.currency, lang),
    date: fmtDate(d.due),
  });
  if (d.n > 1) text += "\n" + t(lang, "bot.debt_parts", { n: d.n });
  if (Array.isArray(d.items) && d.items.length) {
    text += "\n\n" + d.items.map((it: any) => `• ${esc(it.name)} — ${it.qty} × ${fmtMoney(Number(it.price), d.currency, lang)}`).join("\n");
  }
  text += "\n\n" + t(lang, "bot.total_debt", { total: balanceText(bal, lang) });
  text += "\n\n<b>" + t(lang, "bot.confirm_q") + "</b>";
  const ok = await sendMessage(d.tg_chat_id, text, {
    buttons: [[
      { text: "✅ " + t(lang, "bot.yes"), callback_data: `cf:${debtId}:y` },
      { text: "❌ " + t(lang, "bot.no"), callback_data: `cf:${debtId}:n` },
    ]],
  });
  if (ok) await sql`update debts set confirm_status='pending' where id=${debtId}`;
  return ok;
}

export async function notifyPayment(paymentId: number) {
  const [p] = await sql`
    select p.*, c.tg_chat_id, c.lang, s.name as shop_name from payments p
    join customers c on c.id=p.customer_id join shops s on s.id=p.shop_id where p.id=${paymentId}`;
  if (!p || !p.tg_chat_id) return false;
  const lang = p.lang || "kaa";
  const bal = await customerBalance(p.shop_id, p.customer_id);
  const text = t(lang, "bot.payment_ok", {
    shop: esc(p.shop_name),
    amount: fmtMoney(Number(p.amount), p.currency, lang),
    rest: balanceText(bal, lang),
  });
  return sendMessage(p.tg_chat_id, text);
}

export async function notifyOwners(shopId: number, text: string, buttons?: any) {
  const owners = await sql<{ tg_id: number; lang: string }[]>`
    select u.tg_id, u.lang from members m join users u on u.id=m.user_id
    where m.shop_id=${shopId} and m.role='owner' and m.active and u.tg_id is not null`;
  for (const o of owners) await sendMessage(o.tg_id, text, buttons ? { buttons } : {});
}

export function appButton(lang: string, path = "/app") {
  return { text: "📒 " + t(lang, "bot.open_app"), web_app: { url: APP_URL() + "/tg?next=" + encodeURIComponent(path) } };
}

export function customerLink(token: string) {
  return `https://t.me/${BOT_USERNAME()}?start=c_${token}`;
}
