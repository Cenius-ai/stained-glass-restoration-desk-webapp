import { handleRequest } from "../src/server/router.ts";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/domain/auth.ts";
import { SESSION_COOKIE_NAME } from "../src/server/session.ts";
import {
  assert,
  assertEquals,
  assertExcludes,
  assertIncludes,
  assertMatch,
} from "./asserts.ts";
import {
  createWindowViaForm,
  getRequest,
  postRequest,
  sessionCookieValue,
  signIn,
  withSeededStore,
} from "./helpers.ts";

const LIVE_DATABASE = "data/db.json";

async function fingerprint(path: string): Promise<string | null> {
  try {
    return await Deno.readTextFile(path);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return null;
    throw error;
  }
}

Deno.test("GET /login renders the demo credential and a password field", async () => {
  await withSeededStore(async (store) => {
    const response = await handleRequest(getRequest("/login"), store);
    assertEquals(response.status, 200);
    assertEquals(response.headers.get("content-type"), "text/html; charset=utf-8");
    const body = await response.text();
    assertIncludes(body, "Demo: cenius@cenius.ai / cenius");
    assertIncludes(body, 'name="password"');
    assertIncludes(body, 'method="post" action="/login"');
    assertIncludes(body, "<html lang=\"en\">");
  });
});

Deno.test("the demo credential signs in, sets an HttpOnly cookie and redirects to the desk", async () => {
  await withSeededStore(async (store) => {
    const response = await handleRequest(
      postRequest("/login", { email: DEMO_EMAIL, password: DEMO_PASSWORD }),
      store,
    );
    assertEquals(response.status, 302);
    assertEquals(response.headers.get("location"), "/");
    const setCookie = response.headers.get("set-cookie") ?? "";
    assertMatch(setCookie, new RegExp(`^${SESSION_COOKIE_NAME}=[0-9a-f-]{36}`));
    assertIncludes(setCookie, "HttpOnly");
    assertIncludes(setCookie, "SameSite=Lax");

    const sessionId = sessionCookieValue(response);
    assert(sessionId, "a session id should be issued");
    assertEquals(store.session(sessionId)?.userId, store.findUserByEmail(DEMO_EMAIL)?.id);
  });
});

Deno.test("a wrong password re-renders the login card with one message and no cookie", async () => {
  await withSeededStore(async (store) => {
    const response = await handleRequest(
      postRequest("/login", { email: DEMO_EMAIL, password: "wrong-password" }),
      store,
    );
    assertEquals(response.status, 400);
    assertEquals(response.headers.get("set-cookie"), null, "a failed sign-in must not set a cookie");
    const body = await response.text();
    assertIncludes(body, "Email or password is incorrect");
    assertExcludes(body, "wrong-password", "the submitted password must never be echoed");
    assertIncludes(body, DEMO_EMAIL, "the email is preserved for the retry");
  });
});

Deno.test("an unknown email produces the same single message as a wrong password", async () => {
  await withSeededStore(async (store) => {
    const response = await handleRequest(
      postRequest("/login", { email: "someone@example.com", password: "whatever" }),
      store,
    );
    assertEquals(response.status, 400);
    assertIncludes(await response.text(), "Email or password is incorrect");
  });
});

Deno.test("login field validation reports each field", async () => {
  await withSeededStore(async (store) => {
    const response = await handleRequest(
      postRequest("/login", { email: "cenius", password: "" }),
      store,
    );
    assertEquals(response.status, 400);
    const body = await response.text();
    assertIncludes(body, "Enter a valid email address");
    assertIncludes(body, "Password is required");
  });
});

Deno.test("protected pages send an anonymous visitor to sign in", async () => {
  await withSeededStore(async (store) => {
    for (const path of ["/", "/windows", "/windows/new"]) {
      const response = await handleRequest(getRequest(path), store);
      assertEquals(response.status, 302, `${path} should redirect`);
      assertMatch(response.headers.get("location") ?? "", /^\/login\?next=/);
      assertEquals(await response.text(), "", "no window data is rendered to an anonymous visitor");
    }
  });
});

Deno.test("the dashboard greets the conservator and summarises the seeded book", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const response = await handleRequest(getRequest("/", cookie), store);
    assertEquals(response.status, 200);
    const body = await response.text();
    assertIncludes(body, "Signed in as");
    assertIncludes(body, DEMO_EMAIL);
    assertIncludes(body, "Cenius");
    assertIncludes(body, "Approvals awaiting sign-off");
    assertIncludes(body, "Recent panel condition surveys");
    assertIncludes(body, "Recent kiln firings");
    assertIncludes(body, "Add window");
    assertExcludes(body, "undefined");
    assertExcludes(body, "NaN");
  });
});

Deno.test("a window created through the form appears in the registry and is counted", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const created = await createWindowViaForm(store, cookie, {
      name: "East chancel — St Anne",
      site: "St Anne, Marbury",
      status: "in_restoration",
    });
    assertEquals(created.status, 302);
    assertEquals(created.headers.get("location"), "/windows?notice=window-saved");

    const location = created.headers.get("location") ?? "/windows";
    const list = await (await handleRequest(getRequest(location, cookie), store)).text();
    assertIncludes(list, "East chancel — St Anne");
    assertIncludes(list, "In restoration");
    assertIncludes(list, "Window saved.");

    const dashboard = await (await handleRequest(getRequest("/", cookie), store)).text();
    const expected = store.countWindowsByStatus().in_restoration;
    assertIncludes(dashboard, `<span class="stat__value">${expected}</span>`);
  });
});

