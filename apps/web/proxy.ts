import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getAdminSecretPath, isAllowedAdmin } from "./lib/admin-auth";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);
const isHiddenAdminRoute = createRouteMatcher(["/admin(.*)", "/ops-console(.*)"]);
const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  const pathname = req.nextUrl.pathname;

  // Always return stealth 404 for direct /admin or internal /ops-console requests
  if (isHiddenAdminRoute(req)) {
    return NextResponse.rewrite(new URL("/not-found", req.url));
  }

  // Secret admin route configured via ADMIN_SECRET_PATH (fail-closed 404 when unset or invalid)
  const adminSecretSlug = getAdminSecretPath();
  if (adminSecretSlug) {
    const secretPath = `/${adminSecretSlug}`;
    const isSecretAdminRoute = pathname === secretPath || pathname.startsWith(`${secretPath}/`);

    if (isSecretAdminRoute) {
      const authState = await auth();
      if (
        !isAllowedAdmin(authState.userId, {
          actor: authState.actor,
          sessionClaims: authState.sessionClaims as Record<string, unknown> | null,
        })
      ) {
        return NextResponse.rewrite(new URL("/not-found", req.url));
      }
      return NextResponse.rewrite(new URL("/ops-console", req.url));
    }
  }

  const needsAuthCheck = isAuthRoute(req) || isProtectedRoute(req);
  if (!needsAuthCheck) {
    return NextResponse.next();
  }

  const { userId } = await auth();

  if (isAuthRoute(req) && userId) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (isProtectedRoute(req)) {
    await auth.protect();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|\\.well-known|security\\.txt|robots\\.txt|sitemap\\.xml|opengraph-image|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
