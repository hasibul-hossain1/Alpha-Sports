"use client";

import Link from "next/link";
import { ErrorState } from "@/components/data/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { SlotCard } from "@/features/booking/SlotCard";
import { useNextFreeDay } from "@/features/booking/useNextFreeDay";

// Two rows on a computer. Phones hide the second half.
const mostShown = 8;
const grid = "grid grid-cols-2 gap-3 sm:grid-cols-4 max-sm:[&>:nth-child(n+5)]:hidden";

// The next free times today, or tomorrow's when today has none left.
export function FreeTimes() {
  const { date, isTomorrow, slots, error, refetch } = useNextFreeDay();

  if (error && !slots) return <ErrorState error={error} onRetry={refetch} />;
  if (!slots) return <FreeTimesSkeleton />;

  const free = slots.filter((slot) => slot.isAvailable);
  if (free.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl">No free times today or tomorrow</h2>
        <p className="text-muted-foreground">Book a slot to see the rest of the week.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-2xl">{isTomorrow ? "Free tomorrow" : "Free today"}</h2>
        <Link href={`/book?date=${date}`} className="font-medium text-primary underline underline-offset-4">
          See every time
        </Link>
      </div>
      <ul className={grid}>
        {free.slice(0, mostShown).map((slot) => (
          <li key={slot.slotId} className="grid">
            <SlotCard slot={slot} date={date} isPast={false} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FreeTimesSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <Skeleton className="h-8 w-40" />
      <div className={grid}>
        {Array.from({ length: mostShown }, (_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
    </div>
  );
}
