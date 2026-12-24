import { z } from "zod";

export const pageFields = {
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const searchField = z.string().trim().max(255).optional();

// Reads "startAt" as first to last and "-startAt" as last to first.
export function sortBy<Field extends string>(fields: readonly [Field, ...Field[]]) {
  return z
    .string()
    .transform((value) => ({ field: value.replace(/^-/, ""), descending: value.startsWith("-") }))
    .pipe(z.object({ field: z.enum(fields), descending: z.boolean() }));
}

// Matches the search text anywhere, and treats % and _ as ordinary characters.
export function getLikePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, "\\$&")}%`;
}
