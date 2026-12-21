/**
 * Stained Glass Restoration Desk — entry point.
 *
 * Boots the JSON store, seeds the demo conservator and sample book if the desk
 * is empty, then serves on 0.0.0.0 with the port taken from $PORT.
 */

import { Store } from "./src/data/store.ts";
import { seedIfEmpty } from "./src/data/seed.ts";
import { handleRequest } from "./src/server/router.ts";

const port = Number(Deno.env.get("PORT") ?? "8000");
const hostname = Deno.env.get("HOST") ?? "0.0.0.0";
const databasePath = Deno.env.get("DATABASE_FILE") ?? "data/db.json";

const store = await Store.open(databasePath);
const seed = await seedIfEmpty(store);
console.log(
  `[desk] store ${store.path}: ${seed.windows} windows (seed ${seed.content}, demo user ${seed.demoUser})`,
);

Deno.serve(
  {
    hostname,
    port,
    onListen: ({ hostname: boundHost, port: boundPort }) => {
      console.log(`[desk] listening on http://${boundHost}:${boundPort}`);
      console.log("[desk] demo sign-in: cenius@cenius.ai / cenius");
    },
  },
  (req) => handleRequest(req, store),
);
