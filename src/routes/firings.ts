/**
 * Kiln firing log routes, always scoped to an existing window.
 */

import type { RequestContext } from "../server/context.ts";
import { currentUser, field, param } from "../server/context.ts";
import { flashHref } from "../lib/flash.ts";
import { validateFiring } from "../domain/validation.ts";
import { redirect } from "../server/respond.ts";
import { renderWindowMissing } from "../views/window_detail.ts";
import {
  emptyFiringForm,
  renderFiringForm,
  type FiringFormValues,
} from "../views/firing_form.ts";

function valuesFromForm(ctx: RequestContext): FiringFormValues {
  return {
    firingDate: field(ctx, "firingDate"),
    cone: field(ctx, "cone"),
    soakMinutes: field(ctx, "soakMinutes"),
    kiln: field(ctx, "kiln"),
    notes: field(ctx, "notes"),
  };
}

export function newFiringForm(ctx: RequestContext): Response {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);
  return renderFiringForm({ user, window, state: { values: emptyFiringForm(), errors: {} } });
}

export async function createFiring(ctx: RequestContext): Promise<Response> {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);

  const validated = validateFiring(ctx.form);
  if (!validated.ok) {
    return renderFiringForm({
      user,
      window,
      state: { values: valuesFromForm(ctx), errors: validated.errors },
      status: 400,
    });
  }

  await ctx.store.insertFiring({ windowId: window.id, ...validated.value });
  return redirect(flashHref(`/windows/${window.id}`, "firing-saved"));
}
