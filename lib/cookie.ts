import { NextResponse } from "next/server";
import { COOKIE } from "./auth";

export function setCookie(res: NextResponse, token: string) {
  const prod = process.env.NODE_ENV === "production";
  res.cookies.set(COOKIE, token, { httpOnly: true, secure: prod, sameSite: prod ? "none" : "lax", path: "/", maxAge: 90 * 86400 });
}
