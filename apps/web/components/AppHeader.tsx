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

  // Homepage and Reachwave Dashboard render their own custom navigation shells
  if (pathname === "/" || pathname.startsWith("/dashboard")) {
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
