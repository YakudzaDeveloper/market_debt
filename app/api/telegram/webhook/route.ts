import { NextRequest, NextResponse, after } from "next/server";
import { webhookSecret } from "@/lib/telegram";
import { handleUpdate } from "@/lib/bot";
import { maybeRunDaily } from "@/lib/daily";

export async function POST(req: NextRequest) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret()) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const upd = await req.json();
    await handleUpdate(upd);
  } catch (e) {
    console.error("webhook", e);
  }
  after(maybeRunDaily);
  return NextResponse.json({ ok: true });
}
