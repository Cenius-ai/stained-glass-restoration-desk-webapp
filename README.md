# Stained Glass Restoration Desk — complete Full-stack app monitoring dashboard example app

If you want a self-hosted monitoring dashboard without the vendor lock-in, **Stained Glass Restoration Desk** is ready to run. Built with Full-stack app and Apache-2.0-licensed, Stained Glass Restoration Desk ships complete — one clone, one install command. A production-quality, offline-capable, full-stack web app built in Deno 2 with TypeScript, server-rendered HTML, local JSON persistence, seeded demo data, and a real Deno.test suite. [Open Stained Glass Restoration Desk on cenius.ai](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp) to customise it without touching a line of Stained Glass Restoration Desk code.


[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE) ![Stack](https://img.shields.io/badge/Stack-Full--stack%20app-3b82f6) [![Built with cenius.ai](https://img.shields.io/badge/Built%20with-cenius.ai-8b5cf6)](https://cenius.ai)

[![Open in cenius.ai](https://img.shields.io/badge/▶%20Open%20%26%20edit%20in-cenius.ai-8b5cf6?style=for-the-badge)](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp)

> **▶ [Open & edit in cenius.ai](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp)** — one click to an editable workspace: describe changes in plain English, get an instant preview, one-click deploy and host. Modifications made on the platform come with full rebrand & relicense rights.

_Local clone? See [Quick start](#quick-start) below. cenius.ai is the zero-setup path._

## Demo

![Stained Glass Restoration Desk — monitoring dashboard](.github/media/poster.png)

![Stained Glass Restoration Desk demo — monitoring dashboard built with Full-stack app](.github/media/hero_flagship.gif)

▶ **[Watch the full demo video](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp)** — the complete walkthrough, playing on the project's cenius.ai page · [MP4 file](.github/media/demo.mp4)

## Screenshots

<img src=".github/media/shot-1.png" width="32%" alt="Stained Glass Restoration Desk monitoring dashboard screenshot 1"/> <img src=".github/media/shot-2.png" width="32%" alt="Stained Glass Restoration Desk monitoring dashboard screenshot 2"/> <img src=".github/media/shot-3.png" width="32%" alt="Stained Glass Restoration Desk monitoring dashboard screenshot 3"/>

## Quick start

```bash
./install.sh   # installs dependencies + seeds demo data
```

See [`INSTALL.md`](INSTALL.md) for full setup and usage instructions.

## Features

- Demo email/password login and local session
- Window register CRUD
- Panel condition surveys with cracked quarry and lead came notes
- Kiln firing log for painted glass
- Conservation treatment approvals with donor dedication text
- Seeded clean-minimal showcase shell

## Architecture

Everything runs out of the box: a Full-stack app codebase (71 files). `install.sh` takes care of packages and initial data in a single pass; nothing else is required before launching. Top-level layout: `data/`, `src/`, `tests/`. Full setup details: [`INSTALL.md`](INSTALL.md).

## Usage guide

Sign in at `/login` with the credential printed on the card
(`cenius@cenius.ai` / `cenius`), or press **Sign in as the demo conservator**.
Every screen below is reachable from the signed-in header and the left-hand nav.

### Dashboard — `/`

- A greeting with the signed-in conservator.
- A KPI strip: Active, In restoration, Conserved, Windows on the books, and the
  number of treatment approvals awaiting sign-off. Each tile links to the
  registry.
- **Approvals awaiting sign-off** — every `pending` treatment across all windows,
  with the donor dedication text and a link to its window.
- **Recent panel condition surveys** and **Recent kiln firings** — the five most
  recent of each, each linking back to its window.
- With no windows at all, the dashboard shows a short sentence and an
  *Add your first window* button instead of empty tables.

### Window registry — `/windows`

A dense table of every window: name (linking to the detail page), site, status
badge, installed year and how long ago it was updated. **Add window** opens the
create form. After a save or a delete, the registry shows a one-line notice
("Window saved.", "Window deleted…").

#### Window form — `/windows/new` and `/windows/:id/edit`

Name and site are required; status is a closed select (Active / In restoration /
Conserved); the installed year is optional and must be a whole year between 1200
and 2100; craft notes are free text up to 2000 characters. A rejected submit
re-renders the same form with the typed values kept and a message under the
offending field — nothing is stored.

_Full guide: [`USAGE.md`](USAGE.md)_

## FAQ

### Can I deploy Stained Glass Restoration Desk on my own infrastructure?

Clone this repository and run `./install.sh`, then start the app as described in [`INSTALL.md`](INSTALL.md). Stained Glass Restoration Desk is fully self-hostable — no external services are required to try it.

### Is it possible to white-label Stained Glass Restoration Desk for a client?

Yes. The MIT license lets you remove the original branding and ship under your own name. For a guided approach, [remix it on cenius.ai](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp): you get a fresh build with full rebrand and relicense rights.

### What technologies are in Stained Glass Restoration Desk's stack?

The app is built with Full-stack app. What you see in this repo is the full production source, demo data included. Highlights include seeded clean-minimal showcase shell.

### Is there a no-code way to modify Stained Glass Restoration Desk?

Describe what you want changed on [cenius.ai](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp) — no code editing needed; the platform produces a fresh build you can download and deploy.

### Does the Stained Glass Restoration Desk license allow commercial use?

The code is under the Apache-2.0 license, which allows commercial use without restriction. You can build, sell, and deploy it freely. Full text: [LICENSE](LICENSE).

## License & rebranding

Released under the [Apache License 2.0](LICENSE) (© 2026 Cenius AI) — free for personal and commercial use. The Cenius name/logo are trademarks (see NOTICE).

**Need a customized version?** [Remix this app on cenius.ai](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp) — modifications made on the platform come with **full rebrand & relicense rights** over your derivative.

## Built with cenius.ai

This entire application — code, design, seeded demo data — was generated on **[cenius.ai](https://cenius.ai)** from a plain-English description.

- 🚀 [Build your own app on cenius.ai](https://cenius.ai)
- 🎛️ [Remix Stained Glass Restoration Desk on the marketplace](https://cenius.ai/marketplace/p/stained-glass-restoration-desk?ref=gh&utm_campaign=stained-glass-restoration-desk-webapp) — open it in a workspace, prompt for changes, and ship your own version.

More open-source apps: [the Cenius-ai catalog](https://github.com/Cenius-ai) · [showcase index](https://github.com/Cenius-ai/showcase)
