import Link from "next/link";
import { Pitch } from "@/components/Pitch";
import { Badge } from "@/components/ui/badge";
import { formatTime } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { StatusBadge } from "./StatusBadge";
import type { AvailableSlot, ListedBooking } from "./types";

type Entry = {
  key: string;
  startAt: string;
  endAt: string;
  slot?: AvailableSlot;
  booking?: ListedBooking;
  // Another booking covers part of this time.
  isTaken?: boolean;
};

export function isActive({ status }: ListedBooking): boolean {
  return status !== "Cancelled" && status !== "Expired";
}

function getEntries(slots: AvailableSlot[], bookings: ListedBooking[]): Entry[] {
  const active = bookings.filter(isActive);
  const entries: Entry[] = slots.map((slot) => ({
    key: slot.slotId,
    startAt: slot.startAt,
    endAt: slot.endAt,
    slot,
    booking: active.find((booking) => booking.slotId === slot.slotId && booking.startAt === slot.startAt),
    isTaken: active.some(
      ({ startAt, endAt }) =>
        Date.parse(startAt) < Date.parse(slot.endAt) && Date.parse(endAt) > Date.parse(slot.startAt),
    ),
  }));
  // A slot can be moved or switched off after it was booked. Its booking still takes place.
  const others = active
    .filter((booking) => !entries.some((entry) => entry.booking === booking))
    .map((booking) => ({ key: booking.id, startAt: booking.startAt, endAt: booking.endAt, booking }));
  return [...entries, ...others].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
}

type DayScheduleProps = { date: string; slots: AvailableSlot[]; bookings: ListedBooking[]; now: number };

// The day from the first session to the last. Green means free, as on the booking page.
export function DaySchedule({ date, slots, bookings, now }: DayScheduleProps) {
  return (
    <ol className="flex flex-col gap-2">
      {getEntries(slots, bookings).map((entry) => {
        const isRunning = Date.parse(entry.startAt) <= now && now < Date.parse(entry.endAt);
        return (
          <li key={entry.key} className="grid grid-cols-[5.5rem_1fr] gap-3 sm:grid-cols-[8rem_1fr]">
            <div className="flex flex-col py-3 text-sm">
              <span className="text-base font-semibold tabular-nums">{formatTime(entry.startAt)}</span>
              <span className="text-muted-foreground">to {formatTime(entry.endAt)}</span>
              {isRunning && <Badge className="mt-1 rounded-sm bg-lit text-wall">Now</Badge>}
            </div>
            <Session entry={entry} date={date} hasStarted={Date.parse(entry.startAt) <= now} />
          </li>
        );
      })}
    </ol>
  );
}

function Session({ entry, date, hasStarted }: { entry: Entry; date: string; hasStarted: boolean }) {
  const { booking, slot, isTaken } = entry;
  if (booking) {
    const { dueLeft } = booking.balance;
    return (
      <Link
        href={`/dashboard/bookings/${booking.id}`}
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border bg-card px-4 py-3 outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex flex-col">
          <span className="font-semibold">{booking.customerName}</span>
          <span className="text-sm text-muted-foreground">
            {booking.sport?.name}, {booking.customerPhone}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-3 text-sm">
          <span className="font-medium tabular-nums">
            {dueLeft > 0 ? `${formatMoney(dueLeft)} to collect` : "Fully paid"}
          </span>
          <StatusBadge status={booking.status} />
        </span>
      </Link>
    );
  }
  if (slot?.isAvailable) {
    return (
      <Link
        href={`/dashboard/bookings/new?date=${date}&slot=${slot.slotId}`}
        className="group grid rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2"
      >
        <Pitch className="flex items-center justify-between gap-4 px-5 py-3 transition-[filter] group-hover:brightness-115">
          <span className="font-semibold">Free</span>
          <span className="tabular-nums">{formatMoney(slot.price)}</span>
        </Pitch>
      </Link>
    );
  }
  return (
    <div className="flex items-center rounded-lg border border-dashed border-input px-4 py-3 text-sm text-muted-foreground">
      {isTaken ? "Taken by another booking" : hasStarted ? "Not booked" : "Closed"}
    </div>
  );
}
