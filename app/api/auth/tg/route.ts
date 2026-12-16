import { NextRequest, NextResponse } from "next/server";
import { route, body } from "@/lib/api";
import { verifyInitData } from "@/lib/telegram";
import { signSession } from "@/lib/auth";
import { setCookie } from "@/lib/cookie";
import { upsertUser } from "@/lib/bot";
import { HttpError } from "@/lib/auth";

export const POST = route(async (req: NextRequest) => {
  const { initData } = await body(req);
  const tu = verifyInitData(initData);
  if (!tu) throw new HttpError(401, "bad_init_data");
  const u = await upsertUser(tu);
  const token = await signSession(u.id);
  const res = NextResponse.json({ ok: true, token, needLang: !u.lang });
  setCookie(res, token);
  return res;
});
