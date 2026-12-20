import { NextResponse } from "next/server";
import { ADMIN_GATE_COOKIE_NAME, getAdminSecretPath } from "../../../../lib/admin-auth";

export async function POST() {
  if (!getAdminSecretPath()) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_GATE_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
