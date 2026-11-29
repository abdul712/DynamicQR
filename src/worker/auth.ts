/**
 * 🔴 CRITICAL COMPONENT - DO NOT MODIFY WITHOUT APPROVAL
 *
 * This file contains: Admin password verification (timing-safe) and
 * HMAC-SHA256 stateless session cookie issuance/verification.
 *
 * @protected verifyPassword, createSessionToken, verifySessionToken, getSessionCookie, clearSessionCookie
 *
 * Read /ARCHITECTURE.md and /CRITICAL_COMPONENTS.md first.
 */

import type { WorkerEnv } from "./types.ts";

export const SESSION_COOKIE_NAME = "dynamicqr_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const encoder = new TextEncoder();

/**
 * Constant-time comparison of two strings by comparing their SHA-256 digests.
 * Hashing first prevents leaking password length via timing side-channels.
 */
export async function timingSafeEqualStrings(
  a: string,
  b: string,
): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);

  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);

  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export function isAuthConfigured(env: WorkerEnv): boolean {
  return typeof env.ADMIN_PASSWORD === "string" && env.ADMIN_PASSWORD.trim().length > 0;
}

export async function verifyAdminPassword(
  env: WorkerEnv,
  candidate: string,
): Promise<boolean> {
  if (!isAuthConfigured(env)) return false;
  return timingSafeEqualStrings(candidate, env.ADMIN_PASSWORD!);
}

async function getSigningKey(env: WorkerEnv): Promise<CryptoKey> {
  const secretMaterial =
    env.SESSION_SECRET && env.SESSION_SECRET.trim().length >= 16
      ? env.SESSION_SECRET
      : `dynamicqr-derived-session-key::${env.ADMIN_PASSWORD ?? ""}`;

  const keyBytes = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(secretMaterial),
  );

  return crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLength = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + "=".repeat(padLength));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export async function createSessionToken(
  env: WorkerEnv,
  nowMs: number = Date.now(),
): Promise<string> {
  const exp = Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS;
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const payload = JSON.stringify({
    sub: "owner",
    exp,
    nonce: toBase64Url(nonceBytes),
  });

  const payloadB64 = toBase64Url(encoder.encode(payload));
  const key = await getSigningKey(env);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadB64),
  );

  return `${payloadB64}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(
  env: WorkerEnv,
  token: string | undefined,
  nowMs: number = Date.now(),
): Promise<boolean> {
  if (!token || !isAuthConfigured(env)) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const sigBytes = fromBase64Url(sigB64);
  const payloadBytes = fromBase64Url(payloadB64);
  if (!sigBytes || !payloadBytes) return false;

  const key = await getSigningKey(env);
  const validSig = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    encoder.encode(payloadB64),
  );
  if (!validSig) return false;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      sub?: string;
      exp?: number;
    };
    if (parsed.sub !== "owner" || typeof parsed.exp !== "number") {
      return false;
    }
    return parsed.exp > Math.floor(nowMs / 1000);
  } catch {
    return false;
  }
}

export function buildSessionCookieHeader(
  token: string,
  isSecure: boolean,
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearSessionCookieHeader(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function extractCookie(
  cookieHeader: string | undefined,
  name: string,
): string | undefined {
  if (!cookieHeader) return undefined;
  const cookies = cookieHeader.split(";");
  for (const part of cookies) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return rest.join("=");
    }
  }
  return undefined;
}
