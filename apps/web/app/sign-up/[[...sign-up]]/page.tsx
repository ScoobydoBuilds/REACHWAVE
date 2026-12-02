import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ReachwaveAuthScreen } from "../../../components/auth/ReachwaveAuthScreen";

export default async function SignUpPage() {
  const { userId } = await auth();
  if (userId) {
    redirect("/dashboard");
  }

  return (
    <Suspense>
      <ReachwaveAuthScreen mode="sign-up" />
    </Suspense>
  );
}
