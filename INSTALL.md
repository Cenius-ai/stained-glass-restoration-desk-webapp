# Installing and running the Stained Glass Restoration Desk

Everything below is non-interactive: no prompt ever waits for input.

## 1. Prerequisites (system level)

| Requirement | Why | Check |
| --- | --- | --- |
| Deno 2.x | the only runtime the app uses | `deno --version` |
| A writable project directory | the store is a file at `data/db.json` | `[ -w . ]` |

Install Deno from <https://deno.land/#installation> (for example
`curl -fsSL https://deno.land/install.sh | sh`). No other runtime, database
server, compiler or system package is needed, and `install.sh` never installs
system packages or uses `sudo`.

## 2. Project setup

```sh
sh install.sh
```

What it does, in order:

1. verifies Deno 2 is on `PATH` and fails loudly if it is not;
2. copies `.env.example` to `.env` when no `.env` exists (all three variables
   already have the same defaults in code — the copy is convenience, not
   configuration);
3. creates the `data/` directory;
4. warms the module graph with `deno cache main.ts` (the project has **no remote
   imports**, so no network is required);
5. runs `deno task seed`, which writes `data/db.json` with the demo conservator
   and the sample book of windows, surveys, firings and approvals.

It is idempotent — re-running it leaves an existing non-empty store untouched —
and it **exits without starting the server**.

## 3. Seed (run on its own whenever you like)

```sh
deno task seed
```

Non-interactive, idempotent, and it exits. It never binds a port. It writes to
`data/db.json`, or to `$DATABASE_FILE` when that variable is set.

## 4. Run

```sh
deno task start
```

The server binds `0.0.0.0` and reads the port from `$PORT`, defaulting to 8000.
It prints the bound address and prints nothing else on boot. Every launch path
(the start task, a bare `deno run -A main.ts`, a supervisor, a container) opens
the store and seeds it if it is empty, so the app is never served against a
missing schema or an empty book.

Sign in at <http://localhost:8000> with:

```
cenius@cenius.ai / cenius
```

## 5. Test

```sh
deno task test
```

Runs the whole `Deno.test` suite against a temporary database file, offline, in
a few seconds. `data/db.json` is asserted to be byte-identical before and after
the run.

## 6. Configuration

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `8000` | port the HTTP server binds |
| `HOST` | `0.0.0.0` | bind interface |
| `DATABASE_FILE` | `data/db.json` | JSON store path, relative to the project root |

There are no secret values to set: session ids are random and stored in the
database, so nothing is signed with a key.

## 7. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `error: Deno 2 is required` | Deno missing from `PATH` | install Deno 2, re-run `sh install.sh` |
| `Address already in use` | another process holds the port | stop it, or start with `PORT=8010 deno task start` |
| Pages render unstyled | `/assets` was not delivered | confirm `src/public/app.css` exists; `curl -I http://localhost:8000/assets/app.css` |
| Sign-in fails | `data/db.json` was edited | `deno task seed` restores the demo account if it is missing, or delete the file to reseed from scratch |
