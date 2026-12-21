/**
 * Shared rendering primitives: badges, section heads, tables and empty states.
 *
 * Kept in one place so every screen uses the same markup and the same design
 * tokens, and so escaping happens once, here, for the whole app.
 */

import { escapeHtml } from "../lib/html.ts";
import {
  APPROVAL_STATUS_LABELS,
  SURVEY_CONDITION_LABELS,
  WINDOW_STATUS_LABELS,
} from "../domain/enums.ts";
import type { ApprovalStatus, SurveyCondition, WindowStatus } from "../data/types.ts";

export function badge(label: string, tone: string): string {
  return `<span class="badge badge--${tone}">${escapeHtml(label)}</span>`;
}

export function windowStatusBadge(status: WindowStatus): string {
  return badge(WINDOW_STATUS_LABELS[status] ?? status, `w-${status}`);
}

export function conditionBadge(condition: SurveyCondition): string {
  return badge(SURVEY_CONDITION_LABELS[condition] ?? condition, `c-${condition}`);
}

export function approvalStatusBadge(status: ApprovalStatus): string {
  return badge(APPROVAL_STATUS_LABELS[status] ?? status, `a-${status}`);
}

/** The committed signature detail: an oversized ghost numeral behind a heading. */
export function sectionHead(
  numeral: string,
  title: string,
  options: { meta?: string; actionHtml?: string; level?: 1 | 2 } = {},
): string {
  const level = options.level ?? 2;
  const meta = options.meta ? `<p class="section-head__meta">${options.meta}</p>` : "";
  const action = options.actionHtml
    ? `<div class="section-head__action">${options.actionHtml}</div>`
    : "";
  return `
    <header class="section-head reveal">
      <span class="ghost" aria-hidden="true">${escapeHtml(numeral)}</span>
      <div class="section-head__text">
        <h${level}>${escapeHtml(title)}</h${level}>
        ${meta}
      </div>
      ${action}
    </header>`;
}

export function pageHead(options: {
  eyebrow: string;
  title: string;
  lede?: string;
  actionHtml?: string;
}): string {
  const lede = options.lede ? `<p class="lede">${options.lede}</p>` : "";
  const action = options.actionHtml
    ? `<div class="page-head__action">${options.actionHtml}</div>`
    : "";
  return `
    <header class="page-head reveal">
      <p class="eyebrow">${escapeHtml(options.eyebrow)}</p>
      <h1>${escapeHtml(options.title)}</h1>
      ${lede}
      ${action}
    </header>`;
}

export interface Column {
  label: string;
  align?: "right";
}

export function dataTable(columns: Column[], rows: string[][]): string {
  const head = columns
    .map((column) => `<th scope="col"${column.align === "right" ? ' class="num"' : ""}>${escapeHtml(column.label)}</th>`)
    .join("");
  const body = rows
    .map((row) =>
      `<tr>${
        row
          .map((content, index) => {
            const column = columns[index];
            const cls = column?.align === "right" ? ' class="num"' : "";
            return `<td data-label="${escapeHtml(column?.label ?? "")}"${cls}>${content}</td>`;
          })
          .join("")
      }</tr>`
    )
    .join("");
  return `<div class="table-scroll"><table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export function emptyState(options: {
  title: string;
  body: string;
  actionHref?: string;
  actionLabel?: string;
}): string {
  const action = options.actionHref && options.actionLabel
    ? `<a class="btn btn-secondary" href="${escapeHtml(options.actionHref)}">${escapeHtml(options.actionLabel)}</a>`
    : "";
  return `
    <div class="empty-state">
      <p class="empty-state__title">${escapeHtml(options.title)}</p>
      <p class="empty-state__body">${escapeHtml(options.body)}</p>
      ${action}
    </div>`;
}

/**
 * Render a confirmation notice. The caller passes the message resolved by
 * readFlash(), which only ever returns text from the FLASH_MESSAGES allow-list,
 * so nothing from the query string reaches the page.
 */
export function noticeBanner(message: string | null): string {
  if (!message) return "";
  return `<p class="notice notice--ok reveal" role="status">${escapeHtml(message)}</p>`;
}

export function errorBanner(message: string): string {
  return `<p class="notice notice--error reveal" role="alert">${escapeHtml(message)}</p>`;
}

export function statCell(options: {
  label: string;
  value: number | string;
  note: string;
  href?: string;
}): string {
  const inner = `
    <span class="stat__label">${escapeHtml(options.label)}</span>
    <span class="stat__value">${escapeHtml(options.value)}</span>
    <span class="stat__note">${escapeHtml(options.note)}</span>`;
  if (options.href) {
    return `<a class="stat" href="${escapeHtml(options.href)}">${inner}</a>`;
  }
  return `<div class="stat">${inner}</div>`;
}

export function fieldErrorId(name: string): string {
  return `${name}-error`;
}

export function fieldError(errors: Record<string, string>, name: string): string {
  const message = errors[name];
  if (!message) return "";
  return `<p class="field-error" id="${escapeHtml(fieldErrorId(name))}" role="alert">${escapeHtml(message)}</p>`;
}

export function ariaInvalid(errors: Record<string, string>, name: string): string {
  return errors[name] ? ' aria-invalid="true"' : "";
}

export function describedBy(errors: Record<string, string>, name: string, extra?: string): string {
  const ids = [extra, errors[name] ? fieldErrorId(name) : ""].filter(Boolean);
  return ids.length > 0 ? ` aria-describedby="${escapeHtml(ids.join(" "))}"` : "";
}

export function formLevelError(errors: Record<string, string>): string {
  const message = errors.form;
  if (!message) return "";
  return `<p class="form-error" role="alert">${escapeHtml(message)}</p>`;
}
