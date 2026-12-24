import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

// Small labelled controls for the row above a list. An empty value means "no filter".
type FilterProps = { label: string; value: string; onChange: (value: string) => void };

export function SelectFilter({ label, value, onChange, children }: FilterProps & { children: React.ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id} className="text-muted-foreground">
        {label}
      </Label>
      <NativeSelect id={id} className="w-full" value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </NativeSelect>
    </div>
  );
}

export function DateFilter({ label, value, onChange }: FilterProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id} className="text-muted-foreground">
        {label}
      </Label>
      <Input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

type DateRangeFilterProps = { from: string; to: string; onChange: (change: { from?: string; to?: string }) => void };

// The two dates stay side by side when the row wraps.
export function DateRangeFilter({ from, to, onChange }: DateRangeFilterProps) {
  return (
    <div className="col-span-2 grid grid-cols-2 gap-3 sm:flex">
      <DateFilter label="From" value={from} onChange={(value) => onChange({ from: value })} />
      <DateFilter label="To" value={to} onChange={(value) => onChange({ to: value })} />
    </div>
  );
}

type FilterRowProps = { filters?: { isFiltered: boolean; clear: () => void }; children: React.ReactNode };

export function FilterRow({ filters, children }: FilterRowProps) {
  return (
    <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
      {children}
      {filters?.isFiltered && (
        <Button variant="ghost" onClick={filters.clear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
