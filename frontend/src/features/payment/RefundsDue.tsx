"use client";

import Link from "next/link";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ListState } from "@/components/data/ListState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/features/booking/StatusBadge";
import { formatDateTime } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useListRefundsDueQuery } from "./paymentApi";
import { RecordRefund } from "./RecordRefund";
import type { RefundDue } from "./types";

const columns: Column<RefundDue>[] = [
  {
    header: "Customer",
    cell: (booking) => (
      <span className="flex flex-col">
        <Link
          href={`/dashboard/bookings/${booking.id}`}
          className="w-fit leading-6 font-medium text-primary underline underline-offset-4"
        >
          {booking.customerName}
        </Link>
        <a href={`tel:${booking.customerPhone}`} className="w-fit leading-6 text-muted-foreground tabular-nums">
          {booking.customerPhone}
        </a>
      </span>
    ),
  },
  {
    header: "Game",
    cell: (booking) => (
      <span className="flex flex-col items-start gap-1 max-md:items-end">
        {formatDateTime(booking.startAt)}
        <StatusBadge status={booking.status} />
      </span>
    ),
  },
  { header: "Paid", isNumber: true, cell: ({ balance }) => formatMoney(balance.paid - balance.refunded) },
  {
    header: "Kept",
    isNumber: true,
    cell: ({ balance }) => formatMoney(balance.paid - balance.refunded - balance.refundable),
  },
  {
    header: "To return",
    isNumber: true,
    cell: ({ balance }) => <strong className="font-semibold">{formatMoney(balance.refundable)}</strong>,
  },
  { header: "Change", cell: (booking) => <RecordRefund booking={booking} /> },
];

export function RefundsDue() {
  const query = useListRefundsDueQuery(undefined, { refetchOnFocus: true });
  const total = query.data?.reduce((sum, { balance }) => sum + balance.refundable, 0) ?? 0;

  return (
    <>
      <PageHeader
        title="Refunds"
        description={
          total > 0
            ? `${formatMoney(total)} to return for cancelled bookings and for payments that came late or twice.`
            : "Money to return for cancelled bookings and for payments that came late or twice."
        }
      />
      <ListState query={query} empty={{ title: "Nothing to return", description: "Every customer has their money." }}>
        {(bookings) => <DataTable label="Refunds" columns={columns} rows={bookings} />}
      </ListState>
    </>
  );
}
