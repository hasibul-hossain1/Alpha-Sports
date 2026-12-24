"use client";

import Link from "next/link";
import { useState } from "react";
import { TableSkeleton } from "@/components/data/DataTable";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { DateFilter, FilterRow, SelectFilter } from "@/components/data/Filters";
import { Pager } from "@/components/data/Pager";
import { SearchBox } from "@/components/data/SearchBox";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { isStaff } from "@/features/auth/types";
import { useUser } from "@/features/auth/UserContext";
import { useUrlParams } from "@/lib/useUrlParams";
import { useListBookingsQuery } from "./bookingApi";
import { BookingTable } from "./BookingTable";
import { bookingStatuses } from "./types";

const filterNames = ["search", "status", "from", "to"] as const;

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
  const { params, setParams } = useUrlParams();
  const [clearCount, setClearCount] = useState(0);
  const read = (name: string) => params.get(name) ?? "";
  const page = Number(params.get("page") ?? "1");
  const isFiltered = filterNames.some((name) => params.has(name));

  const { data, error, isFetching, refetch } = useListBookingsQuery({
    scope,
    search: scope === "manage" ? read("search") || undefined : undefined,
    status: read("status") || undefined,
    from: read("from") || undefined,
    to: read("to") || undefined,
    sort: read("sort") || undefined,
    page,
  });

  const clear = () => {
    setParams({ search: null, status: null, from: null, to: null });
    setClearCount(clearCount + 1);
  };

  return (
    <>
      <PageHeader
        title={scope === "my" ? "My bookings" : "All bookings"}
        description={data && `${data.total} ${data.total === 1 ? "booking" : "bookings"}`}
      >
        {scope === "my" && (
          <Button asChild>
            <Link href="/book">Book a slot</Link>
          </Button>
        )}
      </PageHeader>
      <div className="flex flex-col gap-5">
        <FilterRow>
          {scope === "manage" && (
            <div className="col-span-2">
              <SearchBox
                key={clearCount}
                label="Search name or phone"
                value={read("search")}
                onSearch={(search) => setParams({ search })}
              />
            </div>
          )}
          <SelectFilter label="Status" value={read("status")} onChange={(status) => setParams({ status })}>
            <option value="">All</option>
            {bookingStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </SelectFilter>
          <SelectFilter label="Order" value={read("sort") || "-startAt"} onChange={(sort) => setParams({ sort })}>
            {Object.entries(orders).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectFilter>
          <DateFilter label="From" value={read("from")} onChange={(from) => setParams({ from })} />
          <DateFilter label="To" value={read("to")} onChange={(to) => setParams({ to })} />
          {isFiltered && (
            <Button variant="ghost" onClick={clear}>
              Clear filters
            </Button>
          )}
        </FilterRow>
        {error && !isFetching ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <TableSkeleton />
        ) : data.bookings.length === 0 ? (
          <EmptyState
            title={isFiltered ? "No bookings match" : "No bookings yet"}
            description={isFiltered ? "Change the filters to see more." : "New bookings show up here."}
          >
            {isFiltered && (
              <Button variant="outline" onClick={clear}>
                Clear filters
              </Button>
            )}
          </EmptyState>
        ) : (
          <>
            <BookingTable bookings={data.bookings} scope={scope} isStale={isFetching} />
            <Pager {...data} onChange={(next) => setParams({ page: next })} />
          </>
        )}
      </div>
    </>
  );
}
