import { NextRequest, NextResponse } from "next/server";
import { HttpError } from "./auth";

type Handler = (req: NextRequest, ctx: { params: Promise<any> }) => Promise<unknown>;

/** API marshrutlarini o'raydi: xatolarni JSON qilib qaytaradi. */
export function route(h: Handler) {
  return async (req: NextRequest, ctx: { params: Promise<any> }) => {
    try {
      const out = await h(req, ctx);
      if (out instanceof Response) return out;
      return NextResponse.json(out ?? { ok: true });
    } catch (e: any) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.code }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: "server", message: String(e?.message || e) }, { status: 500 });
    }
  };
}

export async function body<T = any>(req: NextRequest): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

export function bad(code: string): never {
  throw new HttpError(400, code);
}
