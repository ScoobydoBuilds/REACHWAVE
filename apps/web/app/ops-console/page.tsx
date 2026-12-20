import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AdminDashboardClient } from "../../components/admin/AdminDashboardClient";
import { AdminGateLogin } from "../../components/admin/AdminGateLogin";
import {
  ADMIN_GATE_COOKIE_NAME,
  getAdminSecretPath,
  isAllowedAdmin,
  verifyAdminGateCookieValue,
} from "../../lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function OpsConsolePage() {
  if (!getAdminSecretPath()) {
    notFound();
  }

  const { userId } = await auth();
  if (!isAllowedAdmin(userId)) {
    notFound();
  }

  const cookieStore = await cookies();
  const gateCookie = cookieStore.get(ADMIN_GATE_COOKIE_NAME)?.value;
  const verified = verifyAdminGateCookieValue(gateCookie, userId);

  if (!verified.valid) {
    return <AdminGateLogin />;
  }

  return <AdminDashboardClient />;
}
