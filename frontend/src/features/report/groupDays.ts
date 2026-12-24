import { formatDate } from "@/lib/date";
import type { ReportDay } from "./reportApi";

export type Bar = { id: string; label: string; title: string; bookings: number; received: number; refunded: number };

const mostDailyBars = 62;
const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

// One bar for each day, or for each month when a bar per day would be too thin to read.
export function groupDays(days: ReportDay[]): Bar[] {
  if (days.length <= mostDailyBars) {
    return days.map(({ date, bookings, received, refunded }) => {
      const title = formatDate(date);
      return { id: date, label: title.slice(4), title, bookings, received, refunded };
    });
  }

  const months = new Map<string, Bar>();
  for (const { date, bookings, received, refunded } of days) {
    const id = date.slice(0, 7);
    const title = month.format(new Date(date));
    const bar = months.get(id) ?? { id, label: title, title, bookings: 0, received: 0, refunded: 0 };
    months.set(id, {
      ...bar,
      bookings: bar.bookings + bookings,
      received: bar.received + received,
      refunded: bar.refunded + refunded,
    });
  }
  return [...months.values()];
}
