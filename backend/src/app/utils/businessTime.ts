// Bangladesh is UTC+6 all year, with no daylight saving time.
const dhakaOffset = "+06:00";
const dhakaOffsetMs = 6 * 60 * 60 * 1000;
const minutesPerDay = 24 * 60;
const minuteMs = 60 * 1000;
export const dayMs = minutesPerDay * minuteMs;

type Hours = { startTime: string; endTime: string };
type Period = { startAt: Date; endAt: Date };

function toMinutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

export function addMinutes(time: string, minutes: number): string {
  const total = (toMinutes(time) + minutes) % minutesPerDay;
  return [Math.floor(total / 60), total % 60].map((part) => String(part).padStart(2, "0")).join(":");
}

// An end at or before its start is on the next day.
export function durationInMinutes(startTime: string, endTime: string): number {
  const difference = toMinutes(endTime) - toMinutes(startTime);
  return difference > 0 ? difference : difference + minutesPerDay;
}

export function minutesAfterOpening(time: string, openTime: string): number {
  return (toMinutes(time) - toMinutes(openTime) + minutesPerDay) % minutesPerDay;
}

// A business day starts at opening time, so a slot after midnight belongs to the previous date.
export function getBusinessDay(businessDate: string, openTime: string): Period {
  const startAt = new Date(`${businessDate}T${openTime.slice(0, 5)}:00${dhakaOffset}`);
  return { startAt, endAt: new Date(startAt.getTime() + dayMs) };
}

// Covers whole business days. Either end can be left open.
export function getDateRange(
  { from, to }: { from?: string | undefined; to?: string | undefined },
  openTime: string,
): { startAt: Date | null; endAt: Date | null } {
  return {
    startAt: from === undefined ? null : getBusinessDay(from, openTime).startAt,
    endAt: to === undefined ? null : getBusinessDay(to, openTime).endAt,
  };
}

export function getSlotPeriod(businessDate: string, slot: Hours, openTime: string): Period {
  const opening = getBusinessDay(businessDate, openTime).startAt.getTime();
  const startAt = opening + minutesAfterOpening(slot.startTime, openTime) * minuteMs;
  return {
    startAt: new Date(startAt),
    endAt: new Date(startAt + durationInMinutes(slot.startTime, slot.endTime) * minuteMs),
  };
}

export function getDhakaDate(date: Date): string {
  return new Date(date.getTime() + dhakaOffsetMs).toISOString().slice(0, 10);
}

export function getBusinessDate(date: Date, openTime: string): string {
  return getDhakaDate(new Date(date.getTime() - toMinutes(openTime) * minuteMs));
}
