import { z } from "zod";
import { dayMs } from "../../utils/businessTime.js";

const maxReportDays = 366;

function countDays({ from, to }: { from: string; to: string }): number {
  return (Date.parse(to) - Date.parse(from)) / dayMs + 1;
}

export const reportSchema = z.object({ from: z.iso.date(), to: z.iso.date() })
  .refine((range) => countDays(range) >= 1, {
    path: ["to"],
    message: "The end date must be on or after the start date.",
  })
  .refine((range) => countDays(range) <= maxReportDays, {
    path: ["to"],
    message: `Choose at most ${maxReportDays} days.`,
  });

export type ReportInput = z.infer<typeof reportSchema>;
