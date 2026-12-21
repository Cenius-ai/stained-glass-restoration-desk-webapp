/**
 * The router.
 *
 * One dispatcher turns a Request into a Response. Tests call handleRequest
 * directly with `new Request(...)`, so the whole HTTP surface is exercised
 * without opening a socket.
 */

import type { Store } from "../data/store.ts";
import type { User } from "../data/types.ts";
import type { RequestContext } from "./context.ts";
import { clearSessionCookieHeader, readCookie, SESSION_COOKIE_NAME } from "./session.ts";
import { redirect, text, withSecurityHeaders } from "./respond.ts";
import { escapeHtml } from "../lib/html.ts";
import { renderPage, renderPublicPage } from "../views/layout.ts";

import * as authRoutes from "../routes/auth.ts";
import * as approvalRoutes from "../routes/approvals.ts";
import * as dashboardRoutes from "../routes/dashboard.ts";
import * as firingRoutes from "../routes/firings.ts";
import * as surveyRoutes from "../routes/surveys.ts";
import * as windowRoutes from "../routes/windows.ts";
import { serveAsset } from "../routes/assets.ts";

interface RouteDef {
  method: "GET" | "POST";
  segments: string[];
  auth: boolean;
  handler: (ctx: RequestContext) => Promise<Response> | Response;
}

const ROUTES: RouteDef[] = [
  { method: "GET", segments: ["login"], auth: false, handler: authRoutes.loginPage },
  { method: "POST", segments: ["login"], auth: false, handler: authRoutes.loginSubmit },
  { method: "GET", segments: ["logout"], auth: true, handler: authRoutes.logout },
  { method: "POST", segments: ["logout"], auth: true, handler: authRoutes.logout },
  { method: "GET", segments: [], auth: true, handler: dashboardRoutes.dashboard },
  { method: "GET", segments: ["windows"], auth: true, handler: windowRoutes.listWindows },
  { method: "GET", segments: ["windows", "new"], auth: true, handler: windowRoutes.newWindowForm },
  { method: "POST", segments: ["windows"], auth: true, handler: windowRoutes.createWindow },
  { method: "GET", segments: ["windows", ":id"], auth: true, handler: windowRoutes.showWindow },
  { method: "POST", segments: ["windows", ":id"], auth: true, handler: windowRoutes.updateWindow },
  {
    method: "GET",
    segments: ["windows", ":id", "edit"],
    auth: true,
    handler: windowRoutes.editWindowForm,
  },
  {
    method: "POST",
    segments: ["windows", ":id", "delete"],
    auth: true,
    handler: windowRoutes.deleteWindow,
  },
  {
    method: "GET",
    segments: ["windows", ":id", "surveys", "new"],
    auth: true,
    handler: surveyRoutes.newSurveyForm,
  },
  {
    method: "POST",
    segments: ["windows", ":id", "surveys"],
    auth: true,
    handler: surveyRoutes.createSurvey,
  },
  {
    method: "GET",
    segments: ["windows", ":id", "firings", "new"],
    auth: true,
    handler: firingRoutes.newFiringForm,
  },
  {
    method: "POST",
    segments: ["windows", ":id", "firings"],
    auth: true,
    handler: firingRoutes.createFiring,
  },
  {
    method: "GET",
    segments: ["windows", ":id", "approvals", "new"],
    auth: true,
    handler: approvalRoutes.newApprovalForm,
  },
  {
    method: "POST",
    segments: ["windows", ":id", "approvals"],
    auth: true,
    handler: approvalRoutes.createApproval,
  },
];

function splitPath(pathname: string): string[] {
  return pathname.split("/").filter((part) => part.length > 0);
}

function matchRoute(
  method: string,
  pathname: string,
): { def: RouteDef; params: Record<string, string> } | null {
  const parts = splitPath(pathname);
  for (const def of ROUTES) {
    if (def.method !== method) continue;
    if (def.segments.length !== parts.length) continue;
    const params: Record<string, string> = {};
    let matched = true;
    for (let index = 0; index < parts.length; index += 1) {
      const segment = def.segments[index];
      const part = parts[index];
      if (segment.startsWith(":")) {
        params[segment.slice(1)] = part;
      } else if (segment !== part) {
        matched = false;
        break;
      }
    }
    if (matched) return { def, params };
  }
  return null;
}

async function parseForm(req: Request): Promise<URLSearchParams> {
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) return new URLSearchParams();
  try {
    return new URLSearchParams(await req.text());
  } catch {
    return new URLSearchParams();
  }
}

function notFound(user: User | null): Response {
  const body = `
    <h1>Page not found</h1>
    <p class="lede">That address is not part of the desk. The dashboard and the window registry are both one click away.</p>
    <p class="form-actions">
      <a class="btn btn-primary" href="${user ? "/" : "/login"}">${user ? "Back to the dashboard" : "Sign in"}</a>
      ${user ? '<a class="btn btn-ghost" href="/windows">Open the registry</a>' : ""}
    </p>`;
  if (user) {
    return renderPage({
      title: "Page not found",
      description: "That address is not part of the desk.",
      user,
      body,
      status: 404,
    });
  }
  return renderPublicPage({
    title: "Page not found",
    description: "That address is not part of the desk.",
    body,
    status: 404,
  });
}

function serverError(user: User | null, url: URL, error: unknown): Response {
  console.error("[desk] request failed", url.pathname, error);
  const retryHref = escapeHtml(`${url.pathname}${url.search}`);
  const body = `
    <h1>Something went wrong</h1>
    <p class="lede">The desk could not finish that request. Nothing was saved. Try again in a moment.</p>
    <p class="form-actions"><a class="btn btn-primary" href="${retryHref}">Retry</a></p>`;
  if (user) {
    return renderPage({
      title: "Something went wrong",
      description: "The desk could not finish that request.",
      user,
      body,
      status: 500,
    });
  }
  return renderPublicPage({
    title: "Something went wrong",
    description: "The desk could not finish that request.",
    body,
    status: 500,
  });
}

export async function handleRequest(req: Request, store: Store): Promise<Response> {
  const url = new URL(req.url);
  let user: User | null = null;
  try {
    if (req.method === "GET" || req.method === "HEAD") {
      if (url.pathname === "/health") return withSecurityHeaders(text("ok"));
      if (url.pathname === "/favicon.ico") return withSecurityHeaders(redirect("/assets/favicon.svg"));
      if (url.pathname.startsWith("/assets/")) {
        return withSecurityHeaders(await serveAsset(url.pathname.slice("/assets/".length)));
      }
    }

    const sessionId = readCookie(req, SESSION_COOKIE_NAME);
    if (sessionId) user = store.userForSession(sessionId);

    const found = matchRoute(req.method, url.pathname);
    if (!found) return withSecurityHeaders(notFound(user));

    if (found.def.auth && !user) {
      const next = encodeURIComponent(`${url.pathname}${url.search}`);
      const headers: Record<string, string> = sessionId
        ? { "set-cookie": clearSessionCookieHeader() }
        : {};
      return withSecurityHeaders(redirect(`/login?next=${next}`, headers));
    }

    const ctx: RequestContext = {
      req,
      url,
      params: found.params,
      store,
      user,
      form: req.method === "POST" ? await parseForm(req) : new URLSearchParams(),
    };

    return withSecurityHeaders(await found.def.handler(ctx));
  } catch (error) {
    return withSecurityHeaders(serverError(user, url, error));
  }
}
