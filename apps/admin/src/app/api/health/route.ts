import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await query<{ now: Date }>("SELECT NOW() AS now");
    return NextResponse.json({ ok: true, app: "fortuna-star-gate-pos", database: "connected", checkedAt: result.rows[0].now });
  } catch {
    return NextResponse.json({ ok: false, app: "fortuna-star-gate-pos", database: "unavailable", hint: "Check .env.local and apply the Star Gate POS database migration." }, { status: 503 });
  }
}
