import Link from "next/link";
import { DataTable, type Column } from "@/components/data/DataTable";
import { formatDateTime } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import type { BookingFilters } from "./bookingApi";
import { StatusBadge } from "./StatusBadge";
import type { ListedBooking } from "./types";

const when: Column<ListedBooking> = {
  header: "Date and time",
  cell: (booking) => (
    <Link href={`/dashboard/bookings/${booking.id}`} className="font-medium text-primary underline underline-offset-4">
      {formatDateTime(booking.startAt)}
    </Link>
  ),
};

const customer: Column<ListedBooking> = {
  header: "Customer",
  cell: (booking) => (
    <span className="flex flex-col max-md:items-end">
      {booking.customerName}
      <span className="text-muted-foreground tabular-nums">{booking.customerPhone}</span>
    </span>
  ),
};

const rest: Column<ListedBooking>[] = [
  { header: "Sport", cell: (booking) => booking.sport?.name ?? "Unknown" },
  { header: "Status", cell: (booking) => <StatusBadge status={booking.status} /> },
  { header: "Price", isNumber: true, cell: (booking) => formatMoney(booking.totalAmount) },
  { header: "Left to pay", isNumber: true, cell: (booking) => formatMoney(booking.balance.dueLeft) },
];

type BookingTableProps = { bookings: ListedBooking[]; scope: BookingFilters["scope"]; isStale?: boolean };

export function BookingTable({ bookings, scope, isStale }: BookingTableProps) {
  const columns = scope === "my" ? [when, ...rest] : [when, customer, ...rest];
  return <DataTable label="Bookings" columns={columns} rows={bookings} isStale={isStale} />;
}
