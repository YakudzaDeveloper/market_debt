import { NextRequest } from "next/server";
import { route, body } from "@/lib/api";
import { requireSuper } from "@/lib/auth";
import { setKv, getKv } from "@/lib/daily";
import { parseNum } from "@/lib/money";

export const PUT = route(async (req: NextRequest) => {
  await requireSuper(req);
  const b = await body(req);
  const cur = await getKv<any>("settings", {});
  const next = {
    ...cur,
    price: parseNum(b.price) || cur.price || 79000,
    trialDays: Math.max(0, Math.min(90, Number(b.trialDays ?? cur.trialDays ?? 14))),
    payInfo: String(b.payInfo ?? cur.payInfo ?? "").slice(0, 500),
    support: String(b.support ?? cur.support ?? "").slice(0, 100),
  };
  await setKv("settings", next);
  return { ok: true };
});
