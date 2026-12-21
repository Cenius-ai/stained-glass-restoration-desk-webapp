import {
  ALLOW_LISTS,
  validateApproval,
  validateFiring,
  validateLogin,
  validateSurvey,
  validateWindow,
} from "../src/domain/validation.ts";
import { assert, assertEquals } from "./asserts.ts";

function params(fields: Record<string, string>): URLSearchParams {
  return new URLSearchParams(fields);
}

const VALID_WINDOW = {
  name: "East chancel — St Anne and the Virgin",
  site: "St Anne, Marbury",
  status: "in_restoration",
  installedYear: "1874",
  craftNotes: "Three-light chancel window.",
};

Deno.test("window validation accepts a complete payload and normalises the year", () => {
  const result = validateWindow(params(VALID_WINDOW));
  assert(result.ok, "a complete payload should validate");
  assertEquals(result.value.status, "in_restoration");
  assertEquals(result.value.installedYear, 1874);

  const withoutYear = validateWindow(params({ ...VALID_WINDOW, installedYear: "" }));
  assert(withoutYear.ok, "the installed year is optional");
  assertEquals(withoutYear.value.installedYear, null);
});

Deno.test("window validation rejects a blank name and an unknown status", () => {
  const noName = validateWindow(params({ ...VALID_WINDOW, name: "   " }));
  assert(!noName.ok, "a blank name must fail");
  assertEquals(noName.errors.name, "Name is required");

  const retired = validateWindow(params({ ...VALID_WINDOW, status: "retired" }));
  assert(!retired.ok, "an unknown status must fail");
  assertEquals(retired.errors.status, "Status must be Active, In restoration or Conserved");

  const missingStatus = validateWindow(params({ ...VALID_WINDOW, status: "" }));
  assert(!missingStatus.ok, "an empty status must never be persisted");
  assertEquals(missingStatus.errors.status, "Status must be Active, In restoration or Conserved");

  const badYear = validateWindow(params({ ...VALID_WINDOW, installedYear: "1066" }));
  assert(!badYear.ok, "an out-of-range year must fail");
  assertEquals(badYear.errors.installedYear, "Installed year must be a whole year between 1200 and 2100");
});

Deno.test("survey validation enforces the condition allow-list and at least one note", () => {
  const good = validateSurvey(params({
    surveyedOn: "2025-03-04",
    overallCondition: "poor",
    crackedQuarry: "12 quarries cracked across the tracery",
    leadCame: "",
  }));
  assert(good.ok, "one filled note is enough");
  assertEquals(good.value.overallCondition, "poor");

  const mouldy = validateSurvey(params({
    surveyedOn: "2025-03-04",
    overallCondition: "mouldy",
    crackedQuarry: "cracked",
    leadCame: "",
  }));
  assert(!mouldy.ok);
  assertEquals(mouldy.errors.overallCondition, "Overall condition must be Stable, Fair, Poor or Critical");

  const blankCondition = validateSurvey(params({
    surveyedOn: "2025-03-04",
    overallCondition: "",
    crackedQuarry: "cracked",
    leadCame: "",
  }));
  assert(!blankCondition.ok);
  assertEquals(blankCondition.errors.overallCondition, "Overall condition must be Stable, Fair, Poor or Critical");

  const noNotes = validateSurvey(params({
    surveyedOn: "2025-03-04",
    overallCondition: "fair",
    crackedQuarry: "",
    leadCame: " ",
  }));
  assert(!noNotes.ok);
  assertEquals(noNotes.errors.crackedQuarry, "Record at least one of the cracked quarry or lead came notes");

  const noDate = validateSurvey(params({
    surveyedOn: "",
    overallCondition: "fair",
    crackedQuarry: "cracked",
  }));
  assert(!noDate.ok);
  assertEquals(noDate.errors.surveyedOn, "Survey date is required");

  const impossibleDate = validateSurvey(params({
    surveyedOn: "2025-02-31",
    overallCondition: "fair",
    crackedQuarry: "cracked",
  }));
  assert(!impossibleDate.ok);
  assertEquals(impossibleDate.errors.surveyedOn, "Survey date must be a real date (YYYY-MM-DD)");
});

