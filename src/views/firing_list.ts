/**
 * Kiln firing log section for a window detail page.
 */

import type { Firing, Window } from "../data/types.ts";
import { dataTable, emptyState, sectionHead } from "./components.ts";
import { escapeHtml, formatDay, humanizeSince } from "../lib/html.ts";

function optional(value: string): string {
  if (!value) return `<span class="muted">—</span>`;
  return escapeHtml(value);
}

export function firingSection(window: Window, firings: Firing[]): string {
  const addHref = `/windows/${escapeHtml(window.id)}/firings/new`;
  const action = `<a class="btn btn-secondary" href="${addHref}">Log firing</a>`;
  const meta = firings.length === 0
    ? "Orton cone and soak time for each firing of painted glass, earliest first."
    : `${firings.length} logged, earliest firing first.`;

  const content = firings.length === 0
    ? emptyState({
      title: "No firings logged yet",
      body:
        "Log the first kiln firing for this window: the firing date, the Orton cone and the soak time in whole minutes.",
      actionHref: addHref,
      actionLabel: "Log kiln firing",
    })
    : dataTable(
      [
        { label: "Firing date" },
        { label: "Cone and soak" },
        { label: "Kiln / program" },
        { label: "Result notes" },
        { label: "Logged" },
      ],
      firings.map((firing) => [
        formatDay(firing.firingDate),
        `<span class="mono">Cone ${escapeHtml(firing.cone)}</span> — ${firing.soakMinutes} min soak`,
        optional(firing.kiln),
        optional(firing.notes),
        humanizeSince(firing.createdAt),
      ]),
    );

  return `${sectionHead("02", "Kiln firing log", { meta, actionHtml: action })}${content}`;
}
