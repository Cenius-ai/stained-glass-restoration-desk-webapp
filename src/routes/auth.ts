/**
 * Sign-in and sign-out.
 */

import type { RequestContext } from "../server/context.ts";
import { renderLogin } from "../views/login.ts";
import { validateLogin } from "../domain/validation.ts";
import { verifyPassword } from "../domain/auth.ts";
import { redirect } from "../server/respond.ts";
import {
  clearSessionCookieHeader,
  readCookie,
  SESSION_COOKIE_NAME,
  sessionCookieHeader,
} from "../server/session.ts";
import { safeNextPath } from "../server/context.ts";

export function loginPage(ctx: RequestContext): Response {
  return renderLogin({
    email: "",
    errors: {},
    next: safeNextPath(ctx.url.searchParams.get("next")),
  });
}

export async function loginSubmit(ctx: RequestContext): Promise<Response> {
  const submittedEmail = (ctx.form.get("email") ?? "").trim();
  const requestedNext = safeNextPath(ctx.form.get("next"));
  const validated = validateLogin(ctx.form);
  if (!validated.ok) {
    return renderLogin({ email: submittedEmail, errors: validated.errors, next: requestedNext }, 400);
  }

  const user = ctx.store.findUserByEmail(validated.value.email);
  const passwordMatches = user ? await verifyPassword(user, validated.value.password) : false;
  if (!user || !passwordMatches) {
    // One message for both unknown email and wrong password: no enumeration.
    return renderLogin(
      {
        email: validated.value.email,
        errors: { form: "Email or password is incorrect" },
        next: requestedNext,
      },
      400,
    );
  }

  const session = await ctx.store.createSession(user.id);
  const destination = requestedNext ?? "/";
  return redirect(destination, { "set-cookie": sessionCookieHeader(session.id) });
}

export async function logout(ctx: RequestContext): Promise<Response> {
  const sessionId = readCookie(ctx.req, SESSION_COOKIE_NAME);
  if (sessionId) await ctx.store.deleteSession(sessionId);
  return redirect("/login", { "set-cookie": clearSessionCookieHeader() });
}
