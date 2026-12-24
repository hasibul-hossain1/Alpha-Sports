"use client";

import { isStaff } from "@/features/auth/types";
import { useUser } from "@/features/auth/UserContext";
import { PlayerOverview } from "./PlayerOverview";
import { StaffOverview } from "./StaffOverview";

export function Overview() {
  return isStaff(useUser()) ? <StaffOverview /> : <PlayerOverview />;
}
