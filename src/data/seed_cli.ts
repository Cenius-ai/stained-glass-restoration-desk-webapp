/**
 * Seed entry point.
 *
 * Runs on first install (install.sh) and any time a conservator wants to
 * re-check the demo book. It writes data/db.json and EXITS — it never binds the
 * HTTP port, so starting the server afterwards can never hit EADDRINUSE.
 *
 *   deno task seed
 */

import { Store } from "./store.ts";
import { seedIfEmpty } from "./seed.ts";

const databasePath = Deno.env.get("DATABASE_FILE") ?? "data/db.json";

const store = await Store.open(databasePath);
const result = await seedIfEmpty(store);

if (result.content === "seeded") {
  console.log(
    `Seeded ${result.windows} windows with surveys, firings and approvals in ${store.path}.`,
  );
} else {
  console.log(`${store.path} already holds ${result.windows} windows; leaving existing data alone.`);
}
console.log(`Demo account (${result.demoUser}): cenius@cenius.ai / cenius`);
console.log("Seed complete. Start the desk with: deno task start");
