import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { sql } from "@/lib/db";
import { normPhone } from "@/lib/phone";
import { sendMessage } from "@/lib/telegram";
import { t } from "@/lib/i18n";
import crypto from "crypto";

export const POST = route(async (req: NextRequest) => {
  const { phone } = await body(req);
  const p = normPhone(phone);
  if (!p) bad("bad_phone");
  const [u] = await sql`select id, tg_id, lang from users where phone=${p}`;
  if (!u || !u.tg_id) bad("phone_not_found");
  const [recent] = await sql`select count(*)::int as n from login_codes where user_id=${u.id} and created_at > now() - interval '60 seconds'`;
  if (recent.n > 0) bad("too_fast");
  const code = String(crypto.randomInt(100000, 1000000));
  await sql`insert into login_codes (user_id, code, expires_at) values (${u.id}, ${code}, now() + interval '5 minutes')`;
  const ok = await sendMessage(u.tg_id, t(u.lang, "bot.login_code", { code: `<code>${code}</code>` }));
  if (!ok) bad("send_failed");
  return { ok: true };
});
