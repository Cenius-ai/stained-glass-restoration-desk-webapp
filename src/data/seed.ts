/**
 * First-run seed: the demo conservator plus a believable book of windows.
 *
 * The demo account is created through the same hashing path login verifies, and
 * the seed is idempotent — it only writes when the desk is empty, so restarts
 * and re-runs never duplicate or overwrite a conservator's work.
 */

import { Store } from "./store.ts";
import { buildUser, DEMO_EMAIL, DEMO_NAME, DEMO_PASSWORD } from "../domain/auth.ts";
import type { ApprovalStatus, SurveyCondition, WindowStatus } from "./types.ts";

export interface SeedResult {
  demoUser: "created" | "already present";
  content: "seeded" | "already present";
  windows: number;
}

function isoDaysAgo(days: number): string {
  const stamp = new Date(Date.now() - days * 86_400_000);
  stamp.setUTCHours(9, 0, 0, 0);
  return stamp.toISOString();
}

function dateDaysAgo(days: number): string {
  return isoDaysAgo(days).slice(0, 10);
}

interface SeedSurvey {
  surveyedOn: string;
  overallCondition: SurveyCondition;
  crackedQuarry: string;
  leadCame: string;
}

interface SeedFiring {
  firingDate: string;
  cone: string;
  soakMinutes: number;
  kiln: string;
  notes: string;
}

interface SeedApproval {
  treatment: string;
  donorDedication: string;
  status: ApprovalStatus;
  approvedByName: string;
  decidedOn: string | null;
}

interface SeedWindow {
  name: string;
  site: string;
  status: WindowStatus;
  installedYear: number | null;
  craftNotes: string;
  surveys: SeedSurvey[];
  firings: SeedFiring[];
  approvals: SeedApproval[];
}

