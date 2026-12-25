
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { path } = await context.params;

    const apiBaseUrl =
      process.env.STOREFRONT_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL;

    if (!apiBaseUrl) {
      return NextResponse.json(
        {
          success: false,
          message: "Backend API URL is not configured.",
        },
        { status: 500 }
      );
    }

    if (!path?.length) {
      return NextResponse.json(
        {
          success: false,
          message: "Storefront API path is required.",
        },
        { status: 400 }
      );
    }

    const cleanBaseUrl = apiBaseUrl.replace(/\/+$/, "");
    const apiPath = path
      .map((segment) => encodeURIComponent(segment))
      .join("/");

    const targetUrl = `${cleanBaseUrl}/storefront/${apiPath}`;

    console.log("Storefront proxy request:", targetUrl);

    const backendResponse = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const responseText = await backendResponse.text();

    return new NextResponse(responseText, {
      status: backendResponse.status,
      headers: {
        "Content-Type":
          backendResponse.headers.get("content-type") ||
          "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Storefront proxy failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to the storefront backend.",
        error:
          error instanceof Error
            ? error.message
            : "Unknown proxy error",
      },
      { status: 502 }
    );
  }
}
