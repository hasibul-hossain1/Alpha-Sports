import Link from "next/link";
import { Pitch } from "@/components/Pitch";
import { formatTime } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { getNextDayNote } from "./slotTime";
import type { AvailableSlot } from "./types";

type SlotCardProps = { slot: AvailableSlot; date: string; isPast: boolean };

// A free time is a green pitch that opens its details. A taken one is only an outline.
export function SlotCard({ slot, date, isPast }: SlotCardProps) {
  const nextDay = getNextDayNote(slot, date);
  const time = (
    <span className="flex flex-col">
      <span className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{formatTime(slot.startAt)}</span>
      <span className="text-sm">
        to {formatTime(slot.endAt)}
        {nextDay && `, ${nextDay}`}
      </span>
    </span>
  );

  if (!slot.isAvailable) {
    return (
      <div className="flex min-h-32 flex-col justify-between rounded-lg border border-dashed border-input p-4 text-muted-foreground">
        {time}
        <span className="text-sm font-medium">{isPast ? "Already started" : "Taken"}</span>
      </div>
    );
  }

  return (
    <Link
      href={`/book/${slot.slotId}?date=${date}`}
      className="group rounded-lg focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <Pitch className="flex h-full min-h-32 flex-col justify-between p-4 transition-[filter] group-hover:brightness-115">
        {time}
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-lg font-semibold tabular-nums">{formatMoney(slot.price)}</span>
          {slot.name && <span className="truncate text-sm">{slot.name}</span>}
        </span>
      </Pitch>
    </Link>
  );
}
