import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isAllowedAdmin } from "./lib/admin-auth";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);
const isAdminRoute = createRouteMatcher(["/admin(.*)"]);
const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  const needsAuthCheck =
    isAdminRoute(req) || isAuthRoute(req) || isProtectedRoute(req);

  if (!needsAuthCheck) {
    return NextResponse.next();
  }

  const { userId } = await auth();

  // Stealth 404 for anyone not in the strict 2-person ADMIN_CLERK_IDS allowlist
  if (isAdminRoute(req) && !isAllowedAdmin(userId)) {
    return NextResponse.rewrite(new URL("/not-found", req.url));
  }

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
