import "server-only";
import { env } from "@/lib/env";
import type { EntityInput } from "@/lib/entities";
import type { ContactView } from "@/lib/types";

const BASE_URL = "https://api.rocketreach.co/api/v2";

// How long one person lookup may take before it is reported as still processing.
const LOOKUP_POLL_INTERVAL_MS = 2_000;
const LOOKUP_MAX_WAIT_MS = 24_000;

// Always a full page: screening removes some, and each request costs a search.
export const PAGE_SIZE = 100;

export class RocketReachError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type RocketReachProfile = {
  id?: number;
  status?: string;
  name?: string;
  linkedin_url?: string | null;
  location?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  country_code?: string | null;
  education?: {
    school?: string | null;
    degree?: string | null;
    major?: string | null;
    start?: number | null;
    end?: number | null;
  }[];
  current_title?: string | null;
  current_employer?: string | null;
  current_employer_domain?: string | null;
  current_employer_website?: string | null;
  suppressed?: boolean;
  // Present on a completed lookup, never on a search result.
  recommended_email?: string | null;
  current_work_email?: string | null;
  emails?: { email?: string; smtp_valid?: string; type?: string }[];
  phones?: { number?: string; type?: string }[];
};

type RocketReachCompany = {
  id?: number;
  name?: string;
  email_domain?: string | null;
  ticker_symbol?: string | null;
  industry_str?: string | null;
  city?: string | null;
  region?: string | null;
  country_code?: string | null;
};

async function rocketReachRequest<T>(
  method: "GET" | "POST",
  path: string,
  options: { query?: Record<string, string>; body?: Record<string, unknown> } = {},
): Promise<T> {
  const key = env.rocketReachApiKey;
  if (!key) {
    throw new RocketReachError(
      "RocketReach is not configured (ROKET_REACH_API_KEY missing).",
      0,
    );
  }

  const url = new URL(`${BASE_URL}${path}`);
  for (const [name, value] of Object.entries(options.query ?? {})) {
    url.searchParams.set(name, value);
  }

  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", "Api-Key": key },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    // Cloudflare and the API itself both answer with HTML on some failures;
    // keep the message short and readable either way.
    const detail = text.trimStart().startsWith("<") ? "" : text.slice(0, 200);
    if (response.status === 401 || response.status === 403) {
      throw new RocketReachError(
        `RocketReach refused the request (${response.status}): the API key or plan does not allow this. ${detail}`.trim(),
        response.status,
      );
    }
    if (response.status === 429) {
      throw new RocketReachError(
        "RocketReach rate limit reached. Try again later.",
        429,
      );
    }
    throw new RocketReachError(
      `RocketReach request failed (${response.status}). ${detail}`.trim(),
      response.status,
    );
  }
  return (await response.json()) as T;
}

/** The account reports "inf" for unlimited allowances. */
function toRemaining(value: unknown): number {
  if (value === "inf") return Number.POSITIVE_INFINITY;
  return typeof value === "number" ? value : 0;
}

export type RocketReachCredits = {
  /** Person searches left this month (the real limit on a free plan). */
  personSearches: number;
  companySearches: number;
  /** Email lookups that can still be spent. */
  lookups: number;
};

type AccountResponse = {
  credit_usage?: { credit_type?: string; remaining?: number | string }[];
  rate_limits?: {
    action?: string;
    duration?: string;
    remaining?: number | string;
  }[];
};

/** Free to call. Used to stop before a request the plan cannot honour. */
export async function rocketReachCredits(): Promise<RocketReachCredits> {
  const account = await rocketReachRequest<AccountResponse>("GET", "/account");

  const monthly = (action: string) =>
    toRemaining(
      account.rate_limits?.find(
        (limit) => limit.action === action && limit.duration === "one_month",
      )?.remaining,
    );
  const credit = (type: string) =>
    toRemaining(
      account.credit_usage?.find((usage) => usage.credit_type === type)
        ?.remaining,
    );

  return {
    personSearches: monthly("person_search"),
    companySearches: monthly("company_search"),
    // A lookup draws on person-export credits first, then standard lookups, so
    // either pool can pay for one. The monthly lookup rate limit applies on top.
    lookups: Math.min(
      Math.max(credit("standard_lookup"), credit("person_export")),
      monthly("person_lookup"),
    ),
  };
}