function seedWindows(): SeedWindow[] {
  return [
    {
      name: "East chancel — St Anne and the Virgin",
      site: "St Anne, Marbury",
      status: "in_restoration",
      installedYear: 1874,
      craftNotes:
        "Three-light chancel window, Munich-style painted quarries. Saddle bars replaced in the 1954 restoration.",
      surveys: [
        {
          surveyedOn: dateDaysAgo(8),
          overallCondition: "poor",
          crackedQuarry:
            "Nine quarries cracked across the tracery head; three lifted clear of the lead at the saddle bar.",
          leadCame: "South edge came bowed and oxidised, with two broken soldered joints.",
        },
        {
          surveyedOn: dateDaysAgo(64),
          overallCondition: "fair",
          crackedQuarry: "",
          leadCame: "Came sound; two tie bars show surface corrosion only.",
        },
      ],
      firings: [
        {
          firingDate: dateDaysAgo(6),
          cone: "018",
          soakMinutes: 12,
          kiln: "Kiln 2 — schedule PG-4",
          notes: "Second paint firing on the Annunciation face; flux held, no bubbling.",
        },
        {
          firingDate: dateDaysAgo(21),
          cone: "016",
          soakMinutes: 20,
          kiln: "Kiln 2 — schedule PG-3",
          notes: "Silver stain on the canopy; edge tone even across all three quarries.",
        },
      ],
      approvals: [
        {
          treatment: "Re-lead the three chancel lights and re-putty the perimeter.",
          donorDedication:
            "Given in memory of Margaret Ellery, who tended these lights for forty years.",
          status: "pending",
          approvedByName: "",
          decidedOn: null,
        },
        {
          treatment: "Re-fire the painted quarries and reinstate the saddle bars.",
          donorDedication: "In thanksgiving for the Marbury bell ringers.",
          status: "approved",
          approvedByName: "H. Ashworth, Studio Lead",
          decidedOn: dateDaysAgo(34),
        },
      ],
    },
    {
      name: "South aisle trefoil — St Christopher",
      site: "All Saints, Norbury",
      status: "conserved",
      installedYear: 1901,
      craftNotes: "Single trefoil light, leaded with drawn came after the 1901 rebuild.",
      surveys: [
        {
          surveyedOn: dateDaysAgo(15),
          overallCondition: "stable",
          crackedQuarry: "",
          leadCame: "Came and ties sound; light surface grime only.",
        },
      ],
      firings: [
        {
          firingDate: dateDaysAgo(96),
          cone: "014",
          soakMinutes: 8,
          kiln: "Kiln 1 — schedule S-1",
          notes: "Touch-up firing for the bishop's staff; no colour shift.",
        },
      ],
      approvals: [
        {
          treatment: "Clean the panels with de-ionised water and re-putty the bottom edge.",
          donorDedication: "From the Norbury Women's Institute, 1974.",
          status: "approved",
          approvedByName: "H. Ashworth, Studio Lead",
          decidedOn: dateDaysAgo(90),
        },
      ],
    },
    {
      name: "West rose — Creation",
      site: "St Mary the Virgin, Cheadle",
      status: "active",
      installedYear: 1521,
      craftNotes: "Five-metre rose, medieval white glass with later insertions in the outer ring.",
      surveys: [
        {
          surveyedOn: dateDaysAgo(30),
          overallCondition: "fair",
          crackedQuarry:
            "Two quarries fractured at the centre boss; both stable and not yet dished.",
          leadCame: "",
        },
      ],
      firings: [
        {
          firingDate: dateDaysAgo(44),
          cone: "010",
          soakMinutes: 6,
          kiln: "Kiln 1 — schedule R-2",
          notes: "Repair firing for a replacement quarry in the outer ring.",
        },
      ],
      approvals: [
        {
          treatment: "Survey and stabilise the tracery; no treatment approved pending faculty.",
          donorDedication: "In memory of Canon R. Whitfield, who commissioned the 1988 survey.",
          status: "pending",
          approvedByName: "",
          decidedOn: null,
        },
      ],
    },
    {
      name: "Lady chapel pair — Annunciation and Visitation",
      site: "St Cuthbert, Hayfield",
      status: "in_restoration",
      installedYear: 1898,
      craftNotes: "Two-light Lady chapel window, painted and stained; both panels now off the ferramenta.",
      surveys: [
        {
          surveyedOn: dateDaysAgo(3),
          overallCondition: "critical",
          crackedQuarry: "Sixteen quarries broken or deeply cracked across the Visitation panel.",
          leadCame:
            "Came perished along the full head; both panels lifted to the bench for repair.",
        },
        {
          surveyedOn: dateDaysAgo(120),
          overallCondition: "poor",
          crackedQuarry: "Four quarries cracked near the lower border.",
          leadCame: "Came bowed centrally with two open joints.",
        },
      ],
      firings: [
        {
          firingDate: dateDaysAgo(2),
          cone: "022",
          soakMinutes: 30,
          kiln: "Kiln 1 — schedule V-9",
          notes: "Overglaze enamel on the Visitation faces; long soak for the flesh tones.",
        },
        {
          firingDate: dateDaysAgo(12),
          cone: "012",
          soakMinutes: 15,
          kiln: "Kiln 1 — schedule V-8",
          notes: "Trace-line firing for the Annunciation canopy.",
        },
      ],
      approvals: [
        {
          treatment: "Remove the Lady chapel pair to the bench and re-lead both panels.",
          donorDedication: "Given in memory of Thomas and Alice Renshaw of Hayfield.",
          status: "approved",
          approvedByName: "M. Delacroix, Conservator",
          decidedOn: dateDaysAgo(40),
        },
        {
          treatment: "Gild the nimbus of the Annunciation angel with 23.5 carat leaf.",
          donorDedication: "A gift from the Hayfield Guild of Weavers.",
          status: "pending",
          approvedByName: "",
          decidedOn: null,
        },
      ],
    },
    {
      name: "North nave clerestory — Kings and Prophets",
      site: "Holy Trinity, Bollington",
      status: "conserved",
      installedYear: 1866,
      craftNotes: "Four clerestory lights with protective glazing installed after the 2019 storm.",
      surveys: [
        {
          surveyedOn: dateDaysAgo(55),
          overallCondition: "stable",
          crackedQuarry: "",
          leadCame: "Came sound; two quarries re-puttied after the storm of 2019.",
        },
      ],
      firings: [
        {
          firingDate: dateDaysAgo(148),
          cone: "08",
          soakMinutes: 10,
          kiln: "Kiln 2 — schedule C-5",
          notes: "Final firing for the replacement canopies; no devitrification on the surface.",
        },
      ],
      approvals: [
        {
          treatment: "Re-putty the six clerestory panels and reinstate the protective glazing.",
          donorDedication: "In memory of the Bollington mill hands named on the south wall.",
          status: "approved",
          approvedByName: "H. Ashworth, Studio Lead",
          decidedOn: dateDaysAgo(140),
        },
      ],
    },
    {
      name: "Baptistry light — Baptism of Christ",
      site: "St Michael, Mottram",
      status: "active",
      installedYear: 1922,
      craftNotes: "Single baptistry light, heavy drawn glass with painted figures.",
      surveys: [
        {
          surveyedOn: dateDaysAgo(45),
          overallCondition: "fair",
          crackedQuarry: "One quarry holed at the lower border; leaded over and noted for replacement.",
          leadCame: "",
        },
      ],
      firings: [],
      approvals: [
        {
          treatment: "Replace the holed border quarry and re-putty the panel.",
          donorDedication: "Given by the Mottram Sunday School in memory of Miss E. Bradbury.",
          status: "pending",
          approvedByName: "",
          decidedOn: null,
        },
      ],
    },
  ];
}

