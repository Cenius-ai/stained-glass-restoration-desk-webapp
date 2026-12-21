/**
 * Window detail: the header, the three restoration record sections, and the
 * in-page delete confirmation.
 */

import type { Firing, Survey, TreatmentApproval, User, Window } from "../data/types.ts";
import { renderPage } from "./layout.ts";
import { errorBanner, pageHead, windowStatusBadge } from "./components.ts";
import { escapeHtml, humanizeSince } from "../lib/html.ts";
import { surveySection } from "./survey_list.ts";
import { firingSection } from "./firing_list.ts";
import { approvalSection } from "./approval_list.ts";

export interface WindowDetailOptions {
  user: User;
  window: Window;
  surveys: Survey[];
  firings: Firing[];
  approvals: TreatmentApproval[];
  notice: string | null;
}

export function renderWindowDetail(options: WindowDetailOptions): Response {
  const { window } = options;
  const installed = window.installedYear === null ? "" : ` · installed ${window.installedYear}`;
  const lede = `${escapeHtml(window.site)}${installed} ${windowStatusBadge(window.status)}`;

  const deletePrompt = `Delete “${window.name}” and every survey, firing and approval recorded against it?`;
  const actions = `
    <a class="btn btn-secondary" href="/windows/${escapeHtml(window.id)}/edit">Edit window</a>
    <form class="inline-form" method="post" action="/windows/${escapeHtml(window.id)}/delete" data-confirm="${escapeHtml(deletePrompt)}">
      <button class="btn btn-danger" type="submit" data-busy-label="Deleting…">Delete window</button>
    </form>`;

  const craftNotes = window.craftNotes
    ? `<section class="panel reveal">
        <h2 class="panel__title">Craft notes</h2>
        <p class="panel__body">${escapeHtml(window.craftNotes)}</p>
      </section>`
    : "";

  const body = `
    <p class="breadcrumb reveal"><a href="/windows">← All windows</a></p>
    ${pageHead({
      eyebrow: "Window record",
      title: window.name,
      lede,
      actionHtml: actions,
    })}
    <p class="meta-line reveal">Added ${humanizeSince(window.createdAt)} · last updated ${
    humanizeSince(window.updatedAt)
  }</p>
    ${craftNotes}
    ${surveySection(window, options.surveys)}
    ${firingSection(window, options.firings)}
    ${approvalSection(window, options.approvals)}`;

  return renderPage({
    title: window.name,
    description: `${window.name} at ${window.site}: condition surveys, kiln firings and treatment approvals.`,
    user: options.user,
    active: "/windows",
    notice: options.notice,
    body,
  });
}

export function renderWindowMissing(user: User): Response {
  const body = `
    <p class="breadcrumb reveal"><a href="/windows">← All windows</a></p>
    ${errorBanner("That window is not in the registry — it may have been deleted.")}
    <h1>Window not found</h1>
    <p class="lede">Nothing is recorded against that id. Open the registry to pick a window that exists.</p>
    <p class="form-actions"><a class="btn btn-primary" href="/windows">Back to the registry</a></p>`;

  return renderPage({
    title: "Window not found",
    description: "That window is not in the registry.",
    user,
    active: "/windows",
    body,
    status: 404,
  });
}
