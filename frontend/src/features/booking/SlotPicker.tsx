"use client";

import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToday } from "@/features/field/useToday";
import { addDays, formatLongDate, isDate } from "@/lib/date";
import { useNow } from "@/lib/useNow";
import { useUrlParams } from "@/lib/useUrlParams";
import { useGetAvailabilityQuery } from "./bookingApi";
import { DayPicker } from "./DayPicker";
import { SlotCard } from "./SlotCard";
import { groupByPartOfDay } from "./slotTime";
import type { AvailableSlot } from "./types";

// Customers can book from today up to this many days ahead. The API enforces it.
const daysAhead = 7;

export function SlotPicker() {
  const { params, setParams } = useUrlParams();
  const today = useToday();
  const days = Array.from({ length: daysAhead + 1 }, (_, index) => addDays(today, index));
  const requested = params.get("date");
  const date = isDate(requested) && days.includes(requested) ? requested : today;

  return (
    <div className="flex flex-col gap-10">
      <DayPicker days={days} selected={date} onSelect={(day) => setParams({ date: day })} />
      <DaySlots date={date} nextDay={days[days.indexOf(date) + 1]} onSelectDay={(day) => setParams({ date: day })} />
    </div>
  );
}

type DaySlotsProps = { date: string; nextDay: string | undefined; onSelectDay: (date: string) => void };

function DaySlots({ date, nextDay, onSelectDay }: DaySlotsProps) {
  const now = useNow(30_000);
  // Other people book too, so the list refreshes every minute and when the visitor comes back to the tab.
  const { currentData, error, refetch } = useGetAvailabilityQuery(date, {
    pollingInterval: 60_000,
    refetchOnFocus: true,
    refetchOnMountOrArgChange: true,
  });

  if (!currentData && error) return <ErrorState error={error} onRetry={refetch} />;
  if (!currentData) return <SlotsSkeleton />;

  const { slots } = currentData;
  if (slots.length === 0) {
    return <EmptyState title="No times are set up yet" description="Check again soon, or ask the turf." />;
  }

  const freeCount = slots.filter((slot) => slot.isAvailable).length;
  const hasStarted = (slot: AvailableSlot) => Date.parse(slot.startAt) <= now;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p role="status" className="text-lg">
          {freeCount === 0 ? "No free times" : freeCount === 1 ? "1 free time" : `${freeCount} free times`} on{" "}
          {formatLongDate(date)}
        </p>
        {freeCount === 0 && nextDay && (
          <Button variant="outline" onClick={() => onSelectDay(nextDay)}>
            See the next day
          </Button>
        )}
      </div>
      {groupByPartOfDay(slots, date).map(({ part, slots: partSlots }) => (
        <section key={part} aria-label={part} className="flex flex-col gap-3">
          <h2 className="text-xl">{part}</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {partSlots.map((slot) => (
              <li key={slot.slotId} className="grid">
                <SlotCard slot={slot} date={date} isPast={hasStarted(slot)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function SlotsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <Skeleton className="h-7 w-72" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
    </div>
  );
}
