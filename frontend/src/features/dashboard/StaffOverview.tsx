"use client";

import Link from "next/link";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Stats, StatsSkeleton } from "@/components/data/Stats";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetAvailabilityQuery, useListBookingsQuery } from "@/features/booking/bookingApi";
import { DaySchedule, isActive } from "@/features/booking/DaySchedule";
import { useListPendingPaymentsQuery } from "@/features/payment/paymentApi";
import { formatLongDate, getDhakaDate } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useNow } from "@/lib/useNow";

// Bookings come in while this page is open at the counter, so it keeps itself up to date.
const live = { pollingInterval: 60_000, refetchOnFocus: true };

export function StaffOverview() {
  const now = useNow(30_000);
  const today = getDhakaDate(new Date(now));
  const day = useGetAvailabilityQuery(today, live);
  const booked = useListBookingsQuery({ scope: "manage", from: today, to: today, pageSize: 100 }, live);
  const { data: pending } = useListPendingPaymentsQuery(undefined, live);
  const error = (!day.data && day.error) || (!booked.data && booked.error);

  return (
    <>
      <PageHeader title="Today" description={formatLongDate(today)}>
        <Button asChild>
          <Link href="/dashboard/bookings/new">New booking</Link>
        </Button>
      </PageHeader>
      {error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void day.refetch();
            void booked.refetch();
          }}
        />
      ) : !day.data || !booked.data ? (
        <>
          <StatsSkeleton />
          <Skeleton className="h-96" />
        </>
      ) : (
        <>
          <Stats
            label="Figures for today"
            stats={[
              { label: "Sessions booked", value: booked.data.bookings.filter(isActive).length },
              { label: "Still free", value: day.data.slots.filter((slot) => slot.isAvailable).length },
              {
                label: "To collect today",
                value: formatMoney(
                  booked.data.bookings.filter(isActive).reduce((total, { balance }) => total + balance.dueLeft, 0),
                ),
              },
              {
                label: "Payments to check",
                value: pending ? (
                  <Link href="/dashboard/payments/pending" className="underline decoration-1 underline-offset-4">
                    {pending.length}
                  </Link>
                ) : (
                  "…"
                ),
              },
            ]}
          />
          <section className="flex flex-col gap-4">
            <h2 className="text-xl">Schedule</h2>
            {day.data.slots.length === 0 && booked.data.bookings.length === 0 ? (
              <EmptyState title="No slots yet" description="Add the times that customers can book.">
                <Button asChild>
                  <Link href="/dashboard/slots">Set up slots</Link>
                </Button>
              </EmptyState>
            ) : (
              <DaySchedule date={today} slots={day.data.slots} bookings={booked.data.bookings} now={now} />
            )}
          </section>
        </>
      )}
    </>
  );
}
