/**
 * The single JSON document store.
 *
 * Data lives in one inspectable file (data/db.json by default). Every mutation
 * updates the in-memory copy and writes the whole document to a temporary file
 * that is then renamed over the target, so a crash mid-write can never truncate
 * the database. Writes are serialised through a promise chain; the single-writer
 * assumption is documented in the README.
 */

import type {
  Database,
  Firing,
  Session,
  Survey,
  TreatmentApproval,
  User,
  Window,
} from "./types.ts";
import { emptyDatabase, normalizeDatabase } from "./types.ts";
import { newId } from "../domain/auth.ts";
import { SESSION_TTL_SECONDS } from "../server/session.ts";

function dirnameOf(path: string): string {
  const index = path.lastIndexOf("/");
  if (index === -1) return ".";
  if (index === 0) return "/";
  return path.slice(0, index);
}

async function writeAtomically(path: string, payload: string): Promise<void> {
  await Deno.mkdir(dirnameOf(path), { recursive: true });
  const tempPath = `${path}.${newId()}.tmp`;
  try {
    await Deno.writeTextFile(tempPath, payload);
    await Deno.rename(tempPath, path);
  } catch (error) {
    try {
      await Deno.remove(tempPath);
    } catch {
      // The temp file may never have been created; the original error matters more.
    }
    throw error;
  }
}

export class Store {
  readonly path: string;
  #db: Database;
  #writes: Promise<void> = Promise.resolve();

  private constructor(path: string, db: Database) {
    this.path = path;
    this.#db = db;
  }

  static async open(path: string): Promise<Store> {
    try {
      const text = await Deno.readTextFile(path);
      return new Store(path, normalizeDatabase(JSON.parse(text) as Partial<Database>));
    } catch (error) {
      if (error instanceof Deno.errors.NotFound) {
        const store = new Store(path, emptyDatabase());
        await store.save();
        return store;
      }
      throw error;
    }
  }

  /** Serialise the whole document to disk before the caller responds. */
  save(): Promise<void> {
    const payload = `${JSON.stringify(this.#db, null, 2)}\n`;
    const next = this.#writes.catch(() => {}).then(() => writeAtomically(this.path, payload));
    this.#writes = next;
    return next;
  }

  // ---------------------------------------------------------------- users

  users(): User[] {
    return [...this.#db.users];
  }

  findUserByEmail(email: string): User | null {
    const wanted = email.trim().toLowerCase();
    return this.#db.users.find((user) => user.email === wanted) ?? null;
  }

  async insertUser(user: User): Promise<User> {
    this.#db.users.push(user);
    await this.save();
    return user;
  }

  // ------------------------------------------------------------- sessions

  async createSession(userId: string): Promise<Session> {
    const now = Date.now();
    const session: Session = {
      id: newId(),
      userId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + SESSION_TTL_SECONDS * 1000).toISOString(),
    };
    this.#db.sessions.push(session);
    await this.save();
    return session;
  }

  /** Returns the session, or null when it is unknown or expired (expired ones are pruned). */
  session(sessionId: string): Session | null {
    const session = this.#db.sessions.find((candidate) => candidate.id === sessionId) ?? null;
    if (!session) return null;
    if (Date.parse(session.expiresAt) <= Date.now()) {
      this.#db.sessions = this.#db.sessions.filter((candidate) => candidate.id !== sessionId);
      return null;
    }
    return session;
  }

  userForSession(sessionId: string): User | null {
    const session = this.session(sessionId);
    if (!session) return null;
    return this.#db.users.find((user) => user.id === session.userId) ?? null;
  }

  async deleteSession(sessionId: string): Promise<void> {
    this.#db.sessions = this.#db.sessions.filter((session) => session.id !== sessionId);
    await this.save();
  }

  // -------------------------------------------------------------- windows

