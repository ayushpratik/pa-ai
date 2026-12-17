/**
 * The pure half of screening: what the model reports about a record is compared
 * with the criteria here, in code, so a mismatch cannot be talked past. No
 * server imports, so it can be unit tested.
 */
import type { Screening, SearchCriteria } from "./types";

export type Match = "match" | "mismatch" | "unknown";

/** What could be read about one record. Null or "unknown" means not stated. */
export type Facts = {
  kind: "person" | "organisation" | "other" | null;
  gender: "male" | "female" | null;
  genderStated: boolean;
  countryCode: string | null;
  /** Year the first undergraduate degree was completed. */
  gradYear: number | null;
  education: Match;
  title: Match;
  employer: Match;
  other: Match;
};

const RELIGION =
  /\b(religio\w*|faith|caste|muslims?|islam\w*|hindus?|christians?|sikhs?|jews?|jewish|buddhists?|jains?)\b/i;

/** Tidies model-supplied criteria and drops anything about religion. */
export function normalizeCriteria(input: SearchCriteria): SearchCriteria {
  const list = (values: string[] | null | undefined) =>
    (values ?? []).map((v) => v.trim()).filter((v) => v && !RELIGION.test(v));
  const rule = input.educationRule?.trim();

  return {
    recordType: input.recordType,
    gender: input.gender ?? null,
    schools: list(input.schools),
    educationRule: rule && !RELIGION.test(rule) ? rule : null,
    degrees: list(input.degrees),
    majors: list(input.majors),
    gradYearFrom: input.gradYearFrom ?? null,
    gradYearTo: input.gradYearTo ?? null,
    countries: list(input.countries).map((c) => c.toUpperCase()),
    titles: list(input.titles),
    employers: list(input.employers),
    other: list(input.other),
  };
}

export function needsEducation(c: SearchCriteria): boolean {
  return !!(c.educationRule || c.schools.length || c.degrees.length || c.majors.length);
}

/** False when the record type is the only filter, so no model call is needed. */
export function needsFacts(c: SearchCriteria): boolean {
  return !!(
    c.gender ||
    needsEducation(c) ||
    c.gradYearFrom ||
    c.gradYearTo ||
    c.countries.length ||
    c.titles.length ||
    c.employers.length ||
    c.other.length
  );
}

export function isOrganisationType(type: string): boolean {
  return /^(organi[sz]ation|company|business|firm)$/i.test(type.trim());
}

/**
 * Any contradiction rejects the record. Anything unconfirmed or inferred flags
 * it. `facts` is null when the screening call failed.
 */
export function decide(
  criteria: SearchCriteria,
  recordType: string,
  facts: Facts | null,
  options: { schoolFilteredAtSource?: boolean } = {},
): Screening {
  const rejected: string[] = [];
  const flags: string[] = [];

  const organisation =
    isOrganisationType(recordType) || facts?.kind === "organisation";
  if (criteria.recordType === "person" && (organisation || facts?.kind === "other")) {
    return { status: "rejected", notes: ["not a person"] };
  }
  if (criteria.recordType === "organisation" && !organisation) {
    return { status: "rejected", notes: ["not an organisation"] };
  }

  if (!needsFacts(criteria)) return { status: "verified", notes: [] };
  if (!facts) return { status: "flagged", notes: ["not screened"] };

  if (criteria.gender) {
    if (!facts.gender) flags.push("gender unconfirmed");
    else if (facts.gender !== criteria.gender) rejected.push(`gender is ${facts.gender}`);
    else if (!facts.genderStated) flags.push("gender inferred");
  }

  if (criteria.countries.length) {
    const code = facts.countryCode?.trim().toUpperCase();
    if (!code) flags.push("location unconfirmed");
    else if (!criteria.countries.includes(code)) rejected.push(`based in ${code}`);
  }

  const { gradYearFrom: from, gradYearTo: to } = criteria;
  if (from || to) {
    const year = facts.gradYear;
    if (!year) flags.push("graduation year unconfirmed");
    else if ((from && year < from) || (to && year > to)) {
      rejected.push(`graduated ${year}`);
    }
  }

  if (needsEducation(criteria)) {
    if (facts.education === "mismatch") rejected.push("education does not match");
    else if (facts.education === "unknown") {
      flags.push(
        options.schoolFilteredAtSource
          ? "school matched by RocketReach search only"
          : "education unconfirmed",
      );
    }
  }

  const checks: [boolean, Match, string][] = [
    [criteria.titles.length > 0, facts.title, "job title"],
    [criteria.employers.length > 0, facts.employer, "employer"],
    [criteria.other.length > 0, facts.other, "other requirements"],
  ];
  for (const [wanted, result, label] of checks) {
    if (!wanted) continue;
    if (result === "mismatch") rejected.push(`${label} does not match`);
    else if (result === "unknown") flags.push(`${label} unconfirmed`);
  }

  if (rejected.length) return { status: "rejected", notes: rejected };
  return { status: flags.length ? "flagged" : "verified", notes: flags };
}
