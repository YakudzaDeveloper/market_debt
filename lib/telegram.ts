import crypto from "crypto";
import { sql } from "./db";

const TOKEN = () => process.env.BOT_TOKEN || "";
export const BOT_USERNAME = () => (process.env.BOT_USERNAME || "QarzDapteriBot").replace(/^@/, "");
export const APP_URL = () =>
  (process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:3000")).replace(/\/$/, "");

export type InlineButton =
  | { text: string; callback_data: string }
  | { text: string; url: string }
  | { text: string; web_app: { url: string } };

export async function tg(method: string, body: Record<string, unknown>): Promise<any> {
  if (process.env.TG_DRY_RUN === "1") {
    try {
      await sql`create table if not exists tg_outbox (id bigserial primary key, method text, body jsonb, created_at timestamptz default now())`;
      await sql`insert into tg_outbox (method, body) values (${method}, ${sql.json(body as any)})`;
    } catch {}
    return { ok: true, result: { message_id: 1 } };
  }
  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN()}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: String(e) };
  }
}

export async function sendMessage(
  chatId: number | string,
  text: string,
  opts: { buttons?: InlineButton[][]; replyKeyboard?: any; html?: boolean } = {}
): Promise<boolean> {
  const body: Record<string, unknown> = {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  };
  if (opts.html !== false) body.parse_mode = "HTML";
  if (opts.buttons) body.reply_markup = { inline_keyboard: opts.buttons };
  if (opts.replyKeyboard) body.reply_markup = opts.replyKeyboard;
  const r = await tg("sendMessage", body);
  return !!r?.ok;
}

export async function sendDocument(chatId: number | string, filename: string, data: Uint8Array, caption?: string) {
  if (process.env.TG_DRY_RUN === "1") return tg("sendDocument", { chat_id: chatId, filename, caption, size: data.length });
  const fd = new FormData();
  fd.append("chat_id", String(chatId));
  if (caption) {
    fd.append("caption", caption);
    fd.append("parse_mode", "HTML");
  }
  fd.append("document", new Blob([data as any], { type: "application/pdf" }), filename);
  const r = await fetch(`https://api.telegram.org/bot${TOKEN()}/sendDocument`, { method: "POST", body: fd });
  return r.json();
}

export function esc(s: unknown): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Telegram Mini App initData tekshiruvi (serverda). */
export function verifyInitData(initData: string, maxAgeSec = 86400 * 7): { id: number; first_name?: string; last_name?: string; username?: string; language_code?: string } | null {
  if (!initData || !TOKEN()) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const dataCheck = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(TOKEN()).digest();
  const calc = crypto.createHmac("sha256", secret).update(dataCheck).digest("hex");
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try {
    return JSON.parse(params.get("user") || "null");
  } catch {
    return null;
  }
}

export function webhookSecret(): string {
  return crypto.createHash("sha256").update("wh:" + TOKEN()).digest("hex").slice(0, 48);
}
