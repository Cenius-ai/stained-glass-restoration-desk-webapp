import { handleRequest } from "../src/server/router.ts";
import { assert, assertEquals, assertIncludes } from "./asserts.ts";
import { getRequest, postRequest, signIn, withSeededStore } from "./helpers.ts";

async function createWindowFor(
  store: Parameters<typeof signIn>[0],
  cookie: string,
): Promise<string> {
  await handleRequest(
    postRequest("/windows", {
      name: "Approval test window — west rose",
      site: "St Mary the Virgin, Cheadle",
      status: "active",
      installedYear: "1521",
      craftNotes: "Five-metre rose.",
    }, cookie),
    store,
  );
  const created = store.windows().find((window) => window.name.startsWith("Approval test window"));
  assert(created, "the window should exist after the form post");
  return created.id;
}

Deno.test("a pending approval is stored with its donor dedication and listed on the window", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await createWindowFor(store, cookie);

    const response = await handleRequest(
      postRequest(`/windows/${windowId}/approvals`, {
        treatment: "Re-lead the four-light chancel panel",
        donorDedication: "Given in memory of Margaret Ellery",
        status: "pending",
        approvedByName: "",
      }, cookie),
      store,
    );
    assertEquals(response.status, 302);
    assertEquals(response.headers.get("location"), `/windows/${windowId}?notice=approval-saved`);

    const stored = store.approvals(windowId);
    assertEquals(stored.length, 1);
    assertEquals(stored[0].status, "pending");
    assertEquals(stored[0].decidedOn, null);

    const detail = await (
      await handleRequest(getRequest(`/windows/${windowId}`, cookie), store)
    ).text();
    assertIncludes(detail, "Given in memory of Margaret Ellery");
    assertIncludes(detail, "Re-lead the four-light chancel panel");
    assertIncludes(detail, "Pending");

    const dashboard = await (await handleRequest(getRequest("/", cookie), store)).text();
    assertIncludes(dashboard, "Given in memory of Margaret Ellery");
  });
});

Deno.test("an approved treatment records who approved it and appears with an Approved badge", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await createWindowFor(store, cookie);

    const response = await handleRequest(
      postRequest(`/windows/${windowId}/approvals`, {
        treatment: "Gild the nimbus of the Annunciation angel",
        donorDedication: "A gift from the Hayfield Guild of Weavers",
        status: "approved",
        approvedByName: "M. Delacroix, Conservator",
      }, cookie),
      store,
    );
    assertEquals(response.status, 302);

    const stored = store.approvals(windowId)[0];
    assertEquals(stored.status, "approved");
    assertEquals(stored.decidedOn, new Date().toISOString().slice(0, 10));

    const detail = await (
      await handleRequest(getRequest(`/windows/${windowId}`, cookie), store)
    ).text();
    assertIncludes(detail, "Approved");
    assertIncludes(detail, "M. Delacroix, Conservator");
    assertIncludes(detail, "A gift from the Hayfield Guild of Weavers");
  });
});

Deno.test("a blank dedication or a tampered status is rejected and stored nowhere", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await createWindowFor(store, cookie);

    const blankDedication = await handleRequest(
      postRequest(`/windows/${windowId}/approvals`, {
        treatment: "Re-lead the panel",
        donorDedication: "   ",
        status: "pending",
      }, cookie),
      store,
    );
    assertEquals(blankDedication.status, 400);
    assertIncludes(await blankDedication.text(), "Donor dedication text is required");

    const tampered = await handleRequest(
      postRequest(`/windows/${windowId}/approvals`, {
        treatment: "Re-lead the panel",
        donorDedication: "Given in memory of Margaret Ellery",
        status: "maybe",
      }, cookie),
      store,
    );
    assertEquals(tampered.status, 400);
    const body = await tampered.text();
    assertIncludes(body, "Status must be Pending or Approved");
    assertIncludes(body, "Given in memory of Margaret Ellery", "typed text must be preserved");
    assertEquals(store.approvals(windowId).length, 0);
  });
});

Deno.test("the approval form defaults to Pending and states what the dedication is for", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await createWindowFor(store, cookie);

    const form = await (
      await handleRequest(getRequest(`/windows/${windowId}/approvals/new`, cookie), store)
    ).text();
    assertIncludes(form, "this is the text that will appear on the dedication");
    assertIncludes(form, '<option value="pending" selected>Pending</option>');
    assertIncludes(form, '<option value="approved">Approved</option>');
  });
});

Deno.test("creation routes are closed to anonymous visitors", async () => {
  await withSeededStore(async (store) => {
    const window = store.windows()[0];
    assert(window, "the seed should provide a window");
    const surveysBefore = store.surveys(window.id).length;
    const firingsBefore = store.firings(window.id).length;
    for (const path of [
      `/windows/${window.id}/surveys/new`,
      `/windows/${window.id}/firings/new`,
      `/windows/${window.id}/approvals/new`,
    ]) {
      const response = await handleRequest(getRequest(path), store);
      assertEquals(response.status, 302, `${path} should require a session`);
    }
    for (const [path, fields] of [
      [`/windows/${window.id}/surveys`, { surveyedOn: "2025-05-01", overallCondition: "fair", crackedQuarry: "cracked" }],
      [`/windows/${window.id}/firings`, { firingDate: "2025-05-01", cone: "018", soakMinutes: "10" }],
      [`/windows/${window.id}/approvals`, { treatment: "x", donorDedication: "y", status: "pending" }],
    ] as Array<[string, Record<string, string>]>) {
      const response = await handleRequest(postRequest(path, fields), store);
      assertEquals(response.status, 302, `${path} must not accept an anonymous post`);
    }
    assertEquals(store.surveys(window.id).length, surveysBefore);
    assertEquals(store.firings(window.id).length, firingsBefore);
  });
});
