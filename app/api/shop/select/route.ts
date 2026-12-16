import { NextRequest, NextResponse } from "next/server";
import { body } from "@/lib/api";

export async function POST(req: NextRequest) {
  const { shopId } = await body(req);
  const res = NextResponse.json({ ok: true });
  res.cookies.set("qd_shop", String(Number(shopId) || ""), { path: "/", maxAge: 365 * 86400, sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", secure: process.env.NODE_ENV === "production" });
  return res;
}
