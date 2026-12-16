
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const email =
      typeof body?.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Enter a valid business email." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${request.nextUrl.origin}/api/backend/auth/forgot-password`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        cache: "no-store",
        redirect: "manual",
      }
    );

    const responseText = await response.text();

    if (response.status >= 300 && response.status < 400) {
      console.error("Forgot password backend redirect:", response.status);
      return NextResponse.json(
        { success: false, error: "Password recovery service redirected unexpectedly." },
        { status: 502 }
      );
    }

    let result: Record<string, unknown> = {};

    try {
      result = responseText ? JSON.parse(responseText) : {};
    } catch {
      console.error("Invalid forgot password backend response:", responseText);
      return NextResponse.json(
        { success: false, error: "Invalid response from recovery service." },
        { status: 502 }
      );
    }

    return NextResponse.json(result, { status: response.status });
  } catch (error) {
    console.error("Forgot Password API Error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to process password recovery request." },
      { status: 500 }
    );
  }
}
