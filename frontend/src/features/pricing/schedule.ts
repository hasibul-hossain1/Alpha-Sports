import { formatDate } from "@/lib/date";
import type { PricingRule } from "./pricingApi";

export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// "Fri, Sat from Fri 1 Jan to Sun 31 Jan"
export function describeSchedule({ daysOfWeek, startDate, endDate }: PricingRule): string {
  const parts = [daysOfWeek.length === 0 ? "Every day" : daysOfWeek.map((day) => weekdays[day]).join(", ")];
  if (startDate !== null && startDate === endDate) parts.push(`on ${formatDate(startDate)}`);
  else {
    if (startDate !== null) parts.push(`from ${formatDate(startDate)}`);
    if (endDate !== null) parts.push(startDate === null ? `until ${formatDate(endDate)}` : `to ${formatDate(endDate)}`);
  }
  return parts.join(" ");
}
