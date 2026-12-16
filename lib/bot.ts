import { sql } from "./db";
import { t, normLang, LANGS, LANG_NAMES } from "./i18n";
import { tg, sendMessage, esc, APP_URL } from "./telegram";
import { normPhone } from "./phone";
import { fmtMoney } from "./money";
import { fmtDate } from "./dates";
import { appButton, notifyOwners, balanceText } from "./notify";
import { customerBalance } from "./ledger";
import { audit } from "./audit";
import { isSuperTg } from "./auth";

type TgUser = { id: number; first_name?: string; last_name?: string; language_code?: string };

function guessLang(code?: string) {
  if (!code) return "kaa";
  if (code.startsWith("ru")) return "ru";
  if (code.startsWith("uz")) return "uz";
  if (code.startsWith("en")) return "en";
  return "kaa";
}

export async function upsertUser(from: TgUser) {
  const name = [from.first_name, from.last_name].filter(Boolean).join(" ") || null;
  const [u] = await sql`
    insert into users (tg_id, name) values (${from.id}, ${name})
    on conflict (tg_id) do update set name = coalesce(users.name, excluded.name)
    returning *`;
  return u;
}

function langKeyboard() {
  return [
    [{ text: "🇺🇿 " + LANG_NAMES.kaa, callback_data: "lang:kaa" }, { text: "🇺🇿 " + LANG_NAMES.uz, callback_data: "lang:uz" }],
    [{ text: "🇷🇺 " + LANG_NAMES.ru, callback_data: "lang:ru" }, { text: "🇬🇧 " + LANG_NAMES.en, callback_data: "lang:en" }],
  ];
}

async function mainMenu(chatId: number, user: any) {
  const lang = normLang(user.lang);
  const shops = await sql`select s.name, m.role from members m join shops s on s.id=m.shop_id where m.user_id=${user.id} and m.active`;
  const custs = await sql`select count(*)::int as n from customers where tg_chat_id=${chatId} and deleted_at is null`;
  const buttons: any[][] = [];
  let text = t(lang, "bot.welcome");
  if (shops.length) {
    text += "\n\n" + t(lang, "bot.you_are_member", { shops: shops.map((s: any) => "«" + esc(s.name) + "»").join(", ") });
    buttons.push([appButton(lang)]);
  } else if (isSuperTg(chatId)) {
    buttons.push([appButton(lang, "/admin")]);
  }
  if (custs[0].n > 0) buttons.push([{ text: "💰 " + t(lang, "bot.my_debts"), callback_data: "my" }]);
  if (!shops.length) {
    text += "\n\n" + t(lang, "bot.open_shop_hint");
    buttons.push([{ text: "🏪 " + t(lang, "bot.open_shop"), web_app: { url: APP_URL() + "/tg?next=%2Fapp" } }]);
  }
  buttons.push([{ text: "🌐 " + t(lang, "bot.change_lang"), callback_data: "langmenu" }]);
  await sendMessage(chatId, text, { buttons });
  if (!user.phone) {
    await sendMessage(chatId, t(lang, "bot.share_phone"), {
      replyKeyboard: { keyboard: [[{ text: "📱 " + t(lang, "bot.share_phone_btn"), request_contact: true }]], resize_keyboard: true, one_time_keyboard: true },
    });
  }
}

async function myDebts(chatId: number, lang: string) {
  const custs = await sql`select c.id, c.shop_id, s.name as shop from customers c join shops s on s.id=c.shop_id where c.tg_chat_id=${chatId} and c.deleted_at is null`;
  if (!custs.length) return sendMessage(chatId, t(lang, "bot.no_link"));
  const parts: string[] = [];
  for (const c of custs) {
    const bal = await customerBalance(c.shop_id, c.id);
    const rows = await sql`select i.due_date::text as due, (i.amount-i.paid) as rest, d.currency, d.confirm_status
      from installments i join debts d on d.id=i.debt_id where d.customer_id=${c.id} and d.deleted_at is null and i.paid<i.amount order by i.due_date limit 10`;
    let s = `🏪 <b>${esc(c.shop)}</b>\n` + t(lang, "bot.total_debt", { total: balanceText(bal, lang) });
    if (rows.length) s += "\n" + rows.map((r: any) => `• ${fmtDate(r.due)} — ${fmtMoney(Number(r.rest), r.currency, lang)}${r.confirm_status === "confirmed" ? " ✅" : ""}`).join("\n");
    parts.push(s);
  }
  return sendMessage(chatId, parts.join("\n\n"));
}

