/**
 * Everything a route handler needs, assembled once by the router.
 */

import type { Store } from "../data/store.ts";
import type { User } from "../data/types.ts";

export interface RequestContext {
  req: Request;
  url: URL;
  params: Record<string, string>;
  store: Store;
  /** The signed-in conservator, or null on public routes. */
  user: User | null;
  /** Parsed form body for POST requests; empty on GET. */
  form: URLSearchParams;
}

export function currentUser(ctx: RequestContext): User {
  if (!ctx.user) {
    throw new Error(`authenticated route ${ctx.url.pathname} was reached without a session`);
  }
  return ctx.user;
}

export function param(ctx: RequestContext, name: string): string {
  return ctx.params[name] ?? "";
}

export function field(ctx: RequestContext, name: string): string {
  return (ctx.form.get(name) ?? "").trim();
}

/** Only same-origin, absolute paths are worth redirecting to after sign-in. */
export function safeNextPath(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  return value;
}
