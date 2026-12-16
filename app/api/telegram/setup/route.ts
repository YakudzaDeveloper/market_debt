import { NextRequest, NextResponse } from "next/server";
import { tg, webhookSecret, APP_URL } from "@/lib/telegram";
import { getCtx } from "@/lib/auth";

/** Webhook, buyruqlar va menyu tugmasini o'rnatadi. Faqat bosh admin yoki CRON_SECRET bilan. */
export async function GET(req: NextRequest) {
  const key = new URL(req.url).searchParams.get("key");
  const ctx = await getCtx(req).catch(() => null);
  if (!(ctx?.isSuper || (process.env.CRON_SECRET && key === process.env.CRON_SECRET))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = APP_URL();
  const out: any = {};
  out.webhook = await tg("setWebhook", { url: url + "/api/telegram/webhook", secret_token: webhookSecret(), allowed_updates: ["message", "callback_query"], drop_pending_updates: false });
  const cmds: Record<string, { command: string; description: string }[]> = {
    "": [{ command: "start", description: "Bas menyu" }, { command: "qarz", description: "Meniń qarızlarım" }, { command: "lang", description: "Tildi ózgertiw" }],
    uz: [{ command: "start", description: "Bosh menyu" }, { command: "qarz", description: "Mening qarzlarim" }, { command: "lang", description: "Tilni o'zgartirish" }],
    ru: [{ command: "start", description: "Главное меню" }, { command: "qarz", description: "Мои долги" }, { command: "lang", description: "Сменить язык" }],
    en: [{ command: "start", description: "Main menu" }, { command: "qarz", description: "My debts" }, { command: "lang", description: "Change language" }],
  };
  for (const [lc, list] of Object.entries(cmds)) out["cmd_" + (lc || "default")] = await tg("setMyCommands", lc ? { commands: list, language_code: lc } : { commands: list });
  out.menu = await tg("setChatMenuButton", { menu_button: { type: "web_app", text: "Qarız dápteri", web_app: { url: url + "/tg" } } });
  out.desc = await tg("setMyDescription", { description: "Qarız dápteri — dúkanlar ushın nasiya hám qarızlardı esapqa alıw. Klientler bul bot arqalı óz qarızın kóredi hám eske salıwlar aladı." });
  out.short = await tg("setMyShortDescription", { short_description: "Dúkanlar ushın elektron qarız dápteri" });
  out.url = url;
  return NextResponse.json(out);
}
