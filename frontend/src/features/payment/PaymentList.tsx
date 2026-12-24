"use client";

import Link from "next/link";
import { DataTable, type Column } from "@/components/data/DataTable";
import { DateRangeFilter, FilterRow, SelectFilter } from "@/components/data/Filters";
import { PagedList } from "@/components/data/PagedList";
import { SearchBox } from "@/components/data/SearchBox";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/features/booking/StatusBadge";
import { formatDateTime } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useFilters } from "@/lib/useFilters";
import { describeMethod, typeNames } from "./describe";
import { useListPaymentsQuery } from "./paymentApi";
import { paymentStatuses, paymentTypes, type ListedPayment } from "./types";

const orders = {
  "-createdAt": "Newest first",
  createdAt: "Oldest first",
  "-amount": "Highest amount first",
  amount: "Lowest amount first",
};

const columns: Column<ListedPayment>[] = [
  { header: "Date", cell: (payment) => formatDateTime(payment.createdAt) },
  {
    header: "Customer",
    cell: ({ booking, bookingId }) => (
      <Link href={`/dashboard/bookings/${bookingId}`} className="font-medium text-primary underline underline-offset-4">
        {booking?.customerName ?? "Open booking"}
      </Link>
    ),
  },
  { header: "For", cell: (payment) => typeNames[payment.type] },
  {
    header: "Paid by",
    cell: (payment) => (
      <span className="flex flex-col max-md:items-end">
        {describeMethod(payment)}
        <span className="text-xs wrap-anywhere whitespace-normal text-muted-foreground">
          {payment.transactionId ?? (payment.receivedBy && `Entered by ${payment.receivedBy.name}`)}
        </span>
      </span>
    ),
  },
  { header: "Status", cell: (payment) => <StatusBadge status={payment.status} /> },
  {
    header: "Amount",
    isNumber: true,
    cell: ({ type, amount }) => `${type === "Refund" ? "−" : ""}${formatMoney(amount)}`,
  },
];

export function PaymentList() {
  const filters = useFilters(["search", "status", "type", "method", "from", "to", "sort"]);
  const { values, set } = filters;
  const query = useListPaymentsQuery(filters.query);
  const total = query.data?.total;

  return (
    <>
      <PageHeader
        title="Payments"
        description={total !== undefined && `${total} ${total === 1 ? "payment" : "payments"}`}
      />
      <div className="flex flex-col gap-5">
        <FilterRow filters={filters}>
          <SearchBox
            key={filters.clearCount}
            label="Search customer or reference"
            value={values.search}
            onSearch={(search) => set({ search })}
          />
          <SelectFilter label="Status" value={values.status} onChange={(status) => set({ status })}>
            <option value="">All</option>
            {paymentStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </SelectFilter>
          <SelectFilter label="For" value={values.type} onChange={(type) => set({ type })}>
            <option value="">All</option>
            {paymentTypes.map((type) => (
              <option key={type} value={type}>
                {typeNames[type]}
              </option>
            ))}
          </SelectFilter>
          <SelectFilter label="Paid by" value={values.method} onChange={(method) => set({ method })}>
            <option value="">All</option>
            <option value="OnlinePayment">Online</option>
            <option value="Cash">Cash</option>
          </SelectFilter>
          <SelectFilter label="Order" value={values.sort || "-createdAt"} onChange={(sort) => set({ sort })}>
            {Object.entries(orders).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectFilter>
          <DateRangeFilter from={values.from} to={values.to} onChange={set} />
        </FilterRow>
        <PagedList query={query} filters={filters} items="payments">
          {({ payments }, isStale) => (
            <DataTable label="Payments" columns={columns} rows={payments} isStale={isStale} />
          )}
        </PagedList>
      </div>
    </>
  );
}