function toPersonEntity(profile: RocketReachProfile): EntityInput {
  const location =
    profile.location ??
    ([profile.city, profile.country].filter(Boolean).join(", ") || null);

  return {
    type: "person",
    name: (profile.name ?? "").trim(),
    organization: profile.current_employer ?? null,
    // Search results only carry a teaser (for example just "gmail.com"), never a
    // usable address, so the email stays empty until the approved lookup.
    email: null,
    linkedinUrl: profile.linkedin_url ?? null,
    attributes: {
      title: profile.current_title ?? null,
      location,
      website:
        profile.current_employer_website ??
        (profile.current_employer_domain
          ? `https://${profile.current_employer_domain}`
          : null),
      rocketreachId: profile.id != null ? String(profile.id) : null,
    },
    source: "rocketreach",
  };
}

function toCompanyEntity(company: RocketReachCompany): EntityInput {
  return {
    type: "organisation",
    name: (company.name ?? "").trim(),
    organization: null,
    email: null,
    linkedinUrl: null,
    attributes: {
      industry: company.industry_str ?? null,
      location:
        [company.city, company.region, company.country_code]
          .filter(Boolean)
          .join(", ") || null,
      website: company.email_domain ? `https://${company.email_domain}` : null,
      ticker: company.ticker_symbol ?? null,
      rocketreachCompanyId: company.id != null ? String(company.id) : null,
    },
    source: "rocketreach",
  };
}

