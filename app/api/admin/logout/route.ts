import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, maxAge: 0 };
  response.cookies.set("scentboss-admin-session", "", { ...cookieOptions, path: "/" });
  response.cookies.set("scentboss-admin-session", "", { ...cookieOptions, path: "/admin" });
  return response;
}
