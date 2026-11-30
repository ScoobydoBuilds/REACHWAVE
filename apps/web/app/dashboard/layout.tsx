import type { ReactNode } from "react";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { DashboardDataProvider } from "../../components/dashboard/DashboardDataContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f8ff] text-sm font-semibold text-black/60">
          Loading Reachwave dashboard...
        </div>
      }
    >
      <DashboardDataProvider>
        <DashboardShell>{children}</DashboardShell>
      </DashboardDataProvider>
    </Suspense>
  );
}