async function linkCustomer(chatId: number, user: any, token: string) {
  const [c] = await sql`select c.*, s.name as shop from customers c join shops s on s.id=c.shop_id where c.link_token=${token} and c.deleted_at is null`;
  const lang = normLang(user.lang);
  if (!c) return sendMessage(chatId, t(lang, "bot.bad_link"));
  await sql`update customers set tg_chat_id=${chatId}, lang=${lang} where id=${c.id}`;
  await audit(c.shop_id, user.id, "link", "customer", c.id, { tg: chatId });
  const bal = await customerBalance(c.shop_id, c.id);
  await sendMessage(chatId, t(lang, "bot.linked", { shop: esc(c.shop), name: esc(c.name) }) + "\n\n" + t(lang, "bot.total_debt", { total: balanceText(bal, lang) }), {
    buttons: [[{ text: "💰 " + t(lang, "bot.my_debts"), callback_data: "my" }], [{ text: "🌐 " + t(lang, "bot.change_lang"), callback_data: "langmenu" }]],
  });
  // do'kon egasiga xabar
  const owners = await sql`select u.tg_id, u.lang from members m join users u on u.id=m.user_id where m.shop_id=${c.shop_id} and m.role='owner' and u.tg_id is not null`;
  for (const o of owners) await sendMessage(o.tg_id, "🔗 " + t(o.lang, "bot.owner_linked", { name: esc(c.name) }));
}

async function joinShop(chatId: number, user: any, token: string) {
  const lang = normLang(user.lang);
  const [inv] = await sql`select i.*, s.name as shop from invites i join shops s on s.id=i.shop_id where i.token=${token}`;
  if (!inv || inv.used_by) return sendMessage(chatId, t(lang, "bot.bad_link"));
  await sql`insert into members (shop_id, user_id, role, perms, display_name) values (${inv.shop_id}, ${user.id}, ${inv.role}, ${sql.json(inv.perms || {})}, ${user.name})
    on conflict (shop_id, user_id) do update set active = true, role = excluded.role, perms = excluded.perms`;
  await sql`update invites set used_by=${user.id} where token=${token}`;
  await audit(inv.shop_id, user.id, "join", "member", user.id, { role: inv.role });
  await sendMessage(chatId, t(lang, "bot.joined", { shop: esc(inv.shop) }), { buttons: [[appButton(lang)]] });
  await notifyOwners(inv.shop_id, "👤 " + t("kaa", "bot.owner_seller_joined", { name: esc(user.name || "") }));
}

async function onContact(msg: any, user: any) {
  const chatId = msg.chat.id;
  const lang = normLang(user.lang);
  if (msg.contact.user_id !== msg.from.id) return sendMessage(chatId, t(lang, "bot.own_contact"));
  const phone = normPhone(msg.contact.phone_number);
  if (!phone) return;
  // bosh admin oldindan telefon bilan qo'shgan foydalanuvchini birlashtirish
  const [other] = await sql`select * from users where phone=${phone} and id<>${user.id}`;
  if (other) {
    if (!other.tg_id) {
      await sql`update members set user_id=${user.id} where user_id=${other.id} and shop_id not in (select shop_id from members where user_id=${user.id})`;
      await sql`delete from members where user_id=${other.id}`;
      await sql`update shops set owner_user_id=${user.id} where owner_user_id=${other.id}`;
      await sql`delete from users where id=${other.id}`;
    } else {
      await sql`update users set phone=null where id=${other.id}`;
    }
  }
  await sql`update users set phone=${phone} where id=${user.id}`;
  user.phone = phone;
  // shu telefon raqamli mijozlarni avtomatik ulash
  const linked = await sql`update customers c set tg_chat_id=${chatId}, lang=${lang}
    from shops s where s.id=c.shop_id and c.phone=${phone} and c.tg_chat_id is null and c.deleted_at is null
    returning c.id, s.name as shop`;
  let text = "✅ " + t(lang, "bot.phone_saved");
  if (linked.length) text += "\n\n" + t(lang, "bot.auto_linked", { shops: linked.map((l: any) => "«" + esc(l.shop) + "»").join(", ") });
  await sendMessage(chatId, text, { replyKeyboard: { remove_keyboard: true } });
  await mainMenu(chatId, user);
}

