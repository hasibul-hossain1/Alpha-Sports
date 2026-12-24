"use client";

import Link from "next/link";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Stats, StatsSkeleton } from "@/components/data/Stats";
import { PageHeader } from "@/components/PageHeader";
import { Pitch } from "@/components/Pitch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/features/auth/UserContext";
import { useListBookingsQuery } from "@/features/booking/bookingApi";
import { BookingTable } from "@/features/booking/BookingTable";
import { formatTimeRange } from "@/features/booking/slotTime";
import { StatusBadge } from "@/features/booking/StatusBadge";
import type { ListedBooking } from "@/features/booking/types";
import { formatLongDate, formatTime, getDhakaDate } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useNow } from "@/lib/useNow";

export function PlayerOverview() {
  const user = useUser();
  const { data, error, refetch } = useListBookingsQuery({ scope: "my", pageSize: 100 }, { refetchOnFocus: true });

  return (
    <>
      <PageHeader title={`Hello, ${user.name}`} description="Your games and payments at the turf.">
        <Button asChild>
          <Link href="/book">Book a slot</Link>
        </Button>
      </PageHeader>
      {data ? (
        <Games bookings={data.bookings} />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <Skeleton className="h-64" />
          <StatsSkeleton />
        </>
      )}
    </>
  );
}

function sum(bookings: ListedBooking[], getAmount: (booking: ListedBooking) => number): number {
  return bookings.reduce((total, booking) => total + getAmount(booking), 0);
}

// The API sends the latest game first.
function Games({ bookings }: { bookings: ListedBooking[] }) {
  const now = useNow(30_000);
  const isOver = (booking: ListedBooking) => Date.parse(booking.endAt) <= now;
  const reserved = bookings.filter(({ status }) => status === "Confirmed" || status === "Completed");
  const upcoming = reserved.filter((booking) => !isOver(booking));
  const next = bookings.filter(({ status }) => status === "Pending" || status === "Confirmed").findLast((booking) => !isOver(booking));

  if (bookings.length === 0) {
    return (
      <EmptyState title="No games yet" description="Pick a free time, pay the advance, and it shows up here.">
        <Button asChild>
          <Link href="/book">See free times</Link>
        </Button>
      </EmptyState>
    );
  }

  return (
    <>
      {next && <NextGame booking={next} />}
      <Stats
        label="Your figures"
        stats={[
          { label: "Upcoming games", value: upcoming.length },
          { label: "Games played", value: reserved.length - upcoming.length },
          { label: "Paid so far", value: formatMoney(sum(bookings, ({ balance }) => balance.paid - balance.refunded)) },
          { label: "Left to pay", value: formatMoney(sum(reserved, ({ balance }) => balance.dueLeft)) },
        ]}
      />
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl">Latest bookings</h2>
          <Button asChild variant="link" className="px-0 md:px-0">
            <Link href="/dashboard/bookings">See all</Link>
          </Button>
        </div>
        <BookingTable bookings={bookings.slice(0, 5)} scope="my" />
      </section>
    </>
  );
}

function NextGame({ booking }: { booking: ListedBooking }) {
  const isUnpaid = booking.status === "Pending" && booking.expiresAt !== null;
  const isBeingChecked = booking.status === "Pending" && !isUnpaid;
  return (
    <Pitch isFull className="flex min-h-64 flex-col justify-end gap-5 p-8 sm:flex-row sm:items-end sm:justify-between sm:p-10">
      <div className="flex flex-col items-start gap-2">
        <StatusBadge status={booking.status} />
        <h2 className="text-2xl font-semibold sm:text-3xl">
          {isUnpaid ? "Finish paying for" : isBeingChecked ? "Your payment is being checked" : "Next game"}
          <span className="block font-stencil text-5xl leading-none font-bold [font-stretch:100%] sm:text-7xl">
            {formatTime(booking.startAt)}
          </span>
        </h2>
        <p>
          {formatLongDate(getDhakaDate(booking.startAt))}
          <span className="block">
            {booking.sport?.name}, {formatTimeRange(booking)}
          </span>
        </p>
      </div>
      <Button asChild size="lg" className="bg-lit text-wall hover:bg-lit/85">
        <Link href={`/dashboard/bookings/${booking.id}`}>{isUnpaid ? "Pay now" : "Open booking"}</Link>
      </Button>
    </Pitch>
  );
}
