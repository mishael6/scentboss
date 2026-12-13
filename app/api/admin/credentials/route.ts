import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from "@/lib/admin-auth";
import { getAdminLoginUsername, hashAdminPassword, saveStoredAdminCredentials, verifyAdminCredentials } from "@/lib/admin-credentials";

function isAdmin(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: "Sign in to manage admin credentials." }, { status: 401 });
  try {
    return NextResponse.json({ username: await getAdminLoginUsername() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load admin credentials." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: "Sign in to manage admin credentials." }, { status: 401 });

  let body: { currentUsername?: string; currentPassword?: string; username?: string; password?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Complete all credential fields." }, { status: 400 }); }

  const currentUsername = typeof body.currentUsername === "string" ? body.currentUsername : "";
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!currentUsername || currentUsername.length > 256 || !currentPassword || currentPassword.length > 256 || username.length < 3 || username.length > 64 || password.length < 12 || password.length > 256) {
    return NextResponse.json({ error: "Use a username of 3–64 characters and a new password of at least 12 characters." }, { status: 400 });
  }

  try {
    if (!await verifyAdminCredentials(currentUsername, currentPassword)) {
      return NextResponse.json({ error: "The current username or password didn’t match." }, { status: 401 });
    }
    const hashedPassword = await hashAdminPassword(password);
    await saveStoredAdminCredentials({ username, ...hashedPassword });
    return NextResponse.json({ ok: true, username }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not save admin credentials. Try again shortly." }, { status: 503 });
  }
}
