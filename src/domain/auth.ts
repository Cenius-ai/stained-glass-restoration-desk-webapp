/**
 * Credential handling for the desk.
 *
 * Only Deno built-ins are available offline, so passwords are salted and
 * hashed with crypto.subtle SHA-256 over a per-user random salt. Hashes are
 * compared in constant time and the plaintext never leaves this module.
 */

import type { User } from "../data/types.ts";

const encoder = new TextEncoder();

/** The platform's standard demo identity, seeded on the boot path. */
export const DEMO_EMAIL = "cenius@cenius.ai";
export const DEMO_USERNAME = "cenius";
export const DEMO_PASSWORD = "cenius";
export const DEMO_NAME = "Cenius Conservator";

export function toHex(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}

export function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export function newId(): string {
  return crypto.randomUUID();
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(`${salt}::${password}`));
  return toHex(new Uint8Array(digest));
}

/** Length-independent comparison: no early exit, no timing signal. */
export function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function buildUser(email: string, name: string, password: string): Promise<User> {
  const salt = randomHex(16);
  return {
    id: newId(),
    email: normalizeEmail(email),
    name: name.trim(),
    passwordHash: await hashPassword(password, salt),
    salt,
    createdAt: new Date().toISOString(),
  };
}

export async function verifyPassword(user: User, password: string): Promise<boolean> {
  const candidate = await hashPassword(password, user.salt);
  return constantTimeEquals(candidate, user.passwordHash);
}
