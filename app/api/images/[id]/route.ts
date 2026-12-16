import { NextRequest, NextResponse } from "next/server";
import { requireShop, HttpError } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireShop(req);
    const id = Number((await params).id);
    const [r] = await sql`select mime, data from images where id=${id} and shop_id=${ctx.shop.id}`;
    if (!r) return new NextResponse("not found", { status: 404 });
    return new NextResponse(r.data, { headers: { "content-type": r.mime, "cache-control": "private, max-age=31536000, immutable" } });
  } catch (e) {
    return new NextResponse("forbidden", { status: e instanceof HttpError ? e.status : 500 });
  }
}
