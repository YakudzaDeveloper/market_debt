import { NextRequest } from "next/server";
import { route, body, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { sql } from "@/lib/db";

/** Rasm (data URL, brauzerda siqilgan) — bazaga saqlanadi. */
export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { write: true });
  const { dataUrl } = await body(req);
  const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(String(dataUrl || ""));
  if (!m) bad("bad_image");
  const buf = Buffer.from(m[3], "base64");
  if (buf.length > 600 * 1024) bad("too_big");
  const [r] = await sql`insert into images (shop_id, mime, data) values (${ctx.shop.id}, ${m[1]}, ${buf}) returning id`;
  return { id: r.id };
});
