/**
 * Sign-in screen.
 *
 * The seeded demo credential is printed on the card (as the build requires)
 * together with a one-click demo sign-in, so the desk is reachable the moment
 * the server boots.
 */

import { renderPublicPage } from "./layout.ts";
import { ariaInvalid, describedBy, fieldError, formLevelError } from "./components.ts";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../domain/auth.ts";
import { escapeHtml } from "../lib/html.ts";

export interface LoginFormState {
  email: string;
  errors: Record<string, string>;
  /** The route the visitor asked for before being sent here, if any. */
  next?: string | null;
}

export function renderLogin(state: LoginFormState, status = 200): Response {
  const nextField = state.next
    ? `<input type="hidden" name="next" value="${escapeHtml(state.next)}">`
    : "";

  const body = `
    <h1 class="auth-card__title">Sign in</h1>
    <p class="auth-card__lede">Conservation records for this studio bench are kept on this machine.</p>
    <form method="post" action="/login" class="stack">
      ${nextField}
      ${formLevelError(state.errors)}
      <div class="field">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="username" required
          value="${escapeHtml(state.email)}"${ariaInvalid(state.errors, "email")}${describedBy(state.errors, "email")}>
        ${fieldError(state.errors, "email")}
      </div>
      <div class="field">
        <label for="password">Password</label>
        <div class="field-inline">
          <input id="password" name="password" type="password" autocomplete="current-password" required${ariaInvalid(state.errors, "password")}${describedBy(state.errors, "password")}>
          <button type="button" class="btn btn-ghost" data-password-toggle aria-controls="password" aria-pressed="false">Show password</button>
        </div>
        ${fieldError(state.errors, "password")}
      </div>
      <button class="btn btn-primary btn-block" type="submit" data-busy-label="Signing in…">Sign in</button>
    </form>
    <aside class="demo-card" aria-labelledby="demo-heading">
      <h2 id="demo-heading">Demo account</h2>
      <p class="demo-card__line">Demo: ${escapeHtml(DEMO_EMAIL)} / ${escapeHtml(DEMO_PASSWORD)}</p>
      <dl class="demo-card__fields">
        <dt>Email</dt><dd>${escapeHtml(DEMO_EMAIL)}</dd>
        <dt>Password</dt><dd>${escapeHtml(DEMO_PASSWORD)}</dd>
      </dl>
      <form method="post" action="/login">
        ${nextField}
        <input type="hidden" name="email" value="${escapeHtml(DEMO_EMAIL)}">
        <input type="hidden" name="password" value="${escapeHtml(DEMO_PASSWORD)}">
        <button class="btn btn-secondary btn-block" type="submit" data-busy-label="Signing in…">Sign in as the demo conservator</button>
      </form>
    </aside>`;

  return renderPublicPage({
    title: "Sign in",
    description:
      "Sign in to the Stained Glass Restoration Desk: panel condition surveys, kiln firings and conservation treatment approvals.",
    body,
    status,
  });
}
