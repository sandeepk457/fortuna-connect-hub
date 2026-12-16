
import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { hashSessionToken, SESSION_COOKIE } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (token) {
    try {
      await query(
        `DELETE FROM connecthub_sessions WHERE token_hash = $1`,
        [hashSessionToken(token)]
      );
    } catch (error) {
      console.error(
        "Fortuna Connect Hub logout cleanup failed:",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  const response = NextResponse.json({ ok: true });

  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure:
  request.nextUrl.protocol === "https:" ||
  request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim() === "https",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
