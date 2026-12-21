/**
 * Panel condition survey section for a window detail page.
 */

import type { Survey, Window } from "../data/types.ts";
import { conditionBadge, dataTable, emptyState, sectionHead } from "./components.ts";
import { escapeHtml, formatDay, humanizeSince } from "../lib/html.ts";

function note(value: string): string {
  if (!value) return `<span class="muted">—</span>`;
  return escapeHtml(value);
}

export function surveySection(window: Window, surveys: Survey[]): string {
  const addHref = `/windows/${escapeHtml(window.id)}/surveys/new`;
  const action = `<a class="btn btn-secondary" href="${addHref}">Add survey</a>`;
  const meta = surveys.length === 0
    ? "Cracked quarry and lead came notes, newest survey first."
    : `${surveys.length} recorded, newest survey first.`;

  const content = surveys.length === 0
    ? emptyState({
      title: "No surveys yet",
      body:
        "Record the first panel condition survey: the survey date, the overall condition and the cracked quarry or lead came notes.",
      actionHref: addHref,
      actionLabel: "Add panel condition survey",
    })
    : dataTable(
      [
        { label: "Surveyed" },
        { label: "Overall condition" },
        { label: "Cracked quarry" },
        { label: "Lead came" },
        { label: "Recorded" },
      ],
      surveys.map((survey) => [
        formatDay(survey.surveyedOn),
        conditionBadge(survey.overallCondition),
        note(survey.crackedQuarry),
        note(survey.leadCame),
        humanizeSince(survey.createdAt),
      ]),
    );

  return `${sectionHead("01", "Panel condition surveys", { meta, actionHtml: action })}${content}`;
}
