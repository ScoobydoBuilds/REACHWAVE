import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ReachwaveAuthScreen } from "../../../components/auth/ReachwaveAuthScreen";

export default async function SignInPage() {
  const { userId } = await auth();
  if (userId) {
    redirect("/dashboard");
  }

  return (
    <Suspense>
      <ReachwaveAuthScreen mode="sign-in" />
    </Suspense>
  );
}
