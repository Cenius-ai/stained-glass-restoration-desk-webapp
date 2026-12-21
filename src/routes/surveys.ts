/**
 * Panel condition survey routes, always scoped to an existing window.
 */

import type { RequestContext } from "../server/context.ts";
import { currentUser, field, param } from "../server/context.ts";
import { flashHref } from "../lib/flash.ts";
import { validateSurvey } from "../domain/validation.ts";
import { redirect } from "../server/respond.ts";
import { renderWindowMissing } from "../views/window_detail.ts";
import {
  emptySurveyForm,
  renderSurveyForm,
  type SurveyFormValues,
} from "../views/survey_form.ts";

function valuesFromForm(ctx: RequestContext): SurveyFormValues {
  return {
    surveyedOn: field(ctx, "surveyedOn"),
    overallCondition: field(ctx, "overallCondition"),
    crackedQuarry: field(ctx, "crackedQuarry"),
    leadCame: field(ctx, "leadCame"),
  };
}

export function newSurveyForm(ctx: RequestContext): Response {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);
  return renderSurveyForm({ user, window, state: { values: emptySurveyForm(), errors: {} } });
}

export async function createSurvey(ctx: RequestContext): Promise<Response> {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);

  const validated = validateSurvey(ctx.form);
  if (!validated.ok) {
    return renderSurveyForm({
      user,
      window,
      state: { values: valuesFromForm(ctx), errors: validated.errors },
      status: 400,
    });
  }

  await ctx.store.insertSurvey({ windowId: window.id, ...validated.value });
  return redirect(flashHref(`/windows/${window.id}`, "survey-saved"));
}
