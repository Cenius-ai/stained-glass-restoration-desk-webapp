/**
 * Server-side validation with explicit allow-lists.
 *
 * Handlers never trust the submitted body: every enum, required field, length
 * and number range is re-checked here, and the same raw values are handed back
 * so a failed submit can re-render the form without losing what was typed.
 */

import {
  APPROVAL_STATUSES,
  isApprovalStatus,
  isOrtonCone,
  isSurveyCondition,
  isWindowStatus,
  ORTON_CONES,
  SOAK_MINUTES_MAX,
  SOAK_MINUTES_MIN,
} from "./enums.ts";
import type { ApprovalStatus, SurveyCondition, WindowStatus } from "../data/types.ts";

export type FieldErrors = Record<string, string>;

export type Validated<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

export interface RawInput {
  get(name: string): string | null;
}

function text(raw: RawInput, name: string): string {
  const value = raw.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

// ------------------------------------------------------------------ windows

export interface WindowValues {
  name: string;
  site: string;
  status: WindowStatus;
  installedYear: number | null;
  craftNotes: string;
}

export function validateWindow(raw: RawInput): Validated<WindowValues> {
  const errors: FieldErrors = {};
  const name = text(raw, "name");
  const site = text(raw, "site");
  const status = text(raw, "status");
  const installedYearRaw = text(raw, "installedYear");
  const craftNotes = text(raw, "craftNotes");

  if (!name) errors.name = "Name is required";
  else if (name.length > 120) errors.name = "Name must be 120 characters or fewer";

  if (!site) errors.site = "Site is required";
  else if (site.length > 120) errors.site = "Site must be 120 characters or fewer";

  if (!isWindowStatus(status)) {
    errors.status = "Status must be Active, In restoration or Conserved";
  }

  let installedYear: number | null = null;
  if (installedYearRaw !== "") {
    const year = Number(installedYearRaw);
    if (!Number.isInteger(year) || year < 1200 || year > 2100) {
      errors.installedYear = "Installed year must be a whole year between 1200 and 2100";
    } else {
      installedYear = year;
    }
  }

  if (craftNotes.length > 2000) errors.craftNotes = "Craft notes must be 2000 characters or fewer";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      site,
      status: status as WindowStatus,
      installedYear,
      craftNotes,
    },
  };
}

// ------------------------------------------------------------------ surveys

export interface SurveyValues {
  surveyedOn: string;
  overallCondition: SurveyCondition;
  crackedQuarry: string;
  leadCame: string;
}

export function validateSurvey(raw: RawInput): Validated<SurveyValues> {
  const errors: FieldErrors = {};
  const surveyedOn = text(raw, "surveyedOn");
  const overallCondition = text(raw, "overallCondition");
  const crackedQuarry = text(raw, "crackedQuarry");
  const leadCame = text(raw, "leadCame");

  if (!surveyedOn) errors.surveyedOn = "Survey date is required";
  else if (!isRealDate(surveyedOn)) errors.surveyedOn = "Survey date must be a real date (YYYY-MM-DD)";

  if (!isSurveyCondition(overallCondition)) {
    errors.overallCondition = "Overall condition must be Stable, Fair, Poor or Critical";
  }

  if (crackedQuarry.length > 2000) errors.crackedQuarry = "Cracked quarry notes must be 2000 characters or fewer";
  if (leadCame.length > 2000) errors.leadCame = "Lead came notes must be 2000 characters or fewer";

  if (!crackedQuarry && !leadCame && !errors.crackedQuarry && !errors.leadCame) {
    errors.crackedQuarry = "Record at least one of the cracked quarry or lead came notes";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      surveyedOn,
      overallCondition: overallCondition as SurveyCondition,
      crackedQuarry,
      leadCame,
    },
  };
}

// ------------------------------------------------------------------ firings

export interface FiringValues {
  firingDate: string;
  cone: string;
  soakMinutes: number;
  kiln: string;
  notes: string;
}

export function validateFiring(raw: RawInput): Validated<FiringValues> {
  const errors: FieldErrors = {};
  const firingDate = text(raw, "firingDate");
  const cone = text(raw, "cone");
  const soakRaw = text(raw, "soakMinutes");
  const kiln = text(raw, "kiln");
  const notes = text(raw, "notes");

  if (!firingDate) errors.firingDate = "Firing date is required";
  else if (!isRealDate(firingDate)) errors.firingDate = "Firing date must be a real date (YYYY-MM-DD)";

  if (!cone) errors.cone = "Cone is required";
  else if (!isOrtonCone(cone)) errors.cone = `Cone ${cone} is not a standard Orton cone`;

  let soakMinutes = 0;
  if (soakRaw === "") {
    errors.soakMinutes = "Soak minutes are required";
  } else {
    const parsed = Number(soakRaw);
    if (!Number.isInteger(parsed) || parsed < SOAK_MINUTES_MIN || parsed > SOAK_MINUTES_MAX) {
      errors.soakMinutes = "Soak must be a whole number of minutes between 0 and 1440";
    } else {
      soakMinutes = parsed;
    }
  }

  if (kiln.length > 80) errors.kiln = "Kiln or program must be 80 characters or fewer";
  if (notes.length > 2000) errors.notes = "Result notes must be 2000 characters or fewer";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { firingDate, cone, soakMinutes, kiln, notes } };
}

// ---------------------------------------------------------------- approvals

export interface ApprovalValues {
  treatment: string;
  donorDedication: string;
  status: ApprovalStatus;
  approvedByName: string;
}

export function validateApproval(raw: RawInput): Validated<ApprovalValues> {
  const errors: FieldErrors = {};
  const treatment = text(raw, "treatment");
  const donorDedication = text(raw, "donorDedication");
  const status = text(raw, "status");
  const approvedByName = text(raw, "approvedByName");

  if (!treatment) errors.treatment = "Treatment description is required";
  else if (treatment.length > 500) errors.treatment = "Treatment description must be 500 characters or fewer";

  if (!donorDedication) errors.donorDedication = "Donor dedication text is required";
  else if (donorDedication.length > 500) errors.donorDedication = "Donor dedication text must be 500 characters or fewer";

  if (!isApprovalStatus(status)) errors.status = "Status must be Pending or Approved";

  if (approvedByName.length > 120) errors.approvedByName = "Conservator name must be 120 characters or fewer";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      treatment,
      donorDedication,
      status: status as ApprovalStatus,
      approvedByName,
    },
  };
}

// ------------------------------------------------------------------ login

export interface LoginValues {
  email: string;
  password: string;
}

export function validateLogin(raw: RawInput): Validated<LoginValues> {
  const errors: FieldErrors = {};
  const email = text(raw, "email");
  const password = raw.get("password") ?? "";

  if (!email) errors.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address";

  if (!password) errors.password = "Password is required";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { email, password } };
}

/** Only used by tests and the form renderers to prove the lists line up. */
export const ALLOW_LISTS = {
  windowStatuses: ["active", "in_restoration", "conserved"],
  surveyConditions: ["stable", "fair", "poor", "critical"],
  approvalStatuses: APPROVAL_STATUSES,
  ortonCones: ORTON_CONES,
} as const;
