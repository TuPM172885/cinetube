// Validation of the per-source settings form (shared by "add source" and "edit source"). Pure.
import { z } from "zod";
import { NUMBERING_STYLE, SOURCE_KIND } from "@/lib/constants";

export const optInt = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
  z.number().int().min(0).max(100_000).nullable(),
);

export const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());

export const sourceSettingsSchema = z
  .object({
    kind: z.enum([SOURCE_KIND.MOVIE, SOURCE_KIND.AI_SERIES]).default(SOURCE_KIND.MOVIE),
    numberingStyle: z
      .enum([NUMBERING_STYLE.PART_EPISODE, NUMBERING_STYLE.SEASON_PART, ""])
      .default("")
      .transform((v) => v || null),
    /** Minutes in the form, seconds in the DB. Empty → default rule. */
    minDurationMin: optInt,
    ageWarning: checkbox,
  })
  .transform(({ minDurationMin, ...rest }) => ({
    ...rest,
    minDurationSec: minDurationMin === null ? null : minDurationMin * 60,
  }));

export type SourceSettingsInput = z.output<typeof sourceSettingsSchema>;
