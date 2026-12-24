import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type Column<Row> = {
  header: string;
  cell: (row: Row) => React.ReactNode;
  // Money lines up on the right.
  isNumber?: boolean;
};

type DataTableProps<Row> = {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  // Dims the rows while newer ones load.
  isStale?: boolean;
};

// A table on wide screens. On phones each row becomes a card: the first cell is its title, and the rest carry labels.
// The roles are written out because changing how a table is displayed can hide it from screen readers.
export function DataTable<Row extends { id: string }>({ label, columns, rows, isStale }: DataTableProps<Row>) {
  // A number that is followed by another column needs room, because it touches the right edge of its own.
  const alignNumber = (index: number) => cn("md:text-right", index < columns.length - 1 && "md:pr-8");

  return (
    <Table role="table" aria-label={label} aria-busy={isStale} className={cn("max-md:block", isStale && "opacity-60")}>
      <TableHeader role="rowgroup" className="max-md:sr-only">
        <TableRow role="row" className="hover:bg-transparent">
          {columns.map(({ header, isNumber }, index) => (
            <TableHead
              key={header}
              role="columnheader"
              className={cn("text-muted-foreground", isNumber && alignNumber(index))}
            >
              {header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup" className="max-md:grid max-md:gap-3">
        {rows.map((row) => (
          <TableRow
            key={row.id}
            role="row"
            className="max-md:grid max-md:gap-2 max-md:rounded-lg max-md:border! max-md:bg-card max-md:p-4"
          >
            {columns.map(({ header, cell, isNumber }, index) => (
              <TableCell
                key={header}
                role="cell"
                data-label={header}
                className={cn(
                  "py-3 max-md:p-0 max-md:whitespace-normal",
                  isNumber && ["tabular-nums", alignNumber(index)],
                  index > 0 &&
                    "max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]",
                )}
              >
                {cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-28 md:h-11" />
      ))}
    </div>
  );
}
