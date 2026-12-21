import { Store } from "../src/data/store.ts";
import { seedDatabase, seedIfEmpty } from "../src/data/seed.ts";
import { DEMO_EMAIL, verifyPassword } from "../src/domain/auth.ts";
import { assert, assertEquals, assertMatch } from "./asserts.ts";
import { withSeededStore } from "./helpers.ts";

Deno.test("store creates its database file, and its directory, on first open", async () => {
  const directory = await Deno.makeTempDir({ prefix: "desk-store-" });
  try {
    const path = `${directory}/nested/db.json`;
    const store = await Store.open(path);
    const stat = await Deno.stat(path);
    assert(stat.size > 0, "opening a fresh store should write an initial document");
    assertEquals(store.windows().length, 0);
    assertEquals(store.users().length, 0);
  } finally {
    await Deno.remove(directory, { recursive: true });
  }
});

Deno.test("store round-trips a window with a generated id", async () => {
  await withSeededStore(async (store) => {
    const created = await store.insertWindow({
      name: "Baptistry light — Baptism of Christ",
      site: "St Michael, Mottram",
      status: "active",
      installedYear: 1922,
      craftNotes: "Heavy drawn glass with painted figures.",
    });

    assertMatch(created.id, /^[0-9a-f-]{36}$/);
    assertEquals(created.createdAt, created.updatedAt, "a new record is created and updated together");

    const read = store.window(created.id);
    assert(read, "the window should be readable straight after insert");
    assertEquals(read.name, "Baptistry light — Baptism of Christ");
    assertEquals(read.installedYear, 1922);
    assertEquals(store.window("does-not-exist"), null);
  });
});

Deno.test("store update rewrites fields and stamps updatedAt", async () => {
  await withSeededStore(async (store) => {
    const first = store.windows()[0];
    assert(first, "the seed should provide windows");

    const updated = await store.updateWindow(first.id, {
      name: "East chancel — St Anne (re-leaded)",
      site: first.site,
      status: "conserved",
      installedYear: first.installedYear,
      craftNotes: first.craftNotes,
    });

    assert(updated, "the update should return the stored record");
    assertEquals(updated.status, "conserved");
    assertEquals(store.window(first.id)?.name, "East chancel — St Anne (re-leaded)");
    assertEquals(await store.updateWindow("missing-id", {
      name: "x",
      site: "y",
      status: "active",
      installedYear: null,
      craftNotes: "",
    }), null);
  });
});

Deno.test("deleting a window cascades to its surveys, firings and approvals", async () => {
  await withSeededStore(async (store) => {
    const target = store
      .windows()
      .find((window) => store.surveys(window.id).length > 0 && store.firings(window.id).length > 0);
    assert(target, "the seed should provide a window with surveys and firings");

    const approvalsBefore = store.approvals(target.id).length;
    assert(approvalsBefore > 0, "the seed should attach approvals to that window");

    assertEquals(await store.deleteWindow(target.id), true);
    assertEquals(store.window(target.id), null);
    assertEquals(store.surveys(target.id).length, 0);
    assertEquals(store.firings(target.id).length, 0);
    assertEquals(store.approvals(target.id).length, 0);
    assertEquals(await store.deleteWindow(target.id), false, "deleting twice reports a miss");
  });
});

Deno.test("records survive closing and reopening the same file", async () => {
  const directory = await Deno.makeTempDir({ prefix: "desk-store-" });
  try {
    const path = `${directory}/db.json`;
    const first = await Store.open(path);
    const window = await first.insertWindow({
      name: "North nave clerestory — Kings and Prophets",
      site: "Holy Trinity, Bollington",
      status: "in_restoration",
      installedYear: 1866,
      craftNotes: "Four clerestory lights.",
    });
    await first.insertFiring({
      windowId: window.id,
      firingDate: "2025-04-02",
      cone: "018",
      soakMinutes: 12,
      kiln: "Kiln 2 — schedule C-5",
      notes: "No devitrification.",
    });

    const reopened = await Store.open(path);
    assertEquals(reopened.window(window.id)?.name, "North nave clerestory — Kings and Prophets");
    assertEquals(reopened.firings(window.id).length, 1);
    assertEquals(reopened.firings(window.id)[0]?.soakMinutes, 12);
  } finally {
    await Deno.remove(directory, { recursive: true });
  }
});

Deno.test("seeding is idempotent and the demo password verifies through the app's own hash", async () => {
  const directory = await Deno.makeTempDir({ prefix: "desk-store-" });
  try {
    const store = await Store.open(`${directory}/db.json`);
    const first = await seedIfEmpty(store);
    const second = await seedIfEmpty(store);

    assertEquals(first.content, "seeded");
    assertEquals(second.content, "already present");
    assertEquals(second.windows, first.windows);
    assert(first.windows >= 5, `expected a full book of windows, got ${first.windows}`);
    assertEquals(store.users().length, 1);

    const demo = store.findUserByEmail(DEMO_EMAIL);
    assert(demo, "the demo account must be seeded");
    assert(demo.passwordHash !== "cenius", "the password must never be stored in clear text");
    assert(demo.salt.length >= 16, "a per-user salt is required");
    assertEquals(await verifyPassword(demo, "cenius"), true);
    assertEquals(await verifyPassword(demo, "not-the-password"), false);
    assertEquals(store.findUserByEmail("CENIUS@CENIUS.AI")?.id, demo.id, "lookups are case-insensitive");
  } finally {
    await Deno.remove(directory, { recursive: true });
  }
});

Deno.test("sessions resolve to their user, and expired sessions are pruned", async () => {
  const directory = await Deno.makeTempDir({ prefix: "desk-store-" });
  try {
    const path = `${directory}/db.json`;
    const store = await Store.open(path);
    await seedDatabase(store);
    const demo = store.findUserByEmail(DEMO_EMAIL);
    assert(demo, "the demo account must be seeded");

    const session = await store.createSession(demo.id);
    assertEquals(store.userForSession(session.id)?.id, demo.id);
    await store.deleteSession(session.id);
    assertEquals(store.userForSession(session.id), null);

    const expiring = await store.createSession(demo.id);
    const raw = JSON.parse(await Deno.readTextFile(path)) as {
      sessions: Array<{ id: string; expiresAt: string }>;
    };
    for (const entry of raw.sessions) {
      if (entry.id === expiring.id) entry.expiresAt = new Date(Date.now() - 60_000).toISOString();
    }
    await Deno.writeTextFile(path, JSON.stringify(raw));

    const reopened = await Store.open(path);
    assertEquals(reopened.userForSession(expiring.id), null, "an expired session must not resolve");
  } finally {
    await Deno.remove(directory, { recursive: true });
  }
});

Deno.test("list ordering follows the desk's conventions", async () => {
  await withSeededStore((store) => {
    const names = store.windows().map((window) => window.name);
    assertEquals(names, [...names].sort((a, b) => a.localeCompare(b)), "windows are listed A–Z");

    const lady = store.windows().find((window) => window.name.startsWith("Lady chapel"));
    assert(lady, "the seed should include the Lady chapel window");
    const surveys = store.surveys(lady.id);
    assert(surveys.length >= 2, "that window carries two surveys");
    assert(
      surveys[0].surveyedOn >= surveys[1].surveyedOn,
      "surveys are listed newest first",
    );

    const firings = store.firings(lady.id);
    assert(firings.length >= 2, "that window carries two firings");
    assert(firings[0].firingDate <= firings[1].firingDate, "firings are listed earliest first");
    assert(store.pendingApprovals().length >= 1, "the seed leaves approvals awaiting sign-off");
  });
});
