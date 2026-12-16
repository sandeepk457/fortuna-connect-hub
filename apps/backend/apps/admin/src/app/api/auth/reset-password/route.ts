
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// GET: Validate password reset token.
export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token")?.trim();

    if (!token) {
      return NextResponse.json(
        { error: "Password reset token is required." },
        { status: 400 }
      );
    }

    const backendResponse = await fetch(
      `${request.nextUrl.origin}/api/backend/auth/reset-password/validate/${encodeURIComponent(token)}`,
      {
        method: "GET",
        cache: "no-store",
      }
    );

    const result = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          error:
            result?.message ||
            "This password reset link is invalid or expired.",
        },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error(
      "Reset token validation error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to validate reset link. Please try again." },
      { status: 503 }
    );
  }
}

// POST: Save new password.
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid password reset request." },
        { status: 400 }
      );
    }

    const input = body as {
      token?: unknown;
      password?: unknown;
    };

    const token =
      typeof input.token === "string" ? input.token.trim() : "";

    const password =
      typeof input.password === "string" ? input.password : "";

    if (!token) {
      return NextResponse.json(
        { error: "Password reset token is required." },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 72) {
      return NextResponse.json(
        { error: "Password must be between 8 and 72 characters." },
        { status: 400 }
      );
    }

    const backendResponse = await fetch(
      `${request.nextUrl.origin}/api/backend/auth/reset-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, password }),
        cache: "no-store",
      }
    );

    const result = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          error:
            result?.message ||
            "Unable to reset password. Please try again.",
        },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message: result?.message || "Password reset successfully.",
        data: result?.data,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "Reset password API error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Password reset service is unavailable." },
      { status: 503 }
    );
  }
}
