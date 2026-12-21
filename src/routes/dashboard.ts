/**
 * Dashboard route: joins the store's pending approvals and recent activity to
 * the windows they belong to.
 */

import type { RequestContext } from "../server/context.ts";
import { currentUser } from "../server/context.ts";
import type { Firing, Survey, TreatmentApproval, Window } from "../data/types.ts";
import { readFlash } from "../lib/flash.ts";
import { renderDashboard } from "../views/dashboard.ts";

const RECENT_LIMIT = 5;

export function dashboard(ctx: RequestContext): Response {
  const user = currentUser(ctx);
  const store = ctx.store;

  const pending: Array<{ approval: TreatmentApproval; window: Window }> = [];
  for (const approval of store.pendingApprovals()) {
    const window = store.window(approval.windowId);
    if (window) pending.push({ approval, window });
  }

  const surveys: Array<{ survey: Survey; window: Window }> = [];
  for (const survey of store.recentSurveys(RECENT_LIMIT)) {
    const window = store.window(survey.windowId);
    if (window) surveys.push({ survey, window });
  }

  const firings: Array<{ firing: Firing; window: Window }> = [];
  for (const firing of store.recentFirings(RECENT_LIMIT)) {
    const window = store.window(firing.windowId);
    if (window) firings.push({ firing, window });
  }

  const windows = store.windows();

  return renderDashboard({
    user,
    counts: store.countWindowsByStatus(),
    total: windows.length,
    pending,
    surveys,
    firings,
    notice: readFlash(ctx.url),
  });
}
