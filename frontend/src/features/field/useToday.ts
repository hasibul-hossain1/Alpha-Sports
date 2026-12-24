import { getBusinessDate } from "@/lib/date";
import { useNow } from "@/lib/useNow";
import { useGetFieldQuery } from "./fieldApi";

// The current day at the turf, by its opening hours.
export function useToday(): string {
  const { data: field } = useGetFieldQuery();
  return getBusinessDate(useNow(60_000), field);
}
