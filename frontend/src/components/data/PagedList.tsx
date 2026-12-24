import { Button } from "@/components/ui/button";
import { TableSkeleton } from "./DataTable";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { Pager } from "./Pager";

type Page = { page: number; pageSize: number; total: number };

type PagedListProps<Data extends Page> = {
  // The answer of an RTK Query hook that loads one page.
  query: { data?: Data; error?: unknown; isFetching: boolean; refetch: () => void };
  filters: { isFiltered: boolean; clear: () => void; openPage: (page: number) => void };
  // What the list holds, for example "bookings".
  items: string;
  children: (data: Data, isStale: boolean) => React.ReactNode;
};

// One page of a filtered list, or why there is nothing to show.
export function PagedList<Data extends Page>({ query, filters, items, children }: PagedListProps<Data>) {
  const { data, error, isFetching, refetch } = query;
  if (error && !isFetching) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <TableSkeleton />;

  if (data.total === 0) {
    return filters.isFiltered ? (
      <EmptyState title={`No ${items} match`} description="Change the filters to see more.">
        <Button variant="outline" onClick={filters.clear}>
          Clear filters
        </Button>
      </EmptyState>
    ) : (
      <EmptyState title={`No ${items} yet`} description="New ones show up here." />
    );
  }
  if ((data.page - 1) * data.pageSize >= data.total) {
    return (
      <EmptyState title="This page is empty">
        <Button variant="outline" onClick={() => filters.openPage(1)}>
          Go to the first page
        </Button>
      </EmptyState>
    );
  }
  return (
    <>
      {children(data, isFetching)}
      <Pager {...data} onChange={filters.openPage} />
    </>
  );
}
