"use client";

import { usePathname } from "next/navigation";
import {
  SignInButton,
  SignUpButton,
  Show,
  UserButton,
} from "@clerk/nextjs";
import { Suspense } from "react";

export function AppHeader() {
  const pathname = usePathname();

  // Homepage, Reachwave Dashboard, Legal pages, and split-screen Auth pages render custom navigation shells
  if (
    pathname === "/" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/ops-console") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/docs") ||
    pathname.startsWith("/blog") ||
    pathname.startsWith("/hi") ||
    pathname.startsWith("/features") ||
    pathname.startsWith("/free") ||
    pathname.startsWith("/manychat-alternative") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/terms") ||
    pathname.startsWith("/data-deletion") ||
    pathname.startsWith("/refund") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/sso-callback")
  ) {
    return null;
  }

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: "1rem",
        padding: "1rem 2rem",
      }}
    >
      <Suspense>
        <Show when="signed-out">
          <SignInButton />
          <SignUpButton />
        </Show>
        <Show when="signed-in">
          <a
            href="/dashboard"
            style={{
              textDecoration: "none",
              color: "inherit",
              fontWeight: 500,
              fontSize: "0.875rem",
            }}
          >
            Dashboard
          </a>
          <UserButton />
        </Show>
      </Suspense>
    </header>
  );
}
