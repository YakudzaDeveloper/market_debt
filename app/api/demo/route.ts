import { NextRequest } from "next/server";
import { route, body } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { loadDemo, clearDemo } from "@/lib/demo";
import { audit } from "@/lib/audit";

export const maxDuration = 60;

export const POST = route(async (req: NextRequest) => {
  const ctx = await requireShop(req, { owner: true, write: true });
  const { action } = await body(req);
  if (action === "load") await loadDemo(ctx.shop.id, ctx.user.id);
  else await clearDemo(ctx.shop.id);
  await audit(ctx.shop.id, ctx.user.id, action === "load" ? "demo_load" : "demo_clear", "shop", ctx.shop.id, null);
  return { ok: true };
});
