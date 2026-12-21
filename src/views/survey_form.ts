/**
 * Panel condition survey form.
 *
 * Every control has a real, valid default, so the form is completable in one
 * pass; the "at least one note" rule is stated before submit.
 */

import type { User, Window } from "../data/types.ts";
import { renderPage } from "./layout.ts";
import { ariaInvalid, describedBy, fieldError, formLevelError, pageHead } from "./components.ts";
import { SURVEY_CONDITIONS, SURVEY_CONDITION_LABELS } from "../domain/enums.ts";
import { escapeHtml, todayIsoDate } from "../lib/html.ts";

export interface SurveyFormValues {
  surveyedOn: string;
  overallCondition: string;
  crackedQuarry: string;
  leadCame: string;
}

export function emptySurveyForm(): SurveyFormValues {
  return {
    surveyedOn: todayIsoDate(),
    overallCondition: "stable",
    crackedQuarry: "",
    leadCame: "",
  };
}

export interface SurveyFormState {
  values: SurveyFormValues;
  errors: Record<string, string>;
}

export function renderSurveyForm(options: {
  user: User;
  window: Window;
  state: SurveyFormState;
  notice?: string | null;
  status?: number;
}): Response {
  const { window } = options;
  const { state } = options;
  const windowHref = `/windows/${escapeHtml(window.id)}`;
  const options_ = SURVEY_CONDITIONS.map((condition) =>
    `<option value="${condition}"${
      condition === state.values.overallCondition ? " selected" : ""
    }>${SURVEY_CONDITION_LABELS[condition]}</option>`
  ).join("");

  const body = `
    <p class="breadcrumb reveal"><a href="/windows">All windows</a> / <a href="${windowHref}">${escapeHtml(window.name)}</a></p>
    ${pageHead({
      eyebrow: "Panel condition survey",
      title: "New panel condition survey",
      lede: `For <strong>${escapeHtml(window.name)}</strong> at ${escapeHtml(window.site)}.`,
    })}
    <form method="post" action="${windowHref}/surveys" class="stack form-panel reveal">
      ${formLevelError(state.errors)}
      <div class="field-row">
        <div class="field">
          <label for="surveyedOn">Survey date</label>
          <input id="surveyedOn" name="surveyedOn" type="date" required
            value="${escapeHtml(state.values.surveyedOn)}"${ariaInvalid(state.errors, "surveyedOn")}${describedBy(state.errors, "surveyedOn")}>
          ${fieldError(state.errors, "surveyedOn")}
        </div>
        <div class="field">
          <label for="overallCondition">Overall condition</label>
          <select id="overallCondition" name="overallCondition" required${ariaInvalid(state.errors, "overallCondition")}${describedBy(state.errors, "overallCondition")}>
            ${options_}
          </select>
          ${fieldError(state.errors, "overallCondition")}
        </div>
      </div>
      <p class="form-rule">Record at least one of the two notes below: the cracked quarry condition or the lead came condition.</p>
      <div class="field">
        <label for="crackedQuarry">Cracked quarry notes <span class="hint">up to 2000 characters</span></label>
        <textarea id="crackedQuarry" name="crackedQuarry" rows="4" maxlength="2000"
          placeholder="Nine quarries cracked across the tracery head."
          ${ariaInvalid(state.errors, "crackedQuarry")}${describedBy(state.errors, "crackedQuarry")}>${escapeHtml(state.values.crackedQuarry)}</textarea>
        ${fieldError(state.errors, "crackedQuarry")}
      </div>
      <div class="field">
        <label for="leadCame">Lead came notes <span class="hint">up to 2000 characters</span></label>
        <textarea id="leadCame" name="leadCame" rows="4" maxlength="2000"
          placeholder="South edge came bowed and oxidised."
          ${ariaInvalid(state.errors, "leadCame")}${describedBy(state.errors, "leadCame")}>${escapeHtml(state.values.leadCame)}</textarea>
        ${fieldError(state.errors, "leadCame")}
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit" data-busy-label="Saving…">Save survey</button>
        <a class="btn btn-ghost" href="${windowHref}">Cancel</a>
      </div>
    </form>`;

  return renderPage({
    title: `New survey — ${window.name}`,
    description: `Record a panel condition survey for ${window.name} at ${window.site}.`,
    user: options.user,
    active: "/windows",
    notice: options.notice ?? null,
    body,
    status: options.status ?? 200,
  });
}
