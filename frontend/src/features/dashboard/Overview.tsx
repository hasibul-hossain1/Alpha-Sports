"use client";

import { useUser } from "@/features/auth/UserContext";
import { isStaff } from "@/features/auth/types";
import { BookingList } from "@/features/booking/BookingList";
import { PlayerOverview } from "./PlayerOverview";

export function Overview() {
  return isStaff(useUser()) ? <BookingList /> : <PlayerOverview />;
}