/** Create the standard demo account when it is missing; safe to call on every boot. */
export async function ensureDemoUser(store: Store): Promise<"created" | "already present"> {
  if (store.findUserByEmail(DEMO_EMAIL)) return "already present";
  await store.insertUser(await buildUser(DEMO_EMAIL, DEMO_NAME, DEMO_PASSWORD));
  return "created";
}

async function seedContent(store: Store): Promise<void> {
  for (const [index, seed] of seedWindows().entries()) {
    const window = await store.insertWindow({
      name: seed.name,
      site: seed.site,
      status: seed.status,
      installedYear: seed.installedYear,
      craftNotes: seed.craftNotes,
    });
    if (!window.id) throw new Error(`seed window ${index} was stored without an id`);

    for (const survey of seed.surveys) {
      await store.insertSurvey({
        windowId: window.id,
        surveyedOn: survey.surveyedOn,
        overallCondition: survey.overallCondition,
        crackedQuarry: survey.crackedQuarry,
        leadCame: survey.leadCame,
      });
    }
    for (const firing of seed.firings) {
      await store.insertFiring({
        windowId: window.id,
        firingDate: firing.firingDate,
        cone: firing.cone,
        soakMinutes: firing.soakMinutes,
        kiln: firing.kiln,
        notes: firing.notes,
      });
    }
    for (const approval of seed.approvals) {
      await store.insertApproval({
        windowId: window.id,
        treatment: approval.treatment,
        donorDedication: approval.donorDedication,
        status: approval.status,
        approvedByName: approval.approvedByName,
        decidedOn: approval.decidedOn,
      });
    }
  }
}

export async function seedIfEmpty(store: Store): Promise<SeedResult> {
  const demoUser = await ensureDemoUser(store);
  const existing = store.windows().length;
  if (existing > 0) return { demoUser, content: "already present", windows: existing };
  await seedContent(store);
  return { demoUser, content: "seeded", windows: store.windows().length };
}

/** Unconditional seed used by tests against a temporary file. */
export async function seedDatabase(store: Store): Promise<void> {
  await ensureDemoUser(store);
  await seedContent(store);
}
