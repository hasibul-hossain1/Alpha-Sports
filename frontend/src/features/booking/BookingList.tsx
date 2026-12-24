"use client";

import Link from "next/link";
import { DateRangeFilter, FilterRow, SelectFilter } from "@/components/data/Filters";
import { PagedList } from "@/components/data/PagedList";
import { SearchBox } from "@/components/data/SearchBox";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { isStaff } from "@/features/auth/types";
import { useUser } from "@/features/auth/UserContext";
import { useFilters } from "@/lib/useFilters";
import { useListBookingsQuery } from "./bookingApi";
import { BookingTable } from "./BookingTable";
import { bookingStatuses } from "./types";

const orders = {
  "-startAt": "Latest game first",
  startAt: "Earliest game first",
  "-createdAt": "Newest booking first",
  "-totalAmount": "Highest price first",
  totalAmount: "Lowest price first",
};

// Players see their own bookings and staff see everyone's. The API does the searching, sorting, and paging.
export function BookingList() {
  const scope = isStaff(useUser()) ? "manage" : "my";
  const filters = useFilters(["search", "status", "from", "to", "sort"]);
  const { values, set } = filters;
  // Players have no search, and their part of the API does not know it.
  const { search, ...others } = filters.query;
  const query = useListBookingsQuery({ scope, ...others, ...(scope === "manage" && search ? { search } : {}) });
  const total = query.data?.total;

  return (
    <>
      <PageHeader
        title={scope === "my" ? "My bookings" : "All bookings"}
        description={total !== undefined && `${total} ${total === 1 ? "booking" : "bookings"}`}
      >
        <Button asChild>
          {scope === "my" ? <Link href="/book">Book a slot</Link> : <Link href="/dashboard/bookings/new">New booking</Link>}
        </Button>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <FilterRow filters={filters}>
          {scope === "manage" && (
            <SearchBox
              key={filters.clearCount}
              label="Search name or phone"
              value={values.search}
              onSearch={(text) => set({ search: text })}
            />
          )}
          <SelectFilter label="Status" value={values.status} onChange={(status) => set({ status })}>
            <option value="">All</option>
            {bookingStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </SelectFilter>
          <SelectFilter label="Order" value={values.sort || "-startAt"} onChange={(sort) => set({ sort })}>
            {Object.entries(orders).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectFilter>
          <DateRangeFilter from={values.from} to={values.to} onChange={set} />
        </FilterRow>
        <PagedList query={query} filters={filters} items="bookings">
          {({ bookings }, isStale) => <BookingTable bookings={bookings} scope={scope} isStale={isStale} />}
        </PagedList>
      </div>
    </>
  );
}
