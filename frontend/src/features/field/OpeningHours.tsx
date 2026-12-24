"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { formatTimeOfDay } from "@/lib/date";
import { useGetFieldQuery } from "./fieldApi";

export function OpeningHours() {
  const { data: field, isLoading } = useGetFieldQuery();
  if (isLoading) return <Skeleton className="h-5 w-44 bg-chalk/15" />;
  if (!field) return null;
  return (
    <p>
      Open every day, {formatTimeOfDay(field.openTime)} to {formatTimeOfDay(field.closeTime)}
    </p>
  );
}
