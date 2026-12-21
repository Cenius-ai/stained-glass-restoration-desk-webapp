/**
 * Window create / edit form.
 *
 * The same markup serves both modes; a failed submit re-renders at 400 with the
 * submitted values and per-field messages intact.
 */

import type { User, WindowStatus } from "../data/types.ts";
import { renderPage } from "./layout.ts";
import { ariaInvalid, describedBy, fieldError, formLevelError, pageHead } from "./components.ts";
import { WINDOW_STATUSES, WINDOW_STATUS_LABELS } from "../domain/enums.ts";
import { escapeHtml } from "../lib/html.ts";

export interface WindowFormValues {
  name: string;
  site: string;
  status: string;
  installedYear: string;
  craftNotes: string;
}

export const EMPTY_WINDOW_FORM: WindowFormValues = {
  name: "",
  site: "",
  status: "active",
  installedYear: "",
  craftNotes: "",
};

export interface WindowFormState {
  mode: "create" | "edit";
  windowId?: string;
  values: WindowFormValues;
  errors: Record<string, string>;
}

function statusOptions(selected: string): string {
  return WINDOW_STATUSES.map((status: WindowStatus) => {
    const isSelected = status === selected ? " selected" : "";
    return `<option value="${status}"${isSelected}>${WINDOW_STATUS_LABELS[status]}</option>`;
  }).join("");
}

export function renderWindowForm(options: {
  user: User;
  state: WindowFormState;
  notice?: string | null;
  status?: number;
}): Response {
  const { state } = options;
  const isEdit = state.mode === "edit";
  const action = isEdit ? `/windows/${escapeHtml(state.windowId ?? "")}` : "/windows";
  const cancelHref = isEdit ? `/windows/${escapeHtml(state.windowId ?? "")}` : "/windows";

  const body = `
    ${pageHead({
      eyebrow: isEdit ? "Edit window" : "New window",
      title: isEdit ? "Edit window" : "New window",
      lede: "Name and site are required. Status must be one of the three conservation states.",
    })}
    <form method="post" action="${action}" class="stack form-panel reveal">
      ${formLevelError(state.errors)}
      <div class="field">
        <label for="name">Window name</label>
        <input id="name" name="name" type="text" required maxlength="120"
          placeholder="East chancel — St Anne and the Virgin"
          value="${escapeHtml(state.values.name)}"${ariaInvalid(state.errors, "name")}${describedBy(state.errors, "name")}>
        ${fieldError(state.errors, "name")}
      </div>
      <div class="field">
        <label for="site">Site</label>
        <input id="site" name="site" type="text" required maxlength="120"
          placeholder="St Anne, Marbury"
          value="${escapeHtml(state.values.site)}"${ariaInvalid(state.errors, "site")}${describedBy(state.errors, "site")}>
        ${fieldError(state.errors, "site")}
      </div>
      <div class="field-row">
        <div class="field">
          <label for="status">Status</label>
          <select id="status" name="status" required${ariaInvalid(state.errors, "status")}${describedBy(state.errors, "status")}>
            ${statusOptions(state.values.status)}
          </select>
          ${fieldError(state.errors, "status")}
        </div>
        <div class="field">
          <label for="installedYear">Installed year <span class="hint">optional, 1200–2100</span></label>
          <input id="installedYear" name="installedYear" type="number" inputmode="numeric" min="1200" max="2100" step="1"
            value="${escapeHtml(state.values.installedYear)}"${ariaInvalid(state.errors, "installedYear")}${describedBy(state.errors, "installedYear")}>
          ${fieldError(state.errors, "installedYear")}
        </div>
      </div>
      <div class="field">
        <label for="craftNotes">Craft notes <span class="hint">optional, up to 2000 characters</span></label>
        <textarea id="craftNotes" name="craftNotes" rows="4" maxlength="2000">${escapeHtml(state.values.craftNotes)}</textarea>
        ${fieldError(state.errors, "craftNotes")}
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit" data-busy-label="Saving…">${isEdit ? "Save window" : "Create window"}</button>
        <a class="btn btn-ghost" href="${cancelHref}">Cancel</a>
      </div>
    </form>`;

  return renderPage({
    title: isEdit ? "Edit window" : "New window",
    description: "Record a window's name, site, conservation status, installed year and craft notes.",
    user: options.user,
    active: "/windows",
    notice: options.notice ?? null,
    body,
    status: options.status ?? 200,
  });
}
