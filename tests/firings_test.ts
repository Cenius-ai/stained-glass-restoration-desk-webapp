import { handleRequest } from "../src/server/router.ts";
import { assert, assertEquals, assertIncludes } from "./asserts.ts";
import { getRequest, postRequest, signIn, withSeededStore } from "./helpers.ts";

async function createWindowFor(store: Parameters<typeof signIn>[0], cookie: string): Promise<string> {
  await handleRequest(
    postRequest("/windows", {
      name: "Firing test window — baptistry light",
      site: "St Michael, Mottram",
      status: "active",
      installedYear: "1922",
      craftNotes: "",
    }, cookie),
    store,
  );
  const created = store.windows().find((window) => window.name.startsWith("Firing test window"));
  assert(created, "the window should exist after the form post");
  return created.id;
}

Deno.test("a firing is logged with its cone and soak and listed by date", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await createWindowFor(store, cookie);

    const response = await handleRequest(
      postRequest(`/windows/${windowId}/firings`, {
        firingDate: "2025-04-02",
        cone: "018",
        soakMinutes: "12",
        kiln: "Kiln 2 — schedule PG-4",
        notes: "Long soak for the flesh tones.",
      }, cookie),
      store,
    );
    assertEquals(response.status, 302);
    assertEquals(response.headers.get("location"), `/windows/${windowId}?notice=firing-saved`);

    const stored = store.firings(windowId);
    assertEquals(stored.length, 1);
    assertEquals(stored[0].cone, "018");
    assertEquals(stored[0].soakMinutes, 12);

    const detail = await (
      await handleRequest(getRequest(`/windows/${windowId}`, cookie), store)
    ).text();
    assertIncludes(detail, "Cone 018");
    assertIncludes(detail, "12 min soak");
    assertIncludes(detail, "2 Apr 2025");

    const flash = await (
      await handleRequest(getRequest(response.headers.get("location") ?? "/", cookie), store)
    ).text();
    assertIncludes(flash, "Kiln firing logged.");
  });
});

Deno.test("a cone outside the Orton list and a soak outside 0–1440 are rejected", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await createWindowFor(store, cookie);

    const badCone = await handleRequest(
      postRequest(`/windows/${windowId}/firings`, {
        firingDate: "2025-04-02",
        cone: "099",
        soakMinutes: "12",
      }, cookie),
      store,
    );
    assertEquals(badCone.status, 400);
    assertIncludes(await badCone.text(), "Cone 099 is not a standard Orton cone");
    assertEquals(store.firings(windowId).length, 0);

    const badSoak = await handleRequest(
      postRequest(`/windows/${windowId}/firings`, {
        firingDate: "2025-04-02",
        cone: "018",
        soakMinutes: "2000",
      }, cookie),
      store,
    );
    assertEquals(badSoak.status, 400);
    const body = await badSoak.text();
    assertIncludes(body, "Soak must be a whole number of minutes between 0 and 1440");
    assertIncludes(body, 'value="2000"', "the typed soak must survive the error");
    assertEquals(store.firings(windowId).length, 0);

    const emptySoak = await handleRequest(
      postRequest(`/windows/${windowId}/firings`, {
        firingDate: "2025-04-02",
        cone: "018",
        soakMinutes: "",
      }, cookie),
      store,
    );
    assertEquals(emptySoak.status, 400);
    assertIncludes(await emptySoak.text(), "Soak minutes are required");
  });
});

Deno.test("the firing log is ordered by firing date and the form offers every cone", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await createWindowFor(store, cookie);

    const form = await (
      await handleRequest(getRequest(`/windows/${windowId}/firings/new`, cookie), store)
    ).text();
    for (const cone of ["022", "018", "016", "014", "012", "010", "08", "06", "04", "02", "01", "10"]) {
      assertIncludes(form, `<option value="${cone}"`, `the cone list must offer ${cone}`);
    }
    assertIncludes(form, "whole minutes, 0–1440");
    assertIncludes(form, "Firing test window");

    for (const firingDate of ["2025-06-01", "2025-02-14"]) {
      await handleRequest(
        postRequest(`/windows/${windowId}/firings`, {
          firingDate,
          cone: "014",
          soakMinutes: "8",
          kiln: "",
          notes: "",
        }, cookie),
        store,
      );
    }

    const detail = await (
      await handleRequest(getRequest(`/windows/${windowId}`, cookie), store)
    ).text();
    assertEquals(detail.indexOf("14 Feb 2025") < detail.indexOf("1 Jun 2025"), true);
  });
});
