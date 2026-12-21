/**
 * Conservation treatment approval routes, always scoped to an existing window.
 */

import type { RequestContext } from "../server/context.ts";
import { currentUser, field, param } from "../server/context.ts";
import { flashHref } from "../lib/flash.ts";
import { validateApproval } from "../domain/validation.ts";
import { redirect } from "../server/respond.ts";
import { renderWindowMissing } from "../views/window_detail.ts";
import { todayIsoDate } from "../lib/html.ts";
import {
  emptyApprovalForm,
  renderApprovalForm,
  type ApprovalFormValues,
} from "../views/approval_form.ts";

function valuesFromForm(ctx: RequestContext): ApprovalFormValues {
  return {
    treatment: field(ctx, "treatment"),
    donorDedication: field(ctx, "donorDedication"),
    status: field(ctx, "status"),
    approvedByName: field(ctx, "approvedByName"),
  };
}

export function newApprovalForm(ctx: RequestContext): Response {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);
  return renderApprovalForm({ user, window, state: { values: emptyApprovalForm(), errors: {} } });
}

export async function createApproval(ctx: RequestContext): Promise<Response> {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);

  const validated = validateApproval(ctx.form);
  if (!validated.ok) {
    return renderApprovalForm({
      user,
      window,
      state: { values: valuesFromForm(ctx), errors: validated.errors },
      status: 400,
    });
  }

  // The decision date is derived server-side, never taken from the client.
  const decidedOn = validated.value.status === "approved" ? todayIsoDate() : null;
  await ctx.store.insertApproval({ windowId: window.id, ...validated.value, decidedOn });
  return redirect(flashHref(`/windows/${window.id}`, "approval-saved"));
}
