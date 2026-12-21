/**
 * Kiln firing form for painted glass: Orton cone and soak time.
 */

import type { User, Window } from "../data/types.ts";
import { renderPage } from "./layout.ts";
import { ariaInvalid, describedBy, fieldError, formLevelError, pageHead } from "./components.ts";
import { ORTON_CONES, SOAK_MINUTES_MAX, SOAK_MINUTES_MIN } from "../domain/enums.ts";
import { escapeHtml, todayIsoDate } from "../lib/html.ts";

export interface FiringFormValues {
  firingDate: string;
  cone: string;
  soakMinutes: string;
  kiln: string;
  notes: string;
}

/**
 * The cone select carries no empty placeholder: the standard practice is a
 * mid-range cone, so the form is valid on the first submit and a cone outside
 * the list can only arrive from a tampered request.
 */
export function emptyFiringForm(): FiringFormValues {
  return {
    firingDate: todayIsoDate(),
    cone: "018",
    soakMinutes: "10",
    kiln: "",
    notes: "",
  };
}

export interface FiringFormState {
  values: FiringFormValues;
  errors: Record<string, string>;
}

export function renderFiringForm(options: {
  user: User;
  window: Window;
  state: FiringFormState;
  notice?: string | null;
  status?: number;
}): Response {
  const { window } = options;
  const { state } = options;
  const windowHref = `/windows/${escapeHtml(window.id)}`;
  const coneOptions = ORTON_CONES.map((cone) =>
    `<option value="${cone}"${cone === state.values.cone ? " selected" : ""}>${cone}</option>`
  ).join("");

  const body = `
    <p class="breadcrumb reveal"><a href="/windows">All windows</a> / <a href="${windowHref}">${escapeHtml(window.name)}</a></p>
    ${pageHead({
      eyebrow: "Kiln firing log",
      title: "Log a kiln firing",
      lede: `Painted glass fired for <strong>${escapeHtml(window.name)}</strong> at ${escapeHtml(window.site)}.`,
    })}
    <form method="post" action="${windowHref}/firings" class="stack form-panel reveal">
      ${formLevelError(state.errors)}
      <div class="field-row">
        <div class="field">
          <label for="firingDate">Firing date</label>
          <input id="firingDate" name="firingDate" type="date" required
            value="${escapeHtml(state.values.firingDate)}"${ariaInvalid(state.errors, "firingDate")}${describedBy(state.errors, "firingDate")}>
          ${fieldError(state.errors, "firingDate")}
        </div>
        <div class="field">
          <label for="cone">Orton cone</label>
          <select id="cone" name="cone" required${ariaInvalid(state.errors, "cone")}${describedBy(state.errors, "cone")}>
            ${coneOptions}
          </select>
          ${fieldError(state.errors, "cone")}
        </div>
        <div class="field">
          <label for="soakMinutes">Soak minutes <span class="hint">whole minutes, ${SOAK_MINUTES_MIN}–${SOAK_MINUTES_MAX}</span></label>
          <input id="soakMinutes" name="soakMinutes" type="number" inputmode="numeric" required
            min="${SOAK_MINUTES_MIN}" max="${SOAK_MINUTES_MAX}" step="1"
            value="${escapeHtml(state.values.soakMinutes)}"${ariaInvalid(state.errors, "soakMinutes")}${describedBy(state.errors, "soakMinutes")}>
          ${fieldError(state.errors, "soakMinutes")}
        </div>
      </div>
      <div class="field">
        <label for="kiln">Kiln or program <span class="hint">optional, up to 80 characters</span></label>
        <input id="kiln" name="kiln" type="text" maxlength="80" placeholder="Kiln 2 — schedule PG-3"
          value="${escapeHtml(state.values.kiln)}"${ariaInvalid(state.errors, "kiln")}${describedBy(state.errors, "kiln")}>
        ${fieldError(state.errors, "kiln")}
      </div>
      <div class="field">
        <label for="notes">Result notes <span class="hint">optional, up to 2000 characters</span></label>
        <textarea id="notes" name="notes" rows="4" maxlength="2000" placeholder="Flux held, no bubbling on the faces.">${escapeHtml(state.values.notes)}</textarea>
        ${fieldError(state.errors, "notes")}
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit" data-busy-label="Saving…">Log firing</button>
        <a class="btn btn-ghost" href="${windowHref}">Cancel</a>
      </div>
    </form>`;

  return renderPage({
    title: `Log firing — ${window.name}`,
    description: `Log an Orton cone and soak time for a firing of painted glass on ${window.name}.`,
    user: options.user,
    active: "/windows",
    notice: options.notice ?? null,
    body,
    status: options.status ?? 200,
  });
}
