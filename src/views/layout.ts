/**
 * The document shell: masthead, navigation rail and content column.
 *
 * Everything the browser needs is same-origin (a stylesheet, one script, a
 * local icon and local font files), so the app renders fully with no network.
 */

import type { User } from "../data/types.ts";
import { escapeHtml } from "../lib/html.ts";
import { noticeBanner } from "./components.ts";
import { html } from "../server/respond.ts";

const PRODUCT = "Stained Glass Restoration Desk";

function brandMark(): string {
  return `<svg class="mark" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path d="M12 2 22 12 12 22 2 12Z" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <path d="M12 2v20M2 12h20" stroke="currentColor" stroke-width="0.75"/>
    </svg>`;
}

function navLink(href: string, label: string, active: string): string {
  const isActive = href === active;
  return `<li><a class="rail__link" href="${href}"${isActive ? ' aria-current="page"' : ""}>${escapeHtml(label)}</a></li>`;
}

export interface PageOptions {
  title: string;
  description: string;
  user: User;
  active?: string;
  notice?: string | null;
  body: string;
  status?: number;
}

export function renderPage(options: PageOptions): Response {
  const active = options.active ?? "";
  const document_ = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(options.title)} · ${PRODUCT}</title>
<meta name="description" content="${escapeHtml(options.description)}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/app.css">
<script src="/assets/app.js" defer></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
<header class="masthead">
  <div class="masthead__brand">
    ${brandMark()}
    <span class="masthead__name">${PRODUCT}</span>
  </div>
  <div class="masthead__user">
    <span class="masthead__who">
      <span class="masthead__label">Signed in as</span>
      ${escapeHtml(options.user.email)}
    </span>
    <a class="btn btn-ghost" href="/logout">Sign out</a>
  </div>
</header>
<div class="shell">
  <nav class="rail" aria-label="Primary">
    <ul class="rail__list">
      ${navLink("/", "Dashboard", active)}
      ${navLink("/windows", "Windows", active)}
    </ul>
    <a class="btn btn-primary rail__action" href="/windows/new">Add window</a>
  </nav>
  <main id="main" class="content">
    ${noticeBanner(options.notice ?? null)}
    ${options.body}
  </main>
</div>
<footer class="colophon">
  <p>${PRODUCT} — panel surveys, kiln firings and conservation approvals for one studio bench.</p>
</footer>
</body>
</html>`;
  return html(document_, options.status ?? 200);
}

export interface PublicPageOptions {
  title: string;
  description: string;
  body: string;
  status?: number;
}

export function renderPublicPage(options: PublicPageOptions): Response {
  const document_ = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(options.title)} · ${PRODUCT}</title>
<meta name="description" content="${escapeHtml(options.description)}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/app.css">
<script src="/assets/app.js" defer></script>
</head>
<body class="is-auth">
<a class="skip-link" href="#main">Skip to main content</a>
<div class="auth-shell">
  <header class="auth-brand reveal">
    ${brandMark()}
    <div>
      <p class="auth-brand__name">${PRODUCT}</p>
      <p class="auth-brand__tagline">Panel condition surveys, kiln firing logs and donor-approved treatments.</p>
    </div>
  </header>
  <main id="main" class="auth-card reveal">
    ${options.body}
  </main>
  <footer class="colophon">
    <p>Offline conservation records for one studio bench. No external services.</p>
  </footer>
</div>
</body>
</html>`;
  return html(document_, options.status ?? 200);
}