  windows(): Window[] {
    return [...this.#db.windows].sort((a, b) => a.name.localeCompare(b.name));
  }

  window(id: string): Window | null {
    return this.#db.windows.find((candidate) => candidate.id === id) ?? null;
  }

  countWindowsByStatus(): Record<string, number> {
    const counts: Record<string, number> = { active: 0, in_restoration: 0, conserved: 0 };
    for (const window of this.#db.windows) {
      counts[window.status] = (counts[window.status] ?? 0) + 1;
    }
    return counts;
  }

  async insertWindow(input: Omit<Window, "id" | "createdAt" | "updatedAt">): Promise<Window> {
    const now = new Date().toISOString();
    const window: Window = { ...input, id: newId(), createdAt: now, updatedAt: now };
    this.#db.windows.push(window);
    await this.save();
    return window;
  }

  async updateWindow(
    id: string,
    patch: Omit<Window, "id" | "createdAt" | "updatedAt">,
  ): Promise<Window | null> {
    const window = this.#db.windows.find((candidate) => candidate.id === id);
    if (!window) return null;
    Object.assign(window, patch, { updatedAt: new Date().toISOString() });
    await this.save();
    return window;
  }

  /** Delete a window and every record attached to it. */
  async deleteWindow(id: string): Promise<boolean> {
    const exists = this.#db.windows.some((candidate) => candidate.id === id);
    if (!exists) return false;
    this.#db.windows = this.#db.windows.filter((candidate) => candidate.id !== id);
    this.#db.surveys = this.#db.surveys.filter((record) => record.windowId !== id);
    this.#db.firings = this.#db.firings.filter((record) => record.windowId !== id);
    this.#db.approvals = this.#db.approvals.filter((record) => record.windowId !== id);
    await this.save();
    return true;
  }

  // -------------------------------------------------------------- surveys

  /** Newest survey first. */
  surveys(windowId: string): Survey[] {
    return this.#db.surveys
      .filter((record) => record.windowId === windowId)
      .sort((a, b) => b.surveyedOn.localeCompare(a.surveyedOn) || b.createdAt.localeCompare(a.createdAt));
  }

  recentSurveys(limit: number): Survey[] {
    return [...this.#db.surveys]
      .sort((a, b) => b.surveyedOn.localeCompare(a.surveyedOn) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async insertSurvey(input: Omit<Survey, "id" | "createdAt">): Promise<Survey> {
    const survey: Survey = { ...input, id: newId(), createdAt: new Date().toISOString() };
    this.#db.surveys.push(survey);
    await this.save();
    return survey;
  }

  // -------------------------------------------------------------- firings

  /** Chronological firing log: earliest firing first. */
  firings(windowId: string): Firing[] {
    return this.#db.firings
      .filter((record) => record.windowId === windowId)
      .sort((a, b) => a.firingDate.localeCompare(b.firingDate) || a.createdAt.localeCompare(b.createdAt));
  }

  recentFirings(limit: number): Firing[] {
    return [...this.#db.firings]
      .sort((a, b) => b.firingDate.localeCompare(a.firingDate) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async insertFiring(input: Omit<Firing, "id" | "createdAt">): Promise<Firing> {
    const firing: Firing = { ...input, id: newId(), createdAt: new Date().toISOString() };
    this.#db.firings.push(firing);
    await this.save();
    return firing;
  }

  // ------------------------------------------------------------ approvals

  /** Most recently recorded approval first. */
  approvals(windowId: string): TreatmentApproval[] {
    return this.#db.approvals
      .filter((record) => record.windowId === windowId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  pendingApprovals(): TreatmentApproval[] {
    return this.#db.approvals
      .filter((record) => record.status === "pending")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async insertApproval(
    input: Omit<TreatmentApproval, "id" | "createdAt">,
  ): Promise<TreatmentApproval> {
    const approval: TreatmentApproval = { ...input, id: newId(), createdAt: new Date().toISOString() };
    this.#db.approvals.push(approval);
    await this.save();
    return approval;
  }
}
