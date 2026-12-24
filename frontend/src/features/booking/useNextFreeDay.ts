import { useToday } from "@/features/field/useToday";
import { addDays } from "@/lib/date";
import { useGetAvailabilityQuery } from "./bookingApi";

// Today's slots, or tomorrow's when today has no free time left.
export function useNextFreeDay() {
  const today = useToday();
  const tomorrow = addDays(today, 1);
  const todayQuery = useGetAvailabilityQuery(today);
  const isTodayFull = todayQuery.data !== undefined && !todayQuery.data.slots.some((slot) => slot.isAvailable);
  const tomorrowQuery = useGetAvailabilityQuery(tomorrow, { skip: !isTodayFull });

  const { data, error, refetch } = isTodayFull ? tomorrowQuery : todayQuery;
  return { date: isTodayFull ? tomorrow : today, isTomorrow: isTodayFull, slots: data?.slots, error, refetch };
}
