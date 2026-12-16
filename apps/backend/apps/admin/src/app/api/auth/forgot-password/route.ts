
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const input = body as { email?: unknown };

    const email =
      typeof input.email === "string"
        ? input.email.trim().toLowerCase()
        : "";

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    // Forward the request to the existing backend proxy.
    const backendResponse = await fetch(
      `${request.nextUrl.origin}/api/backend/auth/forgot-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
        cache: "no-store",
      }
    );

    const result = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          error:
            result?.message ||
            "Unable to process your request. Please try again later.",
        },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          result?.message ||
          "If an account exists for that email, a password reset link has been sent.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "Forgot password API error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        error: "Password reset service is unavailable. Please try again later.",
      },
      { status: 503 }
    );
  }
}
