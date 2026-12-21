/**
 * Conservation treatment approval form, carrying the donor dedication text.
 */

import type { User, Window } from "../data/types.ts";
import { renderPage } from "./layout.ts";
import { ariaInvalid, describedBy, fieldError, formLevelError, pageHead } from "./components.ts";
import { APPROVAL_STATUS_LABELS } from "../domain/enums.ts";
import type { ApprovalStatus } from "../data/types.ts";
import { escapeHtml } from "../lib/html.ts";

/** Pending first: a newly recorded approval is normally still awaiting sign-off. */
const STATUS_ORDER: ApprovalStatus[] = ["pending", "approved"];

export interface ApprovalFormValues {
  treatment: string;
  donorDedication: string;
  status: string;
  approvedByName: string;
}

export function emptyApprovalForm(): ApprovalFormValues {
  return { treatment: "", donorDedication: "", status: "pending", approvedByName: "" };
}

export interface ApprovalFormState {
  values: ApprovalFormValues;
  errors: Record<string, string>;
}

export function renderApprovalForm(options: {
  user: User;
  window: Window;
  state: ApprovalFormState;
  notice?: string | null;
  status?: number;
}): Response {
  const { window } = options;
  const { state } = options;
  const windowHref = `/windows/${escapeHtml(window.id)}`;
  const statusOptions = STATUS_ORDER.map((status) =>
    `<option value="${status}"${status === state.values.status ? " selected" : ""}>${
      APPROVAL_STATUS_LABELS[status]
    }</option>`
  ).join("");

  const body = `
    <p class="breadcrumb reveal"><a href="/windows">All windows</a> / <a href="${windowHref}">${escapeHtml(window.name)}</a></p>
    ${pageHead({
      eyebrow: "Treatment approval",
      title: "Record a treatment approval",
      lede: `For <strong>${escapeHtml(window.name)}</strong> at ${escapeHtml(window.site)}.`,
    })}
    <form method="post" action="${windowHref}/approvals" class="stack form-panel reveal">
      ${formLevelError(state.errors)}
      <div class="field">
        <label for="treatment">Treatment description</label>
        <textarea id="treatment" name="treatment" rows="3" required maxlength="500"
          placeholder="Re-lead the three chancel lights and re-putty the perimeter."
          ${ariaInvalid(state.errors, "treatment")}${describedBy(state.errors, "treatment")}>${escapeHtml(state.values.treatment)}</textarea>
        ${fieldError(state.errors, "treatment")}
      </div>
      <div class="field">
        <label for="donorDedication">Donor dedication text <span class="hint">this is the text that will appear on the dedication</span></label>
        <textarea id="donorDedication" name="donorDedication" rows="3" required maxlength="500"
          placeholder="Given in memory of Margaret Ellery."
          ${ariaInvalid(state.errors, "donorDedication")}${describedBy(state.errors, "donorDedication")}>${escapeHtml(state.values.donorDedication)}</textarea>
        ${fieldError(state.errors, "donorDedication")}
      </div>
      <div class="field-row">
        <div class="field">
          <label for="status">Status</label>
          <select id="status" name="status" required${ariaInvalid(state.errors, "status")}${describedBy(state.errors, "status")}>
            ${statusOptions}
          </select>
          ${fieldError(state.errors, "status")}
        </div>
        <div class="field">
          <label for="approvedByName">Approving conservator <span class="hint">optional when pending</span></label>
          <input id="approvedByName" name="approvedByName" type="text" maxlength="120" placeholder="H. Ashworth, Studio Lead"
            value="${escapeHtml(state.values.approvedByName)}"${ariaInvalid(state.errors, "approvedByName")}${describedBy(state.errors, "approvedByName")}>
          ${fieldError(state.errors, "approvedByName")}
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit" data-busy-label="Saving…">Record approval</button>
        <a class="btn btn-ghost" href="${windowHref}">Cancel</a>
      </div>
    </form>`;

  return renderPage({
    title: `Treatment approval — ${window.name}`,
    description: `Record a conservation treatment approval and donor dedication for ${window.name}.`,
    user: options.user,
    active: "/windows",
    notice: options.notice ?? null,
    body,
    status: options.status ?? 200,
  });
}