async function onCallback(cb: any) {
  const from = cb.from as TgUser;
  const user = await upsertUser(from);
  const lang = normLang(user.lang);
  const data: string = cb.data || "";
  const chatId = cb.message?.chat?.id || from.id;
  const answer = (text?: string) => tg("answerCallbackQuery", { callback_query_id: cb.id, text });

  if (data.startsWith("lang:")) {
    const l = normLang(data.slice(5));
    await sql`update users set lang=${l} where id=${user.id}`;
    await sql`update customers set lang=${l} where tg_chat_id=${from.id}`;
    user.lang = l;
    await answer("✅");
    const pending = await sql`select value from kv where key=${"pending_start:" + from.id}`;
    if (pending.length) {
      await sql`delete from kv where key=${"pending_start:" + from.id}`;
      return handleStart(chatId, user, String(pending[0].value));
    }
    return mainMenu(chatId, user);
  }
  if (data === "langmenu") {
    await answer();
    return sendMessage(chatId, "🌐 " + t(lang, "bot.choose_lang"), { buttons: langKeyboard() });
  }
  if (data === "my") {
    await answer();
    return myDebts(chatId, lang);
  }
  if (data.startsWith("cf:")) {
    const [, idS, yn] = data.split(":");
    const id = Number(idS);
    const [d] = await sql`select d.*, c.tg_chat_id, c.name as cname from debts d join customers c on c.id=d.customer_id where d.id=${id}`;
    if (!d || Number(d.tg_chat_id) !== from.id) return answer("—");
    const already = d.confirm_status === "confirmed" || d.confirm_status === "disputed";
    const st = already ? d.confirm_status : yn === "y" ? "confirmed" : "disputed";
    if (already) {
      await answer(t(lang, "bot.already_answered"));
    } else {
      await sql`update debts set confirm_status=${st}, confirmed_at=now() where id=${id}`;
      await audit(d.shop_id, user.id, st === "confirmed" ? "confirm" : "dispute", "debt", id, null);
      await answer(st === "confirmed" ? "✅" : "❌");
      if (st === "disputed") {
        const owners = await sql`select u.tg_id, u.lang from members m join users u on u.id=m.user_id where m.shop_id=${d.shop_id} and m.role='owner' and u.tg_id is not null`;
        for (const o of owners)
          await sendMessage(o.tg_id, "⚠️ " + t(o.lang, "bot.owner_disputed", { name: esc(d.cname), amount: fmtMoney(Number(d.amount), d.currency, o.lang) }), {
            buttons: [[appButton(o.lang, "/app/customers/" + d.customer_id)]],
          });
      }
    }
    const status = st === "confirmed" ? "✅ " + t(lang, "bot.confirmed") : "❌ " + t(lang, "bot.disputed");
    if (cb.message) {
      await tg("editMessageText", {
        chat_id: chatId,
        message_id: cb.message.message_id,
        text: (cb.message.text || "") + "\n\n" + status,
      });
    }
    return;
  }
  return answer();
}

async function handleStart(chatId: number, user: any, payload: string) {
  if (payload.startsWith("c_")) return linkCustomer(chatId, user, payload.slice(2));
  if (payload.startsWith("s_")) return joinShop(chatId, user, payload.slice(2));
  return mainMenu(chatId, user);
}

export async function handleUpdate(upd: any) {
  if (upd.callback_query) return onCallback(upd.callback_query);
  const msg = upd.message;
  if (!msg || !msg.from || msg.chat?.type !== "private") return;
  const user = await upsertUser(msg.from);
  const chatId = msg.chat.id;
  if (msg.contact) return onContact(msg, user);
  const text: string = msg.text || "";
  if (text.startsWith("/start")) {
    const payload = text.split(" ")[1] || "";
    if (!user.lang) {
      // til birinchi kirishda tanlanadi
      const g = guessLang(msg.from.language_code);
      await sql`insert into kv (key, value) values (${"pending_start:" + msg.from.id}, ${sql.json(payload)}) on conflict (key) do update set value=excluded.value`;
      return sendMessage(chatId, t(g, "bot.choose_lang_first"), { buttons: langKeyboard() });
    }
    return handleStart(chatId, user, payload);
  }
  if (text === "/lang") return sendMessage(chatId, "🌐 " + t(user.lang, "bot.choose_lang"), { buttons: langKeyboard() });
  if (text === "/qarz" || text === "/debts") return myDebts(chatId, normLang(user.lang));
  if (!user.lang) return sendMessage(chatId, t(guessLang(msg.from.language_code), "bot.choose_lang_first"), { buttons: langKeyboard() });
  return mainMenu(chatId, user);
}
