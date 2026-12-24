import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { TableSkeleton } from "./DataTable";

type ListStateProps<Item> = {
  // The answer of an RTK Query hook whose data is a list.
  query: { data?: Item[]; error?: unknown; refetch: () => void };
  empty: { title: string; description?: React.ReactNode };
  children: (items: Item[]) => React.ReactNode;
};

// Shows a list, or why there is none: still loading, failed, or empty.
export function ListState<Item>({ query, empty, children }: ListStateProps<Item>) {
  const { data, error, refetch } = query;
  if (!data) return error ? <ErrorState error={error} onRetry={refetch} /> : <TableSkeleton />;
  return data.length === 0 ? <EmptyState {...empty} /> : children(data);
}
