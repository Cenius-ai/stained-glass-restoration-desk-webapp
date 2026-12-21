/**
 * Windows list.
 *
 * A dense registry table; a name links straight to that window's detail page.
 */

import type { User, Window } from "../data/types.ts";
import { renderPage } from "./layout.ts";
import { dataTable, emptyState, pageHead, windowStatusBadge } from "./components.ts";
import { escapeHtml, humanizeSince } from "../lib/html.ts";

export function renderWindowList(options: {
  user: User;
  windows: Window[];
  notice: string | null;
}): Response {
  const rows = options.windows.map((window) => [
    `<a class="row-link" href="/windows/${escapeHtml(window.id)}">${escapeHtml(window.name)}</a>`,
    escapeHtml(window.site),
    windowStatusBadge(window.status),
    window.installedYear === null ? "—" : String(window.installedYear),
    humanizeSince(window.updatedAt),
  ]);

  const registry = options.windows.length === 0
    ? emptyState({
      title: "No windows recorded yet",
      body:
        "Add the first window to open a condition survey, a kiln firing log and treatment approvals against it.",
      actionHref: "/windows/new",
      actionLabel: "Add window",
    })
    : dataTable(
      [
        { label: "Window" },
        { label: "Site" },
        { label: "Status" },
        { label: "Installed", align: "right" },
        { label: "Last updated" },
      ],
      rows,
    );

  const body = `
    ${pageHead({
      eyebrow: "Window registry",
      title: "Windows",
      lede:
        "Every panel the studio holds a record for, with its site, conservation status and installed year.",
      actionHtml: `<a class="btn btn-primary" href="/windows/new">Add window</a>`,
    })}
    ${registry}`;

  return renderPage({
    title: "Windows",
    description: "The studio's window registry, with site, status and installed year.",
    user: options.user,
    active: "/windows",
    notice: options.notice,
    body,
  });
}
