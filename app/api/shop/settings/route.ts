import { NextRequest } from "next/server";
import { route, body } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";
import { audit } from "@/lib/audit";
import { normPhone } from "@/lib/phone";
import { reminderCfg } from "@/lib/ledger";
import { t, LANGS } from "@/lib/i18n";

export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { owner: true });
  const [s] = await sql`select id, name, address, phone, paid_until::text as paid_until, settings from shops where id=${ctx.shop.id}`;
  const defaults: any = {};
  for (const l of LANGS) defaults[l] = { before: t(l, "tpl.before"), today: t(l, "tpl.today"), overdue: t(l, "tpl.overdue") };
  return { shop: s, reminders: reminderCfg(s.settings), defaults };
});

export const PATCH = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { owner: true, write: true });
  const b = await body(req);
  const [s] = await sql`select settings from shops where id=${ctx.shop.id}`;
  const st = { ...(s.settings || {}) };
  if (b.reminders) {
    const r = b.reminders;
    st.reminders = {
      enabled: !!r.enabled,
      before: (Array.isArray(r.before) ? r.before : []).map(Number).filter((x: number) => x > 0 && x <= 30).slice(0, 5),
      onDay: !!r.onDay,
      overdueEvery: Math.max(0, Math.min(30, Number(r.overdueEvery) || 0)),
    };
  }
  if (b.templates) {
    const tp: any = {};
    for (const l of LANGS) {
      tp[l] = {};
      for (const k of ["before", "today", "overdue"]) {
        const v = b.templates?.[l]?.[k];
        if (typeof v === "string" && v.trim() && v.trim() !== t(l, "tpl." + k)) tp[l][k] = v.slice(0, 1000);
      }
    }
    st.templates = tp;
  }
  if (typeof b.usd === "boolean") st.usd = b.usd;
  if (typeof b.digest === "boolean") st.digest = b.digest;
  await sql`update shops set
      name = ${String(b.name ?? "").trim() || sql`name` as any},
      address = ${b.address !== undefined ? String(b.address).slice(0, 200) : sql`address` as any},
      phone = ${b.phone !== undefined ? normPhone(b.phone) : sql`phone` as any},
      settings = ${sql.json(st)}
    where id=${ctx.shop.id}`;
  await audit(ctx.shop.id, ctx.user.id, "update", "settings", ctx.shop.id, { keys: Object.keys(b) });
  return { ok: true };
});
