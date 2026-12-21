/**
 * Domain record shapes persisted in data/db.json.
 *
 * Every record carries a string id (crypto.randomUUID) and ISO timestamps; the
 * store never rewrites these shapes, so the JSON file stays inspectable by hand.
 */

export type WindowStatus = "active" | "in_restoration" | "conserved";
export type SurveyCondition = "stable" | "fair" | "poor" | "critical";
export type ApprovalStatus = "approved" | "pending";

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface Session {
  id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface Window {
  id: string;
  name: string;
  site: string;
  status: WindowStatus;
  installedYear: number | null;
  craftNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Survey {
  id: string;
  windowId: string;
  surveyedOn: string;
  overallCondition: SurveyCondition;
  crackedQuarry: string;
  leadCame: string;
  createdAt: string;
}

export interface Firing {
  id: string;
  windowId: string;
  firingDate: string;
  cone: string;
  soakMinutes: number;
  kiln: string;
  notes: string;
  createdAt: string;
}

export interface TreatmentApproval {
  id: string;
  windowId: string;
  treatment: string;
  donorDedication: string;
  status: ApprovalStatus;
  approvedByName: string;
  decidedOn: string | null;
  createdAt: string;
}

export interface Database {
  schemaVersion: number;
  users: User[];
  sessions: Session[];
  windows: Window[];
  surveys: Survey[];
  firings: Firing[];
  approvals: TreatmentApproval[];
}

export const SCHEMA_VERSION = 1;

export function emptyDatabase(): Database {
  return {
    schemaVersion: SCHEMA_VERSION,
    users: [],
    sessions: [],
    windows: [],
    surveys: [],
    firings: [],
    approvals: [],
  };
}

/** Tolerate hand-edited or older files that are missing a collection. */
export function normalizeDatabase(raw: Partial<Database> | null | undefined): Database {
  const base = emptyDatabase();
  if (!raw || typeof raw !== "object") return base;
  return {
    schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : SCHEMA_VERSION,
    users: Array.isArray(raw.users) ? raw.users : base.users,
    sessions: Array.isArray(raw.sessions) ? raw.sessions : base.sessions,
    windows: Array.isArray(raw.windows) ? raw.windows : base.windows,
    surveys: Array.isArray(raw.surveys) ? raw.surveys : base.surveys,
    firings: Array.isArray(raw.firings) ? raw.firings : base.firings,
    approvals: Array.isArray(raw.approvals) ? raw.approvals : base.approvals,
  };
}
