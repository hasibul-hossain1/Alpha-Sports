import { formatDate, formatTime, getDhakaDate } from "@/lib/date";
import type { AvailableSlot } from "./types";

const partsOfDay = ["Morning", "Afternoon", "Evening"] as const;
type PartOfDay = (typeof partsOfDay)[number];

const hourInDhaka = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka" });

export function formatTimeRange({ startAt, endAt }: { startAt: string; endAt: string }): string {
  return `${formatTime(startAt)} to ${formatTime(endAt)}`;
}

export function getMinutes({ startAt, endAt }: { startAt: string; endAt: string }): number {
  return (Date.parse(endAt) - Date.parse(startAt)) / 60_000;
}

// "Sat 26 Dec" when a late session of the chosen day starts after midnight, and otherwise nothing.
export function getNextDayNote(slot: AvailableSlot, date: string): string | null {
  const startDate = getDhakaDate(slot.startAt);
  return startDate === date ? null : formatDate(startDate);
}

function getPartOfDay(slot: AvailableSlot, date: string): PartOfDay {
  const hour = Number(hourInDhaka.format(new Date(slot.startAt)));
  if (getNextDayNote(slot, date) || hour >= 17) return "Evening";
  return hour < 12 ? "Morning" : "Afternoon";
}

export function groupByPartOfDay(slots: AvailableSlot[], date: string): { part: PartOfDay; slots: AvailableSlot[] }[] {
  return partsOfDay
    .map((part) => ({ part, slots: slots.filter((slot) => getPartOfDay(slot, date) === part) }))
    .filter((group) => group.slots.length > 0);
}
