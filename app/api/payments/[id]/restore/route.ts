import { NextRequest } from "next/server";
import { route, bad } from "@/lib/api";
import { requireShop } from "@/lib/auth";
import { restorePayment, LedgerError } from "@/lib/ledger";
import { audit } from "@/lib/audit";

export const POST = route(async (req: NextRequest, { params }) => {
  const ctx = await requireShop(req, { perm: "delete", write: true });
  const id = Number((await params).id);
  try {
    await restorePayment(ctx.shop.id, id);
  } catch (e) {
    if (e instanceof LedgerError) bad(e.message);
    throw e;
  }
  await audit(ctx.shop.id, ctx.user.id, "restore", "payment", id, null);
  return { ok: true };
});
