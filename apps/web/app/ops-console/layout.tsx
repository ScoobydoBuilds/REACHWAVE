import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { isAllowedAdmin } from "../../lib/admin-auth";

export default async function OpsConsoleLayout({ children }: { children: ReactNode }) {
  const { userId } = await auth();

  // Defense-in-depth server-side gate: returns 404 for anyone outside the 2-person allowlist
  if (!isAllowedAdmin(userId)) {
    notFound();
  }

  return <>{children}</>;
}
