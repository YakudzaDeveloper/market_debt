import { NextRequest, NextResponse } from "next/server";
import { route, body, bad } from "@/lib/api";
import { sql } from "@/lib/db";
import { normPhone } from "@/lib/phone";
import { signSession } from "@/lib/auth";
import { setCookie } from "@/lib/cookie";

export const POST = route(async (req: NextRequest) => {
  const { phone, code } = await body(req);
  const p = normPhone(phone);
  const [u] = await sql`select id from users where phone=${p}`;
  if (!u) bad("bad_code");
  const [c] = await sql`select * from login_codes where user_id=${u.id} and expires_at > now() order by id desc limit 1`;
  if (!c || c.attempts >= 5) bad("bad_code");
  if (c.code !== String(code || "").trim()) {
    await sql`update login_codes set attempts = attempts + 1 where id=${c.id}`;
    bad("bad_code");
  }
  await sql`delete from login_codes where user_id=${u.id}`;
  const token = await signSession(u.id);
  const res = NextResponse.json({ ok: true, token });
  setCookie(res, token);
  return res;
});
