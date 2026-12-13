import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "scentboss-admin-session";

export function isValidAdminSession(value?: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!value || !secret) return false;
  const [expiresText, suppliedSignature] = value.split(".");
  const expires = Number(expiresText);
  if (!Number.isSafeInteger(expires) || expires <= Math.floor(Date.now() / 1000) || !suppliedSignature) return false;

  const expectedSignature = createHmac("sha256", secret).update(expiresText).digest();
  let receivedSignature: Buffer;
  try { receivedSignature = Buffer.from(suppliedSignature, "base64url"); } catch { return false; }
  return receivedSignature.length === expectedSignature.length && timingSafeEqual(receivedSignature, expectedSignature);
}
