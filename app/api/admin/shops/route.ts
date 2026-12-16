import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireSuper } from "@/lib/auth";
import { sql } from "@/lib/db";
import { normPhone } from "@/lib/phone";
import { addDays, todayStr } from "@/lib/dates";
import { getKv } from "@/lib/daily";
import { audit } from "@/lib/audit";

/** Bosh admin yangi do'kon qo'shadi: egasi telefon raqami bo'yicha (botga kirganda avtomatik ulanadi). */
export const POST = route(async (req: NextRequest) => {
  const ctx = await requireSuper(req);
  const b = await body(req);
  const name = String(b.name || "").trim();
  const phone = normPhone(b.ownerPhone);
  if (name.length < 2) bad("bad_name");
  if (!phone) bad("bad_phone");
  const g = await getKv<any>("settings", {});
  const days = Number(b.days ?? g.trialDays ?? 14);
  let [u] = await sql`select id from users where phone=${phone}`;
  if (!u) [u] = await sql`insert into users (phone, name) values (${phone}, ${String(b.ownerName || "").trim() || null}) returning id`;
  const [s] = await sql`insert into shops (name, address, phone, owner_user_id, paid_until, settings)
    values (${name}, ${String(b.address || "") || null}, ${phone}, ${u.id}, ${addDays(todayStr(), days)}, ${sql.json({ usd: false })}) returning id`;
  await sql`insert into members (shop_id, user_id, role, display_name) values (${s.id}, ${u.id}, 'owner', ${String(b.ownerName || "") || null})
    on conflict (shop_id, user_id) do nothing`;
  await audit(s.id, ctx.user.id, "create", "shop", s.id, { by: "admin" });
  return { ok: true, id: s.id };
});
