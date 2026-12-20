import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { AdminDashboardClient } from "../../components/admin/AdminDashboardClient";
import { getAdminSecretPath, isAllowedAdmin } from "../../lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function OpsConsolePage() {
  if (!getAdminSecretPath()) {
    notFound();
  }

  const authState = await auth();
  if (
    !isAllowedAdmin(authState.userId, {
      actor: authState.actor,
      sessionClaims: authState.sessionClaims as Record<string, unknown> | null,
    })
  ) {
    notFound();
  }

  return <AdminDashboardClient />;
}
