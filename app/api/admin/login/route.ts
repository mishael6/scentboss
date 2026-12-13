import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-auth";

const SESSION_SECONDS = 60 * 60 * 8;

function safeEqual(received: string, expected: string) {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!username || !password || !secret) {
    return NextResponse.json({ error: "Admin sign-in is not configured. Set the admin environment variables and restart the app." }, { status: 503 });
  }

  let body: { username?: string; password?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your username and password." }, { status: 400 }); }
  const valid = typeof body.username === "string" && typeof body.password === "string" && safeEqual(body.username, username) && safeEqual(body.password, password);
  if (!valid) return NextResponse.json({ error: "That username or password didn’t match." }, { status: 401 });

  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const signature = createHmac("sha256", secret).update(String(expires)).digest("base64url");
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, `${expires}.${signature}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_SECONDS,
  });
  return response;
}