Deno.test("an invalid window submit re-renders the form, keeps values and stores nothing", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const before = store.windows().length;
    const response = await createWindowViaForm(store, cookie, {
      name: "",
      site: "St Anne, Marbury",
      status: "retired",
    });
    assertEquals(response.status, 400);
    const body = await response.text();
    assertIncludes(body, "Name is required");
    assertIncludes(body, "Status must be Active, In restoration or Conserved");
    assertIncludes(body, 'value="St Anne, Marbury"', "the typed site must survive the error");
    assertEquals(store.windows().length, before, "nothing may be persisted on a validation failure");
  });
});

Deno.test("window and note text is escaped, never rendered as markup", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    await createWindowViaForm(store, cookie, {
      name: '<script>alert("xss")</script> Panel',
      site: "St Anne, <b>Marbury</b>",
    });

    const list = await (await handleRequest(getRequest("/windows", cookie), store)).text();
    assertExcludes(list, '<script>alert("xss")', "script tags must never survive escaping");
    assertIncludes(list, "&lt;script&gt;");

    const target = store.windows().find((window) => window.name.includes("alert"));
    assert(target, "the window should still be stored verbatim");
    const detail = await (
      await handleRequest(getRequest(`/windows/${target.id}`, cookie), store)
    ).text();
    assertExcludes(detail, "<b>Marbury</b>");
    assertIncludes(detail, "&lt;b&gt;Marbury&lt;/b&gt;");
  });
});

Deno.test("static assets exist and are served at the paths the HTML asks for", async () => {
  await withSeededStore(async (store) => {
    const css = await handleRequest(getRequest("/assets/app.css"), store);
    assertEquals(css.status, 200);
    assertEquals(css.headers.get("content-type"), "text/css; charset=utf-8");
    const cssBody = await css.text();
    assertIncludes(cssBody, "--accent: #bd9121");
    assertIncludes(cssBody, 'url("/assets/fonts/ibm-plex-mono-400.woff2")');

    const js = await handleRequest(getRequest("/assets/app.js"), store);
    assertEquals(js.status, 200);
    assertEquals(js.headers.get("content-type"), "text/javascript; charset=utf-8");

    const font = await handleRequest(getRequest("/assets/fonts/ibm-plex-sans-latin.woff2"), store);
    assertEquals(font.status, 200);
    assertEquals(font.headers.get("content-type"), "font/woff2");

    const icon = await handleRequest(getRequest("/assets/favicon.svg"), store);
    assertEquals(icon.status, 200);

    const missing = await handleRequest(getRequest("/assets/nothing-here.txt"), store);
    assertEquals(missing.status, 404);

    const loginPage = await (await handleRequest(getRequest("/login"), store)).text();
    for (const url of ["/assets/app.css", "/assets/app.js", "/assets/favicon.svg"]) {
      assertIncludes(loginPage, url, "every referenced asset must be part of the page");
    }
  });
});

Deno.test("security headers are attached to every response", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const response = await handleRequest(getRequest("/windows", cookie), store);
    assertIncludes(response.headers.get("content-security-policy") ?? "", "default-src 'self'");
    assertEquals(response.headers.get("x-content-type-options"), "nosniff");
    assertEquals(response.headers.get("x-frame-options"), "DENY");
    assertEquals(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  });
});

Deno.test("signing out kills the session and clears the cookie", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const response = await handleRequest(getRequest("/logout", cookie), store);
    assertEquals(response.status, 302);
    assertEquals(response.headers.get("location"), "/login");
    assertIncludes(response.headers.get("set-cookie") ?? "", "Max-Age=0");

    const after = await handleRequest(getRequest("/windows", cookie), store);
    assertEquals(after.status, 302, "the old cookie must not open protected pages");
    assertMatch(after.headers.get("location") ?? "", /^\/login/);
  });
});

Deno.test("unknown addresses render an in-app 404 and /health answers ok", async () => {
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    const missing = await handleRequest(getRequest("/nope-not-here", cookie), store);
    assertEquals(missing.status, 404);
    const body = await missing.text();
    assertIncludes(body, "Page not found");
    assertIncludes(body, "Stained Glass Restoration Desk");

    const health = await handleRequest(getRequest("/health"), store);
    assertEquals(health.status, 200);
    assertEquals(await health.text(), "ok");
  });
});

Deno.test("sign-in returns the visitor to the route they asked for, and never off-site", async () => {
  await withSeededStore(async (store) => {
    const denied = await handleRequest(getRequest("/windows"), store);
    const loginUrl = denied.headers.get("location") ?? "";
    assertMatch(loginUrl, /^\/login\?next=/);

    const card = await (await handleRequest(getRequest(loginUrl), store)).text();
    assertIncludes(card, 'name="next"', "the requested route must travel with the form");
    assertIncludes(card, 'value="/windows"');

    const response = await handleRequest(
      postRequest("/login", { email: DEMO_EMAIL, password: DEMO_PASSWORD, next: "/windows" }),
      store,
    );
    assertEquals(response.status, 302);
    assertEquals(response.headers.get("location"), "/windows");

    const hostile = await handleRequest(
      postRequest("/login", {
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        next: "//evil.example.com/steal",
      }),
      store,
    );
    assertEquals(hostile.headers.get("location"), "/", "an off-site next must never be honoured");
  });
});

Deno.test("the suite never touches the live data/db.json", async () => {
  const before = await fingerprint(LIVE_DATABASE);
  await withSeededStore(async (store) => {
    const cookie = await signIn(store);
    await createWindowViaForm(store, cookie, { name: "Scratch window", site: "Nowhere" });
    await handleRequest(getRequest("/windows", cookie), store);
  });
  assertEquals(await fingerprint(LIVE_DATABASE), before, "the real database must be untouched");
});
