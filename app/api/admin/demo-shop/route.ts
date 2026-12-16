import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireSuper } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addDays, todayStr } from "@/lib/dates";
import { loadDemo } from "@/lib/demo";

export const maxDuration = 60;

/** Bosh admin uchun namunaviy do'kon (20 mijoz) yaratadi. */
export const POST = route(async (req: NextRequest) => {
  const ctx = await requireSuper(req);
  const [ex] = await sql`select id from shops where is_demo and owner_user_id=${ctx.user.id}`;
  if (ex) return { ok: true, id: ex.id, existed: true };
  const [s] = await sql`insert into shops (name, address, phone, owner_user_id, paid_until, is_demo, settings)
    values ('Namuna dúkanı', 'Kegeyli, Doslıq máhállesi', '998901234567', ${ctx.user.id}, ${addDays(todayStr(), 3650)}, true, ${sql.json({ usd: true })}) returning id`;
  await sql`insert into members (shop_id, user_id, role, display_name) values (${s.id}, ${ctx.user.id}, 'owner', ${ctx.user.name})`;
  await loadDemo(s.id, ctx.user.id);
  return { ok: true, id: s.id };
});
