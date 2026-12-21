/**
 * Single source of truth for every closed value set in the desk.
 *
 * The union types live in src/data/types.ts; these runtime lists are the
 * allow-lists the validation module and the form controls both read, so a
 * tampered request can never persist a value the UI does not offer.
 */

import type { ApprovalStatus, SurveyCondition, WindowStatus } from "../data/types.ts";

export const WINDOW_STATUSES: readonly WindowStatus[] = ["active", "in_restoration", "conserved"];

export const WINDOW_STATUS_LABELS: Record<WindowStatus, string> = {
  active: "Active",
  in_restoration: "In restoration",
  conserved: "Conserved",
};

export const SURVEY_CONDITIONS: readonly SurveyCondition[] = ["stable", "fair", "poor", "critical"];

export const SURVEY_CONDITION_LABELS: Record<SurveyCondition, string> = {
  stable: "Stable",
  fair: "Fair",
  poor: "Poor",
  critical: "Critical",
};

export const APPROVAL_STATUSES: readonly ApprovalStatus[] = ["approved", "pending"];

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  approved: "Approved",
  pending: "Pending",
};

/** Standard Orton cones, soft (022) through high (10). */
export const ORTON_CONES: readonly string[] = [
  "022",
  "018",
  "016",
  "014",
  "012",
  "010",
  "08",
  "06",
  "04",
  "02",
  "01",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
];

export const SOAK_MINUTES_MIN = 0;
export const SOAK_MINUTES_MAX = 1440;

export function isWindowStatus(value: string): value is WindowStatus {
  return (WINDOW_STATUSES as readonly string[]).includes(value);
}

export function isSurveyCondition(value: string): value is SurveyCondition {
  return (SURVEY_CONDITIONS as readonly string[]).includes(value);
}

export function isApprovalStatus(value: string): value is ApprovalStatus {
  return (APPROVAL_STATUSES as readonly string[]).includes(value);
}

export function isOrtonCone(value: string): boolean {
  return ORTON_CONES.includes(value);
}
