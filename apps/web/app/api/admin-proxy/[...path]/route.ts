import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_GATE_COOKIE_NAME,
  getAdminSecretPath,
  isAllowedAdmin,
  verifyAdminGateCookieValue,
} from "../../../../lib/admin-auth";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const SAFE_PATH_SEGMENT = /^[A-Za-z0-9_-]+$/;

function resolveUpstreamApiBaseUrl(): string {
  const raw =
    process.env.API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:5000";
  return raw.replace(/\/+$/, "");
}

async function handleAdminProxy(req: NextRequest, context: RouteContext): Promise<NextResponse> {
  // Fail closed (stealth 404) when ADMIN_SECRET_PATH is unset or invalid
  if (!getAdminSecretPath()) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const authState = await auth();
  const { userId } = authState;

  // Fail closed (stealth 404) for unauthenticated or non-allowlisted users
  if (!userId || !isAllowedAdmin(userId)) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  // Read and verify the HttpOnly rw_admin_gate cookie on the server
  const cookieStore = await cookies();
  const gateCookie = cookieStore.get(ADMIN_GATE_COOKIE_NAME)?.value;
  const verifiedGate = verifyAdminGateCookieValue(gateCookie, userId);

  if (!gateCookie || !verifiedGate.valid) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Admin gate session expired or locked. Refresh to unlock.",
      },
      { status: 403 }
    );
  }

  const { path: pathSegments } = await context.params;
  if (
    !Array.isArray(pathSegments) ||
    pathSegments.length === 0 ||
    pathSegments.some(
      (seg) => !seg || seg === "." || seg === ".." || !SAFE_PATH_SEGMENT.test(seg)
    )
  ) {
    return NextResponse.json(
      { success: false, error: "Invalid admin API route" },
      { status: 400 }
    );
  }

  const incomingAuth = req.headers.get("authorization");
  const bearerToken =
    incomingAuth && incomingAuth.startsWith("Bearer ")
      ? incomingAuth.slice("Bearer ".length).trim()
      : await authState.getToken();

  if (!bearerToken) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Missing Clerk authentication token" },
      { status: 401 }
    );
  }

  const upstreamUrl = `${resolveUpstreamApiBaseUrl()}/api/admin/${pathSegments
    .map((s) => encodeURIComponent(s))
    .join("/")}${req.nextUrl.search}`;

  const upstreamHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${bearerToken}`,
    "X-Admin-Gate-Token": gateCookie,
  });

  let body: string | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const rawBody = await req.text();
    if (rawBody.length > 0) {
      body = rawBody;
      upstreamHeaders.set(
        "Content-Type",
        req.headers.get("content-type") || "application/json"
      );
    }
  }

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: req.method,
      headers: upstreamHeaders,
      body,
      cache: "no-store",
    });

    const responseText = await upstreamRes.text();
    return new NextResponse(responseText, {
      status: upstreamRes.status,
      headers: {
        "Content-Type":
          upstreamRes.headers.get("content-type") || "application/json; charset=utf-8",
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not reach upstream API server" },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest, context: RouteContext) {
  return handleAdminProxy(req, context);
}

export async function POST(req: NextRequest, context: RouteContext) {
  return handleAdminProxy(req, context);
}

export async function PUT(req: NextRequest, context: RouteContext) {
  return handleAdminProxy(req, context);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  return handleAdminProxy(req, context);
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  return handleAdminProxy(req, context);
}
