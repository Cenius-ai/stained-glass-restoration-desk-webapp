/**
 * Dashboard: the first screen after sign-in.
 *
 * A KPI strip of window counts, the treatment approvals still awaiting
 * sign-off, and the latest surveys and firings with links back to their window.
 */

import type { Firing, Survey, TreatmentApproval, User, Window } from "../data/types.ts";
import { renderPage } from "./layout.ts";
import {
  conditionBadge,
  dataTable,
  emptyState,
  pageHead,
  sectionHead,
  statCell,
} from "./components.ts";
import { escapeHtml, formatDay, humanizeSince } from "../lib/html.ts";

export interface DashboardOptions {
  user: User;
  counts: Record<string, number>;
  total: number;
  pending: Array<{ approval: TreatmentApproval; window: Window }>;
  surveys: Array<{ survey: Survey; window: Window }>;
  firings: Array<{ firing: Firing; window: Window }>;
  notice: string | null;
}

function greeting(name: string): string {
  const hour = new Date().getHours();
  const part = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = name.trim().split(/\s+/)[0] || name;
  return `${part}, ${firstName}`;
}

function windowLink(window: Window): string {
  return `<a class="row-link" href="/windows/${escapeHtml(window.id)}">${escapeHtml(window.name)}</a>`;
}

export function renderDashboard(options: DashboardOptions): Response {
  const stats = `<section class="stat-strip reveal" aria-label="Windows by conservation status">
    ${
    statCell({
      label: "Active",
      value: options.counts.active ?? 0,
      note: "in service, monitored",
      href: "/windows",
    })
  }
    ${
    statCell({
      label: "In restoration",
      value: options.counts.in_restoration ?? 0,
      note: "at the bench or off site",
      href: "/windows",
    })
  }
    ${
    statCell({
      label: "Conserved",
      value: options.counts.conserved ?? 0,
      note: "treatment complete",
      href: "/windows",
    })
  }
    ${
    statCell({
      label: "Windows on the books",
      value: options.total,
      note: "across every site",
      href: "/windows",
    })
  }
    ${
    statCell({
      label: "Awaiting sign-off",
      value: options.pending.length,
      note: "treatment approvals pending",
    })
  }
  </section>`;

  if (options.total === 0) {
    const body = `
      ${pageHead({
        eyebrow: "Conservation desk",
        title: greeting(options.user.name),
        lede: "Nothing is on the books yet.",
      })}
      ${stats}
      ${
      emptyState({
        title: "No windows yet",
        body:
          "Add the first window and the desk can start recording panel condition, kiln firings and treatment approvals.",
        actionHref: "/windows/new",
        actionLabel: "Add your first window",
      })
    }`;

    return renderPage({
      title: "Dashboard",
      description: "The studio desk: window counts, pending approvals and recent conservation activity.",
      user: options.user,
      active: "/",
      notice: options.notice,
      body,
    });
  }

  const pendingSection = options.pending.length === 0
    ? emptyState({
      title: "No approvals are waiting",
      body:
        "Every recorded treatment approval has been signed off. Record a new approval from any window record.",
      actionHref: "/windows",
      actionLabel: "Open the registry",
    })
    : dataTable(
      [
        { label: "Window" },
        { label: "Treatment" },
        { label: "Donor dedication" },
        { label: "Recorded" },
      ],
      options.pending.map(({ approval, window }) => [
        windowLink(window),
        escapeHtml(approval.treatment),
        escapeHtml(approval.donorDedication),
        humanizeSince(approval.createdAt),
      ]),
    );

  const surveySection = options.surveys.length === 0
    ? emptyState({
      title: "No surveys recorded yet",
      body: "Panel condition surveys appear here as soon as the first one is recorded.",
      actionHref: "/windows",
      actionLabel: "Open the registry",
    })
    : dataTable(
      [
        { label: "Window" },
        { label: "Surveyed" },
        { label: "Overall condition" },
        { label: "Cracked quarry" },
      ],
      options.surveys.map(({ survey, window }) => [
        windowLink(window),
        formatDay(survey.surveyedOn),
        conditionBadge(survey.overallCondition),
        survey.crackedQuarry
          ? escapeHtml(survey.crackedQuarry)
          : `<span class="muted">—</span>`,
      ]),
    );

  const firingSection = options.firings.length === 0
    ? emptyState({
      title: "No firings logged yet",
      body: "Kiln firings appear here once a cone and soak time have been recorded.",
      actionHref: "/windows",
      actionLabel: "Open the registry",
    })
    : dataTable(
      [
        { label: "Window" },
        { label: "Firing date" },
        { label: "Cone and soak" },
        { label: "Kiln / program" },
      ],
      options.firings.map(({ firing, window }) => [
        windowLink(window),
        formatDay(firing.firingDate),
        `<span class="mono">Cone ${escapeHtml(firing.cone)}</span> — ${firing.soakMinutes} min soak`,
        firing.kiln ? escapeHtml(firing.kiln) : `<span class="muted">—</span>`,
      ]),
    );

  const body = `
    ${pageHead({
      eyebrow: "Conservation desk",
      title: greeting(options.user.name),
      lede: `${options.total} windows on the books; ${options.pending.length} treatment approvals still awaiting sign-off.`,
      actionHtml: `<a class="btn btn-primary" href="/windows/new">Add window</a>`,
    })}
    ${stats}
    ${sectionHead("01", "Approvals awaiting sign-off", {
      meta: "Conservation treatments that still need a decision.",
    })}
    ${pendingSection}
    ${sectionHead("02", "Recent panel condition surveys", {
      meta: "The five most recent surveys across every window.",
      actionHtml: `<a class="btn btn-ghost" href="/windows">All windows</a>`,
    })}
    ${surveySection}
    ${sectionHead("03", "Recent kiln firings", {
      meta: "The five most recent firings, with cone and soak time.",
      actionHtml: `<a class="btn btn-ghost" href="/windows">All windows</a>`,
    })}
    ${firingSection}`;

  return renderPage({
    title: "Dashboard",
    description: "The studio desk: window counts, pending approvals and recent conservation activity.",
    user: options.user,
    active: "/",
    notice: options.notice,
    body,
  });
}
