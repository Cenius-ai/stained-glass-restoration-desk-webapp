#!/usr/bin/env sh
# Stained Glass Restoration Desk — project setup.
#
# Runs as an UNPRIVILEGED user, installs nothing outside the project, seeds the
# JSON store, and EXITS. It never starts the HTTP server: the server is launched
# separately with `deno task start` so no process is left holding the port.
#
#   sh install.sh
set -eu
cd "$(dirname "$0")"

if ! command -v deno >/dev/null 2>&1; then
  echo "error: Deno 2 is required but was not found on PATH." >&2
  echo "       See INSTALL.md for the one-line install; then run this script again." >&2
  exit 1
fi

echo "Using $(deno --version | head -n 1)"

# The app reads only PORT, HOST and DATABASE_FILE, all with working defaults.
# Copying the example is optional convenience, never a requirement.
if [ ! -f .env ] && [ -f .env.example ]; then
  cp .env.example .env
  echo "Created .env from .env.example (all values match the built-in defaults)."
fi

mkdir -p data

# Warm the module graph so the first request is fast. The project has no remote
# imports, so this needs no network access.
deno cache main.ts

# Create data/db.json, the demo conservator and the sample book. Idempotent:
# an existing, non-empty store is left untouched.
deno task seed

echo
echo "Setup complete. Two commands from here:"
echo "  deno task start    # serve the desk on 0.0.0.0:8000 (override with PORT)"
echo "  deno task test     # run the test suite"
echo "Demo sign-in: cenius@cenius.ai / cenius"
