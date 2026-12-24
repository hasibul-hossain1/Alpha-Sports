"use client";

import Link from "next/link";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataTable, TableSkeleton, type Column } from "@/components/data/DataTable";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useListPendingPaymentsQuery, useReviewPaymentMutation } from "./paymentApi";
import type { PendingPayment } from "./types";

const columns: Column<PendingPayment>[] = [
  {
    header: "Customer",
    cell: ({ bookingId, booking }) => (
      <Link href={`/dashboard/bookings/${bookingId}`} className="font-medium text-primary underline underline-offset-4">
        {booking?.customerName ?? "Open booking"}
      </Link>
    ),
  },
  { header: "Game", cell: ({ booking }) => (booking ? formatDateTime(booking.startAt) : "Unknown") },
  { header: "Paid on", cell: (payment) => formatDateTime(payment.createdAt) },
  { header: "Reference", cell: (payment) => <span className="break-all">{payment.transactionId}</span> },
  { header: "Amount", isNumber: true, cell: (payment) => formatMoney(payment.amount) },
  { header: "Decision", cell: (payment) => <Review payment={payment} /> },
];

export function PendingPayments() {
  const { data: payments, error, isFetching, refetch } = useListPendingPaymentsQuery(undefined, {
    pollingInterval: 60_000,
    refetchOnFocus: true,
  });

  return (
    <>
      <PageHeader
        title="Payments to check"
        description="SSLCommerz marked these online payments as risky. Look them up in its merchant panel before you decide."
      />
      {!payments && error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !payments ? (
        <TableSkeleton rows={3} />
      ) : payments.length === 0 ? (
        <EmptyState title="Nothing to check" description="Normal online payments are confirmed by themselves." />
      ) : (
        <DataTable label="Payments to check" columns={columns} rows={payments} isStale={isFetching} />
      )}
    </>
  );
}

function Review({ payment }: { payment: PendingPayment }) {
  const [review] = useReviewPaymentMutation();
  const amount = formatMoney(payment.amount);

  return (
    <span className="flex gap-2">
      <ConfirmDialog
        trigger={<Button size="sm">Accept</Button>}
        title={`Accept this payment of ${amount}?`}
        description="Do this when SSLCommerz shows that the money is safe. The booking is confirmed once the advance is covered."
        action="Accept payment"
        onConfirm={async () => {
          await review({ id: payment.id, decision: "verify" }).unwrap();
          toast.success("Payment accepted.");
        }}
      />
      <ConfirmDialog
        trigger={
          <Button size="sm" variant="destructive">
            Reject
          </Button>
        }
        title={`Reject this payment of ${amount}?`}
        description="Return the money in the SSLCommerz merchant panel as well. Rejecting it here does not send anything back."
        action="Reject payment"
        isDestructive
        onConfirm={async () => {
          await review({ id: payment.id, decision: "reject" }).unwrap();
          toast.success("Payment rejected.");
        }}
      />
    </span>
  );
}
