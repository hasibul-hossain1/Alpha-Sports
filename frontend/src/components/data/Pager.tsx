import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

type PagerProps = { page: number; pageSize: number; total: number; onChange: (page: number) => void };

export function Pager({ page, pageSize, total, onChange }: PagerProps) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const first = (page - 1) * pageSize + 1;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 text-sm">
      <p className="text-muted-foreground tabular-nums">
        {first} to {Math.min(total, page * pageSize)} of {total}
      </p>
      {lastPage > 1 && (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
            <ChevronLeftIcon /> Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
            Next <ChevronRightIcon />
          </Button>
        </div>
      )}
    </nav>
  );
}
