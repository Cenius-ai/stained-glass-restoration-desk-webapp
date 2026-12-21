/**
 * Conservation treatment approval section for a window detail page.
 */

import type { TreatmentApproval, Window } from "../data/types.ts";
import { approvalStatusBadge, dataTable, emptyState, sectionHead } from "./components.ts";
import { escapeHtml, formatDay, humanizeSince } from "../lib/html.ts";

function optional(value: string, fallback = "—"): string {
  if (!value) return `<span class="muted">${escapeHtml(fallback)}</span>`;
  return escapeHtml(value);
}

export function approvalSection(window: Window, approvals: TreatmentApproval[]): string {
  const addHref = `/windows/${escapeHtml(window.id)}/approvals/new`;
  const action = `<a class="btn btn-secondary" href="${addHref}">Add approval</a>`;
  const pending = approvals.filter((approval) => approval.status === "pending").length;
  const meta = approvals.length === 0
    ? "Donor dedication text travels with each approved treatment."
    : `${approvals.length} recorded, ${pending} still awaiting approval.`;

  const content = approvals.length === 0
    ? emptyState({
      title: "No treatment approvals yet",
      body:
        "Record the first conservation treatment approval with the donor dedication text that will appear beneath the window.",
      actionHref: addHref,
      actionLabel: "Add treatment approval",
    })
    : dataTable(
      [
        { label: "Status" },
        { label: "Treatment" },
        { label: "Donor dedication" },
        { label: "Approved by" },
        { label: "Decided" },
      ],
      approvals.map((approval) => [
        approvalStatusBadge(approval.status),
        escapeHtml(approval.treatment),
        escapeHtml(approval.donorDedication),
        optional(approval.approvedByName, "not yet named"),
        approval.decidedOn ? formatDay(approval.decidedOn) : `<span class="muted">awaiting</span>`,
      ]),
    );

  const recentlyLogged = approvals.length > 0
    ? `<p class="section-foot">Most recently recorded approval: ${humanizeSince(approvals[0]?.createdAt)}.</p>`
    : "";

  return `${sectionHead("03", "Conservation treatment approvals", { meta, actionHtml: action })}${content}${recentlyLogged}`;
}
