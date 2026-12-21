/**
 * Test fixtures: a throwaway store in a temporary directory, form requests built
 * with `new Request(...)`, and a sign-in helper that goes through the real login
 * route so every authenticated test exercises the same path a browser would.
 */

import { Store } from "../src/data/store.ts";
import { seedDatabase } from "../src/data/seed.ts";
import { handleRequest } from "../src/server/router.ts";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/domain/auth.ts";
import { SESSION_COOKIE_NAME } from "../src/server/session.ts";
import { assert, assertEquals } from "./asserts.ts";

export const ORIGIN = "http://localhost";

/** Run `body` against a freshly seeded store in its own temporary directory. */
export async function withSeededStore(
  body: (store: Store, databasePath: string) => Promise<void> | void,
): Promise<void> {
  const directory = await Deno.makeTempDir({ prefix: "desk-test-" });
  const databasePath = `${directory}/db.json`;
  try {
    const store = await Store.open(databasePath);
    await seedDatabase(store);
    await body(store, databasePath);
  } finally {
    await Deno.remove(directory, { recursive: true });
  }
}

export function getRequest(path: string, cookie?: string): Request {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  return new Request(`${ORIGIN}${path}`, { headers });
}

export function postRequest(
  path: string,
  fields: Record<string, string>,
  cookie?: string,
): Request {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  return new Request(`${ORIGIN}${path}`, {
    method: "POST",
    body: new URLSearchParams(fields),
    headers,
  });
}

/** Return the `Cookie:` header value for a signed-in demo conservator. */
export async function signIn(store: Store): Promise<string> {
  const response = await handleRequest(
    postRequest("/login", { email: DEMO_EMAIL, password: DEMO_PASSWORD }),
    store,
  );
  assertEquals(response.status, 302, "demo sign-in should redirect");
  const setCookie = response.headers.get("set-cookie") ?? "";
  const match = /^([A-Za-z_]+=[^;]+)/.exec(setCookie);
  assert(match, `sign-in did not set a cookie (got ${JSON.stringify(setCookie)})`);
  return match[1];
}

export function sessionCookieValue(response: Response): string | null {
  const setCookie = response.headers.get("set-cookie") ?? "";
  const match = new RegExp(`^${SESSION_COOKIE_NAME}=([^;]*)`).exec(setCookie);
  return match ? match[1] : null;
}

export async function bodyOf(response: Response): Promise<string> {
  return await response.text();
}

export async function createWindowViaForm(
  store: Store,
  cookie: string,
  fields: Record<string, string> = {},
): Promise<Response> {
  return await handleRequest(
    postRequest("/windows", {
      name: "East chancel — St Anne and the Virgin",
      site: "St Anne, Marbury",
      status: "in_restoration",
      installedYear: "1874",
      craftNotes: "Three-light chancel window.",
      ...fields,
    }, cookie),
    store,
  );
}
