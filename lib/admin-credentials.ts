import { getStore } from "@netlify/blobs";
import { pbkdf2 as pbkdf2Callback, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const pbkdf2 = promisify(pbkdf2Callback);
const HASH_ITERATIONS = 310_000;
const HASH_BYTES = 64;
const BLOB_STORE = "scentboss-admin-auth";
const BLOB_KEY = "credentials-v1";
const LOCAL_FILE = path.join(process.cwd(), ".local-data", "admin-credentials.json");

function getNetlifyCredentialStore() {
  const context = process.env.NETLIFY_BLOBS_CONTEXT || (globalThis as typeof globalThis & { netlifyBlobsContext?: unknown }).netlifyBlobsContext;
  if (context) return getStore({ name: BLOB_STORE, consistency: "eventual" });

  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;
  if (!siteID || !token) {
    throw new Error("Netlify credential storage needs NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN configured for this site.");
  }
  return getStore({ name: BLOB_STORE, siteID, token, consistency: "eventual" });
}

export type StoredAdminCredentials = {
  username: string;
  salt: string;
  passwordHash: string;
  iterations: number;
};

function isNetlifyRuntime() {
  return process.env.NETLIFY === "true" || process.env.NETLIFY === "1" || Boolean(process.env.NETLIFY_SITE_ID);
}

function isStoredCredentials(value: unknown): value is StoredAdminCredentials {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<StoredAdminCredentials>;
  return typeof record.username === "string"
    && typeof record.salt === "string"
    && typeof record.passwordHash === "string"
    && Number.isSafeInteger(record.iterations)
    && (record.iterations ?? 0) >= 100_000
    && (record.iterations ?? 0) <= 1_000_000;
}

export function safeCredentialEqual(received: string, expected: string) {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function hashAdminPassword(password: string, salt = randomBytes(16).toString("base64url"), iterations = HASH_ITERATIONS) {
  const result = await pbkdf2(password, Buffer.from(salt, "base64url"), iterations, HASH_BYTES, "sha512");
  return { salt, passwordHash: Buffer.from(result).toString("base64url"), iterations };
}

export async function readStoredAdminCredentials(): Promise<StoredAdminCredentials | null> {
  if (isNetlifyRuntime()) {
    const value: unknown = await getNetlifyCredentialStore().get(BLOB_KEY, { type: "json" });
    return isStoredCredentials(value) ? value : null;
  }

  try {
    const value: unknown = JSON.parse(await readFile(LOCAL_FILE, "utf8"));
    return isStoredCredentials(value) ? value : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function saveStoredAdminCredentials(credentials: StoredAdminCredentials) {
  if (isNetlifyRuntime()) {
    await getNetlifyCredentialStore().set(BLOB_KEY, JSON.stringify(credentials));
    return;
  }

  const directory = path.dirname(LOCAL_FILE);
  const temporaryFile = `${LOCAL_FILE}.tmp`;
  await mkdir(directory, { recursive: true });
  await writeFile(temporaryFile, JSON.stringify(credentials), { encoding: "utf8", mode: 0o600 });
  await rename(temporaryFile, LOCAL_FILE);
}

export async function verifyAdminCredentials(username: string, password: string) {
  const defaultUsername = process.env.ADMIN_USERNAME;
  const defaultPassword = process.env.ADMIN_PASSWORD;
  if (defaultUsername && defaultPassword
    && safeCredentialEqual(username, defaultUsername)
    && safeCredentialEqual(password, defaultPassword)) return true;

  const stored = await readStoredAdminCredentials();
  if (!stored) return false;
  const candidateHash = await hashAdminPassword(password, stored.salt, stored.iterations);
  return safeCredentialEqual(username, stored.username)
    && safeCredentialEqual(candidateHash.passwordHash, stored.passwordHash);
}

export async function getAdminLoginUsername() {
  const stored = await readStoredAdminCredentials();
  return stored?.username ?? process.env.ADMIN_USERNAME ?? "";
}
