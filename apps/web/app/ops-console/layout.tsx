import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getAdminSecretPath, isAllowedAdmin } from "../../lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function OpsConsoleLayout({ children }: { children: ReactNode }) {
  if (!getAdminSecretPath()) {
    notFound();
  }

  const authState = await auth();

  // Defense-in-depth server-side gate: returns 404 for non-admins or impersonation/actor tokens
  if (
    !isAllowedAdmin(authState.userId, {
      actor: authState.actor,
      sessionClaims: authState.sessionClaims as Record<string, unknown> | null,
    })
  ) {
    notFound();
  }

  return <>{children}</>;
}
