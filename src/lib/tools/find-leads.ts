import "server-only";
import { generateObject } from "ai";
import { z } from "zod";
import { chatModel } from "@/lib/model";
import {
  saveEntities,
  type EntityInput,
} from "@/lib/entities";
import type { EntitySummary } from "@/lib/types";
import { fetchPageText, webSearch, type SearchHit } from "@/lib/tools/search";

// The chat route's maxDuration is 300s; leave room for the model's own steps.
const TIME_BUDGET_MS = 200_000;
const MAX_PAGES_PER_QUERY = 3;
const PARALLEL_FETCHES = 5;
const SKIP_URL = /\.(pdf|docx?|xlsx?|pptx?)(\?|$)/i;

type Options = {
  userId: string;
  lookingFor: string;
  queries: string[];
  limit: number;
  entitySchema: z.ZodTypeAny;
};

/**
 * Finds records until `limit` distinct ones are saved or the budget runs out.
 * Done in code rather than left to the model, which otherwise stops after one
 * page and returns a single record.
 */
export async function findLeads({
  userId,
  lookingFor,
  queries,
  limit,
  entitySchema,
}: Options) {
  const deadline = Date.now() + TIME_BUDGET_MS;
  const found = new Map<string, EntitySummary>();
  const seenUrls = new Set<string>();
  let searches = 0;
  let pagesRead = 0;

  const outOfTime = () => Date.now() > deadline;
  const done = () => found.size >= limit || outOfTime();

  async function extractAndSave(text: string, sourceUrl: string | null) {
    if (!text.trim() || done()) return;
    try {
      const { object } = await generateObject({
        model: chatModel(),
        schema: z.object({ entities: z.array(entitySchema) }),
        system:
          "Extract only what the text actually supports. Never invent an email address, a phone number, or a figure. Omit a field rather than guessing it. Only include records that plausibly match what is being looked for.",
        prompt: `Extract every matching record (up to ${limit}).\n\nLooking for: ${lookingFor}\n\nText:\n${text.slice(0, 12_000)}`,
      });
      const entities = (object.entities as EntityInput[])
        .filter((e) => e && typeof e.name === "string" && e.name.trim())
        .map((e) => ({ ...e, sourceUrl }));
      if (entities.length === 0) return;
      const saved = await saveEntities(userId, entities as EntityInput[]);
      for (const entity of saved) found.set(entity.id, entity);
    } catch (error) {
      console.error("[findLeads] extraction failed", error);
    }
  }

  for (let page = 1; page <= MAX_PAGES_PER_QUERY && !done(); page++) {
    for (const query of queries) {
      if (done()) break;

      let hits: SearchHit[] = [];
      try {
        hits = await webSearch(query, 20, page);
        searches++;
      } catch (error) {
        console.error("[findLeads] search failed", error);
        continue;
      }

      // Snippets alone often name people (profile and directory results).
      const snippets = hits
        .map((h) => `${h.title}\n${h.snippet}\n${h.url}`)
        .join("\n\n");
      await extractAndSave(snippets, null);

      const fresh = hits.filter(
        (h) => !seenUrls.has(h.url) && !SKIP_URL.test(h.url),
      );
      fresh.forEach((h) => seenUrls.add(h.url));

      for (let i = 0; i < fresh.length && !done(); i += PARALLEL_FETCHES) {
        await Promise.all(
          fresh.slice(i, i + PARALLEL_FETCHES).map(async (hit) => {
            if (done()) return;
            try {
              const text = await fetchPageText(hit.url);
              pagesRead++;
              await extractAndSave(text, hit.url);
            } catch {
              // Unreachable or blocked pages are routine; skip them.
            }
          }),
        );
      }
    }
  }

  const entities = [...found.values()].slice(0, limit);
  return {
    entities,
    count: entities.length,
    requested: limit,
    searches,
    pagesRead,
    exhausted: entities.length < limit,
  };
}
