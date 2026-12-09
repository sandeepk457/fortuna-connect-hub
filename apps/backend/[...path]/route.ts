
import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL = process.env.BACKEND_API_URL;

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

async function proxyRequest(
  request: NextRequest,
  context: RouteContext
) {
  try {
    if (!BACKEND_API_URL) {
      return NextResponse.json(
        {
          success: false,
          message: "BACKEND_API_URL is not configured",
        },
        { status: 500 }
      );
    }

    const { path } = await context.params;
    const endpoint = path.join("/");
    const queryString = request.nextUrl.search;

    
const targetUrl =
  `${BACKEND_API_URL.replace(/\/+$/, "")}/api/v1/${endpoint}${queryString}`;


    const headers = new Headers();

    const cookie = request.headers.get("cookie");
    const authorization = request.headers.get("authorization");
    const contentType = request.headers.get("content-type");
    const accept = request.headers.get("accept");

    if (cookie) headers.set("cookie", cookie);
    if (authorization) headers.set("authorization", authorization);
    if (contentType) headers.set("content-type", contentType);
    if (accept) headers.set("accept", accept);

    const method = request.method.toUpperCase();

    const body =
      method === "GET" || method === "HEAD"
        ? undefined
        : await request.arrayBuffer();

    const backendResponse = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });

    const responseBody = await backendResponse.text();

    return new NextResponse(responseBody, {
      status: backendResponse.status,
      headers: {
        "Content-Type":
          backendResponse.headers.get("content-type") ??
          "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Backend API Proxy Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to backend API",
        error:
          error instanceof Error ? error.message : "Unknown proxy error",
      },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
