"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ErrorState } from "@/components/data/ErrorState";
import { PageHeader } from "@/components/PageHeader";
import { Line, Panel } from "@/components/Panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isStaff } from "@/features/auth/types";
import { useUser } from "@/features/auth/UserContext";
import { PaymentHistory } from "@/features/payment/PaymentHistory";
import { PaymentReturnNotice } from "@/features/payment/PaymentReturnNotice";
import { useGetBookingPaymentsQuery } from "@/features/payment/paymentApi";
import { PayOnline } from "@/features/payment/PayOnline";
import { formatDateTime, formatLongDate, getDhakaDate } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useGetBookingQuery } from "./bookingApi";
import { CancelMyBooking } from "./CancelBooking";
import { HoldCountdown } from "./HoldCountdown";
import { formatTimeRange } from "./slotTime";
import { StaffActions } from "./StaffActions";
import { StatusBadge } from "./StatusBadge";
import type { Balance, BookingDetails } from "./types";

export function BookingView() {
  const user = useUser();
  const { bookingId } = useParams<{ bookingId: string }>();
  const paymentResult = useSearchParams().get("payment");
  const { currentData: booking, error, refetch } = useGetBookingQuery(bookingId, { refetchOnFocus: true });
  const isUnconfirmed = paymentResult === "unconfirmed" && booking !== undefined && booking.balance.dueLeft > 0;

  return (
    <>
      <Button asChild variant="ghost" className="-my-4 -ml-3 w-fit">
        <Link href="/dashboard/bookings">
          <ArrowLeftIcon /> Bookings
        </Link>
      </Button>
      {booking ? (
        <>
          {(booking.status === "Pending" || isUnconfirmed) && <RefreshWhileWaiting bookingId={bookingId} />}
          <PageHeader
            title={formatLongDate(getDhakaDate(booking.startAt))}
            description={
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <StatusBadge status={booking.status} />
                <span>
                  {formatTimeRange(booking)}, {booking.sport?.name}
                </span>
              </span>
            }
          />
          <PaymentReturnNotice result={paymentResult} booking={booking} />
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
            <div className="flex flex-col gap-6">
              {isStaff(user) ? (
                <StaffActions booking={booking} />
              ) : (
                <NextStep booking={booking} isUnconfirmed={isUnconfirmed} onHoldEnd={refetch} />
              )}
              <Panel title="Payments">
                <PaymentHistory bookingId={booking.id} />
              </Panel>
            </div>
            <div className="flex flex-col gap-6">
              <Panel title="Price">
                <Amounts booking={booking} />
              </Panel>
              <Panel title="Booking">
                <dl className="flex flex-col gap-2 text-sm">
                  <Line term="Booked for">{booking.customerName}</Line>
                  <Line term="Phone">
                    <a href={`tel:${booking.customerPhone}`}>{booking.customerPhone}</a>
                  </Line>
                  <Line term="Booked on">{formatDateTime(booking.createdAt)}</Line>
                  {booking.userId === null && <Line term="Entered by">{booking.createdBy?.name ?? "Staff"}</Line>}
                </dl>
                {!isStaff(user) && (booking.status === "Pending" || booking.status === "Confirmed") && (
                  <CancelMyBooking booking={booking} />
                )}
              </Panel>
            </div>
          </div>
        </>
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <Skeleton className="h-16 w-80 max-w-full" />
          <Skeleton className="h-72" />
        </>
      )}
    </>
  );
}

// A payment can arrive without the customer doing anything on this page.
function RefreshWhileWaiting({ bookingId }: { bookingId: string }) {
  useGetBookingQuery(bookingId, { pollingInterval: 15_000 });
  return null;
}

type NextStepProps = {
  booking: BookingDetails;
  // The customer came back from SSLCommerz, which has not said yet whether the money arrived.
  isUnconfirmed: boolean;
  onHoldEnd: () => void;
};

// What the customer should do now, if anything.
function NextStep({ booking, isUnconfirmed, onHoldEnd }: NextStepProps) {
  const { data } = useGetBookingPaymentsQuery(booking.id);
  const { status, expiresAt, balance } = booking;
  const isReserved = status === "Confirmed" || status === "Completed";
  if (status === "Pending" && expiresAt) {
    return (
      <Panel title="Pay to book this time">
        <HoldCountdown expiresAt={expiresAt} onEnd={onHoldEnd} />
        <PayOnline booking={booking} />
      </Panel>
    );
  }
  if (status === "Pending" || (isReserved && data?.payments.some((payment) => payment.status === "Pending"))) {
    return (
      <Panel title="Your payment is being checked">
        <p className="text-sm">
          SSLCommerz asked the turf to look at this payment.{" "}
          {isReserved ? "Your booking stays as it is." : "Your time stays held until they are done."}
        </p>
      </Panel>
    );
  }
  if (isReserved && balance.dueLeft > 0) {
    return (
      <Panel title={`${formatMoney(balance.dueLeft)} left to pay`}>
        {isUnconfirmed ? (
          <p className="text-sm">If no money left your account, you can pay in cash at the turf.</p>
        ) : (
          <PayOnline booking={booking} />
        )}
      </Panel>
    );
  }
  if (status === "Expired") {
    return (
      <Panel title="The hold has ended">
        <p className="text-sm">This time was not paid for within 10 minutes, so it is open to others again.</p>
        <Button asChild className="w-fit">
          <Link href={`/book?date=${getDhakaDate(booking.startAt)}`}>See free times</Link>
        </Button>
      </Panel>
    );
  }
  return null;
}

function Amounts({ booking: { balance, cancellationFee, status } }: { booking: BookingDetails }) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <Line term="Price">{formatMoney(balance.totalAmount)}</Line>
      <Line term="Paid">{formatMoney(balance.paid)}</Line>
      {balance.refunded > 0 && <Line term="Returned">{formatMoney(balance.refunded)}</Line>}
      {status === "Cancelled" && balance.paid > 0 && (
        <Line term="Cancellation fee">{formatMoney(cancellationFee ?? 0)}</Line>
      )}
      <ResultLine balance={balance} />
    </dl>
  );
}

function ResultLine({ balance }: { balance: Balance }) {
  const [term, amount] =
    balance.refundable > 0 ? ["To be returned", balance.refundable] : ["Left to pay", balance.dueLeft];
  return (
    <Line term={term} className="mt-1 border-t pt-3 text-base">
      {formatMoney(amount)}
    </Line>
  );
}
