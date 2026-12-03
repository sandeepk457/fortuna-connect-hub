import { createHash, randomBytes } from "node:crypto";

export const SESSION_COOKIE =
  process.env.SESSION_COOKIE_NAME || "fortuna_connecthub_session";

const configuredTtl = Number(process.env.SESSION_TTL_HOURS || 12);

export const SESSION_TTL_HOURS = Number.isFinite(configuredTtl)
  ? Math.max(1, configuredTtl)
  : 12;

export function createSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}