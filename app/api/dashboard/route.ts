import { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { dashboard } from "@/lib/queries";

export const GET = route(async (req: NextRequest) => {
  const ctx = await requireShop(req);
  return dashboard(ctx.shop.id, ctx.member.perms.reports, ctx.user.id);
});
