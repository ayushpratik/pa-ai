import "server-only";
import { generateObject } from "ai";
import { z } from "zod";
import { chatModel } from "@/lib/model";
import { decide, needsFacts, type Facts } from "@/lib/screening-rules";
import type { Screening, SearchCriteria } from "@/lib/types";

const BATCH_SIZE = 20;
const MAX_EVIDENCE_CHARS = 2_000;

const match = z.enum(["match", "mismatch", "unknown"]);

const factsSchema = z.object({
  records: z.array(
    z.object({
      index: z.number(),
      kind: z.enum(["person", "organisation", "other"]),
      gender: z.enum(["male", "female"]).nullable(),
      genderStated: z
        .boolean()
        .describe("True only when the text states it (pronouns, title, a field)."),
      countryCode: z
        .string()
        .nullable()
        .describe("ISO 3166-1 alpha-2 code of the current residence."),
      gradYear: z
        .number()
        .nullable()
        .describe("Year the first undergraduate degree was completed."),
      education: match,
      title: match,
      employer: match,
      other: match,
    }),
  ),
});

const SYSTEM = `You check search results against criteria. Report only what each record's evidence supports.
- "unknown" when the evidence does not say. Use "mismatch" only when the evidence shows it is not met: an education list with no qualifying entry is a mismatch, no education at all is unknown.
- gender: from a statement or pronouns (genderStated true), or from a first name that is clearly male or female (genderStated false). Null when ambiguous.
- gradYear: only from an explicit date or year. Never estimate it from age, birth year or job history.
- kind: "other" for job adverts, articles, lists and anything that is not one person or one organisation.
- Ignore religion, faith and caste entirely. They are never a criterion.`;

export type ScreenInput = {
  type: string;
  /** Everything known about the record, as text. */
  evidence: string;
};

/** One verdict per input, in order. A failed call flags its batch, never verifies it. */
export async function screenRecords(
  criteria: SearchCriteria,
  records: ScreenInput[],
  options: { schoolFilteredAtSource?: boolean } = {},
): Promise<Screening[]> {
  const facts: (Facts | null)[] = records.map(() => null);

  if (needsFacts(criteria)) {
    const batches: number[] = [];
    for (let i = 0; i < records.length; i += BATCH_SIZE) batches.push(i);

    await Promise.all(
      batches.map(async (start) => {
        const block = records
          .slice(start, start + BATCH_SIZE)
          .map(
            (r, i) =>
              `### Record ${start + i}\n${r.evidence.slice(0, MAX_EVIDENCE_CHARS)}`,
          )
          .join("\n\n");
        try {
          const { object } = await generateObject({
            model: chatModel(),
            schema: factsSchema,
            system: SYSTEM,
            prompt: `Criteria:\n${JSON.stringify(criteria)}\n\nReturn one entry per record, with its number as index.\n\n${block}`,
          });
          for (const { index, ...found } of object.records) {
            if (index >= start && index < start + BATCH_SIZE && index < records.length) {
              facts[index] = found;
            }
          }
        } catch (error) {
          console.error("[screening] batch failed", error);
        }
      }),
    );
  }

  return records.map((record, i) =>
    decide(criteria, record.type, facts[i], options),
  );
}
