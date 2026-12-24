"use client";

import { useId } from "react";
import { ErrorState } from "@/components/data/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useListSportsQuery } from "./sportApi";

type SportPickerProps = { label: string; selected: string | null; onSelect: (sportId: string) => void };

export function SportPicker({ label, selected, onSelect }: SportPickerProps) {
  // Two pages can be mounted at once, and radios that share a name would clear each other.
  const name = useId();
  const { data: sports, error, refetch } = useListSportsQuery("active");
  if (error && !sports) return <ErrorState error={error} onRetry={refetch} />;
  if (!sports) return <Skeleton className="h-10" />;
  if (sports.length === 0) return <p className="text-sm text-muted-foreground">No sports are set up yet.</p>;

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {sports.map((sport) => (
          <label
            key={sport.id}
            className="flex h-10 items-center rounded-lg border border-input bg-card px-4 text-sm font-medium has-checked:border-turf has-checked:bg-turf has-checked:text-chalk has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={sport.id}
              checked={sport.id === selected}
              onChange={() => onSelect(sport.id)}
              className="sr-only"
            />
            {sport.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
