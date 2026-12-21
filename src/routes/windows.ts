/**
 * Window registry routes: list, detail, create, edit and delete.
 */

import type { RequestContext } from "../server/context.ts";
import { currentUser, field, param } from "../server/context.ts";
import { readFlash, flashHref } from "../lib/flash.ts";
import { validateWindow } from "../domain/validation.ts";
import { redirect } from "../server/respond.ts";
import { renderWindowList } from "../views/window_list.ts";
import { renderWindowDetail, renderWindowMissing } from "../views/window_detail.ts";
import { EMPTY_WINDOW_FORM, renderWindowForm, type WindowFormValues } from "../views/window_form.ts";

function valuesFromForm(ctx: RequestContext): WindowFormValues {
  return {
    name: field(ctx, "name"),
    site: field(ctx, "site"),
    status: field(ctx, "status"),
    installedYear: field(ctx, "installedYear"),
    craftNotes: field(ctx, "craftNotes"),
  };
}

export function listWindows(ctx: RequestContext): Response {
  return renderWindowList({
    user: currentUser(ctx),
    windows: ctx.store.windows(),
    notice: readFlash(ctx.url),
  });
}

export function newWindowForm(ctx: RequestContext): Response {
  return renderWindowForm({
    user: currentUser(ctx),
    state: { mode: "create", values: { ...EMPTY_WINDOW_FORM }, errors: {} },
  });
}

export async function createWindow(ctx: RequestContext): Promise<Response> {
  const submitted = valuesFromForm(ctx);
  const validated = validateWindow(ctx.form);
  if (!validated.ok) {
    return renderWindowForm({
      user: currentUser(ctx),
      state: { mode: "create", values: submitted, errors: validated.errors },
      status: 400,
    });
  }
  await ctx.store.insertWindow(validated.value);
  return redirect(flashHref("/windows", "window-saved"));
}

export function showWindow(ctx: RequestContext): Response {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);
  return renderWindowDetail({
    user,
    window,
    surveys: ctx.store.surveys(window.id),
    firings: ctx.store.firings(window.id),
    approvals: ctx.store.approvals(window.id),
    notice: readFlash(ctx.url),
  });
}

export function editWindowForm(ctx: RequestContext): Response {
  const user = currentUser(ctx);
  const window = ctx.store.window(param(ctx, "id"));
  if (!window) return renderWindowMissing(user);
  return renderWindowForm({
    user,
    state: {
      mode: "edit",
      windowId: window.id,
      values: {
        name: window.name,
        site: window.site,
        status: window.status,
        installedYear: window.installedYear === null ? "" : String(window.installedYear),
        craftNotes: window.craftNotes,
      },
      errors: {},
    },
  });
}

export async function updateWindow(ctx: RequestContext): Promise<Response> {
  const user = currentUser(ctx);
  const id = param(ctx, "id");
  const window = ctx.store.window(id);
  if (!window) return renderWindowMissing(user);

  const submitted = valuesFromForm(ctx);
  const validated = validateWindow(ctx.form);
  if (!validated.ok) {
    return renderWindowForm({
      user,
      state: { mode: "edit", windowId: id, values: submitted, errors: validated.errors },
      status: 400,
    });
  }

  await ctx.store.updateWindow(id, validated.value);
  return redirect(flashHref(`/windows/${id}`, "window-saved"));
}

export async function deleteWindow(ctx: RequestContext): Promise<Response> {
  const user = currentUser(ctx);
  const id = param(ctx, "id");
  const deleted = await ctx.store.deleteWindow(id);
  if (!deleted) return renderWindowMissing(user);
  return redirect(flashHref("/windows", "window-deleted"));
}