Deno.test("firing validation restricts the cone to Orton cones and the soak to 0–1440 minutes", () => {
  const good = validateFiring(params({
    firingDate: "2025-04-02",
    cone: "018",
    soakMinutes: "12",
    kiln: "Kiln 2",
    notes: "",
  }));
  assert(good.ok);
  assertEquals(good.value.soakMinutes, 12);

  const unknownCone = validateFiring(params({
    firingDate: "2025-04-02",
    cone: "099",
    soakMinutes: "12",
  }));
  assert(!unknownCone.ok);
  assertEquals(unknownCone.errors.cone, "Cone 099 is not a standard Orton cone");

  const missingCone = validateFiring(params({ firingDate: "2025-04-02", cone: "", soakMinutes: "12" }));
  assert(!missingCone.ok);
  assertEquals(missingCone.errors.cone, "Cone is required");

  const longSoak = validateFiring(params({
    firingDate: "2025-04-02",
    cone: "018",
    soakMinutes: "2000",
  }));
  assert(!longSoak.ok);
  assertEquals(longSoak.errors.soakMinutes, "Soak must be a whole number of minutes between 0 and 1440");

  const fractionalSoak = validateFiring(params({
    firingDate: "2025-04-02",
    cone: "018",
    soakMinutes: "12.5",
  }));
  assert(!fractionalSoak.ok);
  assertEquals(fractionalSoak.errors.soakMinutes, "Soak must be a whole number of minutes between 0 and 1440");

  const noSoak = validateFiring(params({ firingDate: "2025-04-02", cone: "018", soakMinutes: "" }));
  assert(!noSoak.ok);
  assertEquals(noSoak.errors.soakMinutes, "Soak minutes are required");

  const zeroSoak = validateFiring(params({
    firingDate: "2025-04-02",
    cone: "022",
    soakMinutes: "0",
  }));
  assert(zeroSoak.ok, "a flash firing with no soak is legitimate");
  assertEquals(zeroSoak.value.soakMinutes, 0);
});

Deno.test("approval validation requires a treatment, a dedication and a known status", () => {
  const good = validateApproval(params({
    treatment: "Re-lead the four-light chancel panel",
    donorDedication: "Given in memory of Margaret Ellery",
    status: "pending",
    approvedByName: "",
  }));
  assert(good.ok);
  assertEquals(good.value.status, "pending");

  const blankDedication = validateApproval(params({
    treatment: "Re-lead the panel",
    donorDedication: "",
    status: "pending",
  }));
  assert(!blankDedication.ok);
  assertEquals(blankDedication.errors.donorDedication, "Donor dedication text is required");

  const blankTreatment = validateApproval(params({
    treatment: "",
    donorDedication: "Given in memory of Margaret Ellery",
    status: "pending",
  }));
  assert(!blankTreatment.ok);
  assertEquals(blankTreatment.errors.treatment, "Treatment description is required");

  const maybe = validateApproval(params({
    treatment: "Re-lead the panel",
    donorDedication: "Given in memory of Margaret Ellery",
    status: "maybe",
  }));
  assert(!maybe.ok);
  assertEquals(maybe.errors.status, "Status must be Pending or Approved");
});

Deno.test("login validation checks the email shape without ruling on the password", () => {
  const good = validateLogin(params({ email: "cenius@cenius.ai", password: "cenius" }));
  assert(good.ok);

  const badEmail = validateLogin(params({ email: "cenius", password: "cenius" }));
  assert(!badEmail.ok);
  assertEquals(badEmail.errors.email, "Enter a valid email address");

  const noPassword = validateLogin(params({ email: "cenius@cenius.ai", password: "" }));
  assert(!noPassword.ok);
  assertEquals(noPassword.errors.password, "Password is required");

  const nothing = validateLogin(params({}));
  assert(!nothing.ok);
  assertEquals(nothing.errors.email, "Email is required");
});

Deno.test("the allow-lists stay single-sourced with the stored enum values", () => {
  assertEquals(ALLOW_LISTS.windowStatuses, ["active", "in_restoration", "conserved"]);
  assertEquals(ALLOW_LISTS.surveyConditions, ["stable", "fair", "poor", "critical"]);
  assertEquals(ALLOW_LISTS.approvalStatuses, ["approved", "pending"]);
  assert(ALLOW_LISTS.ortonCones.includes("022"), "soft 022 cone must be offered");
  assert(ALLOW_LISTS.ortonCones.includes("10"), "high 10 cone must be offered");
  assertEquals(ALLOW_LISTS.ortonCones.length, 21, "21 standard Orton cones are offered");
  assert(!ALLOW_LISTS.ortonCones.includes("099"), "099 is not an Orton cone");
});
