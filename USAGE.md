# Using the desk

Sign in at `/login` with the credential printed on the card
(`cenius@cenius.ai` / `cenius`), or press **Sign in as the demo conservator**.
Every screen below is reachable from the signed-in header and the left-hand nav.

## Dashboard — `/`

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

## Window registry — `/windows`

A dense table of every window: name (linking to the detail page), site, status
badge, installed year and how long ago it was updated. **Add window** opens the
create form. After a save or a delete, the registry shows a one-line notice
("Window saved.", "Window deleted…").

### Window form — `/windows/new` and `/windows/:id/edit`

Name and site are required; status is a closed select (Active / In restoration /
Conserved); the installed year is optional and must be a whole year between 1200
and 2100; craft notes are free text up to 2000 characters. A rejected submit
re-renders the same form with the typed values kept and a message under the
offending field — nothing is stored.

### Window detail — `/windows/:id`

The header carries the name, site, status badge and installed year, plus
**Edit window** and **Delete window**. Delete asks for confirmation in an
in-page dialog before the request is posted, and deleting a window removes its
surveys, firings and approvals with it.

Below the header are three sections, each with its own *Add* link:

1. **Panel condition surveys** — date, overall-condition badge, cracked quarry
   note and lead came note, newest first.
2. **Kiln firing log** — firing date, `Cone 018 — 12 min soak`, kiln/program and
   result notes, earliest first.
3. **Conservation treatment approvals** — status badge, treatment, donor
   dedication, approver and decision date.

An empty section shows a sentence and a button that opens the matching form, so
a freshly created window is never a dead end.

## Recording a panel condition survey — `/windows/:id/surveys/new`

Survey date (defaults to today), overall condition (Stable / Fair / Poor /
Critical), a cracked quarry note and a lead came note. At least one of the two
notes must be filled — the rule is printed above the fields. On success the desk
returns to the window with *Panel condition survey recorded.* and, if it is the
newest survey, the record appears on the dashboard too.

## Logging a kiln firing — `/windows/:id/firings/new`

Firing date, Orton cone (022, 018, 016, 014, 012, 010, 08, 06, 04, 02, 01, 1
through 10 only), soak minutes as a whole number from 0 to 1440, an optional
kiln/program and result notes. A cone outside the list is refused with the exact
message `Cone 099 is not a standard Orton cone`.

## Recording a treatment approval — `/windows/:id/approvals/new`

The treatment description and the donor dedication text are both required; the
status select offers Pending (the default) or Approved, and an approving
conservator name is optional. Choosing Approved stamps the decision date
server-side. Pending approvals are listed on the dashboard until they are
decided.

## Client-side interaction

`/assets/app.js` supplies only what server-rendered HTML cannot:

- **Show password** on the sign-in card toggles the field between hidden and
  visible text and relabels itself to *Hide password*.
- Any form disables its submit button and shows a busy label (*Signing in…*,
  *Saving…*) while the request is in flight, and a second click cannot create a
  second record.
- Any control marked with `data-confirm` (the window **Delete window** button)
  opens an in-page confirmation dialog; dismissing it leaves the record
  untouched, and the request is only sent after confirming.

## Accessibility and small screens

Every input has a real label, the focus ring is always visible, tap targets are
at least 44px on touch devices, and tables collapse into stacked label/value
cards below 700px so nothing scrolls sideways at 375px.
