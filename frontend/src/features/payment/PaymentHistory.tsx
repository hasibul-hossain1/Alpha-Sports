"use client";

import { ErrorState } from "@/components/data/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/features/booking/StatusBadge";
import { formatDateTime } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useGetBookingPaymentsQuery } from "./paymentApi";
import type { Payment } from "./types";

export function describeMethod({ method, paymentProvider }: Pick<Payment, "method" | "paymentProvider">): string {
  return method === "Cash" ? "Cash" : (paymentProvider ?? "Online");
}

const typeNames = { Advance: "Advance", Due: "Remaining payment", Refund: "Refund" };

export function PaymentHistory({ bookingId }: { bookingId: string }) {
  const { data, error, refetch } = useGetBookingPaymentsQuery(bookingId);
  if (error && !data) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <Skeleton className="h-16" />;
  if (data.payments.length === 0) return <p className="text-sm text-muted-foreground">Nothing has been paid yet.</p>;

  return (
    <ul className="divide-y">
      {data.payments.map((payment) => (
        <li key={payment.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
          <div className="flex flex-col">
            <span className="font-medium">
              {typeNames[payment.type]}, {describeMethod(payment)}
            </span>
            <span className="text-sm text-muted-foreground">
              {formatDateTime(payment.createdAt)}
              {payment.transactionId && <span className="block break-all">Reference {payment.transactionId}</span>}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={payment.status} />
            <span className="font-semibold tabular-nums">
              {payment.type === "Refund" && "−"}
              {formatMoney(payment.amount)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