function cleanList(values: string[] | undefined): string[] | undefined {
  const cleaned = (values ?? []).map((v) => v.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : undefined;
}

export type RocketReachPage = {
  /** Records with the country RocketReach reports, used for screening. */
  records: { entity: EntityInput; countryCode: string | null }[];
  /** True when a further page may hold more. */
  hasMore: boolean;
};

/** One request, one page: the free plan allows only a few searches a month. */
export async function rocketReachSearchPeople(params: {
  titles?: string[];
  employers?: string[];
  locations?: string[];
  keywords?: string[];
  schools?: string[];
  degrees?: string[];
  majors?: string[];
  /** 1-based index of the first result. */
  start?: number;
}): Promise<RocketReachPage> {
  const query: Record<string, string[]> = {};
  const set = (key: string, values: string[] | undefined) => {
    const cleaned = cleanList(values);
    if (cleaned) query[key] = cleaned;
  };
  // Several schools mean "any of them" (checked against the live API).
  set("school", params.schools);
  set("degree", params.degrees);
  set("major", params.majors);
  set("current_title", params.titles);
  set("current_employer", params.employers);
  set("location", params.locations);
  set("keyword", params.keywords);

  if (Object.keys(query).length === 0) {
    throw new RocketReachError("Give at least one search criterion.", 0);
  }

  const data = await rocketReachRequest<{ profiles?: RocketReachProfile[] }>(
    "POST",
    "/person/search",
    { body: { query, start: params.start ?? 1, page_size: PAGE_SIZE } },
  );

  const profiles = data.profiles ?? [];
  return {
    records: profiles
      .filter((profile) => !profile.suppressed && profile.name?.trim())
      .map((profile) => ({
        entity: toPersonEntity(profile),
        countryCode: profile.country_code ?? null,
      })),
    hasMore: profiles.length === PAGE_SIZE,
  };
}

export async function rocketReachSearchCompanies(params: {
  names?: string[];
  industries?: string[];
  locations?: string[];
  keywords?: string[];
  start?: number;
}): Promise<RocketReachPage> {
  const query: Record<string, string[]> = {};
  const set = (key: string, values: string[] | undefined) => {
    const cleaned = cleanList(values);
    if (cleaned) query[key] = cleaned;
  };
  set("name", params.names);
  set("industry", params.industries);
  set("location", params.locations);
  set("keyword", params.keywords);

  if (Object.keys(query).length === 0) {
    throw new RocketReachError("Give at least one search criterion.", 0);
  }

  const data = await rocketReachRequest<{ companies?: RocketReachCompany[] }>(
    "POST",
    "/searchCompany",
    { body: { query, start: params.start ?? 1, page_size: PAGE_SIZE } },
  );

  const companies = data.companies ?? [];
  return {
    records: companies
      .filter((company) => company.name?.trim())
      .map((company) => ({
        entity: toCompanyEntity(company),
        countryCode: company.country_code ?? null,
      })),
    hasMore: companies.length === PAGE_SIZE,
  };
}

function pickEmail(profile: RocketReachProfile): string | null {
  if (profile.recommended_email) return profile.recommended_email;
  const emails = (profile.emails ?? []).filter((e) => e.email);
  const best =
    emails.find((e) => e.smtp_valid === "valid" && e.type === "professional") ??
    emails.find((e) => e.smtp_valid === "valid") ??
    emails.find((e) => e.smtp_valid !== "invalid");
  return best?.email ?? profile.current_work_email ?? null;
}

/**
 * Only an international number is kept. A national one cannot be turned into a
 * WhatsApp link without guessing the country, and a wrong chat is worse than none.
 */
function pickPhone(profile: RocketReachProfile): string | null {
  const phone = (profile.phones ?? [])
    .map((p) => p.number?.trim())
    .find((number): number is string => !!number && number.startsWith("+"));
  return phone ?? null;
}

export type RocketReachEnrichment = {
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  /** True when RocketReach had not finished within the wait budget. */
  pending: boolean;
  /** True only when RocketReach finished the lookup (status "complete"). */
  complete: boolean;
  /** The final lookup response as returned, stored so it can be re-read later. */
  raw: Record<string, unknown>;
};

/** Normalises a stored lookup response for display. Tolerant of missing fields. */
export function toContactView(raw: Record<string, unknown>): ContactView {
  const profile = raw as RocketReachProfile & { current_employer?: string | null };
  const emails = (profile.emails ?? [])
    .filter((e): e is { email: string; smtp_valid?: string; type?: string } => !!e.email)
    .map((e) => ({
      email: e.email,
      type: e.type ?? null,
      validity: e.smtp_valid ?? null,
    }));
  // The recommended address may be missing from the list; never lose it.
  const primary = pickEmail(profile);
  if (primary && !emails.some((e) => e.email === primary)) {
    emails.unshift({ email: primary, type: null, validity: null });
  }
  const phones = (profile.phones ?? [])
    .filter((p): p is { number: string; type?: string } => !!p.number)
    .map((p) => ({ number: p.number, type: p.type ?? null }));

  return {
    emails,
    phones,
    title: profile.current_title ?? null,
    employer: profile.current_employer ?? null,
    location:
      profile.location ??
      ([profile.city, profile.country].filter(Boolean).join(", ") || null),
    linkedinUrl: profile.linkedin_url ?? null,
    education: (profile.education ?? []).map((e) => ({
      school: e.school ?? null,
      degree: e.degree ?? null,
      major: e.major ?? null,
      start: e.start ?? null,
      end: e.end ?? null,
    })),
  };
}

/**
 * Spends a lookup credit to reveal contact details. Callers must have already
 * checked for an approved plan. The lookup is asynchronous: start it, then poll.
 */
export async function rocketReachEnrich(params: {
  rocketreachId?: string | null;
  name?: string;
  organization?: string | null;
  linkedinUrl?: string | null;
}): Promise<RocketReachEnrichment> {
  const query: Record<string, string> = {};
  if (params.rocketreachId) {
    query.id = params.rocketreachId;
  } else if (params.linkedinUrl) {
    query.linkedin_url = params.linkedinUrl;
  } else if (params.name && params.organization) {
    query.name = params.name;
    query.current_employer = params.organization;
  } else {
    throw new RocketReachError(
      "Not enough to identify this person (needs a RocketReach id, a LinkedIn URL, or a name and company).",
      0,
    );
  }

  let profile = await rocketReachRequest<RocketReachProfile>(
    "GET",
    "/person/lookup",
    { query },
  );

  const deadline = Date.now() + LOOKUP_MAX_WAIT_MS;
  while (
    profile.id != null &&
    (profile.status === "searching" || profile.status === "waiting") &&
    Date.now() < deadline
  ) {
    await new Promise((resolve) => setTimeout(resolve, LOOKUP_POLL_INTERVAL_MS));
    const status = await rocketReachRequest<
      RocketReachProfile[] | RocketReachProfile
    >("GET", "/person/checkStatus", { query: { ids: String(profile.id) } });
    const next = Array.isArray(status) ? status[0] : status;
    if (next) profile = next;
  }

  const pending =
    profile.status === "searching" || profile.status === "waiting";

  return {
    email: pending ? null : pickEmail(profile),
    phone: pending ? null : pickPhone(profile),
    linkedinUrl: profile.linkedin_url ?? null,
    pending,
    complete: profile.status === "complete",
    raw: profile as unknown as Record<string, unknown>,
  };
}
