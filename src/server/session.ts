/**
 * Session cookie plumbing.
 *
 * The session id lives in an HttpOnly, SameSite=Lax cookie; `Secure` is left
 * off because the app is served over plain HTTP in the preview, and a Secure
 * cookie would never come back.
 */

export const SESSION_COOKIE_NAME = "sg_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return null;
}

export function sessionCookieHeader(sessionId: string): string {
  const flags = `Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
  return `${SESSION_COOKIE_NAME}=${sessionId}; ${flags}`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
