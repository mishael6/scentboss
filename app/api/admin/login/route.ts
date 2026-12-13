import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-auth";
import { verifyAdminCredentials } from "@/lib/admin-credentials";

const SESSION_SECONDS = 60 * 60 * 8;

export async function POST(request: NextRequest) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Admin sign-in is not configured. Set the admin environment variables and restart the app." }, { status: 503 });
  }

  let body: { username?: string; password?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your username and password." }, { status: 400 }); }
  if (typeof body.username !== "string" || typeof body.password !== "string" || body.username.length > 256 || body.password.length > 256) {
    return NextResponse.json({ error: "Enter your username and password." }, { status: 400 });
  }
  let valid: boolean;
  try { valid = await verifyAdminCredentials(body.username, body.password); }
  catch {
    return NextResponse.json({ error: "Sign-in storage is temporarily unavailable. Try again shortly." }, { status: 503 });
  }
  if (!valid) return NextResponse.json({ error: "That username or password didn’t match." }, { status: 401 });

  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const signature = createHmac("sha256", secret).update(String(expires)).digest("base64url");
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: 0,
  });
  response.cookies.set(ADMIN_SESSION_COOKIE, `${expires}.${signature}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return response;
}
