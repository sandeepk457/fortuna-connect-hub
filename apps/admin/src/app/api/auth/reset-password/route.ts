
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Reset token is required." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${request.nextUrl.origin}/api/backend/auth/reset-password/validate/${encodeURIComponent(token)}`,
      { cache: "no-store", redirect: "manual" }
    );

    const result = await response.json();

    return NextResponse.json(result, { status: response.status });
  } catch (error) {
    console.error("Validate Reset Token Error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to validate reset link." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!token || password.length < 8 || password.length > 72) {
      return NextResponse.json(
        { success: false, error: "A valid token and password are required." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${request.nextUrl.origin}/api/backend/auth/reset-password`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
        cache: "no-store",
        redirect: "manual",
      }
    );

    const result = await response.json();

    return NextResponse.json(result, { status: response.status });
  } catch (error) {
    console.error("Reset Password API Error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to reset password." },
      { status: 500 }
    );
  }
}
