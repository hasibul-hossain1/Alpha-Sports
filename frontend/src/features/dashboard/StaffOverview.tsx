"use client";

import Link from "next/link";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Stats, StatsSkeleton } from "@/components/data/Stats";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/features/auth/UserContext";
import { useGetAvailabilityQuery, useListBookingsQuery } from "@/features/booking/bookingApi";
import { DaySchedule, isActive } from "@/features/booking/DaySchedule";
import { useToday } from "@/features/field/useToday";
import { useListPendingPaymentsQuery } from "@/features/payment/paymentApi";
import { useGetReportQuery } from "@/features/report/reportApi";
import { formatLongDate } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useNow } from "@/lib/useNow";

// Bookings come in while this page is open at the counter, so it keeps itself up to date.
const live = { pollingInterval: 60_000, refetchOnFocus: true };

export function StaffOverview() {
  const user = useUser();
  const now = useNow(30_000);
  const today = useToday();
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
          {user.role === "Admin" && <ThisMonth today={today} />}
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

function ThisMonth({ today }: { today: string }) {
  const { data: report, error, refetch } = useGetReportQuery({ from: `${today.slice(0, 7)}-01`, to: today }, live);
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl">This month</h2>
        <Button asChild variant="link" className="px-0 md:px-0">
          <Link href="/dashboard/reports">Open reports</Link>
        </Button>
      </div>
      {report ? (
        <Stats
          label="Figures for this month"
          stats={[
            { label: "Received", value: formatMoney(report.money.received) },
            { label: "Returned", value: formatMoney(report.money.refunded) },
            { label: "Games", value: report.bookings.byStatus.Confirmed + report.bookings.byStatus.Completed },
            { label: "Still to collect", value: formatMoney(report.bookings.dueLeft) },
          ]}
        />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <StatsSkeleton />
      )}
    </section>
  );
}
