import { handleRequest } from "../src/server/router.ts";
import { formatDay } from "../src/lib/html.ts";
import { assert, assertEquals, assertExcludes, assertIncludes } from "./asserts.ts";
import { getRequest, postRequest, signIn, withSeededStore } from "./helpers.ts";

async function newWindowId(store: Parameters<typeof signIn>[0], cookie: string): Promise<string> {
  const response = await handleRequest(
    postRequest("/windows", {
      name: "Survey test window — Lady chapel pair",
      site: "St Cuthbert, Hayfield",
      status: "in_restoration",
      installedYear: "1898",
      craftNotes: "Both panels off the ferramenta.",
    }, cookie),
    store,
  );
  assertEquals(response.status, 302);
  const created = store.windows().find((window) => window.name.startsWith("Survey test window"));
  assert(created, "the window should exist after the form post");
  return created.id;
}

Deno.test("a survey submitted from the window page is stored and listed newest first", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await newWindowId(store, cookie);

    const today = new Date().toISOString().slice(0, 10);
    const response = await handleRequest(
      postRequest(`/windows/${windowId}/surveys`, {
        surveyedOn: today,
        overallCondition: "poor",
        crackedQuarry: "12 quarries cracked across the tracery",
        leadCame: "came bowed along the south edge",
      }, cookie),
      store,
    );
    assertEquals(response.status, 302);
    assertEquals(response.headers.get("location"), `/windows/${windowId}?notice=survey-saved`);

    const stored = store.surveys(windowId);
    assertEquals(stored.length, 1);
    assertEquals(stored[0].overallCondition, "poor");
    assertEquals(stored[0].crackedQuarry, "12 quarries cracked across the tracery");

    const detail = await (
      await handleRequest(getRequest(`/windows/${windowId}`, cookie), store)
    ).text();
    assertIncludes(detail, "12 quarries cracked across the tracery");
    assertIncludes(detail, "came bowed along the south edge");
    assertIncludes(detail, formatDay(today), "the survey date should render humanised");

    const flash = await (
      await handleRequest(getRequest(response.headers.get("location") ?? "/", cookie), store)
    ).text();
    assertIncludes(flash, "Panel condition survey recorded.");

    const dashboard = await (await handleRequest(getRequest("/", cookie), store)).text();
    assertIncludes(dashboard, "12 quarries cracked across the tracery", "the newest survey reaches the dashboard");
  });
});

Deno.test("an invalid survey is rejected with messages and keeps the typed notes", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await newWindowId(store, cookie);

    const mouldy = await handleRequest(
      postRequest(`/windows/${windowId}/surveys`, {
        surveyedOn: "2025-03-04",
        overallCondition: "mouldy",
        crackedQuarry: "nine quarries cracked",
        leadCame: "",
      }, cookie),
      store,
    );
    assertEquals(mouldy.status, 400);
    const mouldyBody = await mouldy.text();
    assertIncludes(mouldyBody, "Overall condition must be Stable, Fair, Poor or Critical");
    assertIncludes(mouldyBody, "nine quarries cracked", "the typed note must survive the error");
    assertEquals(store.surveys(windowId).length, 0);

    const empty = await handleRequest(
      postRequest(`/windows/${windowId}/surveys`, {
        surveyedOn: "2025-03-04",
        overallCondition: "fair",
        crackedQuarry: "",
        leadCame: "  ",
      }, cookie),
      store,
    );
    assertEquals(empty.status, 400);
    assertIncludes(
      await empty.text(),
      "Record at least one of the cracked quarry or lead came notes",
    );
    assertEquals(store.surveys(windowId).length, 0);
  });
});

Deno.test("a window with no surveys shows the empty state and an Add link", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await newWindowId(store, cookie);

    const detail = await (
      await handleRequest(getRequest(`/windows/${windowId}`, cookie), store)
    ).text();
    assertIncludes(detail, "No surveys yet");
    assertIncludes(detail, `/windows/${windowId}/surveys/new`);
    assertIncludes(detail, "No firings logged yet");
    assertIncludes(detail, "No treatment approvals yet");
  });
});

Deno.test("surveys are scoped to their window and the detail page lists them newest first", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const windowId = await newWindowId(store, cookie);

    for (const surveyedOn of ["2025-01-10", "2025-05-22"]) {
      const response = await handleRequest(
        postRequest(`/windows/${windowId}/surveys`, {
          surveyedOn,
          overallCondition: "fair",
          crackedQuarry: "border quarries cracked",
          leadCame: "",
        }, cookie),
        store,
      );
      assertEquals(response.status, 302);
    }

    const stored = store.surveys(windowId);
    assertEquals(stored.map((survey) => survey.surveyedOn), ["2025-05-22", "2025-01-10"]);
    const detail = await (
      await handleRequest(getRequest(`/windows/${windowId}`, cookie), store)
    ).text();
    assertExcludes(detail, "No surveys yet");
    assertEquals(detail.indexOf("22 May 2025") < detail.indexOf("10 Jan 2025"), true);
  });
});
