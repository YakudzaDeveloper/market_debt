import { SignJWT, jwtVerify } from "jose";
import { NextRequest } from "next/server";
import { sql } from "./db";
import { todayStr } from "./dates";

const secret = () =>
  new TextEncoder().encode(process.env.SESSION_SECRET || (process.env.BOT_TOKEN || "dev") + ":session");

export const COOKIE = "qd_s";

export async function signSession(uid: number): Promise<string> {
  return new SignJWT({ uid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("90d")
    .sign(secret());
}

export async function readToken(req: NextRequest): Promise<number | null> {
  const h = req.headers.get("authorization");
  const tok = h?.startsWith("Bearer ") ? h.slice(7) : req.cookies.get(COOKIE)?.value;
  if (!tok) return null;
  try {
    const { payload } = await jwtVerify(tok, secret());
    return Number(payload.uid) || null;
  } catch {
    return null;
  }
}

export type Perms = {
  delete: boolean; // qarz/to'lovni o'chirish
  edit: boolean; // qarzni tahrirlash
  reports: boolean; // umumiy daromad va hisobotlar
  payments: boolean; // to'lov qabul qilish
  customers: boolean; // mijoz qo'shish/tahrirlash
  suppliers: boolean; // ta'minotchilar bo'limi
};

export const OWNER_PERMS: Perms = { delete: true, edit: true, reports: true, payments: true, customers: true, suppliers: true };
export const SELLER_DEFAULT: Perms = { delete: false, edit: false, reports: false, payments: true, customers: true, suppliers: false };

export type User = { id: number; tg_id: number | null; phone: string | null; name: string | null; lang: string | null };

export type Ctx = {
  user: User;
  isSuper: boolean;
  shop: {
    id: number;
    name: string;
    paid_until: string;
    blocked: boolean;
    settings: any;
    readOnly: boolean;
    expired: boolean;
  } | null;
  member: { id: number; role: "owner" | "seller"; perms: Perms } | null;
  shops: { id: number; name: string; role: string }[];
};

export class HttpError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

export function isSuperTg(tgId: number | null | undefined) {
  return !!tgId && String(tgId) === String(process.env.SUPER_ADMIN_TG_ID || "");
}

export async function getCtx(req: NextRequest): Promise<Ctx | null> {
  const uid = await readToken(req);
  if (!uid) return null;
  const [user] = await sql<User[]>`select id, tg_id, phone, name, lang from users where id = ${uid}`;
  if (!user) return null;
  const shops = await sql<{ id: number; name: string; role: string; perms: any; mid: number; paid_until: any; blocked: boolean; settings: any }[]>`
    select s.id, s.name, m.role, m.perms, m.id as mid, s.paid_until::text as paid_until, s.blocked, s.settings
    from members m join shops s on s.id = m.shop_id
    where m.user_id = ${uid} and m.active = true
    order by m.id`;
  const want = Number(req.headers.get("x-shop") || req.cookies.get("qd_shop")?.value || 0);
  const cur = shops.find((s) => s.id === want) || shops[0];
  const ctx: Ctx = {
    user,
    isSuper: isSuperTg(user.tg_id),
    shop: null,
    member: null,
    shops: shops.map((s) => ({ id: s.id, name: s.name, role: s.role })),
  };
  if (cur) {
    const expired = cur.paid_until < todayStr();
    ctx.shop = {
      id: cur.id,
      name: cur.name,
      paid_until: cur.paid_until,
      blocked: cur.blocked,
      settings: cur.settings || {},
      expired,
      readOnly: expired || cur.blocked,
    };
    const perms = cur.role === "owner" ? OWNER_PERMS : { ...SELLER_DEFAULT, ...(cur.perms || {}) };
    ctx.member = { id: cur.mid, role: cur.role as any, perms };
  }
  return ctx;
}

/** Do'kon a'zosi bo'lishi shart. perm berilsa — huquq ham tekshiriladi. write=true bo'lsa — obuna faol bo'lishi kerak. */
export async function requireShop(req: NextRequest, opts: { perm?: keyof Perms; owner?: boolean; write?: boolean } = {}) {
  const ctx = await getCtx(req);
  if (!ctx) throw new HttpError(401, "unauthorized");
  if (!ctx.shop || !ctx.member) throw new HttpError(403, "no_shop");
  if (ctx.shop.blocked) throw new HttpError(403, "blocked");
  if (opts.owner && ctx.member.role !== "owner") throw new HttpError(403, "forbidden");
  if (opts.perm && !ctx.member.perms[opts.perm]) throw new HttpError(403, "forbidden");
  if (opts.write && ctx.shop.readOnly) throw new HttpError(402, "read_only");
  return ctx as Ctx & { shop: NonNullable<Ctx["shop"]>; member: NonNullable<Ctx["member"]> };
}

export async function requireSuper(req: NextRequest) {
  const ctx = await getCtx(req);
  if (!ctx) throw new HttpError(401, "unauthorized");
  if (!ctx.isSuper) throw new HttpError(403, "forbidden");
  return ctx;
}
