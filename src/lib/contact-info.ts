import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { entities } from "@/db/schema";
import { updateEntityContact } from "@/lib/entities";
import {
  RocketReachError,
  rocketReachCredits,
  rocketReachEnrich,
  toContactView,
} from "@/lib/tools/rocketreach";
import type { ContactView } from "@/lib/types";

export type RevealResult =
  | {
      ok: true;
      /** True when the details came from our database and RocketReach was not called. */
      cached: boolean;
      contact: ContactView;
      email: string | null;
      phone: string | null;
    }
  | {
      ok: false;
      reason:
        | "not-found"
        | "not-eligible"
        | "no-credits"
        | "pending"
        | "rate-limited"
        | "failed";
      message: string;
    };

// One lookup per person at a time, so a double click or two open tabs cannot
// spend two credits. In-process is enough: the app runs as a single container.
const inFlight = new Map<string, Promise<RevealResult>>();

/** Only an international number can become a WhatsApp link without guessing. */
function internationalPhone(view: ContactView): string | null {
  return view.phones.find((p) => p.number.trim().startsWith("+"))?.number ?? null;
}

function isUniqueViolation(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  const causeCode = (error as { cause?: { code?: string } })?.cause?.code;
  return code === "23505" || causeCode === "23505";
}

/**
 * Shows a person's contact details, fetching them from RocketReach only the
 * first time. The full lookup response is saved on the entity, so every later
 * call is served from the database and costs nothing.
 *
 * This is also what the approved `enrichContact` tool uses, so a person viewed
 * in the table is never charged again by the tool, and vice versa.
 */
export function revealContact(
  userId: string,
  entityId: string,
): Promise<RevealResult> {
  const key = `${userId}:${entityId}`;
  const running = inFlight.get(key);
  if (running) return running;

  const promise = doReveal(userId, entityId).finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
}

async function doReveal(userId: string, entityId: string): Promise<RevealResult> {
  const [entity] = await db
    .select()
    .from(entities)
    .where(and(eq(entities.id, entityId), eq(entities.userId, userId)))
    .limit(1);

  if (!entity) {
    return { ok: false, reason: "not-found", message: "Record not found." };
  }

  // Already looked up: serve ours, never call RocketReach again.
  if (entity.contactDetails) {
    const contact = toContactView(entity.contactDetails);
    const savedPhone = entity.attributes?.phone;
    return {
      ok: true,
      cached: true,
      contact,
      email: entity.email ?? contact.emails[0]?.email ?? null,
      phone:
        typeof savedPhone === "string" ? savedPhone : internationalPhone(contact),
    };
  }

  const rocketreachId = entity.attributes?.rocketreachId;
  const identifiable =
    typeof rocketreachId === "string" ||
    !!entity.linkedinUrl ||
    (!!entity.name && !!entity.organization);
  if (entity.type === "organisation" || !identifiable) {
    return {
      ok: false,
      reason: "not-eligible",
      message:
        entity.type === "organisation"
          ? "Contact lookup is only available for people."
          : "Not enough to identify this person (needs a RocketReach id, a LinkedIn URL, or a name and company).",
    };
  }

  try {
    const credits = await rocketReachCredits();
    if (credits.lookups < 1) {
      return {
        ok: false,
        reason: "no-credits",
        message: "No RocketReach lookup credits left.",
      };
    }

    const match = await rocketReachEnrich({
      rocketreachId: typeof rocketreachId === "string" ? rocketreachId : null,
      name: entity.name,
      organization: entity.organization,
      linkedinUrl: entity.linkedinUrl,
    });

    if (match.pending) {
      return {
        ok: false,
        reason: "pending",
        message: "RocketReach is still processing this one. Try again shortly.",
      };
    }
    // A lookup that found nothing is not charged, so leave it retryable.
    if (!match.complete) {
      return {
        ok: false,
        reason: "failed",
        message: "RocketReach did not find contact details for this person.",
      };
    }

    // Saved even if empty, so a finished lookup is never paid for twice.
    await db
      .update(entities)
      .set({
        contactDetails: match.raw,
        contactFetchedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(entities.id, entityId), eq(entities.userId, userId)));

    const contact = toContactView(match.raw);
    const phone = internationalPhone(contact);
    const patch = {
      email: match.email,
      linkedinUrl: match.linkedinUrl,
      attributes: phone ? { phone } : undefined,
    };
    try {
      await updateEntityContact(userId, entityId, patch);
    } catch (error) {
      // Another record already owns this address. Keep the details and skip
      // copying the email onto this one.
      if (!isUniqueViolation(error)) throw error;
      await updateEntityContact(userId, entityId, { ...patch, email: null }).catch(
        () => undefined,
      );
    }

    return { ok: true, cached: false, contact, email: match.email, phone };
  } catch (error) {
    if (error instanceof RocketReachError && error.status === 429) {
      return { ok: false, reason: "rate-limited", message: error.message };
    }
    console.error("[revealContact] failed", error);
    return {
      ok: false,
      reason: "failed",
      message:
        error instanceof Error ? error.message : "Contact lookup failed.",
    };
  }
}
